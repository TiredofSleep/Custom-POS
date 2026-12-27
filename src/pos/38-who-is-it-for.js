/* @customer @intake — finding or adding the customer of an order (src/pos/38-who-is-it-for.js) */
/* @customer @order @intake — may the order on the screen go out: with nobody on it, a shop that wants a customer asks once more */
function nobodyOk(){ return !askWho() || !!(draft && draft.customer) || confirm("Nobody is on this order. If it is picked up later, you will not know whose it is. Send it anyway?"); }
let cashPad = null;    // cash change-making: { recId, received } while entering amount tendered
let editingId = null;  // detail station: id of the order currently being itemized (null = normal intake-draft mode)
let routeDay = null;   // delivery route: selected day filter (null = all days)
let stopForm = { phone:"", name:"", address:"", day:"", kind:"both" };   // delivery route: the "schedule a stop" form
let pending = null;    // an item being configured (required mods / add-ons / flags)
let receiptOpen = {};  // which orders have their receipt open
let pinBuf = "";       // time-clock PIN entry buffer
let clockWelcome = null; // {name, inbound, staffId?} — the welcome/goodbye screen shown right after a punch
let clockAction = null;  // {staffId} — the on-shift action screen (break / clock out / live earnings)
let clockTimer = null;   // interval that re-renders the time clock so earnings tick in real time
let incidentSent = null; // "filed" | "help" — confirmation shown after a worker files an incident / panic alert
let workerId = null;     // worker portal: who is logged in on this device (by PIN)
let reportDay = null;  // which day the Z-report shows (YYYY-MM-DD, local); null = today
let activityFilter = "all";   // activity-log category filter in the report: all | money | override | access | admin
let reportStore = null;       // multi-store report: which store the report is scoped to (null = all stores, with roll-up)
let selTable = null;   // floor plan: the table currently opened
let floorSection = null; // floor plan: active section filter (null = all)
let selCell = null;    // scheduling: the {staffId, day} cell being edited
/* @customer @intake — puts a customer on the draft by phone, or opens the "who is it?" choice when the number is on file and the name does not settle it */
function attachCustomer(phone, name){
  phone=(phone||"").trim(); name=(name||"").trim(); if(!phone) return;
  freshDB(); const at=atPhone(phone, name); draft.custPick=null; draft.look=null;
  if(at.hit) putCustomer(at.hit, unnamed(at.hit)&&name);
  else if(at.all.length) draft.custPick={ phone, name };
  else addCustomerAt(phone, name);
  render();
}
/* @customer @intake — puts a saved customer on the draft, optionally with the name they were missing; nothing is saved until the order is sent */
function putCustomer(c, name){ draft.customer={...c, id:custKey(c)}; if(name) draft.customer.name=name; draft.custPick=null; }
/* @customer @intake — puts someone new on the draft at this phone, or the person already there under exactly that name; saved when the order is sent */
function addCustomerAt(phone, name){ const who={ phone, name:(name||"").trim()||phone }, at=atPhone(phone, who.name), low=v=>String(v||"").trim().toLowerCase();
  const same=at.all.find(c=>low(c.name)===low(who.name)); if(same) return putCustomer(same);
  draft.customer={ ...who, id:custKey(who), lastItems:[], points:0, gift:0 }; draft.custPick=null; }
/* @customer @render @intake — the "who is it?" choice at a number on file: one button per person there, or a name for someone new */
function renderCustomerPick(c){ const pick=draft.custPick, t=document.createElement("div"); t.className="lbl"; t.style.marginBottom="6px"; t.textContent=pick.phone+" is already on file. Who is it?"; c.appendChild(t);
  atPhone(pick.phone).all.forEach(x=>{ const b=document.createElement("button"); b.style.margin="0 8px 8px 0"; b.textContent=x.name+((x.balance||0)>0?" · owes "+money(x.balance):"")+(x.points?" · "+x.points+" pts":""); b.onclick=()=>{ putCustomer(x); render(); }; c.appendChild(b); });
  const row=document.createElement("div"), nm=document.createElement("input"); nm.id="custNewName"; nm.placeholder="name of someone new"; nm.value=pick.name||""; nm.oninput=()=>{ pick.name=nm.value; }; row.appendChild(nm);
  const add=document.createElement("button"); add.className="primary"; add.textContent="Add as a new customer"; add.onclick=()=>{ if(!nm.value.trim()){ flash("Type their name"); return; } addCustomerAt(pick.phone, nm.value); render(); }; row.appendChild(add);
  const no=document.createElement("button"); no.textContent="Cancel"; no.style.marginLeft="8px"; no.onclick=()=>{ draft.custPick=null; render(); }; row.appendChild(no); c.appendChild(row); }
/* loyalty + gift card settlement, applied once when a record is paid */
/* @customer @credit @money — what a sale gives its customer once it is paid: points, and the value of gift cards bought. Safe to repeat: every line has its own id. What was spent came off when it was pressed (addTender) */
function onPaid(r){
  if(!r.customer) return;
  const loy=FLOW.endpoints.loyalty;
  const c=customerOf(r.customer); if(!c) return;
  c.points=c.points||0; c.gift=c.gift||0;
  const key=saleKey(r), old=(r.tenders||[]).filter(t=>!t.id && !t.refund);               // one from before payments had an id: what it spent comes off now
  if(loy) custLine(c, key+":earn", "points", Math.floor(recordTotal(r))*(loy.earnPerDollar||1), r, { rate:loy.earnPerDollar||1 });                        // earn on the ticket, once, however many registers settle it
  r.lines.filter(l=>l.category==="giftcard").forEach(l=>custLine(c, key+":"+l.id+":card", "gift", cents(l.price*l.qty), r));   // gift cards bought credit balance
  if(r.redeemPts && old.some(t=>t.type==="loyalty")) custLine(c, key+":spent", "points", -Math.min(c.points, r.redeemPts), r);
  if(r.giftUsed && old.some(t=>t.type==="gift")) custLine(c, key+":gift", "gift", -Math.min(cents(c.gift), cents(r.giftUsed)), r);
}
/* @customer @render @intake — look up or add a customer on the draft, with points, gift balance and one-tap usual order; hidden unless the flow keeps customers */
function renderCustomerBar(app, station){
  if(!(FLOW.endpoints.customer.persist && station.view.money)) return;   // only where a customer is kept
  const c=document.createElement("div"); c.className="card";
  if(draft.customer){
    const head=document.createElement("div"); head.className="row";
    head.innerHTML="<b>"+factsEsc(draft.customer.name)+"</b> <span class='muted'>"+factsEsc(draft.customer.phone)+"</span><span class='spacer'></span>";
    const clr=document.createElement("button"); clr.textContent="✕"; clr.onclick=()=>{ draft.customer=null; render(); }; head.appendChild(clr);
    c.appendChild(head);
    if(atPhone(draft.customer.phone).all.length){ const o=document.createElement("button"); o.textContent="Someone else at this number"; o.style.cssText="margin-top:6px;padding:4px 10px;font-size:13px"; o.onclick=()=>{ draft.custPick={ phone:draft.customer.phone, name:"" }; draft.customer=null; render(); }; c.appendChild(o); }
    if(hubTexts() && draft.customer.phone){ const c0=customerOf(draft.customer)||{}, ans=[draft.customer.textOk,c0.textOk].filter(Boolean).sort((a,b)=>b.at-a.at)[0], q=document.createElement("div"); q.id="textAsk"; q.className="muted"; q.style.marginTop="6px";
      q.textContent=!ans?"Ask: “"+TEXT_ASK+"” ":ans.no?"No ready texts for them. ":"✓ Said yes to ready texts. "; const say=(t,v)=>{ const b=document.createElement("button"); b.textContent=t; b.style.cssText="margin:4px 6px 0 0;padding:4px 10px;font-size:13px"; b.onclick=()=>{ draft.customer.textOk=textAnswer(v); render(); }; q.appendChild(b); };
      if(!ans||ans.no) say(ans?"They said yes now":"They said yes",true); if(!ans) say("They said no",false); else if(!ans.no) say("Take back",false); c.appendChild(q); }
    if((draft.customer.points||0)||(draft.customer.gift||0)){ const info=document.createElement("div"); info.className="muted"; info.style.marginTop="6px"; info.textContent=(draft.customer.points||0)+" pts · gift card "+money(draft.customer.gift||0); c.appendChild(info); }
    if(draft.customer.lastItems && draft.customer.lastItems.length){
      const u=document.createElement("button"); u.className="good"; u.style.marginTop="8px";
      u.textContent="＋ The usual ("+draft.customer.lastItems.map(l=>l.name).join(", ")+")";
      u.onclick=()=>{ draft.customer.lastItems.forEach(l=>draft.lines.push({...l, price:usualPrice(l), list:undefined, base:undefined, id:"L"+Math.round(performance.now())+Math.floor(Math.random()*1e6), stage:0})); render(); };
      c.appendChild(u);
    }
  } else if(draft.custPick){ renderCustomerPick(c);
  } else {
    c.innerHTML="<div class='lbl muted' style='margin-bottom:6px'>Customer (lookup by phone, or add)</div>";
    const ph=document.createElement("input"); ph.placeholder="phone"; ph.id="custPhone"; const typed=draft.look=draft.look||{phone:"",name:""}; ph.value=typed.phone; ph.oninput=()=>{ typed.phone=ph.value; };
    const nm=document.createElement("input"); nm.placeholder="name (new customer)"; nm.id="custName"; nm.value=typed.name; nm.oninput=()=>{ typed.name=nm.value; };
    const look=document.createElement("button"); look.className="primary"; look.textContent="Look up / attach";
    look.onclick=()=>attachCustomer(document.getElementById("custPhone").value, document.getElementById("custName").value);
    c.appendChild(ph); c.appendChild(nm); c.appendChild(look);
  }
  app.appendChild(c);
}
