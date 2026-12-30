/* @startup @station — asks the browser to keep this page, so that it opens with no connection too (packs/restaurant/offline.js, sw.js). Browsers allow it only on an address with HTTPS, or on the hub's own
   computer; elsewhere everything works as before, as long as the page stays open. And the other way round: a page that stayed open while the hub was updated says that it is old, because there may be
   orders and payments it cannot read. Loaded last (index.html), so its words stand above all others */
(function () {
'use strict';
const R = window.R; R.kept = false;
if ('serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:') window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function () { R.kept = true; }, function () { /* it works without */ }); });
/* @storage — asks the browser not to throw away this device's record when it runs out of room */
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { /* it may say no */ });
/* @station @sync — whether the hub has something this page cannot read: it was updated after the page was opened. Those facts are read again once the page is new */
const old = function () { return !!R.st && R.st.failures.some(function (f) { return f.kind === 'ingest-refused' && /needs the update/.test(f.reason); }); };
/* @station @render — said over every page; a press loads it again. What was not sent yet is kept on this device */
const web = R.webBar; R.webBar = function () { return (old() ? '<div class="say bad" role="alert"><b>This page is older than the hub.</b> It may not show every order and payment.<button data-do="newpage">Load it again</button></div>' : '') + web(); };
R.acts.newpage = function () { location.reload(); };
/* @station @startup — where nobody is signed in, it loads itself again, at most once in ten minutes */
setInterval(function () { const KEY = 'custompos_restaurant_newpage'; if (R.who || !old() || !document.querySelector('.pad')) return; try { if (Date.now() - Number(sessionStorage.getItem(KEY) || 0) < 600000) return; sessionStorage.setItem(KEY, String(Date.now())); } catch (e) { return; } location.reload(); }, 3000);
})();
