/* @demo @website @screen — THE PRACTICE RESTAURANT (restaurant-demo.html): four pretend screens around one real hub, all in this page. Somebody rings an order up, sees it in the kitchen, takes the money,
   orders as a guest, and finds it all in the day's sales. It is kept on this device only after a yes, and Clear takes it all away again (facts/practice/keep.js) */
(function () {
'use strict';
const S = window.PracticeServer, keep = S.keep, $ = function (id) { return document.getElementById(id); }, esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
const PAGES = { Counter: 'try.html', Kitchen: 'try.html', Handheld: 'try.html', Guest: 'try-order.html' }, LABEL = { Counter: 'Counter', Kitchen: 'Kitchen', Handheld: 'Handheld', Guest: 'Guest\'s phone' }, TAB = { Guest: 'Guest' }, wide = window.matchMedia('(min-width:1080px)');
/* the way of one order, start to finish. Each ticks itself off when it has really happened */
const STEPS = [{ on: 'Counter', head: 'Ring up an order', words: 'On the Counter, press the green Counter button and tap a few dishes.', did: function (e) { return e.type === 'check.item'; } },
  { on: 'Counter', head: 'Send it to the kitchen', words: 'Press Send. The kitchen has it a moment later.', did: function (e) { return e.type === 'check.send'; } },
  { on: 'Kitchen', head: 'Cook it', words: 'On the Kitchen screen, press Done on a ticket.', did: function (e) { return e.type === 'check.bump'; } },
  { on: 'Counter', head: 'Take the money', words: 'Open the check and press Pay: cash, or the practice card reader. No card is charged.', did: function (e) { return e.type === 'check.pay'; } },
  { on: 'Guest', head: 'Order as a guest', words: 'On the guest\'s phone, pick a dish and send the order.', did: function (e) { return e.type === 'web.order'; } },
  { on: 'Counter', head: 'Say yes to it', words: 'The Counter shows the guest\'s order at the top. Open it and take it. If it is gone, send another.', did: function (e) { return e.type === 'web.answer' && e.payload.ok === true; } },
  { on: 'Counter', head: 'See what the day brought', words: 'Press Office. Your orders are in the sales.', did: null }];
let hub = null, from = 0, seen = 0, mem = {}, kept = false, asked = false, stopped = false, side = 'Kitchen', now = 'Counter', openAll = false, bill = '', last = null, remind = 0; const did = STEPS.map(function () { return false; }), dots = {};

/* ---------- what the screens use ---------- */
/* @demo @hub — one request of a screen. What it changed is on this device before the screen hears of it, when it is kept at all */
async function ask(screen, method, url, headers, body) { if (stopped) return { status: 503, text: '{"refused":"this window is not in use any more"}' }; const a = await hub.ask(screen, method, url, headers, body); if (kept) await store(); look(); return a; }
/* @demo @storage — keeps the newest state, when there was a yes. A disk that refuses is said once, and the practice goes on */
let storing = null; function store() { if (!kept || !last || stopped) return storing || Promise.resolve(); const s = last; last = null; storing = keep.save(s, from).catch(function (e) { if (e && e.message === 'taken') { stop(); return; } kept = false; bar(); note('Your newest changes are not kept' + (full(e) ? ': this browser has no room left.' : '.') + ' You can go on, but they are gone when you close this page. What was kept before is still on this device: Clear takes it away.'); }); return storing; }
/* @demo @storage @error — whether the device has no room */
function full(e) { return !!e && e.name === 'QuotaExceededError'; }
window.Practice = { people: S.people, home: location.href.split('#')[0] + '#', ask: ask, key: function (n) { return hub.key(n); }, ready: function (n) { document.body.dataset[n.toLowerCase()] = 'ready'; }, memory: function (n) { return mem[n] || (mem[n] = {}); },
  /* @demo @customer — the address for guests, pressed on a screen: the pretend phone has it here */
  guest: function () { if (!$('billbar').hidden && $('billgo').hidden) $('menugo').click(); go('Guest'); },
  /* @demo @storage — a screen remembered something small: it goes along with the next state, or by itself a moment later */
  remember: function () { clearTimeout(remind); remind = setTimeout(function () { if (!kept || !hub) return; keep.more(mem); last = last || hub.last(); store(); }, 400); } };

/* ---------- what happened ---------- */
/* @demo — looks at what is new on the hub: ticks steps off, marks the screens where something waits, and asks once whether to keep it */
function look() {
  const l = hub.facts(); let mine = false;
  for (; seen < l.length; seen++) { const e = l[seen]; if (seen < from) continue; if (e.actor != null || e.type === 'web.order') mine = true; STEPS.forEach(function (s, i) { if (s.did && !did[i] && s.did(e)) did[i] = true; }); if (e.type === 'check.send') mark('Kitchen'); if (e.type === 'web.order') mark('Counter'); if (e.type === 'card.link') phone(e.payload.link, 'The guest has the bill on their phone.'); }
  const f = frame('Counter'), R = f && f.contentWindow && f.contentWindow.R; if (!did[6] && did[3] && R && R.who && R.ui.tab === 'office' && (R.ui.office || 'today') === 'today') did[6] = true;
  if (mine && !kept && !asked) { asked = true; $('ask').hidden = false; } guide();
}
/* @demo @screen — a dot on a screen that is not in view */
function mark(n) { if (!shown(n)) { dots[n] = true; tabs(); } }
/* @demo @card @sms — a bill for the pretend phone: from the code at the table, or as a text */
function phone(link, words) { bill = link; $('billsay').textContent = words; $('billgo').hidden = false; $('billbar').hidden = false; mark('Guest'); }

/* ---------- the page ---------- */
/* @demo @screen — the frame of a screen, when it was opened already */
function frame(n) { return document.querySelector('iframe[data-screen="' + n + '"]'); }
/* @demo @screen — whether a screen is in view */
function shown(n) { return wide.matches ? n === 'Counter' || n === side : n === now; }
/* @demo @screen — opens a screen: beside the counter where there is room, else in its place */
function go(n) { now = n; if (n !== 'Counter') side = n; delete dots[n]; layout(); }
/* @demo @screen @render — the screens in view, each loaded the first time somebody looks at it */
function layout() {
  Object.keys(PAGES).forEach(function (n) { const pane = $('pane-' + n), up = shown(n); pane.hidden = !up; if (up && !frame(n) && hub) { const f = document.createElement('iframe'); f.dataset.screen = n; f.title = LABEL[n]; f.src = 'packs/restaurant/' + PAGES[n]; pane.append(f); } if (up) delete dots[n]; }); tabs(); guide();
}
/* @demo @render — writes a part of the page anew, and a keyboard that was on one of its buttons stays on it */
function draw(el, html) { const a = document.activeElement, k = a && el.contains(a) ? a.dataset : null; el.innerHTML = html; if (!k) return; const b = k.go ? el.querySelector('[data-go="' + k.go + '"]') : el.querySelector('[data-all]'); (b || $('tabs').querySelector('[aria-pressed=true]') || $('again')).focus(); }
/* @demo @screen @render — the row of screens */
function tabs() { draw($('tabs'), Object.keys(PAGES).filter(function (n) { return !wide.matches || n !== 'Counter'; }).map(function (n) { return '<button type="button" data-go="' + n + '" title="' + esc(LABEL[n]) + '" aria-pressed="' + (wide.matches ? n === side : n === now) + '">' + esc(TAB[n] || LABEL[n]) + (dots[n] ? '<i class="dot" title="Something new"></i>' : '') + '</button>'; }).join('')); }
/* @demo @render — the next step, or all of them */
let drawn = ''; function guide() {
  const next = did.indexOf(false), n = did.filter(Boolean).length; let html;
  if (next < 0) html = '<p><b>That was an order, start to finish.</b> This is the real program, still being built: no real card reader has been tried with it yet. <a href="contact.html">Ask us about yours</a> or <a href="restaurant.html">read more</a>.</p>';
  else html = '<p><span class="count">' + n + ' of ' + STEPS.length + '</span> <b>' + esc(STEPS[next].head) + '.</b> ' + esc(STEPS[next].words) + (shown(STEPS[next].on) ? '' : ' <button type="button" class="link" data-go="' + STEPS[next].on + '">Show the ' + esc(LABEL[STEPS[next].on].toLowerCase()) + '</button>') + ' <button type="button" class="link" data-all aria-expanded="' + openAll + '">' + (openAll ? 'Hide steps' : 'All steps') + '</button></p>';
  if (openAll && next >= 0) html += '<ol>' + STEPS.map(function (s, i) { return '<li class="' + (did[i] ? 'done' : '') + '">' + (did[i] ? '<span aria-label="Done">✓</span> ' : '') + '<b>' + esc(s.head) + '</b></li>'; }).join('') + '</ol>'; if (html !== drawn) draw($('guide'), drawn = html);
}
/* @demo @storage @render — whether it is kept, in words, and what can be done about it */
function bar() { $('state').textContent = kept ? 'Kept here' : 'Not kept'; $('state').className = kept ? 'yes' : ''; $('keep').hidden = kept; $('clear').hidden = !kept && !keep.has(); }
/* @demo — words over the page, until they are read */
function note(t) { $('notesay').textContent = t; $('note').hidden = false; }
/* @demo @storage — another window has it now: this one stops, and says so */
function stop() { stopped = true; if (!$('stop').open) $('stop').showModal(); }
/* @demo @storage @permission — somebody said yes. Where one is kept already, by another window or by a visit before, it asks which */
async function yes() {
  if (!hub || kept || holding) return; $('ask').hidden = true; if (!keep.has() || broken) { await hold(); return; }
  sure('One is kept here already', 'This browser already keeps a practice restaurant, with its own orders. Only one can be kept: open that one and leave the orders of this window, or put this one in its place and lose the orders of that one.', 'Keep this one', hold, 'Open the kept one', function () { location.reload(); });
}
/* @demo @storage @permission — keeps what is here now, from here on */
let holding = false, broken = false; async function hold() {
  if (holding) return; holding = true; try { keep.more(mem); const s = hub.last(); last = null; await keep.start(s, from); kept = true; if (hub.last() !== s) { last = hub.last(); await store(); } broken = false; }
  catch (e) { note(full(e) ? 'It is not kept: this browser has no room left for it. You can go on, but your orders are gone when you close this page.' : keep.has() ? 'This one is not kept: the browser refused. What was kept before is still there.' : 'It is not kept: this browser keeps nothing for this page. A private window does that, or a setting. You can go on, but your orders are gone when you close it.'); } holding = false; bar(); rest();
}
/* @demo @render — a keyboard whose button went away goes on from the words beside it, or from the screens */
function rest() { const s = $('state'); (s.offsetParent ? s : $('tabs').querySelector('[aria-pressed=true]') || $('again')).focus(); }
/* @demo @clock — the day a practice restaurant began, as a restaurant counts its days (they turn at 4 in the morning) */
const day = function (t) { return new Date(t - 144e5).toDateString(); }; let began = 0;
/* @demo @clock @render — its sample day is over: the kitchen would show yesterday's tickets as very late. Said once, with the way to a fresh one */
function old() { if (!hub || stopped || !began || day(began) === day(Date.now())) return; const far = Date.now() - began > 5 * 864e5; $('daysay').textContent = 'These orders are from ' + new Date(began).toLocaleDateString([], far ? { month: 'long', day: 'numeric' } : { weekday: 'long' }) + ', so the kitchen shows them as very late. Do you want a fresh day?'; $('day').hidden = false; began = 0; }
/* @demo @startup — opens the hub: new, or as it was kept */
async function open(fresh) {
  let saved = null; if (!fresh && keep.has()) { try { saved = await keep.load(); kept = true; if (!saved) note('What was kept here is gone: the browser took it away. This is a new practice restaurant, and it is kept again.'); } catch (e) { broken = true; note('What was kept here cannot be read. This is a new practice restaurant, and it is not kept. Clear takes the old one away.'); } } mem = saved ? saved.more : {};
  hub = await S.open(saved, { save: function (s) { last = s; if (kept) store(); }, text: function (t) { const m = /\/pay\/([\w-]+)/.exec(t.body); if (m) phone(m[1], 'New text: “' + t.body.split(': ')[0] + '”'); } }); from = hub.from; seen = 0; began = hub.facts().slice(0, from).reduce(function (m, e) { return Math.max(m, e.hlc.t); }, 0); keep.more(mem); if (kept) { last = hub.last(); await store(); } look(); if (saved) $('ask').hidden = true; old();
}
/* @demo @hub — begins again with the sample restaurant, in new screens. A window that keeps nothing touches nothing that is kept */
async function again() {
  if (kept && await keep.taken()) { stop(); return; } Object.keys(PAGES).forEach(function (n) { const f = frame(n); if (f) f.remove(); delete document.body.dataset[n.toLowerCase()]; }); if (hub) await hub.close(); hub = null; last = null; did.fill(false); Object.keys(dots).forEach(function (k) { delete dots[k]; }); asked = false; $('ask').hidden = $('billbar').hidden = $('note').hidden = $('day').hidden = true; await open(true); now = 'Counter'; side = 'Kitchen'; bar(); layout();
}
/* @demo — asks before something is thrown away */
function sure(head, words, press, then, other, instead) { $('surehead').textContent = head; $('surewords').textContent = words; $('sureyes').textContent = press; $('sureor').hidden = !other; $('sureor').textContent = other || ''; $('sureor').onclick = function () { $('sure').close(); instead(); }; $('sureno').onclick = function () { $('sure').close(); }; $('sure').showModal(); $('sureno').focus(); $('sureyes').onclick = async function () { $('sure').close(); try { await then(); } catch (e) { note('That did not work: ' + e.message + '. Load the page again.'); } }; }
document.addEventListener('click', function (e) {
  const g = e.target.closest('[data-go]'); if (g) { go(g.dataset.go); return; } if (e.target.closest('[data-all]')) { openAll = !openAll; guide(); return; } const b = e.target.closest('[data-shut]'); if (b) { $(b.dataset.shut).hidden = true; rest(); }
});
$('askyes').onclick = $('keep').onclick = yes; $('here').onclick = function () { location.reload(); };
/* a browser may close a dialog whatever a page says: it comes back, because behind it nothing works */
$('stop').addEventListener('cancel', function (e) { e.preventDefault(); }); $('stop').addEventListener('close', function () { if (stopped) $('stop').showModal(); }); window.addEventListener('storage', bar);
$('dayyes').onclick = $('again').onclick = function () { sure('Start over?', 'Your practice orders go, and the sample restaurant comes back as it was.' + (kept ? ' It stays kept on this device.' : ''), 'Start over', again); };
$('clear').onclick = function () { sure('Clear this device?', 'Everything this practice restaurant kept in this browser is deleted, your yes too. You begin again with the sample restaurant.', 'Clear it', async function () { kept = false; last = null; if (storing) await storing; await keep.clear(); mem = {}; await again(); }); };
$('billgo').onclick = function () { go('Guest'); const f = frame('Guest'); f.src = 'about:blank'; setTimeout(function () { f.src = 'packs/restaurant/try-bill.html#' + bill; }, 0); $('billsay').textContent = 'The guest\'s bill'; $('billgo').hidden = true; $('menugo').hidden = false; };
$('menugo').onclick = function () { frame('Guest').src = 'packs/restaurant/' + PAGES.Guest; $('billbar').hidden = $('menugo').hidden = true; };
wide.addEventListener('change', layout); document.addEventListener('visibilitychange', async function () { if (document.hidden || !kept || stopped) return; try { if (await keep.taken()) stop(); } catch (e) { /* the next order says it */ } }); document.addEventListener('visibilitychange', function () { if (!document.hidden) old(); });
/* somebody scanned a practice code with another phone: that order is on the device where it was made */
if (/^#\/(pay|order)/.test(location.hash)) { history.replaceState(null, '', location.pathname); note('That code is for a pretend order, and pretend orders never leave the window they were made in. Try your own here.'); }
open(false).then(function () { bar(); layout(); $('loading').remove(); }, function (e) { $('loading').innerHTML = '<p>The practice restaurant did not open: ' + esc(e.message) + '</p><button type="button" class="btn" id="fresh">Start a new one</button>'; $('fresh').onclick = async function () { try { kept = false; await keep.clear(); } catch (x) { /* it begins anew all the same */ } location.reload(); }; });
})();
