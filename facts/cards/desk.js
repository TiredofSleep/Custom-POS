'use strict';
/* @hub @card @money — THE CARD DESK: the hub's own hands on the card readers (facts/cards/desk.js). It reads what was asked (facts/modules/cards.js), sends each to its reader once, and writes down
   what came of it, together with the payment on the check. Three things it never does: charge one ask twice, charge an old one, or say how one ended without knowing. What is sent is written down
   before it is sent, so a hub that was switched off in the middle asks the card company what became of it, and does not charge again. A `driver` talks to the readers (practice.js, cardpointe.js):

     charge({order, cents, reader})   → {state: 'paid', cents, brand, last4, ref} | {state: 'no', why} | {state: 'unknown', why}
     stop(reader)                     the reader stops waiting for a card
     look(order)                      → the same three, or {state: 'none'}: the card company never heard of it
     back({order, ref, cents, whole}) → {state: 'paid', ref} | {state: 'no', why} | {state: 'unknown', why}

   A charge with hold: true only holds the money. Then, at closing:
     take({order, ref, cents})        takes it, tip included → {state: 'paid', cents} | no | unknown. One approval is taken once, however often this is asked
     taken({order, ref})              → {state: 'paid', cents} | no, with gone: true when it was cancelled | unknown | {state: 'none'}: still only held
   and back({..., held: true}) lets go of it: nothing was charged, so nothing is given back */
const K = require('../modules/cards'), C = require('../modules/checks');
const NEVER = 180000, REPEAT = 4000, DAY = 86400000;   /* a reader waits for a card at most this long: only after it does "never heard of it" mean that nothing was charged */
/* @hub @card — the name the card company knows an ask by. It is made from the ask alone, so a hub that was put back from an older copy, and heard of this ask again from the register, looks up the
   same one */
function orderOf(ask) { return 'CP' + require('crypto').createHash('sha256').update(String(ask)).digest('hex').slice(0, 17).toUpperCase(); }
/* @hub @card @clock — the last moment before now that the shop's own clock showed this minute of the day. A time zone nobody knows counts as UTC */
function lastClose(now, at, tz) { let p; const f = function (z) { return new Intl.DateTimeFormat('en-US', { timeZone: z, hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date(now)); }; try { p = f(tz); } catch (e) { p = f('UTC'); } const n = function (k) { return +p.find(function (x) { return x.type === k; }).value; }; return Math.floor(now / 60000) * 60000 - ((n('hour') * 60 + n('minute') - at + 1440) % 1440) * 60000; }
/* @hub @card — opts: hub, write (the hub's own voice, facts/server.js), driver, readers: [{reader, name, practice?}], tell (the operator), never, hang (the longest a reader may keep the hub waiting, in ms), again (when to look again, in ms), repeat (how often a reader is told to stop, in ms) */
function cardDesk(opts) {
  const hub = opts.hub, write = opts.write, driver = opts.driver, never = opts.never == null ? NEVER : opts.never, again = opts.again || [3000, 10000, 30000, 60000, 120000], tell = opts.tell || function () {};
  const busy = new Map(), looks = new Map(), stopped = new Map(), stopping = new Map(), first = new Map(), soon = new Set(), hang = opts.hang || 240000, told = new Set(), owed = new Map(), checks = C.live(), repeat = opts.repeat || REPEAT, play = new Set(opts.readers.filter(function (r) { return r.practice; }).map(function (r) { return r.reader; }));
  const mode = opts.readers.length ? play.size > 0 : null;   /* whether these readers charge nobody; null when there are none */
  let slips = null, began = Date.now(), last = began, at = 0, list = null, closed = false, s = K.INC.init();   /* owed: an ending that is known and could not be saved yet */
  /* @hub @card — everything new since the last time, for the checks and for what was asked. The hub's own order is right for both: its word on an ask always comes after the ask */
  function read() { const all = hub.facts(); if (all !== list && all.length < at) { at = 0; s = K.INC.init(); } list = all; if (all.length > at) { const l = all.slice(at); at = all.length; checks.feed(l); l.forEach(function (e) { if (e.aggregate === K.AGG) K.INC.step(s, e); else if (e.type === 'settings.set' && e.payload.set.slipTips) slips = e.payload.set.slipTips; }); } }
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
    if (!had || had.how !== 'reader') more.push({ type: 'check.pay', key: a.check, actor: a.by, payload: Object.assign({ id: a.check, by: a.by, pay: had ? 'k' + a.order : a.pay, how: 'reader', cents: cents, tip: got - cents }, a.seat ? { seat: a.seat } : {}, toy(a) ? { practice: true } : {}, a.hold ? { hold: true } : {}) });
    const wait = c ? c.lines.filter(function (l) { return !l.sentAt && !l.off && !l.held; }).map(function (l) { return l.line; }) : []; if (wait.length) more.push({ type: 'check.send', key: a.check, actor: a.by, payload: { id: a.check, by: a.by, lines: wait.slice(0, 200) } });
    return say(a, 'paid', Object.assign({}, x, { cents: got }), more);
  }
  /* @hub @card @refund — the money is on its way back to the card: written on the check, once */
  function back(a, x) { read(); const c = checks.view().byId.get(a.check), had = c && c.refunds.find(function (r) { return r.refund === a.ask; }), more = c && had && had.pay === a.pay ? [] : [{ type: 'check.refund', key: a.check, actor: a.by, payload: Object.assign({ id: a.check, pay: a.pay, refund: had ? 'k' + a.order : a.ask, cents: a.cents, tip: a.tip, reason: a.reason }, a.forgive ? { forgive: a.forgive } : {}) }], p = held(a); if (p && !left(a, p)) more.push({ type: 'card.took', key: p.ask, payload: { ask: p.ask, state: 'paid', cents: 0 } }); else if (p) more.push.apply(more, thaw(a)); return say(a, 'paid', x, more); }
  /* @hub @card — the card that is only held, which an ask gives something back of; null when it was taken, or is none */
  function held(a) { return Array.from(s.asks.values()).find(function (y) { return K.onHold(y) && y.check === a.check && y.pay === a.pay; }) || null; }
  /* @hub @card @money — what a card that is held still has to give, tip included; less, when it is said, what an ask gives back */
  function owes(a) { const c = checks.view().byId.get(a.check), p = c && c.pays.find(function (y) { return y.how === 'reader' && (y.pay === a.pay || y.pay === 'k' + a.order); }); return p ? { check: c, pay: p, cents: c.refunds.reduce(function (n, r) { return r.pay === p.pay ? n - r.cents - r.tip : n; }, p.cents + p.tip) } : null; }
  /* @hub @card @refund — what is left to take of a held card once this ask is through */
  function left(a, p) { const o = owes(p); return o ? o.cents - (o.check.refunds.some(function (r) { return r.refund === a.ask; }) ? 0 : a.cents + a.tip) : 0; }
  /* @hub @card — the hub's word on taking a held card: whether its tip is final goes with it */
  function took(a, state, x, more) { const p = { ask: a.ask, state: state }; if (x && x.cents != null) p.cents = x.cents; if (x && x.over) p.over = x.over; if (x && x.why) p.why = String(x.why).slice(0, 200); const ok = write((more || []).concat([{ type: 'card.took', key: a.ask, payload: p }])); read(); return ok; }
  /* @hub @card @money — takes a card that was held, once it is time: a manager closed the slips, or the shop's own hour of closing went by. What the card company has is looked at before anything is sent, also the first time */
  function take(a, all) {
    if (busy.has(a.ask) || all.some(function (y) { return y.kind === 'back' && y.check === a.check && y.pay === a.pay && K.open(y); })) return; const o = owes(a), now = Date.now(); if (!o) return;
    if (a.took === '' || a.took === 'no') {
      if (!a.close && !((a.tookAt || a.endAt) < (slips ? lastClose(now, slips.at, slips.tz) : now - DAY))) return; if (o.cents <= 0) { took(a, 'paid', { cents: 0 }, [final(a, o)]); return; }
      if (mode === null && !a.practice) { took(a, 'no', { why: 'no card reader is connected to the hub. Take it in your card account, or connect one' }); return; } if (a.practice !== !!mode) { if (a.practice) took(a, 'paid', { cents: o.cents }, [final(a, o)]); else took(a, 'no', { why: 'this card was held on another set-up of the hub. Take it in your card account' }); return; }
      if (!took(a, 'sent', { cents: o.cents }, [final(a, o)])) return; looks.delete('take ' + a.ask);
    }
    const l = looks.get('take ' + a.ask); if (l && l.next > now) return; looks.set('take ' + a.ask, { n: (l ? l.n : 0) + 1, next: now + again[Math.min(l ? l.n : 0, again.length - 1)] }); if (a.practice !== !!mode) { if (a.practice) ended(a, o, { state: 'paid', cents: o.cents }); else ended(a, o, a.word ? word(a, o) : { state: 'unknown', why: 'this card was held on another set-up of the hub. Look in your card account' }); return; }
    const x = { order: a.order, ref: a.ref, cents: o.cents }; busy.set(a.ask, ''); let t = null; const limit = new Promise(function (ok) { t = setTimeout(function () { ok({ state: 'unknown', why: 'the card company did not answer' }); }, hang); if (t.unref) t.unref(); });
    Promise.race([Promise.resolve().then(function () { return driver.taken(x); }).then(function (y) { return y && y.state === 'none' ? (closed ? null : a.word && !a.word.charged ? word(a, o) : driver.take(x)) : y; }), limit]).catch(function (e) { return { state: 'unknown', why: 'no answer: ' + String((e && e.message) || e).slice(0, 80) }; }).then(function (y) { clearTimeout(t); busy.delete(a.ask); if (closed) return; ended(a, o, a.word && !(y && (y.state === 'paid' || y.state === 'no')) ? word(a, o) : y || { state: 'unknown' }); });
  }
  /* @hub @card @permission — a manager looked up what became of a card that was being taken. What the card company knows wins over it */
  function word(a, o) { return a.word.charged ? { state: 'paid', cents: a.word.cents == null ? o.cents : a.word.cents } : { state: 'no', why: 'a manager looked it up: it was not taken' }; }
  /* @hub @card @refund — before anything is given back on a card that is held, the card company is asked whether it still is. Then: less is taken and nothing is sent (a part), or it is let go of (all of it);
     or it was taken after all, and that is written down first and the money really sent back */
  function giveLess(a, h, whole) {
    const x = { order: h.order, ref: h.ref, cents: owes(h).cents }, other = h.practice !== !!mode; if (!owes(h).pay.taken && !write([final(h, owes(h))])) return; read();   /* nobody types a tip while the card company is asked */ busy.set(a.ask, ''); const limit = new Promise(function (ok) { const t = setTimeout(function () { ok(null); }, hang); if (t.unref) t.unref(); });
    Promise.race([Promise.resolve().then(function () { return other ? (h.practice ? { state: 'none' } : null) : driver.taken(x); }), limit]).catch(function () { return null; }).then(function (y) {
      busy.delete(a.ask); if (closed) return; const o = owes(h), s1 = y && y.state; if (s1 === 'paid') { ended(h, o, y); return; }   /* the next look finds it taken, and sends the money back */ if (s1 === 'no' && y.gone) { end(a, whole ? { state: 'paid' } : { state: 'no', why: 'that card was let go of at the card company: nothing was charged' }); return; }
      if (s1 !== 'none') { end(a, { state: 'no', why: 'the card company does not say whether that card was charged already, so nothing was given back. Try again' }); return; } if (!whole || h.practice !== !!mode) { end(a, { state: 'paid' }); return; }
      if (!say(a, 'sent', { order: orderOf(a.ask) }, o.pay.taken ? [] : [final(h, o)])) return; run(a, function () { return driver.back({ order: h.order, ref: h.ref, cents: a.cents + a.tip, whole: true, held: true }); });
    });
  }
  /* @hub @card @refund — all of a held card was to be let go, and the answer was lost: what the card company has now says whether it was */
  function letGo(a, h) {
    const l = looks.get(a.ask); if (l && l.next > Date.now()) return; looks.set(a.ask, { n: (l ? l.n : 0) + 1, next: Date.now() + again[Math.min(l ? l.n : 0, again.length - 1)] }); const x = { order: h.order, ref: h.ref, cents: owes(h).cents };
    run(a, function () { return Promise.resolve(driver.taken(x)).then(function (y) { const s1 = y && y.state; return s1 === 'no' && y.gone ? { state: 'paid' } : s1 === 'none' ? { state: 'no', why: 'the card was not let go of. It is still held' } : { state: 'unknown', why: (y && y.why) || 'no answer' }; }); });
  }
  /* @hub @card @fact — a held card's tip is final from here on, or, with off, not any more */
  function final(a, o, off) { return { type: 'check.take', key: a.check, payload: Object.assign({ id: a.check, pay: o.pay.pay }, off ? { off: true } : {}) }; }
  /* @hub @card @money — what came of taking one. When the card company took another sum than was asked, the check says what it took: the tip first, then the payment */
  function ended(a, o, x) {
    if (x.state === 'no') { if (took(a, 'no', x, [final(a, o, true)])) { looks.delete('take ' + a.ask); tell({ kind: 'card-not-taken', key: 'take:' + a.ask, note: 'A card that was held could not be taken. It is under Card slips.' }); } return; } if (x.state !== 'paid') { const why = String(x.why || 'the card company gave no answer').slice(0, 200), l = looks.get('take ' + a.ask); if (a.took !== 'unknown' || a.tookWhy !== why) took(a, 'unknown', { cents: o.cents, why: why }); if (l && l.n === 3) tell({ kind: 'card-not-known', key: 'take:' + a.ask, note: 'Nobody knows yet whether a card that was held was taken. It is under Card slips. The hub keeps asking.' }); return; }
    const got = x.cents == null ? o.cents : x.cents, more = [], c = o.check, given = o.pay.cents + o.pay.tip - o.cents, over = Math.max(0, Math.min(given, got - o.cents)), off = got - o.cents - over, back = c.refunds.reduce(function (n, r) { return r.pay === o.pay.pay ? n + r.tip : n; }, 0), tip = Math.max(back, o.pay.tip + off), rest = -off - (o.pay.tip - tip);
    if (tip !== o.pay.tip) more.push({ type: 'check.tip', key: a.check, actor: a.by, payload: { id: a.check, by: a.by, pay: o.pay.pay, tip: tip } }); if (rest > 0) more.push({ type: 'check.refund', key: a.check, actor: a.by, payload: { id: a.check, pay: o.pay.pay, refund: 't' + a.order, cents: rest, tip: 0, reason: 'The card gave less' } });
    if (took(a, 'paid', { cents: got, over: over, why: off || over ? 'the card gave $' + (got / 100).toFixed(2) + ', not $' + (o.cents / 100).toFixed(2) : '' }, more.concat(o.pay.taken ? [] : [final(a, o)]))) { looks.delete('take ' + a.ask); if (off || over) tell({ kind: 'card-took-other', key: 'take:' + a.ask, note: 'The card company took another sum than was asked. The check says what it took.' }); }
  }
  /* @hub @card — what an answer means for an ask. An answer nobody can read is not a no */
  function end(a, x) {
    if (x && x.state === 'paid' && a.kind === 'pay' && x.cents === 0) x = { state: 'unknown', why: 'approved for nothing' }; const s = x && x.state; let ok; if (s === 'paid') ok = a.kind === 'pay' ? paid(a, x) : back(a, x); else if (s === 'no') ok = say(a, 'no', x, a.kind === 'back' ? thaw(a) : []); else ok = a.state === 'unknown' || say(a, 'unknown', { why: (x && x.why) || 'the card company gave no answer' });
    if ((s === 'paid' || s === 'no') && !ok) { const o = owed.get(a.ask) || { n: 0 }; owed.set(a.ask, { x: x, n: o.n + 1, next: Date.now() + Math.min(10000, again[Math.min(o.n, again.length - 1)]) }); tell({ kind: 'card-not-written', key: 'card:' + a.ask, note: 'The hub could not write down how a card payment ended. It keeps the answer and tries again by itself.' }); return; }   /* known, only not saved: nobody is asked again */
    if (s === 'paid' || s === 'no') { looks.delete(a.ask); owed.delete(a.ask); stopped.delete(a.ask); } else { const l = looks.get(a.ask) || { n: 0 }, over = since(a) + never + 100, next = Date.now() + again[Math.min(l.n, again.length - 1)]; looks.set(a.ask, Object.assign({}, l, { next: over > Date.now() ? Math.min(next, over) : next })); if (!told.has(a.ask)) { told.add(a.ask); tell({ kind: 'card-unknown', key: 'card:' + a.ask, note: 'Nobody knows yet whether a card was charged. The hub keeps asking the card company.' }); } }
  }
  /* @hub @card @refund — a held card that was not let go after all: its tip may be written again */
  function thaw(a) { const p = held(a), o = p && owes(p); return o && o.pay.taken ? [final(p, o, true)] : []; }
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
        const id = orderOf(a.ask); const hold = a.kind === 'back' ? held(a) : null; if (late(a) && !hold && !(a.stop && a.kind === 'back')) { say(a, 'unknown', { order: id, why: a.kind === 'back' ? 'The hub heard of this too late and sent nothing now. Look in your card account whether the money went back before' : 'The hub heard of this too late to send it. It asks the card company whether it was charged before' }); return; }
        const no = why(a, all); if (no) { end(a, { state: 'no', why: no }); return; } if (a.kind === 'pay' && stopping.has(a.reader) && Date.now() - (a.hubAt || a.at) > 45000) { say(a, 'no', { why: 'the reader did not answer. Is it on and connected? No card was charged' }); return; } const whole = hold && left(a, hold) <= 0;
        if (hold && (hold.took === 'sent' || hold.took === 'unknown')) { end(a, { state: 'no', why: 'that card is being taken at this moment. Try again in a minute' }); return; } if (hold) { giveLess(a, hold, whole); return; }
        if (a.kind === 'pay' && (stopping.has(a.reader) || Array.from(busy.values()).indexOf(a.reader) >= 0)) return;
        if (!say(a, 'sent', { order: id })) return;   /* nothing is sent that is not written down first */
        if (a.kind === 'pay') run(a, function () { return driver.charge(Object.assign({ order: id, cents: a.cents + a.tip, reader: a.reader }, a.hold ? { hold: true } : {})); }, a.reader);
        else { const p = all.find(function (y) { return y.kind === 'pay' && y.pay === a.pay && y.state === 'paid'; }), c = checks.view().byId.get(a.check), after = p && p.hold, was = p && (after ? p.tookCents : p.got == null ? p.cents + p.tip : p.got), o = p && owes(p), before = after ? o.cents !== was : c.refunds.some(function (r) { return r.pay === a.pay; }); if (p && p.practice !== !!mode) { end(a, { state: 'no', why: p.practice ? 'that was a practice card, so there is nothing to give back' : 'that card was charged on another set-up of this hub. Give it back in your card account' }); return; } run(a, function () { return p ? driver.back({ order: p.order, ref: p.ref, cents: a.cents + a.tip, whole: !before && a.cents + a.tip === was, held: false }) : { state: 'no', why: 'that payment is not known to the reader' }; }); }
        return;
      }
      const word = a.settle && (a.settle.charged ? { state: 'paid', cents: a.settle.cents == null ? undefined : a.settle.cents, why: 'settled by a manager: ' + a.settle.note } : { state: 'no', why: 'settled by a manager: ' + a.settle.note }), over = Date.now() - since(a) > never;
      if (word && a.kind === 'back') { end(a, word); return; } if (a.kind === 'back' && held(a)) { letGo(a, held(a)); return; } const l = looks.get(a.ask), fresh = a.settle && (!l || l.settle !== a.settle); if (l && l.next > Date.now() && !fresh) return; looks.set(a.ask, { n: (l && !fresh ? l.n : 0) + 1, next: 0, settle: a.settle });
      const other = a.kind === 'pay' && a.practice !== !!mode; if (other && a.practice) { end(a, { state: 'no', why: 'it was a practice card. No card was charged' }); return; }
      if (a.kind === 'back') { if (a.state !== 'unknown') end(a, { state: 'unknown', why: 'The hub was away when the card company answered. Look in your card account whether the money went back' }); else looks.set(a.ask, { n: 99, next: Infinity }); return; }
      if (other) { if (word && (over || a.settle.charged)) { end(a, word); return; } if (!/another set-up/.test(a.why)) say(a, 'unknown', { why: 'this card was asked for on another set-up of the hub. Look in your card account whether it was charged' }); looks.set(a.ask, { n: 9, next: Date.now() + 5000, settle: a.settle }); return; }
      run(a, async function () { const just = soon.has(a.ask); if ((!l && a.state === 'sent') || just) await hush(a.reader); const ended = over || (just && !stopping.has(a.reader));   /* a hub that was away: the reader may still be asking */ let x; try { x = await driver.look(a.order); } catch (e) { x = null; } x = x || { state: 'unknown' };
        if (x.state === 'paid' || x.state === 'no') return x;   /* what the card company knows wins over anybody's word */ if (word && (over || a.settle.charged)) return word; return x.state === 'none' ? (ended ? { state: 'no', why: just ? 'the hub was just started. No card was charged. Ask again' : 'the card company never heard of it. No card was charged' } : { state: 'unknown', why: 'the card company has nothing yet' }) : x; });
    });
    Array.from(s.asks.values()).filter(K.onHold).forEach(function (a) { take(a, Array.from(s.asks.values())); });
  }
  read(); { const l = opts.readers.map(function (r) { return Object.assign({ reader: r.reader, name: r.name }, r.practice ? { practice: true } : {}); }); if (JSON.stringify(s.readers) !== JSON.stringify(l)) write([{ type: 'card.readers', key: 'readers', payload: { list: l } }]); }
  const timer = setInterval(tick, opts.every || 1000); if (timer.unref) timer.unref(); tick();
  return { tick: tick, close: function () { closed = true; clearInterval(timer); } };
}
module.exports = { cardDesk: cardDesk, lastClose: lastClose, orderOf: orderOf, NEVER: NEVER };
