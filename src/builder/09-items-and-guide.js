/* @catalog @docs — the item editor, and the CLAUDE.md a shop gets (src/builder/09-items-and-guide.js) */
/* ---- items ---- */
/* @catalog @builder — adds a blank zero-price item with no work stations and opens its editor */
function addItem(){ cfg.catalog.push({ id:uid(), name:"New item", price:0, category:"item", path:[] }); selItem=cfg.catalog.length-1; selStation=-1; render(); }
/* @catalog @builder — deletes an item from the build and closes its editor */
function removeItem(i){ cfg.catalog.splice(i,1); selItem=-1; render(); }
/* @catalog @render @price — editor for one item: price, path through stations, choices, add-ons, tax class, age check, stock and barcode; unset options are left out */
function itemEditor(i){
  const it=cfg.catalog[i];
  const pathStations=cfg.stations.filter(s=>PATH_TYPES.includes(s.type));
  // PATH — which workstations this item flows through (modules follow the item)
  const pathRow=h('div',{class:'row2'}, pathStations.length?pathStations.map(s=>{
    const on=(it.path||[]).includes(s.id);
    return h('button',{class:on?'on':'', onclick:()=>{ it.path=it.path||[]; const j=it.path.indexOf(s.id); if(j<0){ // keep station order
        it.path = cfg.stations.filter(x=>PATH_TYPES.includes(x.type)&&(x.id===s.id||it.path.includes(x.id))).map(x=>x.id);
      } else it.path.splice(j,1); document.getElementById('flowPrev').replaceWith(flowPreview(cfg,true)); render(); }},[s.label]);
  }):[h('span',{class:'hint'},['(no work stations yet — add one below to give items a path)'])]);
  // modifiers (one required choice group, optional)
  const mod=(it.modifiers&&it.modifiers[0])||null;
  const modBlock=h('div',{},[]);
  if(mod){
    modBlock.appendChild(h('div',{class:'row2'},[ h('span',{class:'flab'},['Choice name']), h('input',{class:'nm', value:mod.group, oninput:e=>mod.group=e.target.value}), h('button',{class:'danger',onclick:()=>{ delete it.modifiers; render(); }},['remove choice']) ]));
    mod.options.forEach((o,oi)=>modBlock.appendChild(h('div',{class:'row2'},[
      h('input',{class:'nm',value:o.name, oninput:e=>o.name=e.target.value}),
      h('span',{class:'muted'},['+$']), h('input',{class:'sm',type:'number',value:o.price, oninput:e=>o.price=Number(e.target.value)||0}),
      h('button',{class:'danger',onclick:()=>{ mod.options.splice(oi,1); render(); }},['×'])
    ])));
    modBlock.appendChild(h('button',{onclick:()=>{ mod.options.push({name:"Option",price:0}); render(); }},['+ option']));
  } else {
    modBlock.appendChild(h('button',{onclick:()=>{ it.modifiers=[{group:"Size",required:true,options:[{name:"Regular",price:0}]}]; render(); }},['+ add a required choice (size, temp, starch…)']));
  }
  // add-ons
  const addons=it.addons||[];
  const addonRows=h('div',{}, addons.map((a,ai)=>h('div',{class:'row2'},[ h('input',{class:'nm',value:a.name,oninput:e=>a.name=e.target.value}), h('span',{class:'muted'},['+$']), h('input',{class:'sm',type:'number',value:a.price,oninput:e=>a.price=Number(e.target.value)||0}), h('button',{class:'danger',onclick:()=>{ it.addons.splice(ai,1); if(!it.addons.length) delete it.addons; render(); }},['×']) ])));
  // flags
  const flags=it.flags||[];
  const flagRows=h('div',{}, flags.map((f,fi)=>h('div',{class:'row2'},[ h('input',{class:'nm',value:f,oninput:e=>it.flags[fi]=e.target.value}), h('button',{class:'danger',onclick:()=>{ it.flags.splice(fi,1); if(!it.flags.length) delete it.flags; render(); }},['×']) ])));

  return h('div',{class:'ed'},[
    h('h3',{},['Item']),
    h('div',{class:'fld'},[h('span',{class:'flab'},['Name']), h('input',{id:'itemName', class:'nm',value:it.name, oninput:e=>{ it.name=e.target.value; }})]),
    h('div',{class:'fld'},[h('span',{class:'flab'},['Price $']), h('input',{id:'itemPrice', class:'sm',type:'number',value:it.price, oninput:e=>it.price=Number(e.target.value)||0}), h('span',{class:'flab'},['Cost $']), h('input',{class:'sm',type:'number',value:it.cost||'', placeholder:'0', title:'what it costs you (for margin)', oninput:e=>{ const v=Number(e.target.value)||0; if(v) it.cost=v; else delete it.cost; }}), h('span',{class:'flab'},['Category']), h('input',{class:'nm',value:it.category, oninput:e=>it.category=e.target.value})]),
    h('div',{class:'fld'},[h('span',{class:'flab'},['Flows through']), h('span',{class:'hint'},['the workstations this item visits, in order — modules follow the item'])]),
    pathRow,
    h('div',{class:'fld'},[h('span',{class:'flab'},['Required choice']), h('span',{class:'hint'},['must be picked before it can be sent'])]), modBlock,
    h('div',{class:'fld'},[h('span',{class:'flab'},['Add-ons (upsell)'])]), addonRows, h('button',{onclick:()=>{ it.addons=it.addons||[]; it.addons.push({name:"Add-on",price:0}); render(); }},['+ add-on']),
    h('div',{class:'fld'},[h('span',{class:'flab'},['Flags / warnings']), h('span',{class:'hint'},['e.g. allergy, pre-existing damage — shown bold, must be acknowledged'])]), flagRows, h('button',{onclick:()=>{ it.flags=it.flags||[]; it.flags.push("Warning"); render(); }},['+ flag']),
    h('div',{class:'fld'},[
      h('span',{class:'flab'},['Performed by staff']), h('button',{class:it.performer?'on':'', onclick:()=>{ it.performer=!it.performer; if(!it.performer) delete it.performer; if(it.performer&&!cfg.performers) cfg.performers=["Alex","Sam"]; render(); }},[it.performer?'✓ pick a provider':'no']),
      h('span',{class:'flab'},['86 limit']), h('input',{class:'sm',type:'number',value:it.par!=null?it.par:'', placeholder:'∞', oninput:e=>{ const v=Number(e.target.value); if(e.target.value===''||v<=0) delete it.par; else it.par=v; }}),
      h('span',{class:'flab'},['Taxable']), h('button',{class:(it.taxable!==false)?'on':'', onclick:()=>{ if(it.taxable===false) delete it.taxable; else it.taxable=false; render(); }},[(it.taxable!==false)?'✓ taxed':'tax-exempt']),
      (it.taxable!==false && taxClassNames().length) ? h('span',{class:'flab'},['Tax class']) : null,
      (it.taxable!==false && taxClassNames().length) ? h('select',{class:'sm', onchange:e=>{ if(e.target.value) it.taxClass=e.target.value; else delete it.taxClass; }}, [h('option',{value:'', selected:!it.taxClass},['standard rate']), ...taxClassNames().map(n=>h('option',{value:n, selected:it.taxClass===n},[n]))]) : null,
      h('span',{class:'flab'},['Age check']), h('button',{class:it.ageRestricted?'on':'', onclick:()=>{ if(it.ageRestricted) delete it.ageRestricted; else it.ageRestricted=21; render(); }},[it.ageRestricted?('✓ '+(it.ageRestricted===true?21:it.ageRestricted)+'+ ID'):'none']),
      it.ageRestricted ? h('input',{class:'sm',type:'number',value:(it.ageRestricted===true?21:it.ageRestricted), title:'minimum age', oninput:e=>{ const v=Number(e.target.value)||21; it.ageRestricted=v; }}) : null
    ]),
    h('div',{class:'fld'},[
      h('span',{class:'flab'},['Pricing']), h('span',{class:'hint'},['most items are a fixed price; pick another mode only if this one is priced at the counter'])]),
    h('div',{class:'fld'},[
      h('span',{class:'flab'},['Custom price']), h('button',{class:it.customPrice?'on':'', title:'ask for the price at ring time (quotes, haggling)', onclick:()=>{ if(it.customPrice) delete it.customPrice; else { it.customPrice=true; delete it.byWeight; delete it.unit; } render(); }},[it.customPrice?'✓ ask at ring':'no']),
      h('span',{class:'flab'},['By weight']), h('button',{class:it.byWeight?'on':'', title:'price per unit — ask the amount and multiply (per lb, per ft…)', onclick:()=>{ if(it.byWeight){ delete it.byWeight; delete it.unit; } else { it.byWeight=true; it.unit=it.unit||'lb'; delete it.customPrice; } render(); }},[it.byWeight?('✓ per '+(it.unit||'lb')):'no']),
      it.byWeight ? h('input',{class:'sm',value:it.unit||'lb', title:'unit: lb, oz, ft, yd…', oninput:e=>{ it.unit=e.target.value||'lb'; }}) : null,
      it.byWeight ? h('span',{class:'hint'},['the price above is per '+(it.unit||'lb')]) : null
    ]),
    h('div',{class:'fld'},[
      h('span',{class:'flab'},['In stock']), h('input',{class:'sm',type:'number',value:it.stock!=null?it.stock:'', placeholder:'∞', oninput:e=>{ const v=e.target.value; if(v==='') delete it.stock; else it.stock=Number(v)||0; }}),
      h('span',{class:'flab'},['Reorder at']), h('input',{class:'sm',type:'number',value:it.reorderAt!=null?it.reorderAt:'', placeholder:'0', oninput:e=>{ const v=e.target.value; if(v==='') delete it.reorderAt; else it.reorderAt=Number(v)||0; }}),
      h('span',{class:'hint'},['track on-hand — warns when low, blocks when out'])
    ]),
    h('div',{class:'fld'},[
      h('span',{class:'flab'},['Barcode / SKU']), h('input',{class:'nm',value:it.barcode||'', placeholder:'scan or type', oninput:e=>{ if(e.target.value) it.barcode=e.target.value; else delete it.barcode; }}),
      h('span',{class:'hint'},['a scanner types this + Enter to ring it (turn on "barcode scan")'])
    ]),
    cfg.endpoints.coursing ? h('div',{class:'fld'},[
      h('span',{class:'flab'},['Course']), h('select',{onchange:e=>{ const v=Number(e.target.value); if(v>1) it.course=v; else delete it.course; }},
        (cfg.courses||['Course 1','Course 2','Course 3']).map((lab,idx)=>h('option',{value:idx+1, selected:(it.course||1)===idx+1},[lab]))),
      h('span',{class:'hint'},['later courses hold in the kitchen until the expo fires them'])
    ]) : null,
    h('div',{style:'margin-top:12px'},[ h('button',{class:'danger', onclick:()=>removeItem(i)},['Delete item']), h('button',{onclick:()=>{selItem=-1;render();}},['Done']) ])
  ]);
}

/* ---- generated CLAUDE.md ---- */
/* @docs @template @builder — writes the shop's own CLAUDE.md from its settings: stations, items with prices, how to run it; it lists no PINs */
function genClaudeMd(cfg, build){
  const stations=cfg.stations.map(s=>"- **"+s.label+"** ("+s.type+")"+(s.checklist?" · checklist: "+s.checklist.join(", "):"")).join("\n");
  const items=cfg.catalog.map(i=>"- "+i.name+" — $"+i.price+(i.path&&i.path.length?" (flows: "+i.path.join(" → ")+")":"")+(i.performer?" · by staff":"")+(i.par!=null?" · 86 at "+i.par:"")).join("\n");
  const stamp = build ? `\n> Engine **v${build.version}** · built **${build.builtAt}**. Keep this file with your POS so you know what you're running.\n` : "";
  return `# CLAUDE.md — ${cfg.branding.name} (your point-of-sale)
${stamp}
This is **your** customPOS, generated for a ${(TEMPLATES[tradeKey]||{label:'business'}).label.toLowerCase()}. One self-contained
HTML file, runs in a browser, stores data locally. **You own it.** Open this folder in
[Claude Code](https://claude.com/claude-code) and change anything in plain English.

## It's all one object
The \`window.CUSTOMPOS_FLOW = { ... }\` at the top of the HTML is your whole setup:
- **branding** — name, color.  **endpoints** — tax, tips, deposits, loyalty, card payments.
- **catalog** — your items. Each has a \`path\` = the workstations it flows through (empty = sold at the counter),
  plus optional modifiers, add-ons, flags, a performer, and an 86 limit.
- **stations** — your ${cfg.stations.length} screens/devices. Each device opens the file, signs in, and picks which
  station it is; a station may carry a QC \`checklist\` that gates it.

## Finding things without reading the whole file
The HTML is about half a megabyte. **Do not read it whole**: that uses up a small Claude plan for nothing. Search, then read around the line:
- \`grep -n "(src/pos/" *.html\` lists its parts, one line each, with what is in them.
- \`grep -n "@refund" *.html\` finds every function about refunds. Other words: @money @tax @order @customer @print @drawer @timeclock @settings.
- Most wishes are only a change in \`CUSTOMPOS_FLOW\` near the top. Try that first.
- One change in one conversation, then start a new one. Keep a copy of the file before each change.

## Your setup
**Business:** ${cfg.branding.name}  ·  **Layout:** ${cfg.topology}${cfg.staff&&cfg.staff.length?`  ·  **Staff:** ${cfg.staff.length} (clock in by PIN on a Time Clock station)`:''}

**Workstations**
${stations}

**Catalog**
${items}

## How you'll run it
${DEPLOY_NOTE[guide.deploy] || DEPLOY_NOTE.one}

## Across devices & payments
One computer needs no server. Several computers, or automatic texts, need a small one: \`docs/SETUP.md\` in the customPOS repo has the steps.
Texts go out through the shop's own Twilio account, from the server. Twilio's keys live only on the server, never in this file.
A card sale is recorded, not charged: run the card on your own card machine. Charging from inside the POS is not built
yet (the design is \`docs/PAYMENTS-MODULE.md\` in the customPOS repo). Processor keys must never go in this file.

## Ask Claude Code things like
- "Add an item ___ for $___ that flows through ${ (cfg.stations.find(s=>PATH_TYPES.includes(s.type))||{label:'the work station'}).label }."
- "Put a checklist on ___ before it can be marked ready."
- "Text the customer when their order is ready."

*Built with customPOS — software is free, knowledge is free, and this code is yours.*`;
}

