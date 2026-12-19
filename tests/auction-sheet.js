/* @proof @auction — the settlement sheet (packs/auction/auction-sheet.html) over the fee-math library.
   End-to-end + cross-check: read the sale straight from the page's DOM, compute the same sale with feemath.js
   here, and require the page's rendered totals to equal it to the cent. If the page builds a feemath input
   wrong (a dollar read as cents, the wrong premium table, a mis-grouped bidder), the two diverge and this fails.
   Negative control: the totals must be > 0, so the check is never 0 === 0. Also: 0 console errors (the repo's
   render-live standard), the math is shown, and bad input is reported, not silently swallowed. */
'use strict';
const path = require('path');
const { chromium } = require('playwright-core');
const F = require('../packs/auction/feemath.js');
const url = 'file://' + path.resolve(__dirname, '..', 'packs', 'auction', 'auction-sheet.html');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';

let ok = true;
function assert(name, cond){ console.log((cond ? '✓ ' : '✗ ') + name); if (!cond) ok = false; }
const centsFromText = t => Math.round(parseFloat(String(t).replace(/[$,]/g, '')) * 100);

(async () => {
  const errors = [];
  const b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
  const p = await (await b.newContext()).newPage();
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  p.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await p.goto(url);
  await p.waitForTimeout(200);

  // --- read the sale and setup straight from the page's own inputs ---
  const dom = await p.evaluate(() => {
    const g = (tr, c) => tr.querySelector('.' + c);
    const lots = [].slice.call(document.querySelectorAll('#lotsBody tr')).map((tr, i) => ({
      idx: i, lotNo: g(tr, 'lotNo').value.trim(), consignor: g(tr, 'consignor').value.trim() || '(unassigned)',
      bidder: g(tr, 'bidder').value.trim() || '(unassigned)', hammer: g(tr, 'hammer').value,
      qty: Math.round(Number(g(tr, 'qty').value) || 1), taxClass: g(tr, 'taxClass').value, channel: g(tr, 'channel').value
    })).filter(l => l.lotNo || l.hammer !== '');
    const n = id => document.getElementById(id).value;
    return { lots, floorPct: n('floorPct'), onlinePct: n('onlinePct'), taxPct: n('taxPct'), commPct: n('commPct'),
             lotFee: n('lotFee'), premiumTaxed: document.getElementById('premiumTaxed').checked, saleDate: n('saleDate') };
  });

  // --- compute the same sale with feemath directly ---
  const bp = v => Math.round(Number(v) * 100), milli = v => Math.round(Number(v) * 1000), c$ = v => Math.round(Number(v) * 100);
  const terms = { v: 1,
    premium: { floor: { brackets: [{ uptoCents: null, bp: bp(dom.floorPct) }] }, online: { brackets: [{ uptoCents: null, bp: bp(dom.onlinePct) }] } },
    tax: { rateMilliPct: milli(dom.taxPct), premiumTaxed: dom.premiumTaxed, classes: { general: 'taxable', other: 'taxable', farm: 'exempt', titled: 'exempt' } },
    rounding: { premium: 'line', tax: 'invoice' } };
  const group = (arr, k) => arr.reduce((m, x) => ((m[x[k]] = m[x[k]] || []).push(x), m), {});

  let buyersOwe = 0;
  const byBidder = group(dom.lots, 'bidder');
  Object.keys(byBidder).forEach(bid => {
    const lines = byBidder[bid].map(l => ({ lotNo: l.lotNo, unitCents: c$(l.hammer), qty: l.qty, mode: 'each', channel: l.channel, taxClass: l.taxClass }));
    buyersOwe += F.invoice(terms, lines, [], [], [], { saleDate: dom.saleDate, cert: null }).totalCents;
  });

  let consignorsOwed = 0, houseEarns = 0;
  const byCons = group(dom.lots, 'consignor');
  Object.keys(byCons).forEach(cn => {
    const contract = { contractId: cn, schedule: { kind: 'flat', basis: 'line', brackets: [{ uptoCents: null, bp: bp(dom.commPct) }], lotFeeCents: c$(dom.lotFee) || undefined } };
    const lines = byCons[cn].map(l => ({ lotNo: l.lotNo, unitCents: c$(l.hammer), qty: l.qty, mode: 'each', hammerId: 'h' + l.idx, buyerBalanceCents: 0, buyerForgivenCents: 0 }));
    const st = F.statement(contract, lines, [], [], 'consignor');
    consignorsOwed += st.netCents; houseEarns += st.commission.cents + st.feesCents;
  });

  // --- read the page's rendered KPI values ---
  const kpis = await p.evaluate(() => [].slice.call(document.querySelectorAll('#results .kpi div b')).map(x => x.textContent));
  // order on the page: Hammer, Premium, Tax, Buyers owe, House earns, Consignors owed
  const pageBuyersOwe = centsFromText(kpis[3]), pageHouse = centsFromText(kpis[4]), pageConsOwed = centsFromText(kpis[5]);

  assert('the example sale rendered a summary with all six figures', kpis.length === 6);
  assert('the totals are non-trivial (not 0 === 0)', buyersOwe > 0 && consignorsOwed > 0 && houseEarns > 0);
  assert('page "Buyers owe" equals feemath to the cent (' + F.formatCents(buyersOwe) + ')', pageBuyersOwe === buyersOwe);
  assert('page "House earns" equals feemath to the cent (' + F.formatCents(houseEarns) + ')', pageHouse === houseEarns);
  assert('page "Consignors owed" equals feemath to the cent (' + F.formatCents(consignorsOwed) + ')', pageConsOwed === consignorsOwed);

  // the math is shown, and bad input is reported (not swallowed)
  const mathBlocks = await p.evaluate(() => document.querySelectorAll('#results pre.math').length);
  assert('every invoice and statement shows its working', mathBlocks >= 2);
  await p.fill('#commPct', '200');                     // a commission over 100% -> feemath refuses; the page must say so, not blank out or throw
  await p.click('#compute');
  const errText = (await p.textContent('#computeErr')) || '';
  assert('a refused input (commission > 100%) is reported in the UI, not swallowed', /could not settle|check your inputs/i.test(errText));

  await b.close();
  assert('no console or page errors', errors.length === 0);
  if (errors.length) console.log('  errors:', errors.slice(0, 5));
  console.log('\n' + (ok ? 'auction-sheet: all checks passed' : 'auction-sheet: FAIL'));
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error('FATAL', e); process.exit(2); });
