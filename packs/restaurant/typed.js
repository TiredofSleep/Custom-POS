/* @card @money @screen — a card somebody working types in at the register, for a guest whose card cannot be tapped or put in a reader, or who is on the phone (packs/restaurant/typed.js). The card company's own
   field stands in the register's box, the same one guests have on their phones (cardform.js), and the payment goes the same way (facts/pay.js): each box has a number of its own at the hub (card.link with
   `here`), good for this one check and dead when the box is closed. The register never has the card. What comes out of the field is a token: it goes to the hub, and is kept nowhere */
(function () {
'use strict';
const R = window.R, LONG = 900000, QUIET = 45000; let on = null;   /* the box on this screen: {no, id, p, link, ask: the number of this press, sent, at, shut} */
/* @card @render — its part of the payment box: only for the whole of what is due, like a link */
R.typedPart = function (p) { return R.onlineCards() && R.checks().byId.get(p.id).sums.due === p.cents ? '<h2>No reader, or the guest is on the phone</h2><button style="width:100%;min-height:52px" data-do="typed">Type the card in</button><p class="soft">This usually costs more than a card that is tapped or put in a reader.</p>' : ''; };
/* @hub @card — asks the hub's door for cards: its answer, or null when none came */
async function ask(door, body) { try { const r = await fetch(R.cfg.hub.replace(/\/$/, '') + door, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) }); return r.ok ? await r.json() : null; } catch (e) { return null; } }
/* @card — a number nobody guesses, of so many bytes */
const secret = function (n) { return Array.from(crypto.getRandomValues(new Uint8Array(n)), function (b) { return b.toString(16).padStart(2, '0'); }).join(''); };
/* @card @fact — the box is done with: its number is dead from now on, so nothing that was held up on the way can charge a card later */
function over() { const o = on; on = null; if (o) { o.shut(); dead(o); } }
/* @card @fact — takes its number back. A register that was locked meanwhile cannot; then it is over by itself within the hour */
function dead(o) { if (R.who) R.mine('card.unlink', { link: o.link }); }
/* @card @screen — an end that is said in a box of its own */
function end(words, buttons, bad) { over(); R.box('<p' + (bad ? ' class="alert" role="alert"' : ' role="status"') + ' style="font-size:19px">' + R.esc(words) + '</p><div class="row">' + buttons + '</div>'); }
/* @card @screen — opens it: a number at the hub first, then the card company's field */
R.acts.typed = async function () {
  const p = R.pay; if (!p || p.done || !R.stillDue()) return; if (!R.online) { R.tell('The hub cannot be reached, and this needs it.', true); return; } if (R.slow()) return;
  R.box('<h1>One moment…</h1>'); const mine = R.boxNo, link = secret(16), who = R.who.id, no = function (why) { R.box('<h1>Not now</h1><p>' + R.esc(why) + '</p><div class="row"><button class="go grow" data-do="payhow">Back</button></div>'); }, ok = await R.sure('card.link', { link: link, by: who, check: p.id, here: true }), s = ok === true ? await ask('/v2/pay-state', { id: link }) : null;
  if (R.boxNo !== mine || !R.who || R.who.id !== who || R.pay !== p) return; if (ok === false) { no(((R.no.all().slice(-1)[0] || {}).why || 'The hub did not take it') + '.'); return; } if (!s) { no('The hub does not answer.'); return; } if (s.state !== 'open' || s.due !== p.cents) { if (R.stillDue()) no(s.state === 'open' ? 'The bill was just changed. Look at it again.' : 'Cards cannot be typed in right now.'); return; }
  on = { no: mine, id: p.id, p: p, link: link, ask: '', sent: false, at: Date.now(), busyAt: 0, shut: function () {} }; const me = on;
  me.shut = window.cardForm(document.getElementById('box'), { staff: true, field: s.field, practice: s.practice, tips: s.tips, had: s.grat ? s.gratWords : '', cents: p.cents, shut: function () { on = null; dead(me); R.pay = p; R.payHow(); }, go: function (card, tip, say) { go(me, card, tip, say); } });
};
/* @card @money @hub — one press. The same number goes again after an answer that never came, so it is one payment however often it is pressed */
async function go(me, card, tip, say) {
  if (on !== me) return; if (!R.stillDue()) { if (R.pay === me.p) say(R.said); else over(); return; } const again = me.sent; if (!me.ask) me.ask = secret(18); me.sent = true; me.say = say; me.busyAt = Date.now(); const mine = me.ask, r = await ask('/v2/pay', { id: me.link, try: mine, due: me.p.cents, tip: tip, card: card, again: again }); if (on !== me || me.ask !== mine) return;
  if (r && r.ok) { R.sync(); return; } if (!r) { R.sync(); say('No answer. Look at the connection and press Charge again: it is the same payment and goes only once.'); me.busyAt = 0; return; }
  me.busyAt = 0; if (r.wait) { say(plain(r.refused)); return; } me.ask = ''; me.sent = false; if (!r.again) { say(plain(r.refused || 'That did not work.')); return; } over(); R.shut(); R.acts.pay(); R.tell(plain(r.refused), true);
}
/* @card @render — the hub speaks to a guest there; here somebody else reads it */
function plain(t) { return String(t).replace(/\bYour card\b/g, 'The card').replace(/\byour card\b/g, 'the card').replace(/ Please (ask us|pay at the restaurant)\./g, ''); }
/* @card @screen — what became of the card, the moment the hub says it. A box that somebody else closed is forgotten */
const before = R.watch; R.watch = function () {
  if (before) before(); if (!on) return; if (on.no !== R.boxNo) { const o = on; on = null; setTimeout(function () { dead(o); }, 0); return; } if (!on.ask) return; const a = R.view('cards').byId.get(on.ask), c = R.checks().byId.get(on.id), p = on.p, close = '<button class="go grow" data-do="shut">Close</button>';
  if (a && a.state === 'paid') { if (!c.pays.some(function (x) { return x.pay === a.pay; })) return; const got = a.got == null ? a.cents + a.tip : a.got; p.done = true; R.even = null; end((got < a.cents + a.tip ? 'The card had only ' + R.money(got) + '. ' : 'Paid ' + R.money(got) + '. ') + R.leftWords(c), R.payNext(c)); return; }
  if (a && a.state === 'no') { const say = on.say; on.ask = ''; on.sent = false; on.busyAt = 0; say('Not paid: ' + plain(a.why || 'declined') + (/[.!]$/.test(a.why) ? '' : '.') + ' Try again, or another card.'); return; }
  if (a && a.state === 'unknown') { end('Nobody knows yet whether the card was charged. The hub keeps asking the card company. Do not charge it again.', close, true); return; }
  if (on.busyAt && Date.now() - on.busyAt > QUIET) end('The hub has not said yet what became of the card. Do not charge it again. Look at the check when the connection is back.', close, true);
};
/* @card @screen @permission — the keys that go into the card company's field are not seen here, so for a quarter of an hour this screen counts as used */
const was = R.busyCard; R.busyCard = function () { return was() || !!(on && on.no === R.boxNo && Date.now() - on.at < LONG); };
})();
