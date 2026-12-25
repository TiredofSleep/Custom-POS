/* @proof @customer @sync @ar — two people who share one phone number stay two customers: the till asks who it is, each keeps their own account, points and orders, on every computer, through a file, a rename and the route */
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-shared-'));
process.env.DATA = path.join(DIR, 'db.json');   // a fresh hub store, set BEFORE requiring hub.js
const hub = require(process.env.HUB_JS || '../hub.js'), imp = require('../packs/shared/import.js'), { chromium } = require('playwright-core');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const POS = path.resolve(process.env.POS_HTML || path.join(__dirname, '..', 'pos.html'));   // POS_HTML / HUB_JS: try the proof on another copy
const FLOW = { flowId: 'shared', label: 'Shared Co', topology: 'linear', branding: { name: 'Shared Co', brandColor: '#555' },
  endpoints: { customer: { persist: true }, notify: { provider: 'record' }, payment: { tenders: ['cash', 'account'], closeGate: 'balanceLE0' }, loyalty: { earnPerDollar: 1, redeemPoints: 200, redeemValue: 5 } },
  catalog: [{ id: 'p', name: 'Plate', price: 40, category: 'service', path: [] }],
  stations: [{ id: 'reg', type: 'central', label: 'Register', view: { money: true } }, { id: 'office', type: 'report', label: 'Office', view: { money: true } }, { id: 'van', type: 'route', label: 'Route', view: {} }] };
let ok = true;
/* @proof — one check, said */
function eq(name, got, want) { const good = JSON.stringify(got) === JSON.stringify(want); console.log((good ? '\u2713 ' : '\u2717 ') + name + (good ? '' : '  got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want))); if (!good) ok = false; }
/* @proof — customers as short readable rows, in name order */
const rows = (list) => (list || []).map((c) => [c.name, c.points || 0, c.balance || 0].join('|')).sort();

(async () => {
  const errors = [], b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
  await new Promise((r) => hub.server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + hub.server.address().port;
  const device = async () => { const p = await (await b.newContext()).newPage(); p.setDefaultTimeout(6000);
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    await p.route((u) => u.pathname === '/pos.html', (r) => r.fulfill({ contentType: 'text/html', body: fs.readFileSync(POS, 'utf8') }));
    await p.addInitScript((f) => { window.CUSTOMPOS_FLOW = f; }, FLOW);
    await p.addInitScript(() => addEventListener('DOMContentLoaded', () => { TILL.wait = 0; }));   // this proof presses faster than a hand; till-press.js proves the pause
    await p.goto(base + '/pos.html?hub=' + base); await p.getByRole('button', { name: /^Register/ }).first().click(); return p; };
  const settle = (p) => p.waitForTimeout(400), mine = async (p) => rows(await p.evaluate(() => loadDB().customers));
  const text = async (p) => (await p.locator('main').innerText()).replace(/\s+/g, ' ');
  const look = async (p, phone, name) => { await p.locator('#custPhone').fill(phone); await p.locator('#custName').fill(name || ''); await p.getByRole('button', { name: /Look up \/ attach/ }).click(); };
  const charge = async (p) => { await p.getByText('Plate', { exact: false }).first().click(); await p.getByRole('button', { name: /Send order/ }).click(); await p.getByRole('button', { name: /Charge to account \$40\.00/ }).first().click(); await p.getByRole('button', { name: /Done — close/ }).first().click(); };
  const go = async (p, re) => { await p.getByText('change station').click(); await p.getByRole('button', { name: re }).first().click(); };

  console.log('--- at the till');
  const A = await device();
  await look(A, '555-0100', 'Alex'); await charge(A);
  await look(A, '5550100', 'Blair');
  eq('a second name at a known number is asked about, however the number is typed', [/already on file/.test(await text(A)), await A.getByRole('button', { name: /^Alex/ }).count(), await A.locator('#custNewName').inputValue()], [true, 1, 'Blair']);
  await A.getByText('Plate', { exact: false }).first().click(); await A.getByRole('button', { name: /Send order/ }).click();
  eq('an order cannot be sent with that question open', await A.evaluate(() => [loadDB().records.length, draft.lines.length]), [1, 1]);
  await A.evaluate(() => { draft.lines = []; render(); });
  await A.getByRole('button', { name: /Add as a new customer/ }).click(); await charge(A);
  eq('each owes their own $40', await mine(A), ['Alex|40|40', 'Blair|40|40']);
  eq('and each order is under its own name', await A.evaluate(() => loadDB().records.map((r) => r.customer.name)), ['Alex', 'Blair']);
  await look(A, '5550100');
  eq('the number alone now asks which of the two', [await A.getByRole('button', { name: /^Alex/ }).count(), await A.getByRole('button', { name: /^Blair/ }).count()], [1, 1]);
  await A.getByRole('button', { name: /^Blair/ }).click();
  eq('and picks that one, with their usual order', [/Blair/.test(await text(A)), /The usual \(Plate\)/.test(await text(A))], [true, true]);
  await A.getByRole('button', { name: '✕' }).first().click(); await look(A, '5550100', 'alex');
  eq('the number with a known name goes straight to them', [/Alex/.test(await text(A)), /already on file/.test(await text(A))], [true, false]);
  await A.getByRole('button', { name: '✕' }).first().click(); await look(A, '5550199', 'Solo'); await charge(A); await look(A, '5550199');
  eq('a number with one person still goes straight to them', /Solo/.test(await text(A)), true);
  await A.getByRole('button', { name: /Someone else at this number/ }).click(); await A.locator('#custNewName').fill('Kid'); await A.getByRole('button', { name: /Add as a new customer/ }).click(); await charge(A);
  eq('with a way to say it is someone else', await mine(A), ['Alex|40|40', 'Blair|40|40', 'Kid|40|40', 'Solo|40|40']);
  await go(A, /^Office/); eq('the Office lists each of them owing their own', (await text(A)).match(/(Alex|Blair) 555-?0100 \$40\.00 owed/g), ['Alex 555-0100 $40.00 owed', 'Blair 5550100 $40.00 owed']);

  await go(A, /^Register/); await A.locator('#custPhone').fill('5550100'); await A.locator('#custName').fill('Zoe'); await A.waitForTimeout(3600);
  const typed = [await A.inputValue('#custPhone'), await A.inputValue('#custName')]; await A.locator('#custName').blur(); await A.waitForTimeout(3300);
  eq('the hub answering every 3 seconds does not wipe what is being typed, in the box or just after leaving it', [typed, [await A.inputValue('#custPhone'), await A.inputValue('#custName')]], [['5550100', 'Zoe'], ['5550100', 'Zoe']]);
  await A.locator('#custPhone').fill(''); await A.locator('#custName').fill('');

  console.log('--- a refund, and orders from before this');
  await A.evaluate(() => { const r = DB.records.find((x) => x.customer.name === 'Blair'); refundRecord(r); saveDB(DB); });
  eq('refunding one leaves the other owing', (await mine(A)).slice(0, 2), ['Alex|40|40', 'Blair|0|0']);
  eq('an order saved before a rename still finds its customer; one with a number two people share and an unknown name finds nobody', await A.evaluate(() => { const keep = DB.customers; DB.customers = [{ phone: '1', name: 'Jon Ray' }, { phone: '2', name: 'Al' }, { phone: '2', name: 'Bo' }]; const o = [customerOf({ phone: '1', name: 'Jonny' }), customerOf({ phone: '2', name: 'Bo' }), customerOf({ phone: '2', name: 'Cy' })].map((c) => c ? c.name : null); DB.customers = keep; return o; }), ['Jon Ray', 'Bo', null]);

  console.log('--- two computers and a hub');
  await settle(A); const B = await device(); await settle(B);
  eq('the second computer has all four', await mine(B), ['Alex|40|40', 'Blair|0|0', 'Kid|40|40', 'Solo|40|40']);
  for (const [p, n] of [[A, 'Ana'], [B, 'Ben'], [A, 'Cat'], [B, 'Cat']]) await p.evaluate((x) => { DB = loadDB(); draft = { lines: [{ id: 'l' + x, catId: 'p', name: 'Plate', price: 40, qty: 1, path: [], stage: 0 }] }; attachCustomer('5550300', x); if (!draft.customer) addCustomerAt('5550300', x); sendDraft(); }, n);
  await settle(A); await A.evaluate(() => SYNC.pull()); await B.evaluate(() => SYNC.pull()); await settle(B);
  const three = ['Alex|40|40', 'Ana|0|0', 'Ben|0|0', 'Blair|0|0', 'Cat|0|0', 'Kid|40|40', 'Solo|40|40'];
  eq('people added at one number on both at once are all kept, and the same person added on both is one', [await mine(A), await mine(B), rows((await (await fetch(base + '/api/db')).json()).db.customers)], [three, three, three]);

  console.log('--- a customer file');
  eq('out to a file and back into an empty shop: nobody is merged', await A.evaluate(() => { const was = loadDB(), csv = customersCSV(), d = loadDB(); d.customers = []; persistDB(d); importCustomersCSV(csv); const n = loadDB().customers.map((c) => c.name).sort(); persistDB(was); DB = loadDB(); return n; }), ['Alex', 'Ana', 'Ben', 'Blair', 'Cat', 'Kid', 'Solo']);
  const file = (csv) => A.evaluate((t) => { const was = loadDB(); importCustomersCSV(t); const d = loadDB(); DB = d; const out = [d.customers.filter((c) => /0199|0100/.test(c.phone)).map((c) => [c.name, c.balance || 0].join('|')).sort(), (customerOf(d.records.find((r) => r.customer.name === 'Alex').customer) || {}).name]; persistDB(was); DB = loadDB(); return out; }, csv);
  eq('a file with a fuller name renames that person, and their old orders still find them; a different name is someone new, and nobody\'s balance is overwritten', await file('name,phone,points,gift,balance\nAlex Roe,5550100\nCy,5550199,0,0,7'), [['Alex Roe|40', 'Blair|0', 'Cy|7', 'Kid|40', 'Solo|40'], 'Alex Roe']);
  eq('bringing a list from another system keeps a couple apart and still joins one person listed twice', imp.importCSV('name,phone,points\nAlex Roe,555-0100,10\nBlair Roe,(555) 0100,5\nAlex R,5550100,7', 'customers').records.map((r) => [r.name, r.points].join('|')), ['Alex Roe|10', 'Blair Roe|5']);
  const pairs = [['Jane', 'Jane D'], ['Jane D', 'jane  doe'], ['Jane Doe', 'Jane Dee'], ['Jo Roe', 'Al Roe'], ['Jan', 'Jane'], ['', 'Jo']];
  eq('the register and the importer agree on when two names are one person', await A.evaluate((l) => l.map((x) => samePerson(x[0], x[1])), pairs), pairs.map((x) => imp.samePerson(x[0], x[1])));

  console.log('--- the route');
  await go(A, /^Route/); await A.evaluate(() => { DB = loadDB(); ['Solo', 'Kid', 'Kid'].forEach((n, i) => { DB.records.push({ id: 'V' + i, number: 90 + i, status: 'READY', ts: Date.now(), createdAt: '10:00', lines: [], tenders: [], customer: i === 2 ? { name: 'Kid', phone: '5550199' } : keepCustomer({ phone: '5550199', name: n }).ref }); }); saveDB(DB); render(); });
  const said = []; A.on('dialog', async (d) => { said.push(d.message()); await d.accept(); });
  const stop = async (phone, name) => { await A.getByPlaceholder('phone').fill(phone); await A.getByPlaceholder('name').fill(name); await A.getByRole('button', { name: 'Add stop' }).click(); };
  await stop('5550199', 'Kid');
  eq('a stop for one of them takes only their orders', await A.getByRole('button', { name: /^Delivered \(2\)/ }).count(), 1);
  await stop('5550199', ''); eq('a shared number with no name is not guessed at', await A.evaluate(() => loadDB().stops.length), 1);
  await stop('5550199', 'Gran'); await A.getByRole('button', { name: /Picked up/ }).last().click();
  eq('a new name at a known number is asked about, then is their own customer', [said.length, /Solo/.test(said[0] || ''), (await mine(A)).filter((x) => /Gran|Solo|Kid/.test(x))], [1, true, ['Gran|0|0', 'Kid|40|40', 'Solo|40|40']]);

  await b.close(); await new Promise((r) => hub.server.close(r)); fs.rmSync(DIR, { recursive: true, force: true });
  eq('0 console errors', errors, []);
  console.log(ok ? '\nALL PASS' : '\nFAILED'); process.exit(ok ? 0 : 1);
})().catch((e) => { console.error('FATAL', String(e.message).slice(0, 600)); process.exit(2); });
