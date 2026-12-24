/* @feed @auction — the Open Auction Feed: strict when it writes a site's own feed, forgiving when it reads somebody else's */
/* ============================================================================================
   Open Auction Feed (shared lib) — the small, frozen interface for an owned network.
   Spec: docs/OPEN-AUCTION-FEED.md. A site publishes a tiny JSON feed of its lots; anyone can run a search site
   over many feeds. No center. The only cost is the hosted card layer, which is also the trust anchor (verified).

   Loads as CommonJS (module.exports) and, in a browser, as the global HubFeed.

   Two postures, on purpose (the engine's "guards at the door" rule):
     - buildFeed() is STRICT: it makes OUR OWN output, so a malformed lot throws (caught early, never shipped).
     - validateFeed()/mergeFeeds() are FORGIVING BUT HONEST: they read UNTRUSTED remote feeds, so a bad lot is
       dropped and reported by id — a hostile or broken feed can never crash a discovery page.
   ============================================================================================ */
(function (root) {
  "use strict";
  var FEED = "custompos-auction", VERSION = "0.1", MAX_CENTS = 100 * 1000 * 1000 * 100;  /* $100,000,000 ceiling */
  var STATUSES = { open: 1, closed: 1, sold: 1 };

  /* @feed @error — a refusal, with the field it is about */
  function FeedError(message, path) { this.name = "FeedError"; this.message = message; this.path = path; this.code = "FEED_REFUSED"; }
  FeedError.prototype = Object.create(Error.prototype);

  /* @validate — text */
  function isStr(v) { return typeof v === "string"; }
  /* @validate — a web address; nothing else may become a link */
  function isHttpUrl(v) { return isStr(v) && /^https?:\/\/[^\s]+$/.test(v); }
  /* @validate — a whole, finite number */
  function isInt(v) { return typeof v === "number" && isFinite(v) && Math.floor(v) === v; }
  /* @feed @parse — the site a web address belongs to, or null */
  function hostOf(url) { try { return new URL(url).host.toLowerCase(); } catch (e) { return null; } }

  /* @feed @build — make a canonical, valid feed from a site's lots. STRICT: throws FeedError on anything malformed. */
  function buildFeed(site, lots, opts) {
    opts = opts || {};
    if (!site || !isStr(site.name) || !site.name.trim()) throw new FeedError("site.name is required", "site.name");
    if (!isHttpUrl(site.url)) throw new FeedError("site.url must be an http(s) URL", "site.url");
    var host = hostOf(site.url);
    if (!Array.isArray(lots)) throw new FeedError("lots must be an array", "lots");
    var cursor = 0;
    var outLots = lots.map(function (l, i) {
      var p = "lots[" + i + "]";
      if (!l || typeof l !== "object") throw new FeedError("a lot must be an object", p);
      if (!isStr(l.lotNo) || !l.lotNo.trim()) throw new FeedError("lotNo is required", p + ".lotNo");
      if (!isStr(l.title) || !l.title.trim()) throw new FeedError("title is required", p + ".title");
      if (!isInt(l.currentBidCents) || l.currentBidCents < 0 || l.currentBidCents > MAX_CENTS) throw new FeedError("currentBidCents must be a whole number of cents in range", p + ".currentBidCents");
      if (!isStr(l.currency) || !/^[A-Z]{3}$/.test(l.currency)) throw new FeedError("currency must be a 3-letter code", p + ".currency");
      if (!STATUSES[l.status]) throw new FeedError("status must be open|closed|sold", p + ".status");
      var bidUrl = l.bidUrl || site.url;
      if (!isHttpUrl(bidUrl)) throw new FeedError("bidUrl must be an http(s) URL", p + ".bidUrl");
      var photos = l.photos == null ? [] : l.photos;
      if (!Array.isArray(photos) || !photos.every(isHttpUrl)) throw new FeedError("photos must be http(s) URLs", p + ".photos");
      if (l.closeAt != null && (!isStr(l.closeAt) || isNaN(Date.parse(l.closeAt)))) throw new FeedError("closeAt must be an ISO date or null", p + ".closeAt");
      var upd = isInt(l.upd) ? l.upd : (i + 1);
      if (upd > cursor) cursor = upd;
      return {
        id: l.id || (host + ":" + l.lotNo), lotNo: String(l.lotNo), title: String(l.title),
        description: l.description != null ? String(l.description) : "", photos: photos.slice(),
        currentBidCents: l.currentBidCents, currency: l.currency, closeAt: l.closeAt != null ? l.closeAt : null,
        status: l.status, bidUrl: bidUrl, category: l.category != null ? String(l.category) : "", upd: upd
      };
    });
    return { feed: FEED, version: VERSION,
      site: { name: String(site.name), url: site.url, verified: !!site.verified },
      generated: opts.generated || new Date().toISOString(),
      cursor: isInt(opts.cursor) ? opts.cursor : cursor, lots: outLots };
  }

  /* @validate — read an UNTRUSTED feed. Never throws. Returns the site, the valid lots, and what was dropped and
     why (by id/index), so a discovery page shows the good lots and can report the bad without crashing. */
  function validateFeed(feed) {
    var problems = [], lots = [];
    if (!feed || typeof feed !== "object") return { ok: false, problems: [{ path: "feed", msg: "not an object" }], site: null, lots: [], cursor: 0 };
    if (feed.feed !== FEED) problems.push({ path: "feed", msg: "not a custompos-auction feed" });
    var site = feed.site && isStr(feed.site.name) && isHttpUrl(feed.site.url)
      ? { name: String(feed.site.name), url: feed.site.url, host: hostOf(feed.site.url), verified: !!feed.site.verified }
      : null;
    if (!site) problems.push({ path: "site", msg: "site.name and a valid site.url are required" });
    (Array.isArray(feed.lots) ? feed.lots : []).forEach(function (l, i) {
      var bad = lotProblem(l);
      if (bad) { problems.push({ path: "lots[" + i + "]" + (l && l.id ? " (" + l.id + ")" : ""), msg: bad }); return; }
      lots.push({ id: String(l.id), lotNo: String(l.lotNo), title: String(l.title), description: l.description != null ? String(l.description) : "",
        photos: Array.isArray(l.photos) ? l.photos.filter(isHttpUrl) : [], currentBidCents: l.currentBidCents, currency: l.currency,
        closeAt: l.closeAt != null ? l.closeAt : null, status: l.status, bidUrl: l.bidUrl, category: l.category != null ? String(l.category) : "", upd: isInt(l.upd) ? l.upd : 0 });
    });
    return { ok: problems.length === 0, problems: problems, site: site, lots: lots, cursor: isInt(feed.cursor) ? feed.cursor : 0 };
  }
  /* @feed @validate — why a lot read from a feed is dropped, in words, or null */
  function lotProblem(l) {
    if (!l || typeof l !== "object") return "not an object";
    if (!isStr(l.id) || l.id.indexOf(":") < 0) return "id must be <host>:<lot> (globally unique)";
    if (!isStr(l.lotNo) || !l.lotNo.trim()) return "missing lotNo";
    if (!isStr(l.title) || !l.title.trim()) return "missing title";
    if (!isInt(l.currentBidCents) || l.currentBidCents < 0) return "currentBidCents not a whole cents amount";
    if (!isStr(l.currency) || !/^[A-Z]{3}$/.test(l.currency)) return "bad currency";
    if (!STATUSES[l.status]) return "bad status";
    if (!isHttpUrl(l.bidUrl)) return "bidUrl must be http(s)";
    return null;
  }

  /* @feed @delta — only the lots that changed after `cursor` (the engine's deltaSince, read-only and outward). */
  function deltaSince(feed, cursor) {
    cursor = isInt(cursor) ? cursor : 0;
    var v = validateFeed(feed);
    return { feed: FEED, version: VERSION, site: feed && feed.site, generated: new Date().toISOString(),
      cursor: v.cursor, lots: v.lots.filter(function (l) { return l.upd > cursor; }) };
  }

  /* @feed @merge — fold many (already-validated) feeds into one lot list, keyed by global id, newest `upd` winning, and
     carry each lot's site + verified so a page can badge and rank it. A lot with no valid site is skipped. */
  function mergeFeeds(validated) {
    var by = {};
    (validated || []).forEach(function (v) {
      if (!v || !v.site) return;
      v.lots.forEach(function (l) {
        var tagged = Object.assign({}, l, { siteName: v.site.name, siteUrl: v.site.url, siteHost: v.site.host, verified: !!v.site.verified });
        var prev = by[l.id];
        if (!prev || l.upd >= prev.upd) by[l.id] = tagged;
      });
    });
    return Object.keys(by).map(function (k) { return by[k]; });
  }

  /* @feed @permission — trust is EXTERNAL. A site is verified only because the HUB's authority list (the settlement-derived
     verified-sites.json from reconcile.js) carries its host — NEVER because the site's own feed says so. Pass the
     validated feeds and the list of hub-verified hosts; this OVERWRITES each site's self-declared `verified` with the
     authoritative answer, so mergeFeeds/search then rank and badge by real settlement. The anti-fraud anchor of the
     network, enforced at the wire and not just in a library nobody is obliged to call. Returns the same array. */
  function authorize(validated, verifiedHosts) {
    var set = {};
    (Array.isArray(verifiedHosts) ? verifiedHosts : []).forEach(function (h) { if (isStr(h) && h.trim()) set[h.trim().toLowerCase()] = 1; });
    (validated || []).forEach(function (v) { if (v && v.site) v.site.verified = !!set[String(v.site.host || "").toLowerCase()]; });
    return validated;
  }

  /* @feed @search — filter + rank. Verified sites first, then open lots, then most-recently-updated. A query matches
     title, description, lotNo, category or site name (all case-folded). `opts.status` and `opts.verifiedOnly` filter. */
  function search(lots, query, opts) {
    opts = opts || {};
    var q = String(query || "").trim().toLowerCase();
    var out = (lots || []).filter(function (l) {
      if (opts.verifiedOnly && !l.verified) return false;
      if (opts.status && l.status !== opts.status) return false;
      if (!q) return true;
      var hay = (l.title + " " + l.description + " " + l.lotNo + " " + l.category + " " + l.siteName).toLowerCase();
      return q.split(/\s+/).every(function (term) { return hay.indexOf(term) >= 0; });
    });
    out.sort(function (a, b) {
      if (!!b.verified - !!a.verified) return (!!b.verified) - (!!a.verified);
      var ao = a.status === "open" ? 1 : 0, bo = b.status === "open" ? 1 : 0; if (bo - ao) return bo - ao;
      return (b.upd || 0) - (a.upd || 0);
    });
    return out;
  }

  /* @feed @seo — one lot as schema.org Product + Offer, so a site's HTML can carry the same data in <script
     type="application/ld+json"> and be indexed by Google for free. The feed stays compact; the HTML carries this.
     availability maps: open -> InStock, sold -> SoldOut, closed -> OutOfStock. Price is dollars as a string. */
  var AVAIL = { open: "https://schema.org/InStock", sold: "https://schema.org/SoldOut", closed: "https://schema.org/OutOfStock" };
  /* @feed @seo — one lot in the form search engines read */
  function toJsonLd(lot) {
    if (!lot || typeof lot !== "object") throw new FeedError("a lot is required", "lot");
    if (!isInt(lot.currentBidCents) || lot.currentBidCents < 0) throw new FeedError("currentBidCents must be whole cents", "currentBidCents");
    var o = { "@context": "https://schema.org", "@type": "Product", name: String(lot.title || ""),
      description: String(lot.description || ""), sku: String(lot.id || lot.lotNo || ""),
      offers: { "@type": "Offer", price: (lot.currentBidCents / 100).toFixed(2), priceCurrency: lot.currency || "USD",
        url: lot.bidUrl || "", availability: AVAIL[lot.status] || "https://schema.org/InStock" } };
    if (Array.isArray(lot.photos) && lot.photos.length) o.image = lot.photos.slice();
    if (lot.closeAt) o.offers.priceValidUntil = lot.closeAt;
    if (lot.category) o.category = String(lot.category);
    return o;
  }

  var api = { FEED: FEED, VERSION: VERSION, MAX_CENTS: MAX_CENTS, FeedError: FeedError,
    hostOf: hostOf, buildFeed: buildFeed, validateFeed: validateFeed, deltaSince: deltaSince, mergeFeeds: mergeFeeds, authorize: authorize, search: search, toJsonLd: toJsonLd };
  if (typeof module === "object" && module !== null && module.exports) { module.exports = api; }
  if (root) { root.HubFeed = api; }
})(typeof window !== "undefined" ? window : null);
