/* @route @delivery @screen — the delivery route, and the kitchen screen (src/pos/33-route-and-kitchen.js) */
/* ===================================== DELIVERY ROUTE (optional) =====================================
   A `route` station is a driver's manifest. Schedule stops (a customer, a day, pickup and/or delivery), then
   work them: "Picked up" opens an undetailed drop order for that customer (reusing quick-drop — detailed later
   at the plant); "Delivered" closes that customer's ready orders. Stops live in DB.stops (a top-level
   collection, like bookings). General — any business that runs a pickup/delivery route. Enabled by a route
   station; FLOW.route.days seeds the day chips. Inert without a route station. */
/* @route @screen @driver — driver's manifest: schedule stops, filter by day, mark picked up or delivered; ready orders match a stop by phone, else name */
function renderRoute(app, station){
  freshDB(); DB.stops=DB.stops||[];
  app.innerHTML="<h2>"+factsEsc(station.label)+"</h2>";
  const days=(FLOW.route&&FLOW.route.days)||[];
  // schedule a stop
  const f=document.createElement("div"); f.className="card"; f.innerHTML="<div class='row'><b>Schedule a stop</b></div>"; onlyHere(f);
  const ph=document.createElement("input"); ph.placeholder="phone"; ph.value=stopForm.phone; ph.oninput=e=>stopForm.phone=e.target.value;
  const nm=document.createElement("input"); nm.placeholder="name"; nm.value=stopForm.name; nm.oninput=e=>stopForm.name=e.target.value;
  const ad=document.createElement("input"); ad.placeholder="address"; ad.value=stopForm.address; ad.oninput=e=>stopForm.address=e.target.value;
  f.appendChild(ph); f.appendChild(nm); f.appendChild(ad);
  if(days.length){ const ds=document.createElement("select"); ds.innerHTML="<option value=''>— day —</option>"+days.map(d=>"<option"+(stopForm.day===d?" selected":"")+">"+factsEsc(d)+"</option>").join(""); ds.onchange=e=>stopForm.day=e.target.value; f.appendChild(ds); }
  else { const di=document.createElement("input"); di.placeholder="day"; di.value=stopForm.day; di.oninput=e=>stopForm.day=e.target.value; f.appendChild(di); }
  const ks=document.createElement("select"); ["both","pickup","delivery"].forEach(k=>{ const o=document.createElement("option"); o.value=k; o.textContent=k; if(stopForm.kind===k)o.selected=true; ks.appendChild(o); }); ks.onchange=e=>stopForm.kind=e.target.value; f.appendChild(ks);
  const add=document.createElement("button"); add.className="primary"; add.textContent="Add stop"; add.style.marginLeft="8px";
  add.onclick=()=>{ if(!stopForm.phone&&!stopForm.name){ flash("Add a customer"); return; } freshDB(); DB.stops=DB.stops||[];
    const typed=(stopForm.name||"").trim(), at=atPhone(stopForm.phone, typed), others=at.all.map(x=>x.name).join(", ");
    if(!at.hit && at.all.length){ if(!typed){ flash("That number is shared by "+others+" — type the name"); return; }
      if(!confirm("That number is on file for "+others+". Add "+typed+" as someone new?\n\nCancel goes back, to use a name on file.")) return; } DB.stops.push({ id:"S"+Date.now(), custId:at.hit?custKey(at.hit):custKey({ phone:(stopForm.phone||"").trim(), name:typed||(stopForm.phone||"").trim() }), phone:(stopForm.phone||"").trim(), name:((stopForm.name||"").trim()||(stopForm.phone||"").trim()), address:(stopForm.address||"").trim(), day:stopForm.day, kind:stopForm.kind, status:"OPEN" }); stopForm={ phone:"",name:"",address:"",day:stopForm.day,kind:"both" }; saveDB(DB); render(); };
  f.appendChild(add); app.appendChild(f);
  // day filter
  if(days.length){ const bar=document.createElement("div"); bar.className="flowsel";
    const all=document.createElement("button"); if(!routeDay)all.className="sel"; all.textContent="All"; all.onclick=()=>{ routeDay=null; render(); }; bar.appendChild(all);
    days.forEach(d=>{ const bd=document.createElement("button"); if(routeDay===d)bd.className="sel"; bd.textContent=d; bd.onclick=()=>{ routeDay=d; render(); }; bar.appendChild(bd); }); app.appendChild(bar); }
  // manifest
  const stops=(DB.stops||[]).filter(s=> !routeDay || s.day===routeDay);
  if(!stops.length){ const e=document.createElement("div"); e.className="empty card"; e.textContent="No stops scheduled."; app.appendChild(e); }
  stops.forEach(s=>{ const c=document.createElement("div"); c.className="card";
    const whose=who=>who.id || custKey(customerOf(who)||who), stopFor=whose({ id:s.custId, name:s.name, phone:s.phone });
    const ready=DB.records.filter(r=>(r.status==="READY"||r.status==="PAID") && !r.deliveredAt && r.customer && whose(r.customer)===stopFor), owing=DB.records.filter(r=>r.status==="READY" && r.deliveredAt && r.customer && whose(r.customer)===stopFor), due=ready.concat(owing).reduce((s,r)=>s+cents(Math.max(0,recordBalance(r))),0)/100;
    c.innerHTML="<div class='row'><b>"+factsEsc(s.name)+"</b> <span class='pill'>"+factsEsc(s.kind)+"</span>"+(s.day?" <span class='pill route'>"+factsEsc(s.day)+"</span>":"")+"<span class='spacer'></span><span class='muted'>"+factsEsc(s.address||"")+"</span></div>";
    const info=document.createElement("div"); info.className="muted"; info.style.margin="4px 0"; info.textContent=(ready.length? (ready.length+" order(s) ready to deliver") : "no orders ready")+(owing.length?" · "+owing.length+" delivered but not paid":""); c.appendChild(info);
    if(due>0.0001){ const o=document.createElement("div"); o.className="routeowed"; o.style.cssText="margin:4px 0;font-weight:600;color:var(--warn)"; o.textContent="💵 "+money(due)+" to collect. Record it at the counter."; c.appendChild(o); }
    if(s.kind!=="delivery" && !s.pickedUp){ const pu=document.createElement("button"); pu.className="good"; pu.textContent="✓ Picked up"; pu.onclick=()=>routePickup(s); c.appendChild(pu); }
    if(s.pickedUp){ const b=document.createElement("span"); b.className="pill clock good"; b.style.marginRight="8px"; b.textContent="picked up → #"+s.pickupOrder; c.appendChild(b); }
    if(s.kind!=="pickup"){ const dv=document.createElement("button"); dv.className="primary"; dv.style.marginLeft="8px"; dv.textContent=s.delivered?"delivered ✓":("Delivered ("+ready.length+")"); dv.disabled=s.delivered||!ready.length; dv.onclick=()=>routeDeliver(s, ready.map(r=>r.id)); c.appendChild(dv); }
    const rm=document.createElement("button"); rm.textContent="✕"; rm.title="Remove stop"; rm.style.cssText="margin-left:8px;padding:4px 10px"; rm.onclick=()=>{ freshDB(); DB.stops=(DB.stops||[]).filter(x=>x.id!==s.id); saveDB(DB); render(); }; c.appendChild(rm);
    app.appendChild(c); });
}
/* @route @pickup @order — opens an undetailed zero-piece order for the stop's customer, adding them if new, to be itemized later at the detail station */
function routePickup(s){
  freshDB(); const number=nextNumber();
  const rec={ id:orderId(number), number, lines:[], tenders:[], createdAt:nowHM(), ts:Date.now(), undetailed:true, dropCount:0, fromRoute:s.id, status:"INPROGRESS", customer:{ id:s.custId, name:s.name, phone:s.phone } };
  if(storesOn()) rec.storeId = storeForOrder(rec.customer);
  const on=customerOf(rec.customer); if(on || s.phone) rec.customer=keepCustomer(on ? {...on, id:custKey(on)} : rec.customer, storesOn()&&rec.storeId).ref;
  DB.records.push(rec);
  const st=(DB.stops||[]).find(x=>x.id===s.id); if(st){ st.pickedUp=true; st.pickupOrder=rec.number; }
  saveDB(DB); render();
}
/* @route @delivery @order — marks the ready orders and the stop delivered; a paid order is finished, and one with money still owed stays open at the counter until it is paid */
function routeDeliver(s, ids, yes){
  freshDB(); const free=(ids||[]).map(id=>DB.records.find(x=>x.id===id)).filter(r=>r && !r.deliveredAt && r.status==="READY" && freeRide(r)); if(free.length && !yes && needsApproval("zero")){ withApproval("zero", "Hand over "+free.map(r=>"#"+r.number).join(", ")+" for $0.00", (who, why)=>{ freshDB(); DB.records.forEach(r=>{ if(free.some(x=>x.id===r.id)){ r.discBy=who.name; r.discWhy=why; } }); routeDeliver(s, ids, true); }); return; } (ids||[]).forEach(id=>{ const r=DB.records.find(x=>x.id===id); if(!r || r.deliveredAt || (r.status!=="READY" && r.status!=="PAID")) return;
    keepSale(r); r.deliveredAt=nowHM(); noteSale(r); const owed=recordBalance(r); if(r.status==="PAID") r.status="CLOSED"; else settleOrder(r); noteSale(r);
    logActivity("order", "delivered"+(owed>0.0001?", "+money(owed)+" still to pay":""), r.number); });
  const st=(DB.stops||[]).find(x=>x.id===s.id); if(st){ st.delivered=true; } saveDB(DB); render();
}
/* @order @screen @assemble — kitchen display: tickets in progress oldest first with released lines only, plus Bump and Fire next course */
function renderKDS(app, station){
  app.innerHTML="<h2>"+factsEsc(station.label)+"</h2><p class='muted'>Oldest first. Bump a ticket when it's up.</p>";
  const live=DB.records.filter(r=>r.status==="INPROGRESS").sort((a,b)=>(a.ts||0)-(b.ts||0));
  if(!live.length){ const e=document.createElement("div"); e.className="empty card"; e.textContent="All caught up — no tickets working."; app.appendChild(e); }
  eachOrder(live, app, r=>{ const c=document.createElement("div"); c.className="card";
    const fc=r.firedCourse||1;
    c.innerHTML="<div class='row'><b>#"+factsEsc(r.number)+"</b>"+whoseChip(r)+" "+kdsChip(r)+(coursingOn()?" <span class='pill'>"+factsEsc(courseLabel(fc))+"</span>":"")+"<span class='spacer'></span><span class='muted'>"+factsEsc(timeOf(r))+"</span></div>";
    r.lines.filter(l=>courseReleased(r,l)).forEach(l=>{ const row=document.createElement("div"); row.className="line"; const where=lineComplete(l)?"ready":("at "+l.path[l.stage]);
      row.innerHTML="<span>"+l.qty+"× "+factsEsc(l.name)+(l.modLabel?" <small class='mods'>"+factsEsc(l.modLabel)+"</small>":"")+flagChips(l)+"</span><span class='spacer'></span><span class='muted'>"+factsEsc(where)+"</span>"; c.appendChild(row); });
    // held courses waiting to be fired
    if(coursingOn()){ const held=r.lines.filter(l=>!courseReleased(r,l));
      if(held.length){ const h=document.createElement("div"); h.className="muted"; h.style.marginTop="4px"; h.textContent="held: "+held.map(l=>l.qty+"× "+l.name).join(", ")+" ("+courseLabel(fc+1)+")"; c.appendChild(h); } }
    const unseen=unseenFlags(r, r.lines.filter(l=>courseReleased(r,l)), station.id), stops=bumpStops(r); if(stops.length){ const w=document.createElement("div"); w.style.cssText="color:var(--bad);margin-top:6px"; w.textContent="Not finished at "+stops.join(", ")+"."; c.appendChild(w); } if(unseen.length) seenButton(c, r, unseen, station.id);
    const bump=document.createElement("button"); bump.className="primary"; bump.textContent="Bump ✓"; bump.style.marginTop="10px"; bump.disabled=!!(unseen.length||stops.length); const course=r.firedCourse||1; bump.onclick=()=>{ if((r.firedCourse||1)!==course){ render(); return; } bumpRecord(r); saveDB(DB); render(); }; c.appendChild(bump);
    if(heldCourses(r)){ const fire=document.createElement("button"); fire.textContent="🔥 Fire "+courseLabel((r.firedCourse||1)+1); fire.style.margin="10px 0 0 8px"; const fired=r.firedCourse||1; fire.onclick=()=>{ if((r.firedCourse||1)===fired) fireNextCourse(r); else render(); }; c.appendChild(fire); }
    app.appendChild(c); });
}

