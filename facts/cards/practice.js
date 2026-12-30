'use strict';
/* @hub @card @demo — a reader that is not there: for trying the register, and for the proofs. It charges nobody. How an amount ends says what happens: .01 declined, .02 the card covers half, .03 the
   answer is lost and found again, .04 the answer is lost and nothing was charged; anything else is approved (facts/cards/practice.js) */
/* @hub @card @demo — opts.wait: how long a card takes, in ms; opts.kind: every card is good, whatever the amount ends in (the practice restaurant on the site) */
function practice(opts) {
  const wait = opts && opts.wait != null ? opts.wait : 2500, books = new Map(), waiting = new Map(), end = function (x) { return opts && opts.kind ? 0 : x.cents % 100; }; let n = 0;
  /* @card @demo — what the pretend card company answers for an order, and keeps in its books */
  function bank(x) { const e = end(x), a = { held: !!x.hold, state: 'paid', cents: e === 2 ? Math.floor(x.cents / 2) : x.cents, brand: 'Practice', last4: '0000', ref: 'PRACTICE' + (++n) }; if (e === 1) return { state: 'no', why: 'Declined', declined: true }; if (e === 4) return { state: 'unknown', why: 'no answer' }; books.set(x.order, a); return e === 3 ? { state: 'unknown', why: 'no answer' } : a; }
  return {
    charge: function (x) { return new Promise(function (ok) { const t = setTimeout(function () { waiting.delete(x.reader); ok(bank(x)); }, wait); waiting.set(x.reader, function () { clearTimeout(t); waiting.delete(x.reader); ok({ state: 'no', why: 'stopped before a card was charged' }); }); }); },
    /* a card from a guest's own phone: a moment, and the same books */
    online: function (x) { return new Promise(function (ok) { setTimeout(function () { ok(bank(x)); }, Math.min(wait, 900)); }); },
    /* taking what was held. An amount that ends in .07 is not taken, .08 loses its answer the first time, .09 takes only the check */
    take: function (x) { const a = books.get(x.order), e = end(x); if (!a) return Promise.resolve({ state: 'paid', cents: x.cents }); if (e === 7) return Promise.resolve({ state: 'no', why: 'the bank does not let more go' }); if (a.held) { a.held = false; a.took = e === 9 ? a.cents : x.cents; if (e === 8) return Promise.resolve({ state: 'unknown', why: 'no answer' }); } return Promise.resolve({ state: 'paid', cents: a.took }); },
    taken: function (x) { const a = books.get(x.order); return Promise.resolve(!a ? { state: 'paid', cents: x.cents }   /* it was started again and forgot: nobody is charged either way */ : a.gone ? { state: 'no', gone: true, why: 'it was cancelled' } : a.held ? { state: 'none' } : { state: 'paid', cents: a.took }); },
    stop: function (reader) { const f = waiting.get(reader); if (f) f(); return Promise.resolve(); },
    look: function (order) { return Promise.resolve(books.get(order) || { state: 'none' }); },
    back: function (x) { const a = books.get(x.order); if (a && x.held && end(x) !== 1) a.gone = true; return Promise.resolve(end(x) === 1 ? { state: 'no', why: 'the card company said no' } : { state: 'paid', ref: 'PRACTICE' + (++n) }); }
  };
}
module.exports = { practice: practice };
