#!/usr/bin/env node
/* @deploy @backup @proof — start this version of the server on a throwaway copy of the shop's newest copy, and check that every order, payment and customer comes through, before it touches the real data */
/* usage (on the server, from the NEW folder, as the user that owns the copies):
     node tools/try-version.js --app <the new shop file> [--from /var/lib/custompos/copies]
   It copies the newest copy to a folder of its own, starts this folder's server on it at an address only this machine can reach, with texts and cards off, asks for all orders and customers, compares them with
   the copy, and clears everything away. It never opens the shop's live data. It ends with an error when anything is not as it should be: then do not update. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), net = require('net'), { spawn } = require('child_process');
/* @deploy — the word after an option, or the default */
function opt(name, or) { const i = process.argv.indexOf(name); return i < 0 ? or : process.argv[i + 1]; }
/* @deploy — a port nobody uses */
function freePort() { return new Promise((r) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); }); }
/* @proof @order @money — what a list of orders comes to, as it can be compared: how many, what was paid in whole cents, and each one's number, state, lines and payments */
function told(l) { return { n: l.length, cents: l.reduce((s, r) => s + (r.tenders || []).reduce((a, t) => a + Math.round((+t.amt || 0) * 100), 0), 0), each: new Map(l.map((r) => [String(r.id), JSON.stringify([r.number, r.status, (r.lines || []).map((x) => [x.id, x.name, x.qty, x.price]), (r.tenders || []).map((x) => [x.id, x.type, x.amt])])])) }; }
/* @proof @customer @money — one customer as it can be compared: name, phone, and what they owe, hold and earned */
function person(c) { return JSON.stringify([c.name || '', c.phone || '', +c.balance || 0, +c.gift || 0, +c.points || 0]); }
/* @deploy @proof — the whole try-out; throws in plain words when something is not right */
async function tryOut(app, from) {
  if (!app || !fs.existsSync(app)) throw new Error('name the new shop file: --app <file>');
  const names = fs.existsSync(from) ? fs.readdirSync(from).filter((f) => /^shop-[0-9TZ-]+$/.test(f)).sort() : [], newest = names.pop();
  if (!newest) throw new Error('there is no copy in ' + from + '. Make one first: node tools/copy-shop.js');
  let was; try { was = JSON.parse(fs.readFileSync(path.join(from, newest, 'orders.json'), 'utf8')); if (!Array.isArray(was.records)) throw new Error('it holds no list of orders'); } catch (e) { throw new Error('the copy ' + newest + ' cannot be read: ' + e.message); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-try-')); let child = null, out = '';
  try {
    fs.cpSync(path.join(from, newest), path.join(dir, 'data'), { recursive: true }); fs.chmodSync(dir, 0o700);
    const port = await freePort(), base = 'http://127.0.0.1:' + port, key = require('crypto').randomBytes(24).toString('hex'), env = { PATH: process.env.PATH, HOME: dir, TZ: process.env.TZ || '', CUSTOMPOS_TZ: process.env.CUSTOMPOS_TZ || '', CUSTOMPOS_ADMIN_KEY: key, CUSTOMPOS_TEXTS: 'off', DATA: path.join(dir, 'data', 'orders.json') };   /* none of the shop's own keys go along */
    child = spawn(process.execPath, [path.join(__dirname, '..', 'facts', 'server.js'), '--db', path.join(dir, 'data', 'facts.db'), '--port', String(port), '--with-blob', '--app', path.resolve(app)], { env, cwd: dir }); let over = false; child.stdout.on('data', (d) => { out += d; }); child.stderr.on('data', (d) => { out += d; }); child.on('exit', () => { over = true; });
    for (let i = 0; i < 300 && !over && !/the shop's app: /.test(out); i++) await new Promise((r) => setTimeout(r, 100));
    if (over || !/the shop's app: /.test(out)) throw new Error('this version did not start on the copy:\n' + out.trim().split('\n').slice(-6).join('\n'));
    const page = await fetch((/the shop's app: (\S+)/.exec(out) || [])[1].replace(/^https?:\/\/[^/]+/, base)); if (page.status !== 200) throw new Error('it does not hand out the shop file (' + page.status + ')');
    const dev = await (await fetch(base + '/v2/admin/enroll', { method: 'POST', headers: { 'content-type': 'application/json', 'x-custompos-admin': key }, body: JSON.stringify({ station: 'try-version', by: 'try-version' }) })).json(); if (!dev.token) throw new Error('a device could not be added');
    const r = await fetch(base + '/api/db', { headers: { 'x-custompos-token': dev.token } }), now = r.status === 200 ? (await r.json()).db : null; if (!now) throw new Error('it does not give the orders (' + r.status + ')');
    const a = told(was.records), b = told(now.records || []), odd = [...a.each].filter(([id, x]) => b.each.get(id) !== x).map(([id]) => '#' + ((was.records.find((y) => String(y.id) === id) || {}).number || id));
    if (odd.length || b.n !== a.n || a.cents !== b.cents) throw new Error((odd.length || 'some') + ' of ' + a.n + ' orders did not come through as they were' + (odd.length ? ': ' + odd.slice(0, 8).join(', ') : ''));
    const whoA = (was.customers || []).map(person).sort(), whoB = (now.customers || []).map(person).sort(), lost = whoA.filter((x, i) => x !== whoB[i]).length + Math.abs(whoB.length - whoA.length); if (lost) throw new Error('customers did not come through as they were: ' + whoA.length + ' in the copy, ' + whoB.length + ' now, or what they owe differs');
    const s = (n, w) => n + ' ' + w + (n === 1 ? '' : 's'); console.log('This version started on the copy ' + newest + ' and holds all of it: ' + s(a.n, 'order') + ', ' + s(whoA.length, 'customer') + ', $' + (a.cents / 100).toFixed(2) + ' paid.');
  } finally { if (child && child.exitCode === null) { const gone = new Promise((r) => child.on('exit', r)); child.kill('SIGKILL'); await gone; } fs.rmSync(dir, { recursive: true, force: true }); console.log('The try-out is cleared away. The shop\'s own data was not opened.'); }
}
if (require.main === module) tryOut(opt('--app', ''), path.resolve(opt('--from', path.join(process.env.DATA || '/var/lib/custompos', 'copies')))).then(() => process.exit(0), (e) => { console.error('Do not update yet: ' + e.message); process.exit(1); });
module.exports = { tryOut };
