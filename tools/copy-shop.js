#!/usr/bin/env node
/* @backup @storage — one complete, checked copy of a shop's data while the server keeps running: the facts database, the orders, the pictures and the texts */
/* usage (on the server, with the shop's settings loaded):  node tools/copy-shop.js
   Asks the running server for a copy, because the server keeps its database locked to itself. The copy goes in <data folder>/copies/<date-time>/,
   is opened and checked before it is called good, and an old one is removed only after that (14 are kept). It holds customers' names and phone
   numbers: keep it private. A copy that holds many fewer orders than the last one is refused, unless a person adds --anyway. A copy on the same machine is not a backup until it is also somewhere else. */
'use strict';
const fs = require('fs'), path = require('path');
/* @backup — what the newest good copy holds: { orders, customers, name }, or null when there is none that can be read */
function lastCopy(to) { for (const f of fs.existsSync(to) ? fs.readdirSync(to).filter(function (x) { return /^shop-[0-9TZ-]+$/.test(x); }).sort().reverse() : []) { try { const o = JSON.parse(fs.readFileSync(path.join(to, f, 'orders.json'), 'utf8')); if (Array.isArray(o.records)) return { orders: o.records.length, customers: (o.customers || []).length, name: f }; } catch (e) {} } return null; }
/* @backup @storage — copy one shop's folder through its open database and prove the copy opens; returns { dir, records }, or throws and leaves no half copy. hub: { data: where the orders file is, orders: how many the running server holds } */
function copyShop(store, from, keep, at, anyway, hub) {
  const data = hub && hub.data || path.join(from, 'orders.json'), beside = path.dirname(data);   /* an older shop keeps its orders, pictures and log in another folder than the database */
  const { DatabaseSync } = require('node:sqlite'), to = path.join(from, 'copies'), name = 'shop-' + new Date(at || Date.now()).toISOString().replace(/[:.]/g, '-'), part = path.join(to, name + '.part'), dir = path.join(to, name);
  fs.mkdirSync(part, { recursive: true, mode: 0o700 });
  try {
    store.copyTo(path.join(part, 'facts.db'));
    if (fs.existsSync(data)) fs.copyFileSync(data, path.join(part, 'orders.json')); if (fs.existsSync(path.join(from, 'texts.json'))) fs.copyFileSync(path.join(from, 'texts.json'), path.join(part, 'texts.json'));
    ['attention.json', 'set-aside.jsonl'].forEach(function (f) { if (fs.existsSync(path.join(beside, f))) fs.copyFileSync(path.join(beside, f), path.join(part, f)); });
    ['blobs', 'activity'].forEach(function (f) { if (fs.existsSync(path.join(beside, f))) fs.cpSync(path.join(beside, f), path.join(part, f), { recursive: true }); });
    fs.writeFileSync(path.join(part, 'copy-made.json'), JSON.stringify({ at: at || Date.now() }));   /* a server started on this folder says that it is a copy */
    const c = new DatabaseSync(path.join(part, 'facts.db'), { readOnly: true }); let sound; try { sound = c.prepare('PRAGMA integrity_check').get().integrity_check; } finally { c.close(); }
    const o = fs.existsSync(path.join(part, 'orders.json')) ? JSON.parse(fs.readFileSync(path.join(part, 'orders.json'), 'utf8')) : { records: [] };
    if (sound !== 'ok' || !Array.isArray(o.records)) throw new Error('the copy did not check out');
    if (hub && hub.orders > o.records.length) throw new Error('the server holds ' + hub.orders + ' orders and the file on disk (' + data + ') holds ' + o.records.length);
    /* orders and customers are only ever added, so a copy that holds many fewer is a sign that something was lost. It must not push the good ones out */
    const was = lastCopy(to), has = { orders: o.records.length, customers: (o.customers || []).length }, less = was && ['orders', 'customers'].filter(function (k) { return was[k] >= 5 && has[k] < was[k] * 0.9; })[0];
    if (less && !anyway) { const e = new Error('the shop\'s data holds ' + has[less] + ' ' + less + ' now, and the last good copy holds ' + was[less] + ' (' + was.name + '). Nothing was copied and no copy was removed. If that is right, run it again with --anyway'); e.kind = 'copy-smaller'; throw e; }
    fs.renameSync(part, dir);
    const old = fs.readdirSync(to).filter(function (f) { return /^shop-[0-9TZ-]+$/.test(f); }).sort(); old.slice(0, Math.max(0, old.length - Math.max(1, keep || 14))).forEach(function (f) { fs.rmSync(path.join(to, f), { recursive: true }); });
    return { dir: dir, records: o.records.length, shop: o };
  } catch (e) { fs.rmSync(part, { recursive: true, force: true }); throw e; }
}
module.exports = { copyShop: copyShop };
if (require.main === module) {
  const key = process.env.CUSTOMPOS_ADMIN_KEY || '', hub = process.env.CUSTOMPOS_LOCAL_URL || 'http://127.0.0.1:8790';
  if (!key) { console.error('CUSTOMPOS_ADMIN_KEY must be set'); process.exit(2); }
  fetch(hub + '/v2/admin/copy', { method: 'POST', headers: { 'content-type': 'application/json', 'x-custompos-admin': key }, body: JSON.stringify({ anyway: process.argv.indexOf('--anyway') > 0 }) })
    .then(async function (r) { const j = await r.json().catch(function () { return {}; }); if (!r.ok || !j.ok) throw new Error(j.refused || 'the server answered ' + r.status); console.log('copied and checked: ' + j.records + ' orders in ' + j.dir); })
    .catch(function (e) { console.error('NO COPY WAS MADE: ' + e.message); process.exit(1); });
}
