'use strict';
/* @facts @module @card @money — CARD READERS: a screen asks for a card, and the hub, which alone talks to the reader, writes down every step of what came of it. A screen can be closed, a phone
   can lose its connection and the hub can be started again in the middle: what was asked, what was sent and what the card company said are facts, so nobody has to guess whether a card was charged.

     card.ask      a screen asks: this check, this reader, this much, this tip. Never sent when it is old: a phone that comes back an hour later must not make a reader ask for a card. The hub looks up what became of it
     card.stop     never mind, if no card was charged yet
     card.back     a manager gives money back to a card
     card.settle   nobody, not even the card company, could say how one ended: a manager looked it up and says so
     card.now      the hub's word on one of them: sent, unknown, paid or no. Only the hub writes it
     card.link     somebody working gives a guest a link to one check, to pay it on their own phone. Whoever has the link sees that check and nothing else.
                   With `here` it is the register's own: somebody working types the card in there (packs/restaurant/typed.js), and it is good for an hour
     card.unlink   the link does not work any more
     card.web      a card typed in on a guest's own phone, for a link or with an order (facts/pay.js). Only the hub writes it, and what it got from the card company's field is in no fact
     card.close    a manager: take these cards that are only held, with the tips as they stand now
     card.took     the hub's word on taking one that was held. Only the hub writes it
     card.readers  which readers there are. Only the hub writes it

   An ask with hold only holds the money of the check: "paid" then means that the card is good for it. The guest writes a tip on the slip, somebody types it in, and the hub takes both together, once,
   at closing. Until then nothing was charged, and nothing need be given back.

   No card number is ever here: the last four digits, the brand, and the card company's own number for the payment. The money itself goes on the check as a check.pay the hub writes. */
const { defineModule } = require('./define');
const incfold = require('../core/incfold');
const { hasPay } = require('./checks'), { isId } = require('./menu');
const { partyPart } = require('./settings');
const AGG = 'cards', FRESH = 90000, HELD = 300000, MOST = 1e7, STATES = ['sent', 'unknown', 'paid', 'no'];
/* @facts @validate — the small checks every fact here needs */
const isCents = function (v) { return Number.isSafeInteger(v) && v >= 0 && v <= MOST; }, text = function (v, max, empty) { return typeof v === 'string' && v.length <= max && (empty || v.trim().length > 0); };
/* @facts @validate — refuses a field nobody defined, so nothing slips in unread */
function only(p, names) { const x = Object.keys(p).find(function (k) { return names.indexOf(k) < 0; }); return x ? 'nobody knows what ' + x + ' is' : null; }
/* @facts @validate — a fact with its shape checked, whatever was sent */
const on = function (fn) { return function (p) { return !p || typeof p !== 'object' || Array.isArray(p) ? 'the payload is an object' : fn(p); }; };
/* @facts @validate @card — a card asked for */
function vAsk(p) { return !isId(p.ask) ? 'ask names this one' : !isId(p.check) || !isId(p.pay) ? 'check and pay say what it pays' : !text(p.reader, 40) ? 'reader says which one' : !isCents(p.cents) || !isCents(p.tip) || !p.cents ? 'cents and tip are whole cents' : p.cents + p.tip > MOST ? 'that is too much for one card' : p.seat != null && !(Number.isInteger(p.seat) && p.seat >= 1 && p.seat <= 100) ? 'seat is a number from 1' : p.practice != null && p.practice !== true ? 'practice is true, or left out' : p.hold != null && (p.hold !== true || p.tip) ? 'a card that is held has no tip yet' : p.party !== undefined && !partyPart(p.party) ? 'party is the gratuity the guest was shown' : only(p, ['ask', 'by', 'check', 'pay', 'reader', 'cents', 'tip', 'seat', 'practice', 'hold', 'party']); }
/* @facts @validate @card @refund — money given back to a card */
function vBack(p) { return !isId(p.ask) ? 'ask names this one' : !isId(p.check) || !isId(p.pay) ? 'check and pay say which payment' : !isCents(p.cents) || !isCents(p.tip) || p.cents + p.tip < 1 ? 'cents and tip are whole cents, and not both nothing' : p.forgive != null && !(isCents(p.forgive) && p.forgive <= p.cents) ? 'forgive is whole cents, no more than is given back' : !text(p.reason, 200) ? 'say why' : only(p, ['ask', 'check', 'pay', 'cents', 'tip', 'reason', 'forgive']); }
/* @facts @validate @card — the hub's word. An unknown one keeps what is known: the number it was sent under */
function vNow(p) { return !isId(p.ask) ? 'ask names this one' : STATES.indexOf(p.state) < 0 ? 'state is one of ' + STATES.join(', ') : p.cents != null && !isCents(p.cents) ? 'cents is what the card gave' : ['why', 'brand', 'last4', 'ref', 'order'].some(function (k) { return p[k] != null && !text(p[k], k === 'why' ? 200 : 40, true); }) ? 'words are short' : p.last4 && !/^\d{4}$/.test(p.last4) ? 'last4 is four digits, never more of a card' : ['practice', 'declined', 'lost'].some(function (k) { return p[k] != null && p[k] !== true; }) ? 'practice, declined and lost are true, or left out' : only(p, ['ask', 'state', 'why', 'cents', 'brand', 'last4', 'ref', 'order', 'practice', 'declined', 'lost']); }
/* @facts @validate @card — the hub's word on taking a card that was held */
function vTook(p) { return !isId(p.ask) ? 'ask names this one' : STATES.indexOf(p.state) < 0 ? 'state is one of ' + STATES.join(', ') : (p.cents != null && !isCents(p.cents)) || (p.over != null && !isCents(p.over)) ? 'cents is what was taken' : p.why != null && !text(p.why, 200, true) ? 'words are short' : only(p, ['ask', 'state', 'cents', 'why', 'over']); }
/* @facts @validate @card @settings — the readers */
function vReaders(p) { return !Array.isArray(p.list) || p.list.length > 60 || !p.list.every(function (r) { return r && typeof r === 'object' && text(r.reader, 40) && text(r.name, 60) && (r.practice == null || r.practice === true) && !only(r, ['reader', 'name', 'practice']); }) ? 'list says which readers there are' : p.online != null && ['', 'practice', 'live'].indexOf(p.online) < 0 ? 'online says whether cards are taken online' : only(p, ['list', 'online']); }
/* @facts @validate @card — a link is long enough that nobody guesses one */
const isLink = function (v) { return typeof v === 'string' && /^[\w-]{20,60}$/.test(v); };
/* @facts @validate @card — a card from a guest's own phone: for a link, or for an order */
function vWeb(p) { return !isLink(p.ask) ? 'ask names this one' : !isId(p.check) || !isId(p.pay) || !isId(p.by) ? 'check, pay and by say what it pays' : !isCents(p.cents) || !isCents(p.tip) || !p.cents || p.cents + p.tip > MOST ? 'cents and tip are whole cents' : (p.link == null) === (p.web == null) || !isLink(p.link || p.web) ? 'it is for a link or for an order' : ['hold', 'practice'].some(function (k) { return p[k] != null && p[k] !== true; }) ? 'hold and practice are true, or left out' : p.party !== undefined && !partyPart(p.party) ? 'party is the gratuity the guest was shown' : only(p, ['ask', 'by', 'check', 'pay', 'cents', 'tip', 'link', 'web', 'hold', 'practice', 'party']); }

/* @facts @fold @card — one fact onto the whole: asks (Map ask → what is known), readers. The first ask under an id stands; paid and no are final, also when
   the hub's clock was wrong for a while and an ending comes before its ask (early) */
function step(s, e) {
  const p = e.payload; if (e.type === 'card.readers') { s.readers = p.list; s.online = p.online || ''; s.n++; return; }
  if (e.type === 'card.link') { if (!s.links.has(p.link)) s.links.set(p.link, { link: p.link, check: p.check, by: p.by, at: e.at, off: false, here: p.here === true }); s.n++; return; } if (e.type === 'card.unlink') { const l = s.links.get(p.link); if (l) l.off = true; s.n++; return; }
  if (e.type === 'card.close') { s.asks.forEach(function (x) { if (onHold(x) && x.took !== 'sent' && x.took !== 'unknown' && e.payload.asks.indexOf(x.ask) >= 0) x.close = true; }); s.n++; return; } const a = s.asks.get(p.ask);
  if (e.type === 'card.ask' || e.type === 'card.back' || e.type === 'card.web') { if (!a) s.asks.set(p.ask, { ask: p.ask, kind: e.type === 'card.back' ? 'back' : 'pay', link: p.link || '', web: p.web || '', check: p.check, pay: p.pay, reader: p.reader || null, cents: p.cents, tip: p.tip, seat: p.seat || null, party: p.party, reason: p.reason || '', forgive: p.forgive || 0, by: String(e.actor), at: e.at, hubAt: e.hubAt || 0, state: 'asked', stop: false, settle: null, why: '', got: null, practice: !!p.practice, hold: !!p.hold, took: '', tookAt: 0, tookCents: null, tookWhy: '', over: 0, word: null, close: false, brand: '', last4: '', ref: '', order: '', sentAt: 0, endAt: 0, declined: false, lost: false }); if (!a && s.early.has(p.ask)) step(s, s.early.get(p.ask)); if (!a && s.early.has('took ' + p.ask)) step(s, s.early.get('took ' + p.ask)); }
  else if (!a) { if (e.type === 'card.took') s.early.set('took ' + p.ask, e); if (e.type === 'card.now' && (p.state === 'paid' || p.state === 'no')) s.early.set(p.ask, e); return; }
  else if (e.type === 'card.took') { if (a.took !== 'paid') { a.took = p.state; a.tookAt = e.at; a.tookCents = p.cents == null ? null : p.cents; a.tookWhy = p.why || ''; a.over = p.over || 0; a.close = false; if (p.state !== 'unknown') a.word = null; } }
  else if (e.type === 'card.stop') a.stop = true;
  else if (e.type === 'card.settle') a[onHold(a) && a.took ? 'word' : 'settle'] = { charged: p.charged, cents: p.cents == null ? null : p.cents, note: p.note, by: String(e.actor) };
  else if (e.type === 'card.now' && a.state !== 'paid' && a.state !== 'no') { a.state = p.state; ['why', 'brand', 'last4', 'ref', 'order'].forEach(function (k) { if (p[k] != null) a[k] = p[k]; }); if (p.cents != null) a.got = p.cents; if (p.practice) a.practice = true; if (p.declined) a.declined = true; if (p.lost) a.lost = true; if (p.state === 'sent') a.sentAt = e.at; if (p.state === 'paid' || p.state === 'no') a.endAt = e.at; }
  s.n++;
}
const INC = { init: function () { return { asks: new Map(), readers: [], online: '', links: new Map(), early: new Map(), n: 0 }; }, step: step, view: function (s) { const all = Array.from(s.asks.values()); return { asks: all, byId: s.asks, readers: s.readers, online: s.online, links: s.links, open: all.filter(open), held: all.filter(onHold), n: s.n }; } };
/* @facts @card — whether nobody knows yet how it ended */
function open(a) { return a.state !== 'paid' && a.state !== 'no'; }
/* @facts @card — whether a card is good for its check and its money was not taken yet */
function onHold(a) { return a.kind === 'pay' && a.hold && a.state === 'paid' && a.took !== 'paid'; }
/* @facts @fold @card — every ask from the facts, whatever order they came in */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

/* ---------- what the hub looks at before it takes one ---------- */
const seen = new WeakMap();
/* @facts @hub @card — the hub's own list of what was asked, with this send's earlier facts on top. The list of all facts is read once, then only what is new */
function book(held) {
  let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, s: INC.init() }); for (; b.n < held.master.length; b.n++) if (held.master[b.n].aggregate === AGG) step(b.s, held.master[b.n]);
  const mine = held.staged.filter(function (e) { return e.aggregate === AGG; }); if (!mine.length) return b.s; const s = { asks: new Map(Array.from(b.s.asks, function (kv) { return open(kv[1]) || onHold(kv[1]) || mine.some(function (e) { return e.payload.ask === kv[0]; }) ? [kv[0], Object.assign({}, kv[1])] : kv; })), readers: b.s.readers, online: b.s.online, links: new Map(Array.from(b.s.links, function (kv) { return [kv[0], Object.assign({}, kv[1])]; })), early: new Map(b.s.early), n: 0 }; mine.forEach(function (e) { step(s, e); }); return s;
}
/* @facts @hub @card @money — why this ask cannot be: taken already, a reader that is not there or busy, or a card on this check nobody knows the end of */
function askRule(p, who, staff, e, held) {
  const s = book(held), all = Array.from(s.asks.values()).filter(open); if (s.asks.has(p.ask)) return 'that was asked already'; if (Array.from(s.asks.values()).some(function (a) { return a.kind === 'pay' && a.pay === p.pay && a.state !== 'no'; })) return 'that payment was asked for already';
  if (hasPay(held, p.check, p.pay)) return 'that payment is written down already'; if (e.at - Date.now() > FRESH) return 'the clock of this screen is ahead of the hub\'s. Set it right, then ask again'; if (Date.now() - e.at > FRESH) return null;   /* too late to send: the hub looks up whether it was charged before (facts/cards/desk.js) */
  const r = s.readers.find(function (y) { return y.reader === p.reader; }); if (!r) return 'that card reader is not connected to the hub'; if (!!r.practice !== !!p.practice) return 'that card reader was changed. Load this page again, then ask again';
  if (all.some(function (a) { return a.check === p.check && a.state === 'unknown'; })) return 'nobody knows yet whether the last card on this check was charged. Do not charge another one before that is settled';
  return all.some(function (a) { return a.kind === 'pay' && a.reader === p.reader && a.state !== 'unknown' && Date.now() - (a.sentAt || a.hubAt || a.at) < HELD; }) ? 'that card reader is busy with another check' : null;
}
/* @facts @hub @card — whether a card is being charged for a check at this moment, by the hub's own list (facts/modules/checks.js asks before dishes leave a check) */
function charging(held, check) { return Array.from(book(held).asks.values()).some(function (a) { return a.kind === 'pay' && a.check === check && open(a); }); }
/* @facts @hub @card @refund — how much of a check is on its way back to cards at this moment, or nobody knows yet whether it went */
function goingBack(held, check) { return Array.from(book(held).asks.values()).reduce(function (n, a) { return a.kind === 'back' && a.check === check && open(a) ? n + a.cents : n; }, 0); }
/* @facts @card — a card that was held and is on its way to being taken: nobody knows yet what came of it */
function taking(a) { return onHold(a) && (a.took === 'sent' || a.took === 'unknown'); }
/* @facts @hub @card @refund — why money cannot go back to a card now. How much is left of the payment is checked where the checks are: the hub's card desk (facts/cards/desk.js) */
function backRule(p, who, staff, e, held) { const s = book(held), l = Array.from(s.asks.values()), paid = l.find(function (a) { return a.kind === 'pay' && a.pay === p.pay && a.check === p.check && a.state === 'paid'; }); return s.asks.has(p.ask) ? 'that was asked already' : e.at - Date.now() > FRESH ? 'the clock of this screen is ahead of the hub\'s. Set it right, then ask again' : Date.now() - e.at > FRESH ? null : !paid ? 'that payment did not come in on this reader' : taking(paid) ? 'that card is being taken at this moment. Try again in a minute' : l.some(function (a) { return a.kind === 'back' && a.pay === p.pay && open(a); }) ? 'something is being given back on that payment already. Wait for its end' : require('./checks').onCard(held, p.check, p.cents, p.forgive); }

const own = { authority: 'self', self: 'by' }, hub = { authority: 'hub-only' };
const CARDS = defineModule({
  name: 'cards', version: 1, layer: 'operations', requires: ['staff', 'checks'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'cards asked for at a reader, and what the hub knows came of each' },
  facts: {
    'card.ask': Object.assign({ validate: on(vAsk), rule: askRule, doc: 'A card asked for. payload {ask, by, check, pay, reader, cents, tip, seat?, practice?, hold?, party?}. hold: only hold the money, the tip comes later.' }, own),
    'card.stop': Object.assign({ validate: on(function (p) { return isId(p.ask) ? only(p, ['ask', 'by']) : 'ask names this one'; }), doc: 'Never mind, if no card was charged yet. payload {ask, by}.' }, own),
    'card.back': { authority: 'needs:void', pin: true, validate: on(vBack), rule: backRule, doc: 'Money given back to a card. payload {ask, check, pay, cents, tip, reason, forgive?}.' },
    'card.settle': { authority: 'needs:adjust', pin: true, validate: on(function (p) { return !isId(p.ask) ? 'ask names this one' : typeof p.charged !== 'boolean' ? 'charged is yes or no' : !text(p.note, 200) ? 'say where you looked' : p.cents != null && !(p.charged && isCents(p.cents) && p.cents) ? 'cents is what the card gave' : only(p, ['ask', 'charged', 'cents', 'note']); }), rule: function (p, who, staff, e, held) { const a = book(held).asks.get(p.ask); return !a ? 'there is no such card' : a.took === 'unknown' ? (p.cents > a.tookCents ? 'the card was asked for $' + (a.tookCents / 100).toFixed(2) + ', so it gave no more than that' : null) : a.took === 'no' && onHold(a) && p.charged ? (p.cents > a.cents + a.tip ? 'the card was asked for $' + ((a.cents + a.tip) / 100).toFixed(2) + ', so it gave no more than that' : null) : a.state !== 'unknown' ? 'how that one ended is known' : p.cents > a.cents + a.tip ? 'the card was asked for $' + ((a.cents + a.tip) / 100).toFixed(2) + ', so it gave no more than that' : p.charged && a.kind === 'back' && !hasPay(held, a.check, a.pay) ? 'that payment is not on the check, so nothing can have gone back from it' : null; }, doc: 'A manager looked up how one ended, or took a held card that the hub could not take in the card account. payload {ask, charged, cents?, note}.' },
    'card.close': { authority: 'needs:adjust', pin: true, validate: on(function (p) { return !isId(p.close) ? 'close names this closing' : !Array.isArray(p.asks) || !p.asks.length || p.asks.length > 1000 || !p.asks.every(isId) ? 'asks names the cards, up to 1000' : only(p, ['close', 'asks']); }), rule: function (p, who, staff, e) { return e.at - Date.now() > FRESH ? 'the clock of this screen is ahead of the hub\'s. Set it right, then take them' : Date.now() - e.at > FRESH ? 'this closing came too late. Look at the slips and take the cards again' : null; }, doc: 'Take these held cards, with their tips as they stand. payload {close, asks}.' },
    'card.link': Object.assign({ validate: on(function (p) { return !isLink(p.link) ? 'link is 20 to 60 letters and digits' : !isId(p.check) ? 'check says which one' : p.here !== undefined && p.here !== true ? 'here is true, or left out' : only(p, ['link', 'by', 'check', 'here']); }), rule: function (p, who, staff, e, held) { return book(held).links.has(p.link) ? 'that link is there already' : null; }, doc: 'A link for a guest to pay one check, or (here) the register\'s own number for a card that is typed in there. payload {link, by, check, here?}.' }, own),
    'card.unlink': Object.assign({ validate: on(function (p) { return !isLink(p.link) ? 'link names it' : only(p, ['link', 'by']); }), doc: 'That link does not work any more. payload {link, by}.' }, own),
    'card.web': Object.assign({ validate: on(vWeb), doc: 'A card from a guest\'s own phone. payload {ask, by, check, pay, cents, tip, link or web, hold?, practice?}.' }, hub),
    'card.took': Object.assign({ validate: on(vTook), doc: 'The hub\'s word on taking a card that was held. payload {ask, state, cents?, why?, over?}. over: more was taken than is on the check, so this much is still to go back.' }, hub),
    'card.now': Object.assign({ validate: on(vNow), doc: 'The hub\'s word on one. payload {ask, state, why?, cents?, brand?, last4?, ref?, order?, practice?, declined?, lost?}. declined: the card company itself said no. lost: it had not heard of it, so the hub looks again later.' }, hub),
    'card.readers': Object.assign({ validate: on(vReaders), doc: 'The readers there are. payload {list: [{reader, name, practice?}], online?}. online: cards are taken on guests\' phones, live or for practice.' }, hub)
  }
});
/* @facts @card @order — the held card of an online order that did not give its money when it was asked for, or nobody knows: then nothing may be sent for it. null when there is none */
function owing(held, web) { return Array.from(book(held).asks.values()).find(function (a) { return a.web === web && onHold(a) && (a.took === 'no' || a.took === 'unknown'); }) || null; }
module.exports = { owing: owing, CARDS: CARDS, fold: fold, AGG: AGG, INC: INC, open: open, onHold: onHold, charging: charging, goingBack: goingBack, FRESH: FRESH };
