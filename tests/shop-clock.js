/* @proof @clock @order @print — every time and date a person reads is the shop's own clock, not UTC: promised dates on tickets and tags, orders, quotes, the activity log, approvals, ID checks, stock changes and the auction sheet; orders saved with the old UTC time show right too */
'use strict';
const { chromium } = require('playwright-core'), path = require('path'), fs = require('fs');
const POS = path.resolve(process.env.POS_HTML || path.join(__dirname, '..', 'pos.html'));   // POS_HTML: try the proof on another copy of the engine
const SHEET = path.resolve(process.env.SHEET_HTML || path.join(__dirname, '..', 'packs', 'auction', 'auction-sheet.html'));
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const FLOW = { flowId: 'shopclock', label: 'Clock Co', topology: 'linear', branding: { name: 'Clock Co', brandColor: '#555' }, timer: { mode: 'due', promiseSec: 172800, warnSec: 86400, label: 'promise' },
  endpoints: { customer: { persist: true }, quotes: true, payment: { tenders: ['cash'], closeGate: 'balanceLE0' }, approvals: { refund: true } },
  staff: [{ id: 'o', name: 'Owner', role: 'owner', pin: '9999' }],
  catalog: [{ id: 'w', name: 'Widget', price: 10, stock: 5, ageRestricted: 21, path: [] }, { id: 's', name: 'Shirt', price: 5, path: ['clean'] }],
  stations: [{ id: 'reg', type: 'central', label: 'Register', view: { money: true } }, { id: 'office', type: 'report', label: 'Office', view: { money: true } }] };
let ok = true;
/* @proof — one check, said */
function eq(name, got, want) { const good = JSON.stringify(got) === JSON.stringify(want); console.log((good ? '\u2713 ' : '\u2717 ') + name + (good ? '' : '  got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want))); if (!good) ok = false; }
/* @proof @docs — lines of a page that turn a moment into UTC text, other than the backup file's own stamp */
const utcLines = (src) => src.split('\n').filter((l) => /toISOString|getUTC/.test(l) && !/exportedAt/.test(l)).length;

(async () => {
  const errors = [], b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
  // [zone, the moment, the wall clock there, the date there, two days on] — an evening behind UTC, and an early morning ahead of it
  for (const [zone, moment, hm, day, due] of [['America/Chicago', '2026-12-23T18:51:00-06:00', '18:51', '2026-12-23', '2026-12-25 18:51'], ['Asia/Tokyo', '2026-12-24T07:05:00+09:00', '07:05', '2026-12-24', '2026-12-26 07:05']]) {
    console.log('--- ' + zone + ', ' + hm);
    const ctx = await b.newContext({ timezoneId: zone }), p = await ctx.newPage(); p.setDefaultTimeout(8000);
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); p.on('pageerror', (e) => errors.push('pageerror: ' + e.message)); p.on('dialog', (d) => d.accept(d.type() === 'prompt' ? (/pieces/.test(d.message()) ? '3' : '9999') : undefined));
    await p.clock.setFixedTime(new Date(moment)); await p.addInitScript((f) => { window.CUSTOMPOS_FLOW = f; }, FLOW);
    await p.goto('file://' + POS); await p.getByRole('button', { name: /^Register/ }).first().click();
    const text = async () => (await p.locator('main').innerText()).replace(/\s+/g, ' ');

    await p.getByText('Widget', { exact: false }).first().click(); await p.getByRole('button', { name: /Send order/ }).click();
    eq('the ticket says when it was taken and when it is promised', await p.evaluate(() => [/Order #1 +(\S+)/.exec(docTicket(DB.records[0]))[1], /Promised: (.*)/.exec(docTicket(DB.records[0]))[1]]), [hm, due]);
    eq('so does the tag on a piece', await p.evaluate(() => /Due (.*)/.exec(docTag(DB.records[0], DB.records[0].lines[0]))[1]), due);
    eq('the pickup screen shows it', (await text()).includes('#1 READY') && (await text()).includes(hm), true);
    await p.getByRole('button', { name: /ID checked/ }).click();
    eq('an ID check is recorded at that time', await p.evaluate(() => [DB.ageLog[0].at, DB.ageLog[0].day, DB.records[0].ageVerified.at]), [hm, day, hm]);
    await p.evaluate(() => { DB = loadDB(); quickDrop(); });
    await p.evaluate(() => { adjustStock(FLOW.catalog[0], 2, 'Received'); bumpRecord(DB.records.find((r) => r.number === 2)); routePickup({ id: 'S1', name: 'Pat', phone: '5550100' }); routeDeliver({ id: 'S1' }, [DB.records[1].id]); });
    eq('a piece count, a bump, a route pickup, a delivery and a stock change are too', await p.evaluate(() => { const d = loadDB(); return [d.records[1].createdAt, d.records[1].bumpedAt, d.records[2].createdAt, d.records[1].deliveredAt, d.adjustLog[0].at, d.adjustLog[0].day]; }), [hm, hm, hm, hm, hm, day]);
    eq('and every line of the activity log', await p.evaluate(() => [...new Set(loadDB().activity.map((a) => a.day + ' ' + a.at))]), [day + ' ' + hm]);

    // an order, a log line and an approval saved by the version before this, with the UTC hour in them
    await p.evaluate(() => { const utc = new Date().toISOString().slice(11, 16); DB = loadDB(); DB.records = [{ id: 'old', number: 77, status: 'PAID', ts: Date.now(), createdAt: utc, lines: [{ id: 'l', name: 'Shirt', price: 5, qty: 1, catId: 's', path: [], stage: 0 }], tenders: [{ type: 'cash', amount: 5 }] }];
      DB.activity = [{ ts: Date.now(), at: utc, day: todayStr(), type: 'order', detail: 'old line', order: 77 }]; DB.approvals = [{ action: 'refund', label: 'old one', by: 'Owner', at: utc, ts: Date.now() }]; saveDB(DB); render(); });
    const till = await text(); eq('an order from before this shows the right time on the screen, the ticket, the receipt and the day\'s file', [till.includes('#77 PAID') && till.includes(hm), await p.evaluate(() => [docTicket(DB.records[0]), receiptPanel(DB.records[0]).textContent, salesCSV(todayStr())].map((x) => (/\d\d:\d\d/.exec(x) || [])[0]))], [true, [hm, hm, hm]]);
    await p.getByText('change station').click(); await p.getByRole('button', { name: /^Office/ }).first().click();
    const office = await text(); eq('and so do old approvals and log lines at the Office', [new RegExp(hm + ' · refund — old one').test(office), new RegExp(hm + ' order old line').test(office), await p.evaluate(() => activityCSV(todayStr()).includes(new Date().toTimeString().slice(0, 5)))], [true, true, true]);
    await p.getByRole('button', { name: /^Refund$/ }).first().click(); await p.fill('#yesWhy', 'rung wrong'); await p.fill('#yesPin', '9999'); await p.click('#yesGo'); await p.waitForFunction(() => loadDB().records[0].status === 'REFUNDED').catch(() => {});
    eq('an approval given now is recorded at the shop\'s time', await p.evaluate(() => { const a = loadDB().approvals.pop(); return [a.at, loadDB().records[0].refundedAt]; }), [hm, hm]);

    const s = await ctx.newPage(); s.on('pageerror', (e) => errors.push('sheet: ' + e.message)); await s.clock.setFixedTime(new Date(moment)); await s.goto('file://' + SHEET);
    eq('the auction sheet starts on the shop\'s date', await s.inputValue('#saleDate'), day); await ctx.close();
  }
  console.log('--- and it stays that way');
  eq('nothing in the register or the sheet writes a UTC time for a person to read', [utcLines(fs.readFileSync(POS, 'utf8')), utcLines(fs.readFileSync(SHEET, 'utf8'))], [0, 0]);
  eq('control: the old way of writing one is caught', utcLines('createdAt:new Date().toISOString().slice(11,16)'), 1);
  await b.close(); eq('0 console errors', errors, []);
  console.log(ok ? '\nALL PASS' : '\nFAILED'); process.exit(ok ? 0 : 1);
})().catch((e) => { console.error('FATAL', String(e.message).slice(0, 600)); process.exit(2); });
