/* @order @screen — dishes that go to another check: some of them onto a check of their own or somebody else's, or all of them when two tables become one (packs/restaurant/move.js). What a dish is,
   and whether the kitchen has it, goes with it (facts/modules/checks.js, check.move) */
(function () {
'use strict';
const R = window.R, esc = R.esc, KEY = 'custompos_restaurant_moves';
/* @order — why nothing can leave a check now, or nothing: money is on it, or on its way */
function stuck(c) { return c.pays.length ? 'Somebody paid on this check already. Bring the other dishes here instead.' : R.view('cards').open.some(function (a) { return a.check === c.id; }) ? 'A card is on a reader for this check. Wait until that is over.' : ''; }
/* @order — what can go: everything that was not taken off */
const live = function (c) { return c.lines.filter(function (x) { return !x.off; }); };
R.acts.move = function () {
  const c = R.now(), why = stuck(c), l = live(c), others = R.checks().open.filter(function (x) { return x.id !== c.id && x.known; }).sort(function (a, b) { return R.title(a).localeCompare(R.title(b), undefined, { numeric: true }); }); if (why || !l.length) { R.tell(why || 'Nothing is on this check.', true); return; }
  R.box('<h1>Move dishes</h1>' + (c.deal ? '<p class="alert">This check has a discount: ' + esc(c.deal.reason) + '. What goes to another check does not take it along.</p>' : '') + R.partyMoves(c) + '<form data-form="move"><label>To<select name="to"><option value="">A new check</option>' + others.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(R.title(x)) + ' #' + esc(x.no) + ', ' + R.money(x.sums.total) + (x.deal ? '. It has a discount, and what goes there gets it too' : '') + '</option>'; }).join('') + '</select></label><div style="margin-top:12px"><button type="button" data-do="moveall">All of them</button></div>' + l.map(function (x) { return '<label class="tick"><input type="checkbox" name="line" value="' + esc(x.line) + '"><span class="grow">' + x.qty + ' ' + esc(x.name) + (x.seat ? ' <span class="soft">seat ' + x.seat + '</span>' : '') + '</span><span class="num">' + R.money(R.C.lineCents(x)) + '</span></label>'; }).join('') + '<div class="row" style="margin-top:14px"><button type="button" data-do="shut">Cancel</button><button class="go grow">Move</button></div></form>');
};
R.acts.moveall = function () { const l = Array.from(document.querySelectorAll('#box [name=line]')), all = l.every(function (x) { return x.checked; }); l.forEach(function (x) { x.checked = !all; }); };
/* @order @storage — new checks that wait for the hub's word on the move they were opened for: [[check, the move's id]]. Kept on this device, so a day without a connection or a new page changes nothing */
const waiting = function () { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }, wait = function (l) { try { localStorage.setItem(KEY, JSON.stringify(l.slice(-200))); } catch (e) { /* then an empty check may stay, and somebody closes it */ } };
/* @order @hub @fact — the hub said no to the move, so the new check it was for is not needed: nothing is on it, and it goes away again. Written in the name of whoever works here */
const before = R.watch; R.watch = function () {
  if (before) before(); if (!R.who) return; const l = waiting(); if (!l.length) return; const left = l.filter(function (x) { const e = R.st.log.get(x[1]); return e && !e.pos && !R.no.has(x[1]); }), no = l.filter(function (x) { return R.no.has(x[1]); }); if (left.length === l.length) return; wait(left);
  no.forEach(function (x) { const c = R.checks().byId.get(x[0]); if (!c || c.lines.length || c.pays.length || c.gone) return; if (R.ui.check === x[0]) R.ui.check = null; R.mine('check.set', { id: x[0], set: { gone: true } }); });
};
/* @order @fact — writes the move. When everything goes to another check, the two become one: the seats of this one come after the seats there, and the guests are counted together */
R.forms.move = function (f) {
  const c = R.now(), why = stuck(c), l = Array.from(f.querySelectorAll('[name=line]:checked'), function (x) { return x.value; }), t = f.to.value ? R.checks().byId.get(f.to.value) : null, all = l.length === live(c).length; if (why) { R.shut(); R.tell(why, true); return; } if (!l.length) { R.tell('Pick what goes.', true); return; } if (!t && all) { R.tell('That is the whole check. Pick the check it goes to.', true); return; }
  if (all && c.deal) { R.tell('This check has a discount, and it would be lost. Take it off first (Change, Discount), then give it again on the other check.', true); return; }
  if (l.length > 200) { R.tell('No more than 200 at once.', true); return; } const id = t ? t.id : R.id('c'), no = t ? t.no : R.nextNo(), seats = t && all ? Math.min(100, t.lines.reduce(function (n, x) { return Math.max(n, x.seat || 0); }, t.guests)) : 0;
  let wrote = null; const ok = R.many([['check.open', t ? null : Object.assign({ id: id, no: no, taxPpm: c.taxPpm, set: { kind: c.kind, table: c.table, name: c.name, server: c.server } }, R.C.partyGoes(c) ? { party: R.C.partyGoes(c) } : {})], ['check.move', Object.assign({ id: c.id, to: id, lines: l }, seats ? { seats: seats } : {}, t && all && c.guests ? { guests: Math.min(500, c.guests) } : {})]], function (x) { if (!x[1]) return true; wrote = R.mine(x[0], x[1]); return !!wrote; }); if (!ok) return; if (!t) wait(waiting().concat([[id, wrote.id]]));
  R.shut(); if (all) R.ui.check = id; R.ui.seat = null; R.draw(); R.tell(all ? 'Now one check, #' + no + '.' : l.length + (l.length === 1 ? ' dish' : ' dishes') + ' went to #' + no + '.');
};
/* @order @render — on the check they left: how many went where */
R.movedOff = function (c) { const to = new Map(); c.moved.forEach(function (id) { to.set(id, (to.get(id) || 0) + 1); }); return Array.from(to, function (x) { const t = R.checks().byId.get(x[0]); return t ? '<button class="line soft" data-do="check" data-id="' + esc(t.id) + '">' + x[1] + (x[1] === 1 ? ' dish' : ' dishes') + ' went to #' + esc(t.no) + '</button>' : ''; }).join(''); };
})();
