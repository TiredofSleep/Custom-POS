/* @timeclock @screen — the time clock station (src/pos/31-time-clock-screen.js) */
/* @timeclock @screen @employee — PIN pad, welcome or goodbye, on-shift actions with live pay and safety report, and who is on; hub connection problems come first */
function renderTimeclock(app, station){
  const staff=clockStaff();   // the hub's staff (PIN hashes) on a hub; the setup's on one computer
  if(!clockWelcome && !clockAction && stationGate(app, station, staff)) return;
  // keep real-time earnings ticking while anyone is on the clock (guarded to this station only)
  if(clockTimer){ clearInterval(clockTimer); clockTimer=null; }
  if(staff.some(s=>openPunch(s.id))) clockTimer=setInterval(()=>{ const st=boundStation(); if(st&&st.type==="timeclock") render(); }, 30000);
  // welcome / goodbye screen right after a punch
  if(clockWelcome){
    const w=clockWelcome; const wel=document.createElement("div"); wel.className="card"; wel.style.textAlign="center";
    const cheer=CLOCK_CHEERS[w.name.length % CLOCK_CHEERS.length];  // deterministic (no Math.random in the engine)
    if(w.inbound){
      wel.innerHTML="<h2 style='margin:6px 0'>👋 Welcome, "+factsEsc(w.name)+"!</h2><div class='muted' style='margin-bottom:10px'>Clocked in at "+nowHM()+" · "+cheer+"</div>";
      const wc=FLOW.welcome||{};
      if(wc.message){ const m=document.createElement("div"); m.className="line"; m.style.justifyContent="center"; m.innerHTML="<span>"+factsEsc(wc.message)+"</span>"; wel.appendChild(m); }
      if((wc.specials||[]).length){ const s=document.createElement("div"); s.style.marginTop="8px"; s.innerHTML="<b>Today's specials</b>"; (wc.specials||[]).forEach(sp=>{ const d=document.createElement("div"); d.className="muted"; d.textContent="• "+sp; s.appendChild(d); }); wel.appendChild(s); }
      const kus=w.staffId?kudosFor(w.staffId):[]; if(kus.length){ const k=kus[0]; const kd=document.createElement("div"); kd.style.cssText="margin-top:10px;background:#123a1e;color:#b6f0c6;border-radius:8px;padding:8px 10px"; kd.innerHTML="⭐ <b>"+factsEsc(k.from)+"</b> says: "+factsEsc(k.note); wel.appendChild(kd); }
    } else {
      const wg=staffWage(w.staffId), last=(DB.punches||[]).filter(p=>String(p.staffId)===String(w.staffId)).pop(); const paid = wg && !toCheck(last)? " · earned $"+earnedToday(w.staffId).toFixed(2):"";
      wel.innerHTML="<h2 style='margin:6px 0'>✅ Thanks, "+factsEsc(w.name)+"!</h2><div class='muted' style='margin-bottom:10px'>Clocked out · "+hoursToday(w.staffId).toFixed(2)+" h today"+paid+". See you next time.</div>"+(toCheck(last)?"<div>That was a very long shift, so your manager will look at the hours first. You will see what they change.</div>":"");
    }
    const ok=document.createElement("button"); ok.className="primary"; ok.textContent=w.inbound?"Start shift":"Done"; ok.onclick=()=>{ clockWelcome=null; render(); }; wel.appendChild(ok);
    app.appendChild(wel); signCard(app, w.staffId); return;
  }
  // on-shift action screen — break / clock out / live earnings (shown after a clocked-in worker enters their PIN)
  if(clockAction){
    const s=staff.find(x=>x.id===clockAction.staffId); const p=s&&openPunch(s.id);
    if(!s||!p){ clockAction=null; render(); return; }
    const card=document.createElement("div"); card.className="card";
    card.innerHTML="<h2 style='margin:2px 0'>Hi "+factsEsc(s.name)+"</h2><div class='muted'>On since "+factsEsc(p.in)+" · "+(workedMs(p)/3600000).toFixed(2)+" h worked"+(breakMs(p)? " · "+(breakMs(p)/60000).toFixed(0)+" min on break":"")+"</div>";
    if(staffWage(s.id)){ const e=document.createElement("div"); e.className="line"; e.style.fontSize="18px"; e.innerHTML="<span>Earned this shift</span><span class='spacer'></span><b>$"+earnedToday(s.id).toFixed(2)+"</b>"; e.title="at $"+staffWage(s.id).toFixed(2)+"/h"; card.appendChild(e); }
    const due=breakDue(p); if(due){ const d=document.createElement("div"); d.className="line"; d.style.cssText="background:#5a3a12;color:#ffdca8;border-radius:6px;padding:8px;margin-top:6px"; d.textContent="⏰ "+due; card.appendChild(d); }
    const btns=document.createElement("div"); btns.style.cssText="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px";
    if(onBreak(p)){ const b=curBreak(p); const eb=document.createElement("button"); eb.className="primary"; eb.textContent="End break (since "+b.start+")"; eb.onclick=()=>endBreak(s); btns.appendChild(eb); }
    else { const sb=document.createElement("button"); sb.textContent="Start break"; sb.onclick=()=>startBreak(s); btns.appendChild(sb); }
    const co=document.createElement("button"); co.textContent="Clock out"; co.style.background="var(--bad)"; co.style.color="#fff"; co.onclick=()=>leave(s); btns.appendChild(co);
    const back=document.createElement("button"); back.textContent="Back"; back.onclick=()=>{ clockAction=null; render(); }; btns.appendChild(back);
    card.appendChild(btns);
    // worker safety — file an incident, or a panic "get help now" alert (identified worker)
    const safe=document.createElement("div"); safe.style.cssText="margin-top:12px;border-top:1px solid var(--line);padding-top:10px";
    if(incidentSent){ safe.innerHTML = incidentSent==="help"
        ? "<div style='color:#ffb3b3'><b>🆘 Your alert was texted to a manager</b> and logged. In danger, call 911 or your local emergency number too.</div>"
        : incidentSent==="sending"
        ? "<div style='color:#ffb3b3'><b>Sending your alert to a manager…</b> In danger, call 911 or your local emergency number now.</div>"
        : incidentSent==="alone"
        ? "<div style='color:#ffb3b3'><b>🆘 Nobody has been alerted.</b> This is saved for the manager to read later, but this device did not call or text anyone. In danger, call 911 or your local emergency number now."+((FLOW.safety&&FLOW.safety.alertPhone)?" Manager: "+factsEsc(FLOW.safety.alertPhone)+".":"")+"</div>"
        : "<div class='muted'>✓ Incident filed and logged. Thank you for reporting.</div>";
      const okb=document.createElement("button"); okb.textContent="OK"; okb.style.marginTop="6px"; okb.onclick=()=>{ incidentSent=null; render(); }; safe.appendChild(okb);
    } else {
      const lab=document.createElement("div"); lab.className="muted"; lab.style.marginBottom="4px"; lab.textContent="Safety"; safe.appendChild(lab);
      const sel=document.createElement("select"); sel.id="incType"; incidentTypes().forEach(t=>{ const o=document.createElement("option"); o.value=t; o.textContent=t; sel.appendChild(o); }); sel.style.marginRight="8px"; safe.appendChild(sel);
      const note=document.createElement("input"); note.id="incNote"; note.placeholder="what happened (optional)"; note.style.cssText="max-width:200px;margin-right:8px"; safe.appendChild(note);
      const file=document.createElement("button"); file.textContent="File report"; file.onclick=()=>fileIncident(s, sel.value, note.value, false); safe.appendChild(file);
      const panic=document.createElement("button"); panic.textContent=canAlert()?"🆘 Get help now":"🆘 Log an emergency"; panic.style.cssText="background:var(--bad);color:#fff;margin-left:8px"; panic.onclick=()=>fileIncident(s, "Help — urgent", note.value, true); safe.appendChild(panic);
      if(!canAlert()){ const w=document.createElement("div"); w.className="muted"; w.style.marginTop="6px"; w.textContent="These buttons keep a record. They do not call or text anyone. In danger, call 911 or your local emergency number."; safe.appendChild(w); }
    }
    card.appendChild(safe); app.appendChild(card); signCard(app, s.id); return;
  }
  app.innerHTML="<h2>"+factsEsc(station.label)+"</h2><p class='muted'>Enter your PIN to clock in, take a break, or clock out.</p>";
  if(!staff.length){ const e=document.createElement("div"); e.className="empty card"; e.textContent="No staff configured. Add staff (name + PIN) in the builder."; app.appendChild(e); return; }
  // PIN pad
  const pad=document.createElement("div"); pad.className="card"; pad.style.maxWidth="260px";
  const disp=document.createElement("div"); disp.style.cssText="font-size:28px;letter-spacing:8px;text-align:center;min-height:36px;margin-bottom:8px"; disp.textContent=pinBuf.replace(/./g,"•")||"—"; pad.appendChild(disp);
  const grid=document.createElement("div"); grid.style.cssText="display:grid;grid-template-columns:repeat(3,1fr);gap:6px";
  const press=d=>{ pinBuf=(pinBuf+d).slice(0,8); render(); };
  ["1","2","3","4","5","6","7","8","9"].forEach(d=>{ const b=document.createElement("button"); b.textContent=d; b.onclick=()=>press(d); grid.appendChild(b); });
  const clr=document.createElement("button"); clr.textContent="⌫"; clr.onclick=()=>{ pinBuf=pinBuf.slice(0,-1); render(); }; grid.appendChild(clr);
  const zero=document.createElement("button"); zero.textContent="0"; zero.onclick=()=>press("0"); grid.appendChild(zero);
  const ent=document.createElement("button"); ent.className="primary"; ent.textContent="✓"; ent.onclick=()=>clockEnter(staff); grid.appendChild(ent);
  pad.appendChild(grid); app.appendChild(pad);
  stationStatus(app);
  // who's on the clock — with live hours, break state, and (if waged) earnings
  const on=staff.filter(s=>openPunch(s.id));
  const oc=document.createElement("div"); oc.className="card"; oc.innerHTML="<div class='row'><b>On the clock</b></div>";
  if(!on.length){ const e=document.createElement("div"); e.className="muted"; e.textContent="Nobody clocked in."; oc.appendChild(e); }
  on.forEach(s=>{ const p=openPunch(s.id); const br=onBreak(p)?" · <span style='color:var(--warn,#c99a12)'>on break</span>":""; const wg=staffWage(s.id)?" · $"+earnedToday(s.id).toFixed(2):"";
    const row=document.createElement("div"); row.className="line"; row.innerHTML="<span>"+factsEsc(s.name)+"</span><span class='spacer'></span><span class='muted'>in "+factsEsc(p.in)+" · "+hoursToday(s.id).toFixed(2)+" h"+br+wg+"</span>"; oc.appendChild(row); });
  app.appendChild(oc);
  stationTeam(app);   // on a hub: a hire in setup, or a team add that was interrupted — add who the hub is missing
}

