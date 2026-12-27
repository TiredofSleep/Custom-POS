/* @pickup @money @card — the checkout, part 2 of 2: splitting, cash, card, account, handing over, and the receipt (src/pos/43-checkout-2.js) */
      // split the check evenly N ways (opt-in) — each tap takes one equal share until the balance clears
      if(FLOW.endpoints.payment.split){
        const wrap=document.createElement("div"); wrap.className="mgroup"; wrap.innerHTML="<div class='lbl'>Split evenly</div>";
        const opts=document.createElement("div"); opts.className="opts";
        [2,3,4].forEach(n=>{ const bb=document.createElement("button"); if(r.splitWays===n) bb.className="sel"; bb.textContent=n+" ways"; bb.onclick=tillPress(r, r=>{ r.splitWays=n; r.splitShare=+(recordTotal(r)/n).toFixed(2); saveDB(DB); render(); }); opts.appendChild(bb); });
        const no=document.createElement("button"); if(!r.splitWays) no.className="sel"; no.textContent="No split"; no.onclick=tillPress(r, r=>{ delete r.splitWays; delete r.splitShare; saveDB(DB); render(); }); opts.appendChild(no);
        wrap.appendChild(opts); c.appendChild(wrap);
        if(r.splitWays){ const paidShares=Math.round((recordTotal(r)-bal)/r.splitShare); const info=document.createElement("div"); info.className="muted"; info.style.margin="4px 0"; info.textContent=r.splitWays+" shares · "+money(r.splitShare)+" each · "+paidShares+" of "+r.splitWays+" paid"; c.appendChild(info); }
      }
      const payAmt = r.splitWays ? Math.min(r.splitShare, bal) : bal;
      const label = r.splitWays ? "Take share " : (paid>0?"Take balance ":"Take payment ");
      const b=document.createElement("button"); b.className="primary"; b.textContent=label+money(payAmt)+" cash"; b.style.marginTop="10px"; b.onclick=tillPress(r, r=>{ addTender(r, {type:"cash",amount:payAmt}); logActivity("money", "cash "+money(payAmt), r.number); settleOrder(r); cashPad=null; saveDB(DB); render(); }); c.appendChild(b);
      // make change: enter what the customer handed over and see the change due (the cash-drawer moment)
      const mc=document.createElement("button"); mc.textContent="＄ Make change"; mc.style.margin="10px 0 0 8px"; mc.onclick=()=>{ cashPad={ recId:r.id, received:payAmt }; render(); }; c.appendChild(mc);
      if((FLOW.endpoints.payment.tenders||[]).includes("card")){
        const cb=document.createElement("button"); cb.textContent=(r.splitWays?"Share by card ":"Pay by card ")+money(payAmt); cb.style.margin="10px 0 0 8px";
        cb.onclick=tillPress(r, r=>cardStart(r, payAmt));
        c.appendChild(cb);
      }
      // house account: put it on the customer's tab (A/R) — settles the order now, they pay it later
      if((FLOW.endpoints.payment.tenders||[]).includes("account") && r.customer && r.customer.phone){
        const ab=document.createElement("button"); ab.textContent="Charge to account "+money(payAmt); ab.style.margin="10px 0 0 8px";
        const charge=tillPress(r, (r, who, why, on)=>{ const cu=customerOf(r.customer); if(on && cu) cu.acct={ limit:on.limit, by:who.name, ts:Date.now() }; addTender(r, {type:"account",amount:payAmt}); logActivity("money", "charged to account "+money(payAmt)+(r.customer?" · "+r.customer.name:"")+(why?": "+why:"")+(on?". From now on they may charge"+(on.limit!=null?" up to "+money(on.limit):""):""), r.number); settleOrder(r); saveDB(DB); render(); return on?"They may charge from now on"+(on.limit!=null?", up to "+money(on.limit):", with no limit"):undefined; });
        ab.onclick=()=>{ if(String(r.customer.phone).replace(/\D/g,"").length<7){ flash("An account needs a real phone number, so the shop can ask for its money"); return; } const cu=customerOf(r.customer)||{}, stop=acctStop(cu, payAmt); if(!stop){ charge(); return; }
          withApproval("account", "Charge "+money(payAmt)+" to "+(r.customer.name||r.customer.phone)+", who "+stop, charge, { extra:add=>{ const l=add("label",{},"display:block;margin:4px 0 10px"), on=document.createElement("input"), max=document.createElement("input"); on.type="checkbox"; on.id="yesFrom"; max.type="number"; max.id="yesLimit"; max.min=0; max.step="1"; max.style.width="90px"; max.placeholder="no limit"; if(cu.acct && cu.acct.limit!=null) max.value=cu.acct.limit; l.append(on, " They may charge from now on, up to $ ", max); return ()=>on.checked?{ limit:max.value.trim()===""?null:Math.max(0,+max.value||0) }:undefined; } }); }; c.appendChild(ab);
      }
      // cash change-making: enter amount tendered, see change due, then take the cash
      if(cashPad && cashPad.recId===r.id){
        const pad=document.createElement("div"); pad.className="mgroup"; pad.style.cssText="border:1px solid var(--line);border-radius:8px;padding:10px;margin-top:10px"; pad.innerHTML="<div class='lbl'>Cash — amount tendered</div>";
        const row=document.createElement("div"); row.style.cssText="display:flex;align-items:center;gap:8px;flex-wrap:wrap";
        const inp=document.createElement("input"); inp.id="cashRecv"; inp.type="number"; inp.step="0.01"; inp.value=cashPad.received; inp.style.width="110px";
        inp.oninput=()=>{ cashPad.received=Number(inp.value)||0; const cd=document.getElementById("changeDue"); if(cd) cd.textContent="Change due "+money(Math.max(0,cashPad.received-payAmt)); const cf=document.getElementById("cashConfirm"); if(cf) cf.disabled=cashPad.received<payAmt-0.0001; };
        row.appendChild(inp);
        [["Exact",payAmt],["Next $",Math.ceil(payAmt)],["$20",20],["$50",50],["$100",100]].forEach(([lab,val])=>{ if(lab!=="Exact" && val<payAmt-0.0001) return; const cbtn=document.createElement("button"); cbtn.textContent=lab; cbtn.onclick=()=>{ cashPad.received=+(+val).toFixed(2); render(); }; row.appendChild(cbtn); });
        pad.appendChild(row);
        const cd=document.createElement("div"); cd.id="changeDue"; cd.style.cssText="font-size:18px;font-weight:700;margin:8px 0"; cd.textContent="Change due "+money(Math.max(0,(cashPad.received||0)-payAmt)); pad.appendChild(cd);
        const conf=document.createElement("button"); conf.id="cashConfirm"; conf.className="primary"; conf.textContent="✓ Take "+money(payAmt); conf.disabled=(cashPad.received||0)<payAmt-0.0001;
        conf.onclick=tillPress(r, r=>{ if(!cashPad) return; const recv=+(cashPad.received||payAmt).toFixed(2); const chg=+(recv-payAmt).toFixed(2); addTender(r, { type:"cash", amount:payAmt, tendered:recv, change:chg }); logActivity("money", "cash "+money(payAmt)+" (tendered "+money(recv)+", change "+money(chg)+")", r.number); settleOrder(r); cashPad=null; saveDB(DB); render(); }); pad.appendChild(conf);
        const cx=document.createElement("button"); cx.textContent="Cancel"; cx.style.marginLeft="8px"; cx.onclick=()=>{ cashPad=null; render(); }; pad.appendChild(cx);
        c.appendChild(pad);
      }
    }
    else if(overButtons(c, r)){}   // more came in than it costs: settle that first
    else if(r.status==="READY"){ const b=document.createElement("button"); b.className="good"; b.textContent="Complete (paid)"; b.style.marginTop="10px"; const act=tillPress(r, (r, who, why)=>{ if(who){ r.discBy=who.name; r.discWhy=why; } settleOrder(r); saveDB(DB); render(); }); b.onclick=()=>freeRide(r)?withApproval("zero", "Complete #"+r.number+" for $0.00", act):act(); c.appendChild(b); }   // fully covered by deposit/gift/loyalty
    else if(r.status==="PAID"){ const b=document.createElement("button"); b.className="good"; b.textContent="Done — close"; b.style.marginTop="10px"; b.onclick=tillPress(r, r=>{ keepSale(r); r.status="CLOSED"; noteSale(r); saveDB(DB); render(); }); c.appendChild(b); }
    const rb=document.createElement("button"); rb.textContent=receiptOpen[r.id]?"Hide receipt":"🧾 Receipt"; rb.style.margin="10px 0 0 8px"; rb.onclick=()=>{ receiptOpen[r.id]=!receiptOpen[r.id]; render(); }; c.appendChild(rb);
    // notify: text the customer their order is ready (with no sender connected it only writes the message for staff to send)
    if(FLOW.endpoints.notify && r.customer && r.customer.phone && !r.deliveredAt && (r.status==="READY"||r.status==="PAID")){
      if(!r.notified){ const nb=document.createElement("button"); nb.textContent=textingOn()?"📱 Text ready":"✏️ Write ready text"; nb.style.margin="10px 0 0 8px";
        if(hubTexts() && !textAgreed(r)){ const q=document.createElement("div"); q.className="muted"; q.style.marginTop="8px"; q.textContent="Before the first text, ask: “"+TEXT_ASK+"”"; c.appendChild(q); nb.textContent="They said yes, text them"; }
        nb.onclick=()=>{ if(hubTexts()){ if(!textAgreed(r)){ freshDB(); const now=DB.records.find(x=>x.id===r.id); if(now) keepCustomer({...now.customer, textOk:textAnswer(true)}); saveDB(DB); } textReady(r.id); return; } const body=composeNotify(r); const res=notifyAdapter().send(r.customer.phone, body); if(res.status==="sent"||res.status==="recorded"){ r.notified={ to:res.to, body:res.body, sent:res.status==="sent" }; saveDB(DB); render(); } else { flash("Text failed"); } }; c.appendChild(nb); }
      else if(r.notified.status){ const nl=document.createElement("div"); nl.className="muted"; nl.style.marginTop="8px"; nl.textContent=textWords(r.notified)+": “"+r.notified.body+"”"; c.appendChild(nl);
        if(/^(failed|cancelled)$/.test(r.notified.status) && r.status==="READY" && hubTexts()){ const ab=document.createElement("button"); ab.textContent="Try the text again"; ab.style.marginTop="6px"; ab.onclick=()=>textReady(r.id); c.appendChild(ab); } }
      else { const nl=document.createElement("div"); nl.className="muted"; nl.style.marginTop="8px"; const went=r.notified.sent===undefined?textingOn():r.notified.sent; nl.textContent=(went?"✓ Texted "+r.notified.to:"Not sent. Text this to "+r.notified.to+" yourself")+": “"+r.notified.body+"”"; c.appendChild(nl); }
    }
    if(receiptOpen[r.id]) c.appendChild(receiptPanel(r));
    fixButton(c, r); app.appendChild(c); });
  const closed=DB.records.filter(r=>r.status==="CLOSED").length;
  if(closed){ const f=document.createElement("p"); f.className="muted center"; f.textContent=closed+" order(s) completed today."; app.appendChild(f); }
}

