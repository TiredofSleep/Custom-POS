'use strict';
/* ============================================================================
 * THE HUB'S DATABASE — node:sqlite behind the hub's two-call store (load, save)
 * @hub @storage @fact — the hub's facts, enrolments, cursors and alerts in one SQLite file, each save one all-or-nothing transaction
 * ----------------------------------------------------------------------------
 * (2026-09-23) Owner: "are we on v2 with SQL?" — the first step of ARCHITECTURE-V2's "Next". Node 22 went onto the
 * server beside Node 18 the same night (a separate install; the live hub still ran Node 18 then). node:sqlite is built
 * into Node 22+, so the zero-dependency law holds.
 *
 * The hub's logic does not change: it still hands a whole snapshot to save() and believes it only when save()
 * returned. What changes is what a save IS:
 *   · ONE TRANSACTION. New facts, enrolments, cursors and alerts land together or not at all. A throw rolls back
 *     every row; the hub turns the throw into "retry" and undoes what it staged. Nothing is ever half-written.
 *   · FACTS ARE APPEND-ONLY ROWS keyed by position, with a UNIQUE id, so the database itself refuses a second copy of
 *     a fact, below the hub's own idempotency check.
 *   · ONE HUB PER STORE — the logic map's declared hole, closed. The store opens in EXCLUSIVE locking mode and
 *     writes at once, so it takes the file's exclusive lock and holds it until close(). A second hub process on
 *     the same file cannot read it and refuses to start ("another hub process holds this store"), so two hubs can
 *     never hand out the same position to different facts.
 *   · A ROW THAT FAILS AT BOOT IS KEPT, NOT DELETED. The hub quarantines a row that does not verify (altered at
 *     rest); the first save after that boot moves it to the quarantine table, so the next boot is clean and the
 *     evidence stays for a person.
 *   · ALERTS ARE ROWS (E14 / E82, 9/25). Each alert is one row, written when it is new or changed, never deleted; each alert
 *     key (what stops a repeat) is one row, written once. A save no longer rewrites every alert the hub ever raised, so a
 *     save costs the same with ten alerts or ten thousand. load() hands back the newest ALERT_LOAD and every key. A store
 *     written before this keeps its alerts: the first open moves them from the old meta value into the rows.
 * ========================================================================== */
const { DatabaseSync } = require('node:sqlite');

const META_KEYS = ['epoch', 'head', 'devices', 'cursors'];
const ALERT_LOAD = 1000;                                           // the newest alerts a load hands the hub (hub.js ALERT_KEEP)
/* §1090: the indexed expressions — every read through events_agg / events_type repeats them EXACTLY (SQLite matches an expression
   index by its text) and names the index (INDEXED BY: the file has no ANALYZE statistics, so the planner might scan by position) */
const AGG_EXPR = "(CASE WHEN json_valid(body) THEN json_extract(body,'$.aggregate') END)";
const TYPE_EXPR = "(CASE WHEN json_valid(body) THEN json_extract(body,'$.type') END)";
const READ_MAX = 5000;                                             /* the most rows one read hands back (plan A: ≤ 1,000 on a request path, 2,000 at boot) */
const PATH_OK = /^[A-Za-z0-9_]+(\.[A-Za-z0-9_]+)*$/;                /* a payload path heldIn may look up: names and dots only */

/* @hub @storage — an alert's version: a new one, or a counted one that counted again (the stranger's knock), is written again */
function alertVersion(a) { return String(a.ts || 0) + ':' + String(a.n || 0) + ':' + String(a.lastAt || 0); }
/* @hub @storage — a store written before 9/25 kept every alert in one meta value, rewritten on each save: move them into
   the rows once, inside the opening transaction, and drop the old value (nothing is lost; the next open finds none) */
function alertsIntoRows(db) {
  const J = function (k) { const r = db.prepare('SELECT v FROM meta WHERE k = ?').get(k); if (!r) return null; try { return JSON.parse(r.v); } catch (e) { return null; } };
  const old = J('alerts'), oldKeys = J('alertKeys');
  if (old == null && oldKeys == null) return;
  const pa = db.prepare('INSERT OR IGNORE INTO alerts (k, body) VALUES (?, ?)'), pk = db.prepare('INSERT OR IGNORE INTO alertkeys (k) VALUES (?)');
  (Array.isArray(oldKeys) ? oldKeys : []).forEach(function (k) { if (typeof k === 'string') pk.run(k); });
  (Array.isArray(old) ? old : []).forEach(function (a) { if (a && typeof a.key === 'string') { pa.run(a.key, JSON.stringify(a)); pk.run(a.key); } });
  db.prepare('DELETE FROM meta WHERE k IN (?, ?)').run('alerts', 'alertKeys');
}
/* @hub @storage — the hub's SQLite file, locked to one process; a store from before 9/25 has its alert list moved into rows once */
function openSqliteStore(file, opts) {
  opts = opts || {};
  const db = new DatabaseSync(file);
  try {
    db.exec('PRAGMA locking_mode = EXCLUSIVE');                    // never release a file lock once taken
    db.exec('PRAGMA journal_mode = DELETE');                       // rollback journal: the exclusive lock is the whole file's
    db.exec('PRAGMA synchronous = FULL');                          // durable before the hub speaks
    db.exec('BEGIN IMMEDIATE');
    db.exec('CREATE TABLE IF NOT EXISTS events (pos INTEGER PRIMARY KEY, id TEXT NOT NULL UNIQUE, body TEXT NOT NULL)');
    db.exec('CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
    db.exec('CREATE TABLE IF NOT EXISTS quarantine (qid INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, pos INTEGER, id TEXT, body TEXT, why TEXT)');
    db.exec('CREATE TABLE IF NOT EXISTS alerts (seq INTEGER PRIMARY KEY AUTOINCREMENT, k TEXT NOT NULL UNIQUE, body TEXT NOT NULL)');
    db.exec('CREATE TABLE IF NOT EXISTS alertkeys (seq INTEGER PRIMARY KEY AUTOINCREMENT, k TEXT NOT NULL UNIQUE)');
    /* §1090 (plan A step 1, owner 12/12 "yes build step 1"): each fact's aggregate and type indexed beside its position, once — add-only,
       so an older build opens the file as before. Guarded by json_valid: one damaged body must never stop the index (or the start);
       its row indexes as NULL and is found by position only. Built on the first start of this build. */
    db.exec('CREATE INDEX IF NOT EXISTS events_agg ON events(' + AGG_EXPR + ', pos)');
    db.exec('CREATE INDEX IF NOT EXISTS events_type ON events(' + TYPE_EXPR + ', pos)');
    alertsIntoRows(db);
    db.prepare('INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)').run('openedAt', JSON.stringify({ at: Date.now(), pid: process.pid }));   // a WRITE: takes the exclusive lock, held until close()
    db.exec('COMMIT');
  } catch (e) {
    try { db.close(); } catch (_) {}
    const busy = /locked|busy/i.test(String((e && e.message) || e));
    throw new Error(busy ? 'another hub process holds this store (' + file + ') — one hub per store; this one will not start'
                         : 'the hub store could not be opened (' + String((e && e.message) || e) + ')');
  }

  const q = {
    rows: db.prepare('SELECT pos, id, body FROM events ORDER BY pos'),
    ids: db.prepare('SELECT pos, id FROM events ORDER BY pos'),             /* 11/24 (§1059): the first save's check reads no body */
    quarantineRow: db.prepare('INSERT INTO quarantine (at, pos, id, body, why) SELECT ?, pos, id, body, ? FROM events WHERE pos = ?'),   /* 11/24 (§1059 fix round 1): a row set aside copied inside SQLite — its stored bytes exact, never through a JS string */
    meta: db.prepare('SELECT k, v FROM meta'),
    put: db.prepare('INSERT INTO events (pos, id, body) VALUES (?, ?, ?)'),
    setMeta: db.prepare('INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)'),
    maxPos: db.prepare('SELECT COALESCE(MAX(pos), 0) AS m FROM events'),
    drop: db.prepare('DELETE FROM events WHERE pos = ?')
  };
  let savedHead = 0, reconciled = false, closed = false, savedKeyCount = 0;
  const written = { alerts: 0, keys: 0, saves: 0 };                // what the saves wrote (the proof of E82; the watch may show it)
  const savedAlert = new Map();                                    // alert key -> the version the store holds
  q.putAlert = db.prepare('INSERT OR REPLACE INTO alerts (k, body) VALUES (?, ?)');
  q.putKey = db.prepare('INSERT OR IGNORE INTO alertkeys (k) VALUES (?)');
  /* @hub @storage — a fact as stored in its row, without the position and epoch that have columns of their own */
  function bodyOf(e) { const x = Object.assign({}, e); delete x.pos; delete x.epoch; return JSON.stringify(x); }

  /* load: null for a new store; otherwise the hub's snapshot shape. A row whose body is not JSON comes back as a
     fact that cannot verify, so the hub quarantines it and counts it. */
  /* @hub @storage — the store as the hub's snapshot (null when new): every fact, the meta, the newest ALERT_LOAD alert rows and every alert key */
  function load() {
    const meta = {}; q.meta.all().forEach(function (r) { meta[r.k] = r.v; });
    const rows = q.rows.all();
    if (!rows.length && meta.epoch == null) return null;
    const J = function (k, d) { try { return meta[k] == null ? d : JSON.parse(meta[k]); } catch (e) { return d; } };
    const master = rows.map(factOf);
    const al = alertRows();
    return { epoch: J('epoch', null), head: J('head', 0), master: master, devices: J('devices', []), cursors: J('cursors', []), alerts: al.alerts, alertKeys: al.alertKeys };
  }
  /* @hub @storage @fact — one row as a fact: its body with its position; a body that is not JSON comes back as a fact that cannot verify ({id, damaged}), so the hub sets it aside and counts it */
  function factOf(r) { let e; try { e = JSON.parse(r.body); } catch (err) { e = { id: r.id, damaged: true }; } e.pos = r.pos; return e; }
  /* @hub @storage — the newest ALERT_LOAD alert rows and every alert key, as a load hands them; what the store holds of each is remembered, so a save writes only what is new or changed (E82) */
  function alertRows() {
    const alerts = db.prepare('SELECT body FROM (SELECT seq, body FROM alerts ORDER BY seq DESC LIMIT ?) ORDER BY seq').all(ALERT_LOAD).map(function (r) { try { return JSON.parse(r.body); } catch (e) { return null; } }).filter(Boolean);
    const alertKeys = db.prepare('SELECT k FROM alertkeys ORDER BY seq').all().map(function (r) { return r.k; });
    savedAlert.clear(); alerts.forEach(function (a) { savedAlert.set(a.key, alertVersion(a)); }); savedKeyCount = alertKeys.length;
    return { alerts: alerts, alertKeys: alertKeys };
  }

  /* save: one transaction. The first save after a boot also moves rows the hub did not keep to quarantine.
     11/24 (§1059): that check reads each row's position and id only; a row it moves is copied to quarantine inside SQLite. It read
     every body again (a second whole read of the table at every start), when load() had just read them
     all.
     Fix round 1 (the skeptic): the move is INSERT … SELECT, so a row moved keeps its stored bytes exactly — through a JS string (as
     before §1059, too) bytes that are not UTF-8 came back as U+FFFD, in the very row kept as evidence. */
  /* @hub @storage — one transaction: the new facts, the meta, and only a new or changed alert row and a new key (E82); a failure leaves nothing */
  function save(snap) {
    if (closed) throw new Error('the hub store is closed');
    const alertsNow = new Map(); let nk = 0;                      // only a new or changed alert is written, and only a new key
    db.exec('BEGIN IMMEDIATE');
    try {
      if (!reconciled) {
        const kept = new Map(); (snap.master || []).forEach(function (e) { kept.set(e.pos, e.id); });
        const now = Date.now();
        q.ids.all().forEach(function (r) {
          if (kept.get(r.pos) === r.id) return;
          q.quarantineRow.run(now, 'did not verify when the hub loaded it', r.pos);
          q.drop.run(r.pos);
        });
        savedHead = q.maxPos.get().m;
      }
      const m = snap.master || []; let i = m.length - 1;
      while (i >= 0 && m[i].pos > savedHead) i--;                // master is in position order: only the tail is new
      for (let j = i + 1; j < m.length; j++) q.put.run(m[j].pos, m[j].id, bodyOf(m[j]));
      META_KEYS.forEach(function (k) { q.setMeta.run(k, JSON.stringify(snap[k] == null ? null : snap[k])); });
      (snap.alerts || []).forEach(function (a) { if (!a || typeof a.key !== 'string') return; const v = alertVersion(a); if (savedAlert.get(a.key) !== v) { q.putAlert.run(a.key, JSON.stringify(a)); alertsNow.set(a.key, v); } });
      const ks = snap.alertKeys || [];
      for (let j = Math.min(savedKeyCount, ks.length); j < ks.length; j++) if (typeof ks[j] === 'string') { q.putKey.run(ks[j]); nk++; }
      if (typeof opts.beforeCommit === 'function') opts.beforeCommit();   // test seam: a failure here must leave nothing behind
      db.exec('COMMIT');
    } catch (e) {
      try { db.exec('ROLLBACK'); } catch (_) {}
      throw e;                                                    // the hub turns this into "retry" and undoes what it staged
    }
    if (!reconciled) pending.clear();                             /* §1090: the rows marked for quarantine were just moved there */
    reconciled = true; savedHead = Math.max(savedHead, Number(snap.head) || 0);
    alertsNow.forEach(function (v, k) { savedAlert.set(k, v); }); savedKeyCount = Math.max(savedKeyCount, (snap.alertKeys || []).length);
    written.saves++; written.alerts += alertsNow.size; written.keys += nk;
    return true;
  }

  /* @hub @storage — closes the database once, releasing the lock that keeps a second hub off it */
  function close() { if (closed) return; closed = true; try { db.close(); } catch (_) {} }   // releases the lock
  /* @hub @storage @fact — the facts set aside because they could not verify, with the reason, in order */
  function quarantined() { return db.prepare('SELECT pos, id, why FROM quarantine ORDER BY qid').all().map(function (r) { return { pos: r.pos, id: r.id, why: r.why }; }); }
  /* @storage @backup — a consistent copy of the WHOLE database (facts, enrolments, cursors, alerts, quarantine) into a NEW file:
     SQLite's VACUUM INTO on this connection, between saves (audit E9). It never writes over a file that is already there. */
  function copyTo(dest) {
    if (closed) throw new Error('the hub store is closed');
    if (require('fs').existsSync(dest)) throw new Error('the copy goes to a new file only — ' + dest + ' is already there');
    db.prepare('VACUUM INTO ?').run(String(dest));
    return dest;
  }

  /* ---- §1090 (plan A step 1, owner 12/12): THE STORE'S READS — what the hub will read from the file instead of holding every fact in
     memory (a plan in steps). Nothing in the hub calls them yet; steps 2-7 move it onto
     them. Rules: positions are the keyset (pos > p ORDER BY pos), a read hands back at most READ_MAX rows, every read is .all() (never
     iterate(): a refused save's ROLLBACK would abort an open statement), a read through an index names it, and a row marked for
     quarantine (markPending) is skipped by every read until the first save moves it there. A damaged body is never silently lost:
     by position it comes back as {id, pos, damaged}; it indexes as NULL, so no aggregate or type read can name it. ---- */
  const pending = new Set();
  const r = {
    count: db.prepare('SELECT COUNT(*) AS n FROM events'),
    page: db.prepare('SELECT pos, id, body FROM events WHERE pos > ? ORDER BY pos LIMIT ?'),
    range: db.prepare('SELECT pos, id, body FROM events WHERE pos > ? AND pos <= ? ORDER BY pos LIMIT ?'),
    byId: db.prepare('SELECT pos, id, body FROM events WHERE id = ?'),
    hashById: db.prepare("SELECT pos, CASE WHEN json_valid(body) THEN json_extract(body,'$.hash') END AS h FROM events WHERE id = ?"),
    idAt: db.prepare('SELECT id FROM events WHERE pos = ?'),
    aggAfter: db.prepare('SELECT pos, id, body FROM events INDEXED BY events_agg WHERE ' + AGG_EXPR + ' = ? AND pos > ? ORDER BY pos LIMIT ?'),
    aggCount: db.prepare('SELECT COUNT(*) AS n FROM events INDEXED BY events_agg WHERE ' + AGG_EXPR + ' = ? AND pos > ?'),
    aggAt: db.prepare('SELECT ' + AGG_EXPR + ' AS a FROM events WHERE pos = ?'),
    aggKeys: db.prepare("SELECT pos, id, json_extract(body,'$.hlc') AS h, json_extract(body,'$.station') AS st, json_extract(body,'$.sseq') AS sq, json_type(body,'$.sseq') AS sqt FROM events INDEXED BY events_agg WHERE " + AGG_EXPR + ' = ? AND pos > ? AND pos <= ? ORDER BY pos LIMIT ?'),
    bodiesAt: db.prepare('SELECT pos, id, body FROM events WHERE pos IN (SELECT value FROM json_each(?)) ORDER BY pos'),
    typeAfter: db.prepare('SELECT pos, id, body FROM events INDEXED BY events_type WHERE ' + TYPE_EXPR + ' = ? AND pos > ? ORDER BY pos LIMIT ?'),
    heldText: db.prepare('SELECT pos, id, body FROM events INDEXED BY events_type WHERE ' + TYPE_EXPR + ' = ? AND json_extract(body, ?) = ? AND pos > ? ORDER BY pos LIMIT ?')
  };
  /* @hub @storage — a read's row count as a whole number from 1 to READ_MAX (a wrong one refused, not guessed) */
  function lim(n) { const k = Number(n); if (!Number.isInteger(k) || k < 1) throw new Error('a store read takes a row count of at least 1'); return Math.min(k, READ_MAX); }
  /* @hub @storage — a keyset read filled to n rows past the marked ones: fetch(after, limit) is asked again after the last row it gave until n are kept or it runs out */
  function fill(fetch, p, n) {
    const out = []; let after = Number(p) || 0;
    for (;;) {
      const want = n - out.length, rows = fetch(after, want);
      for (let i = 0; i < rows.length; i++) if (!pending.has(rows[i].pos)) out.push(rows[i]);
      if (rows.length < want || out.length >= n) return out;
      after = rows[rows.length - 1].pos;
    }
  }
  /* @hub @storage @fact — the facts after position p, in order, at most n (the boot stream's and a pull's page) */
  function pageAfter(p, n) { return fill(function (a, k) { return r.page.all(a, k); }, p, lim(n)).map(factOf); }
  /* @hub @storage @fact — the facts after p up to and including q, in order, at most n */
  function range(p, q2, n) { return fill(function (a, k) { return r.range.all(a, Number(q2) || 0, k); }, p, lim(n)).map(factOf); }
  /* @hub @storage @backup — the rows after p up to q as stored ({pos, id, body}: the body's text, never parsed — the hourly copy's read) */
  function rawRange(p, q2, n) { return fill(function (a, k) { return r.range.all(a, Number(q2) || 0, k); }, p, lim(n)).map(function (x) { return { pos: x.pos, id: x.id, body: x.body }; }); }
  /* @hub @storage @fact — one fact by its id, or null */
  function byId(id) { const x = r.byId.get(String(id)); return x && !pending.has(x.pos) ? factOf(x) : null; }
  /* @hub @storage @sync — a fact's position and hash by its id ({pos, hash}; hash null for a damaged body), or null — the idempotency key's look-up through the UNIQUE(id) index */
  function hashById(id) { const x = r.hashById.get(String(id)); return x && !pending.has(x.pos) ? { pos: x.pos, hash: x.h == null ? null : String(x.h) } : null; }
  /* @hub @storage — the id held at a position, or null */
  function idAt(p) { const x = r.idAt.get(Number(p) || 0); return x && !pending.has(Number(p)) ? x.id : null; }
  /* @hub @storage @fold — one aggregate's facts after p, in position order, at most n (through events_agg) */
  function aggAfter(agg, p, n) { return fill(function (a, k) { return r.aggAfter.all(String(agg), a, k); }, p, lim(n)).map(factOf); }
  /* @hub @storage @fold — how many of one aggregate's facts lie after p (marked rows not counted) */
  function aggCountAfter(agg, p) { const after = Number(p) || 0; let n = Number(r.aggCount.get(String(agg), after).n); pending.forEach(function (pos) { if (pos > after) { const x = r.aggAt.get(pos); if (x && x.a === String(agg)) n--; } }); return n; }
  /* @hub @storage @fold — one aggregate's facts after p up to q as ordering keys only ({pos, id, station, hlc, sseq — present only when the
     fact carries one, null kept apart from missing}), at most n: the first pass of a rebuild, sorted by hlc.compareEvents without a body */
  function aggKeys(agg, p, q2, n) {
    return fill(function (a, k) { return r.aggKeys.all(String(agg), a, Number(q2) || 0, k); }, p, lim(n)).map(function (x) {
      const key = { pos: x.pos, id: x.id, station: x.st, hlc: x.h == null ? undefined : JSON.parse(x.h) };
      if (x.sqt === 'null') key.sseq = null; else if (x.sqt != null) key.sseq = x.sq;
      return key;
    });
  }
  /* @hub @storage @fold — the facts at these positions, in position order (the second pass of a rebuild); a position with no row is left out */
  function bodiesAt(positions) {
    const ps = (positions || []).map(Number).filter(function (x) { return Number.isInteger(x) && !pending.has(x); }), out = [];
    for (let i = 0; i < ps.length; i += 2000) r.bodiesAt.all(JSON.stringify(ps.slice(i, i + 2000))).forEach(function (x) { out.push(factOf(x)); });
    return out.sort(function (a, b) { return a.pos - b.pos; });
  }
  /* @hub @storage @fact — the facts of any of these types after p, in position order, at most n: one indexed read per type, merged by
     position (the skeptic's form, 12/11: one IN read over several types cannot hand rows back in position order from the index) */
  function typesAfter(types, p, n) {
    const k = lim(n), all = [];
    Array.from(new Set((types || []).map(String))).forEach(function (t) { fill(function (a, m) { return r.typeAfter.all(t, a, m); }, p, k).forEach(function (x) { all.push(x); }); });
    return all.sort(function (a, b) { return a.pos - b.pos; }).slice(0, k).map(factOf);
  }
  /* @hub @storage @fact — THE ID RULE's "known" (core/registry.js heldIn) read from the file: does a fact of this type hold value v at this
     payload path? A text v is found through the type's index and json_extract, then confirmed in JS by the same atPath test (an object
     whose JSON text equals v is not a match); any other v pages that type's facts and tests each in JS */
  function heldIn(type, dotted, v) {
    if (!PATH_OK.test(String(dotted))) throw new Error('heldIn: a payload path is names and dots only');
    const at = function (o) { return String(dotted).split('.').reduce(function (x, k2) { return (x != null && typeof x === 'object') ? x[k2] : undefined; }, o); };
    const hit = function (rows) { for (let i = 0; i < rows.length; i++) { if (pending.has(rows[i].pos)) continue; const e = factOf(rows[i]); if (!e.damaged && at(e.payload) === v) return true; } return false; };
    let after = 0;
    for (;;) {
      const rows = typeof v === 'string' ? r.heldText.all(String(type), '$.payload.' + dotted, v, after, 1000) : r.typeAfter.all(String(type), after, 1000);
      if (hit(rows)) return true;
      if (rows.length < 1000) return false;
      after = rows[rows.length - 1].pos;
    }
  }
  /* @hub @storage — the store's meta without its facts: identity, head, enrolments, cursors, the newest alerts and every key (null for a new store) — the boot's first read when it streams the facts in pages */
  function loadMeta() {
    const meta = {}; q.meta.all().forEach(function (x) { meta[x.k] = x.v; });
    if (Number(r.count.get().n) === 0 && meta.epoch == null) return null;
    const J = function (k, d) { try { return meta[k] == null ? d : JSON.parse(meta[k]); } catch (e) { return d; } };
    const al = alertRows();
    return { epoch: J('epoch', null), head: J('head', 0), devices: J('devices', []), cursors: J('cursors', []), alerts: al.alerts, alertKeys: al.alertKeys };
  }
  /* @hub @storage — positions the hub will not keep (a row that did not verify): every read skips them until the first save moves them to quarantine */
  function markPending(positions) { (positions || []).forEach(function (p) { const k = Number(p); if (Number.isInteger(k)) pending.add(k); }); return pending.size; }
  const reads = { count: function () { return Number(r.count.get().n) - pending.size; }, maxPos: function () { return Number(q.maxPos.get().m); }, pageAfter: pageAfter, range: range, rawRange: rawRange,
    byId: byId, hashById: hashById, idAt: idAt, aggAfter: aggAfter, aggCountAfter: aggCountAfter, aggKeys: aggKeys, bodiesAt: bodiesAt, typesAfter: typesAfter, heldIn: heldIn,
    loadMeta: loadMeta, markPending: markPending, pending: function () { return Array.from(pending).sort(function (a, b) { return a - b; }); } };
  return { load: load, save: save, close: close, quarantined: quarantined, file: file, written: function () { return Object.assign({}, written); }, copyTo: copyTo, reads: reads };
}

module.exports = { openSqliteStore: openSqliteStore, ALERT_LOAD: ALERT_LOAD };
