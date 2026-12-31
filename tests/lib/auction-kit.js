/* @proof @auction — A SALE TO BREAK, on real screens (for tests/auction-mistakes.js): a hub, the desk of owner Ola (4821), staff Sam (6147), two bidders, two sellers and four lots */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
/* @proof @auction — sets it up and hands over the kit of restaurant-kit.js with what an auction needs: tab, office, bill, lotSold, boss, sent, file */
module.exports = function (name, fn) { require('./restaurant-kit').run(name, async (x) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-auction-')); x.file = (n, t) => { const p = path.join(tmp, n); fs.writeFileSync(p, t); return p; }; x.sent = async (p) => { for (let i = 0; i < 100 && await p.evaluate(() => R.st.outbox().events.length); i++) await x.sleep(60); };
  const A = x.A = await x.screen('desk', 1200, 800); await A.fill('[name=biz]', 'Test Auctions'); await A.fill('[name=name]', 'Ola'); await A.fill('[name=pin]', '4821'); await A.fill('[name=tax]', '10'); await A.click('button.go'); await x.see(A, 'header', 'Office');
  const salt = 'ab'.repeat(16), sam = { salt: salt, hash: await require('../../facts/core/staff').pinHash('6147', salt) };
  await A.evaluate((pin) => {
    const me = R.who.id, put = (t, p) => { if (!R.put(t, p)) throw new Error(t); }, flat = (bp) => [{ uptoCents: null, bp: bp }]; put('employee.set', { empId: 'sam', set: { name: 'Sam', role: 'staff', pin: pin } }); put('sale.set', { sale: 's1', set: { name: 'Saturday sale', date: R.dayOf(Date.now()), floor: flat(1000), online: flat(1500), taxMilli: 0, premiumTaxed: true, first: 1 } });
    ['Ann Lee', 'Bo Marsh'].forEach((n, i) => { put('person.set', { person: 'p' + (i + 1), by: me, set: { name: n } }); put('bidder.in', { sale: 's1', by: me, person: 'p' + (i + 1), no: String(i + 1), channel: 'floor' }); }); ['Pat Reed', 'Quinn Doe'].forEach((n, i) => { put('person.set', { person: 'v' + (i + 1), by: me, set: { name: n } }); put('seller.set', { sale: 's1', person: 'v' + (i + 1), set: { steps: flat(2000) } }); });
    for (let i = 1; i <= 8; i++) put('lot.set', { lotId: 'L' + i, set: { sale: 's1', lotNo: String(i), title: 'Lot thing ' + i, seller: 'v1', goods: 'general' } }); }, sam); await x.sent(A);
  x.tab = (p, t) => p.click('[data-do=tab][data-tab=' + t + ']'); x.office = async (p, t) => { await x.tab(p, 'office'); await p.click('[data-do=office][data-part=' + t + ']'); }; x.bill = async (p, no) => { await x.tab(p, 'cashier'); await p.fill('[name=q]', no); await p.click('[data-form=billfor] button.go'); };
  x.lotSold = async (p, lot, price, no) => { await p.waitForSelector('[data-form=fall]'); await p.fill('[data-form=fall] [name=lot]', lot); await p.fill('[data-form=fall] [name=price]', price); await p.fill('[data-form=fall] [name=no]', no); await p.press('[data-form=fall] [name=no]', 'Enter'); await x.sleep(200); }; x.maybeBoss = async (p) => { await x.sleep(400); if (await p.locator('#bossPin').count()) await x.boss(p, '4821'); };
  await fn(x); fs.rmSync(tmp, { recursive: true, force: true });
}, { CUSTOMPOS_KIND: 'auction' }); };
