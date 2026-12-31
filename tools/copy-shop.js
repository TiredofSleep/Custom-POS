#!/usr/bin/env node
/* @backup @storage — one complete, checked copy of a shop's data while the server keeps running: the facts database, the orders, the pictures and the texts */
/* usage (on the server, with the shop's settings loaded):  node tools/copy-shop.js
   Asks the running server for a copy, because the server keeps its database locked to itself. The copy goes in <data folder>/copies/<date-time>/,
   is opened and checked before it is called good, and an old one is removed only after that (14 are kept). It holds customers' names and phone
   numbers: keep it private. A copy that holds many fewer orders than the last one is refused, unless a person adds --anyway. A copy on the same machine is not a backup until it is also somewhere else. */
'use strict';
const fs = require('fs'), path = require('path');
/* @backup @audit — a file's size and its SHA-256 */
function hash(p) { const h = require('crypto').createHash('sha256'), f = fs.openSync(p, 'r'), b = Buffer.alloc(1048576); let n = 0; try { for (let k; (k = fs.readSync(f, b, 0, b.length, null)) > 0;) { n += k; h.update(b.subarray(0, k)); } } finally { fs.closeSync(f); } return [n, h.digest('hex')]; }
/* @backup @audit — each file of a folder with its size and its SHA-256: { 'blobs/x.jpg': [1234, 'ab…'] }. It goes into the copy as files.json, so that a damaged picture is noticed too */
function list(dir, under) { const out = {}; fs.readdirSync(path.join(dir, under || '')).sort().forEach(function (n) { const name = under ? under + '/' + n : n, p = path.join(dir, name), s = fs.lstatSync(p); if (s.isDirectory()) { Object.assign(out, list(dir, name)); return; } if (!s.isFile() || /^(files|copy-made)\.json$|^(facts|past)\.db-/.test(name)) return; out[name] = hash(p); }); return out; }
/* @backup @fact — how many entries a copy holds, the old checks of a restaurant (facts/past.js) too */
function entriesOf(dir) { const old = require('../facts/past').read(path.join(dir, 'past.db')).n; const { DatabaseSync } = require('node:sqlite'), d = new DatabaseSync(path.join(dir, 'facts.db'), { readOnly: true }); try { return d.prepare('SELECT COUNT(*) n FROM events').get().n + old; } finally { d.close(); } }
/* @backup — what the newest good copy holds: { orders, customers, entries, name }, or null when there is none that can be read. A restaurant has no file of orders */
function lastCopy(to) { for (const f of fs.existsSync(to) ? fs.readdirSync(to).filter(function (x) { return /^shop-[0-9TZ-]+$/.test(x); }).sort().reverse() : []) { try { const g = path.join(to, f, 'orders.json'), o = fs.existsSync(g) ? JSON.parse(fs.readFileSync(g, 'utf8')) : { records: [] }; if (Array.isArray(o.records)) return { orders: o.records.length, customers: (o.customers || []).length, entries: entriesOf(path.join(to, f)), name: f }; } catch (e) {} } return null; }
/* @backup @storage — the old checks into a copy. They change once a week and only grow, so when the newest copy has the very same file, both share it on the disk. A server never writes to a shared one (facts/past.js, mine) */
function oldChecks(from, part, to) { const f = path.join(from, 'past.db'), dest = path.join(part, 'past.db'); if (!fs.existsSync(f)) return; const was = lastCopy(to), g = was && path.join(to, was.name, 'past.db'); if (g && fs.existsSync(g) && fs.statSync(g).size === fs.statSync(f).size && hash(g)[1] === hash(f)[1]) try { fs.linkSync(g, dest); return; } catch (e) { /* this disk cannot: a file of its own */ } fs.copyFileSync(f, dest); }
/* @backup @storage @media — the pictures into a copy. One is named by its own content and never changes, so what the newest copy has, whole, both copies share on the disk: fourteen copies of a store's photos take the room of one */
function pictures(from, part, to) { const d = path.join(from, 'blobs'), dest = path.join(part, 'blobs'), was = fs.existsSync(d) && lastCopy(to), had = was ? path.join(to, was.name, 'blobs') : ''; if (!fs.existsSync(d)) return; fs.mkdirSync(dest, { recursive: true });
  fs.readdirSync(d).forEach(function (n) { const f = path.join(d, n), g = had && path.join(had, n), sum = (/^([0-9a-f]{64})\.[a-z0-9]{1,8}$/.exec(n) || [])[1]; if (!fs.lstatSync(f).isFile() || /\.part$/.test(n)) return; if (sum && g && fs.existsSync(g) && hash(g)[1] === sum) try { fs.linkSync(g, path.join(dest, n)); return; } catch (e) { /* this disk cannot: a file of its own */ } fs.copyFileSync(f, path.join(dest, n)); }); }
/* @backup @storage — copy one shop's folder through its open database and prove the copy opens; returns { dir, records }, or throws and leaves no half copy. hub: { data: where the orders file is, orders: how many the running server holds } */
function copyShop(store, from, keep, at, anyway, hub) {
  const data = hub && hub.data || path.join(from, 'orders.json'), beside = path.dirname(data);   /* an older shop keeps its orders, pictures and log in another folder than the database */
  const { DatabaseSync } = require('node:sqlite'), to = path.join(from, 'copies'), name = 'shop-' + new Date(at || Date.now()).toISOString().replace(/[:.]/g, '-'), part = path.join(to, name + '.part'), dir = path.join(to, name);
  fs.mkdirSync(part, { recursive: true, mode: 0o700 });
  try {
    store.copyTo(path.join(part, 'facts.db')); oldChecks(from, part, to);
    if (fs.existsSync(data)) fs.copyFileSync(data, path.join(part, 'orders.json')); ['texts.json', 'mails.json'].forEach(function (f) { if (fs.existsSync(path.join(from, f))) fs.copyFileSync(path.join(from, f), path.join(part, f)); });
    ['attention.json', 'set-aside.jsonl', 'gaps.json'].forEach(function (f) { if (fs.existsSync(path.join(beside, f))) fs.copyFileSync(path.join(beside, f), path.join(part, f)); });
    pictures(beside, part, to); if (fs.existsSync(path.join(beside, 'activity'))) fs.cpSync(path.join(beside, 'activity'), path.join(part, 'activity'), { recursive: true });
    fs.writeFileSync(path.join(part, 'copy-made.json'), JSON.stringify({ at: at || Date.now() }));   /* a server started on this folder says that it is a copy */
    const c = new DatabaseSync(path.join(part, 'facts.db'), { readOnly: true }); let sound; try { sound = c.prepare('PRAGMA integrity_check').get().integrity_check; } finally { c.close(); }
    const o = fs.existsSync(path.join(part, 'orders.json')) ? JSON.parse(fs.readFileSync(path.join(part, 'orders.json'), 'utf8')) : { records: [] };
    if (sound !== 'ok' || !Array.isArray(o.records)) throw new Error('the copy did not check out');
    if (hub && hub.orders > o.records.length) throw new Error('the server holds ' + hub.orders + ' orders and the file on disk (' + data + ') holds ' + o.records.length);
    /* orders, customers and entries are only ever added, so a copy that holds many fewer is a sign that something was lost. It must not push the good ones out */
    const was = lastCopy(to), has = { orders: o.records.length, customers: (o.customers || []).length, entries: entriesOf(part) }, less = was && ['orders', 'customers', 'entries'].filter(function (k) { return was[k] >= 5 && has[k] < was[k] * 0.9; })[0];
    if (less && !anyway) { const e = new Error('the shop\'s data holds ' + has[less] + ' ' + less + ' now, and the last good copy holds ' + was[less] + ' (' + was.name + '). Nothing was copied and no copy was removed. If that is right, run it again with --anyway'); e.kind = 'copy-smaller'; throw e; }
    fs.writeFileSync(path.join(part, 'files.json'), JSON.stringify(list(part)));
    fs.renameSync(part, dir);
    const old = fs.readdirSync(to).filter(function (f) { return /^shop-[0-9TZ-]+$/.test(f); }).sort(); old.slice(0, Math.max(0, old.length - Math.max(1, keep || 14))).forEach(function (f) { fs.rmSync(path.join(to, f), { recursive: true }); });
    return { dir: dir, records: o.records.length, shop: o };
  } catch (e) { fs.rmSync(part, { recursive: true, force: true }); throw e; }
}
module.exports = { copyShop: copyShop, list: list };
if (require.main === module) {
  const key = process.env.CUSTOMPOS_ADMIN_KEY || '', hub = process.env.CUSTOMPOS_LOCAL_URL || 'http://127.0.0.1:8790';
  if (!key) { console.error('CUSTOMPOS_ADMIN_KEY must be set'); process.exit(2); }
  fetch(hub + '/v2/admin/copy', { method: 'POST', headers: { 'content-type': 'application/json', 'x-custompos-admin': key }, body: JSON.stringify({ anyway: process.argv.indexOf('--anyway') > 0 }) })
    .then(async function (r) { const j = await r.json().catch(function () { return {}; }); if (!r.ok || !j.ok) throw new Error(j.refused || 'the server answered ' + r.status); console.log('copied and checked: ' + j.records + ' orders in ' + j.dir); })
    .catch(function (e) { console.error('NO COPY WAS MADE: ' + e.message); process.exit(1); });
}
