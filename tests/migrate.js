/* @proof @import — the switch wizard (migrate.html) over the import core (packs/shared/import.js).
   Proves the real user path: paste a CSV whose columns are named like a DIFFERENT system, see them auto-mapped,
   adjust a mapping and watch the preview change, import a second entity, then build a data bundle that carries clean
   customPOS records (dollar prices). Negative guards: the preview/bundle must be non-empty where expected, a dropped
   mapping must actually drop the value, and the whole page renders with 0 console errors. */
'use strict';
const path = require('path');
const { chromium } = require('playwright-core');
const url = 'file://' + path.resolve(__dirname, '..', 'migrate.html');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';

let ok = true;
function assert(name, cond){ console.log((cond ? '✓ ' : '✗ ') + name); if (!cond) ok = false; }

(async () => {
  const errors = [];
  const b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
  const p = await (await b.newContext()).newPage();
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  p.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await p.goto(url);
  await p.waitForTimeout(150);

  // --- catalog: headers named like another system should auto-map ---
  const catalogCsv = 'Product Name,Unit Price,SKU,Department\nCoffee Mug,"$12.50",MUG-1,Kitchen\nT-Shirt,19.99,TEE-1,Apparel';
  await p.fill('#csv', catalogCsv);
  await p.waitForTimeout(80);
  assert('catalog: name column auto-mapped', await p.inputValue('#map-name') === '0');
  assert('catalog: price column auto-mapped (by "unit price")', await p.inputValue('#map-price') === '1');
  assert('catalog: barcode column auto-mapped (by "SKU")', await p.inputValue('#map-barcode') === '2');
  assert('catalog: category auto-mapped (by "department")', await p.inputValue('#map-category') === '3');
  const rep1 = await p.evaluate(() => document.getElementById('report').textContent);
  assert('catalog: reports 2 ready', /2\s*ready/.test(rep1));
  const price0 = () => p.evaluate(() => { const td = document.querySelector('#previewWrap tbody tr:first-child td:nth-child(2)'); return td ? td.textContent.trim() : ''; });
  assert('catalog: first item price shown as dollars', await price0() === '$12.50');
  assert('catalog: non-trivial guard — a preview row exists', (await p.$$('#previewWrap tbody tr')).length === 2);

  // --- adjust a mapping: drop price, the preview value must disappear, then restore ---
  await p.selectOption('#map-price', '-1');
  await p.waitForTimeout(60);
  assert('dropping the price mapping removes it from the preview', await price0() === '—');
  await p.selectOption('#map-price', '1');
  await p.waitForTimeout(60);
  assert('restoring the price mapping brings it back', await price0() === '$12.50');

  // --- customers: switch entity (2nd tab) and import a second file ---
  await p.click('#tabs button:nth-child(2)');
  await p.waitForTimeout(60);
  await p.fill('#csv', 'Full Name,Mobile,Points\nJane Doe,555-1212,10\nJohn,555-3434,0');
  await p.waitForTimeout(80);
  assert('customers: name auto-mapped (by "full name")', await p.inputValue('#map-name') === '0');
  assert('customers: phone auto-mapped (by "mobile")', await p.inputValue('#map-phone') === '1');
  const rep2 = await p.evaluate(() => document.getElementById('report').textContent);
  assert('customers: reports 2 ready', /2\s*ready/.test(rep2));

  // --- finish: the bundle carries clean records for both entities ---
  await p.click('#finish');
  await p.waitForTimeout(60);
  const bundleText = await p.evaluate(() => document.getElementById('bundle').textContent);
  let bundle = null; try { bundle = JSON.parse(bundleText); } catch (e) {}
  assert('a data bundle is produced', bundle !== null);
  assert('bundle carries both catalog rows', bundle && bundle.catalog && bundle.catalog.length === 2);
  assert('bundle catalog name is clean', bundle && bundle.catalog[0].name === 'Coffee Mug');
  assert('bundle catalog price is a dollars number', bundle && bundle.catalog[0].price === 12.5);
  assert('bundle carries both customers', bundle && bundle.customers && bundle.customers.length === 2);
  assert('bundle customer phone carried', bundle && bundle.customers[0].phone === '555-1212');

  assert('0 console errors', errors.length === 0);
  if (errors.length) console.log('   errors: ' + errors.join(' | '));

  await b.close();
  console.log(ok ? '\nALL PASS' : '\nFAIL');
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
