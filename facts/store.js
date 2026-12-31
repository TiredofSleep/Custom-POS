'use strict';
/* @facts @hub @catalog @media — WHAT A STORE'S HUB HAS MORE THAN ANOTHER: it keeps the pictures of the goods, and it hands out the public shop's pages with the words a search engine and a shared link need already in
   them (packs/store/shop.html; the page itself then reads GET /v2/menu like the restaurant's).
     photoDoor(dir)       save(bytes) → {photo: '<sha256>.jpg'} | {refused}. A picture is named by its own content, so the same one twice is one file and a name never means another picture
     front({page, good, menu, url})   answer(path) → {code, type, body} | {code, to} | null, for /, /shop, /shop/<item>, /order, /sitemap.xml and /robots.txt */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const MAX = 3000000, ROOM = 500000000;   /* the largest picture (a register makes it small first: packs/store/goods.js), and what stays free on the disk for the shop's own books */
/* @media @validate — what the bytes are: jpg, png or webp by how they begin, else empty. Never a drawing (svg), which can hold a script */
function kindOf(b) { const s = function (i, t) { return b.length > i + t.length && b.slice(i, i + t.length).toString('latin1') === t; }; return s(0, '\xff\xd8\xff') ? 'jpg' : s(0, '\x89PNG\r\n\x1a\n') ? 'png' : s(0, 'RIFF') && s(8, 'WEBP') ? 'webp' : ''; }
/* @media @hub @storage — keeps pictures in one folder: written beside and then named, so that half a picture is never one */
function photoDoor(dir) {
  return { max: MAX, save: function (b) {
    if (b.length > MAX) return { refused: 'that picture is too large' }; const k = kindOf(b); if (!k) return { refused: 'that is no picture this can keep: a photo (JPG, PNG or WebP)' }; const name = crypto.createHash('sha256').update(b).digest('hex') + '.' + k, f = path.join(dir, name); if (fs.existsSync(f)) return { photo: name };
    fs.mkdirSync(dir, { recursive: true }); const d = fs.statfsSync(dir); if (d.bavail * d.bsize < ROOM) return { refused: 'the server has too little room left for more pictures' }; const part = f + '.' + process.pid + '.part'; fs.writeFileSync(part, b); fs.renameSync(part, f); return { photo: name };
  } };
}
/* @render — text that cannot become markup, and data that cannot end the script it stands in */
const esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }, data = function (o) { return JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' '); }, usd = function (c) { return (c / 100).toFixed(2); };
/* @catalog @hub — the public addresses. opts: page (the text of shop.html), good(id) and menu() (facts/online.js), url (the shop's own address, or empty: then nothing is said that needs it) */
function front(opts) {
  const url = String(opts.url || '').replace(/\/+$/, ''), photo = function (p) { return /^https:/.test(p) ? p : '/api/blob/' + p; }, far = function (p) { return /^https:/.test(p) ? p : url ? url + p : ''; }, at = function (id) { return '/shop/' + encodeURIComponent(id); };
  /* @render — the page with a title, what goes in the head, and what stands there until the program runs */
  const fill = function (title, head, main) { return opts.page.replace(/<title>[^<]*<\/title>/, function () { return '<base href="/packs/store/">\n<title>' + esc(title) + '</title>\n' + head; }).replace(/(<main[^>]*>)[\s\S]*?(<\/main>)/, function (a, b, c) { return b + main + c; }); };
  const html = function (code, s) { return { code: code, type: 'text/html; charset=utf-8', body: s }; };
  /* @render @catalog — one line of the plain list: the thing, its words and its price */
  const lines = function (m) { const seen = new Set(); return m.items.filter(function (x) { const k = x.of || x.item; return !seen.has(k) && seen.add(k); }).slice(0, 1000).map(function (x) { return '<li><a href="' + esc(at(x.item)) + '">' + esc(x.title) + '</a> $' + usd(x.cents) + '</li>'; }).join(''); };
  /* @render @catalog — the page of one thing */
  function one(id) {
    const g = opts.good(id), m = opts.menu(); if (!g) return html(404, fill('Not here any more', '<meta name="robots" content="noindex">', '<h1>That is not here any more</h1><p><a href="/shop">See what we have</a></p>')); const say = (g.about || g.long || g.title).replace(/\s+/g, ' ').slice(0, 160), pic = g.photos[0] ? far(photo(g.photos[0])) : '', low = Math.min.apply(null, g.cents), high = Math.max.apply(null, g.cents), offer = low === high ? { '@type': 'Offer', price: usd(low) } : { '@type': 'AggregateOffer', lowPrice: usd(low), highPrice: usd(high), offerCount: g.cents.length };
    const ld = { '@context': 'https://schema.org', '@type': 'Product', name: g.title, description: (g.long || g.about || g.title).slice(0, 4000), offers: Object.assign(offer, { priceCurrency: 'USD', availability: 'https://schema.org/' + (g.some ? 'InStock' : 'OutOfStock') }) }; if (pic) ld.image = [pic]; if (url) ld.offers.url = url + at(g.item);
    return html(200, fill(g.title + ' · ' + g.shop, '<meta name="description" content="' + esc(say) + '">\n<meta property="og:type" content="product">\n<meta property="og:title" content="' + esc(g.title) + '">\n<meta property="og:description" content="' + esc(say) + '">\n' + (pic ? '<meta property="og:image" content="' + esc(pic) + '">\n' : '') + (url ? '<link rel="canonical" href="' + esc(url + at(g.item)) + '">\n' : '') + '<script type="application/ld+json">' + data(ld) + '</script>',
      '<p><a href="/shop">' + esc(m.name) + '</a></p><h1>' + esc(g.title) + '</h1><p>$' + usd(low) + (high > low ? ' to $' + usd(high) : '') + '</p><p>' + esc(g.about) + '</p><p>' + esc(g.long).replace(/\n/g, '<br>') + '</p>'));
  }
  return { answer: function (p) {
    if (p === '/' || /^\/order(\/|$)/.test(p)) return { code: 302, to: '/shop' }; if (p === '/shop' || p === '/shop/') { const m = opts.menu(); return html(200, fill(m.name, '<meta name="description" content="' + esc((m.words || m.top || (m.ship ? 'See what we have, order it here, and pick it up or have it sent.' : 'See what we have, order it here, and pick it up in the store.')).replace(/\s+/g, ' ').slice(0, 160)) + '">' + (url ? '\n<link rel="canonical" href="' + esc(url) + '/shop">' : ''), '<h1>' + esc(m.name) + '</h1><p>' + esc(m.words) + '</p><ul>' + lines(m) + '</ul>')); }
    if (p.indexOf('/shop/') === 0) { let id; try { id = decodeURIComponent(p.slice(6).replace(/\/$/, '')); } catch (e) { id = ''; } return one(id); }
    if (p === '/robots.txt') return { code: 200, type: 'text/plain; charset=utf-8', body: 'User-agent: *\nDisallow: /pay/\nAllow: /\n' + (url ? 'Sitemap: ' + url + '/sitemap.xml\n' : '') };
    if (p === '/sitemap.xml' && url) { const seen = new Set(); return { code: 200, type: 'application/xml; charset=utf-8', body: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>' + esc(url) + '/shop</loc></url>\n' + opts.menu().items.filter(function (x) { const k = x.of || x.item; return !seen.has(k) && seen.add(k); }).slice(0, 40000).map(function (x) { return '<url><loc>' + esc(url + at(x.item)) + '</loc></url>\n'; }).join('') + '</urlset>\n' }; }
    return null;
  } };
}
module.exports = { kindOf: kindOf, photoDoor: photoDoor, front: front };
