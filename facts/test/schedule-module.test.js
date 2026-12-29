'use strict';
/* @facts @proof @schedule @employee — WHO WORKS WHEN (facts/modules/schedule.js), over real HTTP against facts/server.js: a manager and three people on two screens. Each rule has
   its own negative control beside it.   node facts/test/schedule-module.test.js */
const H = require('./harness');
const fs = require('fs'), os = require('os'), path = require('path');
const { makeStation } = require('../core/station');
const { httpHub } = require('../sync/http');
const sync = require('../sync/sync');
const { startHubServer } = require('../server');
const S = require('../modules/staff'), W = require('../modules/schedule'), T = require('../modules/timeclock');

const ADMIN = 'test-operator-key-schedule-0001', PINS = { own: '4821', mgr: '5930', sam: '6147' }, HOUR = 3600000;
/* @proof — one POST to the hub */
async function post(url, body, headers) { const r = await fetch(url, { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, headers || {}), body: JSON.stringify(body) }); return r.json(); }
/* @proof @clock — ten in the morning so many days from now, on this computer's clock */
const day = function (n, h) { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, h == null ? 10 : h).getTime(); };
/* @proof — a shop with an owner, a manager, Sam, Kim and Lee, and two screens */
async function shop(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-sch-')), srv = await startHubServer({ db: path.join(dir, 'facts.db'), adminKey: ADMIN, modules: [S.STAFF, W.SCHEDULE], grantSecret: require('crypto').randomBytes(16).toString('hex'), notify: function () {} });
  const computer = async function (id) {
    let access = null; const t = makeStation({ id: id, persist: { load: function () { return []; }, append: function () {}, loadAccess: function () { return access; }, saveAccess: function (a) { access = a; } } });
    t.setAccess((await post(srv.url + '/v2/admin/enroll', { station: id }, { 'x-custompos-admin': ADMIN })).token); t.remote = httpHub(srv.url); t.passes = {}; t.setTransport(function (b) { b.grants = t.passes; return t.remote.receive(b); }); return t;
  };
  const x = { v: function (t, id) { return W.fold(t.log.all().filter(function (e) { return e.pos; })).byId.get(id) || {}; },
    /* as the page does: what a person writes says which version of the shift their screen shows. seen given: as it is */
    put: async function (t, type, p0, who) { const p = Object.assign({}, p0); if (p.seen === undefined && /^shift\.(set|offer|keep|take|answer)$/.test(type)) { const v = W.fold(t.log.all().filter(function (e) { return e.pos; })), k = p.take && !p.shift ? (v.takes.find(function (y) { return y.take === p.take; }) || {}).shift : p.shift, y = v.byId.get(k) || {}; p.seen = type === 'shift.set' ? y.last || null : type === 'shift.answer' ? y.last || 'none' : y.shown || 'none'; } if (type === 'time.answer' && p.was === undefined) p.was = ((W.fold(t.log.all()).off.find(function (o) { return o.off === p.off; }) || {}).ok); if (p.was === undefined) { if (type === 'time.answer') p.was = null; else delete p.was; } const e = t.record(type, p.shift || p.take || p.off || p.empId || p.by || 'x', p, { actor: who }); for (let i = 0; i < 300 && t.inFlight; i++) await new Promise(function (r) { setTimeout(r, 5); }); const f = t.log.get(e.id); x.why = f.pos ? '' : (t.failures.filter(function (y) { return y.id === e.id; }).pop() || {}).reason; return !!f.pos; },
    pass: async function (t, who) { const r = await post(srv.url + '/v2/pin-grant', { token: t.accessToken, empId: who, pin: PINS[who] }); if (r.grant) t.passes[who] = r.grant; }, see: async function (t) { await sync.pullAsync(t, t.remote); return W.fold(t.log.all().filter(function (e) { return e.pos; })); } };
  try {
    x.A = await computer('office'); x.B = await computer('phone');
    for (const w of [['own', 'Ola', 'owner'], ['mgr', 'Mo', 'manager'], ['sam', 'Sam', 'staff'], ['kim', 'Kim', 'staff'], ['lee', 'Lee', 'staff']]) { await x.put(x.A, 'employee.set', { empId: w[0], set: { name: w[1], role: w[2], pin: S.pinRecordSync(PINS[w[0]] || '7' + w[0].charCodeAt(0) + '1') } }, w[0] === 'own' ? null : 'own'); if (w[0] === 'own') await x.pass(x.A, 'own'); }
    await x.pass(x.A, 'mgr'); await x.pass(x.B, 'sam'); await x.see(x.B); x.srv = srv;
    x.plan = function (id, who, n, h, len) { return x.put(x.A, 'shift.set', { shift: id, set: { who: who, start: day(n, h), end: day(n, h) + (len || 8) * HOUR, job: 'grill' } }, 'mgr'); }; x.show = function (ids) { return x.put(x.A, 'shift.publish', { shifts: ids.map(function (i) { return { shift: i, seen: x.v(x.A, i).last }; }) }, 'mgr'); };
    await fn(x);
  } finally { await srv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
}

H.section('restaurant · the schedule');

H.testAsync('only a manager with a PIN plans; nobody sees a change before it is published', function () {
  return shop(async function (x) {
    const s = { shift: 's1', set: { who: 'sam', start: day(3), end: day(3) + 8 * HOUR, job: 'grill' } }; await x.see(x.B); H.ok(!(await x.put(x.B, 'shift.set', s, 'sam')), 'a server does not write the schedule'); H.ok(!(await x.put(x.B, 'shift.set', s, 'mgr')), 'nor the manager\'s name without the PIN on that screen'); H.ok(await x.put(x.A, 'shift.set', s, 'mgr'), 'negative control: the manager does');
    let v = await x.see(x.B); H.ok(v.byId.get('s1').live === null && v.byId.get('s1').changed, 'planned, and marked as not shown yet'); H.eq(W.between(v, day(0), day(9), true).length, 0, 'nobody sees it'); H.ok(await x.show(['s1']), 'published'); v = await x.see(x.B); H.eq(W.between(v, day(0), day(9), true)[0].who, 'sam', 'now everybody does'); H.ok(!v.byId.get('s1').changed, 'and nothing is waiting');
    await x.put(x.A, 'shift.set', { shift: 's1', set: { start: day(3, 12), end: day(3, 20) } }, 'mgr'); v = await x.see(x.B); H.eq(v.byId.get('s1').live.start, day(3), 'a new time is a plan until it is published too'); H.ok(v.byId.get('s1').changed, 'and it says so');
  });
});

H.testAsync('an open shift: whoever wants it asks, a manager answers, and the second one to ask is told no by the shift itself', function () {
  return shop(async function (x) {
    await x.plan('s1', null, 2); await x.see(x.B); H.ok(!(await x.put(x.B, 'shift.take', { shift: 's1', by: 'sam', take: 't0' }, 'sam')), 'not before it is published'); await x.show(['s1']); await x.see(x.B);
    H.ok(await x.put(x.B, 'shift.take', { shift: 's1', by: 'sam', take: 't1' }, 'sam') && await x.put(x.B, 'shift.take', { shift: 's1', by: 'kim', take: 't2' }, 'kim'), 'two ask'); H.ok(!(await x.put(x.B, 'shift.take', { shift: 's1', by: 'kim', take: 't3' }, 'sam')), 'but not in another\'s name'); let v = await x.see(x.A); H.eq(v.waiting.length, 2, 'both are waiting');
    H.ok(!(await x.put(x.B, 'shift.answer', { take: 't1', ok: true }, 'sam')), 'Sam does not say yes to Sam'); H.ok(await x.put(x.A, 'shift.answer', { take: 't1', ok: true }, 'mgr'), 'the manager does'); v = await x.see(x.B); H.eq(v.byId.get('s1').live.who, 'sam', 'it is Sam\'s'); H.eq(v.byId.get('s1').plan.who, 'sam', 'in the plan too, so the next publishing does not undo it'); H.eq(v.waiting.length, 0, 'and Kim is not waiting for a shift that is gone');
    H.ok(!(await x.put(x.A, 'shift.answer', { take: 't2', ok: true }, 'mgr')) && /not free|asks/.test(x.why), 'a yes to Kim now is refused, in words'); H.ok(await x.put(x.A, 'shift.answer', { take: 't2', ok: false }, 'mgr'), 'a no is fine');
  });
});

H.testAsync('a swap: only one\'s own shift is given away, only the person it is offered to may take it, and it stays theirs until a manager says yes', function () {
  return shop(async function (x) {
    await x.plan('s1', 'sam', 2); await x.plan('s2', 'mgr', 2); await x.show(['s1', 's2']); await x.see(x.B); H.ok(!(await x.put(x.B, 'shift.offer', { shift: 's1', by: 'kim', offer: 'o0' }, 'kim')), 'Kim cannot give Sam\'s shift away'); H.ok(!(await x.put(x.B, 'shift.take', { shift: 's1', by: 'kim', take: 't0' }, 'kim')), 'nor take it when nobody offered it');
    H.ok(await x.put(x.B, 'shift.offer', { shift: 's1', by: 'sam', offer: 'o1', to: 'kim' }, 'sam'), 'Sam offers it to Kim'); H.ok(!(await x.put(x.B, 'shift.take', { shift: 's1', by: 'lee', take: 't1' }, 'lee')), 'Lee was not asked'); H.ok(await x.put(x.B, 'shift.take', { shift: 's1', by: 'kim', take: 't2' }, 'kim'), 'Kim takes it'); let v = await x.see(x.A); H.eq(v.byId.get('s1').live.who, 'sam', 'and it is still Sam\'s');
    await x.put(x.B, 'shift.keep', { shift: 's1', by: 'sam' }, 'sam'); await x.see(x.A); H.ok(!(await x.put(x.A, 'shift.answer', { take: 't2', ok: true }, 'mgr')), 'Sam kept it after all: there is nothing to say yes to'); await x.put(x.B, 'shift.offer', { shift: 's1', by: 'sam', offer: 'o2' }, 'sam'); await x.see(x.A); H.ok(!(await x.put(x.A, 'shift.answer', { take: 't2', ok: true }, 'mgr')), 'offered again: Kim asks again'); await x.put(x.B, 'shift.take', { shift: 's1', by: 'kim', take: 't2b' }, 'kim'); await x.see(x.A); H.ok(await x.put(x.A, 'shift.answer', { take: 't2b', ok: true }, 'mgr'), 'and gets a yes'); v = await x.see(x.B); H.eq(v.byId.get('s1').live.who, 'kim', 'now it is Kim\'s');
    await x.see(x.A); await x.put(x.A, 'shift.offer', { shift: 's2', by: 'mgr', offer: 'o3' }, 'mgr'); await x.see(x.B); await x.put(x.B, 'shift.offer', { shift: 's1', by: 'kim', offer: 'o4' }, 'kim'); await x.see(x.A); await x.put(x.A, 'shift.take', { shift: 's1', by: 'mgr', take: 't5' }, 'mgr'); H.ok(!(await x.put(x.A, 'shift.answer', { take: 't5', ok: true }, 'mgr')), 'a manager does not say yes to their own asking'); H.ok(await x.put(x.A, 'shift.answer', { take: 't5', ok: true }, 'own'), 'negative control: the owner does');
    const past = { shift: 's9', set: { who: 'sam', start: Date.now() - HOUR, end: Date.now() + HOUR } }; await x.put(x.A, 'shift.set', past, 'mgr'); await x.show(['s9']); await x.see(x.B); H.ok(!(await x.put(x.B, 'shift.offer', { shift: 's9', by: 'sam', offer: 'o9' }, 'sam')), 'a shift that has begun is not given away');
  });
});

H.testAsync('time off is asked for by oneself and answered by somebody else, and planning over it is warned about', function () {
  return shop(async function (x) {
    H.ok(await x.put(x.B, 'time.off', { off: 'f1', by: 'sam', from: day(3, 0), to: day(4, 0), note: 'wedding' }, 'sam'), 'Sam asks'); await x.see(x.A); await x.plan('s1', 'sam', 3); let v = await x.see(x.A), all = W.between(v, day(0), day(9)); H.deepEq(W.warn(v, all[0], 'sam', all), ['asked for that time off'], 'the planner sees it was asked for');
    H.ok(await x.put(x.A, 'time.answer', { off: 'f1', ok: true }, 'mgr'), 'yes'); v = await x.see(x.A); H.deepEq(W.warn(v, all[0], 'sam', all), ['has that time off'], 'and now it is theirs'); H.deepEq(W.warn(v, all[0], 'kim', all), [], 'negative control: Kim is free'); await x.put(x.A, 'time.off', { off: 'f2', by: 'mgr', from: day(3, 0), to: day(4, 0) }, 'mgr'); H.ok(!(await x.put(x.A, 'time.answer', { off: 'f2', ok: true }, 'mgr')), 'a manager does not answer their own');
    await x.put(x.B, 'time.cancel', { off: 'f1', by: 'sam' }, 'sam'); H.eq((await x.see(x.A)).off.length, 1, 'Sam takes it back');
  });
});

H.testAsync('a late tap from a phone that was out of touch undoes nothing: kept, left, planned or published over what somebody did meanwhile is refused in words', function () {
  return shop(async function (x) {
    await x.plan('s1', 'sam', 2); await x.show(['s1']); await x.see(x.B); await x.put(x.B, 'shift.offer', { shift: 's1', by: 'sam', offer: 'o1' }, 'sam'); await x.put(x.B, 'shift.take', { shift: 's1', by: 'kim', take: 't1' }, 'kim'); const late = x.v(x.B, 's1'); await x.see(x.A); await x.put(x.A, 'shift.answer', { take: 't1', ok: true }, 'mgr');
    H.ok(!(await x.put(x.B, 'shift.keep', { shift: 's1', by: 'sam', seen: late.shown }, 'sam')) && /answered/.test(x.why), 'Sam keeps it after the yes: too late'); H.ok(!(await x.put(x.B, 'shift.leave', { take: 't1', by: 'kim' }, 'kim')) && /answered/.test(x.why), 'Kim does not get out of an approved shift alone'); H.eq((await x.see(x.B)).byId.get('s1').live.who, 'kim', 'it is Kim\'s'); H.ok(!(await x.put(x.B, 'shift.offer', { shift: 's1', by: 'kim', offer: 'o2', seen: late.shown }, 'kim')), 'an offer of the version before'); H.ok(await x.put(x.B, 'shift.offer', { shift: 's1', by: 'kim', offer: 'o2' }, 'kim'), 'negative control: of the one now');
    await x.see(x.A); const old = x.v(x.A, 's1').last; await x.put(x.A, 'shift.set', { shift: 's1', set: { note: 'early' } }, 'own'); H.ok(!(await x.put(x.A, 'shift.set', { shift: 's1', seen: old, set: { who: 'sam' } }, 'mgr')) && /Look again/.test(x.why), 'a form left open changes nothing'); H.ok(!(await x.put(x.A, 'shift.publish', { shifts: [{ shift: 's1', seen: old }] }, 'mgr')), 'nobody shows a change they never saw'); H.ok(!(await x.put(x.A, 'shift.set', { shift: 's1', seen: null, set: { start: day(2), end: day(2) + HOUR } }, 'mgr')), 'nor makes a shift that is there: a week copied twice'); H.ok(await x.show(['s1']), 'negative control: looked again'); H.eq(x.v(x.A, 's1').offer, null, 'changed for everybody: Kim\'s offer is over');
  });
});

H.testAsync('a yes belongs to who asked: no id is used twice, a changed shift is asked for again, and somebody who left gets none', function () {
  return shop(async function (x) {
    H.ok(await x.put(x.B, 'time.off', { off: 'f1', by: 'kim', from: day(3, 0), to: day(4, 0) }, 'kim'), 'Kim asks'); await x.see(x.A); await x.put(x.A, 'time.answer', { off: 'f1', ok: true }, 'mgr'); H.ok(!(await x.put(x.B, 'time.off', { off: 'f1', by: 'sam', from: day(3, 0), to: day(23, 0) }, 'sam')), 'Sam does not ask under Kim\'s'); H.ok(!(await x.put(x.B, 'time.cancel', { off: 'f1', by: 'sam' }, 'sam')), 'nor cancels it'); H.ok(!(await x.put(x.A, 'time.answer', { off: 'f1', ok: false, was: null }, 'own')), 'an answer to what was answered meanwhile'); await x.see(x.A); H.ok(await x.put(x.A, 'time.answer', { off: 'f1', ok: false }, 'own'), 'negative control: changed by somebody who sees the yes');
    await x.plan('s1', null, 2); await x.show(['s1']); await x.see(x.B); H.ok(await x.put(x.B, 'shift.take', { shift: 's1', by: 'sam', take: 't1' }, 'sam'), 'Sam asks for ten to six'); H.ok(!(await x.put(x.B, 'shift.take', { shift: 's1', by: 'sam', take: 't9' }, 'sam')) && /already/.test(x.why), 'once'); H.ok(!(await x.put(x.B, 'shift.take', { shift: 's1', by: 'lee', take: 't1' }, 'lee')), 'not under another\'s id'); await x.put(x.A, 'shift.set', { shift: 's1', set: { start: day(2, 16), end: day(3, 0) } }, 'mgr'); await x.show(['s1']); let v = await x.see(x.A); H.eq(v.waiting.length, 0, 'changed to four to midnight: Sam did not ask for that'); H.ok(!(await x.put(x.A, 'shift.answer', { take: 't1', ok: true }, 'mgr')), 'and gets no yes');
    await x.see(x.B); await x.put(x.B, 'shift.take', { shift: 's1', by: 'lee', take: 't2' }, 'lee'); await x.see(x.A); await x.put(x.A, 'employee.set', { empId: 'lee', set: { active: false } }, 'own'); H.ok(!(await x.put(x.A, 'shift.answer', { take: 't2', ok: true }, 'mgr')) && /not work here/.test(x.why), 'nor somebody who has left');
  });
});

/* ---------- the sums and warnings alone ---------- */
let N = 0; const fact = function (type, p, actor) { return { id: 'f' + (++N), type: type, aggregate: W.AGG, key: 'x', payload: p, at: 1e12 + N, hlc: { t: 1e12 + N, c: 0, id: 't' }, station: 't', actor: actor || 'mgr' }; };
/* @proof — a planned shift on one day of a week that begins on a Sunday, from hour to hour */
const at = function (d, h, m) { return new Date(2027, 0, 3 + d, h, m || 0).getTime(); }, plan = function (id, who, d, a, b, job) { return fact('shift.set', { shift: id, seen: null, set: { who: who, start: at(d, a), end: at(d, b), job: job || 'grill' } }); };

H.test('warnings: two shifts at once, too little rest, over forty hours, and times somebody cannot work, past midnight too', function () {
  const words = function (list, id, who, more) { const v = W.fold(list.concat(more || [])), all = W.between(v, at(-1, 0), at(8, 0)); return W.warn(v, all.find(function (s) { return s.shift === id; }), who, all, at(0, 0), at(7, 0)).join(); };
  const two = [plan('a', 'sam', 1, 9, 17), plan('b', null, 1, 16, 20)]; H.eq(words(two, 'b', 'sam'), 'at another shift then', 'overlapping'); H.eq(words(two, 'b', 'kim'), '', 'negative control'); H.eq(words([plan('a', 'sam', 1, 9, 17), plan('b', null, 1, 17, 20)], 'b', 'sam'), '', 'one straight after the other is one long day');
  H.eq(words([plan('a', 'sam', 1, 16, 23), plan('b', null, 2, 6, 14)], 'b', 'sam'), 'less than 8 hours to rest', 'closing, then opening'); H.eq(words([plan('a', 'sam', 1, 16, 22), plan('b', null, 2, 6, 14)], 'b', 'sam'), '', 'negative control: eight hours');
  const week = [1, 2, 3, 4, 5].map(function (d) { return plan('w' + d, 'sam', d, 9, 17); }); H.eq(words(week.concat([plan('x', null, 6, 9, 10)]), 'x', 'sam'), 'over 40 hours', 'a sixth day'); H.eq(words(week, 'w5', 'sam'), '', 'negative control: forty is not over forty');
  const can = [fact('time.can', { by: 'sam', week: [[], [[540, 1440]], [[0, 120]], [], [], [], []] }, 'sam')]; H.eq(words([plan('a', null, 1, 18, 26)], 'a', 'sam', can), '', 'Monday from nine, and Tuesday until two: six to two is fine'); H.eq(words([plan('a', null, 1, 18, 27)], 'a', 'sam', can), 'cannot work then', 'until three is not'); H.eq(words([plan('a', null, 0, 10, 12)], 'a', 'sam', can), 'cannot work then', 'nor Sunday');
  H.eq(words([plan('a', 'sam', -1, 18, 26), plan('b', null, 0, 5, 10)], 'b', 'sam'), 'less than 8 hours to rest', 'the last night of the week before counts for rest'); H.eq(words([plan('a', 'sam', -1, 6, 18)].concat([1, 2, 3, 4, 5].map(function (d) { return plan('w' + d, 'sam', d, 9, 17); })), 'w5', 'sam'), '', 'control: and not for the forty hours'); const off = [fact('time.off', { off: 'f', by: 'sam', from: at(6, 0), to: at(7, 0) }, 'sam')]; off.push(fact('time.answer', { off: 'f', ok: true, was: null })); H.eq(words([plan('a', null, 5, 17, 25)], 'a', 'sam', off), '', 'Friday\'s close is not Saturday off'); H.eq(words([plan('a', null, 5, 22, 30)], 'a', 'sam', off), 'has that time off', 'control: until six in the morning it is');
});

H.test('what a week costs: whole cents, time and a half over forty hours, and it says whose rate is missing', function () {
  const v = W.fold([1, 2, 3, 4, 5].map(function (d) { return plan('s' + d, 'sam', d, 8, 17); }).concat([plan('k', 'kim', 1, 9, 17), plan('o', null, 1, 9, 17), plan('l', 'lee', 1, 9, 10)])), all = W.between(v, at(0, 0), at(7, 0)), team = [{ id: 'sam', rate: 15.5 }, { id: 'kim', rate: 13.33 }, { id: 'lee', rate: 0 }];
  H.deepEq(W.cost(all, team), { cents: 62000 + 11625 + 10664, unknown: ['lee'] }, '40 at $15.50, 5 at $23.25, 8 at $13.33'); H.eq(W.minutes(all.filter(function (s) { return s.who === 'sam'; })), 2700, '45 hours');
});

H.test('a first draft: only people who do that job, nobody with a warning, the hours shared, and the same draft every time', function () {
  const team = ['sam', 'kim', 'lee'].map(function (id) { return { id: id, dept: id === 'lee' ? 'fry' : 'grill' }; }), open = [1, 2, 3, 4].map(function (d) { return plan('g' + d, null, d, 9, 17); }).concat([plan('f1', null, 1, 9, 17, 'fry'), plan('h', null, 1, 9, 17, 'host')]), v = W.fold(open.concat([fact('time.can', { by: 'kim', week: [[], [], [], [], [[0, 1440]], [[0, 1440]], []] }, 'kim')]));
  const d = W.fill(v, team, at(0, 0), at(7, 0)), who = Object.fromEntries(d.map(function (x) { return [x.shift, x.who]; })); H.deepEq(who, { f1: 'lee', g1: 'sam', g2: 'sam', g3: 'sam', g4: 'kim' }, 'Kim works Thursday only, Lee only fries, and nobody is a host'); H.eq(JSON.stringify(W.fill(v, team.slice().reverse(), at(0, 0), at(7, 0)).sort(function (a, b) { return a.shift < b.shift ? -1 : 1; })), JSON.stringify(d.slice().sort(function (a, b) { return a.shift < b.shift ? -1 : 1; })), 'whatever order the team is in');
  const even = W.fill(W.fold([1, 2, 3, 4].map(function (n) { return plan('g' + n, null, n, 9, 17); })), team, at(0, 0), at(7, 0)); H.deepEq(['sam', 'kim'].map(function (p) { return even.filter(function (x) { return x.who === p; }).length; }), [2, 2], 'two each'); H.eq(W.fill(W.fold(open), team, at(0, 0), at(7, 0), at(2, 0)).filter(function (x) { return x.shift === 'g1'; }).length, 0, 'what is over already is left alone'); H.eq(W.fill(W.fold([plan('z', 'sam', -1, 18, 26), plan('g', null, 0, 5, 9)]), [team[0]], at(0, 0), at(7, 0)).length, 0, 'nor somebody who closed the night before');
});

H.test('the same facts in any order give the same schedule, and the door refuses what makes no sense', function () {
  const f = [plan('a', 'sam', 1, 9, 17)]; f.push(fact('shift.publish', { shifts: [{ shift: 'a', seen: f[0].id }] })); f.push(fact('shift.offer', { shift: 'a', by: 'sam', offer: 'o', seen: f[1].id }, 'sam')); f.push(fact('shift.take', { shift: 'a', by: 'kim', take: 't', seen: f[2].id }, 'kim')); f.push(fact('shift.answer', { take: 't', ok: true, seen: f[2].id })); const want = JSON.stringify(W.fold(f).shifts); [[4, 3, 2, 1, 0], [2, 4, 0, 3, 1]].forEach(function (o) { H.eq(JSON.stringify(W.fold(o.map(function (i) { return f[i]; })).shifts), want, 'the order ' + o); }); H.eq(W.fold(f).byId.get('a').live.who, 'kim', 'and it is Kim\'s');
  const S1 = makeStation({ id: 'lone' }), no = function (type, p) { try { S1.record(type, 'x', p, { actor: 'mgr' }); return false; } catch (e) { return true; } }, t = at(1, 9);
  [{ start: t }, { start: t, end: t }, { start: t, end: t + 25 * HOUR }, { start: 5, end: 6 }, { who: '' }, { pay: 5 }, {}].forEach(function (s) { H.ok(no('shift.set', { shift: 's', seen: null, set: s }), 'a shift with ' + JSON.stringify(s)); }); H.ok(!no('shift.set', { shift: 's', seen: null, set: { who: null, start: t, end: t + HOUR } }), 'negative control: a good one');
  [[1, 2], [[], [], [], [], [], [], [[600, 500]]], [[], [], [], [], [], [], [[0, 1441]]]].forEach(function (w) { H.ok(no('time.can', { by: 'sam', week: w }), 'a week like ' + JSON.stringify(w)); }); H.ok(!no('time.can', { by: 'sam', week: null }), 'any time'); H.ok(no('shift.offer', { shift: 's', by: 'sam', offer: 'o', seen: 'x', to: 'sam' }), 'offered to oneself'); H.ok(no('time.off', { off: 'f', by: 'sam', from: t, to: t }), 'no time at all');
});

H.done();
