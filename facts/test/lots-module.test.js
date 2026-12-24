'use strict';
/* @facts @proof @auction — THE AUCTION LOTS MODULE (facts/modules/lots.js), over real HTTP against facts/server.js: the gap the catalog's
   old sync had. Two clerks on two workstations edit one lot; a lot withdrawn on one; money kept to whole cents; and the door's refusals.
   Negative controls: the old whole-record "newest wins" would have LOST one of two concurrent field edits (shown here beside the facts
   answer); a workstation that never syncs sees none of the shared catalog. This repo's own file.   node facts/test/lots-module.test.js */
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
async function set(T, lotNo, fields) { const e = T.record('lot.set', lotNo, { lotNo: lotNo, set: fields }, { actor: null }); await settle(T); return { ok: !!T.log.get(e.id).pos, id: e.id }; }
async function withdraw(T, lotNo, reason) { const e = T.record('lot.withdraw', lotNo, { lotNo: lotNo, reason: reason }, { actor: null }); await settle(T); return { ok: !!T.log.get(e.id).pos, id: e.id }; }
function lotOf(T, lotNo) { return LOTS.fold(T.log.all()).byId.get(lotNo) || null; }
/* the OLD model, to measure against: per lot, only the single newest lot.set decides every field (whole-record "newest wins") */
function lastWins(facts, lotNo) {
  const sets = facts.filter(function (e) { return e.type === 'lot.set' && e.payload.lotNo === lotNo; }).slice().sort(hlc.compareEvents);
  const out = {}; const top = sets[sets.length - 1]; if (top) Object.assign(out, top.payload.set); return out;
}

H.section('auction lots module · one shared catalog across workstations');

H.testAsync('two clerks edit different fields of one lot and BOTH survive — the old "newest wins" lost one (negative control)', async function () {
  const f = dbFile('m1'); const srv = await startHubServer({ db: f, adminKey: ADMIN, modules: [LOTS.LOTS], notify: function () {} });
  try {
    const A = await tablet(srv, 'counter'), B = await tablet(srv, 'backroom');
    H.ok((await set(A, '101', { title: 'Oak dresser', startBidCents: 5000 })).ok, 'the counter catalogs lot 101');
    await sync.pullAsync(B, B.remote);
    H.eq(lotOf(B, '101').title, 'Oak dresser', 'the back room sees it');
    /* concurrent: neither has pulled the other's edit. A adds a description; B sets the reserve. Different fields of the same lot. */
    H.ok((await set(A, '101', { description: 'Dovetail drawers, solid oak' })).ok, 'the counter adds a description');
    H.ok((await set(B, '101', { reserveCents: 12000 })).ok, 'the back room sets a reserve');
    await sync.pullAsync(A, A.remote); await sync.pullAsync(B, B.remote);
    [['counter', A], ['backroom', B]].forEach(function (p) {
      const x = lotOf(p[1], '101');
      H.eq(x.title, 'Oak dresser', p[0] + ': title'); H.eq(x.startBidCents, 5000, p[0] + ': start bid (cents)');
      H.eq(x.description, 'Dovetail drawers, solid oak', p[0] + ': the counter\'s description survived');
      H.eq(x.reserveCents, 12000, p[0] + ': the back room\'s reserve survived');
    });
    /* the negative control: the old model keeps only the newest set's fields, so exactly one of the two edits is gone */
    const old = lastWins(A.log.all(), '101');
    H.ok(!('description' in old) !== !('reserveCents' in old), 'the old whole-record model would have kept only one of the two edits (' + JSON.stringify(old) + ')');
  } finally { await srv.close(); rmDb(f); }
});

H.testAsync('a lot withdrawn on one workstation is withdrawn on every one, and stays so even under a late edit; a workstation that never synced sees none (negative control)', async function () {
  const f = dbFile('m2'); const srv = await startHubServer({ db: f, adminKey: ADMIN, modules: [LOTS.LOTS], notify: function () {} });
  try {
    const A = await tablet(srv, 'counter'), B = await tablet(srv, 'backroom'), lone = makeStation({ id: 'lone', persist: jstore() });
    await set(A, '202', { title: 'Cracked vase', startBidCents: 1000 });
    await set(A, '203', { title: 'Brass scale', startBidCents: 2000 });   /* a control lot, never withdrawn */
    await sync.pullAsync(B, B.remote);
    H.eq(LOTS.fold(B.log.all()).active.length, 2, 'both lots are in the sale');
    /* A withdraws 202; B, not yet seeing that, edits 202's reserve. Both reach the hub. */
    H.ok((await withdraw(A, '202', 'chipped — pulled')).ok, 'the counter withdraws lot 202');
    H.ok((await set(B, '202', { reserveCents: 9900 })).ok, 'the back room edits 202, not yet seeing the withdrawal');
    await sync.pullAsync(A, A.remote); await sync.pullAsync(B, B.remote);
    [['counter', A], ['backroom', B]].forEach(function (p) {
      const x = lotOf(p[1], '202'), active = LOTS.fold(p[1].log.all()).active.map(function (l) { return l.lotNo; });
      H.eq(x.withdrawn, true, p[0] + ': 202 is withdrawn');
      H.eq(x.reserveCents, 9900, p[0] + ': the late edit is still kept (nobody is ever deleted)');
      H.eq(active.indexOf('202'), -1, p[0] + ': 202 is out of the active catalog');
      H.ok(active.indexOf('203') >= 0, p[0] + ': 203 is still in the sale');
    });
    H.eq(LOTS.fold(lone.log.all()).lots.length, 0, 'the negative control: a workstation that never synced sees no catalog at all — the hub is what shares it');
  } finally { await srv.close(); rmDb(f); }
});

H.testAsync('the door refuses a malformed lot, and money must be whole cents; the corrected lot lands (negative control)', async function () {
  const f = dbFile('m3'); const srv = await startHubServer({ db: f, adminKey: ADMIN, modules: [LOTS.LOTS], notify: function () {} });
  try {
    const A = await tablet(srv, 'counter');
    const refused = function (type, p) { try { A.record(type, p.lotNo, p, { actor: null }); return ''; } catch (e) { return String(e.message); } };
    H.ok(/not a lot field/.test(refused('lot.set', { lotNo: '301', set: { price: 5 } })), 'an unknown field is refused');
    H.ok(/whole cents/.test(refused('lot.set', { lotNo: '301', set: { startBidCents: 50.5 } })), 'a dollar decimal where cents are wanted is refused');
    H.ok(/whole cents/.test(refused('lot.set', { lotNo: '301', set: { startBidCents: -100 } })), 'a negative price is refused');
    H.ok(/1\.\.200/.test(refused('lot.set', { lotNo: '301', set: { title: '   ' } })), 'a blank title is refused');
    H.ok(/up to 40 links/.test(refused('lot.set', { lotNo: '301', set: { photos: new Array(41).fill('x') } })), 'more than 40 photos is refused');
    H.ok(/only the lot and a reason/.test(refused('lot.withdraw', { lotNo: '302', foo: 1 })), 'a withdrawal with a stray field is refused');
    /* the negative control: the same lot, corrected, lands — so each refusal was the rule, not a blanket "no" */
    H.ok((await set(A, '301', { title: 'Brass lamp', startBidCents: 2500 })).ok, 'the corrected lot lands');
    H.eq(lotOf(A, '301').startBidCents, 2500, 'money kept to whole cents');
  } finally { await srv.close(); rmDb(f); }
});

H.test('the fold: latest wins per field, a withdrawal is permanent, the answer does not depend on the order facts arrive in', function () {
  const reg = require('../core/registry'), EV = require('../core/event'), clock = hlc.makeClock('fx');
  const fact = function (type, key, payload) { return EV.makeEvent({ type: type, aggregate: reg.typeDef(type).aggregate, key: key, payload: payload, hlc: clock.now(), station: 'fx', actor: null }); };
  /* made oldest-first (the clock advances each call) */
  const a1 = fact('lot.set', '1', { lotNo: '1', set: { title: 'Dresser', startBidCents: 5000 } });
  const a2 = fact('lot.set', '1', { lotNo: '1', set: { reserveCents: 12000 } });         /* a different field — merges */
  const a3 = fact('lot.set', '1', { lotNo: '1', set: { title: 'Oak dresser' } });          /* the same field, later — wins */
  const w = fact('lot.withdraw', '2', { lotNo: '2', reason: 'broken' });
  const a4 = fact('lot.set', '2', { lotNo: '2', set: { reserveCents: 300 } });              /* a later edit to a withdrawn lot */
  const all = [a1, a2, a3, w, a4];
  const v = LOTS.fold(all), one = v.byId.get('1'), two = v.byId.get('2');
  H.eq(one.title, 'Oak dresser', 'the later title wins');
  H.eq(one.startBidCents, 5000, 'the start bid from the first set is kept');
  H.eq(one.reserveCents, 12000, 'the reserve from the second set is kept (a different field, not lost)');
  H.eq(two.withdrawn, true, 'the lot stays withdrawn even though an edit came after the withdrawal');
  H.eq(two.reserveCents, 300, 'the later edit is still recorded (kept, not deleted)');
  H.eq(v.active.map(function (l) { return l.lotNo; }).join(','), '1', 'only lot 1 is in the active catalog');
  /* order independence: the same facts shuffled fold to the same lots (the fold reads them in their one hybrid-clock order) */
  const shuffled = [a4, a2, w, a3, a1];
  H.deepEq(LOTS.fold(shuffled).byId.get('1'), one, 'a shuffled arrival order gives the same lot 1');
  H.deepEq(LOTS.fold(shuffled).byId.get('2'), two, 'a shuffled arrival order gives the same lot 2');
  /* the negative control: drop the later title fact and the answer changes — the proof could fail */
  H.eq(LOTS.fold([a1, a2, w, a4]).byId.get('1').title, 'Dresser', 'without the later title, the first title shows — the comparison can fail');
});

H.done();
