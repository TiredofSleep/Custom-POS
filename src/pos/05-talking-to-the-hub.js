/* @sync @hub — sending what changed to the plain hub and fetching what others did (src/pos/05-talking-to-the-hub.js) */
const SYNC = {
  url(){ if(PRACTICE.on) return ""; try{ const q=new URL(location.href).searchParams.get("hub"); return q || (factsWanted() && (factsCfg()||{}).hub) || (typeof window!=="undefined"&&window.CUSTOMPOS_HUB) || localStorage.getItem("custompos_hub") || ""; }catch(e){ return ""; } },
  get on(){ return !NEWER && !WHOSE && !!this.url(); }, applying:false, rev:0, refused:"", askCode:false, tried:0, down:0, boot:"", looked:0, owed:false,   // refused = why the hub will not share orders with this device; owed = a push that did not arrive
  /* @sync @error @hub — reads a hub answer: a refusal is remembered and shown (never taken for "nothing new"), and a push that failed is tried again after the next good pull */
  async answer(r, push){ const j=await r.json().catch(()=>null); if(r.status===401||r.status===403||(r.ok&&j&&j.db)) this.reached(); if(r.status===401||r.status===403){ const was=this.refused; this.refused=(j&&j.refused)||"the hub refused this device"; this.askCode=!!(j&&j.code); if(push) this.owed=true; if(was!==this.refused && !typingNow()) render(); return null; }
    if(!r.ok||!j||!j.db){ if(push) this.owed=true; return null; }
    const was=this.refused; this.refused=""; if(was && !typingNow()) render(); return j; },
  // rev = the last hub revision this device holds
  // DELTA PUSH (Stage B2): send only the records/customers whose content differs from what the hub last
  // confirmed it holds (`_pushed` = the hub's known copy, refreshed from every hub response). Ringing one
  // order uploads one record, not the whole shop; an idle save uploads nothing (skips the request entirely).
  // Safe because the hub upserts and absence never deletes — a partial push can't drop what it omits.
  _pushed:{}, _pushedSeq:0, _sig(r){ return JSON.stringify(r); },
  /* A MANAGER'S YES GOES WITH IT — the hub checks for itself: a refund, a lower price or a debt taken down is kept only with a pass the hub gave for an owner's or manager's PIN. The pass travels beside that one
     order until the hub has taken it. What the hub did not take is listed on the screen, and asked for again. */
  no:[], hold:false, _key(){ return dkey()+"_yes"; },
  /* @sync @hub @permission @storage — the passes kept beside orders and customers the hub has not taken yet */
  yes(){ try{ return JSON.parse(localStorage.getItem(this._key())||"{}")||{}; }catch(e){ return {}; } },
  /* @sync @hub @permission @storage — keeps a pass beside these orders and customers, and sends them */
  say(keys, grant){ const y=this.yes(); keys.forEach(k=>{ y[k]=grant; }); try{ localStorage.setItem(this._key(), JSON.stringify(y)); }catch(e){} this.settled(); this.push(); },
  /* @sync @hub @permission — what the hub said about what was sent: the passes of what it took are thrown away, and what it did not take is shown */
  heard(refused, recs, custs, gave){ const bad=new Set(refused.map(x=>x.key)), sent=recs.map(r=>"r:"+r.id).concat(custs.map(c=>"c:"+custKey(c))), y=this.yes(), was=JSON.stringify(this.no); let any=false;
    sent.forEach(k=>{ if(y[k] && gave[k]){ delete y[k]; any=true; } }); if(any) try{ localStorage.setItem(this._key(), JSON.stringify(y)); }catch(e){}
    refused.forEach(x=>{ if(gave[x.key] && !x.damaged) x.late=true; }); this.no=this.no.filter(x=>!sent.includes(x.key) && !bad.has(x.key)).concat(refused); if(JSON.stringify(this.no)!==was) drawSoon(); },
  /* @sync @hub @permission — what waited for a yes and is now the very same on the hub waits no longer, and a pass left beside it is thrown away: it was given for that change, not for the next one */
  settled(){ const y=this.yes(), ks=Object.keys(y); if(!ks.length && !this.no.length) return; const db=loadDB(), at=new Map((db.records||[]).map(r=>["r:"+r.id, r]).concat((db.customers||[]).map(c=>["c:"+custKey(c), c]))), same=k=>at.has(k) && this._pushed[k]===this._sig(at.get(k));
    const left=this.no.filter(x=>x.damaged || !same(x.key)); if(left.length!==this.no.length){ this.no=left; drawSoon(); } let any=false; ks.forEach(k=>{ if(same(k)){ delete y[k]; any=true; } }); if(any) try{ localStorage.setItem(this._key(), JSON.stringify(y)); }catch(e){} },
  /* @sync @hub @clock — the hub answered: it is there */
  reached(){ this.tried=0; if(this.down){ this.down=0; downBar(); drawSoon(); } },
  /* @sync @hub @clock @error — a question is on its way: with no answer for 12 seconds the hub counts as unreachable, from the first question it did not answer */
  asking(){ const now=Date.now(); if(!this.tried || now-(this.asked||0)>60000) this.tried=now; this.asked=now; if(!this.down && now-this.tried>12000) this.down=this.tried; if(this.down) downBar(); },
  /* @sync @hub @permission — true while this device has no key yet for its shop's own hub: asking would only be refused, so it waits to be connected */
  waiting(){ return factsWanted() && !(FACTS.st&&FACTS.st.accessToken) && String(this.url()).replace(/\/+$/,"")===String((factsCfg()||{}).hub||FACTS.hub||FLOW.factsHub||"").replace(/\/+$/,""); },
  push(){ if(!this.on) return; if(this.waiting() || this.hold){ this.owed=true; return; }
    const db=loadDB();
    const recs =(db.records  ||[]).filter(r=>this._pushed["r:"+r.id]   !==this._sig(r));
    const custs=(db.customers||[]).filter(c=>this._pushed["c:"+custKey(c)]!==this._sig(c));
    const seqMoved=(db.seq||0)>(this._pushedSeq||0);
    if(!recs.length && !custs.length && !seqMoved) return;   // nothing moved since the hub last confirmed
    let size=0, n=0; while(n<recs.length && (n===0 || size<this.PART)) size+=this._sig(recs[n++]).length; const more=n<recs.length; if(more){ recs.length=n; custs.length=0; this.owed=true; }   // a whole shop goes up in parts, the rest after the next answer; the customers with the last, for their lines point at the orders
    if(this.pushing){ this.again=true; return; } this.pushing=true; const payload={ records:recs, customers:custs, seq:db.seq||0 }, over=()=>{ this.pushing=false; if(this.again){ this.again=false; this.push(); } };
    const yes=this.yes(); try{ fetch(this.url().replace(/\/$/,"")+"/api/db",{method:"POST",headers:hubHeaders(this.url()),body:JSON.stringify({v:DATA_NO, db:payload, yes, more:more||undefined}), signal:this.until(4)}).then(r=>this.answer(r,true)).then(j=>{ if(j){ this.setRight(j, recs, custs); this.applyRemote(j.db, j.rev); this.heard(j.refused||[], recs, custs, yes); this.settled(); } }).catch(()=>{ this.owed=true; }).finally(over); }catch(e){ this.owed=true; this.pushing=false; } },
  /* @sync @hub @clock — this computer's clock is ahead: the hub kept the work under its own time. Its copy is taken over, or this one would count as newer for as long as the clock is wrong, be sent again
     with every answer, and hide what the others change */
  setRight(j, recs, custs){ if(!(j.now>0)) return; const far=j.now*1000+3e8, no=new Set((j.refused||[]).map(x=>x.key)), local=loadDB(); let any=false;
    [["records", recs, r=>r.id, "r:"], ["customers", custs, custKey, "c:"]].forEach(([w, sent, id, p])=>{ const late=new Map(sent.filter(x=>!x.deleted && stampScale(x.upd)>far && !no.has(p+id(x))).map(x=>[id(x), this._sig(x)])); if(!late.size) return; const theirs=new Map((j.db[w]||[]).map(x=>[id(x), x]));
      local[w]=(local[w]||[]).map(x=>{ const k=id(x), t=theirs.get(k); if(!t || late.get(k)!==this._sig(x)) return x; any=true; return t; }); }); if(any){ this.applying=true; try{ persistDB(local); }catch(e){} this.applying=false; } },
  /* @sync — how many orders and customers here the hub has not confirmed; 0 on a page that has not heard from it yet, which cannot know */
  unsent(){ if(!Object.keys(this._pushed).length && !this.rev) return 0; const db=loadDB(); return (db.records||[]).filter(r=>this._pushed["r:"+r.id]!==this._sig(r)).length+(db.customers||[]).filter(c=>this._pushed["c:"+custKey(c)]!==this._sig(c)).length; },
  /* @sync @hub @backup — forgets what the hub was said to hold: it stands at an older copy, so everything here is sent again and everything there is read again. The hub keeps the newer of the two */
  afresh(){ this.rev=0; this._pushed={}; this._pushedSeq=0; this.owed=true; freshDB(); let any=false; (DB.activity||[]).forEach(a=>{ if(a.up){ delete a.up; any=true; } }); if(any) persistDB(DB); },
  /* @sync @hub @mirror @clock — after the hub was started again, and every five minutes, asks whether both hold the same; when not, both are filled up */
  compare(boot){ const now=Date.now(), fresh=boot && boot!==this.boot; if(!fresh && now-this.looked<3e5) return; if(this.owed || this.hold || (!fresh && (this.no.length || this.unsent()))) return; const first=!this.boot; this.boot=boot||this.boot; this.looked=now; if(first) return; if(loadDB().movedOut){ if(fresh) this.afresh(); return; } this.verify(); },
  // DELTA PULL (Stage B1): ask only for what moved since the rev we hold. A fresh device (rev 0) gets the
  // whole set; a caught-up device gets a few KB. The hub answers {db:{records,customers,seq}, rev, delta?}.
  /* one question at a time, and none for ever: a hub that takes questions and never answers would hold every line the browser has, and nothing would get through when it is well again */
  PART:5e6, limit:30000, pulling:null, pushing:false, again:false,
  /* @sync @hub @clock — how long to wait for an answer: `k` times the usual */
  until(k){ return AbortSignal.timeout(this.limit*k); },
  /* @sync @hub — gives up the question that is out, so the next one can be asked */
  stop(){ if(this.pulling) this.pulling.abort(); },
  /* @sync @hub @permission — another counter's news about something this one says was not kept: ask again, it may have had its yes */
  heardOf(db){ if(!this.no.length || this.owed) return; const came=new Set(linesOf(db.records).map(r=>"r:"+r.id).concat(linesOf(db.customers).map(c=>"c:"+custKey(c)))); if(this.no.some(x=>came.has(x.key))) this.push(); },
  pull(){ if(!this.on||this.waiting()) return; this.asking(); if(this.pulling) return; const own=this.pulling=new AbortController(), t=setTimeout(()=>own.abort(), this.limit*(this.rev?1:4)); try{ fetch(this.url().replace(/\/$/,"")+"/api/db?v="+DATA_NO+"&since="+(this.rev||0),{headers:hubHeaders(this.url(), true), signal:own.signal}).then(r=>this.answer(r,false)).then(j=>{ if(!j) return; if(j.back) this.afresh(); this.applyRemote(j.db, j.rev); this.heardOf(j.db); if(this.owed || (DB.seq||0)>(j.db.seq||0)){ this.owed=false; this.push(); } UPDATE.heard(j.app); NUMBERS.refill(); this.compare(j.boot); }).catch(()=>{}).finally(()=>{ clearTimeout(t); if(this.pulling===own) this.pulling=null; }); }catch(e){ clearTimeout(t); this.pulling=null; } },
  // Merge the hub's records/customers INTO the local DB (never replace it wholesale). Two reasons: (1) a delta
  // carries only what changed, so a merge is the only correct way to fold it in; (2) the hub syncs only
  // records+customers, so replacing would wipe this device's local-only collections (punches, bookings…).
  // stampNewer picks the winner and the one-way status law holds, exactly as on the hub — a slow local clock
  // still can't be clobbered by a stale remote copy, and an order never rolls backward.
  applyRemote(db, rev){ if(!db) return; const local=loadDB();
    if(local.movedOut){ const here=new Set((local.records||[]).map(r=>r.id)); db={ ...db, records:(db.records||[]).filter(r=>here.has(r.id) || !movedAway(r, local.movedOut)) };
      const out=local.movedOut, ids=new Set(out.ids||[]); (db.records||[]).forEach(r=>{ if(here.has(r.id) || !ids.delete(r.id)) return; (r.lines||[]).forEach(l=>{ if(l && l.catId!=null && out.sold) out.sold[l.catId]=(out.sold[l.catId]||0)-(+l.qty||0); }); }); if(out.ids && ids.size!==out.ids.length) out.ids=[...ids]; }   // one that something happened to is back here, and counted here again
    const own=keepApart(db.records||[], local.records||[], local.customers||[]);   // this computer had orders of its own before it joined: they keep their place beside the shop's
    if(own.any){ local.records=syncMergeArr([], own.list, "id", true); local.customers=own.people; this.owed=true; }
    local.records   = syncMergeArr(local.records||[],   db.records||[],   "id",    true);
    local.customers = syncMergeArr(local.customers||[], db.customers||[], custKey, false);
    local.seq = Math.max(local.seq||0, db.seq||0);
    // remember exactly what the hub reported it holds, so the next push sends only genuinely-newer local edits
    (db.records  ||[]).forEach(r=>{ this._pushed["r:"+r.id]   =this._sig(r); });
    (db.customers||[]).forEach(c=>{ this._pushed["c:"+custKey(c)]=this._sig(c); });
    this._pushedSeq=db.seq||0;   // what the hub holds now: a hub restored from an older copy is told the higher number again
    if(typeof rev==="number") this.rev = Math.max(this.rev||0, rev);
    this.applying=true; try{ persistDB(local); }catch(e){} this.applying=false; freshDB();
    const came=new Set((db.records||[]).map(r=>r.id)), who=new Set((db.customers||[]).map(custKey)); const held=holdersByOrder(); let put=false; (DB.records||[]).forEach(r=>{ const l=held.get(String(r.number))||[]; if((came.has(r.id) || l.some(c=>who.has(custKey(c))) || (r.customer && who.has(custKey(r.customer)))) && (l.length>1 || (l[0] && r.customer && custKey(l[0])!==custKey(r.customer)) || r.status==="REFUNDED" || (r.tenders||[]).some(t=>t.refund || t.undo)) && !this.no.some(x=>x.key==="r:"+r.id)) try{ put=squareUp(r, l) || put; }catch(e){ console.error("order #"+r.number+" could not be squared", e); } }); if(put) saveDB(DB); this.settled();
    drawSoon(); },   // the data is in either way; when somebody is typing, a later answer draws it
  // THE MIRROR (D1): fingerprint the local collections, ask the hub which disagree, and HEAL a named one by
  // forcing a full re-pull (reset rev/_pushed so the next pull is `?since=0` and the merge reconciles both ways).
  verify(){ if(!this.on) return Promise.resolve(null); const db=loadDB();
    const fp={ records:fingerprint(db.records,"id"), customers:fingerprint(db.customers,"phone") };
    try{ return fetch(this.url().replace(/\/$/,"")+"/api/verify",{method:"POST",headers:hubHeaders(this.url()),body:JSON.stringify({fp})}).then(r=>r.json()).then(j=>{
      if(j && j.disagree && j.disagree.length){ this.afresh(); this.pull(); }   // heal
      return j; }).catch(()=>null); }catch(e){ return Promise.resolve(null); } }
};
