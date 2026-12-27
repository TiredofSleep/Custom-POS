/* @sms @customer — the texts to customers: what may be sent, what became of it, and what still needs a person (src/pos/14-texts.js) */
/* NOTIFY — the same processor-agnostic shape as payments. With no sender connected the "record" adapter only
   writes the message down and says so: nothing on screen may claim a text went out unless the sender answered "sent".
   The shop's own hub does the real send, through the shop's own Twilio account (TEXTS below, texts/texts.js on the hub). The
   browser never holds an API key. */
const NOTIFY = { record: { label:"Writes the message, sends nothing", send(to, body){ return { status:"recorded", to, body }; } } };
/* @sms @port — true only when a real text sender is connected; decides what every text button promises */
function textingOn(){ return !!(FLOW.endpoints && FLOW.endpoints.notify) && (hubTexts() || customSender()); }
/* @sms @port — true when this copy was given its own text sender by name; the built-in one only writes the message */
function customSender(){ return notifyAdapter()!==NOTIFY.record; }
/* TEXTS THROUGH THE HUB — a device asks, the hub decides and sends (texts/texts.js): one text per key, STOP, quiet hours, the daily cap. So asking
   twice with one key is always safe, from any device, and that is how a text whose answer was lost gets settled. */
const TEXTS = { on:false, replies:[], busy:false };
const TEXT_GROUP = 15*60000;   // orders for one person that keep coming ready share a text, but nobody waits longer than this for it
const TEXT_WAIT = 120000, TEXT_OLD = 12*3600000;   // an automatic text goes 2 minutes after "ready" (time to undo a slip), and never for old news
/* @sms @hub — true when this device is connected to a hub that has texting switched on */
function hubTexts(){ return TEXTS.on && FACTS.ready && !customSender(); }
/* @sms @hub — asks this device's hub one texting question; throws when the hub cannot be reached or refuses */
async function textsAsk(door, body){ const r=await fetch(FACTS.hub+door,{method:"POST",headers:hubHeaders(FACTS.hub),body:JSON.stringify(body)}); const j=await r.json(); if(j && j.needsYes && !TEXTS.wait){ TEXTS.wait=true; drawSoon(); } if(!r.ok && !j.status) throw new Error(j.refused||"the hub refused"); return j; }
/* @sms @order — marks an order that has just become ready for an automatic text, when the shop asked for those; orders that were ready before are never marked */
function autoText(r){ const n=FLOW.endpoints&&FLOW.endpoints.notify; if(n && n.auto && r.customer && !r.notified) r.autoTextAt=Date.now(); }
/* the words said to a customer before the shop may text them; what they heard is kept with their yes */
const TEXT_ASK="May we text you at this number when your order is ready? You can reply STOP at any time.";
/* @sms @customer @permission — a customer's answer about texts, as it is kept: when, how, on which device, and the words they were told */
function textAnswer(yes){ return { at:Date.now(), no:!yes, how:"asked at the counter", by:(factsCfg()||{}).station||"", words:TEXT_ASK }; }
/* @sms @customer @permission — the yes an order's customer gave to texts at this very number, or null */
function textAgreed(r){ const c=customerOf(r.customer), ok=c&&c.textOk; return ok && !ok.no && phoneDigits(c.phone)===phoneDigits(r.customer.phone) ? ok : null; }
/* @sms @order @report — ready orders whose customer was never told, and why: a clean delivery log says nothing about a text that was never tried */
function notTold(){ const n=FLOW.endpoints&&FLOW.endpoints.notify; if(!n||!n.auto||!hubTexts()) return []; return (DB.records||[]).filter(r=>waitingHere(r)&&r.customer&&r.autoTextAt&&!r.notified&&Date.now()-r.autoTextAt>TEXT_GROUP+60000)
  .map(r=>({ r, why:!r.customer.phone?"no phone number":!textAgreed(r)?"has not said yes to texts":"the text has not gone out" })); }
/* @sms @order — texts one customer that their order is ready, or their orders in one text, through the hub; each order carries what became of it, so every device shows the same */
function textReady(ids, replaces){ freshDB(); const all=[].concat(ids).map(id=>(DB.records||[]).find(x=>x.id===id)).filter(r=>r&&r.customer&&r.customer.phone&&textAgreed(r)); if(!all.length) return;
  const key=r=>"ready:"+r.id+":"+(r.ts||0), last=all[all.length-1], n={ to:last.customer.phone, body:composeNotify(last, all), key:key(last), covers:all.map(key), replaces, status:"sending", sent:false, at:Date.now() };
  all.forEach(r=>{ r.notified=Object.assign({}, n); }); saveDB(DB); if(!typingNow()) render(); textSend(last.id); }
/* @sms @hub @order — asks the hub for the text written on an order, exactly as written; asking again never sends it twice */
function textSend(id){ const r=(loadDB().records||[]).find(x=>x.id===id), n=r&&r.notified; if(!n||!n.key) return; const tell=j=>(loadDB().records||[]).filter(x=>x.notified&&x.notified.key===n.key).forEach(x=>textResult(x.id, j));
  textsAsk("/v2/text",{ key:n.key, covers:n.covers, replaces:n.replaces, kind:"ready", to:n.to, body:n.body, agreed:textAgreed(r) }).then(tell, ()=>tell({ status:"unreached" })); }
/* @sms @order — writes what the hub said about an order's text onto the order; saves and redraws only when it changed */
function textResult(id, j){ freshDB(); const r=(DB.records||[]).find(x=>x.id===id); if(!r||!r.notified||!j||!j.status) return; const n=r.notified; if(n.status===j.status && (n.why||"")===(j.why||"")) return;
  n.status=j.status; n.why=j.why||""; n.sent=/^(sent|delivered)$/.test(j.status); saveDB(DB); if(!typingNow()) render(); }
/* @sms @render — what the counter reads about an order's text; "texted" only once Twilio took it */
function textWords(n){ const w=n.why?": "+n.why:"";
  return { sending:"Sending the text to "+n.to+"…", sent:"✓ Texted "+n.to+". Waiting to hear that it arrived", delivered:"✓ Text delivered to "+n.to, held:"The text to "+n.to+" waits until 8 in the morning",
    stopped:"Not sent"+w+". Call "+n.to+" instead", undelivered:"The text did not reach "+n.to+w+". Call them", failed:"Not sent to "+n.to+w, unknown:"This text may not have gone out"+w+". Check with the customer",
    unreached:"Not sent yet: the hub cannot be reached. It is tried again by itself", cancelled:"The text was taken back before it went out" }[n.status] || ("Not sent"+w); }
/* @sms @hub @sync — every few seconds: is texting on, what became of open texts, send automatic ones that are due, settle lost ones, take back a waiting one whose order is gone */
async function textsTick(){ if(TEXTS.busy) return; if(!FACTS.ready || !(FLOW.endpoints&&FLOW.endpoints.notify)){ TEXTS.on=false; return; } TEXTS.busy=true;
  try{ const now=Date.now(), recs=(loadDB().records||[]), open=recs.filter(r=>r.notified&&r.notified.key&&/^(sending|unreached|held|sent|unknown)$/.test(r.notified.status)&&now-(r.notified.at||0)<3*86400000).slice(-200);
    const j=await textsAsk("/v2/text-status",{ keys:open.map(r=>r.notified.key) }), was=TEXTS.on, wrote=TEXTS.replies.length; TEXTS.on=!!j.on; TEXTS.replies=j.replies||[];
    open.forEach(r=>{ const t=(j.texts||{})[r.notified.key]; if(t) textResult(r.id, t); else if(/^(sending|unreached)$/.test(r.notified.status) && now-r.notified.at>20000 && now-r.notified.at<TEXT_OLD && waitingHere(r) && hubTexts()) textSend(r.id);
      if(r.notified.status==="held" && !recs.some(x=>waitingHere(x)&&x.notified&&x.notified.key===r.notified.key)) textsAsk("/v2/text",{ cancel:r.notified.key }).catch(()=>{}); });
    if(hubTexts()){ const by={}; recs.forEach(r=>{ if(r.autoTextAt && !r.notified && waitingHere(r) && r.customer && r.customer.phone && now-r.autoTextAt<TEXT_OLD && textAgreed(r)) (by[custKey(r.customer)]=by[custKey(r.customer)]||[]).push(r); });
      Object.values(by).forEach(g=>{ g.sort((a,b)=>a.autoTextAt-b.autoTextAt||(a.id<b.id?-1:1)); if(now-g[g.length-1].autoTextAt<TEXT_WAIT && now-g[0].autoTextAt<TEXT_GROUP) return;
        const last=g[g.length-1], held=recs.filter(x=>waitingHere(x)&&x.notified&&x.notified.status==="held"&&x.customer&&custKey(x.customer)===custKey(last.customer)&&x.customer.phone===last.customer.phone);   // one still waiting for morning joins this text
        textReady(held.concat(g).map(r=>r.id), held.map(r=>r.notified.key)); }); }
    if((was!==TEXTS.on || wrote!==TEXTS.replies.length) && !typingNow()) render();
  }catch(e){} finally{ TEXTS.busy=false; } }
/* @sms @employee — true when a safety alert can really reach a manager: a sender is connected and a manager phone is set */
function canAlert(){ return textingOn() && !!(FLOW.safety && FLOW.safety.alertPhone); }
/* @sms @port — picks the text sender named in the flow, falling back to one that records the message but sends nothing */
function notifyAdapter(){ const pr=(FLOW.endpoints.notify&&FLOW.endpoints.notify.provider)||"record"; return NOTIFY[pr]||NOTIFY.record; }
/* @sms @order — fills the shop's ready-message template with name, order number, shop, status and balance due */
function composeNotify(r, all){
  const t=(FLOW.endpoints.notify&&FLOW.endpoints.notify.template)||"Hi {name}, your order #{number} at {biz} is ready.";
  const say=(all||[]).length>1 ? t.replace(/\b(order|repair)(?= #?\{number\})/gi,"$1s").replace(/ is (?=(all )?(ready|done)\b)/g," are ") : t;   // "orders #2 and #3 are ready"
  return say.replace(/\{name\}/g, (r.customer&&r.customer.name)||"there").replace(/(#?)\{number\}/g, (m,h)=>{ const n=(all||[r]).map(x=>h+x.number); return n.length>1?n.slice(0,-1).join(", ")+" and "+n[n.length-1]:n[0]; }).replace(/\{biz\}/g, FLOW.branding.name).replace(/\{status\}/g, STATUS_LABEL[r.status]||r.status).replace(/\{balance\}/g, money((all||[r]).reduce((s,x)=>s+Math.max(0,recordBalance(x)),0)));
}
