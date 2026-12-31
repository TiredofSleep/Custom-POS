/* @auction @print @receipt — PAPER FOR AN AUCTION (packs/auction/house/sheets.js): the bid card, a buyer's bill, a seller's statement and the sums of the sale, on letter paper through the browser, so any printer this
   computer knows will do. Everything on it comes from books.js; what a sale says under every bill is set with the sale */
(function () {
'use strict';
const R = window.R, esc = R.esc, WAY = { cash: 'Cash', card: 'Card', check: 'Check', wire: 'Wire', platform: 'Paid on the bidding site' }, OUT = { check: 'Check', cash: 'Cash', ach: 'Bank transfer' };
/* @print — pages of letter paper, one after the other. The page on the screen is not printed */
R.sheet = function (pages) {
  const el = document.getElementById('sheet'), css = document.createElement('style'); el.innerHTML = pages.map(function (p) { return '<section>' + p + '</section>'; }).join(''); css.textContent = '@media print{@page{size:letter;margin:14mm}}'; document.head.appendChild(css); document.body.classList.add('sheetup');
  try { window.print(); } catch (e) { R.tell('This device cannot print.', true); } setTimeout(function () { css.remove(); document.body.classList.remove('sheetup'); el.innerHTML = ''; }, 300);
};
/* @print @render — the head of a page: the house on the left, what this paper is on the right */
function head(what, x) { const s = R.set(); return '<header><div><b>' + esc(s.bizName || '') + '</b><br>' + esc(s.receiptTop || '').replace(/\n/g, '<br>') + '</div><div class="r"><b>' + what + '</b><br>' + esc(x.name) + '<br>' + esc(R.sayDay(x.date)) + (x.place ? '<br>' + esc(x.place) : '') + '</div></header>'; }
/* @print @render — a person's name and address on a page */
const whom = function (p) { return p ? '<p><b>' + esc(p.name) + '</b>' + [p.address, p.phone, p.email].filter(Boolean).map(function (t) { return '<br>' + esc(t); }).join('') + '</p>' : ''; };
/* @print @render — a row of a table, and of the sums under it */
const tr = function (l, tag) { return '<tr>' + l.map(function (c, i) { return '<' + (tag || 'td') + (i >= 2 ? ' class="n"' : '') + '>' + c + '</' + (tag || 'td') + '>'; }).join('') + '</tr>'; }, sum = function (w, n, big) { return '<div class="s' + (big ? ' big' : '') + '"><span>' + w + '</span><span>' + n + '</span></div>'; };
/* @money @print @auction — a buyer's bill */
R.invoice = function (no) {
  const x = R.sale(), b = R.bill(no), line = function (f) { return (b.lines || []).find(function (l) { return l.lotNo === f.lotNo && (l.line || '') === f.piece; }); }; if (!b || b.why) return null;
  return head('Bill for number ' + esc(no), x) + whom(R.person(b.person)) + '<table>' + tr(['Lot', '', 'How many', 'Price', 'Amount', b.premiumCents ? 'Premium' : ''], 'th') + b.falls.map(function (f) { const l = line(f), n = f.mode === 'each' ? f.unitCents * f.qty : f.unitCents; return tr([esc(f.lotNo + f.piece), esc(f.title) + (f.held ? ' (held back, not on this bill)' : ''), f.qty, R.money(f.unitCents), f.held ? '' : R.money(n), l && l.premiumCents ? R.money(l.premiumCents) : '']); }).join('') + '</table><div class="sums">' + sum('Lots', R.money(b.hammerCents)) + (b.premiumCents ? sum('Buyer\'s premium', R.money(b.premiumCents)) : '') + (b.taxCents || x.taxMilli ? sum('Sales tax' + (b.tax.cert.counts ? ', certificate ' + esc(x.bidders.get(no).cert) : ''), R.money(b.taxCents)) : '') + b.adjusts.map(function (a) { return sum('Correction: ' + esc(a.why), R.money(a.cents)); }).join('') + sum('Together', R.money(b.totalCents), true) +
    b.pays.map(function (p) { const n = (p.returned ? 0 : p.cents) - p.refundedCents; return p.practice ? sum('Practice card, no real money', R.money(-n)) : sum((p.method === 'card' ? esc(R.cardWords(p.pay)) : WAY[p.method]) + (p.ref ? ' ' + esc(p.ref) : '') + (p.returned ? ', came back from the bank' : '') + (p.refundedCents ? ', ' + R.money(p.refundedCents) + ' given back' : ''), R.money(-n)); }).join('') + sum(b.balanceCents > 0 ? 'Still to pay' : b.balanceCents < 0 ? 'Paid too much' : 'Paid', R.money(Math.abs(b.balanceCents)), true) + '</div>' + (x.words ? '<p class="words">' + esc(x.words).replace(/\n/g, '<br>') + '</p>' : '');
};
/* @money @print @auction — a seller's statement */
R.statementSheet = function (s) {
  const x = R.sale(), com = function (f) { const u = s.commission.perUnit.find(function (y) { return y.lotNo === f.lotNo && (y.line || '') === f.piece; }); return u ? R.money(u.cents) : ''; }, st = function (f) { const l = s.lines.find(function (y) { return y.hammerId === f.id; }); return f.as === 'passed' ? 'not sold' : f.as === 'buyback' ? 'bought back' : f.held ? 'held back' : l && !l.buyerPaid ? 'buyer has not paid yet' : 'sold'; };
  return head('Statement', x) + whom(R.person(s.person)) + '<table>' + tr(['Lot', '', 'How many', 'Brought', 'Commission', ''], 'th') + s.falls.map(function (f) { return tr([esc(f.lotNo + f.piece), esc(f.title), f.qty, f.as === 'sold' ? R.money(f.mode === 'each' ? f.unitCents * f.qty : f.unitCents) : '', f.as === 'sold' ? com(f) : '', st(f)]); }).join('') + '</table><div class="sums">' + R.statementSums(s, sum) + '</div>' + s.got.map(function (g) { return '<p>' + R.dayName(g.at) + ': ' + R.money(g.cents) + ', ' + OUT[g.how].toLowerCase() + (g.ref ? ' ' + esc(g.ref) : '') + '</p>'; }).join('');
};
/* @money @render — a statement's sums, on the screen and on paper: what the lots brought down to what the seller gets now */
R.statementSums = function (s, row) { const ahead = s.costs.filter(function (c) { return c.ahead; }); return row('The lots brought', R.money(s.grossCents)) + (s.commission.cents ? row('Commission', R.money(-s.commission.cents)) : '') + (s.feesCents ? row('Fees', R.money(-s.feesCents)) : '') + s.costs.filter(function (c) { return !c.ahead; }).map(function (c) { return row(esc(c.what), R.money(-c.cents)); }).join('') + ahead.map(function (c) { return row('Paid ahead: ' + esc(c.what), R.money(-c.cents)); }).join('') + (s.holdbackCents ? row('Waits until the buyers have paid', R.money(-s.holdbackCents)) : '') + (s.gotCents ? row('Got already', R.money(-s.gotCents)) : '') + row(s.netCents < 0 ? 'The seller owes the house' : 'To the seller now', R.money(Math.abs(s.netCents)), true); };
/* @print @auction — the card a bidder holds up: the number as big as the page takes it */
R.bidCard = function (no) { const x = R.sale(); return '<div class="bid"><p>' + esc(R.set().bizName || '') + '</p><div style="font-size:' + (no.length < 4 ? 92 : no.length < 6 ? 62 : 44) + 'mm">' + esc(no) + '</div><p>' + esc(x.name) + '<br>' + esc(R.sayDay(x.date)) + '</p><p class="small">' + esc(R.whoIs(no)) + '</p></div>'; };
R.acts.card = function (d) { R.sheet([R.bidCard(d.no)]); };
R.acts.invoice = function (d) { const p = R.invoice(d.no); if (p) R.sheet([p]); else R.tell('This bill cannot be worked out yet.', true); };
R.acts.bills = function (d) { const l = Array.from(R.books().bills.values()).filter(function (b) { return !b.why && b.falls.length && (d.which !== 'open' || b.balanceCents > 0); }); if (l.length) R.sheet(l.map(function (b) { return R.invoice(b.no); })); else R.tell('There is no such bill.'); };
R.acts.statement = function (d) { const s = R.books().statements.find(function (y) { return y.person === d.id; }); if (s && !s.why) R.sheet([R.statementSheet(s)]); else R.tell('This statement cannot be worked out yet.', true); };
/* @report @print @auction — the sums of the sale on one page */
R.acts.salesheet = function () { const x = R.sale(); R.sheet([head('The sale', x) + '<div class="sums wide">' + R.saleSums(R.books(), sum) + '</div>']); };
})();
