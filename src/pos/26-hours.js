/* @timeclock @payroll — hours worked: open and forgotten shifts, and putting hours right with a name on it (src/pos/26-hours.js) */
/* TIME CLOCK — staff punch in/out by PIN, then a welcome screen (daily message + specials + encouragement).
   v0.44 adds worker-rights Phase 2: unpaid BREAKS (start/end), REAL-TIME EARNINGS while on shift, and a
   worker-protective BREAK-RULES engine (meal/rest reminders surfaced by default; operators tune, they don't
   silently remove). Config: FLOW.staff [{id,name,pin,wage?}], optional FLOW.welcome {message,specials:[...]},
   optional FLOW.labor {mealAfterHrs,mealMins,restEveryHrs,restMins}. Punches land in DB.punches. */
const CLOCK_CHEERS = ["Have a great shift!","You've got this.","Thanks for being here.","Let's make it a good one.","The team's glad you're on today."];
// worker-protective defaults — a shop that configures nothing still reminds workers of their breaks
const LABOR_DEFAULTS = { mealAfterHrs:5, mealMins:30, restEveryHrs:4, restMins:10 };
/* @timeclock @settings — meal and rest break rules: worker-protective defaults that the flow's labor config overrides, so an unconfigured shop still reminds */
function laborRules(){ return Object.assign({}, LABOR_DEFAULTS, (FLOW.labor)||{}); }

/* @timeclock — a person's punch with no clock-out, or undefined; this is what "on the clock" means everywhere, who the activity log credits included */
function openPunch(staffId){ return (DB.punches||[]).find(p=>p.staffId===staffId && !p.out); }
/* @timeclock @payroll — true for a punch still open after 16 hours: a missed clock-out, not a shift (the hub's time clock marks the same length) */
function missedOut(p){ return !!p && !p.out && Date.now()-p.inTs > 16*3600000; }
/* HOURS THAT NEED A LOOK — a shift of more than fourteen hours is nearly always a forgotten clock-out. The person is asked when they really left, but nobody writes their own pay: it counts for nothing until somebody
   who does payroll has put the times right in the Office, with their PIN. The person then sees what was changed, and signs it or says it is wrong. */
const LONG_SHIFT=14*36e5, HOURS_FROM=Date.UTC(2026,11,20);   // the rule starts with the version that brought it: a shift that had ended before keeps its hours. The same two numbers as facts/modules/timeclock.js
/* @timeclock @payroll — true for a finished shift too long to be paid as it stands */
function toCheck(p){ return !!p && !!p.out && !p.fix && (!!p.long || (p.outTs>=HOURS_FROM && p.outTs-p.inTs>LONG_SHIFT)); }
/* @timeclock @payroll — all that somebody has to look at: forgotten clock-outs, very long shifts, and changes the worker says are wrong */
function hoursOpen(){ return (DB.punches||[]).filter(p=>missedOut(p) || toCheck(p) || (p.fix && p.fix.ok===false)); }
/* @timeclock @clock — the first moment after the shift began at which the clock showed this time of day, or null when that is not in the past */
function saidTime(p, words){ const m=/(\d{1,2})[:.](\d{2})\s*(am|pm)?/i.exec(String(words||"")); if(!m) return null; let h=+m[1]; if(m[3]) h=h%12+(/pm/i.test(m[3])?12:0); if(h>23 || +m[2]>59) return null; const d=new Date(p.inTs); d.setHours(h, +m[2], 0, 0); if(d.getTime()<=p.inTs) d.setDate(d.getDate()+1); return d.getTime()<=Date.now()?d.getTime():null; }
/* @timeclock @payroll — clocking out: after a very long shift it asks when they really left first */
function leave(staff){ const p=openPunch(staff.id); if(!p) return; let said=null; if(Date.now()-p.inTs>LONG_SHIFT){ const w=prompt("You clocked in at "+hmOf(p.inTs)+" on "+dayOf(p.inTs)+". That is "+Math.round((Date.now()-p.inTs)/36e5)+" hours ago. When did you really leave? Write it like 17:30", ""); if(w==null) return; said=saidTime(p, w); if(!said){ flash("Write the time you left like 17:30"); return; } } clockNow().clockOut(staff, said); }
/* @timeclock @hub @payroll — the hub's punches as this computer knows them. A change of somebody's hours counts once the hub has taken it, never before: it may still refuse */
function hubPunches(ids){ return globalThis.CustomPOSFacts.clock.punches(FACTS.st.log.all().filter(e=>e.pos || e.type!=="clock.edit"), FACTS.staff, ids); }
/* @timeclock @hub — the shift a punch is on the hub, or null for one kept on this computer */
function shiftIdOf(p){ if(!FACTS.on || !FACTS.ready || !FACTS.st) return null; const ids=new Map(); hubPunches(ids); for(const [q, id] of ids) if(String(q.staffId)===String(p.staffId) && q.inTs===p.inTs) return id; return null; }
/* @timeclock @clock — a moment as the browser's day-and-time box writes it */
function dtLocal(ts){ return ts?dayOf(ts)+"T"+hmOf(ts):""; }
/* @timeclock @clock — a shift's two ends in words */
function spanSay(a, b){ return dayOf(a)+" "+hmOf(a)+" to "+(b?(dayOf(b)===dayOf(a)?"":dayOf(b)+" ")+hmOf(b):"never clocked out"); }
/* @timeclock @payroll @storage — changes one shift kept on this computer, and keeps what it was before with who changed it and why */
function putHours(db, list, p, a, b, who, why){ const q=(db[list]||[]).find(x=>String(x.staffId)===String(p.staffId) && x.inTs===p.inTs); if(!q) return false; const was=q.fix||{ in:q.inTs, out:q.outTs }; Object.assign(q, { inTs:a, in:hmOf(a), outTs:b, out:hmOf(b), fix:{ id:newLineId(), by:who?who.name:"", why:why||"", ts:Date.now(), in:was.in, out:was.out } });
  (q.breaks||[]).forEach(x=>{ const s=Math.min(b, Math.max(a, x.startTs)), e=Math.min(b, Math.max(a, x.endTs==null?b:x.endTs)); Object.assign(x, { startTs:s, start:hmOf(s), endTs:e, end:hmOf(e) }); }); return true; }
/* @timeclock @clock — the time in one of the two boxes; one nobody changed is the time it was filled with, to the second (an hour that comes twice in autumn is not guessed) */
function hoursRead(id){ const i=document.getElementById(id); return i.ts && i.value===dtLocal(i.ts) ? i.ts : new Date(i.value).getTime(); }
/* @hub @fact @permission — did the server take this fact? It waits for the answer; "no" also when the server cannot be reached */
async function serverTook(e){ await factsSettle(); const has=()=>{ const x=FACTS.st && e && FACTS.st.log.get(e.id); return !!(x && x.pos); }; for(let i=0; i<30 && !has() && FACTS.st && FACTS.st.inFlight; i++) await new Promise(r=>setTimeout(r,100)); factsRefresh(true); return has(); }
/* @timeclock @payroll @permission @screen — the box to put a shift right: two times, then the yes of somebody who does payroll, never the person themselves */
function hoursBox(p){ fixClose(); const wrap=document.createElement("div"), c=document.createElement("div"); wrap.id="fixBox"; wrap.setAttribute("role","dialog"); wrap.setAttribute("aria-modal","true"); wrap.style.cssText="position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:80;display:flex;align-items:center;justify-content:center;padding:16px"; c.className="card"; c.style.cssText="max-width:420px;width:100%;margin:0"; wrap.appendChild(c);
  const add=(tag, text, style)=>{ const e=document.createElement(tag); if(text) e.textContent=text; if(style) e.style.cssText=style; c.appendChild(e); return e; }, box=(id, label, ts)=>{ add("label", label, "display:block;margin-top:8px").htmlFor=id; const i=add("input"); i.id=id; i.type="datetime-local"; i.value=dtLocal(ts); i.ts=ts||0; return i; };
  add("b", "Hours of "+p.name, "font-size:18px;display:block"); add("div", "On the clock: "+spanSay(p.inTs, p.outTs)+(p.said?". They say they left at "+hmOf(p.said):"")+(p.fix && p.fix.note?". They say: "+p.fix.note:""), "margin:4px 0"); const a=box("fixIn", "Came", p.inTs), b=box("fixOut", "Left", p.said && !p.fix?p.said:p.outTs);
  const go=add("button", "Save these hours", "margin-top:12px"), no=add("button", "Cancel", "margin:12px 0 0 8px"); go.id="hoursSave"; go.className="primary"; no.onclick=fixClose; go.onclick=()=>{ const x=hoursRead("fixIn"), y=hoursRead("fixOut"); if(!(x>0) || !(y>x) || y>Date.now()){ flash("The times must be in the past, and leaving comes after coming"); return; } if(y-x>16*36e5){ flash("That is more than 16 hours"); return; }
    const label="Hours of "+p.name+": "+spanSay(x, y), id=shiftIdOf(p); fixClose(); if(!id){ withApproval("hours", label, (who, why)=>{ freshDB(); let ok=putHours(DB, "punches", p, x, y, who, why); if(FACTS.on) ok=putHours(DB, "punchesBeforeFacts", p, x, y, who, why) || ok; if(!ok){ flash("That shift is not here any more"); return false; } saveDB(DB); logActivity("clock", label+", was "+spanSay(p.inTs, p.outTs)+(why?": "+why:"")); }, { not:p.staffId }); return; }
    let by=null, words=""; withApproval("hours", label, (who, why)=>{ by=who; words=why; }, { not:p.staffId, keys:[], then:async g=>{ if(!g || !by) return; FACTS.passes={ [by.id]:g }; try{ const e=factsRecordNow("clock.edit", p.staffId, { empId:p.staffId, shiftId:id, in:x, out:y, why:String(words||"").slice(0,300) }, by.id); if(!(await serverTook(e))) flash(SYNC.down||!FACTS.st.refusedOwed?"The server could not be reached, so nothing is changed yet. Try again when it is back.":"The server did not take that change. It needs somebody with the payroll right"); }finally{ FACTS.passes={}; render(); } } }); };
  document.body.appendChild(wrap); a.focus(); }
/* @timeclock @payroll @employee @screen — to the worker: what was changed on their hours, by whom and why; they sign it or say it is wrong */
function signCard(app, id){ (DB.punches||[]).filter(p=>String(p.staffId)===String(id) && p.fix && p.fix.ok==null).forEach(p=>{ const c=document.createElement("div"); c.className="card"; c.style.borderColor="var(--warn)"; const add=(tag, text)=>{ const e=document.createElement(tag); e.textContent=text; c.appendChild(e); return e; };
    add("b", (p.fix.by||"Somebody")+" changed your hours"); add("div", "From "+spanSay(p.fix.in, p.fix.out)+" to "+spanSay(p.inTs, p.outTs)+(p.fix.why?". Why: "+p.fix.why:"")+"."); const yes=add("button", "That is right"), no=add("button", "That is not right"); yes.className="primary"; no.style.marginLeft="8px"; yes.onclick=()=>signHours(p, true); no.onclick=()=>{ const w=prompt("What is right? Your manager will read this.", ""); if(w!=null) signHours(p, false, w); }; app.appendChild(c); }); }
/* @timeclock @payroll @employee @log — writes down the worker's answer, on the hub or on this computer */
async function signHours(p, ok, note){ note=String(note||"").trim().slice(0,300); logActivity("clock", p.name+(ok?" signed the change of their hours":" says the change of their hours is wrong"+(note?": "+note:""))); if(shiftIdOf(p)){ await factsRecord("hours.signed", p.staffId, { empId:p.staffId, edit:p.fix.id, ok, ...(note?{ note }:{}) }, p.staffId); render(); return; }
  freshDB(); ["punches","punchesBeforeFacts"].forEach(l=>(DB[l]||[]).forEach(q=>{ if(q.fix && q.fix.id===p.fix.id) Object.assign(q.fix, { ok, note, okTs:Date.now() }); })); saveDB(DB); render(); }
/* @timeclock @payroll @report @screen — in the Office: shifts somebody has to look at, each with the button to put it right */
function hoursCard(app){ const l=hoursOpen(); if(!l.length) return; const c=document.createElement("div"); c.className="card"; c.id="hoursCheck"; c.style.borderColor="var(--warn)"; const t=document.createElement("div"); t.innerHTML="<b>Hours to look at</b><div class='muted'>These count for no pay and no tips until somebody has put them right, except a change the worker says is wrong.</div>"; c.appendChild(t);
  l.forEach(p=>{ const row=document.createElement("div"), s=document.createElement("span"), sp=document.createElement("span"), b=document.createElement("button"); row.className="line"; s.textContent=p.name+": "+spanSay(p.inTs, p.outTs)+(p.fix?". They say this is wrong"+(p.fix.note?": "+p.fix.note:""):p.said?". They say they left at "+hmOf(p.said):""); sp.className="spacer"; b.textContent="Put right"; b.onclick=()=>hoursBox(p); row.append(s, sp, b); c.appendChild(row); }); app.appendChild(c); }
/* THE TEAM IN THE OFFICE — the day somebody leaves, one button closes every screen they had open and their PIN opens nothing. What they worked and did stays. On a hub it is a fact every computer reads
   (employee.set), and a new PIN and another role are given here too; on one computer the names and PINs are in the shop's file, and this only says who is switched off. */
/* @employee @settings — was this person switched off on this computer */
function isOff(id){ return !!(((DB&&DB.settings)||{}).staffOff||[]).includes(String(id)); }
