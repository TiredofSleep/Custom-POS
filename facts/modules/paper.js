'use strict';
/* @facts @print @receipt @station — WHAT STANDS ON PAPER (facts/modules/paper.js): the kitchen's tickets, the bill, the slip to sign, and which tickets are still to print. One place, so a slip out of
   the browser (packs/restaurant/paper.js) and one out of the print hub (facts/print/) say the same.

   A page is a list of rows, whatever prints it: ['h', words] · ['mid', words, bold?] · ['hr'] · ['r', left, right, big?] · ['dish', words] · ['in', words, bold?] · ['box', words] · ['p', words]
   x: what the page around it knows: {set, name(id), card(pay), hour(at), now} */
const C = require('./checks'), DAY = 86400000, COOKED = 45 * 60000;
const KIND = { counter: 'COUNTER', dinein: 'TABLE', togo: 'TO GO', drive: 'DRIVE-THRU', phone: 'PHONE', delivery: 'DELIVERY' }, WORD = { counter: 'Counter', dinein: 'Table', togo: 'To go', drive: 'Drive-thru', phone: 'Phone', delivery: 'Delivery' };
/* @facts @order @render — what people call a check, and how it stands on a ticket */
function title(c) { return c.kind === 'dinein' && c.table ? 'Table ' + c.table : c.name || WORD[c.kind] + ' ' + c.no; }
/* @render @order — a check's number with its name */
const label = function (c) { return '#' + c.no + ', ' + title(c); };
/* @facts @money @render — whole cents as people write them */
function money(n) { const a = Math.abs(n); return (n < 0 ? '-' : '') + '$' + String(Math.floor(a / 100)).replace(/\B(?=(\d{3})+$)/g, ',') + '.' + String(a % 100).padStart(2, '0'); }
/* @facts @money @render — a large party's gratuity in words, wherever it stands: Gratuity 20%, party of 8 */
function gratuity(c) { const n = C.partyOf(c); return 'Gratuity ' + c.sums.gratPpm / 10000 + '%' + (c.said || n < 2 ? '' : ', party of ' + n); }
/* @facts @clock @render — a time of day */
function hour(at) { const d = new Date(at), m = d.getMinutes(), h = d.getHours(); return (h % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? ' am' : ' pm'); }
/* @facts @print @order — one ticket: where it goes, what to make, and an allergy nobody can miss. word: STOP, or NOW and its new place. was: how the check stood on the ticket before */
function ticket(c, lines, at, x, word, was, first) {
  const late = Math.round((x.now - at) / 60000), stop = word === 'STOP', l = [['h', word || title(c)], ['mid', '#' + c.no + ' ' + KIND[c.kind] + (word ? ', ' + title(c) : '')]]; if (was && was !== label(c)) l.push(['mid', 'ON THE TICKET ' + was + (first ? ', SENT ' + x.hour(first) : ''), true]); l.push(['mid', x.hour(at) + ', ' + x.name(c.server)]); if (late > 5) l.push(['mid', 'SENT ' + late + ' MINUTES AGO', true]); l.push(['hr']);
  lines.forEach(function (y) { if (stop) l.push(['dish', 'DO NOT MAKE']); l.push(['dish', y.qty + ' ' + y.name]); y.mods.forEach(function (m) { l.push(['in', m.name]); }); if (y.allergy) l.push(['box', 'ALLERGY: ' + y.note]); else if (y.note) l.push(['in', y.note, true]); if (y.seat) l.push(['in', 'seat ' + y.seat]); }); return l;
}
/* @facts @print @station @order — what a printer has not printed yet, oldest first: a ticket for each time something was sent, a slip when the kitchen must stop, and one when a dish that is being made goes
   to another check: not when it was sent so long ago that it is eaten by now, because a kitchen with paper only marks nothing as made. It is remembered dish by dish, so one sent by two screens is on one
   ticket. done: dish → [when, the check in words] (and off: before it for a STOP); when 0: nobody is sure. o: {mine(station): whether it is this printer's, since(dish): whether it is recent enough}. Each: {at, keys, page: null when there is only something to remember} */
function due(checks, done, o, x) {
  const out = new Map(), more = [], went = new Map();
  checks.forEach(function (c) { let now = null; c.lines.forEach(function (y) {
    if (!y.sentAt || !y.station || !o.mine(y.station) || !o.since(y)) return; now = now || label(c); const was = done.get(y.line, y), stop = 'off:' + y.line;
    if (!was) { const k = y.sent + ' ' + c.id; if (!out.has(k)) out.set(k, { at: y.sentAt, c: c, keys: [], lines: [] }); const t = out.get(k); t.keys.push([y.line, now]); if (y.off) t.keys.push([stop, now]); else if (!y.madeAt) t.lines.push(y); }
    else if (y.off) { if (!done.has(stop, y)) more.push({ at: y.off.at, keys: (was[0] ? [] : [[y.line, now]]).concat([[stop, now]]), page: ticket(c, [y], y.off.at, x, 'STOP', was[1]) }); }
    else if (was[1] !== now && !y.madeAt && y.sentAt > x.now - COOKED) { const k = was[1] + ' ' + c.id; if (!went.has(k)) went.set(k, { c: c, was: was[1], keys: [], lines: [] }); const t = went.get(k); t.keys.push([y.line, now]); t.lines.push(y); } }); });
  went.forEach(function (t) { more.push({ at: x.now, keys: t.keys, page: ticket(t.c, t.lines, x.now, x, 'NOW ' + title(t.c), t.was, Math.min.apply(null, t.lines.map(function (y) { return y.sentAt; }))) }); });
  return Array.from(out.values()).map(function (t) { return { at: t.at, keys: t.keys, page: t.lines.length ? ticket(t.c, t.lines, t.at, x) : null }; }).concat(more).sort(function (a, b) { return a.at - b.at; });
}
/* @facts @print @receipt @card — a payment with a gift card in words, with what was left on the card when it was made: that stays true on a copy printed a year later */
function giftWords(v, pay) { const u = v.uses.get(pay), c = u && v.byId.get(u.gift), at = c ? c.log.findIndex(function (y) { return y.kind === 'use' && y.pay === pay; }) : -1; return at < 0 ? 'Gift card' : 'Gift card ' + c.last + ', ' + money(c.log.slice(0, at + 1).reduce(function (n, y) { return n + y.cents; }, 0)) + ' left'; }
/* @facts @print @receipt @money — a check on paper: the bill while something is due, with what a tip comes to, and the receipt afterwards */
function bill(c, x) {
  const s = c.sums, set = x.set, l = [['h', set.bizName || 'Receipt']], r = function (a, b, big) { l.push(['r', a, b, big]); }; if (set.receiptTop) set.receiptTop.split('\n').forEach(function (t) { l.push(['mid', t]); }); l.push(['mid', '#' + c.no + ', ' + title(c)], ['mid', new Date(c.openedAt).toLocaleDateString('en-US') + ' ' + x.hour(c.openedAt) + ', ' + x.name(c.server)], ['hr']);
  c.lines.filter(function (y) { return !y.off; }).forEach(function (y) { r(y.qty + ' ' + y.name, y.comp ? '0.00' : (C.lineCents(y) / 100).toFixed(2)); y.mods.forEach(function (m) { l.push(['in', m.name + (m.cents ? ' ' + money(m.cents) : '')]); }); }); l.push(['hr']);
  if (s.dealt) { r('Before the discount', money(s.goods + s.dealt)); r('Discount', money(-s.dealt)); } r('Subtotal', money(s.goods)); if (s.grat) r(gratuity(c), money(s.grat)); if (s.gifts) r('Gift card, no tax', money(s.gifts)); if (s.levies.length) { r('Sales tax', money(s.salesTax)); s.levies.forEach(function (v) { r(v.name + ', ' + +(v.ppm / 10000).toFixed(4) + '%', money(v.cents)); }); } else r('Tax', money(s.tax)); r('Total', money(s.total), true);
  s.returns.forEach(function (b) { b.lines.forEach(function (y) { const z = c.lines.find(function (w) { return w.line === y.line; }); r('Brought back: ' + y.n + ' ' + (z ? z.name : ''), ''); }); r('  less, with its tax', money(-b.goods - b.tax)); });
  c.pays.forEach(function (p) { r((p.how === 'cash' ? 'Cash' : p.how === 'reader' ? x.card(p.pay) : p.how === 'gift' ? x.gift(p.pay) : 'Card') + (p.practice ? ', NO REAL MONEY' : ''), money(p.cents)); if (p.tip) r('  and a tip', money(p.tip)); }); c.refunds.forEach(function (y) { r('Given back', money(-y.cents - y.tip)); }); if (s.over) r('Owed back to you', money(s.over), true); else if (s.paid || !s.due) r('Left to pay', money(s.due), true);
  if (s.due && s.grat) l.push(['hr'], ['mid', 'The gratuity is in the total.']); else if (C.tipOn(c, s.due) && (set.tipPresets || []).length) { l.push(['hr'], ['mid', 'If you want to leave a tip']); set.tipPresets.slice(0, 4).forEach(function (t) { r(t + '%', money(Math.round(C.tipOn(c, s.due) * t / 100))); }); } l.push(['mid', 'Thank you']); return l;
}
/* @facts @print @receipt @card — the slip to sign after a card was held: a line for the tip and one for the total. guest: the copy that goes with the guest */
function slip(c, p, guest, x) {
  const blank = '$ __________', l = [['h', x.set.bizName || 'Restaurant'], ['mid', label(c)], ['mid', new Date(p.at).toLocaleDateString('en-US') + ' ' + x.hour(p.at) + ', ' + x.name(p.by)], ['mid', x.card(p.pay)]]; if (p.practice) l.push(['mid', 'PRACTICE: NO REAL MONEY', true]); l.push(['hr'], ['r', 'Amount', money(p.cents), true], ['p', ''], ['r', c.sums.grat ? 'More tip' : 'Tip', blank, true], ['p', ''], ['r', 'Total', blank, true]);
  if (c.sums.grat) l.push(['p', ''], ['mid', 'A gratuity of ' + c.sums.gratPpm / 10000 + '% is in the amount.']); else if (C.tipOn(c, p.cents, p.seat)) (x.set.tipPresets || []).slice(0, 4).forEach(function (t, i) { if (!i) l.push(['p', '']); l.push(['mid', t + '% is ' + money(Math.round(C.tipOn(c, p.cents, p.seat) * t / 100))]); }); if (!guest) l.push(['p', ''], ['p', ''], ['p', 'X ____________________________']); l.push(['mid', guest ? 'Your copy. Thank you' : 'Sign this one and leave it here']); return l;
}
/* @facts @print @card — a gift card on paper, to hand out: its number in fours and as a square code, and what is on it */
function gift(number, cents, x) { return [['h', x.set.bizName || 'Gift card'], ['mid', 'GIFT CARD', true], ['p', ''], ['mid', money(cents), true], ['p', ''], ['mid', number], ['qr', number.replace(/ /g, '')], ['mid', 'Bring this with you. Whoever has the number can spend it, so keep it like cash.'], ['mid', 'It has no end date and no fees. ' + new Date(x.now).toLocaleDateString('en-US')]]; }
/* @facts @print — a page that only shows that a printer works */
function test(name, x) { return [['h', 'Test'], ['mid', x.set.bizName || ''], ['mid', name || ''], ['mid', x.hour(x.now)], ['r', 'Left', 'right'], ['dish', '1 Big'], ['mid', 'This printer works.']]; }
module.exports = { giftWords: giftWords, gratuity: gratuity, title: title, label: label, money: money, hour: hour, ticket: ticket, due: due, bill: bill, slip: slip, gift: gift, test: test, DAY: DAY };
