/* @proof @station @money @sync — A TABLET THAT WAS IN A DRAWER (packs/restaurant/past.js): it knows a check as open; the check was paid on another screen and then put away. It must not ask for that money again: not when it
   starts, not when the hub answers only later, and when the hub cannot read its old checks it says so.   node tests/restaurant-away.js */
'use strict';
const { book } = require('./lib/restaurant-book'), path = require('path'), DAY = 86400000, now = Date.now();
const MODS = ['staff:STAFF', 'timeclock:TIMECLOCK', 'settings:SETTINGS', 'menu:MENU', 'checks:CHECKS', 'cards:CARDS', 'schedule:SCHEDULE', 'stock:STOCK', 'floor:FLOOR', 'till:TILL', 'tips:TIPS', 'online:ONLINE', 'print:PRINT', 'past:PAST'].map((x) => require('../facts/modules/' + x.split(':')[0])[x.split(':')[1]]);
/* @proof @fact — facts another screen wrote weeks ago, laid into the hub's file */
function later(dir, l) { const { DatabaseSync } = require('node:sqlite'), d = new DatabaseSync(path.join(dir, 'facts.db')), get = (k) => JSON.parse(d.prepare('SELECT v FROM meta WHERE k = ?').get(k).v); let h = +get('head'); const epoch = get('epoch'); l.forEach((e) => { e.pos = ++h; e.epoch = epoch; d.prepare('INSERT INTO events (pos, id, body) VALUES (?, ?, ?)').run(e.pos, e.id, JSON.stringify(e)); }); d.prepare("UPDATE meta SET v = ? WHERE k = 'head'").run(JSON.stringify(h)); d.close(); }
/* @proof — the hub puts old checks away, as it does once a week */
async function putAway(dir, o) { const h = await require('../facts/server').runHub(() => ({ db: path.join(dir, 'facts.db'), adminKey: 'test-operator-key-past-0002', modules: MODS, notify: () => {} }), Object.assign({ quiet: 0, look: 1e9 }, o)); await h.see(); await h.close(); }

const b = book(now); b.put(300, 'settings.set', { set: { bizName: 'Diner', taxRate: 0.1 } }, 'own'); b.check(50, 'paid50', 1); b.check(45, 'halfway', 5, true); b.check(38, 'later', 1);
require('./lib/restaurant-kit').run('AWAY', async (x) => {
  const { say, text, pin, see, shot } = x, until = (p, fn, ms) => p.waitForFunction(fn, null, { timeout: ms || 15000 }).then(() => true, () => false), open = (p) => p.evaluate(() => { const c = R.st && R.checks().byId.get('halfway'); return !!c && c.sums.state === 'open'; });
  const names = ['counter', 'patio', 'bar', 'till', 'door'], tablets = []; for (const n of names) { const p = await x.screen(n, 1280, 1000); await pin(p, '4821'); await until(p, () => R.checks().byId.has('halfway')); tablets.push([p.context(), p]); } say('control: every tablet knows the check as open', (await Promise.all(tablets.map((t) => open(t[1])))).every(Boolean));
  for (const t of tablets) await t[1].close(); x.cut = true;
  await x.between(async (dir) => { const c = book(now); c.l.length = 0; c.put(44.9, 'check.pay', { id: 'halfway', by: 'sam', pay: 'p-h', how: 'cash', cents: 5500, tip: 900 }, 'sam', 'office'); later(dir, c.l); await putAway(dir, { keep: 42 * DAY }); await putAway(dir, { every: 0 }); });   /* twice while they were gone */ x.cut = false;
  /* @proof — the tablet comes out of the drawer: what it last heard is forty-six days old. how: what stands between it and the hub at first. ago: null when it never wrote down when it last heard anything, as before this was kept */
  const wake = async (i, how, ago) => { const c = tablets[i][0]; await c.addInitScript(([k, t]) => { if (!sessionStorage.getItem('drawer')) { sessionStorage.setItem('drawer', '1'); if (t) localStorage.setItem(k, t); else localStorage.removeItem(k); } }, ['custompos_restaurant_heard_' + names[i], ago === null ? '' : String(now - 46 * DAY)]); const p = await c.newPage(); if (how) { x.cut = true; await p.route(how, (r) => r.abort()); } await p.goto(x.url + '/packs/restaurant/index.html'); return p; };

  const A = await wake(0); await pin(A, '4821'); say('with the hub there: it lets go before it shows anything', !(await open(A)) && await until(A, () => !!R.view('past').last)); say('and it is not told that it was away', !/away for long/.test(await text(A, 'body')));
  await A.evaluate(() => R.acts.oldcheck({ id: 'halfway' })); say('the check it asks for is the paid one', await until(A, () => { const c = R.checks().byId.get('halfway'); return !!c && c.sums.state === 'settled' && c.pays.length === 1; }));

  const B = await wake(1, '**/v2/**'); await pin(B, '4821'); say('control: with no hub it still believes the check is open', await open(B)); await B.unroute('**/v2/**'); say('when the hub answers it starts again by itself', await until(B, () => !!document.querySelector('.pad') && R.st && !!R.view('past').last)); x.cut = false; await pin(B, '4821'); say('and does not ask for the money again', await until(B, () => { const c = R.checks().byId.get('halfway'); return !c || c.sums.state !== 'open'; }) && !(await open(B)));
  await B.waitForTimeout(4000); say('it starts again once, not over and over', await B.evaluate(() => sessionStorage.getItem('custompos_restaurant_caught')) === '1');

  const C = await wake(2, '**/v2/past'); await pin(C, '4821'); say('a hub that cannot give the old checks: the screen says so', await see(C, 'body', 'One that looks open here may be paid')); await shot(C, 'away-warned'); await C.waitForTimeout(4000); say('and stays open for work', await C.evaluate(() => !!R.who)); say('it stands where the money is taken too', /may be paid/.test(await C.evaluate(() => { R.acts.check({ id: 'halfway' }); return document.body.innerText; }))); x.cut = false;

  const T = await wake(3, '**/v2/**', null); await pin(T, '4821'); say('control: it believes the check is open', await open(T)); await T.unroute('**/v2/**'); say('a tablet that does not know when it last heard anything counts as away too', await until(T, () => !!document.querySelector('.pad') && R.st && !!R.view('past').last)); x.cut = false; await pin(T, '4821'); say('and does not ask for the money again', !(await open(T)));

  /* ---------- the hub has lost its old checks ---------- */
  x.cut = true; await x.between((dir) => { require('fs').renameSync(path.join(dir, 'past.db'), path.join(dir, 'elsewhere')); }); const D = await wake(4); await pin(D, '4821'); say('the hub has no old checks any more: it says so, and does not let the screen believe that all is well', await see(D, 'body', 'One that looks open here may be paid')); x.cut = false;
}, {}, (dir) => b.save(dir));
