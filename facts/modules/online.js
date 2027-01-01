'use strict';
/* @facts @module @order — ORDERS FROM A GUEST'S OWN PHONE: from home for pick-up, or at a table through its code (facts/modules/online.js). The guest has no key to the shop, so the hub checks and
   prices what they send and writes it down itself (facts/online.js). It goes on a check, and to the kitchen, only when somebody working says yes.

     web.set      when orders are taken: on or off, the hours, how long it takes, a few words for the guests. Needs the "settings" right and a PIN the hub checked
     web.pause    no more for now, until a time; anybody working may say it: the kitchen knows first
     web.order    one order, priced by the hub. Only the hub writes it
     web.paid     the card that came with an order is good for it. Until then nobody is asked about that order. Only the hub writes it
     web.answer   yes, with how many minutes and the check it goes on; or no, and why. The first answer stands
     web.out      it was handed over at the counter, once: a store's orders lie there for days
     web.sent     it was given to the mail: with whom, and the number to follow it by. Said again when that number was typed wrong. What sending costs and its tax is ship.js; on the order it is a line of its own (FEE) */
const { defineModule } = require('./define'), incfold = require('../core/incfold'), M = require('./menu'), A = require('./asks'), SHIP = require('./ship');
const AGG = 'online', FEE = 'ship-fee', text = M.text, only = M.only, DAY = 86400000;
/* @facts @validate — an id made of letters, digits and dashes only */
const isId = function (v) { return M.isId(v) && /^[\w-]+$/.test(v); }, minutes = function (v) { return Number.isInteger(v) && v >= 1 && v <= 600; }, minute = function (v) { return Number.isInteger(v) && v >= 0 && v < 1440; };
/* @facts @customer @validate — whether something is an e-mail address: plain letters, one @, and nothing that could mean more than one */
function isMail(v) { return typeof v === 'string' && v.length <= 200 && /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@([A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z][A-Za-z0-9-]{0,61}[A-Za-z0-9]$/.test(v) && v.indexOf('@') <= 64; }
/* @facts @settings @validate — whether customers get e-mails. to: the store's own address, where their answers go; each: it also gets a note about every new order */
function vMail(m) { return !m || typeof m !== 'object' || Array.isArray(m) ? 'mail says who gets e-mails' : typeof m.on !== 'boolean' || typeof m.each !== 'boolean' ? 'on and each are yes or no' : !(isMail(m.to) || (m.to === '' && !m.on && !m.each)) ? 'to is the store\'s own e-mail address' : only(m, ['on', 'to', 'each']); }
/* each part of when orders are taken. hours: Sunday to Saturday, each [from, until] in minutes after midnight where the restaurant is, or null for closed; the same minute twice is the whole day */
const FIELDS = {
  ship: SHIP.vShip, mail: vMail, on: function (v) { return typeof v === 'boolean' ? null : 'on is yes or no'; }, minutes: function (v) { return minutes(v) ? null : 'it takes 1 to 600 minutes'; }, words: function (v) { return text(v, 300, true) ? null : 'the words are up to 300 characters'; },
  pay: function (v) { return ['here', 'may', 'first'].indexOf(v) >= 0 ? null : 'they pay here, may pay online, or pay first'; },
  hours: function (v) { return Array.isArray(v) && v.length === 7 && v.every(function (h) { return h === null || (Array.isArray(h) && h.length === 2 && h.every(minute)); }) ? null : 'hours are seven days, each from and until, or closed'; }, tz: function (v) { return text(v, 60) && M.clockOf(v) ? null : 'the time zone is one like America/Chicago'; },
  days: function (v) { return Number.isInteger(v) && v >= 1 && v <= 7 ? null : 'an order waits for an answer 1 to 7 days'; }
};
/* @facts @validate — when orders are taken: known parts only */
function vSet(p) { const s = p.set; if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed'; for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is not a part of it'; const why = FIELDS[k](s[k]); if (why) return why; } return only(p, ['set']); }
/* @facts @validate — a pause */
function vPause(p) { return !isId(p.by) ? 'by names who says so' : p.until !== null && !(Number.isSafeInteger(p.until) && p.until > 0) ? 'until is a time, or null to go on' : only(p, ['by', 'until']); }
/* @facts @validate @order — an order as the hub wrote it */
function vOrder(p) {
  if (!isId(p.order)) return 'order names it'; if (!text(p.name, 60)) return 'a name is needed'; if (!text(p.phone, 30, true)) return 'the phone number is short'; if (!text(p.table, 20, true)) return 'the table is a short name'; if (!text(p.note, 200, true)) return 'the note is up to 200 characters';
  if (typeof p.allergy !== 'boolean') return 'allergy is yes or no'; if (typeof p.mark !== 'string' || !/^[0-9a-f]{16}$/.test(p.mark)) return 'mark tells two orders apart';
  if (!M.isCents(p.total)) return 'the total is whole cents'; if (p.check != null && !isId(p.check)) return 'check names where it goes'; if (p.taxPpm != null && !(Number.isSafeInteger(p.taxPpm) && p.taxPpm >= 0 && p.taxPpm <= 1000000)) return 'the tax is a rate in millionths'; if (p.tip != null && !(M.isCents(p.tip) && p.check != null)) return 'a tip is whole cents, and goes with a card'; if (!Array.isArray(p.lines) || !p.lines.length || p.lines.filter(function (x) { return !(x && x.item === FEE); }).length > 60 || p.lines.length > 61) return 'an order has 1 to 60 dishes';
  for (const x of p.lines) if (!x || typeof x !== 'object' || !isId(x.line) || !M.isId(x.item) || !text(x.name, 80) || !M.isCents(x.cents) || !Number.isInteger(x.qty) || x.qty < 1 || x.qty > 99 || !text(x.station, 40, true) || !text(x.note, 200, true) || typeof x.allergy !== 'boolean' || typeof x.taxed !== 'boolean' || !Array.isArray(x.mods) || x.mods.length > 60 || !x.mods.every(function (m) { return m && text(m.name, 60) && M.isCents(m.cents) && !only(m, ['name', 'cents']); }) || (x.levies !== undefined && A.levies(x.levies)) || only(x, ['line', 'item', 'name', 'cents', 'qty', 'station', 'note', 'allergy', 'taxed', 'levies', 'mods'])) return 'a dish is not right';
  if (p.text !== undefined && p.text !== true) return 'text says that they want to be texted'; if (p.mail !== undefined && !isMail(p.mail)) return 'mail is an e-mail address'; if (p.ship !== undefined) { const why = SHIP.vTo(p.ship); if (why) return why; } return only(p, ['mail', 'ship', 'order', 'name', 'phone', 'table', 'note', 'allergy', 'mark', 'total', 'lines', 'check', 'tip', 'taxPpm', 'text']);
}
/* @facts @validate @order — yes with minutes and a check, or no with a reason */
function vAnswer(p) { if (!isId(p.order)) return 'order names it'; if (!isId(p.by)) return 'by names who says so'; return p.ok === true ? (!minutes(p.minutes) ? 'say in how many minutes' : !isId(p.check) ? 'check names where it goes' : only(p, ['order', 'by', 'ok', 'minutes', 'check'])) : p.ok === false ? (text(p.why, 200) ? only(p, ['order', 'by', 'ok', 'why']) : 'say why not') : 'ok is yes or no'; }
const INC = {
  init: function () { return { set: { on: false, minutes: 20, words: '', hours: null, tz: '', pay: 'here', days: 1, ship: { on: false, cents: 0, free: null, within: 3, places: [] }, mail: { on: false, to: '', each: false } }, until: 0, orders: new Map(), n: 0 }; },
  /* @facts @fold @order — the latest settings and pause, each order once, and its first answer */
  step: function (s, e) {
    const p = e.payload; s.n++; if (e.type === 'web.set') s.set = Object.assign({}, s.set, JSON.parse(JSON.stringify(p.set))); else if (e.type === 'web.pause') s.until = p.until || 0; else if (e.type === 'web.order') { if (!s.orders.has(p.order)) s.orders.set(p.order, Object.assign({}, p, { at: e.at, answer: null, paid: false, out: null, sent: null })); } else if (e.type === 'web.paid') { const o = s.orders.get(p.order); if (o) o.paid = true; } else if (e.type === 'web.out') { const o = s.orders.get(p.order); if (o && !o.out) o.out = { by: p.by, at: e.at, hubAt: e.hubAt || 0 }; } else if (e.type === 'web.sent') { const o = s.orders.get(p.order); if (o && (o.sent || !o.out)) { o.out = o.out || { by: p.by, at: e.at, hubAt: e.hubAt || 0 }; o.sent = { by: o.out.by, at: o.out.at, said: e.at, how: p.how, track: p.track, nth: !o.sent ? 1 : (o.sent.nth || 1) + (o.sent.how !== p.how || o.sent.track !== p.track ? 1 : 0) }; } }
    else { const o = s.orders.get(p.order); if (o && !o.answer) o.answer = { ok: p.ok, by: p.by, at: e.at, id: e.id, minutes: p.minutes || 0, check: p.check || '', why: p.why || '' }; }
  },
  view: function (s) { const l = Array.from(s.orders.values()); return { set: s.set, until: s.until, byId: s.orders, orders: l, n: s.n }; }
};
/* @facts @fold @order — it all from the facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @facts @clock @order — whether orders are taken at a moment: null, or why not in words for a guest */
function shut(v, at) { const s = v.set; return !s.on ? 'Online orders are switched off.' : v.until > at ? 'The kitchen is very busy. Try again a little later.' : s.hours && !s.hours.some(function (h, d) { return h && M.isOn({ from: h[0], until: h[1], days: [d], tz: s.tz }, at); }) ? 'Orders are not taken at this hour.' : null; }
/* @facts @order — the orders that wait for an answer, the oldest first: those of the last day, or of as many days as the store says. One that is paid with a card waits for the card first */
function waiting(v, at) { return v.orders.filter(function (o) { return !o.answer && (!o.check || o.paid) && o.at > at - (v.set.days || 1) * DAY; }).sort(function (a, b) { return a.at - b.at; }); }
/* @facts @order — orders somebody said yes to whose dishes are not on the check: that screen was switched off between the two. checks: the checks view */
function stranded(v, checks, at) { return v.orders.filter(function (o) { if (!o.answer || !o.answer.ok || o.answer.at < at - DAY) return false; const c = checks.byId.get(o.answer.check); return !c || !o.lines.every(function (x) { return c.moved.has(x.line) || c.lines.some(function (y) { return y.line === x.line; }); }); }); }
/* @facts @order @inventory — what is kept for guests though it is on no check yet: orders that wait, and what a yes did not bring onto its check. [{at, order, lines}] */
function aside(v, checks, at) { return waiting(v, at).map(function (o) { return { at: o.at, order: o, lines: o.lines }; }).concat(stranded(v, checks, at).map(function (o) { const c = checks.byId.get(o.answer.check); return { at: o.at, order: o, lines: o.lines.filter(function (x) { return !c || !(c.moved.has(x.line) || c.lines.some(function (y) { return y.line === x.line; })); }) }; })); }
/* what somebody says yes to when they want a text about a store's order: the words stand on the public page, and go along with the text (texts/texts.js keeps them) */
const ASK = 'Text me when my order is ready. Message and data rates may apply. Reply STOP to stop.';
const seen = new WeakMap();
/* @facts @hub @order — the orders the hub knows, with this send's own facts on top. What was read once is not read again */
function known(held) { const ours = function (e) { return e.aggregate === AGG; }; let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, l: [] }); for (; b.n < held.master.length; b.n++) if (ours(held.master[b.n])) b.l.push(held.master[b.n]); return fold(b.l.concat(held.staged.filter(ours))); }
const ONLINE = defineModule({
  name: 'online', version: 1, layer: 'operations', requires: ['staff', 'menu', 'checks'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'orders from guests\' own phones, and when they are taken' },
  facts: {
    'web.set': { authority: 'needs:settings', pin: true, validate: vSet, doc: 'When online orders are taken. payload {set: {on?, minutes?, words?, hours?, tz?, pay?, days?, ship?, mail?}}. mail: whether customers get e-mails about their order, and the store\'s own address. ship: how orders are sent (ship.js). days: how long an order may wait for an answer. pay: here (at the restaurant), may (online if they like) or first (always online).' },
    'web.pause': { authority: 'self', self: 'by', validate: vPause, doc: 'No more online orders until a time, or null to go on. payload {by, until}.' },
    'web.order': { authority: 'hub-only', validate: vOrder, doc: 'An order a guest sent, priced by the hub. payload {order, name, phone, table, note, allergy, mark, total, lines, check?, tip?, text?, ship?, mail?}. mail: where news of it goes. ship: the address it is sent to. text: they want to be texted when it is ready. check: it is paid with a card, and goes on this check.' },
    'web.paid': { authority: 'hub-only', validate: function (p) { return !isId(p.order) ? 'order names it' : only(p, ['order']); }, doc: 'The card of an order is good for it. payload {order}.' },
    'web.answer': { authority: 'self', self: 'by', validate: vAnswer, rule: function (p, who, staff, e, held) { const o = known(held).byId.get(p.order); return !o ? 'there is no such order' : o.answer ? 'somebody answered that order already' : p.ok && o.check && !o.paid ? 'its card is not approved yet' : p.ok && o.check && p.check !== o.check ? 'that order is paid, so it goes on a check of its own' : null; }, doc: 'Yes or no to an order. payload {order, by, ok: true, minutes, check} or {order, by, ok: false, why}.' },
    'web.out': { authority: 'self', self: 'by', validate: function (p) { return !isId(p.order) ? 'order names it' : !isId(p.by) ? 'by names who says so' : only(p, ['order', 'by']); }, rule: function (p, who, staff, e, held) { const o = known(held).byId.get(p.order); return !o ? 'there is no such order' : !o.answer || !o.answer.ok ? 'nobody said yes to that order' : o.out ? 'that order was handed over already' : o.check && require('./cards').owing(held, o.order) ? 'its card was not charged' : null; }, doc: 'An order was handed over. payload {order, by}.' },
    'web.sent': { authority: 'self', self: 'by', validate: function (p) { return !isId(p.order) ? 'order names it' : !isId(p.by) ? 'by names who says so' : SHIP.vSent(p); }, rule: function (p, who, staff, e, held) { const o = known(held).byId.get(p.order); return !o ? 'there is no such order' : !o.ship ? 'that order has no address: it is picked up' : !o.answer || !o.answer.ok ? 'nobody said yes to that order' : o.out && !o.sent ? 'that order was handed over already' : o.sent && p.again !== true ? 'somebody said already that it is sent. Look at its number again' : !o.sent && o.check && require('./cards').owing(held, o.order) ? 'its card was not charged' : null; }, doc: 'An order is on its way. payload {order, by, how, track, again?}. again: true puts right what was said before.' }
  }
});
module.exports = { ONLINE: ONLINE, fold: fold, INC: INC, AGG: AGG, shut: shut, waiting: waiting, stranded: stranded, aside: aside, ASK: ASK, isMail: isMail, FEE: FEE, SHIP: SHIP };
