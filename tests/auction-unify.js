/* @proof @auction — the three office screens are ONE system over the shared book (book.js).
   crm.html WRITES the merchant book; pipeline.html and reconcile.html READ it. This drives all three on one origin
   (so they share localStorage) and proves a merchant managed in the CRM flows straight into the pipeline roll-up and
   the settlement reconciliation — and that each screen still falls back to its own demo when the book is empty.
   0 console errors. node tests/auction-unify.js */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const ROOT = path.resolve(__dirname, '..', 'packs');

let ok = true;
function assert(name, cond){ console.log((cond ? '\u2713 ' : '\u2717 ') + name); if (!cond) ok = false; }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

(async () => {
  const errors = [];
  const server = http.createServer((req, res) => {
    let f = req.url.split('?')[0]; if (f === '/') f = '/auction/crm.html';
    if (f === '/favicon.ico') { res.statusCode = 204; return res.end(); }
    const fp = path.join(ROOT, decodeURIComponent(f));
    if (!fp.startsWith(ROOT) || !fs.existsSync(fp)) { res.statusCode = 404; return res.end('no'); }
    res.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : 'text/html');
    res.end(fs.readFileSync(fp));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port + '/auction/';
  const b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
  try {
    const ctx = await b.newContext();            // one context -> one origin -> one shared localStorage
    const p = await ctx.newPage();
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('pageerror', e => errors.push('pageerror: ' + e.message));

    // ---------- CRM writes the book ----------
    await p.goto(base + 'crm.html');
    await p.waitForFunction(() => !!window.__crm && !!window.HubBook);
    await p.evaluate(() => { window.__crm.reset(); location.reload(); });
    await p.waitForFunction(() => !!window.__crm && window.__crm.book().length > 0);
    assert('CRM seeds a five-merchant book', (await p.evaluate(() => window.__crm.book().length)) === 5);
    const id = await p.evaluate(() => window.__crm.add('Unify Test Co', 'auction', '90000', 'open-network'));
    await p.evaluate((i) => window.__crm.setStage(i, 'live'), id);
    assert('CRM book now has six merchants (one just added, moved to live)', (await p.evaluate(() => window.__crm.book().length)) === 6);

    // ---------- pipeline READS the same book ----------
    await p.goto(base + 'pipeline.html');
    await p.waitForFunction(() => !!window.__pipeline);
    assert('pipeline runs on the live CRM book, not its demo', (await p.evaluate(() => window.__pipeline.live)) === true);
    assert('pipeline sees all six merchants from the shared book', (await p.evaluate(() => window.__pipeline.count)) === 6);
    assert('pipeline banner shows LIVE, not DEMO', /LIVE/.test(await p.evaluate(() => document.getElementById('demobar').textContent)));

    // ---------- reconcile READS the same book ----------
    await p.goto(base + 'reconcile.html');
    await p.waitForFunction(() => !!window.__reconcile && !!window.HubReconcile);
    assert('reconcile runs on the live CRM book', (await p.evaluate(() => window.__reconcile.live)) === true);
    assert('reconcile sees all six merchants', (await p.evaluate(() => window.__reconcile.LEADS.length)) === 6);
    await p.click('#sample'); await sleep(60);
    const rep = await p.evaluate(() => window.__reconcile.last.report);
    assert('the sample statement verifies the settling merchant from the CRM book', rep.verified === 1);
    const missing = await p.evaluate(() => window.__reconcile.last.report.boardedButUnsettled.map(m => m.merchant));
    assert('the just-added live merchant (no statement line) is flagged as missing residual', missing.indexOf('Unify Test Co') >= 0);

    // ---------- fallback: with the book cleared, each screen shows its own demo again ----------
    await p.evaluate(() => window.localStorage.removeItem(window.HubBook.KEY));
    await p.goto(base + 'pipeline.html');
    await p.waitForFunction(() => !!window.__pipeline);
    assert('with the book cleared, pipeline falls back to its demo', (await p.evaluate(() => window.__pipeline.live)) === false);
    assert('the demo fallback is non-empty (seven demo referrals)', (await p.evaluate(() => window.__pipeline.count)) === 7);
    assert('pipeline banner shows DEMO again', /DEMO/.test(await p.evaluate(() => document.getElementById('demobar').textContent)));

    console.log('\nconsole errors:', errors.length ? errors : 'NONE');
    assert('0 console errors across all three screens', errors.length === 0);
  } catch (e) {
    console.error('FATAL', e); ok = false;
  } finally {
    await b.close(); server.close();
  }
  console.log(ok ? '\nALL PASS' : '\nFAILED');
  process.exit(ok ? 0 : 1);
})();
