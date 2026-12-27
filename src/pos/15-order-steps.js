/* @order @station @clock @inventory — how an order moves from station to station, its promise time, and what is left in stock (src/pos/15-order-steps.js) */
/* @order @station — true once a line has passed every station on its path */
function lineComplete(l){ return (l.stage||0) >= (l.path||[]).length; }
/* @order @station — true when every line is finished; what allows an order to become READY */
function allComplete(r){ return r.lines.every(lineComplete); }
// COURSE PACING: with coursing on, only fired courses reach the line; later courses hold until "fired".
/* @settings @order — tells whether this shop holds later courses back; off means everything goes to the kitchen at once */
function coursingOn(){ return !!(FLOW.endpoints && FLOW.endpoints.coursing); }
/* @order — which course a line belongs to, with first course assumed when none was chosen */
function courseOf(l){ return l.course||1; }
/* @order @station — says whether the kitchen may see a line yet: always when coursing is off, else only if its course has been fired */
function courseReleased(r, l){ return !coursingOn() || courseOf(l) <= (r.firedCourse||1); }
/* @order @settings — the course's name from the shop's own list, or a plain numbered label */
function courseLabel(n){ const c=(FLOW.endpoints&&FLOW.endpoints.coursing&&FLOW.endpoints.coursing.labels)||FLOW.courses; return (c&&c[n-1]) || ("Course "+n); }
/* @order — the highest course number on an order, at least one */
function maxCourse(r){ return Math.max(1, ...r.lines.map(courseOf)); }
/* @order — true while an in-progress order still has unfired courses; shows the fire button */
function heldCourses(r){ return coursingOn() && (r.firedCourse||1) < maxCourse(r) && r.status==="INPROGRESS"; }
/* @order @station — releases the next course to the kitchen, saves and redraws */
function fireNextCourse(r){ r.firedCourse=(r.firedCourse||1)+1; saveDB(DB); render(); }
/* @station @order — the lines waiting at a station now: unfinished, course fired, and this station next on their path */
function linesAtStation(r, stationId){ return r.lines.filter(l => !lineComplete(l) && courseReleased(r,l) && l.path[l.stage]===stationId); }
/* @order @station — call after moving lines along: flips a finished order to READY, and always saves */
function afterChange(r){ if(r.status==="INPROGRESS" && allComplete(r)){ r.status="READY"; r.readyTs=Date.now(); autoText(r); } saveDB(DB); }

/* --- TIMER / SLA service: one primitive, aging or back-scheduled-due, threshold colors --- */
/* @render @clock — turns seconds into short h/m or m:ss text for timer badges, never negative */
function fmtDur(s){ s=Math.max(0,Math.round(s)); if(s>=3600){ const h=Math.floor(s/3600), m=Math.round((s%3600)/60); return h+"h "+m+"m"; } const m=Math.floor(s/60); return m+":"+String(s%60).padStart(2,"0"); }
/* A PROMISE LANDS ON A DAY THE SHOP IS OPEN — the owner says in the Office which days of the week it is open and which dates it is closed. A promise that would fall on another day moves to the next open one, at the
   same hour, and is written on the order when it is made: a closed day added later does not change what a customer was already told. */
/* @clock @settings — is the shop closed on the day of this moment */
function closedOn(ms){ const h=FLOW.hours||{}, open=Array.isArray(h.openDays)?h.openDays:[]; return (open.length>0 && !open.includes(new Date(ms).getDay())) || (h.closedDates||[]).includes(dayOf(ms)); }
/* @clock @order @settings — when an order made at this moment is promised for, or 0 in a shop that promises nothing */
function promiseFor(ts){ const t=FLOW.timer; if(!t || t.mode!=="due" || !ts) return 0; const d=new Date(ts+t.promiseSec*1000); for(let i=0;i<370 && closedOn(d.getTime());i++) d.setDate(d.getDate()+1); return d.getTime(); }
/* @clock @order — what this order's customer was told, or 0 */
function dueOf(r){ const t=FLOW.timer; return t && t.mode==="due" ? (+r.promised || promiseFor(r.ts)) : 0; }
/* @render @clock @order — draws an order's green, amber or red timer, counting up its age or down to the promised time as the flow says */
function clockChip(r){
  const t=FLOW.timer; if(!t||!r.ts) return "";
  let cls, txt;
  if(t.mode==="due"){ const rem=(dueOf(r) - Date.now())/1000;
    cls = rem<0 ? "bad" : rem<=t.warnSec ? "warn" : "good"; txt = rem<0 ? "OVERDUE" : "due "+fmtDur(rem); }
  else { const el=(Date.now()-r.ts)/1000; cls = el>=t.badSec ? "bad" : el>=t.warnSec ? "warn" : "good"; txt = fmtDur(el); }
  return " <span class='pill clock "+cls+"'>"+txt+"</span>";
}

/* --- the RULES EVALUATOR: par/86 remaining, and modifier requirements --- */
/* @inventory — counts units of an item sold across all saved orders plus the draft being rung; no daily reset, and returns are not put back */
function soldOf(catId){
  let n = DB.records.reduce((s,r)=> r.voided ? s : s + r.lines.filter(l=>l.catId===catId).reduce((a,l)=>a+l.qty,0), 0);
  n += ((DB.movedOut||{}).sold||{})[catId]||0; if(draft) n += draft.lines.filter(l=>l.catId===catId).reduce((a,l)=>a+l.qty,0);
  return n;
}
/* @inventory — how many are left of an item with a set count, or unlimited when it has none */
function remainingOf(item){ return item.par==null ? Infinity : item.par - soldOf(item.id); }
/* @inventory @catalog — true when a counted item has run out, which disables its tile at the counter */
function is86(item){ return remainingOf(item) <= 0; }
// INVENTORY: on-hand = starting stock + any received − everything sold. Tracked only when item.stock is set.
/* ===================================== INVENTORY ===================================== */
/* @inventory — an item is stock-tracked only if the catalog gives it a starting stock */
function tracksStock(item){ return item.stock!=null; }
/* @inventory — works out on-hand from starting stock plus adjustments less units sold; never stored as its own number */
function stockOnHand(item){ return (item.stock||0) + ((DB.received||{})[item.id]||0) - soldOf(item.id); }
// reason-coded stock change: receive/transfer add or remove, waste removes, recount sets the on-hand
const STOCK_REASONS = { "Receive":1, "Transfer in":1, "Transfer out":-1, "Waste":-1, "Recount":0 };
/* @inventory @log — the only way stock changes by hand: turns a reason and quantity into a signed change, with a recount setting the level, and logs it */
function adjustStock(item, qty, reason){
  qty=Number(qty)||0; if(!qty && reason!=="Recount") return;
  const sign=STOCK_REASONS[reason]!=null?STOCK_REASONS[reason]:1;
  const delta = reason==="Recount" ? +(qty - stockOnHand(item)) : sign*Math.abs(qty);
  DB.received=DB.received||{}; DB.received[item.id]=(DB.received[item.id]||0)+delta;
  DB.adjustLog=DB.adjustLog||[]; DB.adjustLog.push({ catId:item.id, name:item.name, reason, delta, at:nowHM(), day:todayStr() });
  saveDB(DB); logActivity("stock", reason+" "+item.name+" "+(delta>0?"+":"")+delta); render();
}
/* @inventory — true when tracked stock is at or below its reorder point, or at zero when none is set */
function isLowStock(item){ return tracksStock(item) && stockOnHand(item) <= (item.reorderAt!=null?item.reorderAt:0); }
/* @inventory — true when tracked stock is at zero or below; items without stock tracking are never out */
function isOutOfStock(item){ return tracksStock(item) && stockOnHand(item) <= 0; }
/* @catalog @intake — says if tapping an item must open the options panel first: it has modifiers, add-ons, flags or needs a performer */
function needsConfig(item){ return (item.modifiers&&item.modifiers.length) || (item.addons&&item.addons.length) || (item.flags&&item.flags.length) || item.performer; }

/* ============================================================================ RENDER */
/* @money @render — formats a number as dollars and cents; needs a real number and will throw on a missing one */
function money(n){ return "$"+n.toFixed(2); }
/* THE SHOP'S CLOCK. Every time a person reads is this device's own clock, never UTC: write one with nowHM/todayStr, show one with timeOf. */
/* @clock — a moment as local 24-hour HH:MM */
function hmOf(ts){ return new Date(ts).toTimeString().slice(0,5); }
/* @clock @timeclock — the time now as local 24-hour HH:MM, for stamping */
function nowHM(){ return hmOf(Date.now()); }
/* @clock @render — the time to show for an order, log line or approval: worked out from its saved moment when it has one, because older ones were saved with the UTC hour */
function timeOf(x){ return x.ts ? hmOf(x.ts) : (x.at||x.createdAt||""); }
/* @clock — the local calendar day of a timestamp, used to group sales by business day; a missing time counts as today */
function dayOf(ts){ return new Date(ts||Date.now()).toLocaleDateString("en-CA"); }   // local YYYY-MM-DD
/* @clock — today's date in the device's own time zone, the day key used across the engine */
function todayStr(){ return new Date().toLocaleDateString("en-CA"); }
/* @clock — moves a day key forward or back by whole days, anchored at noon so daylight saving cannot skip one */
function shiftDay(dstr, delta){ const d=new Date(dstr+"T12:00:00"); d.setDate(d.getDate()+delta); return d.toLocaleDateString("en-CA"); }
/* @render @error — shows the bottom message bar, announced to screen readers; it goes away after 8 seconds, so it never sits on top of a button */
function flash(msg){ let t=document.getElementById("toast"); if(!t){ t=document.createElement("div"); t.id="toast"; t.setAttribute("role","status"); t.setAttribute("aria-live","polite"); t.style.cssText="position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--bad);color:#fff;padding:10px 16px;border-radius:8px;z-index:99;font-weight:600"; document.body.appendChild(t); } t.textContent=msg; t.style.display="block"; clearTimeout(flash.t); flash.t=setTimeout(()=>{ t.style.display="none"; }, 8000); }
