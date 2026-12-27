/* @import @wizard — what the wizard remembers, and bringing in items, customers and staff from a file (src/builder/05-your-data.js) */
/* ---- wizard state ---- */
let step=1, tradeKey=null, cfg=null, selStation=-1, selItem=-1, showImport=false, selFloorTable=null;
let gstep=1, guide={};   // guided-interview sub-wizard (Shape → Config → People → Pay → Deployment)
/* "Bring your data" step: per-entity pasted text + column mapping, held while the owner tweaks it. Imported
   customers are kept here (the engine seeds them from CUSTOMPOS_SEED); catalog/inventory/staff fold into cfg. */
let dataState = { catalog:{text:"",mapping:null}, customers:{text:"",mapping:null}, inventory:{text:"",mapping:null}, staff:{text:"",mapping:null} };
let importedCustomers = [];
let dataFrom = 2;   // which step the data screen returns to (2 = editor, 'guide' = guided interview)
/* @render @builder — bottom-of-page message in the builder; it stays up until replaced because nothing hides it */
function flashB(msg){ let t=document.getElementById('bToast'); if(!t){ t=document.createElement('div'); t.id='bToast'; t.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#1f6feb;color:#fff;padding:10px 16px;border-radius:8px;z-index:99;font-weight:600'; document.body.appendChild(t); } t.textContent=msg; t.style.display='block'; }
// bulk item import: parse "name, price, category, barcode" rows (header auto-detected) into the catalog
/* @import @catalog — quick paste of name, price, category, barcode rows added to the items; the names of items whose price could not be read are kept in importItemsCSV.unread, and flashItems says so */
function importItemsCSV(text){
  const hi=HI(), got=hi?hi.parseCSV(text):{ headers:[], rows:[] }, unread=importItemsCSV.unread=[];
  let added=0;
  [got.headers].concat(got.rows).forEach((row,i)=>{
    const c=row.map(s=>s.trim());
    if(i===0 && /name/i.test(c[0]) && (/(price|cost)/i.test(c[1]||''))) return;   // skip a header row
    if(!c[0]) return;
    const it={ id:uid(), name:c[0], price:0, category:c[2]||'item', path:[] }, price=hi.parseMoney(c[1]);
    if(price===null || price<0) unread.push(c[0]); else it.price=price;
    if(c[3]) it.barcode=c[3];
    cfg.catalog.push(it); added++;
  });
  return added;
}
/* @import @catalog @render — says how many items a paste brought in, and names the ones that still need a price */
function flashItems(n, done, nothing){ const no=importItemsCSV.unread; flashB(!n ? nothing : done+' '+n+' item'+(n>1?'s':'')+(no.length ? '. No price could be read for '+no.slice(0,4).join(', ')+(no.length>4?' and '+(no.length-4)+' more':'')+': set '+(no.length>1?'them':'it')+' before you sell' : '')); }
/* @template @builder — starts the full editor from a fresh copy of a trade template, dropping any edits made to the last one */
function chooseTrade(k){ tradeKey=k; cfg=JSON.parse(JSON.stringify(TEMPLATES[k])); selStation=-1; selItem=-1; step=2; render(); }

/* ====================================================================================================
   "BRING YOUR DATA" — the switch step. Reuses the shared import core (HubImport) to take a CSV export from
   WHATEVER the owner uses now (Square, Clover, SPOT/Xplor, a spreadsheet…), auto-map its columns, and fold the
   result straight into this build: catalog/inventory/staff into cfg, customers into CUSTOMPOS_SEED (baked by
   assemble). Same engine as the standalone migrate.html, applied in-place instead of downloaded. Everything is
   in-browser; nothing is uploaded. This screen manages its own sub-DOM on input so textareas keep focus — it
   never calls the builder's render() until Apply/Back switches steps. ==================================== */
var DATA_ORDER = ["catalog","customers","inventory","staff"];
var DATA_TITLE = { catalog:"Catalog / price book", customers:"Customers", inventory:"Inventory on-hand", staff:"Employees / staff" };
var DATA_HINT = {
  catalog:"Your items and prices. Export your product/menu list as CSV — we match the columns no matter what they're named.",
  customers:"Your customer list — names, phones, loyalty points, gift/credit balances. Seeded into the POS on first open.",
  inventory:"Current stock counts. These attach to your catalog items by barcode or name (unmatched rows become new items).",
  staff:"Your employees — names, PINs, wages and roles for the time clock and permissions."
};
/* @import @builder — the shared import core, or null when packs/shared/import.js did not load, which makes the data step show a notice instead */
function HI(){ return (typeof window!=="undefined") ? window.HubImport : null; }
/* @parse @render — escapes imported text before the data step puts it in HTML; covers text only, not quotes inside attributes */
function escD(s){ return String(s==null?"":s).replace(/[&<>]/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;"}[c]; }); }

/* parse the stored text for ONE entity, (re)build its mapping + report + preview — no full render() */
/* @import @parse — re-reads one section's pasted CSV and redraws only that section so typing keeps focus; keeps the owner's column choices unless told to reset */
function dataRecompute(e, resetMapping){
  var hi=HI(); if(!hi) return;
  var st=dataState[e];
  var parsed=hi.parseCSV(st.text||"");
  if(resetMapping || !st.mapping || !Object.keys(st.mapping).length) st.mapping=hi.suggestMapping(parsed.headers, e);
  st.headers=parsed.headers;
  dataBuildMaps(e); dataRenderResult(e); dataRefreshTabs();
}
/* @import @render — draws the column-matching dropdowns for one data section; a change re-runs that section's preview at once */
function dataBuildMaps(e){
  var hi=HI(); var wrap=document.getElementById('d-maps-'+e); if(!wrap) return; wrap.innerHTML="";
  var st=dataState[e]; if(!st.headers || !st.headers.length) return;
  hi.ENTITIES[e].forEach(function(f){
    var box=h('div',{});
    var lab=h('label',{class:'flab', style:'display:block;min-width:0;margin-bottom:3px', html:escD(f.label)+(f.required?' <span style="color:var(--brand)">(required)</span>':'')});
    var sel=h('select',{id:'map-'+e+'-'+f.key, style:'width:100%', onchange:function(){ st.mapping[f.key]=parseInt(sel.value,10); dataRenderResult(e); dataRefreshTabs(); }},
      [h('option',{value:'-1'},['— not imported —'])].concat(st.headers.map(function(hd,idx){ return h('option',{value:String(idx)},[hd||('column '+(idx+1))]); })));
    sel.value=String(st.mapping[f.key]!=null?st.mapping[f.key]:-1);
    box.appendChild(lab); box.appendChild(sel); wrap.appendChild(box);
  });
}
/* @import @render — runs the column mapping for one section, keeps the result for Apply, and shows counts, warnings and the first few rows */
function dataRenderResult(e){
  var hi=HI(); var st=dataState[e];
  var rep=document.getElementById('d-report-'+e), prev=document.getElementById('d-prev-'+e), warn=document.getElementById('d-warn-'+e);
  var parsed=hi.parseCSV(st.text||"");
  var res=hi.applyMapping(parsed, e, st.mapping||{});
  st.result=res;
  if(!(st.text||"").trim()){ if(rep) rep.innerHTML='<span class="muted">Paste or choose a CSV to begin.</span>'; if(warn) warn.style.display='none'; if(prev) prev.innerHTML=""; return; }
  var r=res.report;
  if(rep) rep.innerHTML='<b>'+r.imported+'</b> ready · <b>'+r.skipped+'</b> skipped · <b>'+r.merged+'</b> merged';
  if(warn){ if(r.warnings.length){ warn.style.display='block'; warn.innerHTML=r.warnings.slice(0,20).map(function(w){ return 'row '+w.row+' — '+escD(w.field)+': '+escD(w.msg); }).join('<br>')+(r.warnings.length>20?'<br>… and '+(r.warnings.length-20)+' more':''); } else warn.style.display='none'; }
  if(prev){
    var fields=hi.ENTITIES[e], rows=res.records.slice(0,6);
    var html='<table style="width:100%;border-collapse:collapse;font-size:12.5px;display:block;overflow:auto"><thead><tr>'+fields.map(function(f){ return '<th style="text-align:left;color:var(--dim);padding:3px 7px;border-bottom:1px solid var(--line);white-space:nowrap">'+escD(f.label)+'</th>'; }).join('')+'</tr></thead><tbody>';
    html+=rows.map(function(rec){ return '<tr>'+fields.map(function(f){ var v=rec[f.key];
        if(v==null||v==="") return '<td style="padding:3px 7px;border-bottom:1px solid var(--line);color:var(--dim)">—</td>';
        if(f.type==="money") v="$"+(Number(v)||0).toFixed(2); if(f.type==="bool") v=v?"yes":"no";
        return '<td style="padding:3px 7px;border-bottom:1px solid var(--line);white-space:nowrap">'+escD(v)+'</td>'; }).join('')+'</tr>'; }).join('');
    html+='</tbody></table>'+(res.records.length>6?'<p class="hint">Showing 6 of '+res.records.length+' records.</p>':'');
    prev.innerHTML=html;
  }
}
/* @import @render — updates the ready count beside each of the four data sections */
function dataRefreshTabs(){ DATA_ORDER.forEach(function(e){ var c=document.getElementById('d-count-'+e); if(c){ var n=(dataState[e].result&&dataState[e].result.records.length)||0; c.textContent=n?(n+' ready'):'not started'; } }); }

/* fold every non-empty import into the build, then go back to the editor */
/* @import @switch @catalog — folds the imported lists into the build: items and staff replace what was there, stock attaches by barcode or name, customers become the seed */
function applyImportedData(){
  var changed=[];
  var cat=(dataState.catalog.result&&dataState.catalog.result.records)||[];
  if(cat.length){
    cfg.catalog=cat.map(function(r){ var it={ id:uid(), name:r.name, price:(r.price!=null?r.price:0), category:r.category||'item', path:[] };
      if(r.barcode) it.barcode=String(r.barcode); if(r.cost!=null) it.cost=r.cost; if(r.taxable===false) it.taxable=false;
      if(r.onHand!=null){ it.stock=r.onHand; it.reorderAt=(r.reorderAt!=null?r.reorderAt:0); } else if(r.reorderAt!=null){ it.stock=0; it.reorderAt=r.reorderAt; }
      return it; });
    changed.push(cfg.catalog.length+' item'+(cfg.catalog.length!==1?'s':''));
  }
  var inv=(dataState.inventory.result&&dataState.inventory.result.records)||[];
  if(inv.length){
    var normK=function(s){ return String(s==null?'':s).toLowerCase().replace(/[^a-z0-9]/g,''); };
    var byB={}, byN={}; cfg.catalog.forEach(function(it){ if(it.barcode) byB[normK(it.barcode)]=it; if(it.name) byN[normK(it.name)]=it; });
    var matched=0, added=0;
    inv.forEach(function(r){ var it=(r.barcode&&byB[normK(r.barcode)]) || (r.name&&byN[normK(r.name)]);
      if(it){ it.stock=(r.onHand!=null?r.onHand:0); if(r.reorderAt!=null) it.reorderAt=r.reorderAt; else if(it.reorderAt==null) it.reorderAt=0; matched++; }
      else { var ni={ id:uid(), name:r.name||String(r.barcode||'Item'), price:0, category:'item', path:[], stock:(r.onHand!=null?r.onHand:0), reorderAt:(r.reorderAt!=null?r.reorderAt:0) }; if(r.barcode) ni.barcode=String(r.barcode); cfg.catalog.push(ni); if(ni.barcode) byB[normK(ni.barcode)]=ni; if(ni.name) byN[normK(ni.name)]=ni; added++; } });
    changed.push('stock on '+matched+' item'+(matched!==1?'s':'')+(added?(' (+'+added+' new)'):''));
  }
  var stf=(dataState.staff.result&&dataState.staff.result.records)||[];
  if(stf.length){
    cfg.staff=stf.map(function(r){ var s={ id:uid(), name:r.name }; if(r.pin!=null&&r.pin!=="") s.pin=String(r.pin).replace(/\D/g,'').slice(0,8); if(r.wage!=null) s.wage=r.wage;
      var role=String(r.role||'').toLowerCase(); if(role==='manager'||role==='owner') s.role=role; return s; });
    if(cfg.staff.some(function(s){ return !s.pin; })) { /* leave blank PINs for the owner to set */ }
    changed.push(cfg.staff.length+' staff');
  }
  var cus=(dataState.customers.result&&dataState.customers.result.records)||[];
  if(cus.length){
    importedCustomers=cus.map(function(r){ var c={ name:r.name||'', phone:r.phone||'' }; if(r.points!=null) c.points=r.points; if(r.gift!=null) c.gift=r.gift; if(r.balance!=null) c.balance=r.balance; return c; });
    changed.push(importedCustomers.length+' customer'+(importedCustomers.length!==1?'s':''));
  }
  step=dataFrom; selStation=-1; selItem=-1; render();
  flashB(changed.length?('Brought in '+changed.join(' · ')):'Nothing imported — paste a CSV into at least one section');
}

