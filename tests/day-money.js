/* @proof @money @report @ar @delivery @import — the drawer is counted by the day money came in: old orders paid today, deposits, house accounts, refunds; an unpaid delivery stays open; prices import as written */
/* The shop's clock is moved between days with a fake Date in the page. Each rule's old behaviour is put back at the end and must fail. */
'use strict';
const { chromium } = require('playwright-core'), path = require('path');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', file = f => 'file://' + path.resolve(__dirname, '..', f);
let bad = 0; const say = (ok, w) => { console.log((ok ? '  ✓ ' : '  ✗ ') + w); if (!ok) bad++; };
const FLOW = { flowId: 'dm', label: 'Day Money', topology: 'linear', report: { sales: 'cash' }, branding: { name: 'Day Money', brandColor: '#456' },
  endpoints: { customer: { persist: true }, payment: { tenders: ['cash', 'card', 'account'], closeGate: 'balanceLE0', deposit: { pct: 50 } } }, staff: [],
  catalog: [{ id: 's', name: 'Suit', price: 40, category: 'service', path: [] }, { id: 'c', name: 'Coat', price: 30, category: 'service', path: ['bench'] }],
  stations: [{ id: 'reg', type: 'central', label: 'Counter', view: { money: true } }, { id: 'bench', type: 'production', label: 'Bench', view: {} }, { id: 'route', type: 'route', label: 'Route', view: { money: true } }, { id: 'office', type: 'report', label: 'Office', view: { money: true } }] };
(async () => {
  console.log('\n— the day\'s money —');
  const b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] }), errors = [];
  const open = async (url, flow) => { const p = await (await b.newContext({ timezoneId: 'America/Chicago' })).newPage(); p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); p.on('dialog', d => d.accept());
    await p.addInitScript(f => { if (f) window.CUSTOMPOS_FLOW = f; const R = Date; const at = () => R.now() + (+localStorage.getItem('shift') || 0); class D extends R { constructor(...a) { if (a.length) super(...a); else super(at()); } static now() { return at(); } } window.Date = D; }, flow); await p.addInitScript(() => addEventListener('DOMContentLoaded', () => { if (typeof TILL !== 'undefined') TILL.wait = 0; }));   // this proof presses faster than a hand; till-press.js proves the pause
  await p.goto(url); return p; };
  try {
    const p = await open(file('pos.html'), FLOW), main = () => p.locator('main').innerText(), at = async id => { await p.evaluate(i => { localStorage.setItem(skey(), i); render(); }, id); };
    const day = async n => { await p.evaluate(x => localStorage.setItem('shift', x * 86400000), n); await p.reload(); }, btn = n => p.getByRole('button', { name: n }).first();
    const ring = async (item, name, phone, deposit) => { await at('reg'); await p.fill('#custPhone', phone); await p.fill('#custName', name); await btn(/Look up \/ attach/).click(); await btn(new RegExp('^' + item)).click(); if (deposit) await btn(deposit).click(); await btn(/Send order/).click(); return p.evaluate(() => DB.records[DB.records.length - 1].number); };
    const card = n => p.locator('.card').filter({ has: p.locator('b', { hasText: new RegExp('^#' + n + '$') }) }).last(), office = async () => { await at('office'); return main(); }, has = (t, l, v) => new RegExp(l + '\\s*' + v.replace(/[$.]/g, '\\$&') + '(\\s|$)').test(t);
    /* Monday: a coat is left with a cash deposit, another with a card deposit, a suit is left unpaid */
    const n1 = await ring('Coat', 'Ann', '5015550101', /Take 50% deposit \$15\.00 cash/), n2 = await ring('Coat', 'Bea', '5015550102', /Take 50% deposit \$15\.00 card/), n3 = await ring('Suit', 'Cal', '5015550103');
    const mon = await office(); say(has(mon, 'Cash taken', '$15.00') && has(mon, 'Expected cash', '$15.00') && has(mon, 'Card', '$15.00') && has(mon, 'Total collected', '$30.00'), 'a cash deposit is in the drawer the day it is taken, a card one is not');
    say(await p.evaluate(() => DB.records.slice(0, 2).every(r => r.tenders[0].deposit && r.tenders[0].ts > 0)), 'and both are marked as deposits');
    /* the count is kept, and a recount does not replace it */
    await p.fill('#cashStart', '100'); say(has(await main(), 'Expected cash', '$115.00'), 'money already in the drawer is added to what should be there'); await p.fill('#cashCount', '113'); await p.fill('#cashWhy', 'not known'); await btn('Save count').click(); await p.fill('#cashCount', '115'); await btn('Save count').click(); await p.reload(); const c1 = await p.locator('.drawercount').allInnerTexts();
    say(await p.evaluate(() => DB.activity.filter(a => /drawer counted \$113\.00, short \$2\.00/.test(a.detail) && a.amt === 113).length) === 1 && c1.length === 2 && /Counted \$113\.00 at \d\d:\d\d: short \$2\.00 \(expected \$115\.00\)/.test(c1[0]) && /\$115\.00 .*balanced/.test(c1[1]), 'a drawer count is saved, and a recount is added beside it');
    /* Thursday: Monday's suit and Ann's balance are paid */
    await day(3); await at('reg'); await card(n3).getByRole('button', { name: /Take payment \$40\.00 cash/ }).click(); await p.evaluate(n => { const r = DB.records.find(x => x.number === n); r.lines[0].stage = 1; afterChange(r); render(); }, n1); await card(n1).getByRole('button', { name: /Take balance \$15\.00 cash/ }).click();
    const thu = await office(); say(has(thu, 'Cash taken', '$55.00') && has(thu, 'Expected cash', '$155.00') && has(thu, 'Net sales', '$55.00') && has(thu, 'Orders', '1'), 'an order from Monday paid on Thursday is in Thursday\'s drawer and Thursday\'s sales ($55)');
    await btn(/^←/).click(); await btn(/^←/).click(); await btn(/^←/).click(); const back = await main(); say(has(back, 'Cash taken', '$15.00') && has(back, 'Net sales', '$30.00') && await p.locator('.drawercount').count() === 2, 'Monday\'s drawer still says $15, its counts are still there, and its sales are the two deposits'); await p.evaluate(() => { reportDay = null; });
    /* Friday: the suit is refunded */
    await day(4); await office(); await p.evaluate(n => { refundRecord(DB.records.find(x => x.number === n)); saveDB(DB); render(); }, n3); const fri = await main(); say(has(fri, 'Cash taken', '$-40.00') && has(fri, 'Refunds', '−$40.00'), 'a refund comes out of the drawer the day it is given');
    await day(3); say(has(await office(), 'Cash taken', '$55.00'), 'and Thursday\'s drawer does not change');
    /* house account */
    await day(5); const n4 = await ring('Suit', 'Dee', '5015550104'); await card(n4).getByRole('button', { name: /Charge to account \$40\.00/ }).click(); await day(6); await office();
    const pay = async (v, kind) => { await p.locator('input.arpay').first().fill(v); await p.locator('select.arkind').first().selectOption(kind); await btn('Record payment').click(); }, owes = () => p.evaluate(() => DB.customers.find(c => c.name === 'Dee').balance);
    await pay('25', 'cash'); let t = await main(); say(await owes() === 15 && has(t, 'Cash taken', '$25.00') && has(t, 'Total collected', '$25.00') && /Dee · cash/.test(t), 'a payment on a house account is kept, and its cash is in the drawer');
    await pay('10', 'check'); t = await main(); say(await owes() === 5 && has(t, 'Check', '$10.00') && has(t, 'Cash taken', '$25.00'), 'a check is counted, but not as cash');
    for (const v of ['0', '-5', '50']) await pay(v, 'cash'); say(await owes() === 5 && /Dee only owes \$5\.00/.test(await p.locator('#toast').innerText()), 'nothing, less than nothing, or more than is owed is refused');
    await p.locator('.arpaid').first().getByRole('button', { name: 'undo' }).click(); t = await main(); say(await owes() === 30 && has(t, 'Cash taken', '$0.00') && /taken back/.test(t), 'a mistake is taken back: the balance returns and the line stays, marked');
    say(await p.evaluate(() => DB.activity.filter(a => /on account/.test(a.detail)).map(a => a.type).join()) === 'money,money,void', 'and every step is in the activity log');
    /* the shared orders came in while an amount was being typed: the payment must land on the live customer */
    await p.locator('input.arpay').first().fill('30'); await p.evaluate(() => { DB = loadDB(); }); await btn('Record payment').click(); say(await p.evaluate(() => loadDB().customers.find(c => c.name === 'Dee').balance) === 0, 'a payment is not lost when new orders arrive while it is typed');
    /* delivery */
    const n5 = await ring('Suit', 'Eve', '5015550105'), n6 = await ring('Suit', 'Eve', '5015550105'); await card(n6).getByRole('button', { name: /Take payment \$40\.00 cash/ }).click();
    await p.evaluate(() => { DB.stops = [{ id: 'S1', name: 'Eve', phone: '5015550105', custId: custKey({ name: 'Eve', phone: '5015550105' }), kind: 'delivery', status: 'OPEN' }]; saveDB(DB); }); await at('route'); say(/\$40\.00 to collect/.test(await main()), 'the driver sees what to collect'); await btn(/Delivered \(2\)/).click();
    const st = n => p.evaluate(x => { const r = loadDB().records.find(y => y.number === x); return r.status + (r.deliveredAt ? '+' : ''); }, n); say(await st(n5) === 'READY+' && await st(n6) === 'CLOSED+', 'delivered: the paid order is finished, the unpaid one is not'); say(/1 delivered but not paid/.test(await main()), 'and the route says so');
    await at('reg'); say(/delivered/.test(await card(n5).innerText()), 'the counter still shows it, marked delivered'); await card(n5).getByRole('button', { name: /Take payment \$40\.00 cash/ }).click(); say(await st(n5) === 'CLOSED+', 'and paying finishes it');
    if (process.env.SHOT) { await p.setViewportSize({ width: 900, height: 1000 }); await office(); for (const [i, s] of [[1, 'Cash drawer'], [2, 'House accounts'], [3, 'Sales summary']]) await p.locator('.card').filter({ has: p.locator('.row b', { hasText: new RegExp('^' + s) }) }).first().screenshot({ path: process.env.SHOT + i + '.png' }); await at('reg'); }
    /* a card that is declined takes no deposit and saves no order */
    const before = await p.evaluate(() => { PAYMENTS.record.charge = () => ({ status: 'declined', message: 'declined' }); return DB.records.length; }); await p.fill('#custPhone', '5015550106'); await p.fill('#custName', 'Fay'); await btn(/Look up \/ attach/).click(); await btn(/^Coat/).click(); await btn(/deposit \$15\.00 card/).click(); await btn(/Send order/).click();
    say(await p.evaluate(() => loadDB().records.length) === before && /\$30\.00/.test(await main()) && /declined/.test(await p.locator('#toast').innerText()), 'a declined deposit saves nothing and leaves the order on the screen');
    /* an old payment, from before payments had a time */
    say(await p.evaluate(() => { const d = '2026-01-05', ts = new Date(d + 'T12:00:00').getTime(); DB.records.push({ id: 'OLD', number: 9999, ts, status: 'PAID', lines: [], tenders: [{ type: 'cash', amount: 7.1 }, { type: 'cash', amount: 7.2 }] }); return dayMoney(d).by.cash; }) === 14.3, 'an older payment with no time counts on its order\'s day');
    /* customers from a file */
    const imp = await p.evaluate(() => { const n = importCustomersCSV('name,phone,points,gift,balance\n"Smith, Jo",5015550107,"1,250",$5.50,"$1,234.50"\nDee,5015550104,,,n/a\n'); const f = x => loadDB().customers.find(c => c.name === x); return [n, importCustomersCSV.unread, f('Smith, Jo'), f('Dee').balance, csvRows(csvParse(customersCSV())) === customersCSV()]; });
    say(imp[0] === 2 && imp[1] === 1 && imp[2].points === 1250 && imp[2].gift === 5.5 && imp[2].balance === 1234.5 && imp[3] === 0 && imp[4], 'a customer file with quoted commas and dollar signs comes in right; an unreadable balance changes nothing and is counted');
    /* items in the builder */
    const B = await open(file('builder.html')); const items = await B.evaluate(() => { cfg = { catalog: [] }; const n = importItemsCSV('name,price,category\nShirt,$3.50,press\n"Dress, long","$1,012.25",press\nTie,"3,50",press\n6" patch,2,sew\nRug,call us,rug\n'); flashItems(n, 'Added', 'x'); return [cfg.catalog.map(i => i.name + '=' + i.price).join('|'), document.getElementById('bToast').textContent]; });
    say(items[0] === 'Shirt=3.5|Dress, long=1012.25|Tie=3.5|6" patch=2|Rug=0', '"$3.50" comes in as 3.50 (' + items[0] + ')'); say(/No price could be read for Rug: set it/.test(items[1]), 'and an item with no readable price is named');
    const amounts = ['$3.50', '3,50', '1.234,50', '(5.00)', '-$2', '12', 'n/a', '', '$', '1-2x', '.5'], reg = await p.evaluate(a => a.map(readAmount), amounts), bld = await B.evaluate(a => a.map(HubImport.parseMoney), amounts); say(JSON.stringify(reg) === JSON.stringify(bld) && JSON.stringify(reg.slice(0, 9)) === '[3.5,3.5,1234.5,-5,-2,12,null,null,null]' && reg[10] === 0.5, 'the register and the builder read money the same way');
    /* negative controls: the old rules, put back, must be caught */
    const ctl = await p.evaluate(() => { const d = '2026-02-03', o = new Date('2026-02-02T12:00:00').getTime(), t = new Date(d + 'T12:00:00').getTime(); DB.records = [{ id: 'X', number: 1, ts: o, status: 'PAID', lines: [], tenders: [{ type: 'cash', amount: 40, ts: t }] }]; const now = dayMoney(d).by.cash, old = DB.records.filter(r => dayOf(r.ts) === d).reduce((s, r) => s + r.tenders[0].amount, 0); return [now, old]; }); say(ctl[0] === 40 && ctl[1] === 0, 'negative control: by the order\'s day that $40 would be missing');
    say(Number('$3.50') !== 3.5 && 'a "x, y",2'.split(',').length === 3, 'negative control: the old way of reading a file gets both wrong');
    say(!errors.length, 'no console errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  } catch (e) { say(false, 'the run broke: ' + (e && e.stack || e).slice(0, 900)); }
  await b.close(); console.log('\n' + (bad ? 'DAY MONEY: ' + bad + ' failed' : 'ALL DAY-MONEY CHECKS PASSED')); process.exit(bad ? 1 : 0);
})();
