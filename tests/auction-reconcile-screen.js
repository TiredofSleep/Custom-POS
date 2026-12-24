/* @proof @auction — the settlement reconciliation screen (packs/auction/reconcile.html) over the reconcile library.
   The library's own math is proven in tests/auction-reconcile.js (pure Node). This proves the SCREEN: that the page
   sets the verified badge ONLY from the pasted statement, surfaces measured volume + the residual the statement
   reports, flags a boarded merchant that is missing from the statement, and exports the hub-verified host list.

   Headline guard (the whole trust/anti-fraud anchor): with NO statement nobody is verified, and a lead that carries
   its own verified:true flag is STILL shown unverified — the badge can never be self-declared. 0 console errors.
   node tests/auction-reconcile-screen.js */
'use strict';
const { chromium } = require('playwright-core');
const path = require('path');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const fileUrl = 'file://' + path.join(__dirname, '..', 'packs', 'auction', 'reconcile.html');

let ok = true;
function assert(name, cond){ console.log((cond ? '\u2713 ' : '\u2717 ') + name); if (!cond) ok = false; }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/* read the merchant table into {name -> {status, verified, est, measured, variance, residual}} */
function readRows(page){
  return page.evaluate(() => {
    var out = {};
    document.querySelectorAll('#rows tr').forEach(function(tr){
      var td = tr.querySelectorAll('td'); if (td.length < 7) return;
      out[td[0].textContent.trim()] = {
        status: td[1].textContent.trim(),
        verified: !!tr.querySelector('.badge.v'),
        est: td[3].textContent.trim(), measured: td[4].textContent.trim(),
        variance: td[5].textContent.trim(), residual: td[6].textContent.trim()
      };
    });
    return out;
  });
}
const kpiVerified = (page) => page.evaluate(() => window.__reconcile.last.report.verified);
const kpiMissing  = (page) => page.evaluate(() => window.__reconcile.last.report.boardedButUnsettled.length);

(async () => {
  const errors = [];
  const b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
  try {
    const p = await b.newPage();
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('pageerror', e => errors.push('pageerror: ' + e.message));
    await p.goto(fileUrl);
    await p.waitForFunction(() => !!window.__reconcile && !!window.HubReconcile);

    // ---------- headline guard: no statement -> nobody verified ----------
    assert('with no statement, nobody is verified', (await kpiVerified(p)) === 0);

    // a lead that declares itself verified is STILL unverified (the badge is never self-declared)
    await p.evaluate(() => { window.__reconcile.LEADS.push({ status:'live', verified:true,
      business:{ name:'Self Declared LLC', vertical:'auction', email:'x@y.example', siteUrl:'https://fake.example' },
      volume:{ monthlyCardVolumeCents:9999999, annualCardVolumeCents:119999988, cardSharePct:85 }, attribution:{ source:'x' } }); });
    await p.click('#run'); await sleep(50);
    let rows = await readRows(p);
    assert('a self-declared verified:true lead is shown UNVERIFIED', rows['Self Declared LLC'] && rows['Self Declared LLC'].verified === false);
    assert('it does not inflate the verified count (still 0)', (await kpiVerified(p)) === 0);
    await p.evaluate(() => { window.__reconcile.LEADS.pop(); });   // remove the injected lead for the clean run

    // ---------- the real statement makes exactly the settling merchant verified ----------
    await p.click('#sample'); await sleep(50);
    rows = await readRows(p);
    assert('verified count is 1 after the statement is loaded', (await kpiVerified(p)) === 1);
    assert('Ridgeline (settling recently) is verified', rows['Ridgeline Auction Co.'] && rows['Ridgeline Auction Co.'].verified === true);
    assert('its measured volume comes off the statement (~$52.7k/mo)', /\$52,7/.test(rows['Ridgeline Auction Co.'].measured));
    assert('its residual is carried straight from the statement ($123.45)', rows['Ridgeline Auction Co.'].residual === '$123.45');
    assert('its variance is shown (estimate vs measured)', /%/.test(rows['Ridgeline Auction Co.'].variance));

    // ---------- a boarded merchant missing from the statement is flagged, not verified ----------
    assert('Delta (boarded, absent from the statement) is NOT verified', rows['Delta Estate Sales'] && rows['Delta Estate Sales'].verified === false);
    assert('exactly one missing residual is flagged', (await kpiMissing(p)) === 1);
    const missingText = await p.evaluate(() => $('missing').textContent);
    assert('the missing-residual panel names Delta', /Delta Estate Sales/.test(missingText));

    // ---------- a submitted / new merchant with no statement line stays unverified ----------
    assert('Hillside (submitted, no statement) is unverified', rows['Hillside Auctions'] && rows['Hillside Auctions'].verified === false);

    // ---------- the exported authority list is exactly the settlement-verified hosts ----------
    const vs = await p.evaluate(() => window.__reconcile.verifiedSites());
    assert('verified-sites.json lists only the settlement-verified host', JSON.stringify(vs.verifiedHosts) === JSON.stringify(['ridgeline.example']));

    console.log('\nconsole errors:', errors.length ? errors : 'NONE');
    assert('0 console errors', errors.length === 0);
  } catch (e) {
    console.error('FATAL', e); ok = false;
  } finally {
    await b.close();
  }
  console.log(ok ? '\nALL PASS' : '\nFAILED');
  process.exit(ok ? 0 : 1);
})();
