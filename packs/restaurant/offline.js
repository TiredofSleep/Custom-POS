/* @startup @station — asks the browser to keep this page, so that it opens with no connection too (packs/restaurant/offline.js, sw.js). Browsers allow it only on an address with HTTPS, or on the hub's own
   computer; elsewhere everything works as before, as long as the page stays open */
(function () {
'use strict';
const R = window.R; R.kept = false;
if ('serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:') window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function () { R.kept = true; }, function () { /* it works without */ }); });
/* @storage — asks the browser not to throw away this device's record when it runs out of room */
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { /* it may say no */ });
})();
