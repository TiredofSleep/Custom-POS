'use strict';
/* @facts @proof @settings @tax — THE SETTINGS MODULE (facts/modules/settings.js), over real HTTP against facts/server.js: a tax rate set on one computer is on the
   others; two people who change different settings both keep their change; only someone with the "settings" right, with a PIN the hub checked, may change one;
   a rule for when a sale counts starts today, never earlier; a made-up setting or a wild value is refused.
   Negative controls: the same change is refused without the pass and admitted with it; a computer that never asked the hub still has nothing.
   This repo's own file.   node facts/test/settings-module.test.js */
const H = require('./harness');
const fs = require('fs'), os = require('os'), path = require('path');
const { makeStation } = require('../core/station');
const { httpHub } = require('../sync/http');
const sync = require('../sync/sync');
const { startHubServer } = require('../server');
const S = require('../modules/staff'), SET = require('../modules/settings');
const ADMIN = 'test-operator-key-settings-00001', PINS = { own: '1234', mgr: '2345', clk: '3456' };
const post = async function (url, body, head) { return (await fetch(url, { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, head), body: JSON.stringify(body) })).json(); };

/* @proof — a hub with an owner, a manager and a clerk, and computers that can ask it for a pass; closed and removed after */
async function shop(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-set-')), srv = await startHubServer({ db: path.join(dir, 'facts.db'), adminKey: ADMIN, modules: [S.STAFF, SET.SETTINGS], grantSecret: require('crypto').randomBytes(16).toString('hex'), notify: function () {} });
  const computer = async function (id) {
    const lines = []; let access = null; const T = makeStation({ id: id, persist: { load: function () { return JSON.parse(JSON.stringify(lines)); }, append: function (r) { lines.push(JSON.parse(JSON.stringify(r))); }, loadAccess: function () { return access; }, saveAccess: function (a) { access = a; } } });
    T.setAccess((await post(srv.url + '/v2/admin/enroll', { station: id }, { 'x-custompos-admin': ADMIN })).token); T.remote = httpHub(srv.url); T.passes = {};
    T.setTransport(function (b) { b.grants = T.passes; return T.remote.receive(b); }); return T;
  };
  const put = async function (T, type, key, p, actor) { const e = T.record(type, key, p, { actor: actor }); for (let i = 0; i < 300 && T.inFlight; i++) await new Promise(function (r) { setTimeout(r, 10); }); return !!T.log.get(e.id).pos; };
  const pass = async function (T, who, pin) { const r = await post(srv.url + '/v2/pin-grant', { token: T.accessToken, empId: who, pin: pin || PINS[who] }); T.passes = {}; if (r.grant) T.passes[who] = r.grant; return !!r.grant; };
  const now = async function (T) { await sync.pullAsync(T, T.remote); return SET.fold(T.log.all()); };
  try {
    const A = await computer('office'), B = await computer('counter');
    H.ok(await put(A, 'employee.set', 'own', { empId: 'own', set: { name: 'Ola', role: 'owner', pin: S.pinRecordSync(PINS.own) } }, null), 'the owner is on staff'); await pass(A, 'own');
    await put(A, 'employee.set', 'mgr', { empId: 'mgr', set: { name: 'Mo', role: 'manager', pin: S.pinRecordSync(PINS.mgr) } }, 'own'); await put(A, 'employee.set', 'clk', { empId: 'clk', set: { name: 'Cam', role: 'staff', pin: S.pinRecordSync(PINS.clk) } }, 'own'); A.passes = {};
    await fn({ A: A, B: B, put: put, pass: pass, now: now, set: function (T, s, who) { return put(T, 'settings.set', 'shop', { set: s }, who); } });
  } finally { await srv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
}
/* @proof — the start of the day this moment is in */
function today() { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }

H.section('settings module · one set of settings for the whole shop');

H.testAsync('a change on one computer is on the other; two different changes both stand; the later one decides one setting', function () {
  return shop(async function (x) {
    await x.pass(x.A, 'own');
    H.ok(await x.put(x.A, 'employee.set', 'mgr', { empId: 'mgr', set: { perms: { settings: true } } }, 'own') && await x.pass(x.B, 'mgr'), 'the owner lets this manager change settings');
    H.eq((await x.now(x.B)).n, 0, 'nothing is shared until someone changes something');
    H.ok(await x.set(x.A, { taxRate: 0.0825 }, 'own') && await x.set(x.B, { bizName: 'Corner Shop' }, 'mgr'), 'the office sets the tax, the counter the name');
    H.deepEq((await x.now(x.A)).set, { taxRate: 0.0825, bizName: 'Corner Shop' }, 'the office has both'); H.deepEq((await x.now(x.B)).set, { taxRate: 0.0825, bizName: 'Corner Shop' }, 'and so has the counter');
    H.ok(await x.set(x.B, { taxRate: 0.09 }, 'mgr'), 'the rate changes again'); const v = await x.now(x.A); H.eq(v.set.taxRate, 0.09, 'the later rate stands'); H.eq(v.last.by, 'mgr', 'and who changed it is kept');
    H.ok(await x.set(x.A, { logo: 'data:image/png;base64,AAAA' }, 'own') && await x.set(x.A, { logo: null }, 'own'), 'a logo is set and taken away'); H.eq((await x.now(x.B)).set.logo, null, 'and it is gone on the counter too');
  });
});

H.testAsync('only someone with the right, with a PIN the hub checked, changes a setting', function () {
  return shop(async function (x) {
    H.ok(!(await x.set(x.A, { taxRate: 0 }, 'own')), 'the owner\'s name without the PIN is refused');
    H.ok(!(await x.pass(x.A, 'own', '9999')) && !(await x.set(x.A, { taxRate: 0 }, 'own')), 'a wrong PIN gets no pass');
    H.ok(await x.pass(x.A, 'clk') && !(await x.set(x.A, { taxRate: 0 }, 'clk')), 'a clerk with their own PIN is refused');
    H.ok(await x.pass(x.A, 'mgr') && !(await x.set(x.A, { taxRate: 0 }, 'mgr')), 'and so is a manager, until the owner allows it');
    H.ok(!(await x.set(x.A, { taxRate: 0 }, null)), 'and so is nobody at all'); H.eq((await x.now(x.B)).n, 0, 'the counter has seen none of it');
    H.ok(await x.pass(x.A, 'own') && await x.set(x.A, { taxRate: 0.1 }, 'own'), 'negative control: with the PIN the hub checked, it is taken');
  });
});

H.testAsync('a rule for when a sale counts starts today: it cannot reach back into days that are over', function () {
  return shop(async function (x) {
    await x.pass(x.A, 'own'); const day = 86400000;
    H.ok(!(await x.set(x.A, { saleRule: { rule: 'cash', from: today() - 40 * day } }, 'own')), 'last month is refused'); H.ok(!(await x.set(x.A, { saleRule: { rule: 'cash', from: today() + 3 * day } }, 'own')), 'and so is a day to come');
    H.ok(await x.set(x.A, { saleRule: { rule: 'cash', from: today() } }, 'own') && await x.set(x.A, { saleRule: { rule: 'completed', from: today() } }, 'own'), 'today is taken, and changed again the same day');
    H.deepEq((await x.now(x.B)).rules, [{ from: today(), rule: 'completed' }], 'one rule for today, the later one');
  });
});

H.test('the door refuses a setting that is not one, and a value that makes no sense', function () {
  const T = makeStation({ id: 'lone' }), no = function (set, more) { let why = null; try { T.record('settings.set', 'shop', Object.assign({ set: set }, more), { actor: 'own' }); } catch (e) { why = e.message; } return why; };
  [{}, { cardKey: 'x' }, { taxRate: 8.25 }, { taxRate: -0.1 }, { taxRate: '0.08' }, { taxRate: NaN }, { taxIncluded: 'yes' }, { bizName: '  ' }, { brandColor: 'red' }, { logo: 'https://example.com/x.png' }, { logo: 'data:image/png;base64,' + 'A'.repeat(SET.LOGO_MAX) }, { tipPresets: [0] }, { tipPresets: 'x' }, { partyTips: { steps: [{ guests: 6, ppm: 15 }] } }, { partyTips: { steps: [{ guests: 8, ppm: 150000 }, { guests: 6, ppm: 200000 }], taxed: false } }, { partyTips: { steps: [{ guests: 6, ppm: 600000 }], taxed: false } }, { partyTips: { steps: [{ guests: 6, ppm: 150000 }], taxed: false, with: 8 } }, { saleRule: { rule: 'never', from: 1 } }, { constructor: 1 }]
    .forEach(function (s) { H.ok(no(s), 'refused: ' + JSON.stringify(s).slice(0, 60)); });
  H.ok(no({ taxRate: 0.1 }, { note: 'x' }), 'refused: anything beside what changed');
  H.eq(no({ taxRate: 0.0825, taxIncluded: false, bizName: 'Shop', brandColor: '#1f6feb', logo: null, tipPresets: [], targetLaborPct: 28, partyTips: { steps: [{ guests: 6, ppm: 150000 }, { guests: 10, ppm: 200000 }], taxed: true } }) || no({ partyTips: { steps: [], taxed: false } }), null, 'negative control: a full, sensible change is taken');
});

H.test('the fold gives the same answer in any order of arrival', function () {
  const T = makeStation({ id: 'lone2' }); [{ taxRate: 0.1 }, { bizName: 'A' }, { taxRate: 0.2, bizName: 'B' }, { saleRule: { rule: 'cash', from: 5 } }, { saleRule: { rule: 'completed', from: 3 } }].forEach(function (s) { T.record('settings.set', 'shop', { set: s }, { actor: 'own' }); });
  const all = T.log.all(), v = SET.fold(all); H.deepEq(v.set, { taxRate: 0.2, bizName: 'B' }, 'the latest of each'); H.deepEq(v.rules, [{ from: 3, rule: 'completed' }, { from: 5, rule: 'cash' }], 'the rules in order of the day they start');
  H.deepEq(SET.fold(all.slice().reverse()), v, 'and the same backwards');
});

H.done();
