'use strict';
/* @facts @hub @storage @money — WHERE OLD CHECKS GO (facts/past.js). Once a week, when nobody works, the hub takes every check that ended more than five weeks ago out of what it and every screen hold at
   hand (facts.db) and puts it in past.db, beside it. Nothing is changed or thrown away: each check lies there with every fact it was made of, its cards, its orders from a phone and its tickets.

   A check that is still open, owed on, or has a card nobody knows the end of stays, however old it is. So does one a buyer paid on at an auction (facts/modules/sale.js): the books of a sale are worked out from it.
   Who needs an old one gets it: a report reads a time out of past.db (between), and a refund, or a word
   about it from a screen that was away for long, brings the whole check back first (meet), so the hub judges it with all there is to know.

   The move is one step in both files or none. Between the hub's word on it (past.cut) and the move the power may go: the next start does the move (finish). */
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const ev = require('./core/event'), registry = require('./core/registry'), C = require('./modules/checks'), CARD = require('./modules/cards'), K = require('./modules/stock'), M = require('./modules/menu'), P = require('./modules/past');
const DAY = 86400000, KEEP = 35 * DAY, EVERY = 7 * DAY, QUIET = 1800000, MOST = 3000000;

/* @facts @order @card — what a fact is about, as names shared by all that must stay together: a check, a card, a link, an order from a phone, a party that waited. null: it is about none of them */
function keysOf(e) {
  const p = e.payload || {}, l = [], put = function (k, v) { if (v != null && v !== '') l.push(k + ':' + v); };
  if (e.aggregate === C.AGG) { put('c', p.id); put('c', p.to); } else if (e.aggregate === CARD.AGG && e.type !== 'card.readers' && e.type !== 'card.close') { put('a', p.ask); put('c', p.check); put('l', p.link); put('o', p.web); }
  else if (/^web\.(order|paid|answer|out|sent)$/.test(e.type)) { put('o', p.order); put('c', p.check); } else if (e.type === 'guest.set') put('g', p.guest);
  return l.length ? l : null;
}
/* @facts @hub @money — the same for what just came in: a word about a gift card stays at hand for good, and its check must be there too when it is judged (facts/modules/gifts.js) */
function aboutOf(e) { return keysOf(e) || (e.aggregate === 'gifts' && e.payload && e.payload.check ? ['c:' + e.payload.check] : null); }
/* @facts @clock — when a fact was written, or when the hub heard it, whichever is later */
function heard(e) { return Math.max(e.at || 0, e.hubAt || 0); }
/* @facts @order @card @print — what ended before a time: {groups: [{facts, keys, checks}], loose: facts about no check that nobody needs any more} */
function ended(facts, at) {
  const up = new Map(), top = function (k) { let r = k; while (up.get(r) !== r) r = up.get(r); while (up.get(k) !== r) { const n = up.get(k); up.set(k, r); k = n; } return r; }, sets = new Map(), last = new Map(), closes = [], loose = [];
  const with1 = []; facts.forEach(function (e) {
    const l = keysOf(e); if (l) { l.forEach(function (k) { if (!up.has(k)) up.set(k, k); }); for (let i = 1; i < l.length; i++) up.set(top(l[i]), top(l[0])); with1.push([e, l[0]]); return; }
    if (e.type === 'card.close') closes.push(e); else if (e.aggregate === 'print' && e.type !== 'printer.set') { const k = e.type + ' ' + (e.type === 'print.here' ? e.station : e.payload.printer || ''), was = last.get(k); if (was && heard(was) < at) loose.push(was); last.set(k, e); }   /* the newest word on each printer stays */
  });
  with1.forEach(function (x) { const k = top(x[1]); let s = sets.get(k); if (!s) sets.set(k, s = { facts: [], late: 0 }); s.facts.push(x[0]); s.late = Math.max(s.late, heard(x[0]), x[0].type === 'guest.set' ? x[0].payload.set.at || 0 : 0); });
  const groups = [], stays = new Set(); sets.forEach(function (s) {
    const of = function (a) { return s.facts.filter(function (e) { return e.aggregate === a; }); }, checks = s.late < at ? C.fold(of(C.AGG)).checks : [], cards = s.late < at ? CARD.fold(of(CARD.AGG)).asks : [];
    const over = s.late < at && checks.every(function (c) { return c.sums.state !== 'open' && !c.sums.over && !/^sale_/.test(c.id); }) && cards.every(function (a) { return !CARD.open(a) && !CARD.onHold(a); });
    if (over) groups.push({ facts: s.facts, keys: Array.from(new Set([].concat.apply([], s.facts.map(keysOf)))), checks: checks }); else s.facts.forEach(function (e) { if (e.payload.ask) stays.add(e.payload.ask); });
  });
  closes.forEach(function (e) { if (heard(e) < at && !e.payload.asks.some(function (a) { return stays.has(a); })) loose.push(e); }); return { groups: groups, loose: loose };
}
/* @facts @inventory @catalog — what a cut says: how much there should be of everything in the kitchen at that time, and how many of the dishes that are counted. before: the cut before it, or null. store: see moves in facts/modules/checks.js */
function words(facts, at, before, store) {
  const of = function (a) { return facts.filter(function (e) { return e.aggregate === a; }); }, checks = C.fold(of(C.AGG)).checks, stock = K.fold(of(K.AGG)), menu = M.fold(of(M.AGG)), shelf = [], left = [];
  K.story(stock, checks, null, null, { cut: before, end: at }).forEach(function (s, thing) { if (s.on !== null || s.counted || s.cost) shelf.push(Object.assign({ thing: thing, on: s.on, counted: s.counted }, s.cost ? { cents: s.cost.cents, micro: s.cost.micro } : {})); });
  const on = new Map(); checks.forEach(function (c) { C.moves(c, 0, at, store, function (i, q, t) { const l = on.get(i); if (l) l.push([q, t]); else on.set(i, [[q, t]]); }); });   /* once through the checks, however many goods there are */
  /* what nothing was sold of since it was counted needs no word here: the count itself still says it. A fact has room for some seven thousand others */
  menu.items.forEach(function (x) { if (x.left == null || x.leftAt >= at) return; const b = P.since(before, x); let n = b.left; const l = (on.get(x.item) || []).filter(function (m) { return m[1] > b.at; }), said = before && before.left.has(x.item) && x.leftAt < before.at; if (!l.length && !said) return; l.forEach(function (m) { n += m[0]; }); left.push(Object.assign({ item: x.item, left: n }, x.got ? { got: x.got } : {})); });
  return { shelf: shelf, left: left };
}
/* @storage — the facts of one check as they lie in the file: small, and back again */
const pack = function (l) { return zlib.deflateRawSync(JSON.stringify(l)); }, open1 = function (b) { return JSON.parse(zlib.inflateRawSync(b).toString('utf8')); };

/* what a check, a link, an order from a phone or a party that waits begins with */
const BEGINS = /^(check\.open|web\.order|guest\.set)$/;
/* @facts @hub @storage — past.db beside a facts database. It is made at the first move; until then every answer is empty */
function openPast(dbFile) {
  const file = path.join(path.dirname(path.resolve(dbFile)), 'past.db'), { DatabaseSync } = require('node:sqlite'); let db = null, q = null, gone = null, bad = '', badAt = 0, lost = false;   /* bad: why the file cannot be used, and since when. lost: it is not there, or an older one than facts.db knows of */
  const LAYOUT = function (d, s) { d.exec('CREATE TABLE IF NOT EXISTS ' + s + 'groups (k INTEGER PRIMARY KEY AUTOINCREMENT, cut INTEGER NOT NULL, loose INTEGER NOT NULL, a INTEGER NOT NULL, b INTEGER NOT NULL, n INTEGER NOT NULL, body BLOB NOT NULL)'); d.exec('CREATE TABLE IF NOT EXISTS ' + s + 'keys (id TEXT PRIMARY KEY, k INTEGER NOT NULL) WITHOUT ROWID'); d.exec('CREATE TABLE IF NOT EXISTS ' + s + 'checks (id TEXT PRIMARY KEY, k INTEGER NOT NULL, no TEXT NOT NULL, name TEXT NOT NULL, place TEXT NOT NULL, at INTEGER NOT NULL, cents INTEGER NOT NULL) WITHOUT ROWID'); d.exec('CREATE TABLE IF NOT EXISTS ' + s + 'meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)'); d.exec('CREATE INDEX IF NOT EXISTS ' + s + 'groups_b ON groups(b)'); d.exec('CREATE INDEX IF NOT EXISTS ' + s + 'groups_cut ON groups(cut)'); d.exec('CREATE INDEX IF NOT EXISTS ' + s + 'keys_k ON keys(k)'); d.exec('CREATE INDEX IF NOT EXISTS ' + s + 'checks_k ON checks(k)'); };
  /* @backup @storage — a file that a copy shares (tools/copy-shop.js) is made this folder's own before anything is written to it, so a copy never changes */
  function mine() { if (!fs.existsSync(file) || fs.statSync(file).nlink < 2) return; const n = file + '.own'; fs.rmSync(n, { force: true }); fs.copyFileSync(file, n); const f = fs.openSync(n, 'r'); try { fs.fsyncSync(f); } finally { fs.closeSync(f); } fs.renameSync(n, file); }
  /* @storage — opens the file when there is one, and prepares what is asked of it */
  function look() {
    if (db) return true; if (!fs.existsSync(file)) return false; if (bad && Date.now() - badAt < 60000) throw new Error(bad); let d = null; try { mine(); d = new DatabaseSync(file); d.exec('PRAGMA journal_mode = DELETE'); d.exec('PRAGMA synchronous = FULL'); LAYOUT(d, ''); writes(d);   /* one that can be read and not written is no good either */ q = ready(d); db = d; bad = ''; return true; } catch (e) { try { if (d) d.close(); } catch (x) { /* it was not open */ } fail(e); throw e; }
  }
  /* @storage @error — an error unless something can be written into it. Asking for a write is not enough: on a file that is only for reading, that alone is let through */
  function writes(d) { d.exec('BEGIN IMMEDIATE'); try { d.exec("INSERT OR REPLACE INTO meta (k, v) VALUES ('try', '')"); } finally { d.exec('ROLLBACK'); } }
  /* @storage @error — remembers that the file cannot be used, for whoever looks after the server */
  function fail(e) { const m = String(e && e.message || e).slice(0, 160); bad = /^the old checks cannot/.test(m) ? m : 'the old checks cannot be read or written: ' + m; badAt = Date.now(); try { close(); } catch (x) { /* it is opened anew the next time */ } }
  /* @storage — everything that is asked of the file */
  function ready(db) {
    return { key: db.prepare('SELECT k FROM keys WHERE id = ?'), one: db.prepare('SELECT body FROM groups WHERE k = ?'), mark: db.prepare("INSERT OR REPLACE INTO meta (k, v) VALUES ('back', ?)"), span: db.prepare('SELECT k, body FROM groups WHERE b >= ? AND a < ? AND k > ? AND loose = 0 ORDER BY k LIMIT 500'), cut: db.prepare('SELECT body FROM groups WHERE cut = ?'), meta: db.prepare('SELECT v FROM meta WHERE k = ?'), check: db.prepare('SELECT k FROM checks WHERE id = ?'),
      find: db.prepare("SELECT id, no, name, place, at, cents FROM checks WHERE no = ? COLLATE NOCASE OR name LIKE ? ESCAPE '\\' OR place = ? COLLATE NOCASE ORDER BY at DESC LIMIT 40"), drop: ['groups', 'keys', 'checks'].map(function (t) { return db.prepare('DELETE FROM ' + t + ' WHERE k = ?'); }) };
  }
  /* @storage — closes it */
  function close() { gone = null; if (db) { const d = db; db = null; q = null; d.close(); } }
  /* @storage — the cuts a file has been through: the numbers, as they are written in it */
  const list = function (v) { return String(v == null ? '' : v).split(',').filter(Boolean).map(Number); };
  /* @storage — the number of the last cut that is in the file, 0 for none */
  function done() { const r = look() && q.meta.get('cut'); return r ? +r.v : 0; }
  /* @facts @storage @money — moves everything that ended before a cut out of facts.db, which no hub may have open: all of it or nothing. How many facts went */
  function move(cut) {
    close(); mine(); const d = new DatabaseSync(dbFile); let n = 0; try {
      d.exec('PRAGMA synchronous = FULL'); d.prepare('ATTACH DATABASE ? AS old').run(file); d.exec('PRAGMA old.journal_mode = DELETE'); d.exec('PRAGMA old.synchronous = FULL'); d.exec('BEGIN IMMEDIATE');
      try {
        LAYOUT(d, 'old.'); const facts = []; for (const r of d.prepare('SELECT pos, id, body FROM events ORDER BY pos').all()) { let e = null; try { e = JSON.parse(r.body); } catch (x) { /* a damaged one stays where it is, for the hub to set aside */ } if (e && e.id === r.id && registry.typeDef(e.type) && ev.verify(e)) { e.pos = r.pos; facts.push(e); } }
        const at = d.prepare('SELECT k FROM old.keys WHERE id = ?'), body = d.prepare('SELECT body FROM old.groups WHERE k = ?'), drop = ['groups', 'keys', 'checks'].map(function (t) { return d.prepare('DELETE FROM old.' + t + ' WHERE k = ?'); }), put = d.prepare('INSERT INTO old.groups (cut, loose, a, b, n, body) VALUES (?, ?, ?, ?, ?, ?)'), key = d.prepare('INSERT INTO old.keys (id, k) VALUES (?, ?)'), name = d.prepare('INSERT INTO old.checks (id, k, no, name, place, at, cents) VALUES (?, ?, ?, ?, ?, ?, ?)'), del = d.prepare('DELETE FROM events WHERE pos = ?');
        const save = function (g, loose) {
          let l = g.facts, keys = g.keys, checks = g.checks; const was = new Set(keys.map(function (x) { const r = at.get(x); return r ? r.k : null; }).filter(function (x) { return x !== null; }));
          if (was.size) { const ids = new Set(l.map(function (e) { return e.id; })); was.forEach(function (k) { open1(body.get(k).body).forEach(function (e) { if (!ids.has(e.id)) { ids.add(e.id); l = l.concat(e); } }); drop.forEach(function (s) { s.run(k); }); }); keys = Array.from(new Set([].concat.apply([], l.map(keysOf)))); checks = C.fold(l.filter(function (e) { return e.aggregate === C.AGG; })).checks; }   /* part of it was here already: one check lies in one place */
          const b = pack(l), t = [].concat.apply([], l.map(function (e) { return e.hlc && e.hlc.t > 0 ? [e.at, e.hlc.t] : [e.at]; }));   /* both: a clock that was turned back says the one and not the other, and a drawer goes by the order things happened in */ if (open1(b).length !== l.length) throw new Error('what was packed does not open again'); const k = Number(put.run(cut.cut, loose ? 1 : 0, t.reduce(function (n, y) { return Math.min(n, y); }), t.reduce(function (n, y) { return Math.max(n, y); }), l.length, b).lastInsertRowid);
          keys.forEach(function (x) { key.run(x, k); }); checks.forEach(function (c) { name.run(c.id, k, String(c.no || ''), String(c.name || ''), String(c.table || ''), c.openedAt || t[0], c.sums.total); }); g.facts.forEach(function (e) { if (Number(del.run(e.pos).changes) !== 1) throw new Error('a fact was not where it should be'); n++; });
        };
        const x = ended(facts, cut.at); x.groups.forEach(function (g) { save(g); }); for (let i = 0; i < x.loose.length; i += 500) save({ facts: x.loose.slice(i, i + 500), keys: [], checks: [] }, true);
        const m = d.prepare("SELECT v FROM meta WHERE k = 'past'").get(), so = m ? JSON.parse(m.v).facts : 0, all = Array.from(new Set((m ? JSON.parse(m.v).cuts || [] : []).concat(cut.cut))), there = d.prepare("SELECT v FROM old.meta WHERE k = 'cuts'").get(); d.prepare('INSERT OR REPLACE INTO old.meta (k, v) VALUES (?, ?)').run('cuts', Array.from(new Set(list(there && there.v).concat(cut.cut))).join(',')); d.prepare('INSERT OR REPLACE INTO old.meta (k, v) VALUES (?, ?)').run('cut', String(cut.cut)); d.prepare('INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)').run('past', JSON.stringify({ cut: cut.cut, facts: so + n, cuts: all })); d.exec('COMMIT');   /* facts: how many positions are empty for that reason (tools/restaurant-data.js) */
      } catch (e) { try { d.exec('ROLLBACK'); } catch (y) { /* it was not begun */ } throw e; }
    } finally { d.close(); } return n;
  }
  /* @startup @storage — before the hub opens facts.db: does a move that was announced and not done. {missing: past.db is not there, or an older one than facts.db knows of} */
  function finish() {
    if (!fs.existsSync(dbFile) || !fs.statSync(dbFile).size) return {}; let cut = null, knows = 0, cuts = []; const d = new DatabaseSync(dbFile); try { if (!d.prepare("SELECT 1 FROM sqlite_master WHERE name = 'events'").get()) return {}; const m = d.prepare("SELECT v FROM meta WHERE k = 'past'").get(); if (m) { const v = JSON.parse(m.v); knows = v.cut; cuts = v.cuts || []; } settle(d); d.prepare("SELECT body FROM events WHERE body LIKE '%\"past.cut\"%' ORDER BY pos").all().forEach(function (r) { let e = null; try { e = JSON.parse(r.body); } catch (x) { return; } if (e.type === 'past.cut' && (!cut || e.payload.cut > cut.cut)) cut = e.payload; }); } finally { d.close(); }
    let has = []; try { const r = look() && q.meta.get('cuts'); has = list(r && r.v); } catch (e) { return { bad: bad }; }
    lost = cuts.some(function (n) { return has.indexOf(n) < 0; }); if (cut && cut.cut > knows && !lost) try { move(cut); } catch (e) { fail(e); throw e; } return { missing: lost };   /* while something is missing nothing more is put away: a new file would look whole, and the right one could not take its place any more */
  }
  /* @startup @storage — a check that was being brought back when the power went: when all of it is at hand, it is taken out of past.db, so it lies in one place */
  function settle(d) {
    try { const r = look() && q.meta.get('back'), k = r ? list(r.v) : []; if (!k.length) return; const at = d.prepare('SELECT 1 FROM events WHERE id = ?'); db.exec('BEGIN IMMEDIATE'); try { k.forEach(function (n) { const g = q.one.get(n); if (g && open1(g.body).every(function (e) { return at.get(e.id); })) q.drop.forEach(function (s) { s.run(n); }); }); q.mark.run(''); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } } catch (e) { console.error('[old checks] ' + e.message); }
  }
  /* @hub @order @money @storage — brings back what these facts, or one check by its id, are about: into facts.db first, then out of past.db */
  function meet(hub, about) {
    if (!look()) return true; const ks = new Set(); if (typeof about === 'string') { const r = q.check.get(about); if (r) ks.add(r.k); } else about.forEach(function (e) { let l = null; try { l = e && e.payload && typeof e.payload === 'object' ? aboutOf(e) : null; } catch (x) { return; } (l || []).forEach(function (x) { const r = q.key.get(x); if (r) ks.add(r.k); }); });
    if (!ks.size) return true; const was = q.meta.get('back'), left = list(was && was.v).filter(function (k) { return !ks.has(k); }); q.mark.run(left.concat(Array.from(ks)).join(','));   /* said first: the power may go between the two files */
    for (const k of ks) { const l = open1(q.one.get(k).body), r = hub.reseed(l, { by: 'the old checks' }); if (r.refused || r.rejected.length || r.admitted + r.held !== l.length) return false; }
    try { db.exec('BEGIN IMMEDIATE'); try { ks.forEach(function (k) { q.drop.forEach(function (s) { s.run(k); }); }); q.mark.run(left.join(',')); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } bad = ''; } catch (e) { fail(e); } gone = null; return true;   /* it is at hand, so it can be judged; the next start takes it out of past.db */
  }
  return {
    /* @storage @error — what is wrong with the old checks, in words, or empty */
    trouble: function () { if (lost) return 'missing'; try { look(); } catch (e) { return 'damaged'; } return bad ? 'damaged' : ''; },
    file: file, done: done, move: move, finish: finish, close: close,
    /* @storage @error — whether something can be put into the file now, asked before the hub says that it will be: false, and trouble() says why */
    ready: function () { if (lost) return false; try { if (look()) writes(db); return true; } catch (e) { fail(e); return false; } },
    /* @report @hub — the facts of every check something happened to between two times, a part at a time: {facts, next: go on from there, 0 when that was all} */
    between: function (from, to, after) { if (!look()) return { facts: [], next: 0 }; const facts = []; let k = after || 0, size = 0; for (;;) { const l = q.span.all(from, to, k); for (const r of l) { const g = open1(r.body); g.forEach(function (e) { facts.push(e); }); k = r.k; size += r.body.length * 4; if (size > MOST) return { facts: facts, next: k }; } if (l.length < 500) return { facts: facts, next: 0 }; } },
    /* @search @order — checks by their number, name or table, the newest first */
    find: function (t) { return look() ? q.find.all(t, '%' + t.replace(/[\\%_]/g, '\\$&') + '%', t) : []; },
    /* @sync @station — what a screen lets go of: the ids of the first cut after the one it knows, without those the hub has at hand again (has). {cut: that one, last: the newest, ids} */
    gone: function (after, has) { const last = done(), n = Math.min(last, after + 1); if (after >= last) return { cut: last, last: last, ids: [] }; if (!gone || gone.n !== n || gone.of !== last) { const ids = []; q.cut.all(n).forEach(function (r) { open1(r.body).forEach(function (e) { ids.push(e.id); }); }); gone = { n: n, of: last, ids: ids }; } return { cut: n, last: last, ids: has ? gone.ids.filter(function (id) { return !has(id); }) : gone.ids }; },
    /* @hub @order @money — puts back at hand what these facts are about, or one check by its id, before anything is judged. True when nothing stands in the way of going on */
    meet: function (hub, about) { try { return meet(hub, about); } catch (e) { fail(e); throw e; } },
    /* @hub @order @money @card @error — a delivery while past.db cannot be used: which of its facts are about a check that is not at hand and does not begin in it. Those wait on their screen; everything else goes on. A word about a card goes by its check, for the number of the card is new */
    waits: function (hub, events) {
      const have = new Set(), l = events.map(function (e) { try { return e && e.payload && typeof e.payload === 'object' ? aboutOf(e) : null; } catch (x) { return null; } }); if (!l.some(Boolean)) return new Set(); hub.facts().forEach(function (e) { (keysOf(e) || []).forEach(function (k) { have.add(k); }); });
      events.forEach(function (e, i) { if (l[i] && BEGINS.test(e.type)) l[i].forEach(function (k) { have.add(k); }); }); const of = function (e, k) { const c = e.aggregate === CARD.AGG ? k.filter(function (x) { return x.indexOf('c:') === 0; }) : k.slice(0, 1); return c.length ? c : k; }; return new Set(events.filter(function (e, i) { return l[i] && !of(e, l[i]).some(function (k) { return have.has(k); }); }).map(function (e) { return e.id; }));
    },
    /* @backup @storage — the file as it is. The hub is one program and does one thing at a time, so nothing is half written while it is copied */
    copyTo: function (dest) { if (!fs.existsSync(file)) return false; fs.copyFileSync(file, dest, fs.constants.COPYFILE_EXCL); return true; }
  };
}
/* @facts @clock — whether it is time to put old checks away, and before when: the last cut is a week ago, and nobody wrote anything for half an hour (ten minutes, when it is a week late: some places are never quiet for long). The payload of the cut, or null */
function due(facts, now, o) {
  const x = Object.assign({ keep: KEEP, every: EVERY, quiet: QUIET }, o), cuts = P.fold(facts.filter(function (e) { return e.aggregate === P.AGG; })), last = cuts.last, at = Math.floor((now - x.keep) / 60000) * 60000, since = last ? last.at : facts.length ? heard(facts[0]) : now, newest = facts.length ? heard(facts[facts.length - 1]) : now;
  if (last && at < last.at + x.every) return null; const wait = at > since + 2 * x.every ? Math.min(600000, x.quiet) : x.quiet; if (now - newest < wait || newest > now) return null;
  const e = ended(facts, at); if (!e.groups.length) return null; return Object.assign({ cut: last ? last.cut + 1 : 1, at: at }, words(facts, at, last, x.store));
}
/* @backup @storage — a past.db looked through without a hub, as the tools do that make and check copies: {cut, n: how many facts lie in it}. each: gets every one of them. An error when it is damaged */
function read(file, each) {
  if (!fs.existsSync(file)) return { cut: 0, n: 0 }; const { DatabaseSync } = require('node:sqlite'), d = new DatabaseSync(file, { readOnly: true }); try {
    if (!d.prepare("SELECT 1 FROM sqlite_master WHERE name = 'groups'").get()) return { cut: 0, n: 0 }; const m = d.prepare("SELECT v FROM meta WHERE k = 'cut'").get(), cut = m ? +m.v : 0; if (!each) return { cut: cut, n: d.prepare('SELECT COALESCE(SUM(n), 0) n FROM groups').get().n }; const sound = d.prepare('PRAGMA integrity_check').get().integrity_check; if (sound !== 'ok') throw new Error('the old checks are damaged: ' + String(sound).slice(0, 120));
    let n = 0; for (const r of d.prepare('SELECT n, body FROM groups ORDER BY k').iterate()) { const l = open1(r.body); if (l.length !== r.n) throw new Error('the old checks are damaged'); l.forEach(each); n += l.length; } return { cut: cut, n: n };
  } finally { d.close(); }
}
/* @facts @hub — an answer made small for the way to a screen */
function zip(b) { return zlib.gzipSync(b, { level: 4 }); }
module.exports = { read: read, zip: zip, openPast: openPast, ended: ended, due: due, keysOf: keysOf, KEEP: KEEP };
