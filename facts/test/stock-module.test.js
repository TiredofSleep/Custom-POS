'use strict';
/* @facts @proof @inventory @catalog @money — THE KITCHEN'S STOCK (facts/modules/stock.js) beside real checks (checks.js): the rules over real HTTP against facts/server.js, then the
   sums alone. Each rule has its own negative control beside it. Amounts here are thousandths,
   for short: the sums do not care about the scale.   node facts/test/stock-module.test.js */
const H = require('./harness');
const fs = require('fs'), os = require('os'), path = require('path');
const { makeStation } = require('../core/station');
const { httpHub } = require('../sync/http');
const { startHubServer } = require('../server');
const S = require('../modules/staff'), C = require('../modules/checks'), K = require('../modules/stock');

const ADMIN = 'test-operator-key-stock-00001', PINS = { own: '4821', mgr: '5930' };
/* @proof — one POST to the hub */
async function post(url, body, headers) { const r = await fetch(url, { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, headers || {}), body: JSON.stringify(body) }); return r.json(); }

H.section('restaurant · stock');

H.testAsync('a manager sets up, anybody counts, receives and throws away in their own name, once, and only a manager takes that back', async function () {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-stk-')), srv = await startHubServer({ db: path.join(dir, 'facts.db'), adminKey: ADMIN, modules: [S.STAFF, K.STOCK], grantSecret: require('crypto').randomBytes(16).toString('hex'), notify: function () {} });
  try {
    let access = null; const t = makeStation({ id: 'walkin', persist: { load: function () { return []; }, append: function () {}, loadAccess: function () { return access; }, saveAccess: function (a) { access = a; } } }); t.setAccess((await post(srv.url + '/v2/admin/enroll', { station: 'walkin' }, { 'x-custompos-admin': ADMIN })).token); const hub = httpHub(srv.url), passes = {}; t.setTransport(function (b) { b.grants = passes; return hub.receive(b); }); let why = '';
    const put = async function (type, p, who) { const e = t.record(type, p.thing || p.item || p.empId || 'x', p, { actor: who }); for (let i = 0; i < 300 && t.inFlight; i++) await new Promise(function (r) { setTimeout(r, 5); }); why = (t.failures.filter(function (y) { return y.id === e.id; }).pop() || {}).reason || ''; return !!t.log.get(e.id).pos; }, pass = async function (who) { passes[who] = (await post(srv.url + '/v2/pin-grant', { token: t.accessToken, empId: who, pin: PINS[who] })).grant; };
    await put('employee.set', { empId: 'own', set: { name: 'Ola', role: 'owner', pin: S.pinRecordSync(PINS.own) } }, null); await pass('own'); for (const w of [['mgr', 'manager'], ['sam', 'staff']]) await put('employee.set', { empId: w[0], set: { name: w[0], role: w[1], pin: S.pinRecordSync(PINS[w[0]] || '6147') } }, 'own');
    const beef = { thing: 'beef', set: { name: 'Beef', unit: 'lb', pack: { name: 'case', micro: 40000 }, low: 20000, par: 80000 } }; H.ok(!(await put('stock.set', beef, 'sam')), 'a cook does not set up'); H.ok(!(await put('stock.set', beef, 'mgr')), 'nor a manager with no PIN'); await pass('mgr'); H.ok(await put('stock.set', beef, 'mgr'), 'negative control: with it'); H.ok(!(await put('stock.recipe', { item: 'burger', uses: [] }, 'sam')) && await put('stock.recipe', { item: 'burger', uses: [{ thing: 'beef', micro: 250 }] }, 'mgr'), 'recipes too');
    const got = { got: 'g1', by: 'sam', lines: [{ thing: 'beef', micro: 40000, cents: 18000 }] }; H.ok(await put('stock.got', got, 'sam'), 'Sam signs for a case'); H.ok(!(await put('stock.got', got, 'sam')) && /already/.test(why), 'once'); H.ok(!(await put('stock.count', { count: 'g1', by: 'sam', lines: [{ thing: 'beef', micro: 1 }] }, 'sam')), 'nor another slip under its id'); H.ok(!(await put('stock.waste', { waste: 'w1', by: 'mgr', lines: [{ thing: 'beef', micro: 1 }], why: 'x' }, 'sam')), 'not in another\'s name');
    H.ok(await put('stock.waste', { waste: 'w1', by: 'sam', lines: [{ thing: 'beef', micro: 1000 }], why: 'dropped' }, 'sam'), 'a pound dropped'); H.ok(!(await put('stock.undo', { what: 'w1' }, 'sam')), 'Sam does not take it back'); H.ok(!(await put('stock.undo', { what: 'nope' }, 'mgr')), 'there is nothing under that id'); H.ok(await put('stock.undo', { what: 'w1' }, 'mgr'), 'the manager does'); const v = K.fold(t.log.all().filter(function (e) { return e.pos; })); H.eq(K.story(v, []).get('beef').on, 40000, 'and it is on the shelf again');
  } finally { await srv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});

/* ---------- the sums alone ---------- */
const T0 = 1800000000000, MIN = 60000; let N = 0;
/* @proof — a fact so many minutes in */
const fact = function (type, p, min) { const at = T0 + min * MIN; return { id: 'f' + (++N), type: type, aggregate: type.split('.')[0] === 'stock' ? K.AGG : C.AGG, key: 'x', payload: p, at: at, hlc: { t: at, c: N, id: 't' }, station: 't', actor: 'sam' }; };
const thing = function (id, set) { return fact('stock.set', { thing: id, set: Object.assign({ name: id, unit: 'lb' }, set) }, 0); }, recipe = function (item, mod, uses, min) { const p = { item: item, uses: uses.map(function (u) { return { thing: u[0], micro: u[1] }; }) }; if (mod) p.mod = mod; return fact('stock.recipe', p, min || 0); };
const count = function (id, thingId, micro, min) { return fact('stock.count', { count: id, by: 'sam', lines: [{ thing: thingId, micro: micro }] }, min); }, got = function (id, thingId, micro, cents, min) { return fact('stock.got', { got: id, by: 'sam', lines: [{ thing: thingId, micro: micro, cents: cents }] }, min); };
/* @proof — a check with one line, sent at that minute unless told not to */
const sale = function (id, item, qty, mods, min, more) { const o = more || {}, l = [fact('check.open', { id: id, by: 'sam', no: id, taxPpm: 0, set: { kind: 'counter' } }, min), fact('check.item', { id: id, by: 'sam', line: 'l' + id, item: item, name: item, cents: 1000, qty: qty, mods: (mods || []).map(function (m) { return { name: m, cents: 0 }; }) }, min)]; if (!o.unsent) l.push(fact('check.send', { id: id, by: 'sam', lines: ['l' + id] }, min)); if (o.voided) l.push(fact('check.void', { id: id, line: 'l' + id, reason: 'x' }, min + 1)); return l; };
/* @proof — the story of the shelf over these facts */
const tell = function (stock, checks, from, to) { const v = K.fold(stock), c = C.fold(checks || []).checks; return { v: v, c: c, st: K.story(v, c, from == null ? null : T0 + from * MIN, to == null ? null : T0 + to * MIN) }; };
const START = [thing('beef', { pack: { name: 'case', micro: 40000 }, low: 20000, par: 80000 }), thing('bun', { unit: 'each', low: 24000, par: 96000 }), recipe('burger', '', [['beef', 250], ['bun', 1000]]), recipe('burger', 'Double', [['beef', 250]]), recipe('burger', 'No bun', [['bun', -1000]])];

H.test('what the kitchen gets comes off the shelf by the recipe and its choices; what was never sent does not, and what was taken off after does', function () {
  const base = START.concat([count('c1', 'beef', 10000, 1), count('c2', 'bun', 20000, 1)]), left = function (checks) { const s = tell(base, checks).st; return [s.get('beef').on, s.get('bun').on]; };
  H.deepEq(left([]), [10000, 20000], 'negative control: nothing sold'); H.deepEq(left(sale('a', 'burger', 2, [], 5)), [9500, 18000], 'two burgers'); H.deepEq(left(sale('a', 'burger', 1, ['Double', 'No bun'], 5)), [9500, 20000], 'a double with no bun: more beef, and no bun'); H.deepEq(left(sale('a', 'burger', 1, [], 5, { unsent: true })), [10000, 20000], 'rung and not sent'); H.deepEq(left(sale('a', 'burger', 1, [], 5, { voided: true })), [9750, 19000], 'taken off after the kitchen had it'); H.deepEq(left(sale('a', 'tea', 3, [], 5)), [10000, 20000], 'something with no recipe');
});

H.test('a count is what there is, and what was missing is said in pounds and in money; a sale that arrives late counts at its own time', function () {
  const stock = START.concat([got('g', 'beef', 40000, 18000, 1), count('c1', 'beef', 40000, 2), count('c2', 'beef', 37000, 60)]), sold = sale('a', 'burger', 4, [], 30); let b = tell(stock, sold, 0, 100).st.get('beef');
  H.eq(b.on, 37000, 'what was counted'); H.eq(b.off, -2000, '40 less one pound sold should be 39: two are missing'); H.eq(Math.round(b.offCents), -900, 'at $4.50 a pound'); H.eq(Math.round(b.usedCents), 450, 'and one pound was cooked'); b = tell(stock, sold.concat(sale('b', 'burger', 8, [], 59)), 0, 100).st.get('beef'); H.deepEq([b.on, b.off], [37000, 0], 'eight more, sent just before the count: nothing is missing'); b = tell(stock, sold.concat(sale('b', 'burger', 8, [], 61)), 0, 100).st.get('beef'); H.deepEq([b.on, b.off], [35000, -2000], 'control: just after the count, they come off it');
  H.eq(tell(stock, sold, 61, 100).st.get('beef').off, 0, 'outside the time asked it is not said again'); H.eq(tell(START.concat([count('c1', 'beef', 5, 2)])).st.get('beef').off, 0, 'a first count has nothing to be compared with');
});

H.test('counted at two, sent at half past: the count stands at the time each thing was counted, at most a day back', function () {
  const c = fact('stock.count', { count: 'c', by: 'sam', lines: [{ thing: 'beef', micro: 10000, at: T0 + 10 * MIN }] }, 40); H.eq(tell(START.concat([c]), sale('a', 'burger', 4, [], 20)).st.get('beef').on, 9000, 'cooked between the two comes off'); const old = fact('stock.count', { count: 'c', by: 'sam', lines: [{ thing: 'beef', micro: 10000, at: 5 }] }, 4000); H.eq(tell([thing('beef')].concat([old, count('b', 'beef', 1, 100)])).st.get('beef').on, 10000, 'a time from long ago is not believed'); const ahead = fact('stock.count', { count: 'c', by: 'sam', lines: [{ thing: 'beef', micro: 7, at: T0 + 1e9 }] }, 1); H.eq(tell(START.concat([ahead, count('b', 'beef', 9, 2)])).st.get('beef').on, 9, 'nor one still to come');
});

H.test('a delivery written down after the count that had it in it is not counted twice', function () {
  const l = START.concat([count('c0', 'beef', 10000, 1), count('c1', 'beef', 50000, 60)]), bill = function (at) { const f = got('g', 'beef', 40000, 18000, 90); if (at != null) f.payload.at = T0 + at * MIN; return f; }; let b = tell(l.concat([bill(59)])).st.get('beef'); H.deepEq([b.on, b.off], [50000, 0], 'it came before the count: nothing is missing, and nothing is there twice'); b = tell(l.concat([bill()])).st.get('beef'); H.deepEq([b.on, b.off], [90000, 40000], 'negative control: with no word about it, it came after'); H.eq(tell(l.concat([bill(-5000)])).st.get('beef').on, 50000, 'at most a day back');
});

H.test('a recipe that changes changes what is cooked from then on, and one written late covers what was sold before it', function () {
  const stock = START.concat([count('c1', 'beef', 10000, 1), recipe('burger', '', [['beef', 500], ['bun', 1000]], 50)]); H.eq(tell(stock, sale('a', 'burger', 1, [], 40).concat(sale('b', 'burger', 1, [], 60))).st.get('beef').on, 9250, 'a quarter pound before, half a pound after'); H.eq(tell([thing('tea'), count('c1', 'tea', 1000, 1), recipe('cup', '', [['tea', 10]], 90)], sale('a', 'cup', 1, [], 40)).st.get('tea').on, 990, 'written at ninety, sold at forty');
});

H.test('what to order: at the low mark, up to par, in whole cases; what a dish costs, and how many are left in the shelf', function () {
  const a = tell(START.concat([count('c1', 'beef', 20000, 1), count('c2', 'bun', 24001, 1), got('g', 'beef', 40000, 18000, 0)])); let l = K.order(a.v, a.st); H.deepEq(l.map(function (x) { return [x.thing.thing, x.need, x.packs]; }), [['beef', 60000, 2]], '20 of 80 pounds, in cases of 40: two. The buns are just over their mark'); H.eq(K.order(tell(START).v, tell(START).st).length, 0, 'control: what nobody ever counted is not guessed at'); const bare = tell([thing('tea', { low: 5 }), count('t', 'tea', 5, 1)]); H.deepEq(K.order(bare.v, bare.st).map(function (x) { return [x.need, x.packs]; }), [[0, null]], 'no mark to order up to: some'); const g = tell(START.concat([count('c1', 'beef', 20000, 1), count('c2', 'bun', 1000, 1), fact('stock.set', { thing: 'bun', set: { gone: true } }, 2)])); H.eq(K.enough(g.v, g.st, 'burger'), 80, 'what was taken off the shelf does not say there is none');
  H.deepEq(K.dish(a.v, a.st, 'burger'), { cents: 113, unknown: ['bun'], none: false }, 'a quarter pound at $4.50, and it says the bun has no price yet'); H.deepEq(K.dish(a.v, a.st, 'burger', ['Double', 'No bun']), { cents: 225, unknown: [], none: false }, 'a double with no bun'); H.ok(K.dish(a.v, a.st, 'tea').none, 'no recipe'); H.eq(K.enough(a.v, a.st, 'burger'), 24, 'beef for eighty and 24 buns: enough for 24');
});

H.test('any order of the same facts gives the same shelf, and the door refuses what makes no sense', function () {
  const f = START.concat([got('g', 'beef', 40000, 18000, 1), count('c1', 'beef', 39000, 2), fact('stock.waste', { waste: 'w', by: 'sam', lines: [{ thing: 'beef', micro: 500 }], why: 'burnt' }, 3), fact('stock.undo', { what: 'g' }, 4)]), want = JSON.stringify(Array.from(tell(f).st).sort()); for (let i = 0; i < 6; i++) H.eq(JSON.stringify(Array.from(tell(f.slice().sort(function (a, b) { return (a.id + i) < (b.id + i) ? 1 : -1; }).slice(i).concat(f.slice().sort(function (a, b) { return (a.id + i) < (b.id + i) ? 1 : -1; }).slice(0, i))).st).sort()), want, 'turn ' + i); H.eq(tell(f).st.get('beef').on, 38500, 'counted 39, half a pound burnt');
  const st = makeStation({ id: 'lone' }), no = function (type, p) { try { st.record(type, 'x', p, { actor: 'sam' }); return false; } catch (e) { return true; } }, line = { thing: 'a', micro: 1, cents: 1 };
  [['stock.got', { got: 'g', by: 's', lines: [] }], ['stock.got', { got: 'g', by: 's', lines: [line, line] }], ['stock.got', { got: 'g', by: 's', lines: [{ thing: 'a', micro: 1.5, cents: 1 }] }], ['stock.got', { got: 'g', by: 's', lines: [{ thing: 'a', micro: 1, cents: -1 }] }], ['stock.count', { count: 'c', by: 's', lines: [{ thing: 'a', micro: -1 }] }], ['stock.waste', { waste: 'w', by: 's', lines: [{ thing: 'a', micro: 0 }], why: 'x' }], ['stock.recipe', { item: 'i', uses: [{ thing: 'a', micro: -5 }] }], ['stock.set', { thing: 't', set: { pack: { name: 'case', micro: 0 } } }], ['stock.set', { thing: 't', set: { price: 4 } }]].forEach(function (x) { H.ok(no(x[0], x[1]), x[0] + ' ' + JSON.stringify(x[1])); }); H.ok(!no('stock.got', { got: 'g', by: 's', lines: [line] }) && !no('stock.recipe', { item: 'i', mod: 'None', uses: [{ thing: 'a', micro: -5 }] }), 'negative control: good ones');
});

H.done();
