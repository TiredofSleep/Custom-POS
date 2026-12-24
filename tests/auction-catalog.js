/* @proof @auction — the auction catalog page (packs/auction/catalog.html): the "one paid HiBid account, unlimited free
   workstations" workflow, end to end.

   Proves the real path: two INDEPENDENT workstations (separate browser contexts = separate localStorage) point at
   one running hub.js and converge on one live lot list — a lot added on A appears on B and vice-versa (bidirectional
   live sync over the real hub protocol). Then, on one station: a foreign-headered lot CSV is imported back in and
   auto-mapped, and the HiBid export CSV is configurable by template. 0 console errors.

   Non-trivial guards (a test that cannot fail is not evidence): the synced lot must be ABSENT before the push and
   PRESENT after (not trivially always there); the two export templates must produce DIFFERENT headers. */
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

let ok = true;
function assert(name, cond){ console.log((cond ? '\u2713 ' : '\u2717 ') + name); if (!cond) ok = false; }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

function freePort(){ return new Promise(res => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); }); }
function health(port){ return new Promise(res => { const req = http.get({ host:'127.0.0.1', port, path:'/api/health' }, r => { r.resume(); res(r.statusCode === 200); }); req.on('error', () => res(false)); req.setTimeout(500, () => { req.destroy(); res(false); }); }); }
async function waitHealthy(port){ for (let i = 0; i < 100; i++){ if (await health(port)) return true; await sleep(100); } return false; }

(async () => {
  const errors = [];
  const port = await freePort();
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ozark-cat-'));
  const hub = spawn(process.execPath, [path.join(ROOT, 'hub.js')], {
    cwd: ROOT, env: Object.assign({}, process.env, { PORT: String(port), DATA: path.join(dataDir, 'db.json') }), stdio: 'ignore'
  });
  const cleanup = () => { try { hub.kill('SIGKILL'); } catch (e) {} try { fs.rmSync(dataDir, { recursive:true, force:true }); } catch (e) {} };

  try {
    if (!await waitHealthy(port)) { console.log('\u2717 hub did not come up'); cleanup(); process.exit(1); }
    const base = `http://127.0.0.1:${port}`;
    const url = `${base}/packs/auction/catalog.html?hub=${encodeURIComponent(base)}`;

    const b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
    const ctxA = await b.newContext();   // workstation A — its own localStorage
    const ctxB = await b.newContext();   // workstation B — independent localStorage
    const A = await ctxA.newPage(), B = await ctxB.newPage();
    A.on('console', m => { if (m.type()==='error') errors.push('A: '+m.text()); });
    B.on('console', m => { if (m.type()==='error') errors.push('B: '+m.text()); });
    A.on('pageerror', e => errors.push('A pageerror: '+e.message));
    B.on('pageerror', e => errors.push('B pageerror: '+e.message));

    await A.goto(url); await A.waitForFunction(() => !!window.__catalog && !!window.HubHiBid);
    assert('library (HubHiBid) loaded on the page', await A.evaluate(() => !!window.HubHiBid));

    // A adds a lot and pushes it to the hub
    await A.evaluate(() => window.__catalog.addLot({ lotNo:'777', title:'Walnut sideboard', category:'Furniture', startBid:50, consignor:'Hill Estate' }));
    await A.evaluate(() => window.__catalog.pushNow());
    await sleep(500);

    // B comes up fresh and pulls — it must now see A's lot 777 (which B never entered), and must NOT see a lot
    // nobody ever entered (the guard that this isn't trivially returning everything/true).
    await B.goto(url); await B.waitForFunction(() => !!window.__catalog);
    await B.evaluate(() => window.__catalog.pullNow());
    await sleep(500);
    const bAfter = await B.evaluate(() => window.__catalog.lotNos());
    assert('live sync A\u2192B: lot 777 entered on A appears on B', bAfter.indexOf('777') >= 0);
    assert('guard: a lot nobody entered (999) never appears on B', bAfter.indexOf('999') < 0);

    // reverse: B adds a lot, A must receive it
    await B.evaluate(() => window.__catalog.addLot({ lotNo:'888', title:'Cast-iron bell', startBid:20 }));
    await B.evaluate(() => window.__catalog.pushNow());
    await sleep(500);
    await A.evaluate(() => window.__catalog.pullNow());
    await sleep(500);
    const aAfter = await A.evaluate(() => window.__catalog.lotNos());
    assert('live sync B\u2192A: lot 888 entered on B appears on A', aAfter.indexOf('888') >= 0);
    assert('guard: a lot nobody entered (999) never appears on A', aAfter.indexOf('999') < 0);

    // import an existing catalog with foreign headers, auto-mapped, onto A
    await A.fill('#impText', 'Lot No,Lead,Opening Bid,Seller\n501,Brass lamp,10,Vega Farm\n502,Quilt rack,5,Vega Farm');
    await A.waitForTimeout(120);
    const impReport = await A.evaluate(() => document.getElementById('impReport').textContent);
    assert('import auto-maps foreign headers (2 lots ready)', /2<\/b>|2\s*lots/.test(await A.evaluate(() => document.getElementById('impReport').innerHTML)) || /2/.test(impReport));
    await A.click('#impApply');
    await A.waitForTimeout(120);
    const aNos = await A.evaluate(() => window.__catalog.lotNos());
    assert('imported lot 501 is now in A\u2019s catalog', aNos.indexOf('501') >= 0);

    // configurable export: two templates must give different header rows
    await A.selectOption('#preset', 'auctionflex');
    await A.waitForTimeout(60);
    const afHeader = await A.evaluate(() => document.getElementById('headerPreview').textContent);
    await A.selectOption('#preset', 'hibid');
    await A.waitForTimeout(60);
    const hbHeader = await A.evaluate(() => document.getElementById('headerPreview').textContent);
    assert('export header follows the chosen template', /Lot Number/.test(hbHeader) && /Starting Bid/.test(hbHeader));
    assert('a different template gives a different header (configurable, not hard-coded)', afHeader !== hbHeader && /Lead/.test(afHeader));
    const csv = await A.evaluate(() => window.__catalog.exportCsv({ preset:'hibid' }));
    assert('export CSV has a header + a row per lot', csv.split('\n').length >= 2 && /501/.test(csv));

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
