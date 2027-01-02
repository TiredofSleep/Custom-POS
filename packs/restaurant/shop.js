/* @station @fact @screen — THE RESTAURANT PAGE'S GROUND: this device on the shop's hub, who is signed in, one door for writing a fact, and drawing (packs/restaurant/shop.js).
   The rules are not here: what a check comes to is facts/modules/checks.js, and the hub judges every fact again. Another kind of shop stands on the same ground: window.CustomPOSPage says what is its own
   (key, store, name, tabs, modules; packs/auction/house/sale.js) */
(function () {
'use strict';
const F = window.CustomPOSFacts, O = window.CustomPOSPage || {}, KEY = O.key || 'custompos_restaurant', NAME = O.name || 'Restaurant', IDLE = O.idle || 300000, DAY_AT = 4, R = window.R = { F: F, C: F.checks, M: F.menu, st: null, remote: null, cfg: null, who: null, passes: {}, ui: { tab: O.tabs ? O.tabs[0][0] : 'checks', seat: null, side: 'menu' }, screens: {}, acts: {}, online: true, said: '', stale: true, last: '', tipless: !!O.tipless, n: Object.assign({ check: 'check', guest: 'guest' }, O.nouns) };   /* n: what a check and a guest are called here */

/* @render — text made safe for the page: everything a person typed goes through here */
R.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
/* @render — the shared pages' words as this kind of shop says them: CustomPOSPage.words, from the restaurant's word to its own */
R.w = function (t) { return (O.words && O.words[t]) || t; };
/* @money @render — whole cents as dollars */
R.money = function (c) { const n = Math.abs(c); return (c < 0 ? '−' : '') + '$' + Math.floor(n / 100).toLocaleString('en-US') + '.' + String(n % 100).padStart(2, '0'); };
/* @money @parse — typed dollars as whole cents, read as text so no cent is lost; null when it is not an amount */
R.cents = function (t) { const m = /^\s*\$?\s*(\d{1,6}(?:,\d{3})*|\d{1,7})?(?:\.(\d{1,2}))?\s*$/.exec(String(t)); if (!m || (m[1] == null && m[2] == null)) return null; return +(m[1] || '0').replace(/,/g, '') * 100 + +((m[2] || '') + '00').slice(0, 2); };
/* @screen @render — what stands over every page: nothing here; the parts that have something to say add to it (online.js, printers.js, past.js, offline.js) */
R.webBar = function () { return ''; };
/* @identity — a new id nobody else has */
R.id = function (p) { return p + Array.from(crypto.getRandomValues(new Uint8Array(9)), function (b) { return b.toString(36).padStart(2, '0'); }).join(''); };
/* @clock @render — how many minutes ago */
R.mins = function (at) { return Math.max(0, Math.floor((Date.now() - at) / 60000)); };
/* @clock @report — when the working day began on this device: at 4 in the morning, so a late night counts as one day */
R.today = function () { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getHours() < DAY_AT ? 1 : 0), DAY_AT).getTime(); };

/* ---------- what the shop knows, read from the facts ---------- */
const kept = {};
/* @fact @fold — one part of the shop (checks, menu, staff, settings) as it stands, without what the hub refused. Kept up to date one fact at a time; a refused fact is let
   go of where it was: in its own check, or by reading the menu, the team or the settings again */
R.view = function (name) {
  let k = kept[name]; if (!k || k.st !== R.st) k = kept[name] = { st: R.st, n: 0, no: 0, inc: null };
  const no = R.no.all(); if (no.length > k.no) { no.slice(k.no).forEach(function (x) { const e = R.st.log.get(x.id); if (!k.inc || !e || e.aggregate !== name) return; if (k.inc.drop) k.inc.drop(e); else { k.inc = null; k.n = 0; } }); k.no = no.length; }
  if (!k.inc) k.inc = name === 'checks' ? F.checks.live() : F.registry.aggregate(name).inc ? F.incfold.makeInc(F.registry.aggregate(name).inc, name, { lazy: true, keep: 1 }) : plain(name);
  const all = R.st.log.all(); if (all.length > k.n) { k.inc.feed(all.slice(k.n).filter(function (e) { return !R.no.has(e.id); })); k.n = all.length; } return k.inc.view();
};
/* @fact @fold — the same for a part whose rules only know how to read everything at once (breaks): read again when there is something new */
function plain(name) { let l = [], v = null; return { feed: function (list) { const m = list.filter(function (e) { return e.aggregate === name; }); if (m.length) { l = l.concat(m); v = null; } }, view: function () { return v || (v = F.registry.aggregate(name).fold(l)); } }; }
/* @fact @fold — the parts by name */
R.checks = function () { return R.view('checks'); }; R.menu = function () { return R.view('menu'); }; R.set = function () { return R.view('settings').set; };
/* @employee — everybody who works here now */
R.team = function () { return Array.from(R.view('staff').byId.values()).filter(function (p) { return p.active !== false; }); };
/* @employee @render — a person's name by their id */
R.name = function (id) { const p = R.view('staff').byId.get(id); return p ? p.name : ''; };
/* @permission — whether a person may do something: void, adjust, prices, settings, employees */
R.can = function (p, right) { return !!p && (p.role === 'owner' || F.staff.can(p, right, R.view('staff'))); };
/* @settings @tax — the shop's tax rate in millionths, as a check keeps it */
R.taxPpm = function () { return Math.round((R.set().taxRate || 0) * 1000000); };

/* ---------- writing ---------- */
/* @clock @error — words when this device's clock and the hub's are more than five minutes apart, as the hub last said. Only while the hub answers: with no connection an order
   is written down whatever the clock says, and the hub judges it later */
R.clockOff = function () { const m = Math.round((R.skew || 0) / 60000); return Math.abs(R.skew || 0) <= 300000 ? '' : 'The clock of this screen or of the hub is wrong: this one is ' + Math.abs(m) + ' minutes ' + (m > 0 ? 'ahead' : 'behind') + '. Set the time, then go on.'; };
/* @fact @validate — writes one fact in a person's name, at once on this device, and sends it: the fact. False, with words on the screen, when it makes no sense */
R.put = function (type, p, actor, wait) { const who = actor || R.who; let e; if (R.online && R.clockOff()) { R.tell(R.clockOff(), true); return false; } try { e = R.st.record(type, p.id || p.item || p.empId || 'shop', p, { actor: who ? who.id : null, defer: !!wait }); } catch (e) { R.tell(e.message, true); return false; } R.draw(); clearTimeout(R.drawT); R.drawT = setTimeout(R.draw, 700); return e; };
/* @fact @screen — many facts, and the page drawn once. fn answers false to stop */
R.many = function (list, fn) { R.hold = true; try { return list.every(function (x) { return fn(x) !== false; }); } finally { R.hold = false; R.draw(); } };
/* @fact @hub — the same, and waits for the hub's word: true taken, false refused, null no answer. For what must not be done twice, like money handed back */
R.sure = async function (type, p, actor) { const e = R.put(type, p, actor); return e ? R.told(e) : false; };
/* @fact @hub — the hub's word about a fact that is written already */
R.told = async function (e) { for (let i = 0; i < 160; i++) { const x = R.st.log.get(e.id); if (x && x.pos) return true; if (R.no.has(e.id)) return false; if (i % 40 === 39) R.sync(); await new Promise(function (r) { setTimeout(r, 50); }); } return null; };
/* @fact @order — the same, for a fact a person writes about their own work */
R.mine = function (type, p, wait) { return R.put(type, Object.assign({ by: R.who.id }, p), null, wait); };
/* @sync — sends what waits and takes in what is new */
R.sync = async function () { if (!R.st || R.busy) return; R.busy = true; const was = R.online; try { R.st.tick(); } catch (e) {} try { const r = await F.sync.homeAsync(R.st, R.remote); R.online = !!(r && r.pull && r.pull.ok); R.whole = R.online && !r.pull.more; } catch (e) { R.online = false; } R.busy = false; if (was !== R.online || R.st.log.all().length !== R.seen) R.draw(); };
/* @employee @permission — a PIN checked by the hub, so that what needs one is taken. True, or why not */
R.pass = async function (person, pin) { try { const r = await fetch(R.cfg.hub + '/v2/pin-grant', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(8000), body: JSON.stringify({ token: R.st.accessToken, empId: person.id, pin: pin }) }).then(function (x) { return x.json(); }); if (r.grant) { R.passes[person.id] = r.grant; R.sync(); return true; } return r.refused || 'the hub did not take that PIN'; } catch (e) { return 'the hub cannot be reached, and this needs it'; } };
/* @employee @permission @sync — why a fact is not sent yet: it needs a PIN the hub checked, and that person has not given theirs since this page opened. Nothing is lost: it goes when they do */
R.unsure = function (e) { const m = [F.checks.CHECKS, F.menu.MENU, F.schedule.SCHEDULE, F.stock.STOCK, F.cards.CARDS, F.floor.FLOOR, F.till.TILL, F.tips.TIPS, F.online.ONLINE, F.print.PRINT, F.gifts.GIFTS, F.staff.STAFF, F.settings.SETTINGS, F.clock.TIMECLOCK].concat(O.modules || []).find(function (x) { return x && x.rules && x.rules[e.type]; }), g = R.passes[e.actor], p = m && m.rules[e.type].pin && e.actor != null && R.view('staff').byId.get(String(e.actor)); return p && p.active !== false && !(g && g.exp > Date.now()) ? 'it goes when ' + p.name + ' types their PIN here again' : null; };
/* @employee @permission — asks for the PIN of somebody who may do this, then does it in their name. Nobody else's screen or sign-in changes, and Cancel means no */
R.boss = function (right, why, then) {
  R.box('<h1>' + R.esc(why) + '</h1><p class="soft">The PIN of somebody who may do this.</p><form data-form="boss"><input id="bossPin" type="password" inputmode="numeric" autocomplete="off" aria-label="PIN"><p id="bossSay" class="alert" role="alert"></p><div class="row"><button type="button" data-do="shut">Cancel</button><button class="go grow">Go on</button></div></form>');
  document.getElementById('bossPin').focus(); const mine = R.boxNo; let asking = false;
  R.forms.boss = async function () { const f = document.getElementById('bossPin'), say = function (t) { const x = document.getElementById('bossSay'); if (x) x.textContent = t; }, pin = f.value; f.value = ''; if (!pin || asking) return; asking = true; say('Checking…');
    try { const p = await F.staff.empByPin(pin, R.team()); if (!p) { say('That is nobody\'s PIN.'); return; } if (!R.can(p, right)) { say(p.name + ' may not do this.'); return; } const ok = await R.pass(p, pin); if (R.boxNo !== mine) { R.forget(); return; } if (ok !== true) { say(ok); return; } R.shut(); then(p); R.forget(); } finally { asking = false; } };
};

/* @employee @permission — lets go of every PIN pass but the signed-in person's, once nothing of theirs still waits to be sent. R.holding: whose pass is still needed for the next step of one thing (packs/store/back.js, packs/restaurant/giftlist.js). It is let go of when the box goes away */
R.forget = async function () { await R.settle(); const waits = new Set(R.st.outbox().events.map(function (e) { return String(e.actor); })); Object.keys(R.passes).forEach(function (id) { if (!(R.who && R.who.id === id) && !waits.has(id) && R.holding !== id) delete R.passes[id]; }); };

/* ---------- drawing ---------- */
/* @screen @input — for half a second after the screen changed under a finger, its buttons do nothing: the second tap of a double tap was meant for what was there before */
R.calm = function (el, cls, ms) { el.classList.add(cls); clearTimeout(el.calmT); el.calmT = setTimeout(function () { el.classList.remove(cls); }, ms || 450); };
/* @screen — a box over the page. same: it is the box that was there, drawn again */
R.box = function (html, same) { const b = document.getElementById('box'); b.innerHTML = '<div class="sheet">' + html + '<p id="boxSay" class="alert" role="alert"></p></div>'; b.classList.add('up'); if (!same) { R.boxNo++; R.calm(b.firstChild, 'fresh'); } };
R.boxNo = 0;
/* @screen — takes the box away */
R.shut = function () { R.boxNo++; R.pay = null; const b = document.getElementById('box'); if (b.classList.contains('up')) R.calm(document.getElementById('app'), 'calm', 300); b.classList.remove('up'); b.innerHTML = ''; R.pick = null; if (R.holding) { R.holding = null; R.forget(); } };
/* @screen @error — one line of words at the top */
R.tell = function (t, bad) { const x = document.getElementById('boxSay'); if (x && bad) x.textContent = t; R.said = t; R.saidBad = !!bad; clearTimeout(R.saidT); R.saidT = setTimeout(function () { R.said = ''; R.draw(); }, 6000); R.draw(); };
/* @screen @sync @error — what is wrong, said until it is not: no hub, or something the hub did not take */
function bars() {
  let h = ''; if (R.turned()) h += '<div class="say bad">The hub refuses this device: ' + R.esc(R.turned()) + '</div>'; else if (R.st.readOnly) h += '<div class="say bad">Another window of this device has the register. Close one of them.</div>'; else if (R.online && R.clockOff()) h += '<div class="say bad">' + R.esc(R.clockOff()) + '</div>';
  else if (!R.online) { const n = R.st.outbox().events.length; h += '<div class="say">No connection to the hub. Keep going: ' + (n ? n + (n === 1 ? ' thing waits' : ' things wait') + ' here and will be sent.' : 'nothing is lost.') + ' The other screens cannot see it yet.</div>'; }
  const waits = R.online ? R.st.refusedOwed - R.no.all().filter(function (x) { const e = R.st.log.get(x.id); return e && !e.pos; }).length : 0; if (waits > 0) { const f = R.st.failures.filter(function (f) { return f.kind === 'hub-refused' && !R.no.has(f.id); }).pop(); h += '<div class="say">The hub does not take ' + waits + (waits === 1 ? ' thing' : ' things') + ' yet. Kept here, and tried again' + (f ? ': ' + R.esc(f.reason) : '') + '</div>'; }
  const no = R.no.all().filter(function (x) { return !x.seen; }).map(function (x) { return { why: x.why, fact: R.st.log.get(x.id) }; }).filter(function (x) { return x.fact; }), pay = function (x) { return x.fact.type === 'check.pay'; }, x = no.find(pay) || no[0];
  if (x) h += '<div class="say bad" role="alert">' + (pay(x) ? '<b>A payment of ' + R.money(x.fact.payload.cents + x.fact.payload.tip) + ' was not written down.</b> Tell a manager. ' : '') + 'Not done: ' + R.esc(x.why) + '<button data-do="hush" data-id="' + R.esc(x.fact.id) + '">OK' + (no.length > 1 ? ' (' + no.length + ')' : '') + '</button></div>';
  return h + (R.said ? '<div class="say' + (R.saidBad ? ' bad' : '') + '" role="status">' + R.esc(R.said) + '</div>' : '');
}
R.bars = bars;
/* @employee @permission — the person signed in, as the team list has them now. Somebody who has left is signed out, though never in the middle of a card */
function stillHere() { if (!R.who) return; const p = R.view('staff').byId.get(R.who.id); if (p && p.active !== false) { R.who = p; return; } if (R.busyCard()) return; R.acts.lock(); R.ui.pinSay = R.who_ + ' is not on the team any more.'; }
/* @card — a card is on the shop's machine right now, and only this screen knows for what */
R.busyCard = function () { return !!(R.pay && R.pay.asked && !R.pay.done && Date.now() - R.pay.asked < 900000); };
/* @screen — draws the page as things stand. Never over somebody typing in it */
R.draw = function () {
  const app = document.getElementById('app'), a = document.activeElement; if (!R.st || R.hold) return; R.seen = R.st.log.all().length; stillHere(); if (R.watch) R.watch();
  if (a && app.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && a.value !== a.defaultValue) return;
  const cook = R.who && R.ui.tab === 'kitchen'; document.body.className = cook ? 'cook' : ''; const s = !R.view('staff').byId.size ? R.screens.first : !R.who ? R.screens.lock : R.screens[R.ui.tab];
  const tab = function (t, words) { return '<button data-do="tab" data-tab="' + t + '" class="' + (R.ui.tab === t ? 'on' : '') + '">' + words + '</button>'; };
  const html = bars() + (R.who ? R.webBar() + '<header><b>' + R.esc(R.set().bizName || NAME) + '</b>' + (O.tabs || [['checks', 'Checks'], ['kitchen', 'Kitchen'], ['me', 'Me'], ['office', 'Office']]).map(function (x) { return tab(x[0], x[1]); }).join('') + '<button data-do="lock" title="Sign out"><span class="long">' + R.esc(R.who.name) + ' · </span>Lock</button></header>' : '') + '<main>' + s() + '</main>';
  if (html === R.last) return; const keep = Array.from(document.querySelectorAll('main,.menu,.lines,.cats')).map(function (x) { return [x.className || x.tagName, x.scrollTop, x.scrollLeft]; }); R.last = html; app.innerHTML = html;
  document.querySelectorAll('main,.menu,.lines,.cats').forEach(function (x) { const k = keep.find(function (y) { return y[0] === (x.className || x.tagName); }); if (k) { x.scrollTop = k[1]; x.scrollLeft = k[2]; } });
};
R.forms = {};
/* @input — every button names what it does (data-do), every form too: one place hears them all */
document.addEventListener('click', function (e) { R.touched = Date.now(); const b = e.target.closest('[data-do]'); if (b && !b.disabled && R.acts[b.dataset.do]) R.acts[b.dataset.do](b.dataset, b); });
document.addEventListener('submit', function (e) { e.preventDefault(); const f = e.target.dataset.form; if (R.forms[f]) R.forms[f](e.target); });
R.acts.shut = R.shut;
/* @nav @permission — another part of the page. A kitchen screen stays signed in all night, so leaving the kitchen asks who it is */
R.acts.tab = function (d) { if (R.ui.tab === 'kitchen' && d.tab !== 'kitchen' && Date.now() - R.pinAt > IDLE) { R.acts.lock(); R.ui.then = d.tab; return; } R.ui.tab = d.tab; R.ui.check = null; R.calm(document.getElementById('app'), 'calm'); R.draw(); };
/* @employee — signs out. What is not sent yet is sent all the same */
R.acts.lock = function () { R.ui.then = null; if (R.who) R.who_ = R.who.name; R.who = null; R.forget(); R.ui.check = null; R.ui.pin = ''; R.shut(); R.draw(); }; 
R.acts.hush = function (d) { R.no.see(d.id); R.draw(); };

/* ---------- signing in ---------- */
/* @screen @employee — the PIN pad */
R.screens.lock = function () { const n = (R.ui.pin || '').length; return '<div class="card"><h1>' + R.esc(R.set().bizName || NAME) + '</h1><p class="soft">Your PIN</p><div class="dots" aria-live="polite">' + '•'.repeat(n) + '</div><p class="alert" role="alert">' + R.esc(R.ui.pinSay || '') + '</p><div class="pad">' + ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', 'In'].map(function (k) { return '<button data-do="key" data-k="' + k + '"' + (k === 'In' ? ' class="go"' : '') + '>' + k + '</button>'; }).join('') + '</div></div>'; };
/* @employee @permission @input — one key of the pad. Five wrong PINs, and it waits a minute */
R.acts.key = async function (d) {
  if (R.checking) return; if (d.k === 'Clear') { R.ui.pin = ''; R.ui.pinSay = ''; R.draw(); return; } if (d.k !== 'In') { if ((R.ui.pin || '').length < 8) R.ui.pin = (R.ui.pin || '') + d.k; R.ui.pinSay = ''; R.draw(); return; }
  const pin = R.ui.pin || ''; if (!pin) return; if (R.wait > Date.now()) { R.ui.pin = ''; R.ui.pinSay = 'Too many wrong PINs. Wait a minute.'; R.draw(); return; } R.checking = true; R.ui.pinSay = 'Checking…'; R.draw();
  try { const p = await F.staff.empByPin(pin, R.team()); R.ui.pin = ''; if (!p) { R.wrong = (R.wrong || 0) + 1; if (R.wrong >= 5) { R.wrong = 0; R.wait = Date.now() + 60000; } R.ui.pinSay = 'That is nobody\'s PIN.'; } else { R.wrong = 0; R.ui.pinSay = ''; R.who = p; R.pinAt = Date.now(); R.ui.tab = R.ui.then || (O.tabs ? R.ui.tab : R.cfg.kitchen != null ? 'kitchen' : 'checks'); R.ui.then = null; R.pass(p, pin); } } finally { R.checking = false; R.draw(); }
};
document.addEventListener('keydown', function (e) { R.touched = Date.now(); if (R.who || !R.st || !document.querySelector('.pad') || e.target.tagName === 'INPUT') return; if (/^\d$/.test(e.key)) R.acts.key({ k: e.key }); else if (e.key === 'Enter') { e.preventDefault(); R.acts.key({ k: 'In' }); } else if (e.key === 'Backspace') R.acts.key({ k: 'Clear' }); });
/* @screen @employee @owner — a brand-new shop: its owner first */
R.screens.first = function () { return '<div class="card"><h1>Your ' + NAME.toLowerCase() + '</h1><p class="soft">Nobody is here yet. The owner comes first.</p><form data-form="first"><label>' + NAME + '\'s name<input name="biz" required maxlength="120"></label><label>Your name<input name="name" required maxlength="60"></label><label>Choose a PIN, 4 to 8 digits<input name="pin" type="password" inputmode="numeric" pattern="[0-9]{4,8}" required autocomplete="new-password"></label><label>Sales tax, in percent<input name="tax" inputmode="decimal" placeholder="8.25" required></label><p class="alert" id="firstSay" role="alert"></p><button class="go" style="width:100%">Start</button></form></div>'; };
/* @employee @owner @tax — writes the owner, then the name and tax with the owner's own PIN */
R.forms.first = async function (f) {
  const pin = f.pin.value, tax = Number(f.tax.value), say = document.getElementById('firstSay'); if (!(tax >= 0 && tax <= 25)) { say.textContent = 'The tax is a percentage, like 8.25'; return; } const biz = f.biz.value.trim(), name = f.name.value.trim(); say.textContent = 'One moment…'; f.querySelector('button').disabled = true; f.pin.value = '';
  const id = R.id('p'), rec = await F.staff.pinRecord(pin); if (!R.put('employee.set', { empId: id, set: { name: name, role: 'owner', pin: rec } }, { id: null })) return; await R.settle(); R.who = R.team()[0] || null; R.pinAt = Date.now(); if (!R.who) return; const ok = await R.pass(R.who, pin);
  if (ok !== true) { R.tell('Your PIN is saved. The name and tax were not: ' + ok + '. Set them in Office.', true); return; } R.put('settings.set', { set: { bizName: biz, taxRate: Math.round(tax * 10000) / 1000000, tipPresets: O.tipless ? [] : [15, 18, 20] } }); R.ui.tab = 'office'; R.draw();
};
/* @sync — waits for a send that is on its way, eight seconds at most */
R.settle = async function () { for (let i = 0; i < 160 && R.st.inFlight; i++) await new Promise(function (r) { setTimeout(r, 50); }); };

/* ---------- this device on the hub ---------- */
/* @screen @station — which hub, which device */
function connectPage(why) { document.getElementById('app').innerHTML = '<main><div class="card"><h1>Connect this screen</h1><p class="soft">Whoever runs the hub gives each screen its own name and key. The key is shown once.</p><form data-form="connect"><label>Hub address<input name="hub" required value="' + R.esc((R.cfg || {}).hub || (location.protocol === 'file:' ? '' : location.origin)) + '"></label><label>This screen\'s name<input name="station" required maxlength="60" value="' + R.esc((R.cfg || {}).station || '') + '" placeholder="counter"></label><label>Key<input name="token" type="password" required autocomplete="off"></label><p class="alert" id="conSay" role="alert">' + R.esc(why || '') + '</p><button class="go" style="width:100%">Connect</button></form></div></main>'; }
/* @station @hub — tries the name and key on the hub first, so a slip is said now */
R.forms.connect = async function (f) {
  const hub = f.hub.value.trim().replace(/\/+$/, ''), station = f.station.value.trim(), token = f.token.value.trim(), say = document.getElementById('conSay'); say.textContent = 'Trying…';
  try { const r = await fetch(hub + '/v2/receive', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ station: station, token: token, events: [] }) }).then(function (x) { return x.json(); }); if (!r || r.refused) { say.textContent = 'The hub says no: ' + ((r && r.refused) || 'no answer'); return; } } catch (e) { say.textContent = 'No hub answers at ' + hub; return; }
  R.cfg = { hub: hub, station: station }; R.keep(); boot(token);
};
/* @storage @station — remembers this device's hub, name and kitchen station. Never the key: that is in the engine's own store */
R.keep = function () { try { localStorage.setItem(KEY, JSON.stringify(R.cfg)); } catch (e) {} };
/* @startup @station — opens this device's own record, connects it, and keeps in step every two seconds */
async function boot(token) {
  await R.tidy(token); const store = await F.browserStore.openBrowserStore(R.cfg.station, { prefix: O.store || 'custompos-restaurant-' }), st = F.station.makeStation({ id: R.cfg.station, persist: store }), NO = KEY + '_no_' + R.cfg.station; if (token) st.setAccess(token);
  if (!st.accessToken) { st.close(); connectPage(); return; } R.remote = F.http.httpHub(R.cfg.hub, { timeoutMs: 8000, onAnswer: R.heard }); let was = null; try { was = localStorage.getItem(NO); } catch (e) {} R.no = F.refused.list(was, function (t) { try { localStorage.setItem(NO, t); } catch (e) {} }); st.setTransport(F.refused.once(function (b) { b.grants = R.passes; return R.remote.receive(b); }, R.no, function (id) { return st.log.everWitnessed(st.log.get(id)); }, R.unsure)); R.st = st; await R.sync(); R.draw(); setInterval(R.sync, 2000);
  setInterval(function () { if (R.who && R.ui.tab !== 'kitchen' && Date.now() - (R.touched || 0) > IDLE && !R.busyCard()) { const p = R.pay && R.pay.asked && !R.pay.done ? R.pay : null; R.acts.lock(); if (p) { R.ui.pinSay = 'Nobody said what the card machine answered for ' + R.money(p.cents + p.tip) + '. Look at the machine, then at the check.'; R.draw(); } } else if (R.who) R.draw(); }, 10000);
}
window.addEventListener('pagehide', function () { if (R.st) R.st.close(); });
window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });
/* @startup — begins: connect first, or straight on */
R.start = function () { try { R.cfg = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {} if (R.cfg && R.cfg.hub && R.cfg.station) boot().catch(function (e) { connectPage(e.message); }); else connectPage(); };
})();
