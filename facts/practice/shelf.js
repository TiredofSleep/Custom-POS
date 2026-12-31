'use strict';
/* @demo @catalog — THE SAMPLE STORE: a made-up shop with goods in several sizes and colors, a team, a week behind it and orders from its website, so every page has something on it. No name, thing or price here is a
   real store's; the pictures are drawn for it (packs/store/practice/photos/). It is written as facts, like everything else (facts/practice/open.js) */
const { write, dice, team, lock } = require('./write');
const NAME = 'Sample Street Goods', MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR, TAX = 82500;
/* the team. Their PINs stand on the sign-in page of the practice store, and are for nothing else */
const PEOPLE = team([['ivy', 'Ivy', 'owner', '1111', '', 0], ['omar', 'Omar', 'manager', '2222', 'manager', 22], ['finn', 'Finn', 'staff', '3333', 'counter', 15]]);
/* the pictures, by what they show: each file is named by its own content, as the hub names them (facts/store.js) */
const PIC = {
  mugblue: 'c2512cb15b781e256e7d862a3b2a06cce8bd7746c7474471803a654bdc53d2b3.webp',
  mugred: '77a3b768b638aa5ae8dda66edb9fbe2dfceddc4358e8264a5ff32564e9cf1d48.webp',
  muggreen: 'c30a433c9ef62430dc30284bc1a5e6ec845485df79ee70c2288d9e06fc345884.webp',
  bagsand: 'cfb9d96f724a5baea0c4777fea20aff5552e4d9108f45edb9d37873444e2edc5.webp',
  bagblack: 'be9a1fecef30bab7177fe8d7093666dd5013f3da2d6a4be5bdddb5dc6d792c0a.webp',
  candlefig: '6300c46bab67f5c59fb10aaa033ec8eecb493589a99fc43228446cf59f80f758.webp',
  candlepine: 'a1e09886b6b0d384b40dc37bf2620255955982efd9aec4db2887690e0f7978e4.webp',
  shirt: '936db7a7cb7bd70cf71d1b01553d52ba541894478ba28e3087acde8771018dc6.webp',
  shirt2: '568507f2fec3b1135b9a1876c2baf21dd3dbe3e24a6cdc407d71dc5e98015d1b.webp',
  book: '13c30c5fa6b2297cea8de9f163b5f8c38f5b70c02dc76236ee9d49b9a4c933a1.webp',
  pot: 'caa9a8ba0c01b6fd85c60f1c22ce774ad858a3ca35f2ccc55dbe4c295dd289de.webp',
  soap: 'f69003e3b638789cd2e31c50e4637b5e0c61d87f59ca78d405f34cb8d4237af9.webp',
  tea: '80428f4850482749909f73f3f30eb97ea1794d2d7b6f7a1fd6d53d3e8fd9ef04.webp',
  spoons: 'a9d40fb295541c1bbfa47fe86583fed6b2ee1adfa6a27325b0edcd915f96e325.webp',
  card: '4f9c14fca9632c30aab903750bf406d5a0e48ab8a4ab7f6ea3e382c595af27e7.webp',
  socks: 'c6b1f430775154556ade9129654a46630d8e5a85170b4fbf20af63cfcda2cf8c.webp',
  bottle: 'af346cf3db3148590436bef78bea73dd7177ab251609ac665b7a36b9fa5c5a30.webp',
  puzzle: 'd1ccfdd65e155e5c8ae48e38c047b0f6f07d92b1a0c55db41ca68e75348b17ef.webp',
  umbrella: 'c30d82f368fdf51c8713c0ff1b3e29d13024e50b4a5c90544b532db926cb384a.webp' };
/* the goods: id, what it is called, cents, part of the store, how many are counted, low at, a few words, more words, and its sizes or colors: [id, which one, how many, picture, cents] */
const GOODS = [['mug', 'Stoneware mug', 1600, 'Kitchen', 0, 3, 'Holds a proper cup, 12 ounces.', 'Glazed inside and out. It can go in the dishwasher and the microwave.\n\nEach one is a little different.', [['mug', 'Blue', 14, 'mugblue'], ['mugred', 'Red', 6, 'mugred'], ['muggreen', 'Green', 2, 'muggreen']]],
  ['tote', 'Canvas bag', 2400, 'Bags', 0, 4, 'Heavy cotton, with a pocket inside.', 'It carries a week of groceries and folds flat. Wash it cold.', [['tote', 'Sand', 11, 'bagsand'], ['toteblack', 'Black', 5, 'bagblack']]],
  ['candle', 'Soy candle', 1850, 'Home', 0, 4, 'Burns for about 40 hours.', 'Poured in small batches. Trim the wick before you light it.', [['candle', 'Fig', 8, 'candlefig'], ['candlepine', 'Pine', 1, 'candlepine']]],
  ['shirt', 'Street T-shirt', 2800, 'Clothes', 0, 2, 'Soft cotton with our sun on the front.', 'It fits as you would expect. Between two sizes, take the larger one.', [['shirt', 'Small', 4, 'shirt'], ['shirtm', 'Medium', 7, 'shirt'], ['shirtl', 'Large', 0, 'shirt'], ['shirtxl', 'Extra large', 3, 'shirt', 3000]]],
  ['pot', 'Plant in a clay pot', 3200, 'Home', 5, 2, 'Easy to keep alive. Water it once a week.', '', null, 'pot'], ['spoons', 'Wooden spoon set', 2150, 'Kitchen', 9, 3, 'Three pieces of cherry wood, in their own holder.', '', null, 'spoons'], ['tea', 'Garden mint tea', 950, 'Kitchen', 22, 6, 'Loose leaf, about 40 cups.', '', null, 'tea'],
  ['notebook', 'Pocket notebook', 1200, 'Paper', 17, 5, '120 pages with dots, and a band that keeps it shut.', '', null, 'book'], ['card', 'Flower card', 450, 'Paper', 40, 10, 'Blank inside, with an envelope.', '', null, 'card'], ['puzzle', 'Mountain puzzle', 1999, 'Play', 6, 2, '500 pieces.', '', null, 'puzzle'],
  ['soap', 'Soap, two bars', 1100, 'Home', 13, 4, 'Olive and rose, wrapped together.', '', null, 'soap'], ['socks', 'Striped socks', 1400, 'Clothes', 10, 4, 'Warm and not itchy. One size.', '', null, 'socks'], ['bottle', 'Steel bottle', 2600, 'Bags', 8, 3, 'Keeps cold for a day and hot for a morning.', '', null, 'bottle'], ['umbrella', 'Red umbrella', 2900, 'Bags', 3, 2, 'Opens with one hand.', '', null, 'umbrella']];
/* every single thing with a count of its own: {item, name, cents, code, many, set} */
const EACH = []; GOODS.forEach(function (g) { const kinds = g[8] || [[g[0], '', g[4], g[9]]]; kinds.forEach(function (k) { EACH.push({ item: k[0], many: k[2], set: { name: g[1] + (k[1] ? ', ' + k[1] : ''), title: g[1], kind: k[1], of: g[8] ? g[0] : '', cents: k[4] || g[2], category: g[3], station: '', choices: [], taxed: true, sort: EACH.length, about: g[6], long: g[7], low: g[5], sendCents: g[0] === 'umbrella' ? 300 : 0, send: g[0] !== 'pot', photos: [PIC[k[3]]], online: true, code: '2000' + String(1001 + EACH.length * 7) } }); }); });
/* @demo @hub @fact — writes the sample store onto an empty hub, as it stands at `now` */
async function fill(hub, now) {
  const list = [], roll = dice(40127), nos = {}, tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; let n = 0;
  const add = function (at, type, p, who, station) { const x = { at: Math.round(at), type: type, p: p, who: who || 'ivy', station: station || 'Counter', id: null }; list.push(x); return x; }, id = function (k) { return 'sample-' + k + '-' + (++n); }, day = function (back) { const d = new Date(now - 4 * HOUR); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - back).getTime(); }, clock = function (back, h) { return day(back) + Math.round(h * HOUR); }, first = clock(9, 8), of = function (k) { return EACH.find(function (x) { return x.item === k; }); };
  for (const p of PEOPLE) add(first, 'employee.set', { empId: p.id, set: { name: p.name, role: p.role, dept: p.dept, pin: await lock(p) } }); PEOPLE.forEach(function (p) { if (p.rate) add(first, 'pay.rate', { empId: p.id, cents: Math.round(p.rate * 100), from: first }); });
  add(first, 'settings.set', { set: { bizName: NAME, receiptTop: 'A practice store', taxRate: TAX / 1000000 } }); add(first, 'web.set', { set: { on: true, minutes: 1, days: 5, words: 'This is a practice store. Nothing you order here is real. Pick up every day from 9 to 6.', tz: tz, pay: 'may', mail: { on: true, to: 'store@example.com', each: false }, ship: { on: true, cents: 695, free: 7500, within: 2, places: ['AL', 'AR', 'KS', 'LA', 'MO', 'MS', 'OK', 'TN', 'TX'].map(function (s) { return { at: s, taxPpm: s === 'AR' ? TAX : 0, fee: s === 'AR' }; }) } } });
  EACH.forEach(function (x) { add(first, 'menu.set', { item: x.item, set: x.set }); }); EACH.forEach(function (x) { add(clock(7, 8), 'menu.out', { item: x.item, left: x.many + 12, by: 'omar' }, 'omar'); });
  /* @demo @order — one sale: what, how many of each, and how it was paid */
  const sell = function (at, who, what, o) { const c = (o && o.check) || id('check'), k = 'A' + new Date(at - 4 * HOUR).getDate(), no = 'A' + (nos[k] = (nos[k] || 0) + 1), put = function (t, type, p) { add(t, type, Object.assign({ id: c, by: who }, p), who); }; let sum = 0; put(at, 'check.open', { no: no, taxPpm: TAX, set: Object.assign({ kind: (o && o.kind) || 'counter' }, o && o.name ? { name: o.name } : {}) }); const lines = what.map(function (w, i) { const x = of(w[0]), l = (o && o.lines && o.lines[i]) || 'l' + (i + 1); sum += x.set.cents * w[1]; put(at + 8000 * (i + 1), 'check.item', { line: l, item: x.item, name: x.set.name, cents: x.set.cents, qty: w[1], mods: [], station: '', taxed: true }); return l; }); put(at + 50000, 'check.send', { lines: lines });
    if (!(o && o.open)) { const due = sum + Math.floor((sum * TAX + 500000) / 1000000), cash = roll(3) === 0; put(at + 70000, 'check.pay', Object.assign({ pay: id('pay'), how: cash ? 'cash' : 'machine', cents: due, tip: 0 }, cash ? { given: Math.ceil(due / 500) * 500 } : {})); } return c; };
  const sold = {}, some = function () { const out = [], k = 1 + roll(3); for (let i = 0; i < k; i++) { const x = EACH[roll(EACH.length)]; if ((sold[x.item] || 0) >= 9 || out.some(function (y) { return y[0] === x.item; })) continue; const q = roll(5) === 0 ? 2 : 1; sold[x.item] = (sold[x.item] || 0) + q; out.push([x.item, q]); } return out; };
  for (let b = 6; b >= 1; b--) for (let i = 0, m = 5 + roll(4); i < m; i++) { const w = some(); if (w.length) sell(clock(b, 9.3) + (i + 0.5) / m * 8.2 * HOUR, roll(2) ? 'finn' : 'omar', w); }
  const today = Math.max(day(0) + 4 * HOUR + 5 * MIN, now - 5 * HOUR), room = now - 50 * MIN - today, drawer = add(Math.max(today - 5 * MIN, day(0) + 4 * HOUR + MIN), 'till.open', { till: id('till'), by: 'omar', at: 'Counter', cents: 15000 }, 'omar'); if (drawer.at > now - MIN) drawer.at = now - MIN; for (let i = 0; i < 5 && room > 0; i++) { const w = some(); if (w.length) sell(today + room * (i + 0.5) / 5, 'finn', w); }
  /* somebody counted this morning, or just now when it is early: from there the shelf stands as it is written above. What was sold after it is in it */
  const counted = Math.min(now - 40 * MIN, Math.max(day(0) + 4 * HOUR + 2 * MIN, now - 45 * MIN)); EACH.forEach(function (x) { add(counted, 'menu.out', { item: x.item, left: x.many, by: 'omar' }, 'omar'); });
  /* @demo @order — one order from the website */
  const web = function (at, name, what, more, fee) { const o = id('order'), sum = what.reduce(function (t, w) { return t + of(w[0]).set.cents * w[1]; }, 0), lines = what.map(function (w, i) { const x = of(w[0]); return { line: 'w' + o + '-' + i, item: x.item, name: x.set.name, cents: x.set.cents, qty: w[1], station: '', note: '', allergy: false, taxed: true, mods: [] }; }), rate = more && more.taxPpm != null ? more.taxPpm : TAX, total = sum + (fee || 0) + Math.floor((sum * rate + 500000) / 1000000); if (fee) lines.push({ line: 'w' + o + '-fee', item: 'ship-fee', name: 'Shipping', cents: fee, qty: 1, station: '', note: '', allergy: false, taxed: false, mods: [] }); add(at, 'web.order', Object.assign({ order: o, name: name, phone: '555-01' + (10 + n % 80), table: '', note: '', allergy: false, mark: '0'.repeat(16), total: total, taxPpm: TAX, lines: lines }, more), 'guest', 'Website'); return { order: o, lines: lines, total: total }; };
  /* @demo @order — somebody put it aside */
  const aside = function (at, w, name, what) { const c = id('check'); add(at, 'web.answer', { order: w.order, by: 'omar', ok: true, minutes: 1, check: c }, 'omar'); sell(at + 1000, 'omar', what, { check: c, kind: 'togo', name: name, open: true, lines: w.lines.map(function (l) { return l.line; }) }); };
  const a = [['tote', 1], ['card', 2]], old = web(clock(1, 20), 'Dana', a); aside(now - 35 * MIN, old, 'Dana', a); web(now - 22 * MIN, 'Riley', [['mug', 2], ['tea', 1]], { note: 'It is a gift, so no price tag please.', text: true }); web(now - 6 * MIN, 'Sam P.', [['candlepine', 1]]);
  /* one that is packed, paid for in the same made-up way, and waits for the mail */
  const c = id('check'), t = now - 3 * HOUR, box = { to: 'Mara Lind', street: '14 Sample Lane', more: '', city: 'Tulsa', state: 'OK', zip: '74103', at: 'OK' }, b = web(t, 'Mara Lind', [['soap', 1], ['socks', 2]], { ship: box, taxPpm: 0 }, 695); add(t + 30 * MIN, 'web.answer', { order: b.order, by: 'omar', ok: true, minutes: 1, check: c }, 'omar'); const put = function (at, type, p) { add(at, type, Object.assign({ id: c, by: 'omar' }, p), 'omar'); }; put(t + 30 * MIN + 1000, 'check.open', { no: 'S1', taxPpm: 0, set: { kind: 'togo', name: 'Mara Lind (online)' } }); b.lines.forEach(function (l, i) { put(t + 30 * MIN + 2000 + i, 'check.item', l); }); put(t + 30 * MIN + 3000, 'check.send', { lines: b.lines.map(function (l) { return l.line; }) }); put(t + 30 * MIN + 4000, 'check.pay', { pay: id('pay'), how: 'machine', cents: b.total, tip: 0 });
  write(hub, list, now);
}
module.exports = { fill: fill, PEOPLE: PEOPLE, NAME: NAME, PIC: PIC };
