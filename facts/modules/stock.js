/* @facts @module @inventory — THE KITCHEN'S STOCK: what is on the shelf, what each dish uses, deliveries, counts and waste, as facts every screen reads. This repo's own file. What was
   sold is not written here again: it is read from the checks (facts/modules/checks.js), so a sale and the stock can never tell two stories.

     stock.set     a thing on the shelf, field by field: name, the unit it is counted in, the pack it is bought in, order below (low) and up to (par), who sells it, where it stands
     stock.recipe  what one of a menu item uses; or what a choice on it uses besides (less than nothing: a choice that leaves something out)
     stock.got     a delivery: what came and what it cost. The last price is what a thing costs from then on
     stock.count   somebody counted. From then on that is what there is
     stock.waste   thrown away, dropped, burnt
     stock.undo    a delivery, a count or a waste written down wrong, taken back

   Amounts are whole millionths of a thing's unit, money is whole cents. Food is used when the kitchen gets the order: a line taken off after that, or given away, was still cooked.
   What a thing SHOULD be is the last count, and what came, less what was used and thrown away. What is missing shows at the next count. Setting up and taking back need the "stock" right (a
   manager has it) and a PIN the hub checked; counting, receiving and waste anybody working may write. */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');
const S = require('../core/staff');
const { text, isId, isCents, only } = require('./menu');

const AGG = 'stock', MOST = 1000000000000, DAY = 86400000;
S.addAbility('stock', 'Stock, recipes and deliveries', ['manager']);

/* @facts @validate — a whole number of millionths, from zero up */
function isAmount(v) { return Number.isSafeInteger(v) && v >= 0 && v <= MOST; }
/* @facts @validate — an amount, or null for none given */
function maybe(name) { return function (v) { return v === null || isAmount(v) ? null : name + ' is an amount, or null'; }; }
const FIELDS = {
  name: function (v) { return text(v, 80) ? null : 'the name is 1 to 80 characters'; }, unit: function (v) { return text(v, 20) ? null : 'the unit is a short word, like lb'; },
  pack: function (v) { return v === null || (v && typeof v === 'object' && text(v.name, 30) && isAmount(v.micro) && v.micro > 0 && !only(v, ['name', 'micro'])) ? null : 'a pack is a name and how much is in it'; },
  low: maybe('low'), par: maybe('par'), vendor: function (v) { return text(v, 80, true) ? null : 'the seller is a short name'; }, place: function (v) { return text(v, 40, true) ? null : 'the place is a short name'; },
  gone: function (v) { return typeof v === 'boolean' ? null : 'gone is yes or no'; }
};
/* @facts @validate @inventory — a thing's known parts only, each well formed */
function vSet(p) {
  if (!isId(p.thing)) return 'thing names it'; const s = p.set; if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed';
  for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is not part of a thing on the shelf'; const why = FIELDS[k](s[k]); if (why) return why; } return only(p, ['thing', 'set']);
}
/* @facts @validate — a list of 1 (or none) to 300 lines, each naming a thing once, with an amount and what else `more` allows */
function lines(l, least, more, keys) {
  if (!Array.isArray(l) || l.length < least || l.length > 300) return 'the list has ' + least + ' to 300 lines'; const seen = new Set();
  for (const x of l) { if (!x || typeof x !== 'object' || !isId(x.thing) || seen.has(x.thing)) return 'each line names a different thing'; seen.add(x.thing); const why = more(x) || only(x, ['thing', 'micro'].concat(keys)); if (why) return why; } return null;
}
/* @facts @validate @inventory — a recipe: what one uses. Only a choice (mod) may leave something out */
function vRecipe(p) { return !isId(p.item) ? 'item names the dish' : p.mod != null && !text(p.mod, 60) ? 'mod names the choice' : lines(p.uses, 0, function (x) { return isAmount(p.mod ? Math.abs(x.micro) : x.micro) && x.micro !== 0 ? null : 'how much is used'; }, []) || only(p, ['item', 'mod', 'uses']); }
/* @facts @validate @inventory @money — a delivery. `at` is when it came, when that was before a count that had it in it already */
function vGot(p) { return !isId(p.got) ? 'got names the delivery' : !isId(p.by) ? 'by names who' : p.vendor != null && !text(p.vendor, 80, true) ? 'the seller is a short name' : p.bill != null && !text(p.bill, 40, true) ? 'the bill number is short' : p.at != null && !Number.isSafeInteger(p.at) ? 'at is when it came' : lines(p.lines, 1, function (x) { return isAmount(x.micro) && x.micro > 0 && isCents(x.cents) ? null : 'how much came and what it cost'; }, ['cents']) || only(p, ['got', 'by', 'vendor', 'bill', 'at', 'lines']); }
/* @facts @validate @inventory — a count. `at` is when each thing was counted: a count of the whole walk-in is sent when it is done, and the kitchen kept cooking */
function vCount(p) { return !isId(p.count) ? 'count names the count' : !isId(p.by) ? 'by names who' : lines(p.lines, 1, function (x) { return isAmount(x.micro) && (x.at == null || Number.isSafeInteger(x.at)) ? null : 'how much there is'; }, ['at']) || only(p, ['count', 'by', 'lines']); }
/* @facts @validate @inventory — thrown away */
function vWaste(p) { return !isId(p.waste) ? 'waste names it' : !isId(p.by) ? 'by names who' : !text(p.why, 200) ? 'why is a few words' : p.dish != null && !text(p.dish, 100) ? 'dish says which' : lines(p.lines, 1, function (x) { return isAmount(x.micro) && x.micro ? null : 'how much was thrown away'; }, []) || only(p, ['waste', 'by', 'lines', 'why', 'dish']); }

/* @inventory @clock — a time somebody gave for what they write down now: at most a day back (a bill: two weeks), and never still to come */
function back(e, at, far) { return at == null ? e.at : Math.min(e.at, Math.max(e.at - (far || DAY), at)); }
const INC = {
  init: function () { return { things: new Map(), recipes: new Map(), slips: new Map(), undone: new Set(), n: 0 }; },
  /* @fact @fold @inventory — one fact onto the shelf. A delivery, count or waste is a slip; the first under an id stands, and one taken back never counted */
  step: function (s, e) {
    const p = e.payload, slip = function (id, what, more) { if (!s.slips.has(id)) s.slips.set(id, Object.assign({ id: id, what: what, at: e.at, by: p.by }, more)); };
    if (e.type === 'stock.set') { let x = s.things.get(p.thing); if (!x) s.things.set(p.thing, x = { thing: p.thing, name: '', unit: '', pack: null, low: null, par: null, vendor: '', place: '', gone: false }); Object.assign(x, p.set); }
    else if (e.type === 'stock.recipe') { const k = key(p.item, p.mod); if (!s.recipes.has(k)) s.recipes.set(k, []); s.recipes.get(k).push({ at: e.at, uses: p.uses }); s.n++; }
    else if (e.type === 'stock.got') slip(p.got, 'got', { vendor: p.vendor || '', bill: p.bill || '', lines: p.lines.map(function (l) { return { thing: l.thing, micro: l.micro, cents: l.cents, at: back(e, p.at, 14 * DAY) }; }) });
    else if (e.type === 'stock.count') slip(p.count, 'count', { lines: p.lines.map(function (l) { return { thing: l.thing, micro: l.micro, at: back(e, l.at) }; }) });
    else if (e.type === 'stock.waste') slip(p.waste, 'waste', { why: p.why, dish: p.dish || '', lines: p.lines });
    else if (e.type === 'stock.undo') s.undone.add(p.what);
  },
  /* @facts @fold @inventory — byId and things (on the shelf now, by place and name), the slips that stand (oldest first), and the recipes */
  view: function (s) {
    const things = Array.from(s.things.values()).filter(function (x) { return !x.gone && x.name; }).sort(function (a, b) { const x = a.place + '\u0000' + a.name, y = b.place + '\u0000' + b.name; return x < y ? -1 : x > y ? 1 : 0; });
    return { byId: s.things, things: things, slips: Array.from(s.slips.values()).filter(function (x) { return !s.undone.has(x.id); }).sort(function (a, b) { return a.at - b.at || (a.id < b.id ? -1 : 1); }), all: s.slips, recipes: s.recipes, edition: s.n };
  }
};
/* @facts @fold @inventory — the stock over a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @inventory — the name a recipe is kept under: a dish, or a choice on it */
function key(item, mod) { return JSON.stringify([item, mod || '']); }

/* ---------- the hub's own look before it takes a fact ---------- */
const seen = new WeakMap();
/* @facts @hub @inventory — the ids of slips the hub holds, read once and then only what is new, with this send's earlier ones */
function slips(held) { let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, ids: new Set() }); const id = function (e) { return e.type === 'stock.got' ? e.payload.got : e.type === 'stock.count' ? e.payload.count : e.type === 'stock.waste' ? e.payload.waste : null; }; for (; b.n < held.master.length; b.n++) { const x = id(held.master[b.n]); if (x) b.ids.add(x); } return { has: function (x) { return b.ids.has(x) || held.staged.some(function (e) { return id(e) === x; }); } }; }
/* @facts @hub @inventory — a slip's id is new */
function fresh(k) { return function (p, who, staff, e, held) { return slips(held).has(p[k]) ? 'that is written down already' : null; }; }

/* ---------- sums: nothing here is a fact ---------- */
/* @inventory @catalog — what one of a dish uses with these choices, by the recipes in force then: Map thing → millionths, never less than none */
function uses(view, item, mods, at) {
  const out = new Map(), put = function (k) { const l = view.recipes.get(k); if (!l) return; let r = l[0]; if (at != null) for (let i = 1; i < l.length && l[i].at <= at; i++) r = l[i]; else r = l[l.length - 1]; r.uses.forEach(function (u) { out.set(u.thing, (out.get(u.thing) || 0) + u.micro); }); };
  put(key(item)); (mods || []).forEach(function (m) { put(key(item, m)); }); out.forEach(function (n, k) { if (n <= 0) out.delete(k); }); return out;
}
const kept = new WeakMap();
/* @inventory @order — what a check used and when: every line the kitchen got. Worked out once for a check as it stands and the recipes as they are */
function used(view, c) {
  const k = kept.get(c); if (k && k.n === view.edition && k.r === view.recipes) return k.l; const l = [];
  c.lines.forEach(function (x) { if (!x.sentAt) return; uses(view, x.item, x.mods.map(function (m) { return m.name; }), x.sentAt).forEach(function (n, thing) { l.push({ thing: thing, at: x.sentAt, micro: n * x.qty }); }); }); kept.set(c, { n: view.edition, r: view.recipes, l: l }); return l;
}
/* @inventory @report @money — every thing's story, move by move. Map thing → {on: what there should be (null: not known), counted, cost: {cents, micro} or null, and for the time asked:
   got, gotCents, used, usedCents, waste, wasteCents, off (found at counts less what there should have been: below none is missing), offCents}. Cents here are not rounded: round a sum once.
   o1.cut: a cut (facts/modules/past.js) to begin from, for the sales before it are put away; o1.end: nothing from then on */
function story(view, checks, from, to, o1) {
  const cut = o1 && o1.cut || null, end = o1 && o1.end || Infinity, moves = new Map(), price = new Map(), add = function (thing, m) { if (m.k === 'got' && m.cents) { const p = price.get(thing); if (!p || m.at < p.at) price.set(thing, m); } if (m.at >= end || (cut && m.at < cut.at)) return; if (!moves.has(thing)) moves.set(thing, []); moves.get(thing).push(m); };
  view.slips.forEach(function (s) { s.lines.forEach(function (l) { add(l.thing, { at: l.at || s.at, k: s.what, micro: l.micro, cents: l.cents }); }); }); checks.forEach(function (c) { used(view, c).forEach(function (u) { add(u.thing, { at: u.at, k: 'use', micro: u.micro }); }); });
  const rank = { got: 0, use: 1, waste: 2, count: 3 }, out = new Map(); view.things.concat(cut ? Array.from(cut.shelf.keys(), function (k) { return { thing: k }; }) : []).forEach(function (t) { if (!moves.has(t.thing)) moves.set(t.thing, []); });
  moves.forEach(function (l, thing) {
    const o = { on: null, counted: 0, cost: null, got: 0, gotCents: 0, used: 0, usedCents: 0, waste: 0, wasteCents: 0, off: 0, offCents: 0 }; l.sort(function (a, b) { return a.at - b.at || rank[a.k] - rank[b.k]; });
    const first = price.get(thing); if (first) o.cost = { cents: first.cents, micro: first.micro }; const b = cut && cut.shelf.get(thing); if (b) { o.on = b.on; o.counted = b.counted; if (b.cost) o.cost = b.cost; }
    l.forEach(function (m) {
      const now = m.at >= (from == null ? -Infinity : from) && m.at < (to == null ? Infinity : to); if (m.k === 'got' && m.cents) o.cost = { cents: m.cents, micro: m.micro }; const worth = function (n) { return o.cost ? n * o.cost.cents / o.cost.micro : 0; };
      if (m.k === 'count') { if (now && o.counted) { o.off += m.micro - o.on; o.offCents += worth(m.micro - o.on); } o.on = m.micro; o.counted = m.at; return; }
      if (m.k === 'got') { o.on = (o.on || 0) + m.micro; if (now) { o.got += m.micro; o.gotCents += m.cents; } return; } if (o.on !== null) o.on -= m.micro; if (now) { const k = m.k === 'use' ? 'used' : 'waste'; o[k] += m.micro; o[k + 'Cents'] += worth(m.micro); }
    }); out.set(thing, o);
  }); return out;
}
/* @inventory @supplies — what to order: everything at or under its low mark, up to par, in whole packs when it is bought in packs. need 0: nobody said up to how much. [{thing, on, need, packs}] */
function order(view, st) { return view.things.filter(function (t) { const s = st.get(t.thing); return t.low !== null && s.on !== null && s.on <= t.low; }).map(function (t) { const s = st.get(t.thing), need = Math.max(0, (t.par === null ? t.low : t.par) - Math.max(0, s.on)); return { thing: t, on: s.on, need: need, packs: t.pack ? Math.max(1, Math.ceil(need / t.pack.micro)) : null }; }); }
/* @inventory @catalog @money — what one of a dish costs to make, in whole cents; unknown: the things in it nobody has a price for yet; none: there is no recipe */
function dish(view, st, item, mods) { const u = uses(view, item, mods); let cents = 0; const unknown = []; u.forEach(function (n, thing) { const s = st.get(thing); if (s && s.cost) cents += n * s.cost.cents / s.cost.micro; else unknown.push(thing); }); return { cents: Math.round(cents), unknown: unknown, none: !u.size }; }
/* @inventory @catalog — how many of a dish what is on the shelf should be enough for, or null when it is not known */
function enough(view, st, item) { const u = uses(view, item), l = []; u.forEach(function (n, thing) { const s = st.get(thing), t = view.byId.get(thing); if (s && s.on !== null && t && !t.gone) l.push(Math.max(0, Math.floor(s.on / n))); }); return l.length ? Math.min.apply(null, l) : null; }

const boss = { authority: 'needs:stock', pin: true }, by = { authority: 'self', self: 'by', late: true };   /* late: counted with no connection, and marked as left meanwhile: it was counted all the same */
const STOCK = defineModule({
  name: 'stock', version: 1, layer: 'operations', requires: ['staff'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'the kitchen\'s stock: things, recipes, deliveries, counts and waste' },
  facts: {
    'stock.set': Object.assign({ validate: vSet, doc: 'A thing on the shelf added or changed. payload {thing, set: {name?, unit?, pack?, low?, par?, vendor?, place?, gone?}}.' }, boss),
    'stock.recipe': Object.assign({ validate: vRecipe, doc: 'What a dish, or a choice on it, uses. payload {item, mod?, uses: [{thing, micro}]}.' }, boss),
    'stock.undo': Object.assign({ validate: function (p) { return isId(p.what) ? only(p, ['what']) : 'what names the slip'; }, rule: function (p, who, staff, e, held) { return slips(held).has(p.what) ? null : 'there is no such slip'; }, doc: 'A delivery, count or waste taken back. payload {what}.' }, boss),
    'stock.got': Object.assign({ validate: vGot, rule: fresh('got'), doc: 'A delivery. payload {got, by, vendor?, bill?, at?, lines: [{thing, micro, cents}]}.' }, by),
    'stock.count': Object.assign({ validate: vCount, rule: fresh('count'), doc: 'A count. payload {count, by, lines: [{thing, micro, at?}]}.' }, by),
    'stock.waste': Object.assign({ validate: vWaste, rule: fresh('waste'), doc: 'Thrown away. payload {waste, by, lines: [{thing, micro}], why, dish?}.' }, by)
  },
  views: { stock: fold }
});

module.exports = { STOCK: STOCK, fold: fold, AGG: AGG, key: key, uses: uses, used: used, story: story, order: order, dish: dish, enough: enough };
