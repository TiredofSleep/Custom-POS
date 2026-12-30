/* @facts @module @settings @tax — THE SHOP'S SETTINGS: its name, colour and logo, the sales tax, tips, the labor target, and which day a sale counts, as facts every
   computer in the shop reads. This repo's own file. Before it, a setting stayed on the computer it was typed on: a new tax rate set in the Office never reached
   the counter, which went on charging the old one.

     settings.set   what changed, FIELD BY FIELD, latest wins per field, nothing deleted. Two people who change different settings both keep their change.
                    It needs the "settings" right and a PIN the hub checked: one tablet must not be able to change what every customer is charged.

   WHEN A SALE COUNTS is a list, not one value: a change starts with the day it is made (`from`) and the days before keep theirs, so a report of a month that is over
   never changes. A change that reaches back is refused here (changeNow), whatever a screen says. */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');

const AGG = 'settings', DAY_AND_A_BIT = 26 * 3600000;   /* the longest day of the year has 25 hours */
const TAX_MAX = 0.25;                                   /* a new rate above this is a slip of the finger (825 for 8.25) */
const LOGO_MAX = 200000;                                /* a fact is at most 256 KB as it travels, and every device keeps every one */
const PARTY_MAX = 500000;                               /* half, in millionths */
/* @facts @validate — a gratuity as a part in millionths: 0 for none */
function partyPart(n) { return Number.isInteger(n) && n >= 0 && n <= PARTY_MAX; }
/* @facts @settings @validate — a large party's gratuity: {steps: up to 3 of {guests, ppm}, from fewer to more guests, taxed}. more: names a check's own copy may add (checks.js) */
function partyWhy(v, more) {
  const near = function (n, max) { return Number.isInteger(n) && n >= 1 && n <= max; };
  return v && typeof v.taxed === 'boolean' && Array.isArray(v.steps) && v.steps.length <= 3 && Object.keys(v).every(function (k) { return ['steps', 'taxed'].concat(more || []).indexOf(k) >= 0; })
    && v.steps.every(function (x, i) { return x && Object.keys(x).sort().join() === 'guests,ppm' && near(x.guests, 500) && near(x.ppm, PARTY_MAX) && (!i || v.steps[i - 1].guests < x.guests); }) ? null : 'the gratuity for large parties is { steps: [{ guests, ppm }], taxed }, up to half';
}
/* each setting and what it may be: null when it is fine, or what is wrong with it. This may only widen after a release (a fact is kept for good) */
const FIELDS = {
  bizName: function (v) { return typeof v === 'string' && v.trim() && v.length <= 120 ? null : 'the name is 1 to 120 characters'; },
  receiptTop: function (v) { return typeof v === 'string' && v.length <= 300 ? null : 'what stands on the receipt is at most 300 characters'; },
  brandColor: function (v) { return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? null : 'the colour is six hex digits'; },
  logo: function (v) { return v === null || (typeof v === 'string' && /^data:image\/[a-z.+-]{1,20};base64,[A-Za-z0-9+/=]+$/.test(v) && v.length <= LOGO_MAX) ? null : 'the logo is a small picture, or none'; },
  taxRate: function (v) { return typeof v === 'number' && v >= 0 && v <= 1 ? null : 'the tax rate is between 0 and 1 (0.0825 is 8.25%)'; },
  taxIncluded: function (v) { return typeof v === 'boolean' ? null : 'tax included is yes or no'; },
  slipTips: function (v) { return v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).sort().join() === 'at,on,tz' && typeof v.on === 'boolean' && Number.isInteger(v.at) && v.at >= 0 && v.at < 1440 && typeof v.tz === 'string' && /^[A-Za-z0-9_+\/-]{1,60}$/.test(v.tz) ? null : 'tips on the slip are { on, at: the minute of the day the cards are taken, tz: the time zone }'; },
  tipPresets: function (v) { return Array.isArray(v) && v.length <= 10 && v.every(function (n) { return typeof n === 'number' && n > 0 && n <= 100; }) ? null : 'tips are up to 10 percentages'; },
  partyTips: function (v) { return partyWhy(v); },
  targetLaborPct: function (v) { return typeof v === 'number' && v >= 0 && v <= 100 ? null : 'the labor target is a percentage'; },
  openDays: function (v) { return Array.isArray(v) && v.length >= 1 && v.length <= 7 && v.every(function (n, i) { return Number.isInteger(n) && n >= 0 && n <= 6 && (!i || v[i - 1] < n); }) ? null : 'open days are numbers from 0 (Sunday) to 6, in order'; },
  closedDates: function (v) { return Array.isArray(v) && v.length <= 200 && v.every(function (d) { return typeof d === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d); }) ? null : 'closed dates are like 2026-12-25, up to 200'; },
  askCustomer: function (v) { return typeof v === 'boolean' ? null : 'asking for a customer is yes or no'; },
  saleRule: function (v) { return v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).sort().join() === 'from,rule' && (v.rule === 'cash' || v.rule === 'completed') && Number.isSafeInteger(v.from) && v.from > 0 ? null : 'when a sale counts is { rule: cash or completed, from: the start of a day }'; }
};

/* @facts @settings @validate — a settings.set's shape, judged on every one ever written: known settings only, each well formed, and nothing beside them */
function vSet(p) {
  const s = p.set;
  if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed';
  if (Object.keys(p).length !== 1) return 'a settings change carries only what changed';
  for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is not a setting'; const why = FIELDS[k](s[k]); if (why) return why; }
  return null;
}
/* @facts @settings @report @tax @validate — what a new change may not do, though one already on file stands: a tax rate nobody charges, or a rule for when a sale counts that starts on any day but the one it is made */
function changeNow(p, who, staff, e) {
  if (p.set.taxRate > TAX_MAX) return 'a sales tax rate over 25 percent is not taken: type 8.25 for 8.25%';
  if (p.set.slipTips) { try { new Intl.DateTimeFormat('en-US', { timeZone: p.set.slipTips.tz }); } catch (e2) { return 'the hub does not know the time zone ' + p.set.slipTips.tz + '. Set the time zone of this device, then save again'; } }
  const r = p.set.saleRule; if (!r) return null;
  return r.from <= e.at && e.at - r.from <= DAY_AND_A_BIT ? null : 'a change to when a sale counts starts today: days that are over stay as they are';
}

const INC = {
  init: function () { return { set: {}, rules: [], n: 0, last: null }; },
  /* @fact @fold @settings — one change onto the shop's settings; the rules for when a sale counts are kept in order of the day they start */
  step: function (s, e) {
    const c = e.payload.set;
    Object.keys(FIELDS).forEach(function (k) { if (k !== 'saleRule' && c[k] !== undefined) s.set[k] = JSON.parse(JSON.stringify(c[k])); });
    if (c.saleRule) s.rules = s.rules.filter(function (x) { return x.from !== c.saleRule.from; }).concat({ from: c.saleRule.from, rule: c.saleRule.rule }).sort(function (a, b) { return a.from - b.from; });
    s.n++; s.last = { at: e.at, by: e.actor == null ? null : String(e.actor), station: e.station, what: Object.keys(c) };
  },
  /* @facts @fold @settings — set (field → value now), rules (when a sale counts, oldest first), n (how many changes), last (who, where, when, what) */
  view: function (s) { return { set: Object.assign({}, s.set), rules: s.rules.slice(), n: s.n, last: s.last }; }
};
/* @facts @fold @settings — the shop's settings over a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

const SETTINGS = defineModule({
  name: 'settings', version: 1, layer: 'core', requires: ['staff'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'the shop\'s settings, field by field, latest wins per field; when a sale counts is a dated list' },
  facts: { 'settings.set': { authority: 'needs:settings', pin: true, validate: vSet, rule: changeNow, doc: 'Settings changed. payload {set: {bizName?, receiptTop?, brandColor?, logo?, taxRate?, taxIncluded?, tipPresets?, slipTips?, partyTips?, targetLaborPct?, openDays?, closedDates?, askCustomer?, saleRule?}}.' } },
  views: { settings: fold }
});

module.exports = { SETTINGS: SETTINGS, fold: fold, AGG: AGG, INC: INC, FIELDS: Object.keys(FIELDS), LOGO_MAX: LOGO_MAX, TAX_MAX: TAX_MAX, PARTY_MAX: PARTY_MAX, partyWhy: partyWhy, partyPart: partyPart };
