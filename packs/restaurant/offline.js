/* @startup @station — asks the browser to keep this page, so that it opens with no connection too (packs/restaurant/offline.js, sw.js). Browsers allow it only on an address with HTTPS, or on the hub's own
   computer; elsewhere everything works as before, as long as the page stays open. And the other way round: a page that stayed open while the hub was updated says that it is old, because there may be
   orders and payments it cannot read. Loaded last (index.html), so its words stand above all others */
(function () {
'use strict';
const R = window.R; R.kept = false;
/* @startup @storage — has the page kept. When the line drops before the first copy is whole, it is tried again every ten seconds until there is one; a browser that does not allow it is not asked twice */
function keep() {
  const again = function () { setTimeout(keep, 10000); };
  navigator.serviceWorker.register('sw.js').then(function (g) { const w = g.installing, look = function () { if (w.state === 'redundant' && !g.active) again(); }; if (w && !g.active) { w.addEventListener('statechange', look); look(); } }, function (e) { if (e instanceof TypeError) again(); /* it works without */ });
}
if ('serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:') window.addEventListener('load', function () { navigator.serviceWorker.ready.then(function () { R.kept = true; }, function () { /* never */ }); keep(); });
/* @storage — asks the browser not to throw away this device's record when it runs out of room */
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () { /* it may say no */ });
/* @sync @clock — every answer of the hub: its time, and whether it refuses to let this screen read (a screen that has nothing to send learns it only from that) */
let shut = null; R.heard = function (j, door) { if (typeof j.now === 'number') R.skew = Date.now() - j.now; if (door === '/v2/pull') shut = typeof j.refused === 'string' && !/^storage/.test(j.refused) ? j.refused : null; };
/* @station @permission — why the hub does not take this screen's key, or null */
R.turned = function () { return R.st.accessRefused || shut; };
/* @startup @station — a link that connects this screen (tools/add-device.js): the name and the key go into the form, and out of the address at once. Whoever holds the screen presses Connect.
   On a screen of that same name whose own key the hub does not take any more, the new key takes its place, and what waits to be sent goes with it. A page that has just been opened is given time to start */
async function given() {
  const m = /^#connect=([^~]+)~([\w-]+)$/.exec(location.hash), form = function () { return document.querySelector('[data-form=connect]'); }, ready = async function () { for (let i = 0; i < 300 && (R.busy || !(R.st || form())); i++) await new Promise(function (ok) { setTimeout(ok, 100); }); };
  if (!m) return; history.replaceState(null, '', location.pathname); let name = ''; try { name = decodeURIComponent(m[1]); } catch (e) { return; }
  await ready(); const f = form(); if (f) { f.station.value = name; f.token.value = m[2]; f.querySelector('button.go').focus(); return; } if (!R.st) return;
  if (name === R.cfg.station) { await R.sync(); await ready(); if (R.turned()) { R.st.setAccess(m[2]); shut = null; await ready(); await R.sync(); R.tell(R.turned() ? 'That link does not work any more. Ask for a new one.' : R.online ? 'This screen is connected again. What waited here is sent now.' : 'The new key is kept. It is used as soon as the hub can be reached.', !!R.turned()); return; } }
  if (name === R.cfg.station && (R.st.readOnly || !R.online)) { R.tell(R.st.readOnly ? 'This screen is open in another window. Close all of them, then open the link again.' : 'The hub cannot be reached now. Open the link again when the connection is back.', true); return; }
  R.tell('This screen is connected already, as ' + R.cfg.station + '. Open that link on the new one.', true);
}
window.addEventListener('load', function () { setTimeout(given, 0); }); window.addEventListener('hashchange', given);
/* @station @sync — whether the hub has something this page cannot read: it was updated after the page was opened. Those facts are read again once the page is new */
const old = function () { return !!R.st && R.st.failures.some(function (f) { return f.kind === 'ingest-refused' && /needs the update/.test(f.reason); }); };
/* @station @render — said over every page; a press loads it again. What was not sent yet is kept on this device */
const web = R.webBar; R.webBar = function () { return (old() ? '<div class="say bad" role="alert"><b>This page is older than the hub.</b> It may not show every order and payment.<button data-do="newpage">Load it again</button></div>' : '') + web(); };
R.acts.newpage = function () { location.reload(); };
/* @station @startup — where nobody is signed in, it loads itself again, at most once in ten minutes */
setInterval(function () { const KEY = 'custompos_restaurant_newpage'; if (R.who || !old() || !document.querySelector('.pad')) return; try { if (Date.now() - Number(sessionStorage.getItem(KEY) || 0) < 600000) return; sessionStorage.setItem(KEY, String(Date.now())); } catch (e) { return; } location.reload(); }, 3000);
})();
