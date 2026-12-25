/* @proof @money @merge @sync @ar @refund — NO COUNTER ERASES ANOTHER'S MONEY: payments, refunds and account charges made on two registers at the same moment are all kept, and too much money is said out loud */
/* Two registers in real browsers on a real hub. "The same moment" is made exact: both are cut off from the hub, both press, both come back. Then: a computer that already had orders of its own joins,
   and in plain Node hundreds of random shops prove that the order in which copies arrive never changes what is on file. Needs CHROMIUM_EXE. */
'use strict';
const { chromium } = require('playwright-core');
const fs = require('fs'), os = require('os'), path = require('path');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', POS = path.resolve(__dirname, '..', 'pos.html');
let bad = 0; const eq = (w, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); console.log((ok ? '  ✓ ' : '  ✗ ') + w + (ok ? '' : ' — got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want))); if (!ok) bad++; };
const FLOW = { flowId: 'two', label: 'Two', topology: 'linear', branding: { name: 'Two', brandColor: '#445566' }, report: { sales: 'cash' }, endpoints: { customer: { persist: true }, tax: { rate: 0.1 }, discounts: true, loyalty: { earnPerDollar: 1, redeemPoints: 100, redeemValue: 5 }, payment: { tenders: ['cash', 'card', 'account'], split: true, closeGate: 'balanceLE0' } },
  staff: [], catalog: [{ id: 'w', name: 'Widget', price: 100, category: 'goods', path: ['bench'] }], stations: [{ id: 'reg', type: 'central', label: 'Counter', view: { money: true } }, { id: 'office', type: 'report', label: 'Office', view: { money: true } }] };
(async () => {
  console.log('\n— no counter erases another\'s money —');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-two-')); process.env.DATA = path.join(tmp, 'db.json');
  const H = require('../hub.js'), hub = H.server; await new Promise((r) => hub.listen(0, '127.0.0.1', r)); const url = 'http://127.0.0.1:' + hub.address().port;
  const b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] }), errors = [];
  const tab = async (at, alone, own) => { const p = await (await b.newContext()).newPage(); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errors.push(m.text()); }); p.on('pageerror', (e) => errors.push(e.message)); p.on('dialog', (d) => d.accept());
    await p.addInitScript(([f, h, o, c]) => { window.CUSTOMPOS_FLOW = f; window.CUSTOMPOS_HUB_CODE = c; if (h) window.CUSTOMPOS_HUB = h; if (o && !localStorage.getItem('own')) { localStorage.setItem('own', '1'); window.OWN = o; } addEventListener('DOMContentLoaded', () => { TILL.wait = 0; }); }, [FLOW, alone ? '' : url, own || null, H.shopCode()]); await p.goto('file://' + POS); await p.evaluate((s) => bindStation(s), at); return p; };
  const until = (p, f, a) => p.waitForFunction(f, a, { timeout: 12000 }).then(() => true, () => false), on = async (p, f) => (await (await fetch(url + '/api/db')).json()).db;
  const off = (...ps) => Promise.all(ps.map((p) => p.route('**/api/db*', (r) => r.abort()))), back = async (...ps) => { await Promise.all(ps.map((p) => p.unroute('**/api/db*'))); for (let i = 0; i < 2; i++) for (const p of ps) { await p.evaluate(() => { SYNC.push(); }); await p.waitForTimeout(250); await p.evaluate(() => SYNC.pull()); await p.waitForTimeout(250); } };
  const ring = (p, id, more) => p.evaluate(([i, m]) => { const d = loadDB(), r = Object.assign({ id: i, number: i, ts: Date.now(), createdAt: nowHM(), status: 'READY', tenders: [], customer: { name: 'Dee', phone: '5015550104', id: 'dee' }, lines: [{ id: 'l' + i, catId: 'w', name: 'Widget', price: 100, qty: 1, category: 'goods', path: ['bench'], stage: 1 }] }, m); DB = d; stampTax(r); DB.records.push(r); if (!DB.customers.length) DB.customers.push({ name: 'Dee', phone: '5015550104', id: 'dee', balance: 10, points: 0, gift: 50 }); saveDB(DB); render(); }, [id, more || {}]);
  const said = (r) => r.status + ' ' + (r.tenders || []).map((t) => t.type + ':' + t.amount).sort().join(' '), of = (p, id) => p.evaluate((i) => loadDB().records.find((x) => x.id === i), id).then(said), dee = (p, k) => p.evaluate((x) => loadDB().customers.find((c) => c.id === 'dee')[x], k);
  const press = (p, id, name) => p.locator('.card').filter({ hasText: '#' + id }).filter({ has: p.getByRole('button', { name }) }).last().getByRole('button', { name }).first().click();
  const both = async (id, more, x, y) => { await ring(A, id, more); await until(B, (i) => loadDB().records.some((r) => r.id === i), id); await B.evaluate(() => render()); await off(A, B); await x(A); await y(B); await back(A, B); };
  let A, B;
  try {
    A = await tab('reg'); B = await tab('reg');
    await both('T1', {}, (p) => press(p, 'T1', /^Take payment/), (p) => press(p, 'T1', /^Pay by card/));
    eq('one ticket paid at two counters at the same moment: both payments are kept, on both and on the hub', [await of(A, 'T1'), await of(B, 'T1'), said((await on()).records.find((r) => r.id === 'T1'))], Array(3).fill('PAID card:110 cash:110'));
    eq('each counter says it was paid twice', [await A.evaluate(() => /T1[^]*Paid twice/i.test(document.getElementById('app').innerText)), await B.evaluate(() => /T1[^]*Paid twice/i.test(document.getElementById('app').innerText))], [true, true]);
    eq('the points of one sale are given once', [await dee(A, 'points'), await dee(B, 'points')], [110, 110]);
    const O = await tab('office'); await until(O, () => loadDB().records.some((r) => r.id === 'T1' && r.tenders.length === 2)); await O.evaluate(() => render()); const office = await O.locator('#app').innerText();
    eq('the Office says so too, with both payments', [/Paid twice/i.test(office), /cash \$110\.00/i.test(office) && /card \$110\.00/i.test(office)], [true, true]);
    eq('the drawer has the cash, and the sale and its tax count once', [/Cash taken\s*\$110\.00/.test(office), /Net sales\s*\$100\.00/.test(office), /Sales tax\s*\$10\.00/.test(office)], [true, true, true]);
    await press(O, 'T1', /^Give back/); await O.waitForTimeout(300); const rest = await O.locator('#app').innerText();
    eq('the money that came twice goes back from there, the later payment first, and the sale stands', [await O.locator('.moneyoff').count() > 0, await O.evaluate(() => { const r = loadDB().records.find((x) => x.id === 'T1'); return [r.status, recordPaid(r), r.tenders.filter((t) => t.refund).map((t) => t.type + t.amount).join()]; }), /Net sales\s*\$100\.00/.test(rest)], [false, ['PAID', 110, 'card-110'], true]);
    /* the other ways round */
    await both('T2', {}, (p) => press(p, 'T2', /^Take payment/), (p) => press(p, 'T2', /^10% off/));
    eq('paid here while a discount is pressed there: the payment stands, and so does the price that was paid', [await of(A, 'T2'), await of(B, 'T2'), await B.evaluate(() => recordBalance(loadDB().records.find((r) => r.id === 'T2')))], ['PAID cash:110', 'PAID cash:110', 0]);
    await ring(A, 'T3'); await ring(A, 'T4'); await until(B, () => loadDB().records.some((r) => r.id === 'T4')); await B.evaluate(() => render()); await off(A, B); await press(A, 'T3', /^Charge to account/); await press(B, 'T4', /^Charge to account/); await back(A, B);
    eq('two orders charged to one house account at the same moment: she owes for both', [await dee(A, 'balance'), await dee(B, 'balance'), (await on()).customers.find((c) => c.id === 'dee').balance], [230, 230, 230]);
    await off(A, B); await A.evaluate(() => payAccount('dee', 30, 'cash')); await B.evaluate(() => payAccount('dee', 100, 'check')); await back(A, B); eq('and both payments on it come off', [await dee(A, 'balance'), await dee(B, 'balance')], [100, 100]);
    await A.evaluate(() => { const c = DB.customers.find((x) => x.id === 'dee'); voidAccountPay('dee', c.payments.find((p) => p.amount === 100).id, null); }); await back(A, B); eq('a payment taken back stays taken back', [await dee(A, 'balance'), await dee(B, 'balance')], [200, 200]);
    await ring(A, 'T5'); await ring(A, 'T6'); await until(B, () => loadDB().records.some((r) => r.id === 'T6')); await B.evaluate(() => render()); await off(A, B); await press(A, 'T5', /^Pay with gift card/); await press(B, 'T6', /^Pay with gift card/); await back(A, B);
    eq('one gift card used at both: the books show it spent twice, not once', [await dee(A, 'gift'), await dee(B, 'gift')], [-50, -50]);
    await both('T7', { status: 'PAID', tenders: [{ type: 'cash', amount: 110, ts: Date.now() - 5000 }] }, (p) => p.evaluate(() => { refundRecord(DB.records.find((r) => r.id === 'T7')); saveDB(DB); }), (p) => p.evaluate(() => { refundRecord(DB.records.find((r) => r.id === 'T7')); saveDB(DB); }));
    await O.evaluate(() => SYNC.pull()); await until(O, () => loadDB().records.some((r) => r.id === 'T7' && r.tenders.length === 3)); await O.evaluate(() => render());
    eq('refunded at both: both are on the books, and the Office says so', [await of(A, 'T7'), await of(B, 'T7'), /T7[^]*Refunded twice/i.test(await O.locator('#app').innerText())], ['REFUNDED cash:-110 cash:-110 cash:110', 'REFUNDED cash:-110 cash:-110 cash:110', true]);
    await press(O, 'T7', /^Dealt with/); await O.waitForTimeout(200); eq('until somebody says it is dealt with', await O.locator('.moneyoff', { hasText: 'T7' }).count(), 0);
    /* a customer file says what is owed: brought in on both, it is not added up twice, and what was charged before it is not added on top */
    await off(A, B); for (const p of [A, B]) await p.evaluate(() => importCustomersCSV('Dee,5015550104,500,20,75\nNew One,5015550188,5,0,60')); await back(A, B); const seen = (p) => p.evaluate(() => loadDB().customers.filter((c) => /0104|0188/.test(c.phone)).map((c) => [c.name, c.points, c.gift, c.balance])); const told = [['Dee', 500, 20, 75], ['New One', 5, 0, 60]];
    eq('the same customer file brought in on both computers counts once', [await seen(A), await seen(B)], [told, told]);
    await ring(A, 'T8'); await A.evaluate(() => { addTender(DB.records.find((r) => r.id === 'T8'), { type: 'account', amount: 110 }); saveDB(DB); }); await back(A, B); eq('and what is charged after it is added to it', await dee(B, 'balance'), 185);
    /* a computer with orders of its own joins */
    const lone = await tab('reg', true); const id1 = await lone.evaluate(() => orderId(1)), id2 = await lone.evaluate(() => orderId(1)); eq('an order has an id of its own from the first day, hub or not', [id1 !== id2, /^R1-/.test(id1)], [true, true]);
    await ring(A, 'R1', { number: 1, ts: 1700000000000, status: 'PAID', tenders: [{ type: 'cash', amount: 110, ts: 1700000001000 }] }); await back(A);
    const C = await (async () => { const p = await tab('reg', true); await ring(p, 'R1', { number: 1, ts: 1690000000000, customer: null, lines: [{ id: 'x', catId: 'w', name: 'Trial', price: 3, qty: 1, path: ['bench'], stage: 1 }], discount: 0 }); await p.evaluate((u) => localStorage.setItem('custompos_hub', u), url); await p.reload(); await p.evaluate(() => { saveDB(DB); SYNC.push(); }); await p.waitForTimeout(400); return p; })();
    await back(C, A, B); const ones = (p) => p.evaluate(() => loadDB().records.filter((r) => r.number === 1).map((r) => r.lines[0].name + ' ' + recordPaid(r)).sort());
    eq('a computer that already had an order R1 joins: both orders R1 are kept, everywhere', [await ones(A), await ones(B), await ones(C), (await on()).records.filter((r) => r.number === 1).length], [['Trial 0', 'Widget 110'], ['Trial 0', 'Widget 110'], ['Trial 0', 'Widget 110'], 2]);
    eq('no errors on any page', errors, []);
    /* the join itself */
    const block = (f) => (/\/\*<<JM>>\*\/([\s\S]*?)\/\*<<\/JM>>\*\//.exec(fs.readFileSync(f, 'utf8')) || [])[1]; eq('the register and the hub join money by the same rule, byte for byte', !!block(POS) && block(POS) === block(path.join(__dirname, '..', 'hub.js')), true);
    let seed = 7; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; }; const copy = (x) => JSON.parse(JSON.stringify(x)); let wrong = 0, lost = 0, moved = 0, runs = 0;
    for (let k = 0; k < 400; k++) { const base = { records: [{ id: 'a', ts: 1, status: 'READY', upd: 1, lines: [{ id: 1 }], tenders: rnd(2) ? [{ type: 'cash', amount: 5, ts: 2 }] : [] }], customers: [{ phone: '1', name: 'A', balance: 10, upd: 1 }], seq: 0 }; let n = 0, owe = 1000; const ids = new Set();
      const devices = [0, 1, 2].map((d) => { const c = copy(base), r = c.records[0], u = c.customers[0]; for (let i = rnd(3); i-- > 0;) { const id = 'p' + (++n), amt = 1 + rnd(9), acct = rnd(2) === 1; ids.add(id); r.tenders.push({ id, type: acct ? 'account' : 'cash', amount: amt, ts: 10 + n }); r.upd = 10 + rnd(9) * 3 + d; if (rnd(2)) r.status = 'PAID'; if (acct) { u.moves = (u.moves || []).concat({ id, k: 'balance', n: amt * 100, ts: 10 + n }); u.balance += amt; owe += amt * 100; u.upd = 10 + rnd(9) * 3 + d; } } return c; });
      const outs = [[0, 1, 2], [2, 1, 0], [1, 0, 2, 1, 0]].map((order) => { const s = copy(base); s.rev = 0; order.forEach((i) => H.merge(s, copy(devices[i]))); const r = s.records[0], u = s.customers[0]; return { r, u }; });
      runs++; const t = JSON.stringify(outs.map((o) => [o.r.tenders, o.r.status, o.u.balance])); if (new Set(outs.map((o) => JSON.stringify([o.r.tenders, o.r.status, o.u.balance, o.u.moves || []]))).size !== 1) wrong++;
      if (outs.some((o) => [...ids].some((id) => !o.r.tenders.some((x) => x.id === id)))) lost++; if (outs.some((o) => Math.round(o.u.balance * 100) !== owe)) moved++; }
    eq(runs + ' random shops, three registers each: no payment lost, every balance adds up, and the order they report in changes nothing', [lost, moved, wrong], [0, 0, 0]);
  } finally { await b.close(); hub.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(bad ? '\n' + bad + ' TWO-COUNTERS CHECK(S) FAILED' : '\nALL TWO-COUNTERS CHECKS PASSED'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
