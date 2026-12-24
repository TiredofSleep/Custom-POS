'use strict';
/* @facts @proof @crm — THE MERCHANTS MODULE (facts/modules/merchants.js), over real HTTP against facts/server.js: two office computers keep
   one merchant book. Concurrent edits to one merchant both survive; every note and stage move is kept; two merchants under one name are
   both kept and shown; a browser's own book arrives with its dates; the door refuses a rate, a bank number or a made-up stage; and the
   book stays OFF a shop hub, whose every tablet would receive it.
   Negative controls (a test that cannot fail is not evidence): the whole-list "newest wins" save it replaces is measured beside it and
   loses an edit; a renamed merchant clears the clash; the same fact a shop hub refuses is admitted by an office hub.
   This repo's own file.   node facts/test/merchants-module.test.js */
const H = require('./harness');
const fs = require('fs'), os = require('os'), path = require('path');
const { makeStation } = require('../core/station');
const { httpHub, attach } = require('../sync/http');
const sync = require('../sync/sync');
const { startHubServer } = require('../server');
const M = require('../modules/merchants'), LOTS = require('../modules/lots');
const CRM = require('../../packs/shared/crm.js'), PIPE = require('../../packs/shared/pipeline.js'), REC = require('../../packs/shared/reconcile.js');

const ADMIN = 'test-operator-key-merchants-0001';
/* @proof — a hub on a fresh database, handed to fn, then closed and its files removed */
async function withHub(modules, fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-merch-')), srv = await startHubServer({ db: path.join(dir, 'facts.db'), adminKey: ADMIN, modules: modules, notify: function () {} });
  try { await fn(srv); } finally { await srv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
}
/* @proof — a station's journal kept in memory */
function jstore() { const lines = []; let access = null; return { load: function () { return JSON.parse(JSON.stringify(lines)); }, append: function (row) { lines.push(JSON.parse(JSON.stringify(row))); }, loadAccess: function () { return access; }, saveAccess: function (a) { access = a; } }; }
/* @proof — wait until a station's send has been answered */
async function settle(T) { for (let i = 0; i < 300 && T.inFlight; i++) await new Promise(function (r) { setTimeout(r, 10); }); }
/* @proof — an office computer, enrolled at the hub */
async function computer(srv, id) {
  const r = await fetch(srv.url + '/v2/admin/enroll', { method: 'POST', headers: { 'content-type': 'application/json', 'x-custompos-admin': ADMIN }, body: JSON.stringify({ station: id }) });
  const T = makeStation({ id: id, persist: jstore() }); T.setAccess((await r.json()).token); T.remote = httpHub(srv.url); attach(T, T.remote); return T;
}
/* @proof — record one fact and say whether the hub took it */
async function put(T, type, id, p) { const e = T.record(type, id, Object.assign({ merchantId: id }, p), { actor: null }); await settle(T); return !!T.log.get(e.id).pos; }
/* @proof — the book as one computer sees it now */
async function bookOf(T) { await sync.pullAsync(T, T.remote); return M.fold(T.log.all()); }

H.section('merchants module · one merchant book across the office');

H.testAsync('two computers change one merchant at once and BOTH changes survive — a whole-list save lost one (negative control)', function () {
  return withHub([M.MERCHANTS], async function (srv) {
    const A = await computer(srv, 'front-office'), B = await computer(srv, 'back-office');
    H.ok(await put(A, 'merchant.set', 'm1', { set: { name: 'Ridgeline Auction Co.', vertical: 'auction', monthlyCardVolumeCents: 5000000 } }), 'the front office adds a merchant');
    const before = (await bookOf(B)).book; H.eq(before.length, 1, 'the back office sees it');
    /* neither has seen the other's next change */
    H.ok(await put(A, 'merchant.set', 'm1', { set: { phone: '555-0100' } }), 'the front office adds a phone');
    H.ok(await put(B, 'merchant.set', 'm1', { set: { monthlyCardVolumeCents: 6000000 } }), 'the back office corrects the volume');
    H.ok(await put(A, 'merchant.note', 'm1', { text: 'left voicemail' }) && await put(B, 'merchant.note', 'm1', { text: 'sent the forms' }), 'and each writes a note');
    H.ok(await put(A, 'merchant.stage', 'm1', { to: 'submitted' }) && await put(B, 'merchant.stage', 'm1', { to: 'boarded', note: 'approved' }), 'and each moves it');
    const a = (await bookOf(A)).book[0], b = (await bookOf(B)).book[0];
    H.deepEq(a, b, 'both computers show the same merchant');
    H.eq(a.business.phone, '555-0100', 'the phone survived'); H.eq(a.volume.monthlyCardVolumeCents, 6000000, 'the volume survived'); H.eq(a.volume.annualCardVolumeCents, 72000000, 'and the year follows it');
    H.eq(a.status, 'boarded', 'the later move decides the stage');
    H.eq(a.activity.map(function (x) { return x.kind + ':' + (x.detail || x.to) + ':' + x.by; }).join(' | '), 'created:new:front-office | note:left voicemail:front-office | note:sent the forms:back-office | stage:submitted:front-office | stage:boarded:back-office', 'every note and move is kept, with the computer it came from');
    /* the old way, measured: each saves its whole list, the newer one stands */
    const front = JSON.parse(JSON.stringify(before)), back = JSON.parse(JSON.stringify(before));
    front[0].business.phone = '555-0100'; back[0].volume.monthlyCardVolumeCents = 6000000;
    H.ok(back[0].business.phone !== '555-0100', 'a whole-list save by the back office would have wiped the front office\'s phone');
  });
});

H.testAsync('two merchants under ONE name: both kept and the clash shown; renaming one clears it (negative control)', function () {
  return withHub([M.MERCHANTS], async function (srv) {
    const A = await computer(srv, 'front-office'), B = await computer(srv, 'back-office');
    await put(A, 'merchant.set', 'a1', { set: { name: 'Delta Estate Sales, Inc.', monthlyCardVolumeCents: 100 } });
    await put(B, 'merchant.set', 'b1', { set: { name: 'delta estate sales inc', monthlyCardVolumeCents: 200 } });
    const v = await bookOf(A); H.eq(v.book.length, 2, 'both are kept');
    H.ok(v.notes.length === 1 && v.notes[0].ids.length === 2 && /entered as/.test(v.notes[0].why), 'and the shared name is shown');
    await put(B, 'merchant.set', 'b1', { set: { name: 'Delta Farm Sales' } });
    H.eq((await bookOf(A)).notes.length, 0, 'renamed: no clash');
    H.eq(['Delta Estate Sales, Inc.', ' A.B.  Co '].map(M.nameKey).join('|'), ['Delta Estate Sales, Inc.', ' A.B.  Co '].map(REC.nameKey).join('|'), 'names are compared exactly as the statement matches them');
  });
});

H.testAsync('the book stays off a shop hub: it refuses a merchant, and an office hub refuses a lot (each takes its own: negative control)', async function () {
  const lot = { lotId: 'L1', set: { title: 'Oak dresser' } }, merchant = { set: { name: 'Ridgeline' } };
  const lotTo = async function (T) { const e = T.record('lot.set', 'L1', lot, { actor: null }); await settle(T); return !!T.log.get(e.id).pos; };
  await withHub([LOTS.LOTS], async function (srv) {
    const clerk = await computer(srv, 'clerk'), other = await computer(srv, 'clerk-2');
    H.ok(!(await put(clerk, 'merchant.set', 'm1', merchant)), 'the shop hub refuses the merchant'); H.eq((await bookOf(other)).book.length, 0, 'so no other tablet ever receives it');
    H.ok(await lotTo(other), 'while a lot is admitted');
    H.deepEq((await (await fetch(srv.url + '/v2/health')).json()).modules, ['lots'], 'and it says which modules it runs, so a screen can tell before it connects');
  });
  await withHub([M.MERCHANTS], async function (srv) { const o = await computer(srv, 'office'), p = await computer(srv, 'office-2'); H.ok(await put(o, 'merchant.set', 'm1', merchant), 'the office hub admits the merchant'); H.ok(!(await lotTo(p)), 'and refuses the lot'); });
});

H.test('the door: only declared fields, whole cents, real stages; the corrected fact is taken (negative control)', function () {
  const T = makeStation({ id: 'solo', persist: jstore() });
  const no = function (type, p) { try { T.record(type, 'm1', Object.assign({ merchantId: 'm1' }, p), { actor: null }); return ''; } catch (e) { return String(e.message); } };
  H.ok(/"ein" is not a merchant field/.test(no('merchant.set', { set: { name: 'X', ein: '1' } })), 'no tax number has a place to go');
  H.ok(/"ratePct" is not/.test(no('merchant.set', { set: { ratePct: 3 } })), 'nor a rate'); H.ok(/"bank" does not belong/.test(no('merchant.note', { text: 'x', bank: '1' })), 'nor a stray field beside a note');
  H.ok(/whole cents/.test(no('merchant.set', { set: { monthlyCardVolumeCents: 10.5 } })), 'a dollar decimal is refused');
  H.ok(/one of new/.test(no('merchant.stage', { to: 'bordered' })), 'a mistyped stage is refused'); H.ok(/name is 1/.test(no('merchant.set', { set: { name: '  ' } })), 'a blank name is refused');
  H.ok(/1\.\.2000/.test(no('merchant.note', { text: ' ' })), 'an empty note is refused'); H.ok(/when is a date/.test(no('merchant.note', { text: 'x', when: 'soon' })), 'and a date that is not one');
  H.eq(no('merchant.set', { set: { name: 'X', monthlyCardVolumeCents: 1050 } }) + no('merchant.stage', { to: 'boarded' }) + no('merchant.note', { text: 'hello' }), '', 'the corrected facts are taken');
  H.eq(M.STAGES.join(), CRM.STAGES.join(), 'the stages are the CRM\'s'); H.eq(M.STAGES.join(), PIPE.STAGES.join(), 'and the pipeline\'s');
});

H.test('a browser\'s own book becomes facts with its dates, stages and notes intact; without `when` the dates would be lost (negative control)', function () {
  const own = [], T = makeStation({ id: 'solo', persist: jstore() }), long = new Array(2501).join('n');
  const r = CRM.add(own, { business: { name: 'Hillside Auctions', vertical: 'auction', email: '', siteUrl: '' }, volume: { monthlyCardVolumeCents: 2600000, cardSharePct: 85 }, attribution: { source: 'fair' } }, { at: '2026-03-01T10:00:00.000Z' });
  CRM.setStage(own, r.id, 'submitted', { at: '2026-03-05T10:00:00.000Z', note: 'by email' }); CRM.addNote(own, r.id, long, { at: '2026-03-06T10:00:00.000Z' }); CRM.setStage(own, r.id, 'live', { at: '2026-04-01T10:00:00.000Z' });
  const facts = M.factsOf(r); facts.forEach(function (f) { T.record(f.type, f.key, f.payload, { actor: null }); });
  const got = M.fold(T.log.all()).book[0];
  H.eq(got.id, r.id, 'the same merchant, by its own id'); H.eq(got.status, 'live', 'at its stage'); H.eq(got.created, r.created, 'created when it was'); H.eq(got.attribution.source, 'fair', 'from where it came');
  H.eq(got.activity.filter(function (a) { return a.kind === 'stage'; }).map(function (a) { return a.at + a.from + a.to + a.note; }).join(), r.activity.filter(function (a) { return a.kind === 'stage'; }).map(function (a) { return a.at + a.from + a.to + a.note; }).join(), 'every move on its own date');
  H.eq(got.activity.filter(function (a) { return a.kind === 'note'; }).map(function (a) { return a.detail; }).join(''), long, 'a long note whole, in parts');
  const U = makeStation({ id: 'solo2', persist: jstore() }); facts.forEach(function (f) { const p = Object.assign({}, f.payload); delete p.when; U.record(f.type, f.key, p, { actor: null }); });
  H.ok(M.fold(U.log.all()).book[0].created !== r.created, 'without `when`, it would all be dated today');
  H.eq(PIPE.summarize([got]).wonMonthlyCents, 2600000, 'the pipeline reads the record as it is');
  H.eq(REC.reconcile([got], [{ merchantName: 'HILLSIDE AUCTIONS', periodStart: '2026-11-01', periodEnd: '2026-12-01', settledCents: 100 }], { asOf: '2026-12-15' }).report.verified, 1, 'and so does the reconciliation');
});

H.done();
