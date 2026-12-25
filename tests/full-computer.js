/* @proof @storage @error @backup — A FAILED SAVE IS LOUD: on a computer with no room left an order stays on the screen under a red bar, money already taken is not forgotten, a warning comes well before, and old orders can be moved to a file */
/* The browser's storage is really filled. Needs CHROMIUM_EXE. */
'use strict';
const { chromium } = require('playwright-core');
const fs = require('fs'), os = require('os'), path = require('path');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', POS = path.resolve(__dirname, '..', 'pos.html');
let bad = 0; const eq = (w, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); console.log((ok ? '  ✓ ' : '  ✗ ') + w + (ok ? '' : ' — got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want))); if (!ok) bad++; };
const FLOW = { flowId: 'full', label: 'Full', topology: 'linear', branding: { name: 'Full', brandColor: '#445566' }, endpoints: { customer: { persist: true }, payment: { tenders: ['cash', 'card', 'account'], closeGate: 'balanceLE0' } },
  staff: [], catalog: [{ id: 'w', name: 'Widget', price: 100, category: 'goods', path: [] }], stations: [{ id: 'reg', type: 'central', label: 'Counter', view: { money: true } }, { id: 'office', type: 'report', label: 'Office', view: { money: true } }] };
(async () => {
  console.log('\n— a failed save is loud —');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-full-')); process.env.DATA = path.join(tmp, 'db.json');
  const hub = require('../hub.js').server; await new Promise((r) => hub.listen(0, '127.0.0.1', r)); const url = 'http://127.0.0.1:' + hub.address().port;
  const b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] }), errors = [];
  const tab = async (at, h) => { const p = await (await b.newContext({ acceptDownloads: true })).newPage(); p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); p.on('pageerror', (e) => errors.push(e.message)); p.on('dialog', (d) => d.accept());
    await p.addInitScript(([f, u]) => { window.CUSTOMPOS_FLOW = f; if (u) window.CUSTOMPOS_HUB = u; addEventListener('DOMContentLoaded', () => { TILL.wait = 0; }); }, [FLOW, h ? url : '']); await p.goto('file://' + POS); await p.evaluate((s) => bindStation(s), at); return p; };
  /* leaves `room` characters free */
  const fill = (p, room, spare) => p.evaluate(([r, s]) => { localStorage.removeItem('fill'); if (!s) dropMirror(); let n = 0, step = 4e6; while (step >= 1) { try { localStorage.setItem('fill', 'x'.repeat(n + step)); n += step; } catch (e) { step = Math.floor(step / 2); } } localStorage.setItem('fill', 'x'.repeat(Math.max(0, n - r))); }, [room, !!spare]), empty = (p) => p.evaluate(() => localStorage.removeItem('fill'));
  const kept = (p) => p.evaluate(() => JSON.parse(localStorage.getItem(dkey()) || '{"records":[]}').records.map((r) => r.status + ':' + (r.tenders || []).reduce((s, t) => s + t.amount, 0))), text = (p) => p.locator('body').innerText();
  const send = async (p) => { if (!await p.evaluate(() => !!(draft && draft.lines.length))) await p.getByRole('button', { name: /Widget/ }).first().click(); await p.getByRole('button', { name: /^Send order/ }).click(); await p.waitForTimeout(100); };
  const old = (p, n, days, size) => p.evaluate(([k, d, z]) => { const db = loadDB(), t = Date.now() - d * 864e5; for (let i = 0; i < k; i++) db.records.push({ id: 'O' + d + '-' + i, number: 1000 + i, ts: t + i, createdAt: '09:00', status: 'CLOSED', note: 'n'.repeat(z || 10), taxRate: 0, lines: [{ id: 'x' + i, catId: 'w', name: 'Widget', price: 10, qty: 1, category: 'goods', path: [], stage: 0 }], tenders: [{ id: 'p' + d + '-' + i, type: 'cash', amount: 10, ts: t + i, part: { net: 1000, tax: 0, tip: 0, up: 0, gift: 0 }, f: 1 }], sold: [{ ts: t + i, net: 1000, tax: 0, f: 1 }] }); DB = db; saveDB(DB); render(); }, [n, days, size || 0]);
  try {
    const A = await tab('reg'); await send(A); eq('with room, an order is saved and nothing is said', [await kept(A), /NOT SAVED/.test(await text(A))], [['READY:0'], false]);
    await fill(A, 60); await send(A); const seen = await text(A);
    eq('no room: the order is still on the screen, and a red bar says it is NOT SAVED', [await A.evaluate(() => draft && draft.lines.length), /NOT SAVED/.test(seen), await A.evaluate(() => DB.records.length), await kept(A)], [1, true, 1, ['READY:0']]);
    await A.getByRole('button', { name: /^Take payment/ }).first().click(); await A.waitForTimeout(150);
    eq('money taken while there is no room is not forgotten by the screen, and the bar says so', [await A.evaluate(() => { freshDB(); render(); const r = DB.records[0]; return r.status + ':' + recordPaid(r); }), /NOT SAVED/.test(await text(A)), await A.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; })], ['PAID:100', true, true]);
    const [copy] = await Promise.all([A.waitForEvent('download'), A.getByRole('button', { name: /^Save a copy/ }).click()]); eq('a copy can be saved to a file from the bar, with the payment in it', JSON.parse(fs.readFileSync(await copy.path(), 'utf8')).data.records.map((r) => r.status), ['PAID']);
    await empty(A); await A.getByRole('button', { name: /^Try again/ }).click(); await A.waitForTimeout(150); eq('with room again everything is saved and the bar is gone', [await kept(A), /NOT SAVED/.test(await text(A)), await A.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; })], [['PAID:100'], false, false]);
    await send(A); eq('and the order that waited goes through', [(await kept(A)).length, await A.evaluate(() => !!(draft && draft.lines.length))], [2, false]);
    /* the second copy of everything gives way before an order does */
    await old(A, 40, 200, 2000); await fill(A, 60, true); await send(A); eq('the spare copy gives way before an order does', [(await kept(A)).length, /NOT SAVED/.test(await text(A))], [43, false]); await empty(A);
    /* well before */
    const W = await tab('reg'); await old(W, 100, 400, 20000); await old(W, 90, 5, 20000); await W.evaluate(() => { spaceUsed(true); saveBar(); }); eq('from 70 to 80 percent full, nothing yet', /percent full/.test(await text(W)), false); await old(W, 30, 6, 20000); await W.evaluate(() => { spaceUsed(true); saveBar(); }); eq('past 80 percent it warns, in plain words', [/8\d percent full/.test(await text(W)), /NOT SAVED/.test(await text(W))], [true, false]);
    await W.evaluate(() => bindStation('office')); const [file] = await Promise.all([W.waitForEvent('download'), W.getByRole('button', { name: /Move old orders/ }).click()]); await W.waitForTimeout(300);
    eq('old finished orders move to a file: all of them in the file, only the recent ones here, and the warning goes', [JSON.parse(fs.readFileSync(await file.path(), 'utf8')).data.records.length, await W.evaluate(() => loadDB().records.length), /percent full/.test(await text(W))], [220, 120, false]);
    const day = await W.evaluate(() => { reportDay = dayOf(Date.now() - 400 * 864e5); render(); return document.getElementById('app').innerText; }); eq('the report of a day from before says its orders were moved, not that nothing was sold', /moved to a file/.test(day), true);
    const X = await tab('office'); await X.evaluate(() => { const l = { id: 'l', catId: 'w', name: 'W', price: 10, qty: 1, path: [], stage: 0 }, t = Date.now() - 400 * 864e5, r = (id, m) => Object.assign({ id, number: id, ts: t, taxRate: 0, status: 'CLOSED', lines: [l], tenders: [{ id: 'p' + id, type: 'cash', amount: 10, ts: t }] }, m); DB = loadDB(); DB.customers = [{ name: 'Dee', phone: '1', balance: 10 }];
      DB.records = [r('done'), r('open', { status: 'READY', tenders: [] }), r('late', { tenders: [{ id: 'q', type: 'cash', amount: 10, ts: Date.now() }] }), r('owed', { customer: { name: 'Dee', phone: '1' }, tenders: [{ id: 'z', type: 'account', amount: 10, ts: t }] }), r('twice', { tenders: [{ id: '1', type: 'cash', amount: 10, ts: t }, { id: '2', type: 'cash', amount: 10, ts: t }] })]; saveDB(DB); });
    eq('what is open, unpaid, paid lately or does not add up stays, however old', await X.evaluate(() => oldOrders(180).map((r) => r.id)), ['done']);
    /* with a hub */
    const C = await tab('reg', true); await send(C); await C.waitForTimeout(300); await fill(C, 60); await send(C); await C.waitForTimeout(500); const db = async () => (await (await fetch(url + '/api/db')).json()).db.records;
    eq('with a hub, an order there is no room for here goes to the hub, and the bar still says this computer is full', [(await db()).length, /NOT SAVED/.test(await text(C)), await C.evaluate(() => !!(draft && draft.lines.length))], [2, true, false]);
    await empty(C); await old(C, 5, 400); await C.waitForTimeout(400); await C.evaluate(() => bindStation('office')); await Promise.all([C.waitForEvent('download'), C.getByRole('button', { name: /Move old orders/ }).click()]); await C.waitForTimeout(200); await C.reload(); await C.waitForTimeout(700);
    eq('orders moved out do not come back from the hub, which keeps them', [await C.evaluate(() => loadDB().records.length), (await db()).length], [2, 7]);
    eq('no errors on any page', errors, []);
  } finally { await b.close(); hub.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(bad ? '\n' + bad + ' FULL-COMPUTER CHECK(S) FAILED' : '\nALL FULL-COMPUTER CHECKS PASSED'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
