/* @card @money — charging a card once: starting, waiting, an answer that never came, and the box on the screen (src/pos/13-card-charges.js) */
/* @order @delivery — a finished order still in the shop, waiting for its customer; one delivered but not paid for is not */
function waitingHere(r){ return r.status==="READY" && !r.deliveredAt; }
/* @card @validate — for a card taken outside an order's own screen: asks what the shop's card machine said. Nothing to ask when a processor is connected */
function machineYes(amt){ return !payAdapter().machine || confirm("Did your card machine say APPROVED for "+money(amt)+"?\n\nPut the card through your machine first. The register is not connected to it."); }
/* @card @money — charges a card at most once per key by checking the order's own tender list first, and adds the tender only if approved */
function chargeCardOnce(r, payAmt, idemKey){
  const dup=(r.tenders||[]).find(t=>t.idem===idemKey && !t.refund);
  if(dup) return { status:"approved", dedup:true, tender:dup };
  const res=payAdapter().charge(Math.round(payAmt*100), idemKey);
  return cardCame(r, payAmt, idemKey, res) || res || { status:"error" };
}
/* @card @money — writes a card payment down as it was approved: all of it, or the part the bank allowed. Nothing for any other answer, or when it is on the order already */
function cardCame(r, amt, key, res){ if(!res || !/^(approved|partial)$/.test(res.status)) return null; if((r.tenders||[]).some(t=>t.idem===key && !t.refund)) return { status:"approved", dedup:true }; const got=res.amountCents!=null?res.amountCents:res.status==="partial"?0:cents(amt); if(!(got>0)) return null;
  return { status:"approved", part:got<cents(amt), tender:addTender(r, { type:"card", amount:got/100, last4:res.last4, brand:res.brand, ref:res.ref, idem:key }) }; }
/* THE CARD'S ANSWER — "Pay by card" is not a payment. The order is marked as waiting for its card first (r.cards) and saved, so a closed page or another counter knows of it, and no other payment is taken meanwhile.
   With the shop's own card machine a person says what it answered. With a processor connected the answer may come late, for less, or not at all: then nobody may charge again until it is known. */
const CARD={ here:{} };
/* @card @order — the card question still open on an order, or null: a payment under the same key answers it, whatever an older copy says */
function cardOpen(r){ return linesOf(r.cards).find(a=>!a.done && !(r.tenders||[]).some(t=>t.idem===a.key && !t.refund))||null; }
/* @card @order — writes on one card question of an order: what is known now, or that it is answered */
function cardNote(r, key, x){ r.cards=linesOf(r.cards).map(a=>a.key===key?{ ...a, ...x }:a); }
/* @card @money @order — starts a card payment on an order */
function cardStart(r, amt){ const own=payAdapter().machine, ask={ key:r.id+":card:"+cents(amt)+":"+cardTenders(r).length+":"+linesOf(r.cards).length+(own?":"+newLineId():""), amount:amt, at:Date.now(), how:own?"machine":"waiting" }; r.cards=linesOf(r.cards).concat(ask); saveDB(DB); render(); if(!own) cardSend(r.id, ask); }
/* @card @port — asks the processor, and again under the same key when nobody knows: it charges once for a key */
async function cardSend(id, ask){ if(CARD.here[ask.key]) return; CARD.here[ask.key]=true; render(); let res; try{ res=await payAdapter().charge(cents(ask.amount), ask.key); }catch(e){ res={ status:"unknown", message:"No answer came." }; } delete CARD.here[ask.key]; cardAnswer(id, ask, res); }
/* @card @money @order — what the card answered, put on the order: money that came in is always written down, also when somebody has moved on */
function cardAnswer(id, ask, res){ freshDB(); const r=(DB.records||[]).find(x=>x.id===id); if(!r){ flash("The card answered for an order that is no longer here: "+money(ask.amount)); return; } const came=cardCame(r, ask.amount, ask.key, res||{}), sure=came || /^(declined|error)$/.test((res||{}).status);
  cardNote(r, ask.key, sure?{ done:true }:{ how:"unknown", why:String((res||{}).message||"").slice(0,160) });
  if(came){ TILL.at=performance.now(); if(came.tender){ const t=came.tender; logActivity("money", "card "+money(t.amount)+(t.brand?" ("+t.brand+" ••"+t.last4+")":"")+(came.part?", approved for less than "+money(ask.amount):""), r.number); if(came.part) flash("Only "+money(t.amount)+" was approved. "+money(Math.max(0, recordBalance(r)))+" is still to pay."); } settleOrder(r); }
  else if(sure){ logActivity("money", "card "+(payAdapter().machine?"not approved ":"declined ")+money(ask.amount), r.number); if(!payAdapter().machine) flash("Card "+(res.message||"declined")); }
  else logActivity("money", "card not confirmed "+money(ask.amount), r.number); saveDB(DB); render(); }
/* @card @money @screen — an order waiting for its card: what to do about it, and nothing else to pay with */
function cardBox(c, r){ const ask=cardOpen(r), box=document.createElement("div"), id=r.id, say=(t, muted)=>{ const d=document.createElement(muted?"div":"b"); if(muted) d.className="muted"; d.textContent=t; box.appendChild(d); }, btn=(t, f, cls)=>{ const b=document.createElement("button"); b.textContent=t; if(cls) b.className=cls; b.style.margin="10px 8px 0 0"; b.onclick=f; box.appendChild(b); }, told=(res)=>()=>{ if(tillTapped()) return; freshDB(); const now=(DB.records||[]).find(x=>x.id===id); if(!now || (cardOpen(now)||{}).key!==ask.key){ flash("This order has changed. Look at it again."); render(); return; } cardAnswer(id, ask, res); };
  box.className="mgroup"; box.style.cssText="border:1px solid var(--warn);border-radius:8px;padding:10px;margin-top:10px";
  if(ask.how==="machine"){ say("Did your card machine say APPROVED for "+money(ask.amount)+"?"); say("Put the card through your machine first. The register is not connected to it.", true); btn("Yes, approved", told({ status:"approved" }), "primary"); btn("No, it did not", told({ status:"declined" })); }
  else if(CARD.here[ask.key]){ say("Waiting for the card: "+money(ask.amount)); say("Nothing else can be paid on this order until the answer is here.", true); }
  else if(ask.how==="waiting" && Date.now()-ask.at<20000){ say("Another screen is charging a card for "+money(ask.amount)+"."); say("If that screen was closed, this one asks what to do in a moment.", true); setTimeout(()=>drawSoon(), 20500-(Date.now()-ask.at)); }
  else { say("The card may have been charged "+money(ask.amount)+". Do not charge it again."); say((ask.why?ask.why+" ":"")+"Ask again, or look it up with your card processor and say here what you found.", true); btn("Ask again", ()=>cardSend(id, ask), "primary"); btn("It was charged", told({ status:"approved" })); btn("It was not charged", told({ status:"declined" })); }
  c.appendChild(box); }
/* @card @receipt — the card line shown on checkout and receipts: brand and last four when a real processor gave them, else just Card */
function cardLabel(t){ return t && t.brand ? ("💳 "+t.brand+" ••"+t.last4) : "💳 Card"; }   // real processor gives brand/last4; record-only just says "Card"

