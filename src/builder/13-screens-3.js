/* @wizard @screen — drawing the wizard, part 3 of 3: the download (src/builder/13-screens-3.js) */
  if(step===3){
    app.appendChild(h('div',{class:'step'},['Step 3 of 3']));
    app.appendChild(h('h2',{},['Your POS is ready']));
    const p=h('div',{class:'panel'},[ h('b',{},[cfg.branding.name]), ' — one self-contained file, yours to own.', flowPreview(cfg,false),
      h('a',{class:'dl', id:'dlPos'},[h('button',{class:'primary big'},['⬇ Download your POS (one file)'])]),
      h('a',{class:'dl', id:'dlMd'},[h('button',{class:'big'},['⬇ Download CLAUDE.md (your Claude Code guide)'])]),
      h('h2',{},['Live preview — your actual POS']) ]);
    app.appendChild(p);
    if(guide.deploy){ const raw=DEPLOY_NOTE[guide.deploy]||DEPLOY_NOTE.one;
      const plain=raw.replace(/\*\*(.+?)\*\*/g,'$1').replace(/`([^`]+)`/g,'$1');
      app.appendChild(h('div',{class:'panel'},[ h('h2',{},['How to run it']), h('div',{}, [plain]),
        h('div',{class:'hint', style:'margin-top:6px'},['This is written into your CLAUDE.md too, so Claude Code can set it up with you.']) ])); }
    app.appendChild(h('iframe',{id:'preview'}));
    app.appendChild(h('button',{onclick:()=>{ step=2; render(); }},['← keep editing']));
    app.appendChild(h('button',{onclick:()=>{ step=1; tradeKey=null; render(); }},['start over']));
    if(window.__build){
      const dlPos=document.getElementById('dlPos'); dlPos.href=blobUrl(window.__build.html,'text/html'); dlPos.download=(cfg.branding.name.replace(/\W+/g,'-')||'my')+'-pos.html';
      const dlMd=document.getElementById('dlMd'); dlMd.href=blobUrl(window.__build.claudeMd,'text/markdown'); dlMd.download='CLAUDE.md';
      document.getElementById('preview').srcdoc=window.__build.html;
    }
    return;
  }
}
// deep-link: builder.html?guided (or ?start=guided) drops a first-timer straight into the interview
var __tm=(location.search.match(/[?&]trade=([a-z0-9]+)/i)||[])[1];
if(__tm && TEMPLATES[__tm]) chooseTrade(__tm);
else if(/[?&](guided|start=guided)(=|&|$)/.test(location.search)) startGuide();
else render();
