/* @proof @auction @feed — feeds merge by host and lot number with the newest winning, a hostile feed never crashes a page, and only the hub's list can mark a site verified */
/* Open Auction Feed (pack: auction, unit A2): the proofs. Pure Node, no browser.
   The library is packs/shared/feed.js: build a valid feed from a site's lots, validate an UNTRUSTED feed without
   crashing, apply ?since deltas, merge many feeds by global id, and search/rank them (verified first).

   Same discipline as tests/auction-feemath.js. Every proof names the failure it prevents and carries NEGATIVE
   CONTROLS: a copy of feed.js with ONE rule broken, whose own check must FAIL on that copy. Three guards keep the
   controls honest:
     - a mutation's anchor text must occur exactly once in the source (a refactor breaks this test loudly, not silently);
     - a broken copy must still do plain work (build one valid lot, know its own host), so it fails for the rule, not a crash;
     - the unbroken source, loaded the same way as the broken copies, must pass, so a failure is the mutation's doing.
   "A test that cannot fail is not evidence." */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const FILE = path.join(__dirname, '..', 'packs', 'shared', 'feed.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const LIB = require(FILE);

/* ---------- harness ---------- */

/* @proof — loads a copy of the source in a fresh context, as CommonJS. feed.js uses URL, so we hand it URL. */
function load(src, label) {
  const sandbox = { module: { exports: {} }, URL: URL, console: console };
  vm.runInNewContext(src, sandbox, { filename: label });
  return sandbox.module.exports;
}
const BASE = load(SRC, 'feed.base.js');

/* @proof — a copy of the source with one rule broken; the anchor must occur exactly once. */
function mutant(find, repl) {
  const n = SRC.split(find).length - 1;
  if (n !== 1) throw new Error('mutation anchor must occur exactly once in feed.js, found ' + n + ': ' + find);
  return load(SRC.replace(find, () => repl), 'feed.mutant.js');
}

const VALID = { lotNo: '1', title: 't', currentBidCents: 100, currency: 'USD', status: 'open' };
/* @proof — a broken copy must still do plain work untouched by the mutations: build one valid lot, know its host. */
function sane(F) {
  try {
    const f = F.buildFeed({ name: 'A', url: 'https://a.example' }, [Object.assign({}, VALID)]);
    return f.lots.length === 1 && f.version === '0.1' && F.hostOf('https://a.example/x') === 'a.example';
  } catch (e) { return false; }
}

/* @proof — runs one check; true passes, a string (the first mismatch) or a throw fails. */
function run(check, arg) {
  try {
    const v = check(arg);
    return v === true ? { pass: true, why: '' } : { pass: false, why: String(v) };
  } catch (e) { return { pass: false, why: 'threw ' + (e && e.message) }; }
}

/* @proof — compares [label, got, want] rows; returns true or the first mismatch in words. */
function expectAll(rows) {
  for (const [label, got, want] of rows) {
    if (JSON.stringify(got) !== JSON.stringify(want)) return label + ': got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want);
  }
  return true;
}

/* @proof — true when fn is refused with the library's own FeedError (and, if given, names the field). */
function refusal(label, fn, pathHas) {
  try { fn(); } catch (e) {
    if (!e || e.code !== 'FEED_REFUSED') return label + ' threw something other than a refusal: ' + (e && e.message);
    if (pathHas && String(e.path).indexOf(pathHas) < 0) return label + ' was refused on the wrong field: ' + e.path;
    return true;
  }
  return label + ' was ACCEPTED';
}

let failed = 0, proofs = 0, controls = 0;

/* @proof — one proof: the real module and the unbroken copy pass, every broken copy fails (and stays sane). */
function proof(id, title, prevents, check, mutations) {
  proofs++;
  const out = [];
  let ok = true;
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
    if (r.pass) { ok = false; out.push('      NEGATIVE CONTROL DID NOT FAIL: ' + m.why); }
    else out.push('      control failed, as it must: ' + m.why + '  [' + r.why.slice(0, 160) + ']');
  }
  console.log((ok ? '✓' : '✗') + ' P' + id + '  ' + title);
  console.log('      prevents: ' + prevents);
  out.forEach((l) => console.log(l));
  if (!ok) failed++;
}

/* ---------- fixtures (made-up, name-free) ---------- */
const SITE_A = { name: 'Site A', url: 'https://a.example', verified: true };
const SITE_B = { name: 'Site B', url: 'https://b.example', verified: false };
const lot = (o) => Object.assign({ lotNo: '1', title: 'thing', currentBidCents: 100, currency: 'USD', status: 'open' }, o);

/* ======================================================================== */

/* P1 — a lot's id is host + ':' + lotNo (so two sites' lot "101" never collide), and cursor is the max upd. */
proof(1, 'buildFeed makes globally-unique ids (host:lotNo) and a cursor = max upd',
  'two sites colliding on the same lot number, or a stale cursor that never advances the delta',
  (F) => {
    const f = F.buildFeed(SITE_A, [lot({ lotNo: '101', upd: 7 }), lot({ lotNo: '102', upd: 42 })]);
    return expectAll([
      ['id is host-qualified', f.lots[0].id, 'a.example:101'],
      ['ids are distinct per lotNo', f.lots[1].id, 'a.example:102'],
      ['cursor is the max upd', f.cursor, 42],
      ['a different host yields a different id for the same lotNo', F.buildFeed(SITE_B, [lot({ lotNo: '101', upd: 1 })]).lots[0].id, 'b.example:101']
    ]);
  },
  [
    { why: 'ids drop the host, so two sites collide on lot "101"', find: 'id: l.id || (host + ":" + l.lotNo),', repl: 'id: l.id || (l.lotNo),' },
    { why: 'cursor never advances past zero', find: 'if (upd > cursor) cursor = upd;', repl: 'if (false) cursor = upd;' }
  ]);

/* P2 — buildFeed is STRICT on our own output: it refuses a malformed lot rather than ship it. */
proof(2, 'buildFeed refuses malformed lots (missing title, bad cents, bad status, non-http bidUrl)',
  'a broken feed leaving the building and poisoning every aggregator that reads it',
  (F) => {
    const cases = [
      ['no title', () => F.buildFeed(SITE_A, [lot({ title: '' })]), 'title'],
      ['fractional cents', () => F.buildFeed(SITE_A, [lot({ currentBidCents: 100.5 })]), 'currentBidCents'],
      ['negative cents', () => F.buildFeed(SITE_A, [lot({ currentBidCents: -1 })]), 'currentBidCents'],
      ['unknown status', () => F.buildFeed(SITE_A, [lot({ status: 'pending' })]), 'status'],
      ['javascript: bidUrl', () => F.buildFeed(SITE_A, [lot({ bidUrl: 'javascript:alert(1)' })]), 'bidUrl'],
      ['non-http photo', () => F.buildFeed(SITE_A, [lot({ photos: ['ftp://x/y.jpg'] })]), 'photos'],
      ['bad site url', () => F.buildFeed({ name: 'X', url: 'not-a-url' }, [lot({})]), 'site.url']
    ];
    const broken = [];
    for (const [l, fn, p] of cases) { const r = refusal(l, fn, p); if (r !== true) broken.push(r); }
    return broken.length ? broken.join('; ') : true;
  },
  [
    { why: 'a lot with no title ships', find: 'if (!isStr(l.title) || !l.title.trim()) throw new FeedError("title is required", p + ".title");', repl: 'if (false) throw new FeedError("title is required", p + ".title");' },
    { why: 'fractional/negative cents ship', find: 'if (!isInt(l.currentBidCents) || l.currentBidCents < 0 || l.currentBidCents > MAX_CENTS) throw new FeedError("currentBidCents must be a whole number of cents in range", p + ".currentBidCents");', repl: 'if (false) throw new FeedError("x", p + ".currentBidCents");' },
    { why: 'an unknown status ships', find: 'if (!STATUSES[l.status]) throw new FeedError("status must be open|closed|sold", p + ".status");', repl: 'if (false) throw new FeedError("x", p + ".status");' },
    { why: 'a javascript: bidUrl ships', find: 'if (!isHttpUrl(bidUrl)) throw new FeedError("bidUrl must be an http(s) URL", p + ".bidUrl");', repl: 'if (false) throw new FeedError("x", p + ".bidUrl");' }
  ]);

/* P3 — validateFeed reads an UNTRUSTED feed: it drops bad lots and reports them, keeps good ones, and NEVER throws
   on garbage. A hostile or broken remote feed can never crash a discovery page. */
proof(3, 'validateFeed drops bad lots (reporting them), keeps good ones, and never throws on garbage',
  'one malformed remote lot taking down the whole search page, or a colon-less id silently colliding',
  (F) => {
    const feed = { feed: 'custompos-auction', version: '0.1', site: { name: 'A', url: 'https://a.example' }, cursor: 9,
      lots: [
        { id: 'a.example:1', lotNo: '1', title: 'good', currentBidCents: 100, currency: 'USD', status: 'open', bidUrl: 'https://a.example/1', upd: 9 },
        { id: 'nocolon', lotNo: '2', title: 'bad id', currentBidCents: 100, currency: 'USD', status: 'open', bidUrl: 'https://a.example/2', upd: 8 },
        { id: 'a.example:3', lotNo: '3', title: '', currentBidCents: 100, currency: 'USD', status: 'open', bidUrl: 'https://a.example/3', upd: 7 }
      ] };
    const v = F.validateFeed(feed);
    const wrong = F.validateFeed({ feed: 'something-else', version: '0.1', site: { name: 'A', url: 'https://a.example' }, lots: [] });
    return expectAll([
      ['only the good lot is kept', v.lots.map((l) => l.id), ['a.example:1']],
      ['the two bad lots are reported', v.problems.length, 2],
      ['a wrong feed type is rejected', wrong.ok, false],
      ['...and the reason names the feed field', wrong.problems.some((p) => p.path === 'feed'), true],
      ['garbage never throws: null', F.validateFeed(null).ok, false],
      ['garbage never throws: a number', F.validateFeed(123).ok, false],
      ['garbage never throws: lots not an array', Array.isArray(F.validateFeed({ feed: 'custompos-auction', site: { name: 'A', url: 'https://a.example' }, lots: 'x' }).lots), true]
    ]);
  },
  [
    { why: 'a colon-less (collidable) id is accepted', find: 'if (!isStr(l.id) || l.id.indexOf(":") < 0) return "id must be <host>:<lot> (globally unique)";', repl: 'if (false) return "x";' },
    { why: 'a wrong feed type is not flagged', find: 'if (feed.feed !== FEED) problems.push({ path: "feed", msg: "not a custompos-auction feed" });', repl: 'if (false) problems.push({ path: "feed", msg: "x" });' },
    { why: 'garbage input crashes the page', find: 'if (!feed || typeof feed !== "object") return { ok: false, problems: [{ path: "feed", msg: "not an object" }], site: null, lots: [], cursor: 0 };', repl: 'if (false) return { ok: false, problems: [], site: null, lots: [], cursor: 0 };' }
  ]);

/* P4 — deltaSince returns only lots strictly newer than the held cursor (the engine's delta, read-only and outward). */
proof(4, 'deltaSince returns only lots with upd > cursor',
  'a client re-pulling lots it already has, or missing the boundary lot',
  (F) => {
    const feed = F.buildFeed(SITE_A, [lot({ lotNo: '1', upd: 1 }), lot({ lotNo: '2', upd: 2 }), lot({ lotNo: '3', upd: 3 })]);
    const d = F.deltaSince(feed, 2);
    return expectAll([
      ['only the strictly-newer lot comes back', d.lots.map((l) => l.id), ['a.example:3']],
      ['since 0 returns all', F.deltaSince(feed, 0).lots.length, 3],
      ['since the top returns none', F.deltaSince(feed, 3).lots.length, 0]
    ]);
  },
  [
    { why: 'the boundary lot (upd == cursor) is re-sent every time', find: 'return l.upd > cursor;', repl: 'return l.upd >= cursor;' }
  ]);

/* P5 — mergeFeeds keys on the global id, the newest upd wins, and each lot carries its site + verified flag. */
proof(5, 'mergeFeeds dedupes by id (newest upd wins) and carries site + verified onto each lot',
  'a stale price shadowing a fresh one, or losing the verified badge a page ranks by',
  (F) => {
    const older = F.validateFeed(F.buildFeed(SITE_A, [lot({ lotNo: '1', title: 'old', currentBidCents: 300, upd: 3 })]));
    const newer = F.validateFeed(F.buildFeed(SITE_A, [lot({ lotNo: '1', title: 'new', currentBidCents: 500, upd: 5 })]));
    const merged = F.mergeFeeds([older, newer]);
    return expectAll([
      ['one lot after merge', merged.length, 1],
      ['the newest upd wins the price', merged[0].currentBidCents, 500],
      ['...and the title', merged[0].title, 'new'],
      ['the verified flag rides along', merged[0].verified, true],
      ['the site name rides along', merged[0].siteName, 'Site A']
    ]);
  },
  [
    { why: 'the older snapshot shadows the newer one', find: 'if (!prev || l.upd >= prev.upd) by[l.id] = tagged;', repl: 'if (!prev || l.upd <= prev.upd) by[l.id] = tagged;' },
    { why: 'the verified badge is dropped in the merge', find: 'verified: !!v.site.verified })', repl: 'verified: false })' }
  ]);

/* P6 — search ranks verified sites first (whatever the recency) and matches ALL query terms, not any. */
proof(6, 'search ranks verified-first and requires every query term to match',
  'an unverified (possibly spam) lot outranking a verified one, or a loose OR-match flooding results',
  (F) => {
    const vf = F.validateFeed(F.buildFeed(SITE_A, [lot({ lotNo: '1', title: 'antique oak dresser', upd: 1 })]));   /* verified, older */
    const uf = F.validateFeed(F.buildFeed(SITE_B, [lot({ lotNo: '9', title: 'steel office desk', upd: 9 })]));      /* unverified, newer */
    const all = F.mergeFeeds([vf, uf]);
    return expectAll([
      ['verified comes first despite being older', F.search(all, '')[0].verified, true],
      ['every term must match (AND)', F.search(all, 'oak steel').length, 0],
      ['a real two-term query still finds its lot', F.search(all, 'oak dresser').map((l) => l.lotNo), ['1']],
      ['empty query returns everything', F.search(all, '').length, 2]
    ]);
  },
  [
    { why: 'verified sites lose their ranking priority', find: 'if (!!b.verified - !!a.verified) return (!!b.verified) - (!!a.verified);', repl: 'if (false) return (!!b.verified) - (!!a.verified);' },
    { why: 'a loose OR-match floods results with half-hits', find: 'return q.split(/\\s+/).every(function (term) { return hay.indexOf(term) >= 0; });', repl: 'return q.split(/\\s+/).some(function (term) { return hay.indexOf(term) >= 0; });' }
  ]);

/* P7 — search honours the verifiedOnly and status filters. */
proof(7, 'search filters by verifiedOnly and by status',
  'a "verified only" view leaking unverified lots, or a status filter showing closed/sold lots as live',
  (F) => {
    const vf = F.validateFeed(F.buildFeed(SITE_A, [lot({ lotNo: '1', status: 'open', upd: 1 })]));
    const uf = F.validateFeed(F.buildFeed(SITE_B, [lot({ lotNo: '2', status: 'sold', upd: 2 })]));
    const all = F.mergeFeeds([vf, uf]);
    return expectAll([
      ['verifiedOnly keeps only verified lots', F.search(all, '', { verifiedOnly: true }).map((l) => l.id), ['a.example:1']],
      ['status:sold keeps only sold lots', F.search(all, '', { status: 'sold' }).map((l) => l.id), ['b.example:2']],
      ['no filter keeps both', F.search(all, '').length, 2]
    ]);
  },
  [
    { why: 'verifiedOnly leaks unverified lots', find: 'if (opts.verifiedOnly && !l.verified) return false;', repl: 'if (false) return false;' },
    { why: 'the status filter is ignored', find: 'if (opts.status && l.status !== opts.status) return false;', repl: 'if (false) return false;' }
  ]);

/* P8 — toJsonLd renders a lot as schema.org Product+Offer: dollars (not cents), the right availability, image+url. */
proof(8, 'toJsonLd maps a lot to schema.org Product/Offer (dollars, availability, url, image)',
  'a wrong price (cents shown as dollars) or availability getting indexed by Google against a real listing',
  (F) => {
    const open = F.toJsonLd({ id: 'a.example:1', title: 'Oak Dresser', description: 'nice', currentBidCents: 12500, currency: 'USD', status: 'open', bidUrl: 'https://a.example/1', photos: ['https://a.example/1.jpg'], closeAt: '2026-12-28T19:00:00Z', category: 'furniture' });
    const sold = F.toJsonLd({ id: 'a.example:2', title: 'x', currentBidCents: 9000, currency: 'USD', status: 'sold', bidUrl: 'https://a.example/2' });
    return expectAll([
      ['type is Product', open['@type'], 'Product'],
      ['price is dollars with cents, as a string', open.offers.price, '125.00'],
      ['currency carried', open.offers.priceCurrency, 'USD'],
      ['offer url is the bid url', open.offers.url, 'https://a.example/1'],
      ['open maps to InStock', open.offers.availability, 'https://schema.org/InStock'],
      ['sold maps to SoldOut', sold.offers.availability, 'https://schema.org/SoldOut'],
      ['image carried from photos', open.image, ['https://a.example/1.jpg']],
      ['closeAt becomes priceValidUntil', open.offers.priceValidUntil, '2026-12-28T19:00:00Z']
    ]);
  },
  [
    { why: 'cents are shown as dollars (100x overprice)', find: 'price: (lot.currentBidCents / 100).toFixed(2),', repl: 'price: (lot.currentBidCents).toFixed(2),' },
    { why: 'a sold lot is advertised as in stock', find: 'var AVAIL = { open: "https://schema.org/InStock", sold: "https://schema.org/SoldOut", closed: "https://schema.org/OutOfStock" };', repl: 'var AVAIL = { open: "https://schema.org/InStock", sold: "https://schema.org/InStock", closed: "https://schema.org/OutOfStock" };' }
  ]);

/* P9 — authorize() makes `verified` come from the HUB's list, never the site's own feed: it OVERWRITES the
   self-declared flag (down if the hub doesn't list the host, up if it does), case-insensitively. */
proof(9, 'authorize overwrites self-declared verified with the hub authority (the anti-fraud anchor at the wire)',
  'any site flipping its own feed to verified:true and getting the "payments secured" badge + top ranking for free',
  (F) => {
    const va = F.validateFeed(F.buildFeed(SITE_A, [lot({ lotNo: '1', title: 'x', upd: 1 })]));   /* self-claims verified:true */
    const vb = F.validateFeed(F.buildFeed(SITE_B, [lot({ lotNo: '2', title: 'y', upd: 2 })]));   /* self-claims verified:false */
    F.authorize([va, vb], ['b.example']);   /* the hub lists ONLY b.example */
    const merged = F.mergeFeeds([va, vb]);
    const byHost = {}; merged.forEach((l) => { byHost[l.siteHost] = l.verified; });
    const vc = F.validateFeed(F.buildFeed({ name: 'C', url: 'https://C.EXAMPLE', verified: false }, [lot({ lotNo: '3', title: 'z' })]));
    F.authorize([vc], ['c.example']);
    return expectAll([
      ['a self-declared-verified site NOT on the hub list is forced unverified', va.site.verified, false],
      ['a site ON the hub list is verified even though its feed said false', vb.site.verified, true],
      ['the authoritative flag rides onto merged lots', byHost['b.example'], true],
      ['the overridden self-claim rides onto merged lots too', byHost['a.example'], false],
      ['host matching is case-insensitive', vc.site.verified, true]
    ]);
  },
  [
    { why: 'self-claim is kept (ORed) instead of overwritten', find: 'v.site.verified = !!set[String(v.site.host || "").toLowerCase()];', repl: 'v.site.verified = v.site.verified || !!set[String(v.site.host || "").toLowerCase()];' },
    { why: 'the hub list is ignored (verified never granted)', find: 'v.site.verified = !!set[String(v.site.host || "").toLowerCase()];', repl: 'v.site.verified = false;' }
  ]);

/* ---------- verdict ---------- */
console.log('\n' + proofs + ' proofs, ' + controls + ' negative controls' + (failed ? ': ' + failed + ' FAILED' : ', every control seen failing'));
console.log(failed ? 'FAIL' : 'ALL PASS');
process.exit(failed ? 1 : 0);
