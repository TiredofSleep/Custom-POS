/* @facts @module @catalog — THE RESTAURANT'S MENU: what is sold, for how much, with which choices, and which kitchen station makes it, as facts every register and
   kitchen screen reads. This repo's own file.

     menu.set   an item added or changed, FIELD BY FIELD, latest wins per field. Taken off the menu is `gone: true`, kept in history. It needs the "prices" right and a
                PIN the hub checked: one tablet must not be able to change what every customer pays.
     menu.out   sold out, or so many left (`left`: 0 is sold out, a number counts down as they are ordered, null is plenty again). Anybody working may say it:
                the cook knows first.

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
  gone: function (v) { return typeof v === 'boolean' ? null : 'gone is yes or no'; }
};
/* @facts @validate @catalog — a menu.set's shape: the item, and known parts only, each well formed */
function vSet(p) {
  if (!isId(p.item)) return 'item names the item'; const s = p.set;
  if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed';
  for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is not part of a menu item'; const why = FIELDS[k](s[k]); if (why) return why; }
  return only(p, ['item', 'set']);
}
/* @facts @validate @inventory — a menu.out's shape: the item, how many are left, and who says so */
function vOut(p) {
  if (!isId(p.item)) return 'item names the item'; if (!isId(p.by)) return 'by names who says so';
  return p.left === null || (Number.isInteger(p.left) && p.left >= 0 && p.left <= 100000) ? only(p, ['item', 'left', 'by']) : 'left is how many there are, or null for plenty';
}

const INC = {
  init: function () { return { items: new Map() }; },
  /* @fact @fold @catalog — one fact onto the menu */
  step: function (s, e) {
    const p = e.payload; let x = s.items.get(p.item);
    if (!x) s.items.set(p.item, x = { item: p.item, name: '', cents: 0, category: '', station: '', choices: [], taxed: true, sort: 0, gone: false, left: null, leftAt: 0 });
    if (e.type === 'menu.set') Object.keys(FIELDS).forEach(function (k) { if (p.set[k] !== undefined) x[k] = JSON.parse(JSON.stringify(p.set[k])); });
    else if (e.type === 'menu.out') { x.left = p.left; x.leftAt = e.at; }
  },
  /* @facts @fold @catalog — byId (every item ever), items (on the menu now, in the order they are shown) and categories */
  view: function (s) {
    const items = Array.from(s.items.values()).filter(function (x) { return !x.gone && x.name; }).sort(function (a, b) { return a.sort - b.sort || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0); }), cats = [];
    items.forEach(function (x) { if (cats.indexOf(x.category) < 0) cats.push(x.category); });
    return { byId: s.items, items: items, categories: cats };
  }
};
/* @facts @fold @catalog — the menu over a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

const MENU = defineModule({
  name: 'menu', version: 1, layer: 'operations', requires: ['staff'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'the menu, field by field, latest wins per field; sold out or how many are left' },
  facts: {
    'menu.set': { authority: 'needs:prices', pin: true, validate: vSet, doc: 'A menu item added or changed. payload {item, set: {name?, cents?, category?, station?, choices?, taxed?, sort?, gone?}}.' },
    'menu.out': { authority: 'self', self: 'by', validate: vOut, doc: 'Sold out, or how many are left. payload {item, left, by}.' }
  },
  views: { menu: fold }
});

module.exports = { MENU: MENU, fold: fold, AGG: AGG, FIELDS: Object.keys(FIELDS), text: text, isId: isId, isCents: isCents, only: only };
