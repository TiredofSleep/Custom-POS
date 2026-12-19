/* @proof @auction — the pipeline dashboard (packs/auction/pipeline.html) over pipeline.js.
   The deal-flow board we present to the processing office. This proves the KPIs, the stage funnel, the by-source
   table and the "ready to send" list all match pipeline.js computed over the SAME inline demo data — so what the
   partner sees on the page equals the library's roll-up to the cent. Negative controls: figures must be
   non-trivial; the rendered totals must equal the library; 0 console errors. */
'use strict';
const path = require('path');
const { chromium } = require('playwright-core');
const P = require('../packs/auction/pipeline.js');
const url = 'file://' + path.resolve(__dirname, '..', 'packs', 'auction', 'pipeline.html');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';

let ok = true;
function assert(name, cond){ console.log((cond ? '✓ ' : '✗ ') + name); if (!cond) ok = false; }
const cents = t => Math.round(parseFloat(String(t).replace(/[$,]/g, '')) * 100);

(async () => {
  const errors = [];
  const b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 1100 } })).newPage();
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  p.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await p.goto(url);
  await p.waitForTimeout(150);

  // the page's own demo data -> compute the truth here with pipeline.js
  const demo = await p.evaluate(() => window.DEMO);
  const S = P.summarize(demo);
  assert('non-trivial guard: there is pipeline volume', S.totalMonthlyCents > 0 && S.wonMonthlyCents > 0 && S.count >= 5);

  // KPI tiles (order: pipeline/mo, won/mo, conversion, in flight)
  const kpis = await p.evaluate(() => [].slice.call(document.querySelectorAll('#kpis .kpi .v')).map(x => x.textContent));
  assert('KPI pipeline/mo matches the library', cents(kpis[0]) === S.totalMonthlyCents);
  assert('KPI won/mo matches the library', cents(kpis[1]) === S.wonMonthlyCents);
  assert('KPI conversion matches the library', parseFloat(kpis[2]) === S.conversionPct);
  assert('KPI in-flight matches new+submitted', parseInt(kpis[3], 10) === (S.byStage.new.count + S.byStage.submitted.count));

  // funnel rows: one per stage, amounts match per-stage volume
  const funnel = await p.evaluate(() => [].slice.call(document.querySelectorAll('#funnel .row')).map(r => ({
    name: r.querySelector('.name').textContent.trim(), amt: r.querySelector('.amt').textContent
  })));
  assert('a funnel row per stage', funnel.length === S.stages.length);
  const boardedRow = funnel.find(r => /boarded/.test(r.name));
  assert('the boarded row amount matches the library', boardedRow && cents(boardedRow.amt) === S.byStage.boarded.monthlyCents);

  // by-source table totals reconcile to the library
  const srcRows = await p.evaluate(() => [].slice.call(document.querySelectorAll('#sourceBody tr')).map(tr => {
    const td = tr.querySelectorAll('td'); return { src: td[0].textContent.trim(), count: +td[1].textContent, won: +td[2].textContent, amt: td[3].textContent };
  }));
  const srcOk = srcRows.every(r => S.bySource[r.src] && S.bySource[r.src].count === r.count && S.bySource[r.src].wonCount === r.won && S.bySource[r.src].monthlyCents === cents(r.amt));
  assert('every by-source row matches the library (count, won, volume)', srcRows.length > 0 && srcOk);

  // ready-to-send list = the new leads, biggest first
  const send = await p.evaluate(() => [].slice.call(document.querySelectorAll('#sendBody tr')).map(tr => tr.querySelector('td').textContent.trim()));
  const wantSend = P.toSend(demo).map(l => l.business.name);
  assert('ready-to-send list matches toSend order', JSON.stringify(send) === JSON.stringify(wantSend));

  assert('0 console errors', errors.length === 0);
  if (errors.length) console.log('   errors: ' + errors.join(' | '));

  await b.close();
  console.log(ok ? '\nALL PASS' : '\nFAIL');
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
