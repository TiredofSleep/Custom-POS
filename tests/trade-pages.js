/* @proof @website @seo — every trade page can be found, opens the right starter, fits a phone, and promises nothing the download cannot do */
const { chromium } = require('playwright-core');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const { TRADES, page } = require('../tools/gen-landing.js');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
// promises customPOS does not keep today; when one is built, take it off this list with the proof that it works
const FALSE_PROMISES = /auto-?text|text customers|texted to staff|instant manager alert|customers can check themselves|aging|statements|layaway|coupon codes|battle-tested|off-site copy|never one hard drive/i;
const text = h => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ');

(async () => {
  const bad = [], errors = [];
  const say = (ok, what) => { if (!ok) bad.push(what); };
  const site = read('.github/workflows/pages.yml'), map = read('sitemap.xml'), home = read('index.html'), builder = read('builder.html');
  const b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
  const p = await (await b.newContext({ viewport: { width: 360, height: 780 } })).newPage();
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  p.on('pageerror', e => errors.push('pageerror: ' + e.message));
  const titles = new Set();
  for (const t of TRADES) {
    const f = t.slug + '.html', html = read(f);
    say(html === page(t), f + ' is not what tools/gen-landing.js writes (run it)');
    say(new RegExp('cp [^\\n]*\\b' + f + '[^\\n]*_site/').test(site), f + ' is not on the publish list');
    say(map.includes('https://custompos.org/' + f + '<'), f + ' is not in the sitemap');
    say(home.includes('href="' + f + '"'), f + ' is not linked from the home page');
    say(new RegExp('\\n  ' + t.tmpl + ': *\\{').test(builder), f + ' opens a starter that does not exist: ' + t.tmpl);
    say(!FALSE_PROMISES.test(text(html)), f + ' promises: ' + (text(html).match(FALSE_PROMISES) || [''])[0]);
    await p.goto('file://' + path.join(ROOT, f));
    const s = await p.evaluate(() => ({
      title: document.title, desc: document.querySelector('meta[name=description]').content, h1: document.querySelectorAll('h1').length,
      canon: document.querySelector('link[rel=canonical]').href, wide: document.documentElement.scrollWidth > innerWidth + 1,
      faq: [...document.querySelectorAll('details')].map(d => [d.querySelector('summary').textContent, d.querySelector('p').textContent]),
      ld: JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent),
      links: [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')) }));
    say(s.title.length <= 60 && !titles.has(s.title), f + ' title is too long or used twice: ' + s.title); titles.add(s.title);
    say(s.desc.length >= 110 && s.desc.length <= 160, f + ' description length ' + s.desc.length);
    say(s.h1 === 1 && s.canon === 'https://custompos.org/' + f, f + ' heading or canonical');
    say(!s.wide, f + ' scrolls sideways on a phone');
    const q = s.ld.find(x => x['@type'] === 'FAQPage');
    say(JSON.stringify(q ? q.mainEntity.map(e => [e.name, e.acceptedAnswer.text]) : []) === JSON.stringify(s.faq), f + ' tells search engines different answers than the page shows');
    say(/What it does not do yet/.test(html) && /does not charge the card/.test(html), f + ' leaves out its limits');
    for (const l of s.links) { const file = l.split(/[?#]/)[0]; if (/^https?:|^\/?$/.test(l) || !file) continue; say(fs.existsSync(path.join(ROOT, file)) && site.includes(file), f + ' links to a page that is not published: ' + l); }
  }
  // each starter really opens from its page
  for (const k of new Set(TRADES.map(t => t.tmpl).concat('ozark'))) {
    await p.goto('file://' + path.join(ROOT, 'builder.html') + '?trade=' + k);
    say(await p.evaluate(x => tradeKey === x && !!cfg && cfg.flowId === x, k), 'builder.html?trade=' + k + ' does not open that starter');
  }
  await b.close();
  say(!FALSE_PROMISES.test(text(home)), 'the home page promises: ' + (text(home).match(FALSE_PROMISES) || [''])[0]);
  const t0 = home.match(/<title>(.*?)<\/title>/)[1], d0 = home.match(/name="description" content="(.*?)"/)[1];
  say(t0.length <= 62 && d0.length <= 160, 'home page title or description is too long');
  // the check itself: the old wording must be caught, or this test proves nothing
  const caught = ['Auto-text customers the moment a job is done.', 'Commercial accounts with aging and statements.', 'A sanitized status page customers can check themselves.'].every(x => FALSE_PROMISES.test(x));
  console.log('\n=== RESULTS ===');
  bad.forEach(x => console.log('FAIL', x));
  console.log('trade pages checked:', TRADES.length, '· problems:', bad.length);
  console.log('the old false promises would be caught:', caught);
  console.log('console errors:', errors.length ? errors : 'NONE');
  process.exit(bad.length || !caught || errors.length ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(2); });
