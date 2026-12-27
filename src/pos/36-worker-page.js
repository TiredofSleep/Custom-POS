/* @employee @screen — shout-outs, and a worker's own page (src/pos/36-worker-page.js) */
/* SHOUT-OUTS (kudos) — recognition is free and it matters most when money's tight. Anyone can hand a teammate a
   kudos; it shows on their portal and greets them at clock-in. Lives in DB.kudos. */
/* @employee — shout-outs received by a person, newest first; the portal and the clock-in welcome show them */
function kudosFor(id){ return (DB.kudos||[]).filter(k=>k.to===id).sort((a,b)=>(b.ts||0)-(a.ts||0)); }
/* @employee — saves a thank-you note to a teammate; ignored without a recipient or a note */
function giveKudos(fromName, toId, toName, note){ if(!toId||!note) return; freshDB(); DB.kudos=DB.kudos||[];
  DB.kudos.push({ id:"K"+Date.now(), from:fromName||"A teammate", to:toId, toName, note, ts:Date.now(), day:todayStr() }); saveDB(DB); render(); }

/* WORKER PORTAL — the worker's own view: log in by PIN, see your week, hours, and pay, claim open shifts
   yourself (self-serve coverage), and request time off. Everything rides the same synced DB the manager uses. */
/* @employee @screen @schedule — worker portal behind a PIN: hours, pay estimate with overtime, week, open shifts to claim, day-off requests and shout-outs */
function renderWorker(app, station){
  const staff=FLOW.staff||[];
  app.innerHTML="<h2>"+factsEsc(station.label)+"</h2>";
  if(stationGate(app, station, clockStaff())) return;   // on a hub: PINs are checked against the hub, so this device connects first
  if(!staff.length){ const e=document.createElement("div"); e.className="empty card"; e.textContent="No staff configured. Add staff (name + PIN) in the builder."; app.appendChild(e); return; }
  { const here=clockStaff(), out=id=>id!=null && (!FACTS.on || (FACTS.ready && FACTS.staff && FACTS.staff.byId.size>0)) && !here.some(s=>String(s.id)===String(id)); let saved=null; try{ saved=localStorage.getItem(wkey()); }catch(e){} if(out(workerId)) workerId=null; if(out(saved)) try{ localStorage.removeItem(wkey()); }catch(e){} }   // switched off since
  // stay signed in on a personal device: restore a remembered worker (per device)
  if(!workerId){ try{ const saved=localStorage.getItem(wkey()); if(saved && staff.some(s=>s.id===saved)) workerId=saved; }catch(e){} }
  const me = workerId && staff.find(s=>s.id===workerId);
  // --- PIN gate: identify the worker on this device ---
  if(!me){ const sub=document.createElement("p"); sub.className="muted"; sub.textContent="Enter your PIN to see your schedule, hours, and pay."; app.appendChild(sub);
    const pad=document.createElement("div"); pad.className="card"; pad.style.maxWidth="260px";
    const disp=document.createElement("div"); disp.style.cssText="font-size:28px;letter-spacing:8px;text-align:center;min-height:36px;margin-bottom:8px"; disp.textContent=pinBuf.replace(/./g,"•")||"—"; pad.appendChild(disp);
    const grid=document.createElement("div"); grid.style.cssText="display:grid;grid-template-columns:repeat(3,1fr);gap:6px";
    const press=d=>{ pinBuf=(pinBuf+d).slice(0,8); render(); };
    ["1","2","3","4","5","6","7","8","9"].forEach(d=>{ const b=document.createElement("button"); b.textContent=d; b.onclick=()=>press(d); grid.appendChild(b); });
    const clr=document.createElement("button"); clr.textContent="⌫"; clr.onclick=()=>{ pinBuf=pinBuf.slice(0,-1); render(); }; grid.appendChild(clr);
    const zero=document.createElement("button"); zero.textContent="0"; zero.onclick=()=>press("0"); grid.appendChild(zero);
    const ent=document.createElement("button"); ent.className="primary"; ent.textContent="✓"; ent.onclick=async()=>{ const hit=await pinOwner(pinBuf, s=>staff.some(x=>String(x.id)===String(s.id))); const who=hit && staff.find(x=>String(x.id)===String(hit.id)); if(who){ workerId=who.id; const rm=document.getElementById("wkRemember"); if(!rm||rm.checked){ try{ localStorage.setItem(wkey(), who.id); }catch(e){} } pinBuf=""; render(); } else { pinBuf=""; flash(pinSaid("PIN not recognized")); render(); } }; grid.appendChild(ent);
    pad.appendChild(grid); app.appendChild(pad);
    // stay-signed-in choice (on by default — the portal is meant for a worker's own phone; uncheck on a shared device)
    const rmw=document.createElement("label"); rmw.className="muted"; rmw.style.cssText="display:flex;align-items:center;gap:6px;margin-top:8px;font-size:13px";
    const cb=document.createElement("input"); cb.type="checkbox"; cb.id="wkRemember"; cb.checked=true; rmw.appendChild(cb); rmw.appendChild(document.createTextNode("Keep me signed in on this device"));
    app.appendChild(rmw); return;
  }
  // --- my dashboard ---
  const head=document.createElement("div"); head.className="row"; head.innerHTML="<h3 style='margin:0'>Hi "+factsEsc(me.name)+"</h3>"; const sp=document.createElement("span"); sp.className="spacer"; head.appendChild(sp);
  const out=document.createElement("button"); out.textContent="Log out"; out.onclick=()=>{ workerId=null; try{ localStorage.removeItem(wkey()); }catch(e){} render(); }; head.appendChild(out); app.appendChild(head);
  signCard(app, me.id);
  // today: hours + earnings
  const open=openPunch(me.id); const stat=document.createElement("div"); stat.className="card"; stat.style.cssText="display:flex;gap:20px;flex-wrap:wrap";
  const cell=(lab,val)=>"<div><div style='font-size:20px;font-weight:700'>"+val+"</div><div class='muted' style='font-size:12px'>"+lab+"</div></div>";
  stat.innerHTML=cell("today", hoursToday(me.id).toFixed(2)+" h")+(staffWage(me.id)?cell("earned today","$"+earnedToday(me.id).toFixed(2)):"")+(tipPoolOn()?cell("tip share today","$"+tipShareFor(me.id, todayStr()).toFixed(2)):"")+cell("this week", weeklyHours(me.id).toFixed(1)+" h"+(weeklyHours(me.id)>OT_THRESHOLD?" · OT":""))+cell("status", open?(onBreak(open)?"on break":"on the clock"):"off");
  app.appendChild(stat);
  // my pay estimate — makes the overtime premium visible so it can't quietly be skipped
  if(staffWage(me.id)>0){ const worked=hoursToday(me.id), wage=staffWage(me.id);
    const reg=Math.min(OT_THRESHOLD, worked), ot=Math.max(0, worked-OT_THRESHOLD);
    const regPay=reg*wage, otPay=ot*wage*1.5; const tipShare=tipPoolOn()?tipShareFor(me.id, todayStr()):0;
    const pay=document.createElement("div"); pay.className="card"; pay.innerHTML="<div class='row'><b>My pay — estimate</b></div>";
    const line=(l,v)=>"<div class='line'><span>"+l+"</span><span class='spacer'></span><span>"+v+"</span></div>";
    pay.innerHTML+=line("Regular · "+reg.toFixed(2)+" h × $"+wage.toFixed(2), "$"+regPay.toFixed(2));
    if(ot>0) pay.innerHTML+=line("Overtime · "+ot.toFixed(2)+" h × $"+(wage*1.5).toFixed(2)+" <span class='pill flag'>1.5×</span>", "$"+otPay.toFixed(2));
    if(tipShare>0) pay.innerHTML+=line("Tips (today's pool)", "$"+tipShare.toFixed(2));
    pay.innerHTML+="<div class='line'><b>Estimated gross</b><span class='spacer'></span><b>$"+(regPay+otPay+tipShare).toFixed(2)+"</b></div>";
    pay.innerHTML+="<div class='muted' style='margin-top:2px'>An estimate from your clocked hours — your official paystub is the final word.</div>";
    app.appendChild(pay);
  }
  // my week
  const wk=document.createElement("div"); wk.className="card"; wk.innerHTML="<div class='row'><b>My week</b>"+((DB.schedule&&DB.schedule.published)?" <span class='pill'>posted</span>":" <span class='muted'>draft — not final</span>")+"</div>";
  SCHED_DAYS.forEach((d,di)=>{ const sh=cellShift(me.id,di); const to=timeoffReq(me.id,di); const row=document.createElement("div"); row.className="line";
    const val = (to&&to.status==="approved") ? "OFF" : (to?"off requested":(sh? sh.start+"–"+sh.end+(sh.offered?" ↔ offered":"") : "—"));
    row.innerHTML="<span>"+d+"</span><span class='spacer'></span><span class='muted'>"+factsEsc(val)+"</span>"; wk.appendChild(row); });
  app.appendChild(wk);
  // open shifts I can pick up (self-serve coverage) — the marketplace half, worker-initiated
  const open4me = offeredShifts().filter(s=>s.staffId!==me.id);
  const oc=document.createElement("div"); oc.className="card"; oc.innerHTML="<div class='row'><b>Open shifts</b>"+(open4me.length?" <span class='pill'>"+open4me.length+"</span>":"")+"</div>";
  if(!open4me.length){ const e=document.createElement("div"); e.className="muted"; e.textContent="No shifts are up for coverage right now."; oc.appendChild(e); }
  open4me.forEach(s=>{ const poster=(staff.find(x=>x.id===s.staffId)||{}).name||"?"; const offday=timeoffReq(me.id,s.day); const busy=cellShift(me.id,s.day);
    const blocked=(offday&&offday.status==="approved")||busy; const ot=(weeklyHours(me.id)+shiftHrs(s))>OT_THRESHOLD;
    const row=document.createElement("div"); row.className="line"; row.innerHTML="<span>"+SCHED_DAYS[s.day]+" "+factsEsc(s.start)+"–"+factsEsc(s.end)+" <span class='muted'>· "+factsEsc(poster)+"'s shift</span>"+(ot?" <span class='pill flag'>OT</span>":"")+"</span>";
    const spc=document.createElement("span"); spc.className="spacer"; row.appendChild(spc);
    const cl=document.createElement("button"); cl.className="primary"; cl.textContent="Claim"; if(blocked){ cl.disabled=true; cl.title=busy?"you're already scheduled that day":"you're off that day"; } cl.onclick=()=>coverShift(s.id, me.id); row.appendChild(cl); oc.appendChild(row); });
  app.appendChild(oc);
  // request time off
  const rt=document.createElement("div"); rt.className="card"; rt.innerHTML="<div class='row'><b>Request a day off</b></div>";
  const drow=document.createElement("div"); drow.className="opts";
  SCHED_DAYS.forEach((d,di)=>{ const to=timeoffReq(me.id,di); const b=document.createElement("button"); b.textContent=d+(to?(to.status==="approved"?" ✓":" …"):""); if(to){ b.disabled=true; b.title=to.status==="approved"?"approved off":"requested"; } b.onclick=()=>{ requestTimeoff(me.id, me.name, di, ""); }; drow.appendChild(b); });
  rt.appendChild(drow); const hint=document.createElement("div"); hint.className="muted"; hint.style.marginTop="6px"; hint.textContent="Tap a day to request it off — your manager approves."; rt.appendChild(hint);
  app.appendChild(rt);
  // shout-outs: kudos you've received, and a way to hand one to a teammate
  const mine=kudosFor(me.id).slice(0,5);
  const ko=document.createElement("div"); ko.className="card"; ko.innerHTML="<div class='row'><b>Shout-outs</b>"+(mine.length?" <span class='pill'>"+kudosFor(me.id).length+"</span>":"")+"</div>";
  if(!mine.length){ const e=document.createElement("div"); e.className="muted"; e.textContent="No shout-outs yet — be the first to give one below."; ko.appendChild(e); }
  mine.forEach(k=>{ const row=document.createElement("div"); row.className="line"; row.innerHTML="<span>⭐ <b>"+factsEsc(k.from)+"</b>: "+factsEsc(k.note)+" <small class='muted'>· "+factsEsc(k.day)+"</small></span>"; ko.appendChild(row); });
  // give a shout-out to a coworker
  const others=staff.filter(s=>s.id!==me.id);
  if(others.length){ const give=document.createElement("div"); give.style.cssText="margin-top:10px;border-top:1px solid var(--line);padding-top:8px";
    const sel=document.createElement("select"); sel.id="kudosTo"; others.forEach(o=>{ const op=document.createElement("option"); op.value=o.id; op.textContent=o.name; sel.appendChild(op); }); sel.style.marginRight="8px";
    const note=document.createElement("input"); note.id="kudosNote"; note.placeholder="say something kind…"; note.style.cssText="max-width:220px;margin-right:8px";
    const b=document.createElement("button"); b.className="primary"; b.textContent="Send ⭐"; b.onclick=()=>{ const o=others.find(x=>x.id===sel.value); if(note.value.trim()){ giveKudos(me.name, sel.value, o?o.name:"", note.value.trim()); } };
    give.appendChild(sel); give.appendChild(note); give.appendChild(b); ko.appendChild(give);
  }
  app.appendChild(ko);
}

