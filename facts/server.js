#!/usr/bin/env node
/* @facts @hub — THE FACTS HUB ON THE WIRE: enrol a device, take its facts, hand out what is new, say it is alive. Nothing else.
   This repo's own file (not imported). The origin shop's hub server is ~134 KB with its cards, texts and e-mail behind it; that is
   shop code and is not brought here (docs/V2-MODULAR-IMPORT.md, Stage 1). Everything that makes the engine safe lives in
   facts/hub/hub.js, which this only puts on HTTP:
     · a device writes only as itself: its token (shown once at enrolment, only its SHA-256 kept) must be enrolled as that station;
     · each fact is admitted once, checked against its hash, its registered type and its validator, then ordered;
     · the hub answers only after its SQLite store has the write (durable before it speaks), and a second hub on the same database
       will not start (the store holds an exclusive lock).
   Routes:
     GET  /v2/health          alive, epoch, head, the modules it runs — no secrets
     POST /v2/receive         a device proposes its own facts          body { station, token, events }
     POST /v2/pull            a device learns what came after its cursor  body { token, cursor, epoch, limit }
     POST /v2/pin-grant       a person's PIN, checked by the hub → a 30-minute pass  body { token, empId, pin }, or { token, grant } to renew
                              one still good (up to 12 hours from the PIN) → { ok, grant } | { ok: false, refused }   (only with a staff module;
                              the origin shop's own door and pass, facts/hub/pingrant.js)
     POST /v2/admin/enroll    the OPERATOR enrols a device             header x-custompos-admin; body { station, by }
     POST /v2/admin/revoke    the OPERATOR ends a device's access      header x-custompos-admin; body { station }
     POST /v2/admin/copy      a checked copy of the shop's data, beside it  header x-custompos-admin (tools/copy-shop.js)
     GET  /v2/admin/watch     who is behind, refusing or revoked       header x-custompos-admin
     POST /v2/text            a device asks for one text               header x-custompos-token; body { key, kind, to, body } or { cancel: key } or { stop: number }
     POST /v2/admin/stop      numbers never to text (an old system's list)  header x-custompos-admin; body { numbers } (tools/stop-list.js)
     POST /v2/text-status     what became of its texts, and whether texting is on, and what customers wrote back   header x-custompos-token
     POST /v2/twilio/…        Twilio's own two calls back, believed only with its signature (texts/texts.js)
   THE SHARED RECORDS NEED A DEVICE KEY TOO: with --with-blob, everything under /api/ (orders, customers) answers only an enrolled device
   (header x-custompos-token). The one exception is a stored picture, asked for by its own 64-character hash, because an <img> sends no header.
     GET  /app/<code>         the shop's own app (--app <file>), at an address that cannot be guessed; its first customer list is taken out
   Tokens ride in the body, never the URL. Every refusal is a JSON answer that says why: malformed 400, a sender with no key and a
   body over 64 KB 401, no or wrong operator key 403, no such route 404, too large 413.
   It listens on 127.0.0.1 by default; put a TLS proxy in front for anything beyond this machine (docs/HUB-SYNC.md).
   usage:  CUSTOMPOS_ADMIN_KEY=<long random> node facts/server.js --db ../custompos-hub-data/facts.db [--port 8790] [--host 127.0.0.1] [--with-blob] [--app <the shop's downloaded .html>]
           (--with-blob: the repo's hub.js also answers here — /api/db for records and the app's files — so a shop runs ONE hub)
           (--office: the OFFICE hub instead — the merchant book only, and the three office screens served from here. A hub hands every
            fact to every enrolled device, so the book has its own hub: a shop hub refuses merchant facts, this one refuses all others)
   Needs Node 22 or newer (node:sqlite). */
'use strict';
const http = require('http');
const crypto = require('crypto');
const { makeHub } = require('./hub/hub');
const { openSqliteStore } = require('./hub/sqlite-store');
const path = require('path');
const fs = require('fs');
const { assemble } = require('./modules/define');
const { openTexts, settingsFrom } = require('../texts/texts');
const { grantsFor } = require('./hub/pingrant');   /* the origin shop's own PIN pass (imported, unedited) */
const staffRules = require('./core/staff');
require('./aggregates/timeclock');   /* the fact types this hub knows; in Stage 2 each module registers its own */

const MAX_BODY = 8 * 1024 * 1024;   /* a whole receive of 1000 facts fits many times over */
const PREAUTH_MAX = 64 * 1024;      /* what a sender the hub cannot name may send before it is cut off */
const PREAUTH_MS = 15000;           /* and how long it has to send it */
const MAX_CONN = 256;               /* connections at once (a small shop has a handful of tablets) */
const SERVED_ROOT = path.resolve(__dirname, '..');   /* the folder the repo's hub.js serves when mounted (--with-blob) */
/* what the mounted hub.js may answer here: its shared records and the app's own files — nothing else under the folder (stage-2 review) */
const FALLBACK_OK = /^\/(?:api\/[A-Za-z0-9_\/-]*|api\/blob\/[0-9a-f]{64}\.[a-z0-9]{1,8}|pos\.html|builder\.html|index\.html|facts\.bundle\.js|favicon\.ico)?$/;   /* api/blob/<sha256>.<ext>: a record's image, exactly as hub.js names it */
/* @facts @hub @crm — the office screens and what they load, by the exact address each answers at: the only files an --office hub serves */
const OFFICE_FILES = ['packs/auction/crm.html', 'packs/auction/pipeline.html', 'packs/auction/reconcile.html', 'packs/shared/book.js', 'packs/shared/crm.js',
  'packs/shared/pipeline.js', 'packs/shared/reconcile.js', 'packs/shared/office.js', 'facts.bundle.js'];
/* station names this hub's own services use, or that the judge trusts: never handed to a device over the operator door */
const RESERVED = /^(?:hub-services|v1-shadow|scriptdesk.*)$/i;

/* @facts @hub — the operator key check: SHA-256 both sides, compared in constant time */
function sameKey(given, key) { const a = crypto.createHash('sha256').update(String(given || '')).digest(), b = crypto.createHash('sha256').update(String(key)).digest(); return crypto.timingSafeEqual(a, b); }
/* @facts @hub — one JSON answer, never cached */
function send(res, code, body) { const s = JSON.stringify(body); res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Length': Buffer.byteLength(s) }); res.end(s); }
/* @facts @hub — a refusal that also ENDS the connection: a refused sender is cut off, never left streaming a body for a minute
   (pre-push review: after a 401 the old answer kept reading — gigabytes in seconds from one client) */
function refuse(req, res, code, body) {
  if (res.headersSent) { req.socket.destroy(); return; }
  res.setHeader('Connection', 'close'); send(res, code, body);
  res.on('finish', function () { try { req.socket.end(); } catch (e) {} setTimeout(function () { try { req.socket.destroy(); } catch (e) {} }, 1000).unref(); });
}

/* @facts @hub @crm — an --office hub's own page answers: the office screens (no merchant is in them — the book needs a device key), and / opens
   the CRM pointed at this hub. Anything else is a 404 */
function serveOffice(req, res, url) {
  const rel = url.slice(1);
  if (req.method !== 'GET') { refuse(req, res, 404, { refused: 'no such route' }); return; }
  if (url === '/') { res.writeHead(302, { Location: '/packs/auction/crm.html?hub=self', 'Content-Length': '0' }); res.end(); return; }
  if (url === '/favicon.ico') { res.writeHead(204); res.end(); return; }
  if (OFFICE_FILES.indexOf(rel) < 0) { refuse(req, res, 404, { refused: 'no such file here' }); return; }
  const body = fs.readFileSync(path.join(SERVED_ROOT, rel));
  res.writeHead(200, { 'Content-Type': (/\.js$/.test(rel) ? 'text/javascript' : 'text/html') + '; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Content-Length': body.length }); res.end(body);
}

/* @facts @hub @permission — the code in the shop app's address: made from the operator key, so it stays the same and nobody can work it out */
function appCode(adminKey) { return crypto.createHmac('sha256', String(adminKey)).update('custompos app address').digest('hex').slice(0, 32); }
/* @facts @hub @customer — the shop's own downloaded app, ready to hand out: the customer list a build can carry is taken out (devices get customers
   from the hub, with their key). Refuses a file that is not a "several computers" build, or that still holds the list or a PIN */
function readApp(file) {
  const html = fs.readFileSync(file, 'utf8').replace(/<script>window\.CUSTOMPOS_SEED = [^\n]*?<\/script>\n?/g, '');
  const m = /window\.CUSTOMPOS_FLOW = (.*?); window\.CUSTOMPOS_BUILD = /.exec(html); let flow = null; try { flow = JSON.parse(m[1]); } catch (e) {}
  if (!flow || flow.storage !== 'facts') throw new Error('--app needs the file the builder made for "Several computers"');
  if (/window\.CUSTOMPOS_SEED = /.test(html)) throw new Error('--app: that file still holds a customer list, so it was not put online');
  if ((flow.staff || []).some(function (s) { return s && s.pin != null; })) throw new Error('--app: that file holds staff PINs, so it was not put online');
  return Buffer.from(html, 'utf8');
}

/* @facts @hub — start a hub on a database file: resolves {url, port, hub, store, server, close}; rejects when another hub holds the file */
function startHubServer(opts) {
  opts = opts || {};
  const adminKey = opts.adminKey || process.env.CUSTOMPOS_ADMIN_KEY || '';
  if (String(adminKey).length < 16) return Promise.reject(new Error('the hub needs an operator key of 16+ characters (CUSTOMPOS_ADMIN_KEY) — without one, nobody could enrol a device'));
  /* stage-2 review: a hub that also serves files (opts.fallback, --with-blob) must keep its data OUTSIDE the folder it serves — its
     database and its PIN-pass signing key would otherwise be one GET away (that was found, and a forged pass made an owner) */
  if (opts.fallback && opts.db && !opts.store) {
    const rel = path.relative(SERVED_ROOT, path.resolve(opts.db));   /* outside means a real parent step: a folder NAMED '..x' is inside (skeptic pass) */
    if (!(rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel))) return Promise.reject(new Error('with --with-blob the hub serves the app\'s folder, so its data must live outside it — for example --db ../custompos-hub-data/facts.db'));
  }
  let store = null;
  try {
    if (opts.db && !opts.store) fs.mkdirSync(path.dirname(path.resolve(opts.db)), { recursive: true });   /* a fresh checkout has no data folder yet */
    store = opts.store || (opts.db ? openSqliteStore(opts.db) : null);
  } catch (e) { return Promise.reject(e); }
  /* Stage 2: the modules this hub runs (opts.modules, each from defineModule). With them, ONE judge decides who may write what, and the
     hub checks PINs itself for the facts that need it (facts/modules/define.js, facts/hub/pingrant.js — the origin shop's). Without them, it
     admits any registered type. */
  const mods = opts.modules || [];
  /* @facts @hub — what the hub tells its operator (five wrong PINs for one person on one tablet, among others) */
  const hubAlert = opts.notify || function (a) { console.error('[hub alert] ' + (a && (a.kind || a.type) || '') + ' ' + JSON.stringify(a).slice(0, 300)); };
  let grants = null, A = null;
  try {
    if (mods.length) { grants = grantsFor({ secret: opts.grantSecret, dataDir: opts.dataDir || (opts.db ? path.dirname(path.resolve(opts.db)) : null), now: opts.now, alert: function (a) { hubAlert(a); } }); A = assemble(mods, { grantCheck: grants.verify }); }
  } catch (e) { if (store && !opts.store) store.close(); return Promise.reject(e); }
  const staffSource = mods.filter(function (m) { return typeof m.provides.staff === 'function'; })[0] || null;
  const hub = makeHub({ persist: store, authority: A ? A.judge : null, notify: hubAlert, now: opts.now });
  const texts = opts.texts || null, app = opts.app || null, code = appCode(adminKey);
  /* @facts @hub @permission — the enrolled device behind a request's x-custompos-token header, or null */
  const deviceIn = function (req) { return hub.allowedDevice(String(req.headers['x-custompos-token'] || '')); };
  const operator = function (req) { return sameKey(req.headers['x-custompos-admin'], adminKey); };

  /* @facts @hub — the body as JSON, with the front door's limits: a sender with no known key (device token or operator key) gets 64 KB */
  function readJson(req, res, then) {
    const known = operator(req) || !!hub.allowedDevice(String(req.headers['x-custompos-token'] || ''));
    const cap = known ? MAX_BODY : PREAUTH_MAX;
    if (!known) req.setTimeout(PREAUTH_MS, function () { req.destroy(); });   /* a sender the hub cannot name gets 15 s for its whole body */
    let size = 0, over = false; const parts = [];
    req.on('data', function (c) { if (over) return; size += c.length; if (size > cap) { over = true; refuse(req, res, known ? 413 : 401, { refused: known ? 'the body is too large' : 'too large from a sender with no key' }); return; } parts.push(c); });
    req.on('end', function () {
      if (over) return;
      let j; try { j = JSON.parse(Buffer.concat(parts).toString('utf8') || 'null'); } catch (e) { send(res, 400, { refused: 'malformed JSON' }); return; }
      if (!j || typeof j !== 'object' || Array.isArray(j)) { send(res, 400, { refused: 'a request is one JSON object' }); return; }
      then(j);
    });
  }

  /* @facts @hub @sms — a small web form (how Twilio calls back), as plain names and values */
  function readForm(req, res, then) {
    req.setTimeout(PREAUTH_MS, function () { req.destroy(); }); let t = '', over = false;
    req.on('data', function (c) { if (over) return; t += c; if (t.length > PREAUTH_MAX) { over = true; refuse(req, res, 413, { refused: 'too large' }); } });
    req.on('end', function () { if (over) return; const p = {}; new URLSearchParams(t).forEach(function (v, k) { p[k] = v; }); try { then(p); } catch (e) { if (!res.headersSent) send(res, 500, { refused: 'the hub could not answer' }); } });
  }

  const server = http.createServer(function (req, res) {
    const url = String(req.url || '').split('?')[0];
    /* CORS (Unit 2.4): a downloaded POS page is opened from a file or another host and talks to this hub across origins. Any origin may
       ask, because no door here trusts the browser's ambient credentials: there are no cookies, and every door needs a device token
       or the operator key in the request itself. A browser's pre-check (OPTIONS) is answered here and says which headers may come. */
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'content-type, accept, x-custompos-token, x-custompos-admin', 'Access-Control-Max-Age': '600', 'Content-Length': '0' }); res.end(); return; }
    /* ONE HUB FOR BOTH (Stage 2, docs/V2-MODULAR-IMPORT.md): while a shop's records still sync as blobs and its punches are facts, one
       process answers both, so a shop has one hub address. opts.fallback gets every request that is not a /v2/ door (the CLI's
       --with-blob mounts the repo's own hub.js: /api/db and the app's files, exactly as that hub serves them on its own). */
    /* stage-2 review: only an allow-list reaches it (its records and the app's files — never the folder's other files, which held the
       database and the PIN-pass key), and a request that throws inside it is a 400, never a dead hub (a bad % escape killed the process) */
    if (opts.office && url.indexOf('/v2/') !== 0) { try { serveOffice(req, res, url); } catch (e) { if (!res.headersSent) send(res, 500, { refused: 'the hub could not read that file' }); else req.socket.destroy(); } return; }
    if (app && req.method === 'GET' && url === '/app/' + code) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff', 'Content-Length': app.length }); res.end(app); return; }
    if (opts.fallback && url.indexOf('/v2/') !== 0) {
      /* the shop's orders and customers are for its own devices: this hub is meant to be reachable from the internet */
      if (/^\/api\//.test(url) && !(req.method === 'GET' && /^\/api\/blob\//.test(url)) && !deviceIn(req)) { refuse(req, res, 401, { refused: 'this device is not connected to the shop' }); return; }
      if (!FALLBACK_OK.test(url)) { refuse(req, res, 404, { refused: 'no such file here' }); return; }
      try { opts.fallback(req, res); } catch (e) { if (!res.headersSent) refuse(req, res, 400, { refused: 'malformed request' }); else req.socket.destroy(); }
      return;
    }
    try {
      if (req.method === 'GET' && url === '/v2/health') {
        /* a store that refuses writes is NOT healthy: one retry, then 503, so a monitor or a proxy's health check sees a full disk
           (pre-push review). The error's own words (they may name a path) stay on the operator's watch. */
        let bad = !!(hub.persistError || hub.storeUnreadable);
        if (bad && typeof hub.retrySave === 'function') { try { hub.retrySave(); } catch (e) {} bad = !!(hub.persistError || hub.storeUnreadable); }
        send(res, bad ? 503 : 200, { ok: !bad, epoch: hub.epoch, head: hub.head, store: bad ? 'refusing writes' : 'ok', modules: mods.map(function (m) { return m.name; }) }); return;
      }
      if (req.method === 'GET' && url === '/v2/admin/watch') { if (!operator(req)) { refuse(req, res, 403, { refused: 'the operator key is needed' }); return; } send(res, 200, hub.watch()); return; }
      if (texts && req.method === 'POST' && (url === '/v2/twilio/status' || url === '/v2/twilio/reply')) { readForm(req, res, function (p) {
        const n = texts.callback(url, p, req.headers['x-twilio-signature']);
        if (n >= 400) { refuse(req, res, n, { refused: n === 403 ? 'not signed by Twilio' : 'not now' }); return; }
        if (n === 200) { const x = '<?xml version="1.0" encoding="UTF-8"?><Response></Response>'; res.writeHead(200, { 'Content-Type': 'text/xml', 'Content-Length': x.length }); res.end(x); } else { res.writeHead(204); res.end(); }
      }); return; }
      if (req.method === 'POST' && (url === '/v2/text' || url === '/v2/text-status')) {
        if (!deviceIn(req)) { refuse(req, res, 401, { refused: 'this device is not connected to the shop' }); return; }
        readJson(req, res, function (j) {
          if (url === '/v2/text-status') { send(res, 200, texts ? Object.assign(texts.status(j.keys), { replies: texts.replies().slice(0, 50) }) : { on: false, texts: {}, replies: [] }); return; }
          if (!texts) { send(res, 200, { status: 'off', why: 'texting is not switched on' }); return; }
          if (j.stop) { try { send(res, 200, texts.stopNumbers([j.stop])); } catch (e) { send(res, 500, { refused: e.message }); } return; }
          if (j.cancel) { send(res, 200, texts.cancel(j.cancel)); return; }
          texts.send(j).then(function (r) { send(res, 200, r); }, function (e) { console.error('[texts] ' + (e && e.stack || e)); send(res, 500, { status: 'unknown', why: 'the server had a problem, so it may or may not have gone out' }); });
        });
        return;
      }
      if (req.method !== 'POST' || ['/v2/receive', '/v2/pull', '/v2/pin-grant', '/v2/admin/enroll', '/v2/admin/revoke', '/v2/admin/copy', '/v2/admin/stop'].indexOf(url) < 0) { refuse(req, res, 404, { refused: 'no such route' }); return; }
      if (url.indexOf('/v2/admin/') === 0 && !operator(req)) { refuse(req, res, 403, { refused: 'the operator key is needed' }); return; }
      readJson(req, res, function (j) {
        try {
          if (url === '/v2/receive') {
            /* the name a device gives must be the one its token was enrolled as (stage-2 review: the engine reads the station from the token
               alone, so a device set up under a mistyped name sent nothing it could see was wrong until each fact came back refused). The
               whole bundle is refused, and an empty send is how a tablet checks its name and token at Connect (pos.html factsConnect) */
            const dev = hub.allowedDevice(String((j && j.token) || ''));
            if (dev && j && typeof j.station === 'string' && j.station !== dev.station) { send(res, 200, { refused: 'this setup token belongs to a different device name — check the name the hub gave this device' }); return; }
            send(res, 200, hub.receive(j)); return;
          }
          /* the pull carries `at` (the fact the tablet holds at its cursor — how a hub restored from an older copy is caught and takes a
             new identity) and `info` (the tablet's clock, build and scope, for the watch); both go to the hub (pre-push review: dropped) */
          if (url === '/v2/pull') { send(res, 200, hub.pull(j.token, j.cursor, j.epoch, j.limit, typeof j.at === 'string' ? j.at : undefined, (j.info && typeof j.info === 'object' && !Array.isArray(j.info)) ? j.info : undefined)); return; }
          /* the origin shop's door (its hub/server.js /v2/pin-grant): an enrolled tablet asks for a pass with the PIN just typed ({token, empId,
             pin} — checked against the hub's own staff facts, never kept, never logged), or renews one still good ({token, grant}); the answer
             is {ok, grant} or {ok: false, refused} (facts/hub/pingrant.js) */
          if (url === '/v2/pin-grant') {
            const dev = hub.allowedDevice(String(j.token || ''));
            if (!dev) { refuse(req, res, 401, { refused: 'not enrolled' }); return; }
            if (!grants || !staffSource) { send(res, 200, { ok: false, refused: 'this hub checks no PINs (it runs no staff module)' }); return; }
            /* a renewal hands in the hub's record of the person, so a pass earned with a PIN since changed is not renewed (the shop's renew route) */
            if (j.grant) { const st0 = staffSource.provides.staff(hub.facts(), []); send(res, 200, grants.renew(j.grant, dev.station, (st0.byId && j.grant && typeof j.grant === 'object') ? (st0.byId.get(String(j.grant.emp)) || null) : null)); return; }
            grants.check(dev.station, String(j.empId || '').slice(0, 64), String(j.pin || '').slice(0, 32), staffSource.provides.staff(hub.facts(), []), staffRules.pinHash, staffRules.pinIter)
              .then(function (r) { send(res, 200, r); }, function () { send(res, 500, { ok: false, refused: 'the PIN could not be checked' }); });
            return;
          }
          if (url === '/v2/admin/stop') { if (!texts) { send(res, 503, { refused: 'this hub does not keep texts' }); return; } send(res, 200, texts.stopNumbers(Array.isArray(j.numbers) ? j.numbers : [])); return; }
          if (url === '/v2/admin/copy') {   /* only this program can copy its database: it holds the file locked */
            if (!store || !opts.db) { send(res, 503, { refused: 'there is no database to copy' }); return; }
            try { const c = require('../tools/copy-shop').copyShop(store, path.dirname(path.resolve(opts.db)), 14); send(res, 200, { ok: true, dir: c.dir, records: c.records }); } catch (e) { console.error('[copy] ' + e.message); send(res, 500, { refused: String(e.message) }); }
            return;
          }
          if (url === '/v2/admin/enroll') {
            /* a name the judge trusts (or a service's own) is never a device's: enrolled as one, a device would pass every rule (stage-2 review) */
            if (RESERVED.test(String(j.station || ''))) { send(res, 400, { refused: 'that station name is reserved for the hub\'s own services' }); return; }
            let t = null; try { t = hub.enroll(j.station, { by: String(j.by || 'operator').slice(0, 120) }); } catch (e) { send(res, 400, { refused: String(e.message) }); return; }
            if (!t) { send(res, 503, { refused: 'the hub could not make the enrolment durable — retry' }); return; }
            send(res, 200, { ok: true, station: j.station, token: t }); return;
          }
          /* a revoke the store could not keep is said plainly: the lost tablet still has access (pre-push review: it answered ok) */
          const n = hub.revoke(j.station);
          if (!n && hub.enrolled(j.station)) { send(res, 503, { refused: 'the hub could not make the revoke durable — retry; that device still has access' }); return; }
          send(res, 200, { ok: true, revoked: n });
        } catch (e) { console.error('[hub] a request failed: ' + String(e && e.stack || e).slice(0, 600)); send(res, 500, { refused: 'the hub could not answer this request' }); }   /* the cause stays in the hub's own log, never echoed to a device (stage-2 review) */
      });
    } catch (e) { send(res, 500, { refused: 'the hub could not answer' }); }
  });
  /* the doors' limits (pre-push review: 3,000 half-sent requests held ~245 MB): at most MAX_CONN connections, 10 s for the headers */
  server.maxConnections = opts.maxConnections || MAX_CONN;
  server.headersTimeout = 10000;
  server.requestTimeout = 60000;
  return new Promise(function (resolve, reject) {
    server.once('error', function (e) { if (store && !opts.store) store.close(); reject(e); });
    server.listen(opts.port || 0, opts.host || '127.0.0.1', function () {
      const host = opts.host || '127.0.0.1', port = server.address().port;
      resolve({ url: 'http://' + host + ':' + port, port: port, appPath: app ? '/app/' + code : null, hub: hub, store: store, server: server,
        /* @hub @shell — stop answering, and close the database only if this server opened it */
        close: function () { return new Promise(function (ok) { server.close(function () { if (store && !opts.store) store.close(); ok(); }); if (texts) texts.close(); if (typeof server.closeAllConnections === 'function') server.closeAllConnections(); }); } });
    });
  });
}

module.exports = { startHubServer: startHubServer, readApp: readApp, appCode: appCode, MAX_BODY: MAX_BODY, PREAUTH_MAX: PREAUTH_MAX };

if (require.main === module) {
  const a = process.argv.slice(2), opt = function (n, d) { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : d; };
  const db = opt('--db', null), port = opt('--port', '8790'), host = opt('--host', '127.0.0.1');
  const usage = function (why) { console.error((why ? why + '\n' : '') + 'usage: CUSTOMPOS_ADMIN_KEY=<long random> node facts/server.js --db <file> [--port 8790] [--host 127.0.0.1] [--with-blob [--app <file>] | --office]'); process.exit(2); };
  if (!db || db[0] === '-') usage('--db needs a file');
  if (!/^\d{1,5}$/.test(String(port)) || +port < 1 || +port > 65535) usage('--port needs a number from 1 to 65535');   /* never a random port a proxy cannot find */
  if (!host || host[0] === '-') usage('--host needs an address');
  /* --office and --with-blob are two different hubs: the shop's orders have no place beside the book */
  const office = a.indexOf('--office') >= 0;
  if (office && a.indexOf('--with-blob') >= 0) usage('--office is its own hub — run it without --with-blob');
  /* --with-blob: the repo's hub.js answers everything outside /v2/ (records as blobs, and the app's files) — one hub for both */
  const fallback = a.indexOf('--with-blob') >= 0 ? (function () {
    /* the orders sit beside the database, outside the served folder, unless a shop already keeps them in the old place */
    if (!process.env.DATA && !fs.existsSync(path.join(SERVED_ROOT, 'hub-data', 'db.json'))) process.env.DATA = path.join(path.dirname(path.resolve(db)), 'orders.json');
    return require('../hub.js').handle; })() : null;
  const stop = function (why) { console.error('the hub did not start: ' + why); process.exit(1); };
  let app = null, texts = null;
  if (a.indexOf('--app') >= 0) { if (!fallback) usage('--app goes with --with-blob'); try { app = readApp(String(opt('--app', ''))); } catch (e) { stop(e.message); } }
  if (!office) { try { const st = settingsFrom(process.env); texts = openTexts({ file: path.join(path.dirname(path.resolve(db)), 'texts.json'), settings: st }); console.log('texts: ' + (st.on ? 'on' : 'off')); } catch (e) { stop(e.message); } }
  /* the modules this hub runs — the staff (with the PIN the hub checks), the time clock, the shop's settings, and the auction lots (the one hub judges all
     three). Without them a hub would judge nobody (stage-2 review: the documented command ran with no rules at all, because only the
     tests passed modules) */
  const modules = office ? [require('./modules/merchants').MERCHANTS]
    : [require('./modules/staff').STAFF, require('./modules/timeclock').TIMECLOCK, require('./modules/settings').SETTINGS, require('./modules/lots').LOTS];
  startHubServer({ db: db, port: +port, host: host, fallback: fallback, office: office, modules: modules, app: app, texts: texts })
    .then(function (s) { console.log((office ? 'office ' : '') + 'facts hub on ' + s.url + ' · epoch ' + s.hub.epoch + ' · head ' + s.hub.head); if (s.appPath) console.log('the shop\'s app: ' + (process.env.CUSTOMPOS_PUBLIC_URL || s.url).replace(/\/+$/, '') + s.appPath); })
    .catch(function (e) { console.error('the hub did not start: ' + e.message); process.exit(1); });
}
