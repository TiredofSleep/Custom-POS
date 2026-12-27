/* @wizard @screen — drawing the wizard, part 2 of 3: choosing a trade, and the editor (src/builder/12-screens-2.js) */
  if(step===1){
    app.appendChild(h('div',{class:'step'},['Step 1 of 3']));
    app.appendChild(h('h2',{},['What kind of business do you run?']));
    app.appendChild(h('div',{style:'margin-bottom:14px'},[ h('button',{class:'primary big', onclick:startGuide},['✨ Guided setup — answer a few questions']), h('span',{class:'hint', style:'margin-left:10px'},['new to this? start here — or pick a template below to jump into the full editor']) ]));
    const pick=h('input',{type:'file', id:'openShop', accept:'.html,text/html', style:'display:none', onchange:e=>{ const f=e.target.files&&e.target.files[0]; if(!f) return; const r=new FileReader(); r.onload=()=>{ const no=openShopFile(String(r.result||'')); if(no) alert(no); }; r.readAsText(f); }});
    app.appendChild(h('div',{style:'margin-bottom:14px'},[ h('button',{onclick:()=>pick.click()},['Change a shop I already made']), pick, h('span',{class:'hint', style:'margin-left:10px'},['pick your shop\'s .html file: your items, people and orders stay, and it gets the newest register']) ]));
    const cards=h('div',{class:'cards'}, Object.keys(TEMPLATES).map(k=>{ const t=TEMPLATES[k];
      return h('button',{class:'trade', onclick:()=>chooseTrade(k)},[ h('b',{},[t.label]), h('small',{},[t.blurb]) ]); }));
    app.appendChild(cards);
    return;
  }
  if(step===2){
    app.appendChild(h('div',{class:'step'},['Step 2 of 3 — customize (or just build it)']));
    // Switch-from-another-POS entry point: import the owner's real catalog/customers/inventory/staff
    app.appendChild(h('div',{style:'margin-bottom:12px'},[
      h('button',{onclick:()=>{ dataFrom=2; step='data'; render(); }},['⇪ Bring data from another POS']),
      h('span',{class:'hint', style:'margin-left:8px'},[ (importedCustomers.length?('✓ '+importedCustomers.length+' customers queued · '):'') , 'switching from Square, Clover, SPOT/Xplor or a spreadsheet? import your catalog, customers, inventory & staff' ])
    ]));
    // Business + payments
    const biz=h('div',{class:'panel'},[
      h('h2',{},['Business']),
      h('div',{class:'fld'},[ h('span',{class:'flab'},['Name']), h('input',{id:'bizName', class:'nm', value:cfg.branding.name, oninput:e=>cfg.branding.name=e.target.value||cfg.branding.name}),
        h('span',{class:'flab'},['Color']), h('input',{type:'color', value:cfg.branding.brandColor, oninput:e=>cfg.branding.brandColor=e.target.value}) ]),
      h('h2',{},['Payments & money']),
      h('div',{class:'fld'},[ h('span',{class:'flab'},['Take']),
        h('button',{class:'on'},['cash']),
        h('button',{class:hasTender('card')?'on':'', onclick:()=>toggleTender('card')},['cards']),
        h('button',{class:hasTender('account')?'on':'', onclick:()=>toggleTender('account')},['house accounts']),
        h('button',{class:pay().tip?'on':'', onclick:()=>toggleTip()},['tips']),
        h('button',{class:pay().tipPool?'on':'', onclick:()=>toggleTipPool()},['pool tips by hours']),
        h('button',{class:pay().roundUp?'on':'', onclick:()=>toggleRoundUp()},['round up for charity']),
        h('button',{class:cfg.endpoints.loyalty?'on':'', onclick:()=>toggleLoyalty()},['loyalty']),
        h('button',{class:cfg.endpoints.discounts?'on':'', onclick:()=>toggleDiscounts()},['discounts']),
        h('button',{class:cfg.endpoints.notify?'on':'', onclick:()=>toggleNotify()},['write a ready text']),
        h('button',{class:pay().split?'on':'', onclick:()=>toggleSplit()},['split checks']),
        h('button',{class:cfg.endpoints.scan?'on':'', onclick:()=>toggleScan()},['barcode scan']),
        h('button',{class:cfg.endpoints.quotes?'on':'', onclick:()=>toggleQuotes()},['quotes / estimates']),
        h('button',{class:cfg.endpoints.coursing?'on':'', onclick:()=>toggleCoursing()},['course pacing']) ]),
      h('div',{class:'fld'},[ h('span',{class:'flab'},['Sales tax %']), h('input',{class:'sm',type:'number', step:'0.01', value:(cfg.endpoints.tax&&(cfg.endpoints.tax.rate*100))||'', placeholder:'0', onchange:e=>setTax(taxPct(e.target, (cfg.endpoints.tax||{}).rate))}),
        h('button',{class:(cfg.endpoints.tax&&cfg.endpoints.tax.included)?'on':'', onclick:()=>toggleTaxIncluded()},[(cfg.endpoints.tax&&cfg.endpoints.tax.included)?'✓ tax included in price':'tax added on top']),
        h('span',{class:'flab'},['Deposit %']), h('input',{class:'sm',type:'number', value:(pay().deposit&&pay().deposit.pct)||'', placeholder:'0', oninput:e=>setDeposit(e.target.value)}),
        h('span',{class:'flab'},['Order timer']), h('select',{onchange:e=>setTimer(e.target.value)}, [["off","none"],["aging","prep timer (turns red)"],["due","promise-by / due date"]].map(([v,l])=>h('option',{value:v, selected:(cfg.timer?cfg.timer.mode:'off')===v},[l]))),
        h('span',{class:'flab'},['Max in queue']), h('input',{class:'sm',type:'number', value:(cfg.capacity&&cfg.capacity.max)||'', placeholder:'∞', oninput:e=>setCapacity(e.target.value)}) ]),
      saleRuleRow(),
      (cfg.endpoints.tax && ((cfg.stations||[]).some(s=>s.type==='route') || (cfg.endpoints.tax.zones&&cfg.endpoints.tax.zones.length))) ? taxZonesEditor() : null,
      cfg.endpoints.tax ? taxClassesEditor() : null
    ]);
    app.appendChild(biz);
    // Coupon codes (only when discounts are on) — turns the quick-discount buttons into named codes
    if(cfg.endpoints.discounts){
      const coupons=couponList();
      const cRows=h('div',{}, coupons.map((co,i)=>h('div',{class:'row2'},[
        h('input',{class:'nm', value:co.code, oninput:e=>co.code=e.target.value.toUpperCase()}),
        h('select',{onchange:e=>{ if(e.target.value==='pct'){ co.pct=co.pct||co.amount||10; delete co.amount; } else { co.amount=co.amount||co.pct||5; delete co.pct; } render(); }},
          [['pct','% off'],['amount','$ off']].map(([v,l])=>h('option',{value:v, selected:(co.pct!=null?'pct':'amount')===v},[l]))),
        h('input',{class:'sm',type:'number', value:co.pct!=null?co.pct:co.amount, oninput:e=>{ const n=Number(e.target.value)||0; if(co.pct!=null) co.pct=n; else co.amount=n; }}),
        h('button',{class:'danger', onclick:()=>removeCoupon(i)},['×'])
      ])));
      app.appendChild(h('div',{class:'panel'},[
        h('h2',{},['Coupon codes']),
        h('div',{class:'fld'},[ h('span',{class:'flab'},['Codes']), h('span',{class:'hint'},['add codes to replace the quick 10%/$5 buttons with named coupons customers type at checkout'])]),
        cRows, h('button',{onclick:addCoupon},['+ Add coupon'])
      ]));
    }
    // Staff & time clock
    const staff=cfg.staff||[];
    const staffRows=staffRowsEditor(removeStaff);
    const wc=cfg.welcome||{};
    const staffPanel=h('div',{class:'panel'},[
      h('h2',{},['Staff & time clock']),
      h('div',{class:'fld'},[ h('span',{class:'flab'},['People']), h('span',{class:'hint'},['each staffer clocks in with their PIN on a Time Clock station'])]),
      staffRows, h('button',{onclick:addStaff},['+ Add person']),
      approvalsEditor(),
      h('div',{class:'fld', style:'margin-top:10px'},[ h('span',{class:'flab'},['Clock-in message']), h('input',{class:'nm', style:'flex:1', value:wc.message||'', placeholder:'A friendly note staff see when they clock in', oninput:e=>setWelcome('message', e.target.value)}) ]),
      h('div',{class:'fld'},[ h('span',{class:'flab'},["Today's specials"]), h('span',{class:'hint'},['one per line — shown on the welcome screen'])]),
      h('textarea',{class:'nm', style:'width:100%;min-height:52px', placeholder:'Half-price muffins\nFree refills till noon', oninput:e=>setWelcome('specials', e.target.value)}, [ (wc.specials||[]).join('\n') ])
    ]);
    app.appendChild(staffPanel);
    // Flow preview
    app.appendChild(h('h2',{},['Your flow — click a workstation to configure it']));
    app.appendChild(flowPreview(cfg,true));
    // Workstations
    app.appendChild(h('h2',{},['Workstations']));
    const sChips=h('div',{class:'chips'}, cfg.stations.map((s,i)=>h('div',{class:'chip'+(selStation===i?' sel':''), onclick:()=>selectStation(i)},[ s.label, h('span',{class:'t'},[s.type]) ])));
    app.appendChild(sChips); app.appendChild(h('button',{onclick:addStation},['+ Add workstation']));
    if(selStation>=0 && cfg.stations[selStation]) app.appendChild(stationEditor(selStation));
    // Floor designer (only when a floor station exists) — drag tables to lay out the room
    if(cfg.stations.some(s=>s.type==='floor')){ app.appendChild(h('h2',{},['Floor plan — drag tables to arrange the room'])); app.appendChild(floorDesigner()); }
    // Items
    app.appendChild(h('h2',{},['Items & services — click one to set what follows it']));
    const iChips=h('div',{class:'chips'}, cfg.catalog.map((it,i)=>h('div',{class:'chip'+(selItem===i?' sel':''), onclick:()=>selectItem(i)},[ it.name, h('span',{class:'t'},['$'+it.price+(it.path&&it.path.length?' · '+it.path.length+' steps':'')]) ])));
    app.appendChild(iChips);
    app.appendChild(h('button',{onclick:addItem},['+ Add item']));
    app.appendChild(h('button',{onclick:()=>{ showImport=!showImport; render(); }, style:'margin-left:8px'},[showImport?'Close import':'⇪ Import items (CSV)']));
    if(showImport){
      app.appendChild(h('div',{class:'panel', style:'margin-top:10px'},[
        h('div',{class:'fld'},[ h('span',{class:'flab'},['Paste CSV']), h('span',{class:'hint'},['one item per line: name, price, category, barcode — a header row is detected and skipped'])]),
        h('textarea',{id:'csvBox', class:'nm', style:'width:100%;min-height:96px', placeholder:'Apple, 1.00, produce, 1001\nBanana, 0.50, produce, 1002'}, []),
        h('div',{style:'margin-top:8px'},[
          h('button',{class:'primary', onclick:()=>{ const n=importItemsCSV(document.getElementById('csvBox').value); flashItems(n, 'Imported', 'Nothing to import — check the format'); showImport=false; render(); }},['Import']),
          h('span',{class:'hint', style:'margin-left:10px'},['price defaults to 0, category to "item"; barcode is optional'])
        ])
      ]));
    }
    if(selItem>=0 && cfg.catalog[selItem]) app.appendChild(itemEditor(selItem));
    // Build
    app.appendChild(h('div',{style:'margin-top:18px'},[
      h('button',{class:'primary big', onclick:buildAndShow},['⬇ Build & download my POS']),
      h('button',{class:'big', onclick:buildAndShow},['Build it for me (defaults)']),
      h('button',{onclick:()=>{ step=1; render(); }},['← different business'])
    ]));
    return;
  }
