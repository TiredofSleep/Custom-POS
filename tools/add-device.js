#!/usr/bin/env node
/* @hub @station @identity — add one of the shop's devices: asks the hub for its key and prints the one link that connects it */
/* usage (on the server, with the shop's settings loaded):  node tools/add-device.js "Front counter"
   Open the link once, on that device only, and press Connect. The link holds the device's key, so treat it like a door key: do not post it or
   print it. Adding the same name again gives a new key and turns the old one off. To turn off a lost device:  node tools/add-device.js --off "Front counter" */
'use strict';
const { appCode } = require('../facts/server');
const args = process.argv.slice(2), off = args[0] === '--off', name = (off ? args[1] : args[0]) || '';
const key = process.env.CUSTOMPOS_ADMIN_KEY || '', hub = (process.env.CUSTOMPOS_PUBLIC_URL || '').replace(/\/+$/, '');
if (!/^[A-Za-z0-9][A-Za-z0-9 _.-]{0,63}$/.test(name) || !key || !hub) { console.error('usage: node tools/add-device.js [--off] "<device name>"   (CUSTOMPOS_ADMIN_KEY and CUSTOMPOS_PUBLIC_URL must be set)'); process.exit(2); }
fetch(hub + '/v2/admin/' + (off ? 'revoke' : 'enroll'), { method: 'POST', headers: { 'content-type': 'application/json', 'x-custompos-admin': key }, body: JSON.stringify({ station: name, by: 'add-device' }) })
  .then(async function (r) { const j = await r.json().catch(function () { return {}; }); if (!r.ok || !j.ok) throw new Error(j.refused || 'the hub answered ' + r.status);
    if (off) { console.log(j.revoked ? '"' + name + '" can no longer see the shop.' : 'No device called "' + name + '" was connected.'); return; }
    console.log('Open this once on "' + name + '", then press Connect:\n' + hub + '/app/' + appCode(key) + '#connect=' + encodeURIComponent(name) + '~' + j.token); })
  .catch(function (e) { console.error('it did not work: ' + e.message); process.exit(1); });
