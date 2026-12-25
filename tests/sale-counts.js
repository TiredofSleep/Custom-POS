/* @proof @money @report @tax @settings — a sale counts when it is picked up or handed over unless the owner chose the cash basis; the rate saved on each order is used, tax adds up as charged, and changing the rule or the rate never touches a day that is over */
'use strict';
const { chromium } = require('playwright-core'), path = require('path');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
let bad = 0; const eq = (w, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); console.log((ok ? '  ✓ ' : '  ✗ ') + w + (ok ? '' : '\n      got  ' + JSON.stringify(got) + '\n      want ' + JSON.stringify(want))); if (!ok) bad++; };
const FLOW = { flowId: 'sc', label: 'Sale Counts', topology: 'linear', branding: { name: 'Sale Counts', brandColor: '#456' }, staff: [],
  endpoints: { customer: { persist: true }, payment: { tenders: ['cash', 'card', 'account'], closeGate: 'balanceLE0' }, tax: { rate: 0.1 } },
  catalog: [{ id: 'c', name: 'Coat', price: 30, category: 'coats', path: ['bench'] }, { id: 's', name: 'Soap', price: 10, category: 'soap', path: [] }],
  stations: [{ id: 'reg', type: 'central', label: 'Counter', view: { money: true } }, { id: 'bench', type: 'production', label: 'Bench', view: {} }, { id: 'office', type: 'report', label: 'Office', view: { money: true } }] };
(async () => {
  console.log('\n— when a sale counts —');
  const b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] }), p = await (await b.newContext({ timezoneId: 'America/Chicago' })).newPage(), errors = [];
  p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  try {
    await p.addInitScript((f) => { window.CUSTOMPOS_FLOW = f; window.shiftMs = 0; const R = Date; class D extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + window.shiftMs); } static now() { return R.now() + window.shiftMs; } } window.Date = D; }, FLOW);
    await p.addInitScript(() => addEventListener('DOMContentLoaded', () => { TILL.wait = 0; }));   // this proof presses faster than a hand; till-press.js proves the pause
    await p.goto('file://' + path.resolve(__dirname, '..', 'pos.html'));
    await p.evaluate(() => { let n = 0;
      window.goDay = (d) => { window.shiftMs += new Date(2026, 5, d, 9).getTime() - Date.now(); }; window.tick = () => { window.shiftMs += 1000; }; window.K = () => custKey(DB.customers[0]);
      window.order = (price, more) => { const r = Object.assign({ id: 'O' + (++n), number: n, ts: Date.now(), status: 'READY', tenders: [], customer: { name: 'Dee', phone: '5015550104' }, lines: [{ id: 'l' + n, name: 'Coat', price, qty: 1, catId: 'c', category: 'coats', path: ['bench'], stage: 1 }] }, more); stampTax(r); DB.records.push(r); saveDB(DB); return r; };
      window.take = (o, type, amount) => { const r = DB.records.find((x) => x.id === o.id); tick(); addTender(r, { type, amount }); settleOrder(r); saveDB(DB); };
      window.out = (r) => { tick(); routeDeliver({ id: 'x' }, [r.id]); return DB.records.find((x) => x.id === r.id); };
      window.rate = (v) => saveSettings({ tax: { rate: v } }); window.rule = (v) => saveSettings({ saleRules: saleRulesWith(v) });
      window.fresh = () => { DB.records = []; DB.customers = [{ name: 'Dee', phone: '5015550104', balance: 0 }]; delete DB.settings; saveDB(DB); FLOW.endpoints.tax = { rate: 0.1 }; goDay(1); };
      window.sold = (...ds) => ds.map((d) => { const s = daySales('2026-06-' + String(d).padStart(2, '0')); return s.orders + ' ' + s.net.toFixed(2) + ' ' + s.tax.toFixed(2); }); });
    const run = (fn) => p.evaluate(fn), none = '0 0.00 0.00', coat = '1 30.00 3.00', main = () => p.locator('main').innerText();
    /* the default, through the screens */
    await run(() => { fresh(); order(30); localStorage.setItem(skey(), 'reg'); render(); }); const btn = (n) => p.getByRole('button', { name: n }).first(), at = (s) => p.evaluate((x) => { localStorage.setItem(skey(), x); render(); }, s);
    await btn(/Take payment \$33\.00 cash/).click(); const paid = await run(() => sold(1)); await at('office'); const w = await main();
    eq('paid but still in the shop: the money is in, the sale is not, and the report says so', [paid, /Total collected\s*\$33\.00/.test(w), /Net sales\s*\$0\.00/.test(w), /Paid, not picked up yet\s*1 · \$33\.00/.test(w)], [[none], true, true, true]);
    await run(() => goDay(3)); await at('reg'); await btn('Done — close').click(); eq('it counts on the day it is picked up', await run(() => sold(1, 3)), [none, coat]);
    await at('office'); if (process.env.SHOT) { await p.setViewportSize({ width: 900, height: 1300 }); await p.locator('summary').first().click(); await p.selectOption('#saleRule', 'cash'); await p.screenshot({ path: process.env.SHOT }); await run(() => render()); }
    eq('charged to an account: it counts when it goes out, and not again when the account is paid', await run(() => { fresh(); const r = order(30); take(r, 'account', 33); goDay(2); out(r); goDay(9); payAccount(K(), 33, 'check'); return [sold(1, 2, 9), dayMoney('2026-06-09').by.check]; }), [[none, coat, none], 33]);
    eq('delivered and not paid: it counts at delivery, and not again when it is paid', await run(() => { fresh(); const r = order(30); goDay(2); out(r); goDay(5); take(DB.records[0], 'cash', 33); return sold(1, 2, 5); }), [none, coat, none]);
    eq('a deposit is not a sale yet', await run(() => { fresh(); const r = order(30); take(r, 'cash', 10); return sold(1); }), [none]);
    eq('something with nothing to make is handed over when it is paid', await run(() => { fresh(); const r = order(10, { lines: [{ id: 's', name: 'Soap', price: 10, qty: 1, catId: 's', category: 'soap', path: [], stage: 0 }] }); take(r, 'cash', 11); return sold(1); }), ['1 10.00 1.00']);
    eq('a return comes off the day it comes back, a refund before pickup is no sale at all', await run(() => { fresh(); const r = order(30); take(r, 'cash', 33); out(r); goDay(4); refundRecord(DB.records[0]); const q = order(30); take(q, 'cash', 33); refundRecord(DB.records[1]); saveDB(DB); return sold(1, 4); }), [coat, '0 -30.00 -3.00']);
    eq('nor when the refund comes on a later day', await run(() => { fresh(); const r = order(30); take(r, 'cash', 33); goDay(4); refundRecord(DB.records[0]); saveDB(DB); return sold(1, 4); }), [none, none]);
    eq('tips still count when they are paid', await run(() => { fresh(); const r = order(30, { tip: 5 }); take(r, 'cash', 38); goDay(2); out(r); return [tipsForDay('2026-06-01'), tipsForDay('2026-06-02')]; }), [5, 0]);
    /* trap 1: the rate on the order, never the shop's rate today */
    eq('a new tax rate leaves June\'s report, June\'s customers and orders still in the shop as they were; only new orders use it', await run(() => { fresh(); const r = order(30); take(r, 'cash', 33); out(r); const open = order(30); goDay(8); rate(0.2); const q = order(30); return [sold(1), recordTotal(DB.records[0]), recordTotal(open), recordTotal(q)]; }), [[coat], 33, 33, 36]);
    eq('even when the shop stops charging tax, or puts it inside its prices', await run(() => { delete FLOW.endpoints.tax; const a = [sold(1), recordTotal(DB.records[0])]; FLOW.endpoints.tax = { rate: 0.25, included: true }; return a.concat([sold(1), recordTotal(DB.records[0])]); }), [[coat], 33, [coat], 33]);
    eq('a computer whose own settings say another rate reads the same report', await run(() => { FLOW.endpoints.tax = { rate: 0.03 }; DB = loadDB(); return sold(1); }), [coat]);
    eq('orders from before this get their rate written down before it can change', await run(() => { fresh(); DB.records.push({ id: 'OLD', number: 9, ts: Date.now(), status: 'CLOSED', lines: [{ id: 'a', name: 'Coat', price: 30, qty: 1, catId: 'c', path: ['bench'], stage: 1 }], tenders: [{ type: 'cash', amount: 33 }] }); saveDB(DB); goDay(8); rate(0.2); return sold(1); }), [coat]);
    eq('an order closed by a computer running an older copy still counts', await run(() => { fresh(); const r = order(30); take(r, 'cash', 33); DB.records[0].status = 'CLOSED'; saveDB(DB); return sold(1); }), [coat]);
    eq('changing an order\'s tax area gives it that area\'s rate', await run(() => { fresh(); FLOW.endpoints.tax.zones = [{ name: 'Next town', rate: 0.05 }]; const r = order(30); r.taxZone = 'Next town'; const before = recordTax(r); stampTax(r, true); return [before, recordTax(r)]; }), [3, 1.5]);
    /* trap 2: what each customer was charged, in whole cents */
    eq('tax adds up as each customer was charged: 40 orders of $3.55 at 10% are 40 times $0.36', await run(() => { fresh(); let charged = 0; for (let i = 0; i < 40; i++) { const r = order(3.55); charged += cents(recordTotal(r)) - 355; take(r, 'cash', recordTotal(r)); out(r); } const s = daySales('2026-06-01'); return [cents(s.tax), charged, cents(s.net) + cents(s.tax) === cents(dayMoney('2026-06-01').by.cash)]; }), [1440, 1440, true]);
    eq('negative control: unrounded tax reports $14.20, less than was collected', await run(() => Math.round(40 * 3.55 * 0.1 * 100)), 1420);
    /* changing the rule */
    eq('changing to cash basis: days that are over stay, a sale already counted is not counted again, one paid earlier and picked up later is not lost', await run(() => { fresh(); const a = order(30), c = order(30), d = order(30); out(a); take(c, 'cash', 33); take(d, 'cash', 11); const was = sold(1); goDay(5); rule('cash'); const still = sold(1); take(DB.records[0], 'cash', 33); goDay(6); out(c); goDay(7); take(DB.records[2], 'cash', 22); return [was, still, sold(5, 6, 7)]; }), [[coat], [coat], [none, coat, coat]]);
    eq('and back again: a deposit counted on the cash basis is not counted twice', await run(() => { fresh(); rule('cash'); const r = order(30); take(r, 'cash', 11); goDay(3); rule('completed'); goDay(4); take(DB.records[0], 'cash', 22); goDay(5); out(DB.records[0]); return sold(1, 3, 4, 5); }), ['1 10.00 1.00', none, '0 20.00 2.00', none]);
    await run(() => { fresh(); localStorage.setItem(skey(), 'office'); render(); }); await p.locator('summary').first().click(); const note = () => p.locator('#saleRuleNote').innerText(), n0 = await note(); await p.selectOption('#saleRule', 'cash'); const n1 = await note(); await btn('Save settings').click();
    eq('the setting starts as picked up or handed over; cash basis warns about the state\'s permission; saving it changes the report', [/state/.test(n0), /state may require its permission/.test(n1), await run(() => saleRule(Date.now())), /Cash basis/.test(await main())], [false, true, 'cash', true]);
    await p.locator('summary').first().click(); await btn('Save settings').click(); eq('saving other settings leaves the rule alone', await run(() => [saleRule(Date.now()), saleRule(Date.now() - 86400000 * 3), DB.settings.saleRules.length]), ['cash', 'completed', 1]);
    /* the builder */
    const B = await b.newPage(); B.on('pageerror', (e) => errors.push(e.message)); await B.goto('file://' + path.resolve(__dirname, '..', 'builder.html'));
    eq('the builder offers the same choice with the same warning', await B.evaluate(() => { chooseTrade(Object.keys(TEMPLATES)[0]); const a = saleRuleRow().textContent; toggleSaleRule(); const c = saleRuleRow().textContent, on = cfg.report && cfg.report.sales; toggleSaleRule(); return [/picked up or handed over/.test(a), /state may require its permission/.test(a), /state may require its permission/.test(c), on, cfg.report === undefined]; }), [true, false, true, 'cash', true]);
    /* random months: rates and rules change in the middle */
    for (const s of [3, 11, 77, 2026]) eq('28 random days (' + s + ') with the tax rate and the rule changing: no finished day changes, and every sale counts exactly once', await p.evaluate((from) => { let seed = from; const rnd = (n) => { seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) % n; };
      fresh(); const kept = {}, wrong = []; let rules = 0, rates = 0; const book = (d) => { const s = daySales(d); return JSON.stringify([s.net, s.tax, s.tip, s.orders, s.items, s.cost, Object.values(s.stores), s.byCat.coats && s.byCat.coats.toFixed(4)]); };
      for (let day = 1; day <= 28; day++) { goDay(day); if (!rnd(5)) { rate([0.05, 0.0825, 0.1, 0][rnd(4)]); rates++; } if (!rnd(6)) { rule(rnd(2) ? 'cash' : 'completed'); rules++; }
        for (let i = 0; i < 12; i++) { tick(); const w = rnd(10), R = DB.records, open = R.filter((r) => r.status === 'READY' && recordBalance(r) > 0), here = R.filter((r) => /READY|PAID/.test(r.status) && !r.deliveredAt), any = R.filter((r) => /PAID|CLOSED/.test(r.status));
          if (w < 3) { const r = order((100 + rnd(9000)) / 100, { discount: rnd(3) ? 0 : rnd(100) / 100, tip: rnd(3) ? 0 : rnd(900) / 100 }); r.lines.push({ id: 'x' + i + day, name: 'Soap', price: (50 + rnd(900)) / 100, qty: 1 + rnd(3), catId: 's', category: 'soap', path: [], stage: 0 }); stampTax(r); }
          else if (w < 6 && open.length) { const r = open[rnd(open.length)], due = cents(recordBalance(r)); take(r, ['cash', 'card', 'account'][rnd(3)], (rnd(3) ? due : 1 + rnd(due)) / 100); }
          else if (w < 8 && here.length) out(here[rnd(here.length)]);
          else if (w === 8 && any.length) { const r = any[rnd(any.length)], l = r.lines.filter((x) => !x.returned); if (l.length) returnLines(r, [l[rnd(l.length)].id]); }
          else if (w === 9) { if (!rnd(3) && any.length) refundRecord(any[rnd(any.length)]); else if (cents(DB.customers[0].balance) > 0) payAccount(K(), (1 + rnd(cents(DB.customers[0].balance))) / 100, 'cash'); }
          saveDB(DB); DB = loadDB(); }
        kept[todayStr()] = book(todayStr()); }
      Object.keys(kept).forEach((d) => { if (book(d) !== kept[d]) wrong.push(d + ' was ' + kept[d] + ' is ' + book(d)); });
      const over = DB.records.filter((r) => handedOver(r) && r.status !== 'READY' && !r.tenders.some((x) => x.type === 'account')), off = over.filter((r) => { const e = saleEvents(r, moneyIn(r)), want = r.status === 'REFUNDED' ? { net: 0, tax: 0 } : saleParts(r).p; return e.reduce((s, x) => s + x.net, 0) !== want.net || e.reduce((s, x) => s + x.tax, 0) !== want.tax || e.filter((x, i) => x.f > 0 && !e.slice(0, i).some((y) => y.f > 0)).length > 1; });
      return { wrong: wrong.slice(0, 2), once: over.length > 8, off: off.slice(0, 2), changed: rules > 1 && rates > 1 }; }, s), { wrong: [], once: true, off: [], changed: true });
    eq('no console errors', errors, []);
  } catch (e) { eq('the run broke', (e && e.stack || String(e)).slice(0, 900), ''); }
  await b.close(); console.log('\n' + (bad ? 'SALE COUNTS: ' + bad + ' failed' : 'ALL SALE-COUNTS CHECKS PASSED')); process.exit(bad ? 1 : 0);
})();
