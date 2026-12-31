/* @startup @storage @station — THE PAGE WITHOUT A CONNECTION (packs/restaurant/sw.js): a small program the browser keeps beside the register's page. Every time the page is opened it fetches the page
   and all of its scripts from the hub, and only when it has every one does it use them: never half of the old and half of the new. With no answer it gives what it has from last time. It touches
   nothing else: not the hub's records, not the guests' page. No order, name or PIN is kept here */
'use strict';
const PAGE = new URL('index.html', self.registration.scope).href, NAME = self.CUSTOMPOS_CACHE || 'custompos-page-', DONE = PAGE + '?complete', WAIT = 6000, SLOW = 30000;
/* @storage — the newest complete copy, or null. A copy is complete when its last mark is in it */
async function newest() { const l = (await caches.keys()).filter(function (k) { return k.indexOf(NAME) === 0; }).sort().reverse(); for (const k of l) { const c = await caches.open(k); if (await c.match(DONE)) return c; } return null; }
/* @startup @hub — the page and its scripts as the hub has them now, kept as one copy: that copy, or null when anything is missing. The hub has WAIT to give the page, and once it did, SLOW for the scripts: a slow line
   is no reason to stay with an old version. A sign-in page of the network is not the register. The newest copy has the highest number, also when this device's clock was wrong when an earlier one was kept */
async function fetchAll() {
  const get = async function (u, ms, kind) { const r = await fetch(u, { cache: 'no-store', signal: AbortSignal.timeout(ms) }); if (!r.ok || r.redirected || (r.headers.get('content-type') || '').indexOf(kind) < 0) throw new Error('not there: ' + u); return r; };
  try {
    const got = await get(PAGE, WAIT, 'html'), html = await got.text(), head = new Headers(got.headers); head.delete('content-encoding'); head.delete('content-length'); const r = new Response(html, { headers: head }),   /* a copy of its own: what WAIT stops later is not in it */
      urls = Array.from(html.matchAll(/<script src="((?:\.\.\/)*(?:[a-z]+\/)*[a-z]+\.js)"/g), function (m) { return new URL(m[1], PAGE).href; }); if (html.indexOf('<script src="engine.js"') < 0) return null; const all = await Promise.all(urls.map(function (u) { return get(u, SLOW, 'javascript'); })), last = (await caches.keys()).filter(function (k) { return k.indexOf(NAME) === 0; }).reduce(function (n, k) { return Math.max(n, +k.slice(NAME.length) || 0); }, 0), name = NAME + String(Math.max(Date.now(), last + 1)).padStart(15, '0'), c = await caches.open(name);
    await c.put(PAGE, r.clone()); for (let i = 0; i < urls.length; i++) await c.put(urls[i], all[i]); await c.put(DONE, new Response('yes')); if (!await caches.has(name)) return null; for (const k of await caches.keys()) if (k.indexOf(NAME) === 0 && k !== name) await caches.delete(k); return c;
  } catch (e) { return null; }
}
let now = null; const from = new Map();   /* which copy each open page came from, by the browser's name for it: its scripts come from the same one */
/* @startup — the same, once at a time: two pages opened together share it, and neither throws away what the other one keeps */
function newestPage() { if (!now) { now = fetchAll(); now.then(function () { now = null; }); } return now; }
/* @startup @station — the page: as the hub has it now, or after WAIT the copy from last time, while the new one goes on being fetched for the next opening. Without any copy it waits as long as it takes */
async function open(e, got) {
  const had = await newest(), c = await (had ? Promise.race([got, new Promise(function (r) { setTimeout(r, WAIT, null); })]) : got) || had, page = c && await c.match(PAGE); if (!page) return fetch(e.request);
  from.set(e.resultingClientId, c); if (from.size > 20) from.delete(from.keys().next().value); return page;
}
/* with nothing kept it is not there at all: the page asks again in a moment (offline.js), instead of taking an empty copy for a whole one */
self.addEventListener('install', function (e) { e.waitUntil(newestPage().then(async function (c) { if (!c && !await newest()) throw new Error('nothing kept'); return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  const u = e.request.url.split(/[?#]/)[0], page = e.request.mode === 'navigate' && (u === PAGE || u === self.registration.scope); if (e.request.method !== 'GET' || !(page || (u.indexOf(self.location.origin + '/') === 0 && /\/[a-z]+\.js$/.test(u) && !/\/(sw|order)\.js$/.test(u)))) return;
  if (page) { const got = newestPage(); e.waitUntil(got); e.respondWith(open(e, got)); return; }
  e.respondWith((async function () { const c = from.get(e.clientId) || await newest(); return (c && await c.match(u)) || fetch(e.request); })());
});
