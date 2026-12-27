/* @build @builder — putting a shop's settings into pos.html, and handing over the file (src/builder/10-download.js) */
/* ---- assemble + download ---- */
/* JSON that is safe inside a script tag: a name holding a closing script tag (or an HTML comment opener) can never end the tag early (stage-2 review) */
/* @builder @validate — JSON safe to place inside a script tag, so a name holding a closing tag cannot end the tag early or inject code */
function jsonInScript(v){ return JSON.stringify(v).replace(new RegExp("[<" + String.fromCharCode(0x2028, 0x2029) + "]", "g"), function(c){ return String.fromCharCode(92) + "u" + ("000" + c.charCodeAt(0).toString(16)).slice(-4); }); }
/* @build @identity @permission — the setup as it goes into a one-computer file: every PIN scrambled, so whoever opens the file cannot read the owner's */
function scrambled(cfg){ if(!(cfg.staff||[]).some(p=>p.pin)) return cfg; const salt=Array.from(crypto.getRandomValues(new Uint8Array(16)), b=>('0'+b.toString(16)).slice(-2)).join(''); return Object.assign({}, cfg, { staff: cfg.staff.map(p=>p.pin && typeof p.pin!=='object'?Object.assign({}, p, { pin:pinScramble(String(p.pin), salt) }):p) }); }
/* @build @builder @sync — puts settings, imported customers and, for several stations, the v2 engine into pos.html; strips PINs from a multi-station file */
async function assemble(cfg){
  if(!cfg.shopId) cfg.shopId=Array.from(crypto.getRandomValues(new Uint8Array(8)), b=>('0'+b.toString(16)).slice(-2)).join('');   // this shop's own id: its orders are kept under it, and it stays when the file is made again
  const clash=samePin(); if(clash) throw new Error(clash);
  const engine = (typeof window!=="undefined" && window.__ENGINE_SRC__) ? window.__ENGINE_SRC__ : await fetch('pos.html').then(r=>r.text());
  const verM = engine.match(/CUSTOMPOS_VERSION\s*=\s*"([^"]+)"/);
  const build = { version: verM?verM[1]:"?", builtAt: new Date().toLocaleDateString("en-CA"), business: cfg.branding.name };
  const banner = "<!-- customPOS · "+String(build.business||"").replace(/[<>]|--/g," ")+" · engine v"+build.version+" · built "+build.builtAt+" · your software, your data -->\n";
  /* a several-stations download carries NO PINs (stage-2 review): each is typed on a device when the team joins the hub and leaves it only
     as a hash, and every PIN screen checks the hub's hashes — the hub serves this file to anyone on its network */
  const flow = cfg.storage==='facts' ? Object.assign({}, cfg, { staff: (cfg.staff||[]).map(function(p){ const c=Object.assign({}, p); delete c.pin; return c; }) }) : scrambled(cfg);
  let inject = "<script>window.CUSTOMPOS_FLOW = "+jsonInScript(flow)+"; window.CUSTOMPOS_BUILD = "+jsonInScript(build)+";<\/script>\n";
  /* "Bring your data": a migrated customer list is seeded into the DB on first open (catalog/inventory/staff already
     ride in the flow above). The engine's seedFirstRun() reads this once, into a brand-new empty shop only. */
  if(importedCustomers && importedCustomers.length){ inject += "<script>window.CUSTOMPOS_SEED = "+jsonInScript({customers:importedCustomers})+";<\/script>\n"; }
  /* Stage 2: a 'several stations' download carries the v2 engine (facts/bundle.js, built by build.js) and points both the time clock
     (facts) and the records (blob sync) at the same hub — one hub answers both (facts/server.js --with-blob) */
  if(cfg.storage==='facts'){
    let fb = (typeof window!=="undefined" && window.__FACTS_BUNDLE__) ? window.__FACTS_BUNDLE__ : null;
    if(!fb){ try{ const r=await fetch('facts.bundle.js'); if(r.ok) fb=await r.text(); }catch(e){} }   // facts.bundle.js sits beside pos.html (generated: node facts/bundle.js --out facts.bundle.js)
    if(!fb) throw new Error('the v2 engine bundle (facts.bundle.js) could not be loaded beside the builder');
    inject = "<script>"+fb.replace(/<\/script/gi,"<\\/script")+"<\/script>\n" + inject + (cfg.factsHub ? "<script>window.CUSTOMPOS_HUB = "+jsonInScript(cfg.factsHub)+";<\/script>\n" : "");
  }
  /* a replacer FUNCTION, not a string: a replacement string reads $& $' $` $1 as codes, and the engine bundle holds such text (Stage 2:
     a "several stations" download broke with "Invalid or unexpected token" until this) */
  const html = banner + engine.replace("<script>", function(){ return inject+"<script>"; });
  const claudeMd = genClaudeMd(cfg, build);
  window.__build = { flow:cfg, html, claudeMd, build };
  return { html, claudeMd };
}
/* @builder @import @identity @validate — opens a shop's own file again: its settings come back as they are, with the same id, items and people, to be changed and put into today's register. Answers '' or why not */
function openShopFile(text){ let f=null; const m=/window\.CUSTOMPOS_FLOW = (.*?); window\.CUSTOMPOS_BUILD = /.exec(String(text||'')); try{ f=JSON.parse(m[1]); }catch(e){} if(!f || !f.branding || !Array.isArray(f.stations) || !Array.isArray(f.catalog) || !f.endpoints) return 'That is not a shop file made here. Pick the .html file your register opens from.';
  cfg=f; tradeKey=TEMPLATES[f.flowId]?f.flowId:null; importedCustomers=[]; const seed=/<script>window\.CUSTOMPOS_SEED = (.*?);<\/script>/.exec(text); if(seed) try{ importedCustomers=JSON.parse(seed[1]).customers||[]; }catch(e){} selStation=-1; selItem=-1; step=2; render(); return ''; }
/* @builder @media — makes a temporary download link for the finished files; the links are never released, the page is short-lived */
function blobUrl(text, type){ return URL.createObjectURL(new Blob([text], {type:type||'text/plain'})); }
/* @builder @nav — builds the file and moves to the download step; a failed build stays on the editor and says why */
async function buildAndShow(){ try{ await assemble(cfg); }catch(e){ alert(e.message); return; } step=3; render(); }

