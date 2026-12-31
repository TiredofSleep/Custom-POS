'use strict';
/* @facts @module @order @money @station — OLD CHECKS (facts/modules/past.js). A restaurant has few checks open at once and thousands that ended long ago. The hub puts the ones that ended more than five
   weeks ago in a file of their own (facts/past.js), so that every screen starts and works as fast in its tenth year as in its first week. They are not gone: a report, a refund or a search brings them back.

     past.cut     the hub: everything that ended before `at` is put away. shelf: how much of each thing there should be in the kitchen at that moment, and what it cost, since the sales it is worked
                  out from are put away. left: how many of a counted dish were left then (less than nothing when more was sold than there were), and what had come in of it since it was counted (got) */
const { defineModule } = require('./define'), incfold = require('../core/incfold');
const AGG = 'past';
/* @facts @validate — an id, as free as the menu's and the kitchen's own; a whole number; a thing with only these fields */
const isId = function (v) { return typeof v === 'string' && v.length >= 1 && v.length <= 64; }, whole = function (v) { return Number.isSafeInteger(v); }, has = function (o, l) { return !!o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).every(function (k) { return l.indexOf(k) >= 0; }); };
/* @facts @validate — one cut */
function vCut(p) {
  if (!has(p, ['cut', 'at', 'shelf', 'left'])) return 'the payload is cut, at, shelf and left'; if (!whole(p.cut) || p.cut < 1) return 'cut is a number from 1 up'; if (!whole(p.at) || p.at <= 0) return 'at is a time';
  if (!Array.isArray(p.shelf) || p.shelf.length > 5000 || !p.shelf.every(function (x) { return has(x, ['thing', 'on', 'counted', 'cents', 'micro']) && isId(x.thing) && (x.on === null || whole(x.on)) && whole(x.counted) && (x.cents == null) === (x.micro == null) && (x.cents == null || (whole(x.cents) && whole(x.micro) && x.micro > 0)); })) return 'shelf says what there should be of each thing';
  return Array.isArray(p.left) && p.left.length <= 100000 && p.left.every(function (x) { return has(x, ['item', 'left', 'got']) && isId(x.item) && whole(x.left) && (x.got === undefined || whole(x.got)); }) ? null : 'left says how many of a dish there were';
}
const INC = {
  init: function () { return { cuts: new Map() }; },
  /* @facts @fold — the latest word on a cut stands: a hub that was put back from a copy counts on from there, and a screen may know a cut that was lost with it */
  step: function (s, e) { const p = e.payload, was = s.cuts.get(p.cut); if (!was || p.at > was.at) s.cuts.set(p.cut, { cut: p.cut, at: p.at, shelf: new Map(p.shelf.map(function (x) { return [x.thing, { on: x.on, counted: x.counted, cost: x.cents == null ? null : { cents: x.cents, micro: x.micro } }]; })), left: new Map(p.left.map(function (x) { return [x.item, x.left]; })), got: new Map(p.left.map(function (x) { return [x.item, x.got || 0]; })) }); },
  view: function (s) { const all = Array.from(s.cuts.values()), l = all.filter(function (x) { return !all.some(function (y) { return y.cut < x.cut && y.at > x.at; }); }).sort(function (a, b) { return a.cut - b.cut; }); return { cuts: l, last: l.length ? l[l.length - 1] : null }; }
};
/* @facts @fold — the cuts from their facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @facts @inventory @catalog — how many of a dish were left and when that was said: by a person, or at the last cut when what was sold since is partly put away. What came in after that cut is added */
function since(cut, item) { return cut && item.leftAt < cut.at && cut.left.has(item.item) ? { left: cut.left.get(item.item) + (item.got || 0) - ((cut.got && cut.got.get(item.item)) || 0), at: cut.at - 1 } : { left: item.left, at: item.leftAt }; }
/* @facts @station @storage — a screen's own record without what the hub has put away. rows: one thing each, {ev}, {ack}, {unack} or {adopt}; ids: a set of them. What was not sent yet is in none of them */
function idOf(row) { const x = row && (row.ev || row.ack || row.unack || row.adopt); return x ? x.id : null; }
const PAST = defineModule({
  name: 'past', version: 1, layer: 'operations', requires: ['staff', 'checks'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'when old checks were put away, and what the kitchen\'s stock was then' },
  facts: { 'past.cut': { authority: 'hub-only', validate: vCut, doc: 'Checks that ended before a time are put away. payload {cut, at, shelf: [{thing, on, counted, cents?, micro?}], left: [{item, left, got?}]}.' } }
});
module.exports = { PAST: PAST, AGG: AGG, INC: INC, fold: fold, since: since, idOf: idOf };
