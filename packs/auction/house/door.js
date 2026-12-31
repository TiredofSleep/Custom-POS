/* @auction @screen @order — PICK-UP (packs/auction/house/door.js): what a buyer may carry away. Whoever stands at the door sees whether the bill is paid, ticks what goes, and it is written down with who
   and when. What is not paid, or held back, goes only with a manager's PIN */
(function () {
'use strict';
const R = window.R, B = window.AuctionBooks, esc = R.esc;
/* @auction @render — with no number open: whose lots are still here, first those who paid */
function waiting() {
  const l = Array.from(R.books().bills.values()).map(function (b) { return { b: b, n: b.falls.filter(function (f) { return !f.outAt; }).length }; }).filter(function (x) { return x.n; }).sort(function (a, b) { return (a.b.why || a.b.balanceCents > 0 ? 1 : 0) - (b.b.why || b.b.balanceCents > 0 ? 1 : 0) || a.b.no.localeCompare(b.b.no, 'en', { numeric: true }); });
  return '<h2>' + (l.length ? 'Still here (' + l.length + (l.length === 1 ? ' number' : ' numbers') + ')' : 'Everything is picked up') + '</h2>' + l.slice(0, 200).map(function (x) { const b = x.b; return '<button class="line" data-do="doorno" data-no="' + esc(b.no) + '"><b class="no">' + esc(b.no) + '</b><span class="grow">' + esc(b.name) + ' <span class="soft">' + x.n + (x.n === 1 ? ' lot' : ' lots') + '</span></span><span class="' + (b.why || b.balanceCents > 0 ? 'alert' : 'soft') + '">' + (b.why ? 'look at the bill' : b.balanceCents > 0 ? 'owes ' + R.money(b.balanceCents) : 'paid') + '</span></button>'; }).join('');
}
R.screens.door = function () {
  return R.page_(function () {
    const b = R.ui.no ? R.bill(R.ui.no) : null, look = '<form data-form="doorfor" data-keep data-for="door" class="row"><label class="grow">Number or name<input name="q" data-first autocomplete="off" maxlength="80"></label><button class="go">Show the lots</button></form>'; if (!b) return look + waiting();
    const here = b.falls.filter(function (f) { return !f.outAt; }), gone = b.falls.filter(function (f) { return f.outAt; }), owes = b.why || b.balanceCents > 0, one = function (f) { return '<label class="line tick"><input type="checkbox" name="lot" value="' + esc(f.id) + '"' + (f.held ? '' : ' checked') + '><b class="no">' + esc(f.lotNo + f.piece) + '</b><span class="grow">' + esc(f.title || 'Lot ' + f.lotNo) + (f.qty > 1 ? ' <span class="soft">' + f.qty + ' of them</span>' : '') + (f.held ? ' <span class="alert">held back: ask first</span>' : '') + '</span></label>'; };
    return look + '<h1>' + esc(b.no) + ' <span>' + esc(b.name || 'nobody checked in with this number') + '</span></h1>' + '<div data-live="paidyet"></div>' +
      (here.length ? '<form data-form="handout" data-keep data-for="door"><input type="hidden" name="no" value="' + esc(b.no) + '">' + here.map(one).join('') + '<div class="row" style="margin-top:14px"><button type="button" data-do="tobill" data-no="' + esc(b.no) + '">The bill</button><button class="' + (owes ? 'bad' : 'go') + ' grow big" data-live="handout"></button></div></form>' : '<p>' + (b.falls.length ? 'Everything is picked up.' : 'Nothing bought.') + '</p>') +
      (gone.length ? '<h2>Picked up</h2>' + gone.map(function (f) { return '<div class="line"><b class="no">' + esc(f.lotNo + f.piece) + '</b><span class="grow">' + esc(f.title) + ' <span class="soft">' + R.dayName(f.outAt) + ', ' + R.hour(f.outAt) + '</span></span><button class="quiet" data-do="notout" data-id="' + esc(f.id) + '">It is still here</button></div>'; }).join('') : ''); });
};
/* @auction @money @render — whether the bill is paid, and what the button does: they change also under somebody who ticks lots */
R.live.paidyet = function () { const b = R.ui.no && R.bill(R.ui.no); return !b ? '' : b.why ? '<p class="alert">This bill cannot be worked out. Nothing goes before it is put right under Clerk.</p>' : b.balanceCents > 0 ? '<p class="owes">Not paid: owes <b class="num">' + R.money(b.balanceCents) + '</b></p>' : '<p class="owes paid">Paid</p>'; };
R.live.handout = function () { const b = R.ui.no && R.bill(R.ui.no); return b && (b.why || b.balanceCents > 0) ? 'Hand out all the same (manager)' : 'Handed out'; };
R.acts.doorno = function (d) { R.ui.no = d.no; R.clear(); R.draw(); };
R.forms.doorfor = function (f) { const t = f.q.value; if (t.trim()) R.pickNo(t, function (no) { R.ui.no = no; R.clear(); R.draw(); R.focus(); }); };
/* @auction @fact @permission — what was ticked goes. Judged by the bill as it is now, not as it was when the page was drawn */
R.forms.handout = function (f) {
  const b = R.bill(f.no.value), ids = Array.from(f.querySelectorAll('[name=lot]:checked'), function (x) { return x.value; }), s = R.sale().sale; if (!b) return; if (!ids.length) { R.tell('Tick what goes.', true); return; } if (b.why) { R.tell('Put the bill right first, under Clerk.', true); return; }
  const go = function (p) { for (let i = 0; i < ids.length; i += 400) if (!R.put('lots.out', { sale: s, by: p.id, ids: ids.slice(i, i + 400) }, p)) return; R.clear(); R.tell(ids.length === 1 ? 'One lot went to number ' + b.no + '.' : ids.length + ' lots went to number ' + b.no + '.'); if (!R.bill(b.no).falls.some(function (x) { return !x.outAt; })) R.ui.no = null; R.draw(); R.focus(); }, held = b.falls.some(function (x) { return x.held && ids.indexOf(x.id) >= 0; });
  if (b.balanceCents > 0 || held) R.allowed('adjust', b.balanceCents > 0 ? 'Number ' + b.no + ' owes ' + R.money(b.balanceCents) + '. Hand it out all the same?' : 'One of these is held back. Hand it out all the same?', go); else go(R.who);
};
R.acts.notout = function (d) { if (R.mine('lots.out', { sale: R.sale().sale, ids: [d.id], off: true })) R.tell('It is still here.'); };
})();
