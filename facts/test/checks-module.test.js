'use strict';
/* @facts @proof @order @money — A RESTAURANT'S CHECKS AND MENU (facts/modules/checks.js, menu.js), over real HTTP against facts/server.js: two registers and a kitchen on
   one shop, each with its own key. Each rule has its own negative control beside it.   node facts/test/checks-module.test.js */
const H = require('./harness');
const fs = require('fs'), os = require('os'), path = require('path');
const { makeStation } = require('../core/station');
const { httpHub } = require('../sync/http');
const sync = require('../sync/sync');
const { startHubServer } = require('../server');
const S = require('../modules/staff'), M = require('../modules/menu'), C = require('../modules/checks'), N1 = require('../modules/refused');

const ADMIN = 'test-operator-key-checks-0001', PINS = { own: '4821', mgr: '5930', sam: '6147', kim: '7258' };
/* @proof — one POST to the hub */
async function post(url, body, headers) { const r = await fetch(url, { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, headers || {}), body: JSON.stringify(body) }); return r.json(); }
/* @proof — a restaurant with an owner, a manager, two servers, a small menu, two registers and a kitchen screen */
async function shop(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-chk-')), srv = await startHubServer({ db: path.join(dir, 'facts.db'), adminKey: ADMIN, modules: [S.STAFF, M.MENU, C.CHECKS], grantSecret: require('crypto').randomBytes(16).toString('hex'), notify: function () {} });
  const computer = async function (id) {
    const lines = []; let access = null; const T = makeStation({ id: id, persist: { load: function () { return JSON.parse(JSON.stringify(lines)); }, append: function (r) { lines.push(JSON.parse(JSON.stringify(r))); }, loadAccess: function () { return access; }, saveAccess: function (a) { access = a; } } });
    T.setAccess((await post(srv.url + '/v2/admin/enroll', { station: id }, { 'x-custompos-admin': ADMIN })).token); T.remote = httpHub(srv.url); T.passes = {}; T.down = false; T.no = N1.list(); T.shown = function () { return T.log.all().filter(function (e) { return !T.no.has(e.id); }); };
    T.bare = function (b) { if (T.down) return Promise.reject(new Error('no internet')); b.grants = T.passes; return T.remote.receive(b); }; T.setTransport(N1.once(T.bare, T.no)); return T;
  };
  const put = async function (T, type, p, who) { const e = T.record(type, p.id || p.item || p.empId, p, { actor: who }); for (let i = 0; i < 300 && T.inFlight; i++) await new Promise(function (r) { setTimeout(r, 5); }); return !!T.log.get(e.id).pos; };
  const pass = async function (T, who) { const r = await post(srv.url + '/v2/pin-grant', { token: T.accessToken, empId: who, pin: PINS[who] }); if (r.grant) T.passes[who] = r.grant; return !!r.grant; };
  const now = async function (T) { await sync.pullAsync(T, T.remote); return C.fold(T.shown()); };
  try {
    const A = await computer('counter'), B = await computer('patio'), K = await computer('kitchen');
    for (const w of [['own', 'Ola', 'owner'], ['mgr', 'Mo', 'manager'], ['sam', 'Sam', 'staff'], ['kim', 'Kim', 'staff']]) { await put(A, 'employee.set', { empId: w[0], set: { name: w[1], role: w[2], pin: S.pinRecordSync(PINS[w[0]]) } }, w[0] === 'own' ? null : 'own'); if (w[0] === 'own') await pass(A, 'own'); }
    const x = { why: function (T) { const l = T.no.all(); return l.length ? l[l.length - 1].why : ''; }, A: A, B: B, K: K, put: put, pass: pass, now: now, srv: srv,
      open: function (T, id, who, set, ppm) { return put(T, 'check.open', { id: id, by: who, no: id.slice(1), taxPpm: ppm == null ? 100000 : ppm, set: Object.assign({ kind: 'dinein', table: '4' }, set) }, who); },
      ring: function (T, id, line, cents, who, more) { return put(T, 'check.item', Object.assign({ id: id, by: who, line: line, item: 'i-' + line, name: 'Item ' + line, cents: cents, qty: 1, station: 'grill' }, more), who); },
      send: function (T, id, lines, who) { return put(T, 'check.send', { id: id, by: who, lines: lines }, who); },
      pay: function (T, id, pay, cents, who, more) { return put(T, 'check.pay', Object.assign({ id: id, by: who, pay: pay, how: 'cash', cents: cents, tip: 0 }, more), who); } };
    await fn(x);
  } finally { await srv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
}

H.section('restaurant · the menu and the checks');

H.testAsync('the menu: only with the right and a checked PIN; anybody working says it is sold out; a count goes down as it is ordered', function () {
  return shop(async function (x) {
    const burger = { item: 'b1', set: { name: 'Cheeseburger', cents: 900, category: 'Burgers', station: 'grill', choices: [{ name: 'Patty', min: 1, max: 1, options: [{ name: 'Single', cents: 0 }, { name: 'Double', cents: 300 }] }] } };
    H.ok(await x.pass(x.B, 'sam') && !(await x.put(x.B, 'menu.set', burger, 'sam')), 'a server cannot change the menu'); H.ok(!(await x.put(x.B, 'menu.set', burger, 'own')), 'nor can the owner\'s name without the PIN on that computer');
    H.ok(await x.put(x.A, 'menu.set', burger, 'own'), 'negative control: the owner with a PIN can'); await x.put(x.A, 'menu.set', { item: 'b1', set: { cents: 950 } }, 'own');
    await x.now(x.K); let m = M.fold(x.K.log.all()); H.eq(m.items.length, 1, 'one item'); H.eq(m.byId.get('b1').cents, 950, 'the new price'); H.eq(m.byId.get('b1').name, 'Cheeseburger', 'and it kept its name');
    H.ok(await x.put(x.K, 'menu.out', { item: 'b1', left: 2, by: 'kim' }, 'kim'), 'the cook says two are left'); H.ok(!(await x.put(x.K, 'menu.out', { item: 'b1', left: 0, by: 'sam' }, 'kim')), 'but not in another\'s name');
    await x.open(x.A, 'c1', 'sam'); await x.now(x.A); await x.ring(x.A, 'c1', 'l1', 950, 'sam', { item: 'b1' }); const v = await x.now(x.B); m = M.fold(x.B.log.all()); H.eq(C.left(m.byId.get('b1'), v), 1, 'one ordered on one register: one left on the other');
    await x.now(x.K); await x.put(x.K, 'menu.out', { item: 'b1', left: null, by: 'kim' }, 'kim'); await x.now(x.B); H.eq(C.left(M.fold(x.B.log.all()).byId.get('b1'), v), null, 'plenty again');
  });
});

H.testAsync('two people on one check at once both keep what they did, and the kitchen sees one ticket for each send', function () {
  return shop(async function (x) {
    await x.open(x.A, 'c1', 'sam', { guests: 2 }); await x.now(x.B); await x.now(x.K);
    await Promise.all([x.ring(x.A, 'c1', 'a1', 1300, 'sam', { seat: 1, allergy: true, note: 'no nuts' }), x.ring(x.B, 'c1', 'b1', 300, 'kim', { seat: 2, station: 'fry' })]);
    let v = await x.now(x.A); H.eq(v.byId.get('c1').lines.length, 2, 'both lines are there'); H.eq((await x.now(x.B)).byId.get('c1').lines.length, 2, 'on both registers'); H.eq(C.kitchen(await x.now(x.K)).length, 0, 'and the kitchen has nothing before it is sent');
    await x.send(x.A, 'c1', ['a1', 'b1'], 'sam'); v = await x.now(x.K); H.eq(C.kitchen(v, 'grill')[0].lines.map(function (l) { return l.line; }).join(), 'a1', 'the grill sees its line only'); H.eq(C.kitchen(v, 'fry')[0].lines.length, 1, 'the fryer its own'); H.ok(C.kitchen(v, 'grill')[0].lines[0].allergy, 'with the allergy');
    await x.put(x.K, 'check.bump', { id: 'c1', by: 'kim', lines: ['a1'] }, 'kim'); v = await x.now(x.A); H.eq(C.kitchen(v, 'grill').length, 0, 'bumped, and gone from the grill'); H.eq(C.kitchen(v).length, 1, 'the fryer\'s is still there');
    await x.put(x.K, 'check.recall', { id: 'c1', by: 'kim', lines: ['a1'] }, 'kim'); H.eq(C.kitchen(await x.now(x.A), 'grill').length, 1, 'and it can be brought back');
  });
});

H.testAsync('a line comes off freely before the kitchen has it; after that only a manager with a PIN, and the kitchen is told', function () {
  return shop(async function (x) {
    await x.open(x.A, 'c1', 'sam'); await x.ring(x.A, 'c1', 'l1', 500, 'sam'); await x.ring(x.A, 'c1', 'l2', 700, 'sam'); await x.ring(x.A, 'c1', 'l3', 100, 'sam');
    H.ok(await x.put(x.A, 'check.drop', { id: 'c1', by: 'sam', line: 'l3' }, 'sam'), 'before: anybody'); await x.now(x.B); await x.send(x.B, 'c1', ['l1', 'l2'], 'kim');
    H.ok(!(await x.put(x.A, 'check.drop', { id: 'c1', by: 'sam', line: 'l1' }, 'sam')), 'sent from the other register a moment ago: refused here'); H.ok(/kitchen has that/.test(x.A.no.all()[0].why), 'and this register can say why'); H.ok(!C.fold(x.A.shown()).byId.get('c1').lines[0].off, 'it still shows the line'); H.ok(C.fold(x.A.log.all()).byId.get('c1').lines[0].off, 'negative control: read without that care, it would be gone from this screen only');
    const off = { id: 'c1', line: 'l2', reason: 'wrong burger' }; await x.now(x.B); H.ok(await x.pass(x.B, 'kim') && !(await x.put(x.B, 'check.void', off, 'kim')), 'a server\'s own PIN is not enough'); H.ok(!(await x.put(x.B, 'check.void', off, 'mgr')), 'nor a manager\'s name alone');
    H.ok(await x.pass(x.B, 'mgr') && await x.put(x.B, 'check.void', off, 'mgr'), 'negative control: a manager\'s PIN takes it off'); const v = await x.now(x.K), t = C.kitchen(v)[0]; H.eq(t.lines.filter(function (l) { return l.off; }).length, 1, 'the kitchen still shows it, marked'); H.eq(v.byId.get('c1').sums.goods, 500, 'and nobody pays for it');
    H.ok(!(await x.put(x.B, 'check.comp', { id: 'c1', line: 'l1', reason: 'late' }, 'kim')) && await x.put(x.B, 'check.comp', { id: 'c1', line: 'l1', reason: 'late' }, 'mgr'), 'giving a line away is a manager\'s too'); const c = (await x.now(x.A)).byId.get('c1'); H.deepEq([c.sums.goods, c.sums.comped, c.sums.tax, c.sums.due, c.sums.state], [0, 500, 0, 0, 'settled'], 'nothing to pay, no tax on it, and the check is done');
    await x.put(x.B, 'check.comp', { id: 'c1', line: 'l1', reason: 'not after all', off: true }, 'mgr'); H.eq((await x.now(x.B)).byId.get('c1').sums.due, 550, 'and it can be taken back');
  });
});

H.testAsync('money: tax once on the whole check, a part paid, the rest, the tip from the slip, and the sums agree on every screen', function () {
  return shop(async function (x) {
    await x.open(x.A, 'c1', 'sam', {}, 82500); await x.ring(x.A, 'c1', 'l1', 1300, 'sam', { mods: [{ name: 'Double', cents: 300 }], qty: 2 }); await x.ring(x.A, 'c1', 'l2', 500, 'sam', { taxed: false });
    let c = (await x.now(x.B)).byId.get('c1'); H.deepEq([c.sums.goods, c.sums.tax, c.sums.total], [3700, 264, 3964], '2 x $16.00 taxed and $5.00 not: $2.64 tax'); await x.pay(x.A, 'c1', 'p1', 2000, 'sam', { given: 2000 }); H.ok(!(await x.pay(x.A, 'c1', 'p1', 2000, 'sam')), 'the same payment is not written down twice');
    H.eq((await x.now(x.A)).byId.get('c1').sums.due, 1964, 'the rest is still to pay'); await x.now(x.B); await x.pay(x.B, 'c1', 'p2', 1964, 'kim', { how: 'machine' }); H.eq((await x.now(x.A)).byId.get('c1').sums.state, 'open', 'paid, but nobody has sent it to the kitchen'); await x.send(x.A, 'c1', ['l1', 'l2'], 'sam'); H.eq((await x.now(x.B)).byId.get('c1').sums.state, 'settled', 'sent and paid: done');
    H.ok(!(await x.put(x.A, 'check.tip', { id: 'c1', by: 'sam', pay: 'p2', tip: 1 }, 'sam')), 'another server cannot change Kim\'s tip'); H.ok(await x.put(x.B, 'check.tip', { id: 'c1', by: 'kim', pay: 'p2', tip: 600 }, 'kim'), 'Kim writes in the tip from the slip'); c = (await x.now(x.A)).byId.get('c1'); H.deepEq([c.sums.tip, c.sums.due, c.sums.over], [600, 0, 0], 'a tip is beside the check, never part of it');
    H.ok(!(await x.put(x.B, 'check.tip', { id: 'c1', by: 'kim', pay: 'nope', tip: 600 }, 'kim')), 'a tip on no payment is refused');
  });
});

H.testAsync('money that came in twice while two registers were apart is kept twice, and shown as owed back', function () {
  return shop(async function (x) {
    await x.open(x.A, 'c1', 'sam', {}, 0); await x.ring(x.A, 'c1', 'l1', 1000, 'sam'); await x.send(x.A, 'c1', ['l1'], 'sam'); await x.now(x.B);
    x.B.down = true; await x.pay(x.B, 'c1', 'pb', 1000, 'kim'); H.eq(C.fold(x.B.log.all()).byId.get('c1').sums.state, 'settled', 'with no internet the patio still takes the money'); await x.pay(x.A, 'c1', 'pa', 1000, 'sam');
    x.B.down = false; await sync.homeAsync(x.B, x.B.remote); let c = (await x.now(x.A)).byId.get('c1'); H.deepEq([c.sums.paid, c.sums.over, c.sums.state], [2000, 1000, 'open'], 'both are on the check and $10.00 is owed back');
    await x.now(x.B); await x.pass(x.B, 'mgr'); const back = { id: 'c1', pay: 'pb', refund: 'r1', cents: 1000, tip: 0, reason: 'paid twice' }; H.ok(!(await x.put(x.B, 'check.refund', back, 'kim')), 'a server cannot give it back'); H.ok(!(await x.put(x.B, 'check.refund', Object.assign({}, back, { refund: 'r0', cents: 1001 }), 'mgr')), 'nor a manager more than it brought');
    H.ok(!(await x.put(x.B, 'check.refund', Object.assign({}, back, { refund: 'r9', had: 100 }), 'mgr')), 'nor when somebody else gave some back since they looked'); H.ok(await x.put(x.B, 'check.refund', Object.assign({ had: 0 }, back), 'mgr'), 'negative control: the manager gives back $10.00'); H.ok(!(await x.put(x.B, 'check.refund', Object.assign({}, back, { refund: 'r2', cents: 1 }), 'mgr')), 'and not a cent more'); c = (await x.now(x.A)).byId.get('c1'); H.deepEq([c.sums.over, c.sums.due, c.sums.state], [0, 0, 'settled'], 'now it is even');
  });
});

H.testAsync('two refunds in one send cannot give back more than was paid', function () {
  return shop(async function (x) {
    await x.open(x.A, 'c1', 'sam', {}, 0); await x.ring(x.A, 'c1', 'l1', 1000, 'sam'); await x.pay(x.A, 'c1', 'p1', 1000, 'sam'); await x.pass(x.A, 'mgr'); x.A.down = true;
    const one = function (r) { return x.put(x.A, 'check.refund', { id: 'c1', pay: 'p1', refund: r, cents: 600, tip: 0, reason: 'cold' }, 'mgr'); }; await one('r1'); await one('r2'); x.A.down = false; await x.A.commit('test'); await x.now(x.B);
    H.eq((await x.now(x.B)).byId.get('c1').refunds.length, 1, 'the first is taken, the second refused');
  });
});

/* ---------- the sums alone ---------- */
let N = 0; const fact = function (type, p, at) { return { id: 'f' + (++N), type: 'check.' + type, aggregate: C.AGG, key: 'c', payload: Object.assign({ id: 'c' }, p), at: at || N, hlc: { t: N, c: 0, id: 't' }, station: 't', actor: 'sam' }; };
/* @proof — a check folded from [type, payload] pairs */
function check(list, ppm) { const s = C.fold([fact('open', { by: 'sam', no: '1', taxPpm: ppm || 0, set: { kind: 'dinein' } })].concat(list.map(function (l) { return fact(l[0], l[1]); }))); return s.byId.get('c'); }
/* @proof — one line on a check */
function line(id, cents, more) { return ['item', Object.assign({ by: 'sam', line: id, item: id, name: id, cents: cents, qty: 1 }, more)]; }

H.test('by seat: the seats add up to the check to the cent, with shared food and tax, over many checks', function () {
  let odd = 0; for (let n = 0; n < 400; n++) {
    const seats = 1 + n % 7, l = []; for (let i = 0; i < 2 + n % 9; i++) l.push(line('l' + i, 1 + (n * 7919 + i * 104729) % 4999, { seat: i % 4 === 3 ? undefined : 1 + (i + n) % seats, taxed: i % 5 !== 2 }));
    const c = check(l, 82500), by = C.bySeat(c), t = by.reduce(function (a, s) { return a + s.total; }, 0); if (t !== c.sums.total) throw new Error('check ' + n + ': the seats come to ' + t + ', the check to ' + c.sums.total); if (by.some(function (s) { return s.total < 0; })) throw new Error('a seat below nothing');
    if (by.reduce(function (a, s) { return a + Math.round(s.total / 3); }, 0) * 3 !== c.sums.total) odd++;
  } H.ok(odd > 100, 'negative control: rounding each seat by itself would have missed on ' + odd + ' of 400');
  H.deepEq(C.allot(1000, [1, 1, 1]), [334, 333, 333], 'ten dollars three ways'); H.deepEq(C.allot(7, [0, 0]), [7, 0], 'nothing to go by: it is not lost');
});

H.test('a seat that has paid owes nothing more, and a card taken back so the guest can pay another way opens the check again', function () {
  const base = [line('a', 1000, { seat: 1 }), line('b', 500, { seat: 2 }), ['send', { by: 'sam', lines: ['a', 'b'] }], ['pay', { by: 'sam', pay: 'p1', how: 'machine', cents: 1000, tip: 200, seat: 1 }]];
  let c = check(base); H.deepEq(C.bySeat(c).map(function (s) { return s.due; }), [0, 500], 'seat 1 has paid'); H.eq(c.sums.due, 500, 'the check waits for seat 2');
  c = check(base.concat([['refund', { pay: 'p1', refund: 'r', cents: 1000, tip: 200, reason: 'wrong card' }]])); H.deepEq([c.sums.due, c.sums.tip, C.bySeat(c)[0].due], [1500, 0, 1000], 'back to the card: all of it is due again, and the tip is gone');
  c = check(base.concat([['pay', { by: 'sam', pay: 'p2', how: 'cash', cents: 500, tip: 0 }], ['refund', { pay: 'p2', refund: 'r', cents: 500, tip: 0, reason: 'cold food', forgive: 500 }]])); H.deepEq([c.sums.due, c.sums.state, c.sums.refunded], [0, 'settled', 500], 'negative control: money given back for cold food, and forgiven, is not asked for again');
});

H.test('after money is given back, the next food has to be paid for (found by the second reviewer: it was free)', function () {
  const one = function (id, pay, cents) { return [line(id, cents), ['send', { by: 'sam', lines: [id] }], ['pay', { by: 'sam', pay: pay, how: 'cash', cents: cents, tip: 0 }]]; }, back = function (pay, r, cents, f) { return ['refund', Object.assign({ pay: pay, refund: r, cents: cents, tip: 0, reason: 'made wrong' }, f ? { forgive: f } : {})]; }, no = function (l) { return ['void', { line: l, reason: 'made wrong' }]; };
  let c = check(one('a', 'p', 1000).concat([no('a'), back('p', 'r', 1000)])); H.deepEq([c.sums.due, c.sums.over, c.sums.state], [0, 0, 'settled'], 'taken off and given back: even');
  c = check(one('a', 'p', 1000).concat([no('a'), back('p', 'r', 1000), line('b', 1000)])); H.deepEq([c.sums.due, c.sums.paid], [1000, 0], 'the right burger is still to pay');
  c = check(one('a', 'p', 1000).concat([['pay', { by: 'sam', pay: 'q', how: 'cash', cents: 1000, tip: 0 }], back('q', 'r', 1000), line('b', 700)])); H.eq(c.sums.due, 700, 'paid twice, one given back, a second round: the round is due');
  c = check(one('a', 'p', 1000).concat([['comp', { line: 'a', reason: 'x' }], back('p', 'r', 1000), ['comp', { line: 'a', reason: 'y', off: true }]])); H.eq(c.sums.due, 1000, 'given away, given back, charged after all: due');
  c = check([line('a', 1000, { seat: 1 }), line('b', 1500, { seat: 2 }), ['send', { by: 'sam', lines: ['a', 'b'] }], ['pay', { by: 'sam', pay: 'p', how: 'cash', cents: 1000, tip: 0, seat: 1 }], no('a'), back('p', 'r', 1000)]); H.deepEq([c.sums.due, C.bySeat(c)[0].due], [1500, 1500], 'seat 1 has its money back: seat 2 owes its own $15.00, not $5.00');
  c = check(one('a', 'p', 1000).concat([back('p', 'r', 400, 400), line('b', 700)])); H.eq(c.sums.due, 700, 'forgiven $4.00 for cold food: only the new food is due'); c = check(one('a', 'p', 1000).concat([back('p', 'r', 400, 400), no('a')])); H.eq(c.sums.over, 600, 'and if it is taken off after all, the rest is owed back');
  const all = one('a', 'p', 1000).concat([back('p', 'r', 1000, 1000)]); H.deepEq([check(all).sums.due, check(all).sums.state], [0, 'settled'], 'all of it forgiven'); H.eq(check(all.concat([no('a'), line('b', 1000)])).sums.due, 1000, 'forgiven for the first burger, not for the one rung after it'); H.eq(check(all.concat([['comp', { line: 'a', reason: 'x' }], line('b', 1000)])).sums.due, 1000, 'nor when the first is given away');
  c = check(one('a', 'p', 1000).concat([back('p', 'r', 400, 400), ['pay', { by: 'sam', pay: 'q', how: 'cash', cents: 1000, tip: 0 }]])); H.eq(c.sums.over, 1000, '$4.00 forgiven, then a second $10.00 comes in: all of that is owed back'); c = check([line('a', 1000, { seat: 1 }), line('b', 1000, { seat: 2 }), ['pay', { by: 'sam', pay: 'p', how: 'cash', cents: 1000, tip: 0, seat: 1 }], back('p', 'r', 300, 300)]); H.deepEq(C.bySeat(c).map(function (s) { return s.due; }), [0, 1000], 'a seat that was forgiven owes nothing');
});

H.testAsync('somebody who has left: what they rang and took with no connection is still taken in; what needs a PIN is not', function () {
  return shop(async function (x) {
    await x.now(x.B); await x.pass(x.B, 'mgr'); x.B.down = true; await x.open(x.B, 'c1', 'kim', {}, 0); await x.ring(x.B, 'c1', 'l1', 1000, 'kim'); await x.send(x.B, 'c1', ['l1'], 'kim'); await x.pay(x.B, 'c1', 'p1', 1000, 'kim');
    H.ok(await x.put(x.A, 'employee.set', { empId: 'kim', set: { active: false } }, 'own') && await x.put(x.A, 'employee.set', { empId: 'mgr', set: { active: false } }, 'own'), 'both are marked as left'); await x.put(x.B, 'check.void', { id: 'c1', line: 'l1', reason: 'x' }, 'mgr');
    x.B.down = false; await x.B.commit('test'); const c = (await x.now(x.A)).byId.get('c1'); H.deepEq([c && c.sums.paid, c && c.sums.goods], [1000, 1000], 'the $10.00 and the burger are in the shop\'s record'); H.ok(!c.lines[0].off && /not active/.test(x.B.no.all()[0].why), 'negative control: the manager who left takes nothing off');
    H.ok(!(await x.put(x.B, 'menu.out', { item: 'i-l1', left: 0, by: 'kim' }, 'kim')), 'and other facts of somebody who left are refused as before');
  });
});

H.testAsync('a line is changed in one step: when the kitchen has it already, nothing is added either', function () {
  return shop(async function (x) {
    await x.open(x.A, 'c1', 'sam', {}, 0); await x.ring(x.A, 'c1', 'l1', 1000, 'sam'); await x.now(x.B); await x.send(x.B, 'c1', ['l1'], 'kim');
    H.ok(!(await x.ring(x.A, 'c1', 'l2', 1000, 'sam', { instead: 'l1', note: 'no onion' })), 'sent a moment ago from the other register: refused'); H.eq((await x.now(x.A)).byId.get('c1').lines.length, 1, 'one burger, not two');
    await x.ring(x.A, 'c1', 'l3', 500, 'sam'); H.ok(await x.ring(x.A, 'c1', 'l4', 700, 'sam', { instead: 'l3' }), 'negative control: not sent yet, it is changed'); let c = (await x.now(x.B)).byId.get('c1'); H.deepEq(c.lines.map(function (l) { return !!l.off; }), [false, true, false], 'the old line is off'); H.eq(c.sums.goods, 1700, 'and only the new one is charged');
    H.ok(!(await x.ring(x.A, 'c1', 'l5', 700, 'sam', { instead: 'l3' })), 'a line that is off already is not changed again'); await x.send(x.B, 'c1', ['l3', 'l4'], 'kim'); H.eq(C.kitchen(await x.now(x.K)).reduce(function (n, t) { return n + t.lines.filter(function (l) { return l.line === 'l3'; }).length; }, 0), 0, 'a line taken off before it was sent never reaches the kitchen');
  });
});

H.testAsync('no is no: what the hub refused once is not sent again behind the back of whoever did it over', function () {
  return shop(async function (x) {
    await x.open(x.A, 'c1', 'sam', {}, 0); await x.ring(x.A, 'c1', 'l1', 1000, 'sam'); await x.send(x.A, 'c1', ['l1'], 'sam'); const off = { id: 'c1', line: 'l1', reason: 'x' }; H.ok(!(await x.put(x.A, 'check.void', off, 'mgr')), 'a manager\'s name without the PIN');
    await x.pass(x.A, 'mgr'); await x.A.commit('again'); H.ok(!(await x.now(x.B)).byId.get('c1').lines[0].off, 'the PIN typed later for something else does not wake it'); H.ok(await x.put(x.A, 'check.send', { id: 'c1', by: 'sam', lines: ['l1'] }, 'sam'), 'what comes after it is sent as always');
    x.A.setTransport(x.A.bare); await x.A.commit('bare'); H.ok((await x.now(x.B)).byId.get('c1').lines[0].off, 'negative control: without that care, it happened by itself');
    const l = N1.list(); await N1.once(function () { return Promise.resolve({ eventAcks: [{ id: 'a', ok: false, reason: 'the hub could not save: retry' }, { id: 'k', ok: false, reason: 'clock: dated 60 minutes ahead of the hub' }, { id: 'old', ok: false, reason: 'needs a PIN checked by the hub' }, { id: 'b', ok: false, reason: 'a check.open must name an active person (actor), and that person is not on staff' }, { id: 'c', ok: false, reason: 'more than is left' }, { id: 'd', ok: true }] }); }, l, function (id) { return id === 'old'; })({ events: [] }); H.eq(l.all().map(function (y) { return y.id; }).join(), 'c', 'asked again: a hub that is busy, one whose own clock is wrong, one being filled again after a loss, and anything a hub had taken before');
  });
});

H.testAsync('a tip written later wins over an older one that arrives afterwards, at the hub as on every screen', function () {
  return shop(async function (x) {
    await x.open(x.A, 'c1', 'sam', {}, 0); await x.ring(x.A, 'c1', 'l1', 1000, 'sam'); await x.pay(x.A, 'c1', 'p1', 1000, 'sam', { how: 'machine' }); await x.now(x.B); await x.pass(x.B, 'mgr'); x.B.down = true; const tip = function (T, n) { return x.put(T, 'check.tip', { id: 'c1', by: 'sam', pay: 'p1', tip: n }, 'sam'); };
    await tip(x.B, 100); await new Promise(function (r) { setTimeout(r, 15); }); await tip(x.A, 500); x.B.down = false; await x.B.commit('test'); H.eq((await x.now(x.B)).byId.get('c1').sums.tip, 500, 'every screen says $5.00'); H.ok(await x.put(x.B, 'check.refund', { id: 'c1', pay: 'p1', refund: 'r', cents: 0, tip: 500, reason: 'x' }, 'mgr'), 'and $5.00 can be given back');
  });
});

H.test('kept up check by check, it says what a full reading says, whatever the order, and lets go of what was refused', function () {
  const all = [], ids = ['x', 'y', 'z']; ids.forEach(function (id) { const f = function (t, p) { const e = fact(t, p); e.payload.id = id; e.key = id; all.push(e); return e; }; f('open', { by: 'sam', no: '1', taxPpm: 82500, set: { kind: 'dinein' } }); for (let i = 0; i < 6; i++) f('item', { by: 'sam', line: 'l' + i, item: 'i', name: 'n', cents: 100 + i * 37, qty: 1 + i % 3 }); f('send', { by: 'sam', lines: ['l0', 'l1', 'l2'] }); f('pay', { by: 'sam', pay: 'p', how: 'cash', cents: 500, tip: 0 }); f('drop', { by: 'sam', line: 'l5' }); });
  const words = function (v) { return JSON.stringify(ids.map(function (id) { const c = v.byId.get(id); return [c.sums, c.lines]; })); }, want = words(C.fold(all)); for (let n = 1; n < 40; n++) { const mix = all.slice().sort(function (a, b) { return (a.hlc.t * n * 7919) % 101 - (b.hlc.t * n * 7919) % 101; }), k = C.live(); for (let i = 0; i < mix.length; i += n) { k.feed(mix.slice(i, i + n)); k.view(); } if (words(k.view()) !== want) throw new Error('the order ' + n + ' came out differently'); }
  const k = C.live(); k.feed(all); const y = k.view().byId.get('y'), no = all.filter(function (e) { return e.type === 'check.drop' && e.payload.id === 'x'; })[0]; k.drop(no); H.ok(!k.view().byId.get('x').lines[5].off, 'the refused drop is gone from its check'); H.ok(k.view().byId.get('y') === y, 'and the other checks were not worked out again'); H.eq(words(C.fold(all.filter(function (e) { return e !== no; }))), words(k.view()), 'the same as a reading without it');
});

H.test('a check put away stays away only while nothing was sold on it', function () {
  const away = ['set', { by: 'sam', set: { gone: true } }]; H.eq(check([away]).sums.state, 'gone', 'empty'); H.eq(check([line('a', 5), ['drop', { by: 'sam', line: 'a' }], away]).sums.state, 'gone', 'or with its only line taken off'); H.eq(check([line('a', 5), away]).sums.state, 'open', 'with food on it, it does not disappear');
});

H.test('the same facts in any order they arrive give the same check', function () {
  const f = [fact('open', { by: 'sam', no: '1', taxPpm: 82500, set: { kind: 'togo' } }), fact('item', { by: 'sam', line: 'a', item: 'a', name: 'a', cents: 999, qty: 3 }), fact('send', { by: 'sam', lines: ['a'] }), fact('pay', { by: 'sam', pay: 'p', how: 'cash', cents: 3244, tip: 0 }), fact('tip', { by: 'sam', pay: 'p', tip: 50 })];
  const want = JSON.stringify(C.fold(f).byId.get('c').sums); [[4, 3, 2, 1, 0], [2, 0, 4, 1, 3]].forEach(function (o) { H.eq(JSON.stringify(C.fold(o.map(function (i) { return f[i]; })).byId.get('c').sums), want, 'the order ' + o); }); H.eq(C.fold(f).byId.get('c').sums.state, 'settled', 'and it is settled');
});

H.testAsync('a discount on the check needs a manager\'s PIN, the latest one stands, and a line can wait for the next course', function () {
  return shop(async function (x) {
    await x.open(x.A, 'c1', 'sam'); await x.ring(x.A, 'c1', 'a', 1000, 'sam'); await x.ring(x.A, 'c1', 'b', 501, 'sam', { taxed: false }); await x.pass(x.A, 'sam');
    H.ok(!(await x.put(x.A, 'check.deal', { id: 'c1', ppm: 100000, reason: 'friend' }, 'sam')), 'a server gives no discount'); H.ok(!(await x.put(x.A, 'check.deal', { id: 'c1', ppm: 100000, reason: 'friend' }, 'mgr')), 'nor a manager without the PIN'); await x.pass(x.A, 'mgr'); H.ok(await x.put(x.A, 'check.deal', { id: 'c1', ppm: 100000, reason: 'Coupon' }, 'mgr'), 'negative control: with it');
    let s = (await x.now(x.B)).byId.get('c1').sums; H.eq([s.goods, s.dealt, s.tax, s.total, s.comped].join(), '1351,150,90,1441,0', '10% of 15.01, and the tax on what is really paid for the taxed line: 9.00'); await x.put(x.A, 'check.deal', { id: 'c1', cents: 9999, reason: 'Staff' }, 'mgr'); s = (await x.now(x.B)).byId.get('c1').sums; H.eq([s.goods, s.total].join(), '0,0', 'never less than nothing');
    await x.put(x.A, 'check.deal', { id: 'c1', off: true }, 'mgr'); H.eq((await x.now(x.B)).byId.get('c1').sums.total, 1601, 'and the whole price again'); H.ok(await x.put(x.B, 'check.hold', { id: 'c1', by: 'kim', lines: ['b'] }, 'kim'), 'anybody holds a line back'); H.ok((await x.now(x.A)).byId.get('c1').lines[1].held, 'every screen knows'); await x.ring(x.A, 'c1', 'b2', 501, 'sam', { instead: 'b', note: 'no onion' }); H.ok((await x.now(x.B)).byId.get('c1').lines[2].held, 'changed: it still waits'); H.ok(!(await x.put(x.B, 'check.hold', { id: 'c1', by: 'sam', lines: ['b'] }, 'kim')), 'but in their own name');
  });
});

H.testAsync('dishes go to another check with all that is known of them, and what a screen says that has not heard of it counts where they are now', function () { return shop(async function (x) {
  await x.open(x.A, 'c1', 'sam', { table: '1' }); await x.open(x.A, 'c2', 'sam', { table: '2' }); await x.ring(x.A, 'c1', 'soup', 600, 'sam', { station: 'grill', seat: 1, note: 'nuts', allergy: true }); await x.ring(x.A, 'c1', 'steak', 2000, 'sam', { station: 'grill', seat: 2 }); await x.ring(x.A, 'c2', 'tea', 300, 'sam', { seat: 1 }); await x.put(x.A, 'check.send', { id: 'c1', by: 'sam', lines: ['soup', 'steak'] }, 'sam'); const move = function (T, id, to, lines, more) { return x.put(T, 'check.move', Object.assign({ id: id, by: 'sam', to: to, lines: lines }, more), 'sam'); };
  await x.now(x.K); H.ok(await move(x.A, 'c1', 'c2', ['steak'], { seats: 1 }), 'the steak goes to table 2'); let v = await x.now(x.B); const live = C.live(); live.feed(x.B.shown()); const l2 = live.view(); H.deepEq([v.byId.get('c1').sums.goods, v.byId.get('c2').sums.goods, v.byId.get('c2').lines[1].seat], [600, 2300, 3], 'both checks add up, and it sits at seat 3'); H.deepEq([l2.byId.get('c1').sums, l2.byId.get('c2').sums], [v.byId.get('c1').sums, v.byId.get('c2').sums], 'the page\'s own way of keeping up says the same'); const t = C.kitchen(v, 'grill'); H.deepEq(t.map(function (k) { return k.table + ':' + k.lines.length; }).sort(), ['1:1', '2:1'], 'the kitchen sees where each goes');
  H.ok(await x.put(x.K, 'check.bump', { id: 'c1', by: 'kim', lines: ['soup', 'steak'] }, 'kim'), 'a kitchen that has not heard of it bumps the whole ticket'); v = await x.now(x.A); H.ok(v.byId.get('c1').lines[0].madeAt && v.byId.get('c2').lines[1].madeAt, 'both are made'); H.ok(!(await x.put(x.K, 'check.drop', { id: 'c1', by: 'kim', line: 'steak' }, 'kim')) && /manager/.test(x.why(x.K)), 'nobody takes it off by way of the check it left'); await x.pass(x.A, 'mgr'); H.ok(await x.put(x.A, 'check.void', { id: 'c1', line: 'steak', reason: 'burnt' }, 'mgr'), 'negative control: a manager does'); v = await x.now(x.A); H.ok(v.byId.get('c2').lines[1].off, 'and it is off where it is now');
  H.ok(!(await move(x.A, 'c1', 'c2', ['steak'])) && !(await move(x.A, 'c1', 'cX', ['soup'])), 'one that is not there any more, and a check nobody opened'); await x.put(x.A, 'check.pay', { id: 'c1', by: 'sam', pay: 'p', how: 'cash', cents: 100, tip: 0 }, 'sam'); H.ok(!(await move(x.A, 'c1', 'c2', ['soup'])) && /paid on that check/.test(x.why(x.A)), 'nothing leaves a check somebody paid on'); H.ok(await move(x.A, 'c2', 'c1', ['tea']), 'negative control: more may come onto it'); v = await x.now(x.A); H.eq(v.byId.get('c2').sums.state, 'gone', 'and a check that gave everything away is gone'); H.eq(v.byId.get('c1').lines[0].note + v.byId.get('c1').lines[0].allergy, 'nutstrue', 'what is known of a dish stays with it');
}); });

H.testAsync('two screens move the same dish at once: it is on one check, and the other screen is told', function () { return shop(async function (x) {
  for (const c of ['c1', 'c2', 'c3']) await x.open(x.A, c, 'sam', {}); await x.ring(x.A, 'c1', 'a', 500, 'sam', {}); await x.now(x.B); x.B.down = true; await x.put(x.B, 'check.move', { id: 'c1', by: 'sam', to: 'c3', lines: ['a'] }, 'sam'); await x.put(x.A, 'check.move', { id: 'c1', by: 'sam', to: 'c2', lines: ['a'] }, 'sam'); x.B.down = false; await x.put(x.B, 'check.set', { id: 'c3', by: 'sam', set: { name: 'x' } }, 'sam'); const v = await x.now(x.B); H.deepEq(['c1', 'c2', 'c3'].map(function (c) { return v.byId.get(c).sums.goods; }), [0, 500, 0], 'once'); H.ok(/moved it, already/.test(x.why(x.B)), 'and it says why');
}); });

H.testAsync('there and back, and an older word that comes late: the hub and the screens agree where a dish is, and it is never on two checks', function () { return shop(async function (x) {
  for (const c of ['c1', 'c2', 'c3']) await x.open(x.A, c, 'sam', {}); await x.ring(x.A, 'c1', 'a', 500, 'sam', {}); await x.now(x.B); x.B.down = true; const go = function (T, id, to) { return x.put(T, 'check.move', { id: id, by: 'sam', to: to, lines: ['a'], guests: 2 }, 'sam'); }; await go(x.B, 'c1', 'c3'); await new Promise(function (r) { setTimeout(r, 30); });
  H.ok(await go(x.A, 'c1', 'c2'), 'there'); H.ok(!(await x.ring(x.A, 'c1', 'a', 500, 'sam', {})), 'rung again where it was: refused, it is on the other check'); H.ok(await go(x.A, 'c2', 'c1'), 'and back'); x.B.down = false; await x.put(x.B, 'check.set', { id: 'c3', by: 'sam', set: { name: 'x' } }, 'sam'); const v = await x.now(x.B), w = await x.now(x.A), sums = function (k) { return ['c1', 'c2', 'c3'].map(function (c) { return k.byId.get(c).sums.goods; }).join(); }; H.eq(sums(v) + ' ' + sums(w), '500,0,0 500,0,0', 'the older word is refused'); H.eq(v.byId.get('c3').guests, 0, 'and its guests did not come either'); H.ok(await go(x.B, 'c1', 'c3'), 'negative control: a new one is taken'); H.eq((await x.now(x.A)).byId.get('c3').guests, 2, 'with its guests');
}); });

H.test('moving dishes loses no cent, in whatever order the facts come, and the quick way of keeping up says the same', function () {
  let n = 7; const rnd = function (k) { n = (n * 48271) % 2147483 + 1; return n % k; }; let moved = 0, seen = 0;
  for (let r = 0; r < 300; r++) { let k = 0; const l = [], f = function (type, id, p) { k++; l.push({ id: r + '-' + k, type: 'check.' + type, aggregate: 'checks', key: id, payload: Object.assign({ id: id, by: 's' }, p), at: k * 1000, hlc: { t: k * 1000, c: 0, id: 's' }, station: 's', actor: 's' }); }, has = { a: [], b: [], c: [] }; ['a', 'b', 'c'].forEach(function (c) { f('open', c, { no: c, taxPpm: 0, set: { kind: 'counter' } }); }); let all = 0;
    for (let i = 0; i < 25; i++) { const c = 'abc'[rnd(3)], to = 'abc'[rnd(3)]; if (rnd(3) || !has[c].length || c === to) { const cents = rnd(900) + 1; all += cents; has[c].push('l' + i); f('item', c, { line: 'l' + i, item: 'i', name: 'x', cents: cents, qty: 1 }); } else { const go = has[c].filter(function () { return rnd(2); }); if (go.length) { moved++; has[c] = has[c].filter(function (y) { return go.indexOf(y) < 0; }); has[to] = has[to].concat(go); f('move', c, { to: to, lines: go }); } } }
    const v = C.fold(l), sum = function (w) { return w.checks.reduce(function (t, c) { return t + c.sums.goods; }, 0); }; if (sum(v) !== all) seen++; const q = C.live(), mixed = l.slice().sort(function () { return rnd(2) ? 1 : -1; }); mixed.forEach(function (e, i) { q.feed([e]); if (i % 9 === 0) q.view(); }); if (['a', 'b', 'c'].some(function (c) { return JSON.stringify(q.view().byId.get(c).sums) !== JSON.stringify(v.byId.get(c).sums) || v.byId.get(c).lines.length !== has[c].length; })) seen++; }
  H.eq(seen, 0, 'every check, every time'); H.ok(moved > 500, 'negative control: things really moved: ' + moved);
});

H.test('with a discount the seats still add up to the check, and its lines to its food, to the cent, over many checks', function () {
  let r = 7; const rnd = function (n) { r = (r * 0x41c64e6d + 12345) % 0x80000000; return r % n; }; let whole = 0;
  for (let k = 0; k < 600; k++) { const lines = Array.from({ length: 1 + rnd(7) }, function (_, i) { return { line: 'l' + i, cents: rnd(2500), qty: 1 + rnd(3), mods: [], seat: rnd(4) || null, taxed: rnd(4) > 0, at: i }; }), c = { taxPpm: rnd(120000), lines: lines, pays: [], refunds: [], deal: rnd(2) ? { ppm: 1 + rnd(1000000), cents: 0 } : { ppm: 0, cents: 1 + rnd(4000) } }; c.sums = C.sums(c); const n = Array.from(C.nets(c).values()), t = function (l) { return l.reduce(function (a, b) { return a + b; }, 0); }, full = t(lines.map(C.lineCents)), seats = C.bySeat(c);
    if (t(n) !== c.sums.goods || n.some(function (v) { return v < 0 || !Number.isInteger(v); }) || c.sums.goods + c.sums.dealt !== full || (seats.length && t(seats.map(function (z) { return z.total; })) !== c.sums.total) || c.sums.total < 0) H.ok(false, 'check ' + k + ' does not add up: ' + JSON.stringify(c)); if (c.sums.dealt) whole++; }
  H.ok(whole > 500, 'negative control: nearly all of them had a discount');
});

H.test('a price for certain hours: on its days and hours, past midnight still the evening it began, the best one for the guest, and never below nothing', function () {
  const at = function (day, h, m) { return new Date(2026, 5, 7 + day, h, m || 0).getTime(); }, d = function (o) { return Object.assign({ deal: 'd', name: 'x', ppm: 0, cents: 0, categories: ['Beer'], days: [5], from: 960, until: 1080 }, o); }, beer = { cents: 501, category: 'Beer' }, price = function (l, when, item) { return M.priceAt({ deals: l }, item || beer, when).cents; };
  H.eq(price([d({ ppm: 500000 })], at(5, 16)), 250, 'half off at four on Friday'); H.eq([price([d({ ppm: 500000 })], at(5, 15, 59)), price([d({ ppm: 500000 })], at(5, 18)), price([d({ ppm: 500000 })], at(4, 17)), price([d({ ppm: 500000 })], at(5, 17), { cents: 501, category: 'Food' })].join(), '501,501,501,501', 'negative controls: too early, too late, another day, other food');
  const late = [d({ cents: 100, from: 1320, until: 120 })]; H.eq([price(late, at(5, 23)), price(late, at(6, 1)), price(late, at(5, 1)), price(late, at(6, 23))].join(), '401,401,501,501', 'Friday ten to two: Saturday at one is still Friday\'s'); const five = Date.UTC(2026, 5, 12, 22, 0); H.eq([price([d({ cents: 100, tz: 'America/Chicago' })], five), price([d({ cents: 100, tz: 'Asia/Tokyo' })], five)].join(), '401,501', 'five in Chicago, whatever the tablet is set to; negative control: morning in Tokyo'); H.eq(price([d({ cents: 100 }), d({ cents: 9999 })], at(5, 17)), 0, 'the best one, and not below nothing');
});

/* @proof — a table of so many whose check carries the rule: 15% from six guests, 20% from ten. more: said on opening too */
const RULE = { steps: [{ guests: 6, ppm: 150000 }, { guests: 10, ppm: 200000 }], taxed: false };
/* @proof @money — the check of such a table */
function table(guests, list, more, ppm) { return C.fold([fact('open', { by: 'sam', no: '1', taxPpm: ppm == null ? 100000 : ppm, party: Object.assign({}, RULE, more), set: { kind: 'dinein', guests: guests } })].concat(list.map(function (l) { return fact(l[0], l[1]); }))).byId.get('c'); }

H.test('a large party: from so many guests a part of the food is added, more from the next step, and it is in what is due', function () {
  const of = function (g, more) { const s = table(g, [line('a', 10000)], more).sums; return [s.goods, s.grat, s.tax, s.total, s.due].join(); };
  H.eq(of(5), '10000,0,1000,11000,11000', 'negative control: five pay nothing more'); H.eq(of(6), '10000,1500,1000,12500,12500', 'six: 15%'); H.eq(of(9), '10000,1500,1000,12500,12500', 'nine: still 15%'); H.eq(of(10), '10000,2000,1000,13000,13000', 'ten: 20%');
  H.eq(of(6, { taxed: true }), '10000,1500,1150,12650,12650', 'where the state taxes it, the tax is on it too'); H.eq(check([line('a', 10000), ['set', { by: 'sam', set: { guests: 12 } }]]).sums.grat, 0, 'negative control: a check that was opened without the rule');
  H.eq(table(6, [line('a', 10000), ['set', { by: 'sam', set: { kind: 'togo' } }]]).sums.grat, 0, 'food to go has none'); H.eq(table(0, [line('a', 10000), ['set', { by: 'sam', set: { guests: 7 } }]]).sums.grat, 1500, 'counted afterwards');
  H.eq(table(6, [line('a', 10000), ['deal', { ppm: 500000, reason: 'x' }]]).sums.grat, 750, 'on what is paid for the food, after a discount'); H.eq(table(6, [line('a', 10000), line('b', 500), ['comp', { line: 'b', reason: 'x' }]]).sums.grat, 1500, 'and not on what was given away');
});

H.test('from the first payment on the gratuity stays as it was, whatever is said of the guests; a manager can still change it', function () {
  const pay = ['pay', { by: 'sam', pay: 'p', how: 'cash', cents: 100, tip: 0 }], set = function (g) { return ['set', { by: 'sam', set: { guests: g } }]; };
  H.eq(table(6, [line('a', 1000), pay, set(5)]).sums.grat, 150, 'fewer guests after somebody paid'); H.eq(table(5, [line('a', 1000), pay, set(10)]).sums.grat, 0, 'more guests after somebody paid: a paid check never opens again by itself'); H.eq(table(6, [line('a', 1000), set(5), pay]).sums.grat, 0, 'negative control: before the payment it counts');
  const off = ['party', { ppm: 0, reason: 'Long wait' }]; let c = table(6, [line('a', 1000), off]); H.eq([c.sums.grat, c.sums.total, c.said.reason].join(), '0,1100,Long wait', 'taken off'); H.eq(table(6, [line('a', 1000), off, ['party', { off: true }]]).sums.grat, 150, 'and back as it was'); H.eq(table(2, [line('a', 1000), ['party', { ppm: 180000, reason: 'Agreed' }]]).sums.grat, 180, 'a manager puts it on a small table too');
  c = table(6, [line('a', 1000), ['pay', { by: 'sam', pay: 'p', how: 'cash', cents: 1250, tip: 0 }], ['send', { by: 'sam', lines: ['a'] }]]); H.eq([c.sums.due, c.sums.state].join(), '0,settled', 'paid in full'); c = table(6, [line('a', 1000), ['pay', { by: 'sam', pay: 'p', how: 'cash', cents: 1250, tip: 0 }], off]); H.eq(c.sums.over, 150, 'taken off after it was paid: it is owed back');
});

H.test('dishes that leave a large party take its rate along on a new check, and two tables that become one are counted together', function () {
  const on = function (id, type, p) { const e = fact(type, p); e.payload.id = id; e.key = id; return e; }, c = table(8, [line('a', 1000), line('b', 3000)]), party = C.partyGoes(c); H.deepEq(party, Object.assign({}, RULE, { with: 8 }), 'the rule, and how many they were');
  let v = C.fold([on('c', 'open', { by: 'sam', no: '1', taxPpm: 0, party: RULE, set: { kind: 'dinein', guests: 8 } }), on('c', 'item', line('a', 1000)[1]), on('c', 'item', line('b', 3000)[1]), on('d', 'open', { by: 'sam', no: '2', taxPpm: 0, party: party, set: { kind: 'dinein' } }), on('c', 'move', { by: 'sam', to: 'd', lines: ['b'] })]); H.deepEq([v.byId.get('c').sums.grat, v.byId.get('d').sums.grat, v.byId.get('d').guests], [150, 450, 0], '15% on both, and nobody is counted twice');
  H.deepEq(C.partyGoes(table(0, [])), Object.assign({}, RULE, { with: 0 }), 'negative control: a table nobody counted says so'); H.eq(C.partyGoes(table(8, [['party', { ppm: 0, reason: 'x' }]])).ppm, 0, 'what a manager took off stays off'); H.eq(C.partyGoes(check([])), null, 'and one without the rule nothing'); H.deepEq(C.partyGoes(table(2, [['party', { ppm: 180000, reason: 'x' }]])), Object.assign({}, RULE, { with: 2, ppm: 180000 }), 'what a manager put on goes along too');
  v = C.fold([on('c', 'open', { by: 'sam', no: '1', taxPpm: 0, party: RULE, set: { kind: 'dinein', guests: 4 } }), on('c', 'item', line('a', 1000)[1]), on('d', 'open', { by: 'sam', no: '2', taxPpm: 0, party: RULE, set: { kind: 'dinein', guests: 4 } }), on('d', 'item', line('b', 1000)[1]), on('c', 'move', { by: 'sam', to: 'd', lines: ['a'], guests: 4 })]); H.eq(v.byId.get('d').sums.grat, 300, 'four and four are eight');
});

H.test('a check that dishes were split off to: a manager\'s rate also on food to go, and guests typed there count from then on (found by the second reviewer)', function () {
  const split = function (c, list) { const p = C.partyGoes(c); return C.fold([fact('open', { by: 'sam', no: '2', taxPpm: 0, party: p, set: { kind: c.kind } }), fact('item', line('z', 1000)[1])].concat((list || []).map(function (l) { return fact(l[0], l[1]); }))).byId.get('c').sums.grat; }, set = function (o) { return ['set', { by: 'sam', set: o }]; };
  H.eq(split(table(2, [set({ kind: 'togo' }), ['party', { ppm: 150000, reason: 'x' }]])), 150, 'to go, with what a manager put on'); H.eq(split(table(8, [])), 150, 'split off from eight'); H.eq(split(table(8, []), [set({ guests: 5 })]), 0, 'and corrected to five: none'); H.eq(split(table(5, []), [set({ guests: 8 })]), 150, 'the other way round too'); H.eq(split(table(8, [['party', { ppm: 0, reason: 'x' }]]), [set({ guests: 9 })]), 0, 'negative control: what a manager said goes before what is typed');
});

H.test('the rate a guest was shown goes with the payment, so what is said of the guests meanwhile, or comes late, never opens a paid check (found by the second reviewer)', function () {
  const food = [line('a', 10000), ['send', { by: 'sam', lines: ['a'] }]], set = function (g) { return ['set', { by: 'sam', set: { guests: g } }]; }, pay = function (cents, party) { return ['pay', Object.assign({ by: 'sam', pay: 'p', how: 'cash', cents: cents, tip: 0 }, party == null ? {} : { party: party })]; };
  H.deepEq(C.partyStamp(table(8, food)), { party: 150000 }, 'what is shown'); H.deepEq(C.partyStamp(table(5, food)), { party: 0 }, 'none is said too'); H.deepEq(C.partyStamp(check(food)), {}, 'negative control: nothing where there is no rule');
  let s = table(8, food.concat([set(5), pay(12500, 150000)])).sums; H.eq([s.state, s.over, s.grat].join(), 'settled,0,1500', 'eight became five while the card was on the reader'); s = table(5, food.concat([set(8), pay(11000, 0)])).sums; H.eq([s.state, s.due, s.grat].join(), 'settled,0,0', 'and five became eight');
  s = table(8, food.concat([set(5), pay(12500)])).sums; H.eq(s.over, 1500, 'negative control: without it the money would be owed back'); s = table(8, food.concat([['party', { ppm: 0, reason: 'x' }], pay(11000, 150000), ['party', { off: true }]])).sums; H.eq(s.due, 1500, 'and a manager can still set it back to the usual');
});

H.test('each payment\'s part belongs to who served the table then and to its own day: nobody takes it afterwards, and what changes later is written down later (found by the second reviewer)', function () {
  const pay = function (n, cents) { return ['pay', { by: 'sam', pay: n, how: 'cash', cents: cents, tip: 0 }]; }, to = function (w) { return ['set', { by: 'sam', set: { server: w } }]; }, of = function (c) { return C.partyIn(c).map(function (x) { return x.who + x.cents; }).join(); }, open = to('sam');
  H.eq(of(table(6, [line('a', 10000), open, pay('p', 12500), to('kim')])), 'sam1500', 'somebody else is put on it after it was paid'); H.eq(of(table(6, [line('a', 10000), open, pay('p', 6250), to('leo'), pay('q', 6250)])), 'sam750,leo750', 'handed over in the middle'); H.eq(of(table(6, [line('a', 10000), open, pay('p', 6250), to('leo'), pay('q', 6250), ['refund', { pay: 'p', refund: 'r', cents: 6250, tip: 0, reason: 'x', forgive: 6250 }]])), 'sam750,leo750,sam-750', 'money that goes back takes it from who had it'); H.eq(of(table(6, [line('a', 10000), to('leo'), pay('p', 12500)])), 'leo1500', 'negative control: handed over before anybody paid');
  const c = table(6, [line('a', 10000), line('b', 5000), pay('p', 18750), ['void', { line: 'b', reason: 'x' }], ['refund', { pay: 'p', refund: 'r', cents: 6250, tip: 0, reason: 'x' }]]), l = C.partyIn(c); H.eq(of(c), 'sam2250,sam-750', 'a dish taken off after it was paid'); H.ok(l[0].at < l[1].at && l[0].at === c.pays[0].at, 'the first day keeps what it had'); H.eq(of(table(6, [line('a', 10000), pay('p', 12500), ['party', { ppm: 0, reason: 'x' }]])), 'sam1500,sam-1500', 'and so does one a manager took off');
  let v = C.fold([fact('open', { by: 'sam', no: '1', taxPpm: 0, party: RULE, set: { kind: 'dinein', guests: 8 } })].concat([line('a', 10000), pay('p', 11500)].map(function (x) { return fact(x[0], x[1]); }), (function () { const o = fact('open', { by: 'sam', no: '2', taxPpm: 0, set: { kind: 'dinein' } }), i = fact('item', line('m', 1000)[1]), m = fact('move', { by: 'sam', to: 'c', lines: ['m'] }); [o, i, m].forEach(function (e) { e.payload.id = e.key = 'd'; }); const t = fact('pay', pay('q', 1150)[1]), y = fact('void', { line: 'm', reason: 'x' }); y.payload.id = y.key = 'd'; return [o, i, m, t, y]; })())); H.eq(of(v.byId.get('c')), 'sam1500,sam150,sam-150', 'dishes that came from another check, and one taken off by way of it'); H.eq(C.partyIn(v.byId.get('c')).reduce(function (n, x) { return n + x.cents; }, 0), 1500, 'and all of it adds up');
});

H.test('what changes after two people served, or a practice card paid a part, is shared by what each payment still holds (found by the second reviewer)', function () {
  const pay = function (n, cents, o) { return ['pay', Object.assign({ by: 'sam', pay: n, how: 'cash', cents: cents, tip: 0 }, o)]; }, to = function (w) { return ['set', { by: 'sam', set: { server: w } }]; }, sum = function (c, by) { const m = {}; C.partyIn(c).forEach(function (x) { const k = by(x); m[k] = (m[k] || 0) + x.cents; }); return m; }, who = function (x) { return x.who; };
  const two = [line('a', 5000), line('b', 5000), to('sam'), pay('p', 11250), to('leo'), pay('q', 1250)], off = ['void', { line: 'b', reason: 'x' }]; H.deepEq(sum(table(6, two), who), { sam: 1350, leo: 150 }, 'as they took it'); H.deepEq(sum(table(6, two.concat([off])), who), { sam: 675, leo: 75 }, 'a dish taken off later costs both their part');
  const twice = [line('a', 10000), to('sam'), pay('p', 12500), to('leo'), pay('q', 12500)]; H.deepEq(sum(table(6, twice), who), { sam: 1500 }, 'taken a second time by mistake: that one holds none of it'); H.deepEq(sum(table(6, twice.concat([['refund', { pay: 'p', refund: 'r', cents: 12500, tip: 0, reason: 'x' }]])), who), { sam: 0, leo: 1500 }, 'negative control: until the first goes back');
  const toy = { how: 'reader', practice: true }, real = function (x) { return x.practice ? 'toy' : 'real'; }; H.deepEq(sum(table(6, [line('a', 5000), line('b', 5000), pay('p', 6250, toy), pay('q', 6250), off, ['void', { line: 'a', reason: 'x' }]]), real), { toy: 0, real: 0 }, 'and practice stays with practice'); H.deepEq(sum(table(6, [line('a', 10000), pay('p', 6250, toy), pay('q', 6250)]), real), { toy: 750, real: 750 }, 'negative control');
});

H.test('dishes split off, the guests put right on both checks, and all of it moved back: nobody is counted twice (found by the second reviewer)', function () {
  const back = function (first, now) { let k = C.fold([fact('open', { by: 'sam', no: '1', taxPpm: 0, party: RULE, set: { kind: 'dinein', guests: first } }), fact('item', line('a', 10000)[1]), fact('item', line('b', 10000)[1])]).byId.get('c'); const mk = function (type, id, p) { const e = fact(type, p); e.payload.id = e.key = id; return e; }, goes = C.partyGoes(k); return C.fold([fact('open', { by: 'sam', no: '1', taxPpm: 0, party: RULE, set: { kind: 'dinein', guests: first } }), fact('item', line('a', 10000)[1]), fact('item', line('b', 10000)[1]), mk('open', 'd', { by: 'sam', no: '2', taxPpm: 0, party: goes, set: { kind: 'dinein' } }), fact('move', { by: 'sam', to: 'd', lines: ['b'] }), fact('set', { by: 'sam', set: { guests: now } }), mk('set', 'd', { by: 'sam', set: { guests: now } })].concat(back.half ? [] : [mk('move', 'd', { by: 'sam', to: 'c', lines: ['b'] })])).byId; };
  back.half = true; let v = back(8, 9); H.deepEq([C.partyOf(v.get('d')), v.get('d').guests, v.get('d').sums.grat], [9, 0, 1500], 'the new check knows nine, and does not count them once more'); v = back(0, 8); H.deepEq([C.partyOf(v.get('d')), v.get('d').guests], [8, 0], 'also when nobody was counted at first'); back.half = false; v = back(8, 9); H.deepEq([v.get('c').guests, v.get('c').sums.gratPpm], [9, 150000], 'nine again, not eighteen'); v = table(5, [line('a', 1000), ['set', { by: 'sam', set: { guests: 7 } }]]); H.eq(v.guests, 7, 'negative control: on a check of its own it is the guests');
});

H.test('with a gratuity the seats, what was forgiven and what came in of it add up to the cent, over many checks', function () {
  let r = 11; const rnd = function (n) { r = (r * 48271) % (2 ** 31 - 1); return r % n; }; let whole = 0, cut = 0, seats2 = 0;
  for (let k = 0; k < 800; k++) {
    const list = Array.from({ length: 1 + rnd(7) }, function (_, i) { return line('l' + i, rnd(2500), Object.assign({ qty: 1 + rnd(3), taxed: rnd(4) > 0 }, rnd(4) ? { seat: 1 + rnd(4) } : {})); }); if (rnd(2)) list.push(['deal', { ppm: 1 + rnd(900000), reason: 'x' }]); let c = table(6 + rnd(8), list, { taxed: !!rnd(2) }, rnd(120000)); const total = c.sums.total, n = 1 + rnd(3), t = function (l, f) { return l.reduce(function (a, b) { return a + f(b); }, 0); };
    C.allot(total, new Array(n).fill(1)).forEach(function (x, i) { if (x) list.push(['pay', { by: 'sam', pay: 'p' + i, how: 'cash', cents: x, tip: 0 }]); if (x && !rnd(3)) { const b = 1 + rnd(x); list.push(['refund', { pay: 'p' + i, refund: 'r' + i, cents: b, tip: 0, reason: 'x', forgive: rnd(2) ? b : 0 }]); cut++; } }); c = table(c.guests, list, { taxed: c.party.taxed }, c.taxPpm); const s = c.sums, seats = C.bySeat(c), parts = C.partyIn(c);
    if (s.goods + s.grat + s.tax !== s.total || (seats.length && t(seats, function (z) { return z.total; }) !== s.total) || Math.max(0, s.total - s.forgiven) - s.paid !== s.due - s.over) H.ok(false, 'check ' + k + ' does not add up: ' + JSON.stringify(s)); if (seats.length) seats2++;
    const got = t(parts, function (x) { return x.cents; }), all = s.total ? Math.round(s.grat * Math.min(s.total, Math.max(0, s.paid)) / s.total) : 0; if (got !== all || got > s.grat || got < 0) H.ok(false, 'check ' + k + ': came in ' + got + ' of ' + s.grat + ', and it should be ' + all); if (!c.refunds.length && got !== s.grat) H.ok(false, 'paid in full, and not all of it is there'); if (s.grat) whole++;
  } H.ok(whole > 600 && cut > 200 && seats2 > 500, 'negative control: nearly all had one, and many had money given back: ' + [whole, cut, seats2]);
});

H.test('who gets it and when: the server of the check, as the money comes in; practice money is no money', function () {
  const c = table(6, [line('a', 10000), ['set', { by: 'sam', set: { server: 'kim' } }], ['pay', { by: 'sam', pay: 'p', how: 'cash', cents: 6250, tip: 300 }], ['pay', { by: 'sam', pay: 'q', how: 'reader', cents: 6250, tip: 0, practice: true }], ['refund', { pay: 'p', refund: 'r', cents: 6250, tip: 0, reason: 'x' }]]);
  H.deepEq(C.partyIn(c).map(function (x) { return [x.who, x.cents, x.practice]; }), [['kim', 750, false], ['kim', 750, true], ['kim', -750, false]], 'half with each payment, and out again with the money given back'); H.deepEq(C.partyIn(table(6, [line('a', 10000)])), [], 'negative control: nothing before anybody paid'); H.deepEq(C.partyIn(check([line('a', 100), ['pay', { by: 'sam', pay: 'p', how: 'cash', cents: 100, tip: 0 }]])), [], 'negative control: a check without one');
});

H.testAsync('the gratuity of a large party is taken off or put on only by a manager with a PIN, and every screen says the same', function () { return shop(async function (x) {
  await x.put(x.A, 'check.open', { id: 'c1', by: 'sam', no: 'A1', taxPpm: 100000, party: RULE, set: { kind: 'dinein', table: '8', guests: 8 } }, 'sam'); await x.ring(x.A, 'c1', 'a', 10000, 'sam'); H.eq((await x.now(x.B)).byId.get('c1').sums.total, 12500, 'the other screen has it'); const off = { id: 'c1', ppm: 0, reason: 'Long wait' }; await x.pass(x.A, 'sam');
  H.ok(!(await x.put(x.A, 'check.party', off, 'sam')), 'a server does not take it off'); H.ok(!(await x.put(x.A, 'check.party', off, 'mgr')), 'nor a manager without the PIN'); H.eq((await x.now(x.B)).byId.get('c1').sums.grat, 1500, 'it is still there'); await x.pass(x.A, 'mgr'); H.ok(await x.put(x.A, 'check.party', off, 'mgr'), 'negative control: with it'); H.eq((await x.now(x.B)).byId.get('c1').sums.total, 11000, 'and it is gone on every screen'); const live = C.live(); live.feed(x.B.shown()); H.eq(live.view().byId.get('c1').sums.total, 11000, 'also where checks are kept up one by one');
}); });

H.test('the door refuses what makes no sense', function () {
  const T = makeStation({ id: 'lone' }), no = function (type, p) { try { T.record(type, 'c', p, { actor: 'sam' }); return false; } catch (e) { return true; } }, it = { id: 'c', by: 'sam', line: 'l', item: 'i', name: 'x', cents: 100, qty: 1 }, pay = { id: 'c', by: 'sam', pay: 'p', how: 'cash', cents: 100, tip: 0 };
  [{ cents: 1.5 }, { cents: -1 }, { cents: '1' }, { qty: 0 }, { qty: 1.5 }, { seat: 0 }, { mods: [{ name: 'x', cents: 0.5 }] }, { mods: [{ name: 'x', cents: 1, more: 1 }] }, { line: '__proto__' }, { by: undefined }, { card: '4111' }].forEach(function (m) { H.ok(no('check.item', Object.assign({}, it, m)), 'a line with ' + JSON.stringify(m)); }); H.ok(!no('check.item', it), 'negative control: a good line');
  [{ how: 'card' }, { cents: 0 }, { tip: -1 }, { given: 50 }, { how: 'machine', given: 100 }, { cents: 100.5 }].forEach(function (m) { H.ok(no('check.pay', Object.assign({}, pay, m)), 'a payment with ' + JSON.stringify(m)); }); H.ok(!no('check.pay', pay), 'negative control: a good payment');
  H.ok(no('check.open', { id: 'c', by: 'sam', no: '1', taxPpm: 0.0825, set: { kind: 'dinein' } }), 'a tax rate that is not in millionths'); H.ok(no('check.void', { id: 'c', line: 'l', reason: ' ' }), 'a line taken off with no reason'); H.ok(no('check.send', { id: 'c', by: 'sam', lines: ['a', 'a'] }), 'one line twice'); H.ok(no('check.set', { id: 'c', by: 'sam', set: { taxPpm: 0 } }), 'a tax rate changed afterwards');
  H.ok(no('menu.set', { item: 'i', set: { cents: 9.99 } }) && no('menu.set', { item: 'i', set: { choices: [{ name: 'x', min: 2, max: 1, options: [{ name: 'a', cents: 0 }] }] } }), 'a menu price in dollars, and choices nobody could make');
  const open = function (party) { return no('check.open', { id: 'c', by: 'sam', no: '1', taxPpm: 0, party: party, set: { kind: 'dinein' } }); }, st = function (g, m) { return { guests: g, ppm: m }; }; [{}, null, { steps: [], taxed: false }, { steps: [st(6, 150000)] }, { steps: [st(0, 150000)], taxed: false }, { steps: [st(6, 0)], taxed: false }, { steps: [st(6, 500001)], taxed: false }, { steps: [st(6, 0.15)], taxed: false }, { steps: [st(6, 150000), st(6, 200000)], taxed: false }, { steps: [st(8, 150000), st(6, 200000)], taxed: false }, { steps: [st(1, 1), st(2, 2), st(3, 3), st(4, 4)], taxed: false }, { steps: [st(6, 150000)], taxed: false, with: -1 }, { steps: [st(6, 150000)], taxed: false, more: 1 }].forEach(function (y) { H.ok(open(y), 'a rule for large parties like ' + JSON.stringify(y)); }); H.ok(open(Object.assign({ ppm: -1 }, RULE)) && open(Object.assign({ ppm: 500001 }, RULE)) && !open(RULE) && !open(Object.assign({ with: 8, ppm: 0 }, RULE)), 'negative control: good ones'); H.ok(no('check.pay', Object.assign({ party: 0.18 }, pay)) && no('check.pay', Object.assign({ party: 500001 }, pay)) && !no('check.pay', Object.assign({ party: 0 }, pay)), 'the rate beside a payment');
  [{ ppm: 0 }, { reason: 'x' }, { ppm: 500001, reason: 'x' }, { ppm: -1, reason: 'x' }, { ppm: 0.2, reason: 'x' }, { off: false }, { off: true, ppm: 0 }].forEach(function (d) { H.ok(no('check.party', Object.assign({ id: 'c' }, d)), 'a gratuity like ' + JSON.stringify(d)); }); H.ok(!no('check.party', { id: 'c', ppm: 0, reason: 'x' }), 'negative control: none, and why');
  [{ ppm: 100000 }, { reason: 'x' }, { ppm: 1, cents: 1, reason: 'x' }, { ppm: 1000001, reason: 'x' }, { cents: 0, reason: 'x' }, { off: false }, { off: true, cents: 5 }].forEach(function (d) { H.ok(no('check.deal', Object.assign({ id: 'c' }, d)), 'a discount like ' + JSON.stringify(d)); }); H.ok(no('menu.deal', { deal: 'd', set: { days: [1, 1] } }) && no('menu.deal', { deal: 'd', set: { from: 1440 } }) && !no('menu.deal', { deal: 'd', set: { from: 960, until: 1080, ppm: 200000, days: [1, 2], categories: ['Beer'], name: 'Happy hour' } }), 'hours that are none; negative control: a happy hour');
});

H.done();
