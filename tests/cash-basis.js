/* @proof @money @report @tax @ar — sales, tax and tips count on the day they are paid: split payments add up to the cent, house accounts count when paid, a finished day never changes, and a random year of trading balances */
'use strict';
const { chromium } = require('playwright-core'), path = require('path');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
let bad = 0; const eq = (w, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); console.log((ok ? '  ✓ ' : '  ✗ ') + w + (ok ? '' : '\n      got  ' + JSON.stringify(got) + '\n      want ' + JSON.stringify(want))); if (!ok) bad++; };
const FLOW = { flowId: 'cb', label: 'Cash Basis', topology: 'linear', branding: { name: 'Cash Basis', brandColor: '#456' }, performers: ['Alex'], report: { sales: 'cash' }, commission: { pct: 40 }, staff: [],
  endpoints: { customer: { persist: true }, payment: { tenders: ['cash', 'card', 'account'], closeGate: 'balanceLE0' }, tax: { rate: 0.1 } },
  catalog: [{ id: 'c', name: 'Coat', price: 30, cost: 10, category: 'coats', path: [] }, { id: 's', name: 'Shirt', price: 10, cost: 2, category: 'shirts', path: [] }],
  stations: [{ id: 'reg', type: 'central', label: 'Counter', view: { money: true } }, { id: 'office', type: 'report', label: 'Office', view: { money: true } }] };
(async () => {
  console.log('\n— cash basis —');
  const b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] }), p = await (await b.newContext({ timezoneId: 'America/Chicago' })).newPage(), errors = [];
  p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  try {
    await p.addInitScript((f) => { window.CUSTOMPOS_FLOW = f; window.shiftMs = 0; const R = Date; class D extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + window.shiftMs); } static now() { return R.now() + window.shiftMs; } } window.Date = D; }, FLOW);
    await p.goto('file://' + path.resolve(__dirname, '..', 'pos.html'));
    await p.evaluate(() => {
      const real = Date.now(); let clock = 0, n = 0;
      window.goDay = (d, h) => { clock = new Date(2026, 5, d, h == null ? 9 : h).getTime(); window.shiftMs += clock - Date.now(); };
      window.tick = () => { window.shiftMs += 1000; };
      window.line = (id, name, price, qty, more) => Object.assign({ id, name, price, qty: qty || 1, catId: name === 'Coat' ? 'c' : 's', category: name === 'Coat' ? 'coats' : 'shirts', path: [], stage: 0 }, more);
      window.order = (lines, more) => { const r = Object.assign({ id: 'O' + (++n), number: n, ts: Date.now(), status: 'READY', lines, tenders: [], customer: { name: 'Dee', phone: '5015550104' } }, more); DB.records.push(r); return r; };
      window.take = (r, type, amount) => { tick(); addTender(r, { type, amount }); if (type === 'account') { const c = customerOf(r.customer); c.balance = (cents(c.balance) + cents(amount)) / 100; } settleOrder(r); saveDB(DB); };
      window.fresh = () => { DB.records = []; DB.customers = [{ name: 'Dee', phone: '5015550104', balance: 0 }]; saveDB(DB); };
      window.sold = (d) => { const s = daySales('2026-06-' + String(d).padStart(2, '0')); return [s.net, s.tax, s.tip, s.old, s.orders, s.items]; };
      window.rec = (id) => DB.records.find((r) => r.id === id);
    });
    const run = (fn) => p.evaluate(fn);
    /* a $33 coat (30 + 3 tax) with a $10 deposit on the 1st, the rest and a $5 tip on the 4th */
    eq('a deposit counts its share of sales and tax when it is taken, and the rest on the day it is paid', await run(() => { fresh(); goDay(1); const r = order([line('a', 'Coat', 30)]); take(r, 'cash', 10); goDay(4); r.tip = 5; r.tipTo = 'Alex'; take(r, 'cash', recordBalance(r)); return [sold(1), sold(2), sold(4)]; }), [[9.09, 0.91, 0, 0, 1, 1], [0, 0, 0, 0, 0, 0], [20.91, 2.09, 5, 0, 0, 0]]);
    eq('category, cost and commission go the same way', await run(() => [1, 4].map((d) => { const s = daySales('2026-06-0' + d); return [s.byCat.coats.toFixed(2), s.cost.toFixed(2), (s.staff.Alex || { tips: 0 }).tips]; })), [['9.09', '3.03', 0], ['20.91', '6.97', 5]]);
    eq('an order nobody has paid is not a sale', await run(() => { fresh(); goDay(1); order([line('a', 'Coat', 30)]); return sold(1); }), [0, 0, 0, 0, 0, 0]);
    eq('two payments in three odd parts add up to the order exactly', await run(() => { fresh(); goDay(1); const r = order([line('a', 'Coat', 33.33)]); take(r, 'cash', 12.22); goDay(2); take(r, 'card', 12.22); goDay(3); take(r, 'cash', recordBalance(r)); const s = [1, 2, 3].map(sold); return [s.reduce((x, y) => x + cents(y[0]), 0), s.reduce((x, y) => x + cents(y[1]), 0)]; }), [3333, 333]);
    /* house account */
    eq('an order on a house account counts when the account is paid, tax and all', await run(() => { fresh(); goDay(1); const r = order([line('a', 'Coat', 30)]); take(r, 'account', 33); goDay(3); order([line('b', 'Shirt', 10)]); take(DB.records[1], 'account', 11); const m = sold(1); goDay(8); const no = payAccount(custKey(DB.customers[0]), 38.5, 'check'); goDay(9); payAccount(custKey(DB.customers[0]), 5.5, 'cash'); return [no, m, sold(3), sold(8), sold(9), DB.customers[0].balance]; }), [null, [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [35, 3.5, 0, 0, 2, 2], [5, 0.5, 0, 0, 0, 0], 0]);
    eq('a payment taken back is no sale, and paying again counts once', await run(() => { fresh(); goDay(1); const r = order([line('a', 'Coat', 30)]); take(r, 'account', 33); const k = custKey(DB.customers[0]); tick(); payAccount(k, 33, 'cash'); voidAccountPay(k, DB.customers[0].payments[0].id, null); const none = sold(1); goDay(2); payAccount(k, 33, 'cash'); return [none, sold(1), sold(2)]; }), [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [30, 3, 0, 0, 1, 1]]);
    eq('a balance brought over from another system is shown by itself, before any order here', await run(() => { fresh(); DB.customers[0].balance = 20; goDay(1); const r = order([line('a', 'Coat', 30)]); take(r, 'account', 33); goDay(2); payAccount(custKey(DB.customers[0]), 31, 'cash'); return sold(2); }), [10, 1, 0, 20, 1, 1]);
    /* refunds and returns */
    eq('a return comes off the day it comes back; the day it was sold stays', await run(() => { fresh(); goDay(1); const r = order([line('a', 'Coat', 30), line('b', 'Shirt', 10)]); take(r, 'cash', 44); const m = JSON.stringify(daySales('2026-06-01').byCat); goDay(5); returnLines(r, ['b']); const s = daySales('2026-06-05'); return [sold(1), JSON.stringify(daySales('2026-06-01').byCat) === m, sold(5), s.byCat, s.cost]; }), [[40, 4, 0, 0, 1, 2], true, [-10, -1, 0, 0, 0, 0], { shirts: -10 }, -2]);
    eq('a whole refund the same day leaves no order and no sale', await run(() => { fresh(); goDay(1); const r = order([line('a', 'Coat', 30)], { tip: 4 }); take(r, 'cash', 37); tick(); refundRecord(r); return sold(1); }), [0, 0, 0, 0, 0, 0]);
    eq('tips given back later do not take money from that day\'s staff', await run(() => { fresh(); goDay(1); const r = order([line('a', 'Coat', 30)], { tip: 4 }); take(r, 'cash', 37); goDay(2); refundRecord(r); return [tipsForDay('2026-06-01'), daySales('2026-06-02').tip, tipsForDay('2026-06-02')]; }), [4, -4, 0]);
    /* a new tax rate must not touch a day that is over */
    eq('changing the tax rate does not change a day that is over', await run(() => { fresh(); goDay(1); take(order([line('a', 'Coat', 30)]), 'cash', 33); const was = sold(1); FLOW.endpoints.tax.rate = 0.2; const now = sold(1), old = recordTax(DB.records[0]); FLOW.endpoints.tax.rate = 0.1; return [was, now, old]; }), [[30, 3, 0, 0, 1, 1], [30, 3, 0, 0, 1, 1], 3]);
    /* gift cards */
    eq('a gift card is not a sale until it is used, and its money counts once', await run(() => { fresh(); goDay(1); const g = order([line('g', 'Gift card', 33, 1, { catId: 'gc', category: 'giftcard' })]); take(g, 'cash', 33); const a = daySales('2026-06-01'); goDay(2); take(order([line('a', 'Coat', 30)]), 'gift', 33); return [a.net, a.tax, a.gift, sold(2)]; }), [0, 0, 33, [30, 3, 0, 0, 1, 1]]);
    eq('something free still counts as an order', await run(() => { fresh(); goDay(1); order([line('a', 'Shirt', 0)], { status: 'CLOSED' }); return sold(1); }), [0, 0, 0, 0, 1, 1]);
    eq('payments saved before this are worked out the same way', await run(() => { fresh(); goDay(1); const r = order([line('a', 'Coat', 30)]); r.status = 'PAID'; r.tenders = [{ type: 'cash', amount: 33 }]; return sold(1); }), [30, 3, 0, 0, 1, 1]);
    /* the screen and the file */
    await run(() => { fresh(); goDay(1); const r = order([line('a', 'Coat', 30)]); take(r, 'cash', 10); goDay(4); take(r, 'cash', 23); take(order([line('b', 'Shirt', 10)]), 'account', 11); payAccount(custKey(DB.customers[0]), 5.5, 'check'); take(order([line('g', 'Gift card', 25, 1, { catId: 'gc', category: 'giftcard' })]), 'card', 25); localStorage.setItem(skey(), 'office'); render(); });
    if (process.env.SHOT) { await p.setViewportSize({ width: 900, height: 1500 }); await p.screenshot({ path: process.env.SHOT }); }
    const t = await p.locator('main').innerText(), has = (l, v) => new RegExp(l + '\\s*' + v.replace(/[$.]/g, '\\$&') + '(\\s|$)').test(t);
    eq('the report shows it: sales, tax, gift cards and money', [has('Net sales', '$25.91'), has('Sales tax', '$2.59'), has('Gift cards sold', '$25.00'), has('Total collected', '$53.50'), has('On account \\(A/R\\)', '$11.00'), /Cash basis/.test(t)], [true, true, true, true, true, true]);
    eq('and the day\'s file has the same figures, one row for each order', await run(() => { const rows = csvParse(salesCSV('2026-06-04')), h = rows[0], sum = (k) => rows.slice(1).reduce((s, r) => s + cents(r[h.indexOf(k)]), 0); return [rows.length - 1, sum('sales'), sum('tax'), sum('gift_cards_sold'), sum('total'), /house account check:5\.50/.test(salesCSV('2026-06-04'))]; }), [3, 2591, 259, 2500, 5350, true]);
    /* a random stretch of trading: every day balances, and no finished day ever changes */
    const trade = (from) => p.evaluate((from) => { let seed = from; const rnd = (n) => { seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) % n; }; fresh(); const kept = {}, wrong = [], K = custKey(DB.customers[0]); let acts = 0;
      const books = (d) => { const s = daySales(d), m = dayMoney(d).by; const inn = Object.keys(m).filter((k) => k !== 'account').reduce((x, k) => x + cents(m[k]), 0); return { bal: cents(s.net) + cents(s.tax) + cents(s.tip) + cents(s.up) + cents(s.gift) + cents(s.old) - inn, all: JSON.stringify([s.net, s.tax, s.tip, s.up, s.gift, s.old, s.orders, s.items, Object.keys(s.byCat).sort().map((k) => k + s.byCat[k].toFixed(4)), s.cost.toFixed(4), m, Object.values(s.stores), salesCSV(d).split('\n').map((l) => l.replace(/PAID|CLOSED|REFUNDED|READY/, '')).join()]) }; };
      for (let day = 1; day <= 28; day++) { goDay(day); const d = todayStr();
        for (let i = 0; i < 12; i++) { tick(); const open = DB.records.filter((r) => r.status === 'READY' && recordBalance(r) > 0), any = DB.records.filter((r) => r.status === 'PAID'); const w = rnd(10); acts++;
          if (w < 3) order([line('a' + acts, 'Coat', (100 + rnd(9000)) / 100, 1 + rnd(3)), line('b' + acts, 'Shirt', (100 + rnd(3000)) / 100)], { discount: rnd(3) ? 0 : rnd(500) / 100, tip: rnd(3) ? 0 : rnd(900) / 100, roundUp: rnd(4) ? 0 : 0.37 });
          else if (w < 7 && open.length) { const r = open[rnd(open.length)], due = cents(recordBalance(r)); take(r, ['cash', 'card', 'account', 'cash'][rnd(4)], (rnd(2) ? due : 1 + rnd(due)) / 100); }
          else if (w === 7 && any.length) { const r = any[rnd(any.length)], l = r.lines.filter((x) => !x.returned); if (l.length) returnLines(r, [l[rnd(l.length)].id]); }
          else if (w === 8 && any.length && !rnd(2)) { refundRecord(any[rnd(any.length)]); saveDB(DB); }
          else if (w === 9) { const c = DB.customers[0]; if (cents(c.balance) > 0) payAccount(K, (1 + rnd(cents(c.balance))) / 100, 'cash'); }
          saveDB(DB); DB = loadDB(); }
        const now = books(d); if (now.bal) wrong.push(d + ' off by ' + now.bal); kept[d] = now.all; }
      Object.keys(kept).forEach((d) => { const x = books(d).all; if (x !== kept[d]) wrong.push(d + ' changed: ' + kept[d] + ' -> ' + x); });
      const full = DB.records.filter((r) => r.status === 'PAID' && !r.tenders.some((x) => x.type === 'account')), off = full.filter((r) => { const { p } = saleParts(r), got = moneyIn(r).reduce((s, e) => { Object.keys(p).forEach((k) => { s[k] = (s[k] || 0) + e.part[k]; }); return s; }, {}); return Object.keys(p).some((k) => p[k] !== got[k]); }).length;
      return { wrong: wrong.slice(0, 3), full: full.length > 8, off, refunds: DB.records.some((r) => r.status === 'REFUNDED'), paid: (DB.customers[0].payments || []).length > 5 }; }, from);
    for (const s of [7, 21, 99, 1234]) eq('28 random days (' + s + '): sales, tax and tips always equal the money that came in, no finished day changes, paid orders add up to the cent', await trade(s), { wrong: [], full: true, off: 0, refunds: true, paid: true });
    /* negative controls */
    eq('negative control: with neither the split nor the rate saved, a new tax rate does change an old day', await run(() => { fresh(); goDay(1); const r = order([line('a', 'Coat', 30)]); take(r, 'cash', 33); delete r.tenders[0].part; delete r.taxRate; delete r.lines[0].taxRate; FLOW.endpoints.tax.rate = 0.2; const x = sold(1); FLOW.endpoints.tax.rate = 0.1; return x[0] !== 30; }), true);
    eq('negative control: rounding each payment by itself loses a cent of tax', await run(() => { fresh(); goDay(1); const r = order([line('a', 'Coat', 33.33)]); [9.17, 9.17, 9.17, 9.15].forEach((a) => take(r, 'cash', a)); return [r.tenders.reduce((s, x) => s + x.part.tax, 0), r.tenders.reduce((s, x) => s + Math.round(x.amount / 36.66 * 333), 0)]; }), [333, 332]);
    eq('no console errors', errors, []);
  } catch (e) { eq('the run broke', (e && e.stack || String(e)).slice(0, 900), ''); }
  await b.close(); console.log('\n' + (bad ? 'CASH BASIS: ' + bad + ' failed' : 'ALL CASH-BASIS CHECKS PASSED')); process.exit(bad ? 1 : 0);
})();
