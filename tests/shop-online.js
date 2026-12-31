/* @proof @hub @sync @sms @permission — a shop on the internet, start to finish: its own app at a private address, strangers locked out, two tablets sharing orders, ready texts sent once */
/* The real server (node facts/server.js, as docs/SETUP.md starts it) with a stand-in Twilio. No real text is sent. */
'use strict';
const { chromium } = require('playwright-core');
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), net = require('net');
const { spawn, spawnSync } = require('child_process');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', ROOT = path.resolve(__dirname, '..'), KEY = 'operator-key-for-the-proof';
let bad = 0; const say = (ok, w) => { console.log((ok ? '  ✓ ' : '  ✗ ') + w); if (!ok) bad++; };
const freePort = () => new Promise(r => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const FLOW = { flowId: 'online', label: 'Online', topology: 'linear', storage: 'facts', branding: { name: 'Sudsy', brandColor: '#456' },
  endpoints: { customer: { persist: true }, payment: { tenders: ['cash'], closeGate: 'balanceLE0' }, notify: { template: 'Hi {name}, order #{number} is ready.', auto: true } },
  staff: [{ id: 'e1', name: 'Alex', role: 'owner' }], catalog: [{ id: 'c', name: 'Wash', price: 5, category: 'service', path: [] }, { id: 's', name: 'Suit', price: 14, category: 'service', path: ['bench'] }],
  stations: [{ id: 'reg', type: 'central', label: 'Counter', view: { money: true } }, { id: 'bench', type: 'production', label: 'Bench', view: {} }, { id: 'office', type: 'report', label: 'Office', view: { money: true } }] };
(async () => {
  console.log('\n— a shop on the internet —');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-online-')), errors = [], got = [];
  const tw = http.createServer((q, r) => { let t = ''; q.on('data', c => t += c); q.on('end', () => { got.push(Object.fromEntries(new URLSearchParams(t))); r.writeHead(201, { 'content-type': 'application/json' }); r.end(JSON.stringify({ sid: 'SM' + got.length })); }); });
  await new Promise(r => tw.listen(0, '127.0.0.1', r));
  /* the app as the builder writes it, with the customer list a build can carry */
  const inject = '<script>' + require('../facts/bundle').build().replace(/<\/script/gi, '<\\/script') + '</script>\n<script>window.CUSTOMPOS_FLOW = ' + JSON.stringify(FLOW) + '; window.CUSTOMPOS_BUILD = {"version":"t"};</script>\n';
  const seed = '<script>window.CUSTOMPOS_SEED = {"customers":[{"name":"Secret Customer","phone":"5015550199"}]};</script>\n';
  const appFile = path.join(dir, 'shop.html'); fs.writeFileSync(appFile, fs.readFileSync(path.join(ROOT, 'pos.html'), 'utf8').replace('<script>', () => inject + seed + '<script>'));
  const port = await freePort(), base = 'http://127.0.0.1:' + port;
  /* Twilio's address is fixed in texts.js; only this proof moves it, by loading the server through a small file that changes the default */
  const boot = path.join(dir, 'boot.js'); fs.writeFileSync(boot, 'const T=require(' + JSON.stringify(path.join(ROOT, 'texts/texts.js')) + '),s=T.settingsFrom,o=T.openTexts;T.settingsFrom=e=>Object.assign(s(e),{base:process.env.STANDIN});T.openTexts=x=>o(Object.assign(x,{allowHttp:true,now:()=>Date.UTC(2026,5,10,17)+process.uptime()*1000}));');
  const env = Object.assign({}, process.env, { CUSTOMPOS_ADMIN_KEY: KEY, CUSTOMPOS_PUBLIC_URL: base, STANDIN: 'http://127.0.0.1:' + tw.address().port, CUSTOMPOS_TEXTS: 'on', CUSTOMPOS_TWILIO_SID: 'ACx', CUSTOMPOS_TWILIO_TOKEN: 'tok', CUSTOMPOS_TWILIO_FROM: '+15005550006', CUSTOMPOS_TZ: 'America/Chicago' }); delete env.DATA;
  const args = ['-r', boot, path.join(ROOT, 'facts/server.js'), '--db', path.join(dir, 'data', 'facts.db'), '--port', String(port), '--with-blob', '--app', appFile];
  let out = ''; const hub = spawn(process.execPath, args, { env: env }); hub.stdout.on('data', d => out += d); hub.stderr.on('data', d => out += d);
  const b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] });
  try {
    for (let i = 0; i < 100 && !/the shop's app: /.test(out); i++) await new Promise(r => setTimeout(r, 100));
    const link = (/the shop's app: (\S+)/.exec(out) || [])[1]; say(!!link && /\/app\/[0-9a-f]{32}$/.test(link), 'the server says where the shop\'s app is, at an address nobody can guess');
    const html = await (await fetch(link)).text(); say(/"Sudsy"/.test(html) && !/Secret Customer|5015550199/.test(html), 'the app is served, with the customer list taken out of it');
    say((await fetch(base + '/app/' + 'a'.repeat(32))).status === 404 && (await fetch(base + '/app/')).status === 404, 'a guessed address finds nothing');
    for (const x of ['/api/db', '/api/db?since=0', '/api/health', '/texts.json', '/mails.json', '/orders.json', '/v2/admin/watch', '/texts/texts.js', '/mails/mails.js']) { const r = await fetch(base + x); say(r.status >= 400, 'a stranger gets nothing from ' + x + ' (' + r.status + ')'); }
    say((await fetch(base + '/v2/text', { method: 'POST', body: JSON.stringify({ key: 'ready:x', kind: 'ready', to: '5015550142', body: 'hi' }) })).status === 401 && !got.length, 'a stranger cannot send a text');
    say((await fetch(base + '/v2/twilio/reply', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'From=%2B15015550142&Body=STOP' })).status === 403, 'nor pretend to be Twilio');
    /* the tool the guide uses to add a device prints a link that connects it */
    const add = name => { const r = spawnSync(process.execPath, [path.join(ROOT, 'tools/add-device.js'), name], { env: env, encoding: 'utf8' }); return (/(https?:\/\/\S+#connect=\S+)/.exec(r.stdout) || [])[1]; };
    const lA = add('Front counter'), lB = add('José’s phone'); say(!!lA && !!lB && lA.startsWith(link + '#connect='), 'adding a device gives it one link');
    const tab = async (label, url) => { const p = await (await b.newContext()).newPage(); p.on('console', m => { if (m.type() === 'error' && !(p.off && /Failed to load|ERR_/.test(m.text()))) errors.push(label + ': ' + m.text()); }); p.on('pageerror', e => errors.push(label + ' ' + e.message)); await p.goto(url); return p; };
    const text = p => p.locator('main').innerText(), until = async (p, f, arg) => p.waitForFunction(f, arg, { timeout: 15000 }).then(() => true, () => false);
    /* a device with no key: it can sell, it says it is not connected, and it never asks the hub for orders with nothing in hand */
    const N = await tab('N', link); N.off = true; await N.waitForSelector('#connectNotice'); say(/not connected to your shop/.test(await text(N)), 'a tablet without a key says it is not connected');
    const A = await tab('A', lA), B = await tab('B', lB);
    say(!/connect=/.test(A.url()) && await A.inputValue('#factsStation') === 'Front counter', 'the link fills in the form and leaves the address bar'); say(await B.inputValue('#factsStation') === "José's phone" && !/'/.test(lB), 'a name may have an apostrophe and an accent');
    const no = spawnSync(process.execPath, [path.join(ROOT, 'tools/add-device.js'), 'Desk #2'], { env: env, encoding: 'utf8' }); say(no.status === 2 && /"Desk #2" will not work.*Use letters/.test(no.stderr), 'and a name that cannot be used is told why');
    for (const p of [A, B]) { await p.getByRole('button', { name: 'Connect', exact: true }).click(); await until(p, () => FACTS.ready && TEXTS.on && NUMBERS.read().length > 0); }
    say(await A.evaluate(() => FACTS.ready && TEXTS.on), 'one tap connects it, and it learns that texting is on');
    /* both ring ticket 1 at the same moment */
    const ring = (p, item, who, phone) => p.evaluate(([i, w, ph]) => { DB = loadDB(); const number = nextNumber(); const c = FLOW.catalog.find(x => x.id === i), k = keepCustomer({ name: w, phone: ph }); const r = { id: orderId(number), number, lines: [{ id: 'L' + number, catId: c.id, name: c.name, price: c.price, qty: 1, path: c.path, stage: 0, flags: [], modLabel: '' }], tenders: [], ts: Date.now(), createdAt: nowHM(), status: 'INPROGRESS', customer: k.ref }; DB.records.push(r); afterChange(r); render(); return r.id; }, [item, who, phone]);
    const [idA, idB] = await Promise.all([ring(A, 's', 'Dana', '5015550142'), ring(B, 's', 'Rae', '5015550143')]);
    const both = await Promise.all([A, B].map(p => until(p, () => loadDB().records.length === 2))); say(both.every(Boolean) && idA !== idB, 'two tablets ring at the same moment and both orders are kept, on both');
    const nums = await A.evaluate(() => loadDB().records.map(r => r.number)); say(new Set(nums).size === 2 && nums.every(n => typeof n === 'number'), 'with two different ticket numbers (' + nums.join(' and ') + ')');
    say(await until(A, () => loadDB().customers.length === 2), 'and so are both customers');
    say(await N.evaluate(() => loadDB().records.length) === 0, 'the tablet without a key has seen none of it');
    /* nobody is texted who was not asked: the shop sees who was not told instead */
    const idL = await ring(A, 's', 'Lee', '5015550144'); await A.evaluate(id => { DB = loadDB(); const r = DB.records.find(x => x.id === id); r.lines[0].stage = 1; afterChange(r); r.autoTextAt -= 20 * 60000; saveDB(DB); render(); }, idL); await A.evaluate(() => textsTick()); await A.waitForTimeout(300);
    say(got.length === 0 && await A.evaluate(id => { const n = notTold(); return n.length === 1 && n[0].r.id === id && /not said yes/.test(n[0].why); }, idL), 'no yes, no text: the order is listed as "not told", with the reason');
    /* the counter asks, and the answer stays with the customer */
    await A.goto(link); await until(A, () => FACTS.ready && TEXTS.on); await A.getByRole('button', { name: /^Counter/ }).first().click(); await A.fill('#custPhone', '501-555-0142'); await A.getByRole('button', { name: 'Look up / attach' }).click();
    say(/May we text you/.test(await A.locator('#textAsk').innerText()), 'the counter screen says what to ask'); await A.getByRole('button', { name: 'They said yes', exact: true }).click(); say(/Said yes/.test(await A.locator('#textAsk').innerText()), 'and shows the yes');
    await A.evaluate(() => { DB = loadDB(); keepCustomer(draft.customer); draft = null; saveDB(DB); });
    say(await until(B, () => { const c = loadDB().customers.find(x => x.name === 'Dana'); return c && c.textOk && c.textOk.at > 0 && /reply STOP/.test(c.textOk.words) && c.textOk.by === 'Front counter'; }), 'every device has the yes: when, where, and the words they were told');
    /* ready → an automatic text, two minutes later, once, from whichever tablet gets there */
    await A.evaluate(id => { DB = loadDB(); const r = DB.records.find(x => x.id === id); r.lines[0].stage = 1; afterChange(r); render(); }, idA);
    await A.evaluate(() => textsTick()); await A.waitForTimeout(300); say(got.length === 0, 'marked ready: nothing goes out yet (time to undo a slip)');
    await A.evaluate(id => { DB = loadDB(); DB.records.find(x => x.id === id).autoTextAt -= 121000; saveDB(DB); }, idA); await until(B, id => (loadDB().records.find(x => x.id === id) || {}).autoTextAt < Date.now() - 120000, idA);
    await Promise.all([A, B].map(p => p.evaluate(() => textsTick()))); await until(B, id => { const n = loadDB().records.find(x => x.id === id).notified; return n && n.status === 'sent'; }, idA);
    say(got.length === 1 && got[0].To === '+15015550142' && /Hi Dana, order #\d+ is ready\./.test(got[0].Body), 'then one text goes to the right person, though two tablets both tried (' + got.length + ')');
    /* an order that was ready before, or was picked up already, is left alone */
    await B.evaluate(id => { DB = loadDB(); const r = DB.records.find(x => x.id === id); r.lines[0].stage = 1; afterChange(r); r.autoTextAt -= 121000; r.status = 'CLOSED'; saveDB(DB); }, idB); await B.evaluate(() => textsTick()); await B.waitForTimeout(400); say(got.length === 1, 'an order picked up first gets no text');
    /* two orders for one person, ready together: one text that names both, and it only goes when the newer one is two minutes old */
    const [g1, g2] = [await ring(A, 's', 'Dana', '5015550142'), await ring(A, 's', 'Dana', '5015550142')]; const mark = (id, ago) => A.evaluate(([id, ago]) => { DB = loadDB(); const r = DB.records.find(x => x.id === id); if (r.status !== 'READY') { r.lines[0].stage = 1; afterChange(r); } r.autoTextAt = Date.now() - ago; saveDB(DB); }, [id, ago]);
    got.length = 0; await mark(g1, 130000); await mark(g2, 10000); await A.evaluate(() => textsTick()); await A.waitForTimeout(300); say(got.length === 0, 'a second order just became ready: the first waits for it');
    await mark(g2, 125000); await A.evaluate(() => textsTick()); await until(A, ids => ids.every(id => (loadDB().records.find(x => x.id === id).notified || {}).status === 'sent'), [g1, g2]); say(got.length === 1 && /orders #\d+ and #\d+ are ready/.test(got[0].Body), 'then one text names both (' + (got[0] || {}).Body + ')'); got.length = 1;
    /* the hub goes quiet mid-text: asked again with the same key, never a second text */
    const twice = await A.evaluate(async id => { const r = loadDB().records.find(x => x.id === id), n = r.notified; const a = await textsAsk('/v2/text', { key: n.key, kind: 'ready', to: n.to, body: n.body }); return a.status; }, idA); say(twice === 'sent' && got.length === 1, 'asking again with the same key sends nothing more');
    /* a lost tablet */
    await fetch(base + '/v2/admin/revoke', { method: 'POST', headers: { 'content-type': 'application/json', 'x-custompos-admin': KEY }, body: JSON.stringify({ station: "José's phone" }) }); B.off = true;
    say(await until(B, () => /not sharing orders with this device/.test(document.querySelector('main').innerText)), 'a tablet whose key was taken away stops getting orders, and says so');
    say(await A.evaluate(() => { SYNC.pull(); return !SYNC.refused; }), 'the other one carries on');
    /* the key goes only to the shop's own hub */
    say(await A.evaluate(u => !hubHeaders('https://elsewhere.example')['x-custompos-token'] && !!hubHeaders(u)['x-custompos-token'] && !hubHeaders(u + '.evil.example')['x-custompos-token'], base), 'a device sends its key to its own hub and no other address');
    /* people who told an old system STOP */
    const lf = path.join(dir, 'old-stops.csv'); fs.writeFileSync(lf, 'name,phone\nRae,(501) 555-0143\nSam,1-501-555-0160\nRae,501.555.0143\norder,12345678901234\n'); const sl = k => spawnSync(process.execPath, [path.join(ROOT, 'tools/stop-list.js'), lf], { env: Object.assign({}, env, { CUSTOMPOS_LOCAL_URL: base, CUSTOMPOS_ADMIN_KEY: k }), encoding: 'utf8' }), s0 = sl('wrong-key-wrong-key'), s1 = sl(KEY);
    say(s0.status === 1 && /NOT FINISHED/.test(s0.stderr) && /2 numbers found, 2 new/.test(s1.stdout), 'an old stop list loads, for the operator only');
    say(await A.evaluate(async () => (await textsAsk('/v2/text', { key: 'ready:old', kind: 'ready', to: '5015550143', body: 'x', agreed: { at: 1, words: 'x' } })).status) === 'stopped', 'and nobody on it is texted');
    say(fs.existsSync(path.join(dir, 'data', 'orders.json')) && fs.existsSync(path.join(dir, 'data', 'texts.json')), 'the shop\'s data all sits in one folder, outside the app');
    /* a copy taken while the shop runs, checked by opening it; and one that cannot be made says so */
    const cp = path.join(dir, 'data', 'copies'), copy = k => spawnSync(process.execPath, [path.join(ROOT, 'tools/copy-shop.js')], { env: Object.assign({}, env, { CUSTOMPOS_LOCAL_URL: base, CUSTOMPOS_ADMIN_KEY: k }), encoding: 'utf8' }); const c1 = copy(KEY), c2 = copy('not-the-operator-key'), kept = fs.readdirSync(cp);
    const { DatabaseSync } = require('node:sqlite'), cd = new DatabaseSync(path.join(cp, kept[0], 'facts.db'), { readOnly: true }), devs = cd.prepare("SELECT v FROM meta WHERE k = 'devices'").get(); cd.close();
    say(/5 orders/.test(c1.stdout) && kept.length === 1 && /Front counter/.test(devs ? devs.v : '') && fs.existsSync(path.join(cp, kept[0], 'texts.json')), 'a backup copy taken while the shop runs holds the orders, the texts and the devices');
    say(c2.status === 1 && /NO COPY/.test(c2.stderr) && kept.length === 1, 'without the operator key no copy is made, and it says so');
    /* a build that would leak is refused before it is online */
    const refused = f => { const p = path.join(dir, 'x.html'); fs.writeFileSync(p, f); const a2 = args.slice(); a2[a2.length - 1] = p; a2[a2.indexOf('--db') + 1] = path.join(dir, 'other', 'f.db'); return (spawnSync(process.execPath, a2, { env: env, encoding: 'utf8', timeout: 8000 }).stderr || ''); };
    say(/staff PINs/.test(refused(html.replace('"name":"Alex"', '"name":"Alex","pin":"1234"'))) && /Several computers/.test(refused(fs.readFileSync(path.join(ROOT, 'pos.html'), 'utf8'))), 'a file with PINs in it, or the wrong kind of file, is never put online');
    /* the plain hub, which has no login, will not answer the internet */
    const { fromHere } = require('../hub.js'), q = (a, h) => fromHere({ headers: h || {}, socket: { remoteAddress: a } });
    say(['127.0.0.1', '::1', '::ffff:192.168.1.9', '10.0.0.4', '172.20.1.1', '100.101.1.1'].every(a => q(a)) && !['8.8.8.8', '::ffff:203.0.113.5', '172.32.0.1', '2600::1', ''].some(a => q(a)) && !q('127.0.0.1', { 'x-forwarded-for': '203.0.113.5' }), 'the plain hub answers the shop\'s own network only');
    say(!errors.length, 'no console errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  } catch (e) { say(false, 'the run broke: ' + (e && e.stack || e) + '\n' + out.slice(-500)); }
  finally { await b.close(); hub.kill(); tw.closeAllConnections(); tw.close(); await new Promise(r => { hub.on('exit', r); setTimeout(r, 1500); }); fs.rmSync(dir, { recursive: true, force: true }); }
  console.log('\n' + (bad ? 'SHOP ONLINE: ' + bad + ' failed' : 'ALL SHOP-ONLINE CHECKS PASSED')); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(2); });
