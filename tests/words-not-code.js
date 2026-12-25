/* @proof @validate @screen @import — WORDS ARE WORDS: a name, note, address or item that holds a piece of page code is shown as it was typed and never runs, on every screen */
/* Every kind of saved thing and every name in the settings carries a small piece of code that names where it came from. Each screen is opened and looked through for one that became part of the page. Needs CHROMIUM_EXE. */
'use strict';
const { chromium } = require('playwright-core'), fs = require('fs'), os = require('os'), path = require('path');
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', ROOT = path.resolve(__dirname, '..'), SRC = fs.readFileSync(path.join(ROOT, 'pos.html'), 'utf8');
let bad = 0; const eq = (w, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); console.log((ok ? '  ✓ ' : '  ✗ ') + w + (ok ? '' : ' — got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want))); if (!ok) bad++; };
const X = (where) => 'Zed<img src=x class=planted title=' + where + ' onerror="(window.RAN=window.RAN||[]).push(this.title)">';
const TYPES = ['intake', 'central', 'production', 'staging', 'fulfillment', 'board', 'tracker', 'report', 'detail', 'route', 'timeclock', 'booking', 'kds', 'floor', 'schedule', 'worker'];
const FLOW = { flowId: 'words', label: X('flow.label'), topology: 'hub-and-spoke', branding: { name: X('brand'), brandColor: '#456' }, settings: {},
  endpoints: { customer: { persist: true, account: true, creditLimit: 500 }, tax: { rate: 0.05 }, payment: { tenders: ['cash', 'check', 'account'], closeGate: 'balanceLE0' }, notify: { template: 'ready' }, loyalty: { per: 1, redeem: 10, value: 1 }, roundUp: { cause: X('cause') }, reports: true, courses: true },
  stores: [{ id: 's1', name: X('store1'), plant: true }, { id: 's2', name: X('store2') }], route: { days: [X('route.day')] }, floor: { sections: [X('section')] }, tables: [{ id: 't1', label: X('table'), seats: 4, section: X('section') }],
  welcome: { message: X('welcome'), specials: [X('special')] }, expenses: { categories: [X('expcat')] },
  staff: [{ id: 'a', name: X('staff.a'), pin: '1111', wage: 10 }, { id: 'b', name: X('staff.b'), pin: '2222', wage: 12 }],
  catalog: [{ id: 'w', name: X('item'), price: 14, cost: 4, category: X('category'), path: ['production', 'kds'], track: true, flags: [{ id: 'f', label: X('flag') }], modifiers: [{ id: 'm', name: X('mod'), options: [{ id: 'o', label: X('modopt'), name: X('modopt'), price: 1 }] }] }, { id: 'sv', name: X('service'), price: 20, category: 'service', duration: 30, path: ['production'] }],
  stations: TYPES.map((t) => ({ id: t, type: t, label: X('station.' + t), view: { money: true } })) };
(async () => {
  console.log('\n— words are words —');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-words-')), f = path.join(dir, 'shop.html'), errors = [];
  fs.writeFileSync(f, SRC.replace('<script>', () => '<script>window.CUSTOMPOS_FLOW = ' + JSON.stringify(FLOW).replace(/</g, '\\u003c') + '; window.CUSTOMPOS_BUILD = {"version":"t"};</script>\n<script>'));
  const b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] }), p = await (await b.newContext()).newPage(); p.setDefaultTimeout(6000);
  p.on('pageerror', (e) => errors.push(String(e.stack).slice(0,300))); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND|Failed to load resource/.test(m.text())) errors.push(m.text()); }); p.on('dialog', (d) => d.dismiss().catch(() => {}));
  try {
    await p.goto('file://' + f);
    const found = new Set(), ran = new Set(), look = async (where) => { const r = await p.evaluate(() => [[...document.querySelectorAll('.planted')].map((n) => n.title), window.RAN || []]); r[0].forEach((t) => found.add(where + ' ← ' + t)); r[1].forEach((t) => ran.add(t)); };
    await p.evaluate((Xs) => { const X = (w) => Xs.replace('WHERE', w), now = Date.now(), day = todayStr(), line = (o) => Object.assign({ id: 'l' + Math.random(), catId: 'w', name: X('line.name'), modLabel: X('line.mod'), price: 14, qty: 1, category: X('line.category'), path: ['production', 'kds'], stage: 0, flags: [{ id: 'f', label: X('line.flag') }], tag: X('line.tag'), tags: [X('line.tags')], bag: X('line.bag'), note: X('line.note'), performer: X('line.performer') }, o);
      const c = { name: X('customer.name'), phone: '5550001', address: X('customer.address'), note: X('customer.note'), balance: 40, points: 50, credit: 5, ts: now, lastVisit: now - 200 * 864e5, acct: { limit: 100, by: X('acct.by') }, arPays: [{ id: 'z', ts: now, type: X('ar.type'), amount: 5, by: X('ar.by') }] };
      const order = (n, o) => Object.assign({ id: 'O' + n, number: n, status: 'OPEN', ts: now - n * 1000, createdAt: '08:00', storeId: 's1', customer: { name: X('order.customer'), phone: '5550001' }, lines: [line()], tenders: [], table: 't1', note: X('order.note'), rack: X('order.rack'), by: X('order.by'), history: [] }, o);
      DB.records = [order(1), order(2, { status: 'READY', lines: [line({ stage: 9 })] }), order(3, { status: 'PAID', tenders: [{ id: 'p', type: X('tender.type'), amount: 14, ts: now, by: X('tender.by') }] }), order(4, { status: 'PARTIAL', tenders: [{ id: 'q', type: 'cash', amount: 4, ts: now }] }), order(5, { status: 'REFUNDED', voided: { why: X('void.why'), by: X('void.by'), ts: now }, tenders: [] })];
      DB.customers = [c, { name: X('lapsed.name'), phone: X('lapsed.phone'), ts: now - 300 * 864e5, lastVisit: now - 300 * 864e5, visits: 3, balance: -5 }]; DB.records.push(order(6, { status: 'PAID', ts: now - 200 * 864e5, customer: { name: X('old.customer'), phone: X('lapsed.phone') } }));
      const base = { id: 'i', ts: now, at: '09:00', day };
      DB.activity = [{ ...base, type: 'money', detail: X('activity'), station: X('activity.station'), by: X('activity.by') }]; DB.approvals = [{ ...base, action: X('approval.action'), label: X('approval.label'), by: X('approval.by'), why: X('approval.why') }]; DB.ageLog = [{ ...base, number: X('age.number'), req: X('age.req'), station: X('age.station') }];
      DB.bookings = [{ ...base, name: X('booking.name'), service: 'sv', time: X('booking.time'), staff: X('booking.staff'), status: 'BOOKED' }]; DB.stops = [{ ...base, kind: 'pickup', name: X('stop.name'), address: X('stop.address'), phone: X('stop.phone'), day: X('stop.day'), note: X('stop.note'), status: 'OPEN' }, { ...base, id: 'j', kind: 'delivery', name: X('stop2.name'), address: X('stop2.address'), status: 'SCHEDULED' }];
      DB.quotes = [{ ...base, num: 1, lines: [line()], customer: { name: X('quote.customer'), phone: X('quote.phone') }, total: 14 }]; DB.kudos = [{ ...base, from: X('kudos.from'), to: 'a', toName: X('kudos.toName'), note: X('kudos.note') }]; DB.expenses = [{ ...base, category: X('expense.category'), vendor: X('expense.vendor'), note: X('expense.note'), amount: 5, emp: X('expense.emp') }];
      DB.timeoff = [{ ...base, staffId: 'a', name: X('timeoff.name'), day: 1, reason: X('timeoff.reason'), status: 'pending' }]; DB.shifts = [{ ...base, staffId: 'b', day: 2, start: X('shift.start'), end: '17:00', status: 'open' }]; DB.incidents = [{ ...base, type: X('incident.type'), name: X('incident.name'), note: X('incident.note'), urgent: true }];
      DB.punches = [{ ...base, staffId: 'a', name: X('punch.name'), in: '08:00', inTs: now - 36e5 }]; DB.adjustLog = [{ ...base, catId: 'w', name: X('adjust.name'), reason: X('adjust.reason'), delta: 1 }]; DB.incidentsLog = []; DB.schedule = { published: true, week: { a: { 1: { start: X('sched.start'), end: '17:00' } } } }; saveDB(DB); }, X('WHERE'));
    eq('the saved things are there to be shown', await p.evaluate(() => [loadDB().records.length, loadDB().bookings.length, loadDB().stops.length]), [6, 1, 2]);
    let shown = 0; const every = async (t) => { await p.evaluate(() => render()); shown += (await p.evaluate(() => (document.body.innerText.match(/Zed<img/g) || []).length)); await look(t); };
    for (const t of TYPES) {
      await p.evaluate((id) => { workerId = null; selTable = null; clockWelcome = null; bindStation(id); }, t); await every(t);
      const n = Math.min(25, await p.locator('#app button').count());
      for (let i = 0; i < n; i++) { const btn = p.locator('#app button').nth(i); if (!(await btn.isVisible().catch(() => false)) || !(await btn.isEnabled().catch(() => false))) continue; await btn.click({ timeout: 800 }).catch(() => {}); await look(t + ' after a press'); await p.evaluate(() => { const y = document.getElementById('yesBox'); if (y) yesClose(); fixClose(); }); }
    }
    for (const id of ['a', 'b']) { await p.evaluate((s) => { workerId = s; bindStation('worker'); }, id); await every('worker page'); }
    await p.evaluate(() => { clockWelcome = { name: FLOW.staff[0].name, inbound: true, staffId: 'a' }; bindStation('timeclock'); }); await every('welcome'); await p.evaluate(() => { clockWelcome = null; selTable = 't1'; bindStation('floor'); }); await every('table'); await p.evaluate(() => { selCell = { id: 'b', day: 2 }; bindStation('schedule'); }); await every('shift');
    for (const n of ['O1', 'O2', 'O4']) { await p.evaluate((id) => fixBox(id), n); await look('fix order'); await p.evaluate(() => fixClose()); }
    await p.evaluate(() => { selCell = null; localStorage.removeItem(skey()); render(); }); await every('choose a station');
    eq('the words are on the screens, as they were typed', shown > 40, true);
    eq('not one became part of a page', [...found].sort(), []); eq('and none ran', [...ran].sort(), []); eq('no errors', errors, []);
  } catch (e) { eq('the run broke: ' + String(e && e.stack || e).slice(0, 500), 0, 1); } finally { await b.close(); fs.rmSync(dir, { recursive: true, force: true }); }
  console.log(bad ? '\n' + bad + ' FAILED' : '\nALL PASS'); process.exit(bad ? 1 : 0);
})();
