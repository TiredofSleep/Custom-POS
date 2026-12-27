/* @floor @screen — tables: their states, turns and the floor screen (src/pos/34-floor.js) */
/* ===================================== FLOOR / TABLE STATE MACHINE =====================================
   A spatial primitive: tables (or salon chairs, auto bays, spa rooms) that move through states over time.
   Config: FLOW.floor { label, sections?, warnSec?, states?[{id,label,color,next}], tables:[{id,label,seats,section}] }.
   Table state + since-timestamp live in DB.tables; the default state list is the restaurant service flow. */
const FLOOR_STATES = [
  { id:"empty",    label:"Empty",    color:"#5b6675", next:"assigned" },
  { id:"assigned", label:"Seated",   color:"#c99a12", next:"greeted"  },
  { id:"greeted",  label:"Greeted",  color:"#2f7bd6", next:"ordered"  },
  { id:"ordered",  label:"Ordered",  color:"#1f5fb0", next:"food"     },
  { id:"food",     label:"Food out", color:"#2ea043", next:"check"    },
  { id:"check",    label:"Check",    color:"#c9711f", next:"paid"     },
  { id:"paid",     label:"Paid",     color:"#9a5314", next:"bussing"  },
  { id:"bussing",  label:"Bussing",  color:"#6f42c1", next:"empty"    }
];
/* @floor @settings — table states in order: the flow's own list, else the restaurant service cycle; the first one always means empty */
function floorStates(){ return (FLOW.floor && FLOW.floor.states) || FLOOR_STATES; }
/* @floor — looks up a table state, falling back to the first one so an unknown id still draws */
function floorStateById(id){ return floorStates().find(s=>s.id===id) || floorStates()[0]; }
/* @floor — a table's live state with its timestamps, defaulted to empty; config holds the layout, the DB holds only this */
function tableRec(t){ const r=(DB.tables||{})[t.id]; return { state:(r&&r.state)||floorStates()[0].id, since:(r&&r.since)||null, seatedTs:(r&&r.seatedTs)||null }; }
// state change also drives turn-time analytics: a "turn" runs from leaving Empty until returning to Empty
/* @floor @report — saves a table's state; leaving empty starts a turn and returning to empty logs it for turn-time stats */
function setTableState(id, state){ freshDB(); DB.tables=DB.tables||{}; DB.turns=DB.turns||[];
  const emptyId=floorStates()[0].id; const now=Date.now(); const prev=DB.tables[id]||{}; let seatedTs=prev.seatedTs||null;
  const wasEmpty=!prev.state || prev.state===emptyId;
  if(wasEmpty && state!==emptyId) seatedTs=now;                               // a table just got seated — turn begins
  if(state===emptyId){ if(seatedTs) DB.turns.push({ table:id, seatedTs, clearedTs:now, dur:now-seatedTs, day:todayStr() }); seatedTs=null; }  // cleared — turn ends, logged
  DB.tables[id]={ state, since:now, seatedTs }; saveDB(DB); render();
}
/* @floor — seat count from the layout, 0 when unset; multiplies turns into covers */
function tableSeats(id){ const t=((FLOW.floor&&FLOW.floor.tables)||[]).find(x=>x.id===id); return (t&&+t.seats)||0; }
/* @floor — the table's display name from the layout, or its id when the layout no longer has it */
function tableLabel(id){ const t=((FLOW.floor&&FLOW.floor.tables)||[]).find(x=>x.id===id); return (t&&(t.label||t.id))||id; }
// a check belongs to a table (restaurants): open orders tagged with tableId, and their running balance
/* @floor @order — checks still on a table: everything not closed or refunded, so a paid one stays until it is closed */
function tableOpenOrders(id){ return DB.records.filter(r=>r.tableId===id && r.status!=="CLOSED" && r.status!=="REFUNDED"); }
/* @floor @money @order — what is still owed across a table's open checks, shown on the floor tile and the register's table buttons */
function tableOpenTotal(id){ return tableOpenOrders(id).reduce((s,r)=>s+recordBalance(r),0); }
/* @floor @report — seatings completed today, counted by the day the table was cleared */
function turnsToday(){ return (DB.turns||[]).filter(x=>x.day===todayStr()); }
/* @floor @report — today's completed turns, average length, and covers assuming every seat was filled */
function turnStats(){ const ts=turnsToday(); const n=ts.length; return { n, avgMs:n?ts.reduce((s,x)=>s+x.dur,0)/n:0, covers:ts.reduce((s,x)=>s+tableSeats(x.table),0) }; }
/* @floor @screen @money — table map by state, spatial when tables carry x and y, with turn stats, open checks, and advance or jump for the chosen table */
function renderFloor(app, station){
  const cfg=FLOW.floor||{ tables:[] };
  app.innerHTML="<h2>"+factsEsc(station.label)+"</h2>";
  const tables=(cfg.tables||[]).filter(t=> !floorSection || (t.section||"")===floorSection);
  const sections=cfg.sections || [...new Set((cfg.tables||[]).map(t=>t.section).filter(Boolean))];
  // section filter (server sees a section; manager sees all)
  if(sections.length){ const bar=document.createElement("div"); bar.className="opts"; bar.style.marginBottom="10px";
    const mk=(lab,val)=>{ const b=document.createElement("button"); if(floorSection===val) b.className="sel"; b.textContent=lab; b.onclick=()=>{ floorSection=val; selTable=null; render(); }; bar.appendChild(b); };
    mk("All", null); sections.forEach(s=>mk(s, s)); app.appendChild(bar); }
  // at-a-glance: how many tables are occupied (not empty)
  const occupied=tables.filter(t=>tableRec(t).state!=="empty").length;
  const meta=document.createElement("p"); meta.className="muted"; meta.style.margin="0 0 10px"; meta.textContent=occupied+" of "+tables.length+" tables occupied · tap a table to advance it"; app.appendChild(meta);
  // turn-time analytics — today's completed turns, average turn, covers served (seats × turns)
  const ts=turnStats();
  const an=document.createElement("div"); an.className="card"; an.style.cssText="display:flex;gap:18px;flex-wrap:wrap;margin-bottom:12px";
  const stat=(lab,val)=>"<div><div style='font-size:20px;font-weight:700'>"+val+"</div><div class='muted' style='font-size:12px'>"+lab+"</div></div>";
  an.innerHTML=stat("turns today", ts.n)+stat("avg turn", ts.n?fmtDur(ts.avgMs/1000):"—")+stat("covers", ts.covers)+stat("open", occupied+"/"+tables.length);
  app.appendChild(an);
  // the grid — each table colored by state, minutes-in-state, pulsing if it's been sitting too long.
  // If tables carry x,y (from the floor designer) lay them out spatially; otherwise auto-flow.
  const positioned = tables.some(t=>t.x!=null);
  const grid=document.createElement("div");
  if(positioned){ const h=Math.max(140, ...tables.map(t=>(t.y||0)+92)); grid.style.cssText="position:relative;min-height:"+h+"px"; }
  else grid.className="floorgrid";
  const warn=cfg.warnSec||600;
  tables.forEach(t=>{ const tr=tableRec(t); const st=floorStateById(tr.state); const el=tr.since?(Date.now()-tr.since)/1000:0;
    const b=document.createElement("button"); b.className="tabletile"+(tr.since&&el>=warn&&st.id!=="empty"?" warn":""); b.style.background=st.color; b.dataset.table=t.id;
    if(positioned){ b.style.position="absolute"; b.style.left=(t.x||0)+"px"; b.style.top=(t.y||0)+"px"; b.style.width="88px"; }
    const chk=tableOpenTotal(t.id);
    b.innerHTML="<b>"+ factsEsc(t.label||t.id) +"</b> <span style='float:right;font-size:12px'>"+st.label+"</span>"
      +"<small>"+(t.seats?t.seats+" seats":"")+(t.section?" · "+t.section:"")+"</small>"
      +"<small>"+(chk>0.0001?"🧾 "+money(chk)+" open":(tr.since?fmtDur(el)+" in state":"—"))+"</small>";
    b.onclick=()=>{ selTable=(selTable===t.id?null:t.id); render(); };
    grid.appendChild(b); });
  app.appendChild(grid);
  // selected table: advance to the next state, or jump to any state
  if(selTable){ const t=(cfg.tables||[]).find(x=>x.id===selTable);
    if(t){ const tr=tableRec(t); const st=floorStateById(tr.state); const nx=st.next?floorStateById(st.next):null;
      const c=document.createElement("div"); c.className="card"; c.style.marginTop="12px";
      c.innerHTML="<div class='row'><b>"+factsEsc(t.label||t.id)+"</b> <span class='pill'>"+st.label+"</span><span class='spacer'></span><span class='muted'>"+(t.seats?t.seats+" seats":"")+"</span></div>";
      // open check(s) rung to this table
      const chks=tableOpenOrders(t.id);
      if(chks.length){ const ck=document.createElement("div"); ck.style.cssText="margin:6px 0"; ck.innerHTML="<div class='muted'>Open check"+(chks.length>1?"s":"")+"</div>";
        chks.forEach(r=>{ const row=document.createElement("div"); row.className="line"; row.innerHTML="<span>#"+factsEsc(r.number)+" · "+r.lines.length+" item(s)</span><span class='spacer'></span><span>"+money(recordBalance(r))+" due</span>"; ck.appendChild(row); });
        c.appendChild(ck);
      } else { const e=document.createElement("div"); e.className="muted"; e.style.margin="4px 0"; e.textContent="No open check — ring one at the register and tag this table."; c.appendChild(e); }
      if(nx){ const adv=document.createElement("button"); adv.className="primary"; adv.textContent="→ "+nx.label; adv.style.margin="4px 8px 8px 0"; adv.onclick=()=>{ setTableState(t.id, nx.id); }; c.appendChild(adv); }
      const jump=document.createElement("div"); jump.className="opts";
      floorStates().forEach(s=>{ const b=document.createElement("button"); if(s.id===st.id) b.className="sel"; b.textContent=s.label; b.onclick=()=>setTableState(t.id, s.id); jump.appendChild(b); });
      c.appendChild(jump); app.appendChild(c);
    }
  }
}

