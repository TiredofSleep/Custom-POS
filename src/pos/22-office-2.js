/* @report @money @screen — the Office screen, part 2 of 5: sales, how today went, margin, expenses, top items and busy hours (src/pos/22-office-2.js) */
  // multi-store: scope the whole report to one store, with an all-stores roll-up when viewing "All"
  if(storesOn()){
    const chips=document.createElement("div"); chips.className="opts"; chips.style.margin="0 0 10px";
    const mk=(id,label)=>{ const b=document.createElement("button"); if((reportStore||"")===(id||"")) b.className="sel"; b.textContent=label; b.onclick=()=>{ reportStore=id; render(); }; chips.appendChild(b); };
    mk(null,"All stores"); storeList().forEach(s=>mk(s.id, s.name)); app.appendChild(chips);
    if(!reportStore){   // roll-up: net sales + orders per store (only when more than one store rang today)
      const per=daySales(day).stores;
      const ids=Object.keys(per);
      if(ids.length>1){ const rc=document.createElement("div"); rc.className="card"; rc.innerHTML="<div class='row'><b>By store</b> <span class='muted'>net sales "+(isToday?"today":day)+"</span></div>";
        let tot=0, to=0; ids.sort((a,b)=>per[b].net-per[a].net).forEach(sid=>{ tot+=per[sid].net; to+=per[sid].orders; const row=document.createElement("div"); row.className="line"; row.innerHTML="<span>🏬 "+factsEsc(storeName(sid)||sid)+" <span class='muted'>· "+per[sid].orders+" order(s)</span></span><span class='spacer'></span><span>"+money(per[sid].net)+"</span>"; rc.appendChild(row); });
        const t=document.createElement("div"); t.className="line"; t.innerHTML="<b>All stores</b> <span class='muted'>· "+to+" order(s)</span><span class='spacer'></span><b>"+money(tot)+"</b>"; rc.appendChild(t); app.appendChild(rc); }
    }
  }
  const L=(lab,val,bold)=>"<div class='line'>"+(bold?"<b>":"<span>")+lab+(bold?"</b>":"</span>")+"<span class='spacer'></span>"+(bold?"<b>":"<span>")+val+(bold?"</b>":"</span>")+"</div>";
  moneyOffCard(app, true);
  const gone=DB.movedOut && (DB.movedOut.list||[DB.movedOut]).find(x=>dayEnds(day)[0]<x.before); if(gone){ const m=document.createElement("div"); m.className="card"; m.textContent="Orders this old were moved to a file on "+dayOf(gone.at)+". The figures below leave them out; the file"+(SYNC.on?", and your hub,":"")+" has them."; app.appendChild(m); }
  // ---- daily sales summary: sales and tax by the owner's rule for when a sale counts, money by the day it came in ----
  const onCash=saleRule(dayEnds(day)[1]-1)==="cash", scope=storesOn()&&reportStore, cash=dayMoney(day, scope), byTender=cash.by, sales=daySales(day, scope), { net, tax, disc, items, orders, byCat, byItem, byHour }=sales, tips=sales.tip, cogs=sales.cost, roundUp=sales.up;
  const refunds=cash.back;   // what really went back that day, whole order or part
  const onAccount=byTender.account||0;   // charged to house accounts today — money owed, not money collected
  const collected=Object.keys(byTender).filter(k=>!/^(account|gift|loyalty)$/.test(k))   // a gift card's money came in when it was sold, and points never were money
    .reduce((s,k)=>s+byTender[k],0);
  // ---- "how today went": one plain-language verdict fusing sales, margin, and labor — the first thing an owner sees ----
  if(isToday && (orders||refunds||collected)){
    const laborCost=dayLaborCost(day);
    const haveCost=FLOW.catalog.some(i=>+i.cost>0); const marginPct = (haveCost&&net>0)? (net-cogs)/net*100 : null;
    const laborPct = (laborCost>0&&net>0)? laborCost/net*100 : null;
    const opEx=dayExpenseTotal(day); const netProfit = net - (haveCost?cogs:0) - laborCost - opEx;   // full picture: down to net
    const target=(FLOW.labor&&FLOW.labor.targetLaborPct)||30;
    const concerns=[]; if(laborPct!=null && laborPct>target+10) concerns.push("labor is running high"); if(marginPct!=null && marginPct<20) concerns.push("margins are thin"); if(refunds>collected*0.15 && refunds>0) concerns.push("lots of refunds"); if(netProfit<0 && (opEx>0||laborCost>0)) concerns.push("spending outran sales");
    const good = !concerns.length && net>0;
    const verdict = net<=0 ? "Quiet so far today." : good ? "Solid day." : "Worth a look — "+concerns.join(", ")+".";
    const bits=[money(collected)+" in"]; if(marginPct!=null) bits.push(marginPct.toFixed(0)+"% margin"); if(laborPct!=null) bits.push("labor "+laborPct.toFixed(0)+"% of sales"); if(opEx>0||laborCost>0) bits.push((netProfit>=0?"+":"−")+money(Math.abs(netProfit))+" net");
    const hd=document.createElement("div"); hd.className="card"; hd.style.cssText="border-left:4px solid "+(net<=0?"var(--line)":good?"var(--good,#2ea043)":"var(--warn,#c99a12)")+";padding-left:14px";
    hd.innerHTML="<div style='font-size:18px;font-weight:700'>"+verdict+"</div><div class='muted' style='margin-top:2px'>"+bits.join(" · ")+"</div>";
    app.appendChild(hd);
  }
  const waiting=isToday && !onCash ? DB.records.filter(r=>r.status==="PAID" && !handedOver(r) && !(scope && r.storeId!==scope)) : [];
  const sum=document.createElement("div"); sum.className="card";
  sum.innerHTML="<div class='row'><b>Sales summary</b></div>"
    + L("Orders", String(orders)) + L("Items sold", String(items))
    + L("Net sales", money(net)) + (disc>0.004?L("Discounts","−"+money(disc)):"") + L("Sales tax", money(tax)) + (tips?L("Tips", money(tips)):"") + (refunds?L("Refunds","−"+money(refunds)):"")
    + (sales.gift?L("Gift cards sold", money(sales.gift)):"") + (onCash&&sales.old?L("Older balances paid", money(sales.old)):"") + (Math.abs(sales.over)>0.004?L("Paid too much, not a sale", money(sales.over)):"")
    + L("Total collected", money(collected), true) + (cash.accounts?L("Of that, paid on house accounts", money(cash.accounts)):"") + (byTender.gift?L("Paid with gift cards", money(byTender.gift)):"") + (byTender.loyalty?L("Paid with points", money(byTender.loyalty)):"") + (onAccount?L("On account (A/R)", money(onAccount)):"")
    + (waiting.length?L("Paid, not picked up yet", waiting.length+" · "+money(waiting.reduce((s,r)=>{ const p=saleParts(r).p; return s+p.net+p.tax; },0)/100)):"")
    + "<div class='muted' style='margin-top:4px;font-size:13px'>"+(onCash ? "Cash basis: a sale and its tax count on the day they are paid."+(onAccount?" What went on account counts when the account is paid.":"")+(sales.old?" Older balances were not rung up here, so the tax in them is not known.":"")
      : "A sale and its tax count on the day the order is picked up or handed over, paid or not. Money and tips count on the day they come in."+(waiting.length?" An order that is paid but still here counts when it goes out: press Done on it.":""))
    +(sales.gift?" A gift card is not a sale until it is used.":"")+"</div>";
  app.appendChild(sum);
  // ---- community: charity round-ups collected today (only when the round-up option is on) ----
  if(FLOW.endpoints.payment.roundUp && roundUp>0){ const cause=(FLOW.endpoints.payment.roundUp.cause)||"a local cause";
    const cc=document.createElement("div"); cc.className="card"; cc.innerHTML="<div class='row'><b>Community ♥</b></div>"+L("Rounded up for "+factsEsc(cause), money(roundUp), true)+"<div class='muted' style='margin-top:2px'>Collected from customers who chose to round up — set it aside to donate.</div>";
    app.appendChild(cc);
  }
  // ---- gross margin: what's left after the cost of what you sold (only when items carry a cost) ----
  if(FLOW.catalog.some(i=>+i.cost>0) && net>0){ const gross=net-cogs; const margin=gross/net*100;
    const pc=document.createElement("div"); pc.className="card";
    pc.innerHTML="<div class='row'><b>Gross margin</b></div>"+L("Net sales", money(net))+L("Cost of goods","−"+money(cogs))+L("Gross profit", money(gross), true)
      +"<div class='line'><span>Margin</span><span class='spacer'></span><span"+(margin<0?" style='color:var(--bad);font-weight:600'":"")+">"+margin.toFixed(0)+"%</span></div>"
      +"<div class='muted' style='margin-top:2px'>"+(margin<0?"You're selling below cost today — check pricing or waste.":"What's left to cover rent, labor, and everything else.")+"</div>";
    app.appendChild(pc);
  }
  // ---- expenses: the overhead behind the counter (supplies, rent, utilities…), so the picture reaches NET profit ----
  const exList=dayExpenses(day), exTotal=dayExpenseTotal(day); const byExCat={}; exList.forEach(e=>{ byExCat[e.category||"other"]=(byExCat[e.category||"other"]||0)+(+e.amount||0); });
  const ex=document.createElement("div"); ex.className="card";
  const exHead=document.createElement("div"); exHead.innerHTML="<div class='row'><b>Expenses</b><span class='spacer'></span><span class='muted'>"+(isToday?"today":day)+"</span></div>"; ex.appendChild(exHead);
  if(isToday){   // entry form (built as DOM so its Add handler survives — never rebuild the card via innerHTML+= after this)
    const form=document.createElement("div"); form.className="row"; form.style.cssText="gap:6px;flex-wrap:wrap;margin:4px 0 8px";
    const amt=document.createElement("input"); amt.type="number"; amt.placeholder="$ amount"; amt.style.width="120px";
    const cat=document.createElement("select"); expenseCats().forEach(c=>{ const o=document.createElement("option"); o.value=c; o.textContent=c[0].toUpperCase()+c.slice(1); cat.appendChild(o); });
    const ven=document.createElement("input"); ven.type="text"; ven.placeholder="vendor / note"; ven.style.minWidth="140px";
    const add=document.createElement("button"); add.className="primary"; add.textContent="Add"; add.onclick=()=>{ if(addExpense(amt.value, cat.value, ven.value, "")) render(); else flash("Enter an amount"); };
    [amt,cat,ven,add].forEach(el=>form.appendChild(el)); ex.appendChild(form);
  }
  if(exList.length){
    const sumBox=document.createElement("div"); let sh="";
    Object.keys(byExCat).sort((a,b)=>byExCat[b]-byExCat[a]).forEach(k=>{ sh+=L(factsEsc(k[0].toUpperCase()+k.slice(1)),"−"+money(byExCat[k])); });
    sh+=L("Total expenses","−"+money(exTotal), true); sumBox.innerHTML=sh; ex.appendChild(sumBox);
    const det=document.createElement("div"); det.style.marginTop="6px";
    exList.slice().sort((a,b)=>b.ts-a.ts).forEach(e=>{ const row=document.createElement("div"); row.className="line"; row.style.fontSize="13px";
      row.innerHTML="<span class='muted'>"+factsEsc(e.category||"other")+(e.vendor?" · "+factsEsc(e.vendor):"")+"</span><span class='spacer'></span><span>"+money(e.amount)+"</span>";
      if(isToday){ const v=document.createElement("button"); v.textContent="void"; v.className="link"; v.style.marginLeft="8px"; v.onclick=()=>{ voidExpense(e.id); render(); }; row.appendChild(v); }
      det.appendChild(row); });
    ex.appendChild(det);
  } else { const none=document.createElement("div"); none.className="muted"; none.textContent="No expenses recorded"+(isToday?" yet — add supplies, rent, utilities as you pay them.":" that day."); ex.appendChild(none); } onlyHere(ex);
  app.appendChild(ex);
  // ---- bottom line: the whole money story in one card — revenue all the way down to net profit (an estimate) ----
  if(net>0 || exTotal>0){
    const laborCost=dayLaborCost(day); const haveCost=FLOW.catalog.some(i=>+i.cost>0);
    const gross=net-(haveCost?cogs:0); const netProfit=gross-laborCost-exTotal;
    const col=netProfit>=0?"var(--good,#2ea043)":"var(--bad,#e5484d)";
    const bl=document.createElement("div"); bl.className="card"; bl.style.cssText="border-left:4px solid "+col+";padding-left:14px";
    bl.innerHTML="<div class='row'><b>Bottom line</b><span class='spacer'></span><span class='muted'>"+(isToday?"today":day)+" · estimate</span></div>"
      +L("Net sales", money(net))
      +(haveCost?L("Cost of goods","−"+money(cogs)):"")
      +L("Gross profit", money(gross))
      +(laborCost>0?L("Labor","−"+money(laborCost)):"")
      +(exTotal>0?L("Operating expenses","−"+money(exTotal)):"")
      +"<div class='line' style='border-top:1px solid var(--line);margin-top:4px;padding-top:6px'><b>Net profit</b><span class='spacer'></span><b style='color:"+col+"'>"+(netProfit<0?"−"+money(-netProfit):money(netProfit))+"</b></div>"
      +"<div class='muted' style='margin-top:2px'>"+(netProfit>=0?"What the business kept after goods, labor and overhead.":"Spent more than it made "+(isToday?"today":"that day")+" — check labor and expenses.")+(laborCost>0?"":" Clock staff in with wages set to include labor.")+"</div>";
    app.appendChild(bl);
  }
  if(Object.keys(byTender).length){ const tc=document.createElement("div"); tc.className="card"; tc.innerHTML="<div class='row'><b>By tender</b></div>"+Object.keys(byTender).map(k=>L(factsEsc(k[0].toUpperCase()+k.slice(1)), money(byTender[k]))).join(""); app.appendChild(tc); }
  if(Object.keys(byCat).length){ const cc=document.createElement("div"); cc.className="card"; cc.innerHTML="<div class='row'><b>By category</b></div>"+Object.keys(byCat).sort((a,b)=>byCat[b]-byCat[a]).map(k=>L(factsEsc(k), money(byCat[k]))).join(""); app.appendChild(cc); }
  // ---- top items: your best sellers by revenue, with per-item margin when costs are known (push winners, cut losers) ----
  const itemNames=Object.keys(byItem);
  if(itemNames.length){ const haveCost=FLOW.catalog.some(i=>+i.cost>0);
    const top=itemNames.sort((a,b)=>byItem[b].rev-byItem[a].rev).slice(0,8);
    const ti=document.createElement("div"); ti.className="card"; ti.innerHTML="<div class='row'><b>Top items</b><span class='spacer'></span><span class='muted'>by sales"+(haveCost?" · margin":"")+"</span></div>";
    top.forEach(n=>{ const bi=byItem[n]; const m=(haveCost && bi.rev>0)?Math.round((bi.rev-bi.cost)/bi.rev*100):null;
      ti.innerHTML+="<div class='line'><span>"+factsEsc(n)+" "+(bi.qty?"<small class='muted'>×"+bi.qty+"</small>":"")+"</span><span class='spacer'></span><span>"+money(bi.rev)+(m!=null?" <small class='muted'>· "+m+"%</small>":"")+"</span></div>"; });
    app.appendChild(ti);
  }
  // ---- busy hours: when the money actually comes in, so staffing can match demand ----
  const hrs=Object.keys(byHour).map(Number).filter(h=>byHour[h]>0).sort((a,b)=>a-b);
  if(hrs.length){ const mx=Math.max(...hrs.map(h=>byHour[h]));
    const fmtHr=h=>{ const ap=h<12?"a":"p"; const h12=(h%12)||12; return h12+ap; };
    const bh=document.createElement("div"); bh.className="card"; bh.innerHTML="<div class='row'><b>Busy hours</b><span class='spacer'></span><span class='muted'>net sales by hour</span></div>";
    hrs.forEach(h=>{ const v=byHour[h]; const blocks=mx>0?Math.max(1,Math.round(v/mx*16)):0;
      bh.innerHTML+="<div class='line'><span style='width:42px;display:inline-block'>"+fmtHr(h)+"</span><span style='font-family:monospace;letter-spacing:-1px;color:var(--brand,#2f7bd6)'>"+"▇".repeat(blocks)+"</span><span class='spacer'></span><span class='muted'>"+money(v)+"</span></div>"; });
    const busiest=hrs.reduce((a,h)=>byHour[h]>byHour[a]?h:a, hrs[0]);
    bh.innerHTML+="<div class='muted' style='margin-top:4px'>Busiest around "+fmtHr(busiest)+" — staff to the rush, trim the lulls.</div>";
    app.appendChild(bh);
  }
