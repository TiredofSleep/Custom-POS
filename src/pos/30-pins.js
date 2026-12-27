/* @identity @permission @timeclock — PINs: how they are kept, checked and slowed down, and punching in and out (src/pos/30-pins.js) */
/*<<PN>>*/
/* @identity @permission — a PIN as the shop's file keeps it: scrambled many times over, so nobody reads it off the page. The same words in the builder and the register, and no browser part that is missing on a plain address */
function pinScramble(pin, salt){ let h = salt + '|' + pin; for(let i = 0; i < 4000; i++) h = sha256(salt + h); return { s: salt, h }; }
/* @permission — SHA-256 of plain text, as hex */
function sha256(text){ const K = sha256.K || (sha256.K = (() => { const out = [], prime = n => { for(let i = 2; i * i <= n; i++) if(n % i === 0) return false; return true; }; for(let n = 2; out.length < 64; n++) if(prime(n)) out.push((Math.cbrt(n) % 1) * 4294967296 >>> 0); return out; })());
  const b = Array.from(unescape(encodeURIComponent(text)), c => c.charCodeAt(0)), bits = b.length * 8; b.push(128); while(b.length % 64 !== 56) b.push(0); for(let i = 7; i >= 0; i--) b.push(i > 3 ? 0 : (bits >>> (i * 8)) & 255);
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], w = new Array(64), rr = (x, n) => (x >>> n) | (x << (32 - n));
  for(let o = 0; o < b.length; o += 64){ for(let i = 0; i < 16; i++) w[i] = (b[o + i * 4] << 24) | (b[o + i * 4 + 1] << 16) | (b[o + i * 4 + 2] << 8) | b[o + i * 4 + 3];
    for(let i = 16; i < 64; i++){ const x = w[i - 15], y = w[i - 2]; w[i] = (w[i - 16] + (rr(x, 7) ^ rr(x, 18) ^ (x >>> 3)) + w[i - 7] + (rr(y, 17) ^ rr(y, 19) ^ (y >>> 10))) | 0; }
    let [a, c, d, e, f, g, h, j] = H; for(let i = 0; i < 64; i++){ const t1 = (j + (rr(f, 6) ^ rr(f, 11) ^ rr(f, 25)) + ((f & g) ^ (~f & h)) + K[i] + w[i]) | 0, t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & c) ^ (a & d) ^ (c & d))) | 0; j = h; h = g; g = f; f = (e + t1) | 0; e = d; d = c; c = a; a = (t1 + t2) | 0; }
    [a, c, d, e, f, g, h, j].forEach((x, i) => { H[i] = (H[i] + x) | 0; }); }
  return H.map(x => ('0000000' + (x >>> 0).toString(16)).slice(-8)).join(''); }
/*<</PN>>*/
/* what the last PIN check had to say, and the last PIN scrambled, so a list of people costs one round of work */
const PINS={ said:"", k:null, h:null };
/* @identity — why the last PIN was not taken, or the words the screen would say */
function pinSaid(words){ return PINS.said||words; }
/* @permission @storage — where this computer keeps its count of wrong PINs, apart from the shop's data */
function pinKey(box){ return dkey()+"_pins"+(box||""); }
/* @permission @storage — the count of wrong PINs on this computer and until when the PIN boxes are closed */
function pinGuard(box){ let g=(PINS.mem||{})[box||""]; if(!g) try{ g=JSON.parse(localStorage.getItem(pinKey(box)))||{}; }catch(e){ g={}; } const now=Date.now(); return (g.at||0)>now+6e4 || (g.until||0)>now+9e5 ? {} : g; }   // one written while the clock was wrong says nothing
/* @permission @storage — keeps that count, in the page itself when this computer is full */
function pinKeep(box, g){ PINS.mem=PINS.mem||{}; try{ localStorage.setItem(pinKey(box), JSON.stringify(g)); delete PINS.mem[box||""]; }catch(e){ PINS.mem[box||""]=g; } }
/* @permission @audit — a wrong PIN: said in the log, and from the fifth in a quarter of an hour every PIN box here closes for 30 seconds, then twice as long each time, 15 minutes at most. A right PIN does not start the count again, or anyone who knows their own could keep guessing */
function pinWrong(box){ const g=pinGuard(box), now=Date.now(), n=(g.at && now-g.at<9e5 ? g.n||0 : 0)+1, ms=n>=5?Math.min(9e5, 3e4*Math.pow(2, n-5)):0, next={ n, at:now, until:ms?now+ms:0 };
  pinKeep(box, next); logActivity("access", "wrong PIN, number "+n+(ms?". The PIN boxes are closed for "+pinFor(ms):"")); PINS.said=ms?"Too many wrong PINs. Wait "+pinFor(ms)+" and try again.":""; }
/* @identity — how long the PIN boxes stay closed, in words */
function pinFor(ms){ const s=Math.ceil(ms/1000); return s<=90?s+" seconds":Math.ceil(s/60)+" minutes"; }
/* @identity — what a closed PIN box says */
function pinWait(g){ return "Too many wrong PINs. Wait "+pinFor(g.until-Date.now())+" and try again."; }
/* @timeclock @sync — why a PIN cannot be checked yet (this device is meant for a hub and is not on it), or null */
function stationWaiting(){ return (FACTS.on && !FACTS.ready) ? "A manager PIN is checked against your hub, and this device is not connected to it yet — switch it to the Time clock once to connect" : null; }
/* the PIN pad's ✓: whose PIN it is (pinOwner — a hub's PIN hashes take a moment, so it says "Checking…") — one ✓ at a time */
let clockChecking = false;
/* @timeclock @identity @permission — the PIN pad's check mark: one check at a time; someone already on shift gets the action screen, anyone else is clocked in */
async function clockEnter(staff){
  if(clockChecking) return;
  const buf=pinBuf; let who=null;
  clockChecking=true; try{ who = await pinOwner(buf, s=>staff.some(x=>String(x.id)===String(s.id)), function(){ flash("Checking…"); }); } finally{ clockChecking=false; }
  if(who){ if(openPunch(who.id)){ clockAction={staffId:who.id}; pinBuf=""; render(); } else clockIn(who); } else { pinBuf=""; flash(pinSaid("PIN not recognized")); render(); }
}
/* @timeclock @payroll — THE TIME CLOCK AS A KIT (the origin shop's shape, docs/V2-MODULAR-IMPORT.md Part 3b §4): the punch code, written
   once against a DB in the old shape (DB.punches) and handed its save. It never asks which mode it runs in. On one computer env is the
   page's own DB and saveDB; on a hub, clockKitFor() hands it a DB built from the facts and a saveDB that records what changed as facts.
   A save that answers false (a fact the device refused) stops the kit before it says Welcome or Thanks, and ends that PIN entry: the typed
   PIN is cleared (the next PIN starts fresh, never appended to it) and the on-shift screen closes, so the refusal the host drew is seen. */
function clockKit(env){
  const db = env.DB, save = function(){ return env.saveDB() !== false; }, refused = function(){ pinBuf=""; clockAction=null; render(); };
  const open = function(id){ return (db.punches||[]).find(p=>p.staffId===id && !p.out); };
  const brk = function(p){ return p && (p.breaks||[]).find(b=>!b.end); };
  return {
    clockIn: function(staff){ db.punches = db.punches||[]; db.punches.push({ staffId:staff.id, name:staff.name, in:nowHM(), inTs:Date.now(), out:null, outTs:null, breaks:[], wage:+staff.wage||0 }); if(!save()) return refused(); clockWelcome={ name:staff.name, inbound:true, staffId:staff.id }; clockAction=null; pinBuf=""; logActivity("clock", staff.name+" clocked in"); render(); },
    clockOut: function(staff, said){ const p=open(staff.id); if(!p) return; if(said) p.said=said; const b=brk(p); if(b){ b.end=nowHM(); b.endTs=Date.now(); } p.out=nowHM(); p.outTs=Date.now(); if(!save()) return refused(); clockWelcome={ name:staff.name, inbound:false, staffId:staff.id }; clockAction=null; pinBuf=""; logActivity("clock", staff.name+" clocked out"); render(); },
    startBreak: function(staff){ const p=open(staff.id); if(!p||brk(p)) return; p.breaks = p.breaks||[]; p.breaks.push({ start:nowHM(), startTs:Date.now(), end:null, endTs:null }); if(!save()) return refused(); render(); },
    endBreak: function(staff){ const b=brk(open(staff.id)); if(!b) return; b.end=nowHM(); b.endTs=Date.now(); if(!save()) return refused(); render(); }
  };
}
/* @timeclock — the kit for this device: on a hub its adapter (clockKitFor), else the page's own DB */
function clockNow(){ return FACTS.on ? clockKitFor() : clockKit({ DB: DB, saveDB: function(){ saveDB(DB); } }); }
/* @timeclock — page-level door to the kit, so the same button works on one computer or on a hub */
function clockIn(staff){ clockNow().clockIn(staff); }
/* @timeclock — page-level door to the kit, hub or not; ends a running break too */
function clockOut(staff){ clockNow().clockOut(staff); }
/* @timeclock — page-level door to the kit for the on-shift screen's break button, hub or not */
function startBreak(staff){ clockNow().startBreak(staff); }
/* @timeclock — page-level door to the kit for the on-shift screen's end-break button, hub or not */
function endBreak(staff){ clockNow().endBreak(staff); }
