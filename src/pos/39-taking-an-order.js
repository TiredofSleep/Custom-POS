/* @intake @order @catalog — the order screen: items, options, add-ons and the draft (src/pos/39-taking-an-order.js) */
/* ===================================== INTAKE ===================================== */
/* @intake @screen @catalog — builds the draft order: search or scan, item tiles, price edits, table, deposit, capacity hold, quick drop and saved quotes */
function renderIntake(app, station){
  if(!draft) draft = DRAFT.take() || { lines:[] };
  renderCustomerBar(app, station);
  // table selector — when a floor is configured, ring this check to a table (restaurants)
  if(FLOW.floor && (FLOW.floor.tables||[]).length){
    const tb=document.createElement("div"); tb.className="card"; tb.style.cssText="padding:8px 10px;margin-bottom:10px";
    const lbl=document.createElement("span"); lbl.className="muted"; lbl.style.marginRight="8px"; lbl.textContent="🍽 Table:"; tb.appendChild(lbl);
    const opts=document.createElement("div"); opts.className="opts"; opts.style.display="inline-flex"; opts.style.flexWrap="wrap";
    (FLOW.floor.tables||[]).forEach(t=>{ const b=document.createElement("button"); const open=tableOpenTotal(t.id); if(draft.tableId===t.id) b.className="sel";
      b.textContent=(t.label||t.id)+(open>0.0001?" · "+money(open):""); b.onclick=()=>{ draft.tableId=(draft.tableId===t.id?null:t.id); render(); }; opts.appendChild(b); });
    const none=document.createElement("button"); if(!draft.tableId) none.className="sel"; none.textContent="No table"; none.onclick=()=>{ draft.tableId=null; render(); }; opts.appendChild(none);
    tb.appendChild(opts); app.appendChild(tb);
  }
  const cat=document.createElement("div"); cat.innerHTML="<h2>New order</h2>";
  // search / barcode-scan box — shown for big menus or when a scanner is configured (keyboard-wedge types code + Enter)
  const tiles=[];
  const addItem=item=>{ const it=priceItem(item); if(!it) return;
    askLow(item, it, it=>needsConfig(it) ? (pending={item:it, choices:{}, addons:[], flags:[], performer:null}, render()) : addLine(it, {}, [], [], null)); };
  if(FLOW.catalog.length>5 || FLOW.endpoints.scan){
    const search=document.createElement("input"); search.id="catSearch"; search.placeholder="Search or scan…"; search.autocomplete="off"; search.style.cssText="width:100%;margin-bottom:10px";
    search.oninput=()=>{ const q=search.value.trim().toLowerCase(); tiles.forEach(({item,btn})=>{ const hay=(item.name+" "+(item.category||"")+" "+(item.barcode||item.sku||"")).toLowerCase(); btn.style.display=(!q||hay.includes(q))?"":"none"; }); };
    search.onkeydown=e=>{ if(e.key!=="Enter") return; const q=search.value.trim().toLowerCase(); if(!q) return;
      const exact=tiles.find(({item})=>String(item.barcode||item.sku||"").toLowerCase()===q && !item.__out);
      const vis=tiles.find(({btn,item})=>btn.style.display!=="none" && !item.__out);
      const hit=exact||vis; if(hit){ addItem(hit.item); } else { flash("No match for “"+search.value.trim()+"”"); } };
    cat.appendChild(search);
  }
  const grid=document.createElement("div"); grid.className="grid";
  FLOW.catalog.forEach(item=>{
    const b=document.createElement("button"); b.className="tile"; const rem=remainingOf(item); const out=is86(item)||isOutOfStock(item);
    item.__out=out;
    if(out) b.className="tile eightysix";
    const via=item.path.length?factsEsc(item.path.join(" → ")):"no prep";
    const priceLbl = item.customPrice ? "price at ring" : money(item.price)+(item.byWeight?" / "+(item.unit||"lb"):"");
    let sub = station.view.money?priceLbl+" · "+via:via;
    if(item.par!=null) sub += is86(item) ? " · <span class='pill x86'>86</span>" : " · "+rem+" left";
    if(tracksStock(item)) sub += isOutOfStock(item) ? " · <span class='pill x86'>out of stock</span>" : " · "+stockOnHand(item)+" in stock"+(isLowStock(item)?" <span class='pill flag'>low</span>":"");
    b.innerHTML = factsEsc(item.name) + "<small>"+sub+"</small>";
    b.disabled = out;
    b.onclick=()=> addItem(item);
    tiles.push({item, btn:b});
    grid.appendChild(b);
  });
  cat.appendChild(grid); app.appendChild(cat);

  if(pending) app.appendChild(configPanel(station));

  const c=document.createElement("div"); c.className="card";
  if(!draft.lines.length){ c.innerHTML="<div class='empty'>Tap items to build the order.</div>"; }
  else { draft.lines.forEach((l,idx)=>{ const row=document.createElement("div"); row.className="line";
      row.innerHTML="<span>"+l.qty+"× "+factsEsc(l.name)+(l.modLabel?" <small class='mods'>"+factsEsc(l.modLabel)+"</small>":"")+(l.performer?" <span class='pill'>"+factsEsc(l.performer)+"</span>":"")+tagChip(l)+"</span><span class='pill route'>"+factsEsc(((l.path||[]).join(' → ')||'—'))+"</span><span class='spacer'></span>"+(station.view.money?"<span>"+money(l.price*l.qty)+"</span>":"");
      if(station.view.money){   // quantity steppers + per-line price edit (haggling, custom items, ring 6 in one tap)
        const dec=document.createElement("button"); dec.textContent="−"; dec.title="one fewer"; dec.style.cssText="padding:2px 9px;margin-left:6px"; dec.onclick=()=>{ if(l.qty>1) l.qty--; else { logActivity("void", "removed "+l.name+" ("+money(l.price)+") from an unsent ticket", null, l.price); draft.lines.splice(idx,1); } render(); }; row.appendChild(dec);
        const inc=document.createElement("button"); inc.textContent="+"; inc.title="one more"; inc.style.cssText="padding:2px 9px;margin-left:4px"; inc.onclick=()=>{ if(l.list!=null && l.price<l.list){ const full=draft.lines.find(x=>x!==l && x.catId===l.catId && x.modLabel===l.modLabel && x.name===l.name && x.price===l.list && !x.serialized); if(full) full.qty++; else { const n={ ...l, id:"L"+Math.round(performance.now())+Math.floor(Math.random()*1e6), price:l.list, qty:1 }; delete n.priceBy; delete n.priceWhy; draft.lines.splice(draft.lines.indexOf(l)+1, 0, n); } } else l.qty++; render(); }; row.appendChild(inc);   // a yes for a lower price was for the ones that were there
        const pen=document.createElement("button"); pen.textContent="✎$"; pen.title="Set this line's price"; pen.style.cssText="padding:2px 8px;margin-left:4px"; pen.onclick=()=>{ const v=prompt("Price for "+l.name+" (each):", l.price); if(v==null) return; const n=v.trim()===""?NaN:+Number(v).toFixed(2); if(isNaN(n)||n<0){ flash("Enter a price"); return; } if(n===l.price || !bigOk(n)) return;
          const list=l.list!=null?l.list:l.price, set=(who, why)=>{ if(!draft.lines.includes(l)) return false; logActivity("override", "price of "+l.name+" changed "+money(l.price)+" → "+money(n)+" on an unsent ticket"+(why?": "+why:"")); l.list=list; l.price=n; delete l.priceBy; delete l.priceWhy; if(who){ l.priceBy=who.name; l.priceWhy=why; } render(); };
          if(n<list) withApproval("price", "Sell "+l.qty+"× "+l.name+" for "+money(n)+" instead of "+money(list), set); else set(); }; row.appendChild(pen);
      }
      if(l.serialized){ const tb=document.createElement("button"); tb.textContent="🏷 "+(l.tag||"tag"); tb.title="Scan / set the "+(l.tagLabel||"tag")+" on this unit"; tb.style.cssText="padding:2px 8px;margin-left:6px"; tb.onclick=()=>{ const v=prompt("Scan or type the "+(l.tagLabel||"tag")+" for this "+l.name+":", l.tag||""); if(v!=null&&v.trim()){ l.tag=v.trim(); render(); } }; row.appendChild(tb); }
      c.appendChild(row); });
    const tot=document.createElement("div"); tot.className="line"; tot.innerHTML="<b>Total</b><span class='spacer'></span><b>"+money(draft.lines.reduce((s,l)=>s+l.price*l.qty,0))+"</b>"; c.appendChild(tot); }
  app.appendChild(c);
  // deposit control (deposit-balance payment point)
  const dep = FLOW.endpoints.payment.deposit;
  if(dep && station.view.money && draft.lines.length){
    const amt=+(draft.lines.reduce((s,l)=>s+l.price*l.qty,0)*dep.pct/100).toFixed(2);
    ["cash"].concat((FLOW.endpoints.payment.tenders||[]).includes("card")?["card"]:[]).forEach(how=>{ const on=draft.takeDeposit===how, db=document.createElement("button"); if(on) db.className="sel"; db.style.marginRight="8px";
      db.textContent=(on?"✓ ":"")+"Take "+dep.pct+"% deposit "+money(amt)+" "+how;
      db.onclick=()=>{ draft.takeDeposit=on?null:how; render(); }; app.appendChild(db); });
  }
  // capacity & pacing: a live wait estimate, and a hard cap on orders in the queue
  let atCapacity=false;
  const cap=FLOW.capacity;
  if(cap){
    const active=DB.records.filter(r=>r.status==="INPROGRESS").length;
    atCapacity = active>=cap.max;
    const info=document.createElement("div"); info.className="muted"; info.style.margin="6px 0";
    info.textContent = atCapacity ? "⛔ At capacity ("+active+" in the queue) — hold new orders"
                                  : "~"+(active*cap.perOrderMins)+" min wait · "+active+" in the queue";
    app.appendChild(info);
  }
  const send=document.createElement("button"); send.className="primary"; send.textContent="Send order →"; send.disabled=!draft.lines.length||!!pending||atCapacity; send.onclick=sendDraft; app.appendChild(send);
  if(FLOW.stations.some(s=>s.type==="detail")){   // "drop now, detail later" — only when a detail station exists
    const qd=document.createElement("button"); qd.textContent="⛅ Quick drop (detail later)"; qd.style.marginLeft="8px"; qd.disabled=!!pending; qd.onclick=quickDrop; app.appendChild(qd);
  }
  // quotes / estimates: save the current draft to come back to, or load a saved one into the order
  if(FLOW.endpoints.quotes){
    const sq=document.createElement("button"); sq.textContent="Save as quote"; sq.style.margin="0 0 0 8px"; sq.disabled=!draft.lines.length||!!pending;
    sq.onclick=()=>{ freshDB(); DB.quoteSeq=(DB.quoteSeq||0)+1; DB.quotes.push({ id:"Q"+DB.quoteSeq, num:DB.quoteSeq, lines:draft.lines.map(l=>({...l})), customer:draft.customer||null, total:+draft.lines.reduce((s,l)=>s+l.price*l.qty,0).toFixed(2), createdAt:nowHM() }); draft={lines:[]}; saveDB(DB); render(); }; app.appendChild(sq);
    const quotes=DB.quotes||[];
    if(quotes.length){ const qc=document.createElement("div"); qc.className="card"; qc.style.marginTop="12px"; qc.innerHTML="<div class='row'><b>Saved quotes</b></div>";
      quotes.forEach(q=>{ const row=document.createElement("div"); row.className="line";
        row.innerHTML="<span>Quote #"+q.num+" · "+q.lines.length+" item(s) · "+money(q.total)+(q.customer?" <small class='muted'>"+factsEsc(q.customer.name||q.customer.phone)+"</small>":"")+"</span><span class='spacer'></span>";
        const load=document.createElement("button"); load.className="good"; load.textContent="Load"; load.style.padding="4px 10px";
        load.onclick=()=>{ draft={ lines:q.lines.map(l=>({...l, stage:0})), customer:q.customer||undefined }; freshDB(); DB.quotes=DB.quotes.filter(x=>x.id!==q.id); saveDB(DB); render(); }; row.appendChild(load);
        const del=document.createElement("button"); del.textContent="×"; del.style.padding="4px 10px"; del.style.marginLeft="6px"; del.onclick=()=>{ freshDB(); DB.quotes=DB.quotes.filter(x=>x.id!==q.id); saveDB(DB); render(); }; row.appendChild(del);
        qc.appendChild(row); });
      app.appendChild(qc); }
  }
}

/* @intake @render @catalog — modifiers, add-ons, flags and performer for the item being added; Add stays locked until every required choice is made */
function configPanel(station){
  const item=pending.item; const c=document.createElement("div"); c.className="card"; c.style.borderColor="var(--brand)";
  c.innerHTML="<b>"+factsEsc(item.name)+"</b>";
  (item.modifiers||[]).forEach((g,gi)=>{
    const wrap=document.createElement("div"); wrap.className="mgroup";
    wrap.innerHTML="<div class='lbl'>"+factsEsc(g.group)+(g.required?" (required)":"")+"</div>";
    const opts=document.createElement("div"); opts.className="opts";
    g.options.forEach(o=>{ const b=document.createElement("button"); if(pending.choices[g.group]&&pending.choices[g.group].name===o.name) b.className="sel";
      b.textContent=o.name+(o.price?" +"+money(o.price):""); b.onclick=()=>{ pending.choices[g.group]=o; render(); }; opts.appendChild(b); });
    wrap.appendChild(opts); c.appendChild(wrap);
  });
  if(item.addons&&item.addons.length){
    const wrap=document.createElement("div"); wrap.className="mgroup"; wrap.innerHTML="<div class='lbl'>Add-ons?</div>";
    const opts=document.createElement("div"); opts.className="opts";
    item.addons.forEach(a=>{ const on=pending.addons.some(x=>x.name===a.name); const b=document.createElement("button"); if(on) b.className="sel";
      b.textContent=(on?"✓ ":"+ ")+a.name+" "+money(a.price); b.onclick=()=>{ pending.addons = on?pending.addons.filter(x=>x.name!==a.name):[...pending.addons,a]; render(); }; opts.appendChild(b); });
    wrap.appendChild(opts); c.appendChild(wrap);
  }
  if(item.flags&&item.flags.length){
    const wrap=document.createElement("div"); wrap.className="mgroup"; wrap.innerHTML="<div class='lbl'>Flags</div>";
    const opts=document.createElement("div"); opts.className="opts";
    item.flags.forEach(f=>{ const on=pending.flags.includes(f); const b=document.createElement("button"); if(on) b.className="sel";
      b.textContent=(on?"✓ ⚠ ":"⚠ ")+f; b.onclick=()=>{ pending.flags = on?pending.flags.filter(x=>x!==f):[...pending.flags,f]; render(); }; opts.appendChild(b); });
    wrap.appendChild(opts);
    if(pending.flags.length){ const w=document.createElement("input"); w.className="flagwords"; w.maxLength=80; w.placeholder="Say more, for example: peanut"; w.style.cssText="margin-top:8px;width:min(100%,320px)"; w.value=pending.flagWords||""; w.oninput=()=>{ pending.flagWords=w.value; }; wrap.appendChild(w); }
    c.appendChild(wrap);
  }
  if(item.performer){
    const wrap=document.createElement("div"); wrap.className="mgroup"; wrap.innerHTML="<div class='lbl'>Performed by (required)</div>";
    const opts=document.createElement("div"); opts.className="opts";
    (FLOW.performers||[]).forEach(name=>{ const b=document.createElement("button"); if(pending.performer===name) b.className="sel"; b.textContent=name; b.onclick=()=>{ pending.performer=name; render(); }; opts.appendChild(b); });
    wrap.appendChild(opts); c.appendChild(wrap);
  }
  const reqMet=(item.modifiers||[]).every(g=>!g.required||pending.choices[g.group]) && (!item.performer || pending.performer);
  const add=document.createElement("button"); add.className="primary"; add.textContent="Add to order"; add.disabled=!reqMet; add.style.marginRight="8px";
  add.onclick=()=>{ const said=(pending.flagWords||"").trim(), flags=pending.flags.map((f,i)=>said && i===pending.flags.length-1?f+": "+said:f); addLine(item, pending.choices, pending.addons, flags, pending.performer); pending=null; render(); };
  const cancel=document.createElement("button"); cancel.textContent="Cancel"; cancel.onclick=()=>{ pending=null; render(); };
  c.appendChild(add); c.appendChild(cancel);
  return c;
}

