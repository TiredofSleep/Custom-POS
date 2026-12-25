#!/usr/bin/env node
/* @validate @settings @build — checks one shop's file before anybody sells with it: does the program in it run, and can the settings be right? */
/* usage:  node tools/check-shop.js my-shop.html        exit code 0 when it is fine
   The server does the same check before it hands a file out (facts/server.js --app), and the register shows the settings part on the screen when it opens. */
'use strict';
const fs = require('fs'), vm = require('vm');
/*<<CF>>*/
/* @settings @validate @tax @catalog — what in a shop's settings cannot be right, in words: { stop, words }. `stop` is for what would charge every customer wrong: nothing is sold until it is put right. The same words in the register and in tools/check-shop.js */
function checkFlow(f){ const out=[], say=(words, stop)=>out.push({ words, stop:!!stop }), list=x=>Array.isArray(x)?x.filter(y=>y && typeof y==="object"):[], ep=(f&&f.endpoints)||{}, tax=ep.tax, name=x=>String(x.name||x.label||x.id||"?");
  if(!f || typeof f!=="object") return [{ stop:true, words:"The shop's settings are missing." }];
  const rate=(r, what)=>{ if(r==null) return; if(typeof r!=="number" || !isFinite(r) || r<0) say(what+" is "+JSON.stringify(r)+", which is no rate. Write 8.25 percent as 0.0825.", true); else if(r>=1) say(what+" is "+Math.round(r*1e4)/100+" percent. Write 8.25 percent as 0.0825, not 8.25.", true); else if(r>0.3) say(what+" is "+Math.round(r*1e4)/100+" percent. If that is right, there is nothing to do."); };
  if(tax && typeof tax==="object"){ rate(tax.rate, "The sales tax"); Object.keys(tax.classes||{}).forEach(k=>{ const c=tax.classes[k]; rate(c && typeof c==="object"?c.rate:c, "The sales tax for "+k); }); list(tax.zones).forEach(z=>rate(z.rate, "The sales tax for "+name(z))); }
  const st=list(f.stations), ids=new Set(st.map(s=>s.id)), twice=(l, what)=>{ const by=new Map(); l.forEach(x=>{ if(x.id==null) say(what+" "+name(x)+" has no id."); else if(by.has(x.id)) say(what+"s "+by.get(x.id)+" and "+name(x)+" have the same id, so they are mixed up."); else by.set(x.id, name(x)); }); };
  if(!st.length) say("There is no station, so there is nothing to open.", true); twice(st, "Station"); twice(list(f.catalog), "Item"); twice(list(f.staff), "Staff member");
  list(f.catalog).forEach(i=>{ if(!i.customPrice && (typeof i.price!=="number" || !isFinite(i.price) || i.price<0)) say("Item "+name(i)+" has no proper price ("+JSON.stringify(i.price)+")."); const lost=(Array.isArray(i.path)?i.path:[]).filter(p=>!ids.has(p)); if(lost.length) say("Item "+name(i)+" goes to a station that is not there: "+lost.join(", ")+"."); });
  return out; }
/*<</CF>>*/

/* @validate @build — a shop file's text, checked: { flow, broken (why the program cannot run, or ''), problems (from checkFlow) } */
function checkShop(html) {
  let broken = ''; const parts = [], tag = /<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi; for (let m; (m = tag.exec(html));) parts.push(m[1]);
  if (!parts.length) broken = 'there is no program in it';
  parts.forEach(function (code, i) { if (broken) return; try { new vm.Script(code); } catch (e) { broken = e.message + ' (part ' + (i + 1) + ')'; } });   /* read, never run */
  const m = /window\.CUSTOMPOS_FLOW = (.*?); window\.CUSTOMPOS_BUILD = /.exec(html); let flow = null; try { flow = JSON.parse(m[1]); } catch (e) {}
  return { flow: flow, broken: broken, problems: flow ? checkFlow(flow) : [] };
}
module.exports = { checkFlow: checkFlow, checkShop: checkShop };
if (require.main === module) {
  if (!process.argv[2]) { console.error('usage: node tools/check-shop.js my-shop.html'); process.exit(2); }
  const r = checkShop(fs.readFileSync(process.argv[2], 'utf8')); if (r.broken) console.log('✗ the program in this file cannot run: ' + r.broken); if (!r.flow) console.log('✗ no shop settings were found in it');
  r.problems.forEach(function (p) { console.log((p.stop ? '✗ ' : '! ') + p.words); }); const bad = r.broken || !r.flow || r.problems.length; console.log(bad ? 'Do not use it yet.' : 'It runs, and the settings look right.'); process.exit(bad ? 1 : 0);
}
