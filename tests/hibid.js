/* @proof @auction @import — lot CSVs from any system map themselves, rows with no lot number are skipped, many stations' lots merge, and duplicates are flagged before upload */
/* HiBid / Auction Flex interchange (auction pack): the proofs. Pure Node, no browser.
   The library is packs/auction/hibid.js — the bridge that lets an auctioneer keep ONE paid HiBid upload account and
   feed it from unlimited free customPOS workstations. Headline guards: P1 (a real CSV parser), P2 (foreign lot
   columns auto-map), P3 (fromCSV coerces money/qty + skips rows with no lot number), P4 (toCSV writes a CONFIGURABLE
   HiBid-shaped CSV), P5 (mergeLots dedupes many stations' lots by lot number), P6 (the lot-numbered photo filename
   convention), P7 (validateLots flags dups + missing titles). Every proof carries NEGATIVE CONTROLS: a copy of
   hibid.js with one rule broken, whose own check must FAIL on that copy. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const FILE = path.join(__dirname, '..', 'packs', 'auction', 'hibid.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const LIB = require(FILE);

function load(src, label) {
  const sandbox = { module: { exports: {} }, console: console, window: undefined };
  vm.runInNewContext(src, sandbox, { filename: label });
  return sandbox.module.exports;
}
const BASE = load(SRC, 'hibid.base.js');
function mutant(find, repl) {
  const n = SRC.split(find).length - 1;
  if (n !== 1) throw new Error('mutation anchor must occur exactly once in hibid.js, found ' + n + ': ' + find);
  return load(SRC.replace(find, () => repl), 'hibid.mutant.js');
}

/* sane() relies only on applyMapping with an EXPLICIT mapping — a path no mutation below touches — so every broken
   copy still does this plain work: two complete rows map to two lots. */
function sane(F) {
  try { const r = F.applyMapping({ rows: [['L1', 'Chair'], ['L2', 'Table']] }, { lotNo: 0, title: 1 });
    return r.lots.length === 2 && r.lots[0].lotNo === 'L1' && r.lots[0].title === 'Chair'; }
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
  console.log((ok ? '\u2713' : '\u2717') + ' P' + id + '  ' + title);
  console.log('      prevents: ' + prevents);
  out.forEach((l) => console.log(l));
  if (!ok) failed++;
}

/* ======================================================================== */

/* P1 — a real CSV parser: quoted fields keep their commas, doubled "" unescapes, CRLF splits lines. A lot
   description routinely contains commas ("Oak dresser, 4 drawers, c.1920"), so naive split(",") would shred it. */
proof(1, 'parseCSV handles quoted commas, escaped quotes, and CRLF',
  'a lot description with commas being split into bogus columns on upload',
  (F) => {
    const p = F.parseCSV('lot,title\r\n"7","Oak dresser, 4 drawers"\n"8","6"" vise"\n');
    return expectAll([
      ['headers', p.headers, ['lot', 'title']],
      ['a comma inside quotes stays in the field', p.rows[0][1], 'Oak dresser, 4 drawers'],
      ['doubled quotes unescape to one', p.rows[1][1], '6" vise'],
      ['exactly two data rows', p.rows.length, 2]
    ]);
  },
  [
    { why: 'quotes are ignored, so commas inside a field split it', find: 'else if (c === \'"\') { inQ = true; }', repl: 'else if (false) { inQ = true; }' },
    { why: 'doubled "" is not unescaped', find: 'if (s[i + 1] === \'"\') { field += \'"\'; i++; } else { inQ = false; }', repl: 'if (false) { field += \'"\'; i++; } else { inQ = false; }' }
  ]);

/* P2 — the flexibility crux: a lot CSV from ANY system auto-maps by header, including headers that only CONTAIN a
   synonym (so an auctioneer never hand-matches columns). */
proof(2, 'suggestMapping auto-detects lot columns from differently-named headers',
  'an auctioneer hand-matching columns for every sale — the friction that stops adoption',
  (F) => {
    const m = F.suggestMapping(['Lot Number', 'Lead', 'Full Item Description', 'Category', 'Quantity', 'Starting Bid Amount', 'Low Estimate', 'High Estimate', 'Reserve Price', 'Consignor Account']);
    return expectAll([
      ['lot number (exact)', m.lotNo, 0],
      ['title (by "lead")', m.title, 1],
      ['description (header CONTAINS "description")', m.description, 2],
      ['starting bid (header CONTAINS "startingbid")', m.startBid, 5],
      ['consignor (header CONTAINS "consignor")', m.consignor, 9]
    ]);
  },
  [
    { why: 'the contains pass is disabled, so a header that only contains a synonym maps to nothing', find: 'var hit = f.syn.some(function (sy) { return sy.length >= 3 && H[j].indexOf(sy) >= 0; });', repl: 'var hit = false;' }
  ]);

/* P3 — import hygiene: money/qty coerce from messy strings, and a row with no lot number is skipped, not uploaded
   as a blank lot that HiBid would reject. */
proof(3, 'fromCSV coerces money/qty and skips rows with no lot number',
  'blank/garbage lots reaching the single paid upload account',
  (F) => {
    const csv = 'Lot,Title,Starting Bid,Quantity\nA1,Chair,"$1,250.00",3\n,Orphan,5,1\nA2,Table,"$40",2';
    const r = F.fromCSV(csv);
    return expectAll([
      ['two lots imported (the lot-number-less row skipped)', r.lots.length, 2],
      ['one row skipped, counted', r.report.skipped, 1],
      ['money coerced to dollars', r.lots[0].startBid, 1250],
      ['qty coerced to an integer', r.lots[0].qty, 3]
    ]);
  },
  [
    { why: 'the required-field skip is removed, so a lot with no number imports anyway', find: 'if (missing.length) { skipped++; return; }', repl: 'if (false) { skipped++; return; }' },
    { why: 'money is left in cents, not dollars', find: 'return isFinite(n) ? Math.round(n * 100) / 100 : null;', repl: 'return isFinite(n) ? Math.round(n * 100) : null;' }
  ]);

/* P4 — the export is CONFIGURABLE: a named preset, a per-column header override, an only-these-columns mode, and
   money with no currency symbol — so the CSV matches the auctioneer's exact HiBid/Auction Flex template. */
proof(4, 'toCSV writes a configurable, HiBid-shaped CSV',
  'a rigid exporter whose one hard-coded column set never matches the real upload template',
  (F) => {
    const lots = [{ lotNo: '1', title: 'Chair', startBid: 25, consignor: 'Smith' }];
    const preset = F.toCSV(lots, { preset: 'auctionflex' }).split('\n');
    const override = F.toCSV(lots, { preset: 'auctionflex', columns: { lotNo: 'LOTNO' } }).split('\n')[0];
    const only = F.toCSV(lots, { preset: null, columns: { lotNo: 'Lot #', title: 'Title' } }).split('\n');
    return expectAll([
      ['preset header uses the mapped labels', preset[0], 'Lot,Lead,Description,Category,Quantity,Start Bid,Est Low,Est High,Reserve,Seller'],
      ['money cell has no currency symbol', preset[1].split(',')[5], '25'],
      ['a per-column override changes just that header', override.split(',')[0], 'LOTNO'],
      ['preset:null emits only the given columns', only[0], 'Lot #,Title'],
      ['...and the matching data row', only[1], '1,Chair']
    ]);
  },
  [
    { why: 'the column labels are ignored and the raw field keys are written as headers', find: 'var header = order.map(function (k) { return csvCell(cols[k]); }).join(",");', repl: 'var header = order.map(function (k) { return csvCell(k); }).join(",");' },
    { why: 'money is written with a currency symbol HiBid would choke on', find: 'return (r === Math.floor(r)) ? String(r) : r.toFixed(2);', repl: 'return "$" + ((r === Math.floor(r)) ? String(r) : r.toFixed(2));' }
  ]);

/* P5 — the many-stations payoff: fold several workstations' lot lists into one catalog, deduped by lot number,
   with later non-empty fields filling in earlier bare rows. */
proof(5, 'mergeLots dedupes by lot number and merges fields across stations',
  'two clerks both entering lot 1 producing two lot-1 rows in the single upload',
  (F) => {
    const a = [{ lotNo: '1', title: 'Chair' }];
    const b = [{ lotNo: '1', description: 'oak' }, { lotNo: '2', title: 'Table' }];
    const m = F.mergeLots(a, b);
    const one = m.filter((l) => l.lotNo === '1');
    return expectAll([
      ['two lots after merge (lot 1 collapsed)', m.length, 2],
      ['lot 1 appears once', one.length, 1],
      ['lot 1 keeps its title', one[0].title, 'Chair'],
      ['...and gains the other station\u2019s description', one[0].description, 'oak']
    ]);
  },
  [
    { why: 'the dedupe index is never recorded, so a repeated lot number is added twice', find: 'if (key) index[key] = copy;', repl: 'if (false) index[key] = copy;' }
  ]);

/* P6 — HiBid/Auction Flex read a lot's images from files named by lot number; get the convention wrong and every
   photo lands on the wrong lot. */
proof(6, 'photoNames/photoPlan follow the lot-numbered filename convention',
  'the image ZIP mis-naming photos so they attach to the wrong lots',
  (F) => {
    const names = F.photoNames('7', 3, { ext: 'jpg' });
    const padded = F.photoNames('7', 1, { pad: 4 })[0];
    const plan = F.photoPlan([{ lotNo: '7' }, { lotNo: '8' }], { photosByLot: { '7': 2 } });
    return expectAll([
      ['first photo is <lot>.<ext>, extras are <lot>-N', names, ['7.jpg', '7-2.jpg', '7-3.jpg']],
      ['lot number can be zero-padded', padded, '0007.jpg'],
      ['a lot with no photos is reported missing', plan.missing, ['8']],
      ['the plan lists a lot\u2019s expected filenames', plan.plan[0].names, ['7.jpg', '7-2.jpg']]
    ]);
  },
  [
    { why: 'every photo gets the primary name, so extras collide', find: 'names.push(i === 0 ? (base + "." + ext) : (base + sep + (i + 1) + "." + ext));', repl: 'names.push(base + "." + ext);' },
    { why: 'zero-padding is ignored', find: 'while (base.length < pad) base = "0" + base;', repl: 'while (false) base = "0" + base;' }
  ]);

/* P7 — honest pre-upload guards: a lot needs a number and a title, and duplicate lot numbers are caught before
   they reach HiBid. */
proof(7, 'validateLots flags duplicate lot numbers and missing titles',
  'a duplicate or untitled lot slipping into the upload and failing silently',
  (F) => {
    const v = F.validateLots([{ lotNo: '1', title: 'A' }, { lotNo: '1', title: 'B' }, { lotNo: '2' }]);
    const msgs = v.issues.map((i) => i.msg).join(' | ');
    return expectAll([
      ['not ok', v.ok, false],
      ['flags the duplicate', /duplicate lot number: 1/.test(msgs), true],
      ['flags the missing title', /missing a title/.test(msgs), true]
    ]);
  },
  [
    { why: 'duplicate lot numbers are no longer detected', find: 'if (seen[k]) issues.push({ lotNo: lot.lotNo, msg: "duplicate lot number: " + lot.lotNo }); seen[k] = 1;', repl: 'if (false) issues.push({ lotNo: lot.lotNo, msg: "duplicate lot number: " + lot.lotNo }); seen[k] = 1;' },
    { why: 'a missing title is no longer flagged', find: 'if (!lot || !clean(lot.title)) issues.push({ lotNo: lot && lot.lotNo, msg: where + ": missing a title" });', repl: 'if (false) issues.push({ lotNo: lot && lot.lotNo, msg: where + ": missing a title" });' }
  ]);

/* ======================================================================== */
console.log('\n' + (failed ? '\u2717 ' : '\u2713 ') + proofs + ' proofs, ' + controls + ' negative controls, ' + failed + ' failed');
if (LIB.VERSION == null) { console.log('  (note: VERSION missing)'); }
process.exit(failed ? 1 : 0);
