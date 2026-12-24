/* @proof @builder @import — the builder's "Bring your data" step (builder.html) wired to the shared import core (HubImport),
   plus the engine's first-run customer seed (pos.html seedFirstRun + window.CUSTOMPOS_SEED).

   Proves the real switch path end to end: pick a trade, open "Bring data from another POS", paste CSVs whose
   columns are named like a DIFFERENT system (Square/Clover-ish), watch them auto-map, fold them into the build,
   then build a POS — and confirm (a) the imported catalog replaced the template with dollar prices + on-hand
   stock, (b) an inventory row matched an existing item by barcode, (c) the migrated customers are BAKED into the
   download as CUSTOMPOS_SEED, and (d) a freshly-opened copy of that download seeds those customers into its DB
   exactly once (reopening does not double them).

   Non-trivial guards (a test that cannot fail is not evidence):
     - the auto-map must land on the right columns (not just "a column"),
     - applying with nothing pasted must NOT wipe the template catalog,
     - the seed must be idempotent across reloads (count stays put),
     - the whole flow renders with 0 console errors. */
'use strict';
const { chromium } = require('playwright-core');
const http = require('http');
const fs = require('fs');
const path = require('path');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html':'text/html', '.js':'text/javascript', '.md':'text/markdown', '.json':'application/json' };

let built = null;   // the assembled POS html, served in-memory at /__built.html
function serve() {
  return new Promise(resolve => {
    const s = http.createServer((req, res) => {
      const u = req.url.split('?')[0];
      if (u === '/favicon.ico') { res.statusCode = 204; return res.end(); }
      if (u === '/__built.html') { res.setHeader('Content-Type','text/html'); return res.end(built || '<!doctype html>empty'); }
      const f = path.join(ROOT, decodeURIComponent(u));
      fs.readFile(f, (e, buf) => {
        if (e) { res.statusCode = 404; return res.end('not found'); }
        res.setHeader('Content-Type', TYPES[path.extname(f)] || 'text/plain');
        res.end(buf);
      });
    });
    s.listen(0, '127.0.0.1', () => resolve(s));
  });
}

let ok = true;
function assert(name, cond){ console.log((cond ? '\u2713 ' : '\u2717 ') + name); if (!cond) ok = false; }

(async () => {
  const errors = [];
  const server = await serve();
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;
  const b = await chromium.launch({ executablePath: EXE, args:['--no-sandbox'] });
  const ctx = await b.newContext();
  const p = await ctx.newPage();
  p.on('console', m => { if (m.type()==='error') errors.push(m.text()); });
  p.on('pageerror', e => errors.push('pageerror: '+e.message));

  await p.goto(`${base}/builder.html`);
  assert('import core (HubImport) loaded over http', await p.evaluate(() => !!window.HubImport));

  // Step 1 → pick the retail trade (seeds a sample catalog we will later REPLACE)
  await p.locator('button.trade').filter({ hasText: 'Ring up items from stock' }).click();
  const templateCount = await p.evaluate(() => cfg.catalog.length);
  assert('template seeded a sample catalog', templateCount > 0);

  // --- guard: entering the data step and applying with NOTHING pasted must not wipe the template ---
  await p.getByRole('button', { name: /Bring data from another POS/ }).click();
  await p.waitForSelector('#d-text-catalog');
  await p.getByRole('button', { name: /Bring this into my build/ }).click();
  assert('apply with nothing pasted leaves the template catalog intact',
    await p.evaluate(() => cfg.catalog.length) === templateCount);

  // --- real import: foreign-named columns should auto-map ---
  await p.getByRole('button', { name: /Bring data from another POS/ }).click();
  await p.waitForSelector('#d-text-catalog');
  const catalogCsv = 'Item Name,Unit Price,SKU,Dept,Qty On Hand\nCoffee Mug,"$12.50",MUG-1,Kitchen,4\nT-Shirt,19.99,TEE-1,Apparel,10';
  await p.fill('#d-text-catalog', catalogCsv);
  await p.waitForTimeout(80);
  assert('catalog: name auto-mapped to column 0', await p.inputValue('#map-catalog-name') === '0');
  assert('catalog: price auto-mapped to "Unit Price" (col 1)', await p.inputValue('#map-catalog-price') === '1');
  assert('catalog: barcode auto-mapped to "SKU" (col 2)', await p.inputValue('#map-catalog-barcode') === '2');
  assert('catalog: on-hand auto-mapped to "Qty On Hand" (col 4)', await p.inputValue('#map-catalog-onHand') === '4');
  assert('catalog: reports 2 ready', /2<\/b>\s*ready|2\s*ready/.test(await p.evaluate(() => document.getElementById('d-report-catalog').innerHTML)));

  // inventory keyed by barcode — should match the catalog item "MUG-1" and set its stock
  const invCsv = 'SKU,Count\nMUG-1,7\nZZZ-9,3';
  await p.fill('#d-text-inventory', invCsv);
  await p.waitForTimeout(80);
  assert('inventory: barcode auto-mapped (by "SKU")', await p.inputValue('#map-inventory-barcode') === '0');
  assert('inventory: on-hand auto-mapped (by "Count")', await p.inputValue('#map-inventory-onHand') === '1');

  // customers with a foreign phone header
  const custCsv = 'Full Name,Mobile,Points\nJane Doe,555-1212,25\nJohn Smith,555-3434,0';
  await p.fill('#d-text-customers', custCsv);
  await p.waitForTimeout(80);
  assert('customers: name auto-mapped (by "full name")', await p.inputValue('#map-customers-name') === '0');
  assert('customers: phone auto-mapped (by "mobile")', await p.inputValue('#map-customers-phone') === '1');

  // --- fold everything into the build ---
  await p.getByRole('button', { name: /Bring this into my build/ }).click();
  await p.waitForTimeout(60);
  const folded = await p.evaluate(() => ({
    count: cfg.catalog.length,
    firstName: cfg.catalog[0].name,
    firstPrice: cfg.catalog[0].price,
    mugStock: (cfg.catalog.find(i => i.barcode === 'MUG-1') || {}).stock,
    teeStockFromCatalog: (cfg.catalog.find(i => i.barcode === 'TEE-1') || {}).stock,
    addedFromInventory: !!cfg.catalog.find(i => i.barcode === 'ZZZ-9'),
    templateGone: !cfg.catalog.some(i => i.name === 'Item A' || i.name === 'Item B'),
    custs: importedCustomers.length,
    custName: (importedCustomers[0] || {}).name,
    custPoints: (importedCustomers[0] || {}).points
  }));
  assert('template catalog replaced (the sample items are gone)', folded.templateGone === true);
  assert('catalog = 2 imported items + 1 added from inventory (ZZZ-9)', folded.count === 3);
  assert('imported price is dollars (12.5, not cents)', folded.firstPrice === 12.5);
  assert('imported item name carried through', folded.firstName === 'Coffee Mug');
  assert('on-hand from the catalog CSV set stock (T-Shirt = 10)', folded.teeStockFromCatalog === 10);
  assert('inventory row matched MUG-1 by barcode and set stock = 7', folded.mugStock === 7);
  assert('unmatched inventory row (ZZZ-9) was added as a new item', folded.addedFromInventory === true);
  assert('2 customers queued for the build', folded.custs === 2);
  assert('customer name + points carried through', folded.custName === 'Jane Doe' && folded.custPoints === 25);

  // --- build the POS; the migrated customers must be baked in as CUSTOMPOS_SEED ---
  await p.getByRole('button', { name: /Build it for me/ }).click();
  await p.waitForFunction(() => window.__build && window.__build.html);
  built = await p.evaluate(() => window.__build.html);
  assert('download carries window.CUSTOMPOS_SEED', built.includes('window.CUSTOMPOS_SEED'));
  assert('download seed includes a migrated customer', built.includes('Jane Doe'));

  // --- open a FRESH copy of the download: seedFirstRun must populate the DB (once) ---
  const p2 = await (await b.newContext()).newPage();   // clean origin/localStorage
  p2.on('console', m => { if (m.type()==='error') errors.push('built: '+m.text()); });
  p2.on('pageerror', e => errors.push('built pageerror: '+e.message));
  await p2.goto(`${base}/__built.html`);
  await p2.waitForTimeout(150);
  const seeded = await p2.evaluate(() => (loadDB().customers || []).length);
  const seededName = await p2.evaluate(() => ((loadDB().customers || [])[0] || {}).name);
  assert('built POS seeded its DB with the migrated customers', seeded === 2);
  assert('seeded customer name is present in the DB', seededName === 'Jane Doe' || seededName === 'John Smith');
  await p2.reload();
  await p2.waitForTimeout(150);
  assert('seed is idempotent — reopening does not double the customers',
    await p2.evaluate(() => (loadDB().customers || []).length) === 2);

  await b.close(); server.close();
  console.log('\nconsole errors:', errors.length ? errors : 'NONE');
  assert('0 console errors across builder + built POS', errors.length === 0);
  console.log(ok ? '\nALL PASS' : '\nFAILED');
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error('FATAL', e); process.exit(2); });
