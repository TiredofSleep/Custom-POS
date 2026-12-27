/* @settings @tax @builder — tips, discounts, coupons, taxes and when a sale counts (src/builder/07-money-settings.js) */
/* ---- business + payments controls ---- */
/* @settings @money — shortcut to the build's payment settings, the object the tender, tip, split and deposit switches all change */
function pay(){ return cfg.endpoints.payment; }
/* @settings @money — whether the shop takes this way of paying, used to light the wizard's buttons */
function hasTender(t){ return (pay().tenders||[]).includes(t); }
/* @settings @money — turns a way of paying on or off for the shop; the screens never offer it for cash, which is always taken */
function toggleTender(t){ const a=pay().tenders||(pay().tenders=[]); const i=a.indexOf(t); if(i<0)a.push(t); else a.splice(i,1); render(); }
/* @settings @money — turns tip prompts on with starter presets, or off, which discards any presets the template had */
function toggleTip(){ if(pay().tip) delete pay().tip; else pay().tip={presets:[15,18,20]}; render(); }
/* @settings @payroll — turns on sharing tips by hours worked in the finished file */
function toggleTipPool(){ if(pay().tipPool) delete pay().tipPool; else pay().tipPool=true; render(); }
/* @settings @money — turns on round-up-for-charity with a placeholder cause the owner should rename later */
function toggleRoundUp(){ if(pay().roundUp) delete pay().roundUp; else pay().roundUp={cause:"a local cause"}; render(); }
/* @settings @customer — turns loyalty points on with starter earning and reward values, or removes the whole program */
function toggleLoyalty(){ if(cfg.endpoints.loyalty) delete cfg.endpoints.loyalty; else cfg.endpoints.loyalty={earnPerDollar:1,redeemPoints:100,redeemValue:5}; render(); }
/* @settings @money — sets the up-front deposit share and marks the deposit payment point; zero or blank removes the deposit */
function setDeposit(v){ v=Number(v)||0; if(v>0){ pay().deposit={pct:v}; if(!(pay().points||[]).includes("deposit-balance")) pay().points=["deposit-balance"]; } else { delete pay().deposit; } }
/* @settings @order — picks how orders age on screen: no timer, minutes since started, or a promised-by time, each with preset limits */
function setTimer(mode){ if(mode==="off"){ delete cfg.timer; } else if(mode==="aging"){ cfg.timer={mode:"aging",warnSec:300,badSec:600,label:"prep"}; } else { cfg.timer={mode:"due",promiseSec:172800,warnSec:86400,label:"promise"}; } render(); }
/* @settings @order — sets the most orders the queue should hold, keeping any minutes-per-order value; zero or blank means no limit */
function setCapacity(v){ v=Number(v)||0; if(v>0) cfg.capacity={perOrderMins:(cfg.capacity&&cfg.capacity.perOrderMins)||4, max:v}; else delete cfg.capacity; }
/* @settings @money — turns register discounts on or off; turning them off also throws away the shop's coupon codes */
function toggleDiscounts(){ if(cfg.endpoints.discounts) delete cfg.endpoints.discounts; else cfg.endpoints.discounts=true; render(); }
/* @settings @sms — asks for the ready text to go out by itself; it only does once the shop has a server with Twilio set up */
function toggleAutoText(){ const n=cfg.endpoints.notify; if(!n) return; if(n.auto) delete n.auto; else n.auto=true; render(); }
/* @settings @sms — turns on the order-ready text with a starter message; the finished file still needs a sender set up */
function toggleNotify(){ if(cfg.endpoints.notify) delete cfg.endpoints.notify; else cfg.endpoints.notify={template:"Hi {name}, your order #{number} at {biz} is ready."}; render(); }
/* @settings @split @money — turns splitting a check on or off in the finished file */
function toggleSplit(){ if(pay().split) delete pay().split; else pay().split=true; render(); }
/* @settings @scan — turns on barcode ringing, which matches the barcode typed on each item */
function toggleScan(){ if(cfg.endpoints.scan) delete cfg.endpoints.scan; else cfg.endpoints.scan=true; render(); }
/* @settings @quote — turns quotes and estimates on or off in the finished file */
function toggleQuotes(){ if(cfg.endpoints.quotes) delete cfg.endpoints.quotes; else cfg.endpoints.quotes=true; render(); }
/* @settings @order — turns on course pacing and supplies starter course names; the names stay behind if it is turned off */
function toggleCoursing(){ if(cfg.endpoints.coursing) delete cfg.endpoints.coursing; else { cfg.endpoints.coursing=true; if(!cfg.courses) cfg.courses=["Appetizers","Entrées","Desserts"]; } render(); }
/* @settings @money — the shop's named coupons, or an empty list when discounts are only the plain on switch */
function couponList(){ return Array.isArray(cfg.endpoints.discounts)?cfg.endpoints.discounts:[]; }
/* @settings @money — adds a sample coupon; the first named code replaces the register's quick discount buttons */
function addCoupon(){ const list=couponList(); list.push({code:"SAVE10", pct:10}); cfg.endpoints.discounts=list; render(); }
/* @settings @money — removes a coupon; removing the last one leaves discounts on with the quick buttons */
function removeCoupon(i){ const list=couponList(); list.splice(i,1); cfg.endpoints.discounts=list.length?list:true; render(); }
/* @tax @settings @validate — a tax rate once it is typed, or null when it is over 25 percent, which is a slip of the finger: said, and the box shows the rate that still stands */
function taxPct(box, was){ const v=Number(box.value)||0; if(v<=25) return v; alert('A sales tax rate over 25 percent is not taken. For 8.25% type 8.25'); box.value=+((was||0)*100).toFixed(3); return null; }
/* @tax @settings — sets the shop's sales tax from a typed percent, keeping areas, classes and included; blank or zero drops the whole tax setup with them */
function setTax(v){ if(v===null) return; v=Number(v)||0; const prev=cfg.endpoints.tax||{}; if(v>0){ cfg.endpoints.tax={rate:v/100}; if(prev.included) cfg.endpoints.tax.included=true; if(Array.isArray(prev.zones)&&prev.zones.length) cfg.endpoints.tax.zones=prev.zones; if(prev.classes&&Object.keys(prev.classes).length) cfg.endpoints.tax.classes=prev.classes; } else delete cfg.endpoints.tax; }
/* @tax @settings — names of the shop's tax classes, which decide whether an item's editor offers a class choice */
function taxClassNames(){ const t=cfg.endpoints.tax; return (t&&t.classes)?Object.keys(t.classes):[]; }
/* @tax @render @settings — editor for charging different rates by kind of item; a class with a blank name is dropped, and items without a class use the shop rate */
function taxClassesEditor(){   // per-category tax rates (grocery 0%, prepared food 8%, …)
  if(!cfg.endpoints.tax) return null;
  const cls=cfg.endpoints.tax.classes||{}; const entries=Object.keys(cls).map(k=>[k, cls[k]]);
  const rebuild=(es)=>{ const o={}; es.forEach(([k,v])=>{ const kk=(k||'').trim(); if(kk) o[kk]=(+v||0); }); if(Object.keys(o).length) cfg.endpoints.tax.classes=o; else delete cfg.endpoints.tax.classes; render(); };
  const rows=entries.map((pair,i)=>h('div',{class:'row2'},[
    h('input',{class:'nm', value:pair[0], placeholder:'class name (e.g. grocery)', onchange:e=>{ entries[i][0]=e.target.value; rebuild(entries); }}),
    h('span',{class:'muted'},['%']), h('input',{class:'sm',type:'number',step:'0.01', value:+((+pair[1]||0)*100).toFixed(2), onchange:e=>{ const v=taxPct(e.target, +pair[1]); if(v!==null) entries[i][1]=v/100; rebuild(entries); }}),
    h('button',{class:'danger', onclick:()=>{ entries.splice(i,1); rebuild(entries); }},['×']) ]));
  return h('div',{class:'fld', style:'flex-direction:column;align-items:stretch'},[
    h('div',{},[ h('span',{class:'flab'},['Tax classes']), h('span',{class:'hint'},['charge different rates for different kinds of item (e.g. grocery 0%, prepared food 8%) — then set each item’s class in its editor; items with no class use the rate above']) ]),
    ...rows, h('button',{onclick:()=>{ cfg.endpoints.tax.classes=cfg.endpoints.tax.classes||{}; let n=1; while(cfg.endpoints.tax.classes['class'+n]!=null) n++; cfg.endpoints.tax.classes['class'+n]=cfg.endpoints.tax.rate||0; render(); }},['+ Add a tax class']) ]);
}
/* @tax @delivery — adds a delivery area starting at the shop's own rate; does nothing until a sales tax is set */
function addTaxZone(){ if(!cfg.endpoints.tax) return; cfg.endpoints.tax.zones=cfg.endpoints.tax.zones||[]; cfg.endpoints.tax.zones.push({name:"Delivery area", rate:cfg.endpoints.tax.rate||0}); render(); }
/* @tax @delivery — removes a delivery area and drops the empty list, so deliveries fall back to the shop's own rate */
function removeTaxZone(i){ if(!(cfg.endpoints.tax&&cfg.endpoints.tax.zones)) return; cfg.endpoints.tax.zones.splice(i,1); if(!cfg.endpoints.tax.zones.length) delete cfg.endpoints.tax.zones; render(); }
/* @tax @delivery @render — editor for destination sales tax, one name and rate per town; shown when there is a delivery route or areas already exist */
function taxZonesEditor(){   // destination sales tax for delivery: name + rate per area
  if(!cfg.endpoints.tax) return null;
  const zones=cfg.endpoints.tax.zones||[];
  const rows=zones.map((z,i)=>h('div',{class:'row2'},[
    h('input',{class:'nm', value:z.name, placeholder:'Town / area', oninput:e=>z.name=e.target.value}),
    h('span',{class:'muted'},['%']), h('input',{class:'sm',type:'number',step:'0.01', value:+( (z.rate||0)*100).toFixed(2), onchange:e=>{ const v=taxPct(e.target, z.rate); if(v!==null) z.rate=v/100; }}),
    h('button',{class:'danger', onclick:()=>removeTaxZone(i)},['×']) ]));
  return h('div',{class:'fld', style:'flex-direction:column;align-items:stretch'},[
    h('div',{},[ h('span',{class:'flab'},['Delivery tax areas']), h('span',{class:'hint'},['deliveries are taxed at the destination\'s rate — add each town you deliver to (the shop\'s own rate above is the default)']) ]),
    ...rows, h('button',{onclick:addTaxZone},['+ Add a delivery area']) ]);
}
/* @tax @report @settings — switches when a sale and its tax count: when the order is picked up or handed over, as it comes, or when it is paid (cash basis) */
function toggleSaleRule(){ if(cfg.report&&cfg.report.sales==='cash') delete cfg.report; else cfg.report={sales:'cash'}; render(); }
/* @tax @report @render — the choice of when a sale counts, with the warning that a state may have to allow the cash basis first */
function saleRuleRow(){ const cash=!!(cfg.report&&cfg.report.sales==='cash'); return h('div',{class:'fld'},[ h('span',{class:'flab'},['A sale and its tax count']), h('button',{class:cash?'on':'', onclick:()=>toggleSaleRule()},[cash?'✓ when it is paid (cash basis)':'when it is picked up or handed over']),
  h('span',{class:'hint'},[cash?'Your state may require its permission before you file sales tax this way. Ask your accountant or the state first.':'Press to change it to when it is paid (cash basis).']) ]); }
/* @tax @settings — switches between tax inside the shelf price and tax added on top; does nothing until a sales tax is set */
function toggleTaxIncluded(){ if(!cfg.endpoints.tax) return; if(cfg.endpoints.tax.included) delete cfg.endpoints.tax.included; else cfg.endpoints.tax.included=true; render(); }
