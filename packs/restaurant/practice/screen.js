/* @demo @screen — FIRST ON EVERY PAGE OF A PRACTICE SHOP (try.html, try-order.html, try-bill.html, packs/auction/house/try.html): it gives the shop's own program what it finds in a real one. The hub is the page around
   this one (packs/restaurant/practice/shell.js), and what a screen remembers is with that hub, so this page by itself writes nothing on the device. The program after it is the same as everybody's */
(function () {
'use strict';
let P = null; try { P = window.parent !== window && window.parent.Practice; } catch (e) { /* inside somebody else's page */ } if (!P || !window.frameElement) { window.Practice = { start: function () { /* the practice page opens instead */ } }; location.replace(document.currentScript.dataset.home); return; }
const me = window.frameElement.dataset.screen, K = P.kind, mem = P.memory(me);
/* @demo @storage — a storage that lies with the practice hub */
const shelf = { getItem: function (k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; }, setItem: function (k, v) { mem[k] = String(v); P.remember(); }, removeItem: function (k) { delete mem[k]; P.remember(); } };
['localStorage', 'sessionStorage'].forEach(function (n) { Object.defineProperty(window, n, { value: shelf, configurable: true }); });
/* what this page has no use for: the copy a real screen keeps for a day without a connection, and the question to be kept */
try { navigator.serviceWorker.register = function () { return Promise.reject(new Error('not in the practice restaurant')); }; } catch (e) { /* there is none */ } try { navigator.storage.persist = function () { return Promise.resolve(false); }; } catch (e) { /* there is none */ }
/* @demo @hub — whatever this page asks a hub goes to the practice hub, and nothing goes anywhere else */
window.fetch = async function (to, o) { const m = /\/v2\/[\w/-]+/.exec(String(to)), x = o || {}; if (!m) throw new TypeError('a practice shop asks nobody else'); const a = await P.ask(me, x.method || 'GET', m[0], x.headers, x.body); return new Response(a.text, { status: a.status, headers: { 'content-type': 'application/json' } }); };
/* the address for guests opens the pretend phone beside this screen, not one more window */
document.addEventListener('click', function (e) { const a = e.target.closest && e.target.closest('a[target=_blank]'); if (a && a.href.indexOf(P.home) === 0) { e.preventDefault(); P.guest(); } }, true);
/* @demo @clock — a wait of so many milliseconds */
const pause = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
/* @demo @employee — signs somebody of the sample team in, on the real PIN pad */
async function enter(pin) { const R = window.R; for (let i = 0; i < 100 && (R.checking || !R.team().length); i++) await pause(50); if (R.who) return; R.wait = 0; R.wrong = 0; R.ui.pin = ''; for (const k of pin) await R.acts.key({ k: k }); await R.acts.key({ k: 'In' }); }
/* @demo @employee — the people whose PIN is still the one of the sample */
function known() { const R = window.R; return P.people.filter(function (p) { return R.team().some(function (t) { return t.id === p.id && t.active !== false && t.pin && t.pin.salt === p.salt; }); }); }
/* @demo @startup @station — connects this screen as somebody would by hand, with a key of its own, and signs its person in */
async function start() {
  const R = window.R, kept = shelf.getItem(K.store), css = document.createElement('style'); css.textContent = '.tryers{margin-bottom:12px}.tryers p{margin-top:0}.tryers button{margin:0 8px 8px 0}#opening{position:fixed;inset:0;z-index:99;background:var(--ground);display:flex;align-items:center;justify-content:center;color:var(--soft)}'; document.head.append(css);
  const over = document.createElement('div'); over.id = 'opening'; over.textContent = 'Opening…'; document.body.append(over);
  R.F.browserStore.openBrowserStore = function () { return Promise.resolve(null); }; const lock = R.screens.lock, boss = R.boss;
  R.screens.lock = function () { const l = known(); return (l.length ? '<div class="card tryers"><p class="soft">Practice: who are you today? Tap a name, or type the PIN.</p>' + l.map(function (p) { return '<button data-do="tryme" data-pin="' + p.pin + '">' + R.esc(p.name) + ', ' + R.esc(p.dept || p.role) + ' <span class="soft num">' + p.pin + '</span></button>'; }).join('') + '</div>' : '') + lock(); };
  R.acts.tryme = function (d) { enter(d.pin); };
  R.boss = function (right, why, then) { boss(right, why, then); const l = known().filter(function (p) { return R.can(R.view('staff').byId.get(p.id), right); }), f = document.getElementById('bossPin'); if (l.length && f) f.insertAdjacentHTML('afterend', '<p class="soft">Practice: ' + l.map(function (p) { return R.esc(p.name) + ' is ' + p.pin; }).join(', ') + '.</p>'); };
  /* a code on the screen is for a real phone: here the pretend one has it already */ const box = R.box, GIFT = /<form data-form="gift(pay|look)".*?<\/form>/, SCAN = /The (guest|customer) points the camera at this(, picks a tip)? and pays\./; R.box = function (html, same) { box(html.replace(GIFT, function (all) { return all + '<p class="soft">Practice: 9000 1111 2222 3334 is a gift card.</p>'; }).replace(SCAN, function (all) { return all + ' <b>In this ' + K.place + ', open the ' + K.tab.Guest + ' screen instead.</b>'; }), same); };
  shelf.removeItem(K.store); R.start(); const f = document.querySelector('[data-form=connect]'); f.hub.value = P.home; f.station.value = me; f.token.value = await P.key(me); await R.forms.connect(f); for (let i = 0; i < 400 && !(R.st && R.team().length); i++) await pause(50);
  let was = {}; try { was = JSON.parse(kept || '{}') || {}; } catch (e) { /* as new */ } Object.keys(was).forEach(function (k) { if (k !== 'hub' && k !== 'station') R.cfg[k] = was[k]; }); K.ready(R, me); R.keep(); const who = known().find(function (p) { return p.id === K.who[me]; }); if (who) await enter(who.pin); if (K.open) K.open(R, me); R.draw(); over.remove(); P.ready(me);
}
window.Practice = { start: function () { start().catch(function (e) { const o = document.getElementById('opening'); if (o) o.textContent = 'This screen did not open: ' + e.message; }); } };
})();
