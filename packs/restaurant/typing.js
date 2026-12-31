/* @screen @input — TYPING THAT A REDRAW NEVER TAKES AWAY (packs/restaurant/typing.js), for the shops whose pages have fields in them all day: an auction and a store. Loaded after the shared files and before the shop's own.
   A form marked data-keep stays as it is while anything is typed in it; its live part, an element data-live="name", is drawn by itself (R.live[name]); an element data-first gets the cursor */
(function () {
'use strict';
const R = window.R; R.live = {};
/* @screen @input — what the shop's own page may say: whether a typed form still belongs to what is on the screen, and whether live parts have anything to be about */
R.formFits = function () { return true; }; R.liveOn = function () { return true; };
/* @screen @input — the page drawn again, unless somebody is typing in it; and the field somebody stands in is found again */
const draw = R.draw; R.draw = function () {
  const app = document.getElementById('app'), a = document.activeElement, typed = R.who && Array.from(app.querySelectorAll('form[data-keep]')).some(function (f) { return f.dataset.for === R.ui.tab && R.formFits(f) && Array.from(f.elements).some(function (x) { return x.name && x.type !== 'hidden' && (x.type === 'radio' || x.type === 'checkbox' ? x.checked !== x.defaultChecked : x.tagName !== 'SELECT' && x.value !== x.defaultValue); }); });
  if (typed) { tops(app); if (R.watch) R.watch(); return; } const name = a && a.name && app.contains(a) ? a.name : ''; draw(); if (Array.from(app.querySelectorAll('[data-live]')).some(function (x) { return x.had === undefined; })) R.watch(); if (name && !app.contains(document.activeElement)) { const n = app.querySelector('main [name="' + name + '"]'); if (n) n.focus(); }
};
/* @screen @render — what stands over the page (a word to whoever types, no connection, something that was not written down) changes also while somebody types under it */
let top = ''; function tops(app) { const h = app.querySelector('header'), t = R.bars() + R.webBar(); if (!h || t === top && R.last === '') return; top = t; R.last = ''; while (h.previousSibling) h.previousSibling.remove(); h.insertAdjacentHTML('beforebegin', t); }
/* @screen @input — forgets what was typed in the page's forms, for it was used */
R.clear = function () { document.querySelectorAll('#app form[data-keep]').forEach(function (f) { f.reset(); }); };
/* @screen — the part of a page that changes while somebody types beside it */
const was = R.watch; R.watch = function () { if (was) was(); document.querySelectorAll('#app [data-live]').forEach(function (el) { const h = R.liveOn() ? R.live[el.dataset.live]() : ''; if (el.had !== h) { el.had = h; el.innerHTML = h; } }); };
/* @nav @startup — each part of the page puts the cursor where the work begins */
const tab = R.acts.tab; R.acts.tab = function (d) { tab(d); R.focus(); }; R.focus = function () { const n = document.querySelector('#app main [data-first]'); if (n) n.focus(); if (R.watch) R.watch(); };
})();
