/* @fact @employee @identity — the team on the facts hub: who is on it, and adding them (src/pos/29-facts-team.js) */
/* the team card: everyone on a brand-new hub, or who the hub is missing — a PIN typed for each, and (when the hub has people) who adds them */
/* @timeclock @sync @render — on a hub: the line that says how this device stands with it, and Disconnect (nothing on one computer) */
function stationStatus(app){
  if(!FACTS.on) return;
  const sh=document.createElement("div"); sh.className="muted"; sh.id="factsStatus"; sh.style.margin="4px 0 8px"; sh.textContent="Shared through the hub · "+factsStatusText()+" ";
  const dc=document.createElement("button"); dc.id="factsDisconnect"; dc.textContent="Disconnect this device"; dc.style.cssText="font-size:12px;padding:2px 8px;margin-left:6px"; dc.onclick=factsDisconnect; sh.appendChild(dc); app.appendChild(sh);
}
/* @timeclock @employee @render — on a hub that is connected: the team card for whoever the hub is missing (nothing on one computer) */
function stationTeam(app){ if(FACTS.on && FACTS.ready) renderFactsTeam(app); }
/* @employee @render @fact — the card that takes a PIN for each person the hub is missing, plus an approver when it has staff; false when nobody is missing */
function renderFactsTeam(app){
  const missing = factsMissing(), empty = !(FACTS.staff && FACTS.staff.byId.size); if(!missing.length) return false;
  const c = document.createElement("div"); c.className = "card"; c.id = "factsTeam";
  c.innerHTML = empty ? "<h2 style='margin:2px 0'>Bring your team onto the hub</h2><p class='muted'>This hub has nobody on staff yet. Type a PIN for each person (4 to 8 digits); the first is the owner. Each PIN leaves this device only as a scrambled hash.</p>"
    : "<h2 style='margin:2px 0'>Add " + missing.length + " " + (missing.length===1?"person":"people") + " to the hub</h2><p class='muted'>They are in your setup but not on the hub yet. Type a PIN for each, then an owner or manager confirms with their own PIN.</p>";
  missing.forEach(function(s){ const l=document.createElement("label"); l.style.cssText="display:block;margin:4px 0"; l.textContent=s.name+(s.role==="owner"||(empty&&s===(missing.find(x=>x.role==="owner")||missing[0]))?" (owner)":"")+" — PIN"; const i=document.createElement("input"); i.type="password"; i.inputMode="numeric"; i.autocomplete="off"; i.setAttribute("data-pin", String(s.id)); i.style.cssText="display:block;max-width:160px"; l.appendChild(i); c.appendChild(l); });
  if(!empty){
    const who=document.createElement("select"); who.id="factsApprover"; factsStaff().filter(s=>globalThis.CustomPOSFacts.staff.can(s, "employees", FACTS.staff)).forEach(function(s){ const o=document.createElement("option"); o.value=s.id; o.textContent=s.name; who.appendChild(o); });
    const pin=document.createElement("input"); pin.id="factsApproverPin"; pin.type="password"; pin.inputMode="numeric"; pin.placeholder="their PIN"; pin.autocomplete="off"; pin.style.cssText="max-width:120px;margin-left:8px";
    const row=document.createElement("div"); row.style.margin="8px 0"; row.appendChild(document.createTextNode("Added by ")); row.appendChild(who); row.appendChild(pin); c.appendChild(row);
  }
  const b=document.createElement("button"); b.className="primary"; b.textContent=FACTS.busy?"Adding…":(empty?"Add my team":"Add them"); b.disabled=FACTS.busy; b.onclick=function(){ factsAddTeam(c); }; c.appendChild(b);
  app.appendChild(c); return true;
}
/* @timeclock @sync @render — what a PIN screen shows first when this device is meant for a hub: connect it, connecting, read-only, a problem,
   or bring the team on — true when it drew one (on one computer it draws nothing) */
function stationGate(app, station, staff){
  if(!FACTS.on) return false;
  if(FACTS.need==="connect"){
    const c=document.createElement("div"); c.className="card"; c.style.maxWidth="440px";
    c.innerHTML="<h2 style='margin:2px 0'>Connect this device</h2><p class='muted'>Orders, customers and the time clock are shared through your hub, and it answers only devices the shop has connected. Ask whoever runs the hub for this device's name and setup token.</p>";
    if(FACTS.error){ const er=document.createElement("div"); er.id="factsError"; er.style.cssText="color:var(--bad);margin:6px 0"; er.textContent=FACTS.error; c.appendChild(er); }
    const f=(id,label,val,type)=>{ const l=document.createElement("label"); l.style.cssText="display:block;margin:6px 0"; l.textContent=label; const i=document.createElement("input"); i.id=id; i.value=val||""; if(type) i.type=type; i.autocomplete="off"; i.style.cssText="display:block;width:100%"; l.appendChild(i); c.appendChild(l); return i; };
    const cfg=factsCfg()||{}, pre=FACTS.pre||{}, here=/^https?:$/.test(location.protocol)&&/^\/app\//.test(location.pathname)?location.origin:"", hub=f("factsHub","Hub address", pre.name?here:(cfg.hub||here||FLOW.factsHub||"")), name=f("factsStation","Device name (as the hub knows it)", pre.name||cfg.station||""), tok=f("factsToken","Setup token",pre.token||"","password");
    const go=document.createElement("button"); go.className="primary"; go.textContent="Connect"; go.style.marginTop="8px";
    go.onclick=()=>{ const h=hub.value.trim(), n=name.value.normalize("NFC").replace(/[\u2018\u2019]/g,"'").trim(), t=tok.value.trim();
      if(!/^https?:\/\/[^\s"'<>]+$/.test(h) || !/^[\p{L}\p{N}][\p{L}\p{M}\p{N} '_.:-]*$/u.test(n) || n.length>64 || t.length<20){ flash("Enter the hub address (https://…), the device name and its setup token"); return; }
      FACTS.error=null; factsConnect(h, n, t); };
    c.appendChild(go); app.appendChild(c); return true;
  }
  if(FACTS.error){ const e=document.createElement("div"); e.className="card"; e.style.cssText="border-color:var(--bad)"; e.innerHTML="<b>The shared time clock has a problem</b><div class='muted'></div>"; e.querySelector(".muted").textContent=FACTS.error; const r=document.createElement("button"); r.textContent="Try again"; r.onclick=()=>{ FACTS.error=null; if(FACTS.ready){ factsRefresh(true); render(); } else factsBoot(); }; e.appendChild(r); app.appendChild(e); return true; }
  if(!FACTS.ready){ const w=document.createElement("div"); w.className="card muted"; w.textContent="Connecting to the hub…"; app.appendChild(w); return true; }
  if(FACTS.st && FACTS.st.readOnly){ const w=document.createElement("div"); w.className="card"; w.innerHTML="<b>This device is open in another window or tab</b><div class='muted'></div>"; w.querySelector(".muted").textContent=factsStatusText(); const r=document.createElement("button"); r.textContent="Check again"; r.onclick=()=>{ factsPull(true); }; w.appendChild(r); app.appendChild(w); return true; }
  if(!staff.length){ if(!renderFactsTeam(app)){ const e=document.createElement("div"); e.className="empty card"; e.textContent="Nobody is on staff yet, on the hub or in setup. Add your team in the builder."; app.appendChild(e); } return true; }
  return false;
}
/* @timeclock @employee — who works here, for the clock and every PIN: the hub's staff (with their PIN hashes) when this device is on a
   hub, else the setup's */
function clockStaff(){ return FACTS.on ? factsStaff() : (FLOW.staff||[]).filter(s=>!isOff(s.id)); }
/* @timeclock @permission — whose PIN this is, among clockStaff() narrowed by ok(): a plain compare of the setup's PINs on one computer;
   on a hub, the hub's PIN hashes by the origin shop's empByPin (core/staff.js: what was typed is trimmed, each record at its own cost, the
   first match in list order) — slow() is told first, since that takes a moment */
async function pinOwner(pin, ok, slow){
  PINS.said=""; pin=String(pin).trim(); const box=ok?"":"_clock", g=pinGuard(box); if(g.until>Date.now()){ if(!g.tried){ g.tried=1; pinKeep(box, g); logActivity("access", "a PIN was tried while the PIN box was closed"); } PINS.said=pinWait(g); return null; }
  if(FACTS.on && !FACTS.ready) return null;
  const all=clockStaff(), list=all.filter(s=>!ok||ok(s)); let hit;
  if(FACTS.on){ if(slow) slow(); hit=await globalThis.CustomPOSFacts.staff.empByPin(pin, list); }
  else { const same=all.filter(s=>pinIs(s, pin)); if(same.length>1){ PINS.said="Two people have that PIN, so it cannot be used. Give one of them a new one in the builder."; return null; } hit=list.find(s=>s===same[0]); }
  if(!hit && pin) pinWrong(box); return hit||null;
}
/* @identity @permission — whether this is the person's PIN: scrambled in a shop's own file, plain in the demo */
function pinIs(s, pin){ const p=s.pin; if(p==null || p==="" || !pin) return false; if(typeof p!=="object") return String(p)===pin; const k=p.s+pin; if(PINS.k!==k){ PINS.k=k; PINS.h=pinScramble(pin, p.s).h; } return PINS.h===p.h; }
