/* @refund @money — giving money back: the whole order or a line, on the payments it came in on (src/pos/10-refunds.js) */
/* @money @refund — the payments money goes back to: the last one when it covers the amount, else each its share */
function backGroups(r, amount, last){ const all=tendersLeft(r), one=last?all.filter(g=>g.left>=amount && g.type===last.type && (g.ref||"")===(last.ref||"")):[]; return one.length?one:all; }
/* @money @refund — how it goes back, in the clerk's words */
function backWords(groups){ const w={ cash:"in cash", card:"to the card", account:"to their account", gift:"to their gift card", loyalty:"as points" }; return [...new Set(groups.map(g=>w[g.type]||"by "+g.type))].join(" and "); }
/* @refund @money @card — send cents back across the payments they came from, in proportion, never more than each still holds. Cards go
   first; the first card that is declined stops everything after it, so the shop never hands over cash for a refund that half failed. `last`: from this payment alone, when it still holds enough.
   What goes back to an account, a gift card or points moves no money, so it is one and the same line when two computers do it at the same moment. Cash and cards really go back twice, and both stay on the books */
function giveBack(r, amount, last, what, lines){
  const groups=backGroups(r, amount, last), total=groups.reduce((s,g)=>s+g.left,0), given={ of:{} }; amount=Math.min(amount, total);
  if(amount<=0) return { ok:true, given, cents:0 };
  groups.forEach(g=>{ const exact=amount*g.left/total; g.part=Math.floor(exact+1e-9); g.over=exact-g.part; });
  let spare=amount-groups.reduce((s,g)=>s+g.part,0); [...groups].sort((a,b)=>b.over-a.over).forEach(g=>{ if(spare>0 && g.part<g.left){ g.part++; spare--; } });
  let sent=0;
  for(const g of groups){ if(!g.part) continue;
    if(g.type==="card" && !refundCard(g.ref, g.part, "order #"+r.number)) return { ok:false, given, cents:sent };
    const put=(n, id)=>{ if(n) addTender(r, { type:g.type, amount:-n/100, refund:true, ref:g.ref, over:what==="over"||undefined, id }); }, own=/^(account|gift|loyalty)$/.test(g.type), key=saleKey(r)+":back:", once=id=>{ let k=id, i=1; while((r.tenders||[]).some(t=>t.id===k)) k=id+":"+(++i); return k; };
    if(!own) put(g.part); else if(!lines) put(g.part, key+what+":"+g.type+":"+g.left);
    else { let rest=g.part; lines.forEach(l=>{ const n=Math.min(rest, Math.round(g.part*lineBack(r, l)/amount)); rest-=n; put(n, once(key+l.id+":"+g.type)); const o=given.of[l.id]=given.of[l.id]||{}; o[g.type]=(o[g.type]||0)+n; }); put(rest, once(key+"rest:"+g.type)); }   // a line of its own for each item, so an item taken back at two counters comes off once
    given[g.type]=(given[g.type]||0)+g.part; sent+=g.part; }
  return { ok:true, given, cents:sent };
}
/* @refund @money — what one item on an order is worth coming back, in cents, whatever else came back */
function lineBack(r, l){ return cents(returnedValue({ ...r, lines:r.lines.map(x=>({ ...x, returned:x.id===l.id })) })); }
/* @refund @customer @ar @credit — undo what the sale did to its customer: money charged to a house account or taken from a gift card goes
   back there (addTender), points earned are taken off and points spent returned, a refunded gift card loses its value. An account already paid off
   goes into credit: the customer paid that money */
function unsettle(r, given, lines, whole, what, was){
  const c=customerOf(r.customer); if(!c) return;
  const undone=new Set((r.tenders||[]).map(t=>t.undo).filter(Boolean)), pays=(r.tenders||[]).filter(t=>!t.refund && !undone.has(t.id)), sum=(list)=>list.reduce((s,t)=>s+cents(t.amount),0), key=saleKey(r), loy=FLOW.endpoints.loyalty;   // the account and the gift card were seen to by addTender
  const settled=(was==="PAID" || was==="CLOSED") && sum(pays)>=cents(recordTotal(r));                                        // never fully paid: onPaid never ran, so it gave nothing to take back
  if(settled) lines.filter(l=>l.category==="giftcard").forEach(l=>custLine(c, key+":"+l.id+":back", "gift", -cents(l.price*l.qty), r));
  const loyalty=(r.tenders||[]).filter(t=>t.type==="loyalty"), used=loyalty.reduce((s,t)=>s+(t.pts||0),0)||r.redeemPts||0; if(!loy && !used) return;
  const total=recordTotal(r), rate=settled?earnRate(linesOf(c.moves).find(m=>m.id===key+":earn"), total):0, left=v=>Math.floor(Math.max(0, total-v)+1e-9), paidIn=sum(loyalty.filter(t=>!t.refund)), backOut=-sum(loyalty.filter(t=>t.refund)), spent=x=>paidIn?Math.round(used*x/paidIn):0, s=startOf(c, "points");
  const put=(id, n, more)=>{ const old=linesOf(c.moves).filter(m=>m.k==="points" && counted(s, m) && (m.id===id || (more.whole && m.of===key))), had=old.reduce((x,m)=>x+m.n,0), takes=Math.max(-Math.max(0, c.points||0), n); custLine(c, id, "points", had+takes, r, { ...more, let:old.reduce((x,m)=>x+(m.let||0),0)+takes-n }); };   // points they no longer have are let go, and how many is written down   // what this return alone changes: another counter may be taking back something else at the same moment
  const worth=off=>returnedValue({ ...r, lines:r.lines.map(l=>off.includes(l)?{ ...l, returned:false }:l) }), g0=given.loyalty||0;
  if(whole || !lines.length){ put(key+":undo:"+what, spent(backOut)-spent(backOut-g0)-(whole?left(worth(lines)):0)*rate, whole?{ whole:key }:{ of:key }); return; }
  let got=0; lines.forEach((l,i)=>{ const g=i===lines.length-1?g0-got:((given.of||{})[l.id]||{}).loyalty||0, was=backOut-g0+got; got+=g; put(key+":undo:"+l.id, spent(was+g)-spent(was)-(left(worth(lines.slice(i)))-left(worth(lines.slice(i+1))))*rate, { of:key }); });
}
/* @refund @validate — why these lines cannot come back, in words, or null: a gift card that has been spent from is money already used */
function refundBlocked(r, lines){
  const value=lines.filter(l=>l.category==="giftcard").reduce((s,l)=>s+cents(l.price*l.qty),0); if(!value) return null;
  const c=customerOf(r.customer), key=saleKey(r); if(r.status!=="PAID" && r.status!=="CLOSED" && !linesOf((c||{}).moves).some(m=>m.k==="gift" && m.n>0 && lines.some(l=>m.id===key+":"+l.id+":card"))) return null;   // not paid, so the card never got its money
  return c && cents(c.gift)<value ? "The gift card on #"+r.number+" has already been spent from, so it can't be refunded" : null;
}
/* @refund @money @ar — give back everything the order still holds and mark it REFUNDED; false (and still PAID, to try again) when a card
   refund is declined, a gift card on it is used, or there is nothing left. The caller saves */
function refundRecord(r){
  if(!r || r.status==="REFUNDED") return false;
  const lines=(r.lines||[]).filter(l=>!l.returned), blocked=refundBlocked(r, lines); if(blocked){ flash(blocked); return false; }
  keepSale(r); const was=r.status, res=giveBack(r, Math.max(0, cents(recordPaid(r))), null, "all", lines); if(res.ok) r.status="REFUNDED"; noteSale(r);
  unsettle(r, res.given, res.ok?lines:[], res.ok, "all", was); squareUp(r);
  if(res.cents) r.refundedAt=nowHM();
  logActivity("refund", (res.ok?(r.voided?"void, given back ":"full refund "):"CARD REFUND DECLINED, only ")+money(res.cents/100)+" on #"+r.number+" — "+lines.length+" item(s)", r.number, res.cents/100);
  if(!res.ok) flash("The card refund on #"+r.number+" was declined. "+money(res.cents/100)+" went back; "+money(recordPaid(r))+" did not. Try again.");
  return res.ok;
}
/* @refund @money @ar — give back the chosen lines' price and tax and mark them returned, then save. The last line to come back gives back
   everything left, tip included. A line already returned is skipped, and a declined card refund leaves the lines not returned */
function returnLines(r, lineIds){
  if(!r || r.status==="REFUNDED") return false;
  const lines=(r.lines||[]).filter(l=>lineIds.includes(l.id) && !l.returned); if(!lines.length) return false;
  if(r.lines.every(l=>l.returned||lines.includes(l))){ const all=refundRecord(r); if(all) lines.forEach(l=>{ l.returned=true; l.returnedTs=Date.now(); }); saveDB(DB); render(); return all; }
  const blocked=refundBlocked(r, lines); if(blocked){ flash(blocked); return false; }
  keepSale(r); lines.forEach(l=>{ l.returned=true; l.returnedTs=Date.now(); });
  const what=lines.map(l=>l.id).sort().join("+"), res=giveBack(r, Math.max(0, cents(recordPaid(r))-cents(recordTotal(r)-returnedValue(r))), null, what, lines);   // whatever is held beyond the value of what they keep
  if(!res.ok) lines.forEach(l=>{ delete l.returned; delete l.returnedTs; });
  noteSale(r);
  unsettle(r, res.given, res.ok?lines:[], false, what, r.status); squareUp(r);
  if(res.cents) r.refundedAt=nowHM();
  logActivity("refund", (res.ok?"line refund ":"CARD REFUND DECLINED, only ")+money(res.cents/100)+" on #"+r.number+" — "+lines.map(l=>l.name).join(", "), r.number, res.cents/100);
  if(!res.ok) flash("The card refund on #"+r.number+" was declined. "+money(res.cents/100)+" went back. The items are not marked returned; try again.");
  saveDB(DB); render(); return res.ok;
}

/* Processor-agnostic PAYMENTS interface (matches docs/PAYMENTS-MODULE.md). By default — with no processor
   connected — the "record" adapter simply RECORDS a card sale on the order (so the books and the drawer are
   right); it does not contact any processor and does not invent an approval or a card number. No adapter that
   charges a card exists yet; one would be named here and chosen by endpoints.payment.provider. The browser would only ever see a token + last4 + brand, never a card number. */
const PAYMENTS = {
  record: {
    label:"Record only (no processor connected)", machine:true,   // the card goes through the shop's own card machine, so a person has to say what it answered
    charge(amountCents, idemKey){ return { status:"approved", recorded:true, ref:"" }; },   // idemKey forwarded to a real processor; nothing is charged here
    refund(ref, amountCents){ return { status:"refunded", recorded:true, ref:"" }; }  // records the reversal
  }
};
