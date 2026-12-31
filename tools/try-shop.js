#!/usr/bin/env node
/* @hub @proof @deploy — try a running server the way a shop would use it, with made-up orders: strangers refused, two devices sharing, their own ticket numbers, a lost tablet shut off */
/* usage (with the server's settings loaded):  node tools/try-shop.js          rings two made-up orders and checks everything
                                              node tools/try-shop.js --count   says how many orders the server holds
   Only for a server with made-up data on it (deploy/server/try.sh): it adds orders and devices. It refuses to run unless CUSTOMPOS_TRY=yes. */
'use strict';
const { appCode } = require('../facts/server');
const key = process.env.CUSTOMPOS_ADMIN_KEY || '', hub = (process.env.CUSTOMPOS_PUBLIC_URL || '').replace(/\/+$/, ''), local = process.env.CUSTOMPOS_LOCAL_URL || '';
if (process.env.CUSTOMPOS_TRY !== 'yes' || !key || !hub) { console.error('this is only for a try-out server (deploy/server/try.sh)'); process.exit(2); }
const J = { 'content-type': 'application/json' }; let bad = 0;
/* @proof — one check, said out loud */
function say(ok, w) { console.log((ok ? '  ok    ' : '  FAIL  ') + w); if (!ok) bad++; }
/* @hub — one call to the server, through its public address unless told otherwise: { code, json } */
async function ask(door, body, headers, base) { const r = await fetch((base || hub) + door, { method: body === undefined ? 'GET' : 'POST', headers: Object.assign({}, body === undefined ? {} : J, headers), body: body === undefined ? undefined : JSON.stringify(body) }); let j = null; const t = await r.text(); try { j = JSON.parse(t); } catch (e) {} return { code: r.status, json: j, text: t }; }
/* @hub @identity — give a made-up device its key, and the headers it would send */
async function device(name) { const r = await ask('/v2/admin/enroll', { station: name, by: 'try-shop' }, { 'x-custompos-admin': key }, local); if (!r.json || !r.json.token) throw new Error('could not add a device: ' + r.code); return { 'x-custompos-token': r.json.token }; }
(async function () {
  if (process.argv[2] === '--count') { const d = await device('try-counter'), r = await ask('/api/db', undefined, d, local); console.log(r.json.db.records.length); return; }
  say((await ask('/v2/health')).json.ok === true, 'the server answers at ' + hub);
  for (const door of ['/api/db', '/api/health', '/v2/admin/watch', '/orders.json', '/texts.json', '/mails.json', '/facts.db']) { const r = await ask(door); say(r.code >= 400, 'a stranger gets nothing from ' + door + ' (' + r.code + ')'); }
  const app = await ask('/app/' + appCode(key)); say(app.code === 200 && /Sample Cleaners/.test(app.text), 'the shop\'s app opens at its private address'); say((await ask('/app/' + '0'.repeat(32))).code === 404, 'and a guessed address finds nothing');
  const A = await device('try-front'), B = await device('try-back'), a = await ask('/api/numbers', { seq: 0 }, A), b = await ask('/api/numbers', { seq: 0 }, B);
  say(a.json.from > 0 && b.json.from > a.json.to, 'two devices get their own ticket numbers (' + a.json.from + ' and ' + b.json.from + ')');
  const order = function (n, who) { return { id: 'try-' + n + '-' + Date.now(), number: n, status: 'INPROGRESS', lines: [{ id: 'L' + n, name: 'Shirt', price: 4, qty: 1, path: ['bench'], stage: 0 }], tenders: [], ts: Date.now(), upd: Date.now() * 1000, customer: { name: who, phone: '' } }; }, x = order(a.json.from, 'Try One'), y = order(b.json.from, 'Try Two');
  await Promise.all([ask('/api/db', { db: { records: [x], customers: [] } }, A), ask('/api/db', { db: { records: [y], customers: [] } }, B)]);
  const all = (await ask('/api/db', undefined, A)).json.db.records.map(function (r) { return r.id; }); say(all.indexOf(x.id) >= 0 && all.indexOf(y.id) >= 0, 'two orders sent at the same moment are both kept');
  const t = await ask('/v2/text-status', { keys: [] }, A); say(t.code === 200 && t.json.on === false, 'texting is off');
  await ask('/v2/admin/revoke', { station: 'try-back' }, { 'x-custompos-admin': key }, local); say((await ask('/api/db', undefined, B)).code === 401 && (await ask('/api/db', undefined, A)).code === 200, 'a lost tablet is shut off, and the other carries on');
  console.log(bad ? bad + ' FAILED' : 'all good'); process.exit(bad ? 1 : 0);
})().catch(function (e) { console.error('  FAIL  the try-out broke: ' + (e.cause && e.cause.message || e.message)); process.exit(1); });
