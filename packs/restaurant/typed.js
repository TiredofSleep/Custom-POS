/* @card @money @screen — a card somebody working types in at the register, for a guest whose card cannot be tapped or put in a reader, or who is on the phone (packs/restaurant/typed.js). The card company's own
   field stands in the register's box, the same one guests have on their phones (cardform.js), and the payment goes the same way (facts/pay.js): each box has a number of its own at the hub (card.link with
   `here`), good for this one check and dead when the box is closed. The register never has the card. What comes out of the field is a token: it goes to the hub, and is kept nowhere.
   What is kept on this device, until the end is known, is that a card was sent for a check: when the connection goes at that moment, nobody takes the same money again in cash */
(function () {
'use strict';
const R = window.R, LONG = 900000, QUIET = 45000; let on = null;   /* the box on this screen: {no, id, p, link, ask: the number of this press, sent, at, shut} */
/* @card @render — its part of the payment box: only for the whole of what is due, like a link */
R.typedPart = function (p) { return R.onlineCards() && R.checks().byId.get(p.id).sums.due === p.cents ? '<h2>No reader, or the ' + R.n.guest + ' is on the phone</h2><button style="width:100%;min-height:52px" data-do="typed">Type the card in</button><p class="soft">This usually costs more than a card that is tapped or put in a reader.</p>' : ''; };
/* @hub @card — asks the hub's door for cards: its answer, or null when none came */
async function ask(door, body) { try { const r = await fetch(R.cfg.hub.replace(/\/$/, '') + door, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) }); return r.ok ? await r.json() : null; } catch (e) { return null; } }
/* @card — a number nobody guesses, of so many bytes */
const secret = function (n) { return Array.from(crypto.getRandomValues(new Uint8Array(n)), function (b) { return b.toString(16).padStart(2, '0'); }).join(''); };
/* @card @money @storage — the presses whose end this device does not know: [{ask, link, check, cents, tip, ep: the hub it went to (one that is put back from a copy is another), off: the word that its number is dead, far: another hub was seen since}] */
const KEEP = function () { return 'custompos_restaurant_typed_' + R.cfg.station; }; let sent = null; const marks = function () { if (!sent) try { sent = JSON.parse(localStorage.getItem(KEEP()) || '[]'); } catch (e) { sent = []; } return sent; }, note = function (l) { sent = l; try { localStorage.setItem(KEEP(), JSON.stringify(l)); } catch (e) { /* only until this page is closed */ } }, unmark = function (id) { note(marks().filter(function (m) { return m.ask !== id; })); };
/* @card @backup — whether the hub cannot know any more: it was put back from a copy since, or it does not take the word that the number is dead. Then only the card company knows */
const other = function (m) { return !!m.far || m.ep !== R.st.epoch || !!(m.off && R.no.has(m.off)); };
/* @card @money @sync — lets go of what is known by now: the hub wrote the card down, so it shows by itself, or it has heard that the number is dead and this screen has read all there was before that, so no card
   was charged. A hub that was put back from a copy since then knows neither: that one stays until somebody looked */
const lost = function (m) { const u = m.off && R.st.log.get(m.off); const c = R.checks().byId.get(m.check); return !R.view('cards').byId.has(m.ask) && !(c && c.pays.some(function (y) { return y.pay === 'w' + m.ask; })) && !(u && u.pos && !m.far && m.ep === R.st.epoch && R.st.cursor >= u.pos); };
let next = 0;   /* when it is tried again */
/* @card @money @storage — keeps only those, and takes back the numbers of boxes that were closed while nobody was signed in */
function known() {
  if (R.st.epoch && marks().some(function (m) { return !m.far && m.ep !== R.st.epoch; })) note(marks().map(function (m) { return m.ep === R.st.epoch ? m : Object.assign({}, m, { far: true }); }));   /* kept in the mark: a hub that is put back again may get its first name back */
  const l = marks(); if (!l.length) return; const left = l.filter(lost); if (left.length !== l.length) note(left);
  shown(); if (R.who && !R.st.readOnly && !R.clockOff() && Date.now() > next && left.some(function (m) { return !m.off && !(on && on.ask === m.ask); })) { next = Date.now() + 10000; setTimeout(function () { note(marks().map(function (m) { if (m.off || (on && on.ask === m.ask) || !R.who) return m; const u = R.mine('card.unlink', { link: m.link }); return u ? Object.assign({}, m, { off: u.id }) : m; })); }, 0); }
}
/* @card @screen — an open box says what is so now */
function shown() { document.querySelectorAll('#box [data-unsaid]').forEach(function (e) { const m = marks().find(function (y) { return y.ask === e.dataset.unsaid; }), h = m && lost(m) ? line(m) : ''; if (!h) e.remove(); else if (e.dataset.other !== String(other(m))) e.outerHTML = h; }); }
/* @card @money — the cards sent for a check whose end nobody knows here, without the one in the box that is open; and that one's number */
R.unsaid = function (id) { return R.st ? marks().filter(function (m) { return m.check === id && lost(m) && !(on && on.ask === m.ask); }) : []; }; R.ownCard = function () { return on ? on.ask : ''; };
/* @card @money @render — one of them in words, and for all of a check: on the check and over the ways to pay */
function line(m) { const b = function (what, w) { return '<button style="margin:6px 6px 0 0" data-do="' + what + '" data-ask="' + R.esc(m.ask) + '">' + w + '</button>'; }; return '<p class="alert" style="margin:6px 0" data-unsaid="' + R.esc(m.ask) + '" data-other="' + other(m) + '">' + R.money(m.cents + m.tip) + ' may have been charged to a card that was typed in. ' + (other(m) ? 'The hub does not know any more. Look in your card account. ' + b('typednot', 'It was not charged') + b('typedyes', 'It was charged') : 'Wait for the hub\'s answer before you take other money for it.') + '</p>'; }
R.unsaidLines = function (id) { return R.unsaid(id).map(line).join(''); };
R.acts.typednot = function (d) { R.allowed('adjust', 'That card was not charged', function () { unmark(d.ask); R.draw(); }); };
/* @card @money @fact — somebody saw it in the card account: it goes onto the check under the number the hub would have given it, so it is there once whatever the hub still finds out */
R.acts.typedyes = function (d) { const m = marks().find(function (y) { return y.ask === d.ask; }), c = m && R.checks().byId.get(m.check); if (!c) return; R.allowed('adjust', R.money(m.cents + m.tip) + ' was charged', async function (p) { const e = await R.sure('check.pay', Object.assign({ id: m.check, by: p.id, pay: 'w' + m.ask, how: 'machine', cents: m.cents, tip: m.tip }, R.C.partyStamp(c)), p); if (e !== true) { const no = R.no.all().slice(-1)[0]; if (e === null || no) R.tell(e === null ? 'The hub does not answer. Try again.' : 'Not written down: ' + no.why + '.', true); return; } unmark(d.ask); const now = R.checks().byId.get(m.check); if (now.sums.unsent) R.send(now); R.draw(); }); };
/* @card @fact — the box is done with: its number is dead from now on, so nothing that was held up on the way can charge a card later */
function over() { const o = on; on = null; if (o) { o.shut(); dead(o); } }
/* @card @fact — takes its number back. A register that was locked meanwhile cannot; then it is over by itself within the hour */
function dead(o) { const u = R.who && R.mine('card.unlink', { link: o.link }); if (u) note(marks().map(function (m) { return m.link === o.link ? Object.assign({}, m, { off: u.id }) : m; })); }
/* @card @screen — an end that is said in a box of its own */
function end(words, buttons, bad) { over(); R.box('<p' + (bad ? ' class="alert" role="alert"' : ' role="status"') + ' style="font-size:19px">' + R.esc(words) + '</p><div class="row">' + buttons + '</div>'); }
/* @card @screen — opens it: a number at the hub first, then the card company's field */
R.acts.typed = async function () {
  const p = R.pay; if (!p || p.done || !R.stillDue()) return; if (!R.online) { R.tell('The hub cannot be reached, and this needs it.', true); return; } if (R.slow()) return;
  R.box('<h1>One moment…</h1>'); const mine = R.boxNo, link = secret(16), who = R.who.id, quit = function (why) { if (ok !== false) dead({ link: link }); if (why) R.box('<h1>Not now</h1><p>' + R.esc(why) + '</p><div class="row"><button class="go grow" data-do="payhow">Back</button></div>'); }; let ok = null; ok = await R.sure('card.link', { link: link, by: who, check: p.id, here: true }); const s = ok === true ? await ask('/v2/pay-state', { id: link }) : null;
  if (R.boxNo !== mine || !R.who || R.who.id !== who || R.pay !== p) { quit(); return; } if (ok === false) { quit(((R.no.all().slice(-1)[0] || {}).why || 'The hub did not take it') + '.'); return; } if (!s) { quit('The hub does not answer.'); return; } if (s.state !== 'open' || s.due !== p.cents) { if (!R.stillDue()) quit(); else quit(s.state === 'open' ? 'The bill was just changed. Look at it again.' : 'Cards cannot be typed in right now.'); return; }
  on = { ep: s.epoch, no: mine, id: p.id, p: p, link: link, ask: '', sent: false, at: Date.now(), busyAt: 0, shut: function () {} }; const me = on;
  me.shut = window.cardForm(document.getElementById('box'), { staff: true, where: R.checks().byId.get(p.id).kind === 'togo', field: s.field, practice: s.practice, tips: s.tips, had: s.grat ? s.gratWords : '', cents: p.cents, on: R.C.tipOn(R.checks().byId.get(p.id), p.cents, p.seat), shut: function () { on = null; dead(me); R.pay = p; R.payHow(); }, go: function (card, tip, say) { go(me, card, tip, say); } });
};
/* @card @money @hub — one press. The same number goes again after an answer that never came, so it is one payment however often it is pressed */
async function go(me, card, tip, say) {
  if (on !== me) return; if (!R.stillDue()) { if (R.pay === me.p) say(R.said, me.sent); else over(); return; } const again = me.sent; if (!me.ask) me.ask = secret(18); me.sent = true; me.say = say; me.busyAt = Date.now(); const mine = me.ask; if (!again) note(marks().concat({ ask: mine, link: me.link, check: me.id, cents: me.p.cents, tip: tip, ep: me.ep || R.st.epoch, off: '' })); const r = await ask('/v2/pay', { id: me.link, try: mine, due: me.p.cents, tip: tip, card: card, again: again, epoch: me.ep }); if (r && !r.ok && !r.wait) unmark(mine);   /* any other no is certain (facts/pay.js): that card was not charged */ if (on !== me || me.ask !== mine) return;
  if (r && r.ok) { R.sync(); return; } if (!r) { R.sync(); say('No answer. Look at the connection and press Charge again: it is the same payment and goes only once.', true); me.busyAt = 0; return; }
  me.busyAt = 0; if (r.wait) { say(plain(r.refused), true); return; } me.ask = ''; me.sent = false; if (!r.again) { say(plain(r.refused || 'That did not work.')); return; } over(); R.shut(); R.acts.pay(); R.tell(plain(r.refused), true);
}
/* @card @render — the hub speaks to a guest there; here somebody else reads it */
function plain(t) { return String(t).replace(/\bYour card\b/g, 'The card').replace(/\byour card\b/g, 'the card').replace(/ Please (ask us|pay at the restaurant)\./g, '').replace(/, or ask us\./, '.'); }
/* @card @screen — what became of the card, the moment the hub says it. A box that somebody else closed is forgotten */
const before = R.watch; R.watch = function () {
  if (before) before(); known(); if (!on) return; if (on.no !== R.boxNo) { const o = on; on = null; setTimeout(function () { dead(o); }, 0); return; } if (!on.ask) return; const a = R.view('cards').byId.get(on.ask), c = R.checks().byId.get(on.id), p = on.p, close = '<button class="go grow" data-do="shut">Close</button>';
  if (a && a.state === 'paid') { if (!c.pays.some(function (x) { return x.pay === a.pay; })) return; const got = a.got == null ? a.cents + a.tip : a.got; p.done = true; R.even = null; end((got < a.cents + a.tip ? 'The card had only ' + R.money(got) + '. ' : 'Paid ' + R.money(got) + '. ') + R.leftWords(c), R.payNext(c)); return; }
  if (a && a.state === 'no') { const say = on.say; on.ask = ''; on.sent = false; on.busyAt = 0; say('Not paid: ' + plain(a.why || 'declined') + (/[.!]$/.test(a.why) ? '' : '.') + ' Try again, or another card.'); return; }
  if (a && a.state === 'unknown') { end('Nobody knows yet whether the card was charged. The hub keeps asking the card company. Do not charge it again.', close, true); return; }
  if (on.busyAt && Date.now() - on.busyAt > QUIET) end('The hub has not said yet what became of the card. Do not charge it again. Look at the ' + R.n.check + ' when the connection is back.', close, true);
};
/* @card @screen @permission — the keys that go into the card company's field are not seen here, so for a quarter of an hour this screen counts as used */
const was = R.busyCard; R.busyCard = function () { return was() || !!(on && on.no === R.boxNo && Date.now() - on.at < LONG); };
})();
