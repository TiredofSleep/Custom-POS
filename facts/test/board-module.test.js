'use strict';
/* @facts @proof @booking @employee — THE BOARD MODULE (facts/modules/board.js), over real HTTP against facts/server.js: a call for help made at one computer is on the other; an
   appointment changed in two places keeps both changes; nothing malformed gets in. Negative control: a hub without the module refuses the same facts.
   This repo's own file.   node facts/test/board-module.test.js */
const H = require('./harness');
const fs = require('fs'), os = require('os'), path = require('path');
const { makeStation } = require('../core/station');
const { httpHub } = require('../sync/http');
const sync = require('../sync/sync');
const { startHubServer } = require('../server');
const S = require('../modules/staff'), B = require('../modules/board');
const ADMIN = require('crypto').randomBytes(16).toString('hex');

/* @proof — a hub with these modules and computers joined to it; closed and removed after */
async function shop(modules, fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-board-')), srv = await startHubServer({ db: path.join(dir, 'facts.db'), adminKey: ADMIN, modules: modules, grantSecret: ADMIN, notify: function () {} });
  const computer = async function (id) {
    let access = null; const lines = [], T = makeStation({ id: id, persist: { load: function () { return JSON.parse(JSON.stringify(lines)); }, append: function (r) { lines.push(JSON.parse(JSON.stringify(r))); }, loadAccess: function () { return access; }, saveAccess: function (a) { access = a; } } });
    const r = await (await fetch(srv.url + '/v2/admin/enroll', { method: 'POST', headers: { 'content-type': 'application/json', 'x-custompos-admin': ADMIN }, body: JSON.stringify({ station: id }) })).json();
    T.setAccess(r.token); T.remote = httpHub(srv.url); T.setTransport(function (b) { return T.remote.receive(b); }); return T;
  };
  const put = async function (T, type, p) { const e = T.record(type, p.id, p, {}); for (let i = 0; i < 300 && T.inFlight; i++) await new Promise(function (r) { setTimeout(r, 10); }); return !!T.log.get(e.id).pos; };
  const now = async function (T) { await sync.pullAsync(T, T.remote); return B.fold(T.log.all()); };
  try { await fn({ a: await computer('counter'), b: await computer('office'), put: put, now: now }); } finally { await srv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
}
const REPORT = { id: 'r1', kind: 'Needs help now', name: 'Ann', note: '', urgent: true, ts: 1700000000000 };

H.section('board module · what the whole shop must see');

H.testAsync('a call for help is on the other computer, once, and stays after it was seen', function () {
  return shop([S.STAFF, B.BOARD], async function (x) {
    H.ok(await x.put(x.a, 'safety.report', REPORT), 'taken with no PIN'); let v = (await x.now(x.b)).reports; H.eq(v.length, 1, 'the office has it'); H.eq(v[0].name + v[0].urgent + v[0].ack, 'Anntruefalse', 'who, urgent, not seen yet');
    H.ok(await x.put(x.b, 'safety.seen', { id: 'r1' }), 'the office has seen it'); await x.put(x.b, 'safety.report', Object.assign({}, REPORT, { name: 'Bob', urgent: false }));
    v = (await x.now(x.a)).reports; H.eq(v.length, 1, 'still one'); H.eq(v[0].name + v[0].ack, 'Anntrue', 'the first words stand, and it is seen');
  });
});

H.testAsync('an appointment changed in two places keeps both changes; one taken off is kept as removed', function () {
  return shop([S.STAFF, B.BOARD], async function (x) {
    await x.put(x.a, 'booking.set', { id: 'b1', set: { name: 'Dana', service: 'cut', date: '2026-05-31', time: '09:30', staff: 'Alex', status: 'BOOKED' } }); await x.now(x.b);
    await x.put(x.b, 'booking.set', { id: 'b1', set: { time: '10:00' } }); await x.put(x.a, 'booking.set', { id: 'b1', set: { staff: 'Sam' } });
    H.deepEq((await x.now(x.b)).bookings, [{ id: 'b1', name: 'Dana', service: 'cut', date: '2026-05-31', time: '10:00', staff: 'Sam', status: 'BOOKED' }], 'the new time and the new person');
    await x.put(x.b, 'booking.set', { id: 'b1', set: { status: 'REMOVED' } }); H.eq((await x.now(x.a)).bookings[0].status, 'REMOVED', 'taken off, still there to read');
  });
});

H.testAsync('negative control: a hub without the module takes neither', function () {
  return shop([S.STAFF], async function (x) { H.ok(!(await x.put(x.a, 'safety.report', REPORT)), 'the report is refused'); H.eq((await x.now(x.b)).reports.length, 0, 'and the office has nothing'); });
});

H.testAsync('one computer cannot fill the others: so many reports and appointments in an hour and no more, and the next computer is still heard', function () {
  return shop([S.STAFF, B.BOARD], async function (x) {
    const send = async function (T, n, type, f) { const es = []; for (let i = 0; i < n; i++) es.push(T.record(type, 'k' + i, f(i), {})); for (let i = 0; i < 1500 && (T.inFlight || es.some(function (e) { return !T.log.get(e.id).pos; }) && i < 400); i++) await new Promise(function (r) { setTimeout(r, 10); }); return es.filter(function (e) { return T.log.get(e.id).pos; }).length; };
    H.eq(await send(x.a, B.A_HOUR['safety.report'] + 20, 'safety.report', function (i) { return Object.assign({}, REPORT, { id: 'f' + i }); }), B.A_HOUR['safety.report'], 'reports stop at the limit');
    H.ok(await x.put(x.b, 'safety.report', Object.assign({}, REPORT, { id: 'real' })), 'the other computer\'s call for help gets through'); H.ok((await x.now(x.b)).reports.some(function (r) { return r.id === 'real'; }), 'and is there');
  });
});

H.test('the door refuses what is malformed', function () {
  const T = makeStation({ id: 'lone' }), no = function (type, p) { try { T.record(type, 'k', p, {}); return false; } catch (e) { return true; } }, b = function (set, more) { return no('booking.set', Object.assign({ id: 'b', set: set }, more)); };
  [{ id: '__proto__' }, { kind: '' }, { urgent: 'yes' }, { ts: 'now' }, { note: 'x'.repeat(1001) }, { extra: 1 }].forEach(function (o) { H.ok(no('safety.report', Object.assign({}, REPORT, o)), 'refused: ' + JSON.stringify(o).slice(0, 40)); });
  [{}, { date: '31/05/2026' }, { date: '2026-13-01' }, { time: '9:30' }, { time: '24:00' }, { status: 'GONE' }, { price: 5 }, { service: '' }].forEach(function (s) { H.ok(b(s), 'refused: ' + JSON.stringify(s)); });
  H.ok(b({ time: '09:30' }, { x: 1 }) && !b({ time: '09:30' }), 'nothing beside it, and a good one passes');
});

H.done();
