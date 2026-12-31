'use strict';
/* @demo @hub @fact — what the sample shops share: a team with PINs, numbers that look like chance, and the way their days get onto an empty hub (facts/practice/shop.js, sale.js) */
const ev = require('../core/event'), { makeClock } = require('../core/hlc'), registry = require('../core/registry'), S = require('../core/staff');
/* @demo @employee — people from [id, name, role, PIN, job, rate]. Their PINs stand on the sign-in page of the practice shop, and are for nothing else */
function team(l) { return l.map(function (p, i) { return { id: p[0], name: p[1], role: p[2], pin: p[3], dept: p[4], rate: p[5], salt: ('0' + (i + 1)).repeat(16) }; }); }
/* @demo @employee — the PIN of one of them as it is kept */
async function lock(p) { return { salt: p.salt, hash: await S.pinHash(p.pin, p.salt) }; }
/* @demo — numbers that look like chance and are the same every time, so the sample always adds up the same */
function dice(seed) { let s = seed; return function (n) { s = (s * 48271) % (2 ** 31 - 1); return s % n; }; }
/* @demo @hub @fact — writes what happened, [{at, type, p, who, station}], in the order it happened, each by its own screen's clock. p may be a function, asked when it is its turn; id is there after */
function write(hub, list, now) {
  const keys = {}, clocks = {}, by = {}, late = now - 1000; list.forEach(function (x, i) { x.i = i; if (x.at > late) x.at = late; }); list.sort(function (a, b) { return a.at - b.at || a.i - b.i; });
  list.forEach(function (x) { const st = x.station, def = registry.typeDef(x.type), p = typeof x.p === 'function' ? x.p() : x.p, bad = def.validate(p); if (bad) throw new Error('the sample ' + x.type + ': ' + bad); clocks[st] = clocks[st] || { at: 0, c: null }; clocks[st].at = x.at; clocks[st].c = clocks[st].c || makeClock(st, { now: function () { return clocks[st].at; } });
    const e = ev.makeEvent({ type: x.type, aggregate: def.aggregate, key: p.id || p.item || p.empId || 'shop', payload: p, hlc: clocks[st].c.now(), station: st, actor: x.who, at: x.at }); x.id = e.id; (by[st] = by[st] || []).push(e); });
  Object.keys(by).forEach(function (st) { keys[st] = hub.enroll(st, { by: 'the sample' }); const r = hub.receive({ token: keys[st], station: st, events: by[st] }), no = (r.eventAcks || []).find(function (a) { return !a.ok; }); if (r.refused || no) throw new Error('the sample was not taken: ' + (r.refused || no.reason)); });
}
module.exports = { write: write, dice: dice, team: team, lock: lock };
