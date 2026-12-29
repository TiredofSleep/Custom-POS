/* @print @receipt @station — what goes on paper: the bill, the receipt, and the kitchen's tickets on a device that stands beside a printer (packs/restaurant/paper.js). It prints through the browser,
   so any printer the computer knows will do. Chrome started with --kiosk-printing prints without asking first */
(function () {
'use strict';
const R = window.R, C = R.C, esc = R.esc, KEY = 'custompos_printed', DAY = 86400000, KIND = { counter: 'COUNTER', dinein: 'TABLE', togo: 'TO GO', drive: 'DRIVE-THRU', phone: 'PHONE', delivery: 'DELIVERY' }, COOKED = 45 * 60000;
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
/* @print @render — a row of a slip: words, and an amount at its right edge */
const row = function (a, b, big) { return '<div class="r' + (big ? ' big' : '') + '"><span>' + a + '</span><span>' + b + '</span></div>'; };

/* ---------- the bill and the receipt ---------- */
/* @print @receipt @money @render — a check on paper: the bill while something is due, with what a tip comes to, and the receipt afterwards */
R.receipt = function (c) {
  const s = c.sums, set = R.set(), d = new Date(c.openedAt), l = c.lines.filter(function (x) { return !x.off; }), mods = function (x) { return x.mods.map(function (m) { return '<div class="in">' + esc(m.name) + (m.cents ? ' ' + R.money(m.cents) : '') + '</div>'; }).join(''); };
  return '<h1>' + esc(set.bizName || 'Restaurant') + '</h1>' + (set.receiptTop ? '<p class="mid">' + esc(set.receiptTop).replace(/\n/g, '<br>') + '</p>' : '') + '<p class="mid">#' + esc(c.no) + ', ' + esc(R.title(c)) + '<br>' + d.toLocaleDateString() + ' ' + R.hour(c.openedAt) + ', ' + esc(R.name(c.server)) + '</p><hr>' +
    l.map(function (x) { return row(x.qty + ' ' + esc(x.name), x.comp ? '0.00' : (C.lineCents(x) / 100).toFixed(2)) + mods(x); }).join('') + '<hr>' + (s.dealt ? row('Before the discount', R.money(s.goods + s.dealt)) + row('Discount', '-' + R.money(s.dealt)) : '') + row('Food and drink', R.money(s.goods)) + row('Tax', R.money(s.tax)) + row('Total', R.money(s.total), true) +
    c.pays.map(function (p) { return row((p.how === 'cash' ? 'Cash' : R.cardName && p.how === 'reader' ? R.cardName(p.pay) : 'Card') + (p.practice ? ', NO REAL MONEY' : ''), R.money(p.cents)) + (p.tip ? row('&nbsp; and a tip', R.money(p.tip)) : ''); }).join('') + c.refunds.map(function (r) { return row('Given back', '-' + R.money(r.cents + r.tip)); }).join('') + (s.over ? row('Owed back to you', R.money(s.over), true) : s.paid || !s.due ? row('Left to pay', R.money(s.due), true) : '') +
    (s.due && (set.tipPresets || []).length ? '<hr><p class="mid">If you want to leave a tip</p>' + set.tipPresets.slice(0, 4).map(function (t) { return row(t + '%', R.money(Math.round(s.due * t / 100))); }).join('') : '') + '<p class="mid">Thank you</p>';
};
R.acts.paper = function (d) { const c = R.checks().byId.get((d && d.id) || R.ui.check); if (c) R.paper(R.receipt(c)); };

/* ---------- the kitchen's tickets ---------- */
/* @print @station @storage — what this device printed already: a dish's id (and off: before it for a STOP) → [when, the check in words]. Two days are enough: nothing older is printed anyway */
function had() { try { return new Map(JSON.parse(localStorage.getItem(KEY) || '[]').filter(function (x) { return x[1] > Date.now() - 2 * DAY; }).map(function (x) { return [x[0], [x[1], x[2] || '']]; })); } catch (e) { return new Map(); } }
/* @print @station @storage — remembers what was printed: [[key, the check it stood on in words]]; false when this device cannot remember, and then nothing is printed by itself, or it would never stop */
function keep(keys) { const m = had(); keys.forEach(function (k) { m.set(k[0], [Date.now(), k[1]]); }); try { localStorage.setItem(KEY, JSON.stringify(Array.from(m, function (x) { return [x[0], x[1][0], x[1][1]]; }))); return true; } catch (e) { return false; } }
/* @print @order — a check as it stands on a ticket */
const label = function (c) { return '#' + c.no + ', ' + R.title(c); };
/* @print @station @order — what a station's printer has not printed yet, oldest first: a ticket for each time something was sent, a slip when the kitchen must stop, and one when a dish that is being made
   goes to another check: not when it was sent so long ago that it is eaten by now, because a kitchen with paper only marks nothing as made. It is remembered dish by dish, so one sent by two screens is on one ticket. Each: {at, keys, html} */
function due(at) {
  const done = had(), out = new Map(), more = [], went = new Map(), from = Date.now() - DAY;
  R.checks().checks.forEach(function (c) { const now = label(c); c.lines.forEach(function (x) {
    if (!x.sentAt || x.sentAt < from || !x.station || (at && x.station !== at)) return; const was = done.get(x.line), stop = 'off:' + x.line;
    if (!was) { const k = x.sent + ' ' + c.id; if (!out.has(k)) out.set(k, { at: x.sentAt, c: c, keys: [], lines: [] }); const t = out.get(k); t.keys.push([x.line, now]); if (x.off) t.keys.push([stop, now]); else if (!x.madeAt) t.lines.push(x); }
    else if (x.off) { if (!done.has(stop)) more.push({ at: x.off.at, keys: [[stop, now]], html: slip(c, [x], x.off.at, 'STOP', was[1]) }); }
    else if (was[1] !== now && !x.madeAt && x.sentAt > Date.now() - COOKED) { const k = was[1] + ' ' + c.id; if (!went.has(k)) went.set(k, { c: c, was: was[1], keys: [], lines: [] }); const t = went.get(k); t.keys.push([x.line, now]); t.lines.push(x); } }); });
  went.forEach(function (t) { more.push({ at: Date.now(), keys: t.keys, html: slip(t.c, t.lines, Date.now(), 'NOW ' + R.title(t.c), t.was, Math.min.apply(null, t.lines.map(function (x) { return x.sentAt; }))) }); });
  return Array.from(out.values()).map(function (t) { return { at: t.at, keys: t.keys, html: t.lines.length ? slip(t.c, t.lines, t.at) : '' }; }).concat(more).sort(function (a, b) { return a.at - b.at; });
}
/* @print @station @render — one ticket: where it goes, what to make, and an allergy nobody can miss */
function slip(c, lines, at, word, was, first) {
  const late = Math.round((Date.now() - at) / 60000), stop = word === 'STOP'; return '<h1>' + esc(word || R.title(c)) + '</h1><p class="mid">#' + esc(c.no) + ' ' + KIND[c.kind] + (word ? ', ' + esc(R.title(c)) : '') + (was && was !== label(c) ? '<br><b>ON THE TICKET ' + esc(was) + (first ? ', SENT ' + R.hour(first) : '') + '</b>' : '') + '<br>' + R.hour(at) + ', ' + esc(R.name(c.server)) + (late > 5 ? '<br><b>SENT ' + late + ' MINUTES AGO</b>' : '') + '</p><hr>' +
    lines.map(function (x) { return '<div class="dish">' + (stop ? 'DO NOT MAKE<br>' : '') + x.qty + ' ' + esc(x.name) + '</div>' + x.mods.map(function (m) { return '<div class="in">' + esc(m.name) + '</div>'; }).join('') + (x.allergy ? '<div class="box">ALLERGY: ' + esc(x.note) + '</div>' : x.note ? '<div class="in"><b>' + esc(x.note) + '</b></div>' : '') + (x.seat ? '<div class="in">seat ' + x.seat + '</div>' : ''); }).join('');
}
/* @print @station — prints what is new for the station this device prints for, also while it is locked. Written down as printed only when it was handed to the printer */
function look() { if (!R.st || !R.cfg || R.cfg.paper == null || busy || line.length) return; const l = due(R.cfg.paper), none = l.filter(function (x) { return !x.html; }), some = l.filter(function (x) { return x.html; }); if (none.length) keep(none.reduce(function (n, x) { return n.concat(x.keys); }, [])); some.slice(0, 20).forEach(function (x) { R.paper(x.html, function () { if (!keep(x.keys)) { R.cfg.paper = null; R.tell('This device cannot remember what it printed, so it stopped printing tickets.', true); } }); }); }
const before = R.watch; R.watch = function () { if (before) before(); look(); }; setInterval(look, 10000);
/* @print @station @render — on the kitchen screen: whether this device prints the tickets of the station it shows */
R.paperPick = function () { const at = R.cfg.kitchen || '', on = R.cfg.paper != null; return '<button data-do="tickets" class="' + (on ? 'on' : '') + '">' + (on ? 'Printing: ' + esc(R.cfg.paper || 'all stations') : 'Print tickets here') + '</button>' + (on && R.cfg.paper !== at ? '<button data-do="tickets" data-other="1">Print ' + esc(at || 'all stations') + ' instead</button>' : ''); };
R.acts.tickets = function (d) {
  const at = R.cfg.kitchen || ''; if (R.cfg.paper != null && !d.other) { R.cfg.paper = null; R.keep(); R.tell('Tickets are not printed here any more.'); R.draw(); return; }
  if (!keep(due(at).reduce(function (n, x) { return n.concat(x.keys); }, [['began', '']]))) { R.tell('This device cannot remember what it printed, so it cannot print tickets.', true); return; }   /* what is there already was seen on the screen */
  R.cfg.paper = at; R.keep(); R.box('<h1>Tickets print here</h1><p>Every new order for ' + esc(at || 'all stations') + ' is printed on this device from now on. Keep this page open.</p><p class="soft">Set the receipt printer as the computer\'s own printer. Start Chrome with --kiosk-printing, or it asks each time.</p><div class="row"><button data-do="ticktest">Print a test</button><button class="go grow" data-do="shut">Done</button></div>'); R.draw();
};
R.acts.ticktest = function () { R.paper('<h1>Test</h1><p class="mid">' + esc(R.set().bizName || '') + '<br>' + R.hour(Date.now()) + '<br>This printer works.</p>'); };
R.acts.reprint = function (d) { const c = R.checks().byId.get(d.check), ids = d.lines.split(','), l = c ? c.lines.filter(function (x) { return ids.indexOf(x.line) >= 0 && !x.off; }) : []; if (l.length) R.paper(slip(c, l, l[0].sentAt)); };
})();
