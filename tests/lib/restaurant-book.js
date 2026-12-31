/* @proof @fact — a restaurant's record of many weeks, written as a hub would have it, for the proofs about old checks (facts/test/past.test.js, tests/restaurant-past.js) */
'use strict';
const path = require('path'), ev = require('../../facts/core/event'), registry = require('../../facts/core/registry'), { openSqliteStore } = require('../../facts/hub/sqlite-store'), S = require('../../facts/modules/staff'); ['menu', 'checks', 'cards', 'stock', 'floor', 'till', 'tips', 'online', 'print', 'past', 'settings'].forEach(function (m) { require('../../facts/modules/' + m); });
const DAY = 86400000, PIN = '4821';

/* @proof @fact — a restaurant's record as a hub holds it: put(days ago, type, payload, by whom) writes one fact that long ago */
function book(now) {
  const l = []; let c = 0; const put = function (ago, type, p, actor, st) { const d = registry.typeDef(type), at = Math.round(now - ago * DAY) + (c++), bad = d.validate(p); if (bad) throw new Error(type + ': ' + bad); const e = ev.makeEvent({ type: type, aggregate: d.aggregate, key: String(p.id || p.ask || p.thing || p.item || p.empId || 'x'), payload: p, hlc: { t: at, c: 0, id: st || 'old till' }, station: st || 'old till', actor: actor === undefined ? 'sam' : actor, at: at }); e.pos = l.length + 1; e.epoch = 'ep-test'; e.hubAt = at; l.push(e); return e; };
  /* a check of so many burgers at $10, rung and sent, and paid unless `open` */
  const check = function (ago, id, n, open, more) { put(ago, 'check.open', Object.assign({ id: id, by: 'sam', no: 'A' + (l.length % 90 + 1), taxPpm: 100000, set: Object.assign({ kind: 'dinein', table: '4', guests: 2 }, more) })); put(ago, 'check.item', { id: id, by: 'sam', line: 'l-' + id, item: 'burger', name: 'Burger', cents: 1000, qty: n, station: 'grill' }); put(ago, 'check.send', { id: id, by: 'sam', lines: ['l-' + id] }); if (!open) put(ago, 'check.pay', { id: id, by: 'sam', pay: 'p-' + id, how: 'cash', cents: n * 1100, tip: 200 }); };
  put(300, 'employee.set', { empId: 'own', set: { name: 'Ola', role: 'owner', pin: S.pinRecordSync(PIN) } }, null); put(300, 'employee.set', { empId: 'sam', set: { name: 'Sam', role: 'staff', pin: S.pinRecordSync('6147') } }, 'own'); put(300, 'menu.set', { item: 'burger', set: { name: 'Burger', cents: 1000, category: 'Food', station: 'grill' } }, 'own');
  return { l: l, put: put, check: check, save: function (dir) { const s = openSqliteStore(path.join(dir, 'facts.db')); s.save({ epoch: 'ep-test', head: l.length, master: l, devices: [], cursors: [], alerts: [], alertKeys: [] }); s.close(); } };
}
/* @proof — fifty days of a small restaurant, with all that is awkward in it */
function awkward(now) {
  const b = book(now); b.put(60, 'stock.set', { thing: 'bun', set: { name: 'Bun', unit: 'each', low: 5, par: 50 } }, 'own'); b.put(60, 'stock.recipe', { item: 'burger', uses: [{ thing: 'bun', micro: 1000000 }] }, 'own'); b.put(59, 'stock.got', { got: 'g1', by: 'sam', lines: [{ thing: 'bun', micro: 200000000, cents: 5000 }] }); b.put(58, 'stock.count', { count: 'n1', by: 'sam', lines: [{ thing: 'bun', micro: 190000000 }] }); b.put(57, 'menu.out', { item: 'burger', left: 90, by: 'sam' });
  for (let d = 50; d >= 0; d -= 2) b.check(d + 0.5, 'c' + d, 1); b.check(48, 'open', 1, true); b.check(47, 'from', 2, true); b.put(47, 'check.open', { id: 'to', by: 'sam', no: 'B1', taxPpm: 100000, set: { kind: 'dinein', table: '5' } }); b.put(47, 'check.move', { id: 'from', by: 'sam', to: 'to', lines: ['l-from'] }); b.put(3, 'check.pay', { id: 'to', by: 'sam', pay: 'p-to', how: 'cash', cents: 2200, tip: 0 });
  b.check(46, 'over', 1); b.put(45.9, 'check.pay', { id: 'over', by: 'sam', pay: 'p2', how: 'cash', cents: 500, tip: 0 }); return b;
}

module.exports = { book: book, awkward: awkward };
