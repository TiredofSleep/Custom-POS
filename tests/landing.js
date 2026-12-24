/* @proof @website — the home page states the pitch, the cost and the trust answers, its buttons lead to the builder and the demo, and it fits a phone */
const { chromium } = require('playwright-core');
const url = ('file://' + require('path').resolve(__dirname, '..', 'index.html'));
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
(async () => {
  const errors = [];
  const b = await chromium.launch({ executablePath: EXE, args:['--no-sandbox'] });
  const ctx = await b.newContext(); const p = await ctx.newPage();
  p.on('console', m => { if (m.type()==='error') errors.push(m.text()); });
  p.on('pageerror', e => errors.push('pageerror: '+e.message));
  await p.goto(url);
  const T = async () => (await p.locator('body').innerText());

  const txt = await T();
  const hero = /Build your own POS/i.test(txt) && /Own the code/i.test(txt);
  const money = /\$0/.test(txt) && /card processing/i.test(txt) && /No subscription/i.test(txt);
  // the page must not sell a card integration the download does not have: with no processor connected it only records the sale
  const cards = /customPOS records the sale/i.test(txt) && /still to come/i.test(txt) && /only way we make money/i.test(txt) && !/certified|PCI-safe/i.test(txt);
  // the GitHub front page makes the same promise and no bigger one
  const readme = require('fs').readFileSync(require('path').resolve(__dirname, '..', 'README.md'), 'utf8');
  const front = /customPOS records the\s+sale/.test(readme) && /still to come/.test(readme) && !/certified|PCI|built-in\s+card/i.test(readme);
  // and no file a reader or a downloaded copy carries sells a certified, ready-made card connection (the journal and history tell what was said then)
  const { spawnSync } = require('child_process'), repo = require('path').resolve(__dirname, '..');
  const sold = spawnSync('git', ['grep', '-nIiE', '--untracked', 'certified (\\*\\*)?card|certified integration|PCI-safe|takes? live cards|certified once', '--', '.', ':!JOURNAL.md', ':!docs/HISTORY.md', ':!reference', ':!single-pc', ':!tests'], { cwd: repo, encoding: 'utf8' });
  const guide = require('fs').readFileSync(require('path').join(repo, 'payments', 'README.md'), 'utf8');
  const everywhere = sold.status === 1 && /Not ready for real cards/.test(guide) && /Known gaps before real money/.test(guide);
  if (sold.stdout) console.log(sold.stdout.trim());
  const faq = /Where is my data stored/i.test(txt) && /What if customPOS disappears/i.test(txt) && /work if the internet goes down/i.test(txt);
  const features = /End-of-day Z-report/i.test(txt) && /Kitchen display/i.test(txt) && /House accounts/i.test(txt);
  const pillars = /Built for the people behind the counter/i.test(txt) && /Know if you'll make it/i.test(txt) && /worker portal/i.test(txt) && /Labor as % of sales/i.test(txt);

  // primary CTA links to the builder; demo link to the engine
  const buildHref = await p.getByRole('link',{name:/Build my POS/}).first().getAttribute('href');
  const demoHref = await p.getByRole('link',{name:/live demo/i}).first().getAttribute('href');

  // a FAQ item that starts closed can be opened
  const closed = await p.locator('details:has-text("Am I locked in")').first();
  const before = await closed.evaluate(d => d.open);
  await closed.locator('summary').click();
  const after = await closed.evaluate(d => d.open);

  // no horizontal overflow at a phone width
  await p.setViewportSize({ width:360, height:780 });
  const noHScroll = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

  await b.close();
  console.log('\n=== RESULTS ===');
  console.log('hero states the pitch:', hero);
  console.log('monetization is explained honestly ($0 + card processing):', money);
  console.log('card payments are described as they are today:', cards);
  console.log('the GitHub front page says the same:', front);
  console.log('no other file claims a certified card connection, and the payments guide says it is not ready:', everywhere);
  console.log('trust FAQ present (data / offline / disappears):', faq);
  console.log('feature grid lists deep features:', features);
  console.log('worker-rights + business-health pillars present:', pillars);
  console.log('primary CTA -> guided builder:', buildHref==='builder.html?guided');
  console.log('demo link -> pos.html:', demoHref==='pos.html');
  console.log('FAQ details toggles open:', before===false && after===true);
  console.log('no horizontal scroll on mobile:', noHScroll);
  console.log('console errors:', errors.length?errors:'NONE');
  const ok = hero && money && cards && front && everywhere && faq && features && pillars && buildHref==='builder.html?guided' && demoHref==='pos.html' && before===false && after===true && noHScroll && !errors.length;
  process.exit(ok?0:1);
})().catch(e=>{ console.error('FATAL',e); process.exit(2); });
