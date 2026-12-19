/* @proof @auction — the boarding form (packs/auction/board.html) over lead.js + volume.js.
   The opt-in capture: fill the light questions, get a live volume estimate, and produce a referral the processing
   partner can act on — WITHOUT the form ever collecting sensitive underwriting data. This proves the page computes
   a forecast, builds a valid referral (cross-checked against lead.js here), and that the referral carries no
   sensitive field. Negative controls: the forecast and referral must be non-empty; the referral must validate;
   0 console errors. */
'use strict';
const path = require('path');
const { chromium } = require('playwright-core');
const L = require('../packs/auction/lead.js');
const url = 'file://' + path.resolve(__dirname, '..', 'packs', 'auction', 'board.html');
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

  // the seeded sales produce a live forecast on load
  const forecastText = await p.evaluate(() => document.getElementById('forecast').textContent);
  assert('a live volume estimate is shown on load', /\/mo/.test(forecastText) && /\/yr/.test(forecastText));
  assert('non-trivial guard: forecast text is present', forecastText.trim().length > 0);

  // create the referral
  await p.click('#create');
  await p.waitForTimeout(100);
  const outText = await p.evaluate(() => { const o = document.getElementById('out'); return o.hidden ? '' : o.textContent; });
  let lead = null; try { lead = JSON.parse(outText); } catch (e) {}
  assert('a referral JSON is produced', lead !== null);

  // cross-check with lead.js here: it must validate
  const v = L.validateLead(lead);
  assert('the referral validates (ok:true) via lead.js', v.ok === true);
  assert('it carries the business identity', lead && lead.business && lead.business.name && lead.business.email && lead.business.siteUrl);
  assert('it carries the volume forecast', lead && lead.volume && Number.isInteger(lead.volume.monthlyCardVolumeCents) && lead.volume.monthlyCardVolumeCents > 0);
  assert('it carries an attribution source', lead && lead.attribution && lead.attribution.source.length > 0);

  // the boundary: no sensitive field/value anywhere in what the page produced
  const SENSITIVE = ['ssn', 'ein', 'taxid', 'bankaccount', 'routingnumber', 'driverslicense', 'dob'];
  const blob = JSON.stringify(lead).toLowerCase();
  assert('the referral contains no sensitive underwriting field', SENSITIVE.every(k => blob.indexOf('"' + k + '"') < 0));
  // and the page tells the user it won't ask for those
  const boundaryShown = await p.evaluate(() => /ssn|bank/i.test(document.getElementById('boundary').textContent));
  assert('the page states it never asks for SSN/EIN/bank', boundaryShown);

  // register with the processing office: produces the written document AND stakes the dated claim
  await p.selectOption('#channel', 'portal');
  await p.click('#register');
  await p.waitForTimeout(100);
  const regDoc = await p.evaluate(() => { const o = document.getElementById('regOut'); return o.hidden ? '' : o.textContent; });
  assert('a written registration document is produced', /MERCHANT REFERRAL/.test(regDoc) && /Submitted in writing on \d{4}-\d{2}-\d{2}/.test(regDoc));
  assert('the registration names the merchant', regDoc.indexOf('Ridgeline Auction Co.') >= 0);
  assert('the registration states the chosen channel', /Channel: portal/.test(regDoc));
  const staked = await p.evaluate(() => document.getElementById('regStaked').textContent);
  assert('the claim is shown as staked', /claim staked/.test(staked));
  // the referral JSON now reflects the staked claim (status submitted, a dated submission)
  const stakedLead = await p.evaluate(() => { try { return JSON.parse(document.getElementById('out').textContent); } catch (e) { return null; } });
  assert('the staked lead advanced to submitted', stakedLead && stakedLead.status === 'submitted');
  assert('the staked lead carries a dated written submission', stakedLead && stakedLead.submission && typeof stakedLead.submission.submittedAt === 'string' && stakedLead.submission.submittedAt.length > 0 && stakedLead.submission.via === 'portal');
  // the boundary holds at the document layer too: no sensitive value in the registration
  assert('the registration document contains no sensitive value', ['000-00-0000', '123456789'].every(v => regDoc.indexOf(v) < 0));

  // a bad input is reported, not silently accepted
  await p.fill('#email', 'not-an-email');
  await p.click('#create');
  await p.waitForTimeout(80);
  const errShown = await p.evaluate(() => { const e = document.getElementById('err'); return !e.hidden && /email/i.test(e.textContent); });
  assert('a bad email is reported, not turned into a referral', errShown);

  assert('0 console errors', errors.length === 0);
  if (errors.length) console.log('   errors: ' + errors.join(' | '));

  await b.close();
  console.log(ok ? '\nALL PASS' : '\nFAIL');
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
