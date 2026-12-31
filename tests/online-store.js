/* @proof @website @seo @catalog — the page for the online store can be found and reached, says what it costs, that it is new and what it cannot do, names no processor and no rate, and fits a phone */
const { chromium } = require('playwright-core');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), F = 'online-store.html', DEMO = 'store-demo.html';
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const read = f => fs.existsSync(path.join(ROOT, f)) ? fs.readFileSync(path.join(ROOT, f), 'utf8') : '';
const text = h => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

/* @proof @website — what the words of the page must and must not say; every promise that is broken is named */
function wrong(html) { const t = text(html), bad = [];
  if (!/a few dollars a month/.test(t)) bad.push('the cost'); if (!/AI coding helper/.test(t)) bad.push('who can set it up'); if (!/No store has sold with it yet/.test(t)) bad.push('that it is new'); if (!/compare the totals before you trust it/.test(t)) bad.push('try it first');
  if (!/no shipping prices and no labels yet/.test(t)) bad.push('shipping'); if (!/not with every shop's own/.test(t)) bad.push('lists'); if (!/has not charged a real card yet/.test(t)) bad.push('cards'); if (!/Nobody gets an e-mail/.test(t)) bad.push('e-mail'); if (!/no support line/.test(t)) bad.push('support'); if (!/Ask your accountant/.test(t)) bad.push('tax');
  if (/cardpointe|cardconnect|clover|per swipe|\d(\.\d+)? ?%/i.test(t)) bad.push('a processor or a rate'); return bad; }

(async () => {
  let failed = 0; const say = (ok, what) => { console.log((ok ? '  ✓ ' : '  ✗ ') + what); if (!ok) failed++; };
  const html = read(F), site = read('.github/workflows/pages.yml');
  say(!!html, 'the page exists');
  say([F, DEMO].every(f => new RegExp('cp [^\\n]*\\b' + f + '[^\\n]*_site/').test(site)) && /cp [^\n]*press\/16-store\.png[^\n]*_site\/press/.test(site), 'it, its picture and the practice store are on the publish list');
  say([F, DEMO].every(f => read('sitemap.xml').includes('https://custompos.org/' + f + '<')), 'both are in the sitemap');
  for (const f of ['index.html', 'retail.html', DEMO]) say(read(f).includes('href="' + F + '"'), f + ' links to it');
  say(html.includes('href="' + DEMO + '"') && read('README.md').includes('docs/ONLINE-STORE.md') && html.includes('docs/ONLINE-STORE.md') && !!read('docs/ONLINE-STORE.md'), 'it leads to the practice store and to the guide');
  say(!wrong(html).length, 'it says what it costs, that it is new, who can set it up and what it cannot do, and names no processor or rate: ' + wrong(html).join(', '));
  const PLANTED = [['a few dollars a month', 'nothing', 'the cost'], ['AI coding helper', 'friend', 'who can set it up'], ['No store has sold with it yet', 'Many stores use it', 'that it is new'], ['compare the totals before you trust it', 'start at once', 'try it first'], ['no shipping prices and no labels yet', 'fast shipping', 'shipping'],
    ['not with every shop\'s own', 'and with every shop\'s own', 'lists'], ['has not charged a real card yet', 'charges cards', 'cards'], ['Nobody gets an e-mail', 'Everybody gets an e-mail', 'e-mail'], ['no support line', 'a support line', 'support'], ['Ask your accountant', 'We know', 'tax'], ['</footer>', 'Pay 2 % per swipe</footer>', 'a processor or a rate']];
  for (const [a, b, name] of PLANTED) say(html.includes(a) && wrong(html.split(a).join(b)).includes(name), '   control: broken on purpose (' + name + '), it is noticed');
  if (html) {
    const errors = [], b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] }), p = await (await b.newContext({ viewport: { width: 360, height: 780 } })).newPage();
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); p.on('pageerror', e => errors.push(e.message));
    await p.goto('file://' + path.join(ROOT, F));
    const s = await p.evaluate(async () => { const i = document.querySelector('.shot img'); i.loading = 'eager'; i.scrollIntoView(); await i.decode().catch(() => {});
      return { title: document.title, desc: document.querySelector('meta[name=description]').content, h1: document.querySelectorAll('h1').length, canon: document.querySelector('link[rel=canonical]').href, wide: document.documentElement.scrollWidth > innerWidth + 1, img: [i.naturalWidth, i.naturalHeight], alt: i.alt,
        faq: [...document.querySelectorAll('details')].map(d => [d.querySelector('summary').textContent, d.querySelector('p').textContent]), ld: [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap(x => JSON.parse(x.textContent)), links: [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')) }; });
    say(s.title.length <= 60 && s.desc.length >= 110 && s.desc.length <= 160, 'its title and description fit in a search result (' + s.title.length + ', ' + s.desc.length + ')');
    say(!fs.readdirSync(ROOT).filter(f => /\.html$/.test(f) && f !== F).some(f => read(f).includes('<title>' + s.title + '<')), 'no other page has the same title');
    say(s.h1 === 1 && s.canon === 'https://custompos.org/' + F, 'one heading, and its own address');
    say(!s.wide, 'it does not scroll sideways on a phone');
    say(s.img[0] === 1280 && s.img[1] === 832 && s.alt.length > 30, 'the picture is there, as large as the page says, and described');
    const q = s.ld.find(x => x['@type'] === 'FAQPage'), a = s.ld.find(x => x['@type'] === 'SoftwareApplication');
    say(!!q && s.faq.length >= 6 && JSON.stringify(q.mainEntity.map(e => [e.name, e.acceptedAnswer.text])) === JSON.stringify(s.faq), 'search engines get the same answers as the page shows');
    say(!!a && a.offers.price === '0' && !/aggregateRating|review/i.test(JSON.stringify(a)), 'search engines are told it is free, and nothing about ratings nobody gave');
    say(s.links.every(l => { const f = l.split(/[?#]/)[0]; return /^https?:|^\/?$/.test(l) || !f || (fs.existsSync(path.join(ROOT, f)) && site.includes(f)); }), 'every link leads to a page that is published');
    say(!errors.length, 'no console errors ' + errors.join(' ')); await b.close();
  }
  console.log(failed ? '\n' + failed + ' FAILED' : '\nALL PASS'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(2); });
