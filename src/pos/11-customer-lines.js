/* @customer @money @ar @credit — what an order gives or takes from a customer: account, gift card and points, each as a line of its own (src/pos/11-customer-lines.js) */
/* @card @port — picks the card processor named in the flow, falling back to one that only records the sale and charges nothing */
function payAdapter(){ const pr=(FLOW.endpoints.payment&&FLOW.endpoints.payment.provider)||"record"; return PAYMENTS[pr]||PAYMENTS.record; }
/* @card @money — the card payments on an order, leaving out refunds; their count is part of the double-charge key */
function cardTenders(r){ return (r.tenders||[]).filter(t=>t.type==="card" && !t.refund); }
/* IDEMPOTENT CARD CHARGE (Stage E3). A double-tapped Pay button or a retried request must never charge twice.
   The guard asks the APPEND-ONLY tender ledger, never a boolean flag (a flag gets rolled back by a merge and
   double-charges anyway): if a card tender already carries this idempotency key, this is a retry — return the
   existing tender WITHOUT charging again. The key is also forwarded to the processor, so the real seam dedups
   on its side too. The record is the source of truth. */
/* Every payment says when it was taken, and in which store, because the drawer is counted by the day the money came in, not the day of the order. */
/* @customer @ar @credit @refund — whose account, gift card or points paid on this order: the customer who holds that payment's line, whoever the order belongs to now */
function holderOf(r, t){ const gone=new Set((r.tenders||[]).map(x=>x.undo).filter(Boolean)), own=(r.tenders||[]).filter(x=>x.type===t.type && !x.refund && x.id), who=id=>(DB.customers||[]).find(c=>!c.deleted && linesOf(c.moves).some(m=>m.id===id)); return (t.undo && who(t.undo)) || own.filter(x=>!gone.has(x.id)).reverse().map(x=>who(x.id)).find(Boolean) || customerOf(r.customer); }
/* SQUARED WITH ITS ORDER — two counters can put the same thing right in two ways: one voids the order while the other undoes a payment on it, or one moves it to somebody else while the other takes the money.
   Each is right by itself; together they give the customer twice. So after anything is given back, and when two copies of an order have met, what every customer holds from it is set beside what the order itself says, and
   one correcting line for each makes up the difference. Both registers work out the same line under the same name, so it counts once. An order from before customers had lines is left as it is. */
/* @customer @money — points for a dollar as they were when this sale was made: the owner may change them, and a finished sale does not change with them */
function earnRate(m, total){ const loy=FLOW.endpoints.loyalty; return m && m.rate!=null ? m.rate : m && m.n>0 && Math.floor(total)>0 ? +(m.n/Math.floor(total)).toFixed(4) : loy ? (loy.earnPerDollar||1) : 0; }
/* @customer @merge — which customers hold lines of which order, by its number: { "12": [customer, …] } */
function holdersByOrder(){ const by=new Map(); (DB.customers||[]).forEach(c=>{ if(!c.deleted) new Set(linesOf(c.moves).map(m=>String(m.order))).forEach(n=>{ const l=by.get(n); if(l) l.push(c); else by.set(n, [c]); }); }); return by; }
/* @customer @money @ar @credit @merge — makes everybody's account, gift card and points fit this order. True when something had to be put right. The caller saves */
function squareUp(r, near){ if(!r || r.deleted || !Array.isArray(r.lines) || !(r.tenders||[]).length) return false; let any=false; const key=saleKey(r);
  ["account","gift","loyalty"].forEach(type=>{ const own=r.tenders.filter(t=>t.type===type), less=-own.reduce((s,t)=>s+cents(t.amount),0); if(less<=0 || own.some(t=>t.credit) || !own.some(t=>t.amount>0)) return;   // more went back than was paid from it: the second one never happened
    addTender(r, { type, amount:less/100, square:true, id:key+":square:"+type+":"+own.length }); any=true; });
  const owner=customerOf(r.customer), paidBy=new Set(r.tenders.map(t=>t.id)), ours=m=>String(m.id).startsWith(key+":") || paidBy.has(m.id), has=(c, id)=>linesOf(c.moves).some(m=>m.id===id);
  const people=(near||DB.customers||[]).filter(c=>!c.deleted && c!==owner && linesOf(c.moves).some(ours)).sort((a,b)=>custKey(a)<custKey(b)?-1:1); if(owner && !owner.deleted) people.unshift(owner); if(!people.length) return any;
  const holder=id=>people.find(c=>has(c, id))||null, sumOf=l=>l.reduce((s,t)=>s+cents(t.amount),0), of=type=>r.tenders.filter(t=>t.type===type), on=r.status==="PAID"||r.status==="CLOSED", total=recordTotal(r), full=sumOf(r.tenders.filter(t=>!t.refund && !t.square))>=cents(total);   // the owner first: when two hold the same thing it is theirs
  const all=c=>linesOf(c.moves), mine=(c, k)=>all(c).filter(m=>m.k===k && ours(m)), stands=c=>{ const whole=new Set(all(c).filter(m=>m.whole).map(m=>m.whole)); return m=>m.whole || !whole.has(m.of); }, now=(c, k)=>mine(c, k).filter(stands(c)).reduce((n,m)=>n+(+m.n||0), 0), told=(c, k)=>{ const s=startOf(c, k); return mine(c, k).some(m=>!counted(s, m)); };
  /* @customer @money @merge — adds this much to one customer's one correcting line for the order; `gone` is what could not be taken because it was already spent */
  const fit=(c, k, off, gone)=>{ any=true; const id=key+":fit:"+k, was=all(c).find(m=>m.id===id), more=gone || (was && was.let)?{ let:((was && was.let)||0)+(gone||0) }:undefined; custLine(c, id, k, (was?+was.n||0:0)+off, r, more); };
  const cards=r.lines.filter(l=>l.category==="giftcard"), theirs=h=>h && owner && !owner.deleted?owner:h, cardsTo=cards.length?theirs(holder(key+":"+cards[0].id+":card")):null;   // what an order gives is its customer's, also when one counter gave it and another had just moved the order
  /* @customer @money @refund — what each paid from their own, less what they got back. Nobody gets back more than they paid: what is over belongs to the others */
  const shares=type=>{ const m=new Map(people.map(c=>[c, sumOf(of(type).filter(t=>!t.credit && holder(t.id)===c))])); people.forEach(c=>{ people.forEach(d=>{ const x=Math.min(-m.get(c), m.get(d)); if(d!==c && x>0){ m.set(c, m.get(c)+x); m.set(d, m.get(d)-x); } }); }); people.forEach(c=>m.set(c, m.get(c)+sumOf(of(type).filter(t=>t.credit && holder(t.id)===c)))); return m; };
  const debts=shares("account"), gifts=shares("gift");
  if(of("account").every(t=>holder(t.id))) people.forEach(c=>{ if(told(c, "balance")) return; const off=debts.get(c)-now(c, "balance"); if(off) fit(c, "balance", off); });
  if((cards.length || of("gift").length) && of("gift").every(t=>holder(t.id)) && (!full || cards.every(l=>holder(key+":"+l.id+":card")))) people.forEach(c=>{ if(told(c, "gift")) return; const off=(on && c===cardsTo?cards.filter(l=>!l.returned).reduce((s,l)=>s+cents(l.price*l.qty),0):0)-gifts.get(c)-now(c, "gift"); if(off) fit(c, "gift", off); });
  const gave=holder(key+":earn"), earner=theirs(gave), rate=earnRate(gave && all(gave).find(m=>m.id===key+":earn"), total), pts=of("loyalty"), spent=pts.filter(t=>t.amount>0 && !t.square), used=spent.reduce((s,t)=>s+(t.pts||0),0);
  if(!(rate || used) || !spent.every(t=>!t.pts || holder(t.id)) || (full && Math.floor(total)*rate && !earner)) return any;
  /* whose points paid, and how much of that still stands: what undoes one payment comes off that one, the rest off the latest */
  const paid=new Map(); spent.forEach(t=>{ const c=holder(t.id)||owner, p=paid.get(c)||{ amt:0, pts:0, kept:0 }; p.amt+=cents(t.amount); p.pts+=t.pts||0; p.kept+=cents(t.amount); paid.set(c, p); }); let more=0; pts.filter(t=>!spent.includes(t)).forEach(t=>{ const o=t.undo && spent.find(x=>x.id===t.undo), p=o && paid.get(holder(o.id)||owner); if(p) p.kept+=cents(t.amount); else more-=cents(t.amount); });
  [...paid.values()].reverse().forEach(p=>{ const x=Math.min(more, Math.max(0, p.kept)); p.kept-=x; more-=x; });
  people.forEach(c=>{ if(told(c, "points")) return; const p=paid.get(c), want=(on && c===earner?Math.floor(Math.max(0, total-returnedValue(r))+1e-9)*rate:0)-(p && p.amt?Math.round(p.pts*Math.max(0, p.kept)/p.amt):0), diff=want-now(c, "points"), those=mine(c, "points").filter(stands(c)), old=those.some(m=>(m.of || m.whole) && m.let==null), let0=those.reduce((n,m)=>n+(m.let||0),0)+(old?Math.max(0, +(all(c).find(m=>m.id===key+":earn")||{}).n||0):0), off=diff<0?Math.min(0, diff+let0):diff;
    if(off){ const takes=off>0?off:Math.max(off, -Math.max(0, c.points||0)); fit(c, "points", takes, takes-off); } });
  return any; }
/* @money @order — writes one payment (or refund) on an order, with what it was for: the only place that adds one */
function addTender(r, t){ stampTax(r); t.id=t.id||newLineId(); t.ts=Math.max(Date.now(), 1+Math.max(0, ...(r.tenders||[]).map(x=>x.ts||0).filter(x=>Math.abs(x-Date.now())<1000)));   // two in one press still have an order
  const s=homeStore(), who=actingStaff(), c=t.amount<0||t.square?holderOf(r, t):customerOf(r.customer); if(s) t.store=s; if(who) t.by=who; (r.tenders=r.tenders||[]).push(t);
  const e=moneyIn(r, accountPaid(c||null)[r.id]).find(x=>x.t===t); if(e){ t.part=e.part; t.f=e.f; t.before=e.before; }
  if(t.type==="account") custLine(c, t.id, "balance", cents(t.amount), r); if(t.type==="gift") custLine(c, t.id, "gift", -cents(t.amount), r); if(t.type==="loyalty" && t.pts) custLine(c, t.id, "points", -t.pts, r);
  return t; }
/* @customer @money @ar @credit — writes one line on a customer's account ("balance"), gift card money ("gift", both in cents) or "points", and brings the number up to it. The same id again corrects that line instead of adding one. The caller saves */
function custLine(c, id, k, n, r, more){ if(!c) return; const list=c.moves||[], was=list.find(m=>m.id===id), diff=n-(was?+was.n||0:0); if(!diff && !(more && more.let)) return;
  const s=startOf(c, k), gone=was && !counted(s, was);   // a line from before a customer file was brought in is in that number already: what is new comes as a line of its own
  const m={ id:gone?id+":"+n:id, k, n:gone?diff:n, ts:Math.max(Date.now(), was?(was.ts||0)+1:0), ...(was&&was.rate!=null?{ rate:was.rate }:{}), ...more }; if(s) m.s=s.id; if(r) m.order=r.number; const who=actingStaff(); if(who) m.by=who;
  if(gone && list.some(x=>x.id===m.id)) return; const had=movesOf(c, k); c.moves=was && !gone?list.map(x=>x===was?m:x):list.concat(m); const now=heldOf(c, k)+movesOf(c, k)-had; c[k]=k==="points"?now:now/100; }
/* @customer @import @money — a number told to us, not earned here: it replaces what the lines before it came to, on every computer. The caller saves */
function custStart(c, k, x){ const last=Math.max(0, ...linesOf(c.moves).concat(linesOf(c.payments)).map(m=>m.ts||0)); c[k]=x; if(x || last) c.moves=(c.moves||[]).concat({ id:newLineId(), k, n:heldOf(c, k), start:true, ts:Math.max(Date.now(), last+1) }); }
/* @order @identity — the name an order's own lines on a customer start with: its moment and its id, so the same sale settled on two registers gives its points once */
function saleKey(r){ return Number(r.ts||0).toString(36)+":"+r.id; }
/* WHAT A PAYMENT WAS FOR — tips always count when the money comes in, and on the cash basis sales and tax do too. So every payment keeps how much of it was for what (part, in cents) and how much of
   the order was paid for once it was in (f, 0 to 1). Written down at that moment, so changing a price or a tax rate later never changes a day that is over.
   Several payments always add up to the order exactly: each one takes what the order comes to so far, less what the earlier ones took.
   What came in beyond the order is nobody's sale (over): it has to go back. Each payment also keeps what was in before it (before): when another register had taken money it did not know of, it is worked out again.
   Charged to a house account is not money in; it counts when the account is paid. */
/* @money @tax @report — what an order is made of, in whole cents: sales, tax, tip, charity round-up and gift cards sold; `whole` puts returned lines back in */
function saleParts(r, whole){ const back=whole?{net:0,tax:0}:returnedMoney(r), all=cents(recordTotal(r))-(whole?0:cents(returnedValue(r)));
  const p={ tax:cents(recordTax(r)-back.tax), tip:cents(r.tip), up:cents(r.roundUp), gift:cents((r.lines||[]).filter(l=>l.category==="giftcard" && (whole||!l.returned)).reduce((s,l)=>s+lineMoney(r,l).net,0)) };
  p.net=all-p.tax-p.tip-p.up-p.gift; return { all, p }; }
/* @money @report @ar — every time money came in or went back on an order, oldest first, each with its part and f; `paid` is what house-account payments put toward it. One saved before payments kept these is worked out here */
function moneyIn(r, paid){ const ev=(r.tenders||[]).filter(t=>t.type!=="account").map(t=>({ t, ts:t.ts||r.ts||0, store:t.store||r.storeId, type:t.type, cents:cents(t.amount), refund:t.refund, part:t.part, f:t.f, was:t.before }))
    .concat((paid||[]).map(x=>Object.assign({}, x))).sort((a,b)=>a.ts-b.ts), had={net:0,tax:0,tip:0,up:0,gift:0,over:0}; let sum=0;
  ev.forEach((e,i)=>{ e.before=sum; sum+=e.cents;
    if(!e.part || (e.was!=null && e.was!==e.before)){ const { all, p }=saleParts(r, ev.slice(i+1).some(x=>x.refund)), share=all>0?Math.min(1, sum/all):(sum>0?1:0), now={}; let rest=sum;
      ["tax","tip","up","gift"].forEach(k=>{ now[k]=sum>0&&all>0?Math.round(p[k]*share):0; rest-=now[k]; }); now.over=Math.max(0, sum-Math.max(0, all)); now.net=rest-now.over;
      e.part={}; Object.keys(had).forEach(k=>{ if(k!=="over" || now[k]!==had[k]) e.part[k]=now[k]-had[k]; }); e.f=Math.max(0, +share.toFixed(6)); }
    Object.keys(had).forEach(k=>{ had[k]+=e.part[k]||0; }); });
  return ev; }
/* @money @order — call after a payment: an order with nothing left to pay is paid, and one already delivered is finished */
function settleOrder(r){ keepSale(r); if(r.status==="READY" && recordBalance(r)<=0.0001){ r.status="PAID"; onPaid(r); if(r.deliveredAt) r.status="CLOSED"; if((r.tenders||[]).some(t=>t.refund || t.undo)) squareUp(r); } noteSale(r); }
/* WHEN A SALE COUNTS — the owner's choice (Office, Business settings). As it comes: on the day the order is picked up or delivered, paid or not, house accounts too.
   Cash basis: on the day the money comes in, for shops whose state lets them file that way. A computer may be off the internet when the owner changes this, so an order never
   depends on it: it keeps both stories, what each payment was for (moneyIn) and when it was handed over (r.sold), and the report picks. */
/* @money @report @pickup @delivery — the customer has the goods: closed, delivered, or paid for with nothing to make, which is handed across the counter there and then */
function handedOver(r){ return r.status==="CLOSED" || !!r.deliveredAt || (r.status==="PAID" && (r.lines||[]).every(l=>!(l.path||[]).length)); }
/* @money @report @tax — writes down a sale when it is handed over, and what a return or refund takes off it afterwards; safe to call at any time. The caller saves */
function noteSale(r){ const was=r.sold||[]; if(!was.length && (!handedOver(r) || r.status==="REFUNDED")) return;
  stampTax(r); const none=r.status==="REFUNDED" || !handedOver(r), p=none?{net:0,tax:0}:saleParts(r).p, f=none?0:1, net=p.net-was.reduce((s,x)=>s+x.net,0), tax=p.tax-was.reduce((s,x)=>s+x.tax,0);
  if(!was.length || net || tax || f!==was[was.length-1].f) r.sold=was.concat({ ts:Date.now(), net, tax, f }); }
/* @money @report @merge @refund — the sale as it was written down, or null; when two counters each took back something else from one order, only one of the two is written down, and the other is added here at its own time */
function soldNow(r){ const s=Array.isArray(r.sold)?linesOf(r.sold):null; if(!s || !s.length) return s||null; const all=r.status==="REFUNDED" || !handedOver(r), back=(r.lines||[]).filter(l=>l && l.returned); if(!all && !back.length) return s;
  const p=all?{net:0,tax:0}:saleParts(r).p, sum=k=>s.reduce((n,x)=>n+x[k],0), net=p.net-sum("net"), tax=p.tax-sum("tax"); if(!net && !tax) return s;
  const last=s[s.length-1], ts=Math.max(last.ts, ...back.map(l=>l.returnedTs||0), ...(r.tenders||[]).filter(t=>t.refund).map(t=>t.ts||0)); return s.concat({ ts, net, tax, f:all?0:1 }); }
/* @money @report — call before changing an order: one handed over before orders kept this gets its past written down first, so the change lands on its own day */
function keepSale(r){ if(r.sold){ const s=soldNow(r); if(s && s!==r.sold) r.sold=s; } else if(r.status!=="INPROGRESS"){ const s=soldBefore(r); if(s.length) r.sold=s; } }
/* @money @report — the sale of an order that never wrote one down, worked out from its payments: sold when the last one was made, less what went back later. Also for one closed by a computer running an older copy, so no sale is ever lost. A refunded one with its own tax rate and no sale written on it was never handed over */
function soldBefore(r){ if(r.status==="REFUNDED" && r.taxRate!=null) return []; const back=(r.tenders||[]).filter(t=>t.refund), paid=(r.tenders||[]).filter(t=>!t.refund), all=r.status==="REFUNDED"; if(!handedOver(r) && !(all && paid.length)) return [];
  const w=saleParts(r, true).p, p=all?{net:0,tax:0}:saleParts(r).p, ts=Math.max(0, ...paid.map(t=>t.ts||0))||r.ts||0, one={ ts, net:w.net, tax:w.tax, f:1 };
  return all||w.net!==p.net||w.tax!==p.tax ? [one, { ts:Math.max(ts, ...back.map(t=>t.ts||0)), net:p.net-w.net, tax:p.tax-w.tax, f:all?0:1 }] : [one]; }
/* @money @report @settings — which rule was in force at a moment: "cash", or "completed" for picked up or handed over. A change starts with the day it is made, so days that are over keep theirs */
function saleRule(ts){ const log=((DB&&DB.settings)||{}).saleRules||[]; return log.reduce((b,x)=>x.from<=ts?x.rule:b, (FLOW.report&&FLOW.report.sales)==="cash"?"cash":"completed"); }
/* @money @report @settings — the owner's choice from today on, kept beside the earlier ones; returns the list to save */
function saleRulesWith(rule){ const from=dayEnds(todayStr())[0]; return (((DB&&DB.settings)||{}).saleRules||[]).filter(x=>x.from<from).concat({ from, rule }); }
/* @money @report @tax — when an order's sales and tax count, in cents: [{ts, net, tax, f}]. An order counts once: whichever rule counts it first keeps it to the end, so changing the rule can neither count a sale twice nor lose one */
function saleEvents(r, money){ const at={ cash:{net:0,tax:0,f:0}, completed:{net:0,tax:0,f:0} }, out=[]; let by=null, had={net:0,tax:0,f:0};
  money.map(e=>({ ts:e.ts, k:"cash", net:e.part.net||0, tax:e.part.tax||0, f:e.f })).concat((soldNow(r)||soldBefore(r)).map(e=>({ ts:e.ts, k:"completed", net:e.net, tax:e.tax, f:e.f }))).sort((a,b)=>a.ts-b.ts).forEach(x=>{
    const a=at[x.k]; a.net+=x.net; a.tax+=x.tax; a.f=x.f; if(!money.length && !a.net && !a.tax) at.cash=a;   // nothing to pay: no money will ever come in for it
    const rule=by||saleRule(x.ts), n=at[rule]; if(n.net===had.net && n.tax===had.tax && n.f===had.f) return;
    by=rule; out.push({ ts:x.ts, net:n.net-had.net, tax:n.tax-had.tax, f:n.f }); had={ net:n.net, tax:n.tax, f:n.f }; });
  return out; }
/* MONEY THAT DOES NOT FIT ITS ORDER — two registers can take the same payment, or give the same refund, before they have heard of each other. Both stay on the books; what must not happen is that nobody is told. */
/* @money @refund @validate @audit — what is wrong with an order's money, or null: { cents, title, words }. Not once somebody has said that very amount is dealt with */
function moneyOff(r){ if(!r || r.deleted || !Array.isArray(r.lines) || !r.lines.every(l=>l && typeof l==="object")) return null; const held=cents(recordPaid(r)), bal=cents(recordBalance(r)), pays=(r.tenders||[]).filter(t=>!t.refund && t.amount>0); let o=null;
  const over=r.status==="REFUNDED"?Math.max(0, held):Math.max(0, -bal);
  if(held<0) o={ cents:held, title:(r.tenders||[]).filter(t=>t.refund).length>1?"Refunded twice":"Refunded too much", words:money(-held/100)+" more went back than came in" };
  else if(over>1) o={ cents:over, over:true, title:pays.length>1 && pays.some(t=>Math.abs(cents(t.amount)-over)<=1)?"Paid twice":"Paid too much", words:money(over/100)+" more was taken than the order comes to" };
  else if(r.status==="READY" && bal>1 && (r.tenders||[]).filter(t=>t.over).length>1) o={ cents:-bal, title:"Given back twice", words:money(bal/100)+" more went back than was paid too much" };
  else if((r.status==="PAID"||r.status==="CLOSED") && bal>1) o={ cents:-bal, title:"Marked paid, but money is missing", words:money(bal/100)+" of it is not on the books" };
  return o && r.moneySeen!==o.cents ? o : null; }
/* @money @refund @permission — what a button about money going back does: a manager's PIN where the shop asks for one, else a yes, and never on a second tap */
function askBack(label, number, go){ return ()=>{ if(tillTapped()) return; if(needsApproval("refund")) withApproval("refund", label+" on #"+number, who=>go(who)); else if(confirm(label+" on #"+number+"?")){ go(null); render(); } }; }
