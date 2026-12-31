/* @card @sms @screen — a check paid on the guest's own phone: a link to that one check, as a code to scan at the table or as a text (packs/restaurant/link.js). What the guest sees is bill.html; the card is
   typed there into the card company's own field, and the payment comes onto the check by itself (facts/pay.js) */
(function () {
'use strict';
const R = window.R, esc = R.esc, ASK = 'May we text you a link to your bill at this number? Message and data rates may apply. Reply STOP to stop.'; let texts = false, open = null;   /* open: the check whose box is on this screen: {check, link} */
/* @card — whether this hub takes cards on guests' phones: 'live', 'practice' or empty */
R.onlineCards = function () { return R.view('cards').online; };
/* @card @render — its part of the payment box: only for the whole of what is due */
R.linkPart = function (p) { return R.onlineCards() && R.checks().byId.get(p.id).sums.due === p.cents ? '<h2>On the ' + R.n.guest + '\'s phone</h2><button style="width:100%;min-height:52px" data-do="paylink">Show a code, or text a link</button>' : ''; };
/* @card @hub — the address of a link */
const address = function (l) { return R.cfg.hub.replace(/\/$/, '') + '/pay/' + l; };
/* @sms @hub — asks the hub one thing about texts */
async function ask(door, body) { const r = await fetch(R.cfg.hub.replace(/\/$/, '') + door, { method: 'POST', headers: { 'content-type': 'application/json', 'x-custompos-token': R.st.accessToken }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) }); return r.json(); }
/* @card @fact @screen — the link of a check: the one it has, or a new one the hub has written down */
R.acts.paylink = async function () {
  const id = R.ui.check, have = Array.from(R.view('cards').links.values()).filter(function (l) { return l.check === id && !l.off && !l.here && l.at > Date.now() - 86400000; }).pop(); let link = have && have.link; if (!R.online) { R.tell('The hub cannot be reached, and this needs it.', true); return; }
  if (!link) { link = Array.from(crypto.getRandomValues(new Uint8Array(16)), function (b) { return b.toString(36).padStart(2, '0'); }).join('').slice(0, 32); R.box('<h1>One moment…</h1>'); const mine = R.boxNo, ok = await R.sure('card.link', { link: link, by: R.who.id, check: id }); if (R.boxNo !== mine) return; if (ok !== true) { R.box('<h1>No link</h1><p>' + (ok === null ? 'The hub does not answer.' : esc((R.no.all().slice(-1)[0] || {}).why || 'The hub did not take it') + '.') + '</p><button data-do="shut">Close</button>'); return; } }
  try { texts = !!(await ask('/v2/text-status', { keys: [] })).on; } catch (e) { texts = false; } if (!R.who || R.ui.check !== id) return; show(id, link);
};
/* @card @screen — the code, the text, and what became of it */
function show(id, link) {
  let q = ''; try { q = R.qr(address(link)); } catch (e) { /* too long for a code: the address is there in words */ } const c = R.checks().byId.get(id), play = R.onlineCards() === 'practice', far = /^https:/.test(R.cfg.hub);
  R.box('<h1>' + R.money(c.sums.due) + ' on the ' + R.n.guest + '\'s phone</h1>' + (play ? '<p class="alert">Practice: no card is charged.</p>' : '') + (q ? '<p>The ' + R.n.guest + ' points the camera at this' + (R.tipless ? '' : ', picks a tip') + ' and pays.</p><div style="width:210px;margin:0 auto">' + q + '</div>' : '') + '<p class="soft" style="overflow-wrap:anywhere">' + esc(address(link)) + '</p>' + (far ? '' : '<p class="alert">This address works only on this network.</p>') + (texts ? '<form data-form="paytext"><label>Or text it. The ' + R.n.guest + '\'s number<input name="phone" type="tel" required maxlength="30" autocomplete="off"></label><label class="tick"><input type="checkbox" name="yes" required>I asked: “' + esc(ASK) + '” and they said yes</label><button style="margin-top:8px">Text the link</button></form>' : '') + '<p id="linkSay" role="status" style="font-size:19px"></p><div class="row"><button class="bad" data-do="linkoff" data-link="' + esc(link) + '">Take the link back</button><button class="go grow" data-do="shut">Close</button></div><p class="soft">You can close this. The payment comes onto the ' + R.n.check + ' by itself.</p>'); open = { check: id, link: link, no: R.boxNo }; R.watch();
}
/* @sms @customer @permission — texts it once the guest said yes, and keeps those words with the text */
R.forms.paytext = async function (f) {
  const o = open, phone = f.phone.value.trim(), c = o && R.checks().byId.get(o.check); if (!c || !f.yes.checked) return; const b = f.querySelector('button'); b.disabled = true; let r; try { r = await ask('/v2/text', { key: 'pay:' + o.link + ':' + phone.replace(/\D/g, ''), kind: 'pay', to: phone, body: 'Your bill at ' + (R.set().bizName || 'the restaurant') + ': ' + address(o.link), agreed: { at: Date.now(), how: R.tipless ? 'asked at the counter' : 'asked at the table', by: R.who ? R.who.name : '', words: ASK } }); } catch (e) { r = { status: 'unknown', why: 'no answer' }; }
  b.disabled = false; const well = /^(sent|delivered)$/.test(r.status); R.tell(well ? 'Texted. It can take a moment to arrive.' : r.status === 'unknown' ? 'Nobody knows whether that text went out. Ask the ' + R.n.guest + ', or let them scan the code.' : 'Not texted: ' + (r.why || r.refused || 'it did not work') + '.', !well);
};
/* @sms @hub — the same door for other pages (packs/store/orders.js) */
R.askHub = ask;
R.acts.linkoff = function (d) { if (R.mine('card.unlink', { link: d.link })) { R.shut(); R.tell('That link does not work any more.'); } };
/* @card @screen — keeps the box true while the guest pays */
const before = R.watch; R.watch = function () {
  if (before) before(); const el = document.getElementById('linkSay'); if (!open || !el || open.no !== R.boxNo) return; const l = R.view('cards').asks.filter(function (a) { return a.link === open.link; }), a = l[l.length - 1], c = R.checks().byId.get(open.check), t = !a ? '' : a.state === 'paid' ? 'Paid: ' + R.money(a.got == null ? a.cents + a.tip : a.got) + '. ' + R.leftWords(c) : a.state === 'no' ? 'A card was not taken: ' + (a.why || 'declined') + '. The ' + R.n.guest + ' can try another one.' : a.state === 'unknown' ? 'Nobody knows yet whether the card was charged. Do not charge another one.' : 'The ' + R.n.guest + '\'s card is being checked…'; if (el.textContent !== t) el.textContent = t;
};
})();
