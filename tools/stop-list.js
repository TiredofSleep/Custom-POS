#!/usr/bin/env node
/* @sms @import @permission — load the people who told an old texting system STOP, so this one never texts them */
/* usage (on the server, with the shop's settings loaded):  node tools/stop-list.js <file>
   The file is a list or a spreadsheet saved as CSV that holds ONLY people who opted out: every phone number found in it is stopped. Loading it twice does no
   harm. Only a customer can undo a stop, by texting START. */
'use strict';
const fs = require('fs');
/* @sms @parse — every US phone number in a file's text, once each, however it was typed */
function numbersIn(text) { return Array.from(new Set((text.match(/(?<![\d])(?:\+?1[-. ]?)?\(?[2-9]\d{2}\)?[-. ]{0,2}[2-9]\d{2}[-. ]?\d{4}(?!\d)/g) || []).map(function (n) { return n.replace(/\D/g, '').slice(-10); }))); }
module.exports = { numbersIn: numbersIn };
if (require.main === module) (async function () {
  const key = process.env.CUSTOMPOS_ADMIN_KEY || '', hub = process.env.CUSTOMPOS_LOCAL_URL || 'http://127.0.0.1:8790', file = process.argv[2];
  if (!file || !key) { console.error('usage: node tools/stop-list.js <file>   (CUSTOMPOS_ADMIN_KEY must be set)'); process.exit(2); }
  const all = numbersIn(fs.readFileSync(file, 'utf8')); if (!all.length) throw new Error('no phone numbers were found in that file');
  let total = 0, added = 0; for (let i = 0; i < all.length; i += 100) { const r = await fetch(hub + '/v2/admin/stop', { method: 'POST', headers: { 'content-type': 'application/json', 'x-custompos-admin': key }, body: JSON.stringify({ numbers: all.slice(i, i + 100) }) }), j = await r.json().catch(function () { return {}; });
    if (!r.ok || !j.ok) throw new Error((j.refused || 'the server answered ' + r.status) + '. Loaded so far: ' + i + ' of ' + all.length); total = j.total; added += j.added; }
  console.log(all.length + ' numbers found, ' + added + ' new. ' + total + ' people are never texted.');
})().catch(function (e) { console.error('NOT FINISHED: ' + e.message); process.exit(1); });
