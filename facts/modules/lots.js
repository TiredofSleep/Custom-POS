/* @facts @module @auction — THE AUCTION LOTS MODULE: the lot list that every workstation shares, as facts. This repo's own file,
   and the first NEW facts module (docs/WHAT-TO-BUILD.md §3). It replaces the catalog's old sync (whole records through /api/db, newest
   wins), under which two clerks editing one lot lost an edit without a word, and a withdrawn lot lingered on the other computers.

   SHAPE — it follows the shop's own v2 staff module (facts/aggregates/staff.js employee.set): one fact changes the fields it names,
   latest wins PER FIELD, and nothing is ever deleted.
     lot.set        a lot added or changed, FIELD BY FIELD. Two clerks who set different fields of one lot BOTH keep their edit.
     lot.withdraw   a lot taken out of the sale. Kept in history, hidden from the active catalog.
     lot.restore    a lot withdrawn by mistake put back. (The two decide `withdrawn` between them, latest wins; a lot.set NEVER changes
                    `withdrawn`, so a late edit can never bring a lot back by accident — only an explicit restore can.)

   IDENTITY IS A MINTED ID, NOT THE LOT NUMBER (the shop's side, docs/WHAT-TO-BUILD.md §6, having run this on the pushed module). Keying
   by lotNo repeated §5's bug: one clerk's lot 101 (an oak dresser) and another's lot 101 (a pedal tractor) would fold into one wrong
   lot with nobody told — a lotNo is how you find a lot, not which lot it is. So each lot has its own `lotId`, made when it is added, and
   `lotNo` is a FIELD. Two active lots that carry the same number are BOTH kept, and the fold flags the clash for a person (view().notes).

   Add and change are one field-level fact (lot.set), not two (lot.added + lot.changed): across stations two clerks may each believe they
   are ADDING the same lot, so the two types would fold identically (the shop's side agreed, §6). MONEY IS WHOLE CENTS in every field
   (the §1 rule); the catalog UI uses dollars and converts at the edge. Authority is 'any' enrolled device: cataloging is not a money or a
   staff act, and the module stays runnable with no staff module (a gate can be added later as requires:['staff'] + authority 'needs:…'). */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');

const AGG = 'lots';
/* the fields a lot carries — the HiBid/Auction Flex lot (packs/auction/hibid.js), lotNo among them (identity is lotId), money as whole cents, plus photos */
const FIELDS = ['lotNo', 'title', 'description', 'category', 'qty', 'startBidCents', 'estLowCents', 'estHighCents', 'reserveCents', 'consignor', 'photos', 'sale', 'seller', 'goods'];   /* the last three: which sale it is in, who sells it and what kind of goods it is for the tax (facts/modules/sale.js) */
const CENTS = ['startBidCents', 'estLowCents', 'estHighCents', 'reserveCents'];

/* @facts @auction — a lot field's text: non-empty allowed only where said, never longer than max */
function isStr(v, max, mayBeEmpty) { return typeof v === 'string' && (mayBeEmpty || v.length > 0) && v.length <= max; }
/* @facts @auction — whole cents, zero or more, never a dollar decimal (the §1 rule: a price that is not an integer of cents is refused at the door) */
function isCents(v) { return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 1e11; }

/* @facts @auction — a lot.set's shape, judged on every such fact ever written (law 1): a lotId, and a set naming only known fields, each well-formed */
function vSet(p) {
  if (!isStr(p.lotId, 64) || p.lotId === '__proto__') return 'lotId names the lot (its own id, not its number)';
  if (p.src != null && !isStr(p.src, 120)) return 'src is a short note';
  const s = p.set;
  if (!s || typeof s !== 'object' || Array.isArray(s)) return 'set lists what changed';
  const ks = Object.keys(s);
  if (!ks.length) return 'set lists what changed';
  for (let i = 0; i < ks.length; i++) if (FIELDS.indexOf(ks[i]) < 0) return 'set: "' + ks[i] + '" is not a lot field';
  if (s.lotNo != null && !isStr(s.lotNo, 64, true)) return 'lotNo is up to 64 characters';
  if (s.title != null && !isStr(String(s.title).trim() ? s.title : '', 200)) return 'title is 1..200 characters';
  if (s.description != null && !isStr(s.description, 5000, true)) return 'description is up to 5000 characters';
  if (s.category != null && !isStr(s.category, 80, true)) return 'category is a short name';
  if (s.qty != null && !(Number.isInteger(s.qty) && s.qty >= 1 && s.qty <= 100000)) return 'qty is a whole count from 1';
  for (let i = 0; i < CENTS.length; i++) if (s[CENTS[i]] != null && !isCents(s[CENTS[i]])) return CENTS[i] + ' is whole cents (an integer, never a dollar decimal)';
  if (s.consignor != null && !isStr(s.consignor, 120, true)) return 'consignor is a short name';
  if (s.sale != null && s.sale !== '' && !/^[\w-]{1,64}$/.test(s.sale)) return 'sale names a sale'; if (s.seller != null && s.seller !== '' && !/^[\w-]{1,64}$/.test(s.seller)) return 'seller names a person'; if (s.goods != null && ['', 'general', 'farm', 'titled', 'other'].indexOf(s.goods) < 0) return 'goods is general, farm, titled or other';
  if (s.photos != null && !(Array.isArray(s.photos) && s.photos.length <= 40 && s.photos.every(function (u) { return isStr(u, 500); }))) return 'photos is up to 40 links';
  return null;
}
/* @facts @auction — a lot.withdraw's shape: the lot, an optional reason, and nothing else */
function vWithdraw(p) {
  if (!isStr(p.lotId, 64) || p.lotId === '__proto__') return 'lotId names the lot';
  if (p.reason != null && !isStr(p.reason, 200, true)) return 'reason is a short note';
  const extra = Object.keys(p).filter(function (k) { return k !== 'lotId' && k !== 'reason' && k !== 'src'; });
  if (extra.length) return 'a withdrawal carries only the lot and a reason';
  if (p.src != null && !isStr(p.src, 120)) return 'src is a short note';
  return null;
}
/* @facts @auction — a lot.restore's shape: just the lot */
function vRestore(p) {
  if (!isStr(p.lotId, 64) || p.lotId === '__proto__') return 'lotId names the lot';
  const extra = Object.keys(p).filter(function (k) { return k !== 'lotId' && k !== 'src'; });
  if (extra.length) return 'a restore carries only the lot';
  if (p.src != null && !isStr(p.src, 120)) return 'src is a short note';
  return null;
}

/* @facts @auction — a fresh value copied in, so a step never keeps a reference into a payload the caller may reuse */
function clone(v) { return v == null ? v : JSON.parse(JSON.stringify(v)); }
/* @facts @auction @fold — one lot's starting shape (no number yet, money zero cents, not withdrawn), before any field is set */
function blank(lotId, at) { return { lotId: lotId, lotNo: '', title: '', description: '', category: '', qty: 1, startBidCents: 0, estLowCents: 0, estHighCents: 0, reserveCents: 0, consignor: '', photos: [], sale: '', seller: '', goods: '', withdrawn: false, withdrawnReason: null, since: at, changedAt: at }; }

/* @facts @auction @fold — the catalog from the facts: lots by their own id (a Map, never prototype-poisonable), in the order first seen.
   The engine feeds the facts in their one order (the hybrid clock), so for each field the latest fact wins; `withdrawn` is decided only by
   lot.withdraw / lot.restore (latest of the two wins), never by a lot.set, so a late edit cannot bring a lot back by accident. */
const INC = {
  init: function () { return { byId: new Map(), order: [] }; },
  /* @fact @fold @auction — one fact onto the lots: set field by field, withdraw, restore; nothing is ever removed */
  step: function (s, e) {
    const p = e.payload || {};
    let x = s.byId.get(p.lotId);
    if (!x) { x = blank(p.lotId, e.at); s.byId.set(p.lotId, x); s.order.push(x); }
    if (e.type === 'lot.set') {
      const set = p.set || {};
      FIELDS.forEach(function (k) { if (k in set && set[k] != null) x[k] = clone(set[k]); });
    } else if (e.type === 'lot.withdraw') {
      x.withdrawn = true; x.withdrawnReason = p.reason != null ? String(p.reason) : null;
    } else if (e.type === 'lot.restore') {
      x.withdrawn = false; x.withdrawnReason = null;
    }
    x.changedAt = e.at;
  },
  /* @facts @auction @fold — byId (every lot, withdrawn ones kept), lots (all), active (in the sale now), notes (two active lots sharing a
     number — both kept, a person shown the clash; nobody is ever silently merged) */
  view: function (s) {
    const lots = s.order.slice(), active = lots.filter(function (x) { return !x.withdrawn; });
    const byNo = new Map();
    active.forEach(function (x) { if (x.lotNo) { const k = x.sale + '\n' + x.lotNo, g = byNo.get(k) || []; g.push(x.lotId); byNo.set(k, g); } });   /* each sale counts its lots from one */
    const notes = [];
    byNo.forEach(function (ids, k) { const no = k.slice(k.indexOf('\n') + 1); if (ids.length > 1) notes.push({ kind: 'dup-lotNo', lotNo: no, ids: ids, why: 'two active lots share number ' + no + ' — give one a different number' }); });
    return { byId: s.byId, lots: lots, active: active, notes: notes };
  }
};
/* @facts @auction @fold — the catalog over a set of facts (the full fold IS init + every step + view; one code path with the incremental one) */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

const LOTS = defineModule({
  name: 'lots', version: 1, layer: 'operations',
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'auction lots by their own id; field by field, latest wins per field; lotNo is a field (a clash is shown, never merged); a withdrawn lot is kept, and can be restored' },
  facts: {
    'lot.set': { authority: 'any', validate: vSet, doc: 'A lot added or changed, field by field. payload {lotId, set: {lotNo?, title?, description?, category?, qty?, startBidCents?, estLowCents?, estHighCents?, reserveCents?, consignor?, photos?, sale?, seller?, goods?}, src?}. Identity is lotId; money is whole cents.' },
    'lot.withdraw': { authority: 'any', validate: vWithdraw, doc: 'A lot taken out of the sale (kept in history, hidden from the active catalog). payload {lotId, reason?, src?}.' },
    'lot.restore': { authority: 'any', validate: vRestore, doc: 'A lot withdrawn by mistake put back in the sale. payload {lotId, src?}.' }
  },
  views: { lots: function (facts) { return fold(facts); } }
});

module.exports = { LOTS: LOTS, fold: fold, FIELDS: FIELDS, CENTS: CENTS, AGG: AGG };
