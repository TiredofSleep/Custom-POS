/* @proof @deploy @hub — the try-out that runs beside another site: its checks pass on a good server and fail on a bad one, and its one change to the web server's file comes out exactly */
/* The service parts of deploy/server/try.sh need a real machine (systemd and Caddy); this covers what can run anywhere. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), net = require('net'), http = require('http'), { spawn, spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..'), KEY = 'operator-key-for-the-try-out'; let bad = 0; const say = (ok, w) => { console.log((ok ? '  ✓ ' : '  ✗ ') + w); if (!ok) bad++; };
const freePort = () => new Promise(r => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
/* @proof — run the try-out's checks against one address, without blocking this process (the bad server below lives in it) */
const tryIt = (env, args) => new Promise(r => { const c = spawn(process.execPath, [path.join(ROOT, 'tools/try-shop.js')].concat(args || []), { env: Object.assign({}, process.env, env) }); let o = ''; c.stdout.on('data', d => o += d); c.stderr.on('data', d => o += d); c.on('exit', code => r({ code: code, out: o })); });
(async () => {
  console.log('\n— trying a server beside another site —');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-try-')), port = await freePort(), base = 'http://127.0.0.1:' + port, sh = path.join(ROOT, 'deploy/server/try.sh'), text = fs.readFileSync(sh, 'utf8'); let hub, proxy;
  try {
    say(spawnSync('bash', ['-n', sh]).status === 0, 'the script reads as a script');
    const shop = path.join(dir, 'shop.html'); say(spawnSync(process.execPath, [path.join(ROOT, 'tools/sample-shop.js'), shop, base]).status === 0 && /Sample Cleaners/.test(fs.readFileSync(shop, 'utf8')), 'the made-up shop is written');
    const env = { CUSTOMPOS_ADMIN_KEY: KEY, CUSTOMPOS_PUBLIC_URL: base, CUSTOMPOS_LOCAL_URL: base, CUSTOMPOS_TEXTS: 'off', CUSTOMPOS_TRY: 'yes' };
    let log = ''; hub = spawn(process.execPath, [path.join(ROOT, 'facts/server.js'), '--db', path.join(dir, 'data', 'facts.db'), '--port', String(port), '--with-blob', '--app', shop], { env: Object.assign({}, process.env, env, { DATA: '' }) }); hub.stdout.on('data', d => log += d); hub.stderr.on('data', d => log += d); for (let i = 0; i < 100 && !/the shop's app/.test(log); i++) await new Promise(r => setTimeout(r, 50));
    const good = await tryIt(env); say(good.code === 0 && /all good/.test(good.out) && !/FAIL/.test(good.out), 'a good server passes every check' + (good.code ? ': ' + good.out + log : '')); say((await tryIt(env, ['--count'])).out.trim().split('\n').pop() === '2', 'and holds the two made-up orders');
    say((await tryIt(Object.assign({}, env, { CUSTOMPOS_TRY: '' }))).code === 2, 'it will not run on a server that is not a try-out');
    /* the negative control: the same server behind a door that lets strangers in */
    const dev = (await (await fetch(base + '/v2/admin/enroll', { method: 'POST', headers: { 'content-type': 'application/json', 'x-custompos-admin': KEY }, body: '{"station":"leak"}' })).json()).token;
    proxy = http.createServer((q, s) => { const h = Object.assign({}, q.headers); if (!h['x-custompos-token']) h['x-custompos-token'] = dev; const u = http.request(base + q.url, { method: q.method, headers: h }, r => { s.writeHead(r.statusCode, r.headers); r.pipe(s); }); q.pipe(u); }); await new Promise(r => proxy.listen(0, '127.0.0.1', r));
    const leak = await tryIt(Object.assign({}, env, { CUSTOMPOS_PUBLIC_URL: 'http://127.0.0.1:' + proxy.address().port })); say(leak.code === 1 && /FAIL {2}a stranger gets nothing from \/api\/db/.test(leak.out), 'negative control: a server that lets strangers in fails');
    /* the Caddyfile: what start adds, remove takes out, and nothing else moves */
    const add = /printf '(\\n# BEGIN [^']*)'/.exec(text)[1].replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace('%s', 'custompos-try').replace('%s', 'pos-try.example.com').replace('%s', '8797').replace('%s', 'custompos-try'), awk = /awk -v b=.*? '([^']*)' \$CF/.exec(text)[1].replace(/\\"/g, '"');
    const back = t => spawnSync('awk', ['-v', 'b=# BEGIN custompos-try', '-v', 'e=# END custompos-try', awk], { input: t, encoding: 'utf8' }).stdout, files = ['a.example {\n\treverse_proxy :1\n}\n', '# note\n\n\na.example {\n\n\trespond ok\n}\n\n\n', '\na.example {\n}\n'];
    say(files.every(f => (f + add).indexOf('reverse_proxy 127.0.0.1:8797') > 0 && back(f + add) === f), 'the web server\'s file comes back exactly as it was'); say(files.every(f => back(f + add + '\nb.example {\n}\n') === f + '\nb.example {\n}\n'), 'even when somebody added a site after ours meanwhile'); say(files.every(f => back(f) === f), 'and a file without our part is left alone');
  } catch (e) { say(false, 'the run broke: ' + (e && e.stack || e)); }
  finally { if (hub) hub.kill(); if (proxy) { proxy.closeAllConnections(); proxy.close(); } await new Promise(r => setTimeout(r, 200)); fs.rmSync(dir, { recursive: true, force: true }); }
  console.log('\n' + (bad ? 'TRY-OUT: ' + bad + ' failed' : 'ALL TRY-OUT CHECKS PASSED')); process.exit(bad ? 1 : 0);
})();
