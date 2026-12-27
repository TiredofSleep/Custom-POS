/* @money @tax @price — what an order costs: discount, tax, tip and total, what is paid and what is still owed (src/pos/09-money.js) */
/* ===================================== MONEY MATH ===================================== */
/* @money — adds up price times quantity before discount and tax, and still counts returned lines */
function lineSubtotal(r){ return r.lines.reduce((s,l)=> s + l.price*l.qty, 0); }
/* @money @price — the discount in force, never more than the order's subtotal */
function recordDiscount(r){ return Math.min(r.discount||0, lineSubtotal(r)); }
/* THE TAX RATE IS SAVED ON EACH ORDER when it is made. An order is always worked out with its own rate, never the shop's rate today: a rate that changes in July
   must not change what June's customers were charged, nor what June's report says. */
/* @money @tax @order — writes today's rates on an order and on any line that has none yet; a rate already there stays. `again` is for an order whose tax area was changed */
function stampTax(r, again){ if(!r.promised && !/^(PAID|CLOSED|REFUNDED)$/.test(r.status||"")){ const p=promiseFor(r.ts); if(p) r.promised=p; } if(again){ delete r.taxInc; delete r.taxRate; (r.lines||[]).forEach(l=>{ delete l.taxRate; }); }
  if(r.taxInc==null) r.taxInc=taxIncluded(); if(r.taxRate==null) r.taxRate=orderTaxRate(r); (r.lines||[]).forEach(l=>{ if(l.taxRate==null) l.taxRate=lineTaxRate(l,r); }); return r; }
/* @money @tax — says whether prices already contain the tax, which flips how net and total are worked out: as the order was made, else as the shop is set now */
function taxIncluded(r){ if(r && r.taxInc!=null) return r.taxInc; return !!(FLOW.endpoints.tax && FLOW.endpoints.tax.included); }
/* Tax rate for an order. Default is the shop's own (origin) rate. When FLOW.endpoints.tax.zones is configured
   (destination-based sales tax — e.g. a delivery into another town/jurisdiction), an order tagged with a
   taxZone is taxed at that zone's rate instead. General: delivery, a truck that parks in different towns, a
   caterer billing the event's address. Backward-compatible — no zones ⇒ the flat rate, exactly as before. */
/* @money @tax — the order's tax rate: the one saved on it, else its delivery zone's rate when zones are set up, else the shop's own rate */
function orderTaxRate(r){ if(r && r.taxRate!=null) return r.taxRate; const t=FLOW.endpoints.tax; if(!t) return 0;
  if(r && r.taxZone && Array.isArray(t.zones)){ const z=t.zones.find(z=>z.name===r.taxZone); if(z) return +z.rate||0; }
  return +t.rate||0; }
/* Rate for ONE line. Non-taxable items (taxable:false) and gift cards are 0. When FLOW.endpoints.tax.classes
   is configured (states that tax categories differently — grocery exempt, prepared food/soda taxed), an item's
   taxClass picks that class's rate; otherwise the order's default (zone-aware) rate applies. Lets a single
   basket mix rates line by line. Backward-compatible — no classes ⇒ every taxable line uses the default rate. */
/* @money @tax @catalog — the tax rate for one line: the one saved on it, else zero if non-taxable or a gift card, then the item's tax class, then the order's rate */
function lineTaxRate(l, r){ if(l.taxRate!=null) return l.taxRate; const t=FLOW.endpoints.tax; if(!t) return 0;
  if(l.taxable===false || l.category==="giftcard") return 0;
  const it=(FLOW.catalog||[]).find(i=>i.id===l.catId); if(it&&it.taxable===false && !(r && r.taxRate==null && (r.tenders||[]).length)) return 0;   // one paid before orders kept their rate was charged the tax: it stays as it was
  const cls=(it&&it.taxClass)||l.taxClass;
  if(cls && t.classes && t.classes[cls]!=null) return +t.classes[cls]||0;
  return orderTaxRate(r); }
/* @money @tax — the order's tax, worked line by line with any discount spread evenly, and pulled out of the price when tax is included */
function recordTax(r){                                   // per-LINE rate (class/zone aware); non-taxable & gift cards excluded; discount prorated
  const sub=lineSubtotal(r); if(sub<=0) return 0;
  const discFactor=(sub-recordDiscount(r))/sub;                        // spread any discount evenly across lines
  let tax=0; const inc=taxIncluded(r);
  r.lines.forEach(l=>{ const rate=lineTaxRate(l,r); if(!rate) return; const base=l.price*l.qty*discFactor;
    tax += inc ? base*rate/(1+rate)                                    // VAT-style: tax already inside the price
               : base*rate; });                                        // added on top
  return Math.round(tax*100+1e-6)/100;                                  // half a cent goes up; a computer keeps 0.355 as slightly less
}
/* @money — what the customer owes in all: discounted lines, added tax, tip and charity round-up; line returns do not lower it */
function recordTotal(r){ return +(lineSubtotal(r) - recordDiscount(r) + (taxIncluded(r)?0:recordTax(r)) + (r.tip||0) + (r.roundUp||0)).toFixed(2); }   // included tax is already inside the price; roundUp = optional charity add-on
// age-restricted items (tobacco/alcohol/lottery): an item's ageRestricted (true→21, or a number) drives an ID-check gate at checkout
/* @catalog @validate — the minimum age to buy a line's item, read from the live catalog, or zero when unrestricted */
function lineAge(l){ const it=FLOW.catalog.find(i=>i.id===l.catId); const a=it&&it.ageRestricted; return a===true?21:(+a||0); }
/* @order @validate — the strictest age limit among lines not returned, which drives the ID check at checkout */
function orderAgeReq(r){ return Math.max(0, ...((r.lines||[]).filter(l=>!l.returned).map(lineAge))); }
/* @money — net money taken on an order: all payments less refunds, since refunds are stored as negative tenders */
function recordPaid(r){ return (r.tenders||[]).reduce((s,t)=> s + t.amount, 0); }
/* @money — what is still owed on an order for what the customer kept, less net payments; a refunded order owes nothing */
function recordBalance(r){ return r.status==="REFUNDED" ? 0 : +(recordTotal(r) - returnedValue(r) - recordPaid(r)).toFixed(2); }
/* @employee @order — the first staff member credited on an order's lines, or null; checkout uses it when a tip is added */
function firstPerformer(r){ const l=r.lines.find(x=>x.performer); return l?l.performer:null; }
/* REFUNDS. One rule for both buttons: work out how much should have gone back by now, take off what already has, and send only the
   difference. So a refund after a return, a second press and a retry can never add up to more than was paid. All in whole cents.
   Returning items gives back their price and their own tax; the tip and the charity round-up go back only with the whole order. */
/* @money — dollars as whole cents, the only form refunds are added up in */
function cents(n){ return Math.round((+n||0)*100); }
/* @refund @money @tax — one line's share of the sale after its part of any discount: {net, tax}, the tax being that line's own */
function lineMoney(r, l){ const sub=lineSubtotal(r); if(sub<=0) return {net:0, tax:0};
  const base=l.price*l.qty*(sub-recordDiscount(r))/sub, rate=lineTaxRate(l,r), tax=taxIncluded(r)?base*rate/(1+rate):base*rate;
  return { net:taxIncluded(r)?base-tax:base, tax }; }
/* @refund @report — net and tax over the lines already returned, so a report can take off exactly what a return gave back */
function returnedMoney(r){ return (r.lines||[]).filter(l=>l.returned).reduce((o,l)=>{ const m=lineMoney(r,l); return {net:o.net+m.net, tax:o.tax+m.tax}; }, {net:0, tax:0}); }
/* @refund @money — what the returned lines are worth to the customer, tax in: an order with a return owes that much less */
function returnedValue(r){ const m=returnedMoney(r); return cents(m.net+m.tax+1e-8)/100; }
/* @refund @money — the payments an order still holds, in cents, one entry per card (by its reference) or kind of payment; cards first */
function tendersLeft(r){ const by=new Map();
  (r.tenders||[]).forEach(t=>{ const k=t.type+"|"+(t.ref||""); const g=by.get(k)||{type:t.type, ref:t.ref, left:0}; g.left+=cents(t.amount); by.set(k,g); });
  return [...by.values()].filter(g=>g.left>0).sort((a,b)=>(b.type==="card")-(a.type==="card")); }
/* @refund @card — ask the processor for one card refund; true only when it says the money went back. Anything else is a no, and is never written down */
function refundCard(ref, amt, whose){ const pay=payAdapter(); if(!pay.refund) return false; let ok=false;
  try{ const res=pay.refund(ref, amt); ok=!!res && (res.status==="refunded" || res.status==="approved"); }catch(e){ return false; } if(ok && pay.machine) DB.sendBack=(DB.sendBack||[]).concat({ id:newLineId(), cents:amt, whose, ts:Date.now() }); return ok; }
/* @card @refund @screen — on every screen of this computer until somebody has done it: money the register gave back on a card that no machine knows of yet */
function sendBackCard(app){ (DB.sendBack||[]).forEach(x=>{ const c=document.createElement("div"); c.className="card noprint"; c.style.borderColor="var(--bad)"; const t=document.createElement("b"); t.textContent="Send "+money(x.cents/100)+" back on your card machine now, for "+x.whose+" "; const b=document.createElement("button"); b.textContent="Done, it went back"; b.onclick=()=>{ freshDB(); DB.sendBack=(DB.sendBack||[]).filter(y=>y.id!==x.id); saveDB(DB); logActivity("money", "card machine: "+money(x.cents/100)+" sent back for "+x.whose, null, x.cents/100); render(); }; c.append(t, b); app.appendChild(c); }); }
