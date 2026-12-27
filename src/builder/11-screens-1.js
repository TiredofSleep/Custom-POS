/* @wizard @screen — drawing the wizard, part 1 of 3: the guided questions and your data (src/builder/11-screens-1.js) */
/* ---- render ---- */
/* @screen @wizard @builder — redraws the whole builder for the current step: guided questions, data import, editor, or download with live preview */
function render(){
  const app=document.getElementById('app'); app.innerHTML="";
  // ---- guided interview (opt-in from step 1) — plain-language questions for a non-technical owner ----
  if(step==='guide'){
    app.appendChild(h('div',{class:'step'},['Guided setup · '+gstep+' of 6']));
    const cont=(label,to)=>h('button',{class:'primary big', onclick:()=>{ gstep=to; render(); }},[label||'Continue →']);
    const back=(to)=>h('button',{onclick:()=>{ gstep=to; render(); }},['← back']);
    if(gstep===1){
      app.appendChild(h('h2',{},['First — what kind of business is this?']));
      app.appendChild(h('p',{class:'hint'},['Pick the closest match; you can change anything later.']));
      app.appendChild(h('div',{class:'cards'}, Object.keys(TEMPLATES).map(k=>{ const t=TEMPLATES[k];
        return h('button',{class:'trade'+(tradeKey===k?' on':''), onclick:()=>guideTrade(k)},[ h('b',{},[t.label]), h('small',{},[t.blurb]) ]); })));
      if(tradeKey) app.appendChild(h('div',{style:'margin-top:12px'},[cont('Continue →',2)]));
      return;
    }
    if(gstep===2){
      app.appendChild(h('h2',{},['What should we call it?']));
      app.appendChild(h('div',{class:'panel'},[
        h('div',{class:'fld'},[ h('span',{class:'flab'},['Business name']), h('input',{id:'gName', class:'nm', style:'flex:1', value:cfg.branding.name, oninput:e=>cfg.branding.name=e.target.value||cfg.branding.name}) ]),
        h('div',{class:'fld'},[ h('span',{class:'flab'},['Brand color']), h('input',{type:'color', value:cfg.branding.brandColor, oninput:e=>cfg.branding.brandColor=e.target.value}) ]) ]));
      app.appendChild(h('div',{},[ back(1), ' ', cont('Continue →',3) ]));
      return;
    }
    if(gstep===3){
      app.appendChild(h('h2',{},['What do you sell?']));
      app.appendChild(h('p',{class:'hint'},['We started you with examples — change them to your real items and prices, add more, or paste your whole list.']));
      const irows=h('div',{}, cfg.catalog.map((it,i)=>h('div',{class:'row2'},[
        h('input',{class:'nm', value:it.name, oninput:e=>it.name=e.target.value}),
        h('span',{class:'muted'},['$']), h('input',{class:'sm',type:'number',step:'0.01', value:it.price, oninput:e=>it.price=Number(e.target.value)||0}),
        h('input',{class:'sm', value:it.category||'', placeholder:'category', oninput:e=>it.category=e.target.value}),
        h('button',{class:'danger', onclick:()=>{ cfg.catalog.splice(i,1); render(); }},['×']) ])));
      app.appendChild(h('div',{class:'panel'},[
        h('div',{class:'fld'},[ h('span',{class:'flab'},['Your items']), h('span',{class:'hint'},['name · price · a category like "drink" or "service" (a downloaded POS groups by category)'])]),
        irows,
        h('button',{onclick:()=>{ cfg.catalog.push({id:uid(), name:'New item', price:0, category:'item', path:[]}); render(); }},['+ Add item']),
        h('button',{style:'margin-left:8px', onclick:()=>{ guide.showPaste=!guide.showPaste; render(); }},[guide.showPaste?'Close paste':'⇪ Paste a list']),
        h('button',{style:'margin-left:8px', onclick:()=>{ dataFrom='guide'; step='data'; render(); }},['⇪ Bring from another POS']),
        guide.showPaste ? h('div',{style:'margin-top:10px'},[
          h('div',{class:'hint'},['one per line: name, price, category — e.g. "Coffee, 3.50, drink"']),
          h('textarea',{id:'gPaste', class:'nm', style:'width:100%;min-height:88px', placeholder:'Coffee, 3.50, drink\nMuffin, 2.75, food'}, []),
          h('button',{class:'primary', style:'margin-top:8px', onclick:()=>{ const n=importItemsCSV(document.getElementById('gPaste').value); flashItems(n, 'Added', 'Nothing to add — check the format'); guide.showPaste=false; render(); }},['Add these'])
        ]) : null
      ]));
      app.appendChild(h('div',{style:'margin-top:8px'},[ back(2), ' ', cont('Continue →',4) ]));
      return;
    }
    if(gstep===4){
      app.appendChild(h('h2',{},['Who works here?']));
      app.appendChild(h('div',{class:'cards'},[
        h('button',{class:'trade'+(guide.team===false?' on':''), onclick:()=>guideTeam(false)},[h('b',{},['Just me']), h('small',{},['No time clock or scheduling — keep it simple.'])]),
        h('button',{class:'trade'+(guide.team===true?' on':''), onclick:()=>guideTeam(true)},[h('b',{},['I have a team']), h('small',{},['Time clock, fair scheduling, a worker portal, and a safety line — all on.'])]) ]));
      if(guide.team){
        const rows=staffRowsEditor(i=>{ cfg.staff.splice(i,1); render(); });
        app.appendChild(h('div',{class:'panel'},[
          h('h2',{},['Your team']),
          h('div',{class:'fld'},[h('span',{class:'flab'},['People']), h('span',{class:'hint'},['name · a PIN they clock in with · hourly wage · role (owners and managers say yes to refunds and discounts)'])]),
          rows, h('button',{onclick:addStaff},['+ Add person']),
          h('div',{class:'fld', style:'margin-top:10px'},[ h('span',{class:'flab'},['Tips']), h('button',{class:pay().tipPool?'on':'', onclick:()=>toggleTipPool()},['pool tips by hours (fair split)']) ]),
          approvalsEditor() ]));
      }
      if(guide.team!=null) app.appendChild(h('div',{style:'margin-top:8px'},[ back(3), ' ', cont('Continue →',5) ]));
      return;
    }
    if(gstep===5){
      app.appendChild(h('h2',{},['How do people pay?']));
      app.appendChild(h('div',{class:'panel'},[
        h('div',{class:'fld'},[ h('span',{class:'flab'},['Take']),
          h('button',{class:'on'},['cash']),
          h('button',{class:hasTender('card')?'on':'', onclick:()=>toggleTender('card')},['cards']),
          h('button',{class:pay().tip?'on':'', onclick:()=>toggleTip()},['tips']),
          h('button',{class:cfg.endpoints.notify?'on':'', onclick:()=>toggleNotify()},['text customers when ready']),
          cfg.endpoints.notify ? h('button',{class:cfg.endpoints.notify.auto?'on':'', onclick:()=>toggleAutoText()},['send it by itself']) : null ]),
        hasTender('card') ? h('div',{class:'hint'},['Heads up: "cards" records a card sale — it doesn\'t charge the card yet. Connect a processor later (see docs/PAYMENTS-MODULE.md) to actually run cards; cash works fully today.']) : null,
        cfg.endpoints.notify ? h('div',{class:'fld'},[ h('span',{class:'flab'},['Ready message']), h('input',{class:'nm', style:'flex:1', value:cfg.endpoints.notify.template, oninput:e=>cfg.endpoints.notify.template=e.target.value, placeholder:'Hi {name}, your order #{number} at {biz} is ready.'}) ]) : null,
        cfg.endpoints.notify ? h('div',{class:'hint'},[cfg.endpoints.notify.auto ? 'One text goes out two minutes after an order is marked ready. This needs your own small server and a Twilio account (docs/SETUP.md has the steps). Until then it writes the message and you send it from your own phone.' : 'Your POS writes this message, and you send it from your own phone.']) : null,
        cfg.endpoints.notify ? h('div',{class:'hint'},['{name} {number} {biz} get filled in automatically'+((cfg.endpoints.payment&&cfg.endpoints.payment.deposit)?' — and {balance} shows what they still owe at pickup.':'.')]) : null,
        h('div',{class:'fld'},[ h('span',{class:'flab'},['Sales tax %']), h('input',{class:'sm',type:'number',step:'0.01', value:(cfg.endpoints.tax&&(cfg.endpoints.tax.rate*100))||'', placeholder:'0', onchange:e=>setTax(taxPct(e.target, (cfg.endpoints.tax||{}).rate))}), h('span',{class:'hint'},['leave blank if you don\'t charge sales tax']) ]),
        saleRuleRow(),
        (cfg.endpoints.tax && ((cfg.stations||[]).some(s=>s.type==='route') || (cfg.endpoints.tax.zones&&cfg.endpoints.tax.zones.length))) ? taxZonesEditor() : null ]));
      app.appendChild(h('div',{},[ back(4), ' ', cont('Continue →',6) ]));
      return;
    }
    if(gstep===6){
      app.appendChild(h('h2',{},['Last thing — how will you run it?']));
      app.appendChild(h('div',{class:'cards'},[
        h('button',{class:'trade'+(guide.deploy==='one'?' on':''), onclick:()=>{ guide.deploy='one'; render(); }},[h('b',{},['Just one computer']), h('small',{},['Everything on that device. Free. Export a backup any time.'])]),
        h('button',{class:'trade'+(guide.deploy==='several'?' on':''), onclick:()=>{ guide.deploy='several'; render(); }},[h('b',{},['Several computers']), h('small',{},['A small rented server keeps them in step. A few dollars a month.'])]),
        h('button',{class:'trade'+(guide.deploy==='backup'?' on':''), onclick:()=>{ guide.deploy='backup'; render(); }},[h('b',{},['…and off-site backup']), h('small',{},['The hub, plus notes on copying its data to a second place. You set that step up.'])]) ]));
      app.appendChild(h('p',{class:'hint', style:'margin-top:10px'},['However you run it: your POS works offline on your own device (cash sales need no internet), your data lives with you, and you can export a backup any time. It\'s one file — keep a copy somewhere safe.']));
      /* Stage 2 (docs/V2-MODULAR-IMPORT.md): several stations run the time clock on the v2 engine — every punch on every station, through one hub */
      if(guide.deploy==='several' || guide.deploy==='backup'){
        const hubIn=h('input',{id:'guideHub', placeholder:'https://hub.example (you can add it later)', value: guide.hub||'', style:'display:block;width:100%;max-width:420px;margin-top:4px'});
        hubIn.oninput=()=>{ guide.hub=hubIn.value.trim(); };
        app.appendChild(h('div',{class:'card', style:'margin-top:10px'},[ h('b',{},['Your shop\'s web address']),
          h('p',{class:'hint'},['The address your devices will open, for example https://pos.yourshop.com. Pick it now and set up the server after. You can leave it blank and fill it in later.']), hubIn ]));
      }
      if(guide.deploy) app.appendChild(h('div',{style:'margin-top:12px'},[ back(5), ' ', h('button',{class:'primary big', onclick:guideFinish},['✨ Build my POS']) ]));
      return;
    }
    return;
  }
  if(step==='data'){
    app.appendChild(h('div',{class:'step'},['Bring your data — switch from your old system']));
    app.appendChild(h('h2',{},['Move your data into this build']));
    if(!HI()){
      app.appendChild(h('p',{class:'hint'},['The import tool didn\'t load. Serve the builder over http (so packs/shared/import.js loads), or use the standalone build (node build.js).']));
      app.appendChild(h('div',{style:'margin-top:12px'},[ h('button',{onclick:()=>{ step=dataFrom; render(); }},['← back']) ]));
      return;
    }
    app.appendChild(h('p',{class:'hint'},['Export a CSV from whatever you use now (Square, Clover, SPOT/Xplor, a spreadsheet — anything). We match the columns no matter what they\'re named; check them, then apply. ',
      h('b',{},['Everything stays in your browser — nothing is uploaded.'])]));
    DATA_ORDER.forEach(function(e){
      const panel=h('div',{class:'panel'},[
        h('h2',{style:'text-transform:none;font-size:15px;color:var(--ink)'},[ DATA_TITLE[e], h('span',{class:'pill', id:'d-count-'+e, style:'margin-left:8px'},['not started']) ]),
        h('p',{class:'hint', style:'margin:0 0 8px'},[DATA_HINT[e]]),
        h('textarea',{id:'d-text-'+e, class:'nm', style:'width:100%;min-height:80px;font:12.5px ui-monospace,Menlo,Consolas,monospace', placeholder:'Paste your exported '+DATA_TITLE[e].toLowerCase()+' CSV here…',
          /* @import @input — as a CSV is typed or pasted, stores it and guesses the columns afresh, dropping any column choices made by hand */
          oninput:function(ev){ dataState[e].text=ev.target.value; dataRecompute(e,true); }}, [dataState[e].text||'']),
        h('div',{style:'margin-top:6px'},[ fileToText('Choose a CSV file…', 'd-file-'+e, function(txt){ dataState[e].text=txt; var ta=document.getElementById('d-text-'+e); if(ta) ta.value=txt; dataRecompute(e,true); }) ]),
        h('div',{class:'maps', id:'d-maps-'+e, style:'display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-top:10px'}),
        h('div',{class:'hint', id:'d-report-'+e, style:'margin-top:8px'}),
        h('div',{id:'d-warn-'+e, style:'display:none;margin-top:6px;font-size:12.5px;color:#e3b341;background:#2a2305;border-radius:8px;padding:7px 10px;max-height:110px;overflow:auto'}),
        h('div',{id:'d-prev-'+e, style:'margin-top:8px'})
      ]);
      app.appendChild(panel);
    });
    app.appendChild(h('div',{style:'margin-top:16px'},[
      h('button',{class:'primary big', onclick:applyImportedData},['✓ Bring this into my build']),
      h('button',{onclick:()=>{ step=dataFrom; selStation=-1; selItem=-1; render(); }},['← back'])
    ]));
    DATA_ORDER.forEach(function(e){ dataRecompute(e,false); });   // restore maps/report/preview from any stored text
    return;
  }
