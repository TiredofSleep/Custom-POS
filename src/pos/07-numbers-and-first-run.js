/* @mirror @order @startup — the fingerprint that proves two copies equal, order numbers, saving with a time, and a new shop's first data (src/pos/07-numbers-and-first-run.js) */
// D1 — THE MIRROR. This fingerprint block MUST be byte-identical to the one in hub.js (a fingerprint that means
// something different on each side would invent drift or hide it); tests/mirror-fingerprint.js gates the bytes.
/*<<FP>>*/
/* @mirror @sync — a small fast hash; this block is byte-for-byte the same in the register and the hub */
function fpHash(s){var h=5381;for(var i=0;i<s.length;i++){h=((h*33)^s.charCodeAt(i))>>>0;}return h;}
/* @mirror @sync — one short value for a whole collection, the same whatever order it is in */
function fingerprint(list,key){var a=(list||[]).map(function(r){return String(r&&r[key])+':'+fpHash(JSON.stringify(r));});a.sort();return{n:a.length,hash:fpHash(a.join('|'))};}
/*<</FP>>*/
/* TICKET NUMBERS — one computer simply counts. With a hub, two devices counting for themselves would print the same number on two customers' tickets, so
   the hub gives each device a block of numbers nobody else gets (hub.js reserveNumbers), and the device uses them up, on or off the internet. They are kept
   apart from the shop's data, so a restored backup never brings used numbers back. */
const NUMBERS = { low:100, busy:false,
  /* @order @storage — where this device keeps its numbers: per setup and per hub, since another hub's numbers mean nothing here */
  key(){ return "custompos_numbers_"+(FLOW.shopId?dataId():FLOW.flowId||"")+"_"+String(SYNC.url()).replace(/\/+$/,""); },
  /* @order @storage — the blocks still held, or none when they cannot be read */
  read(){ try{ const a=JSON.parse(localStorage.getItem(this.key())||"[]"); return Array.isArray(a)?a.filter(b=>b&&b.from<=b.to):[]; }catch(e){ return []; } },
  /* @order @identity — the next number of this device's own, marked used before anyone sees it; 0 when there is none, or it could not be marked */
  take(){ const a=this.read(); if(!a.length) return 0; const n=a[0].from++; try{ localStorage.setItem(this.key(), JSON.stringify(a.filter(b=>b.from<=b.to))); }catch(e){ return 0; } return n; },
  /* @order @hub @sync — asks the hub for another block while there are still plenty left, so a day offline does not run out */
  refill(){ if(this.busy || this.read().reduce((s,b)=>s+b.to-b.from+1,0)>=this.low) return; this.busy=true; const key=this.key(), base=SYNC.url();
    fetch(base.replace(/\/$/,"")+"/api/numbers",{method:"POST",headers:hubHeaders(base),body:JSON.stringify({seq:loadDB().seq||0})}).then(r=>r.ok?r.json():null)
      .then(b=>{ if(b && b.from>0 && b.to>=b.from && key===this.key()) localStorage.setItem(key, JSON.stringify(this.read().concat({from:b.from,to:b.to}))); }).catch(()=>{}).finally(()=>{ this.busy=false; }); } };
/* @order @identity — the number for a new order (the caller has just loaded DB and saves it). A device of a shared shop with no numbers of its own yet, never connected or offline for hundreds of orders, gives a code like X7KQ2M instead: never a plain number somebody else may hold */
function nextNumber(){ if(!SYNC.on && !factsWanted()) return ++DB.seq;
  const n=NUMBERS.take(); if(n){ DB.seq=Math.max(DB.seq||0, n); return n; }
  const abc="ABCDEFGHJKLMNPQRSTUVWXYZ23456789", a=new Uint8Array(5); crypto.getRandomValues(a); return "X"+Array.from(a,x=>abc[x%32]).join(""); }
/* @order @identity @sync — a new order's own id: its ticket number and a random part. Even on one computer, because the day a second one joins, two orders called R1 would be one */
function orderId(seq){ return "R"+seq+"-"+newLineId(); }
/* @identity @money @sync — an id nobody else will make, for an order or a line of money */
function newLineId(){ const a=new Uint8Array(6); crypto.getRandomValues(a); return Array.from(a,b=>("0"+b.toString(16)).slice(-2)).join(""); }
/* @storage @sync @clock — the normal save: stamps every changed order and customer with a new edit time, writes to the device, then pushes to the hub if one is set */
function saveDB(db){
  // stamp a modification time on any record whose content changed, so hub merge keeps the newer copy
  try{ const prev=JSON.parse(savedText()||"{}"); const norm=r=>JSON.stringify({...r, upd:0}), next=old=>Math.max(hlcNow(), old?stampScale(old.upd)+1:0);   // always newer than what it changes, also on a computer whose clock is behind
    const was=new Map((prev.records||[]).map(r=>[r.id, { n:norm(r), upd:r.upd }]));
    (db.records||[]).forEach(r=>{ const o=was.get(r.id); if(!o || o.n!==norm(r)) r.upd=next(o); });
    const had=new Map((prev.customers||[]).map(c=>[custKey(c), { n:norm(c), upd:c.upd }]));   // without a stamp the hub's older copy of a customer would win
    (db.customers||[]).forEach(c=>{ const o=had.get(custKey(c)); if(!o || o.n!==norm(c)) c.upd=next(o); });
  }catch(e){}
  const ok=persistDB(db); if(SYNC.on && !SYNC.applying) SYNC.push(); return ok;
}
const WHOSE = otherShops();   // orders of a shop this file does not know yet: asked about before anything is written
let DB = loadDB();
/* ONE ORDER, ONE OBJECT — the buttons on the screen hold the order they were drawn for. When the shop is read again behind them (a hub's answer while someone types, a text's result), the
   orders and customers are brought up to date where they are, never swapped for new ones: a swap left every button working on a copy nobody would save. */
/* @storage @order — makes one saved thing read exactly like another, keeping the object itself and its parts (matched by id, or by place) */
function bringUp(old, now){ if(!old || !now || typeof old!=="object" || typeof now!=="object" || Array.isArray(old)!==Array.isArray(now)) return now;
  if(Array.isArray(now)){ const was=old.slice(), by=new Map(was.filter(x=>x&&x.id!=null).map(x=>[x.id,x])); old.length=0; now.forEach((x,i)=>{ const k=x&&x.id!=null, o=k?by.get(x.id):was[i]&&was[i].id==null?was[i]:null; if(k) by.delete(x.id); old.push(bringUp(o, x)); }); return old; }   // each old one is used once, even when two carry one id
  const keys=Object.keys(now), had=Object.keys(old), same=keys.length===had.length && keys.every((k,i)=>k===had[i]), kept=Object.assign({}, old); if(!same) had.forEach(k=>{ delete old[k]; });   // in the saved order: the hub compares them as text
  keys.forEach(k=>{ old[k]=bringUp(kept[k], now[k]); }); return old; }
/* @storage @order @customer — reads the shop again, as saved: the same orders and customers the screen is holding, brought up to date */
function freshDB(){ const now=loadDB(), was=DB; if(was){ [["records",r=>r.id],["customers",custKey]].forEach(([col,key])=>{ const by=new Map((was[col]||[]).map(x=>[key(x),x])); now[col]=(now[col]||[]).map(x=>{ const k=key(x), o=by.get(k); by.delete(k); return bringUp(o, x); }); }); } DB=now; return DB; }

/* FIRST-RUN SEED — a POS built with the builder's "Bring your data" step bakes window.CUSTOMPOS_SEED =
   { customers:[…] } so a migrated customer list is already there on first open. Catalog, inventory (item.stock)
   and staff ride in FLOW; customers live in the DB, so they are seeded here — exactly once per flow (a
   localStorage flag) and ONLY into a brand-new empty shop, so it never overwrites real data or re-seeds after the
   owner has started working. Deduped by phone and name together, mirroring importCustomersCSV's shape. It is a no-op
   unless a build set CUSTOMPOS_SEED, so every demo/existing download behaves exactly as before. */
/* @startup @customer @import — loads the customer list baked in by the builder, once per flow and only into an empty shop, so real data is never overwritten */
function seedFirstRun(){
  try{
    if(typeof window==="undefined" || !window.CUSTOMPOS_SEED) return;
    const flag="custompos_seeded_"+dataId();
    if(WHOSE || localStorage.getItem(flag)==="1") return;
    const custs=Array.isArray(window.CUSTOMPOS_SEED.customers)?window.CUSTOMPOS_SEED.customers:[];
    if(DB.records.length===0 && (DB.customers||[]).length===0 && custs.length){   // only a genuinely fresh shop
      const by=new Map();
      custs.forEach(c=>{ if(!c || (!c.name && !c.phone)) return;
        const rec={ phone:c.phone||"", name:c.name||"" };
        if(c.points!=null && c.points!=="") rec.points=Number(c.points)||0;
        if(c.gift!=null && c.gift!=="") rec.gift=Number(c.gift)||0;
        if(c.balance!=null && c.balance!=="") rec.balance=Number(c.balance)||0;
        const k=phoneDigits(c.phone)+"|"+String(c.name||"").trim().replace(/\s+/g," ").toLowerCase();
        if(!by.has(k)) by.set(k, rec);
      });
      if(by.size){ DB.customers=[...by.values()]; persistDB(DB); }   // no edit time and no push: a computer opened months later must not put first-day balances over the hub's
    }
    localStorage.setItem(flag,"1");
  }catch(e){}
}
PRACTICE.keep();
seedFirstRun();

/* ADMIN SETTINGS — a shop can change its own tax, tips, name and labor target from the Office without editing
   config or re-downloading. Saved settings live in DB.settings and OVERLAY the flow's defaults at load (and
   after every save), so the money math and header just read FLOW as before — no per-call lookup, and a reload
   re-applies them. Per-flow (DB is per-flow), logged like any other change. */
/* @settings @admin — lays the owner's saved settings (name, colour, logo, tax, tips, labor target) over the flow so the rest of the engine just reads FLOW */
function applySettings(){ try{ const s=(loadDB().settings)||{};
    if(s.bizName) FLOW.branding.name=s.bizName;
    if(s.brandColor) FLOW.branding.brandColor=s.brandColor;
    if(s.logo!==undefined) FLOW.branding.logo=s.logo||null;
    if(s.tax){ FLOW.endpoints.tax=Object.assign({}, FLOW.endpoints.tax||{}, s.tax); }
    if(Array.isArray(s.tipPresets) && FLOW.endpoints.payment){ FLOW.endpoints.payment.tip=Object.assign({}, FLOW.endpoints.payment.tip||{}, {presets:s.tipPresets}); }
    if(s.openDays || s.closedDates) FLOW.hours=Object.assign({}, FLOW.hours||{}, s.openDays?{ openDays:s.openDays }:{}, s.closedDates?{ closedDates:s.closedDates }:{});
    if(s.askCustomer!=null) FLOW.endpoints.customer=Object.assign({}, FLOW.endpoints.customer||{}, { ask:!!s.askCustomer });
    if(s.targetLaborPct!=null){ FLOW.labor=Object.assign({}, FLOW.labor||{}, {targetLaborPct:+s.targetLaborPct}); }
  }catch(e){} PRACTICE.name(); }
/* @settings @admin @log — saves an owner's settings change, applies it at once and logs which settings were touched */
function saveSettings(patch){ freshDB(); keepRates();
  if(!patch.saleRules) delete patch.saleRules; DB.settings=Object.assign({}, DB.settings||{}, patch); saveDB(DB); applySettings(); logActivity("admin", "settings updated · "+Object.keys(patch).join(", ")); }
applySettings();
/* @settings @tax @report — before a setting changes: orders from before they kept their own tax rate and sale get today's written down, so the change cannot reach back to them; the caller saves */
function keepRates(){ (DB.records||[]).forEach(r=>{ keepSale(r); stampTax(r); }); }
