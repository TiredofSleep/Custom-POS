'use strict';
/* @hub @order — THE DOOR FOR GUESTS (facts/online.js): what a phone with no key may ask the hub. It may read the menu, send an order, and ask what became of its own. The hub believes nothing it is
   told but which dishes and which choices: names, prices, tax and what is sold out are the hub's own.

     menu()              what is sold right now and whether orders are taken, as a guest may see it
     order(j, from)      one order. Sent twice under one id it is one. The total the guest saw goes along: when it is not the hub's, nothing is ordered and the guest sees the new prices
     state(id)           waiting, no (and why), taken (how many minutes), ready. The id is the guest's own secret, so nobody can look at another's */
const O = require('./modules/online'), M = require('./modules/menu'), C = require('./modules/checks'), S = require('./modules/settings'), { makeInc } = require('./core/incfold'), hash = require('crypto').createHash;
const MOST = 40, EACH = 20, TRIES = 80, SPAN = 600000, LATE = 1800000;   /* at most so many waiting at once, and so many from one address in ten minutes (and so many tries): a dining room shares one address. LATE: how long after it a second try of an order is still that order */
/* @hub @order — opts: hub, write (the hub's own voice, facts/server.js) */
function guestDoor(opts) {
  const hub = opts.hub, sent = new Map(), tried = new Map(); let at = 0, list = null, menu, web, shop, checks, text = null, textAt = 0, had = null;
  /* @hub — everything new since the last time. What a register wrote with no connection comes late and is put in its place, as on every other screen */
  function read() {
    const all = hub.facts(); if (!list || (all !== list && all.length < at)) { at = 0; menu = makeInc(M.INC, M.AGG); web = makeInc(O.INC, O.AGG); shop = makeInc(S.INC, S.AGG); checks = C.live(); } list = all; if (all.length === at) return; const l = all.slice(at); at = all.length; text = null; checks.feed(l); menu.feed(l); web.feed(l); shop.feed(l);
  }
  /* @hub @inventory — how many are left of every dish that is counted, read off all checks once and kept until something changes: Map item → number */
  function left() {
    const v = menu.view(), c = checks.view(); if (had && had.v === v && had.c === c) return had.n; const n = new Map(), from = new Map(); v.items.forEach(function (x) { if (x.left != null) { n.set(x.item, x.left); from.set(x.item, x.leftAt); } });
    if (n.size) { const first = Math.min.apply(null, Array.from(from.values())); c.checks.forEach(function (k) { if (k.rung > first) k.lines.forEach(function (y) { if (n.has(y.item) && !y.off && y.at > from.get(y.item)) n.set(y.item, n.get(y.item) - y.qty); }); }); n.forEach(function (x, k) { n.set(k, Math.max(0, x)); }); } had = { v: v, c: c, n: n }; return n;
  }
  /* @hub @tax @error — the tax rate as a check keeps it; and a no with its words */
  const ppm = function () { return Math.round((shop.view().set.taxRate || 0) * 1000000); }, no = function (why, more) { return Object.assign({ refused: why }, more); };
  /* @hub @catalog — what a guest may see of the menu */
  function show() {
    read(); const now = Date.now(); if (text && now - textAt < 5000) return text; const v = menu.view(), w = web.view(), set = shop.view().set, n = left(), why = O.shut(w, now); textAt = now;
    return (text = { name: set.bizName || 'Restaurant', top: set.receiptTop || '', open: !why, why: why || '', minutes: w.set.minutes, words: w.set.words, taxPpm: ppm(), items: w.set.on ? v.items.filter(function (x) { return x.online !== false; }).map(function (x) { return { item: x.item, name: x.name, about: x.about || '', category: x.category, cents: M.priceAt(v, x, now).cents, was: x.cents, taxed: x.taxed !== false, choices: x.choices, left: n.has(x.item) ? n.get(x.item) : null }; }) : [] });
  }
  /* @hub @order @validate — one dish as the guest picked it, priced by the hub: the line, or why not */
  function dish(x, k, id, v, much, had, now) {
    if (!x || typeof x !== 'object' || !Number.isInteger(x.qty) || x.qty < 1 || x.qty > 99) return no('a dish needs how many'); const i = typeof x.item === 'string' ? v.byId.get(x.item) : null; if (!i || i.gone || !i.name || i.online === false) return no('Something in the order is not sold any more.', { again: true });
    const left = much.has(i.item) ? much.get(i.item) : null, n = (had.get(i.item) || 0) + x.qty; had.set(i.item, n); if (left !== null && left < n) return no(left - n + x.qty > 0 ? 'Only ' + (left - n + x.qty) + ' left of: ' + i.name : 'Sold out: ' + i.name, { again: true });
    const picks = Array.isArray(x.picks) ? x.picks : [], mods = []; if (picks.length !== i.choices.length) return no('The menu changed. Pick ' + i.name + ' again.', { again: true });
    for (let g = 0; g < picks.length; g++) { const p = picks[g], q = i.choices[g]; if (!Array.isArray(p) || p.length < q.min || p.length > q.max || new Set(p).size !== p.length || !p.every(function (o) { return Number.isInteger(o) && o >= 0 && o < q.options.length; })) return no('Pick ' + i.name + ' again: ' + q.name, { again: true }); p.slice().sort(function (a, b) { return a - b; }).forEach(function (o) { mods.push({ name: q.options[o].name, cents: q.options[o].cents }); }); }
    if (mods.length > 60) return no('That is too many choices on one dish.'); const note = x.note == null ? '' : x.note; if (!M.text(note, 200, true)) return no('A note is up to 200 characters.');
    return { line: 'w' + hash('sha256').update(id).digest('hex').slice(0, 20) + '-' + k, item: i.item, name: i.name, cents: M.priceAt(v, i, now).cents, qty: x.qty, station: i.station, note: note.trim(), allergy: x.allergy === true && note.trim() !== '', taxed: i.taxed !== false, mods: mods };
  }
  /* @hub @permission — whether an address has done something too often in the last ten minutes; and that it did it once more */
  const recent = function (m, from, now) { return (m.get(from) || []).filter(function (t) { return t > now - SPAN && t <= now; }); }, count = function (m, from, l, now) { l.push(now); m.set(from, l); if (m.size > 5000) m.forEach(function (x, k) { if (!x.some(function (t) { return t > now - SPAN; })) m.delete(k); }); };
  /* @hub @order — what tells two orders apart: everything the guest picked and wrote */
  function markOf(j) { const s = function (v) { return typeof v === 'string' ? v.trim() : ''; }; return hash('sha256').update(JSON.stringify([s(j.name), s(j.phone), s(j.table), s(j.note), j.allergy === true, (Array.isArray(j.lines) ? j.lines : []).map(function (x) { return x && [x.item, x.qty, x.picks, s(x.note), x.allergy === true]; })])).digest('hex').slice(0, 16); }
  /* @hub @order — one order in. from: the address it came from */
  function order(j, from) {
    const now = Date.now(), id = j.id, tries = recent(tried, from, now), busy = 'Too many orders at once. Please call, or try again in a few minutes.'; if (tries.length >= TRIES) return no(busy); count(tried, from, tries, now); read(); const w = web.view(); if (typeof id !== 'string' || !/^[\w-]{20,60}$/.test(id)) return no('the order needs its own number'); const old = w.byId.get(id), mark = old || Array.isArray(j.lines) && j.lines.length <= 60 ? markOf(j) : ''; if (old) return old.at < now - LATE ? no('You sent us an order a while ago, and this one was not sent. Press Send again to order it now.', { done: true }) : Object.assign({ ok: true }, old.mark === mark ? {} : { old: true }); const why = O.shut(w, now); if (why) return no(why, { again: true });
    const name = typeof j.name === 'string' ? j.name.trim() : '', phone = typeof j.phone === 'string' ? j.phone.trim() : '', table = typeof j.table === 'string' ? j.table.trim() : '', note = typeof j.note === 'string' ? j.note.trim() : ''; if (!name || name.length > 60) return no('Your name, please.'); if (table.length > 20 || note.length > 200) return no('That is too long.');
    if (!table && !(phone.length <= 30 && /^[-+().\d\s]+$/.test(phone) && phone.replace(/\D/g, '').length >= 7)) return no('A phone number, please, in case something is not right.'); if (!Array.isArray(j.lines) || !j.lines.length) return no('Nothing is in the order.'); if (j.lines.length > 60) return no('That is a big order. Please call.');
    const mine = recent(sent, from, now); if (mine.length >= EACH || O.waiting(w, now).filter(function (o) { return o.at > now - 3600000; }).length >= MOST) return no(busy);
    const v = menu.view(), much = left(), had = new Map(), lines = []; O.waiting(w, now).forEach(function (o) { o.lines.forEach(function (x) { const i = v.byId.get(x.item); if (i && i.left !== null && o.at > i.leftAt) had.set(x.item, (had.get(x.item) || 0) + x.qty); }); }); for (let k = 0; k < j.lines.length; k++) { const x = dish(j.lines[k], k, id, v, much, had, now); if (x.refused) return x; lines.push(x); }
    const total = C.sums({ lines: lines.map(function (x) { return Object.assign({ off: null, comp: null, sentAt: 0 }, x); }), pays: [], refunds: [], deal: null, taxPpm: ppm(), gone: false, moved: new Map() }).total; if (j.total !== total) return no('The prices changed. Look at the order again.', { again: true }); if (!M.isCents(total)) return no('That is a big order. Please call.');
    if (!opts.write([{ type: 'web.order', key: id, payload: { order: id, name: name, phone: table ? '' : phone, table: table, note: note, allergy: note !== '' && (j.allergy === true || /allerg/i.test(note)), mark: mark, total: total, lines: lines } }])) return no('The order could not be saved. Please call.');
    count(sent, from, mine, now); return { ok: true };
  }
  /* @hub @order — what became of an order */
  function state(id) {
    read(); const o = typeof id === 'string' ? web.view().byId.get(id) : null; if (!o) return { state: 'none' }; const a = o.answer, out = { state: 'waiting', at: o.at, age: Math.max(0, Date.now() - o.at), total: o.total, table: o.table, lines: o.lines.map(function (x) { return { qty: x.qty, name: x.name, cents: C.lineCents(x), more: x.mods.map(function (m) { return m.name; }).join(', '), note: x.note, allergy: x.allergy }; }), note: o.note }; if (!a) return out; if (!a.ok) return Object.assign(out, { state: 'no', why: a.why });
    const v = checks.view(), find = function (id) { let c = v.byId.get(a.check); for (let k = 0; c && k < 20; k++) { const x = c.lines.find(function (y) { return y.line === id; }); if (x) return x; c = v.byId.get(c.moved.get(id)); } return null; }, l = o.lines.map(function (x) { return find(x.line); }).filter(Boolean), on = l.filter(function (x) { return !x.off; }), c = v.byId.get(a.check);
    return Object.assign(out, { state: l.length === o.lines.length && !on.length ? 'no' : on.length && on.every(function (x) { return x.madeAt || (x.sentAt && !x.station); }) ? 'ready' : 'taken', why: l.length && !on.length ? 'It was taken off again. Please call.' : '', by: a.at + a.minutes * 60000, no: c ? c.no : '', less: on.length > 0 && on.length < l.length });
  }
  return { menu: show, order: order, state: state };
}
/* @hub @permission — the address a request came from: what a proxy on this same machine says of it, and else the other end of the line. Of a long (v6) address the first half: one home has all of the rest */
function addressOf(req) { const plain = function (a) { return String(a || '').trim().replace(/^::ffff:/, ''); }, near = plain(req.socket && req.socket.remoteAddress), said = /^(127\.|::1$)/.test(near) ? plain(String(req.headers['x-forwarded-for'] || '').split(',').pop()) : '', a = said || near; if (a.indexOf(':') < 0) return a.slice(0, 60); const h = a.split('::'), l = h[0] ? h[0].split(':') : [], r = h[1] ? h[1].split(':') : []; while (h.length > 1 && l.length + r.length < 8) l.push('0'); return l.concat(r).slice(0, 4).map(function (x) { return x.replace(/^0+(?=.)/, '').slice(0, 4); }).join(':'); }
module.exports = { guestDoor: guestDoor, addressOf: addressOf };
