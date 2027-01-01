'use strict';
/* @facts @proof @money @tax — MORE TAXES THAN THE SALES TAX (facts/modules/checks.js, menu.js): a drinks tax on the drinks only, kept with the line as it was rung, through discounts, seats, returns and moved
   dishes; and the look at an ID. The sums are worked out by hand, and once more by a second way in many made-up checks.   node facts/test/taxes.test.js */
const H = require('./harness'), C = require('../modules/checks'), M = require('../modules/menu'), ev = require('../core/event'), registry = require('../core/registry'); require('../modules/staff');
let c = 0;
/* @proof — facts one after the other, each well formed */
function facts(list) { return list.map(function (f) { const d = registry.typeDef(f[0]), bad = d.validate(f[1]); if (bad) throw new Error(f[0] + ': ' + bad); return ev.makeEvent({ type: f[0], aggregate: d.aggregate, key: String(f[1].id || 'x'), payload: f[1], hlc: { t: 1000 + (++c), c: 0, id: 'a' }, station: 'a', actor: f[2] || 'sam', at: 1000 + c }); }); }
const bad = function (type, p) { return registry.typeDef(type).validate(p); }, MIX = { name: 'Mixed drink tax', ppm: 100000 }, LIQ = { name: 'Liquor tax', ppm: 40000 }, CITY = { name: 'City food tax', ppm: 20000 };
const open = function (id, more) { return ['check.open', Object.assign({ id: id, by: 'sam', no: 'A1', taxPpm: 95000, set: { kind: 'dinein', table: '4', guests: 2 } }, more)]; }, ring = function (id, line, cents, qty, more) { return ['check.item', Object.assign({ id: id, by: 'sam', line: line, item: 'i-' + line, name: line, cents: cents, qty: qty, station: '' }, more)]; }, one = function (l, id) { return C.fold(facts(l)).byId.get(id || 'c'); };
const BOTH = [open('c'), ring('c', 'burger', 1000, 1, { seat: 1 }), ring('c', 'marg', 900, 2, { seat: 2, levies: [MIX, LIQ] })], words = function (l) { return l.map(function (x) { return x.name + ' ' + x.cents + ' on ' + x.on; }); };
H.section('restaurant · taxes of their own on some things');

H.test('the drinks tax is on the drinks, beside the sales tax on everything', function () {
  const s = one(BOTH).sums; H.deepEq([s.goods, s.salesTax, s.tax, s.total], [2800, 266, 518, 3318]); H.deepEq(words(s.levies), ['Liquor tax 72 on 1800', 'Mixed drink tax 180 on 1800']);
  const plain = one([open('c'), ring('c', 'burger', 1000, 1), ring('c', 'marg', 900, 2)]).sums; H.deepEq([plain.tax, plain.total, plain.levies.length], [266, 3066, 0], 'control: without them it is as it always was');
  const free = one([open('c'), ring('c', 'marg', 900, 2, { taxed: false, levies: [MIX] })]).sums; H.deepEq([free.salesTax, free.tax], [0, 180], 'and alone, where no sales tax is charged');
});
H.test('a discount takes its part of the tax along, and what is given away or taken off has none', function () {
  const s = one(BOTH.concat([['check.deal', { id: 'c', ppm: 100000, reason: 'x' }, 'mgr']])).sums; H.deepEq([s.goods, s.salesTax, s.tax, s.total], [2520, 239, 466, 2986]); H.deepEq(words(s.levies), ['Liquor tax 65 on 1620', 'Mixed drink tax 162 on 1620']);
  const off = one(BOTH.concat([['check.comp', { id: 'c', line: 'marg', reason: 'x' }, 'mgr']])).sums; H.deepEq([off.tax, off.total, off.levies.length], [95, 1095, 0]); H.eq(one(BOTH.concat([['check.drop', { id: 'c', by: 'sam', line: 'marg' }]])).sums.total, 1095);
});
H.test('by seat: who had the drinks pays their tax', function () { const b = C.bySeat(one(BOTH)); H.deepEq(b.map(function (x) { return x.total; }), [1095, 2223]); });
H.test('one brought back takes its tax with it, each by name', function () {
  const l = BOTH.concat([['check.send', { id: 'c', by: 'sam', lines: ['burger', 'marg'] }], ['check.pay', { id: 'c', by: 'sam', pay: 'p', how: 'cash', cents: 3318, tip: 0 }], ['check.return', { id: 'c', ret: 'r1', lines: [{ line: 'marg', n: 1, shelf: true }], had: 0, reason: 'x' }, 'mgr']]), r = one(l).sums.returns[0]; H.deepEq([r.goods, r.tax], [900, 211]); H.deepEq(words(r.levies), ['Liquor tax 36 on 900', 'Mixed drink tax 90 on 900']);
});
H.test('moved to another check, the drink keeps its tax', function () { const v = C.fold(facts(BOTH.concat([open('d'), ['check.move', { id: 'c', by: 'sam', to: 'd', lines: ['marg'] }]]))); H.deepEq(['c', 'd'].map(function (k) { return v.byId.get(k).sums.total; }), [1095, 1800 + 171 + 252]); });
H.test('a gratuity is not a drink: the drinks tax is not charged on it', function () { const s = one([open('c', { set: { kind: 'dinein', table: '4', guests: 8 }, party: { steps: [{ guests: 6, ppm: 200000 }], taxed: true } })].concat(BOTH.slice(1))).sums; H.deepEq([s.grat, s.salesTax, words(s.levies)[1]], [560, 319, 'Mixed drink tax 180 on 1800']); });
H.test('many made-up checks: the seats add up, all of it brought back is all of it, and a second way of counting agrees', function () {
  let seed = 7; const dice = function (n) { seed = (seed * 48271) % (2 ** 31 - 1); return seed % n; }, round = function (num, den) { return Number((2n * num + den) / (2n * den)); };
  for (let k = 0; k < 400; k++) {
    const l = [open('c')], n = 1 + dice(7); for (let i = 0; i < n; i++) { const v = [MIX, LIQ, CITY].filter(function () { return dice(2); }), m = { taxed: dice(4) > 0 }; if (v.length) m.levies = v; if (dice(3)) m.seat = 1 + dice(4); l.push(ring('c', 'l' + i, dice(3000), 1 + dice(4), m)); } if (dice(2)) l.push(['check.deal', Object.assign({ id: 'c', reason: 'x' }, dice(2) ? { ppm: 1 + dice(900000) } : { cents: 1 + dice(4000) }), 'mgr']);
    const ch = one(l), s = ch.sums, net = C.nets(ch); let tax = round(BigInt(ch.lines.reduce(function (t, x) { return t + (x.taxed ? net.get(x.line) : 0); }, 0)) * 95000n, 1000000n); for (const v of [MIX, LIQ, CITY]) tax += round(BigInt(ch.lines.reduce(function (t, x) { return t + ((x.levies || []).some(function (y) { return y.name === v.name; }) ? net.get(x.line) : 0); }, 0)) * BigInt(v.ppm), 1000000n);
    H.eq(s.tax, tax, 'check ' + k); H.eq(s.total, s.goods + tax); const seats = C.bySeat(ch); if (seats.length) H.eq(seats.reduce(function (t, x) { return t + x.total; }, 0), s.total, 'seats of ' + k);
    const all = l.concat([['check.send', { id: 'c', by: 'sam', lines: ch.lines.map(function (x) { return x.line; }) }], ['check.pay', { id: 'c', by: 'sam', pay: 'p', how: 'cash', cents: s.total, tip: 0 }]]), back = []; ch.lines.forEach(function (x, i) { back.push(['check.return', { id: 'c', ret: 'r' + i, lines: [{ line: x.line, n: x.qty, shelf: false }], had: ch.lines.slice(0, i).reduce(function (t, y) { return t + y.qty; }, 0), reason: 'x' }, 'mgr']); }); if (!s.total) continue;
    const q = one(all.concat(back)).sums; H.eq(q.returns.reduce(function (t, r) { return t + r.goods + r.tax; }, 0), s.total, 'all back of ' + k); const by = function (list) { const m = {}; list.forEach(function (v) { m[v.name] = (m[v.name] || 0) + v.cents; }); return Object.keys(m).filter(function (w) { return m[w]; }).sort().map(function (w) { return w + m[w]; }).join(); }; H.eq(by([].concat.apply([], q.returns.map(function (r) { return r.levies; }))), by(s.levies), 'each tax of ' + k);
  }
});
H.test('the menu says which parts have which taxes; a rate of later is for later', function () {
  const put = function (l) { return M.fold(facts(l)); }, base = [['menu.set', { item: 'm', set: { name: 'Marg', cents: 900, category: 'Cocktails', age: 21 } }, 'own'], ['menu.set', { item: 'b', set: { name: 'Burger', cents: 900, category: 'Food' } }, 'own'], ['menu.tax', { tax: 't1', set: { name: 'Mixed drink tax', ppm: 100000, categories: ['Cocktails'] } }, 'own']], v = put(base); H.deepEq([M.levies(v, v.byId.get('m')), M.levies(v, v.byId.get('b'))], [[MIX], []]); H.eq(v.byId.get('m').age, 21);
  const w = put(base.concat([['menu.tax', { tax: 't1', set: { ppm: 120000 } }, 'own']])); H.eq(M.levies(w, w.byId.get('m'))[0].ppm, 120000); H.eq(M.levies(put(base.concat([['menu.tax', { tax: 't1', set: { gone: true } }, 'own']])), v.byId.get('m')).length, 0); H.eq(one(BOTH).sums.levies[1].ppm, 100000, 'the check keeps the rate it was rung with');
});
H.test('somebody looked at the ID: who, and for what age', function () { const a = one(BOTH.concat([['check.age', { id: 'c', by: 'sam', age: 21 }]])).aged; H.deepEq([a.by, a.age], ['sam', 21]); H.eq(one(BOTH).aged, null, 'control: nobody did'); });
H.test('what is not well formed is refused', function () {
  const I = function (levies) { return bad('check.item', ring('c', 'x', 1, 1, { levies: levies })[1]); }, T = function (s) { return bad('menu.tax', { tax: 't', set: s }); };
  [I('x'), I([]), I([{ name: 'A' }]), I([{ name: 'A', ppm: 0 }]), I([{ name: 'A', ppm: 500001 }]), I([{ name: '', ppm: 1 }]), I([MIX, MIX]), I([Object.assign({ x: 1 }, MIX)]), I([1, 2, 3, 4, 5, 6, 7].map(function (n) { return { name: 'n' + n, ppm: 1 }; })), T({ ppm: 0 }), T({ ppm: 600000 }), T({ name: '' }), T({ categories: 'x' }), T({}), bad('menu.set', { item: 'i', set: { age: 20.5 } }), bad('menu.set', { item: 'i', set: { age: -1 } }), bad('check.age', { id: 'c', by: 'sam' }), bad('check.age', { id: 'c', by: 'sam', age: 21, born: '2000-01-01' })].forEach(function (w, i) { H.ok(w, 'refused: ' + i); });
  [I([MIX]), I(undefined), T({ name: 'A', ppm: 1, categories: ['a'] }), bad('menu.set', { item: 'i', set: { age: 0 } }), bad('check.age', { id: 'c', by: 'sam', age: 18 })].forEach(function (w, i) { H.eq(w, null, 'control: ' + i); });
});
H.done();
