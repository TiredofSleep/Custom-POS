/* @report @settings @screen — the Office screen, part 1 of 5: choosing the day, and the business settings (src/pos/21-office-1.js) */
/* @report @screen @money — the office: day sales, margin, expenses, net profit, drawer count, labor, stock, house accounts, refunds, audit log and backup */
function renderReport(app, station){
  const day = reportDay || todayStr(); const isToday = day===todayStr();
  app.innerHTML="<h2>"+factsEsc(station.label)+" — "+(isToday?"today":day)+"</h2>";
  // day navigation — the report defaults to today but you can page back through history
  const nav=document.createElement("div"); nav.className="row"; nav.style.margin="0 0 10px";
  const prev=document.createElement("button"); prev.textContent="← "+shiftDay(day,-1); prev.onclick=()=>{ reportDay=shiftDay(day,-1); render(); }; nav.appendChild(prev);
  const dp=document.createElement("input"); dp.type="date"; dp.value=day; dp.style.margin="0 8px"; dp.max=todayStr(); dp.onchange=e=>{ reportDay = e.target.value||todayStr(); render(); }; nav.appendChild(dp);
  if(!isToday){ const next=document.createElement("button"); next.textContent=shiftDay(day,1)+" →"; next.onclick=()=>{ reportDay=shiftDay(day,1); if(reportDay===todayStr()) reportDay=null; render(); }; nav.appendChild(next);
    const tb=document.createElement("button"); tb.textContent="Today"; tb.style.marginLeft="8px"; tb.onclick=()=>{ reportDay=null; render(); }; nav.appendChild(tb); }
  app.appendChild(nav);
  // ---- ⚙️ Business settings — tax, tips, name, labor target, editable live (collapsed by default) ----
  if(isToday && station.view && station.view.money){
    const t=FLOW.endpoints.tax||{}; const tip=(FLOW.endpoints.payment&&FLOW.endpoints.payment.tip)||{};
    const det=document.createElement("details"); det.className="card"; det.style.padding="0 14px";
    const sm=document.createElement("summary"); sm.style.cssText="cursor:pointer;padding:12px 0;font-weight:600"; sm.textContent="⚙️ Business settings — logo, brand color, tax, tips, when a sale counts"; det.appendChild(sm);
    const grid=document.createElement("div"); grid.style.cssText="padding:0 0 12px";
    const field=(label,el)=>{ const w=document.createElement("div"); w.className="fld"; w.style.margin="6px 0"; const l=document.createElement("span"); l.className="flab"; l.textContent=label; l.style.cssText="display:inline-block;min-width:190px;color:var(--dim)"; w.appendChild(l); w.appendChild(el); grid.appendChild(w); return el; };
    // ---- MAKE IT YOURS (first) — a shop's logo + brand color, so the whole app looks like THEIR brand ----
    const hd=document.createElement("div"); hd.style.cssText="font-weight:700;margin:2px 0 4px"; hd.textContent="Make it yours"; grid.appendChild(hd);
    const hint=document.createElement("div"); hint.className="muted"; hint.style.cssText="font-size:13px;margin:0 0 8px"; hint.textContent="Add your logo and pick your color — the counter, buttons and receipts pick it up instantly."; grid.appendChild(hint);
    let logoData = FLOW.branding.logo||null;
    const logoRow=document.createElement("div"); logoRow.className="fld"; logoRow.style.margin="6px 0";
    const logoLab=document.createElement("span"); logoLab.className="flab"; logoLab.textContent="Logo"; logoLab.style.cssText="display:inline-block;min-width:190px;color:var(--dim)"; logoRow.appendChild(logoLab);
    const prev=document.createElement("img"); prev.style.cssText="height:34px;max-width:120px;border-radius:6px;object-fit:contain;border:1px solid var(--line)"+(logoData?"":";display:none"); if(logoData) prev.src=logoData; logoRow.appendChild(prev);
    const file=document.createElement("input"); file.type="file"; file.accept="image/*"; file.style.margin="0 0 0 8px";
    file.onchange=()=>{ const f=file.files&&file.files[0]; if(!f) return; if(f.size>600000){ flash("Logo too big — use one under ~500KB"); file.value=""; return; } const rd=new FileReader(); rd.onload=()=>{ logoData=rd.result; prev.src=logoData; prev.style.display=""; }; rd.readAsDataURL(f); };
    logoRow.appendChild(file);
    const rm=document.createElement("button"); rm.textContent="Remove"; rm.style.margin="0 0 0 8px"; rm.onclick=()=>{ logoData=null; prev.style.display="none"; file.value=""; }; logoRow.appendChild(rm);
    grid.appendChild(logoRow);
    const color=document.createElement("input"); color.type="color"; color.value=FLOW.branding.brandColor||"#1f6feb"; field("Brand color", color);
    const biz=document.createElement("input"); biz.type="text"; biz.value=FLOW.branding.name||""; biz.style.width="200px"; field("Business name", biz);
    const rate=document.createElement("input"); rate.type="number"; rate.step="0.01"; rate.value=((+t.rate||0)*100).toFixed(2); rate.style.width="90px"; rate.id="setTax"; field("Sales tax rate (%)", rate);
    const incl=document.createElement("input"); incl.type="checkbox"; incl.checked=!!t.included; field("Tax included in prices", incl);
    const tips=document.createElement("input"); tips.type="text"; tips.value=(tip.presets||[]).join(", "); tips.placeholder="15, 18, 20"; tips.style.width="120px"; field("Tip presets (%)", tips);
    const lab=document.createElement("input"); lab.type="number"; lab.value=(FLOW.labor&&FLOW.labor.targetLaborPct)||""; lab.placeholder="28"; lab.style.width="90px"; field("Target labor (% of sales)", lab);
    const days=document.createElement("span"), hrs=FLOW.hours||{}; days.id="openDays"; ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].forEach((w,i)=>{ const l=document.createElement("label"), c=document.createElement("input"); c.type="checkbox"; c.value=i; c.checked=!(hrs.openDays||[]).length || hrs.openDays.includes(i); l.style.marginRight="8px"; l.append(c, " "+w); days.appendChild(l); }); field("Days you are open", days);
    const shut=document.createElement("input"); shut.id="closedDates"; shut.type="text"; shut.value=(hrs.closedDates||[]).join(", "); shut.placeholder="2026-12-25, 2027-01-01"; shut.style.width="260px"; field("Closed on these dates", shut);
    const whoAsk=document.createElement("input"); whoAsk.type="checkbox"; whoAsk.id="askCustomer"; whoAsk.checked=askWho(); field("Ask for a customer on every order", whoAsk);
    const hours=()=>{ const o=[...days.querySelectorAll("input")].filter(c=>c.checked).map(c=>+c.value), d=[...new Set(shut.value.split(/[\s,;]+/).filter(Boolean))].sort(); return { openDays:o.length===7 && !(hrs.openDays||[]).length?undefined:o, closedDates:d.length || (hrs.closedDates||[]).length?d:undefined, askCustomer:whoAsk.checked || (FLOW.endpoints.customer||{}).ask!=null?whoAsk.checked:undefined }; }, hoursWere=hours();
    const say=(txt,id)=>{ const d=document.createElement("div"); d.className="muted"; if(id) d.id=id; d.style.cssText="font-size:13px;margin:0 0 8px"; d.textContent=txt; grid.appendChild(d); return d; };
    say("A new tax rate is for new orders. Orders already made keep the rate they were made with.");
    const when=document.createElement("select"); when.id="saleRule"; [["completed","when it is picked up or handed over"],["cash","when it is paid (cash basis)"]].forEach(([v,l])=>{ const o=document.createElement("option"); o.value=v; o.textContent=l; when.appendChild(o); }); when.value=saleRule(Date.now()); field("A sale and its tax count", when);
    const warn=say("", "saleRuleNote"), tell=()=>{ warn.textContent=(when.value==="cash" ? "Your state may require its permission before you file sales tax this way. Ask your accountant or the state first." : "Sales charged to a house account count when the order goes out, not when the account is paid.")+(when.value!==saleRule(Date.now())?" The change starts today. Days that are over stay as they are.":"")+(SYNC.on&&!FACTS.on?" Set this on every computer you read the report on.":""); }; when.onchange=tell; tell();
    const before={ bizName:biz.value, brandColor:color.value, logo:logoData, taxRate:Math.max(0,(+rate.value||0)/100), taxIncluded:!!incl.checked, tipPresets:(tip.presets||[]).slice(), targetLaborPct:lab.value!==""?+lab.value:undefined, ...hoursWere };
    const team=FACTS.on&&FACTS.ready&&FACTS.staff&&FACTS.staff.byId.size>0; let who=null, pin=null;
    if(team){ who=document.createElement("select"); who.id="setBy"; factsStaff().filter(s=>globalThis.CustomPOSFacts.staff.can(s, "settings", FACTS.staff)).forEach(s=>{ const o=document.createElement("option"); o.value=s.id; o.textContent=s.name; who.appendChild(o); }); field("Changed by", who);
      pin=document.createElement("input"); pin.id="setPin"; pin.type="password"; pin.inputMode="numeric"; pin.autocomplete="off"; pin.style.width="120px"; field("Their PIN", pin); say(settingsWaiting()?"A change made here has not reached your other computers yet. Type a PIN and save to send it.":"Settings go to every computer in the shop.", "setNote"); }
    else if(FACTS.on){ say(FACTS.ready?"To share settings with your other computers, set a PIN here first. Until then they stay on this computer.":"This computer is not connected to your hub, so a change stays on this computer. Once it is connected, the shop's shared settings take over.", "setNote"); if(FACTS.ready) renderFactsTeam(grid); }
    const save=document.createElement("button"); save.className="primary"; save.textContent="Save settings"; save.style.marginTop="8px";
    save.onclick=async()=>{ const presets=tips.value.split(",").map(x=>+x.trim()).filter(x=>x>0);
      if(+rate.value>25 && Math.abs(+rate.value/100-before.taxRate)>1e-6){ flash("A sales tax rate over 25 percent is not taken. For 8.25% type 8.25"); return; }
      const open=hours(); if(open.openDays && !open.openDays.length){ flash("Tick at least one day you are open"); return; } const odd=(open.closedDates||[]).find(d=>!/^\d{4}-\d\d-\d\d$/.test(d) || isNaN(Date.parse(d))); if(odd){ flash("Write a closed date like 2026-12-25, not "+odd); return; }
      const form={ ...open, bizName:(biz.value||"").trim()||FLOW.branding.name,
                     brandColor:color.value, logo:logoData,
                     tax:{ rate:Math.max(0,(+rate.value||0)/100), included:!!incl.checked },
                     tipPresets:presets.length||before.tipPresets.length?presets:undefined,
                     targetLaborPct: lab.value!==""?+lab.value:undefined, saleRules: when.value!==saleRule(Date.now())?saleRulesWith(when.value):undefined };
      if(!team){ const words={ bizName:"the name", brandColor:"the color", logo:"the picture", tipPresets:"the tips", targetLaborPct:"the labor goal", saleRules:"when a sale counts", openDays:"the days you are open", closedDates:"the closed dates", askCustomer:"asking for a customer" }, diff=Object.keys(words).filter(k=>form[k]!==undefined && JSON.stringify(form[k]||null)!==JSON.stringify(before[k]||null)).map(k=>words[k]); if(Math.abs(form.tax.rate-(before.taxRate||0))>1e-6) diff.push("the sales tax to "+(+(form.tax.rate*100).toFixed(3))+"%"); if(form.tax.included!==!!before.taxIncluded) diff.push("whether prices include tax"); if(!diff.length && lab.value===""+(before.targetLaborPct==null?"":before.targetLaborPct)){ flash("Nothing was changed"); return; }
        withApproval("settings", "Change "+(diff.join(", ")||"the shop's settings"), ()=>{ saveSettings(form); flash(FACTS.on?"Saved on this computer only":"Settings saved"); }); return; }
      if(save.disabled) return; save.disabled=true; save.textContent="Saving…"; let why;
      try{ if(form.logo && form.logo!==before.logo){ form.logo=await smallLogo(form.logo); if(!form.logo){ why="That picture could not be made small enough. Try another one"; return; } }
        if(form.logo && form.logo.length>globalThis.CustomPOSFacts.settings.LOGO_MAX) form.logo=undefined;   // one from the setup file is already on every computer
        const set=settingsToShare(form, before); if(form.logo===undefined) delete set.logo; if(!Object.keys(set).length && !settingsWaiting()){ why="Nothing was changed"; return; }
        why=await shareSettings(set, who.value, pin.value.trim()); }
      finally{ pin.value=""; save.disabled=false; save.textContent="Save settings"; if(why) flash(why); else { flash("Settings saved for the whole shop"); render(); } } };
    grid.appendChild(save); det.appendChild(grid); app.appendChild(det);
  }
  teamCard(app);
