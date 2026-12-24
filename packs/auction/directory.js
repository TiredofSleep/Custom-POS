/* @website @auction — the public list of auction sites that link to each other, so each one lifts the others in search */
/* ============================================================================================
   Network directory (auction pack) — the light hub that links the sites together (the "webring").

   The open network has no center to visit; discovery happens on Google. The directory is the one small shared
   thing that makes that compound: a public list of participating sites (name, url, feed url, category, region,
   verified). Each site fetches it and renders a "Related auctions" strip of REAL <a href> links to peers — so
   every site links to every other, and that inbound-link graph lifts the whole network's search ranking. It also
   feeds the cross-site discovery page (feedUrls()).

   The rule from the plan: the hub ENRICHES, never carries load. The directory is just published JSON; a site that
   can't reach it falls back to its own cached/seed copy and keeps working. Nothing here holds money or trust power
   — `verified` is set elsewhere (by settlement), and read here only to rank.

   Cross-links are deliberately DOFOLLOW (rel="noopener", never nofollow): passing link equity between members is
   the entire point. Pure and self-contained (own url/host/escape helpers), so it proves in a bare sandbox.

   Loads as CommonJS (module.exports) and, in a browser, as the global HubDirectory.
   ============================================================================================ */
(function (root) {
  "use strict";
  var DIRECTORY = "custompos-auction-directory", VERSION = "0.1";
  var WELL_KNOWN = "/.well-known/custompos-auction.json";

  /* @website @error — a refusal, with the field it is about */
  function DirectoryError(message, path) { this.name = "DirectoryError"; this.message = message; this.path = path; this.code = "DIRECTORY_REFUSED"; }
  DirectoryError.prototype = Object.create(Error.prototype);

  /* @validate — text */
  function isStr(v) { return typeof v === "string"; }
  /* @validate — a web address; nothing else may become a link */
  function isHttpUrl(v) { return isStr(v) && /^https?:\/\/[^\s]+$/.test(v); }
  /* @website @parse — the site a web address belongs to, or null */
  function hostOf(url) { try { return new URL(url).host.toLowerCase(); } catch (e) { return null; } }
  /* @parse — a web address without its trailing slashes */
  function trimEnd(u) { return String(u || "").replace(/\/+$/, ""); }
  /* @render — text made safe to put inside a page */
  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  /* @website @feed — where a site's feed is when it does not say otherwise */
  function defaultFeedUrl(url) { return trimEnd(url) + WELL_KNOWN; }

  /* @website @build — make OUR OWN directory doc from a list of sites. STRICT: a malformed site throws (caught before we
     publish). feedUrl defaults to the site's well-known path; duplicate hosts are refused. */
  function buildDirectory(sites, opts) {
    opts = opts || {};
    if (!Array.isArray(sites)) throw new DirectoryError("sites must be an array", "sites");
    var seen = {};
    var out = sites.map(function (s, i) {
      var p = "sites[" + i + "]";
      if (!s || typeof s !== "object") throw new DirectoryError("a site must be an object", p);
      if (!isStr(s.name) || !s.name.trim()) throw new DirectoryError("name is required", p + ".name");
      if (!isHttpUrl(s.url)) throw new DirectoryError("url must be an http(s) URL", p + ".url");
      var host = hostOf(s.url);
      if (seen[host]) throw new DirectoryError("duplicate host " + host, p + ".url");
      seen[host] = 1;
      var feedUrl = s.feedUrl != null ? s.feedUrl : defaultFeedUrl(s.url);
      if (!isHttpUrl(feedUrl)) throw new DirectoryError("feedUrl must be an http(s) URL", p + ".feedUrl");
      return { host: host, name: String(s.name), url: trimEnd(s.url), feedUrl: feedUrl,
        category: s.category != null ? String(s.category) : "", region: s.region != null ? String(s.region) : "",
        verified: !!s.verified };
    });
    return { directory: DIRECTORY, version: VERSION, generated: opts.generated || new Date().toISOString(), sites: out };
  }

  /* @validate — read an UNTRUSTED directory (fetched from the hub). Never throws: a bad entry is dropped and
     reported, so a site always gets a usable (possibly shorter) list and never crashes on a broken hub. */
  function validateDirectory(doc) {
    var problems = [], sites = [], seen = {};
    if (!doc || typeof doc !== "object") return { ok: false, problems: [{ path: "directory", msg: "not an object" }], sites: [] };
    if (doc.directory !== DIRECTORY) problems.push({ path: "directory", msg: "not a custompos-auction-directory" });
    (Array.isArray(doc.sites) ? doc.sites : []).forEach(function (s, i) {
      var p = "sites[" + i + "]";
      if (!s || typeof s !== "object" || !isStr(s.name) || !s.name.trim() || !isHttpUrl(s.url)) { problems.push({ path: p, msg: "needs a name and a valid url" }); return; }
      var host = hostOf(s.url);
      if (seen[host]) { problems.push({ path: p, msg: "duplicate host " + host }); return; }
      var feedUrl = s.feedUrl != null ? s.feedUrl : defaultFeedUrl(s.url);
      if (!isHttpUrl(feedUrl)) { problems.push({ path: p, msg: "bad feedUrl" }); return; }
      seen[host] = 1;
      sites.push({ host: host, name: String(s.name), url: trimEnd(s.url), feedUrl: feedUrl,
        category: s.category != null ? String(s.category) : "", region: s.region != null ? String(s.region) : "", verified: !!s.verified });
    });
    return { ok: problems.length === 0, problems: problems, sites: sites };
  }

  /* @website @parse — the list of sites from a whole directory or from a bare list */
  function sitesOf(dirOrSites) {
    if (Array.isArray(dirOrSites)) return dirOrSites;
    if (dirOrSites && Array.isArray(dirOrSites.sites)) return dirOrSites.sites;
    return [];
  }

  /* @website @feed — the feed URLs a cross-site discovery page should load. Ties the directory to discover.html. */
  function feedUrls(dirOrSites) {
    return sitesOf(dirOrSites).map(function (s) { return s.feedUrl || defaultFeedUrl(s.url); });
  }

  /* @website — pick the peers THIS site should cross-link to. Excludes self (by host). Ranks: verified first, then
     same category as self, then same region, then by name — deterministic, so the link graph is stable. `self` is a
     url or host; opts.category / opts.region bias the match; opts.limit caps the list (default 6). */
  function relatedTo(dirOrSites, self, opts) {
    opts = opts || {};
    var selfHost = hostOf(self) || String(self || "").toLowerCase();
    var cat = opts.category != null ? String(opts.category) : null;
    var region = opts.region != null ? String(opts.region) : null;
    var peers = sitesOf(dirOrSites).filter(function (s) { return s.host && s.host !== selfHost; });
    peers.sort(function (a, b) {
      if ((!!b.verified) - (!!a.verified)) return (!!b.verified) - (!!a.verified);
      if (cat) { var ac = a.category === cat ? 1 : 0, bc = b.category === cat ? 1 : 0; if (bc - ac) return bc - ac; }
      if (region) { var ar = a.region === region ? 1 : 0, br = b.region === region ? 1 : 0; if (br - ar) return br - ar; }
      return a.name < b.name ? -1 : (a.name > b.name ? 1 : 0);
    });
    var limit = opts.limit != null ? opts.limit : 6;
    return peers.slice(0, limit);
  }

  /* @render — the cross-link strip as crawlable HTML. DOFOLLOW on purpose (rel="noopener", no nofollow): the link
     equity flowing between members is what lifts everyone's ranking. Empty list -> empty string (no bare nav). */
  function renderCrossLinks(related, opts) {
    opts = opts || {};
    var heading = opts.heading != null ? opts.heading : "Related auctions";
    var items = (related || []).filter(function (s) { return s && isHttpUrl(s.url) && s.name; });
    if (!items.length) return "";
    var lis = items.map(function (s) {
      return '<li><a href="' + escHtml(s.url) + '" rel="noopener">' + escHtml(s.name) + "</a>" +
        (s.verified ? ' <span class="v">payments secured</span>' : "") +
        (s.category ? ' <span class="cat">' + escHtml(s.category) + "</span>" : "") + "</li>";
    }).join("");
    return '<nav class="related-auctions" aria-label="' + escHtml(heading) + '"><h2>' + escHtml(heading) + "</h2><ul>" + lis + "</ul></nav>";
  }

  /* A small seed directory: demo data, and the local fallback a site shows when the hub can't be reached. */
  var SAMPLE_DIRECTORY = buildDirectory([
    { name: "Ridgeline Auction Co.", url: "https://ridgeline.example", category: "estate", region: "AR", verified: true },
    { name: "Backroad Estate Sales", url: "https://backroad.example", category: "estate", region: "AR", verified: false },
    { name: "Delta Farm & Equipment", url: "https://deltafarm.example", category: "equipment", region: "AR", verified: true }
  ], { generated: "2026-12-24T00:00:00Z" });

  var api = { DIRECTORY: DIRECTORY, VERSION: VERSION, WELL_KNOWN: WELL_KNOWN, DirectoryError: DirectoryError,
    hostOf: hostOf, buildDirectory: buildDirectory, validateDirectory: validateDirectory,
    feedUrls: feedUrls, relatedTo: relatedTo, renderCrossLinks: renderCrossLinks, escHtml: escHtml,
    SAMPLE_DIRECTORY: SAMPLE_DIRECTORY };
  if (typeof module === "object" && module !== null && module.exports) { module.exports = api; }
  if (root) { root.HubDirectory = api; }
})(typeof window !== "undefined" ? window : null);
