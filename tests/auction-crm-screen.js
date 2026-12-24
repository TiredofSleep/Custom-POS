/* @proof @auction — the merchant CRM screen (packs/auction/crm.html) over crm.js + pipeline.js.
   The CRM library math is proven in tests/auction-crm.js (pure Node). This proves the SCREEN: adding a merchant,
   moving them through the funnel with a dated history (same-stage a no-op), writing notes, searching/filtering, that
   the pipeline KPIs are computed live from the same book (the composition), and that the book PERSISTS across a
   reload. 0 console errors. Guard: a merchant nobody added never appears.
   node tests/auction-crm-screen.js */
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
    res.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : 'text/html');
    res.end(fs.readFileSync(fp));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
  try {
    const ctx = await b.newContext();
    const p = await ctx.newPage();
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('pageerror', e => errors.push('pageerror: ' + e.message));
    await p.goto(base + '/auction/crm.html');
    await p.waitForFunction(() => !!window.__crm && !!window.HubCRM && !!window.HubPipeline);
    await p.evaluate(() => { window.__crm.reset(); location.reload(); });     // start from a clean, freshly-seeded book
    await p.waitForFunction(() => !!window.__crm && window.__crm.book().length > 0);

    // ---------- the seeded demo + the live pipeline composition ----------
    let sum = await p.evaluate(() => window.__crm.summary());
    assert('the book seeds five demo merchants', (await p.evaluate(() => window.__crm.book().length)) === 5);
    assert('the pipeline KPIs are computed live from the book (won = live + boarded)', sum.wonMonthlyCents === 8200000);
    assert('conversion is won/count from the same book (2/5 = 40%)', sum.conversionPct === 40);

    // ---------- add a merchant (dollars -> cents, defaults to "new") ----------
    const id = await p.evaluate(() => window.__crm.add('Northgate Auctions', 'auction', '50000', 'open-network'));
    assert('the merchant was added (book grows to six)', (await p.evaluate(() => window.__crm.book().length)) === 6);
    const stage0 = await p.evaluate((i) => window.HubCRM.get(window.__crm.book(), i).status, id);
    assert('a new merchant defaults to the "new" stage', stage0 === 'new');

    // ---------- move it through the funnel; history is dated; same stage is a no-op ----------
    await p.evaluate((i) => window.__crm.setStage(i, 'submitted'), id);
    await p.evaluate((i) => window.__crm.setStage(i, 'live'), id);
    await p.evaluate((i) => window.__crm.setStage(i, 'live'), id);   // same stage again -> must add no history
    const stageCount = await p.evaluate((i) => window.HubCRM.history(window.HubCRM.get(window.__crm.book(), i)).filter(e => e.kind === 'stage').length, id);
    assert('two stage moves recorded, the repeat no-opped (not three)', stageCount === 2);
    sum = await p.evaluate(() => window.__crm.summary());
    assert('moving the merchant to live raises won/mo by its volume (+$50k)', sum.wonMonthlyCents === 13200000);

    // ---------- a dated note ----------
    await p.evaluate((i) => window.__crm.addNote(i, 'left voicemail'), id);
    const noteCount = await p.evaluate((i) => window.HubCRM.history(window.HubCRM.get(window.__crm.book(), i)).filter(e => e.kind === 'note').length, id);
    assert('a note is recorded on the merchant', noteCount === 1);

    // ---------- search + filter in the DOM ----------
    await p.fill('#q', 'northgate'); await sleep(40);
    assert('search narrows the rendered list to the match', /1 merchant/.test(await p.evaluate(() => document.getElementById('count').textContent)));
    await p.fill('#q', 'zzzzznobody'); await sleep(40);
    assert('guard: a merchant nobody added never appears', /0 merchant/.test(await p.evaluate(() => document.getElementById('count').textContent)));
    await p.fill('#q', '');

    // ---------- persistence across a reload ----------
    await p.reload();
    await p.waitForFunction(() => !!window.__crm && window.__crm.book().length > 0);
    assert('the book persists across a reload (still six)', (await p.evaluate(() => window.__crm.book().length)) === 6);
    const kept = await p.evaluate(() => window.__crm.book().some(r => r.business.name === 'Northgate Auctions' && r.status === 'live'));
    assert('the added merchant and its stage survived the reload', kept === true);

    console.log('\nconsole errors:', errors.length ? errors : 'NONE');
    assert('0 console errors', errors.length === 0);
  } catch (e) {
    console.error('FATAL', e); ok = false;
  } finally {
    await b.close(); server.close();
  }
  console.log(ok ? '\nALL PASS' : '\nFAILED');
  process.exit(ok ? 0 : 1);
})();
