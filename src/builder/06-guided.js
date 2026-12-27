/* @wizard @builder — the guided questions, the picture of the flow, and what is selected (src/builder/06-guided.js) */
/* ---- guided interview: a plain-language path for non-technical owners (Shape → Config → People → Pay → Run) ---- */
const DEPLOY_NOTE = {
  one:     "**One computer.** Everything lives in this browser on that device — no server, no monthly fee. Use **Data & backup → Backup (JSON)** now and then (or let Claude Code automate it) so a copy lives somewhere safe.",
  several: "**Several computers.** One small rented server holds the orders so every device sees the same thing, and it can send ready texts. Follow `docs/SETUP.md` in the customPOS repo (https://github.com/TiredofSleep/Custom-POS): it has the steps for the owner and the steps for Claude Code. The server answers only devices the shop has connected, each with its own key, so a lost tablet can be turned off by itself. Each device keeps its own copy, so a dropped connection never stops a sale or a punch.",
  backup:  "**Several computers + off-site backup.** A small server as in `docs/SETUP.md` of the customPOS repo (https://github.com/TiredofSleep/Custom-POS), plus a copy of the hub's data folder sent somewhere else (another drive or cloud) on a timer. **Nothing does this until you set it up:** ask Claude Code to schedule it, then check that a copy really arrives."
};
/* @wizard @startup — opens the guided interview at its first question with its earlier answers cleared */
function startGuide(){ step='guide'; gstep=1; guide={}; render(); }
/* @wizard @template — picks the trade inside the guided interview; loads a fresh template copy, so choosing again discards edits */
function guideTrade(k){ tradeKey=k; cfg=JSON.parse(JSON.stringify(TEMPLATES[k])); selStation=-1; selItem=-1; render(); }
/* @station @wizard — adds a station of this type only if the build has none, so answering the team question twice makes no duplicates */
function ensureStation(type,label){ if(!cfg.stations.some(s=>s.type===type)) cfg.stations.push({ id:uid(), type, label, view:{} }); }
/* @station @wizard — removes every station of a type; does not clean item paths, so it is used only for staff screens items never pass through */
function dropStation(type){ cfg.stations=cfg.stations.filter(s=>s.type!==type); }
/* @wizard @employee @timeclock — the just-me or team answer: a team turns on time clock, schedule, worker portal and ready texts; solo removes those three stations */
function guideTeam(has){ guide.team=has;
  if(has){ ensureStation('timeclock','Time Clock'); ensureStation('schedule','Schedule'); ensureStation('worker','My Portal');
    if(!cfg.staff||!cfg.staff.length) cfg.staff=[{ id:uid(), name:'You', pin:'1111', wage:0, role:'owner' }];
    if(!cfg.endpoints.notify) cfg.endpoints.notify={template:"Hi {name}, your order #{number} at {biz} is ready."}; }   // scheduling/safety texts ride the notify seam
  else { dropStation('timeclock'); dropStation('schedule'); dropStation('worker'); }
  render();
}
/* several stations → facts mode for the time clock, with the hub's address if it is known (the device asks for it otherwise) */
/* @wizard @sync @hub — last guided step: several computers sets facts storage and the hub address, refusing a malformed one because it goes into the download */
function guideFinish(){
  if(guide.deploy==='several' || guide.deploy==='backup'){
    const hub=(guide.hub||'').trim();
    if(hub && !/^https?:\/\/[^\s"'<>]+$/.test(hub)){ flashB("The hub's address should look like https://hub.example — or leave it blank and fill it in on each device"); return; }   // stage-2 review: it goes into the download
    cfg.storage='facts'; cfg.factsHub=hub; }
  else { delete cfg.storage; delete cfg.factsHub; }
  buildAndShow();
}

/* ---- flow preview (clickable stations) ---- */
/* @render @station — the customer-to-payment strip of stations; click one to edit it, and replaced in place while a name is being typed */
function flowPreview(cfg, clickable){
  const intake = cfg.stations.find(s=>["intake","central"].includes(s.type)) || cfg.stations[0];
  const end = cfg.stations.find(s=>s.type==="fulfillment") || cfg.stations.find(s=>s.type==="central") || intake;
  const mids = cfg.stations.filter(s=>PATH_TYPES.includes(s.type));
  const wrap=h('div',{class:'flow',id:'flowPrev'});
  const add=(label,idx,fixed)=>{ const n=h('span',{class:'node'+(fixed?' fixed':''), onclick: (!fixed&&clickable&&idx>=0)?(()=>selectStation(idx)):null}, [label]); wrap.appendChild(n); };
  add('Customer',-1,true);
  wrap.appendChild(h('span',{class:'arrow'},['→']));
  add(intake.label, cfg.stations.indexOf(intake));
  mids.forEach(m=>{ wrap.appendChild(h('span',{class:'arrow'},['→'])); add(m.label, cfg.stations.indexOf(m)); });
  if(end!==intake){ wrap.appendChild(h('span',{class:'arrow'},['→'])); add(end.label, cfg.stations.indexOf(end)); }
  wrap.appendChild(h('span',{class:'arrow'},['→'])); add('Payment',-1,true);
  return wrap;
}
/* @builder @catalog — item and station counts for a build; nothing in the page calls it now */
function enabledCount(cfg){ return { items:cfg.catalog.length, stations:cfg.stations.length }; }

/* ---- selection ---- */
/* @station @nav — opens one station's editor and closes any open item editor */
function selectStation(i){ selStation=i; selItem=-1; render(); }
/* @catalog @nav — opens one item's editor and closes any open station editor */
function selectItem(i){ selItem=i; selStation=-1; render(); }

