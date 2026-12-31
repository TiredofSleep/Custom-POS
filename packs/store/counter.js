/* @order @screen — THE COUNTER OF A STORE (packs/store/counter.js): scan a thing or tap it, see what it comes to, take the money. A sale begins with its first thing; one that has to wait is put aside and is there on
   every counter. Money goes through packs/restaurant/pay.js, reader.js and typed.js */
(function () {
'use strict';
const R = window.R, G = R.F.goods, C = R.C, esc = R.esc, MOST = 60;
R.partHere = true;
/* @order @render — what people call a sale */
R.title = function (c) { return c.name || 'Sale ' + c.no; };
/* @order — every check that is an online order's, and which one */
R.webOf = function (id) { const v = R.view('online'); return v.orders.find(function (o) { return (o.answer && o.answer.check === id) || o.check === id; }) || null; };
/* @order — sales put aside: open, with something on them, and no online order's */
const aside = function () { return R.checks().open.filter(function (c) { return c.kind === 'counter' && c.id !== R.ui.check && c.lines.some(function (x) { return !x.off; }) && !R.webOf(c.id); }).sort(function (a, b) { return b.openedAt - a.openedAt; }); };
R.screens.counter = function () { return '<div class="sell ' + (R.ui.side === 'bill' ? 'billside' : 'menuside') + '"><div class="shelf"><form data-form="scan" data-keep data-for="counter" class="look"><label>Scan it, or type what it is<input name="scan" data-first autocomplete="off" maxlength="80"></label></form><div data-live="shelf"></div></div><section class="bill" aria-label="This sale" data-live="sale"></section></div>'; };
/* @catalog @render — one thing on the shelf: its picture, what it costs now and how many are left. Several sizes are one tile */
function tile(p) {
  const all = p.items, now = all.map(R.priced), lo = Math.min.apply(null, now.map(function (i) { return i.cents; })), hi = Math.max.apply(null, now.map(function (i) { return i.cents; })), s = R.shelfNow(), n = all.map(function (i) { return s.free.get(i.item); }), counted = n.every(function (x) { return x !== undefined; }), left = counted ? n.reduce(function (a, b) { return a + Math.max(0, b); }, 0) : null, was = all.length === 1 && now[0].cents < all[0].cents;
  return '<button class="thing" data-do="thing" data-id="' + esc(p.key) + '">' + R.thumb(all[0], R.kinds(all[0])) + '<b>' + esc(p.title) + '</b><span class="row"><span class="num grow">' + (was ? '<s class="soft">' + R.money(all[0].cents) + '</s> ' : hi > lo ? 'from ' : '') + R.money(lo) + '</span>' + (left === null ? '' : left ? '<span class="soft">' + left + ' left</span>' : '<span class="alert">none left</span>') + '</span></button>';
}
R.live.shelf = function () {
  const m = R.menu(), f = document.querySelector('#app [name=scan]'), t = f ? f.value.trim() : ''; if (!m.items.length) return '<p style="margin-top:14px">Nothing is for sale yet. Add it under Goods.</p>'; const at = m.categories.indexOf(R.ui.cat) >= 0 ? R.ui.cat : null, l = G.products(t ? G.search(m.items, t) : at === null ? m.items : m.items.filter(function (i) { return i.category === at; }));
  return (t ? '<p class="soft">' + (l.length ? l.length + (l.length === 1 ? ' thing' : ' things') + ' with “' + esc(t) + '”.' + (G.find(m.items, t).length === 1 ? ' Enter takes it.' : '') : 'Nothing with “' + esc(t) + '”.') + '</p>' : '<div class="cats"><button data-do="cat" data-cat="*" class="' + (at === null ? 'on' : '') + '">Everything</button>' + m.categories.map(function (c) { return '<button data-do="cat" data-cat="' + esc(c) + '" class="' + (c === at ? 'on' : '') + '">' + esc(c || 'Other') + '</button>'; }).join('') + '<button class="quiet" data-do="another">Something not here</button></div>') + '<div class="things">' + l.slice(0, MOST).map(tile).join('') + '</div>' + (l.length > MOST ? '<p class="soft">and ' + (l.length - MOST) + ' more. Type a word of it.</p>' : '');
};
R.acts.cat = function (d) { R.ui.cat = d.cat === '*' ? null : d.cat; R.watch(); };
document.addEventListener('input', function (e) { if (e.target.name === 'scan') R.watch(); });
/* @input @search — Enter: the thing with this barcode, or the only one these words find */
R.forms.scan = function (f) {
  const t = f.scan.value.trim(), all = R.menu().items; if (!t) return; const l = G.find(all, t); if (l.length === 1) { R.clear(); R.watch(); sell(l[0]); return; } const p = G.products(l); if (p.length === 1) { R.clear(); R.watch(); R.acts.thing({ id: p[0].key }); return; }
  f.scan.select(); if (!l.length) R.tell(/^\d{6,}$/.test(t) ? 'Nothing here has the barcode ' + t + '. Add it under Goods, or press Something not here.' : 'Nothing here is called that.', true);
};
/* a scanner types wherever the cursor is: at the counter it always lands in the field, also after a button was pressed. While “Paid” is up it is the next customer's: that box is done with, and the change stays to be read. While
   something else is asked nothing is taken, and it says so; the Enter behind the code presses no button then */
let typedAt = 0; document.addEventListener('keydown', function (e) {
  const a = document.activeElement, box = document.getElementById('box'), up = box.classList.contains('up'); if (!R.who || R.ui.tab !== 'counter' || e.ctrlKey || e.metaKey || e.altKey || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !(up && a.name === 'scan'))) return; if (up && e.key === 'Enter' && (a.name === 'scan' || Date.now() - typedAt < 150)) { e.preventDefault(); return; } if (e.key.length !== 1 || e.key === ' ') return;
  if (up) { const h = box.querySelector('h1'), change = h && /^Change /.test(h.textContent) ? h.textContent + ' for the last sale.' : ''; typedAt = Date.now(); if (!box.querySelector('[data-do=finish]')) { e.preventDefault(); R.tell('Finish this first, then scan it again.', true); return; } R.acts.finish(); if (change) R.tell(change); } const f = document.querySelector('#app [name=scan]'); if (f) f.focus();
}, true);
/* @catalog @screen — a thing that comes in sizes or colors asks which one */
R.acts.thing = function (d) { const l = R.menu().items.filter(function (i) { return (i.of || i.item) === d.id; }); if (l.length === 1) { sell(l[0]); return; } if (!l.length) return; R.box('<h1>' + esc(l[0].title || l[0].name) + '</h1><p>Which one?</p>' + l.map(function (i) { const n = R.priced(i); return '<button class="line" data-do="size" data-id="' + esc(i.item) + '">' + R.thumb(i) + '<b class="grow">' + esc(i.kind || i.name) + '</b>' + R.leftOf(i) + '<span class="num">' + R.money(n.cents) + '</span></button>'; }).join('') + '<div class="row" style="margin-top:14px"><button data-do="shut">Cancel</button></div>'); };
R.acts.size = function (d) { const i = R.menu().byId.get(d.id); R.shut(); if (i) sell(i); };
/* @order @inventory @screen — onto the sale. What only waits for a guest any more is asked about: selling it here breaks a promise */
function sell(i) {
  const s = R.shelfNow(), n = s.free.get(i.item), k = s.kept.get(i.item); if (n !== undefined && n <= 0 && k) { R.box('<h1>' + esc(i.name) + '</h1><p>The last ' + (k.n === 1 ? 'one waits' : k.n + ' wait') + ' for ' + esc(k.who.join(', ')) + ', who ordered online. Sell it here all the same? Then that order cannot be filled.</p><div class="row"><button class="grow" data-do="shut">Keep it for them</button><button class="bad" data-do="sellit">Sell it here</button></div>'); R.acts.sellit = function () { R.shut(); put(i); }; return; }
  put(i); if (n !== undefined && n <= 0) R.tell(i.name + ' is on the sale. By the count there was none left: count it again under Goods.');
}
/* @order @fact — the sale things go onto: the one on the screen, or a new one when there is none or it is paid already */
function fresh() { const c = R.now(); if (!c || (c.pays.length && !c.sums.due)) R.begin('counter', {}); return !!R.now(); }
/* @order @fact — one more of it, on the line it has already when that costs the same */
function put(i) {
  const now = R.priced(i); if (!fresh()) return; const c = R.now(), x = c.lines.find(function (y) { return !y.off && !y.sentAt && !y.comp && y.item === i.item && y.cents === now.cents && !y.mods.length && y.qty < 99; }); if (x) amount(x, x.qty + 1); else line({ item: i.item, name: i.name, cents: now.cents, qty: 1, taxed: i.taxed !== false }); R.focus();
}
/* @order @fact — a line of this sale */
function line(o) { return R.mine('check.item', Object.assign({ id: R.ui.check, line: R.id('l'), station: '' }, o)); }
/* @order @fact — a line with another number of it */
function amount(x, n) { return line({ item: x.item, name: x.name, cents: x.cents, qty: n, taxed: x.taxed, instead: x.line }); }
/* @order — the line of this sale a button is about */
const lineOf = function (d) { const c = R.now(); return c && c.lines.find(function (y) { return y.line === d.line && !y.off; }); };
R.acts.oneless = function (d) { const x = lineOf(d); if (!x) return; if (x.sentAt || x.qty === 1) R.acts.away1(d); else amount(x, x.qty - 1); };
R.acts.onemore = function (d) { const x = lineOf(d), i = x && R.menu().byId.get(x.item); if (!x) return; if (x.sentAt) { if (i) sell(i); return; } if (!i || R.priced(i).cents !== x.cents) { amount(x, Math.min(99, x.qty + 1)); return; } sell(i); };
/* @order @permission — off the sale: freely while nothing is paid, with a manager's PIN after */
R.acts.away1 = function (d) { const x = lineOf(d), id = R.ui.check; if (!x) return; if (!x.sentAt) { if (R.mine('check.drop', { id: id, line: x.line })) empty(id); return; } R.because('Take off ' + x.qty + ' ' + x.name, ['Rung by mistake', 'The customer changed their mind', 'It is damaged'], 'void', function (why, p) { if (R.put('check.void', { id: id, line: d.line, reason: why }, p)) empty(id); }); };
/* @order @fact — a sale with nothing on it and no money in it is no sale */
function empty(id) { const c = R.checks().byId.get(id); if (!c || c.pays.length || c.lines.some(function (x) { return !x.off; })) return; R.mine('check.set', { id: id, set: { gone: true } }); if (R.ui.check === id) R.ui.check = null; R.draw(); }
R.live.sale = function () {
  const c = R.now(), l = aside(); if (!c) return '<div class="lines"><p class="soft" style="padding:14px">Scan the first thing, or tap it.</p></div>' + (l.length ? '<div class="foot"><h2>Put aside (' + l.length + ')</h2>' + l.slice(0, 12).map(function (x) { return '<button class="line" data-do="check" data-id="' + esc(x.id) + '"><span class="grow"><b>' + esc(R.title(x)) + '</b><br><span class="soft">' + esc(R.name(x.server)) + ', ' + R.hour(x.openedAt) + (x.sums.paid ? ', ' + R.money(x.sums.paid) + ' is paid' : '') + '</span>' + (x.sums.over ? '<br><span class="alert">' + R.money(x.sums.over) + ' to give back</span>' : '') + '</span><span class="num">' + (x.sums.over ? '' : R.money(x.sums.due)) + '</span></button>'; }).join('') + '</div>' : '') + '<div class="narrow"><button data-do="side" data-side="menu">Back to the goods</button></div>';
  const on = c.lines.filter(function (x) { return !x.off; }), s = c.sums, sum = R.sumRow; return '<div class="top row"><b class="grow">' + esc(R.title(c)) + (c.name ? ' <span class="soft">#' + esc(c.no) + '</span>' : '') + '</b><button class="quiet" data-do="park">Put aside</button><button class="quiet bad" data-do="forget">Clear</button></div><div class="lines">' + on.map(function (x) { return '<div class="line"><span class="grow">' + esc(x.name) + (x.qty > 1 ? '<br><span class="soft num">' + R.money(x.cents) + ' each</span>' : '') + '</span><span class="step"><button data-do="oneless" data-line="' + esc(x.line) + '" aria-label="One less of ' + esc(x.name) + '">−</button><b class="num">' + x.qty + '</b><button data-do="onemore" data-line="' + esc(x.line) + '" aria-label="One more of ' + esc(x.name) + '">+</button></span><span class="num">' + R.money(C.lineCents(x)) + '</span></div>'; }).join('') + '</div>' +
    '<div class="foot">' + R.cardLines(c.id) + (s.dealt ? sum('Goods', R.money(s.goods + s.dealt)) + sum('Discount: ' + esc(c.deal.reason) + (c.deal.ppm ? ', ' + c.deal.ppm / 10000 + '%' : ''), R.money(-s.dealt)) : sum('Goods', R.money(s.goods))) + sum('Tax', R.money(s.tax)) + (s.paid ? sum('Paid', R.money(s.paid)) : '') + sum(s.over ? 'Owed back' : s.paid ? 'Left to pay' : 'Total', R.money(s.over || (s.paid ? s.due : s.total)), true) + '<div class="row">' + (c.pays.length && !s.due ? '' : '<button data-do="deal">Discount</button>') + '<button data-do="paper">Receipt</button>' + (c.pays.length ? '<button data-do="paid">Payments</button>' : '') + '</div>' + (s.due ? '<button class="go big" data-do="pay">Pay ' + R.money(s.due) + '</button>' : s.over ? '<button class="go big" data-do="giveover">Give back ' + R.money(s.over) + '</button>' : on.length ? '<button class="go big" data-do="closeout">Done</button>' : '') + '<div class="narrow"><button data-do="side" data-side="menu">Back to the goods</button></div></div>';
};
/* @money @render — a line of sums */
R.sumRow = function (w, n, big) { return '<div class="sum' + (big ? ' big' : '') + '"><span>' + w + '</span><span class="num">' + n + '</span></div>'; };
/* @order @fact — a sale that comes to nothing (a gift, all of it discounted) is done without money */
R.acts.closeout = function () { const c = R.now(); if (c && c.sums.unsent && !R.send(c)) return; R.ui.check = null; R.draw(); };
R.acts.pay = function () { const c = R.now(); if (!c || !c.sums.due) return; R.acts.amount({ cents: c.sums.due, seat: '' }); };
/* what is on a phone's small screen: the goods, or the sale */
const under = R.webBar; R.webBar = function () { const c = R.ui.tab === 'counter' && R.ui.side !== 'bill' && R.now(), n = c ? c.lines.reduce(function (a, x) { return a + (x.off ? 0 : x.qty); }, 0) : 0; return under() + (n ? '<button class="gobill go" data-do="side" data-side="bill">This sale (' + n + ') · ' + R.money(c.sums.total) + '</button>' : ''); };
/* @order @screen — puts a sale aside, with a word to find it by */
R.acts.park = function () { const c = R.now(); if (!c) return; R.box('<h1>Put it aside</h1><form data-form="park"><label>Whose is it? Leave it empty if you like<input name="name" maxlength="60" autocomplete="off" value="' + esc(c.name) + '"></label><div class="row" style="margin-top:14px"><button type="button" data-do="shut">Cancel</button><button class="go grow">Put aside</button></div></form>'); document.querySelector('#box [name=name]').focus(); };
R.forms.park = function (f) { const c = R.now(), n = f.elements.name.value.trim(); R.shut(); if (!c) return; if (n && n !== c.name && !R.mine('check.set', { id: c.id, set: { name: n } })) return; R.ui.check = null; R.draw(); R.focus(); };
R.acts.forget = function () { const c = R.now(); if (!c) return; if (c.pays.length || c.lines.some(function (x) { return x.sentAt && !x.off; })) { R.tell('Some of this is paid already. Put it aside, or give the money back under Payments.', true); return; } R.box('<h1>Clear this sale?</h1><p>Nothing is paid. The things go back on the shelf.</p><div class="row"><button data-do="shut">Keep it</button><button class="bad grow" data-do="cleared">Clear it</button></div>'); };
R.acts.cleared = function () { const c = R.now(); R.shut(); if (c && R.many(c.lines.filter(function (x) { return !x.off; }), function (x) { return !!R.mine('check.drop', { id: c.id, line: x.line }); })) empty(c.id); R.focus(); };
/* @catalog @money @screen — something that is not in the list: what it is and what it costs. The report has it by that name */
R.acts.another = function () { R.box('<h1>Something not here</h1><form data-form="another"><label>What it is<input name="name" required maxlength="80" autocomplete="off"></label><label>Price<input name="price" required inputmode="decimal" autocomplete="off"></label><label class="tick"><input type="checkbox" name="taxed" checked>Sales tax is charged on it</label><div class="row" style="margin-top:14px"><button type="button" data-do="shut">Cancel</button><button class="go grow">On the sale</button></div></form>'); document.querySelector('#box [name=name]').focus(); };
R.forms.another = function (f) { const e = f.elements, n = R.cents(e.price.value), name = e.name.value.trim(), taxed = e.taxed.checked; if (!name) return; if (n === null) { R.tell('The price is dollars, like 12.50', true); return; } R.shut(); if (fresh()) line({ item: 'other', name: name, cents: n, qty: 1, taxed: taxed }); R.focus(); };
/* @nav — going to look at something else and back does not lose the sale; it lies with those put aside until then */
let mine = null; const tab = R.acts.tab; R.acts.tab = function (d) { if (R.ui.tab === 'counter' && R.now()) mine = { id: R.ui.check, who: R.who.id }; R.ui.side = 'menu'; const from = R.ui.tab; tab(d); if (d.tab === 'counter' && from !== 'counter' && mine && mine.who === R.who.id) { const c = R.checks().byId.get(mine.id); if (c && c.sums.state === 'open' && !R.webOf(c.id)) { R.ui.check = c.id; R.draw(); R.focus(); } mine = null; } };
const done = R.acts.finish; R.acts.finish = function () { done(); R.ui.side = 'menu'; R.draw(); R.focus(); };
})();
