#!/usr/bin/env node
/* @hub @station @identity — add one of the shop's devices: asks the hub for its key and prints the one link that connects it */
/* usage (on the server, with the shop's settings loaded):  node tools/add-device.js "Front counter"
   Open the link once, on that device only, and press Connect. The link holds the device's key, so treat it like a door key: do not post it or
   print it. Adding the same name again gives a new key and turns the old one off. To turn off a lost device:  node tools/add-device.js --off "Front counter"
   For a program instead of a screen (a print hub):  node tools/add-device.js --key "Print hub"  prints the bare key. With CUSTOMPOS_KIND=restaurant, =auction or =store in the settings the link opens that page */
'use strict';
const { appCode } = require('../facts/server');
const args = process.argv.slice(2), off = args[0] === '--off', bare = args[0] === '--key', page = { restaurant: '/packs/restaurant/index.html', auction: '/packs/auction/house/index.html', store: '/packs/store/index.html' }[process.env.CUSTOMPOS_KIND], name = ((off || bare ? args[1] : args[0]) || '').normalize('NFC').replace(/[\u2018\u2019]/g, "'").trim();   // a phone types a curly apostrophe: same name
const key = process.env.CUSTOMPOS_ADMIN_KEY || '', hub = (process.env.CUSTOMPOS_PUBLIC_URL || '').replace(/\/+$/, ''), near = (process.env.CUSTOMPOS_LOCAL_URL || hub).replace(/\/+$/, '');
if (!name) { console.error('usage: node tools/add-device.js [--off] "<device name>"'); process.exit(2); }
if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} '_.:-]*$/u.test(name) || name.length > 64) { console.error('"' + name + '" will not work as a device name. Use letters, numbers, spaces, apostrophes, dots, colons, dashes and underscores, starting with a letter or number, 64 at most.'); process.exit(2); }
if (!key || !(hub || near)) { console.error('the shop\'s settings are not loaded: CUSTOMPOS_ADMIN_KEY and CUSTOMPOS_PUBLIC_URL must be set'); process.exit(2); }
fetch(near + '/v2/admin/' + (off ? 'revoke' : 'enroll'), { method: 'POST', headers: { 'content-type': 'application/json', 'x-custompos-admin': key }, body: JSON.stringify({ station: name, by: 'add-device' }) })
  .then(async function (r) { const j = await r.json().catch(function () { return {}; }); if (!r.ok || !j.ok) throw new Error(j.refused || 'the hub answered ' + r.status);
    if (off) { console.log(j.revoked ? '"' + name + '" can no longer see the shop.' : 'No device called "' + name + '" was connected.'); return; }
    if (bare) { console.log(j.token); return; }
    console.log('Open this once on "' + name + '", then press Connect:\n' + hub + (page || '/app/' + appCode(key)) + '#connect=' + encodeURIComponent(name).replace(/'/g, '%27') + '~' + j.token); })
  .catch(function (e) { console.error('it did not work: ' + e.message); process.exit(1); });
