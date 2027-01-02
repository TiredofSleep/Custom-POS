'use strict';
/* @facts @module @money @card — GIFT CARDS (facts/modules/gifts.js). What is on a gift card is the guest's money, which the restaurant holds until it is spent: selling one is not a sale, has no tax, and counts
   in no sum of food and drink. It is a sale on the day the guest eats.

     gift.load    a card is handed out: a line on a check that was paid, and the number it stands for from now on. Handed out again with the same number, a card gets more on it
     gift.use     so much of a card pays a check. The hub looks at what is on it, so two registers never spend the same dollar. The check's own payment (check.pay, how: gift) is taken only beside it
     gift.back    a payment goes back onto its card. The check's own refund (check.refund) is taken only beside it
     gift.off     a card's sale is undone: what the line put on it comes off, so the line can be taken off the check
     gift.add     a manager puts something on a card, or takes it off: for a guest who was let down, or to set a mistake right
     gift.move    a lost card: all that is on it goes to a new number, and the old one is worth nothing
     gift.bring   the cards of the system there was before, with what is on each

   THE NUMBER OF A CARD IS MONEY: whoever knows it can spend it. So it is never written down here. What is kept is a slow sum of it (idOf), by which it is found again when somebody brings it, and its last four
   places. A card has no end and no fees.
   These facts stay at hand for good: a check is put away after five weeks (facts/past.js), and what is on a card must still be known in ten years. So nothing here is worked out from a check. */
const { defineModule } = require('./define'), incfold = require('../core/incfold'), C = require('./checks'), K = require('../core/staff');
const AGG = 'gifts', MOST = 200000, LEAST = 100, BIG = 1000000, MANY = 1000, SALT = 'c05705b19c8d4f2ea6f0676966746361', ROUNDS = 20000, LONG = 14;   /* LONG: fewer places than this can be worked out from the sum. MOST: at once onto one card, $2,000. BIG: on one that is brought in */
/* @facts @validate — the small checks every fact here needs */
const isId = function (v) { return typeof v === 'string' && /^[\w-]{1,64}$/.test(v); }, isGift = function (v) { return typeof v === 'string' && /^[0-9a-f]{32}$/.test(v); }, isLast = function (v) { return typeof v === 'string' && /^[0-9A-Z]{4}$/.test(v); }, whole = function (v, most) { return Number.isSafeInteger(v) && v >= 0 && v <= most; }, text = function (v) { return typeof v === 'string' && v.length <= 200 && v.trim().length > 0; };
const WHY = { id: 'an id names it', gift: 'gift is the sum of a card\'s number, never the number', last: 'last is the last four places of the number', cents: 'it is whole cents, and something', tip: 'the tip is whole cents', practice: 'practice is true, or left out', why: 'say why', had: 'had is whole cents', more: 'it is whole cents, up to $2,000 more or less' };
const IS = { id: isId, gift: isGift, last: isLast, cents: function (v) { return whole(v, 1e7) && v > 0; }, tip: function (v) { return whole(v, 1e7); }, practice: function (v) { return v === undefined || v === true; }, why: text, had: function (v) { return whole(v, 2e7); }, more: function (v) { return Number.isSafeInteger(v) && v !== 0 && Math.abs(v) <= MOST; } };
/* @facts @validate — a payload with only these fields, each of its kind */
function shape(kinds, also) { return function (p) { if (!p || typeof p !== 'object' || Array.isArray(p)) return 'the payload is an object'; for (const k of Object.keys(kinds)) if (!IS[kinds[k]](p[k])) return k + ': ' + WHY[kinds[k]]; const x = Object.keys(p).find(function (k) { return !kinds[k]; }); return x ? 'nobody knows what ' + x + ' is' : also ? also(p) : null; }; }
/* @facts @validate @import — a list of cards, each once */
function vBring(p) { if (!p || typeof p !== 'object' || Array.isArray(p)) return 'the payload is an object'; if (!isId(p.bring)) return 'bring names this list'; if (Object.keys(p).length !== 2 || !Array.isArray(p.cards) || !p.cards.length || p.cards.length > MANY) return 'cards is a list of up to ' + MANY; const at = new Set(); for (const c of p.cards) { if (!c || typeof c !== 'object' || Object.keys(c).sort().join() !== 'cents,gift,last' || !isGift(c.gift) || !isLast(c.last) || !whole(c.cents, BIG) || !c.cents) return 'each card is its sum, its last four places, and what is on it, up to $10,000'; if (at.has(c.gift)) return 'a card is in the list twice'; at.add(c.gift); } return null; }

const INC = {
  init: function () { return { cards: new Map(), to: new Map(), from: new Map(), lines: new Map(), uses: new Map(), done: new Set(), n: 0 }; },
  /* @facts @fold @money — one fact onto its card. Each counts once by its own name, whatever order they come in */
  step: function (s, e) {
    const p = e.payload, who = e.actor == null ? null : String(e.actor), once = function (k) { if (s.done.has(k)) return false; s.done.add(k); return true; }; s.n++;
    const card = function (id, last) { let c = s.cards.get(id); if (!c) s.cards.set(id, c = { gift: id, last: last || '', practice: false, log: [] }); if (last) c.last = last; return c; }, log = function (c, kind, cents, more) { c.log.push(Object.assign({ kind: kind, cents: cents, at: e.at, by: who, check: p.check || null, why: p.why || '' }, more)); };
    if (e.type === 'gift.load') { if (!once('load ' + p.load)) return; const c = card(p.gift, p.last); if (p.practice) c.practice = true; log(c, 'load', p.cents, { line: p.line }); s.lines.set(p.line, { gift: p.gift, last: p.last, cents: p.cents, load: p.load, practice: !!p.practice }); }
    else if (e.type === 'gift.off') { const l = s.lines.get(p.line); if (!l || l.load !== p.load || !once('off ' + p.load)) return; s.lines.delete(p.line); log(card(l.gift), 'off', -l.cents); }
    else if (e.type === 'gift.use') { if (!once('use ' + p.pay)) return; log(card(p.gift), 'use', -(p.cents + p.tip), { tip: p.tip, pay: p.pay }); s.uses.set(p.pay, { pay: p.pay, gift: p.gift, check: p.check, cents: p.cents, tip: p.tip, practice: !!p.practice, backs: new Map() }); }
    else if (e.type === 'gift.back') { const u = s.uses.get(p.pay); if (!u || !once('back ' + p.refund)) return; u.backs.set(p.refund, { cents: p.cents, tip: p.tip }); log(card(u.gift), 'back', p.cents + p.tip); }
    else if (e.type === 'gift.add') { if (once('add ' + p.add)) log(card(p.gift, p.last), 'add', p.cents); }
    else if (e.type === 'gift.move') { if (s.to.has(p.gift)) return; s.to.set(p.gift, p.to); s.from.set(p.to, (s.from.get(p.to) || []).concat(p.gift)); const c = card(p.to, p.last), o = card(p.gift); if (o.practice) c.practice = true; log(c, 'move', 0, { from: o.last }); }
    else if (e.type === 'gift.bring') { if (once('bring ' + p.bring)) p.cards.forEach(function (x) { log(card(x.gift, x.last), 'bring', x.cents); }); }
  },
  /* @facts @fold @money — cards (each that can be spent, with what is on it and all that happened to it), byId (also by a number that was replaced: then the card it is now, and gone: true), lines (which line of a check is on which card), uses (by payment), owed: what is on all of
     them together, without practice */
  view: function (s) {
    const cards = [], by = new Map(); let owed = 0; s.cards.forEach(function (c, id) { if (s.to.has(id)) return; const o = one(s, id); cards.push(o); by.set(id, o); if (!o.practice) owed += o.cents; });
    s.to.forEach(function (x, id) { by.set(id, one(s, id)); }); return { cards: cards, byId: by, lines: s.lines, uses: s.uses, owed: owed, n: s.n };
  }
};
/* @facts @fold @money — one card with all that came to it, also from the cards it took the place of. A number that was replaced gives the card it is now, and gone: true. Nothing for a number nobody has */
function one(s, id) {
  let top = id; for (let i = 0; s.to.has(top) && i < 1000; i++) top = s.to.get(top); const own = s.cards.get(top); if (!own) return undefined; const all = [top]; for (let i = 0; i < all.length && all.length < 1000; i++) all.push.apply(all, s.from.get(all[i]) || []);
  const log = all.length === 1 ? own.log.slice() : [].concat.apply([], all.map(function (k) { return s.cards.get(k).log; })).sort(function (a, b) { return a.at - b.at; }), o = { gift: top, last: own.last, practice: own.practice, cents: log.reduce(function (n, x) { return n + x.cents; }, 0), at: log.length ? log[0].at : 0, lately: log.length ? log[log.length - 1].at : 0, log: log }; if (top !== id) o.gone = true; return o;
}
/* @facts @fold @money — the cards from their facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

/* ---------- what the hub looks at before it takes one ---------- */
const seen = new WeakMap(), stage = new WeakMap();
/* @facts @hub @money — a copy of what is known, to go on from without touching it */
function copy(s) { const m = function (x, f) { return new Map(Array.from(x, function (kv) { return [kv[0], f(kv[1])]; })); }; return { cards: m(s.cards, function (c) { return Object.assign({}, c, { log: c.log.slice() }); }), to: new Map(s.to), from: new Map(s.from), lines: new Map(s.lines), uses: m(s.uses, function (u) { return Object.assign({}, u, { backs: new Map(u.backs) }); }), done: new Set(s.done), n: s.n }; }
/* @facts @hub @money — the cards as the hub knows them, with this send's own facts on top: {get(id): a card, lines, uses, done}. Every fact is read once: what the hub holds, and then each of this send */
function known(held) {
  const ours = function (e) { return e.aggregate === AGG; }; let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, s: INC.init() }); for (; b.n < held.master.length; b.n++) if (ours(held.master[b.n])) INC.step(b.s, held.master[b.n]); let s = b.s;
  if (held.staged.some(ours)) { let k = stage.get(held.staged); if (!k || k.b !== b || k.at !== b.n || k.n > held.staged.length) stage.set(held.staged, k = { b: b, at: b.n, n: 0, s: copy(b.s) }); for (; k.n < held.staged.length; k.n++) if (ours(held.staged[k.n])) INC.step(k.s, held.staged[k.n]); s = k.s; }
  return { get: function (id) { return one(s, id); }, lines: s.lines, uses: s.uses, done: s.done };
}
/* @facts @hub @order — one check as the hub knows it at this moment, with its sums: read from its own facts, and those of every check lines came from */
function checkOf(held, id) { const all = held.master.concat(held.staged).filter(function (e) { return e.aggregate === C.AGG; }), ids = new Set([id]); for (let n = -1; n !== ids.size;) { n = ids.size; all.forEach(function (e) { if (e.type === 'check.move' && (ids.has(e.payload.id) || ids.has(e.payload.to))) { ids.add(e.payload.id); ids.add(e.payload.to); } }); } return C.fold(all.filter(function (e) { return ids.has(e.payload.id) || ids.has(e.payload.to); })).byId.get(id) || null; }
/* @money — cents as people write them */
const usd = function (n) { return '$' + Math.floor(n / 100) + '.' + String(n % 100).padStart(2, '0'); };
/* @facts @money — whether money of practice is in what was paid on a check, and did not go back */
function toy(c) { return c.pays.some(function (p) { return p.practice && c.refunds.reduce(function (n, r) { return r.pay === p.pay ? n - r.cents - r.tip : n; }, p.cents + p.tip) > 0; }); }
/* @facts @money — why no gift card of a check is handed out now: null when it is paid for. Money that is owed back to the guest may still be there */
function unpaid(c) { return !c.pays.length || c.sums.due || c.sums.paid < c.sums.gifts ? 'the check is not paid' : null; }
/* @facts @money — what of a payment with a gift card did not go back yet: {cents, tip, had} */
function left(u) { const o = { cents: u.cents, tip: u.tip, had: 0 }; u.backs.forEach(function (b) { o.cents -= b.cents; o.tip -= b.tip; o.had += b.cents + b.tip; }); return o; }
const NO = 'there is no gift card with that number', OLD = 'that card was replaced by a new one';
const RULES = {
  load: function (p, who, staff, e, held) { const v = known(held), c = checkOf(held, p.check), x = c && c.lines.find(function (y) { return y.line === p.line; }), g = v.get(p.gift); return !x || !x.gift || x.off ? 'there is no such gift card on that check' : v.lines.has(p.line) ? 'that gift card was handed out already' : x.cents !== p.cents ? 'that is not what was paid for it' : v.done.has('load ' + p.load) ? 'that is written down already' : (held.again ? c.pays.reduce(function (n, y) { return n + y.cents; }, 0) < c.sums.gifts && 'the check is not paid' : unpaid(c) || (c.sums.paid - require('./cards').goingBack(held, p.check) < c.sums.gifts ? 'the money for it is on its way back to a card at this moment. Wait until that is over' : null)) || ( toy(c) !== !!p.practice ? 'practice money and real money do not go together' : g && g.gone ? OLD : g && g.practice !== !!p.practice ? 'that card has ' + (g.practice ? 'practice' : 'real') + ' money on it' : null); },
  use: function (p, who, staff, e, held) { const v = known(held), g = v.get(p.gift), c = checkOf(held, p.check); return !g ? NO : g.gone ? OLD : v.uses.has(p.pay) || C.hasPay(held, p.check, p.pay) ? 'that payment is written down already' : g.practice !== !!p.practice ? 'that card has ' + (g.practice ? 'practice' : 'real') + ' money on it' : g.cents < p.cents + p.tip ? 'only ' + usd(g.cents) + ' is on that card' : !c ? 'there is no such check' : c.lines.some(function (x) { return x.gift && !x.off; }) ? 'a gift card does not pay for a gift card' : !held.again && c.sums.due < p.cents ? 'somebody took a payment a moment ago: ' + usd(c.sums.due) + ' is left to pay' : require('./cards').charging(held, p.check) ? 'a card is being charged for that check at this moment. Wait until that is over' : null; },
  back: function (p, who, staff, e, held) { const u = known(held).uses.get(p.pay), l = u && left(u); return !u || u.check !== p.check || !C.hasPay(held, p.check, p.pay) ? 'there is no such payment' : u.backs.has(p.refund) ? 'that refund is written down already' : p.had !== l.had ? 'somebody gave money back on that payment a moment ago. Look at it again' : p.cents > l.cents || p.tip > l.tip ? 'that is more than is left of that payment' : null; },
  off: function (p, who, staff, e, held) { const v = known(held), l = v.lines.get(p.line), g = l && v.get(l.gift); return !l || l.load !== p.load ? 'that gift card was not handed out' : g.cents < l.cents ? 'some of it was spent: only ' + usd(Math.max(0, g.cents)) + ' is on that card' : null; },
  add: function (p, who, staff, e, held) { const v = known(held), g = v.get(p.gift); return v.done.has('add ' + p.add) ? 'that is written down already' : !g ? (p.cents < 0 ? NO : null) : g.gone ? OLD : g.practice ? 'that card has practice money on it' : g.cents + p.cents < 0 ? 'only ' + usd(g.cents) + ' is on that card' : null; },
  move: function (p, who, staff, e, held) { const v = known(held), g = v.get(p.gift); return !g ? NO : g.gone ? OLD : !!v.get(p.to) ? 'the new number is a gift card already' : null; },
  bring: function (p, who, staff, e, held) { const v = known(held), n = p.cards.filter(function (c) { return !!v.get(c.gift); }).length; return v.done.has('bring ' + p.bring) ? 'that list was brought in already' : n ? n + ' of these cards are here already' : null; }
};
/* @facts @hub @money — why the check's own payment with a gift card cannot be: it goes only with what came off the card, to the cent */
function payNo(held, p) { const u = known(held).uses.get(p.pay); return u && u.check === p.id && u.cents === p.cents && u.tip === p.tip && u.practice === !!p.practice ? null : 'nothing came off a gift card for that payment'; }
/* @facts @hub @refund — the same for a refund on the check: it goes only with what went back onto the card */
function backNo(held, p) { const u = known(held).uses.get(p.pay), b = u && u.check === p.id && u.backs.get(p.refund); return b && b.cents === p.cents && b.tip === p.tip ? null : 'nothing went back onto the gift card for that refund'; }
/* @facts @hub @order — whether a line of a check is a gift card that somebody has in their hand */
function handed(held, line) { return known(held).lines.has(line); }

/* ---------- the number ---------- */
/* @card @parse — a number as it was typed, scanned or swiped: capital letters and digits without spaces or dashes. Empty when it is none: fewer than eight places could be guessed */
function clean(t) { const s = String(t == null ? '' : t).trim(), m = /^%?[^;]*;(\d{8,32})=?[^?]*\?/.exec(s), n = (m ? m[1] : s).replace(/[\s-]/g, '').toUpperCase(); return /^[0-9A-Z]{8,32}$/.test(n) ? n : ''; }
/* @card @validate — the check digit of payment cards, and ours */
function luhn(n) { let sum = 0; for (let i = 0; i < n.length; i++) { let d = +n[n.length - 1 - i]; if (i % 2) { d *= 2; if (d > 9) d -= 9; } sum += d; } return sum % 10 === 0; }
/* @card — whether a number is one of a credit or debit card: those have no place here, and nothing of them is kept */
function bank(n) { return /^(4\d{12}(\d{3}){0,2}|5[1-5]\d{14}|2(22[1-9]|2[3-9]\d|[3-6]\d\d|7[01]\d|720)\d{12}|3[47]\d{13}|3[0689]\d{12}|35\d{14}|6(011|5\d\d|4[4-9]\d)\d{12})$/.test(n) && luhn(n); }
/* @card @identity — a new number nobody can guess: sixteen digits, the first a 9, as no credit card has, the last a check digit */
function make(random) { const r = random || function (b) { return globalThis.crypto.getRandomValues(b); }; let n = '9'; while (n.length < 15) { const b = r(new Uint8Array(24)); for (let i = 0; i < b.length && n.length < 15; i++) if (b[i] < 250) n += b[i] % 10; } return n + '0123456789'.split('').find(function (d) { return luhn(n + d); }); }
/* @card @render — a number in fours, to read out or type */
function shown(n) { return n.replace(/(.{4})(?=.)/g, '$1 '); }
/* @card @identity — the slow sum a card is kept under. Everybody's hub makes the same one, so the card is found by its number alone */
async function idOf(n) { return (await K.pinHash(n, SALT, ROUNDS)).slice(0, 32); }
/* @card @identity — the same at once, where there is no waiting (the practice restaurant's sample days, the proofs) */
function idNow(n) { return K.pinHashSync(n, SALT, ROUNDS).slice(0, 32); }
/* @card @import @parse — cards out of a spreadsheet saved as CSV, or pasted: {cards: [{number, cents}], bad: [words], shop: words when the list itself looks wrong}. The columns are found by their names, or else by what is in them */
function readList(t) {
  const rows = String(t || '').replace(String.fromCharCode(0xFEFF), '').split(/\r?\n/).filter(function (l) { return l.trim(); }).map(function (l) { const out = [], by = l.indexOf('\t') >= 0 ? '\t' : l.indexOf(',') >= 0 || l.indexOf(';') < 0 ? ',' : ';'; let cell = '', q = false; for (let i = 0; i < l.length; i++) { const ch = l[i]; if (ch === '"') { if (q && l[i + 1] === '"') { cell += '"'; i++; } else q = !q; } else if (ch === by && !q) { out.push(cell.trim()); cell = ''; } else cell += ch; } out.push(cell.trim()); return out; }), bad = [], cards = [], at = new Map();
  const num = function (x) { return clean(String(x || '').replace(/^[='"]+|["']+$/g, '')); }, money = function (x) { const m = /^\$?\s*(\d{1,3}(?:,\d{3})+|\d{1,7})(?:\.(\d{1,2}))?$/.exec(String(x || '').trim()); return m ? +m[1].replace(/,/g, '') * 100 + +((m[2] || '') + '00').slice(0, 2) : null; }; if (!rows.length) return { cards: [], bad: [], shop: '' };
  let head = rows[0].map(function (x) { return x.toLowerCase(); }), a = head.findIndex(function (x) { return /^(gift )?(card )?(number|no\.?|#|code)$|card (number|code|#|no)/.test(x); }), b = head.findIndex(function (x) { return /balance|remaining|left/.test(x); }); if (b < 0) b = head.findIndex(function (x) { return /amount|value/.test(x); }); const named = a >= 0 && b >= 0;
  if (!named) { const body = rows.find(function (r) { return r.some(num) && r.some(function (x) { return money(x) !== null; }); }); a = body ? body.findIndex(function (x) { return num(x) && (x.replace(/\D/g, '').length >= 8); }) : -1; b = body ? body.findIndex(function (x, i) { return i !== a && money(x) !== null; }) : -1; }
  if (a < 0 || b < 0) return { cards: [], bad: [], shop: 'No column with card numbers and one with what is on them was found. The first line should name them: Card number, Balance.' };
  rows.forEach(function (r, i) { if (named && !i) return; const n = num(r[a]), m = money(r[b]), w = 'Line ' + (i + 1) + ': '; if (!named && !i && !n && m === null) return; if (/^\d(\.\d+)?E\+?\d+$/i.test(r[a] || '')) { bad.push(w + 'the spreadsheet shortened the number. Make that column text, then save it again.'); return; } if (!n) { bad.push(w + (r[a] ? 'that number has fewer than 8 places, or something else in it.' : 'no number.')); return; } if (m === null) { bad.push(w + 'what is on it is not an amount.'); return; } if (!m) return; if (m > BIG) { bad.push(w + 'more than $10,000 is not taken.'); return; } if (at.has(n)) { bad.push(w + 'the same card as in line ' + at.get(n) + '.'); return; } at.set(n, i + 1); cards.push({ number: n, cents: m }); });
  const long = cards.filter(function (c) { return /^\d{16,}$/.test(c.number); }); return { cards: cards, bad: bad, shop: long.length >= 5 && long.every(function (c) { return /0$/.test(c.number); }) ? 'Every number ends in 0. A spreadsheet does that to long numbers: it forgets the last places. Make that column text when you open the file, or paste the file as it came.' : '' };
}

/* @facts @permission — what needs a manager's right, and their PIN */
const boss = function (right) { return { authority: 'needs:' + right, pin: true }; }, own = { authority: 'self', self: 'by' };
const GIFTS = defineModule({
  name: 'gifts', version: 1, layer: 'operations', requires: ['staff', 'checks', 'cards'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'gift cards: what was put on each and what was spent' },
  facts: {
    'gift.load': Object.assign({ validate: shape({ gift: 'gift', last: 'last', load: 'id', by: 'id', check: 'id', line: 'id', cents: 'cents', practice: 'practice' }), rule: RULES.load, doc: 'A gift card that was paid for is handed out. payload {gift, last, load, by, check, line, cents, practice?}. gift: the sum of its number, never the number.' }, own),
    'gift.use': Object.assign({ validate: shape({ gift: 'gift', pay: 'id', by: 'id', check: 'id', cents: 'cents', tip: 'tip', practice: 'practice' }), rule: RULES.use, doc: 'So much of a card pays a check. payload {gift, pay, by, check, cents, tip, practice?}. The check.pay with the same number goes right after it.' }, own),
    'gift.back': Object.assign({ validate: shape({ pay: 'id', refund: 'id', check: 'id', cents: 'tip', tip: 'tip', had: 'had' }, function (p) { return p.cents + p.tip ? null : 'something goes back'; }), rule: RULES.back, doc: 'A payment goes back onto its card. payload {pay, refund, check, cents, tip, had}. The check.refund with the same number goes right after it.' }, boss('void')),
    'gift.off': Object.assign({ validate: shape({ line: 'id', load: 'id', why: 'why' }), rule: RULES.off, doc: 'The sale of a card is undone. payload {line, load, why}.' }, boss('void')),
    'gift.add': Object.assign({ validate: shape({ gift: 'gift', last: 'last', add: 'id', cents: 'more', why: 'why' }), rule: RULES.add, doc: 'A manager puts something on a card, or takes it off. payload {gift, last, add, cents, why}. cents: less than nothing takes it off.' }, boss('adjust')),
    'gift.move': Object.assign({ validate: shape({ gift: 'gift', to: 'gift', last: 'last', why: 'why' }, function (p) { return p.gift === p.to ? 'the new number is another one' : null; }), rule: RULES.move, doc: 'All that is on a card goes to a new number. payload {gift, to, last, why}.' }, boss('adjust')),
    'gift.bring': Object.assign({ validate: vBring, rule: RULES.bring, doc: 'The cards of the system there was before. payload {bring, cards: [{gift, last, cents}]}.' }, boss('settings'))
  }
});
module.exports = { GIFTS: GIFTS, AGG: AGG, INC: INC, fold: fold, MOST: MOST, LEAST: LEAST, MANY: MANY, LONG: LONG, left: left, toy: toy, unpaid: unpaid, checkOf: checkOf, payNo: payNo, backNo: backNo, handed: handed, clean: clean, bank: bank, make: make, shown: shown, idOf: idOf, idNow: idNow, readList: readList };
