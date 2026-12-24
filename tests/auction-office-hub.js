/* @proof @auction @office @crm @sync — ONE MERCHANT BOOK ON EVERY OFFICE COMPUTER: crm.html, pipeline.html and reconcile.html over
   packs/shared/office.js and a REAL office hub (node facts/server.js --office, its own process, serving the screens itself).
   Two separate browser profiles are two computers. Proves what the module's Node proofs cannot — the screens:
     a wrong key or a shop hub changes nothing here; connecting never touches this browser's own book; its real merchants (never the
     demo ones) go up once, with their dates; a change on one computer reaches the other without wiping a half-typed note; the pipeline
     and the reconciliation follow, also side by side with the CRM; with the hub DOWN a change is kept, said to be waiting, and lands
     when it is back; a revoked computer is told; disconnecting gives this browser its own book back.
   Guards: a merchant nobody added appears nowhere; before connecting, the second computer sees none of it. 0 console errors
   (except the browser's own "connection refused" lines while the hub is deliberately down).
   node tests/auction-office-hub.js */
'use strict';
const { chromium } = require('playwright-core');
const { spawn } = require('child_process');
const net = require('net'), fs = require('fs'), path = require('path'), os = require('os');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const ROOT = path.resolve(__dirname, '..'), ADMIN = 'test-operator-key-office-hub-0001';

let ok = true;
/* @proof — one check, said */
function assert(name, cond, got) { console.log((cond ? '\u2713 ' : '\u2717 ') + name + (cond || got === undefined ? '' : '  got: ' + JSON.stringify(got))); if (!cond) ok = false; }
/* @proof — a free port on this machine */
function freePort() { return new Promise((res) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); }); }
/* @proof @hub — a hub as its own process; resolves once it says it is listening */
function startHub(db, port, args) {
  return new Promise((res, rej) => {
    const ch = spawn(process.execPath, [path.join(ROOT, 'facts', 'server.js'), '--db', db, '--port', String(port)].concat(args || []), { env: Object.assign({}, process.env, { CUSTOMPOS_ADMIN_KEY: ADMIN }), stdio: ['ignore', 'pipe', 'pipe'] });
    let out = ''; const see = (d) => { out += d; if (/facts hub on /.test(out)) res(ch); }; ch.stdout.on('data', see); ch.stderr.on('data', see);
    ch.on('exit', () => rej(new Error('the hub stopped: ' + out)));
  });
}
/* @proof @hub — stop a hub and wait until it is gone (its database is free again) */
function stopHub(ch) { return new Promise((res) => { ch.on('exit', res); ch.kill(); }); }

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-office-')), port = await freePort(), port2 = await freePort();
  const hubUrl = 'http://127.0.0.1:' + port, page = (n) => hubUrl + '/packs/auction/' + n + '.html';
  const errors = []; let down = false, hub = null, shop = null, b = null;
  const admin = (p, body) => fetch(hubUrl + '/v2/admin/' + p, { method: 'POST', headers: { 'content-type': 'application/json', 'x-custompos-admin': ADMIN }, body: JSON.stringify(body) }).then((r) => r.json());
  try {
    hub = await startHub(path.join(dir, 'office.db'), port, ['--office']); shop = await startHub(path.join(dir, 'shop.db'), port2);
    const keyA = (await admin('enroll', { station: 'front-office' })).token, keyB = (await admin('enroll', { station: 'back-office' })).token;
    b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
    const newPage = async (ctx, name) => { const p = await ctx.newPage(); p.on('console', (m) => { if (m.type() === 'error' && !(down && /ERR_CONNECTION|Failed to load resource/.test(m.text()))) errors.push(name + ': ' + m.text()); }); p.on('pageerror', (e) => errors.push(name + ' pageerror: ' + e.message)); return p; };
    const ctxA = await b.newContext(), ctxB = await b.newContext(), A = await newPage(ctxA, 'A'), B = await newPage(ctxB, 'B');
    const names = (p) => p.evaluate(() => window.__crm.book().map((r) => r.business.name).sort());
    const until = (p, fn, arg) => p.waitForFunction(fn, arg, { timeout: 15000 }).then(() => true, () => false);
    const connect = async (p, url, name, key) => { await p.fill('#hubUrl', url); await p.fill('#hubName', name); await p.fill('#hubKey', key); await p.click('#hubConnect'); await until(p, () => !document.getElementById('hubConnect').disabled); return p.textContent('#shareMsg'); };

    // ---------- before connecting: each browser has its own book ----------
    await A.goto(hubUrl + '/'); await A.waitForFunction(() => window.__crm && window.__crm.book().length === 5);
    assert('the hub\'s address opens the CRM with its own address filled in', (await A.inputValue('#hubUrl')) === hubUrl);
    const mine = await A.evaluate(() => { const id = window.__crm.add('Northgate Auctions', 'auction', '50000', 'fair', 'northgate.test'); window.__crm.setStage(id, 'boarded'); window.__crm.addNote(id, 'met at the fair'); return id; });
    await A.evaluate(() => { const k = window.HubBook.KEY, l = JSON.parse(localStorage.getItem(k)); l.forEach((r) => { if (!r.demo) { r.created = '2026-03-01T10:00:00.000Z'; r.activity.forEach((a) => { a.at = '2026-03-01T10:00:00.000Z'; }); } }); localStorage.setItem(k, JSON.stringify(l)); });
    const own = await A.evaluate(() => localStorage.getItem(window.HubBook.KEY));
    assert('a typed website is kept', (await A.evaluate(() => { const r = window.__crm.book().filter((x) => x.business.name === 'Northgate Auctions')[0]; return r.business.siteUrl; })) === 'https://northgate.test');

    // ---------- a mistake while connecting changes nothing ----------
    const said1 = await connect(A, hubUrl, 'front-office', 'wrong-key');
    assert('a wrong key is refused in words', /refused this computer/.test(said1), said1);
    const said2 = await connect(A, 'http://127.0.0.1:' + port2, 'front-office', keyA);
    assert('a shop hub is not accepted for the merchant book', /not an office hub/.test(said2), said2);
    assert('and this browser still shows its own six merchants', (await names(A)).length === 6);

    // ---------- connect: the shared book is empty, not a demo; own merchants go up on request ----------
    const said3 = await connect(A, hubUrl, 'front-office', keyA);
    assert('the right key connects', said3 === '' && /Connected to .* as front-office/.test(await A.textContent('#shareState')), said3);
    assert('the shared book starts empty: no demo merchant is put on the hub', (await names(A)).length === 0, await names(A));
    assert('this browser\'s own book is untouched', (await A.evaluate(() => localStorage.getItem(window.HubBook.KEY))) === own);
    assert('it offers the one real merchant kept here, not the five demo ones', /Send 1 merchant /.test(await A.textContent('#sendLocal')), await A.textContent('#sendLocal'));
    await A.click('#sendLocal');
    assert('it is sent', await until(A, () => /Sent 1 merchant/.test(document.getElementById('shareMsg').textContent)));
    assert('and not offered twice', !(await A.isVisible('#sendLocal')));

    // ---------- the second computer ----------
    await B.goto(page('crm')); await B.waitForFunction(() => window.__crm && window.__crm.book().length === 5);
    assert('guard: before connecting, the back office sees nothing of the shared book', (await names(B)).indexOf('Northgate Auctions') < 0);
    await connect(B, hubUrl, 'back-office', keyB);
    assert('once connected it sees the merchant', await until(B, () => window.__crm.book().length === 1 && window.__crm.book()[0].business.name === 'Northgate Auctions'));
    const seen = await B.evaluate(() => window.__crm.book()[0]);
    assert('the same one, at its stage, with its note and its real dates', seen.id === mine && seen.status === 'boarded' && seen.created.slice(0, 10) === '2026-03-01' && seen.activity.some((x) => x.detail === 'met at the fair' && x.at.slice(0, 10) === '2026-03-01'), seen);

    // ---------- a change on one reaches the other, and a half-typed note survives it ----------
    await B.fill('.noteIn', 'half a thou');
    await A.fill('#nm', 'Harbor Estate'); await A.fill('#vol', '$12,000'); await A.click('#add');
    assert('a merchant added at the front office appears at the back office by itself', await until(B, () => window.__crm.book().some((r) => r.business.name === 'Harbor Estate' && r.volume.monthlyCardVolumeCents === 1200000)));
    assert('a website left blank stays blank, never invented', (await B.evaluate(() => window.__crm.book().filter((r) => r.business.name === 'Harbor Estate')[0].business.siteUrl)) === '');
    assert('the note being typed there is still there, still focused', (await B.evaluate((i) => { const e = document.querySelector('.merchant[data-id="' + i + '"] .noteIn'); return e.value === 'half a thou' && document.activeElement === e; }, mine)));
    await A.selectOption('.merchant[data-id="' + mine + '"] .stageSel', 'live');
    await B.fill('.merchant[data-id="' + mine + '"] .noteIn', 'contract signed'); await B.click('.merchant[data-id="' + mine + '"] .noteBtn');
    const both = (i) => { const r = window.__crm.book().filter((x) => x.id === i)[0]; return r.status === 'live' && r.activity.some((x) => x.detail === 'contract signed' && x.by === 'back-office'); };
    assert('a move at one and a note at the other, made together, are both kept on both', (await until(A, both, mine)) && (await until(B, both, mine)));

    // ---------- the two reading screens ----------
    const P = await newPage(ctxB, 'B pipeline'); await P.goto(page('pipeline'));
    assert('the pipeline shows the shared book with nothing to set up', await until(P, () => window.__pipeline && window.__pipeline.live && window.__pipeline.count === 2 && window.__pipeline.summary.wonMonthlyCents === 5000000));
    await A.evaluate(() => window.__crm.add('Mill Creek Sales', 'estate', '1000'));
    assert('and follows a change made on the other computer', await until(P, () => window.__pipeline.count === 3));
    await P.goto(page('reconcile')); await P.waitForFunction(() => window.__reconcile && window.__reconcile.live);
    await P.fill('#stmt', 'merchant,periodStart,periodEnd,settled\nNorthgate Auctions,2026-11-01,2026-12-01,100.00'); await P.fill('#asOf', '2026-12-15'); await P.click('#run');
    assert('the reconciliation verifies the shared merchant, by its real website', (await P.evaluate(() => window.__reconcile.verifiedSites().verifiedHosts)).join() === 'northgate.test');
    await A.evaluate(() => window.__crm.add('Late Entry', 'other', '1'));
    assert('a merchant added meanwhile arrives there and the statement stays put', (await until(P, () => window.__reconcile.LEADS.length === 4)) && /Northgate/.test(await P.inputValue('#stmt')));
    const again = await B.evaluate(() => window.__crm.book().length); await P.close(); await B.bringToFront();
    assert('the CRM beside it still takes a change afterwards', again >= 3 && await until(B, (i) => { try { window.__crm.addNote(i, 'after the pipeline'); return true; } catch (e) { return false; } }, mine));

    // ---------- two CRM windows on ONE computer: one holds the book, the other follows, and hiding the first hands it over ----------
    const A2 = await newPage(ctxA, 'A second window'); await A2.goto(page('crm'));
    assert('a second CRM window on one computer follows, and says why it cannot change anything', await until(A2, () => /another window/.test(document.getElementById('demobar').textContent) && window.__crm.book().length === 4));
    const tryNote = (i) => { try { window.__crm.addNote(i, 'from the second window'); return ''; } catch (e) { return e.message; } };
    assert('its change is refused in words, not lost quietly', /another window/.test(await A2.evaluate(tryNote, mine)));
    const show = (p, v) => p.evaluate((x) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => x }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    await show(A, 'hidden');
    assert('with the first window hidden the second takes over and can write', (await until(A2, () => /up to date/.test(document.getElementById('demobar').textContent))) && (await A2.evaluate(tryNote, mine)) === '');
    await A2.close(); await show(A, 'visible');
    assert('and the first, shown again, has that note', await until(A, (i) => /up to date/.test(document.getElementById('demobar').textContent) && window.__crm.book().filter((x) => x.id === i)[0].activity.some((x) => x.detail === 'from the second window'), mine));

    // ---------- the hub goes down, and comes back ----------
    down = true; await stopHub(hub); hub = null;
    await A.selectOption('.merchant[data-id="' + mine + '"] .stageSel', 'declined');
    assert('hub down: the change shows here at once and is said to be waiting', await until(A, () => /waiting to send/.test(document.getElementById('demobar').textContent) && /cannot be reached/.test(document.getElementById('demobar').textContent)), await A.textContent('#demobar'));
    assert('the other computer does not have it (the outage is real)', (await B.evaluate((i) => window.__crm.book().filter((x) => x.id === i)[0].status, mine)) === 'live');
    hub = await startHub(path.join(dir, 'office.db'), port, ['--office']);
    assert('hub back: the change lands on the other computer by itself', await until(B, (i) => window.__crm.book().filter((x) => x.id === i)[0].status === 'declined', mine));
    assert('and nothing is waiting any more', await until(A, () => /up to date/.test(document.getElementById('demobar').textContent)));
    await A.waitForTimeout(300); down = false;

    // ---------- a reload, a revoke, a goodbye ----------
    await A.reload(); assert('after a reload it reconnects with no key typed', await until(A, () => /up to date/.test(document.getElementById('demobar').textContent) && window.__crm.book().length === 4));
    await admin('revoke', { station: 'back-office' });
    assert('a revoked computer is told, and gets nothing new', await until(B, () => /revoked|not enrolled|replaced|access/i.test(document.getElementById('demobar').textContent) && !/up to date/.test(document.getElementById('demobar').textContent)), await B.textContent('#demobar'));
    if (process.env.SHOT) { await A.setViewportSize({ width: 1000, height: 900 }); await A.screenshot({ path: process.env.SHOT + '-a.png', fullPage: true }); await B.screenshot({ path: process.env.SHOT + '-b.png' }); }
    await A.click('#hubDisconnect');
    assert('disconnecting gives this browser its own six merchants back', await until(A, () => window.__crm.book().length === 6) && (await A.evaluate(() => localStorage.getItem(window.HubBook.KEY))) === own);
    assert('guard: a merchant nobody added is nowhere', (await names(A)).concat(await names(B)).indexOf('Nobody Sales') < 0);

    console.log('\nconsole errors:', errors.length ? errors : 'NONE');
    assert('0 console errors', errors.length === 0);
  } catch (e) { console.error('FATAL', e); ok = false; }
  finally {
    if (b) await b.close(); for (const h of [hub, shop]) if (h) await stopHub(h);
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log(ok ? '\nALL PASS' : '\nFAILED');
  process.exit(ok ? 0 : 1);
})();
