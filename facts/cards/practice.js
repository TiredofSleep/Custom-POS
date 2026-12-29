'use strict';
/* @hub @card @demo — a reader that is not there: for trying the register, and for the proofs. It charges nobody. How an amount ends says what happens: .01 declined, .02 the card covers half, .03 the
   answer is lost and found again, .04 the answer is lost and nothing was charged; anything else is approved (facts/cards/practice.js) */
/* @hub @card @demo — opts.wait: how long a card takes, in ms */
function practice(opts) {
  const wait = opts && opts.wait != null ? opts.wait : 2500, books = new Map(), waiting = new Map(); let n = 0;
  /* @card @demo — what the pretend card company answers for an order, and keeps in its books */
  function bank(x) { const e = x.cents % 100, a = { state: 'paid', cents: e === 2 ? Math.floor(x.cents / 2) : x.cents, brand: 'Practice', last4: '0000', ref: 'PRACTICE' + (++n) }; if (e === 1) return { state: 'no', why: 'Declined' }; if (e === 4) return { state: 'unknown', why: 'no answer' }; books.set(x.order, a); return e === 3 ? { state: 'unknown', why: 'no answer' } : a; }
  return {
    charge: function (x) { return new Promise(function (ok) { const t = setTimeout(function () { waiting.delete(x.reader); ok(bank(x)); }, wait); waiting.set(x.reader, function () { clearTimeout(t); waiting.delete(x.reader); ok({ state: 'no', why: 'stopped before a card was charged' }); }); }); },
    stop: function (reader) { const f = waiting.get(reader); if (f) f(); return Promise.resolve(); },
    look: function (order) { return Promise.resolve(books.get(order) || { state: 'none' }); },
    back: function (x) { return Promise.resolve(x.cents % 100 === 1 ? { state: 'no', why: 'the card company said no' } : { state: 'paid', ref: 'PRACTICE' + (++n) }); }
  };
}
module.exports = { practice: practice };
