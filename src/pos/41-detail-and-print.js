/* @detail @print @receipt — the detail station, and tickets, tags and receipts (src/pos/41-detail-and-print.js) */
/* DETAIL STATION — itemize a "quick drop" order: reuses the intake catalog + config panel (via addLine's
   activeCart hook) to add/price/tag real pieces onto the dropped order, then "Done detailing" releases it
   onto its normal path. Generalizes a cleaner's quick→detail two-step to any drop-now/itemize-later trade. */
/* @detail @screen @order — lists dropped orders, then itemizes one with the intake catalog; Done releases it onto its normal path */
function renderDetail(app, station){
  if(editingId && !(DB.records||[]).find(r=>r.id===editingId)) editingId=null;
  const rec = editingId ? (DB.records||[]).find(r=>r.id===editingId) : null;
  if(!rec){
    app.innerHTML="<h2>"+factsEsc(station.label)+"</h2><p class='muted'>Orders dropped, waiting to be itemized.</p>";
    const undetailed=DB.records.filter(r=>r.undetailed && r.status!=="REFUNDED");
    if(!undetailed.length){ const e=document.createElement("div"); e.className="empty card"; e.textContent="Nothing waiting to detail."; app.appendChild(e); }
    eachOrder(undetailed, app, r=>{ const c=document.createElement("div"); c.className="card"; const cnt=r.dropCount||r.lines.length;
      c.innerHTML="<div class='row'><b>#"+factsEsc(r.number)+"</b>"+whoseChip(r)+storeChip(r)+clockChip(r)+"<span class='spacer'></span><span class='muted'>"+factsEsc(cnt)+" piece(s) dropped</span></div>";
      const open=document.createElement("button"); open.className="primary"; open.textContent="Detail this order"; open.style.marginTop="8px"; open.onclick=()=>{ editingId=r.id; pending=null; render(); }; c.appendChild(open);
      app.appendChild(c); });
    return;
  }
  app.innerHTML="<h2>Detailing #"+rec.number+"</h2>"+(rec.customer?"<p class='muted'>"+factsEsc(rec.customer.name)+" · "+factsEsc(rec.customer.phone)+"</p>":"")+(rec.dropCount?"<p class='muted'>"+factsEsc(rec.dropCount)+" piece(s) were dropped — itemize them below.</p>":"");
  const addItem=item=>{ const it=priceItem(item); if(!it) return;
    askLow(item, it, it=>needsConfig(it) ? (pending={item:it, choices:{}, addons:[], flags:[], performer:null}, render()) : addLine(it, {}, [], [], null)); };
  const grid=document.createElement("div"); grid.className="grid";
  FLOW.catalog.forEach(item=>{ if(is86(item)||isOutOfStock(item)) return; const b=document.createElement("button"); b.className="tile"; const pl=item.customPrice?"price at ring":money(item.price)+(item.byWeight?" / "+(item.unit||"lb"):""); b.innerHTML=factsEsc(item.name)+"<small>"+factsEsc(station.view.money?pl:((item.path||[]).join(' → ')||'no prep'))+"</small>"; b.onclick=()=>addItem(item); grid.appendChild(b); });
  app.appendChild(grid);
  if(pending) app.appendChild(configPanel(station));
  const c=document.createElement("div"); c.className="card";
  if(!rec.lines.length){ c.innerHTML="<div class='empty'>No pieces yet — tap items above.</div>"; }
  else rec.lines.forEach(l=>{ const row=document.createElement("div"); row.className="line";
    row.insertAdjacentHTML("beforeend","<span>"+l.qty+"× "+factsEsc(l.name)+(l.modLabel?" <small class='mods'>"+factsEsc(l.modLabel)+"</small>":"")+tagChip(l)+"</span><span class='spacer'></span>"+(station.view.money?"<span>"+money(l.price*l.qty)+"</span>":""));
    if(l.serialized){ const tb=document.createElement("button"); tb.textContent="🏷 "+(l.tag||"tag"); tb.title="Scan / set the "+(l.tagLabel||"tag"); tb.style.cssText="padding:2px 8px;margin-left:6px"; tb.onclick=()=>{ const v=prompt("Scan or type the "+(l.tagLabel||"tag")+" for this "+l.name+":", l.tag||""); if(v!=null&&v.trim()){ l.tag=v.trim(); saveDB(DB); render(); } }; row.appendChild(tb); }
    const rm=document.createElement("button"); rm.textContent="✕"; rm.title="Remove"; rm.style.cssText="padding:2px 8px;margin-left:6px"; rm.onclick=()=>{ rec.lines=rec.lines.filter(x=>x.id!==l.id); saveDB(DB); logActivity("void", "taken off at "+((boundStation()||{}).label||"Detail")+": "+l.name+" ("+money(l.price*(l.qty||1))+")", rec.number, l.price*(l.qty||1)); render(); }; row.appendChild(rm);
    c.appendChild(row); });
  app.appendChild(c);
  if(printOn() && rec.lines.some(l=>l.serialized)){ const pg=document.createElement("button"); pg.textContent="🖨 Print tags"; pg.style.marginRight="8px"; pg.onclick=()=>rec.lines.filter(l=>l.serialized).forEach(l=>printDoc("tag",docTag(rec,l),{storeId:rec.storeId,number:rec.number,tag:l.tag})); app.appendChild(pg); }
  const done=document.createElement("button"); done.className="good"; done.textContent="Done detailing"; done.disabled=!rec.lines.length||!!pending;
  done.onclick=()=>{ stampTax(rec); delete rec.undetailed; delete rec.dropCount; rec.detailedAt=nowHM(); rec.status=allComplete(rec)?"READY":"INPROGRESS"; if(rec.status==="READY"){ rec.readyTs=Date.now(); autoText(rec); } editingId=null; pending=null; saveDB(DB); render(); };
  app.appendChild(done);
  const back=document.createElement("button"); back.textContent="← Back"; back.style.marginLeft="8px"; back.onclick=()=>{ editingId=null; pending=null; render(); }; app.appendChild(back);
}
/* ===================================== PRINT SEAM =====================================
   One place all printing goes through. Renders a named text template (thermal-friendly) and hands it to the
   local print-agent hook (window.CUSTOMPOS_PRINT) if one is installed, else prints via the browser. Every job
   carries the ORDER's storeId so a multi-store shop routes each doc to that store's printer / colored paper —
   routing follows the ORDER, never the workstation (kernel invariant). Templates: ticket, tag (per serialized
   unit), bagLabel. Templated-print buttons are opt-in via FLOW.endpoints.print; the on-screen receipt Print is
   always available. Inert (no buttons) unless a flow turns it on. */
/* @print @settings — whether templated ticket, tag and bag label buttons show; off unless the flow turns print on, receipts print regardless */
function printOn(){ return !!(FLOW.endpoints && FLOW.endpoints.print); }
/* @print @agent — the local print agent's hook if one is installed on this computer, else null and the browser prints */
function printHook(){ return !PRACTICE.on && (typeof window!=="undefined" && typeof window.CUSTOMPOS_PRINT==="function") ? window.CUSTOMPOS_PRINT : null; }
/* @print @store @agent — the one door for templated prints: hands the job, with the order's store, to the print agent, else opens a browser print window */
function printDoc(kind, text, meta){ if(PRACTICE.on) text="*** PRACTICE, NOT REAL ***\n"+text;
  const job = Object.assign({ kind, text, biz:(FLOW.branding&&FLOW.branding.name)||"", storeName:(meta&&meta.storeId)?storeName(meta.storeId):"" }, meta||{});
  const hook = printHook();
  if(hook){ try{ hook(job); }catch(e){} return job; }                          // a print agent handles routing to the store's printer
  try{ const w=window.open("","_blank","width=360,height=640");
    if(w){ w.document.write("<pre style=\"font:12px/1.35 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;padding:10px\">"+String(text).replace(/&/g,"&amp;").replace(/</g,"&lt;")+"</pre>"); w.document.close(); w.focus(); w.print(); setTimeout(()=>{ try{ w.close(); }catch(_){}} ,150); }
    else { window.print(); }
  }catch(e){ try{ window.print(); }catch(_){} }
  return job;
}
/* @order @print — the promised-by time for printed tickets, blank unless the timer is due-date based; the shop's own date and time */
function dueDateText(r){ const due=r.ts?dueOf(r):0; return due?dayOf(due)+" "+hmOf(due):""; }
/* @print @garment — one ticket line as plain text: quantity, options, tag and bag number, never a price */
function docLineText(l){ return "  "+(l.qty||1)+"x "+l.name+(l.modLabel?" ("+l.modLabel+")":"")+(l.serialized&&l.tag?"  ["+(l.tagLabel||"Tag")+" "+l.tag+"]":"")+(l.bag?"  bag "+l.bag:"")+flagsOf(l).map(f=>"\n     !! "+String(f).toUpperCase()).join(""); }
/* @print @order — the work ticket as plain text: store, customer, pieces and promise time, with no prices */
function docTicket(r){
  const L=[]; L.push(((FLOW.branding&&FLOW.branding.name)||"Order").toUpperCase());
  if(storesOn()&&r.storeId){ L.push(storeName(r.storeId)); const aa=assembledAt(r); if(aa) L.push(aa); }
  L.push("Order #"+r.number+"   "+timeOf(r)); if(r.customer) L.push((r.customer.name||"")+"   "+(r.customer.phone||""));
  L.push("------------------------------"); (r.lines||[]).forEach(l=>L.push(docLineText(l)));
  L.push("------------------------------"); const dd=dueDateText(r); if(dd) L.push("Promised: "+dd);
  return L.join("\n");
}
/* @print @garment — the tag for one piece as plain text: order, customer, item, unit tag, bag and due time */
function docTag(r, l){
  const L=[]; if(storesOn()&&r.storeId) L.push(storeName(r.storeId));
  L.push("#"+r.number+(r.customer?"  "+r.customer.name:"")); L.push(l.name+(l.modLabel?" ("+l.modLabel+")":""));
  if(l.serialized&&l.tag) L.push((l.tagLabel||"Tag")+": "+l.tag); if(l.bag) L.push("Bag "+l.bag); const dd=dueDateText(r); if(dd) L.push("Due "+dd);
  return L.join("\n");
}
/* @print @bag — one bag's label as plain text, with its piece count and where it was assembled for a drop store */
function docBagLabel(r, bagNo, count){
  const L=[]; if(storesOn()&&r.storeId){ L.push(storeName(r.storeId)); const aa=assembledAt(r); if(aa) L.push(aa.toUpperCase()); }
  L.push("#"+r.number+(r.customer?"  "+r.customer.name:"")); L.push("BAG "+bagNo+"   ("+count+" piece"+(count===1?"":"s")+")");
  return L.join("\n");
}
/* @receipt @money @render — on-screen receipt with tax, tip and every tender, refunds as negatives; its Print button prints the page, not the print agent */
function receiptPanel(r){
  const sub=lineSubtotal(r), disc=recordDiscount(r), tax=recordTax(r), tip=r.tip||0, tot=recordTotal(r);
  const line=(l,v,b)=>"<div class='line'>"+(b?"<b>":"<span class='muted'>")+l+(b?"</b>":"</span>")+"<span class='spacer'></span>"+(b?"<b>":"<span>")+v+(b?"</b>":"</span>")+"</div>";
  const rows=r.lines.map(l=>"<div class='line'><span>"+l.qty+"× "+factsEsc(l.name)+(l.modLabel?" ("+factsEsc(l.modLabel)+")":"")+(l.serialized&&l.tag?" <small class='muted'>["+factsEsc((l.tagLabel||"Tag")+" "+l.tag)+"]</small>":"")+"</span><span class='spacer'></span><span>"+money(l.price*l.qty)+"</span></div>").join("");
  const hr="<hr style='border:none;border-top:1px dashed var(--line)'>";
  const totals=(disc||tax?line("Subtotal",money(sub)):"")+(disc?line("Discount","−"+money(disc)):"")+(tax?line(taxIncluded(r)?"Tax (incl.)":"Tax",money(tax)):"")+(tip?line("Tip",money(tip)):"")+line("Total",money(tot),true);
  const tenders=(r.tenders||[]).map(t=>line(factsEsc(t.type==="card"?cardLabel(t):String(t.type||"?")[0].toUpperCase()+String(t.type||"?").slice(1))+(t.deposit?" deposit":""), money(t.amount))).join("");
  const wrap=document.createElement("div"); wrap.className="card"; wrap.style.borderColor="var(--brand)"; wrap.id="receipt";
  wrap.innerHTML="<div class='center'><b>"+factsEsc(FLOW.branding.name)+"</b><div class='muted'>Order #"+factsEsc(r.number)+" · "+factsEsc(timeOf(r))+"</div>"+(r.customer&&r.customer.name?"<div>"+factsEsc(r.customer.name)+"</div>":"")+"</div>"+hr+rows+hr+totals+(tenders?hr+tenders:"")+(dueDateText(r) && !handedOver(r) && r.status!=="REFUNDED"?"<p class='center'>Promised for <b>"+factsEsc(dueDateText(r))+"</b></p>":"")+"<p class='center muted' style='margin-top:8px'>Thank you!</p>";
  const pr=document.createElement("button"); pr.className="primary"; pr.textContent="Print"; pr.onclick=()=>window.print(); wrap.appendChild(pr);
  return wrap;
}
