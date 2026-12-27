/* @intake @order @garment — pieces with their own number, adding a line, prices under the price list, sending the order, a quick drop, and bags (src/pos/40-sending-an-order.js) */
/* --- UNIQUE / SERIALIZED INVENTORY: an item marked `serialized` becomes an individually-tracked UNIT with a
   durable tag (HSL for a cleaner, serial for jewelry, IMEI for a repair). Each unit is its own line and flows
   through the item's stops before it's fulfilled. Generalizes per-piece garment tracking — it's just unique
   inventory with stops before it sells. `tagLabel` names the tag; history recall keys off the tag across visits. */
/* @garment @identity — short random-looking tag for one serialized unit; not checked for uniqueness, and staff can overwrite it by scan */
function genUnitTag(){ return (Math.floor(performance.now()).toString(36) + Math.floor(Math.random()*46656).toString(36)).toUpperCase().slice(-7); }
/* @garment @search — every saved order carrying this tag, the current one included; parses the whole DB on each call */
function unitHistory(tag){ if(!tag) return []; try{ return (loadDB().records||[]).filter(r => (r.lines||[]).some(l => l.tag===tag)); }catch(e){ return []; } }
/* @garment @render — tag pill for a serialized piece plus a "returning" count from its history; empty for ordinary items */
function tagChip(l){ if(!l||!l.serialized) return ""; const lbl=l.tagLabel||"Tag"; const seen=unitHistory(l.tag).length;
  return " <span class='pill' title='"+factsEsc(lbl)+"'>🏷 "+factsEsc(l.tag||"—")+"</span>" + (seen?" <span class='pill' style='border-color:var(--good);color:var(--good)'>↩ returning ×"+(seen+1)+"</span>":""); }
/* @intake @price @order — prices an item with its options and adds it to the draft, or to the order being detailed; gives a serialized unit its tag */
function addLine(item, choices, addons, flags, performer){
  const mods=[...Object.values(choices||{}), ...(addons||[])];
  const price=item.price + mods.reduce((s,m)=>s+(m.price||0),0);
  const modLabel=mods.map(m=>m.name).filter(Boolean).join(", ");
  const cart = editingId ? ((DB.records||[]).find(r=>r.id===editingId)||draft) : draft;   // detailing edits the order; intake edits the draft
  cart.lines.push({ id:"L"+Math.round(performance.now())+Math.floor(Math.random()*1e4), catId:item.id, name:item.name, modLabel, flags:(flags||[]).slice(), performer:performer||null, price, qty:1, category:item.category, path:item.path.slice(), stage:0, course:item.course||1,
    serialized: !!item.serialized, tag: item.serialized ? genUnitTag() : undefined, tagLabel: item.serialized ? (item.tagLabel||"Tag") : undefined, ...(item.listed!=null?{ list:+(item.listed+price-item.price).toFixed(2), priceBy:item.okBy||undefined, priceWhy:item.okWhy }:{}) });
  if(editingId) saveDB(DB);
  render();
}
/* PRICE-AT-RING resolver — turns a catalog item into the item that actually gets added, handling the two
   "price isn't fixed" cases before a line exists:
   • byWeight — item priced per unit (item.price = $/unit, item.unit = "lb"/"ft"/…): ask the AMOUNT, line
     price = unitPrice × amount, and annotate the name with the math so the ticket reads "2.4 lb × $8.99".
   • customPrice — item priced per sale (quote/haggle): ask the total.
   Returns a possibly-modified clone, or null if the clerk cancels. One place, so intake + detail agree. */
/* @price @catalog @intake — asks for the amount or price when an item is sold by weight or priced at ring; returns a copy, null if cancelled or invalid */
function priceItem(item){
  if(item.byWeight){
    const unit=item.unit||"lb"; const per=Number(item.price)||0;
    const v=prompt("How many "+unit+" of "+item.name+"?  ("+money(per)+" / "+unit+")", "1");
    if(v==null) return null; const amt=Number(v);
    if(isNaN(amt)||amt<=0){ flash("Enter an amount"); return null; } if(!bigOk(per*amt)) return null;
    return {...item, price:+(per*amt).toFixed(2), name:item.name+" ("+(+amt.toFixed(3))+" "+unit+" × "+money(per)+")"};
  }
  if(item.customPrice){
    const v=prompt("Price for "+item.name+":", item.price||"");
    if(v==null) return null; const n=Number(v);
    if(v.trim()===""||isNaN(n)||n<0){ flash("Enter a price"); return null; } if(!bigOk(n)) return null;
    return {...item, price:+n.toFixed(2)};
  }
  return item;
}
/* @price @catalog — an item's own price today, or null for one that is weighed, priced by hand or no longer sold */
function baseOf(l){ const it=(FLOW.catalog||[]).find(i=>i.id===l.catId); return it && !it.customPrice && !it.byWeight && it.price!=null ? +it.price : null; }
/* @price @customer — what one of "the usual" costs now: today's price and the options it had. A price a manager once agreed to was for that visit */
function usualPrice(l){ const full=l.list!=null?+l.list:+l.price||0, now=baseOf(l); return now==null ? full : l.base!=null ? Math.max(0, +(now+full-l.base).toFixed(2)) : Math.max(now, full); }
/* @price @permission — goes on with an item whose price was typed; one typed under the item's own price needs a yes first */
function askLow(item, it, go){ const own=+item.price||0; if(!item.customPrice || !(own>0) || cents(it.price)>=cents(own)){ go(it); return; } withApproval("price", "Sell "+item.name+" for "+money(it.price)+" instead of "+money(own), (who, why)=>{ logActivity("override", item.name+" at "+money(it.price)+", its own price is "+money(own)+(why?": "+why:"")); go({ ...it, listed:own, okBy:who&&who.name, okWhy:why }); }); }
/* @intake @order @money — turns the draft into a numbered order: store, table, deposit, customer and their usual; no-prep orders start ready */
function sendDraft(){
  if(draft && draft.custPick){ flash("Say who the customer is first, or press Cancel there"); return; }   // never an order quietly saved with no name on it
  if(!DRAFT.hold()){ render(); return; } if(!nobodyOk()) return;
  freshDB(); const number=nextNumber();
  const rec={ id:orderId(number), number, lines:draft.lines.map(l=>({...l, stage:0})), tenders:[], createdAt:nowHM(), ts:Date.now() };
  if(storesOn()) rec.storeId = storeForOrder(draft.customer);   // order belongs to a store (customer's, else this device's, else plant)
  if(draft.tableId){ rec.tableId = draft.tableId;   // ring the check to its table; nudge an empty table to "occupied"
    DB.tables=DB.tables||{}; const cur=DB.tables[draft.tableId]; if(!cur || cur.state==="empty" || !cur.state){ DB.tables[draft.tableId]={ state:"ordered", since:Date.now(), seatedTs:(cur&&cur.seatedTs)||Date.now() }; } }
  rec.status = allComplete(rec) ? "READY" : "INPROGRESS"; stampTax(rec);
  const dep = FLOW.endpoints.payment.deposit;
  const paidDown = draft.takeDeposit && dep ? +(recordTotal(rec)*dep.pct/100).toFixed(2) : 0;
  if(paidDown>0){   // a deposit is cash or a card like any other payment, so it is in the drawer count and goes back the same way
    if(draft.takeDeposit==="card"){ if(!machineYes(paidDown)){ flash("No deposit was taken, so nothing was saved. Try again, or take it in cash."); return; } const res=chargeCardOnce(rec, paidDown, rec.id+":deposit"); if(res.status!=="approved"){ logActivity("money", "card declined "+money(paidDown)+" (deposit)", rec.number); flash("Card "+(res.message||"declined")+". Nothing was saved: try again, or take the deposit in cash."); return; } res.tender.deposit=true; }
    else addTender(rec, { type:"cash", amount:paidDown, deposit:true }); }
  if(draft.customer){                          // persist the customer + remember 'the usual'
    const kept=keepCustomer(draft.customer, storesOn()&&rec.storeId), c=kept.c; rec.customer=kept.ref;   // and their home store, the first time
    c.lastItems = rec.lines.map(l=>({ catId:l.catId, name:l.name, price:l.price, list:l.list, base:baseOf(l), qty:l.qty, category:l.category, path:(l.path||[]).slice(), performer:l.performer||null, modLabel:l.modLabel||"", flags:(l.flags||[]).slice() }));
  }
  DB.records.push(rec); if(!keepNew(rec)){ render(); return; }   // no room: the order stays on the screen, and the bar says why
  logActivity("order", "created — "+rec.lines.length+" item(s), "+money(recordTotal(rec))+(rec.customer?" · "+rec.customer.name:""), rec.number);
  if(paidDown>0) logActivity("money", draft.takeDeposit+" deposit "+money(paidDown), rec.number, paidDown);
  draft=null; DRAFT.clear(); render(); if(rec.promised && rec.promised-(rec.ts+FLOW.timer.promiseSec*1000)>18e6) flash("The shop is closed on "+dayOf(rec.ts+FLOW.timer.promiseSec*1000)+". This order is promised for "+dueDateText(rec)+".");
}
/* QUICK DROP — take an order now as a piece count, itemize it later at a detail station ("drop now, detail
   later"): a cleaner counts bags at the counter and details at the plant; a repair shop takes the device and
   quotes after diagnosis. General — enabled just by having a `detail` station in the flow. */
/* @quick @intake @order — takes an order as a piece count with no lines or prices; it waits at the detail station; exists only when the flow has one */
function quickDrop(){
  if(draft && draft.custPick){ flash("Say who the customer is first, or press Cancel there"); return; }   // never an order quietly saved with no name on it
  if(!DRAFT.hold()){ render(); return; } const n=parseInt(prompt("How many pieces are being dropped?","1"),10); if(!n||n<1 || !nobodyOk()) return;
  freshDB(); const number=nextNumber();
  const rec={ id:orderId(number), number, lines:[], tenders:[], createdAt:nowHM(), ts:Date.now(), undetailed:true, dropCount:n, status:"INPROGRESS" };
  if(storesOn()) rec.storeId = storeForOrder(draft&&draft.customer);
  if(draft && draft.customer) rec.customer=keepCustomer(draft.customer, storesOn()&&rec.storeId).ref;
  DB.records.push(rec); if(!keepNew(rec)){ render(); return; }
  logActivity("order", "quick-drop — "+n+" piece(s) taken in"+(rec.customer?" · "+rec.customer.name:""), rec.number);
  draft=null; DRAFT.clear(); render();
}

/* --- ASSEMBLY: smart bag splitting + in/out reconciliation — both opt-in via station config (inert otherwise).
   station.bag = { max:N, solo:[cats], spread:[cats] } — group this order's pieces into numbered bags: `solo`
   categories bag alone (e.g. comforters), `spread` categories go at most one per bag (spread thick items
   across bags), the rest fill bags up to `max`. Pure + general — any trade that bags/boxes/totes an order.
   station.reconcile = true — every piece must be counted out before the order can leave the station:
   count-in (pieces that arrived) must equal count-out. A loss-prevention gate, keyed per station. */
/* @bag @split @assemble — splits pieces into numbered bags in place, solo ones alone and spread ones apart; returns the bag count, saves nothing */
function bagLines(units, cfg){
  const max=Math.max(1, (cfg&&cfg.max)||4), solo=new Set((cfg&&cfg.solo)||[]), spread=new Set((cfg&&cfg.spread)||[]);
  const bags=[]; const openBag=(isSolo)=>{ const b={items:[], spread:new Set(), solo:!!isSolo}; bags.push(b); return b; };
  units.filter(u=>solo.has(u.category)).forEach(u=>{ openBag(true).items.push(u); });                 // e.g. comforters bag alone
  units.filter(u=>!solo.has(u.category)).forEach(u=>{
    let bag=bags.find(b=>!b.solo && b.items.length<max && !(spread.has(u.category)&&b.spread.has(u.category)));
    if(!bag) bag=openBag(false);
    bag.items.push(u); if(spread.has(u.category)) bag.spread.add(u.category);
  });
  bags.forEach((b,i)=> b.items.forEach(u=> u.bag=i+1));
  return bags.length;
}
/* @bag @assemble — bags the order's pieces now at this station and keeps the count per station; running it again re-bags */
function bagOrder(r, station){ const n=bagLines(linesAtStation(r, station.id), station.bag||{}); r.bagsAt=r.bagsAt||{}; r.bagsAt[station.id]=n; saveDB(DB); render(); }
/* @bag @render — the bag number pill on a line; empty until the piece has been bagged */
function bagChip(l){ return l.bag ? " <span class='pill' title='Bag'>🧺 bag "+factsEsc(l.bag)+"</span>" : ""; }
/* @reconcile @assemble — whether a piece was counted out at this station; counts are kept per station, so each one starts over */
function reconChecked(r, station, l){ return !!(r.recon && r.recon[station.id] && r.recon[station.id][l.id]); }
/* @reconcile @assemble — flips one piece's counted-out mark at this station; every mark must be on before the order can leave */
function reconToggle(r, station, l){ r.recon=r.recon||{}; r.recon[station.id]=r.recon[station.id]||{}; r.recon[station.id][l.id]=!r.recon[station.id][l.id]; saveDB(DB); render(); }
/* @garment @assemble — pieces rather than lines: adds up quantities, a missing one counting as 1 */
function pieceCount(lines){ return lines.reduce((s,l)=>s+(l.qty||1),0); }

/* @assemble @rack @screen — one screen for every production and staging station; flags, checklist and piece count must clear before work moves on */
function renderPipeline(app, station){
  app.innerHTML="<h2>"+factsEsc(station.label)+"</h2>";
  const recs=DB.records.filter(r=> r.status==="INPROGRESS" && linesAtStation(r, station.id).length);
  if(!recs.length){ const e=document.createElement("div"); e.className="empty card"; e.textContent="Nothing waiting."; app.appendChild(e); }
  eachOrder(recs, app, r=>{ const mine=linesAtStation(r, station.id); const c=document.createElement("div"); c.className="card";
    c.innerHTML="<div class='row'><b>#"+factsEsc(r.number)+"</b>"+whoseChip(r)+" <span class='pill'>"+statusWord(r)+"</span>"+clockChip(r)+storeChip(r)+tableChip(r)+"<span class='spacer'></span><span class='muted'>"+factsEsc(timeOf(r))+"</span></div>";
    let reconOk=true; const unseen=unseenFlags(r, mine, station.id);
    mine.forEach(l=>{ const row=document.createElement("div"); row.className="line"; const next=(l.path||[])[l.stage+1];
      const perfHtml=l.performer?" <span class='pill'>"+factsEsc(l.performer)+"</span>":"";
      if(station.reconcile){ const ck=reconChecked(r,station,l); if(!ck) reconOk=false; const cb=document.createElement("button"); cb.textContent=ck?"✓":"○"; cb.title="Count this piece out"; cb.style.cssText="padding:2px 9px;margin-right:4px"; if(ck) cb.className="sel"; cb.onclick=()=>reconToggle(r,station,l); row.appendChild(cb); }
      row.insertAdjacentHTML("beforeend","<span>"+l.qty+"× "+factsEsc(l.name)+(l.modLabel?" <small class='mods'>"+factsEsc(l.modLabel)+"</small>":"")+perfHtml+flagChips(l)+tagChip(l)+bagChip(l)+"</span><span class='spacer'></span><span class='muted'>"+(next?"→ "+factsEsc(next):"→ ready")+"</span>"); c.appendChild(row); });
    if(station.bag){ const bagged=mine.some(l=>l.bag); const bw=document.createElement("div"); bw.className="mgroup"; bw.innerHTML="<div class='lbl'>Assembly bags</div>";
      const bb=document.createElement("button"); bb.textContent=bagged?("🧺 Re-bag ("+((r.bagsAt&&r.bagsAt[station.id])||0)+" bag(s))"):("🧺 Bag these "+pieceCount(mine)+" piece(s)"); bb.onclick=()=>bagOrder(r,station); bw.appendChild(bb); c.appendChild(bw); }
    if(printOn()){ const pw=document.createElement("div"); pw.className="mgroup"; pw.innerHTML="<div class='lbl'>Print</div>";
      const pt=document.createElement("button"); pt.textContent="🖨 Ticket"; pt.onclick=()=>printDoc("ticket",docTicket(r),{storeId:r.storeId,number:r.number}); pw.appendChild(pt);
      const serial=mine.filter(l=>l.serialized); if(serial.length){ const pg=document.createElement("button"); pg.textContent="🖨 Tags ("+serial.length+")"; pg.style.marginLeft="6px"; pg.onclick=()=>serial.forEach(l=>printDoc("tag",docTag(r,l),{storeId:r.storeId,number:r.number,tag:l.tag})); pw.appendChild(pg); }
      const inbags=mine.filter(l=>l.bag); if(inbags.length){ const cnts={}; inbags.forEach(l=>cnts[l.bag]=(cnts[l.bag]||0)+1); const pb=document.createElement("button"); pb.textContent="🖨 Bag labels"; pb.style.marginLeft="6px"; pb.onclick=()=>Object.keys(cnts).forEach(n=>printDoc("bagLabel",docBagLabel(r,+n,cnts[n]),{storeId:r.storeId,number:r.number,bag:+n})); pw.appendChild(pb); }
      c.appendChild(pw); }
    // checklist-as-gate: steps at this station must all be done before the record can advance
    let checksOk=true;
    if(station.checklist && station.checklist.length){
      r.checks=r.checks||{}; const done=r.checks[station.id]||{};
      const wrap=document.createElement("div"); wrap.className="mgroup"; wrap.innerHTML="<div class='lbl'>Checklist (required)</div>";
      const opts=document.createElement("div"); opts.className="opts";
      station.checklist.forEach((step,i)=>{ const on=!!done[i]; if(!on) checksOk=false; const bb=document.createElement("button"); if(on) bb.className="sel"; bb.textContent=(on?"✓ ":"○ ")+step; bb.onclick=()=>{ r.checks=r.checks||{}; r.checks[station.id]=r.checks[station.id]||{}; r.checks[station.id][i]=!on; saveDB(DB); render(); }; opts.appendChild(bb); });
      wrap.appendChild(opts); c.appendChild(wrap);
    }
    if(station.reconcile){ const inN=pieceCount(mine), outN=pieceCount(mine.filter(l=>reconChecked(r,station,l))); const rc=document.createElement("div"); rc.className="muted"; rc.style.cssText="margin:6px 0"+(reconOk?"":";color:var(--bad)"); rc.textContent=outN+" of "+inN+" pieces counted out"+(reconOk?" ✓":" — count every piece to continue"); c.appendChild(rc); }
    if(unseen.length) seenButton(c, r, unseen, station.id);   // asked at each station, and again for a warning added later
    else { const b=document.createElement("button"); b.className="good"; b.textContent="Mark done here"; b.style.marginTop="10px"; b.disabled=!checksOk || (station.reconcile && !reconOk); b.onclick=()=>{ mine.forEach(l=>{ if(l.path[l.stage]===station.id) l.stage++; }); afterChange(r); render(); }; c.appendChild(b); }   // one already moved on by another screen stays where it is
    fixButton(c, r); app.appendChild(c); });
}

