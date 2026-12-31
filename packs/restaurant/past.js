/* @station @storage @report — old checks on a screen (packs/restaurant/past.js). Once a week the hub puts away every check that ended more than five weeks ago (facts/past.js), and this screen lets go of the same
   ones the next time it starts, so it opens as fast in its tenth year as in its first week. Who looks at a time that is put away gets it from the hub while they look; nothing of it is kept here again */
(function () {
'use strict';
const R = window.R, C = R.C, F = R.F, DAY = 86400000, MOST = 40000, OWN = (window.CustomPOSPage || {}).key || 'custompos_restaurant', KEY = function () { return OWN + '_past_' + R.cfg.station; };
/* @hub @station — asks the hub's door for old checks: its answer, or null when none came in time */
async function ask(q, token, ms) { try { const r = await fetch(R.cfg.hub.replace(/\/$/, '') + '/v2/past', { method: 'POST', headers: { 'content-type': 'application/json', 'x-custompos-token': token }, body: JSON.stringify(q), signal: AbortSignal.timeout(ms) }); return r.ok ? await r.json() : null; } catch (e) { return null; } }
/* @storage — up to which time of putting away this screen has let go: {epoch: of which hub, cut}, or null when it never did */
function mark(v) { try { if (v) localStorage.setItem(KEY(), JSON.stringify(v)); else return JSON.parse(localStorage.getItem(KEY()) || 'null'); } catch (e) { /* then it is asked again next time */ } return v || null; }
let again = 0;   /* when to ask the hub again for what it could not give */
/* @storage — where it is kept when this screen last heard everything */
const HEARD = function () { return OWN + '_heard_' + R.cfg.station; };
/* @storage @sync — when this screen last had everything the hub has. One that was away while a check was paid and then put away never hears of that payment, so it must let go before anybody works on it */
function heard(v) { try { if (v) localStorage.setItem(HEARD(), String(v)); else return Number(localStorage.getItem(HEARD())) || 0; } catch (e) { /* asked again at the next start */ } return v || 0; }
/* @storage — one request of this device's own store, as a promise */
const done = function (q) { return new Promise(function (ok, no) { q.onsuccess = function () { ok(q.result); }; q.onerror = function () { no(q.error); }; }); };
/* @storage — this screen's own record, or null when there is none yet: it is never made here (facts/store/browser.js does that) */
function own() { return new Promise(function (ok) { const q = indexedDB.open(((window.CustomPOSPage || {}).store || 'custompos-restaurant-') + R.cfg.station, 1); q.onupgradeneeded = function () { q.transaction.abort(); }; q.onsuccess = function () { ok(q.result); }; q.onerror = function (e) { e.preventDefault(); ok(null); }; q.onblocked = function () { ok(null); }; }); }
/* @storage @fact — takes these facts out of the record: every row about one of them, in one go or not at all */
function drop(db, ids) { return new Promise(function (ok, no) { const t = db.transaction(['journal'], 'readwrite'), q = t.objectStore('journal').openCursor(); q.onsuccess = function () { const c = q.result; if (!c) return; if (ids.has(F.past.idOf(c.value))) c.delete(); c.continue(); }; t.oncomplete = ok; t.onerror = t.onabort = function () { no(t.error); }; }); }
/* @startup @station @storage — before the record is read: lets go of what the hub has put away since the last time. With another window at work on the record it starts as it is. With no hub too, and lets go when it is back (behind) */
R.tidy = async function (token) {
  let db = null; try {
    const L = JSON.parse(localStorage.getItem('custompos-lease:' + R.cfg.station) || 'null'); if (L && L.nonce && Number(L.until) > Date.now()) return; let was = mark();
    db = await own(); const n = db ? await done(db.transaction(['journal']).objectStore('journal').count()) : 0; if (!n) { heard(Date.now()); const a = token ? await ask({ newest: true }, token, 4000) : null; if (a) mark({ epoch: a.epoch, cut: a.cut }); return; }   /* a new screen is given only what is at hand, so nothing in it is old */
    if (!was) was = { epoch: '', cut: 0 }; const slow = was.due || heard() < Date.now() - 25 * DAY; const key = ((await done(db.transaction(['meta']).objectStore('meta').get('access'))) || {}).token; if (!key) return;
    for (const until = Date.now() + 60000; Date.now() < until;) { const a = await ask({ gone: was.cut, epoch: was.epoch }, key, slow || was.ids ? 25000 : 3000); if (!a) return; if (a.ids.length) { if (!document.querySelector('.pad')) document.getElementById('app').innerHTML = '<main><p>One moment: old ' + R.n.check + 's are put away.</p></main>'; await drop(db, new Set(a.ids)); } was = { epoch: a.epoch, cut: a.cut }; if (a.cut < a.last) was.due = true; mark(was); was.ids = true; if (!was.due) { heard(Date.now()); return; } }
  } catch (e) { /* it starts as it is */ } finally { if (db) db.close(); }
};
/* @sync @station @money — whether this screen was away from before the last cut on, or nobody knows how long: a check it has as open may have been paid and put away since */
function behind() { const l = R.st && R.view('past').last, h = heard(); return !!(l && h < l.at); }
/* @sync @startup — such a screen starts again as soon as it has everything, whoever is working on it, and lets go before it shows anything. Only a card that is being typed or read is waited for. The hub is asked first:
   when it cannot give the old checks, the screen says so and works on, and asks again every ten minutes without a word */
const sync = R.sync; R.sync = async function () {
  if (R.busy) return; await sync(); if (!R.online || !R.whole || !R.st) return; if (!behind()) { if (Date.now() - heard() > 60000) heard(Date.now()); return; } if (R.busyCard() || Date.now() < again) return; const first = !again; again = Date.now() + 600000;
  const app = document.getElementById('app'), m = mark(); if (first) app.innerHTML = '<main><p>One moment: this screen was away for long and catches up.</p></main>'; const a = await ask({ gone: m ? m.cut : 0, epoch: m ? m.epoch : '' }, R.st.accessToken, 25000); let n = 9; try { n = Number(sessionStorage.getItem('custompos_restaurant_caught')) || 0; } catch (e) { /* without it, not at all: it must not go round and round */ }
  if (!a || a.last < R.view('past').last.cut || n > 2 || R.busyCard()) { if (first) R.last = ''; R.draw(); return; } sessionStorage.setItem('custompos_restaurant_caught', String(n + 1)); location.reload();
};
const bar = R.webBar; R.webBar = function () { return (behind() ? '<div class="say bad" role="alert">This screen was away for long, and the hub cannot give it the old ' + R.n.check + 's now. One that looks open here may be paid. Look on another screen before you take money for it.</div>' : '') + bar(); };
/* @station @storage — whether the hub has put checks away that this screen still holds; then the next start lets go of them */
function due() { const l = R.st && R.view('past').last, m = l && mark(); if (!l || (m && !m.due && m.epoch === R.st.epoch && m.cut >= l.cut)) return false; if (!m || !m.due) mark(m && m.epoch === R.st.epoch ? { epoch: m.epoch, cut: m.cut, due: true } : { epoch: R.st.epoch, cut: 0, due: true }); return true; }
/* @startup @station — where nobody is signed in it starts again for that, at most once a day */
setInterval(function () { const AT = 'custompos_restaurant_tidied'; if (!R.st || !R.online || !due() || R.who || !document.querySelector('.pad') || R.ui.pin || R.st.outbox().events.length) return; try { if (Date.now() - Number(localStorage.getItem(AT) || 0) < 86400000) return; localStorage.setItem(AT, String(Date.now())); } catch (e) { return; } location.reload(); }, 5000);

/* ---------- a time that is put away ---------- */
let got = new Map(), webs = new Map(), spans = [];   /* the old checks that were fetched, by id; their orders from the website; and the times: {from, to, state: 'on its way', 'here' or 'no', at, wait} */
/* @hub @report — fetches the checks of a time, a part at a time */
async function fetchOld(s) {
  let after = 0; const l = [], w = []; do { const a = await ask({ from: Math.max(0, Math.floor(s.from)), to: Math.ceil(s.to), after: after }, R.st.accessToken, 30000); if (!a || !Array.isArray(a.facts)) { s.state = 'no'; s.at = Date.now(); R.draw(); return false; } l.push.apply(l, C.fold(a.facts.filter(function (e) { return e.aggregate === C.AGG; })).checks); F.online.fold(a.facts.filter(function (e) { return e.aggregate === F.online.AGG; })).orders.forEach(function (o) { w.push(o); }); after = a.next; } while (after);
  if (got.size > MOST) { got = new Map(); webs = new Map(); spans = [s]; } l.forEach(function (c) { got.set(c.id, c); }); w.forEach(function (o) { webs.set(o.order, o); }); s.state = 'here'; s.n = l.length; R.draw(); return true;
}
/* @report — the time that covers another one, asked for when there is none. null: nothing of it is put away */
function span(from, to) {
  const cut = R.st && R.view('past').last; if (!cut || from >= cut.at) return null; const end = Math.min(to, cut.at); let s = spans.find(function (x) { return x.from <= from && x.to >= end && x.epoch === R.st.epoch; });
  if (s && s.state === 'no' && Date.now() - s.at > 5000) { spans.splice(spans.indexOf(s), 1); s = null; } if (!s) { s = { from: from, to: end, epoch: R.st.epoch, state: 'on its way' }; spans.push(s); s.wait = fetchOld(s); } return s;
}
/* @report — how much is known of a check: of two that differ, the hub's and this screen's, the one with more is right */
function much(c) { return c.lines.length + c.pays.length + c.refunds.length + c.lines.filter(function (x) { return x.off || x.sentAt; }).length; }
/* @report @order — every check something may have happened to between two times: those at hand, and those the hub has put away. The list says when some are not here: wait ('on its way' or 'no') */
R.between = function (from, to) {
  const s = span(from, to), here = R.checks(); if (!s) return here.checks; const l = here.checks.slice(); if (s.state !== 'here') { l.wait = s.state; return l; } const at = new Map(); l.forEach(function (c, i) { at.set(c.id, i); }); got.forEach(function (c, id) { if (!at.has(id)) l.push(c); else if (much(c) > much(l[at.get(id)])) l[at.get(id)] = c; }); return l;
};
/* @report @order — the orders from the website: those at hand, and those that came back with old checks (between) */
R.webOrders = function () { const v = R.view('online'); return v.orders.concat(Array.from(webs.values()).filter(function (o) { return !v.byId.has(o.order); })); };
/* @report — the same, waited for: the list, or null when the hub does not answer */
R.betweenNow = async function (from, to) { const s = span(from, to); if (s && !(await s.wait)) return null; const l = R.between(from, to); return l.wait ? null : l; };
/* @report @render — said in place of sums that would be wrong */
R.oldWords = function (wait) { return '<p class="' + (wait === 'no' ? 'alert' : 'soft') + '" role="status">' + (wait === 'no' ? 'The ' + R.n.check + 's of that time are put away on the hub, and it does not answer. They come as soon as it does.' : 'Looking up the ' + R.n.check + 's of that time…') + '</p>'; };

/* ---------- an old check that is looked for ---------- */
let seek = { text: '', found: null };
/* @search @order @render — under the checks that were found here: those further back */
R.olderPart = function (text) {
  if (!text || !R.view('past').last) return ''; const a = seek.text === text ? seek.found : null, days = Math.floor((Date.now() - R.view('past').last.at) / DAY); if (!a) return '<p><button data-do="older">Look further back than ' + days + ' days</button></p>'; if (a === 'no') return '<p class="alert">The hub does not answer. <button data-do="older">Look again</button></p>'; if (a === 'on its way') return '<p class="soft">Looking further back…</p>';
  return '<h2>Further back (' + a.length + ')</h2>' + (a.length ? '<div class="tiles">' + a.map(function (c) { return '<button class="tile" data-do="oldcheck" data-id="' + R.esc(c.id) + '"><b>' + R.esc(c.place ? 'Table ' + c.place : c.name || '#' + c.no) + '</b><span class="soft">#' + R.esc(c.no) + (c.name && c.place ? ' · ' + R.esc(c.name) : '') + ' · ' + R.dayName(c.at) + '</span><span class="num">' + R.money(c.cents) + '</span></button>'; }).join('') + '</div>' : '<p class="soft">Nothing. An old ' + R.n.check + ' is found by its whole number or table, or a part of its name.</p>') + (a.length >= 40 ? '<p class="soft">These are the newest forty.</p>' : '');
};
R.acts.older = async function () { const text = (R.ui.find || '').trim(); seek = { text: text, found: 'on its way' }; const mine = seek; R.draw(); const a = await ask({ find: text }, R.st.accessToken, 15000); mine.found = a && Array.isArray(a.found) ? a.found : 'no'; R.draw(); };
/* @order @hub @sync — an old check that is opened comes back whole, on every screen, for the next weeks: money can be given back on it like on any other */
R.acts.oldcheck = async function (d) { const id = d.id, a = await ask({ back: id }, R.st.accessToken, 15000) || (R.checks().byId.has(id) ? { ok: true } : null); if (!a || !a.ok) { R.tell('That ' + R.n.check + ' could not be fetched from the hub. Try again.', true); return; } for (let i = 0; i < 20 && !R.checks().byId.has(id); i++) { await R.sync(); await new Promise(function (r) { setTimeout(r, 100); }); } seek = { text: '', found: null }; if (!R.who) return; if (R.checks().byId.has(id)) R.acts.check({ id: id }); else R.tell('That ' + R.n.check + ' is on its way. Look for it again in a moment.', true); };
})();
