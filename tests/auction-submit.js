/* @proof @auction @pipeline — the written partner registration is dated and referenced, refuses a lead lacking partner, name or volume, and never leaks SSN, EIN or bank data */
/* Submission (pack: auction, unit A7): the proofs. Pure Node, no browser.
   The library is packs/shared/submit.js: turn a lead into the WRITTEN REGISTRATION the operator delivers to the
   processing partner to stake the referral claim — channel-agnostic, dated, attributed, and carrying ONLY light
   fields (never sensitive underwriting data). The headline guards: P2 (an incomplete lead can't be registered) and
   P5 (the document never leaks SSN/EIN/bank).

   Same discipline as the other auction units: every proof names the failure it prevents and carries NEGATIVE
   CONTROLS (a copy of submit.js with one rule broken, whose own check must FAIL on that copy). */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const FILE = path.join(__dirname, '..', 'packs', 'shared', 'submit.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const LIB = require(FILE);

function load(src, label) {
  const sandbox = { module: { exports: {} }, console: console };
  vm.runInNewContext(src, sandbox, { filename: label });
  return sandbox.module.exports;
}
const BASE = load(SRC, 'submit.base.js');
function mutant(find, repl) {
  const n = SRC.split(find).length - 1;
  if (n !== 1) throw new Error('mutation anchor must occur exactly once in submit.js, found ' + n + ': ' + find);
  return load(SRC.replace(find, () => repl), 'submit.mutant.js');
}

const LEAD = {
  leadVersion: '0.2', created: '2026-12-01T00:00:00Z', status: 'new',
  referralPartner: { name: '7site, LLC', id: '' },
  business: { name: 'Ridgeline Auction Co.', contact: 'A. Owner', email: 'owner@ridgeline.example', phone: '555-0100', location: 'Anytown, AR', vertical: 'auction', siteUrl: 'https://ridgeline.example' },
  volume: { monthlyCardVolumeCents: 850000, annualCardVolumeCents: 10200000, cardSharePct: 85, salesCount: 2, basis: 'cardSharePct is an assumption; figures are an estimate.' },
  submission: { submittedAt: null, ref: '', via: '' },
  attribution: { source: 'open-network', campaign: '' }
};
const AT = '2026-12-19T10:00:00Z';
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function without(pathStr) { const l = clone(LEAD); const parts = pathStr.split('.'); let o = l; for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]]; delete o[parts[parts.length - 1]]; return l; }

/* sane() must rely only on behaviour NO mutation below touches: the registration document is a string that names
   the merchant (every mutation leaves the merchant line intact on the full, valid LEAD). */
function sane(F) {
  try { const r = F.buildRegistration(LEAD, { at: AT }); return typeof r.document === 'string' && /Ridgeline Auction Co\./.test(r.document); }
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
    if (!e || e.code !== 'SUBMIT_REFUSED') return label + ' threw something other than a refusal: ' + (e && e.message);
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

/* P1 — buildRegistration produces the dated, written registration: it names the referral partner and the merchant,
   carries the volume forecast and the reference, and returns the submittedAt + channel the caller stamps with. */
proof(1, 'buildRegistration produces a dated written registration naming partner, merchant, volume and reference',
  'a submission with no written artifact — nothing that makes the "in writing" referral claim real',
  (F) => {
    const r = F.buildRegistration(LEAD, { channel: 'email', at: AT });
    return expectAll([
      ['submittedAt carried', r.submittedAt, AT],
      ['channel normalized', r.channel, 'email'],
      ['document names the referral partner', /7site, LLC/.test(r.document), true],
      ['document names the merchant', /Ridgeline Auction Co\./.test(r.document), true],
      ['document carries the dated in-writing line', /Submitted in writing on 2026-12-19/.test(r.document), true],
      ['document carries the volume forecast', /Estimated monthly card volume: \$/.test(r.document), true],
      ['document carries the reference', r.document.indexOf(r.ref) >= 0, true]
    ]);
  },
  [
    { why: 'the referral partner is not named in the registration (no one to attribute it to)', find: 'var b = lead.business, v = lead.volume, partner = lead.referralPartner.name;', repl: 'var b = lead.business, v = lead.volume, partner = "";' },
    { why: 'the volume forecast is dropped from the registration', find: '"Estimated monthly card volume: "', repl: '"omitted: "' }
  ]);

/* P2 — STRICT: an incomplete lead cannot be registered. buildRegistration refuses (and names the field) when there
   is no referral partner, no business name, or no volume forecast — we never send the partner an unusable one. */
proof(2, 'buildRegistration refuses an unregistrable lead (no partner, no name, no volume) and names the field',
  'registering a junk or un-attributed merchant — wasted partner intake, or a claim that earns nothing',
  (F) => {
    const problems = [];
    let r = refusal('no referral partner', () => F.buildRegistration(Object.assign(clone(LEAD), { referralPartner: { name: '  ' } })), 'referralPartner'); if (r !== true) problems.push(r);
    r = refusal('no business name', () => F.buildRegistration(without('business.name')), 'business.name'); if (r !== true) problems.push(r);
    r = refusal('no volume forecast', () => F.buildRegistration(Object.assign(clone(LEAD), { volume: {} })), 'volume'); if (r !== true) problems.push(r);
    return problems.length ? problems.join('; ') : true;
  },
  [
    { why: 'a lead with no referral partner is registered anyway', find: 'if (!lead.referralPartner || !nonEmpty(lead.referralPartner.name)) return ["no referral partner to attribute the registration to", "referralPartner"];', repl: 'if (false) return ["x", "referralPartner"];' },
    { why: 'a nameless business is registered anyway', find: 'if (!nonEmpty(b.name)) return ["business.name is required", "business.name"];', repl: 'if (false) return ["x", "business.name"];' },
    { why: 'a lead with no forecast is registered anyway', find: 'if (!isInt(v.monthlyCardVolumeCents) || v.monthlyCardVolumeCents < 0) return ["a volume forecast is required", "volume"];', repl: 'if (false) return ["x", "volume"];' }
  ]);

/* P3 — channel normalization: a known channel passes (case-insensitive), an unknown one falls back to the default,
   and the document states the channel. So the partner's real intake channel is a config choice, not a guess. */
proof(3, 'the channel is normalized (known passes case-insensitively, unknown falls back to the default)',
  'a typo\'d or made-up channel silently riding along instead of resolving to a real one',
  (F) => {
    return expectAll([
      ['PORTAL -> portal', F.buildRegistration(LEAD, { channel: 'PORTAL', at: AT }).channel, 'portal'],
      ['Form -> form (direct)', F.normalizeChannel('Form'), 'form'],
      ['unknown -> default email', F.buildRegistration(LEAD, { channel: 'nonsense', at: AT }).channel, 'email'],
      ['missing -> default email', F.buildRegistration(LEAD, { at: AT }).channel, 'email'],
      ['document states the channel', /Channel: portal/.test(F.buildRegistration(LEAD, { channel: 'portal', at: AT }).document), true]
    ]);
  },
  [
    { why: 'any string is accepted as a channel', find: 'return (isStr(c) && CHANNELS[c.toLowerCase().trim()]) || DEFAULT_CHANNEL;', repl: 'return c;' },
    { why: 'the fallback default is wrong', find: 'var DEFAULT_CHANNEL = "email";', repl: 'var DEFAULT_CHANNEL = "portal";' }
  ]);

/* P4 — the reference: generated as PARTNER-MERCHANT-YYYYMMDD, stable across different times on the same day, and
   fully overridable by opts.ref (so a partner-supplied confirmation number wins). */
proof(4, 'the reference is generated (partner-merchant-date), stable per day, and overridable by opts.ref',
  'registrations the operator and partner can\'t quote back to each other, or that churn a new id every call',
  (F) => {
    const a = F.buildRegistration(LEAD, { at: '2026-12-19T10:00:00Z' }).ref;
    const b = F.buildRegistration(LEAD, { at: '2026-12-19T23:30:00Z' }).ref;
    return expectAll([
      ['ref is non-empty', a.length > 0, true],
      ['ref ends in the date', /20261219$/.test(a), true],
      ['ref carries partner + merchant tokens', /7SITE/.test(a) && /RIDGELINE/.test(a), true],
      ['ref is stable across same-day times', a, b],
      ['opts.ref overrides entirely', F.buildRegistration(LEAD, { ref: 'REF-CONF-1' }).ref, 'REF-CONF-1']
    ]);
  },
  [
    { why: 'no reference is generated', find: 'var ref = nonEmpty(opts.ref) ? String(opts.ref).trim() : makeRef(lead, submittedAt);', repl: 'var ref = nonEmpty(opts.ref) ? String(opts.ref).trim() : "";' },
    { why: 'the reference omits the date (not stable/identifiable per submission)', find: 'var d = String(dateOnly(dateStr) || "").replace(/-/g, "");', repl: 'var d = "";' }
  ]);

/* P5 — THE BOUNDARY: the registration document carries only light fields. Even if a caller smuggles sensitive
   underwriting data onto the lead, it must NEVER appear in the document (that data belongs only on the processor's
   own secure application). */
proof(5, 'the registration document never leaks sensitive underwriting data (SSN/EIN/bank)',
  'the operator ever putting a merchant SSN/EIN/bank into an emailed or printed document',
  (F) => {
    const dirty = clone(LEAD);
    dirty.ssn = '000-00-0000'; dirty.business.ssn = '000-00-0000'; dirty.business.ein = '00-1234567'; dirty.business.bankAccount = '123456789';
    const r = F.buildRegistration(dirty, { at: AT });
    const blob = r.document.toLowerCase();
    const leaked = ['000-00-0000', '00-1234567', '123456789'].filter((v) => blob.indexOf(v.toLowerCase()) >= 0);
    return expectAll([
      ['no sensitive value in the document', leaked, []],
      ['the light fields it SHOULD carry are present', [/Ridgeline Auction Co\./.test(r.document), /Estimated monthly card volume: \$/.test(r.document)], [true, true]]
    ]);
  },
  [
    { why: 'a sensitive field passed in would be printed in the document', find: '"Website: " + b.siteUrl,', repl: '"Website: " + b.siteUrl, "SSN: " + b.ssn,' }
  ]);

/* ---------- verdict ---------- */
console.log('\n' + proofs + ' proofs, ' + controls + ' negative controls' + (failed ? ': ' + failed + ' FAILED' : ', every control seen failing'));
console.log(failed ? 'FAIL' : 'ALL PASS');
process.exit(failed ? 1 : 0);
