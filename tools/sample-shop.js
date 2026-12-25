#!/usr/bin/env node
/* @builder @proof @deploy — write a made-up shop's file for several computers, to try a server with before a real shop is on it */
/* usage: node tools/sample-shop.js <file to write> <https address>      (npm test uses the same made-up shop) */
'use strict';
const fs = require('fs'), path = require('path');
const FLOW = { flowId: 'sample', label: 'Sample shop', topology: 'linear', storage: 'facts', branding: { name: 'Sample Cleaners', brandColor: '#456' },
  endpoints: { customer: { persist: true }, payment: { tenders: ['cash'], closeGate: 'balanceLE0' }, notify: { template: 'Hi {name}, order #{number} is ready.', auto: true } },
  staff: [{ id: 'e1', name: 'Alex', role: 'owner' }], catalog: [{ id: 'shirt', name: 'Shirt', price: 4, category: 'service', path: ['bench'] }, { id: 'suit', name: 'Suit', price: 14, category: 'service', path: ['bench'] }],
  stations: [{ id: 'reg', type: 'central', label: 'Counter', view: { money: true } }, { id: 'bench', type: 'production', label: 'Bench', view: {} }, { id: 'clock', type: 'timeclock', label: 'Time clock', view: {} }, { id: 'office', type: 'report', label: 'Office', view: { money: true } }] };
/* @builder @proof — the made-up shop as the builder would hand it over: the app with the engine and the shop's settings inside */
function sampleShop(hub) {
  const root = path.join(__dirname, '..'), engine = require('../facts/bundle').build().replace(/<\/script/gi, '<\\/script');
  const head = '<script>' + engine + '</script>\n<script>window.CUSTOMPOS_FLOW = ' + JSON.stringify(Object.assign({}, FLOW, { factsHub: hub })) + '; window.CUSTOMPOS_BUILD = {"version":"sample"};</script>\n<script>window.CUSTOMPOS_HUB = ' + JSON.stringify(hub) + ';</script>\n';
  return fs.readFileSync(path.join(root, 'pos.html'), 'utf8').replace('<script>', function () { return head + '<script>'; });
}
module.exports = { sampleShop: sampleShop };
if (require.main === module) { const a = process.argv.slice(2); if (a.length !== 2 || !/^https?:\/\//.test(a[1])) { console.error('usage: node tools/sample-shop.js <file to write> <https address>'); process.exit(2); } fs.writeFileSync(a[0], sampleShop(a[1].replace(/\/+$/, ''))); }
