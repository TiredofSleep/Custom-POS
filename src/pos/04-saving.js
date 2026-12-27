/* @storage @merge — saving the shop on this computer, two open windows, a full disk, and moving old orders into a file (src/pos/04-saving.js) */
/* @storage @mirror @error — writes the whole shop plus a spare copy of each changed collection, with no time stamping and no hub push. False when there was no room: it is then held in the page, and said */
function persistDB(db){ if(NEWER || WHOSE) return false; let there=null; try{ there=JSON.parse((/^\{"v":(\d+)/.exec(localStorage.getItem(dkey())||"")||[])[1]||"0"); }catch(e){} if(there>DATA_NO){ NEWER=there; drawSoon(); return false; } db=Object.assign({ v:DATA_NO }, db, { v:DATA_NO, by:CUSTOMPOS_VERSION, shop:{ id:FLOW.shopId||undefined, name:(FLOW.branding&&FLOW.branding.name)||"" } }); const held=SPACE.held; let disk=null; try{ disk=localStorage.getItem(dkey()); }catch(e){} if(held && held.key===dkey() && disk!==held.disk) joinTab(db, disk, held.disk);
  const text=JSON.stringify(db), put=()=>{ try{ localStorage.setItem(dkey(), text); return true; }catch(e){ return false; } }, twice=text.length*2.1<SPACE.full;
  if(!twice) try{ dropMirror(); }catch(e){}
  let ok=put(); if(!ok){ try{ dropMirror(); }catch(e){} ok=put(); }
  if(ok){ SPACE.held=null; SPACE.since=0; SPACE.refused=false; } else { SPACE.held={ key:dkey(), text, disk }; SPACE.since=SPACE.since||Date.now(); }
  if(ok && twice) try{ const pfx=mirrorPrefix();                                          // spare copy: rewrite only the parts that moved
    for(const col in db){ if(!Object.prototype.hasOwnProperty.call(db,col)) continue;
      const cs=JSON.stringify(db[col]); if(localStorage.getItem(pfx+col)!==cs) localStorage.setItem(pfx+col, cs); }
  }catch(e){ try{ dropMirror(); }catch(e2){} }
  spaceUsed(); saveBar(); return ok; }
/* @storage @merge — one list or one set of named values as two tabs left it: what the other tab did stays, and only what this one changed since `was` goes on top */
function threeWay(was, mine, theirs){ const s=JSON.stringify, thing=x=>x && typeof x==="object", both=(w, m, t)=>thing(m) && thing(t) ? threeWay(w, m, t) : s(m)===s(w) ? t : m; if(s(mine)===s(was) || mine===undefined) return theirs===undefined && was===undefined ? mine : theirs; if(s(theirs)===s(was) || theirs===undefined) return mine;
  if(Array.isArray(mine) && Array.isArray(theirs)){ const id=x=>x && typeof x==="object" ? x.id!=null?"i"+x.id : x.staffId!=null && x.inTs!=null?"p"+x.staffId+"|"+x.inTs : s(x) : s(x), map=a=>new Map((Array.isArray(a)?a:[]).map(x=>[id(x),x])), W=map(was), M=map(mine), T=map(theirs), out=[];
    T.forEach((t,k)=>{ if(M.has(k)) out.push(both(W.get(k), M.get(k), t)); else if(!W.has(k)) out.push(t); }); M.forEach((m,k)=>{ if(!T.has(k) && (!W.has(k) || s(W.get(k))!==s(m))) out.push(m); }); if(out.length && out.every(x=>x && x.ts)) out.sort((x,y)=>x.ts-y.ts); return out; }
  if(!thing(mine) || !thing(theirs) || Array.isArray(mine) || Array.isArray(theirs)) return mine; const out={}; new Set([...Object.keys(theirs), ...Object.keys(mine)]).forEach(k=>{ const a=(thing(was)?was:{})[k]; if(!(k in theirs) && k in (was||{}) && s(mine[k])===s(a)) return; if(!(k in mine) && k in (was||{}) && s(theirs[k])===s(a)) return; const v=threeWay(a, mine[k], theirs[k]); if(v!==undefined) out[k]=v; }); return out; }
/* @storage @merge — another tab saved while this one was holding what it had no room for: its orders, customers and lists are taken into `db` before that is written, so neither tab wipes the other's */
function joinTab(db, disk, since){ let d=null, was={}; try{ d=JSON.parse(disk); }catch(e){} try{ was=JSON.parse(since)||{}; }catch(e){} if(!d || !Array.isArray(d.records)) return; dbDefaults(d); dbDefaults(was); const there=new Set(d.records.map(r=>r.id)), out=d.movedOut;
  db.records=syncMergeArr(d.records, (db.records||[]).filter(r=>there.has(r.id) || !movedAway(r, out)), "id", true); db.customers=syncMergeArr(d.customers, db.customers||[], custKey, false);
  new Set([...Object.keys(d), ...Object.keys(db)]).forEach(k=>{ if(k==="records" || k==="customers") return; const a=d[k], b=db[k]; if(k==="seq" || k==="quoteSeq") db[k]=Math.max(+a||0, +b||0); else if(k==="movedOut"){ if(a && (a.at||0)>((b||{}).at||0)) db[k]=a; } else { const v=threeWay(was[k], b, a); if(v===undefined) delete db[k]; else db[k]=v; } }); }
/* @storage — how much of this browser's room is used, 0 to 1, not counting the spare copy; measured now and then, or `now` */
function spaceUsed(now){ if(now || Date.now()-SPACE.at>20000){ SPACE.at=Date.now(); let n=0; try{ const pfx=mirrorPrefix(); for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(k && k.indexOf(pfx)!==0) n+=k.length+(localStorage.getItem(k)||"").length; } }catch(e){} SPACE.used=n/SPACE.full; } return SPACE.used; }
/* @storage @order @error — call when a new order has been added, in place of saveDB. False when this computer is full and no hub has it: the order is taken off again, so the caller can leave it on the screen. One with money on it is kept in the page instead */
function keepNew(rec){ const before=SPACE.held, since=SPACE.since; if(saveDB(DB) || SYNC.on || (rec.tenders||[]).length) return true;
  SPACE.held=before; SPACE.since=since; SPACE.refused=true; freshDB(); saveBar(); return false; }
/* THE NEW VERSION ARRIVES BY ITSELF — the shop's server says with every answer which version of the shop's file it hands out (facts/server.js). A register that runs another one loads the new one when nobody has
   touched it for two minutes and nothing is open on it; in the middle of something it only says so, and moves when somebody taps. */
const UPDATE={ ready:"", quiet:120000, touched:Date.now(),
  /* @sync @startup @build — the version the server hands out; one other than this page's is ready to be loaded */
  heard(app){ const mine=window.CUSTOMPOS_SERVED; if(!mine || !app){ return; } this.ready=app===mine?"":app; this.tick(); },
  /* @startup @build @draft — true while something would be lost or cut short: an order being rung, a box open, a hand on the screen, a save that did not fit */
  busy(){ return !!((draft && draft.lines && (draft.lines.length || draft.customer)) || SPACE.held || [...document.querySelectorAll("#app input,#app textarea")].some(e=>e.byHand && e.value!=="") || document.getElementById("yesBox") || document.getElementById("fixBox") || typingNow() || SYNC.hold || Object.keys(CARD.here).length || Date.now()-this.touched<this.quiet); },
  /* @startup @build @screen — loads the new version when it can, once for each version; otherwise shows the bar */
  tick(){ let b=document.getElementById("updatebar"); if(!this.ready){ if(b) b.remove(); return; } let tried=""; try{ tried=sessionStorage.getItem("custompos_tried")||""; }catch(e){}
    if(tried!==this.ready && !this.busy()){ this.go(); return; } if(b || !document.body) return; b=document.createElement("div"); b.id="updatebar"; b.className="noprint"; b.setAttribute("role","status"); b.style.cssText="position:sticky;top:0;z-index:58;padding:8px 14px;font-weight:600;background:#dbeafe;color:#1e3a5f"; b.textContent="A new version is ready. Finish what you are doing, then update. "; const x=document.createElement("button"); x.textContent="Update now"; x.onclick=()=>{ if(draft && draft.lines && draft.lines.length && !confirm("The order on the screen was not sent and would be lost. Update anyway?")) return; this.go(); }; b.appendChild(x); document.body.insertBefore(b, document.body.firstChild); },
  /* @startup @build — loads the page again from the server */
  go(){ try{ sessionStorage.setItem("custompos_tried", this.ready); }catch(e){} location.reload(); } };
if(typeof window!=="undefined") ["pointerdown","keydown"].forEach(k=>window.addEventListener(k, ()=>{ UPDATE.touched=Date.now(); }, true)), window.addEventListener("input", e=>{ if(e.target) e.target.byHand=true; }, true);   // what a hand typed, not what the page filled in
/* @hub @error @screen — on every screen, while the shop's server does not answer: since when, that the work is kept here, and how much waits */
function downBar(){ if(typeof document==="undefined" || !document.body) return; let b=document.getElementById("downbar"); if(!SYNC.down || !SYNC.on){ if(b) b.remove(); return; }
  if(!b){ b=document.createElement("div"); b.id="downbar"; b.className="noprint"; b.setAttribute("role","alert"); b.style.cssText="position:sticky;top:0;z-index:59;padding:10px 14px;font-weight:600;background:#f5c542;color:#222"; document.body.insertBefore(b, document.body.firstChild); }
  const n=SYNC.unsent(), say="The shop's server cannot be reached since "+hmOf(SYNC.down)+". You can carry on: orders are kept on this device and sent when it is back."+(n?" "+n+" waiting.":""); if(b.textContent!==say) b.textContent=say; }
/* @storage @error @screen — the bar at the top of every screen: red while something is not saved, yellow from 80 percent full, otherwise not there */
function saveBar(){ if(typeof document==="undefined" || !document.body) return; const no=SPACE.held||SPACE.refused, pct=Math.floor(SPACE.used*100), near=!no && pct>=80; let b=document.getElementById("savebar");
  if(!no && !near){ if(b) b.remove(); return; }
  if(!b){ b=document.createElement("div"); b.id="savebar"; b.className="noprint"; b.setAttribute("role","alert"); b.style.cssText="position:sticky;top:0;z-index:60;padding:10px 14px;font-weight:600"; document.body.insertBefore(b, document.body.firstChild); }
  const say=!no ? "This computer's room for orders is "+pct+" percent full. In the Office, under Data & backup, press Move old orders." : (SPACE.held ? "NOT SAVED. This computer is full. What was done since "+hmOf(SPACE.since)+" is only on this screen"+(SYNC.on?", and on the shop's hub when it can be reached":"")+". Do not close or reload this page." : "NOT SAVED. This computer is full, so the order was not taken. It is still on the screen.")+" To make room: in the Office, under Data & backup, press Move old orders.";
  b.style.background=no?"#b42318":"#f5c542"; b.style.color=no?"#fff":"#222"; if(b.dataset.say===say) return; b.dataset.say=say; b.textContent=say+" ";
  if(no) [["Save a copy to a file",()=>downloadFile(slug()+"-backup-"+todayStr()+".json", backupJSON(), "application/json")],["Try again",()=>{ if(SPACE.held) persistDB(loadDB()); else { SPACE.refused=false; saveBar(); } render(); }]].forEach(([l,f])=>{ const x=document.createElement("button"); x.textContent=l; x.style.margin="0 0 0 8px"; x.onclick=f; b.appendChild(x); }); }
if(typeof window!=="undefined"){ window.addEventListener("beforeunload", e=>{ if(SPACE.held){ e.preventDefault(); e.returnValue=""; } }); setInterval(()=>{ if(SPACE.held) persistDB(loadDB()); }, 15000); }
/* true while the Office waits for the file to be picked and checked */
const MOVE={ on:false };
/* OLD ORDERS TO A FILE — the way to make room again. A finished order nobody has touched for half a year goes into a file with everything else, and off this computer. A hub keeps them all, and does not send them back here. */
/* @order @report — the last moment anything happened to an order: made, paid, refunded, handed over, returned, or paid on account */
function lastTouch(r, ac){ return Math.max(r.ts||0, ...(r.tenders||[]).map(t=>t.ts||0), ...(r.sold||[]).map(s=>s.ts||0), ...(r.lines||[]).map(l=>l.returnedTs||0), ...(ac||[]).map(x=>x.ts||0)); }
/* @order @archive @ar @validate — the orders that can go: closed or refunded, untouched for so many days, with money that fits and nothing owed on an account */
function oldOrders(days){ const cut=Date.now()-days*864e5, paid=accountPaid(); return (DB.records||[]).filter(r=>{ if(!(r.status==="CLOSED"||r.status==="REFUNDED") || r.deleted || moneyOff(r)) return false; const ac=paid[r.id]||[];
  const owed=(r.tenders||[]).filter(t=>t.type==="account").reduce((s,t)=>s+cents(t.amount),0)-ac.reduce((s,x)=>s+x.cents,0); return owed<=0 && lastTouch(r, ac)<cut; }); }
/* @order @archive @storage — takes those orders off this computer, once a file holds them; remembers up to when, so a hub does not bring them back and a report of those days says where they are. Returns how many went */
function moveOut(days, file){ freshDB(); const kept=new Map(((file&&file.records)||[]).map(r=>[r.id, JSON.stringify(r)])), all=oldOrders(days), go=new Set(all.filter(r=>kept.get(r.id)===JSON.stringify(r) && (!SYNC.on || SYNC._pushed["r:"+r.id]===SYNC._sig(r)))); moveOut.left=all.length-go.size; if(!go.size) return 0;
  const was=DB.movedOut||{}, seen=lastVisits(), before=Date.now()-days*864e5, m=DB.movedOut={ before:Math.max(before, was.before||0), at:Date.now(), n:(was.n||0)+go.size, list:(was.list||(was.before?[{ before:was.before, at:was.at }]:[])).concat({ before, at:Date.now() }), sold:{ ...(was.sold||{}) }, seen:{ ...(was.seen||{}) }, ids:(was.ids||[]).concat([...go].map(r=>r.id)) };
  go.forEach(r=>(r.voided?[]:r.lines||[]).forEach(l=>{ if(l.catId!=null) m.sold[l.catId]=(m.sold[l.catId]||0)+(+l.qty||0); })); seen.forEach((ts,k)=>{ if(ts>(m.seen[k]||0)) m.seen[k]=ts; });   // stock and "last seen" go on counting them
  DB.records=DB.records.filter(r=>!go.has(r)); saveDB(DB); spaceUsed(true); saveBar(); logActivity("admin", go.size+" old orders moved to a file and off this computer"); return go.size; }
/* @order @archive — how old an order must be to go: half a year, or less when this computer is running out of room and nothing is that old. Null when there is nothing to move */
function moveDays(){ return (SPACE.held || SPACE.refused || spaceUsed()>=0.8 ? [180,90,60,30] : [180]).find(d=>oldOrders(d).length)||null; }
/* @order @archive @sync — true for an order from the hub that this computer has moved to a file and no longer keeps */
function movedAway(r, out){ return !!out && (r.status==="CLOSED"||r.status==="REFUNDED") && lastTouch(r)<out.before; }
/*<<CK>>*/
/* @customer @sync @merge — who a customer is when two copies meet: the phone AND the name (capitals and spacing aside), so two people on one phone are two customers. `id` holds the old answer once either has changed. This block is the same in the register and the hub */
function custKey(c){if(c&&c.id)return String(c.id);var ph=String((c&&c.phone)||'').trim(),nm=String((c&&c.name)||'').trim().replace(/\s+/g,' ').toLowerCase();return ph?ph+'|'+nm:(nm?'n:'+nm:'');}
/*<</CK>>*/
/* The PHONE is how a customer is searched for; it is not who they are. Families share one. Code that needs the person uses customerOf. */
/* @customer — a phone as its digits (a leading US 1 dropped), so it is found however it was typed */
function phoneDigits(v){ const d=String(v||"").replace(/\D/g,""); return d ? (d.length===11&&d[0]==="1"?d.slice(1):d) : String(v||"").trim().toLowerCase(); }
/* @customer — true when a customer was saved with only a number: the till puts the number where the name goes */
function unnamed(c){ return !c.name || phoneDigits(c.name)===phoneDigits(c.phone); }
/* @customer @import — could these two names, at one phone, be one person: same first word, and the rest the same or cut short; the importer has the same rule */
function samePerson(a,b){ const w=v=>String(v||"").trim().toLowerCase().split(/\s+/).filter(Boolean); let x=w(a), y=w(b); if(!x.length||!y.length) return true;
  if(x.length>y.length) [x,y]=[y,x]; return x[0]===y[0] && x.every((s,i)=>y[i].startsWith(s)||s.startsWith(y[i])); }
/* @customer — everyone on file at a phone, and the one meant (hit) if that is certain: by name when a name is given, else only when there is just one */
function atPhone(phone, name){ const d=phoneDigits(phone), all=d?(DB.customers||[]).filter(c=>c.phone&&phoneDigits(c.phone)===d):[]; name=String(name||"").trim();
  if(!name) return {all, hit:all.length===1?all[0]:null};
  const low=v=>String(v||"").trim().replace(/\s+/g," ").toLowerCase(); let m=all.filter(c=>low(c.name)===low(name)); if(!m.length) m=all.filter(c=>unnamed(c)||samePerson(c.name,name));
  return {all, hit:m.length===1?m[0]:null}; }
/* @customer — the saved customer an order, stop or draft belongs to, or undefined. An order from before customers could share a phone falls back to the only person at its number, never to one of several */
function customerOf(who){ const k=custKey(who); if(!k) return undefined; const c=(DB.customers||[]).find(x=>custKey(x)===k); if(c || who.id || !who.phone) return c;
  const same=(DB.customers||[]).filter(x=>x.phone===who.phone); return same.length===1?same[0]:undefined; }
/* @customer @order — saves the customer an order is for, adding or renaming them, and returns what the order keeps of them; the caller saves */
function keepCustomer(who, storeId){ const k=custKey(who); let c=(DB.customers||[]).find(x=>custKey(x)===k);
  if(!c){ c={ phone:who.phone, name:who.name }; if(custKey(c)!==k) c.id=k; DB.customers.push(c); }
  else if(who.name && who.name!==c.name){ c.id=k; c.name=who.name; }   // the id holds who they were, so their old orders still find them
  if(storeId && !c.storeId) c.storeId=storeId;
  if(who.textOk && who.textOk.at>((c.textOk||{}).at||0)) c.textOk=who.textOk;   // their latest answer about texts
  return { c, ref:{ id:k, name:c.name, phone:c.phone } }; }
let fingerDown=0, fingerUp=0, drawWaits=false; if(typeof window!=="undefined"){ const down=()=>{ clearTimeout(fingerUp); fingerDown=performance.now(); }, up=()=>{ clearTimeout(fingerUp); fingerUp=setTimeout(()=>{ fingerDown=0; if(drawWaits) drawSoon(); }, 60); };   // a touch screen sends the press itself a moment after the finger is up
  window.addEventListener("pointerdown", down, true); ["pointerup","pointercancel","blur"].forEach(e=>window.addEventListener(e, x=>{ if(e!=="blur"||x.target===window) up(); }, true));
  window.addEventListener("keydown", e=>{ if(e.key===" " && e.target && e.target.tagName==="BUTTON") down(); }, true); window.addEventListener("keyup", e=>{ if(e.key===" ") up(); }, true); }   // a button held with the space bar is pressed when the key comes up
/* @render @sync — draws the screen for news from outside, now or, while somebody is typing or pressing, once the finger is up */
function drawSoon(){ drawWaits=typingNow(); if(!drawWaits) render(); }
/* @render @sync — true while someone is in a box on the screen, or has a finger on a button: a redraw would wipe what they typed or lose the tap, so a hub answer waits for the next one */
function typingNow(){ if(fingerDown && performance.now()-fingerDown<5000) return true; const a=document.activeElement, app=document.getElementById("app"); return !!(a && app && app.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)); }
/* OPTIONAL multi-device sync — OFF unless a hub is configured (?hub=… / window.CUSTOMPOS_HUB / localStorage).
   When on, every save pushes to the hub and a poller pulls the merged DB, so separate devices share one POS. */
/* @hub @permission @startup — the shop code a plain hub asks for (hub.js), kept for that one address: typed once, or in the link the hub prints (#code=), which leaves the address bar at once */
function hubCode(base, code){ const at=String(base||"").replace(/\/+$/,""), k="custompos_hub_code"; try{ if(code){ localStorage.setItem(k, JSON.stringify({ at, code:String(code).trim().toUpperCase() })); return code; }
    const m=/[#&]code=([A-Za-z0-9-]{8,40})/.exec(location.hash||""); if(m && at && at===String(SYNC.url()).replace(/\/+$/,"")){ hubCode(at, m[1]); history.replaceState(null, "", location.pathname+location.search); }
    if(typeof window!=="undefined" && window.CUSTOMPOS_HUB_CODE && at===String(SYNC.url()).replace(/\/+$/,"")) return window.CUSTOMPOS_HUB_CODE; const s=JSON.parse(localStorage.getItem(k)||"null"); return s && s.at===at ? s.code : ""; }catch(e){ return ""; } }
/* @hub @permission @sync — headers for a call to a hub: this device's key goes along only to the very hub it was connected to, never to another address */
function hubHeaders(base, reading){ const h=reading?{}:{"Content-Type":"application/json"}; if(FACTS.st && FACTS.st.accessToken && FACTS.hub && String(base||"").replace(/\/+$/,"")===FACTS.hub) h["x-custompos-token"]=FACTS.st.accessToken; else { const c=hubCode(base); if(c) h["x-custompos-code"]=c; } return h; }
