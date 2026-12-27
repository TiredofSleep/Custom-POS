/* @render @builder — making elements, new ids, and picking a file (src/builder/01-small-helpers.js) */
/* tiny DOM helper */
/* @render @builder — tiny element maker the whole page is built with; the html attribute is set raw, so callers must escape it, string children are safe text */
function h(tag, attrs, kids){ const e=document.createElement(tag); if(attrs) for(const k in attrs){ if(k==='class') e.className=attrs[k]; else if(k==='html') e.innerHTML=attrs[k]; else if(k.slice(0,2)==='on') e[k.toLowerCase()]=attrs[k]; else if(k==='style') e.style.cssText=attrs[k]; else if(e[k]!==undefined && k!=='list') e[k]=attrs[k]; else e.setAttribute(k,attrs[k]); } (kids||[]).forEach(c=>{ if(c==null) return; e.appendChild(typeof c==='string'?document.createTextNode(c):c); }); return e; }
/* @builder @identity — random short id for new items, stations, tables and staff; not checked for clashes */
const uid = () => 'x'+Math.random().toString(36).slice(2,8);
/* a styled "choose a CSV" button that reads the picked file as text and hands it to cb — used by the data step */
/* @import @media — hidden file input behind a button; hands the picked CSV's text to the callback, nothing leaves the browser */
function fileToText(label, id, cb){
  const inp=h('input',{type:'file', id:id, accept:'.csv,.txt,text/csv', style:'display:none', onchange:function(ev){ const f=ev.target.files&&ev.target.files[0]; if(!f) return; const rd=new FileReader(); rd.onload=function(){ cb(String(rd.result||'')); }; rd.readAsText(f); }});
  const btn=h('button',{onclick:function(){ inp.click(); }},[label]);
  return h('span',{}, [btn, inp]);
}

