/* @proof @order @hub @identity — no two devices of one shop ever give the same ticket number: at the same moment, offline, after the hub restarts, and after it is restored from an older copy */
/* Three real pages on one real hub (node hub.js in its own folder). The last part takes the reserved numbers away and shows the clash comes back, so these checks can fail. */
'use strict';
const { chromium } = require('playwright-core'), { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), net = require('net');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', ROOT = path.resolve(__dirname, '..');
let bad = 0; const say = (ok, w) => { console.log((ok ? '  ✓ ' : '  ✗ ') + w); if (!ok) bad++; };
const freePort = () => new Promise(r => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const FLOW = { flowId: 'nums', label: 'Nums', topology: 'linear', branding: { name: 'Nums', brandColor: '#456' }, endpoints: { customer: { persist: true }, payment: { tenders: ['cash'], closeGate: 'balanceLE0' } },
  staff: [], catalog: [{ id: 'w', name: 'Wash', price: 5, category: 'service', path: ['bench'] }], stations: [{ id: 'reg', type: 'central', label: 'Counter', view: { money: true } }, { id: 'bench', type: 'production', label: 'Bench', view: {} }] };
(async () => {
  console.log('\n— ticket numbers —');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-numbers-')), DATA = path.join(dir, 'data', 'db.json'), port = await freePort(), base = 'http://127.0.0.1:' + port; let hub;
  const up = async () => { hub = spawn(process.execPath, [path.join(ROOT, 'hub.js')], { env: Object.assign({}, process.env, { PORT: String(port), DATA: DATA }), stdio: 'ignore' }); for (let i = 0; i < 100; i++) { try { if ((await fetch(base + '/api/health')).ok) return; } catch (e) {} await new Promise(r => setTimeout(r, 50)); } throw new Error('the hub did not start'); };
  const down = () => new Promise(r => { hub.on('exit', r); hub.kill(); });
  const lease = async seq => (await fetch(base + '/api/numbers', { method: 'POST', body: JSON.stringify({ seq: seq }) })).json();
  const b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] }), errors = []; let quiet = false;
  const tab = async (flow, url) => { const p = await (await b.newContext()).newPage(); p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !quiet) errors.push(m.text()); }); await p.addInitScript(f => { window.CUSTOMPOS_FLOW = f; }, flow); await p.goto(url); return p; };
  const until = (p, f, a) => p.waitForFunction(f, a, { timeout: 12000 }).then(() => true, () => false), ready = p => until(p, () => NUMBERS.read().length > 0);
  /* a real order through the counter's own button code */
  const ring = p => p.evaluate(() => { draft = { lines: [{ id: 'L' + Math.random(), catId: 'w', name: 'Wash', price: 5, qty: 1, category: 'service', path: ['bench'], flags: [], modLabel: '' }] }; const had = new Set(loadDB().records.map(r => r.id)); sendDraft(); return loadDB().records.find(r => !had.has(r.id)).number; });
  const distinct = a => new Set(a.map(String)).size === a.length, numbers = a => a.every(n => typeof n === 'number');
  try {
    await up(); const url = base + '/pos.html?hub=' + encodeURIComponent(base), A = await tab(FLOW, url), B = await tab(FLOW, url), C = await tab(FLOW, url);
    for (const p of [A, B, C]) await ready(p);
    let all = (await Promise.all([A, B, C, A, B, C, A, B, C].map(ring))); say(distinct(all) && numbers(all), 'three devices ring nine orders at once: nine different numbers (' + all.join(', ') + ')');
    say(await until(C, () => loadDB().records.length === 9), 'and every device has all nine orders');
    quiet = true; await down(); const off = []; for (const p of [A, B, C]) for (let i = 0; i < 5; i++) off.push(await ring(p)); all = all.concat(off); say(distinct(all) && numbers(all), 'with the hub down they keep ringing, still all different');
    await up(); await A.reload(); await ready(A); all.push(await ring(A)); say(distinct(all), 'after the hub and a device restart, nothing repeats'); say(await until(B, () => loadDB().records.length === 25) && await until(C, () => loadDB().records.length === 25), 'and the orders rung while it was down reach everyone');
    /* used up: new ones come before the old run out, and a device with none says so with a code */
    const more = await A.evaluate(async () => { const n = []; for (let i = 0; i < 450; i++) { DB = loadDB(); n.push(nextNumber()); if (i % 40 === 39) { NUMBERS.refill(); await new Promise(r => { const t = setInterval(() => { if (!NUMBERS.busy) { clearInterval(t); r(); } }, 5); }); } } return n; }); all = all.concat(more); say(distinct(all) && numbers(all), '450 more on one device: it fetches new blocks in time');
    const D = await tab(FLOW, base + '/pos.html?hub=' + encodeURIComponent('http://127.0.0.1:9')), codes = []; for (let i = 0; i < 20; i++) codes.push(await ring(D)); say(distinct(codes) && codes.every(c => /^X[A-Z2-9]{5}$/.test(c)), 'a device that never reached the hub gives a code no numbered ticket can match (' + codes[0] + ')'); await D.close();
    /* the hub's data goes back to an older copy, while devices still hold later numbers */
    const old = fs.readFileSync(DATA, 'utf8'), E = await tab(FLOW, url); await ready(E); all.push(await ring(E)); await down(); fs.writeFileSync(DATA, old); await E.evaluate(() => { SYNC.real = [SYNC.pull, SYNC.push]; SYNC.pull = SYNC.push = function () {}; }); await up();   // E holds numbers the copy does not know of, and has not been heard from yet
    const F = await tab(FLOW, url); await ready(F); all.push(await ring(F)); say(distinct(all), 'a hub put back to an older copy does not hand a new device numbers that another still holds');
    await down(); fs.writeFileSync(DATA, old); fs.unlinkSync(DATA + '.numbers'); await up(); const F2 = await tab(FLOW, url); await ready(F2); all.push(await ring(F2)); say(distinct(all) && all[all.length - 1] > 10000, 'nor when the copy is put on a new machine: the numbers skip ahead (' + all[all.length - 1] + ')'); await F2.close();
    await E.evaluate(() => { SYNC.pull = SYNC.real[0]; SYNC.push = SYNC.real[1]; }); for (const p of [F, E, A, F, E]) all.push(await ring(p)); say(distinct(all) && numbers(all), 'and once every device is back, still nothing repeats');
    /* the hub itself */
    const l = await Promise.all(Array.from({ length: 20 }, () => lease(0))).then(x => x.sort((p, q) => p.from - q.from)); say(l.every((x, i) => x.to > x.from && (!i || x.from === l[i - 1].to + 1)), 'twenty requests at once get twenty separate blocks');
    const hi = l[19].to; say((await lease(hi + 5000)).from === hi + 5001, 'a device that knows a higher number is never given a lower one'); const nx = await lease(-1); for (const junk of ['x', 1e300, null, { a: 1 }]) { const j = await lease(junk); if (!(j.from > nx.to && j.to < 1e6)) say(false, 'junk moved the numbers: ' + JSON.stringify(j)); }
    /* a hub that cannot write gives nothing out, and does not say it kept an order */
    const keep = path.join(dir, 'keep'); fs.renameSync(path.dirname(DATA), keep); fs.writeFileSync(path.dirname(DATA), 'in the way'); const r1 = await fetch(base + '/api/numbers', { method: 'POST', body: '{}' }), r2 = await fetch(base + '/api/db', { method: 'POST', body: '{"db":{"records":[]}}' }); say(r1.status === 503 && r2.status === 503, 'when the hub cannot save, it hands out no numbers and does not confirm an order'); fs.unlinkSync(path.dirname(DATA)); fs.renameSync(keep, path.dirname(DATA));
    /* one computer, no hub: 1, 2, 3 */
    const G = await tab(FLOW, base + '/pos.html'); say((await ring(G)) === 1 && (await ring(G)) === 2 && (await ring(G)) === 3, 'one computer with no hub still counts 1, 2, 3');
    /* the negative control: counting for themselves, as before, two devices do clash */
    const H = [A, B]; for (const p of H) { await p.evaluate(() => { SYNC.pull = SYNC.push = function () {}; DB = loadDB(); DB.seq = 900000; persistDB(DB); nextNumber = function () { return ++DB.seq; }; }); } const cl = [await ring(A), await ring(B)]; say(cl[0] === cl[1], 'negative control: without reserved numbers both give ' + cl[0]);
    say(!/DB\.seq\+\+/.test(fs.readFileSync(path.join(ROOT, 'pos.html'), 'utf8')), 'nothing in the app counts a ticket number for itself');
    say(!errors.length, 'no console errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  } catch (e) { say(false, 'the run broke: ' + (e && e.stack || e)); }
  finally { await b.close(); hub.kill(); fs.rmSync(dir, { recursive: true, force: true }); }
  console.log('\n' + (bad ? 'TICKET NUMBERS: ' + bad + ' failed' : 'ALL TICKET-NUMBER CHECKS PASSED')); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(2); });
