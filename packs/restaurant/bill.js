/* @card @money @screen — a guest's bill on their own phone (packs/restaurant/bill.js): what is on it, what is left, and paying it with a card. The hub says what is owed and what became of a card
   (facts/pay.js); this page only shows it. A try has its own number, kept on this phone, so a press that was sent twice is one, and a page that was closed finds out how it ended */
(function () {
'use strict';
const page = document.getElementById('page'), over = document.getElementById('over'), id = location.hash.slice(1), KEY = 'custompos_bill_', KEEP = KEY + id.slice(0, 12); let s = null, tryId = '', sent = null, close = null, tell = null, note = '', timer = 0;
try { const k = (localStorage.getItem(KEEP) || '').split(' '); tryId = k[0]; if (tryId) sent = { tip: k.length > 1 ? +k[1] || 0 : null, epoch: k[2] || 'before' }; } catch (e) { /* only for now */ }
/* @render — text that cannot become markup, and money */
const esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }, money = function (c) { return '$' + (c / 100).toFixed(2); };
/* @hub — asks the hub: its answer, or null when it cannot be reached. What a proxy in between says when the hub is away is no answer */
async function ask(path, body) { try { const r = await fetch(location.origin + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) }); return r.ok ? await r.json() : null; } catch (e) { return null; } }
/* @storage — the number of this try, with its tip and the hub it went to; empty when the next press is a new one */
function keep(v, tip) { tryId = v; sent = v ? { tip: tip, epoch: (s && s.epoch) || 'before' } : null; try { localStorage.setItem(KEEP, v ? [v, tip, sent.epoch, Date.now()].join(' ') : ''); } catch (e) { /* only for now */ } }
/* @card @money @storage — a card was sent from this phone in the last day, on this bill or another, nobody said how it ended, and the hub was put back from a copy since: it does not know, and only people can find out */
function unsure() { try { return Object.keys(localStorage).some(function (n) { const k = n.indexOf(KEY) === 0 ? localStorage.getItem(n).split(' ') : []; return k.length > 3 && s && s.epoch && k[2] !== s.epoch && +k[3] > Date.now() - 86400000 && !(n === KEEP && s.try); }) ? '<p class="bad" role="alert">A card you used on this phone may have been charged already, and our computer does not know. Show this to us before you pay.</p>' : ''; } catch (e) { return ''; } }
/* @card — words for a card that was tried */
function words(t) { return t.state === 'paid' ? '<p class="big" role="status">Paid ' + money(t.cents) + (t.last4 ? ' with ' + esc(t.brand || 'card') + ' ' + esc(t.last4) : '') + '. Thank you!</p>' : t.state === 'no' ? '<p class="bad" role="alert">Not paid: ' + esc(t.why) + (/[.!]$/.test(t.why) ? '' : '.') + '</p>' : t.state === 'unknown' ? '<p class="bad" role="alert">We do not know yet whether your card was charged. Please do not pay again: we are finding out. Keep this page open, or ask us.</p>' : '<p role="status">Your card is being checked…</p>'; }
/* @screen @render — the bill as it stands */
function draw() {
  let html; if (!s) html = '<h1>Your bill</h1><p class="bad">It cannot be reached right now.</p><button data-do="again">Try again</button>'; else if (s.state === 'none' || s.state === 'over') html = '<h1>' + (s.state === 'none' ? 'There is no such bill' : 'This link does not work any more') + '</h1>' + (s.try ? words(s.try) : '') + unsure() + (s.try && s.try.state !== 'no' ? '' : '<p>Please ask us for a new one.</p>');
  else {
    const t = s.try, on = t && (t.state === 'asked' || t.state === 'unknown'); document.title = s.name; html = '<h1>' + esc(s.name) + '</h1>' + (s.top ? '<p class="soft">' + esc(s.top).replace(/\n/g, '<br>') + '</p>' : '') + (s.practice ? '<p class="bad">Practice: no card is charged.</p>' : '') + (note ? '<p class="bad" role="alert">' + esc(note) + '</p>' : '') + (t ? words(t) : '') + unsure() + '<h2>' + (s.table ? 'Table ' + esc(s.table) + ', #' : 'Your bill, #') + esc(s.no) + '</h2>' + s.lines.map(function (x) { return '<div class="sum"><span>' + x.qty + ' ' + esc(x.name) + (x.more ? '<br><span class="soft">' + esc(x.more) + '</span>' : '') + '</span><span class="num">' + money(x.cents) + '</span></div>'; }).join('') +
      (s.off ? '<div class="sum"><span>Discount</span><span class="num">−' + money(s.off) + '</span></div>' : '') + (s.grat ? '<div class="sum"><span>' + esc(s.gratWords) + '</span><span class="num">' + money(s.grat) + '</span></div>' : '') + (s.taxes || [{ name: 'Tax', cents: s.tax }]).map(function (v) { return '<div class="sum"><span>' + esc(v.name) + '</span><span class="num">' + money(v.cents) + '</span></div>'; }).join('') + '<div class="sum big"><span>Total</span><span class="num">' + money(s.total) + '</span></div>' + (s.paid ? '<div class="sum"><span>Paid, tips included</span><span class="num">' + money(s.paid) + '</span></div>' : '') + (s.due && s.due !== s.total ? '<div class="sum big"><span>Still to pay</span><span class="num">' + money(s.due) + '</span></div>' : '') +
      (s.state === 'open' && !on && s.due ? '<div class="bar"><button class="go" data-do="pay"><span>Pay by card</span><span class="num">' + money(s.due) + '</span></button></div>' : s.state === 'empty' ? '<p>Nothing is on this bill right now.</p>' : s.state === 'off' ? '<p>Please pay ' + esc(s.place || 'at the restaurant') + ': cards cannot be taken here right now.</p>' : s.state === 'paid' && !t ? '<p class="big">It is paid. Thank you!</p>' : '');
  }
  if (draw.was !== html) page.innerHTML = draw.was = html;
}
/* @hub @screen — the bill as it is now, and how a try ended. While a card is being checked it asks often */
async function look() {
  clearTimeout(timer); const j = await ask('/v2/pay-state', { id: id, try: tryId || undefined }); if (j && j.state) s = j; const t = s && s.try, on = t && (t.state === 'asked' || t.state === 'unknown');
  if (j && tell && t && !on) { if (t.state === 'paid') { close(); close = tell = null; scrollTo(0, 0); } else { keep(''); s.try = null; tell('Not paid: ' + t.why + (/[.!]$/.test(t.why) ? '' : '.') + ' Try again, or another card.'); tell = null; } } if (j && tell && t && t.state === 'unknown') { close(); close = tell = null; }
  const end = s && (s.state === 'none' || s.state === 'over'); if (j && end && close) { close(); close = tell = null; }   /* the link was taken back: how the card ended stands on the page */ if (j && end && t && t.state === 'no') s.try = t;
  draw(); if (!end || on) timer = setTimeout(look, document.hidden ? 30000 : on || tell ? 1200 : close ? 15000 : 6000);
}
/* @card @screen — the card, and one press */
function pay() {
  note = ''; const due = s.due; if (s.try) { s.try = null; keep(''); } close = window.cardForm(over, { field: s.field, practice: s.practice, tips: s.tips, had: s.grat ? s.gratWords : '', cents: due, on: s.tipOn, tip: tryId && sent ? sent.tip : null, shut: function () { close = tell = null; draw(); }, go: async function (card, tip, say) {
    const again = !!tryId; if (!tryId) keep(Array.from(crypto.getRandomValues(new Uint8Array(18)), function (b) { return b.toString(16).padStart(2, '0'); }).join(''), tip); const r = await ask('/v2/pay', { id: id, try: tryId, due: due, tip: tip, card: card, again: again, epoch: sent ? sent.epoch : '' }); if (r && r.wait) { say(r.refused, true); return; }   /* the number stays */
    if (r && r.ok) { tell = say; look(); return; } if (r) { keep(''); if (r.again) { close(); close = tell = null; note = r.refused; look(); return; } say(r.refused || 'That did not work.'); return; }
    const j = await ask('/v2/pay-state', { id: id, try: tryId }); if (j && j.try) { s = j; tell = say; look(); return; } say('No answer. Look at your connection and press Pay again: it is the same payment and goes only once.', true);   /* the same number goes along with the next press */
  } });
}
document.addEventListener('click', function (e) { const b = e.target.closest('[data-do]'); if (b) b.dataset.do === 'pay' ? pay() : look(); }); addEventListener('hashchange', function () { location.reload(); }); look();
})();
