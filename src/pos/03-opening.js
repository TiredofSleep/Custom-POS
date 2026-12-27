/* @storage @identity @startup — which shop this file is and where its orders are kept; a file older than its data shows and changes nothing (src/pos/03-opening.js) */
/* ============================================================================ ENGINE */
// A downloaded/built POS injects its single flow before this script runs — then there is no demo picker.
if(typeof window!=="undefined" && window.CUSTOMPOS_FLOW){ const f=window.CUSTOMPOS_FLOW; FLOWS = {}; FLOWS[f.flowId||"business"] = f; }
/* @settings @demo — picks which business this page runs: the flow in the link first, then the last one chosen here, then the first available */
function flowId(){ try{ const u=new URL(location.href).searchParams.get("flow"); if(u&&FLOWS[u]) return u; }catch(e){}   // ?flow=cleaners → a shareable, trade-specific demo link
  const s=localStorage.getItem("custompos_flow"); return (s&&FLOWS[s]) ? s : Object.keys(FLOWS)[0]; }
let FLOW = FLOWS[flowId()];
/* WHOSE BOOKS — a file made by the builder carries an id of its own (FLOW.shopId), and its orders are kept under that id, so two shops made from the same trade never share. The first time such a file is
   opened where another shop's orders are, it asks whether they are the same shop; the answer is a pointer (custompos_shop_<id>), nothing is copied or removed. A file without an id, and the demos, go by trade. */
/* @storage @identity — the name everything of this shop is stored under */
function dataId(){ return PRACTICE.on ? "practice:"+PRACTICE.of() : PRACTICE.of(); }
/* PRACTICE — a window that works on a copy of the shop, to try a new version or teach somebody. The copy has a name of its own ("practice:" is in no shop's name), so nothing done there can reach the real
   orders. It belongs to this one window and calls nobody: no hub, no texts, no cards. The shop's name says PRACTICE on the screen and on every paper. The first time another version opens a shop's orders it keeps
   them as they were (custompos_before:…), and offers to be tried this way. */
const PRACTICE={ on:false, was:null, over:false, FLAG:"custompos_practice",
  /* @storage @identity — the real shop's name in this browser, also while practising */
  of(){ const s=FLOW && FLOW.shopId; if(!s) return flowId(); return localStorage.getItem("custompos_shop_"+s) || String(s); },
  /* @storage @startup — a practice copy whose window has not been heard from for half an hour is nobody's, and goes */
  sweep(){ if(this.on){ try{ localStorage.setItem("custompos_alive_practice:"+this.of(), Date.now()); }catch(e){} return; } try{ const id="practice:"+this.of(), at=+localStorage.getItem("custompos_alive_"+id)||0; if(Date.now()-at>18e5) this.drop(); }catch(e){} },
  /* @storage — takes away a practice copy, whoever's it is: a real order that needs the room comes first */
  drop(){ const id="practice:"+this.of(); Object.keys(localStorage).forEach(k=>{ if(k.includes(id)) localStorage.removeItem(k); }); },
  /* @startup @storage @sync — is this window practising? Then every way out of the page is closed before anything else runs */
  begin(){ try{ const was=sessionStorage.getItem(this.FLAG)===this.of(); this.on=was && localStorage.getItem("custompos_demo_practice:"+this.of())!=null; if(was && !this.on){ sessionStorage.removeItem(this.FLAG); this.over=true; } }catch(e){ this.on=false; } this.sweep(); setInterval(()=>this.sweep(), 20000); if(!this.on) return;
    window.fetch=()=>Promise.reject(new Error("this is practice: nothing is sent")); XMLHttpRequest.prototype.send=function(){ throw new Error("this is practice: nothing is sent"); }; navigator.sendBeacon=()=>false; this.name(); },
  /* @settings @receipt — the shop's name, so that no paper and no screen can be taken for a real one */
  name(){ if(this.on && !/^PRACTICE/.test(FLOW.branding.name||"")) FLOW.branding.name="PRACTICE, not real: "+(FLOW.branding.name||""); },
  /* @storage — copies the shop as it is now and starts practising in this window. False, with a word, when there is no room */
  start(){ if(this.on || NEWER || WHOSE) return false; const text=savedText()||JSON.stringify(loadDB()), no=()=>{ flash("There is no room on this computer for a practice copy. Nothing was changed."); return false; }; if(spaceUsed(true)*SPACE.full+text.length>SPACE.full*0.9) return no();
    try{ localStorage.setItem("custompos_demo_practice:"+this.of(), text); localStorage.setItem("custompos_alive_practice:"+this.of(), Date.now()); const s=localStorage.getItem(skey()); if(s) localStorage.setItem("custompos_station_practice:"+this.of(), s); sessionStorage.setItem(this.FLAG, this.of()); }catch(e){ this.clear(); return no(); }
    location.reload(); return true; },
  /* @storage — takes away everything the practice left */
  clear(){ try{ this.drop(); sessionStorage.removeItem(this.FLAG); }catch(e){} },
  /* @screen — ends the practice: its copy is thrown away and the real shop is back */
  stop(){ this.clear(); draft=null; location.reload(); },
  /* @screen — the bar on top of every screen while practising */
  bar(app){ if(this.over && !this.on){ const c=document.createElement("div"), b=document.createElement("button"); c.className="card noprint"; c.id="practiceOver"; c.style.borderColor="var(--bad)"; c.textContent="The practice is over: its copy is gone. This is the real shop now. "; b.textContent="I know"; b.onclick=()=>{ this.over=false; render(); }; c.appendChild(b); app.appendChild(c); } if(!this.on) return; const c=document.createElement("div"), b=document.createElement("button"); c.className="card"; c.id="practiceBar"; c.style.cssText="background:#7a1f1f;color:#fff;font-weight:700;font-size:18px"; c.textContent="PRACTICE. This is a copy: nothing here is real, and nothing is sent. Do not serve customers in this window. "; b.textContent="Stop practising"; b.onclick=()=>this.stop(); c.appendChild(b); app.appendChild(c); },
  /* @storage @backup @startup — another version than the last one is opening this shop's orders: they are kept as they are now, before anything is written */
  keep(){ if(this.on || WHOSE) return; try{ const text=localStorage.getItem(dkey()), d=JSON.parse(text||"null"); if(!d || +d.v>DATA_NO || !Array.isArray(d.records) || !(d.records.length+(d.customers||[]).length) || d.by===CUSTOMPOS_VERSION) return; this.was={ from:d.by||"", copy:false };
      const k="custompos_before:"+this.of(), x=localStorage.getItem(k), room=SPACE.full*0.8-spaceUsed(true)*SPACE.full+(x?x.length:0); if(text.length*1.2<room){ localStorage.setItem(k, JSON.stringify({ from:d.by||"", to:CUSTOMPOS_VERSION, at:Date.now(), text })); this.was.copy=true; } else if(x) localStorage.removeItem(k); d.by=CUSTOMPOS_VERSION; localStorage.setItem(dkey(), JSON.stringify(d)); }catch(e){} },
  /* @backup @storage — the orders as they were before the last change of version: { from, to, at, text }, or null */
  before(){ try{ return this.on?null:JSON.parse(localStorage.getItem("custompos_before:"+this.of())||"null"); }catch(e){ return null; } },
  /* @backup — that copy as a file the Office can put back */
  saveBefore(){ const x=this.before(); if(x) downloadFile(slug()+"-before-version-"+x.to+"-"+dayOf(x.at)+".json", JSON.stringify({ app:"customPOS", v:DATA_NO, version:x.from, flowId:flowId(), shopId:FLOW.shopId||undefined, shop:FLOW.branding.name||"", exportedAt:new Date(x.at).toISOString(), data:JSON.parse(x.text) }), "application/json"); },
  /* @screen @startup @build — says once that this is another version than the last one here, and offers to try it on a copy */
  notice(app){ const w=this.was; if(!w || FACTS.on || window.CUSTOMPOS_SERVED) return; const c=document.createElement("div"); c.className="card noprint"; c.id="newVersion"; const say=document.createElement("div"); say.style.marginBottom="8px"; say.textContent="This is version "+CUSTOMPOS_VERSION+" of the register. This shop was last used with "+(w.from?"version "+w.from:"an earlier version")+". "+(w.copy?"A copy of everything as it was is kept on this computer.":"There was no room to keep a copy of everything as it was, so save a backup from the Office.")+" You can try this version on a practice copy first: nothing you do there touches your orders."; c.appendChild(say);
    const btn=(l, f)=>{ const b=document.createElement("button"); b.textContent=l; b.style.margin="0 8px 8px 0"; b.onclick=f; c.appendChild(b); }; btn("Try it on a practice copy", ()=>this.start()); if(w.copy) btn("Save the copy to a file", ()=>this.saveBefore()); btn("Carry on", ()=>{ this.was=null; render(); }); app.appendChild(c); } };
PRACTICE.begin();
/* @storage — the browser storage key for this business's whole database, one per shop so demos and shops never mix */
function dkey(){ return "custompos_demo_"+dataId(); }
/* @storage @identity @startup — other shops' orders on this computer that this file has not been told about: { id, name, orders, customers, last }, or null when there is nothing to ask */
function otherShops(){ const s=FLOW && FLOW.shopId; if(!s || localStorage.getItem("custompos_shop_"+s)) return null; try{ if(window.top!==window.self) return null; }catch(e){ return null; } const out=[];
  try{ for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i), m=/^custompos_demo_([^:]+)$/.exec(k||""); if(!m || /_(yes|pins.*)$/.test(k)) continue; let d=null; try{ d=JSON.parse(localStorage.getItem(k)); }catch(e){} if(!d || !Array.isArray(d.records) || !(d.records.length+(d.customers||[]).length)) continue;
      if(m[1]===String(s)){ localStorage.setItem("custompos_shop_"+s, String(s)); return null; } out.push({ id:m[1], name:(d.shop&&d.shop.name)||m[1], orders:d.records.length, customers:(d.customers||[]).length, last:Math.max(0, ...d.records.map(r=>+r.ts||0)) }); } }catch(e){}
  if(!out.length || (window.CUSTOMPOS_SERVED && out.length===1)){ try{ localStorage.setItem("custompos_shop_"+s, out.length?out[0].id:String(s)); }catch(e){} return null; } return out; }   // a page handed out by a shop's own server finds only that shop's orders: its file was made again
/* @storage @identity @startup @screen — asks once whether the orders found here belong to this shop; everything waits for the answer */
function askWhose(app, list){ const c=document.createElement("div"); c.className="card"; c.id="whose"; const add=(tag, text, style)=>{ const e=document.createElement(tag); e.textContent=text; if(style) e.style.cssText=style; c.appendChild(e); return e; }, use=id=>{ localStorage.setItem("custompos_shop_"+FLOW.shopId, id); location.reload(); };
  add("h2", "Is this the same shop?"); add("div", "This file ("+(FLOW.branding.name||"your shop")+") was not used on this computer before, and there are orders here already. If you made this file again for a shop that is running, carry on with its orders. If it is another shop, start empty: the other shop's orders stay where they are.", "margin-bottom:12px");
  list.forEach(x=>{ const b=add("button", "Same shop: carry on with "+x.name+" ("+x.orders+" orders, "+x.customers+" customers"+(x.last?", last one "+dayOf(x.last):"")+")", "display:block;margin:0 0 8px"); b.className="primary"; b.onclick=()=>use(x.id); });
  add("button", "Another shop: start empty", "display:block").onclick=()=>use(String(FLOW.shopId)); app.appendChild(c); }
/* THE KIND OF DATA — a number that goes up when what is saved changes so that an older program would get it wrong. It is in every save, every backup and every send to a hub. A file that meets a higher number
   than its own shows the orders and changes nothing. */
const DATA_NO = 1;
let NEWER = 0;   // the higher number that was met, or 0
/* @storage @startup @screen — what an older file shows when a newer one has saved this shop: why, what to do, and the newest orders to read */
function newerScreen(app){ const c=document.createElement("div"); c.className="card"; c.id="newer"; c.style.borderColor="var(--bad)"; const add=(tag, text)=>{ const e=document.createElement(tag); e.textContent=text; c.appendChild(e); return e; };
  add("h2", "Open the newer file"); add("div", "This shop was saved by a newer version of the register than this file (version "+CUSTOMPOS_VERSION+"). So that nothing is mixed up, this file only shows the orders and changes nothing. Close it and open the newer file. If you do not have it, call whoever looks after your computers.");
  const b=add("button", "Save a copy to a file"); b.style.margin="10px 0"; b.onclick=()=>downloadFile(slug()+"-backup-"+todayStr()+".json", backupJSON(), "application/json");
  (DB.records||[]).slice(-100).reverse().forEach(r=>{ const l=add("div", "#"+(r.number!=null?r.number:"?")+"  "+((r.customer&&r.customer.name)||"")+"  "+dayOf(r.ts)+"  "+String(r.status||"")); l.className="line"; }); app.appendChild(c); }
/*<<CF>>*/
/* @settings @validate @tax @catalog — what in a shop's settings cannot be right, in words: { stop, words }. `stop` is for what would charge every customer wrong: nothing is sold until it is put right. The same words in the register and in tools/check-shop.js */
function checkFlow(f){ const out=[], say=(words, stop)=>out.push({ words, stop:!!stop }), list=x=>Array.isArray(x)?x.filter(y=>y && typeof y==="object"):[], ep=(f&&f.endpoints)||{}, tax=ep.tax, name=x=>String(x.name||x.label||x.id||"?");
  if(!f || typeof f!=="object") return [{ stop:true, words:"The shop's settings are missing." }];
  const rate=(r, what)=>{ if(r==null) return; if(typeof r!=="number" || !isFinite(r) || r<0) say(what+" is "+JSON.stringify(r)+", which is no rate. Write 8.25 percent as 0.0825.", true); else if(r>=1) say(what+" is "+Math.round(r*1e4)/100+" percent. Write 8.25 percent as 0.0825, not 8.25.", true); else if(r>0.3) say(what+" is "+Math.round(r*1e4)/100+" percent. If that is right, there is nothing to do."); };
  if(tax && typeof tax==="object"){ rate(tax.rate, "The sales tax"); Object.keys(tax.classes||{}).forEach(k=>{ const c=tax.classes[k]; rate(c && typeof c==="object"?c.rate:c, "The sales tax for "+k); }); list(tax.zones).forEach(z=>rate(z.rate, "The sales tax for "+name(z))); }
  const st=list(f.stations), ids=new Set(st.map(s=>s.id)), twice=(l, what)=>{ const by=new Map(); l.forEach(x=>{ if(x.id==null) say(what+" "+name(x)+" has no id."); else if(by.has(x.id)) say(what+"s "+by.get(x.id)+" and "+name(x)+" have the same id, so they are mixed up."); else by.set(x.id, name(x)); }); };
  if(!st.length) say("There is no station, so there is nothing to open.", true); twice(st, "Station"); twice(list(f.catalog), "Item"); twice(list(f.staff), "Staff member");
  list(f.catalog).forEach(i=>{ if(!i.customPrice && (typeof i.price!=="number" || !isFinite(i.price) || i.price<0)) say("Item "+name(i)+" has no proper price ("+JSON.stringify(i.price)+")."); const lost=(Array.isArray(i.path)?i.path:[]).filter(p=>!ids.has(p)); if(lost.length) say("Item "+name(i)+" goes to a station that is not there: "+lost.join(", ")+"."); });
  return out; }
/*<</CF>>*/
/* @settings @validate @screen @startup — on every screen: what in the shop's settings needs a look. True when nothing may be sold until it is put right */
function flowNotice(app){ if(!flowNotice.list) flowNotice.list=checkFlow(FLOW); const l=flowNotice.list; if(!l.length) return false; const stop=l.some(x=>x.stop), c=document.createElement("div"); c.className="card noprint"; c.id="flowBad"; c.style.borderColor="var(--bad)"; const h=document.createElement("b"); h.textContent=stop?"This shop's settings are wrong, so nothing can be sold yet":"This shop's settings need a look"; c.appendChild(h);
  l.slice().sort((a,b)=>b.stop-a.stop).slice(0,8).forEach(x=>{ const d=document.createElement("div"); d.textContent=x.words; d.style.margin="4px 0"; c.appendChild(d); }); if(l.length>8) c.appendChild(document.createTextNode("and "+(l.length-8)+" more")); const m=document.createElement("div"); m.className="muted"; m.textContent=stop?"Open the file you used before, or change the setting in the file and open it again. Your orders are safe.":"Selling goes on. Tell whoever changed the file last."; c.appendChild(m); app.appendChild(c); return stop; }
/* @storage @station — the storage key that remembers which station this device is */
function skey(){ return "custompos_station_"+dataId(); }
/* @storage @employee — the storage key that keeps a worker signed in to the worker portal on their own device */
function wkey(){ return "custompos_worker_"+dataId(); }   // worker portal: who's signed in on THIS device (personal-device stay-signed-in)
/* @storage — gives every collection an empty default so older or partial saved data loads without missing lists */
function dbDefaults(d){ d=d||{}; d.records=(d.records||[]).filter(r=>r && typeof r==="object"); d.records.forEach(r=>["lines","tenders"].forEach(k=>{ if(r[k]!=null && (!Array.isArray(r[k]) || !r[k].every(x=>x && typeof x==="object"))) r[k]=linesOf(r[k]); })); d.seq=d.seq||0; d.customers=d.customers||[]; d.punches=d.punches||[]; d.received=d.received||{}; d.bookings=d.bookings||[]; d.quotes=d.quotes||[]; d.adjustLog=d.adjustLog||[]; d.tables=d.tables||{}; d.turns=d.turns||[]; d.shifts=d.shifts||[]; d.schedule=d.schedule||{}; d.timeoff=d.timeoff||[]; d.incidents=d.incidents||[]; d.kudos=d.kudos||[]; d.ageLog=d.ageLog||[]; d.activity=d.activity||[]; d.expenses=d.expenses||[]; return d; }
/* PER-COLLECTION MIRROR (Stage B3) — every save also writes each collection under its OWN key (dkey()+"::"+col).
   Two payoffs, both generalized from Ozark's worst failure (a station that opens on an EMPTY shop): (1) a torn
   write corrupts one collection's key, not the whole shop; (2) when the main blob is corrupt/missing, loadDB
   REBUILDS from the mirror instead of returning empty. The main blob stays the canonical store (written every
   save — backward compatible, and the source that heals a corrupt mirror), so the normal read path is unchanged
   and a mirror is consulted ONLY when the blob itself fails to parse. */
// A DISTINCT prefix so a mirror key never collides with the blob's own key family — anything that enumerates
// `custompos_*` keys (a backup/export, a flow switch, a test locating the blob) must not trip over the mirror.
/* @storage @mirror — the key prefix for the per-collection safety copy, kept distinct so nothing listing the main keys trips over it */
function mirrorPrefix(){ return "cpmirror::"+dkey()+"::"; }
/* @mirror @storage @backup — reassembles the shop from its per-collection copies when the main save is corrupt, or returns null if there are no sound records */
function rebuildFromMirror(){
  try{ if(localStorage.getItem(mirrorPrefix()+"records")===null) return null;   // no mirror -> a genuinely empty shop
    const out={}, pfx=mirrorPrefix();
    for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i);
      if(k && k.indexOf(pfx)===0){ try{ out[k.slice(pfx.length)]=JSON.parse(localStorage.getItem(k)); }catch(e){} } }
    return Array.isArray(out.records) ? out : null;   // records must be sane or it isn't a shop worth healing to
  }catch(e){ return null; }
}
/* @storage @mirror — reads the whole shop from this device, healing from the mirror copies when the main save is missing or damaged */
function loadDB(){
  let d=null; try{ d=JSON.parse(savedText()); }catch(e){ d=null; }
  NEWER=d && +d.v>DATA_NO ? +d.v : 0;
  if(!d || typeof d!=="object" || !Array.isArray(d.records)) d=rebuildFromMirror();   // heal a corrupt/missing blob
  return dbDefaults(d);
}
/* A SAVE THAT FAILS IS SAID. A browser gives one page room for so much and no more. When it is used up, what could not be written is held here, in the page, and read from here, so money already taken is not
   forgotten while the page is open; a red bar stays until it is written. A new order is not taken at all unless a hub has it too (keepNew). It warns well before, and old orders can be moved to a file. */
const SPACE={ held:null, since:0, refused:false, used:0, at:0, full:typeof navigator!=="undefined" && /^((?!chrome|chromium|android|crios|fxios|firefox|edg).)*safari/i.test(navigator.userAgent||"") ? 2.6e6 : 5.2e6 };   // characters; Safari gives half
/* @storage — the shop as last saved, or as held in this page when there was no room to save it */
function savedText(){ return SPACE.held && SPACE.held.key===dkey() ? SPACE.held.text : localStorage.getItem(dkey()); }
/* @storage @mirror — removes the spare copy of each collection, and the one from before the last version: it gives way before an order does, and an out-of-date one must never be healed from */
function dropMirror(){ const pfx=mirrorPrefix(), old="custompos_before:"+dataId(); Object.keys(localStorage).forEach(k=>{ if(k.indexOf(pfx)===0 || k===old) localStorage.removeItem(k); }); if(!PRACTICE.on) PRACTICE.drop(); }
