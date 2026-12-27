/* @booking @screen — appointments, and turning one into an order (src/pos/32-bookings.js) */
/* APPOINTMENTS — book a customer + service + time; check-in turns a booking into a real order in the pipeline.
   Bookings live in DB.bookings; services are the catalog items. Staff options come from FLOW.staff/performers. */
let bookForm = { name:"", service:"", date:"", time:"", staff:"" };
/* @booking @hub — changes an appointment, or adds one, and notes what the hub is owed; the caller has just read the data */
function saveBooking(id, set){ DB.bookings=DB.bookings||[]; let b=DB.bookings.find(x=>x.id===id); if(!b) DB.bookings.push(b={ id }); Object.assign(b, set); if(b.on) b.owe=Object.assign({}, b.owe, set); saveDB(DB); setTimeout(()=>BOARD.send(), 0); }
/* @booking @clock — the other appointments that person has at that hour, or that hour for a shop with nobody to choose; one with "anyone" is not counted against anybody */
function bookedToo(bk){ const mins=x=>{ const [h,m]=String(x.time||"").split(":").map(Number); return h*60+m; }, len=x=>Math.max(1, +(FLOW.catalog.find(i=>i.id===x.service)||{}).duration||0), a=mins(bk); if(!bk.date || !(a>=0) || (!bk.staff && providerNames().length)) return [];
  return (DB.bookings||[]).filter(x=>x.id!==bk.id && x.status!=="REMOVED" && x.date===bk.date && (x.staff||"")===(bk.staff||"") && a<mins(x)+len(x) && mins(x)<a+len(bk)); }
/* @booking @employee — who can be booked: the flow's performers, else every staff name */
function providerNames(){ return (FLOW.performers) || (FLOW.staff||[]).map(s=>s.name); }
/* @booking @order @intake — turns a booking into a one-line order at list price on its normal path and marks the booking with its order number */
function checkInBooking(bk){
  freshDB(); { const now=(DB.bookings||[]).find(x=>x.id===bk.id); if(!now || now.status!=="BOOKED"){ flash("That appointment was already checked in or taken off"); render(); return; } } const number=nextNumber();
  const item=FLOW.catalog.find(i=>i.id===bk.service); if(!item){ flash("What was booked is no longer on your list"); return; }
  const line={ id:"L"+number, catId:item.id, name:item.name, modLabel:"", flags:[], performer:bk.staff||null, price:item.price, qty:1, category:item.category, path:(item.path||[]).slice(), stage:0 };
  const rec={ id:orderId(number), number, lines:[line], tenders:[], createdAt:nowHM(), ts:Date.now(), fromBooking:bk.id };
  stampTax(rec); if(bk.name){ rec.customer={ name:bk.name, phone:bk.phone||"" }; }
  if(storesOn()) rec.storeId = homeStore() || defaultStoreId();
  rec.status = allComplete(rec) ? "READY" : "INPROGRESS";
  DB.records.push(rec);
  saveBooking(bk.id, { status:"CHECKEDIN", orderNo:rec.number }); render();
}
/* @booking @screen — new appointment form, today's appointments and the days to come; asks before one person is booked twice at one hour */
function renderBooking(app, station){
  app.innerHTML="<h2>"+factsEsc(station.label)+"</h2>";
  const services=FLOW.catalog;
  // booking form
  const f=document.createElement("div"); f.className="card"; f.innerHTML="<div class='row'><b>New appointment</b></div>";
  const mk=(label,el)=>{ const d=document.createElement("div"); d.className="fld"; const s=document.createElement("span"); s.className="flab"; s.textContent=label; d.appendChild(s); d.appendChild(el); return d; };
  const name=document.createElement("input"); name.id="bkName"; name.placeholder="Customer"; name.value=bookForm.name; name.oninput=e=>bookForm.name=e.target.value;
  const svc=document.createElement("select"); svc.id="bkService"; svc.innerHTML="<option value=''>— service —</option>"+services.map(i=>"<option value='"+factsEsc(i.id)+"'"+(bookForm.service===i.id?" selected":"")+">"+factsEsc(i.name)+" ("+money(i.price)+")</option>").join(""); svc.onchange=e=>bookForm.service=e.target.value;
  const time=document.createElement("input"); time.id="bkTime"; time.type="time"; time.value=bookForm.time; time.oninput=e=>bookForm.time=e.target.value;
  f.appendChild(mk("Customer", name)); f.appendChild(mk("Service", svc)); { const day=document.createElement("input"); day.id="bkDate"; day.type="date"; day.value=bookForm.date||todayStr(); day.oninput=e=>bookForm.date=e.target.value; f.appendChild(mk("Day", day)); } f.appendChild(mk("Time", time));
  const provs=providerNames();
  if(provs.length){ const st=document.createElement("select"); st.id="bkStaff"; st.innerHTML="<option value=''>— anyone —</option>"+provs.map(n=>"<option"+(bookForm.staff===n?" selected":"")+">"+factsEsc(n)+"</option>").join(""); st.onchange=e=>bookForm.staff=e.target.value; f.appendChild(mk("With", st)); }
  const add=document.createElement("button"); add.className="primary"; add.textContent="Book it"; add.style.marginTop="8px";
  add.onclick=()=>{ if(!bookForm.service||!bookForm.time){ flash("Pick a service and a time"); return; } freshDB(); const bk={ id:"B"+newLineId(), name:bookForm.name, service:bookForm.service, date:bookForm.date||todayStr(), time:bookForm.time, staff:bookForm.staff, status:"BOOKED" }, too=bookedToo(bk), shut=closedOn(Date.parse(bk.date+"T12:00:00"));
    if(too.length && !confirm((bk.staff||"Somebody")+" is already booked on "+bk.date+": "+too.map(x=>x.time+" "+(x.name||"Guest")).join(", ")+". Book this one too?")) return; if(shut && !confirm("The shop is closed on "+bk.date+". Book it anyway?")) return;
    saveBooking(bk.id, bk); bookForm={ name:"", service:"", date:"", time:"", staff:"" }; render(); };
  f.appendChild(add); app.appendChild(f);
  // today's schedule (sorted by time)
  const today=todayStr(), list=(DB.bookings||[]).filter(b=>b.status!=="REMOVED" && (!b.date || b.date>=today)).sort((a,b)=>((a.date||today)+(a.time||"")).localeCompare((b.date||today)+(b.time||""))); let under=today;
  const sc=document.createElement("div"); sc.className="card"; sc.innerHTML="<div class='row'><b>Today's schedule</b></div>";
  if(!list.length){ const e=document.createElement("div"); e.className="muted"; e.textContent="No appointments yet."; sc.appendChild(e); }
  list.forEach(bk=>{ if((bk.date||today)!==under){ under=bk.date; const d=document.createElement("div"); d.className="muted"; d.style.marginTop="10px"; d.textContent=under; sc.appendChild(d); } const item=FLOW.catalog.find(i=>i.id===bk.service)||{name:"?"}; const row=document.createElement("div"); row.className="line";
    const done=bk.status==="CHECKEDIN";
    row.innerHTML="<span><b>"+factsEsc(bk.time||"—")+"</b> · "+factsEsc(bk.name||"Guest")+" — "+factsEsc(item.name)+(bk.staff?" <span class='pill'>"+factsEsc(bk.staff)+"</span>":"")+(!done && bookedToo(bk).length?" <span class='pill flag'>booked twice</span>":"")+(done?" <span class='pill clock good'>checked in #"+factsEsc(bk.orderNo)+"</span>":"")+"</span><span class='spacer'></span>";
    if(!done){ const ci=document.createElement("button"); ci.className="good"; ci.textContent="Check in"; ci.style.padding="4px 10px"; ci.onclick=()=>checkInBooking(bk); row.appendChild(ci); }
    { const cx=document.createElement("button"); cx.textContent="Remove"; cx.style.cssText="padding:4px 10px;margin-left:6px"; cx.onclick=()=>{ if(!done && !confirm("Take off "+(bk.name||"Guest")+", "+(bk.date||"")+" "+(bk.time||"")+"?")) return; freshDB(); saveBooking(bk.id, { status:"REMOVED" }); render(); }; row.appendChild(cx); }
    sc.appendChild(row); });
  if(!BOARD.shared) onlyHere(sc); app.appendChild(sc);
}

/* KITCHEN DISPLAY (KDS) — interactive: live tickets with a prep timer that ages green→yellow→red, oldest first,
   and a Bump that fires the whole ticket ready. Thresholds from FLOW.kds {warnSec,badSec} (default 5/10 min). */
/* @order @render @clock — the kitchen ticket's age pill; its thresholds come from the kds config, separate from the shop's order timer */
function kdsChip(r){
  const k=FLOW.kds||{warnSec:300,badSec:600}; const el=(Date.now()-(r.ts||Date.now()))/1000;
  const cls = el>=k.badSec ? "bad" : el>=k.warnSec ? "warn" : "good";
  return "<span class='pill clock "+cls+"'>"+fmtDur(el)+"</span>";
}
// bump only fires the released (current-course) lines; held courses wait until fired
/* @assemble @validate — what a bump would skip: a checklist not ticked off, or pieces not counted, at a station some released piece still has to pass */
function bumpStops(r){ const out=[]; (FLOW.stations||[]).forEach(st=>{ const here=r.lines.filter(l=>courseReleased(r,l) && (l.path||[]).slice(l.stage).includes(st.id)); if(!here.length) return; const done=(r.checks||{})[st.id]||{}; if((st.checklist||[]).some((x,i)=>!done[i])) out.push(st.label+": checklist"); if(st.reconcile && here.some(l=>!reconChecked(r,st,l))) out.push(st.label+": count the pieces"); }); return out; }
/* @order @assemble — finishes every released line at all its stations at once, held courses untouched, then may mark the order ready */
function bumpRecord(r){ if(bumpStops(r).length){ flash("Not finished at "+bumpStops(r).join(", ")); return; } r.lines.forEach(l=>{ if(courseReleased(r,l)) l.stage=(l.path||[]).length; }); r.bumpedAt=nowHM(); afterChange(r); render(); }
