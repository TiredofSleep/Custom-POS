/* @proof @auction @seo — each lot becomes a crawlable page at a stable address, a sold lot stays up as sold and in the sitemap, and hostile lot text cannot break out as script */
/* Static site generator (auction pack): the proofs. Pure Node, no browser.
   The library is packs/auction/sitegen.js — it turns a site's feed into REAL, crawlable static pages so an
   auctioneer's lots are indexed by Google (the SEO precondition for the open-network flywheel). Headline guards:
   P1 (each lot page carries a canonical link, a <title>, and baked JSON-LD Product), P2 (the page URL is a stable
   slug of the lot number), P3 (a SOLD lot becomes a permanent SoldOut "Sold for $X" page, not a live bid),
   P4 (the sitemap lists the index AND every lot, sold ones included — the durable long-tail), P5 (the index links
   every lot internally + an ItemList), P6 (untrusted lot text is escaped into the files — no HTML/script breakout).
   Every proof carries NEGATIVE CONTROLS: a copy of sitegen.js with one rule broken, whose own check must FAIL. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const FILE = path.join(__dirname, '..', 'packs', 'auction', 'sitegen.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const LIB = require(FILE);

function load(src, label) {
  const sandbox = { module: { exports: {} }, console: console, window: undefined, require: undefined };
  vm.runInNewContext(src, sandbox, { filename: label });
  return sandbox.module.exports;
}
const BASE = load(SRC, 'sitegen.base.js');
function mutant(find, repl) {
  const n = SRC.split(find).length - 1;
  if (n !== 1) throw new Error('mutation anchor must occur exactly once in sitegen.js, found ' + n + ': ' + find);
  return load(SRC.replace(find, () => repl), 'sitegen.mutant.js');
}

/* sane() relies only on money() and renderRobots() — plumbing that NONE of the mutations below touch — so every
   broken copy still does this plain work: format a price, and emit a robots.txt that points at the sitemap. */
function sane(F) {
  try {
    return F.money(12500, 'USD') === '$125.00' &&
      /Sitemap: https:\/\/x\.example\/sitemap\.xml/.test(F.renderRobots({ site: { url: 'https://x.example' } }));
  } catch (e) { return false; }
}
function run(check, arg) {
  try { const v = check(arg); return v === true ? { pass: true, why: '' } : { pass: false, why: String(v) }; }
  catch (e) { return { pass: false, why: 'threw ' + (e && e.message) }; }
}
function expectAll(rows) {
  for (const [label, got, want] of rows) {
    if (JSON.stringify(got) !== JSON.stringify(want)) return label + ': got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want);
  }
  return true;
}

let failed = 0, proofs = 0, controls = 0;
function proof(id, title, prevents, check, mutations) {
  proofs++;
  const out = []; let ok = true;
  for (const [name, lib] of [['the library', LIB], ['the unbroken source in a fresh context', BASE]]) {
    const r = run(check, lib);
    if (!r.pass) { ok = false; out.push('      FAILED on ' + name + ': ' + r.why); }
  }
  if (!mutations.length) { ok = false; out.push('      NO NEGATIVE CONTROL: a proof that cannot fail is not evidence'); }
  for (const m of mutations) {
    controls++;
    let F;
    try { F = mutant(m.find, m.repl); } catch (e) { ok = false; out.push('      CONTROL NOT BUILT (' + m.why + '): ' + e.message); continue; }
    if (!sane(F)) { ok = false; out.push('      CONTROL INVALID (' + m.why + '): the broken copy no longer does plain work'); continue; }
    const r = run(check, F);
    if (r.pass) { ok = false; out.push('      CONTROL DID NOT TRIP (' + m.why + '): the check still passed with the rule broken'); }
  }
  if (!ok) failed++;
  console.log((ok ? '\u2713' : '\u2717') + ' P' + id + ' ' + title);
  if (prevents) console.log('    prevents: ' + prevents);
  out.forEach(l => console.log(l));
}

const SITE = { name: 'X Auctions', url: 'https://x.example' };
function openLot(over) { return Object.assign({ lotNo: '1', title: 'A', description: 'd', currentBidCents: 100, currency: 'USD', status: 'open', bidUrl: 'https://x.example/b/1', category: 'decor' }, over || {}); }

proof(1, 'each lot page carries a canonical link, a <title>, and baked JSON-LD Product',
  'JS-rendered, title-less lot pages that Google indexes slowly or not at all',
  (F) => {
    const lot = { lotNo: '7', title: 'Brass Lamp', description: 'nice', currentBidCents: 5000, currency: 'USD', status: 'open', bidUrl: 'https://x.example/bid/7', category: 'decor' };
    const h = F.renderLotPage(lot, SITE, {});
    return expectAll([
      ['canonical to own url', /<link rel="canonical" href="https:\/\/x\.example\/lot\/7\.html">/.test(h), true],
      ['title element', /<title>Lot 7: Brass Lamp \u2014 X Auctions<\/title>/.test(h), true],
      ['meta description', /<meta name="description"/.test(h), true],
      ['jsonld product baked in', h.includes('application/ld+json') && h.includes('"@type":"Product"'), true],
    ]);
  },
  [{ find: '<link rel="canonical" href="\' + escHtml(canonical) + \'">', repl: '<link rel="alternate" href="\' + escHtml(canonical) + \'">', why: 'canonical link downgraded' },
   { find: '"@type": "Product"', repl: '"@type": "Thing"', why: 'not marked up as a Product' }]);

proof(2, 'the page URL is a stable slug of the lot number',
  'unstable or unsafe lot URLs that break inbound links and crawling',
  (F) => expectAll([
    ['spaces to hyphen', F.slug('A 1'), 'a-1'],
    ['symbols stripped', F.slug('Lot #12!'), 'lot-12'],
    ['path', F.lotPath('A 1'), 'lot/a-1.html'],
    ['canonical uses the slug', /href="https:\/\/x\.example\/lot\/a-1\.html"/.test(F.renderLotPage(openLot({ lotNo: 'A 1' }), SITE, {})), true],
  ]),
  [{ find: '.replace(/[^a-z0-9]+/g, "-")', repl: '.replace(/[^a-z0-9]+/g, "_")', why: 'slug separator changed, path no longer matches' }]);

proof(3, 'a SOLD lot becomes a permanent SoldOut "Sold for $X" page, not a live bid',
  'closed lots 404ing or still showing a live bid link instead of a durable sold record',
  (F) => {
    const open = F.renderLotPage(openLot({ lotNo: '1', title: 'A' }), SITE, {});
    const sold = F.renderLotPage(openLot({ lotNo: '2', title: 'B', currentBidCents: 9000, status: 'sold' }), SITE, {});
    return expectAll([
      ['open is InStock', open.includes('schema.org/InStock'), true],
      ['open offers a bid', /class="bid"/.test(open), true],
      ['sold is SoldOut', sold.includes('schema.org/SoldOut'), true],
      ['sold shows "Sold for"', sold.includes('Sold for'), true],
      ['sold has no live bid link', /class="bid"/.test(sold), false],
    ]);
  },
  [{ find: 'sold: "https://schema.org/SoldOut"', repl: 'sold: "https://schema.org/InStock"', why: 'sold lot not marked SoldOut' },
   { find: 'price: "Sold for", note: "This lot has sold."', repl: 'price: "Current bid", note: "This lot has sold."', why: 'sold lot not labelled as sold' }]);

proof(4, 'the sitemap lists the index AND every lot, sold ones included',
  'lots (especially durable sold-lot pages) left out of the sitemap, so Google never finds them',
  (F) => {
    const feed = { site: SITE, lots: [openLot({ lotNo: '1', status: 'open', closeAt: '2026-12-28T19:00:00Z' }), openLot({ lotNo: '2', status: 'sold', closeAt: '2026-12-20T18:00:00Z' })] };
    const sm = F.renderSitemap(feed, { now: '2026-12-23T00:00:00Z' });
    return expectAll([
      ['index url', sm.includes('<loc>https://x.example/</loc>'), true],
      ['open lot url', sm.includes('<loc>https://x.example/lot/1.html</loc>'), true],
      ['sold lot url kept', sm.includes('<loc>https://x.example/lot/2.html</loc>'), true],
      ['one url per page', (sm.match(/<url>/g) || []).length, 3],
    ]);
  },
  [{ find: 'urls.push({ loc: absUrl(base, lotPath(l.lotNo)), mod: iso(l.closeAt) || now });', repl: 'if (l.status !== "sold") urls.push({ loc: absUrl(base, lotPath(l.lotNo)), mod: iso(l.closeAt) || now });', why: 'sold lots dropped from the sitemap' }]);

proof(5, 'the index page links every lot internally, with an ItemList',
  'an index with no crawlable links to the lot pages, so the internal link graph is dead',
  (F) => {
    const feed = { site: SITE, lots: [openLot({ lotNo: '1' }), openLot({ lotNo: '2', status: 'sold' })] };
    const ix = F.renderIndexPage(feed, {});
    return expectAll([
      ['links lot 1', ix.includes('href="lot/1.html"'), true],
      ['links lot 2', ix.includes('href="lot/2.html"'), true],
      ['itemlist markup', ix.includes('"@type":"ItemList"'), true],
    ]);
  },
  [{ find: '<li class="lot"><a href="\' + href + \'">', repl: '<li class="lot"><a href="#">', why: 'index links go nowhere' },
   { find: '"@type": "ItemList"', repl: '"@type": "List"', why: 'not marked up as an ItemList' }]);

proof(6, 'untrusted lot text is escaped into the files — no HTML or script breakout',
  'a lot title or description breaking out of an attribute, the page, or the JSON-LD block',
  (F) => {
    const h = F.renderLotPage(openLot({ lotNo: '1', title: 'A</title><script>bad</script>', description: 'x & y <b>' }), SITE, {});
    return expectAll([
      ['title text escaped', h.includes('&lt;/title&gt;&lt;script&gt;'), true],
      ['no raw script from data', h.includes('<script>bad</script>'), false],
      ['ampersand escaped', h.includes('x &amp; y'), true],
      ['jsonld escapes angle brackets', h.includes('\\u003c'), true],
    ]);
  },
  [{ find: '.replace(/</g, "&lt;")', repl: '.replace(/</g, "<")', why: 'HTML escaping disabled, lot text leaks into markup' },
   { find: 'JSON.stringify(obj).replace(/</g, "', repl: 'JSON.stringify(obj).replace(/ZZZ/g, "', why: 'JSON-LD no longer escapes < , so a title can close the script tag' }]);

proof(7, 'cross-link ("related auctions") footer is baked into the pages when given',
  'the webring links living only in client-side script, invisible to the crawler',
  (F) => {
    const related = [{ name: 'Delta Farm', url: 'https://deltafarm.example' }];
    const withRel = F.renderLotPage(openLot({ lotNo: '1' }), SITE, { related: related });
    const without = F.renderLotPage(openLot({ lotNo: '1' }), SITE, {});
    const idx = F.renderIndexPage({ site: SITE, lots: [openLot({ lotNo: '1' })] }, { related: related });
    return expectAll([
      ['lot page links the peer (crawlable)', withRel.includes('href="https://deltafarm.example"'), true],
      ['index page links the peer too', idx.includes('href="https://deltafarm.example"'), true],
      ['no footer when none given', /related-auctions/.test(without), false],
    ]);
  },
  [{ find: '<li><a href="\' + escHtml(s.url) + \'" rel="noopener">\' + escHtml(s.name) + "</a></li>', repl: '<li><a href="#" rel="noopener">\' + escHtml(s.name) + "</a></li>', why: 'cross-links in the static pages go nowhere' }]);

console.log('\n' + (failed ? '\u2717 ' + failed + ' of ' + proofs : '\u2713 ' + proofs) + ' proofs, ' + controls + ' negative controls, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
