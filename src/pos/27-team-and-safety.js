/* @employee @timeclock — the team in the Office, breaks and earnings, and asking for help (src/pos/27-team-and-safety.js) */
/* @employee @permission @screen — the team with its buttons */
function teamCard(app){ const hub=FACTS.on && FACTS.ready && FACTS.staff, all=hub?Array.from(FACTS.staff.byId.values()):FLOW.staff||[]; if(!all.length || (FACTS.on && !hub)) return; const det=document.createElement("details"); det.className="card"; det.id="team"; const h=document.createElement("summary"); h.innerHTML="<b>Team</b>"; det.appendChild(h); const off=s=>hub?s.active===false:isOff(s.id);
  /* @employee @permission — would this leave the shop with nobody who can say yes? Then it is not done, also when another window was quicker */
  const last=s=>{ const now=hub?factsStaff():(FLOW.staff||[]).filter(x=>!isOff(x.id)), boss=now.filter(x=>isBoss(x) && x.pin), own=now.filter(x=>x.role==="owner"); return (s.role==="owner" && own.length<2 && own.some(x=>x.id===s.id)) || (boss.length<2 && boss.some(x=>x.id===s.id)); };
  const set=(s, label, change, words)=>{ const no=()=>{ if((change.active!==false && change.role!=="staff") || !last(s)) return false; flash("Somebody has to be left who can say yes. Make somebody else an owner or manager first."); return true; }; if(no()) return;
    if(!hub){ withApproval("staff", label, ()=>{ freshDB(); if(no()) return false; const l=new Set(((DB.settings||{}).staffOff)||[]); if(change.active===false) l.add(String(s.id)); else l.delete(String(s.id)); DB.settings=Object.assign({}, DB.settings||{}, { staffOff:[...l] }); saveDB(DB); if(change.active===false && String(workerId)===String(s.id)) workerId=null; logActivity("admin", s.name+" "+words); }); return; }
    let by=null; withApproval("staff", label, who=>{ by=who; }, { keys:[], then:async g=>{ if(!g || !by) return; FACTS.passes={ [by.id]:g }; try{ const e=factsRecordNow("employee.set", s.id, { empId:s.id, set:change }, by.id); if(!(await serverTook(e))) flash(FACTS.st.refusedOwed?"The server did not take that. It needs somebody with the right to change the team":"The server could not be reached, so the other computers do not have this yet. Try again when it is back."); else logActivity("admin", s.name+" "+words); }finally{ FACTS.passes={}; render(); } } }); };
  all.forEach(s=>{ const row=document.createElement("div"), n=document.createElement("span"), sp=document.createElement("span"); row.className="line"; n.textContent=s.name+" · "+(s.role||"staff")+(off(s)?" · switched off":""); sp.className="spacer"; row.append(n, sp); const btn=(t, f)=>{ const b=document.createElement("button"); b.textContent=t; b.style.cssText="padding:4px 10px;margin-left:6px"; b.onclick=f; row.appendChild(b); };
    if(off(s)) btn("Let back in", ()=>set(s, "Let "+s.name+" back in", { active:true }, "was let back in")); else { if(hub){ btn("New PIN", async()=>{ const v=(prompt("A new PIN for "+s.name+", 4 to 8 digits", "")||"").trim(); if(!v) return; if(!/^\d{4,8}$/.test(v)){ flash("A PIN is 4 to 8 digits"); return; } const S=globalThis.CustomPOSFacts.staff; if(await S.empByPin(v, factsStaff().filter(x=>x.id!==s.id))){ flash("Somebody else has that PIN. Take another."); return; } set(s, "A new PIN for "+s.name, { pin:await S.pinRecord(v) }, "was given a new PIN"); });
        if(s.role!=="owner") btn(s.role==="manager"?"Make staff":"Make manager", ()=>set(s, (s.role==="manager"?"Make "+s.name+" staff":"Make "+s.name+" a manager"), s.role==="manager"?{ role:"staff", perms:{ payroll:false, employees:false } }:{ role:"manager", perms:{ payroll:true, employees:true } }, "is now "+(s.role==="manager"?"staff":"a manager"))); }
      btn("Switch off", ()=>set(s, "Switch off "+s.name, { active:false }, "was switched off")); } det.appendChild(row); });
  const m=document.createElement("div"); m.className="muted"; m.style.marginTop="6px"; m.textContent=hub?"Somebody switched off is signed out everywhere, and their PIN opens nothing. If they used their own phone, take that phone off your server's list too.":"Somebody switched off cannot clock in, sign in or say yes"+(SYNC.on?" on this computer. Do the same on each other computer":"")+". To take on somebody new or give a new PIN, change your shop's file in the builder."; det.appendChild(m); app.appendChild(det); }
/* @timeclock — true while the punch has a break with no end; safe to call with no punch */
function onBreak(p){ return !!(p && (p.breaks||[]).some(b=>!b.end)); }
/* @timeclock — the punch's unfinished break record, used to show when it began */
function curBreak(p){ return p && (p.breaks||[]).find(b=>!b.end); }
/* @timeclock @payroll — total unpaid break time on a punch in ms, a break still running counted up to now */
function breakMs(p){ const now=Date.now(); return (p.breaks||[]).reduce((s,b)=> s + ((b.end?b.endTs:now)-b.startTs), 0); }
/* @timeclock @payroll — paid time in ms: clocked span minus breaks, an open punch counted to now, never negative; labor cost, tips and pay all rest on it */
function workedMs(p){ if(toCheck(p)) return 0; const now=Date.now(); return Math.max(0, ((p.out?p.outTs:now)-p.inTs) - breakMs(p)); }  // paid time = clocked minus unpaid breaks
/* @timeclock @payroll — a person's paid hours summed over every punch held; despite the name there is no day filter */
function hoursToday(staffId){ return (DB.punches||[]).filter(p=>p.staffId===staffId).reduce((s,p)=> s + workedMs(p), 0)/3600000; }
/* @payroll @employee — hourly wage from the setup's staff list, 0 when unset; a zero hides every earnings figure */
function staffWage(staffId){ const s=(FLOW.staff||[]).find(x=>x.id===staffId); return (s&&+s.wage)||0; }
/* @payroll @money @timeclock — live pay estimate, hours held × setup wage, with no overtime premium */
function earnedToday(staffId){ return hoursToday(staffId) * staffWage(staffId); }
// worker-protective reminder: due a meal break once past mealAfterHrs with none taken yet
/* @timeclock @schedule — the reminder text when a meal or rest break is due, else null; silent while on break, and a short break does not count as the meal */
function breakDue(p){ if(!p) return null; const r=laborRules(); if(onBreak(p)) return null;
  const worked=workedMs(p)/3600000;
  const tookMeal=(p.breaks||[]).some(b=> b.end && (b.endTs-b.startTs)/60000 >= r.mealMins*0.6 );
  if(r.mealAfterHrs && worked>=r.mealAfterHrs && !tookMeal)
    return "You've worked "+worked.toFixed(1)+" h — you're due a "+r.mealMins+"-minute meal break.";
  const anyBreak=(p.breaks||[]).length>0;   // a rest break after a stretch with none at all
  if(r.restEveryHrs && worked>=r.restEveryHrs && !anyBreak)
    return "You've been on "+worked.toFixed(1)+" h without a break — take a "+r.restMins+"-minute breather.";
  return null;
}
// --- worker safety: file an incident / injury report, or a panic "get help now" alert (rides the notify seam) ---
const INCIDENT_TYPES = ["Injury","Safety hazard","Harassment","Near miss","Other"];
/* @employee @settings — the choices in the safety report form: the flow's own list, else the built-in one */
function incidentTypes(){ return (FLOW.safety && FLOW.safety.types) || INCIDENT_TYPES; }
/* @employee @report — safety incidents nobody has acknowledged; nothing calls it, the office screen filters its own list */
function openIncidents(){ return (DB.incidents||[]).filter(i=>!i.ack); }
/* @employee @report — the office's Acknowledge button: marks a safety report seen and saves; the report itself is kept */
function ackIncident(id){ freshDB(); const i=(DB.incidents||[]).find(x=>x.id===id); if(i){ i.ack=true; i.owe="seen"; } saveDB(DB); render(); BOARD.send(); }
/* @employee @screen — on the Office and the counter: somebody asked for help and nobody has said yet that they saw it */
function helpNow(app, station){ if(!station || !/^(report|central|intake)$/.test(station.type)) return; const l=(DB.incidents||[]).filter(i=>i.urgent && !i.ack && Math.min(Math.abs(Date.now()-(i.ts||0)), Math.abs(Date.now()-(i.got||0)))<7*864e5); if(!l.length) return; const c=document.createElement("div"); c.className="card noprint"; c.id="helpNow"; c.style.borderColor="var(--bad)";
  l.forEach(i=>{ const row=document.createElement("div"), b=document.createElement("button"), s=document.createElement("span"); row.className="line"; s.textContent="🆘 "+i.name+" asked for help at "+hmOf(i.ts)+(station.type==="report" && i.note?": "+i.note:"")+". Go and see."; const sp=document.createElement("span"); sp.className="spacer"; b.textContent="I have seen it"; b.onclick=()=>ackIncident(i.id); row.append(s, sp, b); c.appendChild(row); }); app.appendChild(c); }
/* WHAT THE WHOLE SHOP MUST SEE — safety reports and appointments are facts on a hub (facts/modules/board.js): what is made at one computer is on the others. Each is saved here first and marked with what the hub is
   still owed (`owe`), so nothing is lost when the hub is away, or older and without this. */
const BOARD={ busy:false, mods:null, asked:0,
  /* @hub @sync — does this shop's hub keep them; asked once, and again every minute while it does not */
  async ok(){ if(!FACTS.on || !FACTS.ready || !FACTS.st) return false; if((!this.mods || !this.mods.includes("board")) && Date.now()-this.asked>60000){ this.asked=Date.now(); try{ this.mods=(await fetch(FACTS.hub+"/v2/health").then(x=>x.json())).modules||[]; }catch(e){ this.asked=0; } } return !!this.mods && this.mods.includes("board"); },
  /* @hub @sync — is this computer sharing them, as far as it knows */
  get shared(){ return !!(FACTS.on && this.mods && this.mods.includes("board")); },
  /* @hub @sync @booking @employee — writes down as facts what the hub is owed; the mark goes only when the fact is in this device's own log */
  async send(){ if(this.busy) return; const due=()=>(DB.incidents||[]).some(i=>!i.on || i.owe) || (DB.bookings||[]).some(b=>!b.on || b.owe); if(!FACTS.on || !due()) return; this.busy=true; try{ if(!(await this.ok())) return; freshDB();
      const put=(type, id, p)=>factsRecordNow(type, id, p), mark=(l, id, f)=>{ freshDB(); const x=(DB[l]||[]).find(y=>y.id===id); if(x){ f(x); saveDB(DB); } };
      /* the server writes a call for help itself, under its own clock (/v2/help) */
      const call=async report=>{ const j=await fetch(FACTS.hub+"/v2/help",{ method:"POST", headers:hubHeaders(FACTS.hub), body:JSON.stringify({ report, now:Date.now() }), signal:AbortSignal.timeout(8000) }).then(r=>r.json()); return !!(j && (j.ok || j.never)); };
      for(const i of (DB.incidents||[]).slice()){ if(!i.on && await call({ id:i.id, kind:String(i.type||"Other").slice(0,80), name:String(i.name||"(unknown)").slice(0,120), note:String(i.note||"").slice(0,1000), urgent:!!i.urgent, ts:Math.round(+i.ts)||1, ...(i.staffId!=null?{ staffId:String(i.staffId).slice(0,64)||"?" }:{}) })) mark("incidents", i.id, x=>{ x.on=1; if(x.ack) x.owe="seen"; }); }
      for(const i of (DB.incidents||[]).slice()){ if(i.on && i.owe && put("safety.seen", i.id, { id:i.id })) mark("incidents", i.id, x=>{ delete x.owe; }); }
      for(const b of (DB.bookings||[]).slice()){ if(b.on && !b.owe) continue; const all={}; ["name","service","date","time","staff","phone","status","orderNo"].forEach(k=>{ if(b[k]!=null && b[k]!=="" ) all[k]=b[k]; }); const set=b.on?b.owe:all; if(put("booking.set", b.id, { id:b.id, set })) mark("bookings", b.id, x=>{ x.on=1; if(JSON.stringify(x.owe)===JSON.stringify(b.owe)) delete x.owe; }); }
      await factsAfter(); }catch(e){ console.error("not shared yet", e); }finally{ this.busy=false; } },
  /* @hub @sync @booking @employee — what the other computers wrote, laid over this one's own; a change made here and not sent yet stays */
  take(){ const v=FACTS.vw.logFold("board"), db=loadDB(), was=JSON.stringify([db.incidents, db.bookings]), inc=db.incidents=db.incidents||[], bks=db.bookings=db.bookings||[];
    v.reports.forEach(r=>{ let i=inc.find(x=>x.id===r.id); if(!i) inc.push(i={ id:r.id, staffId:r.staffId||null, name:r.name, type:r.kind, note:r.note||"", urgent:r.urgent, ts:r.ts, at:hmOf(r.ts), day:dayOf(r.ts), ack:false, on:1, from:r.station, got:Date.now() }); if(r.ack) i.ack=true; });
    v.bookings.forEach(n=>{ let x=bks.find(y=>y.id===n.id); if(!x) bks.push(x={ on:1 }); Object.assign(x, n, x.owe||{}); });
    /* what this computer keeps by itself is bounded: every call nobody has seen, and the newest of the rest. The server keeps them all */
    const keep=(l, most, open, ts)=>{ if(l.length>most){ const old=l.filter(x=>!open(x)).sort((a,b)=>ts(b)-ts(a)).slice(most); if(old.length){ const s=new Set(old); l.splice(0, l.length, ...l.filter(x=>!s.has(x))); } } }; keep(inc, 300, i=>!i.on || i.owe || (!i.ack && i.urgent), i=>i.ts||0); keep(bks, 2000, b=>!b.on || b.owe, b=>Date.parse(b.date||"")||0);
    if(JSON.stringify([inc, bks])!==was){ persistDB(db); if(DB && DB!==db){ DB.incidents=inc; DB.bookings=bks; } drawSoon(); } setTimeout(()=>this.send(), 0); } };
/* @hub @screen — on a list that does not travel: says so, in a shop with several computers */
function onlyHere(el){ if(!SYNC.on && !FACTS.on) return; const m=document.createElement("div"); m.className="muted"; m.style.marginTop="4px"; m.textContent="Kept only on this computer. Use one computer for it."; el.appendChild(m); }
/* @employee @sms @report — saves a safety report or panic alert, then texts the configured manager phone if a sender is connected; the screen is told whether it really went, and a failed text never blocks the record */
function fileIncident(staff, type, note, urgent){ freshDB(); DB.incidents=DB.incidents||[];
  const rec={ id:"I"+newLineId(), staffId:staff?staff.id:null, name:staff?staff.name:"(unknown)", type, note:note||"", urgent:!!urgent, ts:Date.now(), at:nowHM(), day:todayStr(), ack:false };
  DB.incidents.push(rec); setTimeout(()=>BOARD.send(), 0);
  const phone=FLOW.safety && FLOW.safety.alertPhone;   // alert a manager if configured — never blocks the record
  let sent=false; const words=(urgent?"🆘 HELP NOW — ":"⚠️ Incident — ")+rec.name+": "+type+(note?" — "+note:"")+" @ "+rec.at;
  if(phone && hubTexts()){ incidentSent=urgent?"sending":"filed"; saveDB(DB); render();
    const said=ok=>{ if(incidentSent==="sending"){ incidentSent=ok?"help":"alone"; render(); } };
    textsAsk("/v2/text",{ key:"alert:"+rec.id, kind:"alert", to:phone, body:words.slice(0,600) }).then(j=>said(/^(sent|delivered)$/.test(j.status)), ()=>said(false)); return; }
  if(phone && FLOW.endpoints && FLOW.endpoints.notify){ try{ const res=notifyAdapter().send(phone, words); sent=!!(res && res.status==="sent"); }catch(e){} }
  incidentSent = urgent?(sent?"help":"alone"):"filed"; saveDB(DB); render();
}
