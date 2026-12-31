#!/usr/bin/env node
/* @deploy @backup @proof — start this version of the server on a throwaway copy of the shop's newest copy, and check that every order, payment and customer comes through, before it touches the real data */
/* usage (on the server, from the NEW folder, as the user that owns the copies):
     node tools/try-version.js --app <the new shop file> [--from /var/lib/custompos/copies]
   A restaurant has no shop file: --restaurant instead of --app. Then every entry on its server is looked for.
   --copy <folder> tries this one copy instead of the newest.
   It copies the newest copy to a folder of its own, starts this folder's server on it at an address only this machine can reach, with texts and cards off, asks for all orders, customers, staff and hours, compares them with
   the copy, and clears everything away. It never opens the shop's live data. It ends with an error when anything is not as it should be: then do not update. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), net = require('net'), { spawn } = require('child_process');
/* @deploy — the word after an option, or the default */
function opt(name, or) { const i = process.argv.indexOf(name); return i < 0 ? or : process.argv[i + 1]; }
/* @deploy — a port nobody uses */
function freePort() { return new Promise((r) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); }); }
/* @proof — a thing as text with its keys in order, without the marks a server puts on by itself (they start with "_"): two of these are the same or something changed */
function plain(v) { return JSON.stringify(v, (k, x) => { if (k[0] === '_') return undefined; if (!x || typeof x !== 'object' || Array.isArray(x)) return x; const o = {}; Object.keys(x).sort().forEach((y) => { o[y] = x[y]; }); return o; }); }
/* @proof @money — what was paid on a list of orders, in whole cents, for a person to read */
function paid(l) { return l.reduce((s, r) => s + (r.tenders || []).reduce((a, t) => a + Math.round((+t.amount || 0) * 100), 0), 0); }
/* @proof — what of `was` is not in `now` exactly as it was, counting each as often as it is there */
function missing(was, now) { const n = new Map(); now.forEach((x) => n.set(x, (n.get(x) || 0) + 1)); return was.map((x, i) => { const c = n.get(x) || 0; if (c) n.set(x, c - 1); return c ? -1 : i; }).filter((i) => i >= 0); }
/* @proof @fact @storage — the staff, hours, settings and appointments in a copy: each fact's id and hash, read straight from the file so that the new version is not asked to judge itself */
function factsIn(file) { if (!fs.existsSync(file)) return []; const { DatabaseSync } = require('node:sqlite'), d = new DatabaseSync(file, { readOnly: true }); try { return d.prepare('SELECT body FROM events ORDER BY pos').all().map((r) => { const e = JSON.parse(r.body); return e.id + ' ' + e.hash; }); } finally { d.close(); } }
/* @proof @fact @storage — the same of the old checks a restaurant has put away (facts/past.js) */
function pastIn(file) { const l = []; require('../facts/past').read(file, (e) => { l.push(e.id + ' ' + e.hash); }); return l; }
/* @deploy @proof — the whole try-out; throws in plain words when something is not right */
async function tryOut(app, from, food, one) {
  if (!food && (!app || !fs.existsSync(app))) throw new Error('name the new shop file: --app <file>');
  if (process.argv.indexOf('--copy') > 0) { const c = path.resolve(opt('--copy')); from = path.dirname(c); one = path.basename(c); }
  const names = one ? [one] : fs.existsSync(from) ? fs.readdirSync(from).filter((f) => /^shop-[0-9TZ-]+$/.test(f)).sort() : [], newest = names.pop();
  if (!newest) throw new Error('there is no copy in ' + from + '. Make one first: node tools/copy-shop.js');
  let was; if (food && !fs.existsSync(path.join(from, newest, 'orders.json'))) was = { records: [] }; else try { was = JSON.parse(fs.readFileSync(path.join(from, newest, 'orders.json'), 'utf8')); if (!Array.isArray(was.records)) throw new Error('it holds no list of orders'); } catch (e) { throw new Error('the copy ' + newest + ' cannot be read: ' + e.message); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-try-')); let child = null, out = ''; const quit = () => { if (child) child.kill('SIGKILL'); fs.rmSync(dir, { recursive: true, force: true }); process.exit(1); }; ['SIGINT', 'SIGTERM', 'SIGHUP'].forEach((s) => process.on(s, quit));   /* stopped by hand: the customers' names do not stay behind */
  try {
    fs.cpSync(path.join(from, newest), path.join(dir, 'data'), { recursive: true }); fs.chmodSync(dir, 0o700);
    const port = await freePort(), base = 'http://127.0.0.1:' + port, key = require('crypto').randomBytes(24).toString('hex'), env = { PATH: process.env.PATH, HOME: dir, TZ: process.env.TZ || '', CUSTOMPOS_TZ: process.env.CUSTOMPOS_TZ || '', CUSTOMPOS_ADMIN_KEY: key, CUSTOMPOS_TEXTS: 'off', DATA: path.join(dir, 'data', 'orders.json') };   /* none of the shop's own keys go along */
    child = spawn(process.execPath, [path.join(__dirname, '..', 'facts', 'server.js'), '--db', path.join(dir, 'data', 'facts.db'), '--port', String(port), '--with-blob'].concat(food ? [] : ['--app', path.resolve(app)]), { env, cwd: dir }); let over = false; child.stdout.on('data', (d) => { out += d; }); child.stderr.on('data', (d) => { out += d; }); child.on('exit', () => { over = true; });
    const up = food ? /127\.0\.0\.1:\d+/ : /the shop's app: /; for (let i = 0; i < 300 && !over && !up.test(out); i++) await new Promise((r) => setTimeout(r, 100));
    if (over || !up.test(out)) throw new Error('this version did not start on the copy:\n' + (out.trim().split('\n').filter((l) => /Error|did not start/.test(l))[0] || out.trim().split('\n').slice(-6).join('\n')));
    const by = () => ({ signal: AbortSignal.timeout(30000) }), page = await fetch(food ? base + ({ auction: '/packs/auction/house/index.html', store: '/packs/store/index.html' }[process.env.CUSTOMPOS_KIND] || '/packs/restaurant/index.html') : (/the shop's app: (\S+)/.exec(out) || [])[1].replace(/^https?:\/\/[^/]+/, base), by()); if (page.status !== 200) throw new Error('it does not hand out the shop file (' + page.status + ')');
    const dev = await (await fetch(base + '/v2/admin/enroll', { ...by(), method: 'POST', headers: { 'content-type': 'application/json', 'x-custompos-admin': key }, body: JSON.stringify({ station: 'try-version', by: 'try-version' }) })).json(); if (!dev.token) throw new Error('a device could not be added');
    const r = await fetch(base + '/api/db', { ...by(), headers: { 'x-custompos-token': dev.token } }), now = r.status === 200 ? (await r.json()).db : null; if (!now) throw new Error('it does not give the orders (' + r.status + ')');
    const a = was.records.map(plain), odd = missing(a, (now.records || []).map(plain)).map((i) => '#' + (was.records[i].number || was.records[i].id));
    if (odd.length || (now.records || []).length !== a.length) throw new Error((odd.length || 'some') + ' of ' + a.length + ' orders did not come through as they were' + (odd.length ? ': ' + odd.slice(0, 8).join(', ') : '; there are ' + now.records.length + ' now'));
    const c = (was.customers || []).map(plain), lost = missing(c, (now.customers || []).map(plain)); if (lost.length || (now.customers || []).length !== c.length) throw new Error((lost.length || 'some') + ' of ' + c.length + ' customers did not come through as they were');
    const f = factsIn(path.join(from, newest, 'facts.db')).concat(pastIn(path.join(from, newest, 'past.db'))), g = []; let cursor = 0, epoch = null; for (;;) { const p = await (await fetch(base + '/v2/pull', { ...by(), method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: dev.token, cursor, epoch, limit: 500 }) })).json(); if (p.refused || !Array.isArray(p.events)) throw new Error('it does not give the staff and hours (' + (p.refused || 'no answer') + ')'); p.events.forEach((e) => g.push(e.id + ' ' + e.hash)); epoch = p.epoch; const top = p.events.length ? p.events[p.events.length - 1].pos : cursor; if (!(top > cursor)) break; cursor = top; } g.push(...pastIn(path.join(dir, 'data', 'past.db')));
    const away = missing(f, g).length; if (away) throw new Error(away + ' of ' + f.length + ' entries of the staff, hours and settings did not come through');
    if (food) { console.log('This version started on the copy ' + newest + ' and holds all of it: ' + f.length + ' entries of checks, payments, staff and settings.'); return; }
    const s = (n, w) => n + ' ' + w + (n === 1 ? '' : 's'); console.log('This version started on the copy ' + newest + ' and holds all of it: ' + s(a.length, 'order') + ', $' + (paid(was.records) / 100).toFixed(2) + ' paid, ' + s(c.length, 'customer') + ', and ' + f.length + ' entries of staff, hours and settings.');
  } finally { ['SIGINT', 'SIGTERM', 'SIGHUP'].forEach((s) => process.removeListener(s, quit)); if (child && child.exitCode === null) { const gone = new Promise((r) => child.on('exit', r)); child.kill('SIGKILL'); await gone; } fs.rmSync(dir, { recursive: true, force: true }); console.log('The try-out is cleared away. The shop\'s own data was not opened.'); }
}
if (require.main === module) tryOut(opt('--app', ''), path.resolve(opt('--from', path.join(process.env.DATA || '/var/lib/custompos', 'copies'))), process.argv.indexOf('--restaurant') > 0).then(() => process.exit(0), (e) => { console.error('Do not update yet: ' + e.message); process.exit(1); });
module.exports = { tryOut };
