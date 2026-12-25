/* @facts @module @booking @employee — WHAT THE WHOLE SHOP MUST SEE: safety reports and appointments, as facts every computer reads. This repo's own file. Before it, a call
   for help stayed on the computer it was made on, and two counters could give the same person the same hour.

     safety.report   what happened, who says so, and whether they need help now. Written once: a second one under the same id changes nothing.
     safety.seen     somebody has seen it. A report is never taken away.
     booking.set     an appointment made or changed, FIELD BY FIELD, latest wins per field. One taken off is status REMOVED, kept in history.

   Any device of the shop may write them: nobody is asked for a PIN before they can call for help, and an appointment gives nothing away. */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');

const AGG = 'board', STATUS = ['BOOKED', 'CHECKEDIN', 'REMOVED'];
/* @facts @validate — text up to max long; empty only where allowed */
function text(v, max, mayBeEmpty) { return typeof v === 'string' && (mayBeEmpty || v.trim().length > 0) && v.length <= max; }
/* the fields of an appointment and what each may be: null when it is fine, or what is wrong with it */
const BOOKING = {
  name: function (v) { return text(v, 120, true) ? null : 'the name is up to 120 characters'; },
  service: function (v) { return text(v, 80) ? null : 'service names what is booked'; },
  date: function (v) { return typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v) ? null : 'the date is like 2026-05-31'; },
  time: function (v) { return typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? null : 'the time is like 09:30'; },
  staff: function (v) { return text(v, 120, true) ? null : 'staff is a name'; },
  phone: function (v) { return text(v, 40, true) ? null : 'the phone is up to 40 characters'; },
  status: function (v) { return STATUS.indexOf(v) >= 0 ? null : 'status is one of ' + STATUS.join(', '); },
  orderNo: function (v) { return (typeof v === 'number' && Number.isFinite(v)) || text(v, 40) ? null : 'orderNo is the order it became'; }
};
/* @facts @validate — an id that can be a key: short, and none of the words an object already has */
function isId(v) { return text(v, 64) && !/^(__proto__|constructor|prototype)$/.test(v); }
/* @facts @validate — nothing on a fact that nobody declared */
function only(p, names) { const x = Object.keys(p).filter(function (k) { return names.indexOf(k) < 0; }); return x.length ? '"' + x[0] + '" does not belong on this fact' : null; }
/* @facts @employee @validate — a safety report's shape */
function vReport(p) {
  if (!isId(p.id)) return 'id names the report';
  if (!text(p.kind, 80) || !text(p.name, 120) || (p.note != null && !text(p.note, 1000, true)) || typeof p.urgent !== 'boolean') return 'a report says what, who, and whether it is urgent';
  if (p.staffId != null && !text(p.staffId, 64)) return 'staffId names the person';
  return Number.isSafeInteger(p.ts) && p.ts > 0 ? only(p, ['id', 'kind', 'name', 'note', 'urgent', 'staffId', 'ts']) : 'ts is a moment in milliseconds';
}
/* @facts @employee @validate — seeing a report names it and nothing more */
function vSeen(p) { return isId(p.id) ? only(p, ['id']) : 'id names the report'; }
/* @facts @booking @validate — an appointment's change: known fields only, each well formed */
function vBooking(p) {
  if (!isId(p.id)) return 'id names the appointment'; const s = p.set;
  if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed';
  for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(BOOKING, k)) return '"' + k + '" is not part of an appointment'; const why = BOOKING[k](s[k]); if (why) return why; }
  return only(p, ['id', 'set']);
}

const INC = {
  init: function () { return { reports: new Map(), seen: new Map(), bookings: new Map() }; },
  /* @fact @fold @booking @employee — one fact onto the board: the first report under an id stands, seen is kept even when it comes before the report, bookings field by field */
  step: function (s, e) {
    const p = e.payload || {};
    if (e.type === 'safety.report') { if (!s.reports.has(p.id)) s.reports.set(p.id, Object.assign({}, p, { station: e.station })); }
    else if (e.type === 'safety.seen') { if (!s.seen.has(p.id)) s.seen.set(p.id, { at: e.at, station: e.station }); }
    else if (e.type === 'booking.set') s.bookings.set(p.id, Object.assign({ id: p.id }, s.bookings.get(p.id), p.set));
  },
  /* @facts @fold @booking @employee — reports (each with ack and who saw it where) and bookings, in the order they were first written */
  view: function (s) { return { reports: Array.from(s.reports.values()).map(function (r) { return Object.assign({}, r, { ack: s.seen.has(r.id), seen: s.seen.get(r.id) || null }); }), bookings: Array.from(s.bookings.values()).map(function (b) { return Object.assign({}, b); }) }; }
};
/* @facts @fold @booking @employee — the board over a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

/* so many of each from one device in an hour, and no more: anybody may call for help, so a broken or stolen device must not be able to fill every register. More wait on that device */
const A_HOUR = { 'safety.report': 60, 'safety.seen': 600, 'booking.set': 600 };
/* @facts @validate @watchdog — refuses what one device sends over its share of the last hour, by the hub's own clock */
function share(p, who, staff, e, held) {
  let n = 0; const most = A_HOUR[e.type], from = Date.now() - 3600000, mine = function (x) { if (x.type === e.type && x.station === e.station) n++; };
  held.staged.forEach(mine); for (let i = held.master.length - 1; i >= 0 && n < most && !(held.master[i].hubAt < from); i--) mine(held.master[i]);
  return n >= most ? 'more than ' + most + ' of these from one device in an hour' : null;
}

const BOARD = defineModule({
  name: 'board', version: 1, layer: 'operations',
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'safety reports (written once, then seen) and appointments (field by field, latest wins per field)' },
  facts: {
    'safety.report': { authority: 'any', rule: share, validate: vReport, doc: 'A safety report. payload {id, kind, name, note?, urgent, staffId?, ts}.' },
    'safety.seen': { authority: 'any', rule: share, validate: vSeen, doc: 'Somebody has seen a safety report. payload {id}.' },
    'booking.set': { authority: 'any', rule: share, validate: vBooking, doc: 'An appointment made or changed, field by field. payload {id, set: {name?, service?, date?, time?, staff?, phone?, status?, orderNo?}}.' }
  },
  views: { board: function (facts) { return fold(facts); } }
});

module.exports = { BOARD: BOARD, A_HOUR: A_HOUR, fold: fold, AGG: AGG };
