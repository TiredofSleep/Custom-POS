#!/usr/bin/env node
'use strict';
/* @print @station @startup — THE PRINT HUB (facts/print/hub.js): one computer in the restaurant that every printer hangs on. It is connected to the hub like a screen, with a name and a key of its own,
   and calls out to it, so the hub may stand in the back office or be rented far away. It prints each kitchen ticket once, by itself, and what any screen asks for.

     node facts/print/hub.js                 asks for the address, the name and the key the first time, then prints until it is stopped
     node facts/print/hub.js --dir FOLDER    keeps its record there, and not in .custompos-print in your own folder

   When a printer does not answer, its tickets wait, the others go on, and the screens say so. When nobody can tell whether a ticket came out, it comes out once more and says that on top: a cook who reads a
   ticket twice asks, and one who never got it does not */
const fs = require('fs'), os = require('os'), path = require('path');
const { makeStation } = require('../core/station'), { httpHub } = require('../sync/http'), sync = require('../sync/sync'), incfold = require('../core/incfold'), refused = require('../modules/refused');
const registry = require('../core/registry'), C = require('../modules/checks'), W = require('../modules/paper'), P = require('../modules/print'), PAST = require('../modules/past'), E = require('./escpos'); ['settings', 'staff', 'cards', 'print', 'past', 'gifts'].forEach(function (m) { require('../modules/' + m); });
const FRESH = 300000, DAY = 86400000;   /* a bill nobody got within five minutes was given up */
/* @print @storage @station — the record on this computer: one fact on each line, so it goes on where it was after a power cut. A last line that was cut off is left out.
   mind: what no fact says: whether the record was ever loaded whole, how far this computer's clock is off, and what was on its way to a printer and may be there: printer → {dish: [how often, its check, when]} */
function keep(dir) {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); const f = path.join(dir, 'record.jsonl'), a = path.join(dir, 'key.json'), no = path.join(dir, 'refused.json'), read = function (n) { try { return fs.readFileSync(n, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return ''; throw e; } }, put = function (n, t) { fs.writeFileSync(n + '.new', t, { mode: 0o600 }); fs.renameSync(n + '.new', n); };
  const old = read(f), half = function (t) { try { return JSON.parse(t); } catch (e) { return null; } }, m = path.join(dir, 'mind.json'), mind = Object.assign({ whole: false, skew: 0, maybe: {} }, half(read(m))); if (old && old.slice(-1) !== '\n') fs.appendFileSync(f, '\n');
  /* @print @storage @hub — lets go of the old checks the hub has put away (facts/past.js), before the record is read. When the hub does not answer it stays as it is */
  const tidy = async function (hub, token) {
    if (!mind.past || !token) return; mind.past.tried = Date.now(); try { put(m, JSON.stringify(mind)); } catch (e) { return; }   /* a hub whose old checks are missing or damaged is asked once a day, not every ten minutes */ for (let i = 0; i < 600; i++) {
      let a = null; try { const r = await fetch(hub.replace(/\/$/, '') + '/v2/past', { method: 'POST', headers: { 'content-type': 'application/json', 'x-custompos-token': token }, body: JSON.stringify({ gone: mind.past.cut, epoch: mind.past.epoch }), signal: AbortSignal.timeout(8000) }); a = r.ok ? await r.json() : null; } catch (e) { return; } if (!a || !Array.isArray(a.ids)) return;
      if (a.ids.length) { const ids = new Set(a.ids); put(f, read(f).split('\n').filter(function (l) { return l && !ids.has(PAST.idOf(half(l))); }).map(function (l) { return l + '\n'; }).join('')); } mind.past = { epoch: a.epoch, cut: a.cut, tried: mind.past.tried }; try { put(m, JSON.stringify(mind)); } catch (e) { return; } if (a.cut >= a.last) return;
    }
  };
  return { mind: mind, tidy: tidy, save: function () { try { put(m, JSON.stringify(mind)); return true; } catch (e) { return false; } }, load: function () { return read(f).split('\n').filter(Boolean).map(function (l) { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean); }, append: function (r) { fs.appendFileSync(f, JSON.stringify(r) + '\n', { mode: 0o600 }); }, loadAccess: function () { return half(read(a)); }, saveAccess: function (x) { put(a, JSON.stringify(x)); }, no: refused.list(read(no), function (t) { put(no, t); }) };
}
/* @print @station — o: {hub: its address, name, token, dir, send (for the proofs), every (ms), again (ms until a printer is tried again), say (words for whoever looks at this computer)} */
async function printHub(o) {
  const disk = keep(o.dir), mind = disk.mind, say = o.say || function () {}, send = o.send || require('./send').send, again = o.again || 5000, remote = httpHub(o.hub, { timeoutMs: 8000, onAnswer: function (j) { if (typeof j.now === 'number') mind.skew = Date.now() - j.now; } }), time = function () { return Date.now() - mind.skew; };   /* the hub's clock counts, whatever this computer's says */
  try { await remote.receive({ station: o.name, token: o.token || (disk.loadAccess() || {}).token || '', events: [] }); } catch (e) { /* as it was the last time */ } await disk.tidy(o.hub, (disk.loadAccess() || {}).token); const st = makeStation({ id: o.name, persist: disk, now: time });
  if (o.token) st.setAccess(o.token); 
  st.setTransport(refused.once(function (b) { return remote.receive(b); }, disk.no, function (id) { return st.log.everWitnessed(st.log.get(id)); }));
  const part = function (name) { const g = registry.aggregate(name); if (g.inc) return incfold.makeInc(g.inc, name, { lazy: true, keep: 1 }); let l = [], v = null; return { feed: function (m) { m = m.filter(function (e) { return e.aggregate === name; }); if (m.length) { l = l.concat(m); v = null; } }, view: function () { return v || (v = g.fold(l)); } }; }, checks = C.live(), set = part('settings'), staff = part('staff'), cards = part('cards'), print = part('print'), past = part('past'), gifts = part('gifts'); let n = 0, busyAt = Date.now(), closed = false, on = null, busy = false; const at = new Map(), wait = new Map(); let off = false; Object.keys(mind.maybe).forEach(function (p) { Object.keys(mind.maybe[p]).forEach(function (k) { if (mind.maybe[p][k][2] < time() - DAY) delete mind.maybe[p][k]; }); });
  /* @print @storage — remembers on disk that these are on their way to a printer, before they are: after a power cut it is known that they may be there. n: 0 forgets them */
  function onWay(p, marks, n) { const m = mind.maybe[p] = mind.maybe[p] || {}; marks.forEach(function (k) { if (n) m[k[0]] = [n, k[1], time()]; else delete m[k[0]]; }); disk.save(); }
  /* @print @fact @fold — everything new in the record. What the hub refused counts here all the same: it did come out of the printer */
  function read() { const all = st.log.all(); if (all.length > n) { const l = all.slice(n); n = all.length; [checks, set, staff, cards, print, past, gifts].forEach(function (x) { x.feed(l); }); busyAt = Date.now(); } }
  /* @print @fact — writes a word of its own */
  function write(type, key, p) { try { st.record(type, key, p, { actor: null, at: time() }); return true; } catch (e) { say('Cannot save: ' + e.message); return false; } }
  /* @print @render — what a page needs to know about the shop */
  function around() { const v = staff.view(), k = cards.view(); return { set: set.view().set, now: time(), hour: W.hour, name: function (id) { const p = v.byId.get(id); return p ? p.name : ''; }, card: function (pay) { const a = k.asks.find(function (y) { return y.kind === 'pay' && y.pay === pay; }); return a && a.practice ? 'Practice card' : a && a.last4 ? 'Card, ' + (a.brand || '') + ' ' + a.last4 : 'Card'; }, gift: function (pay) { return W.giftWords(gifts.view(), pay); } }; }
  /* @print @order — what one ask comes to: {data} to send, or {no: why not} */
  function make(a, p, v) {
    const x = around(), c = a.check && checks.view().byId.get(a.check), pay = c && a.pay && c.pays.find(function (y) { return y.pay === a.pay; }), out = function (pages) { return { data: Buffer.concat(pages.map(function (g) { return E.bytes(g, { wide: p.wide, again: a.again }); })) }; };
    if (a.kind === 'test') return out([W.test(p.name, x)]); if (!c || (a.pay && !pay)) return { later: true }; if (a.kind === 'bill') return out([W.bill(c, x)]); if (a.kind === 'slip') return out([W.slip(c, pay, false, x), W.slip(c, pay, true, x)]);
    if (a.kind === 'drawer') { const was = Array.from(v.asks.values()).some(function (y) { return y !== a && y.kind === 'drawer' && y.pay === a.pay && y.state === 'done'; }); return pay.how !== 'cash' ? { no: 'a drawer opens for cash' } : !p.drawer ? { no: 'there is no drawer on it' } : was ? { no: 'it was open for that already' } : { data: E.kick() }; }
    const l = c.lines.filter(function (y) { return a.lines.indexOf(y.line) >= 0 && !y.off; }); return l.length ? out([W.ticket(c, l, l[0].sentAt || l[0].at, x)]) : { no: 'those dishes are not on the check any more' };
  }
  /* @print @station — what may have come out at another printer, of the dishes that were there before this one had their station. Later ones both printers make, each for itself */
  function maybe(p) { const m = {}; let dish = null; Object.keys(mind.maybe).forEach(function (id) { if (id !== p.id) Object.keys(mind.maybe[id]).forEach(function (k) { if (!dish) { dish = new Map(); checks.view().checks.forEach(function (c) { c.lines.forEach(function (y) { dish.set(y.line, y); }); }); } const y = dish.get(k.replace(/^off:/, '')); if (!y || P.earlier(p, y)) m[k] = mind.maybe[id][k]; }); }); return m; }
  /* @print @station — the next thing for one printer: {marks: what it is, data(again), done: what to write down once it came out}, or null */
  function next(p, v) {
    const now = time(); for (const a of v.asks.values()) { if (a.printer !== p.id || a.state !== 'asked') continue; if (now - (a.heard || a.at) > FRESH || now - a.at > FRESH) { write('print.done', p.id, { printer: p.id, ok: false, job: a.job, why: 'it was asked for too long ago' }); return next(p, look()); } const m = make(a, p, v); if (m.later) continue; if (m.no) { write('print.done', p.id, { printer: p.id, ok: false, job: a.job, why: m.no }); return next(p, look()); } return { marks: [[a.job, '']], data: function () { return m.data; }, once: true, done: { printer: p.id, ok: true, job: a.job } }; }
    const m = Object.assign(maybe(p), mind.maybe[p.id]), l = P.waits(v, p, checks.view().checks, around(), new Map(Object.keys(m).map(function (k) { return [k, [0, m[k][1]]]; }))); if (!l.length) return null; const old = l.filter(function (t) { return t.old; }); if (old.length) return { skip: { printer: p.id, ok: true, old: true, keys: [].concat.apply([], old.map(function (t) { return t.keys; })).slice(0, 600), why: 'more than two hours old, so it was not printed' } }; const t = l[0], done = { printer: p.id, ok: true, keys: t.keys }; if (!t.page) return { skip: done }; return { marks: t.keys, data: function (twice) { return E.bytes(t.page, { wide: p.wide, again: twice }); }, done: done };
  }
  /* @print @fold — the printers and what is asked, as they stand now */
  function look() { read(); return print.view(); }
  /* @print @station — empties one printer's line, one page after the other. A printer that fails is left alone a moment; the others do not wait for it */
  async function work(id) {
    if (at.has(id)) return; at.set(id, true); try {
      for (let i = 0; i < 200 && !closed; i++) {
        const v = look(), p = v.byId.get(id); if (!p || p.gone || p.hub !== o.name || wait.get(id) > Date.now()) return; const j = next(p, v); if (!j) return; if (j.skip) { if (!write('print.done', id, j.skip)) return; continue; }
        const m = Object.assign(j.once ? {} : maybe(p), mind.maybe[id]), before = j.marks.reduce(function (n, k) { return Math.max(n, (m[k[0]] || [0])[0]); }, 0); if (j.once && before) { if (!write('print.done', id, Object.assign({}, j.done, { why: 'the print hub was stopped while it printed. Look whether it is there' }))) return; onWay(id, j.marks, 0); continue; }
        onWay(id, j.marks, before + 1); const r = await send(p, j.data(before > 0)).catch(function (e) { return { state: 'unknown', why: String(e && e.message || e) }; }); if (off) return; if (r.state === 'no') onWay(id, j.marks, before);
        if (r.state === 'ok' || (r.state === 'unknown' && (j.once || before > 0))) { if (!write('print.done', id, r.state === 'ok' ? j.done : Object.assign({}, j.done, { why: r.why.slice(0, 200) }))) return; Object.keys(mind.maybe).forEach(function (q) { if (q === id || m[j.marks[0][0]]) onWay(q, j.marks, 0); }); continue; }   /* written down first: a power cut in between makes it come again, and say so */
        wait.set(id, Date.now() + again); const old = look().trouble.get(id); if (!old || old.why !== r.why) { write('print.done', id, { printer: id, ok: false, why: r.why.slice(0, 200) }); say(p.name + ': ' + r.why); } return;
      }
    } finally { at.delete(id); }
  }
  /* @print @sync — once around: takes in what is new, and sees to every printer of its own */
  async function round() {
    if (busy || closed) return; busy = true; try { let r = null; try { r = await sync.homeAsync(st, remote); } catch (e) { /* the hub does not answer: what is here already is still printed */ } const now = !!(r && r.pull && r.pull.ok); if (now && !mind.whole) { mind.whole = true; disk.save(); } if (now !== on) { on = now; disk.save(); say(on ? 'Connected to the hub.' : r && r.pull && /enrol|token|revoked/i.test(String(r.pull.error)) ? 'The hub does not know this computer\'s key (any more). Stop this, delete the file key.json in ' + o.dir + ', start it again, and type a new key.' : 'The hub does not answer. Trying again.'); if (on) write('print.here', 'print', {}); } if (mind.whole) look().printers.forEach(function (p) { if (p.hub === o.name) work(p.id).catch(function (e) { say(p.name + ': ' + (e && e.message || e)); }); });   /* a record that was never whole does not know what came out already */ } finally { busy = false; }
  }
  /* @print @clock — whether old checks were put away that are still here, and nothing has happened for a while, so whoever runs this may close it and begin again */
  function due() { read(); const c = past.view().last, p = mind.past; if (!c || !on || (p && p.epoch === st.epoch && (p.cut >= c.cut || Date.now() - p.tried < 86400000))) return false; if (!p || p.epoch !== st.epoch) { mind.past = { epoch: st.epoch, cut: 0 }; disk.save(); } return Date.now() - busyAt > (o.quiet == null ? 1800000 : o.quiet) && !at.size && !st.outbox().events.length; }
  const timer = setInterval(round, o.every || 1000); await round();
  return { due: due, round: round, station: st, view: look, close: async function () { closed = true; clearInterval(timer); for (let i = 0; i < 150 && (busy || at.size); i++) await new Promise(function (ok) { setTimeout(ok, 20); }); off = true; disk.save(); st.close(); } };
}
module.exports = { printHub: printHub, keep: keep };

if (require.main === module) (async function () {
  const i = process.argv.indexOf('--dir'), dir = path.resolve(i > 0 ? process.argv[i + 1] || '' : path.join(os.homedir(), '.custompos-print')), file = path.join(dir, 'print-hub.json'); let cfg = null, token = null; try { cfg = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { /* the first time */ }
  let had = false; try { had = !!JSON.parse(fs.readFileSync(path.join(dir, 'key.json'), 'utf8')).token; } catch (e) { /* none, or it was taken away */ }
  if (!cfg || !had) {
    const rl = require('readline/promises').createInterface({ input: process.stdin, output: process.stdout }), hub = cfg ? cfg.hub : (await rl.question('The address of your hub (https://...): ')).trim().replace(/\/+$/, ''), name = cfg ? cfg.name : (await rl.question('The name this computer was given on the hub (Print hub): ')).trim() || 'Print hub'; token = (await rl.question('Its key: ')).trim(); rl.close();
    let r = null; try { r = await fetch(hub + '/v2/receive', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ station: name, token: token, events: [] }) }).then(function (x) { return x.json(); }); } catch (e) { console.error('No hub answers at ' + hub); process.exit(1); } if (!r || r.refused) { console.error('The hub says no: ' + ((r && r.refused) || 'no answer')); process.exit(1); }
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); cfg = { hub: hub, name: name }; fs.writeFileSync(file, JSON.stringify(cfg), { mode: 0o600 });
  }
  /* a door in its own folder that only one program can hold open, and the system closes it when that program is gone, however it went. Two that start at once: whoever does not find itself behind the door a moment later stops */
  const net = require('net'), me = process.pid + ' ' + require('crypto').randomBytes(8).toString('hex'), tag = 'custompos-print-' + require('crypto').createHash('sha256').update(dir).digest('hex').slice(0, 16), near = path.join(dir, 'door'), door = process.platform === 'win32' ? '\\\\.\\pipe\\' + tag : near.length < 100 ? near : path.join(os.tmpdir(), tag + '.sock');
  const hold = function () { return new Promise(function (ok, no) { const s = net.createServer(function (c) { c.on('error', function () {}); c.end(me); }); s.once('error', no); s.listen(door, function () { s.unref(); ok(); }); }); }, who = function () { return new Promise(function (ok) { let t = ''; const c = net.connect(door); c.setTimeout(3000, function () { c.destroy(); ok('somebody'); }); c.on('data', function (d) { t += d; }); c.on('error', function (e) { ok(e.code === 'ECONNREFUSED' || e.code === 'ENOENT' ? '' : 'somebody'); }); c.on('close', function () { ok(t || 'somebody'); }); }); }, stop1 = function () { console.error('The print hub runs on this computer already.'); process.exit(1); };
  try { await hold(); } catch (e) { if (await who()) stop1(); fs.rmSync(door, { force: true }); try { await hold(); } catch (e2) { stop1(); } } await new Promise(function (ok) { setTimeout(ok, 400); }); if (await who() !== me) stop1();
  const run = function (token) { return printHub({ hub: cfg.hub, name: cfg.name, token: token, dir: dir, say: function (t) { console.log(new Date().toLocaleTimeString() + '  ' + t); } }); }; let h = await run(token), turn = false; console.log('The print hub runs. Leave this window open.');
  setInterval(async function () { if (turn || !h.due()) return; turn = true; try { await h.close(); h = await run(null); turn = false; } catch (e) { console.error('The print hub could not begin again: ' + e.message); process.exit(1); } }, 600000);   /* about once a week, in the night: it begins again without the old checks */
  const stop = function () { h.close().then(function () { process.exit(0); }); }; process.on('SIGINT', stop); process.on('SIGTERM', stop);
})().catch(function (e) { console.error('The print hub did not start: ' + e.message); process.exit(1); });
