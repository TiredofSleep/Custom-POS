/* @schedule @employee — the week's schedule, days off and swapping shifts (src/pos/35-schedule.js) */
/* ===================================== STAFF SCHEDULING =====================================
   Worker-rights foundation (see docs/WORKER-RIGHTS.md, Phase 1): a weekly grid of staff × days.
   Set a shift per cell, see weekly hours with an overtime warning, publish → notify each worker.
   Shifts live in DB.shifts; DB.schedule holds the published stamp. Defaults tilt toward the worker. */
const SCHED_DAYS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const OT_THRESHOLD = 40;   // weekly hours over this flag as overtime (US federal default)
/* @schedule @parse — HH:MM to minutes since midnight, null when blank */
function parseHM(s){ if(!s) return null; const [h,m]=String(s).split(":").map(Number); return h*60+(m||0); }
/* @schedule — length of a shift in hours; an end at or before the start counts as 0, so overnight shifts are not supported */
function shiftHrs(s){ const a=parseHM(s.start), b=parseHM(s.end); if(a==null||b==null||b<=a) return 0; return (b-a)/60; }
/* @schedule — every shift held for one person; shifts carry a weekday, not a date, so this is one standing week */
function staffShifts(id){ return (DB.shifts||[]).filter(s=>s.staffId===id); }
/* @schedule — the one shift in a person × weekday cell of the grid, if any */
function cellShift(id, day){ return (DB.shifts||[]).find(s=>s.staffId===id && s.day===day); }
/* @schedule @payroll — scheduled hours for the week, not worked ones; compared with the overtime threshold to raise the OT flag */
function weeklyHours(id){ return staffShifts(id).reduce((h,s)=>h+shiftHrs(s),0); }
// --- time off: a worker requests a day, a manager approves; approved days block scheduling (worker-protective) ---
/* @schedule @employee — a person's live day-off request, pending or approved; denied ones are ignored so they can ask again */
function timeoffReq(id, day){ return (DB.timeoff||[]).find(t=>t.staffId===id && t.day===day && t.status!=="denied"); }
/* @schedule @employee — requests waiting for a manager, shown as a queue under the schedule grid */
function pendingTimeoff(){ return (DB.timeoff||[]).filter(t=>t.status==="pending"); }
/* @schedule @employee — files a pending day-off request; a second one for the same day is ignored */
function requestTimeoff(id, name, day, reason){ freshDB(); DB.timeoff=DB.timeoff||[];
  if(DB.timeoff.some(t=>t.staffId===id && t.day===day && t.status!=="denied")){ render(); return; }   // one open request per day
  DB.timeoff.push({ id:"T"+Date.now()+day, staffId:id, name, day, reason:reason||"", status:"pending", ts:Date.now() }); saveDB(DB); render();
}
/* @schedule @permission @employee — asks an owner or manager before a day off is decided; a manager cannot decide their own */
function askTimeoff(t, status){ withApproval("timeoff", (status==="approved"?"Give ":"Do not give ")+(t.name||"them")+" the day off", ()=>{ selCell=null; return setTimeoff(t.id, status); }, { not:t.staffId }); }
/* @schedule @permission @employee — a manager's decision; approving deletes that day's shift and un-publishes the week, denying also cancels an approved day */
function setTimeoff(reqId, status){ freshDB(); const t=(DB.timeoff||[]).find(x=>x.id===reqId); if(!t) return false; logActivity("admin", "day off "+status+" · "+(t.name||t.staffId));
  t.status=status;
  if(status==="approved"){ DB.shifts=(DB.shifts||[]).filter(s=>!(s.staffId===t.staffId && s.day===t.day));   // can't be both off and scheduled
    DB.schedule=DB.schedule||{}; delete DB.schedule.published; delete DB.schedule.notified; }
  saveDB(DB); render();
}
// --- shift coverage: a worker offers a shift, the manager reassigns it to an eligible co-worker ---
/* @schedule — shifts put up for coverage, listed in the worker portal for others to claim */
function offeredShifts(){ return (DB.shifts||[]).filter(s=>s.offered); }
/* @schedule — puts a shift up for coverage; it stays with its owner until someone takes it */
function offerShift(shiftId){ freshDB(); const s=(DB.shifts||[]).find(x=>x.id===shiftId); if(s) s.offered=true; saveDB(DB); render(); }
/* @schedule — takes a shift back off the coverage list; its owner never changed */
function cancelOffer(shiftId){ freshDB(); const s=(DB.shifts||[]).find(x=>x.id===shiftId); if(s) delete s.offered; saveDB(DB); render(); }
/* @schedule @employee — moves a shift to another person; refuses if they are approved off or already working that day, and un-publishes the week */
function coverShift(shiftId, toId){ freshDB(); const s=(DB.shifts||[]).find(x=>x.id===shiftId); if(!s) return;
  if((DB.timeoff||[]).some(t=>t.staffId===toId && t.day===s.day && t.status==="approved")){ flash("They're approved off that day"); render(); return; }
  if((DB.shifts||[]).some(x=>x.staffId===toId && x.day===s.day)){ flash("They're already scheduled that day"); render(); return; }
  s.staffId=toId; delete s.offered;
  DB.schedule=DB.schedule||{}; delete DB.schedule.published; delete DB.schedule.notified;   // reassignment un-publishes
  saveDB(DB); render();
}
/* @schedule — replaces a person's shift for a day, or clears it with no times; refuses on an approved day off, and any edit un-publishes the week */
function setShift(id, day, start, end){
  freshDB();
  if(start && end && (DB.timeoff||[]).some(t=>t.staffId===id && t.day===day && t.status==="approved")){
    flash(((FLOW.staff||[]).find(s=>s.id===id)||{}).name+" is approved off "+SCHED_DAYS[day]+" — clear the day off first"); render(); return; }
  DB.shifts=(DB.shifts||[]).filter(s=>!(s.staffId===id && s.day===day));
  if(start && end) DB.shifts.push({ id:"S"+Date.now()+day, staffId:id, day, start, end });
  DB.schedule=DB.schedule||{}; delete DB.schedule.published; delete DB.schedule.notified;   // any edit un-publishes (change requires re-publish)
  saveDB(DB); render();
}
/* @schedule @sms — stamps the week as posted and texts each scheduled worker their shifts when a sender is connected; only names whose text really went are kept */
function publishSchedule(){
  freshDB(); DB.schedule=DB.schedule||{}; DB.schedule.published=Date.now(); DB.schedule.notified=[];
  const at=DB.schedule.published, notes=DB.schedule.texts={};
  if(FLOW.endpoints && FLOW.endpoints.notify){ (FLOW.staff||[]).forEach(w=>{ const sh=staffShifts(w.id); if(sh.length){
    const body="Hi "+w.name+", your shifts are posted — "+sh.sort((a,b)=>a.day-b.day).map(s=>SCHED_DAYS[s.day]+" "+s.start+"–"+s.end).join(", ")+".";
    if(hubTexts()){ if(!w.phone){ notes[w.name]="no phone number"; return; } notes[w.name]="sending";
      const said=j=>{ freshDB(); if(!DB.schedule||DB.schedule.published!==at) return; DB.schedule.texts[w.name]=/^(sent|delivered)$/.test(j.status)?"texted":j.status==="held"?"gets it after 8 in the morning":"not texted"+(j.why?" ("+j.why+")":""); saveDB(DB); if(!typingNow()) render(); };
      textsAsk("/v2/text",{ key:"shifts:"+at+":"+w.id, kind:"schedule", to:w.phone, body:body }).then(said, ()=>said({ why:"the hub could not be reached" })); return; }
    const res=notifyAdapter().send(w.phone||"", body); if(res && res.status==="sent") DB.schedule.notified.push(w.name); } }); }
  saveDB(DB); render();
}
/* @schedule @screen — the manager's staff × weekday grid with OT flags, shift editor, coverage, day-off queue and publish */
function renderSchedule(app, station){
  app.innerHTML="<h2>"+factsEsc(station.label)+"</h2><p class='muted'>Set each shift, then publish. Editing a published week un-publishes it until you re-post — staff never get a silent change.</p>";
  const staff=FLOW.staff||[];
  if(!staff.length){ const e=document.createElement("div"); e.className="empty card"; e.textContent="No staff configured. Add staff (name + PIN) in the builder."; app.appendChild(e); return; }
  // the week grid
  const wrap=document.createElement("div"); wrap.className="card"; wrap.style.overflowX="auto";
  const tbl=document.createElement("table"); tbl.style.cssText="border-collapse:collapse;width:100%;min-width:560px;font-size:13px";
  tbl.innerHTML="<tr><th style='text-align:left;padding:6px'>Staff</th>"+SCHED_DAYS.map(d=>"<th style='padding:6px'>"+d+"</th>").join("")+"<th style='padding:6px'>Hrs</th></tr>";
  staff.forEach(w=>{ const tr=document.createElement("tr"); const hrs=weeklyHours(w.id); const ot=hrs>OT_THRESHOLD;
    const name=document.createElement("td"); name.style.cssText="padding:6px;font-weight:600"; name.textContent=w.name; tr.appendChild(name);
    SCHED_DAYS.forEach((d,di)=>{ const td=document.createElement("td"); td.style.cssText="padding:3px;text-align:center";
      const sh=cellShift(w.id, di); const to=timeoffReq(w.id, di);
      const b=document.createElement("button"); b.style.cssText="width:100%;padding:5px 4px;font-size:12px"; if(selCell&&selCell.id===w.id&&selCell.day===di) b.className="sel";
      if(to && to.status==="approved"){ b.textContent="OFF"; b.style.opacity=".65"; b.title="Approved time off"; }
      else if(to){ b.textContent="off?"; b.title="Time-off requested — pending"; }
      else if(sh && sh.offered){ b.textContent=sh.start+"–"+sh.end+" ↔"; b.title="Offered for coverage"; }
      else b.textContent= sh ? (sh.start+"–"+sh.end) : "+";
      b.onclick=()=>{ selCell={ id:w.id, day:di }; render(); };
      td.appendChild(b); tr.appendChild(td); });
    const tot=document.createElement("td"); tot.style.cssText="padding:6px;text-align:center;font-weight:600"; tot.innerHTML=hrs.toFixed(1)+(ot?" <span class='pill flag'>OT</span>":""); tr.appendChild(tot);
    tbl.appendChild(tr); });
  wrap.appendChild(tbl); app.appendChild(wrap);
  // cell editor
  if(selCell){ const w=staff.find(x=>x.id===selCell.id); const sh=cellShift(selCell.id, selCell.day)||{}; const to=timeoffReq(selCell.id, selCell.day);
    const c=document.createElement("div"); c.className="card";
    c.innerHTML="<div class='row'><b>"+factsEsc(w.name)+" · "+SCHED_DAYS[selCell.day]+"</b></div>";
    if(to && to.status==="approved"){
      const note=document.createElement("div"); note.className="muted"; note.textContent="✓ Approved day off"+(to.reason?" — "+to.reason:"")+". Clear the day off to schedule a shift."; c.appendChild(note);
    } else {
      const start=document.createElement("input"); start.type="time"; start.id="shiftStart"; start.value=sh.start||"09:00"; start.style.margin="0 8px 0 0";
      const end=document.createElement("input"); end.type="time"; end.id="shiftEnd"; end.value=sh.end||"17:00";
      const fld=document.createElement("div"); fld.className="fld"; fld.innerHTML="<span class='flab'>Shift</span>"; fld.appendChild(start); fld.appendChild(document.createTextNode(" to ")); fld.appendChild(end); c.appendChild(fld);
      const save=document.createElement("button"); save.className="primary"; save.textContent="Save shift"; save.style.margin="8px 8px 0 0"; save.onclick=()=>{ const at=selCell; selCell=null; setShift(at.id, at.day, start.value, end.value); }; c.appendChild(save);
      if(sh.start){ const clr=document.createElement("button"); clr.textContent="Clear"; clr.style.marginTop="8px"; clr.onclick=()=>{ const at=selCell; selCell=null; setShift(at.id, at.day, null, null); }; c.appendChild(clr); }
      // shift coverage — offer this shift, then reassign it to an eligible co-worker
      if(sh.id){ const cv=document.createElement("div"); cv.style.cssText="margin-top:10px;border-top:1px solid var(--line);padding-top:8px";
        if(!sh.offered){ const off=document.createElement("button"); off.textContent="Offer for coverage"; off.onclick=()=>{ selCell=null; offerShift(sh.id); }; cv.appendChild(off); }
        else { const m=document.createElement("div"); m.className="muted"; m.textContent="↔ Needs coverage — reassign to:"; cv.appendChild(m);
          const opts=document.createElement("div"); opts.className="opts";
          staff.filter(o=>o.id!==selCell.id).forEach(o=>{ const offday=timeoffReq(o.id, selCell.day); const busy=cellShift(o.id, selCell.day);
            const blocked=(offday&&offday.status==="approved")||busy; const ot=(weeklyHours(o.id)+shiftHrs(sh))>OT_THRESHOLD;
            const bt=document.createElement("button"); bt.textContent=o.name+(ot?" (OT)":""); if(blocked){ bt.disabled=true; bt.title=busy?"already scheduled that day":"approved off that day"; }
            bt.onclick=()=>{ selCell=null; coverShift(sh.id, o.id); }; opts.appendChild(bt); });
          cv.appendChild(opts);
          const cancel=document.createElement("button"); cancel.textContent="Cancel offer"; cancel.style.marginTop="8px"; cancel.onclick=()=>{ selCell=null; cancelOffer(sh.id); }; cv.appendChild(cancel);
        }
        c.appendChild(cv);
      }
    }
    // time-off controls — request (worker), approve/deny (manager), cancel an approved day off
    const tw=document.createElement("div"); tw.style.cssText="margin-top:10px;border-top:1px solid var(--line);padding-top:8px";
    if(!to){ const ri=document.createElement("input"); ri.id="offReason"; ri.placeholder="reason (optional)"; ri.style.cssText="margin-right:8px;max-width:180px";
      const rb=document.createElement("button"); rb.textContent="Request day off"; rb.onclick=()=>{ const at=selCell; selCell=null; requestTimeoff(at.id, w.name, at.day, ri.value); }; tw.appendChild(ri); tw.appendChild(rb);
    } else if(to.status==="pending"){ const m=document.createElement("div"); m.className="muted"; m.textContent="Time-off requested"+(to.reason?": "+to.reason:""); tw.appendChild(m);
      const ap=document.createElement("button"); ap.className="primary"; ap.textContent="Approve day off"; ap.style.margin="6px 8px 0 0"; ap.onclick=()=>askTimeoff(to, "approved"); tw.appendChild(ap);
      const dn=document.createElement("button"); dn.textContent="Deny"; dn.style.marginTop="6px"; dn.onclick=()=>askTimeoff(to, "denied"); tw.appendChild(dn);
    } else { const cancel=document.createElement("button"); cancel.textContent="Cancel day off"; cancel.onclick=()=>askTimeoff(to, "denied"); tw.appendChild(cancel); }
    c.appendChild(tw); app.appendChild(c);
  }
  // manager queue — pending time-off requests at a glance
  const pend=pendingTimeoff();
  if(pend.length){ const q=document.createElement("div"); q.className="card"; q.innerHTML="<div class='row'><b>Time-off requests</b> <span class='pill'>"+pend.length+"</span></div>";
    pend.forEach(t=>{ const row=document.createElement("div"); row.className="line";
      row.innerHTML="<span>"+factsEsc(t.name)+" · "+SCHED_DAYS[t.day]+(t.reason?" — "+factsEsc(t.reason):"")+"</span>";
      const sp=document.createElement("span"); sp.className="spacer"; row.appendChild(sp);
      const ap=document.createElement("button"); ap.className="primary"; ap.textContent="Approve"; ap.style.marginRight="6px"; ap.onclick=()=>askTimeoff(t, "approved"); row.appendChild(ap);
      const dn=document.createElement("button"); dn.textContent="Deny"; dn.onclick=()=>askTimeoff(t, "denied"); row.appendChild(dn);
      q.appendChild(row); });
    app.appendChild(q);
  }
  // publish + notify
  const pub=document.createElement("div"); pub.className="card";
  const total=staff.reduce((h,w)=>h+weeklyHours(w.id),0);
  pub.innerHTML="<div class='line'><span>Scheduled this week</span><span class='spacer'></span><b>"+total.toFixed(1)+" h</b></div>";
  if(DB.schedule && DB.schedule.published){ const pl=document.createElement("div"); pl.className="muted"; pl.style.margin="6px 0"; const said=Object.entries(DB.schedule.texts||{}).map(e=>e[0]+": "+e[1]).join(", "); pl.textContent="✓ Published"+(said?" · "+said:(DB.schedule.notified&&DB.schedule.notified.length)?" · texted "+DB.schedule.notified.join(", "):(textingOn()?"":" · nobody was texted, so let the team know")); pub.appendChild(pl); }
  const pb=document.createElement("button"); pb.className="primary"; pb.textContent=(DB.schedule&&DB.schedule.published)?"Re-publish":"📣 Publish schedule"; pb.style.marginTop="6px"; pb.onclick=()=>{ publishSchedule(); }; pub.appendChild(pb); onlyHere(pub);
  app.appendChild(pub);
}

