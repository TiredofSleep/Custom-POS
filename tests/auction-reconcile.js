/* @proof @auction @reconcile — only a recent matching settlement marks a site verified, never its own claim; the residual is read off the statement and a missing merchant is flagged */
/* Reconciliation (pack: auction, unit A6): the proofs. Pure Node, no browser.
   The library is packs/shared/reconcile.js: read settlement records, set `verified` STRICTLY from them, record
   measured volume, advance the stage, and report variance.

   Same discipline: every proof names the failure it prevents and carries NEGATIVE CONTROLS. The headline guard is
   P2 — a site with no settlement is NEVER verified — because that is the whole trust/anti-fraud anchor. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const FILE = path.join(__dirname, '..', 'packs', 'shared', 'reconcile.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const LIB = require(FILE);

function load(src, label) {
  const sandbox = { module: { exports: {} }, URL: URL, console: console };
  vm.runInNewContext(src, sandbox, { filename: label });
  return sandbox.module.exports;
}
const BASE = load(SRC, 'reconcile.base.js');
function mutant(find, repl) {
  const n = SRC.split(find).length - 1;
  if (n !== 1) throw new Error('mutation anchor must occur exactly once in reconcile.js, found ' + n + ': ' + find);
  return load(SRC.replace(find, () => repl), 'reconcile.mutant.js');
}

const lead = (name, est, status) => ({ status: status || 'submitted', referralPartner: { name: '7site, LLC', id: '' }, business: { name: name, siteUrl: 'https://' + name, vertical: 'auction' }, volume: { monthlyCardVolumeCents: est, annualCardVolumeCents: est * 12, cardSharePct: 85 }, attribution: { source: 'open-network' } });
/* a §4 statement line, keyed by MERCHANT NAME (not a site host). extra carries mid / agencyRevenueCents / partnerShareCents / offsetCents. */
const settle = (name, ps, pe, cents, txns, extra) => Object.assign({ merchantName: name, periodStart: ps, periodEnd: pe, settledCents: cents, txnCount: txns }, extra || {});
const ASOF = { asOf: '2026-12-15', verifyWithinDays: 45 };

/* sane() must rely only on behaviour NO mutation below touches: the estimated-volume total (summed before any
   matching) and the number of leads returned. */
function sane(F) {
  try {
    const r = F.reconcile([lead('a.example', 100000)], [settle('a.example', '2026-11-01', '2026-12-01', 1000000, 50)], ASOF);
    return r.report.totalEstimatedMonthlyCents === 100000 && r.leads.length === 1;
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

/* P1 — a lead with a matching, recent settlement is verified, goes live, and gets MEASURED monthly volume.
   Settlement $10,000.00 over 2026-11-01..2026-12-01 (30 days): monthly = $10,000.00 / 30 x 30.4375 = $10,145.83. */
proof(1, 'a matching recent settlement verifies the lead, advances it to live, and measures its volume',
  'a boarded, settling merchant not being marked verified, or its real volume never being measured',
  (F) => {
    const r = F.reconcile([lead('a.example', 800000, 'submitted')], [settle('a.example', '2026-11-01', '2026-12-01', 1000000, 50)], ASOF);
    const l = r.leads[0];
    return expectAll([
      ['verified is set from settlement', l.verified, true],
      ['status advanced to live', l.status, 'live'],
      ['measured monthly volume', l.volume.actualMonthlyCents, 1014583],
      ['measured flag set', l.volume.measured, true],
      ['report counts it matched + verified', [r.report.matched, r.report.verified], [1, 1]],
      ['report totals the actual volume', r.report.totalActualMonthlyCents, 1014583]
    ]);
  },
  [
    { why: 'leads never match their statement (no one gets verified)', find: 'var s = idx[k] || null;', repl: 'var s = null;' },
    { why: 'measured volume is not normalised to a month', find: 'var actualMonthly = span > 0 ? Math.round(s.settledCents / span * DAYS_PER_MONTH) : s.settledCents;', repl: 'var actualMonthly = s.settledCents;' }
  ]);

/* P2 — THE TRUST ANCHOR: a lead with NO matching settlement is never verified, whatever its self-reported status. */
proof(2, 'a site with no settlement is NEVER verified (verified comes only from settlement)',
  'the whole anti-fraud anchor failing — a self-declared or unsettled site showing as verified',
  (F) => {
    const r = F.reconcile([lead('scam.example', 999999, 'live')], [settle('other.example', '2026-11-01', '2026-12-01', 5000000, 100)], ASOF);
    const l = r.leads[0];
    return expectAll([
      ['unmatched site is not verified', l.verified, false],
      ['it is not counted as verified', r.report.verified, 0],
      ['it is counted as unmatched', r.report.unmatched, 1],
      ['no actual volume is attributed to it', r.report.totalActualMonthlyCents, 0]
    ]);
  },
  [
    { why: 'an unsettled site is marked verified anyway', find: 'var out = Object.assign({}, l, { verified: false });', repl: 'var out = Object.assign({}, l, { verified: true });' }
  ]);

/* P3 — variance = (actual - estimate) / estimate. Estimate $8,000.00, actual $10,145.83 => +26.8%. */
proof(3, 'the estimate-vs-actual variance is reported',
  'never learning the forecast was off, so future underwriting estimates can\'t be corrected',
  (F) => {
    const r = F.reconcile([lead('a.example', 800000, 'submitted')], [settle('a.example', '2026-11-01', '2026-12-01', 1000000, 50)], ASOF);
    const v = r.report.variances[0];
    return expectAll([
      ['variance merchant', v.merchant, 'a.example'],
      ['estimated carried', v.estimatedMonthlyCents, 800000],
      ['actual carried', v.actualMonthlyCents, 1014583],
      ['variance percent', v.variancePct, 26.8]
    ]);
  },
  [
    { why: 'variance is computed the wrong way round', find: 'variancePct: est > 0 ? Math.round((actualMonthly - est) / est * 1000) / 10 : null', repl: 'variancePct: est > 0 ? Math.round((est - actualMonthly) / est * 1000) / 10 : null' }
  ]);

/* P4 — a STALE settlement (older than verifyWithinDays) does not verify: verified means *currently* settling. */
proof(4, 'a stale settlement does not verify — it must be recent',
  'a merchant that stopped processing months ago still showing as verified',
  (F) => {
    const staleS = settle('a.example', '2026-01-01', '2026-02-01', 1000000, 50);
    const freshS = settle('a.example', '2026-11-01', '2026-12-01', 1000000, 50);
    const stale = F.reconcile([lead('a.example', 500000, 'submitted')], [staleS], ASOF);
    const fresh = F.reconcile([lead('a.example', 500000, 'submitted')], [freshS], ASOF);
    return expectAll([
      ['stale settlement: still matched', stale.report.matched, 1],
      ['stale settlement: NOT verified', stale.leads[0].verified, false],
      ['stale settlement: not counted verified', stale.report.verified, 0],
      ['fresh settlement: verified (control for the window itself)', fresh.leads[0].verified, true],
      ['isVerified agrees: stale is false', F.isVerified(staleS, ASOF), false],
      ['isVerified agrees: fresh is true', F.isVerified(freshS, ASOF), true]
    ]);
  },
  [
    { why: 'the recency window is ignored (stale merchants stay verified)', find: 'var recent = (asOfDay - s.pe) <= within;', repl: 'var recent = true;' },
    { why: 'isVerified ignores recency too', find: 'return (asOfDay - dayNo(statement.periodEnd)) <= within;', repl: 'return true;' }
  ]);

/* P5 — forgiving: bad settlement/lead records are skipped and counted, never crash the job. */
proof(5, 'bad settlement and lead records are skipped and counted, never crash the job',
  'one malformed export row taking down the whole nightly reconciliation',
  (F) => {
    const leads = [lead('a.example', 100000, 'submitted'), null, {}, { business: { siteUrl: 'https://b.example' }, volume: { monthlyCardVolumeCents: 1.5 } }];
    const settlements = [settle('a.example', '2026-11-01', '2026-12-01', 1000000, 50), null, { siteHost: '', settledCents: 5 }, { siteHost: 'x', settledCents: -1, periodStart: '2026-11-01', periodEnd: '2026-12-01' }];
    const r = F.reconcile(leads, settlements, ASOF);
    return expectAll([
      ['usable leads counted', r.report.usable, 1],
      ['bad leads dropped', r.report.droppedLeads, 3],
      ['bad statements dropped', r.report.droppedStatements, 3],
      ['the good lead still verified', r.leads[0].verified, true],
      ['garbage inputs never throw', F.reconcile(null, null, ASOF).report.usable, 0]
    ]);
  },
  [
    { why: 'a malformed lead is processed instead of skipped', find: 'if (!leadOK(l)) { droppedLeads++; return; }', repl: 'if (!leadOK(l)) { droppedLeads++; }' },
    { why: 'a malformed statement is indexed instead of skipped', find: 'if (!statementOK(s)) { droppedStatements++; return; }', repl: 'if (!statementOK(s)) { droppedStatements++; }' }
  ]);

/* P6 — the residual figures come STRAIGHT off the statement (we compute no split, bake in no rate), and a merchant
   we think is boarded but which is ABSENT from the statement is flagged as a residual we should be seeing. */
proof(6, 'residual is carried from the statement, and a boarded-but-absent merchant is flagged',
  'silently losing a residual we are owed — a boarded account missing from the statement going unnoticed',
  (F) => {
    const stmts = [ settle('a.example', '2026-11-01', '2026-12-01', 1000000, 50, { mid: 'M-777', agencyRevenueCents: 100000, partnerShareCents: 12345, offsetCents: 500 }) ];
    const leads = [ lead('a.example', 800000, 'submitted'), lead('b.example', 500000, 'boarded') ];
    const r = F.reconcile(leads, stmts, ASOF);
    const a = r.leads[0];
    return expectAll([
      ['MID recorded from the statement', a.mid, 'M-777'],
      ['agency revenue carried from statement', a.residual.agencyRevenueCents, 100000],
      ['our share carried from statement', a.residual.partnerShareCents, 12345],
      ['offsets carried from statement', a.residual.offsetCents, 500],
      ['report totals our share', r.report.totalPartnerShareCents, 12345],
      ['boarded merchant absent from the statement is flagged', r.report.boardedButUnsettled.map((x) => x.merchant), ['b.example']]
    ]);
  },
  [
    { why: 'the statement money is not carried onto the lead', find: 'out.residual = { agencyRevenueCents: s.agencyRevenueCents, partnerShareCents: s.partnerShareCents, offsetCents: s.offsetCents };', repl: 'out.residual = { agencyRevenueCents: null, partnerShareCents: null, offsetCents: null };' },
    { why: 'a boarded merchant missing from the statement is not flagged', find: '} else if (BOARDED[l.status]) {', repl: '} else if (false) {' }
  ]);

/* ---------- verdict ---------- */
console.log('\n' + proofs + ' proofs, ' + controls + ' negative controls' + (failed ? ': ' + failed + ' FAILED' : ', every control seen failing'));
console.log(failed ? 'FAIL' : 'ALL PASS');
process.exit(failed ? 1 : 0);
