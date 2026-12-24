/* @proof @auction @book — the shared merchant book (pack: auction, unit A8): the proofs. Pure Node, no browser.
   The library is packs/shared/book.js: one localStorage-backed source of truth that the CRM writes and the pipeline
   + reconciliation read. Storage is injectable, so these run without a browser.

   Same discipline: every proof names the failure it prevents and carries NEGATIVE CONTROLS. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const FILE = path.join(__dirname, '..', 'packs', 'shared', 'book.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const LIB = require(FILE);

function load(src, label) {
  const sandbox = { module: { exports: {} }, console: console };
  vm.runInNewContext(src, sandbox, { filename: label });
  return sandbox.module.exports;
}
const BASE = load(SRC, 'book.base.js');
function mutant(find, repl) {
  const n = SRC.split(find).length - 1;
  if (n !== 1) throw new Error('mutation anchor must occur exactly once in book.js, found ' + n + ': ' + find);
  return load(SRC.replace(find, () => repl), 'book.mutant.js');
}

/* a minimal injectable storage (what window.localStorage provides) */
function mem(seed) { const m = Object.assign({}, seed || {}); return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; }, _m: m }; }

/* sane() leans only on the KEY constant — no mutation below touches it. */
function sane(F) { return F.KEY === 'custompos_crm'; }
function run(check, arg) {
  try { const v = check(arg); return v === true ? { pass: true, why: '' } : { pass: false, why: String(v) }; }
  catch (e) { return { pass: false, why: 'threw ' + (e && e.message) }; }
}

let failed = 0, proofs = 0, controls = 0;
function proof(id, title, prevents, check, mutations) {
  proofs++;
  const out = []; let ok = true;
  for (const [name, lib] of [['the library', LIB], ['the unbroken source in a fresh context', BASE]]) {
    const r = run(check, lib);
    if (!r.pass) { ok = false; out.push('      FAILED on ' + name + ': ' + r.why); }
  }
  if (!mutations.length) { ok = false; out.push('      NO NEGATIVE CONTROL: a proof that cannot fail is not evidence'); }
  for (const m of mutations) {
    controls++;
    let F;
    try { F = mutant(m.find, m.repl); } catch (e) { ok = false; out.push('      CONTROL NOT BUILT (' + m.why + '): ' + e.message); continue; }
    if (!sane(F)) { ok = false; out.push('      CONTROL INVALID (' + m.why + '): the broken copy no longer does plain work'); continue; }
    const r = run(check, F);
    if (r.pass) { ok = false; out.push('      NEGATIVE CONTROL DID NOT FAIL: ' + m.why); }
    else out.push('      control failed, as it must: ' + m.why + '  [' + r.why.slice(0, 160) + ']');
  }
  console.log((ok ? '\u2713' : '\u2717') + ' P' + id + ' ' + title);
  console.log('      prevents: ' + prevents);
  out.forEach((l) => console.log(l));
  if (!ok) failed++;
}

/* P1 — save then load round-trips the book through the store. */
proof(1, 'save then load round-trips the merchant book',
  'the three screens silently disagreeing because the book was not actually persisted/read as written',
  (F) => {
    const s = mem();
    F.save([{ id: 'a' }, { id: 'b' }], s);
    const b = F.load(s);
    return (b.length === 2 && b[1].id === 'b') ? true : 'got ' + JSON.stringify(b);
  },
  [
    { why: 'save does not persist the real book', find: 's.setItem(KEY, JSON.stringify(Array.isArray(book) ? book : []));', repl: 's.setItem(KEY, JSON.stringify([]));' },
    { why: 'load returns the raw string instead of parsed array', find: 'return JSON.parse(s.getItem(key) || "null");', repl: 'return s.getItem(key);' }
  ]);

/* P2 — a missing/garbage/non-array store reads as an empty book, never throwing (so a screen always comes up). */
proof(2, 'load is forgiving: garbage or a non-array value reads as []',
  'a corrupt localStorage value crashing the pipeline/CRM/reconcile screen on open',
  (F) => {
    const empty = F.load(mem());                                   /* nothing stored */
    const bad = F.load(mem({ 'custompos_crm': 'not json{' }));      /* unparseable */
    const notArr = F.load(mem({ 'custompos_crm': '{"x":1}' }));     /* valid JSON, not an array */
    return (Array.isArray(empty) && empty.length === 0 && Array.isArray(bad) && bad.length === 0 && Array.isArray(notArr) && notArr.length === 0)
      ? true : 'empty=' + JSON.stringify(empty) + ' bad=' + JSON.stringify(bad) + ' notArr=' + JSON.stringify(notArr);
  },
  [
    { why: 'a non-array JSON value is handed back as-is', find: 'return Array.isArray(v) ? v : [];', repl: 'return v || [];' },
    { why: 'a parse error is allowed to throw (crashes the screen)', find: 'catch (e) { return null; }', repl: 'catch (e) { throw e; }' }
  ]);

/* P3 — has() reflects whether there is a non-empty shared book (the live-book vs built-in-demo decision). */
proof(3, 'has() tells a screen whether to use the live book or its demo',
  'a screen showing its demo over a real book, or an empty book masquerading as real data',
  (F) => {
    const s = mem();
    const before = F.has(s);
    F.save([{ id: 'x' }], s);
    const after = F.has(s);
    return (before === false && after === true) ? true : 'before=' + before + ' after=' + after;
  },
  [
    { why: 'has() always claims there is a book', find: 'return !!hub(s) || local(s).length > 0;', repl: 'return true;' }
  ]);

/* P4 — connected to an office hub: its copy is the book, this browser's own is untouched, and disconnecting gives it back. */
proof(4, 'a connected hub\'s book is the one shown, and this browser\'s own book survives it untouched',
  'connecting to the office hub wiping the merchants already kept in this browser, or an empty shared book showing a demo as if it were real',
  (F) => {
    const s = mem(), H = { url: 'http://h', station: 'front', book: [], notes: [] };
    F.save([{ id: 'mine' }], s);
    F.setHub(H, s);
    const empty = F.load(s).length === 0 && F.has(s) === true;             /* an empty shared book is a real, empty book */
    F.setHub(Object.assign({}, H, { book: [{ id: 'theirs' }] }), s);
    const theirs = F.load(s)[0].id === 'theirs', refused = F.save([{ id: 'x' }], s) === false, kept = F.local(s)[0].id === 'mine';
    F.setHub(null, s);
    const back = F.load(s).length === 1 && F.load(s)[0].id === 'mine';
    return (empty && theirs && refused && kept && back) ? true : JSON.stringify({ empty, theirs, refused, kept, back });
  },
  [
    { why: 'a whole-list save while connected writes over this browser\'s own book', find: 'if (!s || hub(s)) return false;', repl: 'if (!s) return false;' },
    { why: 'the hub\'s copy is ignored', find: 'return h ? h.book : local(s);', repl: 'return local(s);' },
    { why: 'an empty shared book counts as no book (the demo would show)', find: 'return !!hub(s) || local(s).length > 0;', repl: 'return load(s).length > 0;' }
  ]);

/* ---------- verdict ---------- */
console.log('\n' + proofs + ' proofs, ' + controls + ' negative controls' + (failed ? ': ' + failed + ' FAILED' : ', every control seen failing'));
console.log(failed ? 'FAIL' : 'ALL PASS');
process.exit(failed ? 1 : 0);
