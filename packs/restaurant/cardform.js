/* @card @money @screen — a card on the guest's own phone (packs/restaurant/cardform.js): the tip, the card company's own field, and one button. The number is typed into a page of the card company that stands
   inside ours; what we get from it is a token, good for nothing but this restaurant's account. Used by the page with a bill (bill.js) and by the one with the menu (order.js) */
(function () {
'use strict';
/* @money @render — cents as dollars, and text that cannot become markup */
const money = function (c) { return '$' + (c / 100).toFixed(2); }, esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
/* @card @parse — what the card company's field said: {token, expiry}, {why} when the card is not right, or null when it is not finished */
function heard(d) { if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { return null; } } if (!d || typeof d !== 'object') return null; const t = String(d.token || d.message || ''), x = String(d.expiry || ''), m = /^(0[1-9]|1[0-2])(\d\d)$/.exec(x); if (d.validationError || (d.errorCode && String(d.errorCode) !== '0')) return { why: String(d.validationError || d.errorMessage || 'Look at the card again') }; return /^9\d{14,18}$/.test(t) ? { token: t, expiry: m ? '20' + m[2] + m[1] : x } : null; }
/* @card @parse @money — dollars somebody typed, as whole cents, or null */
function cents(v) { const t = String(v).trim().replace(/^\$/, ''); return /^\d{1,5}([.,]\d{1,2})?$/.test(t) ? Math.round(parseFloat(t.replace(',', '.')) * 100) : null; }
/* @card @screen — opens it in the element over. o: {field, practice, tips, cents, hold: only held at first, go(card, tip, say), shut()}. go gets the card once for each press; say(words) shows words and lets
   the guest press again, say(null) only lets them press. Gives back a function that closes it */
window.cardForm = function (over, o) {
  let tip = null, card = null, why = '', busy = false, sure = false; const SETTLE = o.practice ? 400 : 1000;   /* so long after the last key the field gives its token: until then we may still have the one from before the change */  const to = new URL(o.field, location.href);
  over.innerHTML = '<div class="sheet"><h1>Pay ' + money(o.cents) + '</h1>' + (o.practice ? '<p class="bad">Practice: no card is charged. Do not type a real card.</p>' : '') + '<h2>Add a tip?</h2><div class="tips">' + (o.tips || []).map(function (p) { const n = Math.round(o.cents * p / 100); return '<button type="button" data-tip="' + n + '">' + p + '%<br><b class="num">' + money(n) + '</b></button>'; }).join('') + '<button type="button" data-tip="0">No tip</button></div><label>Another tip<input id="cfTip" inputmode="decimal" autocomplete="off" placeholder="$"></label>' +
    '<h2>Your card</h2><iframe id="cfCard" title="Your card, typed into the card company\'s own field" src="' + esc(o.field) + '" referrerpolicy="no-referrer" style="width:100%;height:' + (o.practice ? 250 : 270) + 'px;border:0"></iframe><label>ZIP code of the card<input id="cfZip" autocomplete="postal-code" maxlength="10"></label><p class="soft">The number goes straight to the card company. The restaurant never sees it.' + (o.hold ? ' Your card is only charged when we say yes to your order.' : '') + '</p><p id="cfSay" class="bad" role="alert"></p><div class="row" style="margin-top:14px"><button type="button" id="cfNo">Back</button><button type="button" class="go grow" id="cfGo"></button></div></div>'; over.className = 'up'; over.scrollTop = 0;
  const at = function (id) { return over.querySelector('#' + id); }, say = function (t) { at('cfSay').textContent = t || ''; }, draw = function () { over.querySelectorAll('[data-tip]').forEach(function (b) { b.className = tip === +b.dataset.tip && !at('cfTip').value ? 'on' : ''; b.disabled = busy; }); ['cfTip', 'cfZip', 'cfNo', 'cfGo'].forEach(function (i) { at(i).disabled = busy; }); at('cfGo').textContent = busy ? 'One moment…' : 'Pay ' + money(o.cents + (tip || 0)); };
  /* @card @permission — only the card company's own page inside this one is listened to */
  function listen(e) { if (e.origin !== to.origin || e.source !== at('cfCard').contentWindow) return; const x = heard(e.data); card = x && x.token ? x : null; why = x && x.why ? x.why : ''; if (card) say(''); }
  /* @card @screen — closes it */
  function close() { removeEventListener('message', listen); over.className = ''; over.innerHTML = ''; }
  addEventListener('message', listen); over.querySelector('.tips').onclick = function (e) { const b = e.target.closest('[data-tip]'); if (b) { tip = +b.dataset.tip; at('cfTip').value = ''; sure = false; draw(); } }; at('cfTip').oninput = function () { tip = cents(this.value); sure = false; draw(); }; at('cfNo').onclick = function () { close(); o.shut(); };
  at('cfGo').onclick = async function () {
    if (busy) return; say(''); if (at('cfTip').value.trim() && cents(at('cfTip').value) === null) { say('Type the tip in dollars, like 5.00.'); return; } if (tip === null) { say('Pick a tip, or No tip.'); return; } if (tip > o.cents && !sure) { sure = true; say('That tip is more than the bill. Press Pay again if it is right.'); return; }
    busy = true; draw(); await new Promise(function (r) { setTimeout(r, SETTLE); }); for (let i = 0; !card && !why && i < 20; i++) await new Promise(function (r) { setTimeout(r, 100); });   /* the field gives its token a moment after the last key */
    if (!over.contains(at('cfGo'))) return; if (!card) { busy = false; draw(); say(why ? 'Look at the card again: ' + why : 'Type in the card: its number, its date and the code.'); return; }
    const c = { token: card.token, expiry: card.expiry, postal: at('cfZip').value.trim() }; o.go(c, tip, function (t) { if (!at('cfGo')) return; busy = false; draw(); say(t); });
  }; draw(); return close;
};
})();
