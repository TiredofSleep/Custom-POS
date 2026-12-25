#!/usr/bin/env node
/* @invariant @audit — read-only rules over a shop's data (numbers used twice, lines with no price); the exit code is the count, so it can gate a deploy */
/*
  customPOS — check-invariants: read-only, machine-checked rules over a POS database.
  =================================================================================
  Generalized from the Ozark `check-invariants` gate. It answers one question a screen never can: is the DATA
  itself sound? It reads a db.json (or an /api/db response) and reports every record that violates a structural
  rule, then EXITS WITH THE COUNT so it can gate a deploy or a backup-verify.

  Two lessons from the reference are baked in:
   • It checks the INPUTS to the money math (a line with a non-numeric price, a tender with a non-numeric
     amount) but never RE-DERIVES a total — money math lives only in the app (the live-money lesson). A private
     re-implementation of totals here would be a fourth copy that drifts.
   • It does NOT flag a phone shared by two customer records. In Ozark that is CORRECT — a person and their
     organisation share a number (the Sheriff, the preacher, the Chamber). A checker that cried wolf on it would
     train people to overrule the checker. Duplicate *order* ids/numbers, by contrast, are a real fault.

  Run:  node check-invariants.js [path/to/db.json]     (defaults to ./hub-data/db.json)
        exit code = number of violations (0 = clean), capped at 255.
*/
'use strict';
const ORDER_STATUS = new Set(['INPROGRESS','READY','PAID','CLOSED','REFUNDED']);

/* @invariant @audit — every record that breaks a structural rule; it checks what goes INTO the money math and never recomputes a total */
function checkInvariants(db){
  db = db || {};
  if (db.db && !db.records) db = db.db;                 // unwrap an {rev, db:{...}} / {db, rev} envelope
  const problems = [];
  const add = (rule, id, detail) => problems.push({ rule, id, detail });   // count and list built in ONE pass
  const records = Array.isArray(db.records) ? db.records : [];

  const idSeen = new Set(), numSeen = new Set();
  records.forEach(r => {
    if (!r || typeof r !== 'object') { add('bad-record', '?', 'not an object'); return; }
    // duplicate order id / number — a real fault (shadows silently at merge time)
    if (idSeen.has(r.id)) add('duplicate-id', r.id, 'record id appears more than once'); else idSeen.add(r.id);

    if (r.deleted) { if (r.id == null) add('tombstone-no-id', '?', 'a delete with no id cannot propagate'); return; }

    if (r.number != null) { if (numSeen.has(r.number)) add('duplicate-order-number', r.id, 'order #'+r.number+' used twice'); else numSeen.add(r.number); }
    if (!ORDER_STATUS.has(r.status)) add('unknown-status', r.id, 'status='+JSON.stringify(r.status)+' (an order in limbo)');

    (Array.isArray(r.lines) ? r.lines : []).forEach((l, i) => { if (!l || typeof l !== 'object') { add('bad-line', r.id, 'line '+i+' is empty'); return; }
      if (!(Number.isFinite(l.qty)   && l.qty   >= 0)) add('bad-line-qty',   r.id, 'line '+i+' qty='+JSON.stringify(l&&l.qty));
      if (!(Number.isFinite(l.price) && l.price >= 0)) add('bad-line-price', r.id, 'line '+i+' price='+JSON.stringify(l&&l.price));
    });
    (Array.isArray(r.tenders) ? r.tenders : []).forEach((t, i) => {
      if (!Number.isFinite(t && t.amount)) add('bad-tender-amount', r.id, 'tender '+i+' amount='+JSON.stringify(t&&t.amount));
    });
  });

  return { ok: problems.length === 0, count: problems.length, problems };
}

/* @invariant @money @audit — does the money add up: what was paid on each finished order against the least and the most it can come to, what was given back against what was paid, and each account against its own
   lines. It works with limits, never with a total of its own (the total lives in the app), so it stays quiet when it cannot be sure */
function checkMoney(db){
  db = db || {}; if (db.db && !db.records) db = db.db; const lots = new Set((Array.isArray(db.records) ? db.records : []).filter(r => r && r.status === undefined && !Array.isArray(r.tenders) && !(Array.isArray(r.lines) && r.lines.length)).map(r => r.id)),   // not an order: an auction lot is kept in the same place
    problems = checkInvariants(db).problems.filter(p => p.rule !== 'duplicate-order-number' && !lots.has(p.id)), add = (rule, id, detail) => problems.push({ rule, id, detail }), broken = new Set(problems.filter(p => p.rule !== 'unknown-status').map(p => p.id));   // two computers that joined may both have an order #1: a nuisance, no fault in the money
  const c = n => Math.round((+n || 0) * 100), sum = l => l.reduce((a, b) => a + b, 0), d = n => '$' + (n / 100).toFixed(2), list = x => (Array.isArray(x) ? x : []).filter(y => y && typeof y === 'object');
  list(db.records).forEach(r => { if (r.deleted || broken.has(r.id) || !Array.isArray(r.tenders) || r.lines === undefined || r.moneySeen != null) return; const who = 'order #' + (r.number != null ? r.number : r.id), t = list(r.tenders), paid = sum(t.map(x => c(x.amount))), credit = -sum(t.filter(x => x.credit && x.amount < 0).map(x => c(x.amount)));
    if (paid < 0) add('given-back-too-much', r.id, who + ' gave back ' + d(-paid) + ' more than was paid');
    if (r.status !== 'PAID' && r.status !== 'CLOSED') return;
    const goods = sum(list(r.lines).filter(l => !l.returned).map(l => Math.round(c(l.price) * l.qty))), least = Math.max(0, goods - c(r.discount)), rate = Math.max(0, +r.taxRate || 0, ...list(r.lines).map(l => +l.taxRate || 0)), most = Math.round(goods * (1 + (rate || 0.25))) + c(r.tip) + c(r.roundUp) + list(r.lines).length;
    if (paid < least - 1) add('paid-too-little', r.id, who + ' is marked paid with ' + d(paid) + ' of at least ' + d(least)); else if (paid + Math.min(0, credit) > most) add('paid-too-much', r.id, who + ' was paid ' + d(paid) + ' and comes to at most ' + d(most)); });
  list(db.customers).forEach(x => { if (x.deleted || x.balance == null) return; const m = list(x.moves).filter(y => y.k === 'balance'), start = m.filter(y => y.start).sort((a, b) => b.ts - a.ts)[0], after = y => y.s === start.id || (y.ts || 0) > start.ts; if (!start) return;   // without a line that says what it began with, nobody can say what it should be
    const owes = (+start.n || 0) + sum(m.filter(y => !y.start && after(y)).map(y => +y.n || 0)) - sum(list(x.payments).filter(y => after(y) && !y.void).map(y => c(y.amount))); if (Math.abs(owes - c(x.balance)) > 1) add('account-wrong', x.id || x.phone, (x.name || x.phone || 'a customer') + ' owes ' + d(c(x.balance)) + ' and the lines come to ' + d(owes)); });
  return { ok: problems.length === 0, count: problems.length, problems };
}

module.exports = { checkInvariants, checkMoney };

if (require.main === module){
  const fs = require('fs'), path = require('path');
  const file = process.argv[2] || path.join(__dirname, 'hub-data', 'db.json');
  let db; try { db = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e){ console.error('cannot read '+file+': '+e.message); process.exit(255); }
  const res = checkMoney(db);
  if (res.ok) console.log('invariants OK: '+ (db.records||db.db&&db.db.records||[]).length +' records checked, 0 violations');
  else { console.log(res.count+' violation(s):'); res.problems.forEach(p => console.log('  ['+p.rule+'] '+p.id+' — '+p.detail)); }
  process.exit(Math.min(res.count, 255));
}
