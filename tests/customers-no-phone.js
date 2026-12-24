/* @proof @customer @sync @merge — customers saved without a phone stay separate people on every device and on the hub, an order never touches another person's balance, and an old copy never overwrites a newer one */
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-nophone-'));
process.env.DATA = path.join(DIR, 'db.json');   // a fresh hub store, set BEFORE requiring hub.js
const hub = require(process.env.HUB_JS || '../hub.js'), { chromium } = require('playwright-core');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const POS = path.resolve(process.env.POS_HTML || path.join(__dirname, '..', 'pos.html'));   // POS_HTML / HUB_JS: try the proof on another copy
const FLOW = { flowId: 'nophone', label: 'No Phone Co', topology: 'linear', branding: { name: 'No Phone Co', brandColor: '#555' },
  endpoints: { customer: { persist: true }, notify: { provider: 'record' }, payment: { tenders: ['cash', 'account'], closeGate: 'balanceLE0' }, loyalty: { earnPerDollar: 1, redeemPoints: 20, redeemValue: 5 } },
  catalog: [{ id: 'w', name: 'Widget', price: 10, path: [] }],
  stations: [{ id: 'reg', type: 'central', label: 'Register', view: { money: true } }, { id: 'office', type: 'report', label: 'Office', view: { money: true } }] };
const SEED = { customers: [{ name: 'Ann Lee', gift: 25 }, { name: 'Bob Ray', points: 40 }, { name: 'Cy Fox', balance: 12 }, { name: 'Dee', phone: '5550100', points: 5 }] };
let ok = true;
/* @proof — one check, said */
function eq(name, got, want) { const good = JSON.stringify(got) === JSON.stringify(want); console.log((good ? '\u2713 ' : '\u2717 ') + name + (good ? '' : '  got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want))); if (!good) ok = false; }
/* @proof — customers as short readable rows, in name order */
const rows = (list) => (list || []).map((c) => [c.name, c.phone || '', c.points || 0, c.gift || 0, c.balance || 0].join('|')).sort();
const ALL = ['Ann Lee||0|25|0', 'Bob Ray||40|0|0', 'Cy Fox||0|0|12', 'Dee|5550100|5|0|0'];

(async () => {
  const errors = [], b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
  await new Promise((r) => hub.server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + hub.server.address().port;
  // one computer = its own storage; the hub address can be taken away and given back, as when the network drops
  const device = async (seed) => { const p = await (await b.newContext()).newPage();
    p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text())) errors.push(m.text()); }); p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    await p.route((u) => u.pathname === '/pos.html', (r) => r.fulfill({ contentType: 'text/html', body: fs.readFileSync(POS, 'utf8') }));
    await p.addInitScript(([f, s]) => { window.CUSTOMPOS_FLOW = f; if (s) window.CUSTOMPOS_SEED = s; }, [FLOW, seed]);
    await p.goto(base + '/pos.html?hub=' + base); await p.getByRole('button', { name: /^Register/ }).first().waitFor(); return p; };
  const mine = async (p) => rows(await p.evaluate(() => loadDB().customers));
  const settle = (p) => p.waitForTimeout(400), pull = async (p) => { await p.evaluate(() => SYNC.pull()); await settle(p); };
  const hubHas = async () => rows((await (await fetch(base + '/api/db')).json()).db.customers);

  console.log('--- the merge itself');
  const block = (f) => (/\/\*<<CK>>\*\/([\s\S]*?)\/\*<<\/CK>>\*\//.exec(fs.readFileSync(f, 'utf8')) || [])[1];
  eq('the register and the hub hold the same rule for who a customer is, byte for byte', !!block(POS) && block(POS) === block(process.env.HUB_JS || path.join(__dirname, '..', 'hub.js')), true);
  const two = [{ phone: '', name: 'Ann', upd: 1 }, { phone: '', name: 'Bob', upd: 1 }];
  eq('the hub keeps two customers without a phone as two', hub.merge({ records: [], customers: [], seq: 0 }, { customers: JSON.parse(JSON.stringify(two)) }).customers.length, 2);
  eq('and the same one sent twice, in other capitals or spacing, is still one', hub.merge({ records: [], customers: [two[0]], seq: 0 }, { customers: [{ name: ' ANN ', upd: 2 }] }).customers.length, 1);

  console.log('--- two computers and a hub, both built with the same customer list');
  const A = await device(SEED); await settle(A);
  eq('the first computer opens with everybody', await mine(A), ALL);
  await A.evaluate(() => { DB = loadDB(); saveDB(DB); }); await settle(A); await pull(A);
  eq('everybody reaches the hub', await hubHas(), ALL);
  eq('and nobody is lost when the hub answers', await mine(A), ALL);
  await A.evaluate(() => { DB = loadDB(); DB.customers.find((c) => c.name === 'Dee').points = 90; DB.customers.find((c) => c.name === 'Bob Ray').points = 70; saveDB(DB); }); await settle(A);
  const NOW = ['Ann Lee||0|25|0', 'Bob Ray||70|0|0', 'Cy Fox||0|0|12', 'Dee|5550100|90|0|0'];
  eq('an edit to one of them reaches the hub as that person', await hubHas(), NOW);
  const B = await device(SEED); await settle(B); await B.evaluate(() => { DB = loadDB(); saveDB(DB); }); await settle(B);
  eq('a second computer opening later does not put the first-day balances back', await hubHas(), NOW);
  eq('and it shows the current ones itself', await mine(B), NOW);

  console.log('--- a change made while the hub is out of reach');
  await A.route('**/api/db*', (r) => r.abort()); await A.evaluate(() => { DB = loadDB(); DB.customers.find((c) => c.name === 'Dee').gift = 15; saveDB(DB); }); await settle(A);
  await A.unroute('**/api/db*'); await A.reload(); await A.getByRole('button', { name: /^Register/ }).first().waitFor(); await settle(A);
  eq('it is still there after the page is reopened and the hub answers', (await mine(A)).pop(), 'Dee|5550100|90|15|0');
  await A.evaluate(() => { DB = loadDB(); saveDB(DB); }); await settle(A); await pull(B);
  eq('and it reaches the other computer', (await mine(B)).pop(), 'Dee|5550100|90|15|0');

  console.log('--- orders for people without a phone');
  const order = (name) => A.evaluate((n) => { DB = loadDB(); const r = { id: 'Z' + n, number: 9, status: 'PAID', ts: Date.now(), createdAt: '10:00', lines: [{ id: 'l', name: 'Widget', price: 10, qty: 1, catId: 'w', path: [], stage: 0 }], tenders: [{ type: 'cash', amount: 10 }], customer: { name: n, phone: '' } }; onPaid(r); return DB.customers.map((c) => [c.name, c.points || 0].join('|')).sort(); }, name);
  eq('a stranger without a phone changes nobody\'s points', await order('Zed'), ['Ann Lee|0', 'Bob Ray|70', 'Cy Fox|0', 'Dee|90']);
  eq('a known one without a phone earns their own', await order('Bob Ray'), ['Ann Lee|0', 'Bob Ray|80', 'Cy Fox|0', 'Dee|90']);
  await A.evaluate(() => { DB = loadDB(); DB.records = [{ id: 'q1', number: 7, status: 'READY', ts: Date.now(), createdAt: '10:00', lines: [{ id: 'l', name: 'Widget', price: 10, qty: 1, catId: 'w', path: [], stage: 0 }], tenders: [], customer: { name: 'Zed', phone: '' } }]; saveDB(DB); });
  if (await A.getByRole('button', { name: /^Register/ }).count()) await A.getByRole('button', { name: /^Register/ }).first().click(); await A.evaluate(() => render());
  const till = await A.locator('main').innerText();
  eq('and is never offered someone else\'s gift card or points', [/#7/.test(till), /gift card/i.test(till), /Redeem/.test(till)], [true, false, false]);
  eq('win-back never offers to text someone with no number', await A.evaluate(() => { const old = Date.now() - 90 * 86400000; DB.records.forEach((r) => { r.ts = old; r.customer = { name: 'Ann Lee', phone: '' }; }); return lapsedCustomers().length; }), 0);

  console.log('--- out to a file and back');
  const back = await A.evaluate(() => { const csv = customersCSV(), d = loadDB(); d.customers = []; persistDB(d); const n = importCustomersCSV(csv); return [n, loadDB().customers]; });
  eq('an export brought back in keeps the ones without a phone', [back[0], rows(back[1]).length], [4, 4]);

  await b.close(); await new Promise((r) => hub.server.close(r)); fs.rmSync(DIR, { recursive: true, force: true });
  eq('0 console errors', errors, []);
  console.log(ok ? '\nALL PASS' : '\nFAILED'); process.exit(ok ? 0 : 1);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
