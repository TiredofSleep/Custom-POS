/* @proof @auction @pipeline — a referral is refused without a partner, name or volume forecast, never carries SSN, EIN or bank data, and is stamped with a date when submitted */
/* Boarding lead (pack: auction, unit A4): the proofs. Pure Node, no browser.
   The library is packs/shared/lead.js: assemble a LIGHT referral (business identity + a volume forecast +
   attribution) for the processing partner. The sensitive underwriting data (EIN, SSN, bank) is NOT collected here
   — it is entered on the partner's own secure application. One proof enforces exactly that boundary.

   Same discipline as the other auction units: every proof names the failure it prevents and carries NEGATIVE
   CONTROLS (a copy of lead.js with one rule broken, whose own check must FAIL on that copy). */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const FILE = path.join(__dirname, '..', 'packs', 'shared', 'lead.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const LIB = require(FILE);

function load(src, label) {
  const sandbox = { module: { exports: {} }, console: console };
  vm.runInNewContext(src, sandbox, { filename: label });
  return sandbox.module.exports;
}
const BASE = load(SRC, 'lead.base.js');
function mutant(find, repl) {
  const n = SRC.split(find).length - 1;
  if (n !== 1) throw new Error('mutation anchor must occur exactly once in lead.js, found ' + n + ': ' + find);
  return load(SRC.replace(find, () => repl), 'lead.mutant.js');
}

const BIZ = { name: 'Ridgeline Auction Co.', contact: 'A. Owner', email: 'owner@ridgeline.example', phone: '555-0100', location: 'Anytown', vertical: 'auction', siteUrl: 'https://ridgeline.example' };
const VOL = { monthlyCardVolumeCents: 850000, annualCardVolumeCents: 10200000, cardSharePct: 85, salesCount: 2, assumptions: { note: 'cardSharePct is an assumption; figures are an estimate.' } };
const PARTNER = '7site, LLC';   /* the referral partner / network operator who earns the residual (configurable per deployment) */

/* a broken copy must still do plain work untouched by the mutations: build a valid lead with status "new". */
function sane(F) {
  try { const l = F.buildLead(BIZ, VOL, { partner: PARTNER }); return l.status === 'new' && l.business.name === 'Ridgeline Auction Co.'; }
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
function refusal(label, fn, pathHas) {
  try { fn(); } catch (e) {
    if (!e || e.code !== 'LEAD_REFUSED') return label + ' threw something other than a refusal: ' + (e && e.message);
    if (pathHas && String(e.path).indexOf(pathHas) < 0) return label + ' was refused on the wrong field: ' + e.path;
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

/* P1 — buildLead assembles the referral: light business identity, the volume forecast (with its honesty note),
   an attribution source, and status "new". */
proof(1, 'buildLead assembles a referral: business + volume forecast + attribution + status',
  'a lead that reaches the partner without the volume number, or with no attribution to measure ad spend',
  (F) => {
    const l = F.buildLead(BIZ, VOL, { source: 'spring-campaign', partner: PARTNER });
    return expectAll([
      ['business name', l.business.name, 'Ridgeline Auction Co.'],
      ['business email', l.business.email, 'owner@ridgeline.example'],
      ['vertical', l.business.vertical, 'auction'],
      ['site url', l.business.siteUrl, 'https://ridgeline.example'],
      ['monthly forecast carried', l.volume.monthlyCardVolumeCents, 850000],
      ['annual forecast carried', l.volume.annualCardVolumeCents, 10200000],
      ['the forecast carries its honesty note', /assumption|estimate/i.test(l.volume.basis), true],
      ['attribution source carried', l.attribution.source, 'spring-campaign'],
      ['referral partner carried', l.referralPartner.name, '7site, LLC'],
      ['not yet submitted: no claim staked at capture', l.submission.submittedAt, null],
      ['status is new', l.status, 'new']
    ]);
  },
  [
    { why: 'the forecast is not carried to the partner', find: 'monthlyCardVolumeCents: volume.monthlyCardVolumeCents,', repl: 'monthlyCardVolumeCents: 0,' },
    { why: 'the default attribution source is blanked (ad spend unmeasurable)', find: 'source: nonEmpty(opts.source) ? String(opts.source).trim() : "open-network",', repl: 'source: nonEmpty(opts.source) ? "" : "open-network",' }
  ]);

/* P2 — buildLead refuses an incomplete or un-forecastable referral, and names the field. */
proof(2, 'buildLead refuses incomplete referrals (no name, bad email, non-http site, no forecast)',
  'a junk lead wasting the partner\'s time, or a lead with no volume to underwrite',
  (F) => {
    /* each case passes a valid partner, so the ONLY thing wrong is the field under test — otherwise the
       partner-required guard (P5) would mask these by refusing first on referralPartner. */
    const cases = [
      ['no name', () => F.buildLead({ email: 'a@b.co', siteUrl: 'https://x.example', vertical: 'auction' }, VOL, { partner: PARTNER }), 'business.name'],
      ['bad email', () => F.buildLead({ name: 'X', email: 'nope', siteUrl: 'https://x.example', vertical: 'auction' }, VOL, { partner: PARTNER }), 'business.email'],
      ['non-http site', () => F.buildLead({ name: 'X', email: 'a@b.co', siteUrl: 'ftp://x', vertical: 'auction' }, VOL, { partner: PARTNER }), 'business.siteUrl'],
      ['unknown vertical', () => F.buildLead({ name: 'X', email: 'a@b.co', siteUrl: 'https://x.example', vertical: 'spaceships' }, VOL, { partner: PARTNER }), 'business.vertical'],
      ['no volume estimate', () => F.buildLead(BIZ, null, { partner: PARTNER }), 'volume'],
      ['garbage volume', () => F.buildLead(BIZ, { monthlyCardVolumeCents: 1.5 }, { partner: PARTNER }), 'volume']
    ];
    const broken = [];
    for (const [l, fn, p] of cases) { const r = refusal(l, fn, p); if (r !== true) broken.push(r); }
    return broken.length ? broken.join('; ') : true;
  },
  [
    { why: 'a nameless lead is accepted', find: 'if (!nonEmpty(business.name)) throw new LeadError("business.name is required", "business.name");', repl: 'if (false) throw new LeadError("x", "business.name");' },
    { why: 'a bad email is accepted', find: 'if (!isEmail(business.email)) throw new LeadError("business.email must be a valid email", "business.email");', repl: 'if (false) throw new LeadError("x", "business.email");' },
    { why: 'a lead with no real forecast is accepted', find: 'if (vp) throw new LeadError(vp, "volume");', repl: 'if (false) throw new LeadError(vp, "volume");' }
  ]);

/* P3 — the boundary: the referral carries ONLY light fields. Sensitive underwriting data (EIN, SSN, bank, DOB,
   driver's licence) is NEVER collected here — it goes on the partner's own secure application. Even if a caller
   passes such fields, they must not appear in the lead. */
proof(3, 'the referral never carries sensitive underwriting data (SSN/EIN/bank/DOB/DL)',
  'our system ever holding merchant SSNs, bank or tax numbers — that data belongs only on the processor\'s form',
  (F) => {
    const dirty = Object.assign({}, BIZ, { ssn: '000-00-0000', ein: '00-0000000', taxId: '00-0000000', bankAccount: '123456', routingNumber: '987654', dob: '1900-01-01', driversLicense: 'D123' });
    const l = F.buildLead(dirty, VOL, { partner: PARTNER });
    const SENSITIVE = ['ssn', 'ein', 'taxId', 'bankAccount', 'routingNumber', 'dob', 'driversLicense'];
    const leakedBiz = Object.keys(l.business).filter((k) => SENSITIVE.indexOf(k) >= 0);
    const blob = JSON.stringify(l).toLowerCase();
    const leakedAnywhere = ['000-00-0000', '123456', '987654', 'd123'].filter((v) => blob.indexOf(v.toLowerCase()) >= 0);
    return expectAll([
      ['no sensitive key on business', leakedBiz, []],
      ['no sensitive value anywhere in the lead', leakedAnywhere, []],
      ['the light fields it SHOULD keep are present', [!!l.business.name, !!l.business.email, !!l.business.siteUrl], [true, true, true]]
    ]);
  },
  [
    { why: 'an SSN passed in would be copied into the lead', find: 'siteUrl: business.siteUrl\n      },', repl: 'siteUrl: business.siteUrl, ssn: business.ssn\n      },' }
  ]);

/* P4 — validateLead reads a lead at intake forgivingly: ok on a complete one, reports problems on a bad one,
   never throws on garbage. */
proof(4, 'validateLead reports problems without crashing on a bad or garbage lead',
  'a malformed lead crashing the partner-intake step instead of being flagged',
  (F) => {
    const good = F.validateLead(F.buildLead(BIZ, VOL, { partner: PARTNER }));
    const bad = F.validateLead({ business: { name: 'X', siteUrl: 'nope' }, volume: {} });
    return expectAll([
      ['a complete lead is ok', good.ok, true],
      ['a bad lead is not ok', bad.ok, false],
      ['the bad email is reported', bad.problems.some((p) => p.path === 'business.email'), true],
      ['the bad volume is reported', bad.problems.some((p) => p.path === 'volume'), true],
      ['garbage never throws', F.validateLead(null).ok, false]
    ]);
  },
  [
    { why: 'a bad email passes intake unflagged', find: 'if (!isEmail(b.email)) problems.push({ path: "business.email", msg: "invalid" });', repl: 'if (false) problems.push({ path: "business.email", msg: "invalid" });' },
    { why: 'garbage input crashes intake', find: 'if (!lead || typeof lead !== "object") return { ok: false, problems: [{ path: "lead", msg: "not an object" }], lead: null };', repl: 'if (false) return { ok: false, problems: [], lead: null };' }
  ]);

/* P5 — the referral claim can't exist without a referral partner. buildLead refuses a lead with no partner (no one
   to attribute the residual to), and markSubmitted refuses to stake a claim on a partner-less lead. */
proof(5, 'buildLead and markSubmitted refuse a lead with no referral partner',
  'an un-attributed submission — a merchant registered with the processor that earns us nothing',
  (F) => {
    const problems = [];
    let r = refusal('no partner at all', () => F.buildLead(BIZ, VOL, {}), 'referralPartner'); if (r !== true) problems.push(r);
    r = refusal('blank partner name', () => F.buildLead(BIZ, VOL, { partner: { name: '  ' } }), 'referralPartner'); if (r !== true) problems.push(r);
    const stripped = Object.assign({}, F.buildLead(BIZ, VOL, { partner: PARTNER })); delete stripped.referralPartner;
    r = refusal('submit a partner-less lead', () => F.markSubmitted(stripped, {}), 'referralPartner'); if (r !== true) problems.push(r);
    return problems.length ? problems.join('; ') : true;
  },
  [
    { why: 'a lead with no partner is accepted at build', find: 'if (!partner) throw new LeadError("opts.partner (the referral partner who earns the residual) is required", "referralPartner");', repl: 'if (false) throw new LeadError("x", "referralPartner");' },
    { why: 'a partner-less lead can still be submitted', find: 'if (!lead.referralPartner || !nonEmpty(lead.referralPartner.name)) throw new LeadError("cannot submit a lead with no referral partner to attribute the residual to", "referralPartner");', repl: 'if (false) throw new LeadError("x", "referralPartner");' }
  ]);

/* P6 — markSubmitted stakes the claim: it stamps WHEN/HOW the merchant was registered and advances new -> submitted,
   without mutating the original lead. That dated, attributed stamp is what earns the residual. */
proof(6, 'markSubmitted stamps the dated submission and advances new -> submitted (immutably)',
  'a merchant "sent to the processor" with no dated written record — no provable referral claim',
  (F) => {
    const l = F.buildLead(BIZ, VOL, { partner: PARTNER });
    const sub = F.markSubmitted(l, { at: '2026-12-19T10:00:00Z', ref: 'REF-123', via: 'portal' });
    return expectAll([
      ['original lead not mutated (still new)', l.status, 'new'],
      ['original submission still empty', l.submission.submittedAt, null],
      ['advanced to submitted', sub.status, 'submitted'],
      ['submittedAt stamped', sub.submission.submittedAt, '2026-12-19T10:00:00Z'],
      ['submission reference carried', sub.submission.ref, 'REF-123'],
      ['submission channel carried', sub.submission.via, 'portal'],
      ['referral partner preserved', sub.referralPartner.name, '7site, LLC']
    ]);
  },
  [
    { why: 'the status is never advanced to submitted', find: 'if (out.status === "new") out.status = "submitted";', repl: 'if (false) out.status = "submitted";' },
    { why: 'the submission timestamp is not stamped', find: 'submittedAt: nonEmpty(opts.at) ? String(opts.at).trim() : new Date().toISOString(),', repl: 'submittedAt: null,' }
  ]);

/* ---------- verdict ---------- */
console.log('\n' + proofs + ' proofs, ' + controls + ' negative controls' + (failed ? ': ' + failed + ' FAILED' : ', every control seen failing'));
console.log(failed ? 'FAIL' : 'ALL PASS');
process.exit(failed ? 1 : 0);
