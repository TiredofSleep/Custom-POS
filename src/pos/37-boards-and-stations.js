/* @screen @station — the status board, the order screen for customers, and choosing which station a computer is (src/pos/37-boards-and-stations.js) */
/* STATUS BOARD — internal broadcast: every live record by status, read-only, with location + clock */
/* @order @screen — read-only staff board of every order by status, showing where each piece is and any balance left after a deposit */
function renderBoard(app, station){
  app.innerHTML="<h2>"+factsEsc(station.label)+"</h2>";
  ["In progress","Ready","Completed"].forEach(lbl=>{
    const sts = lbl==="In progress"?["INPROGRESS"]:lbl==="Ready"?["READY","PAID"]:["CLOSED"];
    const recs=DB.records.filter(r=>sts.includes(r.status));
    const h=document.createElement("h2"); h.textContent=lbl+" ("+recs.length+")"; h.style.fontSize="13px"; app.appendChild(h);
    if(!recs.length){ const e=document.createElement("div"); e.className="muted"; e.style.margin="0 0 8px"; e.textContent="—"; app.appendChild(e); }
    eachOrder(recs, app, r=>{ const c=document.createElement("div"); c.className="card";
      const _paid=recordPaid(r), _bal=recordBalance(r);   // a taken deposit → show what's still owed at pickup (staff-facing, not on the customer tracker)
      const _balPill = ((_paid>0.0001 || r.deliveredAt) && _bal>0.0001) ? " <span class='pill flag'>💵 "+money(_bal)+" due</span>" : "";
      c.innerHTML="<div class='row'><b>#"+factsEsc(r.number)+"</b> <span class='pill'>"+factsEsc(stageOf(r))+"</span>"+_balPill+clockChip(r)+storeChip(r)+"<span class='spacer'></span><span class='muted'>"+factsEsc(timeOf(r))+"</span></div>";
      { const _aa=assembledAt(r); if(_aa){ const n=document.createElement("div"); n.className="muted"; n.style.fontSize="12px"; n.textContent=_aa; c.appendChild(n); } }
      r.lines.forEach(l=>{ const row=document.createElement("div"); row.className="line"; const loc=lineComplete(l)?"ready":"at "+l.path[l.stage];
        row.innerHTML="<span>"+l.qty+"× "+factsEsc(l.name)+tagChip(l)+"</span><span class='spacer'></span><span class='muted'>"+factsEsc(loc)+"</span>"; c.appendChild(row); });
      app.appendChild(c); });
  });
}

/* CUSTOMER TRACKER — external projection: order # + status label + item names ONLY. No money, no internal detail. */
/* @portal @screen @order — customer-facing board of open orders: number, stage and item names only, never prices or customer details */
function renderTracker(app, station){
  app.innerHTML="<h2>"+factsEsc(station.label)+"</h2><p class='muted'>Your order status</p>";
  const recs=DB.records.filter(r=>r.status!=="CLOSED");
  if(!recs.length){ const e=document.createElement("div"); e.className="empty card"; e.textContent="No active orders."; app.appendChild(e); }
  eachOrder(recs, app, r=>{ const c=document.createElement("div"); c.className="card";
    const ready=(r.status==="READY"||r.status==="PAID");
    const _aa=assembledAt(r);
    c.innerHTML="<div class='row'><b>#"+factsEsc(r.number)+"</b><span class='spacer'></span><span class='pill "+(ready?"clock good":"")+"'>"+factsEsc(stageOf(r,true))+"</span></div>"
      + "<div class='muted' style='margin-top:6px'>"+r.lines.map(l=>l.qty+"× "+factsEsc(l.name)).join(", ")+"</div>"   // items only — no prices
      + (_aa?"<div class='muted' style='margin-top:4px;font-size:12px'>"+_aa+"</div>":"");
    app.appendChild(c); });
}

/* @station @screen @startup — device setup when no station is bound: branding on first run, sample businesses in the demo, store and workstation choice */
function renderPicker(app){
  // FIRST-RUN — invite the shop to make it theirs (logo + brand color) right away. Non-blocking + skippable.
  if(localStorage.getItem("custompos_firstrun_done")!=="1"){
    const fr=document.createElement("div"); fr.className="card"; fr.style.cssText="border:1px solid var(--brand)";
    const h=document.createElement("div"); h.style.cssText="font-weight:700;font-size:16px"; h.textContent="👋 Make it yours"; fr.appendChild(h);
    const sub=document.createElement("div"); sub.className="muted"; sub.style.cssText="font-size:13.5px;margin:3px 0 10px"; sub.textContent="Add your logo and brand color so it looks like your shop. Optional — skip and set it later in the Office."; fr.appendChild(sub);
    const rowc=document.createElement("div"); rowc.className="row"; rowc.style.cssText="gap:10px;flex-wrap:wrap";
    const clab=document.createElement("span"); clab.className="flab"; clab.textContent="Brand color"; const color=document.createElement("input"); color.type="color"; color.value=FLOW.branding.brandColor||"#1f6feb"; rowc.appendChild(clab); rowc.appendChild(color);
    let logoData=FLOW.branding.logo||null;
    const llab=document.createElement("span"); llab.className="flab"; llab.style.marginLeft="8px"; llab.textContent="Logo";
    const prev=document.createElement("img"); prev.style.cssText="height:30px;max-width:110px;border-radius:6px;object-fit:contain;border:1px solid var(--line)"+(logoData?"":";display:none"); if(logoData) prev.src=logoData;
    const file=document.createElement("input"); file.type="file"; file.accept="image/*";
    file.onchange=()=>{ const f=file.files&&file.files[0]; if(!f) return; if(f.size>600000){ flash("Logo under ~500KB please"); file.value=""; return; } const rd=new FileReader(); rd.onload=()=>{ logoData=rd.result; prev.src=logoData; prev.style.display=""; }; rd.readAsDataURL(f); };
    rowc.appendChild(llab); rowc.appendChild(prev); rowc.appendChild(file); fr.appendChild(rowc);
    const btns=document.createElement("div"); btns.className="row"; btns.style.marginTop="12px";
    const apply=document.createElement("button"); apply.className="primary"; apply.textContent="Apply & continue";
    apply.onclick=()=>{ saveSettings({ brandColor:color.value, logo:logoData }); try{localStorage.setItem("custompos_firstrun_done","1");}catch(e){} render(); };
    const skip=document.createElement("button"); skip.textContent="Skip for now"; skip.onclick=()=>{ try{localStorage.setItem("custompos_firstrun_done","1");}catch(e){} render(); };
    btns.appendChild(apply); btns.appendChild(skip); fr.appendChild(btns);
    app.appendChild(fr);
  }
  const multi = Object.keys(FLOWS).length>1;   // the try-it sandbox shows sample businesses; a downloaded POS injects one flow and shows none
  const fs=document.createElement("div"); fs.innerHTML = multi ? "<h2>Try a sample business</h2>" : "<h2>"+factsEsc(FLOW.branding.name)+"</h2>";
  if(multi){
    const bar=document.createElement("div"); bar.className="flowsel";
    Object.keys(FLOWS).forEach(id=>{ const b=document.createElement("button"); if(id===flowId()) b.className="sel";
      b.innerHTML=factsEsc(FLOWS[id].label)+" <small class='muted'>("+factsEsc(FLOWS[id].topology)+")</small>"; b.onclick=()=>setFlow(id); bar.appendChild(b); });
    fs.appendChild(bar);
    const note=document.createElement("p"); note.className="muted"; note.style.cssText="margin:8px 0 0;font-size:13px"; note.innerHTML="These are real, working example shops — ring a sale, take payment, run the reports. When you’re ready, <a href='builder.html?guided'>build your own</a> and download it.";
    fs.appendChild(note);
  }
  const mods=document.createElement("p"); mods.className="muted"; mods.style.margin="-8px 0 14px";
  mods.innerHTML="Modules enabled by your stations: <b>"+enabledModules(FLOW).map(m=>MODULES[m].label).join(" · ")+"</b>";
  fs.appendChild(mods);
  app.appendChild(fs);
  if(storesOn()){   // multi-store: this device also picks which store it's at
    const sc=document.createElement("div"); sc.innerHTML="<h2>Which store is this device at?</h2>";
    const bar=document.createElement("div"); bar.className="flowsel";
    storeList().forEach(s=>{ const b=document.createElement("button"); if(homeStore()===s.id) b.className="sel";
      b.innerHTML=factsEsc(s.name)+(s.plant?" <small class='muted'>(plant)</small>":""); b.onclick=()=>setStore(s.id); bar.appendChild(b); });
    sc.appendChild(bar); app.appendChild(sc);
  }
  const wrap=document.createElement("div"); wrap.className="picker";
  wrap.innerHTML="<h2>Set up this device</h2><p class='muted'>Which workstation is this? Open in another tab/device and pick a different station to watch an order flow between them.</p>";
  FLOW.stations.forEach(s=>{ const b=document.createElement("button");
    let role=s.type==="central"?"starts and finishes orders":s.type==="intake"?"starts orders":s.type==="fulfillment"?"finishes orders":"a workstation on the path";
    b.innerHTML="<b>"+factsEsc(s.label)+"</b><small>"+factsEsc(s.type)+" · "+role+"</small>"; b.onclick=()=>bindStation(s.id); wrap.appendChild(b); });
  app.appendChild(wrap);
  const bd = (typeof window!=="undefined" && window.CUSTOMPOS_BUILD) || null;
  const foot=document.createElement("p"); foot.className="muted"; foot.style.cssText="margin-top:18px;font-size:12px";
  foot.textContent = "customPOS engine v"+CUSTOMPOS_VERSION + (bd&&bd.builtAt?" · your build "+bd.builtAt:"") + " · your software, your data.";
  app.appendChild(foot);
}

/* ---- intake with the rules evaluator (modifiers + 86) ---- */
let draft = null;      // the order being built
/* UNFINISHED WORK COMES BACK — the order on the screen is kept on this computer while it is built. After a reload or a crash it is back, with a word that says so. Each window keeps its own, so an order is never
   on two screens; one whose window is gone is picked up by the next empty counter on this computer. */
const DRAFT={ stale:45000, sending:9e5, me:"", was:"",
  /* @draft @storage — where this window's order is kept */
  key(){ if(!this.me){ let s=""; try{ s=sessionStorage.getItem("custompos_window")||""; if(!s) sessionStorage.setItem("custompos_window", s=newLineId()); }catch(e){ s=newLineId(); } this.me=s; } return "custompos_draft_"+dataId()+"_"+this.me; },
  /* @draft @validate — is there anything in it worth keeping */
  full(d){ return !!(d && ((d.lines||[]).length || d.customer || d.custPick || (d.look && (d.look.phone || d.look.name)))); },
  /* @draft @storage — writes down the order on the screen, or takes the note away when there is none; `left` when the page is going */
  save(left){ if(!draft || WHOSE || !this.mine()) return; try{ const k=this.key(); if(this.full(draft)) localStorage.setItem(k, JSON.stringify({ at:Date.now(), left:!!left, draft })); else localStorage.removeItem(k); }catch(e){} },
  /* @draft @storage @order — is the order on the screen still this window's? One that hung for a while (a question was open on it) may have lost it to an empty counter: then it is taken off here, and said */
  mine(){ let x=null; try{ x=JSON.parse(localStorage.getItem(this.key())||"null"); }catch(e){} if(!x || !x.taken) return true; this.clear(); draft=null; pending=null; flash("Another window on this computer took over this order. It is not sent from here."); return false; },
  /* @draft @order — call before sending, before any question: no other window may take the order while it is being sent. False when one already has */
  hold(){ if(!this.mine()) return false; try{ if(this.full(draft)) localStorage.setItem(this.key(), JSON.stringify({ at:Date.now(), sending:true, draft })); }catch(e){} return true; },
  /* @draft @storage — the order was sent or thrown away */
  clear(){ try{ localStorage.removeItem(this.key()); }catch(e){} },
  /* @draft @storage @startup — the order this window had, else one whose window is gone; it is this window's from now on. Null when there is none */
  take(){ const read=k=>{ try{ const x=JSON.parse(localStorage.getItem(k)||"null"); return x && this.full(x.draft) && Array.isArray(x.draft.lines) && Date.now()-x.at<2*864e5 ? x : null; }catch(e){ return null; } }; let k=this.key(), x=read(k);
    if(x && !x.left && Date.now()-x.at<this.stale){ this.me=newLineId(); try{ sessionStorage.setItem("custompos_window", this.me); }catch(e){} x=null; }   // that window is still open: this one is a copy of it
    if(!x){ const p="custompos_draft_"+dataId()+"_"; k=Object.keys(localStorage).find(y=>y.startsWith(p) && y!==this.key() && (z=>z && Date.now()-z.at>=(z.sending?this.sending:this.stale))(read(y))); x=k?read(k):null; }
    if(!x) return null; try{ if(k===this.key()) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify({ taken:1, at:Date.now() })); }catch(e){} const n=x.draft.lines.reduce((s,l)=>s+(+l.qty||0),0); draft=x.draft; this.save(); flash("The order you were ringing came back: "+n+" item"+(n===1?"":"s")+(draft.customer?" for "+(draft.customer.name||draft.customer.phone):"")+". Check it before you send it."); return draft; },
  /* @draft @clock — every few seconds: this window's order is still here; an empty counter looks for one left behind */
  tick(){ if(draft) this.save(); const s=boundStation(); if(draft && !this.full(draft) && s && /^(intake|central)$/.test(s.type) && !typingNow() && this.take()) render(); } };
if(typeof window!=="undefined"){ setInterval(()=>DRAFT.tick(), 5000); window.addEventListener("pagehide", ()=>DRAFT.save(true)); }
/* @settings @customer @order — does this shop want a customer on every order */
function askWho(){ return !!(FLOW.endpoints.customer && FLOW.endpoints.customer.ask); }
