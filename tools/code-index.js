#!/usr/bin/env node
/* @docs @audit — the code index: find anything by keyword, and keep the map honest. It reads the labels that sit beside the code and
   writes docs/CODE-FILES.md (every file and what it is for) and docs/CODE-INDEX.md (every function, by file and by keyword). CODEMAP.md is
   written by hand, and short on purpose: it is what a helper reads first. Its links and names are checked here.

     node tools/code-index.js                    how much is labelled, and what is wrong
     node tools/code-index.js --find money refund   every function carrying BOTH keywords, with its line right now
     node tools/code-index.js --todo [file]      what still needs a label
     node tools/code-index.js --tags             the keywords, with counts
     node tools/code-index.js --write            regenerate the two files
   tests/code-index.js runs the same check, so an unlabelled function, an invented keyword or a stale map fails the build.

   THE CONVENTION (the origin shop's own, so both codebases are searched the same way) — the line directly above a function:
       /* @money @refund — send money back on the tender it came in on; refuses more than was taken *\/
     > function refund(order, cents) { … }
   The keywords come from the closed list below: @card beside @cards would split a search in half and nobody would notice. The sentence
   after the dash says what the name does not: what the function owns, what it refuses, what it costs. A file starts the same way.
   No line numbers go into the two files: they would be wrong after the next edit. --find prints today's. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');

/* The keywords. One word per idea: the word somebody would type. Add one only when nothing here fits, and in one place: here. */
const VOCAB = {
  'money, and everything that can move it': ['money', 'card', 'ar', 'collections', 'drawer', 'credit', 'refund', 'price', 'tax', 'payroll'],
  'an order, from the counter to the customer': ['order', 'intake', 'quick', 'detail', 'assemble', 'rack', 'pickup', 'quote', 'garment', 'bag', 'split', 'press', 'floor', 'booking'],
  'the delivery route': ['route', 'driver', 'stop', 'delivery'],
  'keeping every device the same': ['sync', 'hub', 'merge', 'delta', 'mirror', 'storage', 'clock'],
  'facts: every change kept (facts/)': ['fact', 'fold', 'module', 'shadow', 'port', 'switch'],
  'talking to people': ['sms', 'email', 'print', 'portal', 'receipt'],
  'who is allowed to do what': ['employee', 'permission', 'timeclock', 'schedule', 'owner', 'identity'],
  'the record of what happened': ['log', 'trail', 'audit', 'error', 'invariant', 'archive', 'docs', 'proof'],
  'running the business': ['customer', 'account', 'store', 'inventory', 'catalog', 'supplies', 'checklist', 'feedback', 'report', 'settings', 'admin'],
  'auctions, and the office that signs merchants up': ['auction', 'feed', 'office', 'crm', 'pipeline', 'reconcile', 'demo'],
  'the app itself': ['screen', 'nav', 'render', 'input', 'scan', 'search', 'keyboard', 'startup', 'media', 'validate', 'parse'],
  'making a POS, and the public site': ['builder', 'wizard', 'build', 'template', 'import', 'website', 'seo'],
  'the computer it runs on': ['station', 'shell', 'install', 'deploy', 'watchdog', 'chrome', 'dpapi', 'autostart', 'backup', 'agent']
};
/* a word the imported engine files use for an idea that already has one: accepted, and searched as the same word */
const ALIAS = { facts: 'fact' };
const KNOWN = new Set(Object.values(VOCAB).flat().concat(Object.keys(ALIAS)));

/* What the map covers, in reading order: [heading, one line about it, which files]. The first match wins. */
const AREAS = [
  ['The register, in pieces', 'Joined in this order they are `pos.html`. Change a piece, never `pos.html` itself, then `npm run ready`.', /^src\/pos\//],
  ['The builder, in pieces', 'Joined in this order they are `builder.html`, which writes a shop\'s settings into the register and hands over the finished file.', /^src\/builder\//],
  ['Moving in from another system', 'One page that works on its own.', /^migrate\.html$/],
  ['The facts engine', 'Everything more than one computer shares. Files marked *imported* come from the origin shop and are never edited here.', /^facts\/(?!test\/)/],
  ['The first hub, its backups and payments', 'The original sync hub (whole records) and the programs around it.', /^(hub|hub-replay|backup|backup-verify|check-invariants|hub-guard|hub-notices)\.js$|^payments\//],
  ['Texts to customers', 'The shop\'s texts, sent by its server through its own Twilio account.', /^texts\//],
  ['E-mails to customers', 'A store\'s e-mails about its orders, sent by its server through its own account at a mail company.', /^mails\//],
  ['The auction house', 'Check-in, clerk, cashier, pick-up and office on sale day, on the house\'s own hub, with the restaurant\'s shell and money boxes.', /^packs\/auction\/(house|practice)\//],
  ['The store', 'Counter, website, online orders, returns, goods and office, on the store\'s own hub, with the restaurant\'s shell and money boxes.', /^packs\/store\//],
  ['The auction pack: pages', 'Open one in a browser; each works on its own.', /^packs\/auction\/.*\.html$/],
  ['The auction pack: libraries', 'Plain rules with no screen, usable from a page or from Node.', /^packs\/auction\/.*\.js$/],
  ['The restaurant', 'Register, handheld, kitchen screen and office, on the shop\'s own hub.', /^packs\/restaurant\//],
  ['Shared libraries', 'Used by more than one page.', /^packs\/shared\//],
  ['Setting up a server', 'Run once on a shop\'s own server, and the page its screens open first.', /^deploy\//],
  ['The public site', 'The home page and one page per trade.', /^[a-z-]+\.html$/],
  ['Tools', 'Run by a person or by the build, never by a shop.', /^(tools\/|build\.js|run-tests\.js)/]
];
const SKIP = /^(reference|single-pc|press|node_modules|dist)\/|^single-pc\.html$|^facts\.bundle\.js$|^packs\/restaurant\/(engine\.js|practice\/server\.js|try(-order|-bill)?\.html)$|^packs\/auction\/(house\/(engine\.js|try\.html)|practice\/server\.js)$|^packs\/store\/(engine\.js|try(-shop)?\.html|practice\/server\.js)$|^(pos|builder)\.html$|^src\/[a-z]+\/\d\d-end\.html$/;   // built from what is listed
const IS_PROOF = /^tests\/|^facts\/test\//;
/* What an imported file is for when it does not say so itself (nobody here may edit it to add a label). */
const NOTES = {
  'facts/hub/buildwatch.js': '@hub @watchdog — tells which tablet is still running old software, by the origin shop\'s own rule',
  'facts/station/crypto-shim.js': '@fact @chrome — the two things the engine asks of Node\'s crypto, for a browser; its SHA-256 must equal Node\'s byte for byte',
  'facts/test/engine-laws.test.js': '@proof @fact — the engine\'s laws, one proof each: nothing dropped, one order everywhere, the hub decides',
  'facts/test/fake-idb.js': '@proof @storage — a small in-memory IndexedDB, so the browser store can be proven in Node; it can be told to fail',
  'facts/test/harness.js': '@proof @clock — the test runner the imported proofs use, with one fixed time zone for every run',
  'facts/test/shards.js': '@proof @build — how the origin suite is split into parts that run side by side',
  'facts/test/proofs/994-shared-station.test.js': '@proof @station — the tablet\'s one door for a fact, and the folds every screen reads',
  'facts/test/proofs/995-staff-shared.test.js': '@proof @employee — the staff rules, with the abilities coming from a list the business writes',
  'facts/test/proofs/996-pin-grants.test.js': '@proof @permission — a PIN the hub checked earns one person on one tablet a short signed pass'
};
const TOP = '# Every file, and what it is for\n\n**Generated** by `node tools/code-index.js --write` from the labels in the code. Do not edit it: edit the label. To change something, start at\n[CODEMAP.md](../CODEMAP.md); this list is for looking things up.';

/* A named function that starts a line: declared; a top-level const; or hung on an object (HUB.x = function, or x: function when it is
   longer than one line: a one-line entry is a test hook or a table cell, and its object's comment covers it). */
const DECL = [/^\s*(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/,
  /^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:function\b|\([^()]*\)\s*=>|[A-Za-z_$][\w$]*\s*=>)/,
  /^\s*(?:[A-Z][A-Z_]+|api|exports|module\.exports)\.([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:function\b|\([^()]*\)\s*=>)/,
  /^\s*([A-Za-z_$][\w$]*)\s*:\s*(?:async\s+)?function\b/];

/* @docs — the comment that ENDS on line i (0-based), as plain text; '' when that line is not the end of a comment */
function commentEnding(lines, i) {
  if (i < 0) return '';
  let from = i;
  if (/\*\/\s*$/.test(lines[i])) { while (from > 0 && lines[from].indexOf('/*') < 0) from--; if (!/^\s*\/\*/.test(lines[from])) return ''; }
  else if (/^\s*\/\//.test(lines[i])) { while (from > 0 && /^\s*\/\//.test(lines[from - 1])) from--; }
  else return '';
  return lines.slice(from, i + 1).map((l) => l.replace(/^\s*(\/\*+|\*\/|\*(?!\/)|\/\/+)\s?/, '').replace(/\s*\*\/\s*$/, '').trim()).join('\n').trim();
}

/* @docs @parse — a comment's keywords and its purpose (first sentence, one line), or null when it does not start with a label */
function readLabel(text) {
  const m = /^((?:@[a-z]+\s+)+)—\s+([\s\S]*\S)/.exec(text);
  if (!m) return null;
  const said = m[2].split(/\n\s*\n|\n\s*[-=]{5,}/)[0].replace(/\s+/g, ' '), stop = said.search(/[.;:] (?=[A-Z(`/])|\.$/);
  let purpose = stop > 24 ? said.slice(0, stop) : said.replace(/\.$/, '');
  if (purpose.length > 210) purpose = purpose.slice(0, 207).replace(/\s+\S*$/, '') + '…';
  return { tags: m[1].trim().split(/\s+/).map((t) => t.slice(1)), purpose };
}

/* @docs @parse — one file's own label: its first comment, wherever the shebang, the doctype or the first script tag puts it. The label may
   follow a title line, as it does in the origin shop's files */
function fileLabel(text) {
  const html = /<!--\s*(@[a-z][\s\S]*?)-->/.exec(text.slice(0, 6000)); if (html) return readLabel(html[1].trim());
  const at = text.search(/\/\*|^\s*\/\//m); if (at < 0) return null;
  const head = text.slice(at), end = /^\/\*/.test(head.trim()) ? head.indexOf('*/') + 2 : head.search(/\n(?!\s*\/\/)/);
  const lines = head.slice(0, end).split('\n'); const said = commentEnding(lines, lines.length - 1), i = said.search(/^(?:@[a-z]+\s+)+—/m);
  return i < 0 ? null : readLabel(said.slice(i));
}

/* @docs @parse — every named function in a file: name, line, label (null when it has none) */
function functionsIn(text) {
  const lines = text.split(/\r?\n/), out = [];
  lines.forEach((l, i) => {
    let m = null; for (const re of DECL) if ((m = re.exec(l))) break;
    if (m && !(/^\s*[\w$]+\s*:/.test(l) && /\}\s*[,;]?\s*$/.test(l))) out.push({ name: m[1], line: i + 1, label: readLabel(commentEnding(lines, i - 1)) });
  });
  return out;
}

/* @hub @parse — the addresses a server answers, read out of its own source: what it compares a request's url with (not the addresses it calls) */
function doorsIn(text) {
  const out = new Set(), re = /\burl(?: === |\.startsWith\(|\.indexOf\()'(\/[a-z0-9/_-]+)'/g; let m;
  while ((m = re.exec(text))) if (m[1].length > 1 && !/^\/v2\/(admin\/)?$/.test(m[1])) out.add(m[1].replace(/\/$/, '/…'));
  return Array.from(out).sort();
}

/* @docs — the files git tracks (or is about to), so nobody's scratch file is ever in the map */
function listFiles() {
  return require('child_process').execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '*.js', '*.html'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n').filter((f) => f && !SKIP.test(f) && fs.existsSync(path.join(ROOT, f))).sort();
}

/* @docs — read the whole codebase once: {file: {text, imported, proof, label, functions}}. `sources` replaces the disk (the proofs use it) */
function survey(sources) {
  const imported = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'facts', 'PROVENANCE.json'), 'utf8')).files.map((f) => f.path)), out = {};
  (sources ? Object.keys(sources) : listFiles()).forEach((f) => {
    const text = sources ? sources[f] : fs.readFileSync(path.join(ROOT, f), 'utf8');
    out[f] = { text, imported: imported.has(f), proof: IS_PROOF.test(f), label: fileLabel(text) || (imported.has(f) && NOTES[f] ? readLabel(NOTES[f]) : null), functions: functionsIn(text) };
  });
  return out;
}

/* @docs @validate — everything wrong with the labels, in words. An imported file is read, never judged: nobody here may edit it. A proof
   needs its own label but not one per helper. */
function problems(map) {
  const out = [], judge = (where, tags) => tags.forEach((t) => { if (!KNOWN.has(t)) out.push(where + ' uses @' + t + ', which is not one of the keywords (--tags lists them)'); });
  Object.keys(map).forEach((f) => {
    const e = map[f]; if (e.imported) { if (!e.label) out.push(f + ' is imported and says nothing about itself: describe it in NOTES (tools/code-index.js)'); return; }
    if (!e.label) out.push(f + ' does not start with a label (/* @keyword — what this file is for */)'); else judge(f, e.label.tags);
    if (e.proof) return;
    if (!AREAS.some((a) => a[2].test(f))) out.push(f + ' belongs to no area of the map (AREAS in tools/code-index.js)');
    e.functions.forEach((fn) => { const at = f + ':' + fn.line + ' ' + fn.name; if (!fn.label) out.push(at + ' has no label directly above it'); else judge(at, fn.label.tags); });
  });
  return out;
}

/* @docs @search — a function's keywords with the aliases folded in and the invented ones dropped */
function keywords(label) { return label ? Array.from(new Set(label.tags.map((t) => ALIAS[t] || t))).filter((t) => KNOWN.has(t)) : []; }
/* @docs @render — text that is safe inside a table cell */
const cell = (s) => String(s || '').replace(/\|/g, '\\|').replace(/</g, '&lt;');
/* @docs @render — keywords as they are written in the code */
const at = (tags) => tags.map((t) => '`@' + t + '`').join(' ');

/* @docs @render — docs/CODE-FILES.md: every file by area, every address the servers answer, every proof by subject */
function mapText(map) {
  const out = [TOP, ''], files = Object.keys(map), left = new Set(files.filter((f) => !map[f].proof));
  AREAS.forEach((a) => {
    const mine = Array.from(left).filter((f) => a[2].test(f)); if (!mine.length) return; mine.forEach((f) => left.delete(f));
    out.push('## ' + a[0], '', a[1], '', '| File | What it is for | Keywords | Functions |', '|---|---|---|---|');
    mine.forEach((f) => { const e = map[f]; out.push('| [`' + f + '`](../' + f + ')' + (e.imported ? ' *(imported)*' : '') + ' | ' + cell(e.label && e.label.purpose) + ' | ' + at(keywords(e.label)) + ' | ' + (e.functions.length || '') + ' |'); });
    out.push('');
  });
  out.push('## The addresses each server answers', '', '| Server | Addresses |', '|---|---|');
  ['facts/server.js', 'hub.js', 'payments/pay-server.js'].forEach((f) => { if (map[f]) out.push('| [`' + f + '`](../' + f + ') | ' + doorsIn(map[f].text).map((d) => '`' + d + '`').join(' · ') + ' |'); });
  const proofs = files.filter((f) => map[f].proof), groups = {};
  proofs.forEach((f) => { const k = keywords(map[f].label).filter((t) => t !== 'proof')[0] || 'other'; (groups[k] = groups[k] || []).push(f); });
  out.push('', '## The proofs, by subject', '', 'Each one runs alone (`node tests/<name>.js`); `node run-tests.js` runs everything in `tests/`.', '', '| Subject | Proof | What it proves |', '|---|---|---|');
  Object.keys(groups).sort().forEach((k) => groups[k].forEach((f, i) => out.push('| ' + (i ? '' : '**' + k + '**') + ' | [`' + f.replace(/^tests\//, '') + '`](../' + f + ') | ' + cell(map[f].label && map[f].label.purpose) + ' |')));
  return out.join('\n') + '\n';
}

/* @docs @render — docs/CODE-INDEX.md: every labelled function, first by keyword (names only), then by file (with its purpose) */
function indexText(map) {
  const files = Object.keys(map).filter((f) => !map[f].proof), by = {}; let n = 0;
  files.forEach((f) => map[f].functions.forEach((fn) => { if (!fn.label) return; n++; keywords(fn.label).forEach((t) => (by[t] = by[t] || []).push({ f, name: fn.name })); }));
  const out = ['# Every function, by keyword and by file', '', '**Generated** by `node tools/code-index.js --write` from the labels in the code. Do not edit it: edit the label. ' + n + ' functions.', '',
    'From a terminal, with today\'s line numbers: `node tools/code-index.js --find money refund`. For where things live, see [CODEMAP.md](../CODEMAP.md).', '', '## By keyword', ''];
  Object.keys(VOCAB).forEach((g) => {
    const words = VOCAB[g].filter((t) => by[t]); if (!words.length) return; out.push('### ' + g[0].toUpperCase() + g.slice(1), '');
    words.forEach((t) => {
      const per = {}; by[t].forEach((h) => (per[h.f] = per[h.f] || []).push(h.name));
      out.push('- **`@' + t + '`** — ' + Object.keys(per).map((f) => '`' + f + '`: ' + Array.from(new Set(per[f])).join(', ')).join(' · '));
    });
    out.push('');
  });
  out.push('## By file', '');
  files.forEach((f) => {
    const fns = map[f].functions.filter((x) => x.label); if (!fns.length) return;
    out.push('### ' + f, '', '| Function | What it does | Keywords |', '|---|---|---|');
    fns.forEach((x) => out.push('| `' + x.name + '` | ' + cell(x.label.purpose) + ' | ' + at(keywords(x.label)) + ' |')); out.push('');
  });
  return out.join('\n').trimEnd() + '\n';
}

/* @docs @validate — what is wrong with the written files: missing, behind the code, or a link or a `name()` in CODEMAP.md that leads nowhere, or stands
   in another file than the one its row links to */
function staleness(map, read) {
  const get = read || ((p) => { try { return fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n'); } catch (e) { return ''; } });
  const code = get('CODEMAP.md'), out = [], again = '; run node tools/code-index.js --write and commit the result';
  if (!code) return ['CODEMAP.md is missing'];
  if (get('docs/CODE-FILES.md') !== mapText(map)) out.push('docs/CODE-FILES.md is behind the code' + again);
  if (get('docs/CODE-INDEX.md') !== indexText(map)) out.push('docs/CODE-INDEX.md is behind the code' + again);
  (code.match(/\]\((?!https?:|#)[^)]+\)/g) || []).forEach((l) => { const p = l.slice(2, -1).split('#')[0]; if (!fs.existsSync(path.join(ROOT, p))) out.push('CODEMAP.md points at ' + p + ', which does not exist'); });
  const names = new Set(Object.values(map).flatMap((e) => e.functions.map((x) => x.name)));
  (code.match(/`[A-Za-z_$][\w$]*\(\)`/g) || []).forEach((n) => { if (!names.has(n.slice(1, -3))) out.push('CODEMAP.md names ' + n + ', which is not a function any more'); });
  code.split('\n').forEach((row) => row.split(' | ').forEach((c) => { let f = null; (c.match(/\]\([^)]+\)|`[A-Za-z_$][\w$]*\(\)`/g) || []).forEach((x) => { if (x[0] === ']') { f = x.slice(2, -1); return; } const n = x.slice(1, -3), e = map[f]; if (e && names.has(n) && !e.functions.some((y) => y.name === n)) out.push('CODEMAP.md looks for ' + n + '() in ' + f + ', and it is not there'); }); }));
  return out;
}

/* @docs @search — print every function carrying all the words, those with the word in their name first */
function find(map, words) {
  const want = words.map((w) => w.replace(/^@/, '').toLowerCase()).map((w) => ALIAS[w] || w), odd = want.filter((w) => !KNOWN.has(w)), hits = [];
  if (odd.length) console.log('not a keyword: ' + odd.join(', ') + ' (looking in names and purposes instead)\n');
  Object.keys(map).forEach((f) => map[f].functions.concat([{ name: '(the whole file)', line: 1, label: map[f].label }]).forEach((fn) => {
    const tags = keywords(fn.label), text = (fn.name + ' ' + (fn.label ? fn.label.purpose : '')).toLowerCase();
    if (want.every((w) => (KNOWN.has(w) ? tags.indexOf(w) >= 0 : text.indexOf(w) >= 0))) hits.push({ f, fn, named: want.some((w) => fn.name.toLowerCase().indexOf(w) >= 0) ? 0 : 1 });
  }));
  hits.sort((a, b) => a.named - b.named).forEach((h) => console.log(h.f + ':' + h.fn.line + '  ' + h.fn.name + (h.fn.label ? '\n    ' + h.fn.label.purpose : '')));
  console.log('\n' + hits.length + ' found');
}

module.exports = { VOCAB, TOP, doorsIn, survey, problems, staleness, mapText, indexText, readLabel, functionsIn, fileLabel };

if (require.main === module) {
  const args = process.argv.slice(2), map = survey(), bad = problems(map);
  if (args[0] === '--find') find(map, args.slice(1));
  else if (args[0] === '--todo') { const l = bad.filter((b) => !args[1] || b.indexOf(args[1]) === 0); l.forEach((b) => console.log(b)); console.log(l.length + ' to do'); }
  else if (args[0] === '--tags') {
    const n = {}; Object.values(map).forEach((e) => e.functions.concat([e]).forEach((x) => keywords(x.label).forEach((t) => { n[t] = (n[t] || 0) + 1; })));
    Object.keys(VOCAB).forEach((g) => console.log(g + '\n   ' + VOCAB[g].map((t) => '@' + t + ' ' + (n[t] || 0)).join('  ')));
  } else if (args[0] === '--write') {
    fs.writeFileSync(path.join(ROOT, 'docs', 'CODE-FILES.md'), mapText(map)); fs.writeFileSync(path.join(ROOT, 'docs', 'CODE-INDEX.md'), indexText(map)); console.log('wrote docs/CODE-FILES.md and docs/CODE-INDEX.md');
  } else {
    const own = Object.values(map).filter((e) => !e.imported && !e.proof).reduce((a, e) => a.concat(e.functions), []), all = bad.concat(staleness(map));
    console.log(own.filter((x) => x.label).length + ' of ' + own.length + ' functions labelled, ' + Object.keys(map).length + ' files'); all.slice(0, 40).forEach((b) => console.log('  ' + b));
    if (all.length) { console.log(all.length + ' problem(s)'); process.exit(1); } console.log('the map is complete and up to date');
  }
}
