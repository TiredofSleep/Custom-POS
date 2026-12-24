#!/usr/bin/env node
/* @backup @storage — one complete, checked copy of a shop's data while the server keeps running: the facts database, the orders, the pictures and the texts */
/* usage (on the server, with the shop's settings loaded):  node tools/copy-shop.js
   Asks the running server for a copy, because the server keeps its database locked to itself. The copy goes in <data folder>/copies/<date-time>/,
   is opened and checked before it is called good, and an old one is removed only after that (14 are kept). It holds customers' names and phone
   numbers: keep it private. A copy on the same machine is not a backup until it is also somewhere else. */
'use strict';
const fs = require('fs'), path = require('path');
/* @backup @storage — copy one shop's folder through its open database and prove the copy opens; returns { dir, records }, or throws and leaves no half copy */
function copyShop(store, from, keep, at) {
  const { DatabaseSync } = require('node:sqlite'), to = path.join(from, 'copies'), name = 'shop-' + new Date(at || Date.now()).toISOString().replace(/[:.]/g, '-'), part = path.join(to, name + '.part'), dir = path.join(to, name);
  fs.mkdirSync(part, { recursive: true, mode: 0o700 });
  try {
    store.copyTo(path.join(part, 'facts.db'));
    ['orders.json', 'texts.json'].forEach(function (f) { if (fs.existsSync(path.join(from, f))) fs.copyFileSync(path.join(from, f), path.join(part, f)); });
    if (fs.existsSync(path.join(from, 'blobs'))) fs.cpSync(path.join(from, 'blobs'), path.join(part, 'blobs'), { recursive: true });
    const c = new DatabaseSync(path.join(part, 'facts.db'), { readOnly: true }); let sound; try { sound = c.prepare('PRAGMA integrity_check').get().integrity_check; } finally { c.close(); }
    const o = fs.existsSync(path.join(part, 'orders.json')) ? JSON.parse(fs.readFileSync(path.join(part, 'orders.json'), 'utf8')) : { records: [] };
    if (sound !== 'ok' || !Array.isArray(o.records)) throw new Error('the copy did not check out');
    fs.renameSync(part, dir);
    const old = fs.readdirSync(to).filter(function (f) { return /^shop-[0-9TZ-]+$/.test(f); }).sort(); old.slice(0, Math.max(0, old.length - Math.max(1, keep || 14))).forEach(function (f) { fs.rmSync(path.join(to, f), { recursive: true }); });
    return { dir: dir, records: o.records.length };
  } catch (e) { fs.rmSync(part, { recursive: true, force: true }); throw e; }
}
module.exports = { copyShop: copyShop };
if (require.main === module) {
  const key = process.env.CUSTOMPOS_ADMIN_KEY || '', hub = process.env.CUSTOMPOS_LOCAL_URL || 'http://127.0.0.1:8790';
  if (!key) { console.error('CUSTOMPOS_ADMIN_KEY must be set'); process.exit(2); }
  fetch(hub + '/v2/admin/copy', { method: 'POST', headers: { 'content-type': 'application/json', 'x-custompos-admin': key }, body: '{}' })
    .then(async function (r) { const j = await r.json().catch(function () { return {}; }); if (!r.ok || !j.ok) throw new Error(j.refused || 'the server answered ' + r.status); console.log('copied and checked: ' + j.records + ' orders in ' + j.dir); })
    .catch(function (e) { console.error('NO COPY WAS MADE: ' + e.message); process.exit(1); });
}
