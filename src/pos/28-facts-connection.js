/* @fact @hub @station — this computer on the facts hub: connecting, sending and drawing what is shared (src/pos/28-facts-connection.js) */
/* ===================================================== THE STATION HOST, FACTS MODE (Stage 2 — docs/V2-MODULAR-IMPORT.md): this device on a hub.
   Rollout step 5 (11/1): the punches are the time clock KIT's (clockKit, below the host), which never asks which mode it runs in. This
   host connects the device, pulls, keeps the folds (the shop's station/views.js), records through the shop's one door
   (station/record.js) and hands the kit its adapter (clockKitFor). The rest of this note is the host's, as Stage 2 wrote it.
   On when the flow says storage:"facts" and the engine bundle is on the page (globalThis.CustomPOSFacts, from facts/bundle.js — the
   builder puts it in the download). Each device keeps its own log of facts in IndexedDB and sends them to the hub (facts/server.js);
   a clock-in on one tablet is on every tablet, and nothing is lost while a tablet is offline. DB.punches is REBUILT from the facts
   after every change — the time clock module's compat projection, the exact shape DB.punches has always had — with any punches this
   device held before it joined the hub kept beside them, so the tip pool, labor cost, pay estimate and reports read it unchanged.
   Staff and their PIN hashes come from the hub's staff facts; PINs are TYPED on the device when people are added (a several-stations
   download carries none) and leave it only as hashes. Nothing here touches the blob sync (SYNC).
   Stage-2 review, all taken: a reload or "Try again" left the device read-only while it still said "Welcome"; the waiting-to-send line
   read a wrong count and said "up to date" while the hub refused; connecting wiped this device's earlier punches; the team could be
   added only once; a mistyped device name could not be undone; staff names were drawn as HTML; the clock redrew every 5 s over typing;
   punches were not on the Activity log. */
const FACTS = { on:false, ready:false, need:null, error:null, st:null, remote:null, hub:"", passes:{}, staff:null, timer:null, busy:false, last:"", vw:null };
/* @fact @startup — true only when the flow asks for facts storage AND the engine bundle is on the page; decides if this device uses a hub time clock */
function factsWanted(){ return !!(!PRACTICE.on && FLOW && FLOW.storage==="facts" && typeof globalThis.CustomPOSFacts==="object" && globalThis.CustomPOSFacts); }
/* @fact @storage — the per-flow localStorage key that holds this device's hub address and station name, never its token */
function factsKey(){ return "custompos_facts_"+dataId(); }
/* @fact @storage — this device's saved hub address and station name, or null when never connected or unreadable */
function factsCfg(){ try{ return JSON.parse(localStorage.getItem(factsKey())||"null"); }catch(e){ return null; } }
/* a name from the hub is never drawn as HTML (whoever may change staff could otherwise run script on every tablet) */
/* @render @fact — escapes text for HTML; any name that may come from a hub must pass through here, or it could run script on every tablet */
function factsEsc(s){ return String(s==null?"":s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
/* stop this device's station: the pull timer and the station itself (which releases this tab's lease) */
/* @fact @station — ends the pull timer and closes the station so the tab's write lease is released; also runs on pagehide so a reload can write at once */
function factsStop(){ if(FACTS.timer){ clearInterval(FACTS.timer); FACTS.timer=null; } if(FACTS.st){ try{ FACTS.st.close(); }catch(e){} } FACTS.st=null; FACTS.remote=null; FACTS.ready=false; }
if(typeof window!=="undefined") window.addEventListener("pagehide", factsStop);   // a reload is the writer again at once, never read-only
/* start this device's station: its log from IndexedDB, its token (handed over in memory, once, by Connect), the hub over HTTP, a pull every few seconds */
/* @fact @startup @station — opens the device's local fact log and starts the hub pull; with no saved hub or token it asks to connect; the token stays in the log store */
async function factsBoot(token){
  FACTS.on = factsWanted(); if(!FACTS.on) return;
  factsStop();
  const cfg = factsCfg();
  if(!cfg || !cfg.hub || !cfg.station){ FACTS.need = "connect"; render(); return; }
  const F = globalThis.CustomPOSFacts;
  try{
    const store = await F.browserStore.openBrowserStore(cfg.station, { prefix: "custompos-facts-" });
    const st = F.station.makeStation({ id: cfg.station, persist: store });
    if(token) st.setAccess(token);   // straight into the log's own store; never in the page's storage
    if(!st.accessToken){ try{ st.close(); }catch(e){} FACTS.need = "connect"; render(); return; }   // let go of the store: Connect opens it again
    const remote = F.http.httpHub(cfg.hub, { timeoutMs: 8000, info:()=>({ build:window.CUSTOMPOS_SERVED||"", pageAt:Math.round(performance.timeOrigin||0) }) });
    st.setTransport(function(b){ b.grants = FACTS.passes; return remote.receive(b); });   // a hub-checked PIN pass rides with the facts that need one: { person: pass }, as the origin shop sends them
    FACTS.st = st; FACTS.remote = remote; FACTS.hub = cfg.hub.replace(/\/+$/,""); FACTS.ready = true; FACTS.need = null; FACTS.error = null; FACTS.last = "";
    FACTS.vw = factsViews(F);
    SYNC.owed = true; SYNC.pull(); textsTick();   // orders rung before this device was connected go up now
    await factsPull(true);
    FACTS.timer = setInterval(factsPull, 5000);
  }catch(e){ FACTS.error = String(e && e.message || e); render(); }
}
/* Connect: the hub is asked first whether this token belongs to this device name (an empty send it judges whole), so a mistype is said now,
   not discovered later as punches that never arrive */
/* @fact @hub @identity — tests the token and device name on the hub with an empty send before saving, so a mistype is refused now rather than lost punches later */
async function factsConnect(hub, name, token){
  try{
    const r = await fetch(hub.replace(/\/+$/,"") + "/v2/receive", { method:"POST", headers:{ "content-type":"application/json", "x-custompos-token": token }, body: JSON.stringify({ station: name, token: token, events: [] }) }).then(x=>x.json());
    if(!r || r.refused){ FACTS.error = "The hub did not accept this device: " + ((r && r.refused) || "no answer"); FACTS.need = "connect"; render(); return; }
  }catch(e){ FACTS.error = "The hub at " + hub + " did not answer (" + (e && e.message || e) + ")"; FACTS.need = "connect"; render(); return; }
  localStorage.setItem(factsKey(), JSON.stringify({ hub: hub, station: name }));   // the address and the name only
  FACTS.need = null; FACTS.error = null; FACTS.pre = null; FACTS.open = false; factsBoot(token);
}
/* Disconnect: this device forgets the hub (asked first when punches are still waiting to send — they stay on the device) */
/* @fact @hub @station — forgets the hub on this device; asks first when punches are still unsent, and keeps those punches here */
function factsDisconnect(){
  const owed = factsOwedCount();
  if(owed && !confirm(owed + " punch" + (owed===1?"":"es") + " on this device have not reached the hub yet. Disconnect anyway? They stay on this device and are sent if it connects again with the same name.")) return;
  try{ if(FACTS.st && !owed) FACTS.st.dropUnissuedAccess(); }catch(e){}
  factsStop(); try{ localStorage.removeItem(factsKey()); }catch(e){}
  FACTS.need = "connect"; FACTS.error = null; FACTS.staff = null; render();
}
/* @facts @fold @render — the folds a screen reads, as the origin shop keeps them (station/views.js): each followed one fact at a time and
   reused until a fact arrives; localStorage custompos-freeze-views = 1 turns on the shop's screen check */
function factsViews(F){
  return F.views.make({ V2: { staff: { fold: F.staff.fold, AGG: "staff" }, settings: { fold: F.settings.fold, AGG: "settings" }, board: { fold: F.board.fold, AGG: "board" }, incfold: F.incfold, registry: F.registry }, log: function(){ return FACTS.st ? FACTS.st.log : null; },
    follow: { lazy: true, keep: 2 }, checkOn: function(){ try{ return localStorage.getItem("custompos-freeze-views")==="1"; }catch(e){ return false; } },
    /* @fact @error — sends a warning from the fold screen check to the console and never throws */
    say: function(w){ try{ console.error(w); }catch(e){} }, setTimeout: setTimeout, clearTimeout: clearTimeout });
}
/* @fact @sync @hub — one round trip every few seconds: retake the lease, send what waits, pull what is new, refresh; each step may fail alone */
async function factsPull(first){
  if(!FACTS.ready) return;
  try{ FACTS.st.tick(); }catch(e){}   // a reload after a crash takes the lease back once a full lease has passed
  try{ await FACTS.st.commit("pull"); }catch(e){}
  try{ await globalThis.CustomPOSFacts.sync.pullAsync(FACTS.st, FACTS.remote); }catch(e){}
  factsRefresh(first===true);
}
/* @fact @sync — waits, about 8 seconds at most, for a send in flight to finish, so the next refresh shows the hub's answer */
async function factsSettle(){ for(let i=0; i<400 && FACTS.st && FACTS.st.inFlight; i++) await new Promise(r=>setTimeout(r,20)); }
/* DB.punches from the facts — and the punches this device held before it joined the hub, kept beside them (connecting never wipes a
   one-computer shop's history) — written and redrawn only when something changed, and never redrawn while someone is typing here */
/* @fact @fold @timeclock — rebuilds the page's punches from facts plus those held before joining; writes only on change and never redraws while someone types */
function factsRefresh(force){
  if(!FACTS.ready) return;
  const F = globalThis.CustomPOSFacts, all = FACTS.st.log.all();
  FACTS.staff = FACTS.vw.logFold("staff");
  sharedSettings(); BOARD.take();
  const db = loadDB();
  if(!db.factsSince){ db.punchesBeforeFacts = (db.punches||[]).slice(); db.factsSince = Date.now(); }
  const hubP = hubPunches(), shut = factsCloseHistory(db, hubP);
  const next = hubP.concat(db.punchesBeforeFacts||[]).sort((a,b)=>a.inTs-b.inTs);
  const sig = JSON.stringify([next, Array.from(FACTS.staff.byId.values()).map(s=>[s.id, s.name, s.active, s.role]), factsStatusText()]);
  if(!force && sig===FACTS.last) return;
  FACTS.last = sig; db.punches = next; persistDB(db);
  /* the page's in-memory copy too: a later save from another screen writes it back whole, and must never put back old punches or lose
     the before-the-hub marker (which would fold the hub's punches in twice) */
  if(DB && DB!==db){ DB.punches = next; DB.factsSince = db.factsSince; DB.punchesBeforeFacts = db.punchesBeforeFacts; }
  shut.forEach(function(h){ try{ logActivity("clock", (h.name||h.staffId)+"'s shift from before the hub was closed at "+h.out+", when their shift on the hub began"); }catch(e){} });
  const app = document.getElementById("app"), typing = typingNow();
  const s = boundStation(); if(s && ((/^(timeclock|report)$/.test(s.type) && !typing) || (s.type==="worker" && (!typing || (workerId!=null && !factsStaff().some(x=>String(x.id)===String(workerId))))))) render();
}
/* @facts @timeclock — a shift from before the hub, still open on this device, ends when that person's shift on the hub begins: the shop
   prefers its own open shift (station/app.js openShifts), and two open shifts would pay the overlap twice. Skeptic 11/1: with both open
   (the device held an old shift, and another tablet clocked the person in), a clock-out here closed the old one on this device only and
   the hub shift ran on. An open break on it ends then too. Changes db in place; answers the punches it closed. */
function factsCloseHistory(db, hubPunches){
  const shut = [];
  (db.punchesBeforeFacts||[]).forEach(function(h){
    if(!h || h.outTs!=null) return;
    const on = (hubPunches||[]).filter(p=>String(p.staffId)===String(h.staffId) && p.outTs==null)[0]; if(!on) return;
    const t = Math.max(h.inTs, on.inTs), at = new Date(t).toTimeString().slice(0,5);
    (h.breaks||[]).forEach(function(b){ if(b.endTs==null){ b.endTs = Math.max(b.startTs||t, t); b.end = new Date(b.endTs).toTimeString().slice(0,5); } });
    h.out = at; h.outTs = t; shut.push(h);
  });
  return shut;
}
/* record now (the fact is in this device's log at once) and show it at once; send, then refresh again. Never a "Welcome" for a punch that
   was not recorded: a refusal becomes the error card */
/* @fact @log — puts one fact in this device's log at once through the shared record door and gives it back; a refusal becomes the error card, never a false welcome */
function factsRecordNow(type, key, payload, actor){
  let made=null; const ok=globalThis.CustomPOSFacts.record.put({ record:(...a)=>{ made=FACTS.st.record(...a); return made; } }, type, key, payload, actor, function(why){ FACTS.error = String(why); render(); });   // the shop's one door (station/record.js)
  return ok && (made || true);
}
/* @fact @sync — after recording: refresh now so the screen is right at once, wait for the send to settle, refresh again */
async function factsAfter(){ factsRefresh(true); await factsSettle(); factsRefresh(true); }
/* @fact @sync @employee — records one fact and waits for its send; answers false at once when the device refused it */
async function factsRecord(type, key, payload, actor){ if(!factsRecordNow(type, key, payload, actor)) return false; await factsAfter(); return true; }
/* @fact @employee — active staff as the hub knows them, PIN hashes included; empty until the first fold */
function factsStaff(){ return FACTS.staff ? Array.from(FACTS.staff.byId.values()).filter(s=>s.active!==false) : []; }
/* @fact @sync — how many facts on this device the hub does not have yet; 0 on any error */
function factsOwedCount(){ try{ const o = FACTS.st && FACTS.st.outbox(); return o && Array.isArray(o.events) ? o.events.length : 0; }catch(e){ return 0; } }
/* what the status line says — never "up to date" while something is wrong (an error never renders as good news) */
/* @fact @sync @error — the hub status line; read-only, refused device and refused punches come before "up to date", so trouble never reads as good news */
function factsStatusText(){
  const st = FACTS.st; if(!st) return "";
  if(st.readOnly) return "This device is read-only here (" + (st.halted||"another window holds it") + "). It takes over by itself about 30 seconds after the other window is gone.";
  if(st.accessRefused) return "The hub refuses this device: " + st.accessRefused + ". Ask whoever runs the hub, then disconnect and connect again.";
  const r = st.refusedOwed || 0, n = factsOwedCount(), only = n && st.outbox().events.every(e=>/^(clock|break)\./.test(e.type)), what = k => k + (only ? " punch"+(k===1?"":"es") : " change"+(k===1?"":"s"));
  if(r) return "The hub refused " + what(r) + " from this device (kept here). Check the device name, or ask whoever runs the hub.";
  if(SYNC.down) return "The shop's server cannot be reached since "+hmOf(SYNC.down)+". "+(n?what(n)+" waiting to send, kept on this device":"Punches are kept on this device until it is back")+".";
  return n ? what(n) + " waiting to send (kept on this device until the hub has " + (n===1&&!only?"it":"them") + ")" : "up to date";
}
/* who from setup the hub is missing (everyone, on a brand-new hub) */
/* @fact @employee — setup staff the hub does not know yet, by id; everyone on a brand-new hub, and its owner when the setup names nobody (a PIN is what lets them change the shop's settings) */
function factsMissing(){ const on = new Set(FACTS.staff ? Array.from(FACTS.staff.byId.keys()) : []); const team=(FLOW.staff||[]).filter(s=>s && s.id && s.name); return team.length||on.size ? team.filter(s=>!on.has(String(s.id))) : [{ id:"owner", name:"Owner", role:"owner" }]; }
/* the team onto the hub: each PIN is TYPED here and leaves only as a hash. A brand-new hub takes its owner first; everyone after is added
   under an owner's or manager's PIN, checked BY THE HUB for a short pass. It writes only who is missing, so it runs again after a hire or an
   interrupted try (facts/modules/staff.js — a staff change needs the right and that pass; the facts are the origin shop's employee.set) */
/* @fact @employee @permission — puts missing staff on the hub with PINs sent only as hashes; first the owner, then others under a hub-checked approver PIN; safe to rerun */
async function factsAddTeam(form){
  if(FACTS.busy || !FACTS.ready) return;
  const F = globalThis.CustomPOSFacts, missing = factsMissing(), empty = !(FACTS.staff && FACTS.staff.byId.size);
  const pins = {};
  for(const s of missing){ const v = ((form.querySelector('[data-pin="'+CSS.escape(String(s.id))+'"]')||{}).value||"").trim(); if(!/^\d{4,8}$/.test(v)){ flash("Enter a 4 to 8 digit PIN for "+s.name); return; } pins[s.id] = v; }
  let approver = null, approverPin = "";
  if(empty){ approver = missing.find(s=>s.role==="owner") || missing[0]; approverPin = pins[approver.id]; }
  else { const id = (form.querySelector("#factsApprover")||{}).value; approver = factsStaff().find(s=>String(s.id)===id); approverPin = ((form.querySelector("#factsApproverPin")||{}).value||"").trim(); if(!approver){ flash("Choose who is adding them"); return; } }
  FACTS.busy = true; FACTS.passes = {}; render();
  try{
    /* a manager here keeps payroll and employees as their own permissions (the business's default manager list, core/abilities.js, has neither) */
    const setOf = async function(s){ const own = (empty && s===approver) || s.role==="owner"; const set = { name: String(s.name).slice(0,60), role: own ? "owner" : (s.role==="manager" ? "manager" : "staff"), pin: await F.staff.pinRecord(pins[s.id]) }; if(!own && s.role==="manager") set.perms = { payroll:true, employees:true }; return set; };
    if(empty && !(await factsRecord("employee.set", approver.id, { empId: approver.id, set: await setOf(approver) }, null))) throw new Error(FACTS.error || "the owner could not be added");
    const rest = missing.filter(s=>!(empty && s===approver));
    if(rest.length){
      const r = await fetch(FACTS.hub + "/v2/pin-grant", { method:"POST", headers:{ "content-type":"application/json" }, body: JSON.stringify({ token: FACTS.st.accessToken, empId: approver.id, pin: approverPin }) }).then(x=>x.json());
      if(!r.grant) throw new Error("the hub did not accept " + approver.name + "'s PIN (" + (r.refused||"no answer") + ")");
      FACTS.passes = {}; FACTS.passes[approver.id] = r.grant;
      for(const s of rest){ if(!(await factsRecord("employee.set", s.id, { empId: s.id, set: await setOf(s) }, approver.id))) throw new Error(FACTS.error || (s.name + " could not be added")); }
    }
    flash(missing.length===1 ? missing[0].name + " is on the hub" : "Your team is on the hub");
  }catch(e){ FACTS.error = String(e && e.message || e); }
  finally{ FACTS.passes = {}; FACTS.busy = false; factsRefresh(true); render(); }
}
/* @facts @timeclock — THE CLOCK KIT'S ADAPTER (the shop's kitFor, Part 3b §4): the kit gets a DB built from the facts — the hub's punches
   (the time clock module's compat projection) and the punches this device held before it joined the hub — and a saveDB that compares the
   punches with what they were and hands the differences to the shop's saver (station/record.js), recorded under the person punching:
     a new punch → clock.in · an out time → clock.out · a new break → break.start · a break's end → break.end  (no wage is written: a pay
     figure needs payroll, and the person's wage from setup applies, as it always has)
   A punch from before the hub is history on this device: a change to it (its out, a break) is kept here, so a shift left open when the
   device joined ends at that person's next clock-out on THIS device (skeptic finding 1.1: it stayed open forever) — or when their shift on
   the hub begins, whichever is first (factsCloseHistory: the hub's open shift always comes first, as at the shop). saveDB answers whether every fact was
   recorded, so the kit never shows a "Welcome" for a punch the device refused. */
function clockKitFor(){
  if(!FACTS.ready || !FACTS.st) return clockKit({ DB: { punches: [] }, saveDB: function(){ FACTS.error = "This device is not connected to its hub yet — nothing was recorded"; render(); return false; } });
  const F = globalThis.CustomPOSFacts, ids = new Map(), db = loadDB(), hubP = hubPunches(ids);
  if(factsCloseHistory(db, hubP).length){ persistDB(db); if(DB && DB!==db) DB.punchesBeforeFacts = db.punchesBeforeFacts; }   // the hub's open shift first, as factsRefresh
  const hist = (db.punchesBeforeFacts||[]).map(p=>JSON.parse(JSON.stringify(p))), at = new Map(); hist.forEach((p,i)=>at.set(p,i));
  const view = { punches: hubP.concat(hist).sort((a,b)=>a.inTs-b.inTs) };
  const was = new Map(); view.punches.forEach(p=>was.set(p, { out: p.outTs, breaks: (p.breaks||[]).map(b=>b.endTs) }));
  return clockKit({ DB: view, saveDB: function(){
    const facts = [], kept = []; let who = null;
    view.punches.forEach(function(p){
      const w = was.get(p), e = p.staffId;
      if(!w){ facts.push({ type:"clock.in", key:e, payload:{ empId:e, at:p.inTs } }); who = e; return; }
      if(at.has(p)){ if(p.outTs!==w.out || JSON.stringify((p.breaks||[]).map(b=>b.endTs))!==JSON.stringify(w.breaks)) kept.push(p); return; }
      const sid = ids.get(p), n0 = facts.length;
      (p.breaks||[]).forEach(function(b,i){
        if(i >= w.breaks.length) facts.push({ type:"break.start", key:e, payload:{ empId:e, shiftId:sid, at:b.startTs } });
        if(b.endTs!=null && (i >= w.breaks.length || w.breaks[i]==null)) facts.push({ type:"break.end", key:e, payload:{ empId:e, shiftId:sid, at:b.endTs } });
      });
      if(w.out==null && p.outTs!=null) facts.push({ type:"clock.out", key:e, payload:{ empId:e, at:p.outTs, shiftId:sid, ...(p.said?{ said:p.said }:{}) } });
      if(facts.length > n0) who = e;
    });
    if(kept.length){ const d = loadDB(); kept.forEach(p=>{ d.punchesBeforeFacts[at.get(p)] = p; }); persistDB(d); if(DB && DB!==d) DB.punchesBeforeFacts = d.punchesBeforeFacts; }
    if(!facts.length){ factsRefresh(true); return true; }
    return F.record.saver(factsRecordNow, factsAfter, function(){ return who; }, { stop: true, ok: true })(facts);
  } });
}
