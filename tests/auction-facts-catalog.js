/* @proof @auction @facts — the auction catalog page (packs/auction/catalog.html) in FACTS MODE (v2): two independent workstations,
   each enrolled with its own key, share one live catalog through the facts hub (facts/server.js --with-blob). Proves the wiring the
   module's node proofs cannot: that the PAGE records edits as facts and reads the catalog back from the fold.

   Proves: a lot entered on A appears on B (with its price carried as whole cents and shown back in dollars — the edge conversion); an
   edit on A reaches B; two workstations that reuse one lot NUMBER for different lots keep BOTH and the page shows the clash (identity is
   the lot's own id, not its number — the shop's §6 point); a withdrawal on A removes that lot on B while the other same-numbered lot
   stays. 0 console errors. Guard (a test that cannot fail is not evidence): a lot nobody entered never appears.

   The page is served over http by a tiny static server; the facts hub is a separate origin (CORS is open, and the page loads the engine
   from the hub's own /facts.bundle.js). node tests/auction-facts-catalog.js */
'use strict';
const { chromium } = require('playwright-core');
const { spawn } = require('child_process');
const net = require('net');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const ROOT = path.resolve(__dirname, '..');
const ADMIN = 'test-operator-key-facts-catalog-0001';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };

let ok = true;
function assert(name, cond){ console.log((cond ? '\u2713 ' : '\u2717 ') + name); if (!cond) ok = false; }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
function freePort(){ return new Promise(res => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); }); }
function health(port){ return new Promise(res => { const req = http.get({ host:'127.0.0.1', port, path:'/api/health' }, r => { r.resume(); res(r.statusCode === 200); }); req.on('error', () => res(false)); req.setTimeout(500, () => { req.destroy(); res(false); }); }); }
async function waitHealthy(port){ for (let i = 0; i < 100; i++){ if (await health(port)) return true; await sleep(100); } return false; }
function enroll(port, station){ return new Promise((res, rej) => {
  const body = JSON.stringify({ station });
  const req = http.request({ host:'127.0.0.1', port, path:'/v2/admin/enroll', method:'POST', headers:{ 'content-type':'application/json', 'x-custompos-admin':ADMIN, 'content-length':Buffer.byteLength(body) } }, r => { let d=''; r.on('data', c=>d+=c); r.on('end', () => { try{ res(JSON.parse(d).token); }catch(e){ rej(e); } }); });
  req.on('error', rej); req.end(body);
}); }

(async () => {
  const errors = [];
  const hubPort = await freePort();
  const webPort = await freePort();
  const dbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ozark-facts-cat-'));   // OUTSIDE the served repo, as --with-blob requires
  const startHub = () => spawn(process.execPath, [path.join(ROOT, 'facts', 'server.js'), '--db', path.join(dbDir, 'facts.db'), '--port', String(hubPort), '--host', '127.0.0.1', '--with-blob'],
    { cwd: ROOT, env: Object.assign({}, process.env, { CUSTOMPOS_ADMIN_KEY: ADMIN }), stdio: 'ignore' });
  let hub = startHub(), down = false;
  // a tiny static server for the page itself (http origin → reliable IndexedDB; its fetches to the hub are cross-origin, which the hub allows)
  const web = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    if (rel === 'favicon.ico') { res.statusCode = 204; return res.end(); }   // the browser auto-requests this; don't let it 404
    const f = path.join(ROOT, rel);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.statusCode = 404; return res.end('no'); }
    res.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => web.listen(webPort, '127.0.0.1', r));
  const cleanup = () => { try{ hub.kill('SIGKILL'); }catch(e){} try{ web.close(); }catch(e){} try{ fs.rmSync(dbDir, { recursive:true, force:true }); }catch(e){} };

  try {
    if (!await waitHealthy(hubPort)) { console.log('\u2717 facts hub did not come up'); cleanup(); process.exit(1); }
    const hubUrl = `http://127.0.0.1:${hubPort}`;
    const pageUrl = `http://127.0.0.1:${webPort}/packs/auction/catalog.html`;
    const tA = await enroll(hubPort, 'counter'), tB = await enroll(hubPort, 'backroom');

    const b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
    const ctxA = await b.newContext(), ctxB = await b.newContext();
    const A = await ctxA.newPage(), B = await ctxB.newPage();
    const expected = m => down && /ERR_CONNECTION|Failed to load resource/.test(m.text());   // the browser's own lines while the hub is deliberately down
    A.on('console', m => { if (m.type()==='error' && !expected(m)) errors.push('A: '+m.text()); });
    B.on('console', m => { if (m.type()==='error' && !expected(m)) errors.push('B: '+m.text()); });
    A.on('pageerror', e => errors.push('A pageerror: '+e.message));
    B.on('pageerror', e => errors.push('B pageerror: '+e.message));

    const connect = async (P, station, token) => {
      await P.goto(pageUrl); await P.waitForFunction(() => !!window.__catalog && !!window.HubHiBid);
      await P.fill('#hubUrl', hubUrl); await P.fill('#stationName', station); await P.fill('#stationToken', token);
      await P.click('#connectBtn');
      await P.waitForFunction(() => window.__catalog.factsOn() === true, null, { timeout: 15000 });
    };
    await connect(A, 'counter', tA);
    await connect(B, 'backroom', tB);
    assert('both workstations are live on the facts hub', (await A.evaluate(() => window.__catalog.factsOn())) && (await B.evaluate(() => window.__catalog.factsOn())));

    // A enters a lot priced in dollars; it is carried as whole cents and must read back in dollars on B
    const idA = await A.evaluate(() => window.__catalog.addLot({ lotNo:'701', title:'Walnut sideboard', startBid:50 }).id);
    await A.evaluate(() => window.__catalog.pullNow()); await sleep(300);
    await B.evaluate(() => window.__catalog.pullNow()); await sleep(300);
    const onB = await B.evaluate((id) => window.__catalog.lots().filter(l => l.id===id)[0] || null, idA);
    assert('a lot entered on A appears on B', !!onB && onB.lotNo==='701' && onB.title==='Walnut sideboard');
    assert('its price round-trips dollars \u2192 whole cents \u2192 dollars ($50, not $5000 or $0.50)', onB && onB.startBid === 50);
    const guard = await B.evaluate(() => window.__catalog.lots().some(l => l.lotNo==='999'));
    assert('guard: a lot nobody entered (999) never appears on B', guard === false);

    // an edit on A reaches B
    await A.evaluate((id) => window.__catalog.setField(id, 'reserve', 120), idA);
    await sleep(700);   // the page debounces field edits ~500ms, then records + pulls
    await B.evaluate(() => window.__catalog.pullNow()); await sleep(300);
    const resB = await B.evaluate((id) => (window.__catalog.lots().filter(l => l.id===id)[0]||{}).reserve, idA);
    assert('an edit on A (reserve $120) reaches B', resB === 120);

    // two workstations reuse one NUMBER for different lots: both kept, the clash shown (identity is the lot id, not the number)
    const idB = await B.evaluate(() => window.__catalog.addLot({ lotNo:'701', title:'Pedal tractor', startBid:40 }).id);
    await B.evaluate(() => window.__catalog.pullNow()); await sleep(300);
    await A.evaluate(() => window.__catalog.pullNow()); await sleep(300);
    const twoOnA = await A.evaluate(() => window.__catalog.lots().filter(l => l.lotNo==='701').length);
    assert('both lots numbered 701 are kept on A \u2014 not merged into one', twoOnA === 2);
    assert('the page shows the duplicate-number clash', /701/.test(await A.evaluate(() => window.__catalog.clash())));
    assert('neither 701 is corrupted (the sideboard is still the sideboard)', !!(await A.evaluate((id) => window.__catalog.lots().filter(l => l.id===id)[0], idA)));

    // a withdrawal on A removes that lot on B; the other 701 stays
    await A.evaluate((id) => window.__catalog.withdraw(id), idA);
    await sleep(300);
    await B.evaluate(() => window.__catalog.pullNow()); await sleep(300);
    const stillSideboard = await B.evaluate((id) => window.__catalog.lots().some(l => l.id===id), idA);
    const stillTractor = await B.evaluate((id) => window.__catalog.lots().some(l => l.id===id), idB);
    assert('the withdrawn lot is gone on B', stillSideboard === false);
    assert('the other 701 (a different lot) is untouched on B', stillTractor === true);

    // the hub goes down: a lot entered meanwhile is said to be unsynced, and lands by itself when the hub is back (no further edit needed)
    down = true; await new Promise(r => { hub.on('exit', r); hub.kill('SIGKILL'); });
    const idD = await A.evaluate(() => window.__catalog.addLot({ lotNo:'880', title:'Entered during the outage' }).id);
    const until = (P, fn, arg) => P.waitForFunction(fn, arg, { timeout: 12000 }).then(() => true, () => false);
    assert('hub down: the page says the hub cannot be reached', await until(A, () => /unreachable/.test(document.getElementById('syncLabel').textContent)));
    hub = startHub(); await waitHealthy(hubPort);
    assert('hub back: the lot entered during the outage reaches B with no further edit', await until(B, (id) => window.__catalog.lots().some(l => l.id===id), idD));
    assert('and the page says it is synced again', await until(A, () => !/unreachable/.test(document.getElementById('syncLabel').textContent)));

    await b.close();
    console.log('\nconsole errors:', errors.length ? errors : 'NONE');
    assert('0 console errors across both workstations', errors.length === 0);
  } catch (e) {
    console.error('FATAL', e); ok = false;
  } finally {
    cleanup();
  }
  console.log(ok ? '\nALL PASS' : '\nFAILED');
  process.exit(ok ? 0 : 1);
})();
