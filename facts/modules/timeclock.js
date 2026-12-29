/* @facts @module @timeclock — THE TIME CLOCK MODULE: clock-ins and clock-outs every station shares, breaks, and the corrections a
   manager makes, as facts (docs/V2-MODULAR-IMPORT.md, Part 3's worked example). This repo's own file.
   What comes from the engine: the clock.* types and their fold (facts/aggregates/timeclock.js, imported) — which clock-out closes which
   shift, orphans kept visible, a real punch always outranking an automatic close, both sides of a genuine dispute kept. This module
   ADOPTS those types and gives each its authority:
     clock.in, clock.out            the person themselves, an owner, or someone with "payroll" — and NO PIN check by the hub: nobody is
                                    ever kept off the clock because the internet is down
     clock.edit, clock.void, clock.manual   "payroll" (or an owner) AND a PIN the hub checked (facts/modules/pingrant.js)
     clock.autoclose                the hub only
   What Custom POS adds: unpaid breaks (break.start / break.end, the same authority as a punch), the wage a clock-in already written
   carries (no tablet writes one since 11/1 — wageRule; a shift with none reads null, so the person's wage applies), and a COMPAT PROJECTION: punches(facts, staff) rebuilds DB.punches' exact shape from the facts, so the
   existing tip-pool, labor-cost and report code reads shared punches without being rewritten first. */
'use strict';
const { defineModule } = require('./define');
const TC = require('../aggregates/timeclock');

/* @fact @validate — a real moment in milliseconds */
const isMs = function (v) { return typeof v === 'number' && Number.isFinite(v) && v > 0; };
/* @facts @timeclock — why a break fact is malformed, or null */
function vBreak(p) { if (typeof p.empId !== 'string' || !p.empId) return 'empId names the person'; if (typeof p.shiftId !== 'string' || !p.shiftId) return 'a break names its shift'; return isMs(p.at) ? null : 'at is a real time'; }
/* @facts @fold @timeclock — breaks by shift: { byShift: { shiftId: [{start, end|null}] } }; an end closes that shift's open break; a fix
   puts what somebody with the payroll right says in the place of all of them. said: the end was only told later, and when */
function foldBreaks(evs) {
  /* stage-2 review: a plain {} let a fact naming shift "constructor" break every device's fold for good (facts are forever); a map with no
     prototype cannot be poisoned. The facts go in the order they were made (their hybrid clock), not by the time a tablet wrote in them,
     and an end written a moment before its start (a skewed tablet) closes the break at its start instead of leaving it open forever. */
  const byShift = Object.create(null), at = function (e) { return e.hlc ? [e.hlc.t || 0, e.hlc.c || 0] : [e.payload.at, 0]; };
  evs.slice().sort(function (a, b) { const x = at(a), y = at(b); return (x[0] - y[0]) || (x[1] - y[1]) || String(a.id).localeCompare(String(b.id)); }).forEach(function (e) {
    if (e.type !== 'break.start' && e.type !== 'break.end' && e.type !== 'break.fix') return;
    const p = e.payload, list = byShift[p.shiftId] = byShift[p.shiftId] || [];
    if (e.type === 'break.fix') byShift[p.shiftId] = p.breaks.map(function (b) { return { start: b.start, end: b.end }; });
    else if (e.type === 'break.start') { if (!list.some(function (b) { return b.end == null; })) list.push({ start: p.at, end: null }); }
    else if (e.type === 'break.end') { const open = list.filter(function (b) { return b.end == null; })[0]; if (open) { open.end = Math.max(p.at, open.start); if (e.at - p.at > 600000) open.said = e.at; } }
  });
  return { byShift: byShift };
}
/* a shift id a break may name: an event id (station/…), as every clock-in's is — judged on NEW facts only (law 1). The station part is the
   hub's own rule for a station name (any text but "/", 1 to 64 characters): skeptic 11/1 found a device the hub enrolled as "Front Counter"
   could clock in and out but never start a break, because this allowed no space */
const SHIFT_ID = /^[^/]{1,64}\/[A-Za-z0-9_.:-]{1,128}$/;
/* @facts @timeclock — a new break must name a real-looking shift id */
function admitBreak(p) { return SHIFT_ID.test(String(p.shiftId)) ? null : 'a break names its shift by the clock-in\'s id'; }
/* @facts @timeclock @payroll — a wage on a clock-in is a pay figure, and a clock-in is never PIN-checked (nobody is kept off the clock), so
   no tablet writes one: the person's wage from setup applies, as the app has sent none since the stage-2 review. Skeptic 11/1: a lost
   tablet's key could put any wage on a punch by naming the owner, while the same figure as a rate (employee.set) needs "employees" and
   the owner's PIN checked by the hub. A punch the hub writes itself is not judged here. */
function wageRule(p) { return p.wage != null ? 'a clock-in carries no wage from a tablet — a pay rate is set on the person (employee.set), with a PIN the hub checked' : null; }

/* @facts @timeclock — local HH:MM, as the clock station shows the wall clock */
function hm(ms) { return new Date(ms).toTimeString().slice(0, 5); }
/* @facts @timeclock @payroll — DB.punches' exact shape from the facts: [{staffId, name, in, inTs, out, outTs, breaks:[{start,startTs,end,endTs}], wage}].
   staff: { byId } (the staff module's list) for names; a voided shift never pays, so it is left out, as DB.punches never held one.
   ids (optional, rollout step 5): a Map this fills with each punch → its shift's id (the clock-in fact's), for the clock kit's adapter
   (pos.html clockKitFor), which names the shift a clock-out or a break belongs to; the punch itself keeps DB.punches' exact shape. */
function punches(facts, staff, ids) {
  const clock = facts.filter(function (e) { return /^clock\./.test(e.type); });
  const view = TC.fold(clock), src = new Map(); clock.forEach(function (e) { if (e.type === 'clock.in' || e.type === 'clock.manual') src.set(e.id, e); });
  /* a break names the clock-in its tablet saw open; a second clock-in from a tablet that had not yet seen the first is an extra tap of the
     same shift (the engine's fold, extraIns), so each break is folded under the shift its clock-in belongs to — skeptic 11/1: a break named
     after the extra tap vanished from the punches and was paid as worked time (a start and its end may name different taps) */
  const shiftOf = new Map(); (view.shifts || []).forEach(function (s) { shiftOf.set(s.id, s.id); (s.extraIns || []).forEach(function (t) { if (t && t.id) shiftOf.set(t.id, s.id); }); });
  const brk = foldBreaks(facts.filter(function (e) { return /^break\./.test(e.type); }).map(function (e) {
    const to = shiftOf.get(e.payload.shiftId); return (to && to !== e.payload.shiftId) ? Object.assign({}, e, { payload: Object.assign({}, e.payload, { shiftId: to }) }) : e; }));
  const byId = (staff && staff.byId) || new Map();
  /* a very long shift: what the person said about when they left goes with their clock-out; a change made for them says who, why and what it was before, and whether they signed it (a change without a reason is from before this, and reads as it always did) */
  const said = new Map(), edits = new Map(), signed = new Map(), owner = new Map(), outs = new Map(); (view.shifts || []).forEach(function (s) { owner.set(s.id, String(s.empId)); });
  facts.forEach(function (e) { const p = e.payload, sid = p.shiftId && (shiftOf.get(p.shiftId) || p.shiftId); if (e.type === 'clock.out') outs.set(e.id, e); if (sid && owner.get(sid) !== String(p.empId)) return;   /* a fact that names somebody else than whose shift it is says nothing about it */
    if (e.type === 'clock.out' && p.said && sid) said.set(sid, p.said); else if (e.type === 'clock.edit' && typeof p.why === 'string') edits.set(sid, e); else if (e.type === 'hours.signed') signed.set(p.edit + '|' + p.empId, p); });
  return (view.shifts || []).filter(function (s) { return s.status !== 'void' && !s.voided; }).map(function (s) {
    /* the wage written at punch time; none written is null (not 0), so pos.html falls back to the person's wage as DB.punches always did — a 0 would cost the shift nothing (10/31: the history fixture caught a manual shift costed at $0) */
    const who = byId.get(String(s.empId)), from = src.get(s.id), wage = from && typeof from.payload.wage === 'number' ? from.payload.wage : null;
    const out = s.out != null ? s.out : null;
    /* a break ends no later than its shift: a closed shift with a break never ended would count as on break until NOW, and pos.html's
       paid time (clocked minus breaks, floored at 0) would fall to nothing (stage-2 review) */
    const cap = function (t) { return out != null ? Math.min(t, out) : t; };
    const row = { staffId: s.empId, name: who ? who.name : String(s.empId), in: hm(s.in), inTs: s.in, out: out != null ? hm(out) : null, outTs: out,
      breaks: (brk.byShift[s.id] || []).map(function (b) { const st = cap(b.start), en = b.end != null ? cap(b.end) : (out != null ? out : null); return { start: hm(st), startTs: st, end: en != null ? hm(en) : null, endTs: en }; }), wage: wage };
    if (said.has(s.id)) row.said = said.get(s.id);
    /* any clock-out that says, or was written, more than fourteen hours after they came keeps the shift on the list, whichever one counts now */
    if (s.closes.some(function (c) { const o = outs.get(c.id), end = o ? Math.max(o.payload.at, o.at || 0) : 0; return o && (s.in >= HOURS_FROM || o.payload.at >= HOURS_FROM) && end - s.in > LONG_SHIFT; })) row.long = true;
    const fx = edits.get(s.id); if (fx) { const by = byId.get(String(fx.actor)), sg = signed.get(fx.id + '|' + s.empId), own = s.closes.filter(function (c) { return c.kind !== 'edit'; }).pop();
      row.fix = { id: fx.id, by: by ? by.name : String(fx.actor), why: String(fx.payload.why || ''), ts: fx.at, in: from ? (from.payload.at != null ? from.payload.at : from.payload.in) : s.in, out: own ? own.at : null }; if (sg) { row.fix.ok = !!sg.ok; if (sg.note) row.fix.note = sg.note; } }
    if (ids) ids.set(row, s.id);
    return row;
  }).sort(function (a, b) { return a.inTs - b.inTs; });
}
/* the rule for very long shifts starts with the version that brought it: a shift that had ended before then keeps its hours and its pay. The page has the same two numbers */
const LONG_SHIFT = 14 * 3600000, HOURS_FROM = Date.UTC(2026, 11, 20);
/* @facts @timeclock — the open shift of a person (its id is the clock.in fact's), or null */
function openShift(facts, empId) { return TC.openShiftId(TC.fold(facts.filter(function (e) { return /^clock\./.test(e.type); })), empId); }

/* @facts @timeclock @payroll @permission — nobody puts right their own hours: somebody else with the payroll right does. Only an owner, who has nobody above them, may */
function notOwn(p, who) { return who && String(who.id) === String(p.empId) && who.role !== 'owner' ? who.name + ' cannot change their own hours: somebody else who does payroll has to' : null; }
/* @facts @timeclock @payroll @validate — the worker's answer to a change of their hours: which change, right or not, and their words */
function vSigned(p) { if (typeof p.empId !== 'string' || !p.empId) return 'empId names the person'; if (typeof p.edit !== 'string' || !p.edit || p.edit.length > 200) return 'edit names the change'; if (typeof p.ok !== 'boolean') return 'ok is yes or no'; return p.note == null || (typeof p.note === 'string' && p.note.length <= 300) ? null : 'the note is up to 300 characters'; }
/* @facts @timeclock @payroll @permission — a change of somebody's hours: never one's own, and it says why, because the worker is shown it */
function changeRule(p, who) { return notOwn(p, who) || (typeof p.why === 'string' && p.why.trim() && p.why.length <= 300 ? null : 'a change of hours says why, in up to 300 characters'); }
/* @facts @timeclock @payroll @validate — the breaks of one shift as they were: up to 20, one after the other, and why they are changed */
function vFix(p) {
  if (typeof p.empId !== 'string' || !p.empId) return 'empId names the person'; if (typeof p.shiftId !== 'string' || !p.shiftId) return 'a break names its shift'; if (typeof p.why !== 'string' || !p.why.trim() || p.why.length > 300) return 'a change of hours says why, in up to 300 characters';
  if (!Array.isArray(p.breaks) || p.breaks.length > 20) return 'breaks lists up to 20'; let till = 0; return p.breaks.every(function (b) { const ok = b && isMs(b.start) && isMs(b.end) && b.start >= till && b.end > b.start; till = b && b.end; return ok; }) ? null : 'each break has a start and an end after it, and they do not overlap';
}
/* @facts @timeclock — whose shift a break or a change is for, as the hub knows it: a person's id, or null while it has not heard of that clock-in */
function shiftOwner(id, held) { const s = held.staged.concat(held.master).find(function (x) { return x.id === id && (x.type === 'clock.in' || x.type === 'clock.manual'); }); return s ? String(s.payload.empId) : null; }
/* @facts @timeclock @permission — a break is on one's own shift. One the hub has not heard of yet blocks nobody */
function breakRule(p, who, staff, e, held) { const o = shiftOwner(p.shiftId, held); return o !== null && o !== String(p.empId) ? 'that is not a shift of theirs' : timeRule(p, who, staff, e, held); }
/* @facts @payroll @validate — what somebody earns an hour from a moment on, in whole cents */
function vRate(p) { return typeof p.empId !== 'string' || !p.empId ? 'empId names the person' : !Number.isInteger(p.cents) || p.cents < 0 || p.cents > 100000 ? 'cents is whole cents an hour, up to 1000 dollars' : isMs(p.from) ? null : 'from is a real time'; }
/* @facts @payroll @permission — not one's own, and not from a day still to come: until then the old one would be gone already */
function rateRule(p, who, staff, e) { return notOwn(p, who) || (p.from > Math.max(e.at || 0, (e.hlc && e.hlc.t) || 0) + AHEAD ? 'a rate counts from today or from a day before' : null); }
/* @facts @payroll @fold — everybody's rate over time: Map person → [{from, cents}], in order. Each new word on it, a person's own record (employee.set) or a rate with its day (pay.rate), counts from its
   moment on, in the place of all that was said for after it. The first one holds for all before it too. So a raise changes nothing that was worked already, and a slip is put right by saying from which day */
function rates(facts) {
  const m = new Map(); facts.filter(function (e) { return e.type === 'pay.rate' || (e.type === 'employee.set' && e.payload.set && 'rate' in e.payload.set); }).sort(function (a, b) { return a.hlc.t - b.hlc.t || a.hlc.c - b.hlc.c || (a.id < b.id ? -1 : 1); }).forEach(function (e) {
    const p = e.payload, set = e.type === 'employee.set', from = set ? e.at : p.from, cents = set ? Math.round((+p.set.rate || 0) * 100) : p.cents; const l = m.get(p.empId); m.set(p.empId, l ? l.filter(function (x) { return x.from < from; }).concat([{ from: from, cents: cents }]) : [{ from: 0, cents: cents }]); }); return m;
}
/* @facts @payroll — the rate that held at a moment, in cents; 0 when none was ever set */
function rateAt(list, at) { let r = null; (list || []).forEach(function (x) { if (x.from <= at) r = x; }); return r ? r.cents : 0; }
/* @facts @timeclock @payroll @permission — never on one's own shift, whoever the fact says it is about: the hub looks up whose shift that is */
function fixRule(p, who, staff, e, held) { const own = notOwn(p, who); if (own) return own; return shiftOwner(p.shiftId, held) === String(p.empId) ? null : 'that is not a shift of theirs'; }
const AHEAD = 5 * 60000;
/* @facts @timeclock @payroll @permission — the time on a punch: never later than the moment it was written, and somebody who has left punches only for work before that */
function timeRule(p, who, staff, e, held) {
  const at = p.at != null ? p.at : e.type === 'clock.in' ? p.in : p.out, wrote = Math.max(e.at || 0, (e.hlc && e.hlc.t) || 0); if (typeof at !== 'number') return null; if (at > wrote + AHEAD) return 'a punch is never for a time still to come'; if (!who || who.active !== false) return null;
  let left = 0; held.master.concat(held.staged).forEach(function (x) { if (x.type === 'employee.set' && x.payload.empId === who.id && x.payload.set && x.payload.set.active != null) left = x.payload.set.active ? Infinity : x.at; }); return at <= left ? null : who.name + ' does not work here any more';
}
const PUNCH = { authority: 'self-or:payroll', self: 'empId', late: true };   /* late: hours worked with no connection still count when the person was marked as left in between */
const FIX = { authority: 'needs:payroll', self: 'empId', pin: true, rule: notOwn };
const TIMECLOCK = defineModule({
  name: 'timeclock', version: 1, layer: 'operations', requires: ['staff'],
  aggregate: { name: 'breaks', fold: foldBreaks, doc: 'unpaid breaks inside a shift (Custom POS\'s; the engine\'s clock has none)' },
  facts: {
    'clock.in': Object.assign({ adopt: true, rule: function (p, who, staff, e, held) { return wageRule(p) || timeRule(p, who, staff, e, held); } }, PUNCH), 'clock.out': Object.assign({ adopt: true, rule: timeRule }, PUNCH),
    'clock.edit': Object.assign({ adopt: true }, FIX, { rule: changeRule }), 'clock.void': Object.assign({ adopt: true }, FIX), 'clock.manual': Object.assign({ adopt: true }, FIX),
    'clock.autoclose': { adopt: true, authority: 'hub-only' },
    'hours.signed': { authority: 'self', self: 'empId', validate: vSigned, doc: 'A worker signs a change of their hours, or says it is wrong. payload {empId, edit, ok, note?}' },
    'break.fix': { authority: 'needs:payroll', self: 'empId', pin: true, validate: vFix, admit: admitBreak, rule: fixRule, doc: 'The breaks of a shift put right, in the place of all that were tapped. payload {empId, shiftId, breaks: [{start, end}], why}' },
    'pay.rate': { authority: 'needs:employees', pin: true, validate: vRate, rule: rateRule, doc: 'What somebody earns an hour from a moment on. payload {empId, cents, from}' },
    'break.start': Object.assign({ validate: vBreak, admit: admitBreak, rule: breakRule, doc: 'A break starts inside a shift. payload {empId, shiftId, at}' }, PUNCH),
    'break.end': Object.assign({ validate: vBreak, admit: admitBreak, rule: breakRule, doc: 'The open break of a shift ends. payload {empId, shiftId, at}' }, PUNCH)
  },
  views: { shifts: function (facts) { return TC.fold(facts.filter(function (e) { return /^clock\./.test(e.type); })); }, breaks: foldBreaks, punches: punches },
  needsConfig: { 'labor.mealAfterHrs': 5, 'labor.mealMins': 30, 'labor.restEveryHrs': 4, 'labor.restMins': 10, 'timeclock.autoCloseAfterHrs': 0 }
});

module.exports = { TIMECLOCK: TIMECLOCK, LONG_SHIFT: LONG_SHIFT, HOURS_FROM: HOURS_FROM, punches: punches, openShift: openShift, foldBreaks: foldBreaks, rates: rates, rateAt: rateAt };
