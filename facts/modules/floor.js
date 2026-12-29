'use strict';
/* @facts @module @floor — THE FLOOR: where the tables stand, and who is coming or waiting for one (facts/modules/floor.js). Which table is taken is never written here: a table is taken while a check
   that names it is open, so the map can never disagree with the money.

     table.set   a table as it stands: its name, how many it seats, its shape and its place on the map (a grid of 24 by 14). Gone: not used any more
     guest.set   a party that is waiting or has booked: their name, how many, for when, and what became of them. Anybody working may write one, in their own name */
const { defineModule } = require('./define'), incfold = require('../core/incfold');
const AGG = 'floor', WIDE = 24, HIGH = 14, SHAPES = ['square', 'round', 'long', 'tall', 'bar'], STATES = ['waiting', 'booked', 'seated', 'left'];
/* @facts @validate — the small checks every fact here needs */
const isId = function (v) { return typeof v === 'string' && /^[\w-]{1,64}$/.test(v); }, text = function (v, max, empty) { return typeof v === 'string' && v.length <= max && (empty || v.trim().length > 0); }, whole = function (v, a, b) { return Number.isInteger(v) && v >= a && v <= b; };
/* what a table and a party are made of: null when a part is fine, or what is wrong with it. This may only widen after a release (a fact is kept for good) */
const TABLE = { name: function (v) { return text(v, 20) ? null : 'the name is up to 20 characters'; }, seats: function (v) { return whole(v, 1, 60) ? null : 'a table seats 1 to 60'; }, shape: function (v) { return SHAPES.indexOf(v) >= 0 ? null : 'the shape is one of ' + SHAPES.join(', '); }, x: function (v) { return whole(v, 0, WIDE - 1) ? null : 'x is a place on the map'; }, y: function (v) { return whole(v, 0, HIGH - 1) ? null : 'y is a place on the map'; }, room: function (v) { return text(v, 30, true) ? null : 'the room is a short name'; }, gone: function (v) { return typeof v === 'boolean' ? null : 'gone is yes or no'; } };
const GUEST = { name: function (v) { return text(v, 60) ? null : 'the name is up to 60 characters'; }, guests: function (v) { return whole(v, 1, 500) ? null : 'how many is a number from 1'; }, at: function (v) { return Number.isSafeInteger(v) && v > 0 ? null : 'at is when they come'; }, phone: function (v) { return text(v, 30, true) ? null : 'the phone is short'; }, note: function (v) { return text(v, 120, true) ? null : 'the note is short'; }, state: function (v) { return STATES.indexOf(v) >= 0 ? null : 'state is one of ' + STATES.join(', '); }, table: function (v) { return text(v, 20, true) ? null : 'the table is its name'; } };
/* @facts @validate — {id name, set}, every field known and right, and nothing else */
function vSet(name, parts, more) { return function (p) { if (!p || typeof p !== 'object' || Array.isArray(p)) return 'the payload is an object'; if (!isId(p[name])) return name + ' names it'; const s = p.set; if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed'; for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(parts, k)) return 'nobody knows what ' + k + ' is'; const no = parts[k](s[k]); if (no) return no; } const x = Object.keys(p).find(function (k) { return [name, 'set'].concat(more).indexOf(k) < 0; }); return x ? 'nobody knows what ' + x + ' is' : null; }; }
const INC = {
  init: function () { return { tables: new Map(), guests: new Map(), n: 0 }; },
  /* @facts @fold @floor — one fact onto the floor: the latest word on each part stands */
  step: function (s, e) { const p = e.payload, on = e.type === 'table.set' ? s.tables : s.guests, id = e.type === 'table.set' ? p.table : p.guest; let o = on.get(id); if (!o) on.set(id, o = e.type === 'table.set' ? { table: id, name: '', seats: 4, shape: 'square', x: 0, y: 0, room: '', gone: false } : { guest: id, name: '', guests: 2, at: e.at, since: e.at, phone: '', note: '', state: 'waiting', table: '', by: p.by }); on.set(id, Object.assign({}, o, p.set)); s.n++; },
  /* tables in the order people name them, by room; parties by when they come */
  view: function (s) { const tables = Array.from(s.tables.values()).filter(function (t) { return !t.gone && t.name; }).sort(function (a, b) { return a.room.localeCompare(b.room) || a.name.localeCompare(b.name, 'en', { numeric: true }); }), guests = Array.from(s.guests.values()).filter(function (g) { return g.name; }).sort(function (a, b) { return a.at - b.at || a.since - b.since; }); return { tables: tables, byId: s.tables, guests: guests, waiting: guests.filter(function (g) { return g.state === 'waiting'; }), booked: guests.filter(function (g) { return g.state === 'booked'; }), rooms: Array.from(new Set(tables.map(function (t) { return t.room; }))), n: s.n }; }
};
/* @facts @fold @floor — the floor from its facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @facts @floor @order — what stands on each table now: Map table id → its open checks, the longest first. A name is the same however it is typed; one that is no table's is left to the list */
function taken(view, checks) { const by = new Map(view.tables.map(function (t) { return [t.name.trim().toLowerCase(), t.table]; })), out = new Map(); checks.open.forEach(function (c) { const t = c.kind === 'dinein' && by.get(c.table.trim().toLowerCase()); if (!t) return; if (!out.has(t)) out.set(t, []); out.get(t).push(c); }); out.forEach(function (l) { l.sort(function (a, b) { return a.openedAt - b.openedAt; }); }); return out; }
const seen = new WeakMap();
/* @facts @hub @floor — one party sits at one table: two people who seat them at the same moment are told, the second one */
function seatRule(p, who, staff, e, held) { if (p.set.state !== 'seated') return null; let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, at: new Map() }); const put = function (m, x) { if (x.type === 'guest.set' && x.payload.set.state) m.set(x.payload.guest, x.payload.set); }; for (; b.n < held.master.length; b.n++) put(b.at, held.master[b.n]); const top = new Map(); held.staged.forEach(function (x) { put(top, x); }); const g = top.get(p.guest) || b.at.get(p.guest); return g && g.state === 'seated' && g.table !== p.set.table ? 'that party sits at table ' + (g.table || '?') + ' already. Look at both checks' : null; }
const FLOOR = defineModule({
  name: 'floor', version: 1, layer: 'operations', requires: ['staff'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'where the tables stand, and who waits for one' },
  facts: {
    'table.set': { authority: 'needs:settings', pin: true, validate: vSet('table', TABLE, []), doc: 'A table as it stands. payload {table, set: {name?, seats?, shape?, x?, y?, room?, gone?}}.' },
    'guest.set': { authority: 'self', self: 'by', late: true, validate: vSet('guest', GUEST, ['by']), rule: seatRule, doc: 'A party that waits or has booked. payload {guest, by, set: {name?, guests?, at?, phone?, note?, state?, table?}}.' }
  }
});
module.exports = { FLOOR: FLOOR, fold: fold, AGG: AGG, taken: taken, WIDE: WIDE, HIGH: HIGH, SHAPES: SHAPES };
