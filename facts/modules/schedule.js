/* @facts @module @schedule @employee — WHO WORKS WHEN: the schedule, shifts nobody has yet, shifts given away and picked up, days off and the times a person can work, as facts
   every screen reads. This repo's own file. Hours really worked are the time clock's (facts/modules/timeclock.js), never this.

     shift.set      a shift planned or changed, field by field: who (null: open, anybody may ask for it), start, end, job, note. `gone` takes it off. Only the plan:
     shift.publish  nobody but the planner sees a change before it is published. The shifts named are shown to everybody as they are planned now.
     shift.offer    a person gives a shift of theirs away: to anybody, or to one person.      shift.keep   they keep it after all
     shift.take     a person asks for an open shift, or for one on offer.                     shift.leave  not after all
     shift.answer   yes or no to that. Yes moves the shift. The one who asks never answers.
     time.off       a person asks for time off.     time.cancel  takes that back.             time.answer  yes or no
     time.can       the times a person can work, by day of the week; null: any time

   Two people work on one schedule, and a phone may be out of touch for an hour. So whatever changes a shift says which version of it the person was looking at (`seen`), and the hub
   refuses what was meant for an older one, in words. A late tap can never undo what a manager answered meanwhile, and every screen reads the same schedule.

   Planning and answering need the "schedule" right (a manager has it) and a PIN the hub checked. Asking is a person's own. Times are moments in milliseconds; the times a person
   can work are minutes from midnight on the shop's own clock. */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');
const hlc = require('../core/hlc');
const S = require('../core/staff');
const { text, isId, only } = require('./menu');

const AGG = 'schedule', HOUR = 3600000, DAY = 24 * HOUR, WEEK_FULL = 40 * 60, REST = 8 * HOUR, DAWN = 4 * HOUR, MOST = 200;
S.addAbility('schedule', 'Make the schedule', ['manager']);

/* @facts @validate @clock — a real moment in whole milliseconds */
function isAt(v) { return Number.isSafeInteger(v) && v > 1e12 && v < 1e14; }
const FIELDS = {
  who: function (v) { return v === null || isId(v) ? null : 'who names a person, or null for an open shift'; },
  start: function (v) { return isAt(v) ? null : 'start is a real time'; }, end: function (v) { return isAt(v) ? null : 'end is a real time'; },
  job: function (v) { return text(v, 40, true) ? null : 'the job is a short name'; }, note: function (v) { return text(v, 200, true) ? null : 'the note is up to 200 characters'; },
  gone: function (v) { return typeof v === 'boolean' ? null : 'gone is yes or no'; }
};
/* @facts @validate — the version somebody was looking at: the id of the fact that made it */
function isSeen(v) { return text(v, 200); }
/* @facts @validate @schedule — a shift planned or changed. Start and end always come together, so no two planners can make a shift that ends before it begins */
function vSet(p) {
  if (!isId(p.shift)) return 'shift names the shift'; const s = p.set; if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed';
  for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is not part of a shift'; const why = FIELDS[k](s[k]); if (why) return why; }
  if ((s.start == null) !== (s.end == null)) return 'start and end come together'; if (s.start != null && !(s.end > s.start && s.end - s.start <= DAY)) return 'a shift ends after it starts, within a day'; return p.seen === null || isSeen(p.seen) ? only(p, ['shift', 'set', 'seen']) : 'seen names the version it changes, or null for a new shift';
}
/* @facts @validate — a fact that names one thing under key k, and who writes it, with the more it may carry */
function names(k, more) { return function (p) { return !isId(p[k]) ? k + ' is missing' : !isId(p.by) ? 'by names who' : (more ? more.check(p) : null) || only(p, [k, 'by'].concat(more ? more.keys : [])); }; }
/* @facts @validate — a yes or no to what is under key k */
function answer(k, more, fine) { return function (p) { return !isId(p[k]) ? k + ' is missing' : typeof p.ok !== 'boolean' ? 'ok is yes or no' : p.note != null && !text(p.note, 200, true) ? 'the note is up to 200 characters' : !fine(p[more]) ? more + ' says what the answer was given to' : only(p, [k, 'ok', 'note', more]); }; }
/* @facts @validate @schedule — the shifts published together: 1 to 200, none twice, each with the version that is shown; and the time zone they were planned in */
function vPublish(p) { return !Array.isArray(p.shifts) || !p.shifts.length || p.shifts.length > MOST || !p.shifts.every(function (x) { return x && isId(x.shift) && isSeen(x.seen) && !only(x, ['shift', 'seen']); }) || new Set(p.shifts.map(function (x) { return x.shift; })).size !== p.shifts.length ? 'shifts names 1 to ' + MOST + ' shifts, each once, with the version shown' : p.tz != null && !text(p.tz, 64) ? 'tz names a time zone' : only(p, ['shifts', 'tz']); }
/* @facts @validate @schedule — seven days from Sunday, each a list of [from, to] in minutes from midnight; an empty day is a day they cannot work */
function vCan(p) {
  if (!isId(p.by)) return 'by names who'; if (p.week === null) return only(p, ['by', 'week']); if (!Array.isArray(p.week) || p.week.length !== 7) return 'week is seven days, or null for any time';
  for (const d of p.week) if (!Array.isArray(d) || d.length > 4 || !d.every(function (x) { return Array.isArray(x) && x.length === 2 && x.every(function (n) { return Number.isInteger(n) && n >= 0 && n <= 1440; }) && x[0] < x[1]; })) return 'a day is a list of [from, to] in minutes'; return only(p, ['by', 'week']);
}
const SEEN = { keys: ['seen'], check: function (p) { return isSeen(p.seen) ? null : 'seen names the version it was meant for'; } };
const OFFER = { keys: ['offer', 'to', 'seen'], check: function (p) { return SEEN.check(p) ? SEEN.check(p) : !isId(p.offer) ? 'offer names the offer' : p.to != null && (!isId(p.to) || p.to === p.by) ? 'to names somebody else' : null; } };
const TAKE = { keys: ['take', 'seen'], check: function (p) { return isId(p.take) ? SEEN.check(p) : 'take names the asking'; } };
const OFF = { keys: ['from', 'to', 'note'], check: function (p) { return !isAt(p.from) || !isAt(p.to) || p.to <= p.from || p.to - p.from > 366 * DAY ? 'from and to are real times, in order' : p.note != null && !text(p.note, 200, true) ? 'the note is up to 200 characters' : null; } };

/* @schedule — a shift that is on, for everybody to see */
function on(x) { return x && x.live && !x.live.gone ? x.live : null; }
/* @schedule — whether an asking still waits: nothing about the shift that people see has changed since it was asked for */
function waits(t, x) { return t.ok === null && !!x && x.shown === t.seen && !mayTake(x, t.by); }
/* @schedule — why this person may not ask for this shift, or null. giver: the offer it would come from */
function mayTake(x, who) { const l = on(x); return !l ? 'that shift is not on the schedule' : l.who === who ? 'that shift is theirs already' : l.who === null ? null : !x.offer ? 'nobody is giving that shift away' : x.offer.to && x.offer.to !== who ? 'that shift is offered to somebody else' : null; }

const INC = {
  init: function () { return { shifts: new Map(), takes: new Map(), off: new Map(), can: new Map(), tz: null }; },
  /* @fact @fold @schedule — one fact onto the schedule. What no longer fits when it is read (a shift given away twice, an answer to something taken back) changes nothing */
  step: function (s, e) {
    const p = e.payload, by = e.actor == null ? null : String(e.actor); let x = p.shift != null ? s.shifts.get(p.shift) : null;
    if (e.type === 'shift.set') { if (!x) s.shifts.set(p.shift, x = { shift: p.shift, plan: { who: null, start: 0, end: 0, job: '', note: '', gone: false }, live: null, offer: null, last: null, shown: null }); else if (p.seen !== x.last) return; Object.assign(x.plan, p.set); x.last = e.id; }
    else if (e.type === 'shift.publish') { p.shifts.forEach(function (n) { const y = s.shifts.get(n.shift); if (!y || !y.plan.start || n.seen !== y.last) return; if (JSON.stringify(y.live) !== JSON.stringify(y.plan)) { y.live = Object.assign({}, y.plan); y.offer = null; y.shown = e.id; } y.last = e.id; }); if (p.tz) s.tz = p.tz; }
    else if (e.type === 'shift.offer') { const l = on(x); if (l && l.who === p.by && p.seen === x.shown) { x.offer = { offer: p.offer, by: p.by, to: p.to || null, at: e.at }; x.last = x.shown = e.id; } }
    else if (e.type === 'shift.keep') { if (x && x.offer && x.offer.by === p.by && p.seen === x.shown) { x.offer = null; x.last = x.shown = e.id; } }
    else if (e.type === 'shift.take') { if (x && !mayTake(x, p.by) && p.seen === x.shown && !s.takes.has(p.take)) s.takes.set(p.take, { take: p.take, shift: p.shift, by: p.by, from: x.live.who, start: x.live.start, seen: p.seen, at: e.at, ok: null, answeredBy: null, note: '' }); }
    else if (e.type === 'shift.leave') { const t = s.takes.get(p.take); if (t && t.by === p.by && t.ok === null) s.takes.delete(p.take); }
    else if (e.type === 'shift.answer') { const t = s.takes.get(p.take), y = t && s.shifts.get(t.shift); if (!t || t.ok !== null || (p.ok && (!waits(t, y) || p.seen !== y.last))) return; t.ok = p.ok; t.answeredBy = by; t.note = p.note || ''; if (p.ok) { y.plan.who = y.live.who = t.by; y.offer = null; y.last = y.shown = e.id; } }
    else if (e.type === 'time.off') { if (!s.off.has(p.off)) s.off.set(p.off, { off: p.off, by: p.by, from: p.from, to: p.to, note: p.note || '', at: e.at, ok: null, answeredBy: null, why: '', gone: false }); }
    else if (e.type === 'time.cancel') { const o = s.off.get(p.off); if (o && o.by === p.by) o.gone = true; }
    else if (e.type === 'time.answer') { const o = s.off.get(p.off); if (o && !o.gone && o.ok === p.was) { o.ok = p.ok; o.answeredBy = by; o.why = p.note || ''; } }
    else if (e.type === 'time.can') s.can.set(p.by, p.week);
  },
  /* @fact @fold @schedule — shifts (byId and a list by start; `changed`: planned differently from what everybody sees), takes still waiting for an answer, time off, who can work when, and the time zone of the planner.
     A shift's `last` is its version now, `shown` the version people see: what `seen` must be */
  view: function (s) {
    const list = Array.from(s.shifts.values()).filter(function (x) { return x.plan.start; }).map(function (x) { return Object.assign({}, x, { changed: x.live ? JSON.stringify(x.live) !== JSON.stringify(x.plan) : !x.plan.gone }); }).sort(function (a, b) { return a.plan.start - b.plan.start || (a.shift < b.shift ? -1 : 1); });
    const takes = Array.from(s.takes.values()), off = Array.from(s.off.values()).filter(function (o) { return !o.gone; }), byId = new Map(list.map(function (x) { return [x.shift, x]; }));
    return { shifts: list, byId: byId, takes: takes, waiting: takes.filter(function (t) { return waits(t, byId.get(t.shift)); }), off: off, asked: off.filter(function (o) { return o.ok === null; }), can: s.can, tz: s.tz };
  }
};
/* @facts @fold @schedule — the schedule over a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

/* ---------- the hub's own look at the schedule before it takes a fact ---------- */
const seen = new WeakMap();
/* @facts @hub @schedule — what a fact is about: its shifts, its asking, or its time off */
function about(p) { return Array.isArray(p.shifts) ? p.shifts.map(function (x) { return 's' + x.shift; }) : (p.shift != null ? ['s' + p.shift] : []).concat(p.take != null ? ['t' + p.take] : [], p.off != null ? ['o' + p.off] : []); }
/* @facts @hub @schedule — the facts the hub holds, filed by what they are about, so one fact is judged by the few that matter and never by the whole schedule */
function file(held) { let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, by: new Map(), of: new Map() }); for (; b.n < held.master.length; b.n++) put(b.by, held.master[b.n], b.of); return b; }
/* @facts @hub @schedule — one fact filed under each thing it is about; an answer to an asking under its shift too. of: which shift an asking is for */
function put(by, e, of, more) { if (!/^(shift|time)\./.test(e.type) || !e.payload) return; const p = e.payload, keys = about(p); if (e.type === 'shift.take' && !of.has(p.take)) of.set(p.take, p.shift); else if (p.take != null) { const s = of.get(p.take) || (more && more.get(p.take)); if (s != null) keys.push('s' + s); } keys.forEach(function (k) { if (!by.has(k)) by.set(k, []); by.get(k).push(e); }); }
/* @facts @hub @schedule — the part of the schedule one fact is about, as the hub has it now, with this send's earlier facts on top */
function book(p, held) {
  const f = file(held), mine = new Map(), of = new Map(); held.staged.forEach(function (e) { put(mine, e, of, f.of); }); const facts = new Map(), shift = p.take != null && p.shift == null ? f.of.get(p.take) || of.get(p.take) : null;
  about(p).concat(shift != null ? ['s' + shift] : []).forEach(function (k) { [f.by, mine].forEach(function (m) { (m.get(k) || []).forEach(function (e) { facts.set(e.id, e); }); }); });
  const s = INC.init(); Array.from(facts.values()).sort(hlc.compareEvents).forEach(function (e) { INC.step(s, e); }); return s;
}
const OLD = 'that shift was changed after you looked at it. Look again', GONE = 'nobody is asking for that any more';
/* @facts @clock — the moment a fact was written, by the later of its two stamps: a screen's clock turned back does not make a shift that has begun one still to come */
function when(e) { return Math.max(e.at || 0, (e.hlc && e.hlc.t) || 0); }
const RULES = {
  set: function (p, who, staff, e, held) { const x = book(p, held).shifts.get(p.shift); return !x ? (p.seen === null && p.set.start != null ? null : 'there is no such shift') : p.seen === x.last ? null : p.seen === null ? 'that shift is on the schedule already' : OLD; },
  publish: function (p, who, staff, e, held) { const s = book(p, held).shifts, n = p.shifts.filter(function (y) { return !s.has(y.shift) || s.get(y.shift).last !== y.seen; }).length; return n ? (n === 1 ? 'one of those shifts was' : n + ' of those shifts were') + ' changed after you looked. Look again, then show everybody' : null; },
  offer: function (p, who, staff, e, held) { const x = book(p, held).shifts.get(p.shift), l = on(x); return !l || l.who !== String(who.id) ? 'that shift is not ' + who.name + '\'s to give away' : p.seen !== x.shown ? OLD : l.start <= when(e) ? 'that shift has begun' : null; },
  keep: function (p, who, staff, e, held) { const x = book(p, held).shifts.get(p.shift); return x && x.offer && x.offer.by === String(who.id) && p.seen === x.shown ? null : 'a manager had answered already, or that shift was changed. Look again'; },
  take: function (p, who, staff, e, held) { const s = book(p, held), x = s.shifts.get(p.shift), me = String(who.id); return s.takes.has(p.take) || Array.from(s.takes.values()).some(function (t) { return t.by === me && waits(t, x); }) ? 'you asked for that shift already' : mayTake(x, me) || (p.seen !== x.shown ? OLD : x.live.start <= when(e) ? 'that shift has begun' : null); },
  leave: function (p, who, staff, e, held) { const t = book(p, held).takes.get(p.take); return t && t.by === String(who.id) && t.ok === null ? null : 'a manager had answered that already'; },
  answer: function (p, who, staff, e, held) { const s = book(p, held), t = s.takes.get(p.take), x = t && s.shifts.get(t.shift), asks = t && staff.byId.get(t.by); return !t ? GONE : t.ok !== null ? 'that was answered already' : t.by === String(who.id) && !staff.isOwner(who) ? 'somebody else answers what you ask for' : !p.ok ? null : !asks || asks.active === false ? 'that person does not work here any more' : !waits(t, x) ? 'that shift is not free any more' : p.seen !== x.last ? OLD : null; },
  off: function (p, who, staff, e, held) { return book(p, held).off.has(p.off) ? 'that is written down already' : null; },
  cancel: function (p, who, staff, e, held) { const o = book(p, held).off.get(p.off); return o && o.by === String(who.id) ? null : 'there is no such time off of ' + who.name + '\'s'; },
  timeAnswer: function (p, who, staff, e, held) { const o = book(p, held).off.get(p.off); return !o || o.gone ? GONE : o.by === String(who.id) && !staff.isOwner(who) ? 'somebody else answers what you ask for' : o.ok !== p.was ? 'somebody answered that meanwhile. Look again' : null; }
};

/* ---------- sums and warnings: nothing here is a fact ---------- */
/* @schedule — the shifts of a time, as planned or as everybody sees them: {shift, who, start, end, job, note} */
function between(view, from, to, live) { return view.shifts.map(function (x) { const s = live ? x.live : x.plan; return s && !s.gone && s.start >= from && s.start < to ? Object.assign({ shift: x.shift }, s) : null; }).filter(Boolean); }
/* @schedule @clock — whether somebody can work from start to end by the times they gave, day by day on this device's clock */
function free(week, start, end) {
  if (!week) return true; let at = start;
  while (at < end) { const d = new Date(at), m = d.getHours() * 60 + d.getMinutes(), next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime(), to = Math.min(end, next), z = new Date(to), till = to === next ? 1440 : z.getHours() * 60 + z.getMinutes(); if (!week[d.getDay()].some(function (x) { return x[0] <= m && till <= x[1]; })) return false; at = to; }
  return true;
}
/* @schedule — whether time off takes a shift away: one that begins in it, or runs on past four in the morning of its first day. Friday's close is not Saturday off */
function away(o, s) { return s.start < o.to && s.end > o.from + (s.start < o.from ? DAWN : 0); }
/* @schedule — what is wrong with a shift for somebody, in words: at another shift, off, cannot work then, too little rest, or over forty hours. all: every shift near it, the days
   before and after the week too; from and to: the week the forty hours are counted in */
function warn(view, s, who, all, from, to) {
  if (!who) return []; const out = [], own = all.filter(function (x) { return x.who === who && x.shift !== s.shift; });
  if (own.some(function (x) { return x.start < s.end && s.start < x.end; })) out.push('at another shift then');
  if (view.off.some(function (o) { return o.by === who && o.ok && away(o, s); })) out.push('has that time off'); else if (view.off.some(function (o) { return o.by === who && o.ok === null && away(o, s); })) out.push('asked for that time off');
  if (!free(view.can.get(who), s.start, s.end)) out.push('cannot work then'); if (own.some(function (x) { return (x.end < s.start && s.start - x.end < REST) || (s.end < x.start && x.start - s.end < REST); }) && !own.some(function (x) { return x.end === s.start || x.start === s.end; })) out.push('less than 8 hours to rest');
  if (minutes(own.filter(function (x) { return (from == null || x.start >= from) && (to == null || x.start < to); }).concat([s])) > WEEK_FULL) out.push('over 40 hours'); return out;
}
/* @schedule — the minutes of some shifts */
function minutes(list) { return list.reduce(function (n, x) { return n + Math.round((x.end - x.start) / 60000); }, 0); }
/* @schedule @payroll @money — what a week of shifts costs in whole cents at each person's hourly rate, everything over forty hours at time and a half. unknown: the people with no rate */
function cost(list, team) {
  const by = new Map(); list.forEach(function (x) { if (x.who) by.set(x.who, (by.get(x.who) || 0) + Math.round((x.end - x.start) / 60000)); }); let cents = 0; const unknown = [];
  by.forEach(function (min, id) { const p = team.find(function (t) { return t.id === id; }), rate = p && Number(p.rate) > 0 ? Math.round(p.rate * 100) : 0; if (!rate) { unknown.push(id); return; } const over = Math.max(0, min - WEEK_FULL); cents += Math.round((min * 2 + over) * rate / 120); }); return { cents: cents, unknown: unknown };
}
/* @schedule — a first draft for the open shifts of a week: only people who do that job (their own, or one they had a shift for), only when nothing is wrong with it, the fewest hours first. The
   shifts with the fewest people who could take them go first. What has begun is left alone. A person looks at it before it is published. Answers [{shift, who, seen}] */
function fill(view, team, from, to, now) {
  const all = between(view, from - DAY, to + DAY), inIt = function (s) { return s.start >= from && s.start < to; }, does = new Set(); view.shifts.forEach(function (x) { if (x.plan.who && !x.plan.gone) does.add(x.plan.who + '|' + x.plan.job); }); team.forEach(function (p) { if (p.dept) does.add(p.id + '|' + p.dept); }); const out = [];
  for (;;) {
    let best = null; all.filter(function (s) { return s.who === null && !s.skip && inIt(s) && s.start > (now || 0); }).forEach(function (s) { const c = team.filter(function (p) { return p.active !== false && does.has(p.id + '|' + s.job) && !warn(view, s, p.id, all, from, to).length; }); if (!c.length) s.skip = true; else if (!best || c.length < best.c.length) best = { s: s, c: c }; });
    if (!best) return out; const h = function (p) { return minutes(all.filter(function (x) { return x.who === p.id && inIt(x); })); }; best.c.sort(function (a, b) { return h(a) - h(b) || (a.id < b.id ? -1 : 1); }); best.s.who = best.c[0].id; out.push({ shift: best.s.shift, who: best.s.who, seen: view.byId.get(best.s.shift).last });
  }
}

const mine = { authority: 'self', self: 'by' }, boss = { authority: 'needs:schedule', pin: true };
const SCHEDULE = defineModule({
  name: 'schedule', version: 1, layer: 'operations', requires: ['staff'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'who works when: planned and published shifts, shifts given away and picked up, time off, and the times people can work' },
  facts: {
    'shift.set': Object.assign({ validate: vSet, rule: RULES.set, doc: 'A shift planned or changed. payload {shift, seen, set: {who?, start?, end?, job?, note?, gone?}}.' }, boss),
    'shift.publish': Object.assign({ validate: vPublish, rule: RULES.publish, doc: 'Shifts shown to everybody as planned now. payload {shifts: [{shift, seen}], tz?}.' }, boss),
    'shift.answer': Object.assign({ validate: answer('take', 'seen', function (v) { return v == null || isSeen(v); }), rule: RULES.answer, doc: 'Yes or no to somebody asking for a shift. payload {take, ok, seen, note?}.' }, boss),
    'time.answer': Object.assign({ validate: answer('off', 'was', function (v) { return v === null || typeof v === 'boolean'; }), rule: RULES.timeAnswer, doc: 'Yes or no to time off. payload {off, ok, was, note?}.' }, boss),
    'shift.offer': Object.assign({ validate: names('shift', OFFER), rule: RULES.offer, doc: 'A shift given away. payload {shift, by, seen, offer, to?}.' }, mine),
    'shift.keep': Object.assign({ validate: names('shift', SEEN), rule: RULES.keep, doc: 'Kept after all. payload {shift, by, seen}.' }, mine),
    'shift.take': Object.assign({ validate: names('shift', TAKE), rule: RULES.take, doc: 'Somebody asks for a shift. payload {shift, by, seen, take}.' }, mine),
    'shift.leave': Object.assign({ validate: names('take'), rule: RULES.leave, doc: 'Not after all. payload {take, by}.' }, mine),
    'time.off': Object.assign({ validate: names('off', OFF), rule: RULES.off, doc: 'Somebody asks for time off. payload {off, by, from, to, note?}.' }, mine),
    'time.cancel': Object.assign({ validate: names('off'), rule: RULES.cancel, doc: 'They take that back. payload {off, by}.' }, mine),
    'time.can': Object.assign({ validate: vCan, doc: 'The times somebody can work. payload {by, week}.' }, mine)
  },
  views: { schedule: fold }
});

module.exports = { SCHEDULE: SCHEDULE, MOST: MOST, away: away, fold: fold, AGG: AGG, between: between, free: free, mayTake: mayTake, warn: warn, minutes: minutes, cost: cost, fill: fill };
