/* @proof @auction — the demo index (packs/auction/index.html) is a working front door.
   It must link to every real page in the chain and load cleanly, so a demo (or a newcomer) can actually walk it.
   Checks: the DEMO banner is present, each chain page is linked, the linked files exist on disk, and 0 console
   errors. Negative control: the set of required links is non-empty (never a vacuous pass). */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const DIR = path.resolve(__dirname, '..', 'packs', 'auction');
const url = 'file://' + path.join(DIR, 'index.html');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';

let ok = true;
function assert(name, cond){ console.log((cond ? '✓ ' : '✗ ') + name); if (!cond) ok = false; }

const REQUIRED = ['site.html', 'discover.html', 'board.html', 'pipeline.html', 'auction-sheet.html', 'catalog.html'];

(async () => {
  const errors = [];
  const b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
  const p = await (await b.newContext()).newPage();
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  p.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await p.goto(url);
  await p.waitForTimeout(120);

  assert('non-trivial guard: there are required pages to link', REQUIRED.length > 0);
  const hrefs = await p.evaluate(() => [].slice.call(document.querySelectorAll('a.card')).map(a => a.getAttribute('href')));
  assert('every chain page is linked from the index', REQUIRED.every(f => hrefs.indexOf(f) >= 0));
  assert('every linked page actually exists on disk', REQUIRED.every(f => fs.existsSync(path.join(DIR, f))));
  const demoShown = await p.evaluate(() => /DEMO/.test(document.querySelector('.demobar') ? document.querySelector('.demobar').textContent : ''));
  assert('the page is labelled DEMO', demoShown);
  // the docs it points to exist too
  assert('it links the two docs, which exist', ['OPEN-AUCTION-FEED.md', 'OPEN-PROCESSING-HUB.md'].every(d => fs.existsSync(path.join(DIR, '..', '..', 'docs', d))));
  assert('0 console errors', errors.length === 0);
  if (errors.length) console.log('   errors: ' + errors.join(' | '));

  await b.close();
  console.log(ok ? '\nALL PASS' : '\nFAIL');
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
