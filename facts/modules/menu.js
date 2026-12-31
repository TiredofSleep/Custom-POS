/* @facts @module @catalog — THE RESTAURANT'S MENU, AND A STORE'S GOODS: what is sold, for how much, with which choices, and which kitchen station makes it, as facts every register and
   kitchen screen reads. This repo's own file.

     menu.set   an item added or changed, FIELD BY FIELD, latest wins per field. Taken off the menu is `gone: true`, kept in history. It needs the "prices" right and a
                PIN the hub checked: one tablet must not be able to change what every customer pays.
     menu.out   sold out, or so many left (`left`: 0 is sold out, a number counts down as they are ordered, null is plenty again). Anybody working may say it:
                the cook knows first.
     menu.add   more of it came in, or some broke or was brought back (`n`, less than nothing takes away). It counts on from what menu.out said; where nobody counts it changes nothing.
                Two people who add at once both count, which two who each say how many there are would not.

     menu.deal  a price for certain hours: so much off some parts of the menu, on these days, from and until. It needs the "prices" right too.

   Money is whole cents. An item's price is copied onto each order when it is rung (facts/modules/checks.js), so a new price never changes an old check. */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');

const AGG = 'menu', MAX_CENTS = 10000000;
/* @facts @validate — text up to max long; empty only where allowed */
function text(v, max, mayBeEmpty) { return typeof v === 'string' && (mayBeEmpty || v.trim().length > 0) && v.length <= max; }
/* @facts @validate — an id that can be a key: short, and none of the words an object already has */
function isId(v) { return text(v, 64) && !/^(__proto__|constructor|prototype)$/.test(v); }
/* @facts @validate @money — whole cents from zero up, never a dollar decimal */
function isCents(v) { return Number.isSafeInteger(v) && v >= 0 && v <= MAX_CENTS; }
/* @facts @validate — nothing on a fact that nobody declared */
function only(p, names) { const x = Object.keys(p).filter(function (k) { return names.indexOf(k) < 0; }); return x.length ? '"' + x[0] + '" does not belong on this fact' : null; }
/* @facts @validate @catalog — an item's choices: groups like Patty or Extras, each with how many may be picked and its options */
function choices(v) {
  if (!Array.isArray(v) || v.length > 20) return 'choices are up to 20 groups';
  for (const g of v) {
    if (!g || typeof g !== 'object' || !text(g.name, 60) || only(g, ['name', 'min', 'max', 'options'])) return 'a group of choices has a name, how many (min, max) and its options';
    if (!Array.isArray(g.options) || !g.options.length || g.options.length > 60) return 'a group has 1 to 60 options';
    if (!Number.isInteger(g.min) || !Number.isInteger(g.max) || g.min < 0 || g.max < 1 || g.min > g.max || g.min > g.options.length) return 'min and max say how many may be picked';
    for (const o of g.options) if (!o || typeof o !== 'object' || !text(o.name, 60) || !isCents(o.cents) || only(o, ['name', 'cents'])) return 'an option is a name and whole cents';
  }
  return null;
}
/* each part of an item and what it may be: null when it is fine, or what is wrong with it. This may only widen after a release (a fact is kept for good) */
const FIELDS = {
  name: function (v) { return text(v, 80) ? null : 'the name is 1 to 80 characters'; },
  cents: function (v) { return isCents(v) ? null : 'the price is whole cents'; },
  category: function (v) { return text(v, 40, true) ? null : 'the category is a short name'; },
  station: function (v) { return text(v, 40, true) ? null : 'the station is a short name (empty: handed over at the counter)'; },
  choices: choices,
  taxed: function (v) { return typeof v === 'boolean' ? null : 'taxed is yes or no'; },
  sort: function (v) { return Number.isInteger(v) && Math.abs(v) <= 100000 ? null : 'sort is a whole number'; },
  about: function (v) { return text(v, 200, true) ? null : 'what it is, in up to 200 characters'; },
  online: function (v) { return typeof v === 'boolean' ? null : 'online is yes or no: whether guests may order it from their own phone'; },
  /* what a store says of its goods besides: pictures (one the hub keeps, by its own content, or a link), the barcode, the long words, when it is low. A thing in several sizes or colors is an item for each: of names the
     first of them, title what they are together, kind which one this is; name says both, for a check and a report */
  photos: function (v) { return Array.isArray(v) && v.length <= 8 && v.every(isPhoto) ? null : 'photos are up to 8 pictures: kept by the hub, or links that begin with https'; },
  code: function (v) { return text(v, 40, true) ? null : 'the code is up to 40 characters'; }, long: function (v) { return text(v, 4000, true) ? null : 'the long words are up to 4000 characters'; }, low: function (v) { return Number.isInteger(v) && v >= 0 && v <= 100000 ? null : 'low is a whole number'; },
  of: function (v) { return v === '' || isId(v) ? null : 'of names the first of its sizes'; }, title: function (v) { return text(v, 80, true) ? null : 'the title is up to 80 characters'; }, kind: function (v) { return text(v, 40, true) ? null : 'the size or color is up to 40 characters'; },
  send: function (v) { return typeof v === 'boolean' ? null : 'send is yes or no: whether it can go by mail'; }, sendCents: function (v) { return isCents(v) ? null : 'what one of it costs more to send is whole cents'; },
  gone: function (v) { return typeof v === 'boolean' ? null : 'gone is yes or no'; }
};
/* @facts @validate @media — a picture: a file the hub keeps, named by its own content, or a link with a lock and nothing in it that could end the attribute it is written into */
function isPhoto(v) { return typeof v === 'string' && (/^[0-9a-f]{64}\.(jpg|png|webp)$/.test(v) || (v.length <= 500 && /^https:\/\/[^\s"'<>\\`]+$/.test(v))); }
/* @facts @validate @catalog — a menu.set's shape: the item, and known parts only, each well formed */
function vSet(p) {
  if (!isId(p.item)) return 'item names the item'; const s = p.set;
  if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed';
  for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is not part of a menu item'; const why = FIELDS[k](s[k]); if (why) return why; }
  return only(p, ['item', 'set']);
}
const clocks = new Map();
/* @clock @validate — what the clock on the wall of a place says at a moment, or null when there is no such place */
function clockOf(tz) { if (!clocks.has(tz)) { let f = null; try { f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', weekday: 'short', hour: 'numeric', minute: 'numeric' }); } catch (e) { /* no such place */ } clocks.set(tz, f); } return clocks.get(tz); }
/* each part of a price for certain hours. from and until are minutes after midnight where the restaurant is (tz), whatever a screen is set to; until before from: it goes on past midnight */
const DEAL = {
  name: function (v) { return text(v, 60) ? null : 'the name is up to 60 characters'; }, ppm: function (v) { return Number.isInteger(v) && v >= 0 && v <= 1000000 ? null : 'the part off is in millionths'; }, cents: function (v) { return isCents(v) ? null : 'so much off is whole cents'; },
  categories: function (v) { return Array.isArray(v) && v.length <= 60 && v.every(function (x) { return text(x, 40, true); }) ? null : 'the parts of the menu are a list of names'; }, days: function (v) { return Array.isArray(v) && v.length <= 7 && v.every(function (d, i) { return Number.isInteger(d) && d >= 0 && d <= 6 && v.indexOf(d) === i; }) ? null : 'days are 0 (Sunday) to 6'; },
  from: function (v) { return Number.isInteger(v) && v >= 0 && v < 1440 ? null : 'from is a minute of the day'; }, until: function (v) { return Number.isInteger(v) && v >= 0 && v < 1440 ? null : 'until is a minute of the day'; }, tz: function (v) { return text(v, 60) && clockOf(v) ? null : 'the time zone is one like America/Chicago'; }, gone: function (v) { return typeof v === 'boolean' ? null : 'gone is yes or no'; }
};
/* @facts @validate @catalog — a menu.deal's shape: known parts only, each well formed */
function vDeal(p) { if (!isId(p.deal)) return 'deal names it'; const s = p.set; if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed'; for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(DEAL, k)) return '"' + k + '" is not part of a price for certain hours'; const why = DEAL[k](s[k]); if (why) return why; } return only(p, ['deal', 'set']); }
/* @facts @validate @inventory — a menu.out's shape: the item, how many are left, and who says so */
function vOut(p) {
  if (!isId(p.item)) return 'item names the item'; if (!isId(p.by)) return 'by names who says so';
  return p.left === null || (Number.isInteger(p.left) && p.left >= 0 && p.left <= 100000) ? only(p, ['item', 'left', 'by']) : 'left is how many there are, or null for plenty';
}
/* @facts @validate @inventory — a menu.add's shape: the item, how many more or less, who says so, and why */
function vAdd(p) { return !isId(p.item) ? 'item names the item' : !isId(p.by) ? 'by names who says so' : !Number.isInteger(p.n) || !p.n || Math.abs(p.n) > 100000 ? 'n is how many more or less' : p.why !== undefined && !text(p.why, 80, true) ? 'why is up to 80 characters' : only(p, ['item', 'n', 'by', 'why']); }

const INC = {
  init: function () { return { items: new Map(), deals: new Map() }; },
  /* @fact @fold @catalog — one fact onto the menu */
  step: function (s, e) {
    const p = e.payload; if (e.type === 'menu.deal') { s.deals.set(p.deal, Object.assign({ deal: p.deal, name: '', ppm: 0, cents: 0, categories: [], days: [], from: 0, until: 0, tz: '', gone: false }, s.deals.get(p.deal), JSON.parse(JSON.stringify(p.set)))); return; } let x = s.items.get(p.item);
    if (!x) s.items.set(p.item, x = { item: p.item, name: '', cents: 0, category: '', station: '', choices: [], taxed: true, sort: 0, about: '', online: true, gone: false, left: null, leftAt: 0, got: 0, photos: [], code: '', long: '', low: 0, of: '', title: '', kind: '', send: true, sendCents: 0 });   /* got: how many came in since somebody said how many there are; they are in left already */
    if (e.type === 'menu.set') Object.keys(FIELDS).forEach(function (k) { if (p.set[k] !== undefined) x[k] = JSON.parse(JSON.stringify(p.set[k])); });
    else if (e.type === 'menu.out') { x.left = p.left; x.leftAt = e.at; x.got = 0; }
    else if (e.type === 'menu.add' && x.left !== null) { x.left += p.n; x.got += p.n; }
  },
  /* @facts @fold @catalog — byId (every item ever), items (on the menu now, in the order they are shown) and categories */
  view: function (s) {
    const items = Array.from(s.items.values()).filter(function (x) { return !x.gone && x.name; }).sort(function (a, b) { return a.sort - b.sort || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0); }), cats = [];
    items.forEach(function (x) { if (cats.indexOf(x.category) < 0) cats.push(x.category); });
    return { byId: s.items, items: items, categories: cats, deals: Array.from(s.deals.values()).filter(function (d) { return !d.gone && d.name; }).sort(function (a, b) { return a.from - b.from || (a.name < b.name ? -1 : 1); }) };
  }
};
/* @clock @catalog — is a price for certain hours on at a moment, by the clock of the restaurant. Past midnight it still belongs to the evening it began */
function isOn(d, at) { const f = d.tz ? clockOf(d.tz) : null, t = new Date(at), o = {}; if (f) f.formatToParts(t).forEach(function (x) { o[x.type] = x.value; }); const m = f ? +o.hour * 60 + +o.minute : t.getHours() * 60 + t.getMinutes(), day = f ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday) : t.getDay(), night = d.until <= d.from; return m >= d.from && (night || m < d.until) ? d.days.indexOf(day) >= 0 : night && m < d.until ? d.days.indexOf((day + 6) % 7) >= 0 : false; }
/* @money @catalog — what an item costs at a moment: {cents, deal}. The best price for the guest counts, one at a time, never below nothing */
function priceAt(view, item, at) { let best = { cents: item.cents, deal: null }; view.deals.forEach(function (d) { if (d.categories.indexOf(item.category) < 0 || !isOn(d, at)) return; const off = d.ppm ? Math.floor((item.cents * d.ppm + 500000) / 1000000) : d.cents, n = Math.max(0, item.cents - off); if (n < best.cents) best = { cents: n, deal: d }; }); return best; }
/* @facts @fold @catalog — the menu over a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

const MENU = defineModule({
  name: 'menu', version: 1, layer: 'operations', requires: ['staff'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'the menu, field by field, latest wins per field; sold out or how many are left' },
  facts: {
    'menu.set': { authority: 'needs:prices', pin: true, validate: vSet, doc: 'A menu item added or changed. payload {item, set: {name?, cents?, category?, station?, choices?, taxed?, sort?, about?, online?, photos?, code?, long?, low?, of?, title?, kind?, send?, sendCents?, gone?}}.' },
    'menu.deal': { authority: 'needs:prices', pin: true, validate: vDeal, doc: 'A price for certain hours. payload {deal, set: {name?, ppm?, cents?, categories?, days?, from?, until?, tz?, gone?}}.' },
    'menu.out': { authority: 'self', self: 'by', validate: vOut, doc: 'Sold out, or how many are left. payload {item, left, by}.' },
    'menu.add': { authority: 'self', self: 'by', validate: vAdd, doc: 'More of it came in, or less. payload {item, n, by, why?}.' }
  },
  views: { menu: fold }
});

module.exports = { MENU: MENU, fold: fold, AGG: AGG, INC: INC, clockOf: clockOf, isOn: isOn, priceAt: priceAt, FIELDS: Object.keys(FIELDS), isPhoto: isPhoto, text: text, isId: isId, isCents: isCents, only: only };
