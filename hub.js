#!/usr/bin/env node
/* @hub @sync — the original hub: serves the app and keeps one shared copy of the orders and customers; it has no login, so it belongs on a private network */
/*
  customPOS — the hub (optional multi-device sync server)
  ======================================================
  Zero-dependency Node server. Two jobs:
    1. Serve the app files (pos.html, builder.html, …) over http.
    2. /api/db — the shared data. Devices PUSH their DB and PULL the merged one, so several
       computers/phones (each a different station) share one live POS.

  Merge is by record id (a union — new records added, existing ones updated), seq = max, and
  customers by phone and name together (custKey). Conflict resolution is LAST-WRITE-WINS per record, but version-aware: each
  record carries `upd` (a modification timestamp the client stamps when the record's content
  changes), and the hub keeps the copy with the newer `upd` — so a device that pushes a stale copy
  of a record can't clobber a newer edit made elsewhere. Records with no `upd` fall back to plain
  last-write-wins. Data persists to a JSON file so it survives a restart. See docs/HUB-SYNC.md.

  Run:  node hub.js            (serves this folder on :8090, data in ./hub-data/db.json)
        PORT=9000 DATA=/tmp/db.json node hub.js
  Point a device at it:  open  http://<host>:8090/pos.html?hub=http://<host>:8090
  (A downloaded POS can also set window.CUSTOMPOS_HUB or localStorage 'custompos_hub'.)

  SECURITY NOTE: this hub knows no people. Every other computer needs the shop code it prints when it starts,
  and it answers only the shop's own network: a caller from the
  internet, or through a web proxy, gets a 403. For the internet use facts/server.js --with-blob, where
  every device has its own key (docs/SETUP.md). Card
  secrets NEVER live here or in the browser — only in a payments adapter's own server env.
*/
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 8090);
const ROOT = __dirname;
const DATA = path.resolve(process.env.DATA || path.join(ROOT, 'hub-data', 'db.json'));
if (path.dirname(DATA) === path.resolve(ROOT)) { console.error('The orders file cannot lie in the program folder itself (' + DATA + '): that folder is what the hub hands out. Put it in a folder of its own, such as hub-data.'); if (require.main === module) process.exit(1); throw new Error('the orders file lies in the served folder'); }
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.md':'text/markdown', '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.ico':'image/x-icon' };

/* @hub @storage — the shared data from disk; a missing or unreadable file starts an empty shop rather than stopping the hub */
function load(){ if (!fs.existsSync(DATA)) { const sign = [DATA + '.numbers', path.join(path.dirname(DATA), 'delta-log.jsonl')].find(f => fs.existsSync(f));   // there was a shop here: an empty one in its place would look fine and be copied over the good copies
    if (sign) throw new Error('the shop\'s orders are missing (' + DATA + '), but this shop had some: ' + sign + ' is still there. Nothing was changed. Put the newest copy back (docs/SETUP.md). To start an empty shop on purpose, use a new, empty data folder.');
    return { records:[], seq:0, customers:[] }; }
  try { const d = JSON.parse(fs.readFileSync(DATA, 'utf8')); if (!d || !Array.isArray(d.records)) throw new Error('no orders in it'); return d; } catch (e) { throw new Error('the shop\'s orders cannot be read (' + DATA + '). Nothing was changed. Restore a copy, or move that file away to start empty.'); } }
let saveBad = 0;   // since when the orders could not be saved, 0 while they can
/* @hub @storage — write the whole shared data to disk: a new file renamed over the old, so a power cut never leaves half a shop; a failed write is said in the log and answers false, the devices still hold their copies */
function save(db){ try { fs.mkdirSync(path.dirname(DATA), { recursive:true }); const tmp = DATA + '.new'; fs.writeFileSync(tmp, JSON.stringify(db)); fs.renameSync(tmp, DATA); if (saveBad) { saveBad = 0; notices.done('orders-not-saved'); } return true; } catch (e) { console.error('the shared data could not be saved: ' + e.message); if (!saveBad) saveBad = Date.now(); notices.add({ key: 'orders-not-saved', kind: 'orders-not-saved', note: e.message }); return false; } }

/* ===== SYNC CONTRACT v1 — generalized from the Ozark reference (docs/PHASE-2-SUBSTRATE.md, Stage A) =====
   The three laws a multi-station POS (a cleaner with a counter, a plant and a van) cannot run without:

   1. ONE comparison, scale-aware. `upd` can hold TWO clock scales on one number line — a legacy bare-
      millisecond stamp (~1.7e12) and a hybrid logical stamp (~1.7e15, ms*1000+counter). A bare `>=` lets a
      six-day-old write beat today's by a factor of 1000. `stampScale` promotes a bare-ms stamp; `stampNewer`
      is the ONLY winner-picker, and a tie goes to the newcomer — BOTH sides symmetric (a strict rule is the
      rollback bug the reference calls out).
   2. ABSENCE IS NEVER A DELETE. A record merely missing from a push is KEPT — the store is the base of the
      merge, incoming only upserts. Only a TOMBSTONE (`deleted:true`, itself a stamped record) removes, so it
      wins or loses by the same rule: a newer real edit re-creates, a newer tombstone deletes. Tombstones are
      never physically dropped — that is what makes a delete propagate instead of resurrecting on the next pull.
   3. (next unit — Stage A3) orders only ADVANCE: the one-way status law, enforced on the hub too. */
/*<<CK>>*/
/* @customer @sync @merge — who a customer is when two copies meet: the phone AND the name (capitals and spacing aside), so two people on one phone are two customers. `id` holds the old answer once either has changed. This block is the same in the register and the hub */
function custKey(c){if(c&&c.id)return String(c.id);var ph=String((c&&c.phone)||'').trim(),nm=String((c&&c.name)||'').trim().replace(/\s+/g,' ').toLowerCase();return ph?ph+'|'+nm:(nm?'n:'+nm:'');}
/*<</CK>>*/
const HLC_SCALE = 1e15;
/* @clock @merge — put an old millisecond stamp and a hybrid stamp on one number line, so they can be compared */
function stampScale(t){ t = +t || 0; return t < HLC_SCALE ? t * 1000 : t; }   // bare-ms -> hybrid magnitude
/* @clock @merge — the ONLY winner-picker between two versions of a record; a tie goes to the newcomer */
function stampNewer(a, b){ return stampScale(a) >= stampScale(b); }           // ties -> the newcomer (a)
let _hlc = 0;
/* @clock — a stamp that never goes backward, even when the computer's clock does */
function hlcNow(){ _hlc = Math.max(Date.now() * 1000, _hlc + 1); return _hlc; }  // monotonic; survives a wall-clock step-back

// Law 3 — orders only ADVANCE. An order's lifecycle runs one way; a backward status is never legitimate, so
// even a stamp that lies (the 8/03 mass-restamp that flipped 10 PAID orders to unpaid) cannot roll it back.
// The stamp still picks WHOSE fields win; this floor only forbids the status itself from going below what's
// already known. Records with no ranked status (customers, drafts) are untouched.
const ORDER_RANK = { INPROGRESS:1, READY:2, PAID:3, CLOSED:4, REFUNDED:5 };

// @delta — Stage B — DELTA SYNC. The hub owns a monotonic `rev`; every record that actually changes in a push is
// stamped `_rev = <this push's rev>`, so a device can pull only what moved since the rev it last held
// (Ozark: 229KB -> 5KB a sync). `bare` compares content ignoring `_rev`, so an idempotent re-push doesn't
// churn the rev or re-broadcast the whole database.
const bare = o => { if (!o) return ''; const { _rev, ...rest } = o; return JSON.stringify(rest); };

/*<<JM>>*/
/* MONEY IS LINES, AND LINES ARE NEVER REPLACED. Every payment, refund, house-account charge, gift card use and point is a line of its own with an id. When two copies of an order or a customer meet, the newer copy
   gives the words and the lines of BOTH are kept, so no register can erase what another one took. A customer's balance, gift card money and points are what they were before there were lines, plus their lines.
   This block is byte for byte the same in the register and the hub. Joining is the same whichever copy comes first, and joining twice changes nothing. */
/* @money @merge — the lines of a list that are lines at all */
function linesOf(a){ return Array.isArray(a) ? a.filter(x => x && typeof x === 'object') : []; }
/* @money @merge @identity — which line each one is: one charge at the card processor by its reference, any other by its id, and one from before lines had ids by what it says */
function lineKeys(list){ const seen = {}; return list.map(t => { if (t.type === 'card' && t.ref && !t.refund) return 'card:' + t.ref; if (t.id) return 'id:' + t.id;
  const k = 'old:' + JSON.stringify([t.type, t.amount, t.ts, t.ref, t.refund, t.idem]); seen[k] = (seen[k] || 0) + 1; return k + '#' + seen[k]; }); }
/* @money @merge — one list with the lines of both, oldest first; the very same list when the other has nothing to add. `better` says when the other copy of one line is the one to keep */
function joinLines(win, lose, better){ const w = linesOf(win), l = linesOf(lose); if (!l.length) return win; const at = new Map(lineKeys(w).map((k, i) => [k, i])); let out = null, added = false;
  lineKeys(l).forEach((k, i) => { if (!at.has(k)) { out = out || w.slice(); out.push(l[i]); added = true; } else if (better && better(l[i], w[at.get(k)])) { out = out || w.slice(); out[at.get(k)] = l[i]; } });
  if (added) out.sort((a, b) => (a.ts || 0) - (b.ts || 0) || (String(a.id || '') < String(b.id || '') ? -1 : 1)); return out || win; }
/* @customer @money @ar @credit — what a customer's lines come to for one of "balance", "gift" (cents) or "points"; payments on the account are kept in a list of their own. A line that takes a whole sale back (`whole`) stands for the lines that took back parts of it (`of`) */
function movesOf(c, k){ const s = startOf(c, k), after = x => counted(s, x); const all = linesOf(c.moves).filter(m => m.k === k && !m.start && after(m)), whole = new Set(all.filter(m => m.whole).map(m => m.whole)); let n = s ? +s.n || 0 : 0; all.forEach(m => { if (m.whole || !whole.has(m.of)) n += +m.n || 0; }); if (k === 'balance') linesOf(c.payments).forEach(p => { if (!p.void && after(p)) n -= Math.round((+p.amount || 0) * 100); }); return n; }
/* @customer @import @money @clock — whether a line comes on top of the number we were told: it was made on that very number, whatever the clock said, or after it. Two computers' clocks are never quite the same */
function counted(s, x){ return !s || x.s === s.id || (x.ts || 0) > s.ts; }
/* @customer @import @money — the last time a number was simply told to us (a customer file brought in), or null: it stands for everything before it, so a list brought in on two computers is not added up twice */
function startOf(c, k){ return linesOf(c.moves).reduce((s, m) => m.start && m.k === k && (!s || (m.ts || 0) > s.ts || (m.ts === s.ts && String(m.id) > String(s.id))) ? m : s, null); }
/* @customer @money — the number kept on the customer, in the unit its lines use */
function heldOf(c, k){ return k === 'points' ? +c.points || 0 : Math.round((+c[k] || 0) * 100); }
/* @customer @merge @money @ar @credit — the newer copy of a customer with the money lines of both, and the balance, gift card money and points they come to */
function joinCustomer(win, lose){ if (!lose || win.deleted || lose.deleted) return win; const out = Object.assign({}, win); let same = true; const put = (k, v) => { if (v !== win[k]) { out[k] = v; same = false; } };
  put('moves', joinLines(win.moves, lose.moves, (a, b) => (a.ts || 0) > (b.ts || 0))); put('payments', joinLines(win.payments, lose.payments, (a, b) => !!a.void && !b.void));
  if (lose.textOk && (lose.textOk.at || 0) > ((win.textOk || {}).at || 0)) put('textOk', lose.textOk);
  if (lose.acct && (lose.acct.ts || 0) > ((win.acct || {}).ts || 0)) put('acct', lose.acct);
  if (!same) ['balance', 'gift', 'points'].forEach(k => { const was = heldOf(win, k), s = startOf(out, k), from = s && !linesOf(win.moves).some(m => m.id === s.id) ? lose : win, n = heldOf(from, k) - movesOf(from, k) + movesOf(out, k); if (n !== was) out[k] = k === 'points' ? Math.round(n * 1e6) / 1e6 : n / 100; });
  return same ? win : out; }
/* @order @merge @money — true when a copy that knows an order was paid meets one that does not: it was paid for as it stood there, so a price or a discount changed meanwhile somewhere else does not count */
function paidFirst(a, b){ const paid = r => r.status === 'PAID' || r.status === 'CLOSED' || r.status === 'REFUNDED'; return paid(a) && !paid(b) && !b.deleted && turnOf(a) >= turnOf(b); }
/* @order @merge @money — how often a payment on this order was undone and the order opened again: the copy that knows of it is further on than one that still says paid */
function turnOf(r){ return +r.turn || 0; }
/* @order @merge — how far along an order is, for one that was not opened again in between */
function rankOf(r){ return ['INPROGRESS', 'READY', 'PAID', 'CLOSED', 'REFUNDED'].indexOf(r.status); }
/* @card @merge — the times a card was asked for on an order, from both copies. One that was answered on either is answered: a question about a card must not be lost, nor come back */
function joinAsks(win, lose){ const by = new Map(linesOf(win).map(x => [x.key, x])); let same = true; linesOf(lose).forEach(x => { const w = by.get(x.key); if (!w || x.done && !w.done) { by.set(x.key, x); same = false; } }); return same ? win : [...by.values()]; }
/* @order @merge @money @refund — the winning copy of an order with the payments and refunds of both, the lines returned on either, how far along it is, the refund of all of it, and the sale if only one wrote it down */
function joinRecord(win, lose){ if (!lose || win.deleted || lose.deleted) return win; const out = Object.assign({}, win); let same = true;
  const t = joinLines(win.tenders, lose.tenders); if (t !== win.tenders) { out.tenders = t; same = false; }
  const q = joinAsks(win.cards, lose.cards); if (q !== win.cards) { out.cards = q; same = false; }
  if (linesOf(lose.sold).length > linesOf(win.sold).length) { out.sold = lose.sold; same = false; }
  const on = win.status === 'REFUNDED' ? 0 : lose.status === 'REFUNDED' ? 1 : turnOf(lose) - turnOf(win) || rankOf(lose) - rankOf(win); if (on > 0) { out.status = lose.status; same = false; }
  if (win.undetailed && !lose.undetailed && linesOf(lose.lines).length) { ['lines', 'detailedAt', 'taxRate', 'taxInc', 'due'].forEach(k => { if (lose[k] !== undefined) out[k] = lose[k]; }); delete out.undetailed; delete out.dropCount; same = false; }   // one counter wrote down the pieces while another only had the bag: the pieces stand
  if (turnOf(lose) > turnOf(win)) { out.turn = lose.turn; same = false; }
  if (out.status === 'REFUNDED') ['refundedAt', 'refundBy', 'refundWhy', 'voided'].forEach(k => { if (lose[k] && !win[k]) { out[k] = lose[k]; same = false; } });
  const back = new Map(linesOf(lose.lines).filter(l => l.returned && l.id != null).map(l => [l.id, l])); if (back.size && linesOf(win.lines).some(l => !l.returned && back.has(l.id))) { same = false;
    out.lines = win.lines.map(l => l && !l.returned && back.has(l.id) ? Object.assign({}, l, { returned: true, returnedTs: back.get(l.id).returnedTs }) : l); }
  return same ? win : out; }
/* @order @merge @identity — a computer that worked alone numbered its orders R1, R2, and so did the next one. Two different orders under one id (they were made at different moments) are kept apart: `mine` gives way and takes
   an id made of the old one and its own moment, the same on every device. The payments of `people` follow. Returns the two lists, unchanged when nothing had to move */
function keepApart(kept, mine, people){ const by = new Map(linesOf(kept).map(r => [r.id, r])), moved = {}; let any = false;
  const list = (mine || []).map(r => { const k = r && by.get(r.id); if (!k || !k.ts || !r.ts || k.ts === r.ts || k.deleted || r.deleted) return r; any = true; moved[r.id] = r.id + '~' + Number(r.ts).toString(36); return Object.assign({}, r, { id: moved[r.id] }); });
  if (!any) return { list: mine, people: people, any: false };
  const hit = p => linesOf(p.of).some(x => moved[x.id]);
  return { list: list, any: true, people: (people || []).map(c => c && linesOf(c.payments).some(hit) ? Object.assign({}, c, { payments: c.payments.map(p => p && hit(p) ? Object.assign({}, p, { of: p.of.map(x => x && moved[x.id] ? Object.assign({}, x, { id: moved[x.id] }) : x) }) : p) }) : c) }; }
/*<</JM>>*/

// @merge @invariant — upsert incoming into a COPY of the base keyed by `key`; the base is authoritative for what's present
// (absence never deletes); a record — real or tombstone — replaces only when stampNewer says so. When
// `advanceOnly` is set, a winning record's status can never fall below the status the base already held.
// Either way the money lines of BOTH copies are kept (joinRecord, joinCustomer): the winner is only the winner of the words.
// `ctx` carries this push's rev and gets `changed` set when a real add/change lands (so it gets stamped).
function mergeArr(base, incoming, key, advanceOnly, ctx){
  const idOf = typeof key === 'function' ? key : r => r[key];   // a field name, or a rule such as custKey
  const by = new Map((base || []).map(r => [idOf(r), r]));
  (incoming || []).forEach(r => {
    const prev = by.get(idOf(r));
    let win = (!prev || (advanceOnly && paidFirst(r, prev)) || (stampNewer(r.upd, prev.upd) && !(advanceOnly && paidFirst(prev, r)))) ? r : prev;
    if (advanceOnly && prev && turnOf(prev) === turnOf(win) && ORDER_RANK[prev.status] > (ORDER_RANK[win.status] || 0)) {
      win = { ...win, status: prev.status };   // one-way law: a stale stamp cannot roll an order backward
    }
    if (prev) win = (advanceOnly ? joinRecord : joinCustomer)(win, win === prev ? r : prev);   // nobody's payment, refund or charge is lost
    if (prev && bare(win) === bare(prev)) win = prev;                         // no real change -> keep stored copy + its _rev
    else if (ctx) { win = { ...win, _rev: ctx.rev }; ctx.changed = true; }    // a real add/change -> stamp this push's rev
    by.set(idOf(r), win);
  });
  return [...by.values()];
}
/* @merge @hub — fold one device's push into the store; the revision moves only when something really changed */
function merge(store, incoming){
  if (!incoming) return store;
  const ctx = { rev: (store.rev || 0) + 1, changed: false };
  const own = keepApart(store.records, incoming.records || [], incoming.customers || []);   // a computer joining with orders of its own
  store.records   = mergeArr(store.records   || [], own.list, 'id', true, ctx);
  store.customers = mergeArr(store.customers || [], own.people, custKey, false, ctx);
  store.seq = Math.max(store.seq || 0, incoming.seq || 0);
  if (ctx.changed) store.rev = ctx.rev;
  return store;
}
// @delta @hub — only what changed after revision `since` — what a device pulls each tick instead of the whole DB
function deltaSince(store, since){
  since = +since || 0;
  return { records:   (store.records   || []).filter(r => (r._rev || 0) > since),
           customers: (store.customers || []).filter(c => (c._rev || 0) > since),
           seq: store.seq || 0 };
}

/* B4 — APPEND-ONLY DELTA LOG + CHECKPOINTS. Every changing merge appends one line to a durable log: the
   EXACT delta for the new rev, built with `deltaSince` so the log and the wire can never drift (a device that
   pulls rev N and a replay that rebuilds rev N read the same bytes). A full checkpoint is written every
   CHECKPOINT_EVERY revs so a rebuild need not replay from rev 1. `hub-replay.js` rebuilds any revision from the
   nearest checkpoint + the log, and REFUSES on a hole (naming the missing rev) rather than silently skipping —
   a rebuild that quietly drops a rev is the "error that renders as good news" the reference warns against. */
const DATA_DIR = path.dirname(DATA);
const LOG = path.join(DATA_DIR, 'delta-log.jsonl');
const CHECKPOINT_EVERY = Number(process.env.CHECKPOINT_EVERY || 50), KEEP_CHECKPOINTS = 4;   // the log alone can rebuild any revision; the newest few copies only make it quick
/* @hub @archive — where the full copy for one revision is kept */
function ckptPath(rev){ return path.join(DATA_DIR, 'checkpoint-' + rev + '.json'); }
let logWhole = false;   // looked at the end of the log since this program started, or since a line did not fit?
/* @hub @log @error — the power can go in the middle of a line: then the next one starts on a line of its own. What must come before the first line of this run */
function newLine(){ if (logWhole) return ''; logWhole = true; try{ const f = fs.openSync(LOG, 'r'), n = fs.fstatSync(f).size, b = Buffer.alloc(1); if (n) fs.readSync(f, b, 0, 1, n - 1); fs.closeSync(f); return n && b[0] !== 10 ? '\n' : ''; }catch(e){ return ''; } }
/* @hub @log @audit — add one revision's exact changes to the permanent log, with the device they came from and who said yes to any of it */
function appendLog(rev, delta, from, by){ try{ fs.mkdirSync(DATA_DIR, { recursive:true }); fs.appendFileSync(LOG, newLine() + JSON.stringify({ rev, ts: Date.now(), from: from || undefined, by: by && by.length ? by : undefined, delta }) + '\n'); }catch(e){ logWhole = false; } }
/* @hub @archive — save a full copy, so a rebuild need not replay from the first revision */
function writeCheckpoint(store){ try{ fs.mkdirSync(DATA_DIR, { recursive:true }); fs.writeFileSync(ckptPath(store.rev || 0), JSON.stringify(store));
  const all = fs.readdirSync(DATA_DIR).map(f => +(/^checkpoint-(\d+)\.json$/.exec(f) || [])[1]).filter(n => n >= 0).sort((a, b) => b - a); all.slice(KEEP_CHECKPOINTS).forEach(n => fs.unlinkSync(ckptPath(n))); }catch(e){} }
/* C1 — SHAPE GUARD at the door. An incoming record can arrive missing a required array (a truncated push, an
   old client, a hand-rolled integration): later `r.lines.map(...)` then throws and a screen dies. Fill it HERE,
   once, on the way in — and NEVER inside the merge, where touching a record that didn't really change would
   restamp it and roll other fields back (the 8/03 mass-restamp class). Repair is the norm; a FLOOD of repairs
   is a different event (a corrupt bulk push), so cap it and refuse the whole push loudly rather than quietly
   "repairing" thousands of records into place. */
const REQUIRED_ARRAYS = { records: ['lines'] };   // a record must carry its line-items array
const SHAPE_REPAIR_CAP = 500;
/* @hub @validate — fill in a missing list on the way in (never inside the merge); refuses the whole push when hundreds need it */
function shapeGuard(incoming){
  if (!incoming || typeof incoming !== 'object') return incoming;
  let repaired = 0; const notes = [];
  (incoming.records || []).forEach(r => { if (!r || typeof r !== 'object') return;   // not a record at all: the guard names it
    (REQUIRED_ARRAYS.records || []).forEach(f => {
      const bad = r && Array.isArray(r[f]) && r[f].some(x => !x || typeof x !== 'object');
      if (r && (bad || !Array.isArray(r[f]))) { r[f] = bad ? r[f].filter(x => x && typeof x === 'object') : []; repaired++; if (notes.length < 10) notes.push((r.id!=null?r.id:'?')+'.'+f); }
    });
  });
  if (repaired > SHAPE_REPAIR_CAP) throw new Error('shapeGuard: '+repaired+' records missing a required array — refusing a malformed bulk push (cap '+SHAPE_REPAIR_CAP+')');
  if (repaired) console.error('shapeGuard repaired '+repaired+' record(s) at the door: '+notes.join(', ')+(repaired>notes.length?'…':''));
  return incoming;
}

/* C2 — STAMP SANITIZE at the door. A device with a fast clock stamps its edits in the future; because
   `stampNewer` picks the higher stamp, that edit would win against every HONEST later edit until the wall
   clock catches up — a future stamp is a poison pill. Clamp a future stamp to now: the WORK is real, only the
   `when` is a lie, so we keep the edit and correct the clock. The one exception is a future-dated TOMBSTONE —
   a delete stamped ahead of now would outrank a real record and erase it — so a future tombstone is DROPPED,
   not clamped; the source still holds it and re-offers it once the clock is honest. */
const HONEST_SKEW = Number(process.env.CLOCK_SKEW_MS || 5*60*1000) * 1000;   // allowed future skew, hybrid scale
/* @hub @clock @validate — pull a stamp from the future back to now, and drop a future-dated delete, which would outrank real work */
function stampSanitize(incoming, now, late){
  if (!incoming || typeof incoming !== 'object') return incoming;
  now = now || Date.now() * 1000;                    // hybrid scale (ms*1000), same number line as `upd`
  const limit = now + HONEST_SKEW;
  let clamped = 0, dropped = 0;
  const clean = list => (list || []).filter(r => {
    if (r && stampScale(r.upd) > limit){
      if (r.deleted){ dropped++; if (late) late.push(r); return false; }     // a future-dated delete would outrank real work — drop it
      r.upd = now; clamped++;                         // a future real edit: keep the work, correct the clock
    }
    return true;
  });
  incoming.records   = clean(incoming.records);
  incoming.customers = clean(incoming.customers);
  if (clamped || dropped) console.error('stampSanitize: clamped '+clamped+' future stamp(s), dropped '+dropped+' future tombstone(s)');
  return incoming;
}

/* C3 — BLOB GUARD at the door. A signature or garment photo pasted into a record as an inline `data:image`
   base64 URI bloats every sync forever — it rides in the record on each push, each pull, each backup, each log
   line. Externalize it HERE: write the bytes to content-addressed storage (named by their SHA-256, so the SAME
   image is ONE file no matter how many records or devices carry it) and replace the field with a short `cpblob:`
   reference. Converted, never rejected — the picture is preserved and served from /api/blob, the synced DB just
   stops carrying megabytes of base64. */
const crypto = require('crypto');
const BLOB_DIR = path.join(DATA_DIR, 'blobs');
const DATA_IMG = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/;
/* @hub @media — keep one inline picture as a file named by its content, and return the short reference; the same picture is stored once */
function blobStore(dataUri){
  const m = DATA_IMG.exec(dataUri); if (!m) return null;
  const buf = Buffer.from(m[2].replace(/\s+/g,''), 'base64');
  const hash = crypto.createHash('sha256').update(buf).digest('hex');
  const ext = (m[1].split('/')[1] || 'bin').replace(/[^a-z0-9]/gi,'').slice(0,8);
  const file = path.join(BLOB_DIR, hash + '.' + ext);
  try { fs.mkdirSync(BLOB_DIR, { recursive:true }); if (!fs.existsSync(file)) fs.writeFileSync(file, buf); } catch (e) {}
  return 'cpblob:' + hash + '.' + ext;                 // content-addressed: identical bytes -> identical ref -> one file
}
/* @hub @media — swap every inline picture anywhere inside a record for its reference */
function walkBlobs(node, count){
  if (Array.isArray(node)){
    for (let i=0;i<node.length;i++){ const v=node[i];
      if (typeof v==='string' && v.slice(0,11)==='data:image/'){ const ref=blobStore(v); if(ref){ node[i]=ref; count(); } }
      else if (v && typeof v==='object') walkBlobs(v, count); }
  } else if (node && typeof node==='object'){
    for (const k in node){ if(!Object.prototype.hasOwnProperty.call(node,k)) continue; const v=node[k];
      if (typeof v==='string' && v.slice(0,11)==='data:image/'){ const ref=blobStore(v); if(ref){ node[k]=ref; count(); } }
      else if (v && typeof v==='object') walkBlobs(v, count); }
  }
}
/* @hub @media @validate — keep pictures out of the shared data, which every device downloads */
function blobGuard(incoming){
  if (!incoming || typeof incoming !== 'object') return incoming;
  let n=0; const c=()=>n++;
  walkBlobs(incoming.records, c); walkBlobs(incoming.customers, c);
  if (n) console.error('blobGuard: externalized '+n+' inline image(s) to content-addressed storage');
  return incoming;
}

const notices = require('./hub-notices.js').openNotices(DATA_DIR);
const guard = require('./hub-guard.js').makeGuard({ mergeArr, keepApart, joinRecord, linesOf, lineKeys, movesOf, heldOf, custKey, startOf, counted, stampScale });
const ASIDE = path.join(DATA_DIR, 'set-aside.jsonl'), asideSeen = new Map(), ASIDE_MAX = 20e6;
/* @hub @watchdog — a copy that was not kept is on the shop's list for as long as that is so: also when it comes again after somebody took it off, but not within the hour */
function waits(x, shop){ const key = 'refused:' + x.key, device = shop && shop.device || '', on = notices.open(key); if (on ? on.station === device && on.note === x.words : notices.rested(key)) return; notices.add({ key, kind: x.damaged ? 'order-damaged' : 'needs-yes', station: device, number: x.number, name: x.name, note: x.words }); WAITING.set(key, x.copy); if (WAITING.size > 2000) WAITING.delete(WAITING.keys().next().value); }
const WAITING = new Map();   // what each of those copies said
/* @hub @watchdog @money — is what was not kept now here? Sent again by the same device, or every payment of it is on the copy that is kept. Another counter's older copy says nothing about it */
function settledNow(key, x, id, shop){ const on = notices.open(key); if (!on) return; const c = WAITING.get(key), here = new Set(linesOf(x.tenders).map(t => t.id)); if (on.station === (shop && shop.device || '') || (on.kind === 'needs-yes' && c && linesOf(c.tenders).length && linesOf(c.tenders).every(t => here.has(t.id)) && (ORDER_RANK[x.status] || 0) >= (ORDER_RANK[c.status] || 0))) { notices.done(key); WAITING.delete(key); } }
/* @hub @error @storage — what was not kept goes in a file of its own, once for each different copy, so nothing a device sent is simply gone; the shop is told */
function setAside(x, shop){ const hash = crypto.createHash('sha256').update(x.key + x.words + JSON.stringify(x.copy === undefined ? null : Object.assign({}, x.copy, { upd: 0 }))).digest('hex'); if (asideSeen.has(hash)) return; asideSeen.set(hash, 1); if (asideSeen.size > 5000) asideSeen.delete(asideSeen.keys().next().value);
  const device = shop && shop.device || ''; console.error('not kept from ' + (device || 'a device') + ': ' + x.key + ', ' + x.words);
  try { fs.mkdirSync(DATA_DIR, { recursive: true }); let size = 0; try { size = fs.statSync(ASIDE).size; } catch (e) {} if (size > ASIDE_MAX) fs.renameSync(ASIDE, ASIDE.replace('.jsonl', '-older.jsonl')); let copy = x.copy, long = JSON.stringify(copy === undefined ? null : copy); if (long.length > 1e5) copy = { cut: long.length, start: long.slice(0, 5000) }; fs.appendFileSync(ASIDE, JSON.stringify({ ts: Date.now(), device, key: x.key, what: x.what, words: String(x.words).slice(0, 500), copy }) + '\n'); } catch (e) { console.error('it could not be set aside either: ' + e.message); }
}

let SEED = null;   // the device that is bringing a whole shop to an empty hub, until it says that was the last part
// @hub @merge — merge + record durably. The server calls this; `merge` stays pure so tests can drive it without side effects.
function commit(store, incoming, shop, refused){
  if (incoming && ['records', 'customers'].some(k => incoming[k] != null && !Array.isArray(incoming[k]))) throw new Error('that is not a list of orders and customers');
  incoming = shapeGuard(incoming);          // repair shape at the door, before the merge ever sees it
  const late = []; incoming = stampSanitize(incoming, 0, late);       // clamp future stamps / drop future tombstones, also at the door
  incoming = blobGuard(incoming);           // externalize inline images so the synced DB never carries base64
  const yeses = []; if (shop && shop.ok) { const ok = shop.ok; shop = Object.assign({}, shop, { ok: e => { yeses.push({ key: e.key, by: e.by, what: e.what }); ok(e); } }); }
  if (shop) { const dev = shop.device || '', t = Date.now(); if (!(store.records || []).length && !(store.customers || []).length) SEED = { dev, t }; shop = Object.assign({}, shop, { seeding: !!SEED && SEED.dev === dev && t - SEED.t < 600000 }); if (shop.seeding) SEED = shop.more ? { dev, t } : null; }
  if (incoming && typeof incoming === 'object') { const j = guard(store, incoming, shop); incoming = j.db; late.forEach(x => j.refused.push({ key: x.id != null && x.status !== undefined || (x.id != null && !x.phone) ? 'r:' + x.id : 'c:' + custKey(x), number: x.number, name: x.name, what: 'damaged', words: 'the clock on that device is ahead, so its delete was not taken. Set the clock right and delete it again', damaged: true, copy: x })); j.refused.forEach(x => { waits(x, shop); setAside(x, shop); if (refused) refused.push({ key: x.key, number: x.number, name: x.name, what: x.what, words: x.words, damaged: x.damaged }); });
    const open = new Set(notices.show().list.map(x => x.key)); if (open.size) [['r:', j.db.records, r => r.id], ['c:', j.db.customers, custKey]].forEach(([k, l, id]) => (l || []).forEach(x => { if (open.has('refused:' + k + id(x))) settledNow('refused:' + k + id(x), x, id, shop); })); }   // what needs a manager's yes, or is damaged, is not kept
  const before = store.rev || 0;
  store = merge(store, incoming);
  const after = store.rev || 0;
  if (after > before){                                   // something actually moved -> log this rev's delta
    if (!fs.existsSync(DATA) && !fs.existsSync(LOG)) save({ records: [], customers: [], seq: 0 });   // a new shop: the file is there from the start, so a missing one always means something
    appendLog(after, deltaSince(store, before), shop && shop.device, yeses);         // deltaSince(before) == exactly what got rev `after`
    if (after % CHECKPOINT_EVERY === 0) writeCheckpoint(store);
  }
  return store;
}

/* D1 — THE MIRROR. Delta sync trusts `rev`; but a dropped push or a bug can leave two stations silently out of
   agreement with the rev counters still looking fine. The fingerprint is the safety net: each station hashes
   its keyed collections (order-independent — sorted by key) and the hub NAMES which ones disagree, then a heal
   is a full re-pull of the named collection. The block below MUST be byte-identical to the one in pos.html —
   a fingerprint that means one thing on the station and another on the hub would report drift where there is
   none (or hide it); tests/mirror-fingerprint.js extracts both copies and fails if they differ by one byte. */
/*<<FP>>*/
/* @mirror @sync — a small fast hash; this block is byte-for-byte the same in the register and the hub */
function fpHash(s){var h=5381;for(var i=0;i<s.length;i++){h=((h*33)^s.charCodeAt(i))>>>0;}return h;}
/* @mirror @sync — one short value for a whole collection, the same whatever order it is in */
function fingerprint(list,key){var a=(list||[]).map(function(r){return String(r&&r[key])+':'+fpHash(JSON.stringify(r));});a.sort();return{n:a.length,hash:fpHash(a.join('|'))};}
/*<</FP>>*/
// @mirror @hub — compare a station's fingerprints to the hub's; return the names of the collections that disagree
function verifyFingerprints(store, fps){
  const mine = { records: fingerprint(store.records, 'id'), customers: fingerprint(store.customers, 'phone') };
  const disagree = [];
  ['records','customers'].forEach(c => { const a = fps && fps[c], b = mine[c]; if (!a || a.n !== b.n || a.hash !== b.hash) disagree.push(c); });
  return { disagree, hub: mine, rev: store.rev || 0 };
}

let DB = load();
/* The kind of data the registers of this version keep, the same number as DATA_NO in pos.html. No device can claim a newer one than this server or the page it hands out knows: the others would all be told they are too old */
let newest = 1; if (DB.v > newest) newest = DB.v;
/* @hub @sync @validate — the shop's own page may be newer than this program: then its number counts */
function knows(page){ const n = +(/const DATA_NO = (\d+);/.exec(page) || [])[1]; if (n > newest && n < 1e6) newest = n; }
const BOOT = crypto.randomBytes(6).toString('hex');   // this run of the hub: a register that sees a new one compares what it holds with what is here
/* @hub @audit @watchdog — at the start: every order and customer beside its last line in the change log. One that differs with the same edit stamp was changed in the file, not by a register */
(function lookBack(){ let text; try { text = fs.readFileSync(LOG, 'utf8'); } catch (e) { return; } const last = new Map(); let top = 0;
  text.split('\n').forEach(l => { let j; try { j = l && JSON.parse(l); } catch (e) {} if (j && j.restored) top = j.rev || 0; if (!j || !j.delta) return; top = j.rev || 0;  (j.delta.records || []).forEach(r => { if (r) last.set('r' + r.id, r); }); (j.delta.customers || []).forEach(c => { if (c) last.set('c' + custKey(c), c); }); });
  const by = [], see = (x, k) => { const was = x && last.get(k); if (was && was.upd === x.upd && was._rev === x._rev && JSON.stringify(was) !== JSON.stringify(x)) by.push(x.number != null ? '#' + x.number : x.name || k.slice(1)); };
  (DB.records || []).forEach(r => see(r, 'r' + (r && r.id))); (DB.customers || []).forEach(c => see(c, 'c' + custKey(c)));
  if (by.length) { notices.add({ key: 'edited-by-hand', kind: 'edited-by-hand', note: by.length + ' in the file differ from what the registers last sent: ' + by.slice(0, 10).join(', ') }); aside({ rev: top, ts: Date.now(), hand: true, delta: { records: (DB.records || []).filter(r => last.has('r' + (r && r.id)) && JSON.stringify(last.get('r' + r.id)) !== JSON.stringify(r)), customers: (DB.customers || []).filter(c => last.has('c' + custKey(c)) && JSON.stringify(last.get('c' + custKey(c))) !== JSON.stringify(c)), seq: DB.seq || 0 } }); }   // written down, so it is said once
  if (top > (DB.rev || 0)) { notices.add({ key: 'server-went-back', kind: 'server-went-back', note: 'the server started with change ' + (DB.rev || 0) + ' and had been at ' + top }); startOver(); } })();
/* @hub @log — adds a line of the hub's own to the change log: what was changed by hand, or that an older copy was put back */
function aside(l){ try { fs.appendFileSync(LOG, newLine() + JSON.stringify(l) + '\n'); } catch (e) { logWhole = false; console.error('the change log could not be written: ' + e.message); } }
/* @hub @log @backup @archive — an older copy was put back: the change log says so and goes on from the number that copy has, and the full copies of what came after are put aside under another name */
function startOver(){ const rev = DB.rev || 0; try { fs.readdirSync(DATA_DIR).forEach(f => { const m = /^(checkpoint|restored)-(\d+)\.json$/.exec(f), n = m && +m[2]; if (m && (n >= rev || m[1] === 'restored')) fs.renameSync(path.join(DATA_DIR, f), path.join(DATA_DIR, 'before-restore-' + n + '.json')); }); fs.writeFileSync(path.join(DATA_DIR, 'restored-' + rev + '.json'), JSON.stringify(DB)); } catch (e) {} aside({ rev, ts: Date.now(), restored: true }); }
/* @hub @backup @watchdog — the folder is a copy that tools/copy-shop.js made and somebody put to use: said once, for the registers may hold newer orders */
(function fromCopy(){ const f = path.join(DATA_DIR, 'copy-made.json'); let at; try { at = JSON.parse(fs.readFileSync(f, 'utf8')).at; } catch (e) { return; } notices.add({ key: 'server-went-back', kind: 'server-went-back', note: 'it was started from the copy made on ' + new Date(at).toLocaleString('en-US') }); if (fs.existsSync(DATA)) startOver(); /* a restaurant has no file of orders: a mark in their log would read as lost ones at the next start */ try { fs.unlinkSync(f); } catch (e) {} })();
/* @hub @backup @watchdog @money @invariant — after a good copy: remembers it, takes an old warning off the list, and looks whether the money on every order and account adds up */
function nightly(c){ notices.copied(c.records); notices.done('copy-failed'); let p; try { p = require('./check-invariants.js').checkMoney(c.shop).problems; } catch (e) { p = [{ detail: 'the check itself failed: ' + e.message }]; }
  if (!p.length) return notices.done('money-wrong'); notices.add({ key: 'money-wrong', kind: 'money-wrong', note: p.length + ' to look at: ' + p.slice(0, 6).map(x => x.detail).join('; ') }); }
/* @hub @backup — where the orders file is and how many orders this hub holds, for the copy to be checked against */
function holds(){ return { data: DATA, orders: (DB.records || []).length }; }
/* @hub @watchdog @storage — is this hub able to keep orders: { ok, why }. A save that failed is tried again; less than 200 MB of room is unwell, less than 1 GB is said to the shop */
function wellbeing(){ if (saveBad) save(DB); let free = Infinity; try { const s = fs.statfsSync(DATA_DIR); free = s.bavail * s.bsize; } catch (e) {}
  if (free < 1e9) notices.add({ key: 'disk-low', kind: 'disk-low', note: Math.round(free / 1e6) + ' MB' }); else if (notices.show().list.some(x => x.key === 'disk-low')) notices.done('disk-low');
  return saveBad ? { ok: false, why: 'the orders cannot be saved' } : free < 2e8 ? { ok: false, why: 'the disk is nearly full' } : { ok: true }; }

const NUMBER_BLOCK = 200;   // how many ticket numbers a device is given at a time: enough for a long day offline
/* How far the numbers have gone is also kept in a small file of its own beside the data, which a copy leaves out on purpose. Put an older copy back and either
   that file is still there and says how far they went, or it is gone with the old folder: then nobody knows, and the numbers skip well past any a device may hold. */
const NUMBERS_FILE = DATA + '.numbers', NUMBERS_SKIP = 10000;
/* @hub @order @storage — the highest ticket number ever handed out here; for data that came without that note, a safe guess far above what it shows */
function highestHanded(shown){
  try { const n = JSON.parse(fs.readFileSync(NUMBERS_FILE, 'utf8')).to; if (Number.isSafeInteger(n) && n > 0 && n < 1e9) return n; } catch (e) {}
  return shown > 0 ? shown + NUMBERS_SKIP : 0;
}
/* @hub @order @identity — hand one device the next block of ticket numbers, for it alone. It starts above every number handed out, used by an order, or known to the
   asking device, and is on disk before the device hears of it; null when it could not be kept */
function reserveNumbers(store, known){
  const sane = n => (Number.isSafeInteger(n) && n > 0 && n < 1e9 ? n : 0);
  const shown = (store.records || []).reduce((m, r) => Math.max(m, sane(r && r.number)), sane(store.seq)), from = Math.max(shown, highestHanded(shown), sane(known)) + 1, to = from + NUMBER_BLOCK - 1, before = store.seq;
  try { fs.mkdirSync(path.dirname(DATA), { recursive: true }); fs.writeFileSync(NUMBERS_FILE + '.new', JSON.stringify({ to })); fs.renameSync(NUMBERS_FILE + '.new', NUMBERS_FILE); } catch (e) { return null; }
  store.seq = to;
  if (!save(store)) { store.seq = before; return null; }
  return { from, to };
}

/* @hub — let a page served from anywhere talk to this hub */
function cors(res){ res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-custompos-code'); res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS'); }

// @hub @error — every request goes through handle(); a throw inside one (a malformed escape, a NUL in a path) is answered 400 by the server below,
// never a dead hub — hub.js on its own has no login, so one bad GET must not stop every register's sync
function handle(req, res) {
  const url = req.url.split('?')[0];
  cors(res);
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }

  /* an older register does not mix its orders with a newer one's: what is saved here carries the newest kind that was sent */
  const older = v => { if ((v > 0 ? v : 1) >= (DB.v || 0)) return false;   /* a page from before this was numbered is number 1 */ res.statusCode = 403; res.end('{"refused":"it runs an older version of the register. Close it and open it again, or open the newer file"}'); return true; };
  if (url === '/api/db' && req.method === 'GET') {
    res.setHeader('Content-Type', 'application/json'); let v = 0; try { v = +new URL(req.url, 'http://x').searchParams.get('v'); } catch (e) {} if (older(v)) return;
    let since = null; try { since = new URL(req.url, 'http://x').searchParams.get('since'); } catch (e) {}
    if (since !== null && /^\d+$/.test(since)) {                        // delta pull: only what moved since `since`
      const back = +since > (DB.rev || 0); if (back) notices.add({ key: 'server-went-back', kind: 'server-went-back', station: deviceOf(req), note: 'a register had seen change ' + since + ' and the server was at ' + (DB.rev || 0) });
      return res.end(JSON.stringify({ db: deltaSince(DB, back ? 0 : +since), rev: DB.rev || 0, delta: true, boot: BOOT, app: req.served, back: back || undefined }));
    }
    return res.end(JSON.stringify({ db: DB, rev: DB.rev || 0 }));       // full pull (a fresh device)
  }
  if (url === '/api/db' && req.method === 'POST') {
    let body = '';
    req.on('data', d => { body += d; if (body.length > 60e6) req.destroy(); });
    req.on('end', () => {
      let kept = true; const refused = []; res.setHeader('Content-Type', 'application/json');
      try { const j = JSON.parse(body || '{}'), shop = req.shop && req.shop(j.yes); if (shop) shop.more = j.more === true; if (older(+j.v)) return; DB = commit(DB, j.db, shop, refused); if (Number.isInteger(j.v) && j.v <= newest && j.v > (DB.v || 0)) DB.v = j.v; kept = save(DB); } catch (e) { console.error('a push was not taken: ' + String(e && e.message || e).slice(0, 300)); res.statusCode = 422; return res.end('{"error":"nothing in that push was kept: it could not be read"}'); }
      if (!kept) { res.statusCode = 503; return res.end('{"error":"the shared data could not be saved"}'); }   // never "got it" for an order that is not on disk: the device sends it again
      res.end(JSON.stringify({ db: DB, rev: DB.rev || 0, now: Date.now(), refused: refused.length ? refused : undefined }));
    });
    return;
  }
  if (url === '/api/numbers' && req.method === 'POST') {          // a device asks for ticket numbers of its own
    let body = ''; req.on('data', d => { body += d; if (body.length > 1e4) req.destroy(); });
    req.on('end', () => { let known = 0; try { known = JSON.parse(body || '{}').seq; } catch (e) {}
      const b = reserveNumbers(DB, known); res.setHeader('Content-Type', 'application/json');
      if (!b) { res.statusCode = 503; return res.end('{"error":"the numbers could not be saved"}'); }
      res.end(JSON.stringify(b)); });
    return;
  }
  if (url === '/api/log') {                                      // every register's activity log, kept here for good and never part of the shared orders
    res.setHeader('Content-Type','application/json');
    if (req.method === 'GET') { const l = notices.read(new URL(req.url, 'http://x').searchParams.get('day') || ''); if (!l) { res.statusCode = 400; return res.end('{"error":"which day?"}'); } return res.end(JSON.stringify({ lines: l })); }
    if (req.method === 'POST') return readBody(req, res, 2e6, j => res.end(JSON.stringify(notices.log(j.lines, deviceOf(req)))));
  }
  if (url === '/api/attention') {                                // what a person should look at; taking one off the list is an owner's or manager's to do
    res.setHeader('Content-Type','application/json');
    if (req.method === 'GET') return res.end(JSON.stringify(notices.show()));
    if (req.method === 'POST') return readBody(req, res, 1e5, j => { const shop = req.shop && req.shop({ done: j.yes }); if (shop && shop.team && !shop.yes('done')) { res.statusCode = 403; return res.end('{"refused":"that needs an owner\'s or manager\'s PIN"}'); }
      const ok = notices.done(String(j.done || ''), true); if (ok) console.log('[attention] dealt with: ' + String(j.done).slice(0, 200)); res.end(JSON.stringify(Object.assign({ ok }, notices.show()))); });
  }
  if (url === '/api/health') { res.setHeader('Content-Type','application/json'); return res.end(JSON.stringify(req.shop || knowsCode(req) ? { ok:true, rev:DB.rev||0, records:(DB.records||[]).length } : { ok:true })); }
  if (url === '/api/verify' && req.method === 'POST') {          // D1 — the mirror: name the drifted collections
    let body=''; req.on('data', d=>{ body+=d; if(body.length>1e6) req.destroy(); });
    req.on('end', () => { let out={ disagree:[], rev:DB.rev||0 };
      try { const j=JSON.parse(body||'{}'); out=verifyFingerprints(DB, j.fp); }catch(e){}
      res.setHeader('Content-Type','application/json'); res.end(JSON.stringify(out)); });
    return;
  }
  if (url === '/api/crash' && req.method === 'POST') {           // D4 — crash reports land OUTSIDE the synced DB
    let body=''; req.on('data', d=>{ body+=d; if(body.length>256e3) req.destroy(); });
    req.on('end', () => { try { const c=JSON.parse(body||'{}'); fs.mkdirSync(DATA_DIR,{recursive:true});
        fs.appendFileSync(path.join(DATA_DIR,'crash-log.jsonl'), JSON.stringify({ ...c, seenAt:Date.now() })+'\n');
        const from=deviceOf(req)||(typeof c.station==='string'?c.station:''), m=String(c.message||'').slice(0,160); notices.add({ key:'screen:'+from+':'+m.slice(0,80), kind:'screen-failed', station:from, note:m }); }catch(e){}
      res.setHeader('Content-Type','application/json'); res.end('{"ok":true}'); });
    return;
  }
  if (url.startsWith('/api/blob/') && req.method === 'GET') {          // serve an externalized image by its cpblob ref
    let ref; try { ref = decodeURIComponent(url.slice('/api/blob/'.length)); } catch (e) { res.statusCode = 400; return res.end('bad blob ref'); }
    const name = path.basename(ref);   // basename -> no path traversal
    if (!/^[0-9a-f]{64}\.[a-z0-9]{1,8}$/.test(name)) { res.statusCode = 400; return res.end('bad blob ref'); }
    return fs.readFile(path.join(BLOB_DIR, name), (e, buf) => {
      if (e) { res.statusCode = 404; return res.end('not found'); }
      res.setHeader('Content-Type', TYPES['.'+name.split('.').pop()] || 'application/octet-stream');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');   // content-addressed -> never changes
      res.end(buf);
    });
  }
  if (url === '/favicon.ico') { res.statusCode = 204; return res.end(); }

  // static files
  let dec; try { dec = decodeURIComponent(url === '/' ? '/builder.html' : url); } catch (e) { res.statusCode = 400; return res.end('bad request'); }   // a malformed % escape is a 400, never a crash
  if (dec.indexOf(String.fromCharCode(0)) >= 0) { res.statusCode = 400; return res.end('bad request'); }   // a NUL in a path makes fs throw
  let f = path.join(ROOT, dec);
  const rel = path.relative(ROOT, f);   // no path traversal — and no SIBLING folder whose name merely starts like this one (startsWith was not enough)
  if (rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel)) { res.statusCode = 403; return res.end('forbidden'); }
  if (f.indexOf(DATA) === 0 || (path.relative(DATA_DIR, ROOT) !== '' && !path.relative(DATA_DIR, f).startsWith('..') && path.relative(DATA_DIR, ROOT).startsWith('..'))) { res.statusCode = 404; return res.end('not found'); }
  if (/(^|[\/\\])(\.|hub-data|pay-data|node_modules)/i.test(rel)) { res.statusCode = 404; return res.end('not found'); }   // the shop's data and hidden files are never pages
  fs.readFile(f, (e, buf) => {
    if (e) { res.statusCode = 404; return res.end('not found'); }
    res.setHeader('Content-Type', TYPES[path.extname(f)] || 'text/plain');
    res.end(buf);
  });
}
/* THE SHOP CODE — this hub knows no people, so it asks every other computer for one code before it shows or takes an order. The code is made once and kept beside the data. The computer the hub runs on
   needs none, but a web page opened there from somewhere else does: a browser would let any site ask this address. */
const CODE_FILE = DATA + '.code'; let CODE = '';
/* @hub @permission @storage — the shop's code: from its file, or made now from letters and digits that are not mistaken for each other */
function shopCode(){
  if (CODE) return CODE; try { const t = fs.readFileSync(CODE_FILE, 'utf8').trim(); if (/^[A-Z2-9]{4}(-[A-Z2-9]{4}){2}$/.test(t)) return (CODE = t); } catch (e) {}
  const abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', c = Array.from({ length: 12 }, () => abc[crypto.randomInt(abc.length)]).join('').replace(/(.{4})(?=.)/g, '$1-'); try { fs.mkdirSync(path.dirname(CODE_FILE), { recursive: true }); fs.writeFileSync(CODE_FILE, c + '\n', { mode: 0o600 }); } catch (e) { console.error('the shop code could not be kept, so it changes when the hub restarts: ' + e.message); }
  return (CODE = c);
}
/* @hub — the name this hub knows the asking device by, or '' on a hub that knows none */
function deviceOf(req){ return (req.shop && req.shop(null).device) || ''; }
/* @hub @parse — a request's body as an object, at most this long, then what to do with it; a body that cannot be read is answered 400 */
function readBody(req, res, most, then){ let n = 0; const parts = []; req.on('data', d => { n += d.length; if (n > most) req.destroy(); else parts.push(d); }); req.on('end', () => { let j = null; try { j = JSON.parse(Buffer.concat(parts).toString('utf8') || '{}'); } catch (e) {} if (!j || typeof j !== 'object') { res.statusCode = 400; return res.end('{"error":"that could not be read"}'); } then(j); }); }
/* @hub @permission — may this request see the shop's orders? The hub's own computer, asked by its own name and not by a page from elsewhere, or anyone with the code */
function knowsCode(req){
  const digest = s => crypto.createHash('sha256').update(String(s || '').toUpperCase().replace(/[^A-Z2-9]/g, '')).digest(); if (crypto.timingSafeEqual(digest(req.headers['x-custompos-code']), digest(shopCode()))) return true;
  const here = /^(::1|(::ffff:)?127\.\d+\.\d+\.\d+)$/.test(String((req.socket && req.socket.remoteAddress) || '')), host = String(req.headers.host || '').toLowerCase(), from = req.headers.origin;
  return here && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) && (from === undefined || from === 'http://' + host);
}
/* @hub @permission — true for a caller on this computer or the shop's own network, and false for one from the internet or passed on by a web proxy */
function fromHere(req){ if (req.headers['x-forwarded-for'] || req.headers['forwarded']) return false; const a = String((req.socket && req.socket.remoteAddress) || '').replace(/^::ffff:/, '');
  return a === '::1' || /^(127|10)\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2\d|3[01])\.|^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|^f[cd][0-9a-f]{2}:|^fe80:/i.test(a); }
const server = http.createServer((req, res) => {
  if (!fromHere(req)) { res.statusCode = 403; return res.end('This hub has no login, so it answers only the shop\'s own network. See docs/SETUP.md.'); }
  if (/^\/api\//.test(req.url) && !/^\/api\/(health|blob\/)/.test(req.url) && req.method !== 'OPTIONS' && !knowsCode(req)) { cors(res); res.statusCode = 401; res.setHeader('Content-Type', 'application/json'); return res.end('{"refused":"it needs the shop code","code":true}'); }
  try { handle(req, res); }
  catch (e) { if (!res.headersSent) { res.statusCode = 400; res.end('bad request'); } else { try { res.destroy(); } catch (e2) {} } }
});

if (require.main === module) {
  setInterval(wellbeing, 600000).unref();
  server.listen(PORT, () => { console.log(`customPOS hub on http://localhost:${PORT}  (data: ${DATA})`); const at = Object.values(require('os').networkInterfaces()).flat().filter(x => x && x.family === 'IPv4' && !x.internal)[0], u = 'http://' + (at ? at.address : 'this-computer') + ':' + PORT;
    console.log('On each other computer of the shop open:  ' + u + '/pos.html?hub=' + u + '#code=' + shopCode()); console.log('The shop code is ' + shopCode() + '. Anyone who has it can see your customers, so keep it in the shop.'); });
}
module.exports = { server, handle, fromHere, shopCode, notices, nightly, holds, knows, wellbeing, merge, mergeArr, custKey, commit, shapeGuard, stampSanitize, blobGuard, fingerprint, verifyFingerprints, deltaSince, stampNewer, stampScale, hlcNow, LOG, ckptPath, DATA_DIR, BLOB_DIR };
