/* @merge @sync @money — how two copies of an order or a customer become one without losing a payment. The same text stands in hub.js: change both (src/pos/06-joining-copies.js) */
/* SYNC CLOCK — the same monotonic hybrid clock + comparison the hub uses (hub.js). ⚠️ Keep these three
   IDENTICAL in both places; tests/engine-clock.js fails if they drift. A station's wall clock can be wrong
   (a dead CMOS battery is a real shop scenario): hlcNow() never goes backward, so an edit made on a slow
   clock still supersedes the copy it replaces, and stampScale/stampNewer rank a bare-ms and a hybrid stamp
   on one number line without the 1000x error. */
let _hlc=0;
/* @clock @sync — gives an edit stamp that never goes backward, so a station with a wrong wall clock still supersedes the copy it edited */
function hlcNow(){ _hlc=Math.max(Date.now()*1000, _hlc+1); return _hlc; }
/* @clock @sync — puts old millisecond stamps and newer hybrid stamps on one scale so they can be compared; must match hub.js */
function stampScale(t){ t=+t||0; return t<1e15 ? t*1000 : t; }
/* @clock @sync @merge — decides which of two edits wins in a merge, with a tie going to the first; must match hub.js */
function stampNewer(a,b){ return stampScale(a)>=stampScale(b); }
// One-way status law (mirrors hub.js ORDER_RANK): a stale stamp can pick whose fields win, but it can never
// roll an order's status below what this device already knows — a race the hub also refuses server-side.
const ORDER_RANK={ INPROGRESS:1, READY:2, PAID:3, CLOSED:4, REFUNDED:5 };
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
// The client half of the hub's mergeArr: fold an incoming (delta or full) set into the base keyed by `key`.
// The base is authoritative for what's PRESENT (absence never deletes — a delta only ever upserts); a record
// replaces its stored copy only when stampNewer says so; with advanceOnly, a winner's status can't fall.
/* @merge @sync — folds hub records into the local list: newer stamp wins, absence never deletes, and an order status cannot move backward if advanceOnly */
function syncMergeArr(base, incoming, key, advanceOnly){
  const idOf=typeof key==="function"?key:r=>r[key];   // a field name, or a rule such as custKey
  const by=new Map((base||[]).map(r=>[idOf(r), r]));
  (incoming||[]).forEach(r=>{ const prev=by.get(idOf(r));
    let win=(!prev || (advanceOnly && paidFirst(r, prev)) || (stampNewer(r.upd, prev.upd) && !(advanceOnly && paidFirst(prev, r)))) ? r : prev;
    if(advanceOnly && prev && turnOf(prev)===turnOf(win) && ORDER_RANK[prev.status] > (ORDER_RANK[win.status]||0)) win={...win, status:prev.status};
    if(prev) win=(advanceOnly?joinRecord:joinCustomer)(win, win===prev?r:prev);   // nobody's payment, refund or charge is lost
    by.set(idOf(r), win); });
  return [...by.values()];
}
