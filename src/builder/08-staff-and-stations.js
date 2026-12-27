/* @employee @station @floor — staff and PINs, the stations, and the floor plan (src/builder/08-staff-and-stations.js) */
/* ---- staff & time clock ---- */
/*<<PN>>*/
/* @identity @permission — a PIN as the shop's file keeps it: scrambled many times over, so nobody reads it off the page. The same words in the builder and the register, and no browser part that is missing on a plain address */
function pinScramble(pin, salt){ let h = salt + '|' + pin; for(let i = 0; i < 4000; i++) h = sha256(salt + h); return { s: salt, h }; }
/* @permission — SHA-256 of plain text, as hex */
function sha256(text){ const K = sha256.K || (sha256.K = (() => { const out = [], prime = n => { for(let i = 2; i * i <= n; i++) if(n % i === 0) return false; return true; }; for(let n = 2; out.length < 64; n++) if(prime(n)) out.push((Math.cbrt(n) % 1) * 4294967296 >>> 0); return out; })());
  const b = Array.from(unescape(encodeURIComponent(text)), c => c.charCodeAt(0)), bits = b.length * 8; b.push(128); while(b.length % 64 !== 56) b.push(0); for(let i = 7; i >= 0; i--) b.push(i > 3 ? 0 : (bits >>> (i * 8)) & 255);
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], w = new Array(64), rr = (x, n) => (x >>> n) | (x << (32 - n));
  for(let o = 0; o < b.length; o += 64){ for(let i = 0; i < 16; i++) w[i] = (b[o + i * 4] << 24) | (b[o + i * 4 + 1] << 16) | (b[o + i * 4 + 2] << 8) | b[o + i * 4 + 3];
    for(let i = 16; i < 64; i++){ const x = w[i - 15], y = w[i - 2]; w[i] = (w[i - 16] + (rr(x, 7) ^ rr(x, 18) ^ (x >>> 3)) + w[i - 7] + (rr(y, 17) ^ rr(y, 19) ^ (y >>> 10))) | 0; }
    let [a, c, d, e, f, g, h, j] = H; for(let i = 0; i < 64; i++){ const t1 = (j + (rr(f, 6) ^ rr(f, 11) ^ rr(f, 25)) + ((f & g) ^ (~f & h)) + K[i] + w[i]) | 0, t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & c) ^ (a & d) ^ (c & d))) | 0; j = h; h = g; g = f; f = (e + t1) | 0; e = d; d = c; c = a; a = (t1 + t2) | 0; }
    [a, c, d, e, f, g, h, j].forEach((x, i) => { H[i] = (H[i] + x) | 0; }); }
  return H.map(x => ('0000000' + (x >>> 0).toString(16)).slice(-8)).join(''); }
/*<</PN>>*/
/* @employee @settings — adds a person with a starter PIN nobody else has */
function addStaff(){ cfg.staff=cfg.staff||[]; let n=1000; while(cfg.staff.some(s=>String(s.pin)===String(n))) n++; cfg.staff.push({ id:uid(), name:"New person", pin:String(n) }); render(); }
/* @employee @validate @identity — the people who share a PIN, in words, or null: a PIN has to say who it is */
function samePin(){ const by={}, kept=(cfg.staff||[]).filter(s=>s.pin && typeof s.pin==='object'); (cfg.staff||[]).forEach(s=>{ if(!s.pin) return; let k=s.pin; if(typeof k==='object') k='kept:'+k.h; else { const same=kept.find(x=>pinScramble(String(k), x.pin.s).h===x.pin.h); if(same) k='kept:'+same.pin.h; } (by[k]=by[k]||[]).push(s.name||"someone"); }); const two=Object.values(by).find(l=>l.length>1); return two?two.join(" and ")+" have the same PIN. Give each their own.":null; }
/* @employee @settings @render — one row for each person: name, PIN, wage and role; a clash of PINs is said under the list as it is typed */
function staffRowsEditor(remove){ const warn=h('div',{class:'hint pinclash', role:'status', style:'color:var(--bad)'},[samePin()||'']), tell=()=>{ warn.textContent=samePin()||''; };
  return h('div',{},[...(cfg.staff||[]).map((s,i)=>h('div',{class:'row2'},[
    h('input',{class:'nm', value:s.name, oninput:e=>{ s.name=e.target.value; tell(); }}),
    h('span',{class:'muted'},['PIN']), h('input',{class:'sm', value:typeof s.pin==='object'?'':s.pin, placeholder:s.pin && typeof s.pin==='object'?'kept':'', oninput:e=>{ const was=s.keptPin||(s.pin && typeof s.pin==='object'?s.pin:null), v=e.target.value.replace(/\D/g,'').slice(0,8); if(was) Object.defineProperty(s,'keptPin',{ value:was, enumerable:false, configurable:true }); s.pin=v||was||''; tell(); }}),
    h('span',{class:'muted'},['$/hr']), h('input',{class:'sm', value:s.wage||'', placeholder:'0', oninput:e=>{ const v=e.target.value.replace(/[^\d.]/g,''); if(v) s.wage=+v; else delete s.wage; }}),
    h('span',{class:'muted'},['Role']), h('select',{class:'sm', onchange:e=>{ if(e.target.value==='staff') delete s.role; else s.role=e.target.value; render(); }}, [['staff','staff'],['manager','manager'],['owner','owner']].map(([v,l])=>h('option',{value:v, selected:(s.role||'staff')===v},[l]))),
    h('button',{class:'danger', onclick:()=>remove(i)},['×']) ])), warn]); }
/* @permission @settings @render — what needs an owner's or manager's PIN: all of it once there is one, each can be switched off, and how much the counter may give by itself */
function approvalsEditor(){ const staff=cfg.staff||[]; if(!staff.length) return null; if(!staff.some(s=>s.role==='manager'||s.role==='owner')) return h('div',{class:'fld'},[ h('span',{class:'flab'},['Say yes']), h('span',{class:'hint', style:'color:var(--bad)'},['Nobody here is an owner or manager yet. Pick one, so refunds, discounts and lower prices ask for their PIN.']) ]);
  if(cfg.storage!=='facts' && !staff.some(s=>(s.role==='manager'||s.role==='owner') && String(s.pin||'').trim())) return h('div',{class:'fld'},[ h('span',{class:'flab'},['Say yes']), h('span',{class:'hint', style:'color:var(--bad)'},['No owner or manager here has a PIN yet. Give one a PIN, or refunds, discounts and lower prices go through without asking.']) ]);
  const a=()=>cfg.endpoints.approvals&&typeof cfg.endpoints.approvals==='object'?cfg.endpoints.approvals:{}, put=(k,v)=>{ const n=Object.assign({}, a()); if(v===undefined) delete n[k]; else n[k]=v; if(Object.keys(n).length) cfg.endpoints.approvals=n; else delete cfg.endpoints.approvals; };
  return h('div',{},[ h('div',{class:'fld'},[ h('span',{class:'flab'},['Ask for a PIN']), ...[['refund','refunds'],['discount','discounts'],['price','lower prices'],['zero','orders for $0'],['fix','fixing an order'],['account','new account charges'],['settings','settings'],['data','lists and older copies'],['timeoff','days off']].map(([k,l])=>h('button',{class:a()[k]!==false?'on':'', onclick:()=>{ put(k, a()[k]!==false?false:undefined); render(); }},[l])) ]),
    h('div',{class:'fld'},[ h('span',{class:'flab'},['Discounts']), h('span',{class:'hint'},['anyone may give up to']), h('input',{class:'sm', type:'number', min:0, max:100, value:a().freePct||0, oninput:e=>put('freePct', Math.min(100, Math.max(0, +e.target.value||0))||undefined)}), h('span',{class:'hint'},['% without asking'])]) ]); }
/* @employee @settings — removes a person from the build and drops the staff list entirely when it is empty */
function removeStaff(i){ cfg.staff.splice(i,1); if(!cfg.staff.length) delete cfg.staff; render(); }
/* @settings @timeclock — sets the note and daily specials staff see at clock-in, one special per line; empty parts are removed from the build */
function setWelcome(field,v){ cfg.welcome=cfg.welcome||{}; if(field==='specials'){ cfg.welcome.specials=v.split('\n').map(s=>s.trim()).filter(Boolean); if(!cfg.welcome.specials.length) delete cfg.welcome.specials; } else { if(v) cfg.welcome[field]=v; else delete cfg.welcome[field]; } if(!Object.keys(cfg.welcome).length) delete cfg.welcome; }

/* ---- stations ---- */
/* @station @builder — adds a work station with prices hidden and opens its editor */
function addStation(){ cfg.stations.push({ id:uid(), type:"production", label:"New station", view:{money:false} }); selStation=cfg.stations.length-1; selItem=-1; render(); }
/* @station @catalog — deletes a station and takes it out of every item's path, so no item is sent to a screen that is gone */
function removeStation(i){ const id=cfg.stations[i].id; cfg.stations.splice(i,1); cfg.catalog.forEach(it=>{ it.path=(it.path||[]).filter(p=>p!==id); }); selStation=-1; render(); }
/* @station @builder — swaps a station with its neighbor to change the flow order and keeps it selected; stops at either end */
function moveStation(i, dir){ const j=i+dir; if(j<0||j>=cfg.stations.length) return; const s=cfg.stations; const t=s[i]; s[i]=s[j]; s[j]=t; selStation=j; render(); }   // reorder the flow
/* ---- floor plan designer (drag tables to lay out the room) ---- */
/* @floor @builder — the build's table list, created on first use, so reading it can add an empty floor to the settings */
function floorTables(){ cfg.floor=cfg.floor||{label:'Floor',tables:[]}; cfg.floor.tables=cfg.floor.tables||[]; return cfg.floor.tables; }
/* @floor @builder — adds a two-seat table at the next open grid spot, numbered by count, and selects it */
function addTable(){ const list=floorTables(); const n=list.length; list.push({ id:uid(), label:String(n+1), seats:2, section:'', x:10+(n%6)*96, y:10+Math.floor(n/6)*80 }); selFloorTable=list[list.length-1].id; render(); }
/* @floor @builder — takes a table off the floor plan and closes its editor */
function removeTable(id){ cfg.floor.tables=floorTables().filter(t=>t.id!==id); selFloorTable=null; render(); }
/* @floor @render @input — drag-and-drop room layout; positions snap to a grid, a small movement counts as a click, and unplaced tables are placed first */
function floorDesigner(){
  const list=floorTables();
  list.forEach((t,i)=>{ if(t.x==null) t.x=10+(i%6)*96; if(t.y==null) t.y=10+Math.floor(i/6)*80; });   // auto-place any without a position
  const canvas=h('div',{class:'floorcanvas'},[]);
  list.forEach(t=>{
    const tile=h('div',{class:'ftile'+(selFloorTable===t.id?' sel':''), style:`left:${t.x}px;top:${t.y}px`},[ h('b',{},[t.label||'?']), h('small',{},[(t.seats||0)+' seats'+(t.section?' · '+t.section:'')]) ]);
    tile.onpointerdown=(e)=>{ e.preventDefault(); const sx=e.clientX, sy=e.clientY, ox=t.x, oy=t.y; let moved=false;
      const mv=(ev)=>{ const dx=ev.clientX-sx, dy=ev.clientY-sy; if(Math.abs(dx)+Math.abs(dy)>3) moved=true; tile.style.left=Math.max(0,ox+dx)+'px'; tile.style.top=Math.max(0,oy+dy)+'px'; };
      const up=(ev)=>{ document.removeEventListener('pointermove',mv); document.removeEventListener('pointerup',up);
        if(moved){ const dx=ev.clientX-sx, dy=ev.clientY-sy; t.x=Math.max(0,Math.round((ox+dx)/8)*8); t.y=Math.max(0,Math.round((oy+dy)/8)*8); selFloorTable=t.id; render(); }
        else { selFloorTable=(selFloorTable===t.id?null:t.id); render(); } };
      document.addEventListener('pointermove',mv); document.addEventListener('pointerup',up); };
    canvas.appendChild(tile);
  });
  const wrap=h('div',{},[ canvas, h('button',{onclick:addTable},['+ Add table']) ]);
  const t=list.find(x=>x.id===selFloorTable);
  if(t){ wrap.appendChild(h('div',{class:'ed', style:'margin-top:10px'},[
    h('h3',{},['Table '+(t.label||'')]),
    h('div',{class:'fld'},[ h('span',{class:'flab'},['Label']), h('input',{class:'sm',value:t.label||'', oninput:e=>{ t.label=e.target.value; }}),
      h('span',{class:'flab'},['Seats']), h('input',{class:'sm',type:'number',value:t.seats||'', oninput:e=>t.seats=Number(e.target.value)||0}),
      h('span',{class:'flab'},['Section']), h('input',{class:'sm',value:t.section||'', placeholder:'e.g. Patio', oninput:e=>{ if(e.target.value) t.section=e.target.value; else delete t.section; }}) ]),
    h('button',{class:'danger', onclick:()=>removeTable(t.id)},['Delete table'])
  ])); }
  return wrap;
}
/* @station @render @checklist — editor for one station: name, role, whether prices show, order in the flow, and the checks that hold an order there until ticked */
function stationEditor(i){
  const s=cfg.stations[i];
  const typeSel=h('select',{onchange:e=>{ s.type=e.target.value; if(!PATH_TYPES.includes(s.type)&&s.type!=='production') s.view=s.view||{money:false}; render(); }},
    STATION_TYPES.map(([v,l])=>h('option',{value:v, selected:s.type===v},[l])));
  const nameInp=h('input',{id:'stationName', class:'nm',value:s.label, oninput:e=>{ s.label=e.target.value; document.getElementById('flowPrev').replaceWith(flowPreview(cfg,true)); }});
  const moneyBtn=h('button',{class:(s.view&&s.view.money)?'on':'', onclick:()=>{ s.view=s.view||{}; s.view.money=!s.view.money; render(); }}, [(s.view&&s.view.money)?'✓ shows prices':'prices hidden']);
  // checklist
  const cl=s.checklist||[];
  const clRows=h('div',{}, cl.map((step,idx)=>h('div',{class:'row2'},[
    h('input',{class:'nm',value:step, oninput:e=>{ s.checklist[idx]=e.target.value; }}),
    h('button',{class:'danger', onclick:()=>{ s.checklist.splice(idx,1); if(!s.checklist.length) delete s.checklist; render(); }},['remove'])
  ])));
  const addStep=h('button',{onclick:()=>{ s.checklist=s.checklist||[]; s.checklist.push("New step"); render(); }},['+ checklist step']);
  return h('div',{class:'ed'},[
    h('h3',{},['Workstation']),
    h('div',{class:'fld'},[h('span',{class:'flab'},['Name']), nameInp]),
    h('div',{class:'fld'},[h('span',{class:'flab'},['Role']), typeSel]),
    h('div',{class:'fld'},[h('span',{class:'flab'},['Money view']), moneyBtn, h('span',{class:'hint'},['work stations usually hide prices'])]),
    h('div',{class:'fld'},[h('span',{class:'flab'},['QC checklist']), h('span',{class:'hint'},['all steps must be ticked before this station can pass an order on'])]),
    clRows, addStep,
    h('div',{class:'fld'},[ h('span',{class:'flab'},['Order in flow']),
      h('button',{disabled:i===0, onclick:()=>moveStation(i,-1)},['▲ earlier']),
      h('button',{disabled:i===cfg.stations.length-1, onclick:()=>moveStation(i,1)},['▼ later']),
      h('span',{class:'hint'},['position '+(i+1)+' of '+cfg.stations.length]) ]),
    h('div',{style:'margin-top:12px'},[ h('button',{class:'danger', onclick:()=>removeStation(i)},['Delete workstation']), h('button',{onclick:()=>{selStation=-1;render();}},['Done']) ])
  ]);
}

