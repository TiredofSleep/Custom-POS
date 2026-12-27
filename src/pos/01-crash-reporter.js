/* @error @startup — what the page does with a fault: it keeps the last ones, shows a bar and can send them to the hub (src/pos/01-crash-reporter.js) */
/* ===== CRASH REPORTER (Stage D4) — installed FIRST so a fault during startup (the one you most need to see)
   is captured, not lost. A dead station is silent otherwise: a shell whose page threw on load shows a blank
   screen and the driver just says "it's broken." We capture window.onerror + unhandledrejection, DEDUPE by
   fault signature (a render that throws 400× on a poll is ONE fault, not 400), CAP per page-load, and batch to
   a hub endpoint OUTSIDE the synced DB (a crash log must never ride the merge — it would sync a fault to every
   station). A re-entrancy guard (finally-cleared) means the reporter can never crash inside its own handler. */
var CRASH = (function(){
  var seen = {}, queue = [], sent = 0, CAP = 25, reporting = false;
  /* @error — makes the fault signature (message, file, line, column) that lets a repeating crash count as one */
  function sig(e){ return [ (e && e.message) || e, (e && e.source) || '', (e && e.line) || '', (e && e.col) || '' ].join('|'); }
  /* @error @hub — finds the hub address for crash reports on its own, because it must work before the rest of the engine has loaded */
  function hubUrl(){ try{ var u=SYNC.url(); if(u) return u; }catch(_){} try{ var q=new URL(location.href).searchParams.get('hub'); return q || (typeof window!=='undefined'&&window.CUSTOMPOS_HUB) || localStorage.getItem('custompos_hub') || ''; }catch(_){ return ''; } }
  /* @error @station — the name of this screen, once the engine has loaded */
  function where(){ try{ return (boundStation()||{}).label||''; }catch(_){ return ''; } }
  /* @error @hub @permission — the report's headers, with this device's key when it is connected; before the engine has loaded there is no key to add */
  function crashHeaders(hub){ try{ return hubHeaders(hub); }catch(_){ return {'Content-Type':'application/json'}; } }
  /* @error @hub — sends each distinct fault once to the hub crash endpoint, capped per page load, and can never throw or re-enter itself */
  function record(e){
    if (reporting) return;                       // never re-enter (a throw inside here would loop)
    reporting = true;
    try {
      var s = sig(e);
      if (seen[s]) { seen[s].n++; return; }       // same fault again -> just count it, don't re-queue
      if (sent >= CAP) return;                     // a storm is one event, not a flood of reports
      seen[s] = { n:1 };
      var rec = { sig:s, message:(e&&e.message)||String(e), source:(e&&e.source)||'', line:(e&&e.line)||0, col:(e&&e.col)||0,
                  stack:(e&&e.error&&e.error.stack)||'', ts:Date.now(), ua:(navigator&&navigator.userAgent)||'', url:location.href, station:where() };
      queue.push(rec); sent++;
      var hub = hubUrl();
      if (hub) { try { fetch(hub.replace(/\/$/,'')+'/api/crash', { method:'POST', headers:crashHeaders(hub), body:JSON.stringify(rec), keepalive:true }).catch(function(){}); } catch(_){} }
    } catch(_) { /* the reporter must never throw */ }
    finally { reporting = false; }               // ALWAYS clear the guard, even if record() threw
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('error', function(ev){ record({ message:ev.message, source:ev.filename, line:ev.lineno, col:ev.colno, error:ev.error }); });
    window.addEventListener('unhandledrejection', function(ev){ var r=ev&&ev.reason; record({ message:'unhandledrejection: '+((r&&r.message)||r), error:r }); });
  }
  return { record:record, queue:function(){ return queue.slice(); }, count:function(){ return sent; }, distinct:function(){ return Object.keys(seen).length; },
           _reset:function(){ seen={}; queue=[]; sent=0; reporting=false; } };
})();
/* ============================================================================
   customPOS ENGINE — MAP (search these banners to jump between sections)
   ----------------------------------------------------------------------------
   THE FLOWS ............. demo businesses as config (injected flow replaces these)
   MODULES / STATUS ..... module registry (station type → feature) + status labels
   ENGINE / SYNC ........ flow selection, localStorage DB, optional hub sync (saveDB)
   MONEY MATH ........... subtotal/discount/tax(incl or added)/total/paid/balance, refunds, returns
   INVENTORY ............ stock on-hand, low/out, reason-coded adjustments
   PAYMENTS / NOTIFY .... processor-agnostic charge/refund + notify seam (sim adapters)
   DATA & BACKUP ........ export (JSON/CSV), import, restore
   RULES EVALUATOR ...... required modifiers, 86/par, needsConfig
   RENDER ............... router (station.type → renderer) + install/PWA
   INTAKE ............... catalog, search/scan, config panel, deposits, capacity, quotes
   PIPELINE / KDS ....... production stations, checklists, kitchen display + bump
   CHECKOUT ............. tips, discounts/coupons, split, tenders, receipts, notify
   REPORT ............... Z-report, drawer, labor, inventory, A/R, refunds/returns, backup
   TIMECLOCK / BOOKING .. staff PIN + welcome; appointments → check-in
   BOARD / TRACKER ...... internal status board; sanitized customer tracker
   PICKER / BOOT ........ device setup screen; storage-event resync; first render
   ==========================================================================*/

