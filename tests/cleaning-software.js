/* @proof @website @seo — the page for dry-cleaner-pos can be found and reached, says what it costs and what it cannot do, and fits a phone; no page still says the multi-computer version is to come */
const { chromium } = require('playwright-core');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), F = 'dry-cleaning-software.html', REPO = 'https://github.com/TiredofSleep/dry-cleaner-pos';
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const read = f => fs.existsSync(path.join(ROOT, f)) ? fs.readFileSync(path.join(ROOT, f), 'utf8') : '';
const text = h => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const STALE = /isn't ready yet|is the next step\b|online order lookup, not yet/i;

(async () => {
  let failed = 0; const say = (ok, what) => { console.log((ok ? '  ✓ ' : '  ✗ ') + what); if (!ok) failed++; };
  const html = read(F), t = text(html), site = read('.github/workflows/pages.yml');
  say(!!html, 'the page exists');
  say(new RegExp('cp [^\\n]*\\b' + F + '[^\\n]*_site/').test(site) && /cp [^\n]*press\/14-dry-cleaner-pos\.png[^\n]*_site\/press/.test(site), 'it and its picture are on the publish list');
  say(read('sitemap.xml').includes('https://custompos.org/' + F + '<'), 'it is in the sitemap');
  for (const f of ['index.html', 'dry-cleaner.html', 'laundromat.html', 'single-pc.html']) say(read(f).includes('href="' + F + '"'), f + ' links to it');
  say(html.includes('href="' + REPO + '"') && read('README.md').includes(REPO), 'the page and the GitHub front page lead to the code');
  say(/about \$6 a month/.test(t) && /AI coding helper/.test(t) && /Run it beside/.test(t), 'it says what it costs, who can set it up, and to try it beside the old system');
  say(/Wednesday/.test(t) && /your own card machine/.test(t) && /no support line/.test(t), 'it says what it cannot do');
  say(!/cardpointe|cardconnect|per swipe|\d(\.\d+)? ?%/i.test(t), 'it names no processor and quotes no rate');
  for (const f of ['dry-cleaner.html', 'single-pc.html']) say(!STALE.test(read(f)), f + ' no longer says the version for several computers is to come');
  say(STALE.test('It isn\'t ready yet') && STALE.test('or online order lookup, not yet.'), '   and the old wording would be caught');
  if (html) {
    const errors = [], b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] }), p = await (await b.newContext({ viewport: { width: 360, height: 780 } })).newPage();
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); p.on('pageerror', e => errors.push(e.message));
    await p.goto('file://' + path.join(ROOT, F));
    const s = await p.evaluate(async () => { const i = document.querySelector('.shot img'); i.loading = 'eager'; i.scrollIntoView(); await i.decode().catch(() => {});
      return { title: document.title, desc: document.querySelector('meta[name=description]').content, h1: document.querySelectorAll('h1').length, canon: document.querySelector('link[rel=canonical]').href, wide: document.documentElement.scrollWidth > innerWidth + 1, img: i.naturalWidth, alt: i.alt,
        faq: [...document.querySelectorAll('details')].map(d => [d.querySelector('summary').textContent, d.querySelector('p').textContent]), ld: [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap(x => JSON.parse(x.textContent)), links: [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')) }; });
    say(s.title.length <= 60 && s.desc.length >= 110 && s.desc.length <= 160, 'its title and description fit in a search result (' + s.title.length + ', ' + s.desc.length + ')');
    say(![read('dry-cleaner.html'), read('single-pc.html'), read('index.html')].some(h => h.includes('<title>' + s.title + '<')), 'no other page has the same title');
    say(s.h1 === 1 && s.canon === 'https://custompos.org/' + F, 'one heading, and its own address');
    say(!s.wide, 'it does not scroll sideways on a phone');
    say(s.img > 800 && s.alt.length > 30, 'the picture is there and described');
    const q = s.ld.find(x => x['@type'] === 'FAQPage'), a = s.ld.find(x => x['@type'] === 'SoftwareApplication');
    say(!!q && s.faq.length >= 6 && JSON.stringify(q.mainEntity.map(e => [e.name, e.acceptedAnswer.text])) === JSON.stringify(s.faq), 'search engines get the same answers as the page shows');
    say(!!a && a.offers.price === '0' && a.downloadUrl.startsWith(REPO), 'search engines are told it is free, and where it is');
    say(s.links.every(l => { const f = l.split(/[?#]/)[0]; return /^https?:|^\/?$/.test(l) || !f || (fs.existsSync(path.join(ROOT, f)) && site.includes(f)); }), 'every link leads to a page that is published');
    say(!errors.length, 'no console errors ' + errors.join(' ')); await b.close();
  }
  console.log(failed ? '\n' + failed + ' FAILED' : '\nALL PASS'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(2); });
