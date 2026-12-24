/* @proof @payroll @timeclock @money — tips, labor hours and labor cost count only the hours worked on that day; a shift past midnight is split, breaks come off the day they fell on, a missed clock-out earns nothing, and the shares add up to the pool to the cent */
'use strict';
const { chromium } = require('playwright-core'), path = require('path');
const url = 'file://' + path.resolve(process.env.POS_HTML || path.join(__dirname, '..', 'pos.html'));   // POS_HTML: try the proof on another copy of the engine
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const FLOW = { flowId: 'dayhours', label: 'Day Co', topology: 'linear', branding: { name: 'Day Co', brandColor: '#555' },
  endpoints: { customer: { persist: false }, payment: { tenders: ['cash'], closeGate: 'balanceLE0', tip: { presets: [20] }, tipPool: true } },
  staff: [{ id: 'a', name: 'Alex', pin: '1111', wage: 10 }, { id: 'b', name: 'Bea', pin: '2222', wage: 10 }, { id: 'c', name: 'Cal', pin: '3333', wage: 10 }, { id: 'c2', name: 'Cal', pin: '4444', wage: 10 }],
  catalog: [{ id: 'w', name: 'Widget', price: 100, path: [] }],
  stations: [{ id: 'office', type: 'report', label: 'Office', view: { money: true } }, { id: 'me', type: 'worker', label: 'My Portal', view: {} }] };
let ok = true;
/* @proof — one check, said */
function eq(name, got, want) { const good = JSON.stringify(got) === JSON.stringify(want); console.log((good ? '\u2713 ' : '\u2717 ') + name + (good ? '' : '  got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want))); if (!good) ok = false; }

(async () => {
  const errors = [], b = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] }), p = await (await b.newContext({ timezoneId: 'America/Chicago' })).newPage();
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await p.clock.install({ time: new Date('2026-06-10T15:00:00-05:00') });   // a Wednesday, 3 in the afternoon at the shop
  await p.addInitScript((f) => { window.CUSTOMPOS_FLOW = f; }, FLOW);
  await p.goto(url); await p.getByRole('button', { name: /^Office/ }).first().click();
  await p.evaluate(() => {
    window.at = (day, h) => new Date(2026, 5, day, 0, 0).getTime() + h * 3600000;
    window.shift = (id, name, day, from, to, breaks) => ({ staffId: id, name, in: 'x', inTs: at(day, from), out: to == null ? null : 'x', outTs: to == null ? null : at(day, to), wage: 10, breaks: (breaks || []).map((x) => ({ start: 'x', startTs: at(day, x[0]), end: 'x', endTs: at(day, x[1]) })) });
    window.set = (punches, tips) => { DB.punches = punches; DB.records = Object.keys(tips).map((d, i) => ({ id: 'r' + i, number: i + 1, status: 'PAID', ts: at(+d, 12), createdAt: '12:00', tip: tips[d], lines: [{ id: 'l', name: 'Widget', price: 100, qty: 1, catId: 'w', path: [], stage: 0 }], tenders: [{ type: 'cash', amount: 100 + tips[d] }] })); reportDay = null; saveDB(DB); render(); };
  });
  const text = async () => (await p.locator('main').innerText()).replace(/\s+/g, ' ');
  const pool = async () => { const m = /Tip pool — shared by hours (.*?) Pool total \$([\d.]+)/.exec(await text()); return m ? [...m[1].matchAll(/(\w+) \(([\d.]+) h\) \$([\d.]+)/g)].map((x) => x[1] + ' ' + x[2] + ' $' + x[3]) : null; };
  const labor = async () => (/Labor — paid hours .*?Total hours ([\d.]+) h.*?Labor cost \$([\d.]+)/.exec(await text()) || []).slice(1).join(' h $');

  await p.evaluate(() => set([shift('b', 'Bea', 7, 9, 13), shift('a', 'Alex', 10, 9, 13)], { 10: 20 }));
  eq('someone who worked three days ago gets none of today\'s tips', await pool(), ['Alex 4.00 $20.00']);
  eq('nor do their hours count in today\'s labor', await labor(), '4.00 h $40.00');
  await p.evaluate(() => { set([shift('b', 'Bea', 7, 9, 13), shift('a', 'Alex', 10, 9, 13)], { 7: 30, 10: 20 }); reportDay = '2026-06-07'; render(); });
  eq('looking back at that day, its tips and labor are theirs', [await pool(), await labor()], [['Bea 4.00 $30.00'], '4.00 h $40.00']);

  await p.evaluate(() => set([shift('b', 'Bea', 9, 18, 26, [[23.5, 24.5]]), shift('a', 'Alex', 10, 9, 14, [[10, 11]])], { 9: 10, 10: 55 }));
  eq('a shift from 6 in the evening to 2 in the morning gives today its two hours, less the half hour of break after midnight', await pool(), ['Alex 4.00 $40.00', 'Bea 1.50 $15.00']);
  await p.evaluate(() => { reportDay = '2026-06-09'; render(); });
  eq('and the evening before its six, less the half hour before midnight', await pool(), ['Bea 5.50 $10.00']);

  await p.evaluate(() => set([shift('b', 'Bea', 8, 9, null), shift('a', 'Alex', 10, 11, null)], { 10: 20 }));
  eq('someone who never clocked out two days ago gets nothing; someone on the clock now is counted up to now', await pool(), ['Alex 4.00 $20.00']);
  eq('and the report names the missed clock-out', /Bea never clocked out/.test(await text()), true);

  await p.evaluate(() => set([shift('a', 'Alex', 10, 9, 10), shift('b', 'Bea', 10, 9, 10), shift('c', 'Cal', 10, 9, 10)], { 10: 10 }));
  const three = await pool();
  eq('$10 shared by three adds up to $10, not $9.99', [three.length, three.reduce((s, x) => s + Math.round(x.split('$')[1] * 100), 0)], [3, 1000]);
  await p.evaluate(() => set([shift('c', 'Cal', 10, 9, 10), shift('c2', 'Cal', 10, 9, 12)], { 10: 20 }));
  eq('two workers with the same name each get their own share', (await pool()).sort(), ['Cal 1.00 $5.00', 'Cal 3.00 $15.00']);
  eq('a worker\'s own screen says the same as the report', await p.evaluate(() => [tipShareFor('c', '2026-06-10'), tipShareFor('c2', '2026-06-10'), tipShareFor('b', '2026-06-10')]), [5, 15, 0]);

  await b.close(); eq('0 console errors', errors, []);
  console.log(ok ? '\nALL PASS' : '\nFAILED'); process.exit(ok ? 0 : 1);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
