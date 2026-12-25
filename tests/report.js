/* @proof @report @drawer — the end-of-day report agrees by tender, category, tax and labor hours, calls the drawer short or over, and backs a refund out of its own tender */
const { chromium } = require('playwright-core');
const url = ('file://' + require('path').resolve(__dirname, '..', 'pos.html'));
const EXE = process.env.CHROMIUM_EXE || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const FLOW = {
  flowId:"cafe", label:"Report Cafe", topology:"linear",
  branding:{ name:"Report Cafe", brandColor:"#555" },
  endpoints:{ customer:{persist:false}, payment:{tenders:["cash","card"], closeGate:"balanceLE0" }, tax:{rate:0.10} },
  catalog:[ {id:"c", name:"Coffee", price:10, category:"drink", taxable:true, path:[] } ],
  stations:[
    {id:"reg",    type:"central", label:"Register", view:{money:true} },
    {id:"office", type:"report",  label:"Office",   view:{money:true} }
  ]
};
(async () => {
  const errors = [];
  const b = await chromium.launch({ executablePath: EXE, args:['--no-sandbox'] });
  const ctx = await b.newContext(); const p = await ctx.newPage();
  p.on('console', m => { if (m.type()==='error') errors.push(m.text()); });
  p.on('pageerror', e => errors.push('pageerror: '+e.message));
  await p.addInitScript(f => { window.CUSTOMPOS_FLOW = f; }, FLOW);
  await p.addInitScript(() => addEventListener('DOMContentLoaded', () => { if (typeof TILL !== 'undefined') TILL.wait = 0; }));   // this proof presses faster than a hand; till-press.js proves the pause
  await p.goto(url);
  const T = async () => (await p.locator('main').innerText());
  const changeTo = async n => { await p.getByText('change station').click(); await p.getByRole('button',{name:n}).first().click(); };

  // ---- ring a $10 coffee, pay CASH (balance $11 with 10% tax) ----
  await p.getByRole('button',{name:/^Register/}).first().click();
  await p.getByText('Coffee',{exact:false}).first().click();
  await p.getByRole('button',{name:/Send order/}).click();
  await p.getByRole('button',{name:/Take payment \$11\.00/}).click();
  await p.getByRole('button',{name:/Done — close/}).click();

  // ---- ring a second $10 coffee, pay CARD ----
  await p.getByText('Coffee',{exact:false}).first().click();
  await p.getByRole('button',{name:/Send order/}).click();
  await p.getByRole('button',{name:/Pay by card \$11\.00/}).click(); await p.getByRole('button',{name:/Yes, approved/}).click();
  await p.getByRole('button',{name:/Done — close/}).click();

  // ---- seed a completed time-clock punch (2.00 h) so the report's Labor section has real hours ----
  await p.evaluate(() => { DB.punches.push({ staffId:"e1", name:"Alex", in:"08:00", inTs:new Date().setHours(0,0,0,0), out:"10:00", outTs:new Date().setHours(2,0,0,0) }); saveDB(DB); });

  // ---- open the Office end-of-day report ----
  await changeTo(/^Office/);
  const rep = await T();
  const laborOk = /Labor — paid hours today/.test(rep) && /Alex\s*2\.00 h/.test(rep) && /Total hours\s*2\.00 h/.test(rep);
  const salesOk = /Orders\s*2/.test(rep) && /Items sold\s*2/.test(rep)
    && /Net sales\s*\$20\.00/.test(rep) && /Sales tax\s*\$2\.00/.test(rep)
    && /Total collected\s*\$22\.00/.test(rep);
  const tenderOk = /Cash\s*\$11\.00/.test(rep) && /Card\s*\$11\.00/.test(rep);
  const catOk = /drink\s*\$20\.00/i.test(rep);
  const drawerOk = /Expected cash\s*\$11\.00/.test(rep);

  // ---- cash drawer over/short from the counted input ----
  await p.locator('#cashCount').fill('11');
  const balanced = /balanced ✓/.test(await T());
  await p.locator('#cashCount').fill('9');
  const short = /short \$2\.00/.test(await T());
  await p.locator('#cashCount').fill('13');
  const over = /over \+\$2\.00/.test(await T());

  // ---- refund the card order (#2) to its original tender ----
  p.on('dialog', d => d.accept());   // confirm() → yes
  await p.getByRole('button',{name:/^Refund$/}).nth(1).click();   // second refundable order = the card one
  const afterRefund = await T();
  // one order remains (the cash sale); card nets out; a Refunds −$11 line appears; collected drops to $11
  const refundOk = /Orders\s*1/.test(afterRefund) && /Refunds\s*−\$11\.00/.test(afterRefund)
    && /Total collected\s*\$11\.00/.test(afterRefund) && /Card\s*\$0\.00/.test(afterRefund);

  await b.close();
  console.log('report:', rep.replace(/\n+/g,' | '));
  console.log('\n=== RESULTS ===');
  console.log('sales summary (2 orders, net $20, tax $2, collected $22):', salesOk);
  console.log('by tender (cash $11 / card $11):', tenderOk);
  console.log('by category (drink $20):', catOk);
  console.log('cash drawer expected cash $11:', drawerOk);
  console.log('counted = expected -> balanced:', balanced);
  console.log('counted short -> "short $2.00":', short);
  console.log('counted over -> "over +$2.00":', over);
  console.log('refund reverses card order (orders 1, refunds −$11, card nets $0, collected $11):', refundOk);
  console.log('labor hours off the time clock (Alex 2.00 h, total 2.00 h):', laborOk);
  console.log('console errors:', errors.length?errors:'NONE');
  process.exit(errors.length||!salesOk||!tenderOk||!catOk||!drawerOk||!balanced||!short||!over||!refundOk||!laborOk?1:0);
})().catch(e=>{ console.error('FATAL',e); process.exit(2); });
