/* @pickup @money @screen — the checkout, part 1 of 2: a press at the till, the order's card, tips, discount, ID check (src/pos/42-checkout-1.js) */
/* ===================================== CHECKOUT ===================================== */
/* A PRESS AT THE TILL — the screen may be older than the order: the other register can take the money while this one is typing. So a press looks the order up again, and does nothing but say so when
   it is no longer what the screen shows. And for a moment after money is taken, no button takes any: a second tap must not pay a second share, or close the order. */
const TILL={ at:0, wait:900 };
/* @money @order — what the buttons on an order's card were drawn from: when this differs, the card is out of date */
function tillSeen(r){ const c=customerOf(r.customer)||{}; return JSON.stringify([r.status, recordTotal(r), recordBalance(r), (r.tenders||[]).length, c.gift||0, c.points||0, (cardOpen(r)||{}).key]); }
/* @money @validate — true for a moment after a payment was taken: the press is a second tap. It is said, and the screen drawn again, so nobody thinks it counted */
function tillTapped(){ if(!TILL.at || Math.abs(performance.now()-TILL.at)>=TILL.wait) return false; flash("One moment, a payment was just taken. Press again if you meant it."); render(); return true; }
/* @money @order @card — what a button on an order's card does: act on the order as it is now, or say that it has changed. Once money came in or the order moved on, the next moment's presses are ignored, counted from when the work was done: a slow computer hands over the second tap late */
function tillPress(r, act){ const id=r.id, seen=tillSeen(r); let out; return (...more)=>{ if(tillTapped()) return false; freshDB(); const now=(DB.records||[]).find(x=>x.id===id);
  if(!now || tillSeen(now)!==seen){ flash("Order #"+r.number+" was changed on another computer. Look at it again before you go on."); cashPad=null; render(); return false; }
  const was=[now.status, (now.tenders||[]).length].join(); try{ out=act(now, ...more); } finally{ if([now.status, (now.tenders||[]).length].join()!==was) TILL.at=performance.now(); } return out; }; }
/* @money @screen @card — pickup and payment: tips, discounts, tax area, ID check before any tender, split, cash, card, house account, then close and text */
function renderCheckout(app, station){
  const h=document.createElement("h2"); h.textContent=station.type==="central"?"Ready for pickup":station.label; app.appendChild(h);
  moneyOffCard(app); const recs=DB.records.filter(r=> r.status==="READY"||r.status==="PAID"||(r.status!=="REFUNDED"&&!r.deleted&&cardOpen(r)));
  if(!recs.length){ const e=document.createElement("div"); e.className="empty card"; e.textContent="No orders ready to check out."; app.appendChild(e); }
  eachOrder(recs, app, r=>{ const c=document.createElement("div"); c.className="card"; const bal=recordBalance(r);
    c.innerHTML="<div class='row'><b>#"+factsEsc(r.number)+"</b>"+whoseChip(r)+" <span class='pill'>"+statusWord(r)+"</span>"+(r.deliveredAt?" <span class='pill route'>delivered</span>":clockChip(r))+storeChip(r)+tableChip(r)+"<span class='spacer'></span><span class='muted'>"+factsEsc(timeOf(r))+"</span></div>";
    r.lines.forEach(l=>{ const row=document.createElement("div"); row.className="line"; row.innerHTML="<span>"+l.qty+"× "+factsEsc(l.name)+(l.modLabel?" <small class='mods'>"+factsEsc(l.modLabel)+"</small>":"")+flagChips(l)+"</span><span class='spacer'></span><span>"+money(l.price*l.qty)+"</span>"; c.appendChild(row); });
    if(r.status==="READY"||r.status==="PAID"){ const f=document.createElement("div"), i=document.createElement("input"), id=r.id; f.className="fld"; f.innerHTML="<span class='flab'>Where is it?</span>"; i.className="place"; i.maxLength=40; i.placeholder="shelf, rail, bay"; i.style.width="140px"; i.value=r.place||""; i.onchange=()=>{ freshDB(); const now=(DB.records||[]).find(x=>x.id===id); if(now){ now.place=i.value.trim(); saveDB(DB); } }; f.appendChild(i); c.appendChild(f); }
    // tax area (destination sales tax): for delivery, tax at the delivery address's rate, not the shop's.
    // Shown only when tax zones are configured; "Shop" = the base (origin) rate.
    if(FLOW.endpoints.tax && Array.isArray(FLOW.endpoints.tax.zones) && FLOW.endpoints.tax.zones.length && r.status==="READY"){
      const wrap=document.createElement("div"); wrap.className="mgroup"; wrap.innerHTML="<div class='lbl'>Tax area <span class='muted'>(delivery destination)</span></div>";
      const sel=document.createElement("select"); sel.style.cssText="padding:6px;min-width:180px";
      const base=+(FLOW.endpoints.tax.rate||0);
      const mkOpt=(val,label)=>{ const o=document.createElement("option"); o.value=val; o.textContent=label; if((r.taxZone||"")===val) o.selected=true; sel.appendChild(o); };
      mkOpt("", "Here at the shop — "+(base*100).toFixed(2)+"%");
      FLOW.endpoints.tax.zones.forEach(z=>mkOpt(z.name, z.name+" — "+((+z.rate||0)*100).toFixed(2)+"%"));
      sel.onchange=tillPress(r, r=>{ const v=sel.value; if(v) r.taxZone=v; else delete r.taxZone; stampTax(r, true); logActivity("money", "tax area set to "+(v||"shop")+" ("+(orderTaxRate(r)*100).toFixed(2)+"%)", r.number); saveDB(DB); render(); });
      wrap.appendChild(sel); c.appendChild(wrap);
    }
    // tip UI (money-math): presets on the service subtotal, attributed to the provider
    const tipCfg=FLOW.endpoints.payment.tip;
    if(tipCfg && r.status==="READY"){
      const base=r.lines.filter(l=>l.performer).reduce((s,l)=>s+l.price*l.qty,0) || recordTotal(r);
      const wrap=document.createElement("div"); wrap.className="mgroup"; wrap.innerHTML="<div class='lbl'>Tip</div>";
      const opts=document.createElement("div"); opts.className="opts";
      tipCfg.presets.forEach(p=>{ const amt=+(base*p/100).toFixed(2); const on=Math.abs((r.tip||0)-amt)<0.005; const b=document.createElement("button"); if(on) b.className="sel"; b.textContent=p+"% "+money(amt); b.onclick=tillPress(r, r=>{ r.tip=amt; r.tipTo=firstPerformer(r); saveDB(DB); render(); }); opts.appendChild(b); });
      const no=document.createElement("button"); if(!r.tip) no.className="sel"; no.textContent="No tip"; no.onclick=tillPress(r, r=>{ r.tip=0; r.tipTo=null; saveDB(DB); render(); }); opts.appendChild(no);
      wrap.appendChild(opts); c.appendChild(wrap);
    }
    // round up for charity (opt-in) — offer to round the total up to the next dollar for a local cause
    const ru=FLOW.endpoints.payment.roundUp;
    if(ru && r.status==="READY"){ const cause=(ru.cause)||"a local cause";
      const base=+(recordTotal(r)-(r.roundUp||0)).toFixed(2); const up=+(Math.ceil(base)-base).toFixed(2);
      const wrap=document.createElement("div"); wrap.className="mgroup"; wrap.innerHTML="<div class='lbl'>Round up for "+factsEsc(cause)+"</div>";
      const opts=document.createElement("div"); opts.className="opts";
      if(r.roundUp){ const done=document.createElement("div"); done.className="muted"; done.textContent="♥ Rounded up "+money(r.roundUp)+" for "+cause+" — thank you!"; wrap.appendChild(done);
        const clr=document.createElement("button"); clr.textContent="Undo"; clr.onclick=tillPress(r, r=>{ delete r.roundUp; saveDB(DB); render(); }); opts.appendChild(clr);
      } else if(up>0.0001){ const b=document.createElement("button"); b.textContent="♥ Round up to "+money(Math.ceil(base))+" (+"+money(up)+")"; b.onclick=tillPress(r, r=>{ r.roundUp=up; saveDB(DB); render(); }); opts.appendChild(b);
        const no=document.createElement("button"); no.textContent="No thanks"; no.onclick=tillPress(r, r=>{ r.roundUp=0; saveDB(DB); render(); }); opts.appendChild(no);
      } else { const b=document.createElement("button"); b.textContent="♥ Add $1 for "+cause; b.onclick=tillPress(r, r=>{ r.roundUp=1; saveDB(DB); render(); }); opts.appendChild(b); }
      wrap.appendChild(opts); c.appendChild(wrap);
    }
    // discounts (opt-in per flow)
    if(FLOW.endpoints.discounts && r.status==="READY"){
      const wrap=document.createElement("div"); wrap.className="mgroup"; wrap.innerHTML="<div class='lbl'>Discount</div>";
      const coupons=Array.isArray(FLOW.endpoints.discounts)?FLOW.endpoints.discounts:null;
      if(coupons){   // named coupon codes: type a code to apply its % or $ off
        const box=document.createElement("div"); box.className="opts";
        const inp=document.createElement("input"); inp.id="couponCode"; inp.placeholder="Coupon code"; inp.style.width="140px"; if(r.coupon) inp.value=r.coupon;
        const apply=document.createElement("button"); apply.textContent="Apply"; apply.onclick=tillPress(r, r=>{ const code=(inp.value||"").trim().toUpperCase(); const co=coupons.find(x=>String(x.code).toUpperCase()===code); if(!co){ flash("No such coupon"); return; } r.discount = co.pct ? +(lineSubtotal(r)*co.pct/100).toFixed(2) : (co.amount||0); r.coupon=co.code; delete r.discBy; delete r.discWhy; logActivity("discount", "coupon "+co.code+" applied (−"+money(r.discount)+")", r.number, r.discount); saveDB(DB); render(); });
        const clr=document.createElement("button"); clr.textContent="Clear"; clr.onclick=tillPress(r, r=>{ r.discount=0; delete r.coupon; delete r.discBy; delete r.discWhy; saveDB(DB); render(); });
        box.appendChild(inp); box.appendChild(apply); box.appendChild(clr); wrap.appendChild(box);
        if(r.coupon){ const ap=document.createElement("div"); ap.className="muted"; ap.style.marginTop="4px"; ap.textContent="✓ "+r.coupon+" applied"; wrap.appendChild(ap); }
      } else {
        const opts=document.createElement("div"); opts.className="opts";
        const mk=(lab,fn,on)=>{ const bb=document.createElement("button"); if(on) bb.className="sel"; bb.textContent=lab; const act=tillPress(r, (r, who, why)=>{ fn(r); delete r.coupon; delete r.discBy; delete r.discWhy; if((r.discount||0)>0){ if(who){ r.discBy=who.name; r.discWhy=why; } logActivity("discount", lab+" (−"+money(r.discount)+")"+(why?": "+why:""), r.number, r.discount); } saveDB(DB); render(); }), off={ ...r }; fn(off);
          bb.onclick=()=>tooMuchOff(r, off.discount||0)?withApproval("discount", lab+" on #"+r.number+" (−"+money(off.discount)+")", act):act(); opts.appendChild(bb); };
        mk("10% off", r=>{ r.discount=+(lineSubtotal(r)*0.10).toFixed(2); }, Math.abs((r.discount||0)-lineSubtotal(r)*0.10)<0.005 && r.discount);
        mk("$5 off", r=>{ r.discount=5; }, r.discount===5);
        mk("None", r=>{ r.discount=0; }, !r.discount);
        wrap.appendChild(opts);
      }
      c.appendChild(wrap);
    }
    if(r.tip){ const tl=document.createElement("div"); tl.className="line"; tl.innerHTML="<span class='muted'>Tip"+(r.tipTo?" → "+factsEsc(r.tipTo):"")+"</span><span class='spacer'></span><span>"+money(r.tip)+"</span>"; c.appendChild(tl); }
    // redemptions: gift card balance + loyalty points (both attached to the customer)
    if(r.customer && r.status==="READY" && bal>0.0001){
      const cust=customerOf(r.customer)||{}; const loy=FLOW.endpoints.loyalty;
      if((cust.gift||0)>0 && !r.giftUsed && !r.giftPaid){ const amt=Math.min(cust.gift, bal); const b=document.createElement("button"); b.textContent="Pay with gift card "+money(amt); b.style.margin="8px 8px 0 0"; b.onclick=tillPress(r, r=>{ addTender(r, {type:"gift",amount:amt}); r.giftPaid=amt; logActivity("money", "gift card "+money(amt), r.number); saveDB(DB); render(); }); c.appendChild(b); }
      if(loy && (cust.points||0)>=loy.redeemPoints && !r.redeemPts && !r.ptsPaid){ const worth=Math.min(loy.redeemValue, bal); const b=document.createElement("button"); b.textContent="Redeem "+loy.redeemPoints+" pts (−"+money(worth)+")"; b.style.margin="8px 8px 0 0"; b.onclick=tillPress(r, r=>{ addTender(r, {type:"loyalty",amount:worth,pts:loy.redeemPoints}); r.ptsPaid=loy.redeemPoints; logActivity("money", "redeemed "+loy.redeemPoints+" pts (−"+money(worth)+")", r.number); saveDB(DB); render(); }); c.appendChild(b); }
    }
    (r.tenders||[]).filter(t=>t.type==="card").forEach(t=>{ const cl=document.createElement("div"); cl.className="line"; cl.innerHTML="<span class='muted'>"+factsEsc(cardLabel(t))+"</span><span class='spacer'></span><span>"+money(t.amount)+"</span>"; c.appendChild(cl); });
    // totals: subtotal / discount / tax (shown when either applies)
    const sub=lineSubtotal(r), disc=recordDiscount(r), tax=recordTax(r);
    const totLine=(lab,val)=>{ const d=document.createElement("div"); d.className="line"; d.innerHTML="<span class='muted'>"+lab+"</span><span class='spacer'></span><span>"+val+"</span>"; c.appendChild(d); };
    if(disc||tax){ totLine("Subtotal", money(sub)); }
    if(disc){ totLine("Discount", "−"+money(disc)); }
    if(tax){ const hasZones=FLOW.endpoints.tax&&Array.isArray(FLOW.endpoints.tax.zones)&&FLOW.endpoints.tax.zones.length; const suffix=hasZones?(" ("+(orderTaxRate(r)*100).toFixed(2)+"%"+(r.taxZone?" · "+factsEsc(r.taxZone):"")+")"):""; totLine((taxIncluded(r)?"Tax (incl.)":"Tax")+suffix, money(tax)); }
    const t=document.createElement("div"); t.className="line"; t.innerHTML="<b>Balance</b><span class='spacer'></span><b>"+money(bal)+"</b>"; c.appendChild(t);
    if(cardOpen(r) && r.status!=="REFUNDED"){ cardBox(c, r); fixButton(c, r); app.appendChild(c); return; }
    if(r.status==="READY"&&bal>0.0001){ const paid=recordPaid(r);
      // age-restricted gate: if the order has 21+/18+ items, block payment until the ID is checked
      const ageReq=orderAgeReq(r);
      if(ageReq && !r.ageVerified){
        const gate=document.createElement("div"); gate.className="mgroup"; gate.style.cssText="border:1px solid var(--bad);border-radius:8px;padding:10px;margin-top:10px";
        gate.innerHTML="<div style='color:var(--bad);font-weight:700'>⚠ Age-restricted order</div><div class='muted'>This order has items that require the customer to be "+ageReq+"+. Check a photo ID before selling.</div>";
        const ok=document.createElement("button"); ok.className="primary"; ok.style.marginTop="8px"; ok.textContent="✓ ID checked — customer is "+ageReq+"+";
        ok.onclick=tillPress(r, r=>{ const st=boundStation(); const at=nowHM();
          r.ageVerified={ req:ageReq, at, day:todayStr(), station:(st&&st.label)||"" };   // defensible record: what was required, when, at which station
          DB.ageLog=DB.ageLog||[]; DB.ageLog.push({ number:r.number, req:ageReq, at, day:todayStr(), station:(st&&st.label)||"" });
          logActivity("idcheck", "ID checked — customer verified "+ageReq+"+", r.number);
          saveDB(DB); render(); });
        gate.appendChild(ok);
        c.appendChild(gate); fixButton(c, r); app.appendChild(c); return;   // no tenders until verified
      }
