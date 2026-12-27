/* @render @screen — the shop's colours, the notices at the top and the drawing of the page; also sharing tips and customers who stopped coming (src/pos/18-drawing-the-page.js) */
// brand color → the whole accent; a light brand gets dark ink for contrast (WCAG-ish luminance test)
/* @render @parse — reads a short or long hex colour into red, green and blue, or null if it is not one */
function hexToRgb(h){ h=(h||"").replace('#',''); if(h.length===3) h=h.split('').map(c=>c+c).join(''); const n=parseInt(h,16); return isNaN(n)?null:[(n>>16)&255,(n>>8)&255,n&255]; }
/* @render — chooses dark or white text so buttons stay readable on the shop's brand colour */
function readableInk(hex){ const c=hexToRgb(hex); if(!c) return "#ffffff"; const L=(0.299*c[0]+0.587*c[1]+0.114*c[2])/255; return L>0.62?"#111418":"#ffffff"; }
/* @render @settings — paints the shop's colour, name and logo (or first-letter badge) onto the page header and accents */
function applyBranding(){
  const color=FLOW.branding.brandColor||"#1f6feb"; const rs=document.documentElement.style;
  rs.setProperty('--brand', color); rs.setProperty('--brand-ink', readableInk(color));
  const c=hexToRgb(color); if(c) rs.setProperty('--brand-tint','rgba('+c[0]+','+c[1]+','+c[2]+',.13)');
  const logo=FLOW.branding.logo, li=document.getElementById('brandLogo'), dot=document.getElementById('brandDot');
  if(logo){ li.src=logo; li.style.display='block'; dot.style.display='none'; }
  else { li.style.display='none'; dot.style.display='inline-flex'; dot.style.background=color; dot.textContent=((FLOW.branding.name||'C').trim()[0]||'C').toUpperCase(); }
  document.getElementById("bizName").textContent = FLOW.branding.name;
}
/* @render @hub @error — on every screen of a several-computers shop: says when this device is not sharing orders, and why, with a way to connect. Selling goes on. True when it drew the connect form instead of the screen */
function connectNotice(app, station){
  const lost=FACTS.on && FACTS.need==="connect", no=!lost && SYNC.on && SYNC.refused && !(FACTS.on && !FACTS.ready); if(!lost && !no){ return false; }
  if(lost && FACTS.open) return stationGate(app, station, []);
  if(lost && station && /^(timeclock|worker)$/.test(station.type)) return false;   // these show the connect form themselves
  const c=document.createElement("div"); c.className="card"; c.id="connectNotice"; c.style.borderColor="var(--bad)"; const t=document.createElement("div");
  t.textContent=lost ? "This device is not connected to your shop. Orders rung here stay on this device until it is." : "Your hub is not sharing orders with this device: "+SYNC.refused+". Orders rung here stay on this device.";
  c.appendChild(t); if(FACTS.on){ const b=document.createElement("button"); b.className="primary"; b.style.marginTop="8px"; b.textContent="Connect this device"; b.onclick=()=>{ if(!lost) factsDisconnect(); FACTS.open=true; render(); }; c.appendChild(b); }
  else if(SYNC.askCode){ const i=document.createElement("input"), b=document.createElement("button"); i.id="hubCode"; i.placeholder="Shop code"; i.autocomplete="off"; i.style.cssText="width:180px;margin:8px 8px 0 0"; b.className="primary"; b.textContent="Use this code"; b.onclick=()=>{ if(!i.value.trim()) return; hubCode(SYNC.url(), i.value); document.activeElement.blur(); SYNC.push(); SYNC.pull(); }; c.append(i, b); const m=document.createElement("div"); m.className="muted"; m.style.marginTop="6px"; m.textContent="It is on the screen of the computer the hub runs on."; c.appendChild(m); }
  app.appendChild(c); return false; }
/* @render @station @nav — reloads the data and redraws the page for this device's station type, or the station picker if none; called after nearly every change */
function render(){
  DB = loadDB(); if(draft) DRAFT.save();
  setupInstall();
  applyBranding();
  const station = boundStation();
  document.getElementById("stationLabel").textContent = station ? "· "+station.label : "";
  const chg = document.getElementById("changeStation"); chg.style.display = station ? "" : "none"; chg.onclick = unbind;
  const app = document.getElementById("app"), open=station && station.id===render.at ? [...app.querySelectorAll("details[open][id]")].map(d=>d.id) : []; render.at=station&&station.id; app.innerHTML = "";
  if(open.length) queueMicrotask(()=>open.forEach(id=>{ const d=document.getElementById(id); if(d) d.open=true; }));   // what somebody folded out stays so when news from another computer draws the screen again
  if(WHOSE){ askWhose(app, WHOSE); return; } if(NEWER){ chg.style.display="none"; newerScreen(app); return; } PRACTICE.bar(app); if(!station || station.type==="report") PRACTICE.notice(app); if(flowNotice(app)) return;
  if(connectNotice(app, station)) return;
  hubWaits(app); helpNow(app, station); if(station && station.type!=="board" && station.type!=="tracker") sendBackCard(app); if(station && station.type==="report"){ attentionCard(app); nobodyAsks(app); } const notes=[...app.children];
  if(!station){ renderPicker(app); return; }
  if(station.type==="intake")           renderIntake(app, station);
  else if(station.type==="production" || station.type==="staging") renderPipeline(app, station);
  else if(station.type==="fulfillment") renderCheckout(app, station);
  else if(station.type==="central"){ renderIntake(app, station); renderCheckout(app, station); }
  else if(station.type==="board")       renderBoard(app, station);
  else if(station.type==="tracker")     renderTracker(app, station);
  else if(station.type==="report")      renderReport(app, station);
  else if(station.type==="detail")      renderDetail(app, station);
  else if(station.type==="route")       renderRoute(app, station);
  else if(station.type==="timeclock")   renderTimeclock(app, station);
  else if(station.type==="booking")     renderBooking(app, station);
  else if(station.type==="kds")         renderKDS(app, station);
  else if(station.type==="floor")       renderFloor(app, station);
  else if(station.type==="schedule")    renderSchedule(app, station);
  else if(station.type==="worker")      renderWorker(app, station);
  if(notes.length && !notes[0].isConnected) app.prepend(...notes);   // some screens draw themselves from a clean page
}

/* TIP POOLING — pooled tips shared fairly by hours worked (opt-in). Helps tipped hourly staff split evenly.
   On when FLOW.endpoints.payment.tipPool (or .tip.pool). Distribution is by the hours each worker worked that day. */
/* @payroll @settings — tells whether this shop shares tips by hours worked; off unless the flow asks for it */
function tipPoolOn(){ const pay=FLOW.endpoints&&FLOW.endpoints.payment; return !!(pay && (pay.tipPool || (pay.tip&&pay.tip.pool))); }
/* @timeclock @payroll — paid time of one punch that fell on one local day, in ms: a shift past midnight is split, breaks come off the day they fell on, a missed clock-out counts nothing */
function dayMs(p, day){ if(missedOut(p) || toCheck(p)) return 0;
  const [y,m,d]=day.split("-").map(Number), from=new Date(y,m-1,d).getTime(), to=new Date(y,m-1,d+1).getTime(), now=Date.now();
  const span=(a,b)=>Math.max(0, Math.min(b,to)-Math.max(a,from));
  return Math.max(0, span(p.inTs, p.out?p.outTs:now) - (p.breaks||[]).reduce((s,b)=>s+span(b.startTs, b.end?b.endTs:now), 0)); }
/* @timeclock @payroll — who worked on a day: [{id, name, hours, cost}], one row per worker (not per name); tips, labor hours and labor cost all come from here */
function dayWork(day){ const by=new Map();
  (DB.punches||[]).forEach(p=>{ const h=dayMs(p, day)/3600000; if(!h) return; const k=String(p.staffId!=null?p.staffId:p.name);
    const w=by.get(k)||{id:k, name:p.name, hours:0, cost:0}; w.hours+=h; w.cost+=h*((p.wage!=null?p.wage:staffWage(p.staffId))||0); by.set(k,w); });
  return [...by.values()].sort((a,b)=>String(a.name).localeCompare(String(b.name))); }
/* @payroll @money — splits pooled tips by hours worked, {worker id: dollars}, in whole cents that add up to the pool exactly */
function splitTips(work, tips){ const pool=cents(tips), tot=work.reduce((s,w)=>s+w.hours,0), out={}; if(!(tot>0) || pool<=0) return out;
  const part=work.map(w=>{ const exact=pool*w.hours/tot, c=Math.floor(exact+1e-9); return {id:w.id, c, over:exact-c}; });
  let spare=pool-part.reduce((s,x)=>s+x.c,0); [...part].sort((a,b)=>b.over-a.over).forEach(x=>{ if(spare>0){ x.c++; spare--; } });
  part.forEach(x=>{ out[x.id]=x.c/100; }); return out; }
/* @money @payroll @report — the tips that came in on a day, for sharing out; one given back on a later day never takes money from the staff of that day */
function tipsForDay(day){ return Math.max(0, daySales(day).tip); }
/* @payroll @money — one worker's cut of a day's pooled tips, by the hours they worked that day; shown in the worker portal */
function tipShareFor(staffId, day){ return splitTips(dayWork(day), tipsForDay(day))[String(staffId)]||0; }

/* WIN-BACK — regulars we haven't seen in a while. Bringing a lapsed customer back is cheaper than finding a new
   one; this surfaces them so the owner can invite them in one tap (over the notify seam). */
/* @customer @settings — days without a visit before a customer counts as lapsed, thirty unless the shop sets its own */
function winbackDays(){ return (FLOW.endpoints && FLOW.endpoints.winback && +FLOW.endpoints.winback.days) || 30; }
/* @customer — each customer's newest order time, {customer key: time}, from one pass over the orders */
function lastVisits(){ const last=new Map(), seen=new Map((DB.customers||[]).map(c=>[custKey(c), custKey(c)]));   // known people first; only an old order under another name needs the slower look
  DB.records.forEach(r=>{ if(!r.customer) return; const own=custKey(r.customer); let k=r.customer.id?own:seen.get(own);
    if(k===undefined){ const c=customerOf(r.customer); k=c?custKey(c):""; seen.set(own,k); }
    if(k && (r.ts||0)>(last.get(k)||0)) last.set(k, r.ts); }); const old=(DB.movedOut||{}).seen||{}; Object.keys(old).forEach(k=>{ if(old[k]>(last.get(k)||0)) last.set(k, old[k]); }); return last; }
/* @customer @report — lists customers with a phone who have ordered before but not within the win-back window, longest absent first */
function lapsedCustomers(){ const cut=Date.now()-winbackDays()*86400000, visits=lastVisits(); return (DB.customers||[]).filter(c=>c.phone).map(c=>({c, last:visits.get(custKey(c))||0})).filter(x=>x.last>0 && x.last<cut).sort((a,b)=>a.last-b.last); }

/* COMMISSION & TIPS report — money-math primitive: per-performer service sales, commission %, tips */
