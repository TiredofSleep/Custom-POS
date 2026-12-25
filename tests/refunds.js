/* @proof @refund @money — a refund never gives back more than is left on the order, goes to the payment it came from, and undoes what the sale did to gift cards, points and house accounts; a card refund the processor declines is never written down as given */
'use strict';
const { chromium } = require('playwright-core');
const path = require('path');
const url = 'file://' + path.resolve(process.env.POS_HTML || path.join(__dirname, '..', 'pos.html'));   // POS_HTML: try the proof on another copy of the engine
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const FLOW = {
  flowId: 'refunds', label: 'Refund Co', topology: 'linear', branding: { name: 'Refund Co', brandColor: '#555' },
  endpoints: { customer: { persist: true }, payment: { tenders: ['cash', 'card', 'account'], closeGate: 'balanceLE0', provider: 'fake' },
    tax: { rate: 0.10 }, loyalty: { earnPerDollar: 1, redeemPoints: 20, redeemValue: 5 }, approvals: { refund: true } },
  staff: [{ id: 'o', name: 'Owner', role: 'owner', pin: '9999' }],
  catalog: [{ id: 'w', name: 'Widget', price: 10, path: [] }],
  stations: [{ id: 'reg', type: 'central', label: 'Register', view: { money: true } }, { id: 'office', type: 'report', label: 'Office', view: { money: true } }]
};
let ok = true;
/* @proof — one check, said */
function eq(name, got, want) { const good = JSON.stringify(got) === JSON.stringify(want); console.log((good ? '\u2713 ' : '\u2717 ') + name + (good ? '' : '  got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want))); if (!good) ok = false; }

(async () => {
  const errors = [], b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] }), p = await (await b.newContext()).newPage();
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await p.addInitScript((f) => { window.CUSTOMPOS_FLOW = f; }, FLOW);
  await p.goto(url); await p.getByRole('button', { name: /^Register/ }).first().click();
  await p.evaluate(() => {
    window.sent = []; window.declineRefs = [];
    PAYMENTS.fake = { charge: () => ({ status: 'approved', ref: 'X' }), refund: (ref, cents) => { if (window.declineRefs.includes(ref)) return { status: 'declined', message: 'no' }; window.sent.push([ref, cents]); return { status: 'refunded' }; } };
    window.L = (name, price, more) => Object.assign({ id: name, name, price, qty: 1, catId: 'none', path: [], stage: 0 }, more || {});
    // one paid order and one customer, fresh each time; the sale's own settlement (onPaid) is run as the till runs it
    window.sale = (lines, tenders, more, cust) => {
      window.sent = []; window.declineRefs = [];
      DB.customers = [Object.assign({ phone: '5550100', name: 'Pat', points: 0, gift: 0, balance: 0 }, cust || {})];
      const r = Object.assign({ id: 'r1', number: 1, status: 'PAID', ts: Date.now(), createdAt: '10:00', lines, tenders, customer: { phone: '5550100', name: 'Pat' } }, more || {});
      DB.records = [r]; onPaid(r); saveDB(DB); return r;
    };
    window.R = () => DB.records[0]; window.C = () => DB.customers[0];
    window.back = () => Math.round(-R().tenders.filter((t) => t.refund).reduce((s, t) => s + t.amount, 0) * 100);
    window.byType = () => { const o = {}; R().tenders.filter((t) => t.refund).forEach((t) => { o[t.type] = Math.round(((o[t.type] || 0) - t.amount * 100)); }); return o; };
  });
  const run = (fn) => p.evaluate(fn);

  console.log('--- never more than is left');
  eq('return one item, then refund the rest: exactly what was paid goes back', await run(() => { sale([L('a', 10), L('b', 30)], [{ type: 'cash', amount: 44 }]); returnLines(R(), ['a']); const one = back(); refundRecord(R()); return [one, back(), R().status]; }), [1100, 4400, 'REFUNDED']);
  eq('a refund pressed twice pays once', await run(() => { sale([L('a', 10)], [{ type: 'cash', amount: 11 }]); refundRecord(R()); refundRecord(R()); return back(); }), 1100);
  eq('an item returned twice pays once', await run(() => { sale([L('a', 10), L('b', 30)], [{ type: 'cash', amount: 44 }]); returnLines(R(), ['a']); returnLines(R(), ['a']); return back(); }), 1100);
  eq('three items split over three cards, returned one by one: every cent comes back, each card its own', await run(() => {
    sale([L('a', 10, { taxable: false }), L('b', 10, { taxable: false }), L('c', 10, { taxable: false })], [{ type: 'card', ref: 'A', amount: 10.01 }, { type: 'card', ref: 'B', amount: 10 }, { type: 'card', ref: 'C', amount: 9.99 }]);
    ['a', 'b', 'c'].forEach((x) => returnLines(R(), [x])); const per = {}; sent.forEach((s) => { per[s[0]] = (per[s[0]] || 0) + s[1]; }); return [per, back(), R().status]; }), [{ A: 1001, B: 1000, C: 999 }, 3000, 'REFUNDED']);
  eq('an order that was never fully paid gives back only what was paid beyond the items kept', await run(() => { sale([L('a', 10, { taxable: false }), L('b', 30, { taxable: false })], [{ type: 'cash', amount: 35 }], { status: 'CLOSED' }); returnLines(R(), ['a']); return back(); }), 500);

  console.log('--- the right amount for the item');
  eq('an untaxed item gives back its price, a taxed one its price and tax', await run(() => { const out = []; ['bread', 'soda'].forEach((x) => { sale([L('bread', 10, { taxable: false }), L('soda', 10)], [{ type: 'cash', amount: 21 }]); returnLines(R(), [x]); out.push(back()); }); return out; }), [1000, 1100]);
  eq('returning one item leaves the tip alone; refunding the order gives the tip back too', await run(() => { sale([L('a', 10), L('b', 10)], [{ type: 'cash', amount: 27 }], { tip: 5 }); returnLines(R(), ['a']); const one = back(); refundRecord(R()); return [one, back()]; }), [1100, 2700]);
  eq('after a return the order does not look unpaid', await run(() => { sale([L('a', 10), L('b', 30)], [{ type: 'cash', amount: 44 }]); returnLines(R(), ['a']); return recordBalance(R()); }), 0);

  console.log('--- a card refund that does not go through');
  eq('a declined card refund is not written down, and the order can be tried again', await run(() => { sale([L('a', 10)], [{ type: 'card', ref: 'A', amount: 11 }]); declineRefs = ['A']; refundRecord(R()); const first = [back(), R().status]; declineRefs = []; refundRecord(R()); return [first, back(), R().status, sent]; }), [[0, 'PAID'], 1100, 'REFUNDED', [['A', 1100]]]);
  eq('of two cards, one declined: only the other is written down, and trying again sends only the rest', await run(() => { sale([L('a', 20, { taxable: false })], [{ type: 'card', ref: 'A', amount: 10 }, { type: 'card', ref: 'B', amount: 10 }]); declineRefs = ['B']; refundRecord(R()); const first = [back(), R().status]; declineRefs = []; refundRecord(R()); return [first, back(), sent]; }), [[1000, 'PAID'], 2000, [['A', 1000], ['B', 1000]]]);
  eq('a declined item return leaves the item not returned', await run(() => { sale([L('a', 10), L('b', 30)], [{ type: 'card', ref: 'A', amount: 44 }]); declineRefs = ['A']; returnLines(R(), ['a']); return [back(), !!R().lines[0].returned]; }), [0, false]);

  console.log('--- gift cards, points and house accounts');
  eq('money paid from a gift card goes back onto the gift card', await run(() => { sale([L('a', 20, { taxable: false })], [{ type: 'gift', amount: 15 }, { type: 'cash', amount: 5 }], { giftUsed: 15 }, { gift: 15 }); const before = C().gift; refundRecord(R()); return [before, C().gift, byType()]; }), [0, 15, { gift: 1500, cash: 500 }]);
  eq('points: what the sale earned is taken back, what it spent is returned', await run(() => { sale([L('a', 50, { taxable: false })], [{ type: 'loyalty', amount: 5 }, { type: 'cash', amount: 45 }], { redeemPts: 20 }, { points: 30 }); const before = C().points; refundRecord(R()); return [before, C().points]; }), [60, 30]);
  eq('points after returning one item, then the rest: back where they began', await run(() => { sale([L('a', 10, { taxable: false }), L('b', 30, { taxable: false })], [{ type: 'cash', amount: 40 }], {}, { points: 7 }); const out = [C().points]; returnLines(R(), ['a']); out.push(C().points); refundRecord(R()); out.push(C().points); return out; }), [47, 37, 7]);
  eq('a refunded gift card loses its value', await run(() => { sale([L('gc', 25, { category: 'giftcard' })], [{ type: 'cash', amount: 25 }]); const before = C().gift; refundRecord(R()); return [before, C().gift, back()]; }), [25, 0, 2500]);
  eq('a gift card already spent from cannot be refunded or returned', await run(() => { sale([L('gc', 25, { category: 'giftcard' }), L('a', 10, { taxable: false })], [{ type: 'cash', amount: 35 }]); C().gift = 5; refundRecord(R()); returnLines(R(), ['gc']); const no = [back(), R().status, C().gift]; returnLines(R(), ['a']); return [no, back()]; }), [[0, 'PAID', 5], 1000]);
  eq('a house-account sale refunded before it was paid off: nothing owed', await run(() => { const r = sale([L('a', 40, { taxable: false })], [{ type: 'account', amount: 40 }], {}, { balance: 40 }); refundRecord(r); return C().balance; }), 0);
  eq('refunded after it was paid off: the customer is in credit, not out of pocket', await run(() => { sale([L('a', 40, { taxable: false })], [{ type: 'account', amount: 40 }], {}, { balance: 0 }); refundRecord(R()); return C().balance; }), -40);

  console.log('--- 3,000 random orders: any mix of payments, discount, tax and tip, returned in any order with some cards declined, then refunded');
  const fuzz = () => run(() => {
    let seed = 7; const rnd = (n) => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }, c = (n) => Math.round(n * 100), wrong = [];
    const seen = window.seen = { returned: 0, declined: 0, split: 0 };
    for (let i = 0; i < 3000 && wrong.length < 3; i++) {
      const lines = Array.from({ length: 1 + rnd(4) }, (_, k) => L('i' + k, (1 + rnd(5000)) / 100, { qty: 1 + rnd(3), taxable: rnd(3) > 0 }));
      const more = { discount: rnd(2) ? rnd(900) / 100 : 0, tip: rnd(2) ? rnd(700) / 100 : 0 }, total = c(recordTotal(Object.assign({ lines }, more)));
      const tenders = []; let left = total; for (let k = rnd(3); k > 0 && left > 1; k--) { const a = 1 + rnd(left - 1); tenders.push({ type: ['card', 'cash', 'account', 'gift'][rnd(4)], ref: 'T' + k, amount: a / 100 }); left -= a; } tenders.push({ type: 'cash', ref: '', amount: left / 100 });
      const owed = tenders.filter((t) => t.type === 'account').reduce((s, t) => s + c(t.amount), 0), gift = tenders.filter((t) => t.type === 'gift').reduce((s, t) => s + c(t.amount), 0);
      sale(lines, tenders, Object.assign({ giftUsed: gift / 100 }, more), { points: 1000, gift: gift / 100, balance: owed / 100 });
      const save = window.saveDB, draw = window.render; window.saveDB = window.render = window.logActivity = () => {};
      const no = (why) => wrong.push(why + ' in order ' + i + ': ' + JSON.stringify(R()));
      for (let k = rnd(4); k > 0; k--) { declineRefs = rnd(4) ? [] : ['T1', 'T2']; returnLines(R(), ['i' + rnd(4), 'i' + rnd(4)]); if (back() > total) no('gave back more than was paid'); if (R().status === 'PAID' && Math.abs(recordBalance(R())) > 0.001 && !declineRefs.length && !R().lines.every((l) => !l.returned)) no('looks unpaid or overpaid after a return'); }
      if (R().lines.some((l) => l.returned)) seen.returned++; if (declineRefs.length) seen.declined++; if (tenders.length > 1) seen.split++;
      declineRefs = []; refundRecord(R()); window.saveDB = save; window.render = draw;
      if (back() !== total) no('did not end with exactly what was paid'); if (R().status !== 'REFUNDED') no('not refunded');
      tenders.filter((t) => !t.refund).forEach((t) => { if (c(R().tenders.filter((x) => x.type === t.type && x.ref === t.ref).reduce((s, x) => s + x.amount, 0)) !== 0) no('a payment did not get its own money back'); });
      if (c(C().balance) !== 0 || c(C().gift) !== gift || C().points !== 1000) no('the customer is not where they began (' + [C().balance, C().gift, C().points] + ')');
    }
    return wrong.map((w) => w.slice(0, 700));
  });
  eq('every one ends with exactly what was paid, each payment its own, the customer where they began', await fuzz(), []);
  const seen = await run(() => window.seen);
  eq('and they really did return items, split payments and have cards declined', [seen.returned > 1000, seen.split > 1000, seen.declined > 200], [true, true, true]);
  await run(() => { window.realLeft = tendersLeft; window.tendersLeft = (r) => r.tenders.filter((t) => !t.refund).map((t) => ({ type: t.type, ref: t.ref, left: Math.round(t.amount * 100) })); });
  eq('control: with the old mistake put back (earlier refunds ignored) the same orders catch it', (await fuzz()).length > 0, true);
  await run(() => { window.tendersLeft = realLeft; });

  console.log('--- at the Office');
  p.on('dialog', async (d) => { if (d.type() === 'prompt') await d.accept('9999'); else await d.accept(); });
  const text = async () => (await p.locator('main').innerText());
  await run(() => { sale([L('a', 10, { catId: 'w' }), L('b', 30)], [{ type: 'cash', amount: 49 }], { tip: 5 }); returnLines(R(), ['a']); });
  await p.getByText('change station').click(); await p.getByRole('button', { name: /^Office/ }).first().click();
  let t = await text();
  eq('the report adds up after a return: sales, tax and tips are what was collected', [/Net sales\s*\$30\.00/, /Sales tax\s*\$3\.00/, /Tips\s*\$5\.00/, /Refunds\s*\u2212\$11\.00/, /Total collected\s*\$38\.00/].map((x) => x.test(t)), [true, true, true, true, true]);
  // while the owner types a PIN, a sync replaces every order with a fresh copy: the refund must land on the live one
  await run(() => { const real = window.pinOwner; window.pinOwner = async (...a) => { const w = await real(...a); DB = JSON.parse(JSON.stringify(DB)); return w; }; });
  await p.getByRole('button', { name: /^Refund$/ }).first().click(); await p.fill('#yesWhy', 'rung wrong'); await p.fill('#yesPin', '9999'); await p.click('#yesGo');
  await p.waitForFunction(() => R().status === 'REFUNDED', null, { timeout: 4000 }).catch(() => {});
  eq('the Refund button gives back only what was left, on the live order, and says who approved', await run(() => [back(), R().status, R().refundBy, loadDB().records[0].status]), [4900, 'REFUNDED', 'Owner', 'REFUNDED']);
  t = await text(); eq('and the report shows what really went back', /Refunds\s*\u2212\$49\.00/.test(t) && /Total collected\s*\$0\.00/.test(t), true);
  await run(() => { sale([L('a', 40, { taxable: false })], [{ type: 'account', amount: 40 }], {}, { balance: 0 }); refundRecord(R()); saveDB(DB); render(); });
  eq('a customer in credit is listed with the house accounts', /Pat[\s\S]*\$40\.00 credit/.test(await text()), true);

  await b.close(); eq('0 console errors', errors, []);
  console.log(ok ? '\nALL PASS' : '\nFAILED'); process.exit(ok ? 0 : 1);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
