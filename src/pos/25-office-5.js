/* @report @audit @backup — the Office screen, part 5 of 5: approvals, ID checks, commission, what to watch, the activity log, and backups (src/pos/25-office-5.js) */
  if((DB.approvals||[]).length){ const ac=document.createElement("div"); ac.className="card"; ac.innerHTML="<div class='row'><b>Approvals (audit)</b></div>";
    DB.approvals.slice(-8).reverse().forEach(a=>{ const row=document.createElement("div"); row.className="line"; row.innerHTML="<span>"+factsEsc(timeOf(a))+" · "+factsEsc(a.action)+" — "+factsEsc(a.label||"")+(a.why?" <small class='muted'>"+factsEsc(a.why)+"</small>":"")+"</span><span class='spacer'></span><span class='muted'>by "+factsEsc(a.by)+"</span>";   /* skeptic 11/1: a name from the hub is text, here too */ ac.appendChild(row); }); app.appendChild(ac); }
  // ---- ID checks (audit): defensible record of every age-restricted sale that was verified ----
  { const idlog=(DB.ageLog||[]).filter(a=>a.day===todayStr());
    if(idlog.length){ const ic=document.createElement("div"); ic.className="card"; ic.innerHTML="<div class='row'><b>ID checks (audit)</b> <span class='pill'>"+idlog.length+" today</span></div>";
      idlog.slice(-8).reverse().forEach(a=>{ const row=document.createElement("div"); row.className="line"; row.innerHTML="<span>"+factsEsc(a.at)+" · #"+factsEsc(a.number)+" — verified "+factsEsc(a.req)+"+</span><span class='spacer'></span><span class='muted'>"+factsEsc(a.station||"")+"</span>"; ic.appendChild(row); }); app.appendChild(ic); } }
  // ---- commission (only when the trade pays commission) ----
  const pct=(FLOW.commission&&FLOW.commission.pct)||0;
  if(FLOW.performers){
    const per=sales.staff;   // any line a performer did is commissionable, when it is paid for
    Object.keys(per).forEach(n=>{ const d=per[n]; const comm=+(d.svc*pct/100).toFixed(2); const c=document.createElement("div"); c.className="card";
      c.innerHTML="<div class='row'><b>"+factsEsc(n)+"</b></div>"
        +"<div class='line'><span>Commissioned sales</span><span class='spacer'></span><span>"+money(d.svc)+"</span></div>"
        +"<div class='line'><span>Commission ("+pct+"%)</span><span class='spacer'></span><span>"+money(comm)+"</span></div>"
        +"<div class='line'><span>Tips</span><span class='spacer'></span><span>"+money(d.tips)+"</span></div>"
        +"<div class='line'><b>Take-home</b><span class='spacer'></span><b>"+money(comm+d.tips)+"</b></div>";
      app.appendChild(c); });
  }
  // ---- watch: the theft-sensitive actions summarized by count, dollars, and staff (sourced from the activity log) ----
  { const dayAct=logLines(day);
    const watchTypes=[["refund","Refunds"],["void","Voids (removed before sending)"],["override","Price overrides"],["discount","Discounts"]];
    if(watchTypes.some(([t])=>dayAct.some(a=>a.type===t))){
      const w=document.createElement("div"); w.className="card";
      w.innerHTML="<div class='row'><b>Watch — voids, refunds &amp; overrides</b></div>"
        +"<div class='muted' style='margin:2px 0 8px'>The theft-sensitive actions "+(isToday?"today":"on "+day)+", by count, dollars, and staff. Unusual patterns stand out.</div>";
      watchTypes.forEach(([t,label])=>{ const evs=dayAct.filter(a=>a.type===t); if(!evs.length) return;
        const sum=evs.reduce((s,a)=>s+(a.amt||0),0);
        const byStaff={}; evs.forEach(a=>{ const who=a.staff||"—"; byStaff[who]=(byStaff[who]||0)+1; });
        const parts=Object.keys(byStaff).map(k=>factsEsc(k)+" ×"+byStaff[k]).join(", ");
        const row=document.createElement("div"); row.className="line";
        row.innerHTML="<span><b>"+label+"</b> <span class='muted'>"+parts+"</span></span><span class='spacer'></span><span>"+evs.length+(sum>0.0001?" · "+money(sum):"")+"</span>";
        w.appendChild(row); });
      app.appendChild(w);
    } }
  // ---- activity log (audit trail): every meaningful action, filterable + exportable — the theft-watch record ----
  { const allDay=logLines(day);
    const cats={ all:"All", money:"Money", override:"Overrides & voids", access:"ID & staff", admin:"Approvals & stock" };
    const shown=allDay.filter(a=> activityFilter==="all" || (ACT_CAT[a.type]||"admin")===activityFilter);
    const al=document.createElement("div"); al.className="card";
    al.innerHTML="<div class='row'><b>Activity log</b> <span class='pill'>"+allDay.length+(isToday?" today":" on "+day)+"</span></div>"
      +"<div class='muted' style='margin:2px 0 8px'>Every order, payment, override, void, refund, discount, ID check, stock change and clock event — who, what, when, where.</div>";
    const chips=document.createElement("div"); chips.className="opts"; chips.style.marginBottom="8px";
    Object.keys(cats).forEach(k=>{ const bb=document.createElement("button"); if(activityFilter===k) bb.className="sel"; bb.textContent=cats[k]; bb.onclick=()=>{ activityFilter=k; render(); }; chips.appendChild(bb); });
    al.appendChild(chips);
    if(!shown.length){ const e=document.createElement("div"); e.className="muted"; e.textContent="No matching activity "+(isToday?"today":"on "+day)+"."; al.appendChild(e); }
    else { shown.slice(-60).reverse().forEach(a=>{ const row=document.createElement("div"); row.className="line"; row.style.fontSize="13px";
        /* skeptic 11/1: every part is drawn as text — a staff name from the hub (anyone with "employees" may write one) ran as script here */
        row.innerHTML="<span><span class='muted'>"+factsEsc(timeOf(a))+"</span> <span class='pill'>"+factsEsc(a.type)+"</span> "+factsEsc(a.detail)+(a.order!=null?" <span class='muted'>#"+factsEsc(a.order)+"</span>":"")+"</span>"
          +"<span class='spacer'></span><span class='muted'>"+factsEsc([a.staff,a.station,a.device&&a.device!==a.station?"sent by "+a.device:""].filter(Boolean).join(" · "))+"</span>"; al.appendChild(row); }); }
    const exp=document.createElement("button"); exp.textContent="⬇ Activity "+day+" (CSV)"; exp.style.marginTop="8px"; exp.onclick=()=>downloadFile(slug()+"-activity-"+day+".csv", activityCSV(day), "text/csv"); al.appendChild(exp);
    app.appendChild(al); }
  // ---- data & backup: your data is yours — take it out any time, restore it any time ----
  const bk=document.createElement("div"); bk.className="card"; bk.innerHTML="<div class='row'><b>Data &amp; backup</b></div>"
    +"<div class='muted' style='margin:2px 0 10px'>Your data lives only in this file (plus your optional hub). Back it up regularly — it's plain, portable, and yours.</div>";
  const ver=document.createElement("div"); ver.className="muted"; ver.style.marginBottom="8px"; ver.textContent="This register is version "+CUSTOMPOS_VERSION+(window.CUSTOMPOS_BUILD&&window.CUSTOMPOS_BUILD.builtAt?", in a file made "+window.CUSTOMPOS_BUILD.builtAt:"")+". "; const what=document.createElement("a"); what.href="https://github.com/TiredofSleep/Custom-POS/blob/main/JOURNAL.md"; what.target="_blank"; what.rel="noopener"; what.textContent="What changed"; ver.appendChild(what); bk.appendChild(ver);
  const mkBtn=(label,fn,cls)=>{ const b=document.createElement("button"); if(cls) b.className=cls; b.textContent=label; b.style.margin="0 8px 8px 0"; b.onclick=fn; return b; };
  bk.appendChild(mkBtn("⬇ Backup (JSON)", ()=>{ downloadFile(slug()+"-backup-"+todayStr()+".json", backupJSON(), "application/json"); freshDB(); DB.lastBackup=Date.now(); saveDB(DB); render(); }, "primary"));
  const days=moveDays(); if(days && !MOVE.on) bk.appendChild(mkBtn("⬇ Move old orders to a file ("+oldOrders(days).length+")", ()=>{ downloadFile(slug()+"-backup-"+todayStr()+".json", backupJSON(), "application/json"); MOVE.on=true; render(); }));
  if(!FACTS.on && !PRACTICE.on) bk.appendChild(mkBtn("Practise on a copy", ()=>PRACTICE.start())); { const old=PRACTICE.before(); if(old) bk.appendChild(mkBtn("⬇ As it was before version "+old.to+" ("+dayOf(old.at)+")", ()=>PRACTICE.saveBefore())); }
  bk.appendChild(mkBtn("⬇ Customers (CSV)", ()=>downloadFile(slug()+"-customers.csv", customersCSV(), "text/csv")));
  bk.appendChild(mkBtn("⬇ Catalog (CSV)", ()=>downloadFile(slug()+"-catalog.csv", catalogCSV(), "text/csv")));
  bk.appendChild(mkBtn("⬇ Sales "+day+" (CSV)", ()=>downloadFile(slug()+"-sales-"+day+".csv", salesCSV(day), "text/csv")));
  const fileBtn=(label,id,accept,handler)=>{ const l=document.createElement("label"); l.textContent=label; l.className="btn"; l.style.cssText="display:inline-block;padding:9px 15px;margin:0 8px 8px 0;border:1px solid var(--line);border-radius:8px;cursor:pointer";
    const inp=document.createElement("input"); inp.type="file"; inp.accept=accept; inp.id=id; inp.style.display="none"; inp.onchange=e=>{ const f=e.target.files[0]; if(!f) return; const rd=new FileReader(); rd.onload=()=>handler(rd.result); rd.readAsText(f); }; l.appendChild(inp); return l; };
  if(MOVE.on && days){ const box=document.createElement("div"); box.className="mgroup"; box.id="moveBox"; box.innerHTML="<div class='lbl'>Move old orders</div><div>1. A file with everything was just sent to your downloads. Put it somewhere safe. 2. Pick that file here, so it can be checked. Only then are finished orders nobody has touched for "+days+" days taken off this computer.</div>";
    box.appendChild(fileBtn("Pick the file and move them", "moveFile", ".json,application/json", txt=>{ let f=null; try{ f=JSON.parse(txt); f=f.data||f; }catch(e){} if(!f || !Array.isArray(f.records)){ flash("That is not a backup file of this register"); return; } const go=()=>{ const n=moveOut(days, f), left=moveOut.left; if(!n){ flash(SYNC.on?"Nothing was moved. The hub or that file does not have these orders yet":"Nothing was moved. That file does not have these orders as they are now"); return false; } MOVE.on=false; flash(n+" old orders moved"+(left?". "+left+" stay, because the file"+(SYNC.on?" or the hub":"")+" does not have them as they are now":"")); }; if(needsApproval("data")) withApproval("data", "Move old orders off this computer", go); else { go(); render(); } }));
    box.appendChild(mkBtn("Cancel", ()=>{ MOVE.on=false; render(); })); bk.appendChild(box); }
  bk.appendChild(fileBtn("⬆ Restore backup", "restoreFile", ".json,application/json", txt=>{ const says=backupSays(txt), go=()=>{ try{ const was=loadDB(), keep=backupJSON(); try{ restoreBackup(txt); }catch(e){ if(!e.other) throw e; if(!confirm("This backup was made by "+e.other+", and this is "+(FLOW.branding.name||"a shop without a name")+". Is it the same shop? Only then put it back.")){ flash(e.message); return false; } restoreBackup(txt, true); } if(was.records.length+was.customers.length) downloadFile(slug()+"-before-restore-"+todayStr()+".json", keep, "application/json"); flash("Backup restored"); }catch(err){ flash(err.say?err.message:"Not a valid backup file"); return false; } }; if(needsApproval("data")) withApproval("data", says+" Put it back? It replaces everything on this computer. What is here now is saved to a file first", go); else if(confirm("Restore this backup? "+says+" It replaces the current data on this device. What is here now is saved to a file first.")){ go(); render(); } }));
  bk.appendChild(fileBtn("⬆ Import customers (CSV)", "importCustFile", ".csv,text/csv", txt=>withApproval("data", "Bring in a customer list. It can change what people owe", ()=>{ const n=importCustomersCSV(txt); if(n) logActivity("admin", "a customer list was brought in: "+n+" customer"+(n>1?"s":"")); const bad=importCustomersCSV.unread; flash(n?("Imported "+n+" customer"+(n>1?"s":"")+(bad?". "+bad+" amount"+(bad>1?"s":"")+" could not be read and "+(bad>1?"were":"was")+" left alone":"")):"No rows imported"); if(!n) return false; })));
  app.appendChild(bk);
}

