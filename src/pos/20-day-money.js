/* @report @drawer @ar — the numbers behind the day: expenses, what came in, house account payments, the drawer and labor (src/pos/20-day-money.js) */
/* EXPENSES — the other half of the money story. Sales, cost-of-goods and labor were already captured; this
   adds the overhead an owner actually pays (supplies, rent, utilities…) so the report goes all the way to NET
   profit instead of stopping at gross margin. Append-only + void (never a hard delete, per the house rule),
   and every entry lands on the activity log like any other money edit. NOTE: entered on the office/report
   station; syncing the expense ledger across stations is a follow-up (the hub syncs orders + customers today). */
const EXPENSE_CATS=["supplies","rent","utilities","equipment","fees","other"];
/* @settings @report — the shop's own expense categories, or the built-in list when it has none */
function expenseCats(){ return (FLOW.expenses&&FLOW.expenses.categories)||EXPENSE_CATS; }
/* @money @report — the day's expenses, leaving out voided ones, which stay on file */
function dayExpenses(day){ return (DB.expenses||[]).filter(e=>!e.void && e.day===day); }
/* @money @report — the day's overhead total, subtracted in the office report to reach net profit */
function dayExpenseTotal(day){ return dayExpenses(day).reduce((s,e)=>s+(+e.amount||0),0); }
/* @office @money @audit — append-only overhead entry for today; refuses a non-positive amount and answers false; also writes the activity log */
function addExpense(amount, category, vendor, note){
  amount=+amount; if(!(amount>0)) return false;
  freshDB(); DB.expenses=DB.expenses||[];
  DB.expenses.push({ id:"E"+Date.now(), ts:Date.now(), day:todayStr(), category:category||"other", vendor:(vendor||"").trim(), note:(note||"").trim(), amount:+amount.toFixed(2), emp:(typeof actingStaff==="function"?actingStaff():"") });
  logActivity("money", "expense · "+(category||"other")+((vendor||"").trim()?" · "+vendor.trim():""), null, amount);
  saveDB(DB); return true;
}
/* @office @money @audit — marks an expense void and logs it, never deletes the row; a second void does nothing */
function voidExpense(id){ freshDB(); const e=(DB.expenses||[]).find(x=>x.id===id); if(e && !e.void){ e.void=true; logActivity("money", "voided expense · "+(e.category||"other"), null, e.amount); saveDB(DB); } }
/* THE DAY'S MONEY — counted by the day it was taken, whichever day the order was made: a cleaner's Monday order is paid on Thursday, and it is
   Thursday's drawer the cash is in. A payment from before payments had a time of their own counts on its order's day, as it always did. */
/* @money @report @ar — every payment and refund of one day, on orders of any day and on house accounts, one store's or all: { by kind, back, accounts } */
function dayMoney(day, store){
  const by={}, [from,to]=dayEnds(day), that=ts=>{ const x=ts||Date.now(); return x>=from && x<to; }; let back=0, accounts=0; const add=(k,n)=>{ by[k]=(by[k]||0)+n; };
  (DB.records||[]).forEach(r=>(r.tenders||[]).forEach(t=>{ if(!that(t.ts||r.ts) || (store && (t.store||r.storeId)!==store)) return; add(t.type, cents(t.amount)); if(t.refund && !t.credit) back-=cents(t.amount); }));
  (DB.customers||[]).forEach(c=>linesOf(c.payments).forEach(p=>{ if(p.void || !that(p.ts) || (store && p.store!==store)) return; add(p.type, cents(p.amount)); accounts+=cents(p.amount); }));
  Object.keys(by).forEach(k=>{ by[k]/=100; }); return { by, back:back/100, accounts:accounts/100 };
}
/* @money @report @tax @ar — one day's sales, one store's or all, by the owner's rule for when a sale counts (saleEvents). Tips, round-ups and gift cards sold always go by the money. Money goes by where it was taken (dayMoney), a sale by the store whose order it is */
function daySales(day, store){
  const [from,to]=dayEnds(day), on=ts=>ts>=from && ts<to, paid=accountPaid(), o={ net:0, tax:0, tip:0, up:0, gift:0, over:0, old:0, disc:0, items:0, orders:0, cost:0, byCat:{}, byItem:{}, byHour:{}, stores:{}, staff:{}, rows:[] };
  const who=n=>o.staff[n]=o.staff[n]||{svc:0,tips:0};
  (DB.records||[]).forEach(r=>{ if(store && r.storeId!==store) return; const ac=paid[r.id];
    if(!on(r.ts) && !(r.sold||[]).some(e=>on(e.ts)) && !(r.tenders||[]).some(t=>on(t.ts||r.ts)) && !(ac||[]).some(x=>on(x.ts))) return;
    const money=moneyIn(r, ac), came=money.filter(e=>on(e.ts)), ev=saleEvents(r, money), now=ev.filter(e=>on(e.ts)); if(!came.length && !now.length) return;
    const was=ev.filter(e=>e.ts<from), f0=was.length?was[was.length-1].f:0, f1=now.length?now[now.length-1].f:f0, first=f1>0 && !was.some(e=>e.f>0), part={net:0,tax:0,tip:0,up:0,gift:0,over:0};
    came.forEach(e=>["tip","up","gift","over"].forEach(k=>{ part[k]+=e.part[k]||0; }));
    now.forEach(e=>{ part.net+=e.net; part.tax+=e.tax; const h=new Date(e.ts).getHours(); o.byHour[h]=(o.byHour[h]||0)+e.net/100; });
    Object.keys(part).forEach(k=>{ o[k]+=part[k]; }); if(part.tip && r.tipTo) who(r.tipTo).tips+=part.tip/100; o.rows.push({ r, part, came });
    if(!now.length) return; const s=o.stores[r.storeId||"—"]=o.stores[r.storeId||"—"]||{net:0,orders:0}; s.net+=part.net/100; if(first){ o.orders++; s.orders++; }
    const sub=lineSubtotal(r), here=(l,ts)=>!l.returned || (l.returnedTs||0)>=ts;
    (r.lines||[]).forEach(l=>{ if(l.category==="giftcard") return; const q=(here(l,to)?f1:0)-(here(l,from)?f0:0), n=first&&here(l,to)?l.qty:0, rev=l.price*l.qty*q; if(!q && !n) return;
      const it=(FLOW.catalog||[]).find(i=>i.id===l.catId), cost=((it&&+it.cost)||0)*l.qty*q, cat=l.category||"other", b=o.byItem[l.name]=o.byItem[l.name]||{qty:0,rev:0,cost:0};
      o.items+=n; o.cost+=cost; o.byCat[cat]=(o.byCat[cat]||0)+rev; b.qty+=n; b.rev+=rev; b.cost+=cost; if(sub>0) o.disc+=recordDiscount(r)*rev/sub; if(l.performer) who(l.performer).svc+=rev; }); });
  (DB.customers||[]).forEach(c=>linesOf(c.payments).forEach(p=>{ if(p.void || !on(p.ts) || (store && p.store!==store)) return; const n=p.of?(p.old||0):cents(p.amount); if(n){ o.old+=n; o.rows.push({ c, p, old:n }); } }));
  ["net","tax","tip","up","gift","over","old"].forEach(k=>{ o[k]/=100; }); return o;
}
/* @clock @report — the first moment of a day and of the next one, in the shop's own time */
function dayEnds(day){ return [new Date(day+"T00:00:00").getTime(), new Date(shiftDay(day,1)+"T00:00:00").getTime()]; }
/* @ar @money — what house-account payments put toward each order, { order id: [payments] }, for one customer or all; a payment taken back is left out */
function accountPaid(one){ const by={}; (one===undefined?(DB.customers||[]):one?[one]:[]).forEach(c=>linesOf(c.payments).forEach(p=>{ if(!p.void) linesOf(p.of).forEach(x=>{ (by[x.id]=by[x.id]||[]).push({ ts:p.ts, store:p.store, type:p.type, cents:x.cents, part:x.part, f:x.f, was:x.before, account:true }); }); })); return by; }
/* @ar @money @tax — shares a payment out over what the customer owes, oldest first: { of: [{order id, cents, part, f}], old: cents on a balance no order explains, such as one brought over from another system } */
function shareOut(c, p){ const paid=accountPaid(c); let left=cents(p.amount);
  const open=(DB.records||[]).filter(r=>(r.tenders||[]).some(t=>t.type==="account") && customerOf(r.customer)===c).map(r=>{ const ch=r.tenders.filter(t=>t.type==="account"); return { r, ts:ch[0].ts||r.ts||0, owed:ch.reduce((s,t)=>s+cents(t.amount),0)-(paid[r.id]||[]).reduce((s,x)=>s+x.cents,0) }; }).filter(x=>x.owed>0).sort((a,b)=>a.ts-b.ts);
  let old=Math.min(left, Math.max(0, cents(c.balance)-open.reduce((s,x)=>s+x.owed,0))); left-=old; const of=[];
  open.forEach(x=>{ const n=Math.min(left, x.owed); if(n<=0) return; left-=n; const e={ ts:p.ts, cents:n }, all=moneyIn(x.r, (paid[x.r.id]||[]).concat(e)), got=all.filter(y=>y.ts===p.ts && !y.t && y.cents===n).pop(); of.push({ id:x.r.id, cents:n, part:got.part, f:got.f, before:got.before }); });
  return { of, old:old+left }; }
/* HOUSE ACCOUNT PAYMENTS are kept on the customer, next to the balance they pay down, so the two travel together to every device and can never disagree. */
/* @ar @settings — the ways a customer can pay their account: what the shop takes, and a check */
function accountPayKinds(){ const t=(FLOW.endpoints.payment.tenders||[]).filter(x=>x==="cash"||x==="card"); return (t.length?t:["cash"]).concat("check"); }
/* @ar @money @card @audit — takes a payment on a house account: lowers the balance and keeps the payment. Answers why not, or null when it is done */
function payAccount(key, amount, type){
  freshDB(); const c=(DB.customers||[]).find(x=>custKey(x)===key), n=cents(amount); if(!c) return "That customer is no longer on file";
  if(n<=0) return "Enter the amount they paid"; if(n>cents(c.balance)) return (c.name||c.phone)+" only owes "+money(c.balance);
  const p={ id:"P"+Date.now()+Math.random().toString(36).slice(2,6), ts:Date.now(), amount:n/100, type, by:actingStaff(), station:(boundStation()||{}).label||"" }, s=homeStore(); if(s) p.store=s;
  if(type==="card"){ if(!machineYes(n/100)) return "Nothing was saved: the card was not approved"; const res=payAdapter().charge(n, p.id); if(!res||res.status!=="approved") return "Card "+((res&&res.message)||"declined"); if(res.ref) p.ref=res.ref; }
  const told=startOf(c, "balance"); if(told) p.s=told.id; Object.assign(p, shareOut(c, p)); c.payments=linesOf(c.payments).concat(p); c.balance=(cents(c.balance)-n)/100; saveDB(DB);
  logActivity("money", type+" payment "+money(p.amount)+" on account · "+(c.name||c.phone), null, p.amount); return null;
}
/* @ar @money @card @audit — takes back a payment entered by mistake: the balance returns, the payment stays on file marked void. Answers why not, or null */
function voidAccountPay(key, id, who){
  freshDB(); const c=(DB.customers||[]).find(x=>custKey(x)===key), p=c&&linesOf(c.payments).find(x=>x.id===id); if(!p||p.void) return "That payment is already taken back";
  if(p.type==="card" && !refundCard(p.ref, cents(p.amount), (c.name||c.phone)+"'s account")) return "The card refund was declined";
  c.payments=linesOf(c.payments).map(x=>x.id===id?{...x, void:Date.now(), voidBy:who?who.name:""}:x); if(counted(startOf(c, "balance"), p)) c.balance=(cents(c.balance)+cents(p.amount))/100; else custLine(c, p.id+":undone", "balance", cents(p.amount)); saveDB(DB);
  logActivity("void", p.type+" payment "+money(p.amount)+" on account taken back · "+(c.name||c.phone), null, p.amount); return null;
}
/* @report @money — the drawer counts saved for one day and store, oldest first */
function drawerCounts(day, store){ return (DB.drawerCounts||[]).filter(d=>d.day===day && (d.store||"")===(store||"")); }
/* @report @money @audit — keeps a drawer count beside what should have been there at that moment; a recount is added, never written over the first */
function saveDrawerCount(day, store, start, taken, counted, why){
  counted=cents(counted)/100; freshDB(); const should=cents(start)+cents(taken), off=cents(counted)-should;
  DB.drawerCounts=(DB.drawerCounts||[]).concat({ id:"D"+Date.now(), ts:Date.now(), day, store:store||"", start:cents(start)/100, expected:should/100, counted, by:actingStaff(), station:(boundStation()||{}).label||"", why:why||undefined }); saveDB(DB);
  logActivity("money", "drawer counted "+money(counted)+", "+overShort(off)+(why?": "+why:""), null, counted);
}
/* @report @money @audit — one more line for a day's drawer: what it started with, or what the card machine says the cards came to. Added, never written over; the last one counts */
function saveDrawerLine(kind, day, store, amt, extra){ freshDB(); DB.drawerLines=(DB.drawerLines||[]).concat({ kind, ts:Date.now(), day, store:store||"", amount:cents(amt)/100, by:actingStaff(), station:(boundStation()||{}).label||"", ...extra }); saveDB(DB); }
/* @report @money — the last line of this kind for a day and store, or null */
function drawerLine(kind, day, store){ return (DB.drawerLines||[]).filter(d=>d.kind===kind && d.day===day && (d.store||"")===(store||"")).slice(-1)[0]||null; }
/* @report @money @render — how far off a count is, in words, from cents */
function overShort(off){ return off===0?"balanced ✓":off>0?"over +"+money(off/100):"short "+money(-off/100); }
// labor cost for a day, from the punch clock × each person's wage (the same basis the day verdict uses)
/* @payroll @timeclock @money — hours worked that day × wage; the wage saved on the punch beats the one in setup */
function dayLaborCost(day){ return dayWork(day).reduce((s,w)=>s+w.cost,0); }

