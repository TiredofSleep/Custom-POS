/* @facts @module @auction — THE AUCTION LOTS MODULE: the lot list that every workstation shares, as facts. This repo's own file,
   and the first NEW facts module (docs/WHAT-TO-BUILD.md §3, the shop's Claude: "The auction lot list, as a small facts module ...
   it is new, it has no history to carry, and it shows why this matters"). It replaces the catalog's old sync (whole records through
   /api/db, newest wins), under which two clerks editing one lot lost an edit without a word, and a withdrawn lot lingered on the
   other computers (both reproduced on hub.js).

   SHAPE — it follows the shop's own v2 staff module (facts/aggregates/staff.js employee.set), as the note asks ("the shop already runs
   one, so follow its shape"): one fact changes the fields it names, latest wins PER FIELD, and nothing is ever deleted.
     lot.set        a lot added or changed, FIELD BY FIELD. The first set for a lotNo creates it; a later set changes only the fields it
                    carries. Two clerks who set different fields of one lot BOTH keep their edit — the whole point.
     lot.withdraw   a lot taken out of the sale. Kept in history (nobody is ever deleted), hidden from the active catalog, and it STAYS
                    withdrawn on every computer whatever order the facts arrive in.
   Add and change are one field-level fact (lot.set), not two (lot.added + lot.changed), for the same reason employee.set is one: across
   stations two clerks may each believe they are ADDING the same lotNo, so "added" and "changed" would fold identically anyway, and a
   second type only invites an added-vs-changed ordering question the field-level merge already answers. (A question for the shop's side
   is left in docs/WHAT-TO-BUILD.md §6.)

   MONEY IS WHOLE CENTS in every field here (the §1 rule for new files); pos.html / the catalog UI use dollars, so they convert at the
   edge. Authority is 'any' enrolled device: cataloging is not a money or a staff act, and the module stays runnable with no staff module
   (a gate — e.g. only a lead withdraws — can be added later as requires:['staff'] + authority 'needs:<right>'). */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');

const AGG = 'lots';
/* the fields a lot carries — the HiBid/Auction Flex lot (packs/auction/hibid.js), money as whole cents, plus photos */
const FIELDS = ['title', 'description', 'category', 'qty', 'startBidCents', 'estLowCents', 'estHighCents', 'reserveCents', 'consignor', 'photos'];
const CENTS = ['startBidCents', 'estLowCents', 'estHighCents', 'reserveCents'];

/* @facts @auction — a lot field's text: non-empty allowed only where said, never longer than max */
function isStr(v, max, mayBeEmpty) { return typeof v === 'string' && (mayBeEmpty || v.length > 0) && v.length <= max; }
/* @facts @auction — whole cents, zero or more, never a dollar decimal (the §1 rule: a price that is not an integer of cents is refused at the door) */
function isCents(v) { return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 1e11; }

/* @facts @auction — a lot.set's shape, judged on every such fact ever written (law 1): a lotNo, and a set naming only known fields, each well-formed */
function vSet(p) {
  if (!isStr(p.lotNo, 64) || p.lotNo === '__proto__') return 'lotNo names the lot';
  if (p.src != null && !isStr(p.src, 120)) return 'src is a short note';
  const s = p.set;
  if (!s || typeof s !== 'object' || Array.isArray(s)) return 'set lists what changed';
  const ks = Object.keys(s);
  if (!ks.length) return 'set lists what changed';
  for (let i = 0; i < ks.length; i++) if (FIELDS.indexOf(ks[i]) < 0) return 'set: "' + ks[i] + '" is not a lot field';
  if (s.title != null && !isStr(String(s.title).trim() ? s.title : '', 200)) return 'title is 1..200 characters';
  if (s.description != null && !isStr(s.description, 5000, true)) return 'description is up to 5000 characters';
  if (s.category != null && !isStr(s.category, 80, true)) return 'category is a short name';
  if (s.qty != null && !(Number.isInteger(s.qty) && s.qty >= 1 && s.qty <= 100000)) return 'qty is a whole count from 1';
  for (let i = 0; i < CENTS.length; i++) if (s[CENTS[i]] != null && !isCents(s[CENTS[i]])) return CENTS[i] + ' is whole cents (an integer, never a dollar decimal)';
  if (s.consignor != null && !isStr(s.consignor, 120, true)) return 'consignor is a short name';
  if (s.photos != null && !(Array.isArray(s.photos) && s.photos.length <= 40 && s.photos.every(function (u) { return isStr(u, 500); }))) return 'photos is up to 40 links';
  return null;
}
/* @facts @auction — a lot.withdraw's shape: the lot, and an optional reason, and nothing else */
function vWithdraw(p) {
  if (!isStr(p.lotNo, 64) || p.lotNo === '__proto__') return 'lotNo names the lot';
  if (p.reason != null && !isStr(p.reason, 200, true)) return 'reason is a short note';
  const extra = Object.keys(p).filter(function (k) { return k !== 'lotNo' && k !== 'reason' && k !== 'src'; });
  if (extra.length) return 'a withdrawal carries only the lot and a reason';
  if (p.src != null && !isStr(p.src, 120)) return 'src is a short note';
  return null;
}

/* @facts @auction — a fresh value copied in, so a step never keeps a reference into a payload the caller may reuse */
function clone(v) { return v == null ? v : JSON.parse(JSON.stringify(v)); }
/* @facts @auction @fold — one lot's starting shape (money zero cents, not withdrawn), before any field is set */
function blank(lotNo, at) { return { lotNo: lotNo, title: '', description: '', category: '', qty: 1, startBidCents: 0, estLowCents: 0, estHighCents: 0, reserveCents: 0, consignor: '', photos: [], withdrawn: false, withdrawnReason: null, since: at, changedAt: at }; }

/* @facts @auction @fold — the catalog from the facts: lots by lotNo (a Map, never prototype-poisonable), in the order first seen.
   The engine feeds the facts in their one order (the hybrid clock), so for each field the latest fact wins; a lot.set never touches
   `withdrawn`, so once a lot is withdrawn it stays withdrawn whatever order a late edit arrives in. */
const INC = {
  init: function () { return { byId: new Map(), order: [] }; },
  step: function (s, e) {
    const p = e.payload || {};
    let x = s.byId.get(p.lotNo);
    if (!x) { x = blank(p.lotNo, e.at); s.byId.set(p.lotNo, x); s.order.push(x); }
    if (e.type === 'lot.set') {
      const set = p.set || {};
      FIELDS.forEach(function (k) { if (k in set && set[k] != null) x[k] = clone(set[k]); });
    } else if (e.type === 'lot.withdraw') {
      x.withdrawn = true; x.withdrawnReason = p.reason != null ? String(p.reason) : null;
    }
    x.changedAt = e.at;
  },
  /* @facts @auction @fold — byId (every lot, withdrawn ones kept), lots (all, first-seen order), active (what is in the sale now) */
  view: function (s) { return { byId: s.byId, lots: s.order.slice(), active: s.order.filter(function (x) { return !x.withdrawn; }) }; }
};
/* @facts @auction @fold — the catalog over a set of facts (the full fold IS init + every step + view; one code path with the incremental one) */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

const LOTS = defineModule({
  name: 'lots', version: 1, layer: 'operations',
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'auction lots, field by field; latest wins per field; a withdrawn lot is kept, not deleted' },
  facts: {
    'lot.set': { authority: 'any', validate: vSet, doc: 'A lot added or changed, field by field. payload {lotNo, set: {title?, description?, category?, qty?, startBidCents?, estLowCents?, estHighCents?, reserveCents?, consignor?, photos?}, src?}. Money is whole cents.' },
    'lot.withdraw': { authority: 'any', validate: vWithdraw, doc: 'A lot taken out of the sale (kept in history, hidden from the active catalog). payload {lotNo, reason?, src?}.' }
  },
  views: { lots: function (facts) { return fold(facts); } }
});

module.exports = { LOTS: LOTS, fold: fold, FIELDS: FIELDS, CENTS: CENTS, AGG: AGG };
