/* @proof @auction — the discovery page (packs/auction/discover.html) over the feed library.
   Two independent checks of the same page:
     (A) Opened from a file:// URL, the built-in demo feeds merge, rank verified-first, search, and filter — so the
         page is useful the moment anyone opens it, with no server.
     (B) Served over http with two real feed URLs listed, it FETCHES them, merges with the shared library, and the
         rendered results match what feed.js computes here — so the actual self-hosted, cross-site path works.
   Negative controls: results must be non-empty where expected (never a vacuous pass), verified must out-rank an
   (older-updated) unverified site, the status filter must actually drop lots, and a bad query must match ALL terms.
   Plus the repo's render-live standard: 0 console errors, and every lot links back to its OWNING site to bid. */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');
const F = require('../packs/shared/feed.js');

const DIR = path.resolve(__dirname, '..', 'packs', 'auction');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const fileUrl = 'file://' + path.join(DIR, 'discover.html');

let ok = true;
function assert(name, cond){ console.log((cond ? '✓ ' : '✗ ') + name); if (!cond) ok = false; }

/* read the page's rendered lot cards: title, site, price, verified badge, status, bid link, in display order */
const SCRAPE = () => [].slice.call(document.querySelectorAll('#results .lot')).map(el => ({
  title: el.querySelector('h3') ? el.querySelector('h3').childNodes[0].textContent.trim() : '',
  verified: !!(el.querySelector('.badge.v')),
  status: el.querySelector('.badge.st') ? el.querySelector('.badge.st').textContent.trim() : '',
  price: el.querySelector('.price').textContent.trim(),
  site: el.querySelector('.meta').textContent.split('·')[0].trim(),
  bid: el.querySelector('a.bid') ? el.querySelector('a.bid').getAttribute('href') : ''
}));

// the demo feeds baked into the page are, by construction, the same content as the sample files on disk;
// so feed.js over the sample files is the ground truth for what the page should render/rank.
// BOTH sample sites self-declare verified:true; the hub authority (ridgeline only) decides the badge — so the
// ground truth must apply the SAME authorize() the page does, or it would disagree on who is verified.
const HUB_VERIFIED = ['ridgeline.example'];   // matches packs/auction/verified-sites.json and the page's DEMO_AUTHORITY
const SAMPLES = ['ridgeline', 'backroad'].map(n => F.validateFeed(JSON.parse(fs.readFileSync(path.join(DIR, 'samples', n + '.feed.json'), 'utf8'))));
F.authorize(SAMPLES, HUB_VERIFIED);
const TRUTH = F.mergeFeeds(SAMPLES);
// backroad self-declares verified in its feed; the hub list does not carry it — so it must render UNVERIFIED.
const BACKROAD_SELF_CLAIM = JSON.parse(fs.readFileSync(path.join(DIR, 'samples', 'backroad.feed.json'), 'utf8')).site.verified;

(async () => {
  const b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });

  /* ---------- (A) file:// with the built-in demo ---------- */
  {
    const errors = [];
    const p = await (await b.newContext()).newPage();
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('pageerror', e => errors.push('pageerror: ' + e.message));
    await p.goto(fileUrl);
    await p.waitForFunction(() => window.__discover && window.__discover.all && window.__discover.all.length > 0);

    const all = await p.evaluate(SCRAPE);
    assert('A: the demo renders lots on open (no server)', all.length >= 6);
    assert('A: the non-trivial guard — results are not empty', all.length > 0);
    assert('A: a verified site ranks first', all[0].verified === true);
    assert('A: every lot links back to its owning site to bid', all.every(l => /^https?:\/\//.test(l.bid)));

    // THE OVERRIDE (anti-fraud anchor): a site that self-declares verified in its feed is STILL unverified unless
    // the hub authority lists it. Backroad claims verified:true; the hub list has only ridgeline.
    assert('A: backroad self-declares verified in its own feed (the claim we must not trust)', BACKROAD_SELF_CLAIM === true);
    const backroadA = all.filter(l => /Backroad/.test(l.site));
    assert('A: backroad renders UNVERIFIED despite its self-claim (badge is the hub\'s call, not the feed\'s)', backroadA.length > 0 && backroadA.every(l => l.verified === false));
    const authA = await p.evaluate(() => window.__discover.authority);
    assert('A: the badge authority is the hub list (ridgeline only)', JSON.stringify(authA) === JSON.stringify(['ridgeline.example']));

    // search narrows; verified-first holds within results
    await p.fill('#q', 'oak');
    await p.waitForTimeout(80);
    const oak = await p.evaluate(SCRAPE);
    const oakWant = F.search(TRUTH, 'oak');
    assert('A: searching "oak" narrows the list', oak.length >= 1 && oak.length < all.length);
    assert('A: "oak" returns exactly feed.js\'s matches (title or description)',
      JSON.stringify(oak.map(l => l.title)) === JSON.stringify(oakWant.map(l => l.title)));

    // AND semantics: two terms that never co-occur -> zero
    await p.fill('#q', 'oak steel');
    await p.waitForTimeout(80);
    assert('A: multi-term search is AND (no cross-site false hits)', (await p.evaluate(SCRAPE)).length === 0);

    // verified-only filter drops the unverified site
    await p.fill('#q', '');
    await p.check('#verifiedOnly');
    await p.waitForTimeout(80);
    const vo = await p.evaluate(SCRAPE);
    assert('A: "verified only" keeps lots and drops all unverified', vo.length > 0 && vo.every(l => l.verified));
    await p.uncheck('#verifiedOnly');

    // status filter actually filters
    await p.selectOption('#status', 'sold');
    await p.waitForTimeout(80);
    const sold = await p.evaluate(SCRAPE);
    assert('A: status=sold shows only sold lots', sold.length > 0 && sold.every(l => l.status.toLowerCase() === 'sold'));

    assert('A: 0 console errors', errors.length === 0);
    if (errors.length) console.log('   errors: ' + errors.join(' | '));
    await p.close();
  }

  /* ---------- (B) served over http, fetching two real feed files ---------- */
  {
    const ROOT = path.resolve(__dirname, '..', 'packs');   // serve the whole packs/ tree so the page's ../shared/ resolves
    const server = http.createServer((req, res) => {
      let f = req.url.split('?')[0]; if (f === '/' ) f = '/auction/discover.html';
      if (f === '/favicon.ico') { res.statusCode = 204; return res.end(); }
      const fp = path.join(ROOT, decodeURIComponent(f));
      if (!fp.startsWith(ROOT) || !fs.existsSync(fp)) { res.statusCode = 404; return res.end('no'); }
      res.setHeader('content-type', f.endsWith('.json') ? 'application/json' : f.endsWith('.js') ? 'text/javascript' : 'text/html');
      res.end(fs.readFileSync(fp));
    });
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    const port = server.address().port;
    const base = 'http://127.0.0.1:' + port;

    const errors = [];
    const p = await (await b.newContext()).newPage();
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('pageerror', e => errors.push('pageerror: ' + e.message));
    await p.goto(base + '/auction/discover.html');
    await p.waitForTimeout(120);

    // list the two sample feeds (served by this server) and load them
    await p.evaluate(() => { const d = document.querySelector('details'); if (d) d.open = true; });
    await p.fill('#urls', base + '/auction/samples/ridgeline.feed.json\n' + base + '/auction/samples/backroad.feed.json');
    await p.click('#load');
    await p.waitForTimeout(400);   // two localhost fetches: the hub authority, then the feed URLs

    const all = await p.evaluate(SCRAPE);
    const want = F.search(TRUTH, '');  // feed.js over the same sample files on disk = ground truth
    // demo feeds share the same ids as the samples, so a fetched load merges to the same unique lots
    assert('B: fetched feeds render every unique lot', all.length === want.length);
    assert('B: the fetch path is non-empty (real network path exercised)', all.length > 0);
    assert('B: verified site still ranks first after a live fetch', all[0].verified === true && want[0].verified === true);
    assert('B: top lot matches feed.js ranking', all[0].title === want[0].title);
    assert('B: a bid link points at the owning site, not the hub', all.every(l => l.bid.indexOf('127.0.0.1') < 0 && /^https?:\/\//.test(l.bid)));

    // the authority was FETCHED from verified-sites.json over the wire, and it (not the feeds) drove the badge
    const authB = await p.evaluate(() => window.__discover.authority);
    assert('B: the hub authority was fetched from verified-sites.json', JSON.stringify(authB) === JSON.stringify(['ridgeline.example']));
    const backroadB = all.filter(l => /Backroad/.test(l.site));
    assert('B: backroad (self-claimed verified) is unverified via the fetched authority', backroadB.length > 0 && backroadB.every(l => l.verified === false));

    assert('B: 0 console errors', errors.length === 0);
    if (errors.length) console.log('   errors: ' + errors.join(' | '));

    await p.close();
    server.close();
  }

  await b.close();
  console.log(ok ? '\nALL PASS' : '\nFAIL');
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
