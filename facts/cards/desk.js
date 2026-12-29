'use strict';
/* @hub @card @money — THE CARD DESK: the hub's own hands on the card readers (facts/cards/desk.js). It reads what was asked (facts/modules/cards.js), sends each to its reader once, and writes down
   what came of it, together with the payment on the check. Three things it never does: charge one ask twice, charge an old one, or say how one ended without knowing. What is sent is written down
   before it is sent, so a hub that was switched off in the middle asks the card company what became of it, and does not charge again. A `driver` talks to the readers (practice.js, cardpointe.js):

     charge({order, cents, reader})   → {state: 'paid', cents, brand, last4, ref} | {state: 'no', why} | {state: 'unknown', why}
     stop(reader)                     the reader stops waiting for a card
     look(order)                      → the same three, or {state: 'none'}: the card company never heard of it
     back({order, ref, cents, whole}) → {state: 'paid', ref} | {state: 'no', why} | {state: 'unknown', why} */
const K = require('../modules/cards'), C = require('../modules/checks');
const NEVER = 180000, REPEAT = 4000;   /* a reader waits for a card at most this long: only after it does "never heard of it" mean that nothing was charged */
/* @hub @card — the name the card company knows an ask by. It is made from the ask alone, so a hub that was put back from an older copy, and heard of this ask again from the register, looks up the
   same one */
function orderOf(ask) { return 'CP' + require('crypto').createHash('sha256').update(String(ask)).digest('hex').slice(0, 17).toUpperCase(); }
/* @hub @card — opts: hub, write (the hub's own voice, facts/server.js), driver, readers: [{reader, name, practice?}], tell (the operator), never, hang (the longest a reader may keep the hub waiting, in ms), again (when to look again, in ms), repeat (how often a reader is told to stop, in ms) */
function cardDesk(opts) {
  const hub = opts.hub, write = opts.write, driver = opts.driver, never = opts.never == null ? NEVER : opts.never, again = opts.again || [3000, 10000, 30000, 60000, 120000], tell = opts.tell || function () {};
  const busy = new Map(), looks = new Map(), stopped = new Map(), stopping = new Map(), first = new Map(), soon = new Set(), hang = opts.hang || 240000, told = new Set(), owed = new Map(), checks = C.live(), repeat = opts.repeat || REPEAT, play = new Set(opts.readers.filter(function (r) { return r.practice; }).map(function (r) { return r.reader; }));
  const mode = opts.readers.length ? play.size > 0 : null;   /* whether these readers charge nobody; null when there are none */
  let began = Date.now(), last = began, at = 0, list = null, closed = false, s = K.INC.init();   /* owed: an ending that is known and could not be saved yet */
  /* @hub @card — everything new since the last time, for the checks and for what was asked. The hub's own order is right for both: its word on an ask always comes after the ask */
  function read() { const all = hub.facts(); if (all !== list && all.length < at) { at = 0; s = K.INC.init(); } list = all; if (all.length > at) { const l = all.slice(at); at = all.length; checks.feed(l); l.forEach(function (e) { if (e.aggregate === K.AGG) K.INC.step(s, e); }); } }
  /* @hub @card @demo — whether an ask charges nobody: as it was when it was asked, whatever readers the hub has by now */
  function toy(a) { return a.practice; }
  /* @hub @card @clock — when an ask was sent. A time that is still to come was written by a clock that ran ahead: then it counts from now */
  function since(a) { const t = a.sentAt || a.at; if (t <= Date.now() + 1000) return t; if (!first.has(a.ask)) first.set(a.ask, Date.now()); return first.get(a.ask); }
  /* @hub @card @fact — the hub's word on one ask, and with it what it does to the check: all of it, or none */
  function say(a, state, x, more) { const p = { ask: a.ask, state: state }; ['why', 'cents', 'brand', 'last4', 'ref', 'order'].forEach(function (k) { if (x && x[k] != null && x[k] !== '') p[k] = k === 'cents' ? x[k] : k === 'last4' ? String(x[k]).replace(/\D/g, '').slice(-4) : String(x[k]).slice(0, k === 'why' ? 200 : 40); }); if (p.last4 && p.last4.length !== 4) delete p.last4; if (toy(a)) p.practice = true; const ok = write((more || []).concat([{ type: 'card.now', key: a.ask, payload: p }])); read(); return ok; }
  /* @hub @card @money — a card gave this much: the payment goes on the check, once. The check first and then the tip, when it gave less than it was asked */
  function paid(a, x) {
    read(); const c = checks.view().byId.get(a.check), got = x.cents == null ? a.cents + a.tip : x.cents, cents = Math.min(a.cents, got), more = [];
    const had = c && c.pays.find(function (y) { return y.pay === a.pay; }); if (had && had.how !== 'reader') tell({ kind: 'card-number-twice', key: 'card2:' + a.ask, note: 'A register used the number of a card payment for another payment too. Both are on the check. Look at that register.' });
    if (!had || had.how !== 'reader') more.push({ type: 'check.pay', key: a.check, actor: a.by, payload: Object.assign({ id: a.check, by: a.by, pay: had ? 'k' + a.order : a.pay, how: 'reader', cents: cents, tip: got - cents }, a.seat ? { seat: a.seat } : {}, toy(a) ? { practice: true } : {}) });
    const wait = c ? c.lines.filter(function (l) { return !l.sentAt && !l.off && !l.held; }).map(function (l) { return l.line; }) : []; if (wait.length) more.push({ type: 'check.send', key: a.check, actor: a.by, payload: { id: a.check, by: a.by, lines: wait.slice(0, 200) } });
    return say(a, 'paid', Object.assign({}, x, { cents: got }), more);
  }
  /* @hub @card @refund — the money is on its way back to the card: written on the check, once */
  function back(a, x) { read(); const c = checks.view().byId.get(a.check), had = c && c.refunds.find(function (r) { return r.refund === a.ask; }), more = c && had && had.pay === a.pay ? [] : [{ type: 'check.refund', key: a.check, actor: a.by, payload: Object.assign({ id: a.check, pay: a.pay, refund: had ? 'k' + a.order : a.ask, cents: a.cents, tip: a.tip, reason: a.reason }, a.forgive ? { forgive: a.forgive } : {}) }]; return say(a, 'paid', x, more); }
  /* @hub @card — what an answer means for an ask. An answer nobody can read is not a no */
  function end(a, x) {
    if (x && x.state === 'paid' && a.kind === 'pay' && x.cents === 0) x = { state: 'unknown', why: 'approved for nothing' }; const s = x && x.state; let ok; if (s === 'paid') ok = a.kind === 'pay' ? paid(a, x) : back(a, x); else if (s === 'no') ok = say(a, 'no', x); else ok = a.state === 'unknown' || say(a, 'unknown', { why: (x && x.why) || 'the card company gave no answer' });
    if ((s === 'paid' || s === 'no') && !ok) { const o = owed.get(a.ask) || { n: 0 }; owed.set(a.ask, { x: x, n: o.n + 1, next: Date.now() + Math.min(10000, again[Math.min(o.n, again.length - 1)]) }); tell({ kind: 'card-not-written', key: 'card:' + a.ask, note: 'The hub could not write down how a card payment ended. It keeps the answer and tries again by itself.' }); return; }   /* known, only not saved: nobody is asked again */
    if (s === 'paid' || s === 'no') { looks.delete(a.ask); owed.delete(a.ask); stopped.delete(a.ask); } else { const l = looks.get(a.ask) || { n: 0 }, over = since(a) + never + 100, next = Date.now() + again[Math.min(l.n, again.length - 1)]; looks.set(a.ask, Object.assign({}, l, { next: over > Date.now() ? Math.min(next, over) : next })); if (!told.has(a.ask)) { told.add(a.ask); tell({ kind: 'card-unknown', key: 'card:' + a.ask, note: 'Nobody knows yet whether a card was charged. The hub keeps asking the card company.' }); } }
  }
  /* @hub @card — one thing done for an ask at a time; what fails is an answer nobody has */
  function run(a, fn, reader) { busy.set(a.ask, reader || ''); let t = null; const limit = new Promise(function (ok) { t = setTimeout(function () { ok({ state: 'unknown', why: 'the reader did not answer' }); }, hang); if (t.unref) t.unref(); }); return Promise.race([Promise.resolve().then(fn), limit]).catch(function (e) { return { state: 'unknown', why: 'no answer: ' + String((e && e.message) || e).slice(0, 80) }; }).then(async function (x) { clearTimeout(t); if (reader && !(x && (x.state === 'paid' || x.state === 'no'))) await hush(reader); busy.delete(a.ask); if (closed) return; end(a, x); tick(); }); }
  /* @hub @card — tells a reader to stop asking for a card, one word at a time, and waits for that only a moment. While it is on its way (stopping) the reader is given nothing new */
  function hush(reader) { if (!stopping.has(reader)) stopping.set(reader, Promise.resolve().then(function () { return driver.stop(reader); }).catch(function () {}).then(function () { stopping.delete(reader); })); return Promise.race([stopping.get(reader), new Promise(function (ok) { setTimeout(ok, 5000).unref(); })]); }
  /* @hub @card @money — why an ask is not sent after all, judged on what the check owes now, less what other readers are taking for it at this moment; null when it may go */
  function why(a, all) {
    if (a.stop) return 'stopped before ' + (a.kind === 'back' ? 'anything went back' : 'a card was charged');
    const c = checks.view().byId.get(a.check); if (!c || c.gone) return 'that check is not there'; if (a.kind === 'back') { const p = c.pays.find(function (y) { return y.pay === a.pay; }), gone = c.refunds.filter(function (r) { return r.pay === a.pay && !(s.asks.get(r.refund) && s.asks.get(r.refund).kind === 'back'); }).concat(all.filter(function (y) { return y !== a && y.kind === 'back' && y.pay === a.pay && y.state !== 'no' && y.state !== 'asked'; })), b = gone.reduce(function (t, r) { return { cents: t.cents + r.cents, tip: t.tip + r.tip }; }, { cents: 0, tip: 0 }); if (c.refunds.some(function (r) { return r.refund === a.ask; })) return 'that number was used for another refund already'; return !p || a.cents > p.cents - b.cents || a.tip > p.tip - b.tip ? 'that is more than is left of that payment' : null; }
    const other = all.filter(function (y) { return y !== a && y.kind === 'pay' && y.check === a.check && (y.state === 'sent' || y.state === 'unknown'); }).reduce(function (t, y) { return t + y.cents; }, 0), due = c.sums.due - other;
    if (c.pays.some(function (y) { return y.pay === a.pay; })) return 'that payment is written down already'; return a.cents > due ? (due > 0 ? 'only $' + (due / 100).toFixed(2) + ' is left to pay' : other ? 'another reader is taking that now' : 'nothing is left to pay') : null;
  }
  /* @hub @card — asked too long before the hub heard of it, or while it was away, or before it was started: from a phone with no connection, or already sent by this same hub before an older copy of it was put back. Never
     sent; what became of it is looked up */
  function late(a) { const heard = a.hubAt || a.at; return heard - a.at > K.FRESH || Date.now() - heard > K.FRESH || a.at < began; }
  /* @hub @card — goes over everything whose end is not known: sends what is new, stops what is not wanted, looks up what was lost */
  function tick() {
    if (closed) return; if (Date.now() < last - 1000) { began = Math.min(began, Date.now()); looks.clear(); stopped.clear(); owed.forEach(function (o) { o.next = 0; }); } last = Date.now();   /* the hub's clock was set back: every wait begins again */
    read(); const all = Array.from(s.asks.values());
    all.filter(K.open).forEach(function (a) {
      if (busy.has(a.ask)) { if (a.stop && a.kind === 'pay' && a.state === 'sent' && busy.get(a.ask) && !(Date.now() - stopped.get(a.ask) < repeat)) { stopped.set(a.ask, Date.now()); hush(a.reader); } return; }   /* told again until it ended */
      const o = owed.get(a.ask); if (o) { if (o.next <= Date.now()) end(a, o.x); return; }
      if (a.state === 'asked') {
        if (a.kind === 'pay' && a.practice !== !!mode && opts.readers.length) { say(a, a.practice ? 'no' : 'unknown', { order: orderOf(a.ask), why: a.practice ? 'it was a practice card. No card was charged' : 'this card was asked for on another set-up of the hub. Look in your card account whether it was charged' }); return; }
        if (a.kind === 'pay' && a.at < began && a.at > began - 60000 && (a.hubAt || a.at) >= began - 1000) soon.add(a.ask);   /* a register that is a little slow, right after a start: settled at once, below */
        const id = orderOf(a.ask); if (late(a) && !(a.stop && a.kind === 'back')) { say(a, 'unknown', { order: id, why: a.kind === 'back' ? 'The hub heard of this too late and sent nothing now. Look in your card account whether the money went back before' : 'The hub heard of this too late to send it. It asks the card company whether it was charged before' }); return; }
        const no = why(a, all); if (no) { say(a, 'no', { why: no }); return; } if (a.kind === 'pay' && stopping.has(a.reader) && Date.now() - (a.hubAt || a.at) > 45000) { say(a, 'no', { why: 'the reader did not answer. Is it on and connected? No card was charged' }); return; } if (a.kind === 'pay' && (stopping.has(a.reader) || Array.from(busy.values()).indexOf(a.reader) >= 0)) return;
        if (!say(a, 'sent', { order: id })) return;   /* nothing is sent that is not written down first */
        if (a.kind === 'pay') run(a, function () { return driver.charge({ order: id, cents: a.cents + a.tip, reader: a.reader }); }, a.reader);
        else { const p = all.find(function (y) { return y.kind === 'pay' && y.pay === a.pay && y.state === 'paid'; }), c = checks.view().byId.get(a.check), was = p && (p.got == null ? p.cents + p.tip : p.got), before = c.refunds.some(function (r) { return r.pay === a.pay; }); if (p && p.practice !== !!mode) { end(a, { state: 'no', why: p.practice ? 'that was a practice card, so there is nothing to give back' : 'that card was charged on another set-up of this hub. Give it back in your card account' }); return; } run(a, function () { return p ? driver.back({ order: p.order, ref: p.ref, cents: a.cents + a.tip, whole: !before && a.cents + a.tip === was }) : { state: 'no', why: 'that payment is not known to the reader' }; }); }
        return;
      }
      const word = a.settle && (a.settle.charged ? { state: 'paid', cents: a.settle.cents == null ? undefined : a.settle.cents, why: 'settled by a manager: ' + a.settle.note } : { state: 'no', why: 'settled by a manager: ' + a.settle.note }), over = Date.now() - since(a) > never;
      if (word && a.kind === 'back') { end(a, word); return; } const l = looks.get(a.ask), fresh = a.settle && (!l || l.settle !== a.settle); if (l && l.next > Date.now() && !fresh) return; looks.set(a.ask, { n: (l && !fresh ? l.n : 0) + 1, next: 0, settle: a.settle });
      const other = a.kind === 'pay' && a.practice !== !!mode; if (other && a.practice) { end(a, { state: 'no', why: 'it was a practice card. No card was charged' }); return; }
      if (a.kind === 'back') { if (a.state !== 'unknown') end(a, { state: 'unknown', why: 'The hub was away when the card company answered. Look in your card account whether the money went back' }); else looks.set(a.ask, { n: 99, next: Infinity }); return; }
      if (other) { if (word && (over || a.settle.charged)) { end(a, word); return; } if (!/another set-up/.test(a.why)) say(a, 'unknown', { why: 'this card was asked for on another set-up of the hub. Look in your card account whether it was charged' }); looks.set(a.ask, { n: 9, next: Date.now() + 5000, settle: a.settle }); return; }
      run(a, async function () { const just = soon.has(a.ask); if ((!l && a.state === 'sent') || just) await hush(a.reader); const ended = over || (just && !stopping.has(a.reader));   /* a hub that was away: the reader may still be asking */ let x; try { x = await driver.look(a.order); } catch (e) { x = null; } x = x || { state: 'unknown' };
        if (x.state === 'paid' || x.state === 'no') return x;   /* what the card company knows wins over anybody's word */ if (word && (over || a.settle.charged)) return word; return x.state === 'none' ? (ended ? { state: 'no', why: just ? 'the hub was just started. No card was charged. Ask again' : 'the card company never heard of it. No card was charged' } : { state: 'unknown', why: 'the card company has nothing yet' }) : x; });
    });
  }
  read(); { const l = opts.readers.map(function (r) { return Object.assign({ reader: r.reader, name: r.name }, r.practice ? { practice: true } : {}); }); if (JSON.stringify(s.readers) !== JSON.stringify(l)) write([{ type: 'card.readers', key: 'readers', payload: { list: l } }]); }
  const timer = setInterval(tick, opts.every || 1000); if (timer.unref) timer.unref(); tick();
  return { tick: tick, close: function () { closed = true; clearInterval(timer); } };
}
module.exports = { cardDesk: cardDesk, orderOf: orderOf, NEVER: NEVER };
