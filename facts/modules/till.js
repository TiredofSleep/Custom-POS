'use strict';
/* @facts @module @money — THE CASH DRAWERS: what was put in at the start, what went in or out for another reason, and what was counted at the end (facts/modules/till.js). The cash guests paid is
   never written here: it is on the checks, by the register that took it, so what should be in a drawer is worked out and cannot be typed wrong.

     till.open    a drawer begins: which register it stands at, and the money put in it
     till.move    money in or out that no guest paid: change from the bank, a supplier paid in cash
     till.close   it was counted. Whoever counts is not shown what it should be before they have written what it is

   What belongs to a drawer goes by the order things were written in (hlc), which only ever goes forward, and never by the clock on the wall: turning a clock back hides nothing. */
const { defineModule } = require('./define'), incfold = require('../core/incfold'), hlc = require('../core/hlc');
const AGG = 'till';
/* @facts @validate — the small checks every fact here needs */
const isId = function (v) { return typeof v === 'string' && /^[\w-]{1,64}$/.test(v); }, isCents = function (v) { return Number.isSafeInteger(v) && v >= 0 && v <= 1e9; }, text = function (v, max, empty) { return typeof v === 'string' && v.length <= max && (empty || v.trim().length > 0); };
/* @facts @validate — a payload with only these fields, each right */
function shape(checks) { return function (p) { if (!p || typeof p !== 'object' || Array.isArray(p)) return 'the payload is an object'; for (const k of Object.keys(checks)) { const no = checks[k](p[k]); if (no) return no; } const x = Object.keys(p).find(function (k) { return !checks[k]; }); return x ? 'nobody knows what ' + x + ' is' : null; }; }
/* @facts @validate — an id, and whole cents, as words when they are not */
const id = function (v) { return isId(v) ? null : 'an id names it'; }, cents = function (v) { return isCents(v) ? null : 'it is whole cents'; };
const INC = {
  init: function () { return { tills: new Map(), n: 0 }; },
  /* @facts @fold @money — one fact onto its drawer. The first opening and the first count stand */
  step: function (s, e) { const p = e.payload, t = s.tills.get(p.till); if (e.type === 'till.open') { if (!t) s.tills.set(p.till, { till: p.till, at: p.at, cents: p.cents, by: p.by, from: e.at, h: e.hlc, moves: [], to: 0, end: null, counted: null, closedBy: null, note: '' }); } else if (t && !t.end && e.type === 'till.move') { if (!t.moves.some(function (m) { return m.move === p.move; })) t.moves.push({ move: p.move, cents: p.cents, out: p.out, why: p.why, by: String(e.actor), at: e.at }); } else if (t && !t.end) { t.to = e.at; t.end = e.hlc; t.counted = p.counted; t.closedBy = p.by; t.note = p.note || ''; } s.n++; },
  view: function (s) { const l = Array.from(s.tills.values()); return { tills: l, byId: s.tills, open: l.filter(function (t) { return !t.end; }), n: s.n }; }
};
/* @facts @fold @money — the drawers from their facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @facts @money — whether something written then, at that register, belongs to a drawer */
function inside(t, x) { return x.on === t.at && hlc.compare(x.h, t.h) >= 0 && (!t.end || hlc.compare(x.h, t.end) < 0); }
/* @facts @money — every time cash went in or out of a drawer for a check: {kind, cents, on, h, at, by}. A tip written in later counts when and where it was written */
function cash(c) { const out = []; c.pays.forEach(function (p) { if (p.how !== 'cash') return; out.push({ kind: 'sales', cents: p.cents, on: p.on, h: p.h, at: p.at, by: p.by }); p.tips.forEach(function (x) { if (x.cents) out.push(Object.assign({ kind: 'tips' }, x)); }); c.refunds.forEach(function (r) { if (r.pay === p.pay) out.push({ kind: 'back', cents: -(r.cents + r.tip), on: r.on, h: r.h, at: r.at, by: r.by }); }); }); return out; }
/* @facts @money @report — what should be in a drawer: {start, sales, tips, back, moved, should, off}. off: what was counted less what should be there, null before it was counted. checks: the
   checks view */
function sums(t, checks) {
  const o = { start: t.cents, sales: 0, tips: 0, back: 0, moved: 0, should: 0, off: null }; checks.checks.forEach(function (c) { if (c.pays.length) cash(c).forEach(function (x) { if (inside(t, x)) o[x.kind] += x.kind === 'back' ? -x.cents : x.cents; }); });
  t.moves.forEach(function (m) { o.moved += m.out ? -m.cents : m.cents; }); o.should = o.start + o.sales + o.tips - o.back + o.moved; if (t.counted !== null) o.off = t.counted - o.should; return o;
}
/* @facts @money @report — the cash of a time that went in or out where no drawer was begun, by register: [{at, cents, by: [ids]}]. With the drawers it adds up to all the cash there was */
function loose(view, checks, from, to) {
  const by = new Map(), out = new Map(); view.tills.forEach(function (t) { by.set(t.at, (by.get(t.at) || []).concat(t)); });
  checks.checks.forEach(function (c) { if (c.pays.length) cash(c).forEach(function (x) { if (x.h.t < from || x.h.t >= to || (by.get(x.on) || []).some(function (t) { return inside(t, x); })) return; const o = out.get(x.on) || { at: x.on, cents: 0, by: [] }; o.cents += x.cents; if (o.by.indexOf(x.by) < 0) o.by.push(x.by); out.set(x.on, o); }); }); return Array.from(out.values()).filter(function (o) { return o.cents; });
}
const seen = new WeakMap();
/* @facts @hub @money — the drawers the hub knows, with this send's own facts on top. What was read once is not read again. A refused fact is sent again by its register, so a rule here must refuse
   it for good: an opening made while another drawer stood open stays refused after that one was counted */
function known(held) { const ours = function (e) { return e.aggregate === AGG; }; let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, l: [] }); for (; b.n < held.master.length; b.n++) if (ours(held.master[b.n])) b.l.push(held.master[b.n]); return fold(b.l.concat(held.staged.filter(ours))); }
const own = { authority: 'self', self: 'by', late: true };
const TILL = defineModule({
  name: 'till', version: 1, layer: 'operations', requires: ['staff', 'checks'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'cash drawers: what was put in, moved and counted' },
  facts: {
    'till.open': Object.assign({ validate: shape({ till: id, by: id, at: function (v) { return text(v, 80) ? null : 'at is the register it stands at'; }, cents: cents }), rule: function (p, who, staff, e, held) { const v = known(held); return v.byId.has(p.till) ? 'that drawer was begun already' : p.at !== e.station ? 'a drawer is begun at its own register' : v.tills.some(function (t) { return t.at === p.at && (!t.end || hlc.compare(t.end, e.hlc) > 0); }) ? 'this register had a drawer that was not counted yet. Count it first' : null; }, doc: 'A drawer begins. payload {till, by, at, cents}.' }, own),
    'till.move': { authority: 'needs:drawer', pin: true, validate: shape({ till: id, move: id, cents: function (v) { return isCents(v) && v ? null : 'how much is whole cents'; }, out: function (v) { return typeof v === 'boolean' ? null : 'out is yes or no'; }, why: function (v) { return text(v, 200) ? null : 'say why'; } }), rule: function (p, who, staff, e, held) { const t = known(held).byId.get(p.till); return !t ? 'there is no such drawer' : t.end && hlc.compare(e.hlc, t.end) > 0 ? 'that drawer was counted already' : null; }, doc: 'Money in or out that no guest paid. payload {till, move, cents, out, why}. Who: the person whose PIN it was.' },
    'till.close': Object.assign({ validate: shape({ till: id, by: id, counted: cents, note: function (v) { return v == null || text(v, 200, true) ? null : 'the note is short'; } }), rule: function (p, who, staff, e, held) { const t = known(held).byId.get(p.till); return !t ? 'there is no such drawer' : t.end ? 'that drawer was counted already' : t.at !== e.station && !staff.isOwner(who) && !staff.can(who, 'drawer') ? 'that drawer stands at another register: a manager counts it' : null; }, doc: 'A drawer was counted. payload {till, by, counted, note?}.' }, own)
  }
});
module.exports = { TILL: TILL, fold: fold, AGG: AGG, sums: sums, loose: loose };
