'use strict';
/* @facts @proof @auction — THE AUCTION LOTS MODULE (facts/modules/lots.js), over real HTTP against facts/server.js: the gap the catalog's
   old sync had, and the two the shop's side raised before any real lot is written (docs/WHAT-TO-BUILD.md §6). Two clerks on two
   workstations edit one lot; two clerks reuse one lot NUMBER for different lots (both kept, the clash shown, nobody merged); a lot
   withdrawn, a late edit that must NOT bring it back, and an explicit restore; money kept to whole cents; and the door's refusals.
   Negative controls (a test that cannot fail is not evidence): the old whole-record "newest wins" would have LOST one of two concurrent
   field edits (shown here beside the facts answer); a workstation that never syncs sees none of the shared catalog; without the restore a
   lot stays withdrawn. This repo's own file.   node facts/test/lots-module.test.js */
const H = require('./harness');
const fs = require('fs'), os = require('os'), path = require('path');
const { makeStation } = require('../core/station');
const { httpHub, attach } = require('../sync/http');
const sync = require('../sync/sync');
const { startHubServer } = require('../server');
const hlc = require('../core/hlc');
const LOTS = require('../modules/lots');

const ADMIN = 'test-operator-key-lots-0001';
function dbFile(tag) { return path.join(os.tmpdir(), 'custompos-lots-' + tag + '-' + process.pid + '-' + Date.now() + '.db'); }
function rmDb(f) { ['', '-journal', '-wal', '-shm'].forEach(function (s) { try { fs.unlinkSync(f + s); } catch (e) {} }); }
function jstore() { const lines = []; let access = null; return { load: function () { return JSON.parse(JSON.stringify(lines)); }, append: function (row) { lines.push(JSON.parse(JSON.stringify(row))); }, loadAccess: function () { return access; }, saveAccess: function (a) { access = a; } }; }
async function settle(T) { for (let i = 0; i < 300 && T.inFlight; i++) await new Promise(function (r) { setTimeout(r, 10); }); }
async function post(base, p, body, headers) { const r = await fetch(base + p, { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, headers || {}), body: JSON.stringify(body) }); return { status: r.status, json: await r.json() }; }
async function tablet(srv, id) {
  const token = (await post(srv.url, '/v2/admin/enroll', { station: id }, { 'x-custompos-admin': ADMIN })).json.token, remote = httpHub(srv.url);
  const T = makeStation({ id: id, persist: jstore() }); T.setAccess(token); attach(T, remote); T.remote = remote;
  return T;
}
async function set(T, lotId, fields) { const e = T.record('lot.set', lotId, { lotId: lotId, set: fields }, { actor: null }); await settle(T); return { ok: !!T.log.get(e.id).pos, id: e.id }; }
async function withdraw(T, lotId, reason) { const e = T.record('lot.withdraw', lotId, { lotId: lotId, reason: reason }, { actor: null }); await settle(T); return { ok: !!T.log.get(e.id).pos, id: e.id }; }
async function restore(T, lotId) { const e = T.record('lot.restore', lotId, { lotId: lotId }, { actor: null }); await settle(T); return { ok: !!T.log.get(e.id).pos, id: e.id }; }
function lotOf(T, lotId) { return LOTS.fold(T.log.all()).byId.get(lotId) || null; }
/* the OLD model, to measure against: per lot, only the single newest lot.set decides every field (whole-record "newest wins") */
function lastWins(facts, lotId) {
  const sets = facts.filter(function (e) { return e.type === 'lot.set' && e.payload.lotId === lotId; }).slice().sort(hlc.compareEvents);
  const out = {}; const top = sets[sets.length - 1]; if (top) Object.assign(out, top.payload.set); return out;
}

H.section('auction lots module · one shared catalog across workstations');

H.testAsync('two clerks edit different fields of one lot and BOTH survive — the old "newest wins" lost one (negative control)', async function () {
  const f = dbFile('m1'); const srv = await startHubServer({ db: f, adminKey: ADMIN, modules: [LOTS.LOTS], notify: function () {} });
  try {
    const A = await tablet(srv, 'counter'), B = await tablet(srv, 'backroom');
    H.ok((await set(A, 'L1', { lotNo: '101', title: 'Oak dresser', startBidCents: 5000 })).ok, 'the counter catalogs a lot');
    await sync.pullAsync(B, B.remote);
    H.eq(lotOf(B, 'L1').title, 'Oak dresser', 'the back room sees it');
    /* concurrent: neither has pulled the other's edit. A adds a description; B sets the reserve. Different fields of the same lot. */
    H.ok((await set(A, 'L1', { description: 'Dovetail drawers, solid oak' })).ok, 'the counter adds a description');
    H.ok((await set(B, 'L1', { reserveCents: 12000 })).ok, 'the back room sets a reserve');
    await sync.pullAsync(A, A.remote); await sync.pullAsync(B, B.remote);
    [['counter', A], ['backroom', B]].forEach(function (p) {
      const x = lotOf(p[1], 'L1');
      H.eq(x.lotNo, '101', p[0] + ': lot number'); H.eq(x.startBidCents, 5000, p[0] + ': start bid (cents)');
      H.eq(x.description, 'Dovetail drawers, solid oak', p[0] + ': the counter\'s description survived');
      H.eq(x.reserveCents, 12000, p[0] + ': the back room\'s reserve survived');
    });
    const old = lastWins(A.log.all(), 'L1');
    H.ok(!('description' in old) !== !('reserveCents' in old), 'the old whole-record model would have kept only one of the two edits (' + JSON.stringify(old) + ')');
  } finally { await srv.close(); rmDb(f); }
});

H.testAsync('two clerks reuse one lot NUMBER for different lots: both are kept and the clash is shown — nobody is silently merged (the §5 bug, avoided)', async function () {
  const f = dbFile('m2'); const srv = await startHubServer({ db: f, adminKey: ADMIN, modules: [LOTS.LOTS], notify: function () {} });
  try {
    const A = await tablet(srv, 'counter'), B = await tablet(srv, 'backroom');
    /* each clerk makes a lot with its OWN id, and both type number "101" for different things */
    H.ok((await set(A, 'La', { lotNo: '101', title: 'Oak dresser', startBidCents: 12500, consignor: 'Hill Estate' })).ok, 'the counter enters its 101');
    H.ok((await set(B, 'Lb', { lotNo: '101', title: 'Pedal tractor', startBidCents: 4000 })).ok, 'the back room enters a different 101');
    await sync.pullAsync(A, A.remote); await sync.pullAsync(B, B.remote);
    [['counter', A], ['backroom', B]].forEach(function (p) {
      const v = LOTS.fold(p[1].log.all());
      H.eq(v.active.length, 2, p[0] + ': both lots are kept — not folded into one');
      H.eq(v.byId.get('La').title, 'Oak dresser', p[0] + ': the dresser is intact');
      H.eq(v.byId.get('Lb').title, 'Pedal tractor', p[0] + ': the tractor is intact (not a dresser-priced tractor)');
      H.eq(v.byId.get('La').startBidCents, 12500, p[0] + ': the dresser kept its own price');
      const clash = v.notes.filter(function (n) { return n.kind === 'dup-lotNo' && n.lotNo === '101'; })[0];
      H.ok(clash && clash.ids.indexOf('La') >= 0 && clash.ids.indexOf('Lb') >= 0, p[0] + ': the duplicate number is flagged for a person');
    });
    /* the negative control: give one a different number and the clash is gone (the note is the clash's, not always-on) */
    await set(B, 'Lb', { lotNo: '102' }); await sync.pullAsync(A, A.remote);
    H.eq(LOTS.fold(A.log.all()).notes.length, 0, 'renumbered: no clash');
  } finally { await srv.close(); rmDb(f); }
});

H.testAsync('a withdrawal reaches every workstation; a late edit does NOT bring the lot back; only an explicit restore does (negative control); a never-synced workstation sees none', async function () {
  const f = dbFile('m3'); const srv = await startHubServer({ db: f, adminKey: ADMIN, modules: [LOTS.LOTS], notify: function () {} });
  try {
    const A = await tablet(srv, 'counter'), B = await tablet(srv, 'backroom'), lone = makeStation({ id: 'lone', persist: jstore() });
    await set(A, 'L2', { lotNo: '202', title: 'Cracked vase' });
    await set(A, 'L3', { lotNo: '203', title: 'Brass scale' });
    await sync.pullAsync(B, B.remote);
    H.eq(LOTS.fold(B.log.all()).active.length, 2, 'both lots are in the sale');
    /* A withdraws 202; B, not yet seeing that, edits it. The edit is kept but must NOT un-withdraw it. */
    H.ok((await withdraw(A, 'L2', 'chipped')).ok, 'the counter withdraws the vase');
    H.ok((await set(B, 'L2', { reserveCents: 9900 })).ok, 'the back room edits it, not yet seeing the withdrawal');
    await sync.pullAsync(A, A.remote); await sync.pullAsync(B, B.remote);
    [['counter', A], ['backroom', B]].forEach(function (p) {
      const x = lotOf(p[1], 'L2'), active = LOTS.fold(p[1].log.all()).active.map(function (l) { return l.lotId; });
      H.eq(x.withdrawn, true, p[0] + ': the vase is withdrawn, and a late edit did not bring it back');
      H.eq(x.reserveCents, 9900, p[0] + ': the late edit is still kept (nobody is ever deleted)');
      H.eq(active.indexOf('L2'), -1, p[0] + ': the vase is out of the active catalog');
      H.ok(active.indexOf('L3') >= 0, p[0] + ': the scale is still in the sale');
    });
    /* an explicit restore — the only way back — puts it in the sale on every station */
    H.ok((await restore(A, 'L2')).ok, 'the counter restores the vase');
    await sync.pullAsync(B, B.remote);
    H.eq(lotOf(B, 'L2').withdrawn, false, 'the restore reaches the back room: the vase is in the sale again');
    H.eq(lotOf(B, 'L2').reserveCents, 9900, 'and still carries the reserve it was given while withdrawn');
    H.eq(LOTS.fold(lone.log.all()).lots.length, 0, 'the negative control: a workstation that never synced sees no catalog at all — the hub is what shares it');
  } finally { await srv.close(); rmDb(f); }
});

H.testAsync('the door refuses a malformed lot, and money must be whole cents; the corrected lot lands (negative control)', async function () {
  const f = dbFile('m4'); const srv = await startHubServer({ db: f, adminKey: ADMIN, modules: [LOTS.LOTS], notify: function () {} });
  try {
    const A = await tablet(srv, 'counter');
    const refused = function (type, p) { try { A.record(type, p.lotId, p, { actor: null }); return ''; } catch (e) { return String(e.message); } };
    H.ok(/not a lot field/.test(refused('lot.set', { lotId: 'L9', set: { price: 5 } })), 'an unknown field is refused');
    H.ok(/whole cents/.test(refused('lot.set', { lotId: 'L9', set: { startBidCents: 50.5 } })), 'a dollar decimal where cents are wanted is refused');
    H.ok(/whole cents/.test(refused('lot.set', { lotId: 'L9', set: { startBidCents: -100 } })), 'a negative price is refused');
    H.ok(/1\.\.200/.test(refused('lot.set', { lotId: 'L9', set: { title: '   ' } })), 'a blank title is refused');
    H.ok(/up to 40 links/.test(refused('lot.set', { lotId: 'L9', set: { photos: new Array(41).fill('x') } })), 'more than 40 photos is refused');
    H.ok(/only the lot and a reason/.test(refused('lot.withdraw', { lotId: 'L9', foo: 1 })), 'a withdrawal with a stray field is refused');
    H.ok((await set(A, 'L9', { lotNo: '301', title: 'Brass lamp', startBidCents: 2500 })).ok, 'the corrected lot lands');
    H.eq(lotOf(A, 'L9').startBidCents, 2500, 'money kept to whole cents');
  } finally { await srv.close(); rmDb(f); }
});

H.test('the fold: latest wins per field, a withdrawal is permanent until restored, the answer does not depend on the order facts arrive in', function () {
  const reg = require('../core/registry'), EV = require('../core/event'), clock = hlc.makeClock('fx');
  const fact = function (type, key, payload) { return EV.makeEvent({ type: type, aggregate: reg.typeDef(type).aggregate, key: key, payload: payload, hlc: clock.now(), station: 'fx', actor: null }); };
  /* made oldest-first (the clock advances each call) */
  const a1 = fact('lot.set', 'L1', { lotId: 'L1', set: { lotNo: '1', title: 'Dresser', startBidCents: 5000 } });
  const a2 = fact('lot.set', 'L1', { lotId: 'L1', set: { reserveCents: 12000 } });        /* a different field — merges */
  const a3 = fact('lot.set', 'L1', { lotId: 'L1', set: { title: 'Oak dresser' } });        /* the same field, later — wins */
  const w = fact('lot.withdraw', 'L2', { lotId: 'L2', reason: 'broken' });
  const a4 = fact('lot.set', 'L2', { lotId: 'L2', set: { reserveCents: 300 } });            /* a later edit to a withdrawn lot — must NOT restore it */
  const all = [a1, a2, a3, w, a4];
  const v = LOTS.fold(all), one = v.byId.get('L1'), two = v.byId.get('L2');
  H.eq(one.title, 'Oak dresser', 'the later title wins');
  H.eq(one.startBidCents, 5000, 'the start bid from the first set is kept');
  H.eq(one.reserveCents, 12000, 'the reserve from the second set is kept (a different field, not lost)');
  H.eq(two.withdrawn, true, 'the lot stays withdrawn even though an edit came after the withdrawal');
  H.eq(two.reserveCents, 300, 'the later edit is still recorded (kept, not deleted)');
  H.eq(v.active.map(function (l) { return l.lotId; }).join(','), 'L1', 'only lot L1 is in the active catalog');
  /* order independence: the same facts shuffled fold to the same lots (the fold reads them in their one hybrid-clock order) */
  const shuffled = [a4, a2, w, a3, a1];
  H.deepEq(LOTS.fold(shuffled).byId.get('L1'), one, 'a shuffled arrival order gives the same lot L1');
  H.deepEq(LOTS.fold(shuffled).byId.get('L2'), two, 'a shuffled arrival order gives the same lot L2');
  /* an explicit restore AFTER the withdrawal brings it back (latest of withdraw/restore wins) */
  const r = fact('lot.restore', 'L2', { lotId: 'L2' });
  H.eq(LOTS.fold(all.concat([r])).byId.get('L2').withdrawn, false, 'a restore after the withdrawal puts the lot back');
  /* the negative control: without the restore it stays withdrawn — the proof could fail */
  H.eq(LOTS.fold(all).byId.get('L2').withdrawn, true, 'without the restore, the lot is still withdrawn');
});

H.done();
