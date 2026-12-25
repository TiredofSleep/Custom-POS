/* @hub @permission @money @validate — THE GUARD AT THE HUB'S DOOR: judges what a device sends before it is kept, by what would really change on file */
/* The register already asks for a manager's PIN before a refund, a lower price or a debt taken down. But a register is a page on a tablet, and a tablet can be old, broken, lost or tampered with. So the hub looks
   at each order and customer as it WOULD stand after joining, beside what is on file now, and names what got worse for the shop:
     · money given back, an order voided, opened again or deleted, a lower price, an item taken off, a discount over what the shop lets a counter give;
     · a debt, a gift card or points changed by anything but a payment or a sale, a house account opened or raised, a charge to someone who has none.
   Each needs a yes: a PIN pass the hub itself gave an owner or manager (facts/hub/pingrant.js), sent beside that very order or customer. Without one it is not kept, the device is told which and why, and the copy is set
   aside in a file. A shop with no owner or manager with a PIN, and a hub that knows no people (node hub.js), asks for nobody's yes.
   Always, for everyone: a payment on file is never rewritten, and a record that is damaged (a price that is no number, a status nobody knows) is not kept.
   What it cannot see: whether cash said to be taken was really taken. */
'use strict';
const { checkInvariants } = require('./check-invariants.js');
const ACT = { refund: 'money given back', fix: 'an order voided or opened again', deleted: 'an order or customer deleted', price: 'a lower price or an item taken off', discount: 'a discount', account: 'a charge to a customer without an approved account, or a change to one', data: 'what a customer owes, or their gift card money or points, changed by hand' };
const POLICY = { refund: 'refund', fix: 'fix', price: 'price', discount: 'discount', account: 'account', data: 'data', deleted: 'data' };
/* @money — dollars as whole cents */
const cents = n => Math.round((+n || 0) * 100);
/* @customer @money — the numbers a customer may carry, and in which unit their lines are kept */
const HELD = ['balance', 'gift', 'points'];

/* @order — true when a record carries items, as an order does */
function hasItems(x) { return Array.isArray(x.lines) && x.lines.length > 0; }
/* @hub @validate — why a record cannot be kept at all, or '' when it is sound */
function damaged(x, kind) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return 'it is not a record';
  if (x.deleted) return x.id == null && !x.phone && !x.name ? 'a delete that names nothing' : '';
  if (kind === 'r') { if (x.id == null || typeof x.id === 'object') return 'it has no id'; if (x.status === undefined && !Array.isArray(x.tenders) && !hasItems(x)) return '';   // not an order: an auction lot is kept in the same place
    if (x.tenders != null && !Array.isArray(x.tenders)) return 'its payments are not a list'; const p = checkInvariants({ records: [x] }).problems[0]; if (p) return p.rule.replace(/-/g, ' ') + ': ' + p.detail;
    for (const k of ['discount', 'tip', 'roundUp', 'taxRate']) if (x[k] != null && !Number.isFinite(x[k])) return k + ' is not a number'; return ''; }
  for (const k of HELD) if (x[k] != null && !Number.isFinite(x[k])) return k + ' is not a number';
  for (const k of ['moves', 'payments']) { if (x[k] != null && !Array.isArray(x[k])) return k + ' is not a list'; for (const m of x[k] || []) if (m && !Number.isFinite(k === 'moves' ? m.n : m.amount)) return 'a line in ' + k + ' has no amount'; }
  return '';
}

/* @hub @permission @money — makes the guard out of the hub's own rules for joining two copies, so it judges exactly what would be kept */
function makeGuard(M) {
  /* @money @merge — the incoming copy with every line that is on file already put back as it is on file: a payment is added to, never rewritten */
  function keepLines(list, old, same) { const at = new Map(M.lineKeys(M.linesOf(old)).map((k, i) => [k, M.linesOf(old)[i]])); const l = M.linesOf(list), keys = M.lineKeys(l); let any = false; const out = l.map((t, i) => { const was = at.get(keys[i]); if (!was || same(t, was)) return t; any = true; return was; }); return any ? out : list; }
  const sum = list => list.reduce((s, x) => s + x, 0);
  /* @order @money — what the items on an order come to, in cents, before tax */
  const goods = r => sum(M.linesOf(r.lines).filter(l => !l.returned).map(l => Math.round(cents(l.price) * (+l.qty || 0))));
  const done = r => r.status === 'PAID' || r.status === 'CLOSED' || r.status === 'REFUNDED';

  /* @order @permission @refund @price — what about this order needs a yes: `p` is the one on file (or null), `w` the one that would be */
  function order(p, w, ctx) {
    const need = new Set(), was = p || { tenders: [], lines: [], status: '' }; if (w.deleted) { if (!p || !p.deleted) need.add('deleted'); return need; } if (was.deleted) return need;
    const keys = new Set(M.lineKeys(M.linesOf(was.tenders))), list = M.linesOf(w.tenders), fresh = list.filter((t, i) => !keys.has(M.lineKeys(list)[i])), back = fresh.filter(t => +t.amount < 0 || t.refund);
    const credit = back.filter(t => t.credit && t.type === 'gift'), extra = sum(list.filter(t => !credit.includes(t)).map(t => cents(t.amount))) - Math.max(0, goods(w) - cents(w.discount));   // too much paid, kept for them as credit: the counter may do that, up to what is really over
    back.forEach(t => { if (!credit.includes(t) || -sum(credit.map(x => cents(x.amount))) > extra) need.add(t.undo || w.voided ? 'fix' : 'refund'); });
    if (w.status === 'REFUNDED' && was.status !== 'REFUNDED') need.add(w.voided ? 'fix' : 'refund'); if ((+w.turn || 0) > (+was.turn || 0)) need.add('fix');
    const now = new Map(M.linesOf(w.lines).map((l, i) => [l.id != null ? 'i' + l.id : 'n' + i, l]));
    if (!was.undetailed) M.linesOf(was.lines).forEach((l, i) => { const n = now.get(l.id != null ? 'i' + l.id : 'n' + i); if (l.returned) { if (!n || !n.returned) need.add('price'); return; } if (n && n.returned) need.add('refund'); else if (!n || cents(n.price) < cents(l.price) || (+n.qty || 0) < (+l.qty || 0)) need.add('price'); });
    const off = cents(w.discount), had = cents(was.discount); if (off > had && off > Math.round(goods(w) * (+ctx.freePct || 0) / 100) && !(w.coupon && ctx.coupon(w.coupon, goods(w)) >= off)) need.add('discount');
    if (done(was) && (cents(w.tip) < cents(was.tip) || cents(w.roundUp) < cents(was.roundUp) || (was.taxRate != null && w.taxRate !== was.taxRate) || (was.taxInc != null && !!w.taxInc !== !!was.taxInc))) need.add('price');
    const charged = sum(fresh.filter(t => t.type === 'account' && +t.amount > 0).map(t => cents(t.amount)));
    if (charged) { const c = ctx.customer(w.customer), a = c && c.acct; if (!a || a.off || (a.limit != null && cents(c.balance) + (M.linesOf(c.moves).some(m => fresh.some(t => t.id === m.id)) ? 0 : charged) > cents(a.limit))) need.add('account'); }
    return need;
  }
  /* @customer @permission @ar @credit — what about this customer needs a yes */
  function customer(p, w, ctx) {
    const need = new Set(), was = p || {}; if (w.deleted) { if (p && !p.deleted) need.add('deleted'); return need; }
    const at = new Map(M.linesOf(was.moves).map(m => [m.id, m])), here = new Set(M.linesOf(w.moves).map(m => m.id));
    HELD.forEach(k => { const base = c => M.heldOf(c, k) - M.movesOf(c, k), d = base(w) - base(was); if (Math.abs(d) > 0.5 && (k === 'balance' ? d < 0 : d > 0)) need.add('data'); });
    M.linesOf(was.moves).forEach(m => { if (!here.has(m.id)) need.add('data'); });
    const sales = {};   // gift card money that came from a sale, by order
    M.linesOf(w.moves).forEach(m => { const o = at.get(m.id), d = (+m.n || 0) - (o ? +o.n || 0 : 0); if (o && o.k !== m.k) { need.add('data'); return; } if (m.start && !o) { need.add('data'); return; } if (!d) return;
      if (m.k === 'balance' && d < 0) need.add('refund'); if (m.k === 'gift' && d > 0) sales[m.order] = (sales[m.order] || 0) + d; if (m.k === 'points' && d > 0 && !ctx.order(m.order)) need.add('data'); });
    Object.keys(sales).forEach(n => { const r = ctx.order(n); const worth = !r ? 0 : sum(M.linesOf(r.lines).filter(l => l.category === 'giftcard' && done(r)).map(l => cents(l.price) * (+l.qty || 0))) - sum(M.linesOf(r.tenders).filter(t => t.type === 'gift' && +t.amount < 0).map(t => cents(t.amount))); if (sales[n] > worth) need.add('refund'); });
    const paid = new Map(M.linesOf(was.payments).map(x => [x.id, x])), still = new Set(M.linesOf(w.payments).map(x => x.id)); if ([...paid.keys()].some(k => !still.has(k))) need.add('data');
    M.linesOf(w.payments).forEach(x => { const o = paid.get(x.id); if (x.void && o && !o.void) need.add('refund'); if (!o && +x.amount < 0) need.add('refund'); });
    const a = JSON.stringify(was.acct || null), b = JSON.stringify(w.acct || null); if (a !== b && w.acct && !w.acct.off) need.add('account');
    return need;
  }

  /* @hub @permission @validate — sorts one push: what is kept, and what is not with the reason. shop = { device, team, need(action), freePct, coupon(code, cents), yes(key) → {name} or null, ok(entry) }, or nothing on a hub that knows no people */
  return function guard(store, incoming, shop) {
    const refused = [], recs = [], custs = [], recNow = new Map((store.records || []).map(r => [r.id, r])), custNow = new Map((store.customers || []).map(c => [M.custKey(c), c]));
    const no = (key, x, what, words, bad) => refused.push({ key, number: x && x.number, name: x && (x.name || (x.customer && x.customer.name)) || undefined, what, words, damaged: bad || undefined, copy: x });
    const sound = (list, kind, id, put) => (list || []).forEach(x => { const why = damaged(x, kind); if (why) no(kind + ':' + (x && typeof x === 'object' && id(x) != null && typeof id(x) !== 'object' ? id(x) : '?'), x, 'damaged', why, true); else put(x); });
    const rs = [], cs = []; sound(incoming.records, 'r', x => x.id, x => rs.push(x)); sound(incoming.customers, 'c', M.custKey, x => cs.push(x));
    const money = (a, b) => a.type === b.type && cents(a.amount) === cents(b.amount) && !!a.refund === !!b.refund;
    const newR = new Map(), newC = new Map();   // as they would stand
    const rows = rs.map(x => { const p = recNow.get(x.id), same = p && (!p.ts || !x.ts || p.ts === x.ts || p.deleted || x.deleted); if (same && Array.isArray(x.tenders)) { const t = keepLines(x.tenders, p.tenders, money); if (t !== x.tenders) x = Object.assign({}, x, { tenders: t }); } const w = same ? M.mergeArr([p], [x], 'id', true)[0] : x; newR.set(x.id, w); return { x, p: same ? p : null, w }; });
    const crows = cs.map(x => { const k = M.custKey(x), p = custNow.get(k); if (p && Array.isArray(x.payments)) { const t = keepLines(x.payments, p.payments, (a, b) => cents(a.amount) === cents(b.amount)); if (t !== x.payments) x = Object.assign({}, x, { payments: t }); } const w = p ? M.mergeArr([p], [x], M.custKey, false)[0] : x; newC.set(k, w); return { x, k, p, w }; });
    if (!shop || !shop.team) return { db: Object.assign({}, incoming, { records: rs.map((r, i) => rows[i].x), customers: crows.map(c => c.x) }), refused };
    const seeding = !(store.customers || []).length && !(store.records || []).length;   // the first computer of a shop brings its customers along
    const byNumber = new Map(); [...recNow.values(), ...newR.values()].forEach(r => { if (r && r.number != null) byNumber.set(String(r.number), r); });
    const ctx = { freePct: shop.freePct, coupon: shop.coupon || (() => 0), order: n => byNumber.get(String(n)), customer: who => { if (!who) return null; const k = M.custKey(who); if (okC.has(k)) return newC.get(k); return custNow.get(k) || [...custNow.values()].filter(c => c.phone && c.phone === who.phone)[0] || null; } };
    const okC = new Set();
    /* @hub @permission — lets one through, or not: nothing asked, or a good pass for this very record */
    const judge = (key, x, need) => { const ask = [...need].filter(a => shop.need(POLICY[a])); if (!ask.length) return true; const by = shop.yes(key); if (by) { if (shop.ok) shop.ok({ key, number: x.number, name: x.name, what: ask, by: by.name }); return true; } no(key, x, ask[0], ask.map(a => ACT[a]).join(', and ')); return false; };
    crows.forEach(c => { if (judge('c:' + c.k, c.x, seeding ? new Set() : customer(c.p, c.w, ctx))) { custs.push(c.x); okC.add(c.k); } });
    rows.forEach(r => { if (judge('r:' + r.x.id, r.x, seeding ? new Set() : order(r.p, r.w, ctx))) recs.push(r.x); });
    return { db: Object.assign({}, incoming, { records: recs, customers: custs }), refused };
  };
}
module.exports = { makeGuard, damaged };
