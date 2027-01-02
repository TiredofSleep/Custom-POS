/* @print @receipt @station — what goes on paper: the bill, the receipt, and the kitchen's tickets on a device that stands beside a printer (packs/restaurant/paper.js). It prints through the browser,
   so any printer the computer knows will do. Chrome started with --kiosk-printing prints without asking first */
(function () {
'use strict';
const R = window.R, W = R.F.paper, esc = R.esc, KEY = 'custompos_printed', DAY = 86400000;
const line = []; let busy = false;   /* slips that wait for the printer: {html, done} */

/* ---------- paper ---------- */
/* @print — one slip after the other: 80 mm wide and as long as what is on it, so a receipt printer cuts behind each. done runs once it was handed to the printer */
R.paper = function (html, done) { line.push({ html: html, done: done }); next(); };
/* @print — hands the next slip to the browser. The page around it is not printed */
function next() {
  if (busy || !line.length) return; busy = true; const x = line.shift(), el = document.getElementById('paper'), css = document.createElement('style'); el.innerHTML = x.html;
  css.textContent = '@media print{@page{size:80mm ' + Math.ceil(el.getBoundingClientRect().height * 25.4 / 96 + 10) + 'mm;margin:3mm 4mm}}'; document.head.appendChild(css); document.body.classList.add('slip');
  try { window.print(); if (x.done) x.done(); } catch (e) { R.tell('This device cannot print.', true); }
  setTimeout(function () { css.remove(); document.body.classList.remove('slip'); el.innerHTML = ''; busy = false; next(); look(); }, 300);
}
/* @print @render — a page of rows (facts/modules/paper.js) for the browser. The print hub makes the same page of the same rows */
R.page = function (rows) { return rows.map(function (r) { const t = esc(r[1] || ''), b = r[2] ? '<b>' + t + '</b>' : t; return r[0] === 'h' ? '<h1>' + t + '</h1>' : r[0] === 'mid' ? '<p class="mid">' + b + '</p>' : r[0] === 'qr' ? '<div style="width:38mm;margin:2mm auto">' + R.qr(r[1]) + '</div>' : r[0] === 'hr' ? '<hr>' : r[0] === 'r' ? '<div class="r' + (r[3] ? ' big' : '') + '"><span>' + t + '</span><span>' + esc(r[2]) + '</span></div>' : r[0] === 'p' ? '<p>' + (t || '&nbsp;') + '</p>' : '<div class="' + r[0] + '">' + (r[0] === 'in' ? b : t) + '</div>'; }).join(''); };
/* @print @render — what a page needs to know about the shop */
R.about = function () { return { set: R.set(), now: Date.now(), hour: R.hour, name: R.name, card: R.cardWords, gift: function (pay) { return R.F.gifts ? W.giftWords(R.view('gifts'), pay) : 'Gift card'; } }; };
R.receipt = function (c) { return R.page(W.bill(c, R.about())); };
R.acts.paper = function (d) { const c = R.checks().byId.get((d && d.id) || R.ui.check); if (c && R.counted(c, function () { R.acts.paper(d); })) R.printOut('bill', { check: c.id }, [W.bill(c, R.about())]); };

/* ---------- the kitchen's tickets ---------- */
/* @print @station @storage — what this device printed already: a dish's id (and off: before it for a STOP) → [when, the check in words]. Two days are enough: nothing older is printed anyway */
function had() { try { return new Map(JSON.parse(localStorage.getItem(KEY) || '[]').filter(function (x) { return x[1] > Date.now() - 2 * DAY; }).map(function (x) { return [x[0], [x[1], x[2] || '']]; })); } catch (e) { return new Map(); } }
/* @print @station @storage — remembers what was printed: [[key, the check it stood on in words]]; false when this device cannot remember, and then nothing is printed by itself, or it would never stop */
function keep(keys) { const m = had(); keys.forEach(function (k) { m.set(k[0], [Date.now(), k[1]]); }); try { localStorage.setItem(KEY, JSON.stringify(Array.from(m, function (x) { return [x[0], x[1][0], x[1][1]]; }))); return true; } catch (e) { return false; } }
/* @print @station @order — what a station's printer has not printed yet, oldest first (facts/modules/paper.js). Each: {at, keys, page} */
function due(at) { return W.due(R.checks().checks, had(), { since: function (y) { return y.sentAt >= Date.now() - DAY; }, mine: function (s) { return !at || s === at; } }, R.about()); }
/* @print @station — prints what is new for the station this device prints for, also while it is locked. Written down as printed only when it was handed to the printer */
function look() { if (!R.st || !R.cfg || R.cfg.paper == null || busy || line.length) return; const l = due(R.cfg.paper), none = l.filter(function (x) { return !x.page; }), some = l.filter(function (x) { return x.page; }); if (none.length) keep(none.reduce(function (n, x) { return n.concat(x.keys); }, [])); some.slice(0, 20).forEach(function (x) { R.paper(R.page(x.page), function () { if (!keep(x.keys)) { R.cfg.paper = null; R.tell('This device cannot remember what it printed, so it stopped printing tickets.', true); } }); }); }
const before = R.watch; R.watch = function () { if (before) before(); look(); }; setInterval(look, 10000);
/* @print @station @render — on the kitchen screen: whether this device prints the tickets of the station it shows */
R.paperPick = function () { const at = R.cfg.kitchen || '', on = R.cfg.paper != null; return '<button data-do="tickets" class="' + (on ? 'on' : '') + '">' + (on ? 'Printing: ' + esc(R.cfg.paper || 'all stations') : 'Print tickets here') + '</button>' + (on && R.cfg.paper !== at ? '<button data-do="tickets" data-other="1">Print ' + esc(at || 'all stations') + ' instead</button>' : ''); };
R.acts.tickets = function (d) {
  const at = R.cfg.kitchen || ''; if (R.cfg.paper != null && !d.other) { R.cfg.paper = null; R.keep(); R.tell('Tickets are not printed here any more.'); R.draw(); return; }
  if (!keep(due(at).reduce(function (n, x) { return n.concat(x.keys); }, [['began', '']]))) { R.tell('This device cannot remember what it printed, so it cannot print tickets.', true); return; }   /* what is there already was seen on the screen */
  R.cfg.paper = at; R.keep(); R.box('<h1>Tickets print here</h1><p>Every new order for ' + esc(at || 'all stations') + ' is printed on this device from now on. Keep this page open.</p><p class="soft">Set the receipt printer as the computer\'s own printer. Start Chrome with --kiosk-printing, or it asks each time.</p><div class="row"><button data-do="ticktest">Print a test</button><button class="go grow" data-do="shut">Done</button></div>'); R.draw();
};
R.acts.ticktest = function () { R.paper(R.page(W.test('', R.about()))); };
R.acts.reprint = function (d) { const c = R.checks().byId.get(d.check), ids = d.lines.split(','), l = c ? c.lines.filter(function (x) { return ids.indexOf(x.line) >= 0 && !x.off; }) : []; if (l.length) R.printOut('ticket', { check: c.id, lines: l.map(function (x) { return x.line; }) }, [W.ticket(c, l, l[0].sentAt, R.about())], l[0].station); };
})();
