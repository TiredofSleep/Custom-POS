/* @report @drawer @employee @inventory — the Office screen, part 3 of 5: the drawer, labor, tips, safety reports and stock (src/pos/23-office-3.js) */
  // ---- cash drawer count ----
  const dc=document.createElement("div"); dc.className="card";
  const drawerStore=(storesOn()&&reportStore)||"", taken=byTender.cash||0, counts=drawerCounts(day, drawerStore), before=(DB.drawerCounts||[]).filter(d=>(d.store||"")===drawerStore).slice(-1)[0];
  dc.innerHTML="<div class='row'><b>Cash drawer</b></div>"+L("Cash taken", money(taken))+"<div class='line'><b>Expected cash</b><span class='spacer'></span><b id='cashExpected'></b></div>"
    +(byTender.deposit?"<div class='muted'>"+money(byTender.deposit)+" in older deposits is not counted here: they were saved without saying cash or card.</div>":"");
  const began=drawerLine("start", day, drawerStore), start=document.createElement("input"), flt=document.createElement("div"); flt.className="fld"; start.id="cashStart"; start.type="number"; start.min="0"; start.step="0.01"; start.placeholder="$"; start.style.width="100px"; start.value=began?began.amount:before&&before.start?before.start:"";
  const setStart=()=>{ if(start.value==="" || !(+start.value>=0)){ flash("Enter what is in the drawer"); return false; } saveDrawerLine("start", day, drawerStore, start.value); logActivity("money", "the drawer started with "+money(+start.value)+(day===todayStr()?"":" on "+day), null, +start.value); return true; };
  if(began){ const t=document.createElement("span"); t.textContent="At the start: "+money(began.amount)+", saved at "+(dayOf(began.ts)===day?"":dayOf(began.ts)+" ")+hmOf(began.ts)+(began.by?" by "+began.by:"")+" "; const b=document.createElement("button"); b.className="link"; b.textContent="Change the start"; b.onclick=()=>{ const v=prompt("What was in the drawer at the start?", began.amount); if(v===null || v.trim()==="" || !(+v>=0)) return; const go=(who, why)=>{ start.value=+v; setStart(); if(why) logActivity("admin", "the drawer's start was changed from "+money(began.amount)+" to "+money(+v)+": "+why); render(); }; if(needsApproval("data")) withApproval("data", "Change what the drawer started with, from "+money(began.amount)+" to "+money(+v), go); else go(); }; flt.append(t, b); }
  else { flt.innerHTML="<span class='flab'>In the drawer at the start</span>"; const b=document.createElement("button"); b.textContent="Save the start"; b.style.marginLeft="10px"; b.onclick=()=>{ if(setStart()) render(); }; flt.append(start, b); }
  dc.appendChild(flt);
  const should=()=>cents(start.value)+cents(taken), showDue=()=>{ dc.querySelector("#cashExpected").textContent=money(should()/100); };
  const cnt=document.createElement("div"); cnt.className="fld"; cnt.innerHTML="<span class='flab'>Counted</span>";
  const inp=document.createElement("input"); inp.id="cashCount"; inp.type="number"; inp.placeholder="$"; inp.style.width="100px"; const why=document.createElement("input"); why.id="cashWhy"; why.placeholder="Why is it off?"; why.maxLength=120; why.style.cssText="width:180px;margin-left:10px;display:none";
  const diff=document.createElement("span"); diff.className="muted"; diff.style.marginLeft="10px";
  const compare=()=>{ showDue(); if(inp.value===""){ diff.textContent=""; why.style.display="none"; return; } const off=cents(inp.value)-should(); diff.textContent=overShort(off); diff.style.color=off===0?"var(--good)":"var(--warn)"; why.style.display=off?"":"none"; };
  inp.oninput=compare; start.oninput=compare; showDue();
  const keep=document.createElement("button"); keep.textContent="Save count"; keep.style.marginLeft="10px"; keep.onclick=()=>{ if(inp.value==="" || !(+inp.value>=0) || !(+start.value>=0)){ flash("Enter what you counted"); return; } const off=cents(inp.value)-should(); if(off && !why.value.trim()){ flash("It is "+overShort(off)+". Say why, or that you do not know, then save it."); why.focus(); return; } if(!began && start.value!=="") setStart(); saveDrawerCount(day, drawerStore, start.value, taken, inp.value, off?why.value.trim():""); render(); };
  cnt.append(inp, why, keep, diff); dc.appendChild(cnt);
  counts.forEach(d=>{ const off=cents(d.counted)-cents(d.expected), row=document.createElement("div"); row.className="line drawercount"; row.textContent="Counted "+money(d.counted)+" at "+(dayOf(d.ts)===day?"":dayOf(d.ts)+" ")+hmOf(d.ts)+(d.by?" by "+d.by:"")+": "+overShort(off)+(off?" (expected "+money(d.expected)+")":"")+(d.why?": "+d.why:""); if(off) row.style.color="var(--warn)"; dc.appendChild(row); });
  if((FLOW.endpoints.payment.tenders||[]).includes("card") && payAdapter().machine){ const reg=byTender.card||0, last=drawerLine("cards", day, drawerStore), f=document.createElement("div"), n=document.createElement("input"), b=document.createElement("button"); f.className="fld"; f.innerHTML="<span class='flab'>Your card machine's total for the day</span>"; n.id="cardTotal"; n.type="number"; n.step="0.01"; n.placeholder="$"; n.style.width="100px"; b.textContent="Save card total"; b.style.marginLeft="10px";
    b.onclick=()=>{ if(n.value==="" || !Number.isFinite(+n.value)){ flash("Enter the total your card machine shows"); return; } saveDrawerLine("cards", day, drawerStore, n.value, { expected:cents(reg)/100 }); logActivity("money", "card machine total "+money(+n.value)+", "+overShort(cents(n.value)-cents(reg)), null, +n.value); render(); }; f.append(n, b); dc.appendChild(f);
    if(last){ const off=cents(last.amount)-cents(reg), row=document.createElement("div"); row.className="line cardcount"; row.textContent="Card machine "+money(last.amount)+" at "+(dayOf(last.ts)===day?"":dayOf(last.ts)+" ")+hmOf(last.ts)+(last.by?" by "+last.by:"")+": "+overShort(off)+(off?" (the register has "+money(reg)+")":""); if(off) row.style.color="var(--warn)"; dc.appendChild(row); } }
  if(SYNC.on){ const m=document.createElement("div"); m.className="muted"; m.style.marginTop="4px"; m.textContent="Expected cash covers every register in the shop. Counts are kept on this computer."; dc.appendChild(m); }
  app.appendChild(dc);
  // ---- labor: hours off the time clock (closes the loop with the timeclock station) ----
  hoursCard(app);
  const work=dayWork(day), missed=isToday?(DB.punches||[]).filter(missedOut):[], shifts=(DB.punches||[]).filter(p=>p.out && dayOf(p.inTs)===day && !toCheck(p));
  if(work.length || missed.length){
    const laborCost=work.reduce((s,w)=>s+w.cost,0), on=isToday?(DB.punches||[]).filter(pn=>!pn.out&&!missedOut(pn)):[];   // paid time = clocked minus unpaid breaks
    const lc=document.createElement("div"); lc.className="card"; lc.innerHTML="<div class='row'><b>Labor — paid hours "+(isToday?"today":"that day")+"</b></div>";
    work.forEach(w=>{ lc.innerHTML+=L(factsEsc(w.name), w.hours.toFixed(2)+" h"); });   /* skeptic 11/1: a punch's name is the hub's on a hub — text, never HTML */
    lc.innerHTML+=L("Total hours", work.reduce((s,w)=>s+w.hours,0).toFixed(2)+" h", true) + (on.length?"<div class='muted' style='margin-top:4px'>Some staff are still on the clock"+(on.some(onBreak)?" (some on break)":"")+".</div>":"");
    missed.forEach(m=>{ lc.innerHTML+="<div class='muted' style='margin-top:4px;color:var(--warn)'>"+factsEsc(m.name)+" never clocked out of the shift that began "+dayOf(m.inTs)+". It counts for no hours or tips until that is put right.</div>"; });
    { const rows=document.createElement("div"); shifts.forEach(p=>{ const row=document.createElement("div"), b=document.createElement("button"); row.className="line"; const s=document.createElement("span"); s.className="muted"; s.textContent=p.name+" "+hmOf(p.inTs)+" to "+hmOf(p.outTs)+(p.fix?" (changed by "+(p.fix.by||"?")+(p.fix.ok?", signed":", not signed yet")+")":""); const sp=document.createElement("span"); sp.className="spacer"; b.className="link"; b.textContent="Put right"; b.onclick=()=>hoursBox(p); row.append(s, sp, b); rows.appendChild(row); }); lc.rows=rows; }
    // labor cost + labor as a share of sales — the number that tells an owner if payroll is sustainable
    if(laborCost>0){ lc.innerHTML+=L("Labor cost", money(laborCost), true);
      if(net>0){ const pct=laborCost/net*100; const target=(FLOW.labor&&FLOW.labor.targetLaborPct)||30; const hot=pct>target+10;
        lc.innerHTML+="<div class='line'><span>Labor as % of sales</span><span class='spacer'></span><span"+(hot?" style='color:var(--bad);font-weight:600'":"")+">"+pct.toFixed(0)+"%"+(hot?" ⚠ high":"")+"</span></div>";
        lc.innerHTML+="<div class='muted' style='margin-top:2px'>"+(hot?"Payroll is eating a big share of sales today — a slow day or heavy staffing.":"A common healthy target is around "+target+"%.")+"</div>"; }
    }
    if(lc.rows) lc.appendChild(lc.rows); app.appendChild(lc);
  }
  // ---- tip pool: share the day's tips across everyone who worked, by hours (fair + transparent) ----
  if(tipPoolOn() && tips>0){ const share=splitTips(work, tips);
    const tp=document.createElement("div"); tp.className="card"; tp.innerHTML="<div class='row'><b>Tip pool — shared by hours</b></div>";
    if(work.length){ work.forEach(w=>{ tp.innerHTML+=L(factsEsc(w.name)+" <span class='muted'>("+w.hours.toFixed(2)+" h)</span>", money(share[w.id]||0)); }); tp.innerHTML+=L("Pool total", money(tips), true); }
    else tp.innerHTML+="<div class='muted'>Tips collected, but no clocked hours to share them by.</div>";
    app.appendChild(tp);
  }
  // ---- worker safety: incident log — open reports first, with acknowledge (urgent panic alerts flagged) ----
  const incs=(DB.incidents||[]).slice().sort((a,b)=>(b.ts||0)-(a.ts||0));
  if(incs.length){ const open=incs.filter(i=>!i.ack);
    const ic=document.createElement("div"); ic.className="card"; ic.innerHTML="<div class='row'><b>Safety incidents</b>"+(open.length?" <span class='pill flag'>"+open.length+" open</span>":"")+"</div>";
    incs.slice(0,8).forEach(i=>{ const row=document.createElement("div"); row.className="line";
      row.innerHTML="<span>"+(i.urgent?"🆘 ":"")+"<b>"+factsEsc(i.type)+"</b> — "+factsEsc(i.name)+" · "+factsEsc(i.day)+" "+factsEsc(i.at)+(i.note?" · "+factsEsc(i.note):"")+(i.ack?" <span class='muted'>✓ ack</span>":"")+"</span>";   /* skeptic 11/1: as text — the name may be the hub's, the note is typed by anyone */
      if(!i.ack){ const sp=document.createElement("span"); sp.className="spacer"; row.appendChild(sp); const a=document.createElement("button"); a.textContent="Acknowledge"; a.onclick=()=>ackIncident(i.id); row.appendChild(a); }
      ic.appendChild(row); });
    app.appendChild(ic);
  }
  // ---- inventory: on-hand + reorder list, with reason-coded adjustments (receive / waste / transfer / recount) ----
  const tracked=FLOW.catalog.filter(tracksStock);
  if(tracked.length){
    const low=tracked.filter(isLowStock);
    const ic=document.createElement("div"); ic.className="card"; ic.innerHTML="<div class='row'><b>Stock</b>"+(low.length?" <span class='pill flag'>"+low.length+" to reorder</span>":"")+"</div>";
    tracked.forEach(item=>{ const oh=stockOnHand(item); const row=document.createElement("div"); row.className="line";
      const status=isOutOfStock(item)?"<span class='pill x86'>out</span>":isLowStock(item)?"<span class='pill flag'>low</span>":"";
      row.innerHTML="<span>"+factsEsc(item.name)+" "+status+"</span><span class='spacer'></span><span class='muted'>"+oh+" on hand</span>";
      const qty=document.createElement("input"); qty.type="number"; qty.placeholder="qty"; qty.style.width="60px"; qty.style.margin="0 6px"; qty.className="rcv"; qty.dataset.cat=item.id;
      const sel=document.createElement("select"); sel.className="rcvreason"; Object.keys(STOCK_REASONS).forEach(rz=>{ const o=document.createElement("option"); o.value=rz; o.textContent=rz; sel.appendChild(o); });
      const rb=document.createElement("button"); rb.textContent="Apply"; rb.style.padding="4px 10px"; rb.style.marginLeft="6px";
      rb.onclick=()=>adjustStock(item, qty.value, sel.value);
      row.appendChild(qty); row.appendChild(sel); row.appendChild(rb); ic.appendChild(row); }); onlyHere(ic);
    // recent adjustments (audit trail for waste / transfers / recounts)
    const log=(DB.adjustLog||[]).filter(a=>a.day===day && a.reason!=="Receive");
    if(log.length){ const lg=document.createElement("div"); lg.className="muted"; lg.style.marginTop="8px"; lg.innerHTML="<b>Adjustments</b>";
      log.slice(-8).forEach(a=>{ const d=document.createElement("div"); d.textContent=a.at+" · "+a.name+" · "+a.reason+" "+(a.delta>0?"+":"")+a.delta; lg.appendChild(d); }); ic.appendChild(lg); }
    app.appendChild(ic);
  }
