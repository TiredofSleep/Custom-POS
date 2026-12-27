/* @settings @store — settings shared by every computer, and more than one store (src/pos/08-settings-and-stores.js) */
/* SETTINGS FOR THE WHOLE SHOP — with a hub, a change made in the Office is a fact (facts/modules/settings.js) that every computer reads and lays over its own copy,
   DB.settings, so the rest of the page reads FLOW as before and a computer that starts without the internet still has the last ones. A setting nobody has shared yet
   stays as it is on each computer. Changing one asks for a PIN the hub checks. With no hub, or an older one, a setting stays on this computer, and the screen says so. */
/* @settings @sync — the shared settings laid over this computer's own; the earlier rules for when a sale counts that only this computer knows are kept in front */
function sharedOver(own, view){ const s=view.set, o=Object.assign({}, own);
  ["bizName","brandColor","logo","tipPresets","targetLaborPct","openDays","closedDates","askCustomer"].forEach(k=>{ if(s[k]!==undefined) o[k]=s[k]; });
  if(s.taxRate!==undefined || s.taxIncluded!==undefined){ o.tax=Object.assign({}, o.tax||{}); if(s.taxRate!==undefined) o.tax.rate=s.taxRate; if(s.taxIncluded!==undefined) o.tax.included=s.taxIncluded; }
  if(view.rules.length) o.saleRules=(o.saleRules||[]).filter(x=>x.from<view.rules[0].from).concat(view.rules); return o; }
/* @settings @sync @audit — takes in what the hub says the settings are: saved, applied and logged here only when something is different; never redrawn while someone is typing */
function sharedSettings(){ const v=FACTS.vw.logFold("settings"); if(!v.n) return;
  const own=loadDB().settings||{}, next=sharedOver(own, v); if(JSON.stringify(next)===JSON.stringify(own)) return;
  freshDB(); keepRates(); DB.settings=next; saveDB(DB); applySettings(); const by=FACTS.staff&&FACTS.staff.byId.get(v.last.by);
  logActivity("admin", "settings from "+v.last.station+(by?", by "+by.name:"")+" · "+Object.keys(next).filter(k=>JSON.stringify(next[k])!==JSON.stringify(own[k])).join(", ")); if(!typingNow()) render(); }
/* @settings @sync @permission — shares the settings that were changed: the PIN is checked by the hub first, so nothing is written that it would refuse. Answers why not, or null when every computer will have it */
async function shareSettings(set, empId, pin){
  const who=factsStaff().find(s=>String(s.id)===String(empId)); if(!who) return "Choose who is changing this"; if(!pin) return "Type "+who.name+"'s PIN";
  let mods, pass; try{ mods=(await fetch(FACTS.hub+"/v2/health").then(x=>x.json())).modules||[]; if(mods.indexOf("settings")<0) return "Your hub is an older version that cannot share settings. Update it first. Nothing was changed";
    pass=await fetch(FACTS.hub+"/v2/pin-grant", { method:"POST", headers:{ "content-type":"application/json" }, body:JSON.stringify({ token:FACTS.st.accessToken, empId:who.id, pin }) }).then(x=>x.json()); }
  catch(e){ return "The hub cannot be reached. Nothing was changed. Try again when this computer is back online"; }
  if(!pass.grant) return "The hub did not accept "+who.name+"'s PIN. Nothing was changed";
  FACTS.passes={}; FACTS.passes[who.id]=pass.grant; let ok=true; if(Object.keys(set).length) ok=await factsRecord("settings.set", "shop", { set }, who.id); else await factsPull(); await factsSettle(); const owed=settingsWaiting(); if(!owed) FACTS.passes={};   // the pass is kept while anything still waits for it
  if(!ok){ const why=FACTS.error||"it was not accepted"; FACTS.error=null; return "Nothing was changed: "+why; }
  return owed ? "Saved here. It goes to the other computers when the hub answers: keep this page open" : null; }
/* @settings @sync — a settings change made here that the hub has not taken yet (the connection dropped, or the page was closed, before it went) */
function settingsWaiting(){ return !!FACTS.st && FACTS.st.outbox().events.some(e=>e.type==="settings.set"); }
/* @settings @sync — a form's settings by the names the shop shares them under, and only those that changed or that nobody has shared yet */
function settingsToShare(form, before){ const v=FACTS.vw.logFold("settings").set, all={ bizName:form.bizName, brandColor:form.brandColor, logo:form.logo||null, taxRate:form.tax.rate, taxIncluded:form.tax.included, tipPresets:form.tipPresets, targetLaborPct:form.targetLaborPct, openDays:form.openDays, closedDates:form.closedDates, askCustomer:form.askCustomer }, out={};
  Object.keys(all).forEach(k=>{ if(all[k]!==undefined && (v[k]===undefined || JSON.stringify(all[k])!==JSON.stringify(before[k]))) out[k]=all[k]; });
  if(form.saleRules) out.saleRule=form.saleRules[form.saleRules.length-1]; return out; }
/* @settings — a picture small enough to send to every computer: one that is too big is drawn smaller, first as it is, then as a photo */
function smallLogo(data){ const max=globalThis.CustomPOSFacts?globalThis.CustomPOSFacts.settings.LOGO_MAX:0; if(!data || !max || data.length<=max) return Promise.resolve(data);
  return new Promise(done=>{ const im=new Image(); im.onerror=()=>done(null); im.onload=()=>{ for(const [w,type] of [[480,"image/png"],[240,"image/png"],[480,"image/jpeg"],[160,"image/jpeg"]]){ const k=Math.min(1, w/Math.max(im.width||w, im.height||w)), c=document.createElement("canvas"); c.width=Math.max(1,Math.round((im.width||w)*k)); c.height=Math.max(1,Math.round((im.height||w)*k));
      const g=c.getContext("2d"); if(type==="image/jpeg"){ g.fillStyle="#fff"; g.fillRect(0,0,c.width,c.height); } g.drawImage(im,0,0,c.width,c.height); const out=c.toDataURL(type,0.85); if(out.length<=max) return done(out); } done(null); }; im.src=data; }); }

/* @demo @settings — switches this device to another business, dropping any half-built order and loading that business's own data */
function setFlow(id){ localStorage.setItem("custompos_flow", id); FLOW=FLOWS[id]; draft=null; pending=null; DB=loadDB(); applySettings(); render(); }
/* @station — tells which station this device is set up as, or null when it still needs to choose one */
function boundStation(){ const id=localStorage.getItem(skey()); return FLOW.stations.find(s=>s.id===id)||null; }
/* @station — makes this device a given station and remembers it across reloads */
function bindStation(id){ try{ localStorage.setItem(skey(), id); }catch(e){ dropMirror(); try{ localStorage.setItem(skey(), id); }catch(e2){ localStorage.removeItem("custompos_firstrun_done"); try{ localStorage.setItem(skey(), id); }catch(e3){ flash("This computer is full. Close other tabs of this site and try again"); } } } render(); }
/* @station — forgets this device's station and returns to the picker; behind the change station link */
function unbind(){ localStorage.removeItem(skey()); render(); }

/* ===================================== MULTI-STORE (optional) =====================================
   A flow with a `stores` list becomes multi-location. Each device is scoped to a store; every order belongs
   to a store — the customer's home store if known, else this device's store, else the plant. Orders whose
   store is a DROP store are produced at the PLANT and read "assembled at <plant>". Print routing (Stage 4)
   keys off the ORDER's storeId, never the workstation. Fully inert when a flow has no `stores` — a
   single-store business never sees any of it. Pure data-as-config, no per-trade code. */
/* @store — the switch for multi-store features: false unless the flow lists stores, so a single shop sees none of it */
function storesOn(){ return Array.isArray(FLOW.stores) && FLOW.stores.length>0; }
/* @store — the shop's stores, or an empty list when multi-store is off, so callers need no check */
function storeList(){ return storesOn() ? FLOW.stores : []; }
/* @store — finds a store by id, or null when the id is unknown or multi-store is off */
function storeById(id){ return storeList().find(s=>s.id===id) || null; }
/* @store — the store's display name, or blank for an unknown store */
function storeName(id){ const s=storeById(id); return s ? s.name : ""; }
/* @store — true only for the store flagged as the plant, where drop-store orders are produced */
function isPlantStore(id){ const s=storeById(id); return !!(s && s.plant); }
/* @store — the store that does the production work: the one flagged plant, else the first listed, else null */
function plantStore(){ return storeList().find(s=>s.plant) || storeList()[0] || null; }
/* @store — the last-resort store for an order when neither the customer nor the device has one */
function defaultStoreId(){ const p=plantStore(); return p ? p.id : null; }
/* @store @storage — the storage key that remembers which store this device sits in */
function stkey(){ return "custompos_store_"+dataId(); }               // which store THIS device is at
/* @store @station — the store this device is set to, or null if unset or no longer in the store list */
function homeStore(){ if(!storesOn()) return null; const id=localStorage.getItem(stkey()); return storeById(id) ? id : null; }
/* @store @station — assigns this device to a store and remembers it; an empty id clears it */
function setStore(id){ if(id) localStorage.setItem(stkey(), id); else localStorage.removeItem(stkey()); render(); }
/* @store @order — decides which store owns an order: the customer's store, else this device's store, else the plant */
function storeForOrder(cust){ return (cust && cust.storeId) || homeStore() || defaultStoreId(); }   // an order's home store
/* @store @render — draws the store badge on an order card, and nothing for a single-store shop */
function storeChip(r){ if(!storesOn() || !r.storeId) return ""; const nm=storeName(r.storeId); return nm ? " <span class='pill' title='Store'>🏬 "+factsEsc(nm)+"</span>" : ""; }
/* @floor @render — draws the table badge on an order, and nothing when it has no table */
function tableChip(r){ return r.tableId ? " <span class='pill' title='Table'>🍽 "+factsEsc(tableLabel(r.tableId))+"</span>" : ""; }
/* @store @garment — the assembled at plant note for a drop-store order, used on cards and tickets; blank if the order belongs to the plant */
function assembledAt(r){ if(!storesOn() || !r.storeId) return ""; const p=plantStore(); return (p && r.storeId!==p.id) ? "assembled at "+p.name : ""; }   // a drop-store order is done at the plant

