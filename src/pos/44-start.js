/* @startup — what runs once everything above is there (src/pos/44-start.js) */
window.addEventListener("storage",(e)=>{ if(e.key===dkey()||e.key===skey()||e.key==="custompos_flow"){ if(e.key===dkey()) freshDB(); drawSoon(); } });
setInterval(()=>officeSync(), 3000);
SYNC.owed=true; SYNC.pull(); setInterval(()=>SYNC.pull(), 3000);   // what was rung before the page was closed, with no hub, goes up after the first answer. Then poll the hub when one is configured (a device can be connected after the page opens)
/* @startup @hub @identity — a device's own connect link (#connect=name~token): it fills in the connect form, and leaves the address bar at once */
(function(){ const m=/^#connect=([^~]+)~([A-Za-z0-9]{20,})$/.exec(location.hash||""); if(!m) return; try{ FACTS.pre={ name:decodeURIComponent(m[1]), token:m[2] }; FACTS.open=true; }catch(e){} try{ history.replaceState(null,"",location.pathname+location.search); }catch(e){} })();
setInterval(textsTick, 5000);
if(factsWanted()) factsBoot();   // Stage 2: the time clock on the shared v2 engine (FACTS above)
// scaffold notice — set the expectation up front (a foundation to build on, not a turnkey product), remembered once
(function(){ try{ const bar=document.getElementById("scaffoldBar"); if(!bar) return;
  if(localStorage.getItem("custompos_scaffold_ack")!=="1") bar.hidden=false;
  const ok=document.getElementById("scaffoldOk"); if(ok) ok.onclick=()=>{ try{localStorage.setItem("custompos_scaffold_ack","1");}catch(e){} bar.hidden=true; };
}catch(e){} })();
render(); window.CUSTOMPOS_DRAWN=true;
