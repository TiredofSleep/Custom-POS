/* @proof @auction @pipeline — referrals roll up by stage and source with won volume and conversion; bad records are skipped and counted, never crash the board */
/* Pipeline roll-up (pack: auction, unit A5): the proofs. Pure Node, no browser.
   The library is packs/shared/pipeline.js: aggregate boarding referrals into stage counts, volume by stage,
   attribution by source, the won total and conversion rate — forgivingly (skip + count bad records, never throw).

   Same discipline: every proof names the failure it prevents and carries NEGATIVE CONTROLS. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const FILE = path.join(__dirname, '..', 'packs', 'shared', 'pipeline.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const LIB = require(FILE);

function load(src, label) {
  const sandbox = { module: { exports: {} }, console: console };
  vm.runInNewContext(src, sandbox, { filename: label });
  return sandbox.module.exports;
}
const BASE = load(SRC, 'pipeline.base.js');
function mutant(find, repl) {
  const n = SRC.split(find).length - 1;
  if (n !== 1) throw new Error('mutation anchor must occur exactly once in pipeline.js, found ' + n + ': ' + find);
  return load(SRC.replace(find, () => repl), 'pipeline.mutant.js');
}

const L = (status, monthly, source) => ({ status: status, attribution: { source: source || 'open-network' },
  volume: { monthlyCardVolumeCents: monthly, annualCardVolumeCents: monthly * 12 } });
/* a fixed book of referrals (made-up): 2 new, 1 submitted, 1 boarded, 1 live, 1 declined */
const BOOK = [
  L('new', 100000, 'spring-campaign'), L('new', 300000, 'open-network'),
  L('submitted', 200000, 'open-network'),
  L('boarded', 500000, 'spring-campaign'), L('live', 400000, 'spring-campaign'),
  L('declined', 250000, 'open-network')
];
/* won = boarded+live = 500000+400000 = 900000/mo; total = 1,750,000/mo; count 6; conversion 2/6 = 33.3% */

/* sane() must rely only on behaviour NO mutation below touches: the record/stage COUNTS (not the sums). */
function sane(F) {
  try { const s = F.summarize(BOOK); return s.count === 6 && s.byStage && s.byStage.new && s.byStage.new.count === 2; }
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

/* P1 — stage counts and per-stage monthly volume. new: 2 / $4,000.00; submitted 1 / $2,000.00; boarded 1 /
   $5,000.00; live 1 / $4,000.00; declined 1 / $2,500.00. */
proof(1, 'stage counts and per-stage monthly volume are rolled up correctly',
  'a deal-flow board that miscounts stages or mis-sums the volume in each',
  (F) => {
    const s = F.summarize(BOOK);
    return expectAll([
      ['new count', s.byStage.new.count, 2],
      ['new monthly', s.byStage.new.monthlyCents, 400000],
      ['submitted monthly', s.byStage.submitted.monthlyCents, 200000],
      ['boarded monthly', s.byStage.boarded.monthlyCents, 500000],
      ['live monthly', s.byStage.live.monthlyCents, 400000],
      ['declined count', s.byStage.declined.count, 1],
      ['total monthly', s.totalMonthlyCents, 1750000]
    ]);
  },
  [
    { why: 'per-stage volume is not accumulated', find: 'byStage[stage].count++; byStage[stage].monthlyCents += m;', repl: 'byStage[stage].count++;' },
    { why: 'the running total drops records', find: 'totalMonthly += m; totalAnnual += a;', repl: 'totalAnnual += a;' }
  ]);

/* P2 — "won" = boarded + live, and conversion = won/count. won = $9,000.00/mo, 2 of 6 = 33.3%. */
proof(2, 'won = boarded + live; conversion = won / count',
  'overstating revenue (counting the wrong stages as won) or a wrong conversion rate shown to the partner',
  (F) => {
    const s = F.summarize(BOOK);
    return expectAll([
      ['won count', s.wonCount, 2],
      ['won monthly', s.wonMonthlyCents, 900000],
      ['won annual = won monthly x 12', s.wonAnnualCents, 10800000],
      ['conversion %', s.conversionPct, 33.3],
      ['active (new+submitted) monthly', s.activeMonthlyCents, 600000]
    ]);
  },
  [
    { why: 'a non-won stage is counted as revenue (or a won stage dropped)', find: 'var WON = { boarded: 1, live: 1 };', repl: 'var WON = { boarded: 1 };' },
    { why: 'conversion is computed against the wrong denominator', find: 'conversionPct: count ? Math.round((wonCount / count) * 1000) / 10 : 0', repl: 'conversionPct: count ? Math.round((wonCount / (count + 3)) * 1000) / 10 : 0' }
  ]);

/* P3 — attribution by source: spring-campaign has 3 referrals, 2 won; open-network 3, 0 won. */
proof(3, 'attribution rolls up by source (count, volume, won) so ad spend is measurable',
  'not being able to show the partner which source produced the boarded volume (no basis to co-fund ads)',
  (F) => {
    const s = F.summarize(BOOK);
    return expectAll([
      ['spring-campaign count', s.bySource['spring-campaign'].count, 3],
      ['spring-campaign won', s.bySource['spring-campaign'].wonCount, 2],
      ['spring-campaign monthly', s.bySource['spring-campaign'].monthlyCents, 1000000],
      ['open-network count', s.bySource['open-network'].count, 3],
      ['open-network won', s.bySource['open-network'].wonCount, 0]
    ]);
  },
  [
    { why: 'everything is lumped under one source', find: "var src = (r.attribution && isStr(r.attribution.source) && r.attribution.source) || \"unknown\";", repl: 'var src = "unknown";' },
    { why: 'won is not attributed to its source', find: 'if (WON[r.status]) bySource[src].wonCount++;', repl: 'if (false) bySource[src].wonCount++;' }
  ]);

/* P4 — forgiving: unusable records are skipped and counted, never crash the board. */
proof(4, 'bad records are skipped and counted, never crash the roll-up',
  'one malformed referral taking down the whole pipeline dashboard',
  (F) => {
    const messy = BOOK.concat([null, {}, { status: 'new' }, { status: 'new', volume: { monthlyCardVolumeCents: 1.5 } }, 42]);
    const s = F.summarize(messy);
    return expectAll([
      ['good records still counted', s.count, 6],
      ['bad records counted as dropped', s.dropped, 5],
      ['total unchanged by the junk', s.totalMonthlyCents, 1750000],
      ['garbage array never throws', F.summarize(null).count, 0]
    ]);
  },
  [
    { why: 'a malformed record is counted instead of skipped', find: 'if (!usable(r)) { dropped++; return; }', repl: 'if (!usable(r)) { dropped++; }' },
    { why: 'a non-whole-cents forecast is accepted', find: 'isInt(r.volume.monthlyCardVolumeCents) && r.volume.monthlyCardVolumeCents >= 0', repl: 'r.volume.monthlyCardVolumeCents >= 0' }
  ]);

/* P5 — toSend surfaces the new, not-yet-handed-over referrals, biggest volume first. */
proof(5, 'toSend lists the new referrals to hand the partner, largest volume first',
  'forgetting to pass along leads, or burying the biggest opportunity',
  (F) => {
    const send = F.toSend(BOOK);
    return expectAll([
      ['only the new ones', send.length, 2],
      ['biggest volume first', send[0].volume.monthlyCardVolumeCents, 300000],
      ['then the smaller', send[1].volume.monthlyCardVolumeCents, 100000]
    ]);
  },
  [
    { why: 'already-submitted/boarded leads are re-sent', find: "return usable(r) && r.status === \"new\";", repl: 'return usable(r);' },
    { why: 'the list is not ordered by volume', find: 'return y.volume.monthlyCardVolumeCents - x.volume.monthlyCardVolumeCents;', repl: 'return x.volume.monthlyCardVolumeCents - y.volume.monthlyCardVolumeCents;' }
  ]);

/* ---------- verdict ---------- */
console.log('\n' + proofs + ' proofs, ' + controls + ' negative controls' + (failed ? ': ' + failed + ' FAILED' : ', every control seen failing'));
console.log(failed ? 'FAIL' : 'ALL PASS');
process.exit(failed ? 1 : 0);
