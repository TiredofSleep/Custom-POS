/* @backup @archive — files out of and into the shop: backup, restore, spreadsheets (src/pos/17-backup-and-files.js) */
/* ===================================== DATA & BACKUP ===================================== */
/* @archive — hands the user a file made in the browser, with no server involved */
function downloadFile(name, text, type){ const blob=new Blob([text],{type:type||"text/plain"}); const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),1000); }
/* @archive — quotes a value for CSV only when it contains a comma, quote or line break */
function csvCell(v){ v=(v==null?"":String(v)); return /[",\n]/.test(v) ? '"'+v.replace(/"/g,'""')+'"' : v; }
/* @archive — joins rows into CSV text with safe quoting; every export goes through it */
function csvRows(rows){ return rows.map(r=>r.map(csvCell).join(",")).join("\n"); }
/* @archive @import @parse — a CSV file as rows of cells, with quoted commas, quotes and line breaks inside a cell; empty rows are left out. packs/shared/import.js has the builder's */
function csvParse(text){ const rows=[]; let row=[], cell="", quoted=false; const s=String(text||"").replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n")+"\n";
  for(let i=0;i<s.length;i++){ const ch=s[i]; if(quoted){ if(ch!=='"') cell+=ch; else if(s[i+1]==='"'){ cell+='"'; i++; } else quoted=false; }
    else if(ch==='"' && !cell.trim()){ cell=""; quoted=true; } else if(ch===","){ row.push(cell); cell=""; } else if(ch==="\n"){ row.push(cell); cell=""; if(row.some(x=>x.trim())) rows.push(row); row=[]; } else cell+=ch; }
  if(quoted){ row.push(cell); rows.push(row); } return rows; }
/* @import @parse @money — an amount as people and spreadsheets write it ("$1,234.50", "3,50", "(5.00)"), or null when it is not one; packs/shared/import.js reads money the same way */
function readAmount(v){ let s=String(v==null?"":v).trim(), minus=/^\(.*\)$/.test(s)||/^[^\d]*-/.test(s); s=s.replace(/[^\d.,]/g,""); if(!/\d/.test(s)) return null;
  s=/,\d{1,2}$/.test(s) ? s.replace(/\./g,"").replace(",",".") : s.replace(/,/g,""); const n=Number(s); return isFinite(n) ? (minus?-1:1)*Math.round(n*100)/100 : null; }
/* @backup @archive — the whole shop's data as one readable file, wrapped with flow and date; restoreBackup reads it back */
function backupJSON(){ return JSON.stringify({ app:"customPOS", practice:PRACTICE.on||undefined, v:NEWER||DATA_NO, version:CUSTOMPOS_VERSION, flowId:flowId(), shopId:FLOW.shopId||undefined, shop:(FLOW.branding&&FLOW.branding.name)||"", exportedAt:new Date().toISOString(), data:loadDB() }, null, 2); }
/* @customer @archive — exports customers with points, gift and account balance in the column order importCustomersCSV expects */
function customersCSV(){ const cs=(loadDB().customers||[]); return csvRows([["name","phone","points","gift","balance"], ...cs.map(c=>[c.name||"",c.phone||"",c.points||0,c.gift||0,c.balance||0])]); }
/* @archive @money @report @tax — one day's sales for the bookkeeper, the same figures as the report: a row for each order that was sold or paid toward that day, with only what counted that day, and what was paid on it */
function salesCSV(day){ freshDB(); const d=n=>(n/100).toFixed(2), said=e=>(e.account?"house account ":"")+e.type+(e.t&&e.t.deposit?" deposit":"")+":"+d(e.cents);
  return csvRows([["order","ordered","time","status","items","sales","tax","tip","round_up","gift_cards_sold","older_balance","total","payments","paid_too_much"],
    ...daySales(day).rows.map(x=>x.r ? [x.r.number, dayOf(x.r.ts), timeOf(x.r), statusWord(x.r), x.r.lines.map(l=>l.qty+"x "+l.name).join("; "), d(x.part.net), d(x.part.tax), d(x.part.tip), d(x.part.up), d(x.part.gift), "0.00", d(Object.values(x.part).reduce((s,n)=>s+n,0)-x.part.over), x.came.map(said).join("; "), d(x.part.over)]
      : ["","",hmOf(x.p.ts),"house account",x.c.name||x.c.phone,"0.00","0.00","0.00","0.00","0.00",d(x.old),d(x.old),"house account "+x.p.type+":"+d(x.old),"0.00"])]); }
/* @catalog @archive @inventory — exports the item list with barcode, taxable flag, on-hand and reorder point */
function catalogCSV(){ return csvRows([["name","price","category","barcode","taxable","on_hand","reorder_at"],
  ...FLOW.catalog.map(i=>[i.name, i.price, i.category||"", i.barcode||"", i.taxable!==false, tracksStock(i)?stockOnHand(i):"", i.reorderAt!=null?i.reorderAt:""])]); }
/* @customer @import — adds or updates customers from a CSV file and returns the count: by phone and name; a fuller name renames the person, a different name at a known number is someone new, so nobody's balance is overwritten; an amount that cannot be read leaves what was there and is counted in importCustomersCSV.unread */
function importCustomersCSV(text){ freshDB(); let n=0, unread=0; const num=(c,k,v)=>{ if(v===undefined||v==="") return; const x=readAmount(v); if(x===null) unread++; else if(x!==(+c[k]||0) || c[k]==null) custStart(c, k, x); };
  const rows=csvParse(text).map(r=>r.map(s=>s.trim())).filter((c,i)=>!(i===0 && /name/i.test(c[0]) && /phone/i.test(c[1]||"")) && (c[0]||c[1]));
  rows.forEach(c=>{ const name=c[0], phone=c[1]||""; let cust;
    if(!phone) cust=(DB.customers||[]).find(x=>custKey(x)===custKey({name}));
    else { const at=atPhone(phone, name); cust=at.hit; if(!name && !cust && at.all.length) return; }   // a number several people share and no name: nobody to give it to
    if(!cust){ cust={phone, name:name||phone}; DB.customers.push(cust); }
    else if(name && name!==cust.name){ cust.id=custKey(cust); cust.name=name; }
    num(cust,"points",c[2]); num(cust,"gift",c[3]); num(cust,"balance",c[4]); n++; });
  importCustomersCSV.unread=unread; saveDB(DB); return n; }
/* @archive — the shop's name made safe for use in download file names */
function slug(){ return (FLOW.branding.name||"custompos").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""); }
/* @backup @validate @identity — whose backup a file is, how old, and how much is in it, beside what is here now */
function backupSays(text){ let o=null; try{ o=JSON.parse(text); }catch(e){} const d=o&&o.data?o.data:o||{}, n=(l, w)=>{ const k=Array.isArray(l)?l.length:0; return k+" "+w+(k===1?"":"s"); }, name=(o&&o.shop)||(d.shop&&d.shop.name)||"a shop it does not name", at=o&&o.exportedAt?new Date(o.exportedAt):null, now=loadDB(); return "This is a backup of "+name+(at&&!isNaN(at)?" from "+dayOf(at.getTime())+" "+hmOf(at.getTime()):", and it does not say when it was made")+". It holds "+n(d.records, "order")+" and "+n(d.customers, "customer")+"; "+now.records.length+" are here now, with "+n(now.customers, "customer")+"."; }
/* @backup @storage @validate — replaces all data on this device from a backup file, refusing a newer kind of data, another shop's, and anything without a records list; no edit stamps, no hub push */
function restoreBackup(text, same){ const obj=JSON.parse(text); const db=obj&&obj.data?obj.data:obj; if(!db||!Array.isArray(db.records)) throw new Error("not a customPOS backup"); if(obj.practice && !PRACTICE.on) throw Object.assign(new Error("This file is from practice, not from the real shop. Nothing was changed."), { say:true });
  if(Math.max(+obj.v||0, +db.v||0)>DATA_NO) throw Object.assign(new Error("This backup was made by a newer version of the register. Open the newer file first."), { say:true }); const whose=obj.shopId||(db.shop&&db.shop.id), name=obj.shop||(db.shop&&db.shop.name)||"another shop";
  const known=!whose || !FLOW.shopId || whose===FLOW.shopId || whose===dataId() || localStorage.getItem("custompos_shop_"+whose)===dataId();   // the file may have been made again: this shop's orders keep the name they had
  if(!same && (!known || (obj.flowId && obj.flowId!==flowId() && name!==FLOW.branding.name && !(whose && known)))) throw Object.assign(new Error("This is a backup of "+name+", not of "+(FLOW.branding.name||"this shop")+". Nothing was changed."), { say:true, other:name });
  const had=loadDB(), key=a=>[a.ts,a.type||a.action,a.detail||a.label,a.order].join("|"), both=(x,y)=>{ const m=new Map(); (x||[]).concat(y||[]).forEach(a=>m.set(key(a),a)); return [...m.values()].sort((a,b)=>(a.ts||0)-(b.ts||0)); };   // who did what is never undone by an older copy
  db.activity=both(db.activity, had.activity); db.approvals=both(db.approvals, had.approvals); db.seq=Math.max(+db.seq||0, +had.seq||0); SPACE.held=null; persistDB(db); DB=loadDB(); logActivity("admin", "an older copy was put back from a file: "+db.records.length+" orders, where "+(had.records||[]).length+" were"); }
// install-as-app: brand the manifest + theme with the business so "Add to Home Screen" shows the shop's name/color
let __installReady=false;
/* @install @startup — gives the page the shop's own app name, colour and letter icon for Add to Home Screen; runs once per load */
function setupInstall(){
  if(__installReady) return; __installReady=true;
  const name=FLOW.branding.name||"customPOS", color=FLOW.branding.brandColor||"#1f6feb";
  const tc=document.getElementById("themeColor"); if(tc) tc.content=color;
  const at=document.createElement("meta"); at.name="apple-mobile-web-app-title"; at.content=name; document.head.appendChild(at);
  const letter=(name.trim()[0]||"C").toUpperCase();
  const svg="<svg xmlns='http://www.w3.org/2000/svg' width='512' height='512'><rect width='512' height='512' rx='96' fill='"+color+"'/><text x='256' y='352' font-family='sans-serif' font-size='300' font-weight='bold' fill='#fff' text-anchor='middle'>"+letter+"</text></svg>";
  const icon="data:image/svg+xml,"+encodeURIComponent(svg);
  const manifest={ name, short_name:name.slice(0,12), display:"standalone", start_url:".", background_color:"#0f1115", theme_color:color, icons:[{src:icon, sizes:"any", type:"image/svg+xml"}] };
  const link=document.createElement("link"); link.rel="manifest"; link.href=URL.createObjectURL(new Blob([JSON.stringify(manifest)],{type:"application/manifest+json"})); document.head.appendChild(link);
  const ai=document.createElement("link"); ai.rel="apple-touch-icon"; ai.href=icon; document.head.appendChild(ai);
}
