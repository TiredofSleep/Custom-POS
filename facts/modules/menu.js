/* @facts @module @catalog — THE RESTAURANT'S MENU, AND A STORE'S GOODS: what is sold, for how much, with which choices, and which kitchen station makes it, as facts every register and
   kitchen screen reads. This repo's own file.

     menu.set   an item added or changed, FIELD BY FIELD, latest wins per field. Taken off the menu is `gone: true`, kept in history. It needs the "prices" right and a
                PIN the hub checked: one tablet must not be able to change what every customer pays.
     menu.out   sold out, or so many left (`left`: 0 is sold out, a number counts down as they are ordered, null is plenty again). Anybody working may say it:
                the cook knows first.
     menu.add   more of it came in, or some broke or was brought back (`n`, less than nothing takes away). It counts on from what menu.out said; where nobody counts it changes nothing.
                Two people who add at once both count, which two who each say how many there are would not.

     menu.list  answers many dishes ask for, kept once: the dressings, the sides. A dish asks for one by its id, and an answer may ask for another (facts/modules/asks.js).
     menu.time  hours something is served, like a baked potato from 5: for a dish or for one answer. Guests cannot order it outside of them; somebody working is asked.
     menu.tax   a tax of its own beside the sales tax, like one on mixed drinks: its rate and the parts of the menu it is on. It needs the "settings" right. A line takes it along as it was when it was rung.
     menu.short an answer that ran out, by its name, wherever it is asked. Anybody working may say it.

     menu.deal  a price for certain hours: so much off some parts of the menu, on these days, from and until. It needs the "prices" right too.

   Money is whole cents. An item's price is copied onto each order when it is rung (facts/modules/checks.js), so a new price never changes an old check. */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');

const A = require('./asks'), text = A.text, isId = A.isId, isCents = A.isCents, only = A.only, clockOf = A.clockOf, isOn = A.isOn;

const AGG = 'menu';
/* each part of an item and what it may be: null when it is fine, or what is wrong with it. This may only widen after a release (a fact is kept for good) */
const FIELDS = {
  name: function (v) { return text(v, 80) ? null : 'the name is 1 to 80 characters'; },
  cents: function (v) { return isCents(v) ? null : 'the price is whole cents'; },
  category: function (v) { return text(v, 40, true) ? null : 'the category is a short name'; },
  station: function (v) { return text(v, 40, true) ? null : 'the station is a short name (empty: handed over at the counter)'; },
  choices: A.choices,
  on: function (v) { return Array.isArray(v) && v.length <= 24 && v.every(function (x, i) { return text(x, 40) && v.indexOf(x) === i; }) ? null : 'what is on it is up to 24 short names'; },
  age: function (v) { return Number.isInteger(v) && v >= 0 && v <= 99 ? null : 'age is how old a guest must be, 0 for anybody'; },
  time: function (v) { return v === '' || isId(v) ? null : 'time names the hours it is served'; },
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
/* each part of a price for certain hours. from and until are minutes after midnight where the restaurant is (tz), whatever a screen is set to; until before from: it goes on past midnight */
const DEAL = {
  name: function (v) { return text(v, 60) ? null : 'the name is up to 60 characters'; }, ppm: function (v) { return Number.isInteger(v) && v >= 0 && v <= 1000000 ? null : 'the part off is in millionths'; }, cents: function (v) { return isCents(v) ? null : 'so much off is whole cents'; },
  categories: function (v) { return Array.isArray(v) && v.length <= 60 && v.every(function (x) { return text(x, 40, true); }) ? null : 'the parts of the menu are a list of names'; }, days: function (v) { return A.days(v) ? null : 'days are 0 (Sunday) to 6'; },
  from: function (v) { return A.minute(v) ? null : 'from is a minute of the day'; }, until: function (v) { return A.minute(v) ? null : 'until is a minute of the day'; }, tz: function (v) { return A.zone(v) ? null : 'the time zone is one like America/Chicago'; }, gone: function (v) { return typeof v === 'boolean' ? null : 'gone is yes or no'; }
};
/* @facts @validate @catalog — the shape of a fact that changes a thing of the menu part by part: key names it, and set has known parts only, each well formed */
function parts(key, known, what) { return function (p) { if (!isId(p[key])) return key + ' names it'; const s = p.set; if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed'; for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(known, k)) return '"' + k + '" is not part of ' + what; const why = known[k](s[k]); if (why) return why; } return only(p, [key, 'set']); }; }
const vDeal = parts('deal', DEAL, 'a price for certain hours');
/* each part of a shared list of answers, and of the hours something is served */
const LIST = { name: function (v) { return text(v, 60) ? null : 'the name is up to 60 characters'; }, min: function (v) { return Number.isInteger(v) && v >= 0 && v <= 60 ? null : 'min says how many must be picked'; }, max: function (v) { return Number.isInteger(v) && v >= 1 && v <= 60 ? null : 'max says how many may be picked'; }, options: A.options, gone: DEAL.gone };
const TIME = { name: LIST.name, days: DEAL.days, spans: function (v) { return Array.isArray(v) && v.length <= 6 && v.every(function (x) { return x && typeof x === 'object' && A.minute(x.from) && A.minute(x.until) && x.from !== x.until && !only(x, ['from', 'until']); }) ? null : 'the hours are from and until, in minutes of the day'; }, tz: DEAL.tz, gone: DEAL.gone };
/* @facts @validate @catalog — see parts; a list says how many may be picked and of what together, so that no fact leaves it half */
function vList(p) { const why = parts('list', LIST, 'a shared list')(p); if (why) return why; const s = p.set, n = ['min', 'max', 'options'].filter(function (k) { return s[k] !== undefined; }).length; return n && n < 3 ? 'min, max and options go together' : n ? A.many(s) : null; }
/* each part of a tax of its own: its name, its rate in millionths, and the parts of the menu it is on */
const TAX = { name: function (v) { return text(v, 40) ? null : 'the name is up to 40 characters'; }, ppm: function (v) { return A.isPpm(v) ? null : 'ppm is the rate in millionths'; }, categories: DEAL.categories, gone: DEAL.gone }, vTax = parts('tax', TAX, 'a tax of its own');
const vTime = parts('time', TIME, 'the hours something is served');
/* @facts @validate @inventory — a menu.short's shape: the answer that ran out everywhere, by its name, and who says so; off: it is back */
function vShort(p) { return !text(p.name, 60) ? 'name is the answer that ran out' : !isId(p.by) ? 'by names who says so' : p.off !== undefined && p.off !== true ? 'off is yes, or not there' : only(p, ['name', 'by', 'off']); }
/* @facts @validate @inventory — a menu.out's shape: the item, how many are left, and who says so */
function vOut(p) {
  if (!isId(p.item)) return 'item names the item'; if (!isId(p.by)) return 'by names who says so';
  return p.left === null || (Number.isInteger(p.left) && p.left >= 0 && p.left <= 100000) ? only(p, ['item', 'left', 'by']) : 'left is how many there are, or null for plenty';
}
/* @facts @validate @inventory — a menu.add's shape: the item, how many more or less, who says so, and why */
function vAdd(p) { return !isId(p.item) ? 'item names the item' : !isId(p.by) ? 'by names who says so' : !Number.isInteger(p.n) || !p.n || Math.abs(p.n) > 100000 ? 'n is how many more or less' : p.why !== undefined && !text(p.why, 80, true) ? 'why is up to 80 characters' : only(p, ['item', 'n', 'by', 'why']); }

const INC = {
  init: function () { return { items: new Map(), deals: new Map(), lists: new Map(), times: new Map(), short: new Map(), taxes: new Map() }; },
  /* @fact @fold @catalog — one fact onto the menu */
  step: function (s, e) {
    const p = e.payload, take = function (m, id, blank) { m.set(id, Object.assign(blank, m.get(id), JSON.parse(JSON.stringify(p.set)))); };
    if (e.type === 'menu.list') { take(s.lists, p.list, { list: p.list, name: '', min: 0, max: 1, options: [], gone: false }); return; } if (e.type === 'menu.time') { take(s.times, p.time, { time: p.time, name: '', days: [0, 1, 2, 3, 4, 5, 6], spans: [], tz: '', gone: false }); return; }
    if (e.type === 'menu.tax') { take(s.taxes, p.tax, { tax: p.tax, name: '', ppm: 0, categories: [], gone: false }); return; } if (e.type === 'menu.short') { if (p.off) s.short.delete(A.same(p.name)); else s.short.set(A.same(p.name), { name: p.name.trim(), by: p.by, at: e.at }); return; }
    if (e.type === 'menu.deal') { s.deals.set(p.deal, Object.assign({ deal: p.deal, name: '', ppm: 0, cents: 0, categories: [], days: [], from: 0, until: 0, tz: '', gone: false }, s.deals.get(p.deal), JSON.parse(JSON.stringify(p.set)))); return; } let x = s.items.get(p.item);
    if (!x) s.items.set(p.item, x = { item: p.item, name: '', cents: 0, category: '', station: '', choices: [], on: [], time: '', age: 0, taxed: true, sort: 0, about: '', online: true, gone: false, left: null, leftAt: 0, got: 0, photos: [], code: '', long: '', low: 0, of: '', title: '', kind: '', send: true, sendCents: 0 });   /* got: how many came in since somebody said how many there are; they are in left already */
    if (e.type === 'menu.set') Object.keys(FIELDS).forEach(function (k) { if (p.set[k] !== undefined) x[k] = JSON.parse(JSON.stringify(p.set[k])); });
    else if (e.type === 'menu.out') { x.left = p.left; x.leftAt = e.at; x.got = 0; }
    else if (e.type === 'menu.add' && x.left !== null) { x.left += p.n; x.got += p.n; }
  },
  /* @facts @fold @catalog — byId (every item ever), items (on the menu now, in the order they are shown) and categories; lists, times and short: the shared lists, the hours things are served, and the answers that
     ran out. An item's choices are all of its questions in one plain list (asks.js); raw is how they were written, and served its hours */
  view: function (s) {
    const deep = function (x) { return s.short.size ? x.choices.length : x.choices.some(function (g) { return g.list || g.options.some(function (o) { return o.ask || o.time; }); }); }; let byId = null;
    s.items.forEach(function (x, id) { const t = x.time && s.times.get(x.time), d = deep(x); if (!(t && !t.gone) && !d) return; if (!byId) byId = new Map(s.items); const y = Object.assign({}, x); if (d) { y.raw = x.choices; y.choices = A.flat(x.choices, s); } if (t && !t.gone) y.served = t; byId.set(id, y); }); if (!byId) byId = s.items;
    const items = Array.from(byId.values()).filter(function (x) { return !x.gone && x.name; }).sort(function (a, b) { return a.sort - b.sort || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0); }), cats = [];
    items.forEach(function (x) { if (cats.indexOf(x.category) < 0) cats.push(x.category); });
    const live = function (m) { return Array.from(m.values()).filter(function (x) { return !x.gone && x.name; }).sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; }); };
    return { byId: byId, items: items, categories: cats, lists: live(s.lists), times: live(s.times), taxes: live(s.taxes).filter(function (t) { return t.ppm; }), short: Array.from(s.short.values()), deals: Array.from(s.deals.values()).filter(function (d) { return !d.gone && d.name; }).sort(function (a, b) { return a.from - b.from || (a.name < b.name ? -1 : 1); }) };
  }
};
/* @money @tax @catalog — the taxes of their own on an item, as a line of a check takes them along: [{name, ppm}] */
function levies(view, item) { const l = []; view.taxes.forEach(function (t) { if (t.categories.indexOf(item.category) >= 0 && l.length < 6 && !l.some(function (x) { return x.name === t.name; })) l.push({ name: t.name, ppm: t.ppm }); }); return l; }
/* @money @catalog — what an item costs at a moment: {cents, deal}. The best price for the guest counts, one at a time, never below nothing */
function priceAt(view, item, at) { let best = { cents: item.cents, deal: null }; view.deals.forEach(function (d) { if (d.categories.indexOf(item.category) < 0 || !isOn(d, at)) return; const off = d.ppm ? Math.floor((item.cents * d.ppm + 500000) / 1000000) : d.cents, n = Math.max(0, item.cents - off); if (n < best.cents) best = { cents: n, deal: d }; }); return best; }
/* @facts @fold @catalog — the menu over a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

const MENU = defineModule({
  name: 'menu', version: 1, layer: 'operations', requires: ['staff'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'the menu, field by field, latest wins per field; sold out or how many are left' },
  facts: {
    'menu.set': { authority: 'needs:prices', pin: true, validate: vSet, doc: 'A menu item added or changed. payload {item, set: {name?, cents?, category?, station?, choices?, on?, time?, age?, taxed?, sort?, about?, online?, photos?, code?, long?, low?, of?, title?, kind?, send?, sendCents?, gone?}}.' },
    'menu.deal': { authority: 'needs:prices', pin: true, validate: vDeal, doc: 'A price for certain hours. payload {deal, set: {name?, ppm?, cents?, categories?, days?, from?, until?, tz?, gone?}}.' },
    'menu.list': { authority: 'needs:prices', pin: true, validate: vList, doc: 'A list of answers many dishes ask for. payload {list, set: {name?, min?, max?, options?, gone?}}; an option is {name, cents, ask?, time?}.' },
    'menu.time': { authority: 'needs:prices', pin: true, validate: vTime, doc: 'Hours something is served. payload {time, set: {name?, days?, spans?: [{from, until}], tz?, gone?}}.' },
    'menu.tax': { authority: 'needs:settings', pin: true, validate: vTax, doc: 'A tax of its own on some parts of the menu, beside the sales tax. payload {tax, set: {name?, ppm?, categories?, gone?}}; ppm in millionths.' },
    'menu.short': { authority: 'self', self: 'by', validate: vShort, doc: 'An answer that ran out, for every dish that asks for it, by its name. payload {name, by, off?}.' },
    'menu.out': { authority: 'self', self: 'by', validate: vOut, doc: 'Sold out, or how many are left. payload {item, left, by}.' },
    'menu.add': { authority: 'self', self: 'by', validate: vAdd, doc: 'More of it came in, or less. payload {item, n, by, why?}.' }
  },
  views: { menu: fold }
});

module.exports = { MENU: MENU, fold: fold, AGG: AGG, INC: INC, clockOf: clockOf, isOn: isOn, priceAt: priceAt, levies: levies, FIELDS: Object.keys(FIELDS), isPhoto: isPhoto, text: text, isId: isId, isCents: isCents, only: only };
