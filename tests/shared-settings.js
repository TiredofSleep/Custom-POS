/* @proof @settings @tax @sync @permission — SETTINGS FOR THE WHOLE SHOP, in real browsers on a real hub: a tax rate changed in the Office is charged at the counter within seconds */
/* The rest: an order already open keeps its rate, a finished day keeps its report, a wrong PIN changes nothing, a clerk is not offered, a computer that joins later or starts without the
   internet has the settings, a change cut off half way goes with the next PIN, a half-typed form is left alone, and an older hub is told apart.
   Negative control: a computer that is not connected goes on charging the old rate. Needs Node 22+ and CHROMIUM_EXE. */
'use strict';
const { chromium } = require('playwright-core');
const fs = require('fs'), os = require('os'), path = require('path');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', ADMIN = 'test-operator-key-sharedset-1';
let bad = 0; const eq = (w, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); console.log((ok ? '  ✓ ' : '  ✗ ') + w + (ok ? '' : ' — got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want))); if (!ok) bad++; };
(async () => {
  console.log('\n— settings for the whole shop —');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-sharedset-')); process.env.DATA = path.join(tmp, 'blob.json');
  const { startHubServer } = require('../facts/server'), blobH = require('../hub.js').server.listeners('request')[0], bundle = require('../facts/bundle').build();
  const STAFF = require('../facts/modules/staff').STAFF, CLOCK = require('../facts/modules/timeclock').TIMECLOCK, SETTINGS = require('../facts/modules/settings').SETTINGS;
  const start = (db, modules) => startHubServer({ db: path.join(tmp, db), adminKey: ADMIN, modules, grantSecret: 'test-pass-signer-sharedset', notify() {}, fallback: (q, r) => blobH(q, r) });
  const srv = await start('facts.db', [STAFF, CLOCK, SETTINGS]), old = await start('old.db', [STAFF, CLOCK]);
  const token = async (s, station) => (await (await fetch(s.url + '/v2/admin/enroll', { method: 'POST', headers: { 'content-type': 'application/json', 'x-custompos-admin': ADMIN }, body: JSON.stringify({ station }) })).json()).token;
  const FLOW = { flowId: 'shared', label: 'Shared', topology: 'linear', storage: 'facts', branding: { name: 'First Name', brandColor: '#445566' }, endpoints: { customer: { persist: true }, tax: { rate: 0.08 }, payment: { tenders: ['cash'], closeGate: 'balanceLE0', tip: { presets: [10, 20] } } },
    staff: [{ id: 'e1', name: 'Alex', role: 'owner' }, { id: 'e2', name: 'Sam', role: 'staff' }], catalog: [{ id: 'c', name: 'Coat', price: 10, category: 'coats', path: ['bench'] }],
    stations: [{ id: 'reg', type: 'central', label: 'Counter', view: { money: true } }, { id: 'bench', type: 'production', label: 'Bench', view: {} }, { id: 'office', type: 'report', label: 'Office', view: { money: true } }] };
  const b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] }), errors = [];
  const tab = async (at, flow) => { const p = await (await b.newContext()).newPage(); p.cut = false; p.on('console', (m) => { if (m.type() === 'error' && !(p.cut && /Failed to load/.test(m.text()))) errors.push(at + ': ' + m.text()); }); p.on('pageerror', (e) => errors.push(at + ' ' + e.message));
    await p.addInitScript({ content: bundle }); await p.addInitScript((f) => { window.CUSTOMPOS_FLOW = f; }, flow || FLOW); await p.goto('file://' + path.resolve(__dirname, '..', 'pos.html')); await p.evaluate((x) => bindStation(x), at); return p; };
  const join = async (p, s, name) => { await p.evaluate(([u, n, t]) => factsConnect(u, n, t), [s.url, name, await token(s, name)]); return until(p, () => FACTS.ready); };
  const until = (p, f, arg) => p.waitForFunction(f, arg, { timeout: 12000 }).then(() => true, () => false), text = (p, s) => p.locator(s || 'main').innerText();
  const ring = (p, unmarked) => p.evaluate((no) => { DB = loadDB(); const n = nextNumber(), r = { id: orderId(n), number: n, ts: Date.now(), createdAt: nowHM(), status: 'READY', tenders: [], lines: [{ id: 'L' + n, catId: 'c', name: 'Coat', price: 10, qty: 1, category: 'coats', path: ['bench'], stage: 1 }] }; if (!no) stampTax(r); DB.records.push(r); saveDB(DB); return r.id; }, unmarked);
  const total = (p, id) => p.evaluate((i) => recordTotal(loadDB().records.find((r) => r.id === i)), id), field = (p, l) => p.locator('.card,details,main').last().getByText(l, { exact: true }).locator('..').locator('input').first();
  const flashes = (p) => p.evaluate(() => { window.said = []; const f = window.flash; window.flash = flash = (m) => { window.said.push(m); return f(m); }; });
  const openSet = async (p) => { const d = p.locator('details').filter({ has: p.locator('#saleRule') }); if (!(await d.evaluate((x) => x.open))) await d.locator('summary').first().click(); return d; };
  const save = async (p, fill, pin) => { const d = await openSet(p); await fill(d); if (pin) await d.locator('#setPin').fill(pin); const n = await p.evaluate(() => window.said.length); await d.getByRole('button', { name: 'Save settings' }).click(); await until(p, (k) => window.said.length > k, n); return p.evaluate(() => window.said[window.said.length - 1]); };
  const rate = (v) => (d) => d.locator('input[type=number]').first().fill(v);
  try {
    const O = await tab('office'), C = await tab('reg'), lone = await tab('reg'); await flashes(O);
    let d = await openSet(O); eq('before it is connected the Office says a change stays on this computer', /not connected to your hub/.test(await text(O, '#setNote')), true);
    eq('it connects', [await join(O, srv, 'office'), await join(C, srv, 'counter')], [true, true]);
    /* nobody has a PIN yet: the team comes on right here */
    d = await openSet(O); eq('with no PINs yet it asks for them here, and offers no PIN box', [/set a PIN here first/.test(await text(O, '#setNote')), await d.locator('#setPin').count()], [true, 0]);
    await d.locator('[data-pin="e1"]').fill('1234'); await d.locator('[data-pin="e2"]').fill('5678'); await d.getByRole('button', { name: 'Add my team' }).click(); await until(O, () => factsStaff().length === 2 && !FACTS.busy); await O.evaluate(() => render());
    d = await openSet(O); eq('then only the owner is offered, not the clerk', await d.locator('#setBy option').allInnerTexts(), ['Alex']);
    const before = await ring(C), older = await ring(C, true); eq('the counter charges 8%', await total(C, before), 10.8);
    eq('a wrong PIN changes nothing', [/did not accept Alex's PIN/.test(await save(O, rate('10'), '0000')), await O.evaluate(() => FLOW.endpoints.tax.rate), srv.hub.facts().filter((e) => e.type === 'settings.set').length], [true, 0.08, 0]);
    eq('what was typed is still there', await d.locator('input[type=number]').first().inputValue(), '10');
    const t0 = Date.now(); eq('the right PIN saves for the whole shop', await save(O, rate('10'), '1234'), 'Settings saved for the whole shop');
    eq('the counter has the new rate', await until(C, () => FLOW.endpoints.tax.rate === 0.1), true); console.log('    (after ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
    eq('a new order there is charged 10%, the ones already open keep 8%, even one from before orders kept their own rate', [await total(C, await ring(C)), await total(C, before), await total(C, older)], [11, 10.8, 10.8]);
    eq('its activity log says who changed it', await C.evaluate(() => (loadDB().activity || []).some((a) => /settings from office, by Alex/.test(a.detail))), true);
    eq('negative control: a computer that is not connected still charges 8%', await total(lone, await ring(lone)), 10.8);
    /* the rest of the settings, and nothing that was not touched */
    const n1 = srv.hub.facts().filter((e) => e.type === 'settings.set').length; await save(O, (x) => x.locator('input[type=text]').first().fill('New <b>Name</b>'), '1234');
    eq('only what changed is sent', Object.keys(srv.hub.facts().filter((e) => e.type === 'settings.set')[n1].payload.set), ['bizName']);
    eq('the name reaches the counter, as plain text', [await until(C, () => FLOW.branding.name === 'New <b>Name</b>'), await text(C, '#bizName')], [true, 'New <b>Name</b>']);
    eq('saving with nothing changed sends nothing', [await save(O, async () => {}, '1234'), srv.hub.facts().filter((e) => e.type === 'settings.set').length], ['Nothing was changed', n1 + 1]);
    /* a day that is over keeps its report when the rule for when a sale counts is changed */
    await C.evaluate(() => { DB = loadDB(); const t = Date.now() - 3 * 86400000, r = { id: 'old', number: 900, ts: t, status: 'READY', tenders: [{ type: 'cash', amount: 10.8, ts: t, part: { net: 1000, tax: 80, tip: 0, up: 0, gift: 0 }, f: 1 }], taxRate: 0.08, taxInc: false, lines: [{ id: 'z', name: 'Coat', price: 10, qty: 1, category: 'coats', path: ['bench'], stage: 1 }] }; DB.records.push(r); saveDB(DB); window.oldDay = dayOf(t); });
    const past = await C.evaluate(() => daySales(oldDay).net), rule = await save(O, (x) => x.locator('#saleRule').selectOption('cash'), '1234');
    eq('when a sale counts reaches the counter, and a day that is over keeps its report', [rule, await until(C, () => saleRule(Date.now()) === 'cash'), await C.evaluate(() => saleRule(Date.now() - 3 * 86400000)), await C.evaluate(() => daySales(oldDay).net) === past], ['Settings saved for the whole shop', true, 'completed', true]);
    /* a big logo is made small enough to send */
    const big = await O.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 380; const g = c.getContext('2d'), im = g.createImageData(380, 380); for (let i = 0; i < im.data.length; i++) im.data[i] = i % 4 === 3 ? 255 : Math.random() * 256; g.putImageData(im, 0, 0); return c.toDataURL('image/png').split(',')[1]; });
    await save(O, (x) => x.locator('input[type=file]').setInputFiles({ name: 'l.png', mimeType: 'image/png', buffer: Buffer.from(big, 'base64') }).then(() => O.waitForTimeout(300)), '1234');
    eq('a big logo is made small enough and reaches the counter', [big.length > 200000, await until(C, () => { const l = FLOW.branding.logo; return !!l && l.length > 1000 && l.length <= 200000; })], [true, true]);
    /* a computer that starts without the internet, and one that joins later */
    await C.context().route(srv.url + '/**', (r) => r.abort()); C.cut = true; await C.reload(); eq('started without the internet, the counter still charges 10%', await total(C, await ring(C)), 11); await C.context().unroute(srv.url + '/**');
    const L = await tab('reg'); await join(L, srv, 'late'); eq('a computer that joins later gets them all', [await until(L, () => FLOW.endpoints.tax.rate === 0.1 && !!FLOW.branding.logo), await L.evaluate(() => [FLOW.branding.name, saleRule(Date.now())])], [true, ['New <b>Name</b>', 'cash']]);
    /* two computers with the settings open: what someone is typing is not wiped */
    const P = await tab('office'); await flashes(P); await join(P, srv, 'back-office'); await until(P, () => FLOW.endpoints.tax.rate === 0.1); const pd = await openSet(P); await pd.locator('input[type=text]').first().fill('Half typ'); await pd.locator('input[type=text]').first().focus();
    await save(O, rate('9'), '1234'); eq('a form someone is typing in is left alone', [await until(P, () => FLOW.endpoints.tax.rate === 0.09), await pd.locator('input[type=text]').first().inputValue()], [true, 'Half typ']);
    await save(P, (x) => x.locator('input[type=text]').first().fill('Third'), '1234'); eq('and saving it does not put the old rate back', [await until(O, () => FLOW.branding.name === 'Third'), await O.evaluate(() => FLOW.endpoints.tax.rate), await P.evaluate(() => FLOW.endpoints.tax.rate)], [true, 0.09, 0.09]);
    /* cut off after the PIN was checked, and the page closed before the change went */
    O.cut = true; await O.context().route(srv.url + '/v2/receive', (r) => r.abort()); eq('cut off half way, it says the others do not have it yet', /goes to the other computers when the hub answers/.test(await save(O, rate('7'), '1234')), true);
    await O.reload(); await O.context().unroute(srv.url + '/v2/receive'); await until(O, () => FACTS.ready); await O.waitForTimeout(6000); await O.evaluate(() => render()); await flashes(O); await openSet(O);
    eq('after a reload the Office says so, and the counter does not have it', [/has not reached your other computers yet/.test(await text(O, '#setNote')), await C.evaluate(() => FLOW.endpoints.tax.rate)], [true, 0.09]);
    eq('the next PIN sends it', [await save(O, async () => {}, '1234'), await until(C, () => FLOW.endpoints.tax.rate === 0.07)], ['Settings saved for the whole shop', true]);
    await O.context().route(srv.url + '/**', (r) => r.abort()); eq('with no internet nothing is changed, and it says so', [/cannot be reached\. Nothing was changed/.test(await save(O, rate('5'), '1234')), await O.evaluate(() => FLOW.endpoints.tax.rate)], [true, 0.07]);
    /* an older hub */
    const X = await tab('office', Object.assign({}, FLOW, { staff: [] })); await flashes(X); await join(X, old, 'x'); d = await openSet(X); await d.locator('[data-pin="owner"]').fill('4321'); await d.getByRole('button', { name: 'Add my team' }).click(); await until(X, () => factsStaff().length === 1 && !FACTS.busy); await X.evaluate(() => render());
    eq('a shop that listed no team can still set an owner\'s PIN; an older hub is told apart and nothing changes', [/older version/.test(await save(X, rate('5'), '4321')), await X.evaluate(() => FLOW.endpoints.tax.rate)], [true, 0.08]);
    eq('no errors on any page', errors, []);
  } finally { await b.close(); await srv.close(); await old.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(bad ? '\n' + bad + ' SHARED-SETTINGS CHECK(S) FAILED' : '\nALL SHARED-SETTINGS CHECKS PASSED'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
