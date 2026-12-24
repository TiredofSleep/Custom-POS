/* @proof @auction — the publisher site (packs/auction/site.html) over the feed library.
   The "publish" half of the Open Auction Feed: a single auctioneer's own site must (1) show its lots to bidders,
   (2) carry schema.org Product/Offer JSON-LD per lot for free Google indexing, and (3) emit the exact feed the
   shared discovery page reads. This proves all three, and that the emitted feed ROUND-TRIPS: feed.js can validate
   and search it, so publish -> discover actually connects.
   Negative controls: counts must be > 0 (never a vacuous pass); the emitted feed must validate ok:true; the
   JSON-LD price must equal feed.js's own mapping (so a cents/dollars slip can't pass); 0 console errors. */
'use strict';
const path = require('path');
const { chromium } = require('playwright-core');
const F = require('../packs/shared/feed.js');
const url = 'file://' + path.resolve(__dirname, '..', 'packs', 'auction', 'site.html');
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

  // (1) bidder listing
  const cards = await p.evaluate(() => [].slice.call(document.querySelectorAll('#browse .lot')).map(el => ({
    title: el.querySelector('h3').childNodes[0].textContent.trim(),
    status: el.querySelector('.badge').textContent.trim(),
    bidClosed: el.querySelector('.bid').classList.contains('closed'),
    bidHref: el.querySelector('.bid').getAttribute('href')
  })));
  assert('the site lists its lots to bidders', cards.length >= 4);
  assert('non-trivial guard: lots are present', cards.length > 0);
  assert('open lots show a live bid link to this site', cards.some(c => c.status === 'open' && !c.bidClosed && /^https?:\/\//.test(c.bidHref)));
  assert('a sold/closed lot does NOT offer a live bid', cards.some(c => c.status !== 'open' && c.bidClosed));

  // (2) schema.org JSON-LD, one per lot, matching feed.js's own mapping
  const ld = await p.evaluate(() => [].slice.call(document.querySelectorAll('script.ld')).map(s => JSON.parse(s.textContent)));
  const feed = await p.evaluate(() => window.FEED);
  assert('one JSON-LD block per lot', ld.length === feed.lots.length && ld.length > 0);
  assert('each JSON-LD is a schema.org Product with an Offer', ld.every(x => x['@type'] === 'Product' && x.offers && x.offers['@type'] === 'Offer'));
  // cross-check each block against feed.js here (catches a cents-as-dollars slip, wrong availability, etc.)
  const ldMatches = feed.lots.every((l, i) => JSON.stringify(ld[i]) === JSON.stringify(F.toJsonLd(l)));
  assert('every JSON-LD block equals feed.js toJsonLd (price/availability honest)', ldMatches);

  // (3) the emitted feed shown on the Feed tab is the real feed and validates
  const shownText = await p.evaluate(() => document.getElementById('feedJson').textContent);
  let shown = null; try { shown = JSON.parse(shownText); } catch (e) {}
  assert('the Feed tab shows parseable JSON', shown !== null);
  const v = F.validateFeed(shown);
  assert('the emitted feed validates (ok:true, no dropped lots)', v.ok === true && v.lots.length === feed.lots.length);
  assert('the well-known path is shown for hosting', shownText && /custompos-auction\.json/.test(await p.evaluate(() => document.getElementById('wellknown').textContent)));

  // round-trip: publish -> discover. feed.js can merge + search the emitted feed, and find a known lot.
  const found = F.search(F.mergeFeeds([v]), 'oak');
  assert('round-trip: the emitted feed is searchable by an aggregator', found.length >= 1);
  assert('round-trip: a found lot links back to the owning site', found.every(l => l.bidUrl.indexOf('ridgeline.example') >= 0));

  // (4) the static-site generator (sitegen.js): real indexable pages + sitemap for this catalog
  await p.click('#tabSeo');
  await p.waitForTimeout(50);
  const seo = await p.evaluate(() => window.__seo);
  assert('static generator produced index + sitemap + robots', !!(seo && seo.files['index.html'] && seo.files['sitemap.xml'] && seo.files['robots.txt']));
  const lotFiles = Object.keys(seo.files).filter(k => /^lot\/.+\.html$/.test(k));
  assert('one static HTML page per lot', lotFiles.length === feed.lots.length && lotFiles.length > 0);
  assert('sitemap lists the index + every lot (sold included)', (seo.files['sitemap.xml'].match(/<url>/g) || []).length === feed.lots.length + 1);
  assert('a generated lot page carries a canonical link + JSON-LD Product', /rel="canonical"/.test(seo.files[lotFiles[0]]) && seo.files[lotFiles[0]].includes('"@type":"Product"'));
  const framed = await p.evaluate(() => document.getElementById('seoFrame').getAttribute('srcdoc'));
  assert('the Static site tab previews a generated lot page', !!framed && /rel="canonical"/.test(framed));

  // (5) the network directory -> the "Related auctions" cross-link webring (directory.js)
  await p.click('#tabBrowse');
  const related = await p.evaluate(() => window.__related);
  assert('related auctions exclude this site', Array.isArray(related) && related.length > 0 && related.every(s => s.host !== 'ridgeline.example'));
  const relHtml = await p.evaluate(() => document.getElementById('related').innerHTML);
  assert('the related strip renders crawlable, dofollow links', /<a href="https?:\/\//.test(relHtml) && !/nofollow/.test(relHtml));
  assert('cross-links are baked into the generated static pages', seo.files['index.html'].includes('related-auctions') && Object.keys(seo.files).some(k => /^lot\//.test(k) && seo.files[k].includes('related-auctions')));

  assert('0 console errors', errors.length === 0);
  if (errors.length) console.log('   errors: ' + errors.join(' | '));

  await b.close();
  console.log(ok ? '\nALL PASS' : '\nFAIL');
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
