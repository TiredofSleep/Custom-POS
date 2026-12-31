/* @customer @settings @screen — E-MAILS TO CUSTOMERS, on the staff's screens (packs/store/mail.js): whether they go out, to which of the store's own addresses the answers come, one to try it, and what became of the ones about an
   order. The hub writes and sends them by itself (facts/news.js, mails/mails.js); nobody here has to press anything for it. The orders are orders.js */
(function () {
'use strict';
const R = window.R, esc = R.esc; let hub = { on: false, trouble: '' }, asked = 0, trying = false; const missed = new Set();   /* orders whose last e-mail did not arrive, as far as this screen knows */
/* @settings — how this store wants its e-mails */
const set = function () { return R.view('online').set.mail; };
/* @hub — what the hub said of its e-mails; whether that is something new */
function seen(r) { const was = hub.on + hub.trouble; hub = { on: !!r.on, from: r.from || '', trouble: r.trouble || '' }; return was !== hub.on + hub.trouble; }
/* @hub — asks the hub whether it sends any, at most once in a minute */
R.mailLook = function () { if (Date.now() - asked < 60000) return; asked = Date.now(); R.askHub('/v2/mail', { orders: [] }).then(function (r) { if (seen(r)) R.draw(); }).catch(function () { asked = 0; }); };
/* @customer — whether the customer of an order gets its news by e-mail */
R.mailed = function (o) { return !!o.mail && hub.on && set().on && !hub.trouble && !missed.has(o.order); };
/* @customer @render — the same in words, for the moment somebody is about to rely on it */
R.mailSays = function (o) { return R.mailed(o) ? ' They get an e-mail.' : o.mail ? ' E-mails do not reach them now' + (o.phone ? ': call ' + o.phone : '') + '.' : ''; };
/* what a letter was about, and how it ended, in words */
const ABOUT = { got: '“We have your order”', ready: '“Ready to pick up”', sent: '“On its way”', no: '“We cannot fill it”' }, ENDED = { sent: ' went out', waiting: ' waits', sending: ' goes out now', unknown: ' may not have gone out', failed: ' did not go out' };
/* @customer @render — the place in an order's box where its e-mails are told, and what fills it */
R.mailLine = function (o) { return o.mail ? '<p id="mailSay">E-mail: ' + esc(o.mail) + '</p>' : ''; };
R.mailTell = async function (o) {
  if (!o.mail) return; const no = R.boxNo; let r; try { r = await R.askHub('/v2/mail', { orders: [o.order] }); } catch (e) { return; } const el = document.getElementById('mailSay'); seen(r); const l = ((r.mails || {})[o.order] || []).filter(function (m) { return m.status !== 'dropped'; }), m = l[l.length - 1]; if (!m) return; const bad = m.status === 'failed' || m.status === 'unknown'; if (bad) missed.add(o.order); else missed.delete(o.order);
  if (!el || R.boxNo !== no) return; el.innerHTML = 'E-mail: ' + esc(o.mail) + '<br><span class="' + (bad ? 'alert' : 'soft') + '">' + (ABOUT[m.kind] || 'It') + (ENDED[m.status] || '') + (m.status === 'sent' ? ' at ' + R.hour(m.at) : '') + '. ' + esc(m.why ? m.why.replace(/\.?$/, '. ') : '') + (bad ? 'Call them.' : '') + '</span>';
};

/* ---------- the office's part about it ---------- */
/* @settings @render @screen — beside the rest of the website's settings */
R.mailPart = function () {
  R.mailLook(); const s = set(); return '<h2>E-mails</h2>' + (!hub.on ? '<p class="soft">No e-mails go out from this hub: it has no account at a mail company yet. How to get one is in the guide of the online store.</p>' + (hub.trouble ? '<p class="alert">' + esc(hub.trouble) + '</p>' : '') : '<p>' + (s.on ? 'Who gives an e-mail address gets one when you have the order, and when it is ready or on its way.' : 'Customers get none.') + (s.each ? ' You get a note about every new order.' : '') + '</p>' + (hub.trouble ? '<p class="alert">' + esc(hub.trouble.replace(/\.?$/, '.')) + ' What could not go out waits for a day.</p>' : '') + '<p class="soft">They come from ' + esc(hub.from) + (s.to ? ', and answers go to ' + esc(s.to) : '') + '.</p>') + (hub.on || s.on ? '<div class="row wrap"><button data-do="mailset">Change</button>' + (hub.on && s.to ? '<button data-do="mailtry"' + (trying ? ' disabled' : '') + '>' + (trying ? 'Sending…' : 'Send one to us') + '</button>' : '') + '</div>' : '');
};
R.acts.mailset = function () { const s = set(), fresh = !s.to; R.box('<h1>E-mails</h1><form data-form="mailset"><label>The store’s own e-mail address. Customers’ answers go there<input name="to" type="email" required maxlength="200" autocomplete="email" autocapitalize="none" spellcheck="false" value="' + esc(s.to) + '"></label><label class="tick"><input type="checkbox" name="on"' + (s.on || fresh ? ' checked' : '') + '><span>Customers who give their address get news of their order</span></label><label class="tick"><input type="checkbox" name="each"' + (s.each || fresh ? ' checked' : '') + '><span>A note to the store for every new order</span></label><div class="row" style="margin-top:14px"><button type="button" data-do="shut">Cancel</button><button class="go grow">Save</button></div></form>'); };
R.forms.mailset = function (f) { const e = f.elements, m = { on: e.on.checked, to: e.to.value.trim(), each: e.each.checked }, s = set(); if (!R.F.online.isMail(m.to)) { R.tell('That is not an e-mail address.', true); return; } if (m.on === s.on && m.to === s.to && m.each === s.each) { R.shut(); return; } R.allowed('settings', 'Change the e-mails', function (p) { if (R.put('web.set', { set: { mail: m } }, p)) R.tell('Saved. Now send one to yourselves, to see that it arrives.'); }); };
/* @hub @screen — one to the store's own address, and what the mail company said to it */
R.acts.mailtry = async function () { if (trying) return; trying = true; R.draw(); let r; try { r = await R.askHub('/v2/mail', { test: true }); } catch (e) { r = null; } trying = false; asked = 0; R.tell(!r ? 'The hub does not answer.' : r.status === 'waiting' ? 'It waits: ' + (r.why || 'the mail company does not take it now').replace(/\.?$/, '.') : r.status === 'sent' ? 'It went out to ' + set().to + '. Look there, and in the spam folder too.' : 'It did not go out: ' + (r.why || r.refused || 'nobody knows why').replace(/\.?$/, '.'), !r || r.status !== 'sent'); };
})();
