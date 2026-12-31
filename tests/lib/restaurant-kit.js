/* @proof @order @station — what the restaurant's browser proofs share: a real hub, and screens connected to it with their own keys (tests/restaurant.js, tests/restaurant-hard.js) */
'use strict';
/* what the proofs make up (a shift that began an hour ago) belongs to one working day only when it is not just after four in the morning: here it is always midday, for the hub and the screens. KIT_TZ=<zone> says otherwise */
{ const off = 12 - new Date().getUTCHours(); process.env.TZ = process.env.KIT_TZ || 'Etc/GMT' + (off > 0 ? '-' : '+') + Math.abs(off); }
const { chromium } = require('playwright-core'), { spawn } = require('child_process');
const net = require('net'), fs = require('fs'), path = require('path'), os = require('os');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', ROOT = path.resolve(__dirname, '../..'), ADMIN = 'test-operator-key-restaurant-0001';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), freePort = () => new Promise((r) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
/* @proof — runs fn(x) on a new hub with a browser, says each check, and ends the process: 0 when all held. env: more settings for that hub; seed(dir): writes what is there before it starts. x.between(fn): stops the hub, does something with its folder, and starts it again */
async function run(name, fn, env, seed) {
  let bad = 0; const say = (what, ok, got) => { console.log((ok ? '✓ ' : '✗ ') + what + (ok || got === undefined ? '' : ' — got ' + JSON.stringify(got).slice(0, 500))); if (!ok) bad++; };
  const port = await freePort(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-rest-')), url = 'http://127.0.0.1:' + port, errors = [], x = { url, errors, say, sleep }; let cut = false, over = 0; Object.defineProperty(x, 'cut', { get: () => cut || Date.now() < over, set: (v) => { if (cut && !v) over = Date.now() + 3000; cut = v; } });   /* a test cuts the line on purpose; on a slow computer the browser says so a moment later */
  if (seed) await seed(dir); const start = () => spawn(process.execPath, [path.join(ROOT, 'facts', 'server.js'), '--db', path.join(dir, 'facts.db'), '--port', String(port), '--host', '127.0.0.1', '--with-blob'], { cwd: ROOT, env: Object.assign({}, process.env, { CUSTOMPOS_ADMIN_KEY: ADMIN }, env), stdio: 'ignore' }), up = async () => { for (let i = 0; i < 100; i++) { try { if ((await fetch(url + '/v2/health')).ok) break; } catch (e) {} await sleep(100); } }; let hub = start(); x.between = async (f) => { const end = new Promise((r) => hub.once('exit', r)); hub.kill('SIGTERM'); await end; try { return await f(dir); } finally { hub = start(); await up(); } };
  let b; try {
    await up();
    const key = async (station) => (await (await fetch(url + '/v2/admin/enroll', { method: 'POST', headers: { 'content-type': 'application/json', 'x-custompos-admin': ADMIN }, body: JSON.stringify({ station }) })).json()).token;
    b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox', '--disable-component-update', '--disable-background-networking'] });
    x.screen = async (name, w, h, before) => { const ctx = await b.newContext({ viewport: { width: w, height: h } }), p = await ctx.newPage(); p.on('console', (m) => { if (m.type() === 'error' && !(x.cut && /ERR_|Failed to load/.test(m.text()))) errors.push(name + ': ' + m.text()); }); p.on('pageerror', (e) => errors.push(name + ': ' + e.message)); p.on('dialog', (d) => { errors.push(name + ': a dialog said ' + d.message()); d.dismiss(); });
      p.setDefaultTimeout(9000); if (before) await before(p); await p.goto(url + ({ auction: '/packs/auction/house/index.html', store: '/packs/store/index.html' }[(env || {}).CUSTOMPOS_KIND] || '/packs/restaurant/index.html')); await p.fill('[name=station]', name); await p.fill('[name=token]', await key(name)); await p.click('button.go'); return p; };
    x.pin = async (p, digits) => { await p.waitForSelector('.pad'); for (const d of digits) await p.click(`.pad [data-k="${d}"]`); await p.click('.pad [data-k="In"]'); await p.waitForSelector('header'); };
    x.shot = async (p, n) => { if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }); }; x.text = (p, s) => p.locator(s).innerText(); x.tap = (p, t, s) => p.locator(s || 'button').filter({ hasText: t }).first().click();
    x.see = async (p, s, t) => { try { await p.waitForFunction(([q, w]) => Array.from(document.querySelectorAll(q)).some((e) => e.innerText.includes(w)), [s, t], { timeout: 9000 }); return true; } catch (e) { return false; } };
    x.boss = async (p, digits) => { await p.fill('#bossPin', digits); await p.press('#bossPin', 'Enter'); };
    await fn(x); say('0 console errors', !errors.length, errors);
  } catch (e) { say('it ran to its end', false, String(e.stack || e).slice(0, 900) + ' ' + errors.join(' | ')); if (process.env.SHOTS && b) { let n = 0; for (const c of b.contexts()) for (const p of c.pages()) await p.screenshot({ path: path.join(process.env.SHOTS, 'stopped-' + name.replace(/\W+/g, '-') + '-' + (++n) + '.png') }).catch(() => null); } }
  finally { if (b) await b.close(); hub.kill('SIGKILL'); fs.rmSync(dir, { recursive: true, force: true }); }
  console.log(bad ? '\n' + bad + ' FAILED' : '\nALL ' + name + ' CHECKS PASSED'); process.exit(bad ? 1 : 0);
}
module.exports = { run: run };
