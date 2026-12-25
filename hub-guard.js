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
/* @hub @validate — why a record cannot be kept at all, or '' when it is sound */
function damaged(x, kind) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return 'it is not a record';
  if (x.deleted) return x.id == null && !x.phone && !x.name ? 'a delete that names nothing' : '';
  if (kind === 'r') { if (x.id == null || typeof x.id === 'object') return 'it has no id'; if (x.status === undefined && !Array.isArray(x.tenders) && !hasItems(x)) return '';   // not an order: an auction lot is kept in the same place
    if (x.number != null && (typeof x.number === 'object' || /[<>]/.test(x.number))) return 'its number is no number';
    for (const k of ['tenders', 'sold']) if (x[k] != null && !Array.isArray(x[k])) return (k === 'sold' ? 'its sale' : 'its payments') + ' is not a list'; const p = checkInvariants({ records: [x] }).problems[0]; if (p) return p.rule.replace(/-/g, ' ') + ': ' + p.detail;
    for (const s of x.sold || []) if (s && typeof s === 'object' && !(Number.isFinite(s.net) && Number.isFinite(s.tax) && Number.isFinite(s.ts))) return 'its sale has a line without an amount';
    for (const k of ['discount', 'tip', 'roundUp', 'taxRate']) if (x[k] != null && !(Number.isFinite(x[k]) && x[k] >= 0)) return k + ' is not a number, or is below zero';
    for (const l of x.lines || []) { if (!l || typeof l !== 'object') continue; if (l.taxRate != null && !(Number.isFinite(l.taxRate) && l.taxRate >= 0)) return 'the tax rate on an item is not a number, or is below zero'; if (l.path != null && !Array.isArray(l.path)) return 'the way an item goes through the shop is not a list'; } return ''; }
  for (const k of HELD) if (x[k] != null && !Number.isFinite(x[k])) return k + ' is not a number';
  for (const k of ['moves', 'payments']) { if (x[k] != null && !Array.isArray(x[k])) return k + ' is not a list'; for (const m of x[k] || []) if (m && !Number.isFinite(k === 'moves' ? m.n : m.amount)) return 'a line in ' + k + ' has no amount'; }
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

  /* @order @permission @refund @price — what about this order needs a yes: `p` is the one on file (or null), `w` the one that would be */
  function order(p, w, ctx) {
    const need = new Set(), was = p || { tenders: [], lines: [], status: '' }; if (w.deleted) { if (!p || !p.deleted) need.add('deleted'); return need; } if (was.deleted) need.add('deleted');
    const keys = new Set(M.lineKeys(L(was.tenders))), list = L(w.tenders), names = M.lineKeys(list), fresh = list.filter((t, i) => !keys.has(names[i])), back = fresh.filter(t => +t.amount < 0 || t.refund);
    const credit = back.filter(t => t.credit && t.type === 'gift'), extra = sum(list.filter(t => !credit.includes(t)).map(t => cents(t.amount))) - (w.status === 'REFUNDED' ? 0 : worth(w));   // too much paid, kept for them as credit: the counter may do that, up to what is really over
    const undone = new Set(), undoes = t => { const o = t.undo && !undone.has(t.undo) && list.find(x => x.id === t.undo && !x.refund && x.type === t.type && cents(x.amount) === -cents(t.amount)); if (o) undone.add(t.undo); return !!o; };
    back.forEach(t => { if (!credit.includes(t) || -sum(credit.map(x => cents(x.amount))) > extra) need.add(undoes(t) || (w.voided && w.status === 'REFUNDED' && net(w) >= 0) ? 'fix' : 'refund'); });
    if (w.status === 'REFUNDED' && was.status !== 'REFUNDED') need.add(w.voided ? 'fix' : 'refund'); if ((+w.turn || 0) > (+was.turn || 0) || (w.voided && !was.voided)) need.add('fix');
    const a = was.customer, b = w.customer; if (p && a && (a.id != null && b && b.id != null ? a.id !== b.id && a.phone !== b.phone : a.phone && (!b || a.phone !== b.phone))) need.add('fix');
    const nth = l => { const seen = {}; return l.map((x, i) => { const k = x.id != null ? 'i' + x.id : 'n' + i; seen[k] = (seen[k] || 0) + 1; return k + '#' + seen[k]; }); }, wl = L(w.lines), now = new Map(nth(wl).map((k, i) => [k, wl[i]])), pl = L(was.lines), at = nth(pl);
    if (was.undetailed) { if (done(was) && goods(w) < goods(was)) need.add('price'); }
    else pl.forEach((l, i) => { const n = now.get(at[i]); if (l.returned) { if (!n || !n.returned) need.add('price'); return; } if (n && n.returned) need.add('refund'); else if (!n || (done(was) && String(n.category) !== String(l.category)) || cents(n.price) < cents(l.price) || (+n.qty || 0) < (+l.qty || 0) || (done(was) && l.taxRate != null && n.taxRate !== l.taxRate)) need.add('price'); });
    const off = cents(w.discount), had = cents(was.discount); if (off > had && off > Math.round(goods(w) * (+ctx.freePct || 0) / 100) && !(w.coupon && ctx.coupon(w.coupon, goods(w)) >= off)) need.add('discount');
    if (done(was) && (cents(w.tip) < cents(was.tip) || cents(w.roundUp) < cents(was.roundUp) || (was.taxRate != null && w.taxRate !== was.taxRate) || (was.taxInc != null && !!w.taxInc !== !!was.taxInc))) need.add('price');
    if (done(w) && w.status !== 'REFUNDED' && (!done(was) || was.status === 'REFUNDED' || worth(w) > worth(was)) && net(w) + 1 < worth(w)) need.add('price');
    const charged = Math.max(0, net(w, 'account')) - Math.max(0, net(was, 'account'));
    if (charged > 0) { const c = ctx.customer(w.customer), ac = c && ctx.acct(c), m = c && fresh.some(t => L(c.moves).some(x => x.id === t.id)); if (!ac || ac.off || (ac.limit != null && cents(c.balance) + (m ? 0 : charged) > cents(ac.limit))) need.add('account'); }
    return need;
  }
  /* @order @customer @ar @credit — a payment from a house account, a gift card or points stands on a customer too, as a line with the payment's own id and amount; without it nobody owes it. True for any other payment */
  function holds(t, ctx) { const k = OWN[t.type]; if (t.refund || !(+t.amount > 0)) return true; if (!k) return KNOWN.has(t.type);
    if (k === 'points' && !(+t.pts > 0 && (ctx.pointWorth == null || +t.amount <= t.pts * ctx.pointWorth + 0.011))) return false;   // points pay what the shop says they are worth
    return ctx.holders(t.id).some(m => m.k === k && +m.n === (k === 'balance' ? cents(t.amount) : k === 'gift' ? -cents(t.amount) : -t.pts) && (k === 'balance' || M.heldOf(ctx.person(m.who) || {}, k) >= -0.5)); }   // and nobody pays with what is not on the card
  const KNOWN = new Set(['cash', 'card', 'deposit']);
  /* @money @report @merge — the sale as written down when a register's list and the one on file differ: what is on file stays, the rest of the register's follows, and the last line makes the sums the register's. As long as its own, so both end with the same */
  function soldOnce(was, x) { if (x.length <= was.length) return was; const out = was.concat(x.slice(was.length)), off = k => sum(x.map(s => +s[k] || 0)) - sum(out.map(s => +s[k] || 0)), last = out[out.length - 1];
    return out.slice(0, -1).concat(Object.assign({}, last, { net: (+last.net || 0) + off('net'), tax: (+last.tax || 0) + off('tax') })); }
  /* @customer @permission @ar @credit — what about this customer needs a yes */
  function customer(p, w, ctx) {
    const need = new Set(), was = p || {}; if (w.deleted) { if (p && !p.deleted) need.add('deleted'); return need; } if (was.deleted) need.add('deleted');
    const at = new Map(L(was.moves).map(m => [m.id, m])), here = new Set(L(w.moves).map(m => m.id));
    HELD.forEach(k => { const base = c => M.heldOf(c, k) - M.movesOf(c, k), d = base(w) - base(was); if (Math.abs(d) > 0.5 && (k === 'balance' ? d < 0 : d > 0)) need.add('data'); });
    if (L(was.moves).some(m => !here.has(m.id)) || L(w.moves).some(m => { const o = at.get(m.id); return (m.start && !o) || (o && (o.k !== m.k || !!o.start !== !!m.start || String(o.order) !== String(m.order))); })) need.add('data');
    const a0 = counts(was), a1 = counts(w), better = new Map();   // the lines that now count for more in the customer's favour, by what kind and which order
    new Set([...a0.keys(), ...a1.keys()]).forEach(key => { const o = a0.get(key), m = a1.get(key), k = (m || o).k, d = (m ? m.n : 0) - (o ? o.n : 0); if (k === 'balance' ? d < 0 : d > 0) { const n = k + '|' + (m || o).order; better.set(n, (better.get(n) || []).concat({ k, m: m || o, d })); } });
    better.forEach(list => { const k = list[0].k, n = String(list[0].m.order), rs = ctx.orders(n); if (list.every(x => ctx.goesBack(rs, x, w))) return; const total = ctx.total(n, k, p, w), cap = rs.length ? sum(rs.map(r => gives(r, ctx.earn)[k])) : null; if (cap == null || (k === 'balance' ? total < cap : total > cap)) need.add(k === 'balance' ? 'refund' : 'data'); });
    const paid = new Map(L(was.payments).map(x => [x.id, x])), still = new Set(L(w.payments).map(x => x.id)); if ([...paid.keys()].some(k => !still.has(k))) need.add('data');
    L(w.payments).forEach(x => { const o = paid.get(x.id); if (x.void && o && !o.void) need.add('refund'); if (!o && +x.amount < 0) need.add('refund'); });
    const a = json(was.acct || null), b = json(w.acct || null); if (a !== b && w.acct && !w.acct.off) need.add('account');
    return need;
  }

  /* @hub @permission @validate — sorts one push: what is kept, and what is not with the reason. shop = { device, team, need(action), freePct, earn, coupon(code, cents), yes(key) → {name} or null, ok(entry) }, or nothing on a hub that knows no people */
  return function guard(store, incoming, shop) {
    const refused = [], recNow = new Map((store.records || []).map(r => [r.id, r])), custNow = new Map((store.customers || []).map(c => [M.custKey(c), c]));
    const no = (key, x, what, words, bad) => refused.push({ key, number: x && x.number, name: x && (x.name || (x.customer && x.customer.name)) || undefined, what, words, damaged: bad || undefined, copy: x });
    const sound = (list, kind, id, put) => (list || []).forEach(x => { const why = damaged(x, kind); if (why) no(kind + ':' + (x && typeof x === 'object' && id(x) != null && typeof id(x) !== 'object' ? id(x) : '?'), x, 'damaged', why, true); else put(x); });
    const rs = [], cs = []; sound(incoming.records, 'r', x => x.id, x => rs.push(x)); sound(incoming.customers, 'c', M.custKey, x => cs.push(x));
    const newC = new Map(), okC = new Map(), okR = new Map();   // customers as they would stand, and what was let through
    const newer = (x, y) => x === y ? x : Object.assign(x, { upd: Math.max(Date.now() * 1000, M.stampScale(y.upd)) + 1 });   // a copy that was put right here is the newest one, or the device would hold on to its own
    const rows = rs.map(y => { const p = recNow.get(y.id), same = p && (!p.ts || !y.ts || p.ts === y.ts || p.deleted || y.deleted); let x = y; x = keepLines(x, same && p, 'tenders', M.lineKeys); if (same && L(p.sold).length && Array.isArray(x.sold) && L(p.sold).some((s, i) => json(s) !== json(x.sold[i]))) x = Object.assign({}, x, { sold: soldOnce(L(p.sold), L(x.sold)) }); x = newer(keepLines(x, null, 'sold', l => l.map((s, i) => i)), y); return { x, p: same ? p : null, w: same ? M.mergeArr([p], [x], 'id', true)[0] : x }; });
    const crows = cs.map(y => { const k = M.custKey(y), p = custNow.get(k), x = newer(keepLines(keepLines(y, null, 'moves', byId), p, 'payments', byId, payOnly), y), w = p ? M.mergeArr([p], [x], M.custKey, false)[0] : x; newC.set(k, w); return { x, k, p, w }; });
    if (!shop || !shop.team) return { db: Object.assign({}, incoming, { records: rows.map(r => r.x), customers: crows.map(c => c.x) }), refused };
    if (shop.seeding || (!(store.customers || []).length && !(store.records || []).length))   // the first computer of a shop brings its customers and old orders along, a big shop in more than one part
      return { db: Object.assign({}, incoming, { records: rows.map(r => r.x), customers: crows.map(c => c.x) }), refused };
    /* one pass each: customers as they would stand while the orders are judged, then the customers beside the orders that were let through, then the orders once more beside the customers that were */
    let now = k => newC.get(k) || custNow.get(k), byNumber = null, lines = null; const given = new Map(), earn = shop.earn == null ? 100 : +shop.earn || 0;
    const yes = key => { if (!given.has(key)) given.set(key, shop.yes(key)); return given.get(key); }, said = new Map(), blocked = need => [...need].filter(a => shop.need(POLICY[a])), pass = (key, need) => { const ask = blocked(need); if (!ask.length) return []; if (!yes(key)) return ask; said.set(key, new Set([...(said.get(key) || []), ...ask])); return []; };
    const index = () => { if (lines) return lines; lines = { id: new Map(), order: new Map() }; const put = (m, key, v) => { const l = m.get(key); if (l) l.push(v); else m.set(key, [v]); }; new Set([...custNow.keys(), ...newC.keys()]).forEach(k => { const c = now(k); if (!c || c.deleted) return; if (L(c.moves).length) { counts(c).forEach(m => { put(lines.id, String(m.id), Object.assign({ who: k }, m)); put(lines.order, m.k + '|' + m.order, Object.assign({ who: k }, m)); }); } }); return lines; };
    const ctx = { freePct: shop.freePct, coupon: shop.coupon || (() => 0), earn, orders: n => { if (!byNumber) { byNumber = new Map(); const all = new Map(recNow); okR.forEach((r, k) => all.set(k, r)); all.forEach(r => { if (r && r.number != null && !r.deleted) byNumber.set(String(r.number), (byNumber.get(String(r.number)) || []).concat(r)); }); } return byNumber.get(n) || []; },
      customer: who => { if (!who) return null; const c = now(M.custKey(who)); return c || (who.id == null && who.phone ? [...custNow.values()].find(x => x.phone === who.phone) : null) || null; },
      acct: c => { const k = M.custKey(c), p = custNow.get(k); return json((p || {}).acct || null) === json(c.acct || null) || !shop.need('account') || yes('c:' + k) ? c.acct : (p || {}).acct; },
      holders: id => index().id.get(String(id)) || [], person: k => now(k), pointWorth: shop.pointWorth,
      /* a refund or a credit on the order itself, with the same id and amount, on this one customer only */
      goesBack: (rs, x, w) => { const m = x.m, only = (index().id.get(String(m.id)) || []).every(h => h.who === M.custKey(w)); return only && x.d === m.n && rs.some(r => L(r.tenders).some(t => t.id === m.id && OWN[t.type] === m.k && +t.amount < 0 && m.n === (m.k === 'balance' ? cents(t.amount) : m.k === 'gift' ? -cents(t.amount) : -t.pts))); },
      total: (n, k) => sum((index().order.get(k + '|' + n) || []).map(m => m.n)) };
    let recs = [], custs = []; const out = (key, x, ask) => no(key, x, ask[0], ask.map(a => ACT[a]).join(', and '));
    /* a register that had not heard of the last change sends its payment on the old copy: that must not put back the old name or take away a discount somebody said yes to. Its money goes on the copy on file */
    rows.forEach(r => { if (!r.p || r.p.deleted || r.x.deleted || !(+r.x._rev < +r.p._rev) || !blocked(order(r.p, r.w, ctx)).length || yes('r:' + r.x.id)) return; const w = M.joinRecord(r.p, r.x); if (blocked(order(r.p, w, ctx)).length) return; r.w = w; r.x = Object.assign({}, w, { upd: Math.max(Date.now() * 1000, M.stampScale(r.x.upd), M.stampScale(r.p.upd)) + 1 }); });
    rows.forEach(r => { r.ask = pass('r:' + r.x.id, order(r.p, r.w, ctx)); if (!r.ask.length) okR.set(r.x.id, r.w); });
    crows.forEach(c => { c.ask = pass('c:' + c.k, customer(c.p, c.w, ctx)); if (!c.ask.length) { custs.push(c.x); okC.set(c.k, c.w); } else out('c:' + c.k, c.x, c.ask); });
    now = k => okC.get(k) || custNow.get(k); lines = null;
    rows.forEach(r => { if (!r.ask.length && !r.w.deleted) { const had = new Set(M.lineKeys(L(r.p && r.p.tenders))), l = L(r.w.tenders); if (M.lineKeys(l).some((k, i) => !had.has(k) && !holds(l[i], ctx))) r.ask = pass('r:' + r.x.id, new Set(['account'])); }
      if (!r.ask.length) { recs.push(r.x); return; } out('r:' + r.x.id, r.x, r.ask);
      /* money that came in is never turned away with the rest: the payments go on the copy on file */
      if (r.p && !r.p.deleted && !r.x.deleted) { const had = new Set(M.lineKeys(L(r.p.tenders))), l = L(r.x.tenders), keys = M.lineKeys(l), came = l.filter((t, i) => !had.has(keys[i]) && !OWN[t.type] && !t.refund && +t.amount > 0); if (came.length) recs.push(Object.assign({}, r.p, { tenders: L(r.p.tenders).concat(came) })); } });
    if (shop.ok) said.forEach((what, key) => { const x = key[0] === 'r' ? rows.find(r => 'r:' + r.x.id === key) : crows.find(c => 'c:' + c.k === key); shop.ok({ key, number: x.x.number, name: x.x.name, what: [...what], by: yes(key).name }); });
    return { db: Object.assign({}, incoming, { records: recs, customers: custs }), refused };
  };
}
module.exports = { makeGuard, damaged };
