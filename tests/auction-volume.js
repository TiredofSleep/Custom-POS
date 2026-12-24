/* @proof @auction @money — the card-volume forecast matches hand-worked figures and shows its assumptions; it refuses to invent a sales cadence from a single sale */
/* Volume estimator (pack: auction, unit A3): the proofs. Pure Node, no browser.
   The library is packs/shared/volume.js: a site's sales -> estimated monthly/annual CARD-PROCESSING VOLUME, the
   number a processing partner underwrites on.

   Same discipline as tests/auction-feemath.js and tests/auction-feed.js: every proof names the failure it
   prevents and carries NEGATIVE CONTROLS (a copy of volume.js with one rule broken, whose own check must FAIL on
   that copy). Figures are worked by hand in the comments. "A test that cannot fail is not evidence." */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const FILE = path.join(__dirname, '..', 'packs', 'shared', 'volume.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const LIB = require(FILE);

function load(src, label) {
  const sandbox = { module: { exports: {} }, console: console };
  vm.runInNewContext(src, sandbox, { filename: label });
  return sandbox.module.exports;
}
const BASE = load(SRC, 'volume.base.js');

function mutant(find, repl) {
  const n = SRC.split(find).length - 1;
  if (n !== 1) throw new Error('mutation anchor must occur exactly once in volume.js, found ' + n + ': ' + find);
  return load(SRC.replace(find, () => repl), 'volume.mutant.js');
}

/* a broken copy must still do plain work untouched by the mutations: count sales and sum gross. */
function sane(F) {
  try {
    const r = F.estimate([{ saleDate: '2026-01-01', grossCents: 1000000 }, { saleDate: '2026-01-31', grossCents: 1000000 }], { salesPerMonth: 1 });
    return r.salesCount === 2 && r.totalGrossCents === 2000000;
  } catch (e) { return false; }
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
function refusal(label, fn, pathHas) {
  try { fn(); } catch (e) {
    if (!e || e.code !== 'VOLUME_REFUSED') return label + ' threw something other than a refusal: ' + (e && e.message);
    if (pathHas && String(e.path).indexOf(pathHas) < 0) return label + ' was refused on the wrong field: ' + e.path;
    return true;
  }
  return label + ' was ACCEPTED';
}
/* refusal whose MESSAGE must contain msgHas — so two guards on the same field (path "sales") are distinguishable:
   the single-point guard and the same-day-span guard refuse for different reasons and say so. */
function refusalMsg(label, fn, msgHas) {
  try { fn(); } catch (e) {
    if (!e || e.code !== 'VOLUME_REFUSED') return label + ' threw something other than a refusal: ' + (e && e.message);
    if (String(e.message).indexOf(msgHas) < 0) return label + ' refused with the wrong reason: ' + e.message;
    return true;
  }
  return label + ' was ACCEPTED';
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

/* P1 — card volume = gross x card-share, and with an explicit 1 sale/month cadence the monthly is the per-sale
   card amount. Two $10,000.00 sales, 85% paid by card: card volume = $20,000.00 x 85% = $17,000.00; per sale
   $8,500.00; at 1 sale/month, monthly = $8,500.00, annual = $102,000.00. */
proof(1, 'card volume = gross x card-share; monthly follows the cadence',
  'overstating volume by ignoring the card-share assumption, or mis-scaling the monthly figure',
  (F) => {
    const r = F.estimate([{ saleDate: '2026-01-01', grossCents: 1000000 }, { saleDate: '2026-02-01', grossCents: 1000000 }], { cardSharePct: 85, salesPerMonth: 1 });
    return expectAll([
      ['total gross', r.totalGrossCents, 2000000],
      ['card volume = 85% of gross', r.cardVolumeCents, 1700000],
      ['avg card per sale', r.avgSaleCardCents, 850000],
      ['monthly at 1/month = per-sale card', r.monthlyCardVolumeCents, 850000],
      ['annual = monthly x 12', r.annualCardVolumeCents, 10200000]
    ]);
  },
  [
    { why: 'the card-share assumption is dropped (gross treated as all-card)', find: 'var cardVolumeCents = Math.round(total * (share / 100));', repl: 'var cardVolumeCents = Math.round(total * (1));' },
    { why: 'annual is not 12x the monthly', find: 'var annualCardVolumeCents = monthlyCardVolumeCents * 12;', repl: 'var annualCardVolumeCents = monthlyCardVolumeCents * 10;' }
  ]);

/* P2 — cadence inferred from the spread of dates uses (N-1) intervals, not N. Three $9,000.00 sales at day
   0/30/60: span 60 days, 2 intervals => (2/60) x 30.4375 = 1.0146 sales/month. card volume = $27,000.00 x 85% =
   $22,950.00; per sale $7,650.00; monthly = $7,650.00 x 1.0146 = $7,761.56 -> $7,761.56 (776156c). */
proof(2, 'inferred cadence uses (N-1) intervals across the observed span',
  'inflating the forecast by counting N sales per span instead of the N-1 gaps between them',
  (F) => {
    const r = F.estimate([
      { saleDate: '2026-01-01', grossCents: 900000 },
      { saleDate: '2026-01-31', grossCents: 900000 },  /* +30d */
      { saleDate: '2026-03-02', grossCents: 900000 }   /* +60d from first */
    ], { cardSharePct: 85 });
    return expectAll([
      ['span is 60 days', r.spanDays, 60],
      ['sales/month ~ 1.01 (N-1 intervals)', Math.round(r.salesPerMonth * 100) / 100, 1.01],
      ['card volume', r.cardVolumeCents, 2295000],
      ['monthly card volume', r.monthlyCardVolumeCents, 776156]
    ]);
  },
  [
    { why: 'cadence counts N sales per span, overstating the rate', find: 'salesPerMonth = ((count - 1) / spanDays) * DAYS_PER_MONTH;', repl: 'salesPerMonth = ((count) / spanDays) * DAYS_PER_MONTH;' },
    { why: 'a different month length skews the annualisation', find: 'var DAYS_PER_MONTH = 30.4375;', repl: 'var DAYS_PER_MONTH = 20;' }
  ]);

/* P3 — refuses anything it cannot honestly forecast, and names the field. */
proof(3, 'refuses bad input and will not fabricate a cadence from one point',
  'a fabricated or garbage forecast handed to an underwriter as if it were real',
  (F) => {
    const cases = [
      ['empty sales', () => F.estimate([], {}), 'sales'],
      ['card share over 100', () => F.estimate([{ saleDate: '2026-01-01', grossCents: 100 }], { cardSharePct: 150, salesPerMonth: 1 }), 'cardSharePct'],
      ['negative gross', () => F.estimate([{ saleDate: '2026-01-01', grossCents: -5 }, { saleDate: '2026-02-01', grossCents: 100 }], {}), 'grossCents'],
      ['fractional cents', () => F.estimate([{ saleDate: '2026-01-01', grossCents: 100.5 }, { saleDate: '2026-02-01', grossCents: 100 }], {}), 'grossCents'],
      ['bad date', () => F.estimate([{ saleDate: 'nope', grossCents: 100 }, { saleDate: '2026-02-01', grossCents: 100 }], {}), 'saleDate'],
      ['salesPerMonth not positive', () => F.estimate([{ saleDate: '2026-01-01', grossCents: 100 }], { salesPerMonth: 0 }), 'salesPerMonth']
    ];
    const broken = [];
    for (const [l, fn, p] of cases) { const r = refusal(l, fn, p); if (r !== true) broken.push(r); }
    // the two distinct cadence guards, distinguished by their messages (both on path "sales"):
    const m1 = refusalMsg('one sale, no cadence', () => F.estimate([{ saleDate: '2026-01-01', grossCents: 100 }], {}), 'at least 2');
    if (m1 !== true) broken.push(m1);
    const m2 = refusalMsg('two sales, same day, no cadence', () => F.estimate([{ saleDate: '2026-01-01', grossCents: 100 }, { saleDate: '2026-01-01', grossCents: 100 }], {}), 'span more than one day');
    if (m2 !== true) broken.push(m2);
    return broken.length ? broken.join('; ') : true;
  },
  [
    { why: 'a single point silently invents a cadence', find: 'if (count < 2) throw new VolumeError("need at least 2 dated sales to infer a cadence, or pass opts.salesPerMonth", "sales");', repl: 'if (false) throw new VolumeError("x", "sales");' },
    { why: 'card share outside 0..100 is accepted', find: 'if (!isNum(share) || share < 0 || share > 100) throw new VolumeError("cardSharePct must be between 0 and 100", "cardSharePct");', repl: 'if (false) throw new VolumeError("x", "cardSharePct");' },
    { why: 'all-same-day sales infer an infinite cadence', find: 'if (spanDays <= 0) throw new VolumeError("sales must span more than one day to infer a cadence, or pass opts.salesPerMonth", "sales");', repl: 'if (false) throw new VolumeError("x", "sales");' }
  ]);

/* P4 — the forecast is honest: it names the card-share assumption and shows its arithmetic. */
proof(4, 'the estimate names its assumptions and shows its math',
  'an assumption passed off as a measured fact, with no arithmetic to check',
  (F) => {
    const r = F.estimate([{ saleDate: '2026-01-01', grossCents: 1000000 }, { saleDate: '2026-02-01', grossCents: 1000000 }], { cardSharePct: 85, salesPerMonth: 1 });
    return expectAll([
      ['card-share assumption is surfaced', r.assumptions.cardSharePct, 85],
      ['the note flags it as an assumption/estimate', /assumption|estimate/i.test(r.assumptions.note), true],
      ['mathText shows the card-share step', /85% paid-by-card \(ASSUMED\)/.test(r.mathText), true],
      ['mathText shows the annual step', /annual =/.test(r.mathText), true]
    ]);
  },
  [
    { why: 'the assumption is hidden, reading like a measured number', find: 'note: "cardSharePct is an assumption, not measured; figures are an estimate for underwriting, derived from the site\'s own sales." }', repl: 'note: "" }' },
    { why: 'the card-share step is not shown in the math', find: '"card volume = " + fmt(total) + " x " + share + "% paid-by-card (ASSUMED) = " + fmt(cardVolumeCents),', repl: '"card volume = " + fmt(cardVolumeCents),' }
  ]);

/* P5 — an explicit cadence lets a single sale be forecast (one sale, no span) and is used as given, not scaled.
   One $5,000.00 sale at 2 sales/month, 85%: card $4,250.00; monthly = $4,250.00 x 2 = $8,500.00. */
proof(5, 'an explicit salesPerMonth is honoured exactly (and enables a single-sale forecast)',
  'silently doubling/halving a stated cadence, or refusing a lead that supplied its own cadence',
  (F) => {
    const r = F.estimate([{ saleDate: '2026-01-01', grossCents: 500000 }], { cardSharePct: 85, salesPerMonth: 2 });
    return expectAll([
      ['card volume', r.cardVolumeCents, 425000],
      ['monthly = per-sale card x 2', r.monthlyCardVolumeCents, 850000],
      ['annual', r.annualCardVolumeCents, 10200000]
    ]);
  },
  [
    { why: 'a stated cadence is altered', find: 'salesPerMonth = opts.salesPerMonth; cadenceBasis', repl: 'salesPerMonth = opts.salesPerMonth * 2; cadenceBasis' }
  ]);

/* ---------- verdict ---------- */
console.log('\n' + proofs + ' proofs, ' + controls + ' negative controls' + (failed ? ': ' + failed + ' FAILED' : ', every control seen failing'));
console.log(failed ? 'FAIL' : 'ALL PASS');
process.exit(failed ? 1 : 0);
