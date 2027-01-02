/* @facts @module @order @money — A RESTAURANT'S CHECKS: every table, counter and to-go order, what the kitchen has to make, and what was paid, as facts every
   register and kitchen screen shares. This repo's own file. Two people may work on one check at once, on two screens, and both keep what they did.

     check.open     a check begins: dine-in, counter, to-go, drive-thru, phone or delivery. The sales tax rate is copied onto it, so a later rate never changes it.
     check.set      its table, name, guests, server or kind changes, field by field. `gone` puts away a check nothing was ever sold on.
     check.item     one line: the item, its price and choices AS THEY WERE when rung, for which seat, for which kitchen station. `instead`: it takes the place of a line
                    the kitchen does not have yet, in one step.
     check.drop     a line taken off again before the kitchen had it. Anybody may.
     check.return   things of a sale brought back to a store: the sale stays what it was on its day, and what they came to is owed back
     check.send     lines go to the kitchen
     check.bump     the kitchen made them.      check.recall   it was bumped by mistake
     check.void     a line taken off AFTER the kitchen had it. A manager's, with a reason and a PIN the hub checked. The kitchen is told.
     check.comp     a line given away (`off: true` takes that back). A manager's, the same way.
     check.deal     a discount on the whole check: a part of it, or so many cents (`off: true` takes it back). A manager's, the same way. The latest one stands.
     check.party    the gratuity of a large party, as a manager wants it on this check: a part of the food, or none (`off: true`: as the rule says again). The rule itself (from so many
                    guests, so much) is copied onto the check when it is opened, like the tax rate. The first payment says what the guest was shown (`party`), and from then on that stays.
     check.hold     lines the kitchen should not have yet: the next course (`off: true`: it may)
     check.move     lines go to another check, with all that is known of them: whether the kitchen has them, a note, an allergy, that they were given away. Never off a check that
                    somebody paid on. What a screen that has not heard of it yet says of such a line counts where the line is now. `seats` is added to their seats.
     check.pay      money that came in: cash, a card on the shop's own machine, or a card on a reader the hub talks to (only the hub writes that one: facts/cards/desk.js). NEVER refused for being too much: it is in the drawer already.
     check.tip      the tip written on the paper slip afterwards
     check.refund   money given back, out of one payment, never more than it brought. What is given back is no longer paid. `forgive`: that many cents of it are not
                    asked for again either (cold food, eaten and forgiven).

   Nothing is changed or deleted. All money is whole cents, and every screen works out the same totals from the same facts (sums, below). */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');
const hlc = require('../core/hlc');
const { text, isId, isCents, only } = require('./menu'), { levies } = require('./asks'), { partyWhy, partyPart } = require('./settings');

const AGG = 'checks', KINDS = ['dinein', 'counter', 'togo', 'drive', 'phone', 'delivery'], HOWS = ['cash', 'machine', 'reader', 'gift'];
/* @facts @validate — a list of ids: 1 to 200, none twice */
function ids(v) { return Array.isArray(v) && v.length > 0 && v.length <= 200 && v.every(isId) && new Set(v).size === v.length; }
/* what may be said about a check itself */
const FIELDS = {
  kind: function (v) { return KINDS.indexOf(v) >= 0 ? null : 'kind is one of ' + KINDS.join(', '); },
  table: function (v) { return text(v, 20, true) ? null : 'the table is a short name'; },
  name: function (v) { return text(v, 80, true) ? null : 'the name is up to 80 characters'; },
  guests: function (v) { return Number.isInteger(v) && v >= 0 && v <= 500 ? null : 'guests is a whole number'; },
  server: function (v) { return isId(v) ? null : 'server names a person'; },
  gone: function (v) { return typeof v === 'boolean' ? null : 'gone is yes or no'; }
};
/* @facts @validate @order — the parts of a check in s, each well formed, none unknown */
function parts(s) { for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is not part of a check'; const why = FIELDS[k](s[k]); if (why) return why; } return null; }
/* @facts @validate @order @tax — a new check: its number, the tax rate in millionths (82500 is 8.25%), who opened it, and the shop's rule for large parties. party.with: how many they were at the table
   this check was taken off; party.ppm: what a manager had made it there */
function vOpen(p) {
  if (!text(p.no, 12)) return 'no is the number people call out'; if (!Number.isInteger(p.taxPpm) || p.taxPpm < 0 || p.taxPpm > 1000000) return 'taxPpm is the tax rate in millionths';
  if (!p.set || typeof p.set !== 'object' || Array.isArray(p.set) || !p.set.kind) return 'set says what kind of check it is';
  if (p.party !== undefined) { const why = partyWhy(p.party, ['with', 'ppm']), w = p.party && p.party.with; if (why) return why; if (!p.party.steps.length) return 'a rule for large parties has steps'; if (w !== undefined && !(Number.isInteger(w) && w >= 0 && w <= 500)) return 'with is a whole number of guests'; if (p.party.ppm !== undefined && !partyPart(p.party.ppm)) return 'ppm is a gratuity in millionths'; }
  return parts(p.set) || only(p, ['id', 'by', 'no', 'taxPpm', 'set', 'party']);
}
/* @facts @validate @order — a change to a check */
function vSet(p) { return !p.set || typeof p.set !== 'object' || Array.isArray(p.set) || !Object.keys(p.set).length ? 'set lists what changed' : parts(p.set) || only(p, ['id', 'by', 'set']); }
/* @facts @validate @order @money — one line as it was rung */
function vItem(p) {
  if (!isId(p.line)) return 'line names the line'; if (!isId(p.item)) return 'item names what was sold'; if (!text(p.name, 80)) return 'name is what it is called';
  if (!isCents(p.cents)) return 'the price is whole cents'; if (!Number.isInteger(p.qty) || p.qty < 1 || p.qty > 999) return 'qty is a whole number from 1';
  if (p.mods != null && !(Array.isArray(p.mods) && p.mods.length <= 60 && p.mods.every(function (m) { return m && typeof m === 'object' && text(m.name, 60) && isCents(m.cents) && !only(m, ['name', 'cents']); }))) return 'mods are names with whole cents';
  if (p.seat != null && !(Number.isInteger(p.seat) && p.seat >= 1 && p.seat <= 100)) return 'seat is a number from 1';
  if (p.station != null && !text(p.station, 40, true)) return 'station is a short name'; if (p.note != null && !text(p.note, 420, true)) return 'the note is up to 420 characters';
  if (p.instead != null && (!isId(p.instead) || p.instead === p.line)) return 'instead names the line it replaces'; if (p.allergy != null && typeof p.allergy !== 'boolean') return 'allergy is yes or no'; if (p.taxed != null && typeof p.taxed !== 'boolean') return 'taxed is yes or no'; if (p.levies !== undefined) { const why = levies(p.levies); if (why) return why; }
  if (p.gift !== undefined && (p.gift !== true || p.qty !== 1 || p.taxed !== false || p.cents < 100 || p.cents > 200000 || p.levies || p.station || (p.mods && p.mods.length))) return 'a gift card is one, from $1 to $2,000, with no tax and nothing on it';
  return only(p, ['id', 'by', 'line', 'item', 'name', 'cents', 'qty', 'mods', 'seat', 'station', 'note', 'allergy', 'taxed', 'levies', 'gift', 'instead']);
}
/* @facts @validate @order @identity — somebody looked at an ID: for what age. Nothing of what stood on it */
function vAge(p) { return !Number.isInteger(p.age) || p.age < 1 || p.age > 99 ? 'age is how old they must be' : only(p, ['id', 'by', 'age']); }
/* @facts @validate @order — a fact about one line, and nothing more */
function vLine(p) { return isId(p.line) ? only(p, ['id', 'by', 'line']) : 'line names the line'; }
/* @facts @validate @order — a fact about several lines at once */
function vLines(p) { return ids(p.lines) ? only(p, ['id', 'by', 'lines']) : 'lines names up to 200 lines, each once'; }
/* @facts @validate @order — a line taken off or given away: always with a reason */
function vWhy(p) { if (!isId(p.line)) return 'line names the line'; if (!text(p.reason, 200)) return 'say why'; if (p.off != null && p.off !== true) return 'off is true, or left out'; return only(p, ['id', 'line', 'reason', 'off']); }
/* @facts @validate @order @money — a discount on the check: a part in millionths, or whole cents, never both */
function vDeal(p) { if (p.off === true) return only(p, ['id', 'off']); if (p.off != null) return 'off is true, or left out'; const part = p.ppm != null, cents = p.cents != null; if (part === cents) return 'a discount is a part of the check, or whole cents'; if (part ? !(Number.isInteger(p.ppm) && p.ppm > 0 && p.ppm <= 1000000) : !(isCents(p.cents) && p.cents)) return part ? 'the part is in millionths, up to all of it' : 'the discount is whole cents'; return text(p.reason, 200) ? only(p, ['id', 'ppm', 'cents', 'reason']) : 'say why'; }
/* @facts @validate @order @money — a large party's gratuity as a manager wants it: a part of the food in millionths, 0 for none, and why; or off: as the rule says */
function vParty(p) { if (p.off === true) return only(p, ['id', 'off']); if (p.off != null) return 'off is true, or left out'; return !partyPart(p.ppm) ? 'the gratuity is in millionths, up to half of the food' : text(p.reason, 200) ? only(p, ['id', 'ppm', 'reason']) : 'say why'; }
/* @facts @validate @order — lines that wait, or not any more */
function vHold(p) { return !ids(p.lines) ? 'lines names up to 200 lines, each once' : p.off != null && p.off !== true ? 'off is true, or left out' : only(p, ['id', 'by', 'lines', 'off']); }
/* @facts @validate @order — lines that go to another check */
function vMove(p) { return !ids(p.lines) ? 'lines names up to 200 lines, each once' : !isId(p.to) || p.to === p.id ? 'to names another check' : p.seats != null && !(Number.isInteger(p.seats) && p.seats >= 0 && p.seats <= 100) ? 'seats is a whole number' : p.guests != null && !(Number.isInteger(p.guests) && p.guests >= 0 && p.guests <= 500) ? 'guests is a whole number' : only(p, ['id', 'by', 'to', 'lines', 'seats', 'guests']); }
/* @facts @validate @money — money that came in: for the check, the tip beside it, and what was handed over in cash */
function vPay(p) {
  if (!isId(p.pay)) return 'pay names the payment'; if (HOWS.indexOf(p.how) < 0) return 'how is one of ' + HOWS.join(', ');
  if (!isCents(p.cents) || !isCents(p.tip) || p.cents + p.tip < 1) return 'cents and tip are whole cents, and not both nothing';
  if (p.seat != null && !(Number.isInteger(p.seat) && p.seat >= 1 && p.seat <= 100)) return 'seat is a number from 1';
  if (p.given != null && (p.how !== 'cash' || !isCents(p.given) || p.given < p.cents + p.tip)) return 'given is the cash handed over: at least what was paid';
  if (p.practice != null && (p.practice !== true || (p.how !== 'reader' && p.how !== 'gift'))) return 'practice is said of a practice reader only, or of a gift card that was bought with it'; if (p.hold != null && (p.hold !== true || p.how !== 'reader')) return 'hold is said of a card on a reader only'; if (p.party !== undefined && !partyPart(p.party)) return 'party is the gratuity the guest was shown';
  return only(p, ['id', 'by', 'pay', 'how', 'cents', 'tip', 'seat', 'given', 'practice', 'hold', 'party']);
}
/* @facts @validate — the tip on one payment, as it stands now */
function vTip(p) { return !isId(p.pay) ? 'pay names the payment' : !isCents(p.tip) ? 'the tip is whole cents' : only(p, ['id', 'by', 'pay', 'tip']); }
/* @facts @validate @card — the hub is about to take a card that was only held: from here on its tip is final. off: it was not taken after all */
function vTake(p) { return !isId(p.pay) ? 'pay names the payment' : p.off != null && p.off !== true ? 'off is true, or left out' : only(p, ['id', 'pay', 'off']); }
/* @facts @validate @refund — money given back out of one payment */
function vRefund(p) {
  if (!isId(p.pay)) return 'pay names the payment'; if (!isId(p.refund)) return 'refund names the refund'; if (!isCents(p.cents) || !isCents(p.tip) || p.cents + p.tip < 1) return 'cents and tip are whole cents, and not both nothing';
  if (p.forgive != null && !(isCents(p.forgive) && p.forgive <= p.cents)) return 'forgive is whole cents, no more than is given back'; if (p.had != null && !isCents(p.had)) return 'had is whole cents'; return text(p.reason, 200) ? only(p, ['id', 'pay', 'refund', 'cents', 'tip', 'reason', 'forgive', 'had']) : 'say why';
}
/* @facts @validate @refund @inventory — things of a sale that are brought back: which lines, how many of each, and whether they can be sold again. had: how many had come back before, as whoever writes it saw it */
function vReturn(p) { if (!isId(p.ret)) return 'ret names the return'; if (!Array.isArray(p.lines) || !p.lines.length || p.lines.length > 200) return 'lines says what came back'; const at = new Set(); for (const l of p.lines) { if (!l || typeof l !== 'object' || !isId(l.line) || at.has(l.line)) return 'each line is named once'; at.add(l.line); if (!Number.isInteger(l.n) || l.n < 1 || l.n > 999) return 'n is how many came back'; if (typeof l.shelf !== 'boolean') return 'shelf is yes or no: whether it can be sold again'; const no = only(l, ['line', 'n', 'shelf']); if (no) return no; } if (!Number.isInteger(p.had) || p.had < 0) return 'had is how many came back before'; return text(p.reason, 200) ? only(p, ['id', 'ret', 'lines', 'reason', 'had']) : 'say why'; }
/* @facts @validate @order — every fact names its check, and one written by a person at a screen names them too */
function on(shape, byWhom) { return function (p) { return !isId(p.id) ? 'id names the check' : byWhom && !isId(p.by) ? 'by names who did it' : shape(p); }; }

/* ---------- what the hub itself looks up before it takes a fact: which lines the kitchen has, and what each payment brought ---------- */
const seen = new WeakMap(), fresh = function () { return { lines: new Map(), pays: new Map(), backs: new Set(), moved: new Map(), rets: new Set() }; }, NONE = fresh();
/* @facts @order — the check a line is on now: a line that went to another check, and maybe on to a third. get(id) gives a check, or nothing */
function where(get, id, line) { let c = get(id); for (let n = 0; c && c.moved.has(line) && n < 50; n++) c = get(c.moved.get(line)); return c; }
/* @facts @hub @order — one admitted fact into the hub's own short list, kept check by check. get(id) gives a check, or nothing; put(id) one that may be written to */
function note(get, put, e) {
  const p = e.payload, c = put(p.id), at = function (l) { const k = where(put, p.id, l); return k && k.lines.get(l); }, y = c.pays.get(p.pay);
  if (e.type === 'check.item') { if (!c.lines.has(p.line) && !c.moved.has(p.line)) c.lines.set(p.line, { sent: false, off: false, went: null, qty: p.qty, back: 0, gift: p.gift === true, cents: p.cents }); const o = c.lines.get(p.instead); if (o) o.off = true; }
  else if (e.type === 'check.drop' || e.type === 'check.void') { const x = at(p.line); if (x) x.off = true; }
  else if (e.type === 'check.send') p.lines.forEach(function (l) { const x = at(l); if (x) x.sent = true; });
  else if (e.type === 'check.move') p.lines.forEach(function (l) { const t = put(p.to), x = c.lines.get(l); if (!x || x.off || t.lines.has(l)) return; c.lines.delete(l); c.moved.set(l, p.to); t.moved.delete(l); t.lines.set(l, x); x.went = e.hlc; });
  else if (e.type === 'check.pay') { if (!y) c.pays.set(p.pay, { how: p.how, cents: p.cents, tip: p.tip, tipAt: null, by: p.by, backCents: 0, backTip: 0, hold: !!p.hold, taken: false }); }
  else if (e.type === 'check.take') { if (y) y.taken = !p.off; }
  else if (e.type === 'check.tip') { if (y && (!y.tipAt || hlc.compareEvents(y.tipAt, e) < 0)) { y.tip = p.tip; y.tipAt = e; } }
  else if (e.type === 'check.refund') { if (y) { y.backCents += p.cents; y.backTip += p.tip; } c.backs.add(p.refund); }
  else if (e.type === 'check.return') { if (c.rets.has(p.ret)) return; c.rets.add(p.ret); p.lines.forEach(function (l) { const x = c.lines.get(l.line); if (x) x.back += l.n; }); }
}
const stage = new WeakMap();
/* @facts @hub @order — what the hub knows of one check, with this send's earlier facts on top. The list of all facts is read once, then only what is new */
function book(held, id) { return bookOf(held)(id) || NONE; }
/* @facts @hub @order — the same for any check: a function of its id, or nothing when the hub knows no such check */
function bookOf(held) {
  let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, at: new Map() });
  for (; b.n < held.master.length; b.n++) { const e = held.master[b.n]; if (e.type.indexOf('check.') === 0) note(null, function (id) { let c = b.at.get(id); if (!c) b.at.set(id, c = fresh()); return c; }, e); }
  const mine = held.staged.filter(function (e) { return e.type.indexOf('check.') === 0; }), base = function (id) { return b.at.get(id); }; if (!mine.length) return base; let k = stage.get(held.staged); if (k && k.b === b && k.n > held.staged.length) k = null;
  const copy = function (m) { return new Map(Array.from(m, function (kv) { return [kv[0], Object.assign({}, kv[1])]; })); }; if (!k || k.b !== b || k.at !== b.n) stage.set(held.staged, k = { b: b, at: b.n, n: 0, top: new Map() }); const top = k.top;
  const put = function (id) { let c = top.get(id); if (!c) { const h = b.at.get(id) || NONE; top.set(id, c = { lines: copy(h.lines), pays: copy(h.pays), backs: new Set(h.backs), moved: new Map(h.moved), rets: new Set(h.rets) }); } return c; };
  for (; k.n < held.staged.length; k.n++) if (held.staged[k.n].type.indexOf('check.') === 0) note(null, put, held.staged[k.n]); return function (id) { return top.get(id) || base(id); };
}
/* @facts @hub @money — whether the hub has a payment under that number on a check */
function hasPay(held, id, pay) { return book(held, id).pays.has(pay); }
/* @money @refund — how much of a check can be left unpaid for good when money goes back: food and its tax, and no gift card */
function leaves(c) { return Math.max(0, c.sums.total - c.sums.gifts - c.sums.forgiven); }
/* @facts @hub @refund @card — why so much cannot go back to the guest: it would leave less than what is on the gift cards of this check that somebody has in their hand, or a gift card would be given away. null when it can */
function onCard(held, id, cents, forgive) {
  const c = book(held, id), G = require('./gifts'); let some = false, need = 0, left = -cents; c.lines.forEach(function (x, l) { if (x.gift && !x.off) { some = true; if (G.handed(held, l)) need += x.cents; } }); if (!some) return null;
  if (need && cents) { c.pays.forEach(function (y) { left += y.cents - y.backCents; }); if (left - require('./cards').goingBack(held, id) < need) return 'that is the money for a gift card that was handed out. Tap the gift card on the check and undo its sale first'; }
  return forgive && forgive > leaves(G.checkOf(held, id)) ? 'a gift card is not given away. Take it off the check first, and then give its money back' : null;
}
/* what each fact may not do, though its shape is right: null, or why not */
const RULES = {
  move: function (p, who, staff, e, held) { const get = bookOf(held), c = get(p.id), t = get(p.to); return !c || !t ? 'there is no such check' : c.pays.size ? 'somebody paid on that check already: take the rest of the money there' : require('./cards').charging(held, p.id) ? 'a card is being charged for that check at this moment. Wait until that is over' : p.lines.some(function (l) { const x = c.lines.get(l); return !x || x.off || (x.went && hlc.compare(e.hlc, x.went) < 0); }) ? 'somebody took one of those off, or moved it, already' : p.lines.some(function (l) { return t.lines.has(l); }) ? 'one of those is there already' : p.lines.some(function (l) { return c.lines.get(l).gift; }) && Array.from(t.pays.values()).some(function (y) { return y.how === 'gift' && y.backCents < y.cents; }) ? 'a gift card does not pay for a gift card' : null; },
  party: function (p, who, staff, e, held) { return require('./cards').charging(held, p.id) ? 'a card is being charged for that check at this moment. Wait until that is over' : null; },
  item: function (p, who, staff, e, held) { const c = book(held, p.id), l = c.lines, x = l.get(p.instead); return p.gift && Array.from(c.pays.values()).some(function (y) { return y.how === 'gift' && y.backCents < y.cents; }) ? 'a gift card does not pay for a gift card' : l.has(p.line) || c.moved.has(p.line) ? 'that line is on the check already' : p.instead == null ? null : !x ? 'the line it replaces is not on the check' : x.gift ? 'take the gift card off, and ring the other thing by itself' : x.sent ? 'the kitchen has that already: a manager takes it off' : x.off ? 'somebody took that line off already' : null; },
  drop: function (p, who, staff, e, held) { const c = where(bookOf(held), p.id, p.line), x = c && c.lines.get(p.line); return x && x.sent ? 'the kitchen has that already: a manager takes it off' : x && x.gift ? RULES.void(p, who, staff, e, held) : null; },
  /* @order @permission @money — a gift card somebody has in their hand stays on its check until what it put on the card is off again (facts/modules/gifts.js). One is never given away here */
  void: function (p, who, staff, e, held) { const c = where(bookOf(held), p.id, p.line), x = c && c.lines.get(p.line); return x && x.gift && require('./gifts').handed(held, p.line) ? 'that gift card was handed out: take what is on it off first' : null; },
  comp: function (p, who, staff, e, held) { const c = where(bookOf(held), p.id, p.line), x = c && c.lines.get(p.line); return x && x.gift && !p.off ? 'a gift card is not given away on a check: a manager puts something on one under Office, Gift cards' : null; },
  pay: function (p, who, staff, e, held) { return book(held, p.id).pays.has(p.pay) ? 'that payment is written down already' : p.how === 'reader' ? 'only the hub knows what a card reader said' : p.how === 'gift' ? require('./gifts').payNo(held, p) : null; },
  tip: function (p, who, staff, e, held) { const x = book(held, p.id).pays.get(p.pay); return !x ? 'there is no such payment' : x.how === 'gift' ? 'that tip came off the gift card: it cannot be changed here' : x.how === 'reader' && !x.hold ? 'that tip was charged with the card: it cannot be changed here' : x.taken ? 'that card was taken already, so its tip is final' : x.hold && x.backCents >= x.cents ? 'that payment was given back' : p.tip < x.backTip ? 'part of that tip was given back already' : x.by === String(who.id) || staff.isOwner(who) || staff.can(who, 'adjust') ? null : 'only the person who took that payment, or a manager, changes its tip'; },
  refund: function (p, who, staff, e, held) { const b = book(held, p.id), x = b.pays.get(p.pay); return !x ? 'there is no such payment' : x.how === 'reader' ? 'that goes back to the card, through the reader\'s own company' : b.backs.has(p.refund) ? 'that refund is written down already' : p.had != null && p.had !== x.backCents + x.backTip ? 'somebody gave money back on that payment a moment ago. Look at it again' : x.backCents + p.cents > x.cents || x.backTip + p.tip > x.tip ? 'that is more than is left of that payment' : !held.again && onCard(held, p.id, p.cents, p.forgive) || (x.how === 'gift' ? require('./gifts').backNo(held, p) : null); },
  /* @refund @validate — what a person brings back must have been sold on this sale, and not have come back already */
  back: function (p, who, staff, e, held) { const b = book(held, p.id); let had = 0; b.lines.forEach(function (x) { had += x.back; }); if (b.rets.has(p.ret)) return 'that is written down already'; if (require('./cards').charging(held, p.id)) return 'a card is being charged for that check at this moment. Wait until that is over';
    for (const l of p.lines) { const x = b.lines.get(l.line); if (!x || x.off) return 'that is not on this sale'; if (!x.sent) return 'that was never sold: take it off instead'; if (x.gift) return 'a gift card is not brought back like goods: a manager undoes its sale'; } return p.had !== had ? 'somebody wrote down a return on this sale a moment ago. Look at it again' : p.lines.some(function (l) { const x = b.lines.get(l.line); return x.back + l.n > x.qty; }) ? 'that is more than was sold' : null; }
};

/* @facts @fold @order — a check nothing is known of yet */
function blank(id) { return { id: id, no: '', taxPpm: 0, kind: 'counter', table: '', name: '', guests: 0, server: null, gone: false, openedAt: 0, openedBy: null, known: false, openedOn: '', lines: new Map(), pays: new Map(), refunds: new Map(), moved: new Map(), deal: null, party: null, with: 0, said: null, stays: null, came: [], most: 0, n: 0, returns: new Map(), out: null, aged: null }; }
/* what may change what came in of a gratuity: not a word to the kitchen, nor a tip */
const MONEY = new Set(['check.open', 'check.item', 'check.drop', 'check.void', 'check.comp', 'check.deal', 'check.party', 'check.set', 'check.move', 'check.pay', 'check.refund', 'check.return']);
/* @fact @fold @money @payroll — after a fact: what came in of the gratuity so far, by who served the table when the payment came in, and practice apart. Each payment holds as much of it as of the money it still
   holds; what was paid on top of the most it ever came to holds none. Where that is not what is written down, the difference is, at that moment, so nothing that was there before changes */
function came(c, e) {
  if (!c.party || !c.pays.size) return; const pays = Array.from(c.pays.values()), refunds = Array.from(c.refunds.values()), s = sums(Object.assign({}, c, { lines: Array.from(c.lines.values()), pays: pays, refunds: refunds })), now = s.grat ? Math.round(s.grat * Math.min(s.total, Math.max(0, s.paid)) / s.total) : 0, by = new Map();
  const add = function (who, practice, cents) { const k = (practice ? 'p ' : 'r ') + who; if (!by.has(k)) by.set(k, { who: who, practice: practice, cents: 0 }); by.get(k).cents += cents; };
  let room = c.most = Math.max(c.most, s.total); allot(now, pays.map(function (y) { const n = Math.min(room, Math.max(0, refunds.reduce(function (t, r) { return r.pay === y.pay ? t - r.cents : t; }, y.cents))); room -= n; return n; })).forEach(function (n, i) { add(pays[i].server, pays[i].practice, n); }); c.came.forEach(function (x) { add(x.who, x.practice, -x.cents); }); by.forEach(function (x) { if (x.cents) c.came.push({ who: x.who, cents: x.cents, at: e.at, practice: x.practice }); });
}
const INC = {
  init: function () { return { checks: new Map() }; },
  /* @fact @fold @order @money — one fact onto its check. The first line, payment or refund under an id stands */
  step: function (s, e) {
    const p = e.payload, who = e.actor == null ? null : String(e.actor); let c = s.checks.get(p.id); if (!c) s.checks.set(p.id, c = blank(p.id)); c.out = null; c.n++;
    const all = new Set([c]), on = function (l) { const k = where(function (id) { return s.checks.get(id); }, p.id, l), y = k && k.lines.get(l); if (y) { k.out = null; all.add(k); } return y; }, x = p.line != null ? (e.type === 'check.item' ? c.lines.get(p.line) : on(p.line)) : null, each = function (fn) { p.lines.forEach(function (l) { const y = on(l); if (y) fn(y); }); };
    if (e.type === 'check.open') { if (c.known) return; c.known = true; c.no = p.no; c.taxPpm = p.taxPpm; c.openedAt = e.at; c.openedBy = p.by; c.openedOn = String(e.station); c.server = p.by; c.party = p.party || null; c.with = (p.party && p.party.with) || 0; Object.assign(c, p.set); }
    else if (e.type === 'check.set') { const own = c.guests, off = c.party && c.party.with != null && p.set.guests != null; Object.assign(c, p.set); if (off) { c.with = p.set.guests; if (!own) c.guests = 0; } }
    else if (e.type === 'check.item') { if (!x && c.moved.has(p.line)) return; if (!x) c.lines.set(p.line, { line: p.line, item: p.item, name: p.name, cents: p.cents, qty: p.qty, mods: (p.mods || []).map(function (m) { return { name: m.name, cents: m.cents }; }), seat: p.seat || null, station: p.station || '', note: p.note || '', allergy: !!p.allergy, taxed: p.taxed !== false, levies: p.levies ? p.levies.map(function (v) { return { name: v.name, ppm: v.ppm }; }) : [], gift: p.gift === true, by: p.by, at: e.at, n: c.n, sentAt: 0, sent: null, madeAt: 0, off: null, comp: null, held: false }); const o = c.lines.get(p.instead); if (o && !x) c.lines.get(p.line).held = o.held; if (o && !o.off) o.off = { by: who, at: e.at, reason: '' }; }
    else if (e.type === 'check.deal') c.deal = p.off ? null : { ppm: p.ppm || 0, cents: p.cents || 0, reason: p.reason, by: who, at: e.at };
    else if (e.type === 'check.party') c.said = p.off ? null : { ppm: p.ppm, reason: p.reason, by: who, at: e.at };
    else if (e.type === 'check.age') { if (!c.aged || c.aged.age < p.age) c.aged = { by: who, at: e.at, age: p.age }; }
    else if (e.type === 'check.hold') each(function (y) { y.held = !p.off; });
    else if (e.type === 'check.move') { let t = s.checks.get(p.to); if (!t) s.checks.set(p.to, t = blank(p.to)); t.out = null; t.n++; all.add(t); p.lines.forEach(function (l) { const y = c.lines.get(l); if (!y || y.off || t.lines.has(l)) return; c.lines.delete(l); c.moved.set(l, p.to); t.moved.delete(l); y.n = t.n; if (y.seat && p.seats) y.seat = Math.min(100, y.seat + p.seats); t.lines.set(l, y); }); if (p.guests) t.guests = Math.min(500, t.guests + p.guests); }
    else if (e.type === 'check.send') each(function (y) { if (!y.sentAt && !y.off) { y.sentAt = e.at; y.heardAt = e.hubAt || e.at; y.sent = e.id; } });
    else if (e.type === 'check.bump') each(function (y) { y.madeAt = e.at; });
    else if (e.type === 'check.recall') each(function (y) { y.madeAt = 0; });
    else if (e.type === 'check.drop') { if (x && !x.off) x.off = { by: who, at: e.at, reason: '' }; }
    else if (e.type === 'check.void') { if (x && !x.off) x.off = { by: who, at: e.at, reason: p.reason }; }
    else if (e.type === 'check.comp') { if (x) x.comp = p.off ? null : { by: who, at: e.at, reason: p.reason }; }
    else if (e.type === 'check.pay') { if (!c.pays.size) c.stays = p.party == null ? byRule(c) : p.party; if (!c.pays.has(p.pay)) c.pays.set(p.pay, { pay: p.pay, how: p.how, cents: p.cents, tip: p.tip, seat: p.seat || null, given: p.given == null ? null : p.given, practice: !!p.practice, hold: !!p.hold, server: c.server || c.openedBy || p.by, taken: false, tipped: false, by: p.by, at: e.at, on: e.station, h: e.hlc, tips: [{ cents: p.tip, on: e.station, h: e.hlc, at: e.at, by: p.by }] }); }
    else if (e.type === 'check.tip') { const y = c.pays.get(p.pay); if (y) { if (p.tip !== y.tip) y.tips.push({ cents: p.tip - y.tip, on: e.station, h: e.hlc, at: e.at, by: who }); y.tip = p.tip; y.tipped = true; } }
    else if (e.type === 'check.take') { const y = c.pays.get(p.pay); if (y) y.taken = !p.off; }
    else if (e.type === 'check.refund') { if (!c.refunds.has(p.refund)) c.refunds.set(p.refund, { refund: p.refund, pay: p.pay, cents: p.cents, tip: p.tip, reason: p.reason, forgive: p.forgive || 0, by: who, at: e.at, on: e.station, h: e.hlc, n: c.n }); }
    else if (e.type === 'check.return') { if (!c.returns.has(p.ret)) { c.returns.set(p.ret, { ret: p.ret, lines: p.lines.map(function (l) { return { line: l.line, n: l.n, shelf: l.shelf }; }), reason: p.reason, by: who, at: e.at, hubAt: e.hubAt || 0 }); p.lines.forEach(function (l) { const y = c.lines.get(l.line); if (y) c.lines.set(l.line, Object.assign({}, y, { back: (y.back || 0) + l.n })); }); } }
    if (MONEY.has(e.type)) all.forEach(function (k) { came(k, e); });
  },
  /* @facts @fold @order — checks (every one, with its sums), byId, and open (still being worked on). A check nothing happened to is not worked out again */
  view: function (s) {
    const checks = Array.from(s.checks.values()).map(function (c) { if (c.out) return c.out; const lines = Array.from(c.lines.values()), pays = Array.from(c.pays.values()), refunds = Array.from(c.refunds.values()), o = Object.assign({}, c, { lines: lines, pays: pays, refunds: refunds, returns: Array.from(c.returns.values()) }); o.sums = sums(o); o.rung = lines.reduce(function (n, x) { return Math.max(n, x.at); }, o.returns.reduce(function (n, r) { return Math.max(n, r.at); }, 0)); o.cooking = lines.some(function (x) { return x.sentAt && !x.madeAt && x.station; }); return (c.out = o); });
    return { checks: checks, byId: new Map(checks.map(function (c) { return [c.id, c]; })), open: checks.filter(function (c) { return c.sums.state === 'open'; }) };
  }
};
/* @facts @fold @order — the restaurant's checks over a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

/* @money @order — one line's money in whole cents: its price with its choices, times how many */
function lineCents(x) { return (x.cents + x.mods.reduce(function (n, m) { return n + m.cents; }, 0)) * x.qty; }
/* @money @tax — the tax on an amount at a rate in millionths, rounded once, half a cent up */
function taxOn(cents, ppm) { return Math.floor((cents * ppm + 500000) / 1000000); }
/* @money @tax — the taxes of their own on some of these lines, each rounded once: [{name, ppm, on, cents}] by name. They are on what value(line) says, never on each other. A line keeps them as they were when it was rung */
function levied(lines, value) {
  const m = new Map(); lines.forEach(function (x) { (x.levies || []).forEach(function (v) { const k = v.name + ' ' + v.ppm, y = m.get(k); if (y) y.on += value(x); else m.set(k, { name: v.name, ppm: v.ppm, on: value(x), cents: 0 }); }); }); if (!m.size) return [];
  const l = Array.from(m.values()); l.forEach(function (y) { y.cents = taxOn(y.on, y.ppm); }); return l.sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : a.ppm - b.ppm; });
}
/* @money @order — whether a line is something that is sold, and not a gift card */
const food = function (x) { return !x.gift; };
/* @money @order — what the lines that are paid for bring after the discount on the check: Map line → whole cents. The discount is shared out by price, so its cents add up and the tax is on what is
   really paid. A gift card is no food: it costs what goes on it, whatever the discount */
function nets(c) { const every = c.lines.filter(function (x) { return !x.off && !x.comp; }), sold = every.filter(food), full = sold.map(lineCents), all = full.reduce(function (n, x) { return n + x; }, 0), cut = !c.deal ? 0 : c.deal.ppm ? taxOn(all, c.deal.ppm) : Math.min(all, c.deal.cents), less = cut ? allot(cut, full) : null; const m = new Map(sold.map(function (x, i) { return [x.line, full[i] - (less ? less[i] : 0)]; })); if (every.length !== sold.length) every.forEach(function (x) { if (x.gift) m.set(x.line, lineCents(x)); }); return m; }
/* @money @tax @refund — what each return brought back, in whole cents: its part of what those lines came to after the discount, and of the tax. Each is what the sale comes to before it less what it comes to after it, so all of them
   together are never a cent more or less than the whole. A line taken off, or given away, brings nothing */
function returned(c) {
  if (!c.returns || !c.returns.length) return []; const net = nets(c), kept = new Map(), lines = c.lines.filter(function (x) { return net.has(x.line); }), here = function (x) { return Math.round(net.get(x.line) * (x.qty - (kept.get(x.line) || 0)) / x.qty); }, worth = function () { let goods = 0, taxed = 0; lines.forEach(function (x) { const n = here(x); goods += n; if (x.taxed) taxed += n; }); const more = levied(lines, here); return { goods: goods, taxed: taxed, levies: more, tax: more.reduce(function (n, v) { return n + v.cents; }, taxOn(taxed, c.taxPpm)) }; }; let was = worth();
  return c.returns.map(function (r) { r.lines.forEach(function (l) { const x = c.lines.find(function (y) { return y.line === l.line; }); if (x) kept.set(l.line, Math.min(x.qty, (kept.get(l.line) || 0) + l.n)); }); const now = worth(), o = Object.assign({}, r, { goods: was.goods - now.goods, taxed: was.taxed - now.taxed, tax: was.tax - now.tax, levies: was.levies.map(function (v, i) { return { name: v.name, ppm: v.ppm, on: v.on - now.levies[i].on, cents: v.cents - now.levies[i].cents }; }) }); was = now; return o; });
}
/* @money @order — how many they are at the table: the guests of this check. One that dishes were taken off to knows it as `with`, also when somebody puts it right there: its guests stay 0, so the day and a later join count nobody twice */
function partyOf(c) { return Math.max(c.guests || 0, c.with || 0); }
/* @money @order — what the shop's rule for large parties says of a check, in millionths of the food: only at a table. What a manager made it on the check it was taken off goes before */
function byRule(c) { return c.party && c.party.ppm != null ? c.party.ppm : c.party && c.kind === 'dinein' ? c.party.steps.reduce(function (n, x) { return partyOf(c) >= x.guests ? x.ppm : n; }, 0) : 0; }
/* @money @order — the gratuity on a check, in millionths of the food: what a manager said, what it was when the first money came in, or what the rule says now */
function partyPpm(c) { return !c.party ? 0 : c.said ? c.said.ppm : c.stays != null ? c.stays : byRule(c); }
/* @money @order — what a new check gets of the rule when dishes of this one go onto it: they are the same people, so how many they are comes along, and what a manager said. null when there is no rule */
function partyGoes(c) { if (!c.party) return null; const n = partyOf(c), ppm = c.said ? c.said.ppm : c.party.ppm; return Object.assign({ steps: c.party.steps, taxed: c.party.taxed, with: n }, ppm == null ? {} : { ppm: ppm }); }
/* @money @order — what goes with a payment: the gratuity the guest was shown, before what a manager said. Nothing where there is no rule */
function partyStamp(c) { return c.party ? { party: c.stays != null ? c.stays : byRule(c) } : {}; }
/* @money @payroll — what came in of the gratuity: [{who, cents, at, practice}], less than nothing when it went out again */
function partyIn(c) { return c.came; }
/* @money @order @tax — what a check comes to: goods (after the discount), gifts (gift cards bought with it: money for later, in no sum of food), dealt (the discount), grat (the gratuity of a large party, on the goods) and gratPpm (its part), tax (all of it: salesTax, and the levies some lines have), total, paid, due, over (owed back to the guest), tips, refunds, and its state:
   open, settled (paid or given away, everything sent), or gone (nothing was ever sold on it) */
function sums(c) {
  const live = c.lines.filter(function (x) { return !x.off; }), sold = live.filter(function (x) { return !x.comp; }), add = function (l, f) { return l.reduce(function (n, x) { return n + f(x); }, 0); }, net = nets(c), paidFor = function (x) { return net.get(x.line); }, dishes = sold.filter(food), full = add(dishes, lineCents);
  const more = levied(sold, paidFor), cents = function (v) { return v.cents; }, taxOf = function (l, all) { return add(levied(l, paidFor), cents) + taxOn(add(l.filter(function (x) { return x.taxed; }), paidFor) + (all && c.party && c.party.taxed ? gratOf(l) : 0), c.taxPpm); }, ppm = partyPpm(c), gratOf = function (l) { return taxOn(add(l.filter(food), paidFor), ppm); }, worth = function (l) { return add(l, paidFor) + gratOf(l) + taxOf(l, true); }, goods = add(dishes, paidFor), gifts = add(sold, paidFor) - goods, grat = gratOf(sold), tax = taxOf(sold, true), total = goods + gifts + grat + tax;
  /* what was forgiven was forgiven for the food of that moment, by the order of the facts, because two clocks may differ: never more than what is left of it on the check */
  const forgiven = c.refunds.filter(function (r) { return r.forgive; }).sort(function (a, b) { return a.n && b.n ? a.n - b.n : a.at - b.at; }).reduce(function (n, r) { return Math.min(n + r.forgive, worth(dishes.filter(function (x) { return x.n && r.n ? x.n < r.n : x.at <= r.at; }))); }, 0), returns = returned(c), brought = add(returns, function (r) { return r.goods + r.tax; }), owed = Math.max(0, total - forgiven - brought);
  const back = add(c.refunds, function (r) { return r.cents; }), paid = add(c.pays, function (p) { return p.cents; }) - back, due = Math.max(0, owed - paid), extra = Math.max(0, paid - owed);
  const gone = (c.gone || (c.moved && c.moved.size > 0)) && !live.length && !c.pays.length, done = live.length > 0 || c.pays.length > 0;
  return { returns: returns, brought: brought, goods: goods, gifts: gifts, grat: grat, gratPpm: ppm, gratTax: tax - taxOf(sold), dealt: full - goods, comped: add(live, lineCents) - add(sold, lineCents), tax: tax, salesTax: tax - add(more, cents), levies: more, total: total, paid: paid, due: due, over: extra, forgiven: forgiven, tip: add(c.pays, function (p) { return p.tip; }) - add(c.refunds, function (r) { return r.tip; }), refunded: back,
    unsent: live.filter(function (x) { return !x.gift && !x.sentAt; }).length, state: gone ? 'gone' : done && !due && !extra && live.every(function (x) { return x.sentAt || x.gift; }) ? 'settled' : 'open' };
}
/* @money — shares an amount out by weight in whole cents: always adds up to the amount, the odd cents to the largest remainders */
function allot(cents, weights) {
  const all = weights.reduce(function (n, w) { return n + w; }, 0); if (!all) return weights.map(function (w, i) { return i ? 0 : cents; });
  const big = BigInt(cents), sum = BigInt(all), out = weights.map(function (w) { return Number(big * BigInt(w) / sum); }), rest = weights.map(function (w, i) { return { i: i, r: Number(big * BigInt(w) % sum) }; }).sort(function (a, b) { return b.r - a.r || a.i - b.i; });
  let left = cents - out.reduce(function (n, x) { return n + x; }, 0); for (let k = 0; left > 0; k++, left--) out[rest[k].i]++; return out;
}
/* @money @order — the check by seat: what each seat owes. Food for the whole table is shared evenly, and the seats add up to the check's total to the cent */
function bySeat(c) {
  const sold = c.lines.filter(function (x) { return !x.off && !x.comp; }), seats = Array.from(new Set(sold.map(function (x) { return x.seat; }).filter(Boolean))).sort(function (a, b) { return a - b; }), n = seats.length; if (!n) return [];
  const of = function (fits) { const l = sold.filter(fits), shared = l.reduce(function (t, x) { return t + (x.seat ? 0 : lineCents(x)); }, 0); return seats.map(function (s) { return l.reduce(function (t, x) { return t + (x.seat === s ? lineCents(x) * n : 0); }, 0) + shared; }); };
  const goods = allot(c.sums.goods, of(food)), gifts = allot(c.sums.gifts, of(function (x) { return x.gift; })), grat = allot(c.sums.grat, of(food)), gratTax = allot(c.sums.gratTax, of(food)), taxes = [allot(c.sums.salesTax - c.sums.gratTax, of(function (x) { return x.taxed; }))].concat(c.sums.levies.map(function (v) { return allot(v.cents, of(function (x) { return (x.levies || []).some(function (y) { return y.name === v.name && y.ppm === v.ppm; }); })); })), spared = allot(c.sums.forgiven, c.refunds.map(function (r) { return r.forgive; })), back = function (p) { return c.refunds.reduce(function (t, r, i) { return t + (r.pay === p.pay ? r.cents - spared[i] : 0); }, 0); };
  return seats.map(function (s, i) { const paid = c.pays.reduce(function (t, p) { return t + (p.seat === s ? p.cents - back(p) : 0); }, 0), total = goods[i] + gifts[i] + grat[i] + gratTax[i] + taxes.reduce(function (n, t) { return n + t[i]; }, 0); return { seat: s, total: total, gifts: gifts[i], paid: paid, due: Math.min(c.sums.due, Math.max(0, total - paid)) }; });
}
/* @money @order — what a tip on so much money is a part of: a gift card on the check is not served by anybody, so its money does not count. seat: the one seat this money is for */
function tipOn(c, cents, seat) { if (!c.sums.gifts) return cents; const s = seat ? bySeat(c).find(function (x) { return x.seat === seat; }) : c.sums; return s && s.total ? Math.round(cents * (1 - s.gifts / s.total)) : cents; }
/* @order @station — what a kitchen screen shows for one station (none: all of them): one ticket per send, oldest first, with what still has to be made. A line taken
   off after it was sent stays on, marked, until the cook has seen it and bumped it */
function kitchen(view, station) {
  const out = new Map();
  view.checks.forEach(function (c) { if (c.cooking) c.lines.forEach(function (x) {
    if (!x.sentAt || x.madeAt || !x.station || (station && x.station !== station)) return; const k = x.sent + ' ' + c.id; if (!out.has(k)) out.set(k, { send: x.sent, check: c.id, no: c.no, kind: c.kind, table: c.table, name: c.name, server: c.server, at: x.sentAt, lines: [] }); out.get(k).lines.push(x);
  }); });
  return Array.from(out.values()).sort(function (a, b) { return a.at - b.at || (a.send < b.send ? -1 : 1); });
}
/* @inventory @refund — calls fn(item, how many more or fewer, when) for all that a check did to the shelf after a time and before another: what was rung, and what was brought back and can be sold again.
   store: what was taken off a sale lies on the shelf again from that moment, also when somebody counted while it was put aside; a dish that is taken off does not go back into the pan */
function moves(c, after, before, store, fn) {
  const within = function (t) { return t > after && t < before; };
  c.lines.forEach(function (x) { if (x.off && !store) return; if (within(x.at)) fn(x.item, -x.qty, x.at); if (x.off && within(x.off.at)) fn(x.item, x.qty - (x.back || 0), x.off.at); });
  (c.returns || []).forEach(function (r) { if (within(r.at)) r.lines.forEach(function (l) { const x = l.shelf && c.lines.find(function (y) { return y.line === l.line; }); if (x && (store || !x.off)) fn(x.item, l.n, r.at); }); });
}
/* @inventory @order — how many of a menu item are left: what was said last, less what was rung since (null: plenty). cut: the last one (facts/modules/past.js), when what was rung before it is put away. store: see moves */
function left(item, view, cut, store) { if (!item || item.left == null) return null; return Math.max(0, lefts([item], view, cut, store).get(item.item)); }
/* @inventory @order — the same for many at once, read off the checks one time: Map item → number, only those that are counted. Less than nothing when more was sold than there were */
function lefts(items, view, cut, store) {
  const n = new Map(), from = new Map(), P = require('./past'); let first = Infinity; items.forEach(function (x) { if (x.left != null) { const b = P.since(cut, x); n.set(x.item, b.left); from.set(x.item, b.at); first = Math.min(first, b.at); } });
  if (n.size) view.checks.forEach(function (k) { if (store || k.rung > first || (k.returns && k.returns.length)) moves(k, first, Infinity, store, function (i, q, at) { if (n.has(i) && at > from.get(i)) n.set(i, n.get(i) + q); }); }); return n;
}

/* @facts @fold @station — the checks kept up as facts come: a check hangs on its own facts alone, so a new one, a late one or one the hub refused has only its own check read
   again. Checks that lines went between are read together from then on (first: the one that stands for all of them). drop(fact) lets go of a refused one */
function live() {
  const facts = new Map(), done = new Map(), again = new Set(), had = new Set(), up = new Map(), first = function (id) { let n = id; while (up.has(n)) n = up.get(n); if (n !== id) up.set(id, n); return n; }; let v = null;
  /* @facts @fold — two checks that are read together from now on */
  const join = function (a, b) { const x = first(a), y = first(b); if (x === y) return; const m = facts.get(x) || [], n = facts.get(y) || []; facts.delete(y); facts.set(x, m.concat(n)); up.set(y, x); again.delete(y); again.add(x); };
  return {
    feed: function (list) { list.forEach(function (e) { if (e.aggregate !== AGG || had.has(e.id)) return; had.add(e.id); if (e.type === 'check.move') join(e.payload.id, e.payload.to); const id = first(e.payload.id), l = facts.get(id); if (l) l.push(e); else facts.set(id, [e]); again.add(id); }); },
    drop: function (e) { const id = first(e.payload.id), l = facts.get(id); if (!had.has(e.id) || !l) return; [e.payload.id, e.payload.to].forEach(function (k) { if (k) done.delete(k); }); facts.set(id, l.filter(function (x) { return x.id !== e.id; })); again.add(id); },
    view: function () { if (v && !again.size) return v; again.forEach(function (id) { const l = fold(facts.get(id)).checks; if (!l.length) done.delete(id); l.forEach(function (c) { done.set(c.id, c); }); }); again.clear(); const checks = Array.from(done.values()); return (v = { checks: checks, byId: done, open: checks.filter(function (c) { return c.sums.state === 'open'; }) }); }
  };
}

const by = { authority: 'self', self: 'by', late: true }, boss = function (right) { return { authority: 'needs:' + right, pin: true }; };
const CHECKS = defineModule({
  name: 'checks', version: 1, layer: 'operations', requires: ['staff', 'menu'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'a restaurant\'s checks: lines, the kitchen, payments, tips and refunds; nothing changed or deleted' },
  facts: {
    'check.open': Object.assign({ validate: on(vOpen, true), doc: 'A check begins. payload {id, by, no, taxPpm, set: {kind, table?, name?, guests?, server?}, party?: {steps: [{guests, ppm}], taxed, with?}}.' }, by),
    'check.set': Object.assign({ validate: on(vSet, true), doc: 'A check changed. payload {id, by, set: {kind?, table?, name?, guests?, server?, gone?}}.' }, by),
    'check.item': Object.assign({ validate: on(vItem, true), rule: RULES.item, doc: 'A line as it was rung. payload {id, by, line, item, name, cents, qty, mods?, seat?, station?, note?, allergy?, taxed?, levies?: [{name, ppm}], gift?, instead?}. gift: the line is a gift card (facts/modules/gifts.js).' }, by),
    'check.age': Object.assign({ validate: on(vAge, true), doc: 'Somebody looked at the guest\'s ID. payload {id, by, age}. No birth date is kept.' }, by),
    'check.drop': Object.assign({ validate: on(vLine, true), rule: RULES.drop, doc: 'A line taken off before the kitchen had it. payload {id, by, line}.' }, by),
    'check.send': Object.assign({ validate: on(vLines, true), doc: 'Lines sent to the kitchen. payload {id, by, lines}.' }, by),
    'check.bump': Object.assign({ validate: on(vLines, true), doc: 'Lines made. payload {id, by, lines}.' }, by),
    'check.recall': Object.assign({ validate: on(vLines, true), doc: 'Lines bumped by mistake. payload {id, by, lines}.' }, by),
    'check.pay': Object.assign({ validate: on(vPay, true), rule: RULES.pay, doc: 'Money that came in. payload {id, by, pay, how, cents, tip, seat?, given?, hold?, party?}. hold: the card is only held, and taken with its tip later. how gift: only right after the gift.use with the same number.' }, by),
    'check.tip': Object.assign({ validate: on(vTip, true), rule: RULES.tip, doc: 'The tip on one payment. payload {id, by, pay, tip}.' }, by),
    'check.take': { authority: 'hub-only', validate: on(vTake), doc: 'The hub takes a card that was held, so its tip is final. payload {id, pay, off?}.' },
    'check.void': Object.assign({ validate: on(vWhy), rule: RULES.void, doc: 'A line taken off after the kitchen had it. payload {id, line, reason}.' }, boss('void')),
    'check.comp': Object.assign({ validate: on(vWhy), rule: RULES.comp, doc: 'A line given away, or not after all. payload {id, line, reason, off?}.' }, boss('adjust')),
    'check.deal': Object.assign({ validate: on(vDeal), doc: 'A discount on the whole check, or none after all. payload {id, ppm or cents, reason} or {id, off}.' }, boss('adjust')),
    'check.party': Object.assign({ validate: on(vParty), rule: RULES.party, doc: 'The gratuity of a large party as a manager wants it on this check, or as the rule says. payload {id, ppm, reason} or {id, off}.' }, boss('adjust')),
    'check.hold': Object.assign({ validate: on(vHold, true), doc: 'Lines that wait for the next course, or not any more. payload {id, by, lines, off?}.' }, by),
    'check.move': Object.assign({ validate: on(vMove, true), rule: RULES.move, doc: 'Lines that go to another check. payload {id, by, to, lines, seats?, guests?}. seats: added to each seat; guests: that come along.' }, by),
    'check.refund': Object.assign({ validate: on(vRefund), rule: RULES.refund, doc: 'Money given back. payload {id, pay, refund, cents, tip, reason, forgive?, had?}. had: what had gone back before, as whoever gives it saw it, so two registers never hand over the same twice.' }, boss('void')),
    'check.return': Object.assign({ validate: on(vReturn), rule: RULES.back, doc: 'Things of a sale that were brought back. The sale stays what it was; what they came to is owed back. payload {id, ret, lines: [{line, n, shelf}], reason, had}. shelf: they can be sold again. had: how many had come back before.' }, boss('void'))
  },
  views: { checks: fold }
});

module.exports = { CHECKS: CHECKS, levied: levied, hasPay: hasPay, onCard: onCard, leaves: leaves, fold: fold, AGG: AGG, KINDS: KINDS, HOWS: HOWS, lineCents: lineCents, nets: nets, taxOn: taxOn, sums: sums, allot: allot, bySeat: bySeat, tipOn: tipOn, partyOf: partyOf, partyPpm: partyPpm, byRule: byRule, partyGoes: partyGoes, partyStamp: partyStamp, partyIn: partyIn, kitchen: kitchen, left: left, lefts: lefts, moves: moves, live: live };
