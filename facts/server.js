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
     POST /v2/mail            a store: what became of the e-mails about its orders; { test: true } sends one to the store itself   header x-custompos-token
     POST /v2/text-status     what became of its texts, and whether texting is on, and what customers wrote back   header x-custompos-token
     POST /v2/twilio/…        Twilio's own two calls back, believed only with its signature (texts/texts.js)
   THE SHARED RECORDS NEED A DEVICE KEY TOO: with --with-blob, everything under /api/ (orders, customers) answers only an enrolled device
   (header x-custompos-token). The one exception is a stored picture, asked for by its own 64-character hash, because an <img> sends no header.
     POST /v2/photo           a picture of something a store sells, as it is  header x-custompos-token (facts/store.js, which also answers /shop and /shop/<item>)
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
const MAILS = require('../mails/mails');
const { grantsFor } = require('./hub/pingrant');   /* the origin shop's own PIN pass (imported, unedited) */
const staffRules = require('./core/staff');
require('./aggregates/timeclock');   /* the fact types this hub knows; in Stage 2 each module registers its own */

const MAX_BODY = 8 * 1024 * 1024;   /* a whole receive of 1000 facts fits many times over */
const PREAUTH_MAX = 64 * 1024;      /* what a sender the hub cannot name may send before it is cut off */
const PREAUTH_MS = 15000;           /* and how long it has to send it */
const MAX_CONN = 256;               /* connections at once (a small shop has a handful of tablets) */
const registry = require('./core/registry');
const SERVED_ROOT = path.resolve(__dirname, '..');   /* the folder the repo's hub.js serves when mounted (--with-blob) */
/* what the mounted hub.js may answer here: its shared records and the app's own files — nothing else under the folder (stage-2 review) */
const FALLBACK_OK = /^\/(?:api\/[A-Za-z0-9_\/-]*|api\/blob\/[0-9a-f]{64}\.[a-z0-9]{1,8}|pos\.html|builder\.html|index\.html|facts\.bundle\.js|packs\/restaurant\/(?:(?:index|order|bill|practice-card)\.html|(?:engine|shop|register|pay|kitchen|me|office|week|reader|floor|day|deals|lists|bring|taxes|gifts|giftlist|paper|move|party|tips|hours|online|qr|order|offline|sw|amounts|shelf|intake|recipes|slips|printers|bill|cardform|link|typed|past|typing)\.js)|packs\/auction\/(?:feemath|hibid)\.js|packs\/auction\/house\/(?:index\.html|(?:engine|kind|ground|books|checkin|clerk|cashier|door|sheets|sellers|lots|office|sw)\.js)|packs\/store\/(?:(?:index|shop)\.html|(?:engine|kind|counter|orders|ship|mail|goods|import|back|office|shop|address|sw)\.js)|favicon\.ico)?$/;   /* api/blob/<sha256>.<ext>: a record's image, exactly as hub.js names it */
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
  const seen = require('../tools/check-shop').checkShop(html), stop = seen.problems.filter(function (p) { return p.stop; }); if (seen.broken) throw new Error('--app: the program in that file cannot run, so it was not put online: ' + seen.broken); if (stop.length) throw new Error('--app: the settings in that file are wrong, so it was not put online: ' + stop.map(function (p) { return p.words; }).join(' '));
  seen.problems.forEach(function (p) { console.error('[shop file] ' + p.words); });
  const hash = crypto.createHash('sha256').update(html).digest('hex').slice(0, 12), page = html.replace('<script>', function () { return '<script>window.CUSTOMPOS_SERVED = "' + hash + '";</script>\n<script>'; });
  return { hash: hash, version: (/CUSTOMPOS_VERSION = "([^"]+)"/.exec(html) || [])[1] || '', page: Buffer.from(page, 'utf8'), policy: { known: true, loyalty: (flow.endpoints || {}).loyalty, approvals: (flow.endpoints || {}).approvals, discounts: (flow.endpoints || {}).discounts, alert: [(flow.safety || {}).alertPhone], staff: (flow.staff || []).map(function (s) { return s && s.phone; }) } };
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
  let store = null, old = null, gap = null;   /* old: the checks that were put away (facts/past.js), on a hub that runs that part */
  try {
    if (opts.db && !opts.store && (opts.modules || []).some(function (m) { return m.name === 'past'; })) { old = require('./past').openPast(opts.db); try { gap = old.finish(); } catch (e) { if (!/locked|busy/i.test(e.message)) console.error('[old checks] ' + (e && e.stack || e)); } }   /* another hub has it open: said below. Anything else: the checks stay at hand, and it is tried again at the next start */
    if (opts.db && !opts.store) fs.mkdirSync(path.dirname(path.resolve(opts.db)), { recursive: true });   /* a fresh checkout has no data folder yet */
    store = opts.store || (opts.db ? openSqliteStore(opts.db) : null);
  } catch (e) { if (old) old.close(); return Promise.reject(e); }
  /* Stage 2: the modules this hub runs (opts.modules, each from defineModule). With them, ONE judge decides who may write what, and the
     hub checks PINs itself for the facts that need it (facts/modules/define.js, facts/hub/pingrant.js — the origin shop's). Without them, it
     admits any registered type. */
  const mods = opts.modules || [];
  /* @facts @hub — what the hub tells its operator (five wrong PINs for one person on one tablet, among others) */
  const said = opts.notify || function (a) { console.error('[hub alert] ' + (a && (a.kind || a.type) || '') + ' ' + JSON.stringify(a).slice(0, 300)); }, hubAlert = function (a) { if (a && ((a.kind === 'reseeded' && /^the old checks /.test(a.note)) || (opts.fromCopy && a.kind === 'store-rewound' && a.station === 'hub-services'))) return; said(a); };   /* nothing to tell: an old check that is wanted again, and that it renews itself on a copy (renewed), for who started it is told that once already, in words with a date (hub.js) */
  let grants = null, A = null;
  try {
    if (mods.length) { grants = grantsFor({ secret: opts.grantSecret, dataDir: opts.dataDir || (opts.db ? path.dirname(path.resolve(opts.db)) : null), now: opts.now, alert: function (a) { hubAlert(a); } }); A = assemble(mods, { grantCheck: grants.verify }); }
  } catch (e) { if (store && !opts.store) store.close(); if (old) old.close(); return Promise.reject(e); }
  const staffSource = mods.filter(function (m) { return typeof m.provides.staff === 'function'; })[0] || null;
  const hub = makeHub({ persist: store, authority: A ? A.judge : null, notify: hubAlert, now: opts.now, build: opts.build ? function () { return opts.build.hash; } : undefined });
  /* @hub @storage @error — tells whoever looks after the server that the old checks are gone or damaged: at the start, when it is noticed, and every day until it is put right (runHub) */
  let told = 0; const tellOld = function () { const t = old ? old.trouble() : ''; if (!t) { told = 0; return; } if (Date.now() - told < 86400000) return; told = Date.now(); hubAlert({ kind: 'old-checks-' + t, key: 'old-checks-' + t, note: 'the file with the old checks (past.db) ' + (t === 'missing' ? 'is not there, or it is an older one' : 'cannot be read or written') + '. Everything from the last five weeks is here, and work goes on. Until it is put right no more checks are put away. Put past.db back from the newest copy (docs/RESTAURANT-SERVER.md, Old checks)' }); }; tellOld();
  const texts = opts.texts || null, app = opts.app || null, code = appCode(adminKey);
  /* @facts @hub @permission — the enrolled device behind a request's x-custompos-token header, or null */
  const voice = voiceOf(hub), help = helpDesk(hub, voice);
  /* @hub @card — the shop's card readers, when it has any (facts/cards/desk.js) */
  const cards = opts.cards || (hub.facts().some(function (e) { return e.aggregate === 'cards'; }) ? NOREADER : null);   /* none in the settings any more: what is open is still settled, and none is offered */
  /* @hub @backup @card — put back from a copy: it takes a new identity at once, as when a screen finds that it went back in time, and not only when one does. Whoever waits for a word from the hub that was
     knows that this is another. A disk that cannot save it yet is asked again, and until then no card is taken */
  const old1 = opts.fromCopy ? hub.epoch : null, renewed = function () { if (!old1 || hub.epoch !== old1) return true; try { const t = hub.enroll('hub-services', { by: 'the server' }); if (t) hub.pull(t, hub.head + 1, hub.epoch, 1); } catch (e) { console.error('[restored] ' + e.message); } return hub.epoch !== old1; }, renewing = renewed() ? null : setInterval(function () { if (renewed()) clearInterval(renewing); }, 2000); if (renewing) renewing.unref();
  const desk = cards ? require('./cards/desk').cardDesk(Object.assign({ hub: hub, write: function (l) { const r = voice(l); if (!r.ok) console.error('[cards] not written: ' + r.why); return r.ok; }, tell: hubAlert, store: opts.kind === 'store' }, cards)) : null;
  /* @hub @station — the addresses the restaurant's own screens came from in the last day: its guests on the same Wi-Fi share them. This machine itself is not one */
  const homes = new Map(), home = function (from) { return homes.get(from) > Date.now() - 86400000; }, near = function (req) { const a = require('./online').addressOf(req); if (/^(127\.|0:0:0:0$)/.test(a) || homes.get(a) > Date.now() - 600000) return; if (homes.size > 200) homes.clear(); homes.set(a, Date.now()); };
  /* @hub @order — guests' own orders, on a hub that runs that part (facts/online.js) */
  const isStore = opts.kind === 'store', place = { store: 'at the counter', auction: 'at the cashier' }[opts.kind] || 'at the restaurant';
  const paying = desk ? require('./pay').payDoor({ place: place, tipless: isStore, desk: desk, set: desk.set, tell: hubAlert, home: home, fromCopy: opts.fromCopy, epoch: function () { return hub.epoch; }, ready: renewed }) : null;
  const guests = mods.some(function (m) { return m.name === 'online'; }) ? require('./online') : null, door = guests ? guests.guestDoor({ store: isStore, texts: texts && texts.on, mails: opts.mails && opts.mails.on, hub: hub, pay: paying, home: home, write: function (l) { const r = voice(l); if (!r.ok) console.error('[online] not written: ' + r.why); return r.ok; } }) : null;
  /* @hub @customer — a store's e-mails about its orders, when the hub has a mail account (mails/mails.js) */
  const letters = door && isStore && opts.mails && opts.mails.on ? require('./news').newsDesk({ door: door, mails: opts.mails, url: opts.publicUrl, wait: opts.mailWait, copy: opts.fromCopy }) : null;
  /* @hub @catalog — a store's pictures and its public pages, on a hub of that kind (facts/store.js) */
  const S = isStore ? require('./store') : null, photos = S && opts.photos ? S.photoDoor(opts.photos) : null, front = S && door && opts.fallback ? S.front({ page: fs.readFileSync(path.join(SERVED_ROOT, 'packs/store/shop.html'), 'utf8'), good: door.good, menu: door.menu, url: opts.publicUrl }) : null;
  const deviceIn = function (req) { return hub.allowedDevice(String(req.headers['x-custompos-token'] || '')); };
  const operator = function (req) { return sameKey(req.headers['x-custompos-admin'], adminKey); };

  const policy = opts.policy || {}, rules = policy.approvals, coupons = Array.isArray(policy.discounts) ? policy.discounts : [];
  const PASS_OPEN_MS = +process.env.CUSTOMPOS_PASS_OPEN_MS || 120000;
  /* @hub @permission — one yes is for what it was given for: a pass opens the orders and customers it came with in its first two minutes (a long customer list comes in parts), and after that only those again */
  const passes = new Map(); function onlyFor(g, station, key) { const sig = [g.emp, station, g.since].join('|'); let p = passes.get(sig); if (!p) { passes.set(sig, p = { at: +g.since || 0, keys: new Set() });   /* by the PIN it came from: renewing a pass makes no new yes */ if (passes.size > 500) passes.delete(passes.keys().next().value); } if (p.keys.has(key)) return true; if (Date.now() - p.at > PASS_OPEN_MS) return false; p.keys.add(key); return true; }
  /* @facts @hub @permission — what the orders' guard (hub-guard.js) asks about one push: which device sent it, whether the shop has a manager to ask, what it lets a counter do by itself, and whose yes came with each order */
  function shopNow(dev, yes) {
    const staff = grants && staffSource ? staffSource.provides.staff(hub.facts(), []) : null, boss = function (p) { return !!p && p.active !== false && !!p.pin && (p.role === 'owner' || p.role === 'manager'); };
    return { device: dev && dev.station || '', team: !!staff && (staff.employees || []).some(boss), freePct: rules && rules.freePct || 0, earn: policy.loyalty ? policy.loyalty.earnPerDollar || 1 : policy.known ? 0 : null, pointWorth: policy.loyalty ? (policy.loyalty.redeemPoints > 0 ? policy.loyalty.redeemValue / policy.loyalty.redeemPoints : null) : policy.known ? 0 : null,
      need: function (a) { return rules !== false && !(rules && rules[a] === false); },
      coupon: function (code, goods) { const c = coupons.filter(function (x) { return x && String(x.code).toUpperCase() === String(code).toUpperCase(); })[0]; return !c ? 0 : c.pct ? Math.round(goods * c.pct / 100) + 1 : Math.round((c.amount || 0) * 100); },
      yes: function (key) { const g = yes && typeof yes === 'object' && Object.prototype.hasOwnProperty.call(yes, key) ? yes[key] : null; if (!g || typeof g !== 'object' || !staff || !dev) return null; const who = staff.byId.get(String(g.emp)) || null; return boss(who) && !grants.verify(g, dev.station, String(g.emp), g.since, who) && onlyFor(g, dev.station, key) ? { name: who.name || String(g.emp) } : null; },
      ok: function (e) { console.log('[yes] ' + e.by + ' said yes to ' + e.what.join(', ') + ' on ' + (e.number != null ? '#' + e.number : e.key) + ' from ' + (dev && dev.station || '')); },
      tell: function (a) { hubAlert(a); } };
  }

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

  /* @facts @hub @report @station — answers one question about the checks that were put away */
  function pastDoor(req, res, j) {
    const n = function (v) { return Number.isSafeInteger(v) && v >= 0; }; let a = null; if (old && old.trouble()) { tellOld(); send(res, 503, { refused: 'the old checks cannot be read now' }); return; }   /* never 'there is nothing': a screen that was away would take a check for open that was paid */
    if (typeof j.find === 'string') a = { found: old && j.find.trim() ? old.find(j.find.trim().slice(0, 40)) : [] }; else if (typeof j.back === 'string') a = !old || old.meet(hub, j.back) ? { ok: true } : { refused: 'that did not work. Try again' };
    else if (j.newest === true) a = { epoch: hub.epoch, cut: old ? old.done() : 0 }; else if (n(j.gone)) a = Object.assign({ epoch: hub.epoch }, old ? old.gone(j.epoch === hub.epoch ? j.gone : 0, function (id) { return hub.get([id]).length > 0; }) : { cut: 0, last: 0, ids: [] }); else if (n(j.from) && n(j.to)) a = old ? old.between(j.from, j.to, n(j.after) ? j.after : 0) : { facts: [], next: 0 };
    if (!a) { send(res, 400, { refused: 'nobody knows what that asks for' }); return; }
    sendLong(req, res, a);
  }
  /* @hub — an answer that may be long, made small for whoever can read it that way. The last one is kept: a thousand goods are asked for again and again */
  let zipped = { of: null, z: null }; function sendLong(req, res, a) {
    if (!/\bgzip\b/.test(String(req.headers['accept-encoding'] || ''))) { send(res, 200, a); return; } let z = zipped.of === a ? zipped.z : null; if (!z) { const s = Buffer.from(JSON.stringify(a)); if (s.length < 20000) { send(res, 200, a); return; } z = require('./past').zip(s); zipped = { of: a, z: z }; }
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Encoding': 'gzip', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Length': z.length }); res.end(z);
  }
  /* @hub @media — a picture as it is: only from a device of the shop, and never more than a picture may be */
  function photoIn(req, res) {
    if (!deviceIn(req)) { refuse(req, res, 401, { refused: 'this device is not connected to the shop' }); return; } if (!photos) { refuse(req, res, 404, { refused: 'this server keeps no pictures' }); return; } let n = 0, over = false; const parts = [];
    req.on('data', function (c) { if (over) return; n += c.length; if (n > photos.max) { over = true; refuse(req, res, 413, { refused: 'that picture is too large' }); return; } parts.push(c); }); req.on('end', function () { if (over) return; try { send(res, 200, photos.save(Buffer.concat(parts))); } catch (e) { console.error('[pictures] ' + (e && e.stack || e)); send(res, 500, { refused: 'the server could not save that picture' }); } });
  }
  /* @hub @catalog — one of the store's public pages. No other site puts it inside its own */
  function shopPage(res, a) { if (a.to) { res.writeHead(302, { Location: a.to, 'Content-Length': '0' }); res.end(); return; } const b = Buffer.from(a.body, 'utf8'); res.writeHead(a.code, { 'Content-Type': a.type, 'Cache-Control': 'no-cache', 'Content-Security-Policy': 'frame-ancestors \'none\'', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Content-Length': b.length }); res.end(b); }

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
    if (front && req.method === 'GET') { let a = null; try { a = front.answer(url); } catch (e) { console.error('[shop page] ' + (e && e.stack || e)); } if (a) { shopPage(res, a); return; } }
    if (door && opts.fallback && req.method === 'GET' && /^\/order(\/[^/]{1,180})?\/?$/.test(url)) { res.writeHead(302, { Location: '/packs/restaurant/order.html' + (url.split('/')[2] ? '?t=' + url.split('/')[2] : ''), 'Content-Length': '0' }); res.end(); return; }
    if (paying && opts.fallback && req.method === 'GET' && /^\/pay\/[\w-]{20,60}\/?$/.test(url)) { res.writeHead(302, { Location: '/packs/restaurant/bill.html#' + url.split('/')[2], 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow', 'Content-Length': '0' }); res.end(); return; }
    if (opts.fallback && url.indexOf('/v2/') !== 0) {
      if (/^\/packs\/(restaurant\/(order|bill)|store\/shop)\.html$/.test(url)) { res.setHeader('Content-Security-Policy', 'frame-ancestors \'none\''); res.setHeader('X-Frame-Options', 'DENY'); }   /* where a guest pays: no other site puts it inside its own page */
      /* the shop's orders and customers are for its own devices: this hub is meant to be reachable from the internet */
      if (/^\/api\//.test(url) && !(req.method === 'GET' && /^\/api\/blob\//.test(url)) && !deviceIn(req)) { refuse(req, res, 401, { refused: 'this device is not connected to the shop' }); return; }
      if (!FALLBACK_OK.test(url)) { refuse(req, res, 404, { refused: 'no such file here' }); return; }
      if (url === '/api/db' || url === '/api/log' || url === '/api/crash' || url === '/api/attention') { const dev = deviceIn(req); req.shop = function (yes) { return shopNow(dev, yes); }; if (opts.build) req.served = opts.build.hash; }
      try { opts.fallback(req, res); } catch (e) { if (!res.headersSent) refuse(req, res, 400, { refused: 'malformed request' }); else req.socket.destroy(); }
      return;
    }
    try {
      if (req.method === 'GET' && url === '/v2/health') {
        /* a store that refuses writes is NOT healthy: one retry, then 503, so a monitor or a proxy's health check sees a full disk
           (pre-push review). The error's own words (they may name a path) stay on the operator's watch. */
        let bad = !!(hub.persistError || hub.storeUnreadable);
        if (bad && typeof hub.retrySave === 'function') { try { hub.retrySave(); } catch (e) {} bad = !!(hub.persistError || hub.storeUnreadable); }
        const o = opts.wellbeing ? opts.wellbeing() : null, ill = bad || !!(o && !o.ok);   /* the shop's orders are half of it: a server that cannot save them is not well */
        send(res, ill ? 503 : 200, { ok: !ill, epoch: hub.epoch, head: hub.head, store: bad ? 'refusing writes' : 'ok', orders: o ? (o.ok ? 'ok' : o.why) : undefined, app: opts.build ? opts.build.hash : undefined, version: opts.build ? opts.build.version : undefined, past: old ? old.trouble() || undefined : undefined, modules: mods.map(function (m) { return m.name; }) }); return;
      }
      /* @hub @card — a guest pays a check by its link: the link is the only key, and tells nothing but that check */
      if (req.method === 'POST' && (url === '/v2/pay' || url === '/v2/pay-state')) { readJson(req, res, function (j) { try { send(res, 200, !paying ? (url === '/v2/pay' ? { refused: 'Cards cannot be taken here right now. Please pay ' + place + '.' } : { state: 'none' }) : url === '/v2/pay' ? paying.pay(j, require('./online').addressOf(req)) : paying.state(j)); } catch (e) { console.error('[pay] ' + String(e && e.stack || e).slice(0, 600)); send(res, 500, { refused: 'That did not work. Please pay ' + place + '.' }); } }); return; }
      if (door && req.method === 'GET' && url === '/v2/menu') { sendLong(req, res, door.menu()); return; }
      if (door && isStore && req.method === 'GET' && url.indexOf('/v2/good/') === 0) { let id = ''; try { id = decodeURIComponent(url.slice(9)); } catch (e) { /* no such thing */ } const g = door.good(id); if (g) send(res, 200, g); else refuse(req, res, 404, { refused: 'That is not here any more.' }); return; }
      if (req.method === 'POST' && url === '/v2/photo') { photoIn(req, res); return; }
      if (door && req.method === 'POST' && (url === '/v2/order' || url === '/v2/order-state')) { readJson(req, res, function (j) { try { const was = hub.head; send(res, 200, url === '/v2/order' ? door.order(j, guests.addressOf(req)) : door.state(j.id)); if (letters && hub.head !== was) letters.tick(); } catch (e) { console.error('[online] ' + String(e && e.stack || e).slice(0, 600)); send(res, 500, { refused: 'That did not work. Please call.' }); } }); return; }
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
          if (j.allow) { const dev = deviceIn(req), st = grants && staffSource ? staffSource.provides.staff(hub.facts(), []) : null, g = j.allow, who = st && g && typeof g === 'object' ? st.byId.get(String(g.emp)) || null : null;
            if (!who || !(who.role === 'owner' || who.role === 'manager') || grants.door(g, dev.station, who)) { send(res, 200, { ok: false, refused: 'that needs an owner\'s or manager\'s PIN' }); return; } send(res, 200, texts.allow(dev.station, who.name || String(g.emp))); return; }
          if (j.cancel) { send(res, 200, texts.cancel(j.cancel)); return; }
          texts.send(j, deviceIn(req).station).then(function (r) { send(res, 200, r); }, function (e) { console.error('[texts] ' + (e && e.stack || e)); send(res, 500, { status: 'unknown', why: 'the server had a problem, so it may or may not have gone out' }); });
        });
        return;
      }
      /* what became of the e-mails about these orders, and one to the store itself, to see that it works */
      if (req.method === 'POST' && url === '/v2/mail') {
        if (!deviceIn(req)) { refuse(req, res, 401, { refused: 'this device is not connected to the store' }); return; }
        readJson(req, res, function (j) { if (!letters) { send(res, 200, { on: false, mails: {}, trouble: opts.mailWrong || '' }); return; } if (j.test !== true) { send(res, 200, opts.mails.status(j.orders)); return; } letters.test().then(function (r) { send(res, 200, r); }, function (e) { console.error('[e-mails] ' + (e && e.stack || e)); send(res, 500, { status: 'unknown', why: 'The server had a problem' }); }); }); return;
      }
      /* the checks that were put away: those of a time, one that is looked for, one that is wanted back, and what a screen may let go of */
      if (req.method === 'POST' && url === '/v2/past') {
        if (!deviceIn(req)) { refuse(req, res, 401, { refused: 'this device is not connected to the restaurant' }); return; }
        readJson(req, res, function (j) { try { pastDoor(req, res, j); } catch (e) { console.error('[old checks] ' + (e && e.stack || e)); if (!res.headersSent) send(res, 500, { refused: 'the hub could not read the old checks' }); } }); return;
      }
      /* a call for help is written by the server under its own clock: a phone whose clock is wrong is still heard. Sent twice it is one (the first under an id stands) */
      if (req.method === 'POST' && url === '/v2/help') {
        const dev = deviceIn(req); if (!dev) { refuse(req, res, 401, { refused: 'this device is not connected to the shop' }); return; }
        readJson(req, res, function (j) { send(res, 200, help(j && j.report, dev.station, j && j.now)); });
        return;
      }
      if (req.method !== 'POST' || ['/v2/receive', '/v2/pull', '/v2/pin-grant', '/v2/admin/enroll', '/v2/admin/revoke', '/v2/admin/copy', '/v2/admin/stop'].indexOf(url) < 0) { refuse(req, res, 404, { refused: 'no such route' }); return; }
      if (url.indexOf('/v2/admin/') === 0 && !operator(req)) { refuse(req, res, 403, { refused: 'the operator key is needed' }); return; }
      readJson(req, res, function (j) {
        try {
          if (url === '/v2/receive') {
            const was = hub.head;
            /* the name a device gives must be the one its token was enrolled as (stage-2 review: the engine reads the station from the token
               alone, so a device set up under a mistyped name sent nothing it could see was wrong until each fact came back refused). The
               whole bundle is refused, and an empty send is how a tablet checks its name and token at Connect (pos.html factsConnect) */
            const dev = hub.allowedDevice(String((j && j.token) || ''));
            if (dev && j && typeof j.station === 'string' && j.station !== dev.station) { send(res, 200, { refused: 'this setup token belongs to a different device name — check the name the hub gave this device' }); return; }
            let wait = null; if (old && dev && Array.isArray(j.events) && j.events.length <= 1000) { let met = true; try { met = old.meet(hub, j.events); } catch (e) { console.error('[old checks] ' + e.message); wait = old.waits(hub, j.events); tellOld(); } if (met && !wait && old.trouble()) wait = old.waits(hub, j.events); if (!met) { send(res, 200, { refused: 'storage: an old check could not be brought back. Retry' }); return; } }   /* a word about a check that was put away is judged with the whole check at hand */
            if (wait && wait.size) { const r = hub.receive(Object.assign({}, j, { events: j.events.filter(function (e) { return !(e && wait.has(e.id)); }) })); if (r.eventAcks) wait.forEach(function (id) { r.eventAcks.push({ id: id, ok: false, reason: 'storage: the old checks cannot be read now, and this is about one of them. Retry' }); }); send(res, 200, r); if (desk) setImmediate(desk.tick); if (letters && hub.head !== was) letters.tick(); return; }   /* today goes on, whatever became of the old checks */
            send(res, 200, hub.receive(j)); if (desk) setImmediate(desk.tick); if (letters && hub.head !== was) letters.tick(); return;
          }
          /* the pull carries `at` (the fact the tablet holds at its cursor — how a hub restored from an older copy is caught and takes a
             new identity) and `info` (the tablet's clock, build and scope, for the watch); both go to the hub (pre-push review: dropped) */
          if (url === '/v2/pull') { if (paying && hub.allowedDevice(String(j.token || ''))) near(req); send(res, 200, hub.pull(j.token, j.cursor, j.epoch, j.limit, typeof j.at === 'string' ? j.at : undefined, (j.info && typeof j.info === 'object' && !Array.isArray(j.info)) ? j.info : undefined)); return; }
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
            try { if (old) old.done(); const c = require('../tools/copy-shop').copyShop(store, path.dirname(path.resolve(opts.db)), 14, null, j.anyway === true, opts.orders ? opts.orders() : null); if (opts.copied) opts.copied(c); send(res, 200, { ok: true, dir: c.dir, records: c.records }); } catch (e) { hubAlert({ key: 'copy-failed', kind: e.kind || 'copy-failed', note: String(e.message) }); send(res, 500, { refused: String(e.message) }); }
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
    server.once('error', function (e) { if (store && !opts.store) store.close(); if (old) old.close(); reject(e); });
    server.listen(opts.port || 0, opts.host || '127.0.0.1', function () {
      const host = opts.host || '127.0.0.1', port = server.address().port;
      resolve({ url: 'http://' + host + ':' + port, port: port, appPath: app ? '/app/' + code : null, hub: hub, store: store, server: server, old: old,
        /* @hub @clock — when it is time, says that everything that ended before a day is put away. True: it is written down, and the move is done when this hub is closed and opened again (runHub) */
        putAway: function (o) { tellOld(); const c = old && !old.trouble() && !hub.persistError ? require('./past').due(hub.facts(), Date.now(), Object.assign({ store: isStore }, o)) : null; if (!c) return false; if (!old.ready()) { tellOld(); return false; } const r = voice([{ type: 'past.cut', key: 'past', payload: c }]); if (!r.ok) hubAlert({ kind: 'old-checks-kept', key: 'old-checks-kept', note: 'the old checks are not put away, so the screens get slower: ' + r.why }); return r.ok; },
        /* @hub @shell — stop answering, and close the database only if this server opened it */
        close: function () { if (renewing) clearInterval(renewing); return new Promise(function (ok) { server.close(function () { if (store && !opts.store) store.close(); if (old) old.close(); ok(); }); if (texts) texts.close(); if (letters) letters.close(); if (desk) desk.close(); if (typeof server.closeAllConnections === 'function') server.closeAllConnections(); }); } });
    });
  });
}

/* @facts @hub @clock @storage — a hub that puts its old checks away by itself: once a week, at a quiet moment, it closes, the checks are moved, and it opens again on the same address, a second or two later. What a
   screen sends in between waits on that screen, as with any lost connection. make(first): the options for startHubServer. o: {look: how often to see whether it is time, in ms, and what facts/past.js due() takes}.
   Gives {now: the server that runs, close} */
async function runHub(make, o) {
  const x = Object.assign({ look: 300000 }, o); let s = await startHubServer(make(true)), busy = null, closed = false;
  /* @hub — closes and opens. An address that is still taken for a moment is asked for again; when it stays so, this program ends, and whatever watches it starts it afresh */
  const again = async function () { const port = s.port; await s.close(); for (let i = 0; ; i++) { try { s = await startHubServer(Object.assign(make(false), { port: port })); return; } catch (e) { console.error('[old checks] the hub is not open again yet: ' + e.message); if (i > 20) { (x.stop || function () { process.exit(1); })(); return; } await new Promise(function (r) { setTimeout(r, 500); }); } } };
  const see = function () { if (busy || closed) return; let go = false; try { go = s.putAway(x); } catch (e) { console.error('[old checks] ' + (e && e.stack || e)); } if (go) busy = again().then(function () { busy = null; console.log('old checks are put away · head ' + s.hub.head); }); };
  const timer = setInterval(see, x.look); if (timer.unref) timer.unref(); return { now: function () { return s; }, see: function () { see(); return busy || Promise.resolve(); }, close: async function () { closed = true; clearInterval(timer); if (busy) await busy; await s.close(); } };
}

/* what a server without a card reader says of the cards it once asked for */
const NOREADER = { readers: [], driver: { online: function () { return Promise.resolve({ state: 'no', why: 'no card is taken here' }); }, charge: function () { return Promise.resolve({ state: 'no', why: 'no card reader is connected to the hub' }); }, stop: function () { return Promise.resolve(); }, look: function () { return Promise.resolve({ state: 'unknown', why: 'no card reader is connected to the hub' }); }, taken: function () { return Promise.resolve({ state: 'unknown', why: 'no card reader is connected to the hub any more. Look in your card account' }); }, take: function () { return Promise.resolve({ state: 'no', why: 'no card reader is connected to the hub any more' }); }, back: function () { return Promise.resolve({ state: 'no', why: 'no card reader is connected to the hub' }); } } };
/* @facts @hub @identity — the server's own voice: facts it writes itself, all of them or none that matter: true when the hub took every one. list: [{type, key, payload, actor?}] */
function voiceOf(hub) {
  const ev = require('./core/event'), make = require('./core/hlc').makeClock; let clock = make('hub-services'), token = null, seen = 0;
  return function (list) {
    token = token || hub.enroll('hub-services', { by: 'the server' }); if (!token) return { ok: false, why: 'the server cannot save right now' }; const f = hub.facts(); if (f.length < seen) seen = 0; if (clock.peek().t > Date.now() + 300000) { clock = make('hub-services'); seen = 0; }   /* this server's own clock ran ahead and was set right */ for (; seen < f.length; seen++) if (f[seen].hlc.t < Date.now() + 300000) clock.adopt(f[seen].hlc);   /* later than anything here, also when a register's clock is a little ahead. Never by hours: the hub would refuse its own words until then */ let events; try { events = list.map(function (x) { const def = registry.typeDef(x.type), bad = def ? def.validate(x.payload) : 'this server does not keep them'; if (bad) throw new Error(bad); return ev.makeEvent({ type: x.type, aggregate: def.aggregate, key: x.key, payload: x.payload, actor: x.actor == null ? null : x.actor, hlc: clock.now(), station: 'hub-services', at: Date.now() }); }); } catch (e) { return { ok: false, why: e.message, never: true }; }
    const r = hub.receive({ token: token, station: 'hub-services', events: events }), acks = r.eventAcks || [], bad = acks.find(function (a) { return !a || !a.ok; }); return bad || acks.length !== events.length ? { ok: false, why: String((bad && bad.reason) || r.refused || 'not saved') } : { ok: true };
  };
}
/* @facts @employee @clock — writes calls for help down as the server's own facts. A device may send so many an hour; its name goes along, and a time that is off by more than ten minutes becomes the server's */
function helpDesk(hub, voice) {
  const sent = new Map();
  return function (report, from, theirNow) {   /* how long ago it was is told by the device's own clock, right or wrong */
    if (!registry.typeDef('safety.report')) return { ok: false, refused: 'this server does not keep them' };
    const now = Date.now(), n = (sent.get(from) || []).filter(function (t) { return t > now - 3600000; }), p = Object.assign({}, report && typeof report === 'object' && !Array.isArray(report) ? report : {});
    if (hub.facts().some(function (e) { return e.type === 'safety.report' && e.payload.id === p.id; })) return { ok: true };
    if (n.length >= 60) return { ok: false, refused: 'too many from this device in an hour' };
    const ago = +theirNow - p.ts; if (ago >= 0 && ago < 30 * 86400000) p.ts = Math.round(now - ago); else if (!(Math.abs(p.ts - now) < 600000)) p.ts = now;
    const r = voice([{ type: 'safety.report', key: p.id, payload: p }]); if (!r.ok) return Object.assign({ ok: false, refused: r.why }, r.never ? { never: true } : {});
    n.push(now); sent.set(from, n); return { ok: true };
  };
}
/* @startup @backup @card — whether this hub was started from a copy a moment ago: the mark in the copy (hub.js takes it away), or, when it was started once more within five minutes, the one left here */
function freshCopy(dir) { const mark = path.join(dir, 'copy-started'); if (fs.existsSync(path.join(dir, 'copy-made.json'))) { fs.writeFileSync(mark, ''); return true; } if (!fs.existsSync(mark)) return false; if (Math.abs(Date.now() - fs.statSync(mark).mtimeMs) < 300000) return true; fs.rmSync(mark); return false; }
module.exports = { runHub: runHub, startHubServer: startHubServer, freshCopy: freshCopy, readApp: readApp, appCode: appCode, MAX_BODY: MAX_BODY, PREAUTH_MAX: PREAUTH_MAX };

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
  const stop = function (why) { console.error('the hub did not start: ' + why); process.exit(1); };
  /* --with-blob: the repo's hub.js answers everything outside /v2/ (records as blobs, and the app's files) — one hub for both */
  const fromCopy = freshCopy(path.dirname(path.resolve(db)));   /* looked at first: hub.js takes the mark away */
  const fallback = a.indexOf('--with-blob') >= 0 ? (function () {
    /* the orders sit beside the database, outside the served folder, unless a shop already keeps them in the old place */
    if (!process.env.DATA && !fs.existsSync(path.join(SERVED_ROOT, 'hub-data', 'db.json'))) process.env.DATA = path.join(path.dirname(path.resolve(db)), 'orders.json');
    try { return require('../hub.js'); } catch (e) { stop(e.message); } })() : null;
  if ((!fs.existsSync(db) || !fs.statSync(db).size) && ['copies', 'texts.json', 'mails.json'].some(function (f) { return fs.existsSync(path.join(path.dirname(path.resolve(db)), f)); })) stop('the facts database is missing or empty (' + path.resolve(db) + '), but this shop had one: its copies, texts or e-mails are still there. Nothing was changed. Put the newest copy back (docs/SETUP.md).');   /* staff, PINs, hours and settings are in it: an empty one would look like a new shop */
  let app = null, build = null, policy = null, texts = null, textsTell = function (a) { console.error('[hub alert] ' + JSON.stringify(a)); };
  if (a.indexOf('--app') >= 0) { if (!fallback) usage('--app goes with --with-blob'); try { const a1 = readApp(String(opt('--app', ''))); app = a1.page; fallback.knows(app.toString('utf8')); build = { hash: a1.hash, version: a1.version }; policy = a1.policy; } catch (e) { stop(e.message); } }
  if (!office) { try { const st = settingsFrom(process.env); const ph = String(process.env.CUSTOMPOS_ALERT_PHONES || '').split(',').filter(Boolean); texts = openTexts({ file: path.join(path.dirname(path.resolve(db)), 'texts.json'), settings: st, own: { alert: (policy && policy.alert || []).concat(ph), staff: policy && policy.staff || [] }, tell: function (a) { textsTell(a); } }); console.log('texts: ' + (st.on ? 'on' : 'off')); } catch (e) { stop(e.message); } }
  let mails = null, mailWrong = ''; if (!office && process.env.CUSTOMPOS_KIND === 'store') { try { const st = MAILS.settingsFrom(process.env); if (st.on) mails = MAILS.openMails({ file: path.join(path.dirname(path.resolve(db)), 'mails.json'), settings: st, tell: function (a) { textsTell(a); } }); console.log('e-mails: ' + (st.on ? 'on, from ' + st.from : 'off')); } catch (e) { mailWrong = e.message; console.error('no e-mails go out: ' + e.message + '. The store goes on without them'); } }
  /* the modules this hub runs — the staff (with the PIN the hub checks), the time clock, the shop's settings, and the auction lots (the one hub judges all
     three). Without them a hub would judge nobody (stage-2 review: the documented command ran with no rules at all, because only the
     tests passed modules) */
  const modules = office ? [require('./modules/merchants').MERCHANTS]
    : [require('./modules/staff').STAFF, require('./modules/timeclock').TIMECLOCK, require('./modules/settings').SETTINGS, require('./modules/lots').LOTS, require('./modules/board').BOARD, require('./modules/menu').MENU, require('./modules/checks').CHECKS, require('./modules/cards').CARDS, require('./modules/schedule').SCHEDULE, require('./modules/stock').STOCK, require('./modules/floor').FLOOR, require('./modules/till').TILL, require('./modules/tips').TIPS, require('./modules/online').ONLINE, require('./modules/print').PRINT, require('./modules/past').PAST, require('./modules/gifts').GIFTS, require('./modules/sale').SALE];
  const notify = function (a) { console.error('[hub alert] ' + (a && a.kind || '') + ' ' + JSON.stringify(a).slice(0, 300)); if (!fallback || !a) return; if (a.kind === 'store-recovered') return; fallback.notices.add(a); }; textsTell = notify;
  let cards = null; if (!office) try { cards = require('./cards/cardpointe').cardsFrom(process.env); if (cards) { console.log('card readers: ' + (cards.readers.map(function (r) { return r.name + (r.practice ? ' (practice: no card is charged)' : ''); }).join(', ') || 'none')); if (cards.online) console.log('cards on guests\' phones: on' + (cards.online.practice ? ' (practice: no card is charged)' : '')); } } catch (e) { stop(e.message); }
  runHub(function (first) { return { fromCopy: first && fromCopy, cards: cards, build: build, db: db, port: +port, host: host, notify: notify, kind: process.env.CUSTOMPOS_KIND || '', photos: fallback ? fallback.BLOB_DIR : null, publicUrl: process.env.CUSTOMPOS_PUBLIC_URL || '', copied: fallback ? fallback.nightly : null, orders: fallback ? fallback.holds : null, wellbeing: fallback ? fallback.wellbeing : null, fallback: fallback ? fallback.handle : null, office: office, modules: modules, app: app, policy: policy, mailWrong: mailWrong, mails: mails && Object.assign({}, mails, { close: function () { return undefined; } }), texts: texts && Object.assign({}, texts, { close: function () { return undefined; } }) }; })   /* the texts and e-mails go on while the hub closes and opens again (runHub) */
    .then(function (h) { const s = h.now(); if (fallback) setInterval(fallback.wellbeing, 600000).unref(); if (fallback && build) setInterval(function () { const w = h.now().hub.watch().stations; Object.keys(w).forEach(function (n) { const x = w[n], key = 'old-build:' + n; if (x.enrolled && x.oldBuild && Date.now() - x.lastSeen < 600000) fallback.notices.add({ key: key, kind: 'old-build', station: n }); else fallback.notices.done(key); }); }, 600000).unref();   /* a register that did not take the new version in 45 minutes is named to the owner */
      console.log((office ? 'office ' : '') + 'facts hub on ' + s.url + ' · epoch ' + s.hub.epoch + ' · head ' + s.hub.head); if (s.appPath) console.log('the shop\'s app: ' + (process.env.CUSTOMPOS_PUBLIC_URL || s.url).replace(/\/+$/, '') + s.appPath); })
    .catch(function (e) { console.error('the hub did not start: ' + e.message); process.exit(1); });
}
