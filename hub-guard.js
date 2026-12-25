/* @hub @permission @money @validate — THE GUARD AT THE HUB'S DOOR: judges what a device sends before it is kept, by what would really change on file */
/* The register already asks for a manager's PIN before a refund, a lower price or a debt taken down. But a register is a page on a tablet, and a tablet can be old, broken, lost or tampered with. So the hub looks
   at each order and customer as it WOULD stand after joining, beside what is on file now, and names what got worse for the shop:
     · money given back, an order voided, opened again or deleted, a lower price, an item taken off, a discount over what the shop lets a counter give;
     · a debt, a gift card or points changed by anything but a payment or a sale, a house account opened or raised, a charge to someone who has none.
     What customers got out of an order is held against the order itself: gift card money is never more than the order sold, points never more than it earns, a debt never less than was charged on it.
   Each needs a yes: a PIN pass the hub itself gave an owner or manager (facts/hub/pingrant.js), sent beside that very order or customer. Without one it is not kept, the device is told which and why, and the copy is set
   aside in a file. A shop with no owner or manager with a PIN, and a hub that knows no people (node hub.js), asks for nobody's yes.
   Always, for everyone: a payment on file is never rewritten, and a record that is damaged (a price that is no number, a status nobody knows) is not kept.
   What it cannot see: whether cash said to be taken was really taken. */
'use strict';
const { checkInvariants } = require('./check-invariants.js');
const ACT = { refund: 'money given back', fix: 'an order voided, opened again or given to someone else', deleted: 'an order or customer deleted', price: 'a lower price, an item taken off, or an order closed with money missing', discount: 'a discount', account: 'a charge to a customer without an approved account, or a change to one', data: 'what a customer owes, or their gift card money or points, changed by hand' };
const POLICY = { refund: 'refund', fix: 'fix', price: 'price', discount: 'discount', account: 'account', data: 'data', deleted: 'data' };
/* @money — dollars as whole cents */
const cents = n => Math.round((+n || 0) * 100);
/* @customer @money — the numbers a customer may carry, and in which unit their lines are kept */
const HELD = ['balance', 'gift', 'points'];

/* @order — true when a record carries items, as an order does */
function hasItems(x) { return Array.isArray(x.lines) && x.lines.length > 0; }
/* @order @validate — true for a record that is an order; an auction lot is kept in the same place and is none */
function isOrder(x) { return x.status !== undefined || Array.isArray(x.tenders) || hasItems(x); }
/* @hub @validate — why a record cannot be kept at all, or '' when it is sound */
function damaged(x, kind) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return 'it is not a record';
  if (x.deleted) return x.id == null && !x.phone && !x.name ? 'a delete that names nothing' : '';
  if (kind === 'r') { if (x.id == null || typeof x.id === 'object') return 'it has no id'; if (x.number != null && (typeof x.number === 'object' || /[<>]/.test(x.number))) return 'its number is no number'; if (!isOrder(x)) return '';   // not an order: an auction lot is kept in the same place
    for (const k of ['tenders', 'sold']) if (x[k] != null && !Array.isArray(x[k])) return (k === 'sold' ? 'its sale' : 'its payments') + ' is not a list'; const p = checkInvariants({ records: [x] }).problems[0]; if (p) return p.rule.replace(/-/g, ' ') + ': ' + p.detail;
    for (const s of x.sold || []) if (s && typeof s === 'object' && !(Number.isFinite(s.net) && Number.isFinite(s.tax) && Number.isFinite(s.ts))) return 'its sale has a line without an amount';
    for (const k of ['discount', 'tip', 'roundUp', 'taxRate']) if (x[k] != null && !(Number.isFinite(x[k]) && x[k] >= 0)) return k + ' is not a number, or is below zero';
    for (const l of x.lines || []) { if (!l || typeof l !== 'object') continue; if (l.taxRate != null && !(Number.isFinite(l.taxRate) && l.taxRate >= 0)) return 'the tax rate on an item is not a number, or is below zero'; if (l.path != null && !Array.isArray(l.path)) return 'the way an item goes through the shop is not a list'; } return ''; }
  for (const k of HELD) if (x[k] != null && !Number.isFinite(x[k])) return k + ' is not a number';
  for (const k of ['moves', 'payments']) { if (x[k] != null && !Array.isArray(x[k])) return k + ' is not a list'; for (const m of x[k] || []) if (m && !Number.isFinite(k === 'moves' ? m.n : m.amount)) return 'a line in ' + k + ' has no amount'; }
  if ((x.payments || []).some(p => p && p.of != null && !Array.isArray(p.of))) return 'a payment does not say in a list what it was for';
  return '';
}

/* @hub @permission @money — makes the guard out of the hub's own rules for joining two copies, so it judges exactly what would be kept */
function makeGuard(M) {
  const L = M.linesOf, OWN = { account: 'balance', gift: 'gift', loyalty: 'points' }, sum = list => list.reduce((s, x) => s + x, 0), json = JSON.stringify;
  /* @money @merge — what was sent, with every line on file put back as it is on file (added to, never rewritten) and one line sent several times taken once; the same object when nothing had to change. `may` carries over what may honestly change on a line */
  function keepLines(x, old, k, keysOf, may) {
    if (!Array.isArray(x[k])) return x; const at = new Map(), seen = new Set(); if (old) { const o = L(old[k]), ks = keysOf(o); o.forEach((l, i) => at.set(ks[i], l)); }
    const l = L(x[k]), keys = keysOf(l); let any = l.length !== x[k].length; const out = [];
    l.forEach((m, i) => { if (seen.has(keys[i])) { any = true; return; } seen.add(keys[i]); const was = at.get(keys[i]), now = !was ? m : may ? may(m, was) : json(m) === json(was) ? m : was; if (now !== m) any = true; out.push(now); });
    return any ? Object.assign({}, x, { [k]: out }) : x; }
  const byId = l => l.map((m, i) => m.id != null ? 'i' + m.id : 'n' + i);
  /* @ar @money — a payment on an account stays as it is on file; all that may happen to it is being taken back */
  const payOnly = (m, was) => { const bare = p => json(Object.assign({}, p, { void: 0, voidBy: 0 })); return bare(m) === bare(was) ? m : m.void && !was.void ? Object.assign({}, was, { void: m.void, voidBy: m.voidBy }) : was; };
  const done = r => r.status === 'PAID' || r.status === 'CLOSED' || r.status === 'REFUNDED', full = l => cents(l.price) * (+l.qty || 0);
  /* @order @money — what the items on an order come to, in cents, before tax */
  const goods = r => sum(L(r.lines).filter(l => !l.returned).map(l => Math.round(full(l))));
  /* @order @money @tax — what an order comes to in cents for what the customer kept: items less their part of the discount, tax as written on it, tip and round-up */
  function worth(r) { const all = sum(L(r.lines).map(full)); if (all <= 0) return cents(r.tip) + cents(r.roundUp); const f = Math.max(0, all - cents(r.discount)) / all; let n = 0;
    L(r.lines).forEach(l => { if (l.returned) return; const rate = l.taxRate != null ? l.taxRate : l.taxable === false || l.category === 'giftcard' ? 0 : r.taxRate || 0; n += full(l) * f * (r.taxInc ? 1 : 1 + rate); }); return Math.round(n) + cents(r.tip) + cents(r.roundUp); }
  const net = (r, type) => sum(L(r.tenders).filter(t => !type || t.type === type).map(t => cents(t.amount)));
  /* @order @credit @money — what an order gives its customers in all, now: the least they owe for it, the most gift card money and the most points. All of it is counted from the order itself, so a line that says more is wrong */
  function gives(r, earn) { if (r.deleted) return { balance: 0, gift: 0, points: 0 }; const on = done(r) && r.status !== 'REFUNDED', pts = L(r.tenders).filter(t => t.type === 'loyalty'), paid = sum(pts.filter(t => +t.amount > 0).map(t => cents(t.amount))), used = sum(pts.filter(t => +t.amount > 0).map(t => Math.max(0, +t.pts || 0))) || +r.redeemPts || 0;
    return { balance: net(r, 'account'), gift: (on ? sum(L(r.lines).filter(l => l.category === 'giftcard' && !l.returned).map(full)) : 0) - net(r, 'gift'), points: (on ? Math.floor((worth(r) + 2) / 100) * earn : 0) - (paid ? used * Math.max(0, net(r, 'loyalty')) / paid : 0) + 1 }; }
  /* @customer @money — what each line really counts for on a customer now, in the unit of its kind: a line that was replaced by one for the whole sale, or stands before a brought-in number, counts for nothing */
  function counts(c) { const out = new Map(); HELD.forEach(k => { const all = L(c.moves).filter(m => m.k === k && !m.start), whole = new Set(all.filter(m => m.whole).map(m => m.whole)), s = M.startOf(c, k); all.forEach(m => { out.set(k + '|' + m.id, { k, id: m.id, order: m.order, n: (m.whole || !whole.has(m.of)) && M.counted(s, m) ? +m.n || 0 : 0 }); }); }); return out; }

  /* @order @customer @identity — does the order still belong to who it belonged to? Two registers may have found one person twice, by the same phone, and a name may become a customer; but not once the order is finished, for then it has given what it gives */
  function samePerson(a, b, finished, ctx) { const phone = a && a.phone && b && a.phone === b.phone; if (!a) return !b || !finished; if (!b) return a.id == null && !a.phone && !finished;
    if (a.id != null && b.id != null) return a.id === b.id || (!finished && !!phone && ctx.phoneOf(b) === a.phone); if (a.id != null) return !!phone && !finished;
    if (!finished) return !a.phone || !!phone; if (b.id == null) return (a.phone || '') === (b.phone || '') && (a.name || '') === (b.name || ''); const c = a.phone && ctx.customer(a); return !!c && c.id === b.id; }

  /* @order @permission @refund @price — what about this order needs a yes: `p` is the one on file (or null), `w` the one that would be */
  function order(p, w, ctx) {
    const need = new Set(), was = p || { tenders: [], lines: [], status: '' }; if (w.deleted) { if (!p || !p.deleted) need.add('deleted'); return need; } if (was.deleted) need.add('deleted');
    const keys = new Set(M.lineKeys(L(was.tenders))), list = L(w.tenders), names = M.lineKeys(list), fresh = list.filter((t, i) => !keys.has(names[i])), back = fresh.filter(t => +t.amount < 0 || t.refund);
    const credit = back.filter(t => t.credit && t.type === 'gift'), extra = sum(list.filter(t => !credit.includes(t)).map(t => cents(t.amount))) - (w.status === 'REFUNDED' ? 0 : worth(w));   // too much paid, kept for them as credit: the counter may do that, up to what is really over
    const undone = new Set(), undoes = t => { const o = t.undo && !undone.has(t.undo) && list.find(x => x.id === t.undo && !x.refund && x.type === t.type && cents(x.amount) === -cents(t.amount)); if (o) undone.add(t.undo); return !!o; };
    back.forEach(t => { if (!credit.includes(t) || -sum(credit.map(x => cents(x.amount))) > extra) need.add(undoes(t) || (w.voided && w.status === 'REFUNDED' && net(w) >= 0) ? 'fix' : 'refund'); });
    if (w.status === 'REFUNDED' && was.status !== 'REFUNDED') need.add(w.voided ? 'fix' : 'refund'); if (p && was.number != null && String(w.number) !== String(was.number)) need.add('fix'); if ((+w.turn || 0) > (+was.turn || 0) || (w.voided && !was.voided)) need.add('fix');
    if (p && !samePerson(was.customer, w.customer, done(was), ctx)) need.add('fix');
    const nth = l => { const seen = {}; return l.map((x, i) => { const k = x.id != null ? 'i' + x.id : 'n' + i; seen[k] = (seen[k] || 0) + 1; return k + '#' + seen[k]; }); }, wl = L(w.lines), now = new Map(nth(wl).map((k, i) => [k, wl[i]])), pl = L(was.lines), at = nth(pl);
    if (was.undetailed) { if (done(was) && goods(w) < goods(was)) need.add('price'); }
    else pl.forEach((l, i) => { const n = now.get(at[i]); if (l.returned) { if (!n || !n.returned) need.add('price'); return; } if (n && n.returned) need.add('refund'); else if (!n || (done(was) && String(n.category) !== String(l.category)) || cents(n.price) < cents(l.price) || (+n.qty || 0) < (+l.qty || 0) || (done(was) && l.taxRate != null && n.taxRate !== l.taxRate)) need.add('price'); });
    const off = cents(w.discount), had = cents(was.discount); if (off > had && off > Math.round(goods(w) * (+ctx.freePct || 0) / 100) && !(w.coupon && ctx.coupon(w.coupon, goods(w)) >= off)) need.add('discount');
    if (done(was) && (cents(w.tip) < cents(was.tip) || cents(w.roundUp) < cents(was.roundUp) || (was.taxRate != null && w.taxRate !== was.taxRate) || (was.taxInc != null && !!w.taxInc !== !!was.taxInc))) need.add('price');
    if (done(w) && w.status !== 'REFUNDED' && (!done(was) || was.status === 'REFUNDED' || worth(w) > worth(was)) && net(w) + 1 < worth(w)) need.add('price');
    const took = r => sum(L(r.sold).map(s => Math.round((+s.net || 0) + (+s.tax || 0)))), comes = worth(w) - cents(w.tip) - cents(w.roundUp), lost = Math.min(took(was), comes) - took(w); if (done(was) && w.status !== 'REFUNDED' && (lost > 2 || (lost > 0 && comes - took(w) > 2 && comes - took(was) <= 2))) need.add('price');   // the sale in the report shrinks below what the order comes to, also when it is done a cent at a time
    const charged = Math.max(0, net(w, 'account')) - Math.max(0, net(was, 'account'));
    if (charged > 0) { const c = ctx.customer(w.customer), ac = c && ctx.acct(c), m = c && fresh.some(t => L(c.moves).some(x => x.id === t.id)); if (!ac || ac.off || (ac.limit != null && cents(c.balance) + (m ? 0 : charged) > cents(ac.limit))) need.add('account'); }
    return need;
  }
  /* @order @customer @ar @credit — a payment from a house account, a gift card or points stands on a customer too, as a line with the payment's own id and amount; without it nobody owes it. True for cash and cards */
  function holds(t, w, ctx) { const k = OWN[t.type]; if (!(+t.amount > 0)) return true; if (t.refund || t.credit) return false; if (!k) return KNOWN.has(t.type); if (net(w, t.type) <= 0) return true;   // money that went back does not add any; and when all of a kind went back again, nothing is paid with it
    if (k === 'points' && !(+t.pts > 0 && (ctx.pointWorth == null || +t.amount <= t.pts * ctx.pointWorth + 0.011))) return false;   // points pay what the shop says they are worth
    if (ctx.usedOn(t.id, w.id)) return false; const c = ctx.customer(w.customer), whose = c && M.custKey(c);   // one payment is for one order, and stands on that order's customer
    return ctx.holders(t.id).some(m => m.k === k && m.who === whose && String(m.order) === String(w.number) && +m.n === (k === 'balance' ? cents(t.amount) : k === 'gift' ? -cents(t.amount) : -t.pts) && (k === 'balance' || M.heldOf(ctx.person(m.who) || {}, k) >= -0.5)); }   // and nobody pays with what is not on the card
  const KNOWN = new Set(['cash', 'card', 'deposit']), ACCOUNT = new Set(['cash', 'card', 'check']);
  /* @money @report @merge — the sale as written down when a register's list and the one on file differ: what is on file stays, the rest of the register's follows, and the last line makes the sums the register's. As long as its own, so both end with the same */
  function soldOnce(was, x) { if (x.length <= was.length) return was; const out = was.concat(x.slice(was.length)), off = k => sum(x.map(s => +s[k] || 0)) - sum(out.map(s => +s[k] || 0)), last = out[out.length - 1];
    return out.slice(0, -1).concat(Object.assign({}, last, { net: (+last.net || 0) + off('net'), tax: (+last.tax || 0) + off('tax') })); }
  /* @customer @permission @ar @credit — what about this customer needs a yes */
  function customer(p, w, ctx) {
    const need = new Set(), was = p || {}; if (w.deleted) { if (p && !p.deleted) need.add('deleted'); return need; } if (was.deleted) need.add('deleted');
    const at = new Map(L(was.moves).map(m => [m.id, m])), here = new Set(L(w.moves).map(m => m.id));
    HELD.forEach(k => { const base = c => M.heldOf(c, k) - M.movesOf(c, k), d = base(w) - base(was); if (Math.abs(d) > 1e-6 && (k === 'balance' ? d < 0 : d > 0)) need.add('data'); });
    if (L(was.moves).some(m => !here.has(m.id)) || L(w.moves).some(m => { const o = at.get(m.id); return (m.start && !o) || (o && (o.k !== m.k || !!o.start !== !!m.start || String(o.order) !== String(m.order) || (o.start && (+o.n !== +m.n || o.ts !== m.ts)))); })) need.add('data');
    const a0 = counts(was), a1 = counts(w), better = new Map();   // the lines that now count for more in the customer's favour, by what kind and which order
    new Set([...a0.keys(), ...a1.keys()]).forEach(key => { const o = a0.get(key), m = a1.get(key), k = (m || o).k, d = (m ? m.n : 0) - (o ? o.n : 0); if (k === 'balance' ? d < 0 : d > 0) { const n = k + '|' + (m || o).order; better.set(n, (better.get(n) || []).concat({ k, m: m || o, d })); } });
    better.forEach(list => { const k = list[0].k, n = String(list[0].m.order), rs = ctx.orders(n); const own = ctx.theirs(rs, w, k, n, p, list); if (!own.length) { need.add(k === 'balance' ? 'refund' : 'data'); return; } const total = ctx.total(n, k, rs, own, w), cap = sum(own.map(r => gives(r, ctx.earn)[k])); if ((k === 'balance' ? total < cap : total > cap)) need.add(k === 'balance' ? 'refund' : 'data'); });
    const paid = new Map(L(was.payments).map(x => [x.id, x])), still = new Set(L(w.payments).map(x => x.id)); if ([...paid.keys()].some(k => !still.has(k))) need.add('data');
    L(w.payments).forEach(x => { const o = paid.get(x.id); if (x.void && o && !o.void) need.add('refund'); if (!o && +x.amount < 0) need.add('refund'); if (!o && !ACCOUNT.has(x.type)) need.add('data'); });
    const a = json(was.acct || null), b = json(w.acct || null); if (a !== b && w.acct && !w.acct.off) need.add('account');
    return need;
  }

  /* @hub @permission @validate — sorts one push: what is kept, and what is not with the reason. shop = { device, team, need(action), freePct, earn, coupon(code, cents), yes(key) → {name} or null, ok(entry) }, or nothing on a hub that knows no people */
  return function guard(store, incoming, shop) {
    const refused = [], recNow = new Map((store.records || []).map(r => [r.id, r])), custNow = new Map((store.customers || []).map(c => [M.custKey(c), c]));
    const no = (key, x, what, words, bad) => refused.push({ key, number: x && x.number, name: x && (x.name || (x.customer && x.customer.name)) || undefined, what, words, damaged: bad || undefined, copy: x });
    const sound = (list, kind, id, put) => (list || []).forEach(x => { const why = damaged(x, kind); if (why) no(kind + ':' + (x && typeof x === 'object' && id(x) != null && typeof id(x) !== 'object' ? id(x) : '?'), x, 'damaged', why, true); else put(x); });
    let rs = [], cs = []; sound(incoming.records, 'r', x => x.id, x => rs.push(x)); sound(incoming.customers, 'c', M.custKey, x => cs.push(x));
    /* a computer that joined with numbers of its own: an order whose id is taken has the id it will be kept under, so it is judged beside its own earlier copy. And what one push says twice about one order or customer is joined before it is judged */
    const own = M.keepApart(store.records, rs, cs), once = (l, id, orders) => { const by = new Map(); l.forEach(x => { const k = id(x), o = by.get(k); by.set(k, o ? M.mergeArr([o], [x], id, orders)[0] : x); }); return [...by.values()]; }; rs = once(own.list, x => x.id, true); cs = once(own.people || [], M.custKey, false);
    rs = rs.filter(x => { const p = recNow.get(x.id); if (!p || p.deleted || x.deleted || !isOrder(p) || isOrder(x)) return true; no('r:' + x.id, x, 'damaged', 'it is only a piece of the order', true); return false; });
    const newC = new Map(), okC = new Map(), okR = new Map(), gone = new Set();   // customers as they would stand, and what was let through
    const newer = (x, y) => x === y ? x : Object.assign(x, { upd: Math.max(Date.now() * 1000, M.stampScale(y.upd)) + 1 });   // a copy that was put right here is the newest one, or the device would hold on to its own
    const rows = rs.map(y => { const p = recNow.get(y.id), same = p && (!p.ts || !y.ts || p.ts === y.ts || p.deleted || y.deleted); let x = y; x = keepLines(x, same && p, 'tenders', M.lineKeys); if (same && L(p.sold).length && Array.isArray(x.sold) && L(p.sold).some((s, i) => json(s) !== json(x.sold[i]))) x = Object.assign({}, x, { sold: soldOnce(L(p.sold), L(x.sold)) }); x = newer(keepLines(x, null, 'sold', l => l.map((s, i) => i)), y); return { x, p: same ? p : null, w: same ? M.mergeArr([p], [x], 'id', true)[0] : x }; });
    const crows = cs.map(y => { const k = M.custKey(y), p = custNow.get(k), x = newer(keepLines(keepLines(y, null, 'moves', byId), p, 'payments', byId, payOnly), y), w = p ? M.mergeArr([p], [x], M.custKey, false)[0] : x; newC.set(k, w); return { x, k, p, w }; });
    if (!shop || !shop.team) return { db: Object.assign({}, incoming, { records: rows.map(r => r.x), customers: crows.map(c => c.x) }), refused };
    if (shop.seeding || (!(store.customers || []).length && !(store.records || []).length))   // the first computer of a shop brings its customers and old orders along, a big shop in more than one part
      return { db: Object.assign({}, incoming, { records: rows.map(r => r.x), customers: crows.map(c => c.x) }), refused };
    /* one pass each: customers as they would stand while the orders are judged, then the customers beside the orders that were let through, then the orders once more beside the customers that were */
    let now = k => newC.get(k) || custNow.get(k), byNumber = null, lines = null, used = null; const given = new Map(), earn = shop.earn == null ? 100 : +shop.earn || 0;
    const yes = key => { if (!given.has(key)) given.set(key, shop.yes(key)); return given.get(key); }, said = new Map(), blocked = need => [...need].filter(a => shop.need(POLICY[a])), pass = (key, need) => { const ask = blocked(need); if (!ask.length) return []; if (!yes(key)) return ask; said.set(key, new Set([...(said.get(key) || []), ...ask])); return []; };
    const index = () => { if (lines) return lines;  lines = { id: new Map(), order: new Map() }; const put = (m, key, v) => { const l = m.get(key); if (l) l.push(v); else m.set(key, [v]); }; new Set([...custNow.keys(), ...newC.keys()]).forEach(k => { const c = now(k); if (!c || c.deleted) return; if (L(c.moves).length) { counts(c).forEach(m => { put(lines.id, String(m.id), Object.assign({ who: k }, m)); put(lines.order, m.k + '|' + m.order, Object.assign({ who: k }, m)); }); } }); return lines; };
    const ctx = { freePct: shop.freePct, coupon: shop.coupon || (() => 0), earn, orders: n => { if (!byNumber) { byNumber = new Map(); const all = new Map(recNow); okR.forEach((r, k) => all.set(k, r)); all.forEach(r => { if (r && r.number != null && !r.deleted) byNumber.set(String(r.number), (byNumber.get(String(r.number)) || []).concat(r)); }); } return byNumber.get(n) || []; },
      customer: who => { if (!who) return null; const c = now(M.custKey(who)); return c || (who.id == null && who.phone ? [...custNow.values()].find(x => x.phone === who.phone) : null) || null; },
      acct: c => { const k = M.custKey(c), p = custNow.get(k); return json((p || {}).acct || null) === json(c.acct || null) || !shop.need('account') || yes('c:' + k) ? c.acct : (p || {}).acct; },
      holders: id => index().id.get(String(id)) || [], person: k => now(k), pointWorth: shop.pointWorth,
      phoneOf: who => { const k = M.custKey(who), c = custNow.get(k) || newC.get(k); return c ? c.phone : who.phone; },
      /* is this payment on another order already, on file or in this push? */
      usedOn: (id, order) => { if (!used) { used = new Map(); const all = new Map(recNow); rows.forEach(r => { if (!r.ask || !r.ask.length) all.set(r.x.id, r.w); }); all.forEach((r, k) => { if (r && !r.deleted) L(r.tenders).forEach(t => { if (OWN[t.type] && +t.amount > 0) used.set(String(t.id), (used.get(String(t.id)) || new Set()).add(k)); }); }); } return [...(used.get(String(id)) || [])].some(k => k !== order); },
      /* which orders under this number may give them something: their own. Somebody else who paid on it, or had it before, may get back what is theirs and end with nothing over. And what an order gave before there were lines (its payments have no ids), or before the customers were brought in, is in the number already */
      owner: r => { const c = r.customer && ctx.customer(r.customer); return c ? M.custKey(c) : null; },
      theirs: (rs, w, k, n, p, list) => { const me = M.custKey(w), own = rs.filter(r => ctx.owner(r) === me); if (!own.length) { const s = sum((index().order.get(k + '|' + n) || []).filter(m => m.who === me).map(m => m.n)); return (k === 'balance' ? s >= 0 : s <= 0) ? rs : []; }
        const s = M.startOf(w, k), was = L(p && p.moves).filter(m => m.k === k && !m.start && String(m.order) === n); if (s && was.some(m => !M.counted(s, m))) return []; const paid = new Map(own.flatMap(r => L(r.tenders)).map(t => [String(t.id), t])), kept = x => { const t = paid.get(String(x.m.id)); return !!t && t.credit && k === 'gift' && t.type === 'gift' && x.m.n === -cents(t.amount); };   // too much paid, kept for them as credit, is new also on an old order
        if (own.length === 1 && (list.every(kept) || was.some(m => !paid.has(String(m.id)) && (k === 'balance' ? m.n < 0 : m.n > 0)))) return own;
        return own.filter(r => { const o = recNow.get(r.id); return !o || !done(o) || o.status === 'REFUNDED' || !(L(o.tenders).some(t => t.id == null && +t.amount > 0) || (s && sum(L(o.tenders).filter(t => (t.ts || 0) < s.ts).map(t => cents(t.amount))) + 1 >= worth(o))); }); },
      /* what everybody holds from it, but for those who have an order of their own under the same number. What others lost on it makes room only when it is a real payment on that order, once: a loss can be put on anybody */
      total: (n, k, rs, own, w) => { const me = M.custKey(w), others = new Set(rs.filter(r => !own.includes(r)).map(ctx.owner)), l = index().order.get(k + '|' + n) || [], mine = l.filter(m => m.who === me), seen = new Set(mine.map(m => String(m.id))), rest = new Map(); let all = sum(mine.map(m => m.n));
        const paid = new Map(own.flatMap(r => L(r.tenders)).filter(t => OWN[t.type] === k).map(t => [String(t.id), k === 'balance' ? cents(t.amount) : k === 'gift' ? -cents(t.amount) : +t.amount < 0 ? +t.pts || 0 : -t.pts]));
        l.forEach(m => { if (m.who === me || others.has(m.who)) return; const id = String(m.id); if (paid.get(id) === m.n && !seen.has(id)) { seen.add(id); all += m.n; } else rest.set(m.who, (rest.get(m.who) || 0) + m.n); }); rest.forEach(n => { all += k === 'balance' ? Math.min(0, n) : Math.max(0, n); }); return all; } };
    let recs = [], custs = []; const out = (key, x, ask) => no(key, x, ask[0], ask.map(a => ACT[a]).join(', and '));
    /* a register that had not heard of the last change sends its payment on the old copy: that must not put back the old name or take away a discount somebody said yes to. Its money goes on the copy on file */
    rows.forEach(r => { if (!r.p || r.p.deleted || r.x.deleted || !(+r.x._rev < +r.p._rev) || !blocked(order(r.p, r.w, ctx)).length || yes('r:' + r.x.id)) return; const w = M.joinRecord(r.p, r.x); if (blocked(order(r.p, w, ctx)).length) return; r.w = w; r.x = Object.assign({}, w, { upd: Math.max(Date.now() * 1000, M.stampScale(r.x.upd), M.stampScale(r.p.upd)) + 1 }); });
    rows.forEach(r => { r.ask = pass('r:' + r.x.id, order(r.p, r.w, ctx)); if (!r.ask.length) okR.set(r.x.id, r.w); });
    /* an order that is refused vouches for nothing, and a customer that is refused pays for nothing: so both are looked at again until nobody else falls out */
    crows.forEach(c => { c.ask = []; }); for (let again = true, times = 0; again; times++) { again = false; byNumber = null; lines = null; now = k => { const c = newC.get(k); return c && !gone.has(k) ? c : custNow.get(k); };
      crows.forEach(c => { if (c.ask.length) return; c.ask = pass('c:' + c.k, customer(c.p, c.w, ctx)); }); crows.forEach(c => { if (c.ask.length) gone.add(c.k); else okC.set(c.k, c.w); }); [...okC.keys()].forEach(k => { if (gone.has(k)) okC.delete(k); });
      now = k => okC.get(k) || custNow.get(k); lines = null; used = null;
      rows.forEach(r => { if (r.ask.length || r.w.deleted) return; const had = new Set(M.lineKeys(L(r.p && r.p.tenders))), l = L(r.w.tenders); if (M.lineKeys(l).some((k, i) => !had.has(k) && !holds(l[i], r.w, ctx))) r.ask = pass('r:' + r.x.id, new Set(['account'])); if (r.ask.length) { okR.delete(r.x.id); again = true; } });
      /* what a refused order did to its customer waits with it, the good and the bad: half of it would have the registers putting each other right for ever */
      const waits = new Set(rows.filter(r => r.ask.length).map(r => String(r.w.number))); crows.forEach(c => { if (c.ask.length || !waits.size) return; const at = new Map(L(c.p && c.p.moves).map(m => [m.id, json(m)])); if (!L(c.x.moves).some(m => waits.has(String(m.order)) && at.get(m.id) !== json(m))) return; c.ask = pass('c:' + c.k, new Set(['data'])); if (c.ask.length) again = true; });
      /* honest work hangs together in a few steps. A long chain made on purpose would keep every register waiting, so after some rounds all of it that is money of customers waits */
      if (again && times >= 8) { crows.forEach(c => { if (!c.ask.length && json(c.x.moves) !== json(c.p && c.p.moves)) c.ask = pass('c:' + c.k, new Set(['data'])); if (c.ask.length) okC.delete(c.k); }); rows.forEach(r => { if (r.ask.length || r.w.deleted) return; const had = new Set(M.lineKeys(L(r.p && r.p.tenders))), l = L(r.w.tenders); if (M.lineKeys(l).some((k, i) => !had.has(k) && OWN[l[i].type])) r.ask = pass('r:' + r.x.id, new Set(['account'])); }); again = false; } }
    crows.forEach(c => { if (!c.ask.length) { custs.push(c.x); return; } const with_ = rows.find(r => r.ask.length && L(c.x.moves).some(m => String(m.order) === String(r.x.number))); if (with_ && !customer(c.p, c.w, Object.assign({}, ctx, { orders: n => ctx.orders(n).concat(rows.filter(r => String(r.w.number) === n).map(r => r.w)) })).size) no('c:' + c.k, c.x, c.ask[0], 'it goes with order #' + with_.x.number); else out('c:' + c.k, c.x, c.ask); });
    rows.forEach(r => { if (!r.ask.length) { recs.push(r.x); return; }
      const who = r.w.customer && crows.find(c => c.ask.length && c.k === M.custKey(r.w.customer)), first = who && rows.find(q => q !== r && q.ask.length && blocked(order(q.p, q.w, ctx)).length && L(who.x.moves).some(m => String(m.order) === String(q.w.number)));   // sound by itself, but its customer waits for another order
      if (first && !blocked(order(r.p, r.w, Object.assign({}, ctx, { customer: x => x && newC.get(M.custKey(x)) || ctx.customer(x) }))).length) no('r:' + r.x.id, r.x, r.ask[0], 'it goes with order #' + first.x.number); else out('r:' + r.x.id, r.x, r.ask);
      /* money that came in is never turned away with the rest: the payments go on the copy on file */
      if (r.p && !r.p.deleted && !r.x.deleted) { const had = new Set(M.lineKeys(L(r.p.tenders))), l = L(r.x.tenders), keys = M.lineKeys(l), came = l.filter((t, i) => !had.has(keys[i]) && KNOWN.has(t.type) && !t.refund && !t.credit && +t.amount > 0); if (came.length) recs.push(Object.assign({}, r.p, { tenders: L(r.p.tenders).concat(came) })); } });
    if (shop.ok) said.forEach((what, key) => { if (refused.some(x => x.key === key)) return; const x = key[0] === 'r' ? rows.find(r => 'r:' + r.x.id === key) : crows.find(c => 'c:' + c.k === key); shop.ok({ key, number: x.x.number, name: x.x.name, what: [...what], by: yes(key).name }); });
    return { db: Object.assign({}, incoming, { records: recs, customers: custs }), refused };
  };
}
module.exports = { makeGuard, damaged };
