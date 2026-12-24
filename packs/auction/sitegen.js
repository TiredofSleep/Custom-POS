/* @website @seo @auction — a plain page for every lot, plus the index and site map, so a search engine sees an auction before it closes */
/* ============================================================================================
   Static site generator (auction pack) — turns a site's feed into REAL, Google-indexable pages.

   Why this exists: a self-hosted auctioneer site that renders lots with JavaScript on one URL is indexed slowly
   and unreliably, and auctions are time-bound — a lot can close before Google ever sees it. This library emits
   plain static HTML the crawler reads immediately:
     - ONE page per lot, at its own stable URL, with <title>, meta description, a canonical link, OpenGraph, and
       baked-in schema.org JSON-LD (Product + Offer + BreadcrumbList) — not injected by script.
     - an index page that links every lot (internal links the crawler follows).
     - a sitemap.xml listing every page with a lastmod, and a robots.txt that points at it.
     - SOLD lots become PERMANENT "sold for $X" pages (availability SoldOut), kept in the sitemap — durable
       long-tail search traffic ("what did a <thing> sell for at auction") that also bootstraps a new domain.

   Pure and self-contained: generate() returns a { path: contents } map and writes nothing; it has its own HTML
   helpers and its own JSON-LD (mirroring feed.js's toJsonLd shape) so it can be proven in a bare sandbox. The
   bottom-of-file CLI (`node sitegen.js <feed.json> <outdir> [--base https://host]`) is the thing that writes files.

   Loads as CommonJS (module.exports) and, in a browser, as the global HubSiteGen.
   ============================================================================================ */
(function (root) {
  "use strict";
  var VERSION = "0.1";
  var AVAIL = { open: "https://schema.org/InStock", sold: "https://schema.org/SoldOut", closed: "https://schema.org/OutOfStock" };
  var SYM = { USD: "$", CAD: "$", AUD: "$", NZD: "$", GBP: "\u00a3", EUR: "\u20ac", JPY: "\u00a5" };

  /* @validate — text */
  function isStr(v) { return typeof v === "string"; }
  /* @validate — a web address; nothing else may become a link */
  function isHttpUrl(v) { return isStr(v) && /^https?:\/\/[^\s]+$/.test(v); }

  /* HTML/XML escaping — the whole point is that untrusted lot text (titles, descriptions) lands in static files,
     so every value is escaped at the boundary. `<` becomes an entity (and \u003c inside JSON-LD) so no lot text can
     break out of an attribute, an element, or the <script type="application/ld+json"> block. */
  /* @website @render — lot text made safe for a page, so nobody's title can break out of it */
  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  /* @website @render — lot text made safe for the site map */
  function escXml(s) { return escHtml(s); }
  /* @website @seo — search-engine data made safe inside a script tag */
  function jsonLd(obj) { return JSON.stringify(obj).replace(/</g, "\\u003c"); }

  /* @website @parse — a lot number as part of a web address */
  function slug(lotNo) {
    var s = String(lotNo == null ? "" : lotNo).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    return s || "lot";
  }
  /* @website — where a lot's page lives */
  function lotPath(lotNo) { return "lot/" + slug(lotNo) + ".html"; }
  /* @parse — a web address without its trailing slashes */
  function trimEnd(u) { return String(u || "").replace(/\/+$/, ""); }
  /* @website @parse — a full address from the site's own and a path */
  function absUrl(base, p) { base = trimEnd(base); return p ? base + "/" + String(p).replace(/^\/+/, "") : base + "/"; }

  /* @render @money — whole cents in the feed's currency */
  function money(cents, cur) {
    cur = cur || "USD";
    var n = (Number(cents) || 0) / 100, sym = SYM[cur];
    return sym ? sym + n.toFixed(2) : n.toFixed(2) + " " + cur;
  }
  /* @render — text cut to a length, on one line */
  function clip(s, n) { s = String(s == null ? "" : s).replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).trim() + "\u2026" : s; }
  /* @clock @parse — a date in standard form, or null when it is not one */
  function iso(d) { var t = Date.parse(d); return isNaN(t) ? null : new Date(t).toISOString(); }

  /* @website @auction — what the price is called while a lot is open, sold or closed */
  function statusWords(status) {
    if (status === "sold") return { price: "Sold for", note: "This lot has sold." };
    if (status === "closed") return { price: "Final bid", note: "Bidding has closed." };
    return { price: "Current bid", note: "" };
  }

  /* @website @seo — one lot as schema.org Product + Offer (same shape as feed.js's toJsonLd, inlined so this file stands
     alone). availability: open -> InStock, sold -> SoldOut, closed -> OutOfStock; price is dollars as a string. */
  function lotJsonLd(lot, canonical) {
    var o = { "@context": "https://schema.org", "@type": "Product", name: String(lot.title || ""),
      description: String(lot.description || ""), sku: String(lot.id || lot.lotNo || ""),
      offers: { "@type": "Offer", price: ((Number(lot.currentBidCents) || 0) / 100).toFixed(2),
        priceCurrency: lot.currency || "USD", url: canonical,
        availability: AVAIL[lot.status] || "https://schema.org/InStock" } };
    var photos = (lot.photos || []).filter(isHttpUrl);
    if (photos.length) o.image = photos.slice();
    if (lot.closeAt) o.offers.priceValidUntil = lot.closeAt;
    if (lot.category) o.category = String(lot.category);
    return o;
  }
  /* @website @seo — the site, category and lot trail that search results show above a link */
  function breadcrumbJsonLd(base, siteName, lot, canonical) {
    var items = [{ "@type": "ListItem", position: 1, name: siteName, item: absUrl(base, "") }];
    if (lot.category) items.push({ "@type": "ListItem", position: 2, name: String(lot.category) });
    items.push({ "@type": "ListItem", position: items.length + 1, name: "Lot " + lot.lotNo + ": " + String(lot.title), item: canonical });
    return { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items };
  }

  /* @website — a crawlable "Related auctions" footer baked into each page (opts.related = [{name,url}], typically
     from HubDirectory.relatedTo). DOFOLLOW links: the point is to pass link equity between network sites. */
  function relatedFooter(opts) {
    var items = ((opts && opts.related) || []).filter(function (s) { return s && isHttpUrl(s.url) && s.name; });
    if (!items.length) return "";
    var lis = items.map(function (s) { return '<li><a href="' + escHtml(s.url) + '" rel="noopener">' + escHtml(s.name) + "</a></li>"; }).join("");
    return '<nav class="related-auctions" aria-label="Related auctions"><h2>Related auctions</h2><ul>' + lis + "</ul></nav>";
  }

  /* @website @render — the full static HTML for one lot. Everything a crawler needs is in the markup, not in a script run. */
  function renderLotPage(lot, site, opts) {
    opts = opts || {};
    var base = trimEnd(opts.baseUrl || (site && site.url) || "");
    var siteName = opts.siteName || (site && site.name) || "Auction";
    var canonical = absUrl(base, lotPath(lot.lotNo));
    var w = statusWords(lot.status);
    var desc = clip(lot.description || (siteName + " \u2014 lot " + lot.lotNo + ": " + lot.title), 155);
    var photos = (lot.photos || []).filter(isHttpUrl);
    var priceLine = '<p class="price"><span class="lbl">' + escHtml(w.price) + '</span> ' + escHtml(money(lot.currentBidCents, lot.currency)) + '</p>';
    var action = lot.status === "open" && isHttpUrl(lot.bidUrl)
      ? '<p><a class="bid" href="' + escHtml(lot.bidUrl) + '" rel="noopener">Place bid</a></p>'
      : (w.note ? '<p class="note">' + escHtml(w.note) + '</p>' : "");
    var head = [
      "<!doctype html>", '<html lang="en">', "<head>", '<meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width, initial-scale=1">',
      "<title>" + escHtml("Lot " + lot.lotNo + ": " + lot.title + " \u2014 " + siteName) + "</title>",
      '<meta name="description" content="' + escHtml(desc) + '">',
      '<link rel="canonical" href="' + escHtml(canonical) + '">',
      '<meta property="og:type" content="product">',
      '<meta property="og:title" content="' + escHtml("Lot " + lot.lotNo + ": " + lot.title) + '">',
      '<meta property="og:description" content="' + escHtml(desc) + '">',
      '<meta property="og:url" content="' + escHtml(canonical) + '">',
      (photos.length ? '<meta property="og:image" content="' + escHtml(photos[0]) + '">' : ""),
      '<script type="application/ld+json">' + jsonLd(lotJsonLd(lot, canonical)) + "<\/script>",
      '<script type="application/ld+json">' + jsonLd(breadcrumbJsonLd(base, siteName, lot, canonical)) + "<\/script>",
      "</head>"
    ].filter(Boolean).join("\n");
    var body = [
      "<body>",
      '<nav class="crumbs"><a href="' + escHtml(absUrl(base, "")) + '">' + escHtml(siteName) + "</a> \u203a " +
        (lot.category ? escHtml(lot.category) + " \u203a " : "") + "Lot " + escHtml(lot.lotNo) + "</nav>",
      "<main>",
      "<h1>" + escHtml(lot.title) + "</h1>",
      '<p class="meta">Lot ' + escHtml(lot.lotNo) + (lot.category ? " \u00b7 " + escHtml(lot.category) : "") +
        ' \u00b7 <span class="status">' + escHtml(lot.status) + "</span></p>",
      photos.map(function (u) { return '<img src="' + escHtml(u) + '" alt="' + escHtml(lot.title) + '" loading="lazy">'; }).join("\n"),
      priceLine, action,
      (lot.description ? '<p class="desc">' + escHtml(lot.description) + "</p>" : ""),
      '<p class="back"><a href="' + escHtml(absUrl(base, "")) + '">\u2190 All lots at ' + escHtml(siteName) + "</a></p>",
      relatedFooter(opts),
      "</main>", "</body>", "</html>"
    ].filter(Boolean).join("\n");
    return head + "\n" + body + "\n";
  }

  /* @website @render — the catalog page: links every lot (the internal links a crawler follows) + an ItemList. */
  function renderIndexPage(feed, opts) {
    opts = opts || {};
    var site = (feed && feed.site) || {};
    var base = trimEnd(opts.baseUrl || site.url || "");
    var siteName = opts.siteName || site.name || "Auction";
    var lots = (feed && feed.lots) || [];
    var rows = lots.map(function (l) {
      var href = escHtml(lotPath(l.lotNo));
      var w = statusWords(l.status);
      return '<li class="lot"><a href="' + href + '">' + escHtml("Lot " + l.lotNo + ": " + l.title) + "</a>" +
        ' <span class="badge">' + escHtml(l.status) + "</span>" +
        ' <span class="price">' + escHtml(w.price) + " " + escHtml(money(l.currentBidCents, l.currency)) + "</span></li>";
    }).join("\n");
    var itemList = { "@context": "https://schema.org", "@type": "ItemList",
      itemListElement: lots.map(function (l, i) { return { "@type": "ListItem", position: i + 1, url: absUrl(base, lotPath(l.lotNo)), name: "Lot " + l.lotNo + ": " + String(l.title) }; }) };
    return [
      "<!doctype html>", '<html lang="en">', "<head>", '<meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width, initial-scale=1">',
      "<title>" + escHtml(siteName + " \u2014 current lots") + "</title>",
      '<meta name="description" content="' + escHtml(clip(lots.length + " lots at " + siteName, 155)) + '">',
      '<link rel="canonical" href="' + escHtml(absUrl(base, "")) + '">',
      '<script type="application/ld+json">' + jsonLd(itemList) + "<\/script>",
      "</head>", "<body>",
      "<h1>" + escHtml(siteName) + "</h1>",
      '<p class="sub">' + escHtml(lots.length + " lots") + "</p>",
      '<ul class="lots">', rows, "</ul>",
      relatedFooter(opts),
      "</body>", "</html>", ""
    ].join("\n");
  }

  /* @website @seo — every page with a lastmod; SOLD and closed lots stay in it (that is the durable long-tail). */
  function renderSitemap(feed, opts) {
    opts = opts || {};
    var site = (feed && feed.site) || {};
    var base = trimEnd(opts.baseUrl || site.url || "");
    var now = iso(opts.now) || new Date().toISOString();
    var urls = [{ loc: absUrl(base, ""), mod: now }];
    ((feed && feed.lots) || []).forEach(function (l) {
      urls.push({ loc: absUrl(base, lotPath(l.lotNo)), mod: iso(l.closeAt) || now });
    });
    var body = urls.map(function (u) {
      return "  <url><loc>" + escXml(u.loc) + "</loc><lastmod>" + escXml(u.mod) + "</lastmod></url>";
    }).join("\n");
    return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + body + "\n</urlset>\n";
  }

  /* @website @seo — let every crawler in, and point it at the site map */
  function renderRobots(feed, opts) {
    opts = opts || {};
    var base = trimEnd(opts.baseUrl || (feed && feed.site && feed.site.url) || "");
    return "User-agent: *\nAllow: /\nSitemap: " + absUrl(base, "sitemap.xml") + "\n";
  }

  /* @website @build — the whole static site as a { path: contents } map. Forgiving (never throws on lot content): a lot
     with no lotNo or title is skipped and reported; colliding slugs get a numeric suffix. Writes nothing itself. */
  function generate(feed, opts) {
    opts = opts || {};
    var warnings = [];
    var site = (feed && feed.site) || {};
    var base = trimEnd(opts.baseUrl || site.url || "");
    if (!base) warnings.push("no base URL (pass opts.baseUrl or feed.site.url) \u2014 canonical links will be relative");
    var raw = (feed && Array.isArray(feed.lots)) ? feed.lots : [];
    if (!feed || !Array.isArray(feed.lots)) warnings.push("feed.lots is not an array \u2014 generating an empty site");

    var seen = {}, lots = [];
    raw.forEach(function (l, i) {
      if (!l || !isStr(l.lotNo) || !l.lotNo.trim()) { warnings.push("lots[" + i + "]: missing lotNo \u2014 skipped"); return; }
      if (!isStr(l.title) || !l.title.trim()) { warnings.push("lot " + l.lotNo + ": missing title \u2014 skipped"); return; }
      var s = slug(l.lotNo), base2 = s, k = 2;
      while (seen[s]) { s = base2 + "-" + (k++); }
      if (s !== base2) warnings.push("lot " + l.lotNo + ": slug collision, served at lot/" + s + ".html");
      seen[s] = 1;
      lots.push(l.__slug === s ? l : Object.assign({}, l, { __slug: s }));
    });
    // rebuild a feed whose lot paths honor the de-duped slugs
    var slugOf = {};
    lots.forEach(function (l) { slugOf[l.lotNo] = l.__slug; });
    var pathFor = function (lotNo) { return "lot/" + (slugOf[lotNo] || slug(lotNo)) + ".html"; };

    var effFeed = { site: site, lots: lots };
    var files = {};
    files["index.html"] = renderIndexPageWith(effFeed, opts, pathFor);
    lots.forEach(function (l) { files[pathFor(l.lotNo)] = renderLotPageWith(l, site, opts, pathFor); });
    files["sitemap.xml"] = renderSitemapWith(effFeed, opts, pathFor);
    files["robots.txt"] = renderRobots(effFeed, opts);

    var sold = lots.filter(function (l) { return l.status === "sold"; }).length;
    var open = lots.filter(function (l) { return l.status === "open"; }).length;
    return { files: files, report: { pages: Object.keys(files).length - 2, lots: lots.length, open: open, sold: sold, warnings: warnings } };
  }

  /* @website — generate() honors de-duped slugs, so these thin wrappers let the renderers use the resolved path. The public
     render* functions above use the plain lotPath (the common, collision-free case). */
  function renderLotPageWith(lot, site, opts, pathFor) {
    var saved = lotPath; try { lotPath = function (n) { return pathFor(n); }; return renderLotPage(lot, site, opts); } finally { lotPath = saved; }
  }
  /* @website — the index, linking to the paths really used when two lot numbers collide */
  function renderIndexPageWith(feed, opts, pathFor) {
    var saved = lotPath; try { lotPath = function (n) { return pathFor(n); }; return renderIndexPage(feed, opts); } finally { lotPath = saved; }
  }
  /* @website @seo — the site map, listing the paths really used when two lot numbers collide */
  function renderSitemapWith(feed, opts, pathFor) {
    var saved = lotPath; try { lotPath = function (n) { return pathFor(n); }; return renderSitemap(feed, opts); } finally { lotPath = saved; }
  }

  var api = { VERSION: VERSION, slug: slug, lotPath: lotPath, money: money, escHtml: escHtml,
    renderLotPage: renderLotPage, renderIndexPage: renderIndexPage, renderSitemap: renderSitemap, renderRobots: renderRobots, generate: generate };
  if (typeof module === "object" && module !== null && module.exports) { module.exports = api; }
  if (root) { root.HubSiteGen = api; }

  /* ---- CLI: node sitegen.js <feed.json> <outdir> [--base https://host] — the thing that actually writes files ---- */
  if (typeof module === "object" && module.exports && typeof require === "function" && require.main === module) {
    var fs = require("fs"), path = require("path");
    var args = process.argv.slice(2), flags = {};
    args = args.filter(function (a) { var m = /^--(\w+)=?(.*)$/.exec(a); if (m) { flags[m[1]] = m[2] || true; return false; } return true; });
    if (args.length < 2) { console.error("usage: node sitegen.js <feed.json> <outdir> [--base=https://host]"); process.exit(2); }
    var feedJson = JSON.parse(fs.readFileSync(args[0], "utf8"));
    var out = generate(feedJson, { baseUrl: flags.base });
    Object.keys(out.files).forEach(function (rel) {
      var dest = path.join(args[1], rel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, out.files[rel]);
    });
    console.log("wrote " + Object.keys(out.files).length + " files to " + args[1] +
      " (" + out.report.lots + " lots, " + out.report.sold + " sold)");
    if (out.report.warnings.length) console.log("warnings:\n  " + out.report.warnings.join("\n  "));
  }
})(typeof window !== "undefined" ? window : null);
