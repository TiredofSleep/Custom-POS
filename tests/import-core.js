/* @proof @import @switch — another system's export maps its own columns and coerces its values; rows missing a required field are skipped, repeats merge, and mess never throws */
/* Import / migration core (shared lib): the proofs. Pure Node, no browser.
   The library is packs/shared/import.js: parse a merchant's CSV export from any system, auto-map its columns to
   customPOS fields, and normalize + validate into clean records so they can switch. Headline guards: P1 (a real CSV
   parser), P2 (columns auto-map across systems), P3 (types coerce + required rows are skipped), P4 (duplicates
   merge), P5 (messy input never throws). Every proof carries NEGATIVE CONTROLS (a copy of import.js with one rule
   broken, whose own check must FAIL on that copy). */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const FILE = path.join(__dirname, '..', 'packs', 'shared', 'import.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const LIB = require(FILE);

function load(src, label) {
  const sandbox = { module: { exports: {} }, console: console };
  vm.runInNewContext(src, sandbox, { filename: label });
  return sandbox.module.exports;
}
const BASE = load(SRC, 'import.base.js');
function mutant(find, repl) {
  const n = SRC.split(find).length - 1;
  if (n !== 1) throw new Error('mutation anchor must occur exactly once in import.js, found ' + n + ': ' + find);
  return load(SRC.replace(find, () => repl), 'import.mutant.js');
}

/* sane() relies only on behaviour NO mutation below touches: a plain two-row catalog with exact headers imports to
   two records whose first name is Alpha. */
function sane(F) {
  try { const r = F.importCSV('name,price\nAlpha,1\nBeta,2', 'catalog'); return r.records.length === 2 && r.records[0].name === 'Alpha'; }
  catch (e) { return false; }
}
function run(check, arg) {
  try { const v = check(arg); return v === true ? { pass: true, why: '' } : { pass: false, why: String(v) }; }
  catch (e) { return { pass: false, why: 'threw ' + (e && e.message) }; }
}
function expectAll(rows) {
  for (const [label, got, want] of rows) {
    if (JSON.stringify(got) !== JSON.stringify(want)) return label + ': got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want);
  }
  return true;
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
  console.log((ok ? '✓' : '✗') + ' P' + id + '  ' + title);
  console.log('      prevents: ' + prevents);
  out.forEach((l) => console.log(l));
  if (!ok) failed++;
}

/* ======================================================================== */

/* P1 — a real CSV parser: quoted fields keep their commas, doubled "" unescapes to one quote, CRLF splits lines. */
proof(1, 'parseCSV handles quoted commas, escaped quotes, and CRLF',
  'a naive split(",") mangling any export whose names contain commas or quotes',
  (F) => {
    const p = F.parseCSV('name,price\r\n"Big, Widget","1,234.50"\n"Quo""te",5\n');
    return expectAll([
      ['headers', p.headers, ['name', 'price']],
      ['a comma inside quotes stays in the field', p.rows[0][0], 'Big, Widget'],
      ['a comma inside a quoted number stays', p.rows[0][1], '1,234.50'],
      ['doubled quotes unescape to one', p.rows[1][0], 'Quo"te'],
      ['exactly two data rows', p.rows.length, 2]
    ]);
  },
  [
    { why: 'quotes are ignored, so commas inside a field split it', find: 'else if (c === \'"\' && field.trim() === "") { inQ = true;', repl: 'else if (false) { inQ = true;' },
    { why: 'doubled "" is not unescaped', find: 'if (s[i + 1] === \'"\') { field += \'"\'; i++; } else { inQ = false; }', repl: 'if (false) { field += \'"\'; i++; } else { inQ = false; }' }
  ]);

/* P2 — the migration crux: columns auto-map across systems, by exact header and by "contains a synonym". */
proof(2, 'suggestMapping auto-detects columns from differently-named headers',
  'a merchant hand-matching every column — the friction that stops them switching',
  (F) => {
    const m = F.suggestMapping(['Item Name', 'Unit Retail Price', 'Product Barcode', 'Qty On Hand', 'Taxable?'], 'catalog');
    return expectAll([
      ['name column', m.name, 0],
      ['price column (matched by "retail"/"price")', m.price, 1],
      ['barcode column (matched by "barcode")', m.barcode, 2],
      ['on-hand column (matched by "onhand"/"qty")', m.onHand, 3],
      ['taxable column (exact)', m.taxable, 4],
      ['an absent field maps to -1', m.cost, -1]
    ]);
  },
  [
    { why: 'the "contains a synonym" pass is off, so multi-word headers never map', find: 'var hit = f.syn.some(function (sy) { return sy.length >= 3 && H[j].indexOf(sy) >= 0; });', repl: 'var hit = false;' },
    { why: 'unmapped fields are left undefined instead of -1', find: 'fields.forEach(function (f) { if (map[f.key] == null) map[f.key] = -1; });', repl: 'void 0;' }
  ]);

/* P3 — values coerce to the engine's types, and a row missing a required field is skipped (and counted). */
proof(3, 'applyMapping coerces money/bool/int and skips rows missing a required field',
  'garbage prices, everything-taxable, and half-blank rows silently polluting the new catalog',
  (F) => {
    const p = F.parseCSV('name,price,taxable,qty\nGizmo,"$1,234.50",No,3\n,5,Yes,1');
    const r = F.applyMapping(p, 'catalog', F.suggestMapping(p.headers, 'catalog'));
    return expectAll([
      ['money -> dollars number', r.records[0].price, 1234.5],
      ['taxable "No" -> false', r.records[0].taxable, false],
      ['qty -> integer', r.records[0].onHand, 3],
      ['the row with no name is skipped', r.report.skipped, 1],
      ['only the named row is imported', r.records.length, 1]
    ]);
  },
  [
    { why: 'money is not parsed', find: 'n = Number(s); return isFinite(n) ? (minus ? -1 : 1) * Math.round(n * 100) / 100 : null;', repl: 'n = Number(s); return null;' },
    { why: 'everything is marked taxable', find: 'return !/^(n|no|false|0|nontaxable|non-taxable|nottaxable|exempt)$/.test(s);', repl: 'return true;' },
    { why: 'a row missing its required field is kept anyway', find: 'if (missing.length) { skipped++; return; }', repl: 'if (missing.length) { skipped++; }' }
  ]);

/* P4 — duplicates collapse by natural key (customers by phone, however formatted), merging non-empty fields. */
proof(4, 'duplicate rows merge by natural key (customers by phone digits)',
  'the same customer imported twice as two records, splitting their history and loyalty',
  (F) => {
    const r = F.importCSV('name,phone,points\nJane,555-1212,10\nJane D,(555) 121-2,5\nBob,555-9999,\nRob,5559999,3', 'customers');
    return expectAll([
      ['three customers: two different names on one phone stay two people', r.records.length, 3],
      ['one merge counted', r.report.merged, 1],
      ['merge kept the first name', r.records[0].name, 'Jane'],
      ['merge kept the first non-empty points', r.records[0].points, 10]
    ]);
  },
  [
    { why: 'duplicates are not merged', find: 'if (ex) {', repl: 'if (false) {' },
    { why: 'one phone is taken for one person', find: '|| samePerson(e.name, rec.name)', repl: '|| true' },
    { why: 'customers get no dedupe key, so every row is a new record', find: 'if (entityKey === "customers") return rec.phone ? "p:" + digits(rec.phone) : (rec.name ? "n:" + norm(rec.name) : "");', repl: 'if (entityKey === "customers") return "";' }
  ]);

/* P5 — forgiving: empty/null/ragged/BOM input never throws; blank lines are dropped. */
proof(5, 'messy input never throws; blank lines dropped, BOM stripped, short rows survive',
  'one malformed export crashing the whole switch instead of importing what it can',
  (F) => {
    return expectAll([
      ['empty text -> no records', F.importCSV('', 'catalog').records.length, 0],
      ['null text -> no throw, no records', F.importCSV(null, 'customers').records.length, 0],
      ['applyMapping(null) -> no throw', F.applyMapping(null, 'catalog', {}).records.length, 0],
      ['a blank line is dropped', F.parseCSV('name,price\nWidget,1\n\n').rows.length, 1],
      ['a BOM on the first header is stripped', F.parseCSV('\uFEFFname,price\nx,1').headers[0], 'name'],
      ['a short row does not crash', F.importCSV('name,price,qty\nOnlyName', 'catalog').records[0].name, 'OnlyName']
    ]);
  },
  [
    { why: 'blank lines are kept and pollute the row count', find: 'rows = rows.filter(function (r) { return r.length > 1 || (r.length === 1 && String(r[0]).trim() !== ""); });', repl: 'rows = rows;' },
    { why: 'applyMapping assumes parsed is non-null and crashes on bad input', find: 'var rows = (parsed && parsed.rows) || [];', repl: 'var rows = parsed.rows;' }
  ]);

/* P6 — end to end on a realistic Square-style export: quoted names with commas and dollar signs, rounded to the cent. */
proof(6, 'end-to-end: a realistic export imports to clean dollar-priced catalog records',
  'the whole switch producing wrong prices or dropped items on a real-world file',
  (F) => {
    const csv = 'Item Name,Price,SKU,Category\n"Latte, Large","$4.50",SKU-1,Drinks\n"Beans ""Dark""","12.999",SKU-2,Retail';
    const r = F.importCSV(csv, 'catalog');
    return expectAll([
      ['two items', r.records.length, 2],
      ['name keeps its comma', r.records[0].name, 'Latte, Large'],
      ['price is dollars', r.records[0].price, 4.5],
      ['SKU maps to barcode', r.records[0].barcode, 'SKU-1'],
      ['category maps', r.records[0].category, 'Drinks'],
      ['escaped quotes survive in the name', r.records[1].name, 'Beans "Dark"'],
      ['price is rounded to the cent', r.records[1].price, 13]
    ]);
  },
  [
    { why: 'money is not rounded to the cent', find: 'n = Number(s); return isFinite(n) ? (minus ? -1 : 1) * Math.round(n * 100) / 100 : null;', repl: 'n = Number(s); return isFinite(n) ? n : null;' },
    { why: 'money is not parsed at all', find: 'if (type === "money") return parseMoney(raw);', repl: 'if (type === "money") return null;' }
  ]);

/* ---------- verdict ---------- */
console.log('\n' + proofs + ' proofs, ' + controls + ' negative controls' + (failed ? ': ' + failed + ' FAILED' : ', every control seen failing'));
console.log(failed ? 'FAIL' : 'ALL PASS');
process.exit(failed ? 1 : 0);
