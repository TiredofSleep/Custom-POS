/* @report @ar @refund @screen — the Office screen, part 4 of 5: house accounts, regulars to win back, texts, and refunds (src/pos/24-office-4.js) */
  // ---- house accounts (A/R): who owes, with a record-payment to settle ----
  if((FLOW.endpoints.payment.tenders||[]).includes("account")){
    const owing=(DB.customers||[]).filter(c=>(c.balance||0)>0.0001);
    const totalAR=owing.reduce((s,c)=>s+(c.balance||0),0);
    const hc=document.createElement("div"); hc.className="card"; hc.innerHTML="<div class='row'><b>House accounts</b>"+(totalAR>0.0001?" <span class='pill flag'>"+money(totalAR)+" owed</span>":"")+"</div>";
    if(!owing.length){ const e=document.createElement("div"); e.className="muted"; e.textContent="No outstanding balances."; hc.appendChild(e); }
    (DB.customers||[]).filter(c=>(c.balance||0)<-0.0001).forEach(c=>{ const row=document.createElement("div"); row.className="line";   // refunded after they had paid it off; their next charge uses it up
      row.innerHTML="<span>"+factsEsc(c.name||c.phone)+" <small class='muted'>"+factsEsc(c.phone)+"</small></span><span class='spacer'></span><span class='muted'>"+money(-c.balance)+" credit</span>"; hc.appendChild(row); });
    owing.forEach(c=>{ const row=document.createElement("div"); row.className="line";
      row.innerHTML="<span>"+factsEsc(c.name||c.phone)+" <small class='muted'>"+factsEsc(c.phone)+"</small></span><span class='spacer'></span><span class='muted'>"+money(c.balance)+" owed</span>";
      const amt=document.createElement("input"); amt.type="number"; amt.placeholder="$"; amt.style.width="70px"; amt.style.margin="0 6px"; amt.className="arpay"; amt.dataset.phone=c.phone;
      amt.placeholder=(+c.balance).toFixed(2); amt.step="0.01"; amt.style.width="90px";
      const how=document.createElement("select"); how.className="arkind"; how.style.marginRight="6px"; accountPayKinds().forEach(k=>{ const o=document.createElement("option"); o.value=k; o.textContent=k; how.appendChild(o); });
      const pb=document.createElement("button"); pb.textContent="Record payment"; pb.style.padding="4px 10px"; const key=custKey(c), all=c.balance;   // left empty, they paid the lot
      pb.onclick=()=>{ if(tillTapped()) return; const why=payAccount(key, amt.value===""?all:amt.value, how.value); if(why){ flash(why); return; } TILL.at=performance.now(); render(); };   // a second tap finds the box empty, which means "the lot"
      row.appendChild(amt); row.appendChild(how); row.appendChild(pb); hc.appendChild(row); });
    (DB.customers||[]).filter(c=>c.acct && !c.acct.off).forEach(c=>{ const row=document.createElement("div"); row.className="line"; row.innerHTML="<span class='muted'>"+factsEsc(c.name||c.phone)+" may charge"+(c.acct.limit!=null?" up to "+money(c.acct.limit):"")+"</span><span class='spacer'></span>";
      const x=document.createElement("button"); x.textContent="Stop"; x.style.padding="4px 10px"; const key=custKey(c); x.onclick=()=>{ freshDB(); const now=(DB.customers||[]).find(y=>custKey(y)===key); if(!now) return; now.acct={ off:true, by:actingStaff()||"", ts:Date.now() }; saveDB(DB); logActivity("admin", (now.name||now.phone)+" may no longer charge to an account"); render(); }; row.appendChild(x); hc.appendChild(row); });
    const paid=[]; (DB.customers||[]).forEach(c=>linesOf(c.payments).forEach(p=>{ if(dayOf(p.ts)===day) paid.push({c, p}); })); paid.sort((a,b)=>a.p.ts-b.p.ts);
    if(paid.length){ const t=document.createElement("div"); t.className="muted"; t.style.marginTop="8px"; t.textContent="Payments "+(isToday?"today":"on "+day); hc.appendChild(t); }
    paid.forEach(({c, p})=>{ const row=document.createElement("div"); row.className="line arpaid"; row.innerHTML="<span>"+factsEsc(hmOf(p.ts)+" · "+(c.name||c.phone)+" · "+p.type+(p.by?" · "+p.by:""))+"</span><span class='spacer'></span><span"+(p.void?" class='muted'":"")+">"+money(p.amount)+(p.void?" taken back":"")+"</span>";
      if(!p.void && isToday){ const u=document.createElement("button"); u.className="link"; u.textContent="undo"; u.style.marginLeft="8px"; const key=custKey(c), label="Take back "+money(p.amount)+" from "+(c.name||c.phone);
        const go=who=>{ const why=voidAccountPay(key, p.id, who); if(why){ flash(why); return false; } }; u.onclick=()=>{ if(needsApproval("refund")) withApproval("refund", label, go); else if(confirm(label+"? Their balance goes back up.")){ go(null); render(); } }; row.appendChild(u); }
      hc.appendChild(row); });
    app.appendChild(hc);
  }
  // ---- win-back: regulars we haven't seen in a while — invite them back in one tap ----
  if(FLOW.endpoints.notify && (FLOW.endpoints.customer && FLOW.endpoints.customer.persist)){
    const lapsed=lapsedCustomers();
    if(lapsed.length){ const wb=document.createElement("div"); wb.className="card"; wb.innerHTML="<div class='row'><b>Win-back</b> <span class='pill'>"+lapsed.length+"</span><span class='spacer'></span><span class='muted'>not seen in "+winbackDays()+"+ days</span></div>";
      const tmpl=(FLOW.endpoints.winback && FLOW.endpoints.winback.message) || "We miss you at {biz}! Come see us soon.";
      lapsed.slice(0,12).forEach(({c,last})=>{ const days=Math.floor((Date.now()-last)/86400000); const row=document.createElement("div"); row.className="line";
        row.innerHTML="<span>"+factsEsc(c.name||c.phone)+" <small class='muted'>"+factsEsc(c.phone)+" · "+days+" days</small></span>"; const sp=document.createElement("span"); sp.className="spacer"; row.appendChild(sp);
        if(c.winbackSent){ const s=document.createElement("span"); s.className="muted"; s.textContent=c.winbackText?"Not sent. Text it yourself: “"+c.winbackText+"”":"✓ invited"; row.appendChild(s); }
        else { const ib=document.createElement("button"); ib.textContent=customSender()?"📱 Invite back":"✏️ Write invite"; ib.onclick=()=>{ const body=tmpl.replace(/\{name\}/g,c.name||"there").replace(/\{biz\}/g,FLOW.branding.name); const res=notifyAdapter().send(c.phone, body); if(res && (res.status==="sent"||res.status==="recorded")){ c.winbackSent=Date.now(); if(res.status==="sent") delete c.winbackText; else c.winbackText=body; saveDB(DB); render(); } else flash("Text failed"); }; row.appendChild(ib); }
        wb.appendChild(row); });
      app.appendChild(wb);
    }
  }
  // ---- texts that need a person: one that did not arrive, and what customers wrote back ----
  { const bad=(DB.records||[]).filter(r=>waitingHere(r)&&r.notified&&/^(failed|undelivered|unknown|stopped|cancelled)$/.test(r.notified.status||"")), quietly=notTold();
    if(bad.length || quietly.length || TEXTS.replies.length){ const tc=document.createElement("div"); tc.className="card"; tc.id="textsCard"; tc.innerHTML="<div class='row'><b>Texts</b></div>";
      const line=t=>{ const d=document.createElement("div"); d.className="line"; d.textContent=t; tc.appendChild(d); };
      bad.forEach(r=>line("#"+r.number+" "+((r.customer&&r.customer.name)||"")+": "+textWords(r.notified)));
      quietly.forEach(x=>line("#"+x.r.number+" "+(x.r.customer.name||"")+" was not told it is ready: "+x.why+". Call "+(x.r.customer.phone||"them")));
      if(TEXTS.replies.length){ const h=document.createElement("div"); h.className="muted"; h.style.marginTop="8px"; h.textContent="Customers wrote back"; tc.appendChild(h); TEXTS.replies.slice(0,20).forEach(t=>{ line(t.from+": “"+t.body+"” · "+new Date(t.at).toLocaleString()+(t.stopped?" · no longer texted":t.stop?" · They may be asking you to stop.":""));
        if(t.stop && !t.stopped){ const b=document.createElement("button"); b.textContent="Stop texting "+t.from; b.onclick=()=>{ b.disabled=true; textsAsk("/v2/text",{ stop:t.from }).then(()=>{ t.stopped=true; render(); }, ()=>{ b.disabled=false; flash("Not saved: the hub could not be reached. Try again."); }); }; tc.appendChild(b); } }); }
      app.appendChild(tc); } }
  // ---- refunds (back-office: reverse a paid order to its original tender) ----
  const fc=document.createElement("div"); fc.className="card"; fc.innerHTML="<div class='row'><b>Fix an order</b></div><div class='muted' style='margin:2px 0 8px'>Void an order, undo a wrong payment, or give an order to the right customer. Any order, by its number.</div>";
  { const num=document.createElement("input"); num.id="fixNumber"; num.placeholder="Order number"; num.style.width="130px"; const go=document.createElement("button"); go.textContent="Find it"; go.style.marginLeft="8px"; go.onclick=()=>{ const v=num.value.trim().replace(/^#/,"").toUpperCase(), hit=DB.records.filter(r=>!r.deleted && String(r.number).toUpperCase()===v).slice(-1)[0]; if(hit) fixBox(hit.id); else flash("No order has that number here"); }; num.onkeydown=e=>{ if(e.key==="Enter") go.onclick(); }; fc.append(num, go); app.appendChild(fc); }
  const refundable=DB.records.filter(r=>(r.status==="PAID"||r.status==="CLOSED") && recordPaid(r)>0.0001);
  const rc=document.createElement("div"); rc.className="card"; rc.innerHTML="<div class='row'><b>Refund an order</b></div>";
  if(!refundable.length){ const e=document.createElement("div"); e.className="muted"; e.textContent="No paid orders to refund."; rc.appendChild(e); }
  refundable.forEach(r=>{ const tl=[...new Set((r.tenders||[]).filter(t=>!t.refund).map(t=>t.type))].join(", ");
    const wrap=document.createElement("div"); wrap.style.cssText="border-top:1px solid var(--line);padding-top:8px;margin-top:8px";
    const row=document.createElement("div"); row.className="line";
    row.innerHTML="<span>#"+factsEsc(r.number)+" · "+money(recordPaid(r))+" left <small class='muted'>"+factsEsc(tl)+"</small></span><span class='spacer'></span>";
    const rb=document.createElement("button"); rb.className="danger"; rb.textContent="Refund"; rb.style.padding="4px 10px";
    const live=()=>DB.records.find(x=>x.id===r.id);   // a sync may replace every order while a PIN is typed: refund the live one, never the copy this button was drawn from
    rb.onclick=()=>{ if(needsApproval("refund")){ withApproval("refund","Refund #"+r.number+" "+money(recordPaid(r)),(who, why)=>{ const o=live(), held=o&&cents(recordPaid(o)); if(!o) return false; if(!refundRecord(o)) return cents(recordPaid(o))!==held?"only part of it went back":false; if(who){ o.refundBy=who.name; o.refundWhy=why; } saveDB(DB); }); } else { if(!confirm("Refund #"+r.number+" "+money(recordPaid(r))+" to "+tl+"?")) return; refundRecord(live()); saveDB(DB); render(); } };
    row.appendChild(rb); wrap.appendChild(row);
    // line-level return: tick the items coming back, refund just their share
    const active=r.lines.filter(l=>!l.returned);
    if(active.length){ const picks=[];
      active.forEach(l=>{ const lab=document.createElement("label"); lab.style.cssText="display:inline-flex;align-items:center;gap:5px;margin:4px 10px 0 0;font-size:13px";
        const cb=document.createElement("input"); cb.type="checkbox"; cb.className="retline"; cb.dataset.rec=r.id; cb.dataset.line=l.id;
        lab.appendChild(cb); lab.appendChild(document.createTextNode(l.qty+"× "+l.name+" "+money(l.price*l.qty))); wrap.appendChild(lab); picks.push({cb, id:l.id}); });
      const retBtn=document.createElement("button"); retBtn.textContent="Return selected"; retBtn.style.cssText="padding:4px 10px;margin-top:6px;display:block";
      retBtn.onclick=()=>{ const ids=picks.filter(x=>x.cb.checked).map(x=>x.id); if(!ids.length){ flash("Tick the items to return"); return; } if(needsApproval("refund")){ withApproval("refund","Return items on #"+r.number,()=>{ const o=live(), held=o&&cents(recordPaid(o)); return returnLines(o, ids)!==false || (!!o && cents(recordPaid(o))!==held && "only part of it went back"); }); } else if(confirm("Give the money back for "+ids.length+" item"+(ids.length>1?"s":"")+" on #"+r.number+"?")){ returnLines(live(), ids); } };
      wrap.appendChild(retBtn);
    }
    const ret=r.lines.filter(l=>l.returned); if(ret.length){ const rr=document.createElement("div"); rr.className="muted"; rr.style.marginTop="4px"; rr.textContent="Returned: "+ret.map(l=>l.name).join(", "); wrap.appendChild(rr); }
    rc.appendChild(wrap); });
  app.appendChild(rc);
