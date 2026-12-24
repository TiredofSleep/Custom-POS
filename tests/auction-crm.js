/* @proof @auction @crm — the merchant book keeps a dated trail of every stage and note, and refuses a nameless or volume-less record, an unknown stage or an empty note */
/* Merchant CRM (pack: auction, unit A7): the proofs. Pure Node, no browser.
   The library is packs/shared/crm.js: a book of merchants carried through the boarding funnel with a dated activity
   trail — add (strict), setStage (dated history, same-stage no-op, stage vocabulary guarded), addNote (strict),
   get/history/search (forgiving). It composes with pipeline.js and reconcile.js with no adapter.

   Same discipline as the rest of the pack: every proof names the failure it prevents and carries NEGATIVE CONTROLS
   (a proof that cannot fail is not evidence). */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const FILE = path.join(__dirname, '..', 'packs', 'shared', 'crm.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const LIB = require(FILE);

function load(src, label) {
  const sandbox = { module: { exports: {} }, console: console, Date: Date, Math: Math };
  vm.runInNewContext(src, sandbox, { filename: label });
  return sandbox.module.exports;
}
const BASE = load(SRC, 'crm.base.js');
function mutant(find, repl) {
  const n = SRC.split(find).length - 1;
  if (n !== 1) throw new Error('mutation anchor must occur exactly once in crm.js, found ' + n + ': ' + find);
  return load(SRC.replace(find, () => repl), 'crm.mutant.js');
}

/* a valid merchant record (the lead.js shape). status omitted on purpose where defaulting is under test. */
const rec = (name, monthly, status) => {
  const r = { business: { name: name, vertical: 'auction', email: 'x@y.example', siteUrl: 'https://' + name.replace(/\s+/g, '') + '.example', location: 'AR' },
    volume: { monthlyCardVolumeCents: monthly, annualCardVolumeCents: monthly * 12, cardSharePct: 85 },
    referralPartner: { name: '7site, LLC', id: '' }, attribution: { source: 'open-network' } };
  if (status !== undefined) r.status = status;
  return r;
};

/* sane() must rely only on behaviour NO mutation below touches: that a valid add grows the book by one. */
function sane(F) {
  try { const bk = []; F.add(bk, rec('Sane Co', 1000)); return bk.length === 1; }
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
  console.log((ok ? '\u2713' : '\u2717') + ' P' + id + ' ' + title);
  console.log('      prevents: ' + prevents);
  out.forEach((l) => console.log(l));
  if (!ok) failed++;
}

/* P1 — add mints a stable id, defaults the stage to "new", and opens the activity trail with a dated "created". */
proof(1, 'add mints an id, defaults the stage to new, and opens the activity trail',
  'a merchant with no id (unaddressable) or a blank/garbage stage leaking into the pipeline',
  (F) => {
    const bk = []; const r = F.add(bk, rec('Alpha Auctions', 100000));   /* no status -> must default to new */
    return expectAll([
      ['the book grew by one', bk.length, 1],
      ['it got a non-empty id', r.id.length > 0, true],
      ['the stage defaulted to new', r.status, 'new'],
      ['the trail opened with exactly one entry', r.activity.length, 1],
      ['that entry is a dated "created" at the new stage', r.activity[0].kind + '/' + r.activity[0].to + '/' + (r.activity[0].at.length > 0), 'created/new/true']
    ]);
  },
  [
    { why: 'no id is minted (merchant unaddressable)', find: 'rec.id = nonEmpty(opts.id) ? String(opts.id).trim() : (nonEmpty(lead.id) ? String(lead.id).trim() : mint());', repl: 'rec.id = nonEmpty(opts.id) ? String(opts.id).trim() : (nonEmpty(lead.id) ? String(lead.id).trim() : "");' },
    { why: 'a garbage stage is not normalised to new', find: 'rec.status = STAGE_OK[lead.status] ? lead.status : "new";', repl: 'rec.status = lead.status;' }
  ]);

/* P2 — add refuses a record with no business name or no whole-cents volume (strict: never store corrupt state). */
proof(2, 'add refuses a nameless or volume-less record',
  'a corrupt merchant (no name, no volume) entering the book and later crashing the pipeline/reconcile math',
  (F) => {
    let threw = 0;
    try { F.add([], { business: { name: '' }, volume: { monthlyCardVolumeCents: 100 } }); } catch (e) { threw++; }
    try { F.add([], { business: { name: 'X' }, volume: {} }); } catch (e) { threw++; }
    return threw === 2 ? true : 'refused ' + threw + '/2';
  },
  [
    { why: 'the strict guard is removed (garbage stored)', find: 'var p = recordProblem(lead); if (p) throw new CrmError(p, "lead");', repl: 'var p = recordProblem(lead);' }
  ]);

/* P3 — setStage advances status, records a dated from/to history entry (+note), no-ops on same stage, and refuses
   an unknown stage. The stage vocabulary is the pipeline's; a typo must not invent a stage. */
proof(3, 'setStage records dated history, is a no-op on the same stage, and refuses an unknown stage',
  'a lost audit trail, churn entries for no real move, or a typo inventing a stage the pipeline can\'t count',
  (F) => {
    const bk = []; const r = F.add(bk, rec('Beta Estate', 200000, 'new'));
    F.setStage(bk, r.id, 'submitted', { at: '2026-01-02T00:00:00Z', note: 'registered in writing' });
    F.setStage(bk, r.id, 'submitted');   /* same stage -> no-op */
    let threw = 0; try { F.setStage(bk, r.id, 'banana'); } catch (e) { threw++; }
    const stages = F.history(r).filter((e) => e.kind === 'stage');
    return expectAll([
      ['status advanced to submitted', r.status, 'submitted'],
      ['exactly one stage entry (same-stage added none)', stages.length, 1],
      ['the entry carries from -> to', stages[0].from + '->' + stages[0].to, 'new->submitted'],
      ['the note rode along', stages[0].note, 'registered in writing'],
      ['an unknown stage was refused', threw, 1]
    ]);
  },
  [
    { why: 'same-stage still logs (churn)', find: 'if (rec.status === stage) return rec;', repl: 'if (false) return rec;' },
    { why: 'from/to are not recorded (dead audit trail)', find: 'rec.activity.push({ at: when, kind: "stage", from: rec.status, to: stage, note: nonEmpty(opts.note) ? String(opts.note).trim() : "" });', repl: 'rec.activity.push({ at: when, kind: "stage", from: "", to: "", note: "" });' },
    { why: 'an unknown stage is accepted', find: 'if (!STAGE_OK[stage]) throw new CrmError("unknown stage " + stage + " (one of " + STAGES.join("|") + ")", "stage");', repl: 'if (false) throw new CrmError("x", "stage");' }
  ]);

/* P4 — addNote appends a dated note and stamps `updated`; an empty note is refused. */
proof(4, 'addNote appends a dated note and refuses an empty one',
  'silent loss of a call/contact record, or an empty note cluttering the trail',
  (F) => {
    const bk = []; const r = F.add(bk, rec('Gamma Co', 300000));
    F.addNote(bk, r.id, 'called, left voicemail', { at: '2026-02-02T00:00:00Z' });
    let threw = 0; try { F.addNote(bk, r.id, '   '); } catch (e) { threw++; }
    const notes = F.history(r).filter((e) => e.kind === 'note');
    return expectAll([
      ['the note was appended', notes.length, 1],
      ['the note text is kept verbatim', notes[0].detail, 'called, left voicemail'],
      ['updated was stamped to the note time', r.updated, '2026-02-02T00:00:00Z'],
      ['an empty note was refused', threw, 1]
    ]);
  },
  [
    { why: 'an empty note is accepted', find: 'if (!nonEmpty(note)) throw new CrmError("a note is required", "note");', repl: 'if (false) throw new CrmError("a note is required", "note");' },
    { why: 'the note is not actually recorded', find: 'rec.activity.push({ at: when, kind: "note", detail: String(note).trim() });', repl: 'rec.activity.push({ at: when, kind: "zzz", detail: "" });' }
  ]);

/* P5 — search filters by stage and matches ALL query terms (AND), newest-updated first. */
proof(5, 'search filters by stage and ANDs query terms, newest-updated first',
  'a stage view leaking other stages, or a loose OR-match flooding the office with wrong merchants',
  (F) => {
    const bk = [];
    F.add(bk, rec('Oak Ridge Auctions', 100000, 'new'), { at: '2026-03-01T00:00:00Z' });
    F.add(bk, rec('Steel City Estate', 200000, 'boarded'), { at: '2026-03-02T00:00:00Z' });
    F.add(bk, rec('Oak Valley Estate', 150000, 'new'), { at: '2026-03-03T00:00:00Z' });
    return expectAll([
      ['"oak" matches both Oak merchants', F.search(bk, 'oak').map((r) => r.business.name).sort(), ['Oak Ridge Auctions', 'Oak Valley Estate']],
      ['stage=new keeps only new merchants', F.search(bk, '', { stage: 'new' }).map((r) => r.business.name).sort(), ['Oak Ridge Auctions', 'Oak Valley Estate']],
      ['"oak estate" is AND (only the one with both)', F.search(bk, 'oak estate').map((r) => r.business.name), ['Oak Valley Estate']],
      ['newest-updated first', F.search(bk, '')[0].business.name, 'Oak Valley Estate']
    ]);
  },
  [
    { why: 'the stage filter leaks other stages', find: 'if (opts.stage && r.status !== opts.stage) return false;', repl: 'if (false) return false;' },
    { why: 'search becomes a loose OR-match', find: 'return terms.every(function (t) { return hay.indexOf(t) >= 0; });', repl: 'return terms.some(function (t) { return hay.indexOf(t) >= 0; });' }
  ]);

/* composition (no mutation — a plain integration check): a CRM book IS a lead book, so pipeline/reconcile read it
   with no adapter. This is the whole reason the CRM sits under them. */
{
  const PIPE = require('../packs/shared/pipeline.js');
  const REC = require('../packs/shared/reconcile.js');
  const bk = [];
  const a = LIB.add(bk, rec('Ridgeline Auction Co.', 100000, 'live'));
  LIB.add(bk, rec('Delta Estate', 200000, 'boarded'));
  LIB.add(bk, rec('Hillside Co', 300000, 'new'));
  const s = PIPE.summarize(bk);
  const comp1 = s.count === 3 && s.wonCount === 2 && s.byStage.new.count === 1;
  console.log((comp1 ? '\u2713' : '\u2717') + ' composition: HubPipeline.summarize reads a CRM book directly (3 records, 2 won, 1 new)');
  if (!comp1) failed++;
  // and reconcile verifies a CRM record from a statement, keyed by the business name the CRM holds
  const r = REC.reconcile(bk, [{ merchantName: 'Ridgeline Auction Co.', periodStart: '2026-11-01', periodEnd: '2026-12-01', settledCents: 1000000, txnCount: 50 }], { asOf: '2026-12-15' });
  const comp2 = r.report.verified === 1 && r.leads.filter((x) => x.business.name === 'Ridgeline Auction Co.')[0].verified === true;
  console.log((comp2 ? '\u2713' : '\u2717') + ' composition: HubReconcile.reconcile verifies a CRM record from a statement');
  if (!comp2) failed++;
}

/* ---------- verdict ---------- */
console.log('\n' + proofs + ' proofs, ' + controls + ' negative controls' + (failed ? ': ' + failed + ' FAILED' : ', every control seen failing'));
console.log(failed ? 'FAIL' : 'ALL PASS');
process.exit(failed ? 1 : 0);
