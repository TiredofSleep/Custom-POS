'use strict';
/* @facts @proof @money @payroll — SHARING TIPS (facts/modules/tips.js): the split to the cent, then who may close a day and what the hub refuses, over real HTTP against facts/server.js. Each rule has
   its own negative control beside it.   node facts/test/tips-module.test.js */
const H = require('./harness');
const fs = require('fs'), os = require('os'), path = require('path');
const { makeStation } = require('../core/station'), { httpHub } = require('../sync/http'), { startHubServer } = require('../server');
const S = require('../modules/staff'), T = require('../modules/tips');
const ADMIN = 'test-operator-key-tips-000001', PINS = { own: '4821', mgr: '5930', sam: '6147' };
/* @proof — one POST to the hub */
async function post(url, body, headers) { const r = await fetch(url, { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, headers || {}), body: JSON.stringify(body) }); return r.json(); }
/* @proof — somebody who worked */
const p = function (emp, job, minutes, tips, boss) { return { emp: emp, job: job, minutes: minutes, tips: tips, boss: !!boss }; }, sum = function (l, k) { return l.reduce(function (n, x) { return n + x[k]; }, 0); };

H.section('restaurant · sharing tips');

H.test('the split: hours times points, to the cent; managers stay out of it; and when nobody gets a share nobody gives', function () {
  const rule = { give: 100, points: [{ job: 'server', n: 2 }, { job: 'cook', n: 1 }] }, l = T.share(rule, [p('a', 'server', 300, 10000), p('b', 'server', 150, 2000), p('c', 'cook', 300, 0), p('m', 'server', 600, 1500, true), p('d', 'host', 300, 0)]);
  H.deepEq(l.map(function (x) { return [x.emp, x.own, x.gave, x.got]; }), [['a', 10000, 10000, 6000], ['b', 2000, 2000, 3000], ['c', 0, 0, 3000], ['m', 1500, 0, 0]], '$120 over 600, 300 and 300: the manager keeps their own and gets nothing, and a job without points gets nothing');
  H.deepEq(T.share(Object.assign({}, rule, { give: 20 }), [p('a', 'server', 60, 1000), p('c', 'cook', 60, 0)]).map(T.has), [933, 67], 'a fifth goes in'); H.deepEq(T.share(rule, [p('a', 'host', 60, 1000)]).map(T.has), [1000], 'nobody who gets a share was there: it stays theirs'); H.deepEq(T.share({ give: 0, points: [] }, [p('a', 'server', 60, 1000), p('c', 'cook', 60, 0)]).map(T.has), [1000], 'negative control: without a pool everybody keeps their own'); H.deepEq(T.share(rule, [p('a', 'server', 60, -300), p('c', 'cook', 60, 500)]).map(function (x) { return x.gave; }), [0, 500], 'who gave more back than they took puts nothing in');
  let n = 11, bad = 0; const rnd = function (k) { n = (n * 48271) % 2147483 + 1; return n % k; }; for (let i = 0; i < 5000; i++) { const all = Array.from({ length: 1 + rnd(9) }, function (x, k) { return p('e' + k, ['server', 'cook', 'host', ''][rnd(4)], rnd(700), rnd(30000) - 500, rnd(9) === 0); }), s = T.share({ give: rnd(101), points: rule.points }, all); if (sum(s, 'gave') !== sum(s, 'got') || s.some(function (x) { return x.gave < 0 || x.got < 0; }) || s.reduce(function (t, x) { return t + T.has(x); }, 0) !== all.reduce(function (t, x) { return t + x.tips; }, 0) || T.vDay({ day: '2026-12-29', lines: s })) bad++; } H.eq(bad, 0, 'five thousand days: no cent is lost, and the hub would take each');
});

H.testAsync('only who does the pay closes a day or says how tips are shared; what does not come out even is refused, and so is a manager\'s share', async function () {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-tip-')), srv = await startHubServer({ db: path.join(dir, 'facts.db'), adminKey: ADMIN, modules: [S.STAFF, require('../modules/menu').MENU, require('../modules/checks').CHECKS, T.TIPS], grantSecret: require('crypto').randomBytes(16).toString('hex'), notify: function () {} });
  try {
    let access = null, why = ''; const passes = {}, t = makeStation({ id: 'office', persist: { load: function () { return []; }, append: function () {}, loadAccess: function () { return access; }, saveAccess: function (a) { access = a; } } }); t.setAccess((await post(srv.url + '/v2/admin/enroll', { station: 'office' }, { 'x-custompos-admin': ADMIN })).token); const hub = httpHub(srv.url); t.setTransport(function (b) { b.grants = passes; return hub.receive(b); });
    const put = async function (type, q, who) { const e = t.record(type, q.empId || q.day || 'rule', q, { actor: who }); for (let i = 0; i < 300 && t.inFlight; i++) await new Promise(function (r) { setTimeout(r, 5); }); why = (t.failures.filter(function (y) { return y.id === e.id; }).pop() || {}).reason || ''; return !!t.log.get(e.id).pos; }, pass = async function (who) { passes[who] = (await post(srv.url + '/v2/pin-grant', { token: t.accessToken, empId: who, pin: PINS[who] })).grant; };
    for (const w of [['own', 'owner'], ['mgr', 'manager'], ['sam', 'staff'], ['kim', 'staff']]) { await put('employee.set', { empId: w[0], set: { name: w[0], role: w[1], pin: S.pinRecordSync(PINS[w[0]] || '7258') } }, w[0] === 'own' ? null : 'own'); if (w[0] === 'own') await pass('own'); } await pass('sam');
    const rule = { give: 50, points: [{ job: 'cook', n: 1 }] }, line = function (emp, own, gave, got) { return { emp: emp, own: own, gave: gave, got: got }; }, day = function (l) { return { day: '2026-12-29', lines: l }; }; H.ok(!(await put('tips.rule', rule, 'sam')), 'a server does not say how tips are shared'); H.ok(await put('tips.rule', rule, 'own'), 'negative control: the owner does');
    H.ok(!(await put('tips.day', day([line('sam', 1000, 0, 0)]), 'sam')), 'nor closes a day'); H.ok(!(await put('tips.day', day([line('sam', 1000, 500, 0), line('mgr', 0, 0, 500)]), 'own')) && /managers and owners/.test(why), 'a manager gets nothing out of it'); H.ok(!(await put('tips.day', day([line('sam', 1000, 500, 0), line('ghost', 0, 0, 500)]), 'own')) && /does not work here/.test(why), 'nor somebody nobody knows'); H.ok(await put('tips.day', day([line('sam', 1000, 500, 0), line('kim', 0, 0, 500)]), 'own'), 'negative control: a right one is taken'); H.ok(await put('tips.day', day([line('sam', 1200, 600, 0), line('kim', 0, 0, 600)]), 'own'), 'and closed again'); H.eq(T.fold(srv.hub.facts()).days.get('2026-12-29').lines[0].own, 1200, 'the latest one stands');
  } finally { await srv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});

H.test('the door refuses what makes no sense', function () {
  const no = function (type, q) { return !!(type === 'tips.day' ? T.vDay : T.vRule)(q); }, l = { emp: 'a', own: 100, gave: 50, got: 50 }; [{ give: 101, points: [] }, { give: 10, points: [] }, { give: 1.5, points: [] }, { give: 10, points: [{ job: 'x', n: 0 }] }, { give: 10, points: [{ job: 'x', n: 1 }, { job: 'x', n: 2 }] }, { give: 0, points: [], x: 1 }].forEach(function (q) { H.ok(no('tips.rule', q), JSON.stringify(q)); }); H.ok(!no('tips.rule', { give: 0, points: [] }), 'negative control: everybody keeps their own');
  [{ day: '2026-13-01', lines: [l] }, { day: '2026-12-01', lines: [Object.assign({}, l, { got: 49 })] }, { day: '2026-12-01', lines: [l, l] }, { day: '2026-12-01', lines: [Object.assign({}, l, { gave: 101, got: 101 })] }, { day: '2026-12-01', lines: [Object.assign({}, l, { emp: 'constructor' })] }].forEach(function (q) { H.ok(no('tips.day', q), JSON.stringify(q)); }); H.ok(!no('tips.day', { day: '2026-12-01', lines: [l] }), 'negative control: a day');
});
H.done();
