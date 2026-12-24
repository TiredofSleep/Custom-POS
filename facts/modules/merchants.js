/* @facts @module @crm — THE MERCHANTS MODULE: the office's merchant book (packs/auction/crm.html), as facts, so every office computer
   shares one book. This repo's own file.

   SHAPE — the lots module's (facts/modules/lots.js): one fact changes the fields it names, latest wins PER FIELD, nothing is deleted.
     merchant.set     a merchant added or changed, FIELD BY FIELD. Two people who set different fields BOTH keep their edit.
     merchant.stage   a merchant moved through the funnel. The latest move decides the stage; every move stays in the trail.
     merchant.note    a dated note. Notes only add up, so two people writing at once never lose one.
   `when` (optional, on all three) is the day a thing HAPPENED when it is written down later: a browser's own book sent to the hub keeps
   its dates. It only labels the trail. Which fact wins is always the engine's own clock, never `when`.

   IDENTITY IS A MINTED ID, never the name: two merchants entered under one name are both kept and the clash is shown (view().notes) —
   it matters here, because the settlement statement is matched BY NAME (packs/shared/reconcile.js), so a double entry would count one
   residual twice.

   WHO SEES IT: a hub hands every fact it holds to every device enrolled on it. So the book lives on its OWN hub (facts/server.js
   --office) and never on the shop's or the auction's, where every clerk's tablet would receive it. A hub without this module refuses
   these facts. The field list is closed: no SSN, EIN or bank field exists here (packs/shared/lead.js has the same rule), no rate and no
   residual. Money is whole cents. */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');

const AGG = 'merchants';
/* the funnel, in order — identical to HubPipeline.STAGES / HubCRM.STAGES (facts/test/merchants-module.test.js checks it) */
const STAGES = ['new', 'submitted', 'boarded', 'live', 'declined'];
/* the text fields and the longest each may be */
const TEXT = { name: 200, vertical: 40, contact: 120, email: 200, phone: 40, location: 200, siteUrl: 500, source: 120, campaign: 120, partner: 120 };
const FIELDS = Object.keys(TEXT).concat(['monthlyCardVolumeCents', 'cardSharePct']);

/* @facts @crm @validate — text no longer than max (empty only where allowed) */
function isStr(v, max, mayBeEmpty) { return typeof v === 'string' && (mayBeEmpty || v.trim().length > 0) && v.length <= max; }
/* @facts @crm @validate — what every merchant fact shares: whose it is, an honest `when`, and no field nobody declared; null | reason */
function common(p, allowed) {
  if (!isStr(p.merchantId, 64) || p.merchantId === '__proto__') return 'merchantId names the merchant (its own id, not its name)';
  if (p.when != null && !(isStr(p.when, 40) && !isNaN(Date.parse(p.when)))) return 'when is a date';
  const extra = Object.keys(p).filter(function (k) { return k !== 'merchantId' && k !== 'when' && allowed.indexOf(k) < 0; });
  return extra.length ? '"' + extra[0] + '" does not belong on this fact' : null;
}
/* @facts @crm @validate — a merchant.set's shape: known fields only, each well-formed, volume in whole cents */
function vSet(p) {
  const bad = common(p, ['set']); if (bad) return bad;
  const s = p.set, ks = (s && typeof s === 'object' && !Array.isArray(s)) ? Object.keys(s) : [];
  if (!ks.length) return 'set lists what changed';
  for (let i = 0; i < ks.length; i++) {
    const k = ks[i], v = s[k];
    if (FIELDS.indexOf(k) < 0) return 'set: "' + k + '" is not a merchant field';
    if (k === 'monthlyCardVolumeCents') { if (!(Number.isInteger(v) && v >= 0 && v <= 1e12)) return k + ' is whole cents (an integer, never a dollar decimal)'; }
    else if (k === 'cardSharePct') { if (!(typeof v === 'number' && v >= 0 && v <= 100)) return k + ' is a percentage from 0 to 100'; }
    else if (!isStr(v, TEXT[k], k !== 'name')) return k + ' is ' + (k === 'name' ? '1' : '0') + '..' + TEXT[k] + ' characters';
  }
  return null;
}
/* @facts @crm @validate — a merchant.stage's shape: one of the funnel's stages, never a typo's new one */
function vStage(p) {
  const bad = common(p, ['to', 'note']); if (bad) return bad;
  if (STAGES.indexOf(p.to) < 0) return 'to is one of ' + STAGES.join(', ');
  return p.note != null && !isStr(p.note, 2000, true) ? 'note is up to 2000 characters' : null;
}
/* @facts @crm @validate — a merchant.note's shape: words, 1..2000 characters */
function vNote(p) { return common(p, ['text']) || (isStr(p.text, 2000) ? null : 'text is a note of 1..2000 characters'); }

/* @facts @crm @reconcile — a name as the settlement statement matches it (identical to nameKey in packs/shared/reconcile.js) */
function nameKey(s) { return String(s || '').toLowerCase().replace(/[.,]/g, '').replace(/\s+/g, ' ').trim(); }
/* @facts @crm @fold — when a fact happened, as an ISO date: its own `when`, or the moment it was recorded */
function whenOf(e) { const w = e.payload && e.payload.when; return new Date(w != null ? w : e.at).toISOString(); }

/* @facts @crm @fold — the book from the facts, one fact at a time, in the engine's one order */
const INC = {
  init: function () { return { byId: new Map(), order: [] }; },
  /* @fact @fold @crm — one fact onto the book: a field set, a stage move, a note; a move to the stage it is already in says nothing */
  step: function (s, e) {
    const p = e.payload || {}, when = whenOf(e);
    let x = s.byId.get(p.merchantId);
    if (!x) { x = { id: p.merchantId, status: 'new', created: when, updated: when, fields: {}, activity: [{ at: when, kind: 'created', to: 'new', by: e.station }] }; s.byId.set(p.merchantId, x); s.order.push(x); }
    if (e.type === 'merchant.set') Object.keys(p.set || {}).forEach(function (k) { if (FIELDS.indexOf(k) >= 0) x.fields[k] = p.set[k]; });
    else if (e.type === 'merchant.stage') {
      if (x.status === p.to) return;   /* a move to where it already is says nothing new (crm.js: the same stage is a no-op) */
      x.activity.push({ at: when, kind: 'stage', from: x.status, to: p.to, note: p.note || '', by: e.station }); x.status = p.to;
    } else if (e.type === 'merchant.note') x.activity.push({ at: when, kind: 'note', detail: p.text, by: e.station });
    x.updated = when > x.updated ? when : x.updated;
  },
  /* @facts @crm @fold — book (the lead.js-shaped records every office screen reads, named merchants only), byId, and notes (two merchants
     under one name: both kept, a person shown the clash) */
  view: function (s) {
    const book = s.order.filter(function (x) { return !!x.fields.name; }).map(record), byName = new Map(), notes = [];
    book.forEach(function (r) { const k = nameKey(r.business.name), g = byName.get(k) || []; g.push(r); byName.set(k, g); });
    byName.forEach(function (g) { if (g.length > 1) notes.push({ kind: 'dup-name', name: g[0].business.name, ids: g.map(function (r) { return r.id; }), why: g.length + ' merchants are entered as "' + g[0].business.name + '" — a statement line would count for each of them' }); });
    return { book: book, byId: new Map(book.map(function (r) { return [r.id, r]; })), notes: notes };
  }
};
/* @facts @crm @fold — one merchant as the record the screens already read (the lead.js shape: a CRM record IS a lead, no adapter) */
function record(x) {
  const f = x.fields, t = function (k) { return f[k] || ''; }, month = f.monthlyCardVolumeCents || 0;
  return { id: x.id, status: x.status, created: x.created, updated: x.updated,
    business: { name: f.name, vertical: t('vertical') || 'other', contact: t('contact'), email: t('email'), phone: t('phone'), location: t('location'), siteUrl: t('siteUrl') },
    volume: { monthlyCardVolumeCents: month, annualCardVolumeCents: month * 12, cardSharePct: f.cardSharePct == null ? null : f.cardSharePct },
    referralPartner: { name: t('partner'), id: '' }, attribution: { source: t('source') || 'open-network', campaign: t('campaign') },
    activity: x.activity.map(function (a) { return Object.assign({}, a); }) };
}
/* @facts @crm @fold — the book over a set of facts (the full fold IS init + every step + view: one code path with the incremental one) */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

/* @facts @crm @import — one CRM record as the facts that rebuild it, oldest first, its own dates kept: [{type, key, payload}]. What the
   "send this browser's merchants" button records (packs/shared/office.js); fields a fact would refuse are left out, never thrown */
function factsOf(rec) {
  const b = rec.business || {}, v = rec.volume || {}, a = rec.attribution || {}, set = {}, id = rec.id, out = [];
  const src = { name: b.name, vertical: b.vertical, contact: b.contact, email: b.email, phone: b.phone, location: b.location, siteUrl: b.siteUrl, source: a.source, campaign: a.campaign,
    partner: rec.referralPartner && rec.referralPartner.name, monthlyCardVolumeCents: v.monthlyCardVolumeCents, cardSharePct: v.cardSharePct };
  FIELDS.forEach(function (k) { const one = {}; one[k] = src[k]; if (src[k] != null && src[k] !== '' && !vSet({ merchantId: 'x', set: one })) set[k] = src[k]; });
  if (!set.name || !isStr(id, 64)) return [];
  const put = function (type, p, when) { p.merchantId = id; if (when && !isNaN(Date.parse(when))) p.when = String(when); out.push({ type: type, key: id, payload: p }); };
  put('merchant.set', { set: set }, rec.created);
  let at = 'new';
  (Array.isArray(rec.activity) ? rec.activity : []).forEach(function (h) {
    if (!h) return;
    if ((h.kind === 'stage' || h.kind === 'created') && STAGES.indexOf(h.to) >= 0 && h.to !== at) { put('merchant.stage', { to: h.to, note: String(h.note || '').slice(0, 2000) }, h.at); at = h.to; }
    else if (h.kind === 'note' && isStr(h.detail, 1e9)) for (let i = 0; i < h.detail.length; i += 2000) { const t = h.detail.slice(i, i + 2000); if (t.trim()) put('merchant.note', { text: t }, h.at); }   /* a long note arrives in parts, never cut short */
  });
  if (STAGES.indexOf(rec.status) >= 0 && rec.status !== at) put('merchant.stage', { to: rec.status }, rec.updated);
  return out;
}

const MERCHANTS = defineModule({
  name: 'merchants', version: 1, layer: 'operations',
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'the office merchant book by minted id; field by field, latest wins per field; every stage move and note kept; a shared name is shown, never merged' },
  facts: {
    'merchant.set': { authority: 'any', validate: vSet, doc: 'A merchant added or changed, field by field. payload {merchantId, set: {name?, vertical?, contact?, email?, phone?, location?, siteUrl?, source?, campaign?, partner?, monthlyCardVolumeCents?, cardSharePct?}, when?}.' },
    'merchant.stage': { authority: 'any', validate: vStage, doc: 'A merchant moved in the funnel. payload {merchantId, to: ' + STAGES.join('|') + ', note?, when?}.' },
    'merchant.note': { authority: 'any', validate: vNote, doc: 'A dated note on a merchant. payload {merchantId, text, when?}.' }
  },
  views: { merchants: function (facts) { return fold(facts); } }
});

module.exports = { MERCHANTS: MERCHANTS, fold: fold, factsOf: factsOf, nameKey: nameKey, FIELDS: FIELDS, STAGES: STAGES, AGG: AGG };
