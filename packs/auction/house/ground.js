/* @auction @screen @station — THE AUCTION'S GROUND (packs/auction/house/ground.js): which sale this device works on, the sale's books kept at hand, and typing that a redraw never takes away.
   Everything a sale comes to is packs/auction/house/books.js; the page only shows it */
(function () {
'use strict';
const R = window.R, B = window.AuctionBooks, esc = R.esc;
/* @auction @fact — what there is to know, for the books */
R.data = function () { return { sale: R.view('sale'), lots: R.view('lots'), checks: R.checks() }; };
/* @auction @station — the sale this device works on: the one picked here, or the last one that had its day (of two on one day the one that is open), or the next to come. null when there is none. An old sale that nobody closed is never taken for today's */
R.sale = function () { const v = R.view('sale'), mine = R.cfg.sale && v.byId.get(R.cfg.sale); if (mine && mine.known) return mine; const day = R.dayOf(Date.now()), was = v.sales.filter(function (x) { return x.date <= day; }); return was.length ? was.find(function (x) { return x.date === was[0].date && x.state === 'open'; }) || was[0] : v.sales[v.sales.length - 1] || null; };
/* @auction @station — a device stays in the sale it first showed, also when that one is closed or another one begins: money, pick-up and the next lot never land in the wrong sale. That another one is on is said instead */
function stay(x) { if (x && R.who && R.cfg.sale !== x.sale) { R.cfg.sale = x.sale; R.keep(); } }
/* @auction @station — a sale that is on now beside or after the one this screen is in, and never an older one */
function newer(x) { const day = R.dayOf(Date.now()); return R.view('sale').open.find(function (y) { return y.sale !== x.sale && y.date <= day && (y.date === day || y.date >= x.date); }); }
/* @clock @render — a day as the record writes it, and as people say it */
R.dayOf = function (at) { const d = new Date(at); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
R.sayDay = function (s) { const p = String(s).split('-').map(Number); return p.length === 3 && p[0] ? R.dayName(new Date(p[0], p[1] - 1, p[2], 12).getTime()) + ', ' + p[0] : ''; };
/* @money @auction — the sums of the sale, worked out again only when something was written down since */
let had = { key: '' }; R.books = function (id) { const s = id || (R.sale() || {}).sale; if (!s) return null; const key = [s, R.st.log.all().length, R.no.all().length].join(' '); if (had.key !== key) had = { key: key, sums: B.sums(R.data(), s) }; return had.sums; };
/* @money @auction — one buyer's bill: from the sums when they are there, or alone */
R.bill = function (no) { const x = R.sale(); if (!x) return null; const k = [x.sale, R.st.log.all().length, R.no.all().length].join(' '); return had.key === k && had.sums.bills.get(no) || B.bill(R.data(), x.sale, no); };
/* @auction @customer — a person of the house by id, and what a number is called: "104, Ann Lee" */
R.person = function (id) { return R.view('sale').people.get(id) || null; };
R.whoIs = function (no) { const x = R.sale(), b = x && x.bidders.get(no), q = b && R.person(b.person); return q ? q.name : ''; };
/* @money @tax @render — a rate as people say it: 10%, or 25% up to $100.00, 20% above */
R.rate = function (steps) { return steps.map(function (s, i) { return s.bp / 100 + '%' + (steps.length > 1 ? s.uptoCents === null ? ' above' : ' up to ' + R.money(s.uptoCents) : ''); }).join(', '); };
/* @parse @price — a rate as it was typed, "10" or "25 to 100, 20 to 1000, 15", as steps; null when it is none */
R.steps = function (t) { const l = String(t).split(',').map(function (x) { return x.trim(); }), o = []; for (let i = 0; i < l.length; i++) { const m = /^(\d{1,3}(?:\.\d{1,2})?)\s*%?(?:\s*(?:up\s+)?to\s*\$?\s*([\d.]+))?$/i.exec(l[i]), last = i === l.length - 1; if (!m || +m[1] > 100 || last !== (m[2] == null)) return null; const c = last ? null : R.cents(m[2]); if (!last && (!c || (i && c <= o[i - 1].uptoCents))) return null; o.push({ uptoCents: c, bp: Math.round(+m[1] * 100) }); } return o; };
R.stepsText = function (s) { return s.map(function (x) { return x.bp / 100 + (x.uptoCents === null ? '' : ' to ' + x.uptoCents / 100); }).join(', '); };
/* @auction @parse — a bidder's number as it was typed */
R.no_ = function (t) { const s = String(t).trim().toUpperCase().replace(/^#/, '').replace(/^([A-Z]*)0+(?=\d)/, '$1'); return R.F.sale.isNo(s) ? s : null; };
/* @render — one line of a list: words and a sum */
R.row = function (w, n, big) { return '<div class="sum' + (big ? ' big' : '') + '"><span>' + w + '</span><span class="num">' + n + '</span></div>'; };
/* @auction @render — over every page: which sale this is about */
R.saleBar = function () { const x = R.sale(), n = R.view('sale').sales.length, y = x && newer(x); stay(x); return x ? '<div class="salebar"><b>' + esc(x.name) + '</b> <span class="soft">' + esc(R.sayDay(x.date)) + (x.state === 'closed' ? ' · closed' : '') + '</span>' + (n > 1 ? '<button class="quiet" data-do="sales">Another sale</button>' : '') + '</div>' + (y ? '<p class="' + (x.state === 'open' && x.date === y.date ? 'soft' : 'alert') + '">' + esc(y.name) + ' is on too, and this screen is in ' + esc(x.name) + (x.state === 'closed' ? ', which is closed' : '') + '. <button data-do="onsale" data-id="' + esc(y.sale) + '">Go to ' + esc(y.name) + '</button></p>' : '') : '<div class="card"><h1>No sale yet</h1><p>A sale has its own numbers, premium and tax. Make the first one, then check people in.</p><button class="go" data-do="newsale">New sale</button></div>'; };
R.acts.sales = function () { R.box('<h1>Which sale?</h1><p class="soft">This device stays on it until you pick another one.</p><div class="list">' + R.view('sale').sales.slice(0, 40).map(function (x) { return '<button class="line" data-do="onsale" data-id="' + esc(x.sale) + '"><span class="grow"><b>' + esc(x.name) + '</b><br><span class="soft">' + esc(R.sayDay(x.date)) + (x.state === 'closed' ? ' · closed' : '') + '</span></span></button>'; }).join('') + '</div><div class="row" style="margin-top:14px"><button data-do="shut">Close</button></div>'); };
R.acts.onsale = function (d) { R.cfg.sale = d.id; R.keep(); R.ui.no = null; R.ui.seller = null; R.clear(); R.shut(); R.draw(); };
/* @screen — a page of the sale: nothing but the bar when there is none */
R.page_ = function (fn) { const x = R.sale(); return R.saleBar() + (x ? fn(x) : ''); };

/* ---------- what the shared files ask for, and an auction does without ---------- */
/* @money @customer — what is left of the whole bill, not of the one check this money went on */
R.leftWords = function (c) { const m = /^sale_(.+)_([^_]+)_[^_]+$/.exec(c.id), b = m && m[1] === (R.sale() || {}).sale ? R.bill(m[2]) : null; return !b || b.why ? '' : b.balanceCents > 0 ? 'Number ' + b.no + ' still owes ' + R.money(b.balanceCents) + '.' : b.balanceCents < 0 ? 'That is ' + R.money(-b.balanceCents) + ' more than number ' + b.no + ' owes.' : 'Number ' + b.no + ' has paid everything.'; };
R.gratIn = function () { return ''; }; R.slipsOn = function () { return false; }; R.counted = function () { return true; };

/* ---------- typing ---------- */
/* @screen @input — a redraw never takes away what somebody is typing: a form marked data-keep stays as it is while anything is typed in it (its live part is drawn by itself: R.live), and the field somebody stands in is found again */
const draw = R.draw; R.draw = function () {
  const app = document.getElementById('app'), a = document.activeElement, typed = R.who && Array.from(app.querySelectorAll('form[data-keep]')).some(function (f) { return f.dataset.for === tabNow() && (!f.dataset.sale || f.dataset.sale === R.saleNow()) && Array.from(f.elements).some(function (x) { return x.name && x.type !== 'hidden' && (x.type === 'radio' || x.type === 'checkbox' ? x.checked !== x.defaultChecked : x.tagName !== 'SELECT' && x.value !== x.defaultValue); }); });
  if (typed) { tops(app); if (R.watch) R.watch(); return; } const name = a && a.name && app.contains(a) ? a.name : ''; draw(); if (name && !app.contains(document.activeElement)) { const n = app.querySelector('main [name="' + name + '"]'); if (n) n.focus(); }
};
/* @screen @render — what stands over the page (a word to whoever types, no connection, something that was not written down) changes also while somebody types under it */
let top = ''; function tops(app) { const h = app.querySelector('header'), t = R.bars() + R.webBar(); if (!h || t === top && R.last === '') return; top = t; R.last = ''; while (h.previousSibling) h.previousSibling.remove(); h.insertAdjacentHTML('beforebegin', t); }
/* @screen @input — forgets what was typed in the page's forms, for it was used */
R.clear = function () { document.querySelectorAll('#app form[data-keep]').forEach(function (f) { f.reset(); }); };
/* @auction @input — a form that is only good for this sale while it is open names it so */
R.saleNow = function () { const x = R.sale(); return x ? x.sale + ' ' + x.state : ''; };
/* @nav — what is on the page now, so that a form is kept only on its own page */
function tabNow() { return R.ui.tab; }
/* @screen — the part of a page that changes while somebody types beside it: an element data-live="name", filled by R.live[name]() */
R.live = {}; const was = R.watch; R.watch = function () { if (was) was(); document.querySelectorAll('#app [data-live]').forEach(function (el) { const h = R.sale() ? R.live[el.dataset.live]() : ''; if (el.dataset.had !== String(h.length) || el.had !== h) { el.had = h; el.dataset.had = h.length; el.innerHTML = h; } }); };
/* @nav @startup — each part of the page puts the cursor where the work begins */
const tab = R.acts.tab; R.acts.tab = function (d) { tab(d); R.focus(); }; R.focus = function () { const n = document.querySelector('#app main [data-first]'); if (n) n.focus(); if (R.watch) R.watch(); };
})();
