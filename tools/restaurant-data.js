#!/usr/bin/env node
/* @backup @storage @deploy — THE RESTAURANT'S DATA FOLDER, when a copy goes in, out or away (tools/restaurant-data.js). deploy/server/restaurant.sh calls it. Nothing here deletes the data that is there: it is moved aside.
   A copy is first put beside the live data, looked at and written to the disk (stage). Only then the two change places (put), by renames alone, after a plan that says how far it is. When the power goes in the
   middle, the plan is still there and the next start finishes it (mend): there is never a half folder that looks like a new restaurant.

     look <copy>                    is this a whole and good copy? Says how many entries it holds. --anyway: also when some are missing in its middle
     entries <folder>               only the number
     newest --data D                the newest copy, one whose date is still to come left out (and named)
     stage <copy> --data D          puts it beside the live data; prints that folder
     carry <staged> --data D        what is switched off now stays off in it. The server must be stopped
     put <staged> <before> --data D the two change places; what was there is in the folder D/<before>
     mend --data D                  finishes a put that was cut off; nothing to do when there was none
     swapped --data D               ends well while a put has begun and is not finished: then nothing may be deleted
     away <copy> <to>               a checked copy of a copy in another place, where 14 are kept
     other-disk <a> <b>             ends well when the two are on different disks
     key-ok <file> <hub>            ends well when the hub knows the key in that file */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const NAME = /^shop-[0-9TZ-]+$/, STAY = /^(copies|lost\+found|before-.*|incoming-.*|restore-plan\.json(\.new)?)$/, OURS = ['facts.db', 'facts.db-journal', 'past.db', 'past.db-journal', 'orders.json', 'texts.json', 'mails.json', 'attention.json', 'set-aside.jsonl', 'gaps.json', 'blobs', 'activity', 'copy-made.json'], KEPT = 14, PLAN = 'restore-plan.json';
/* @error — ends with words for a person */
function no(why) { const e = new Error(why); e.plain = true; throw e; }
/* @storage — runs fn on an open facts database */
function withDb(file, fn, write) { const { DatabaseSync } = require('node:sqlite'), d = new DatabaseSync(file, { readOnly: !write }); try { return fn(d); } finally { d.close(); } }
/* @storage — writes a folder's names, or a file, to the disk for good */
function settle(p) { const f = fs.openSync(p, 'r'); try { fs.fsyncSync(f); } finally { fs.closeSync(f); } }
/* @storage — every file under a folder; anything that is not a plain file or folder is refused, such as a link that points out of it */
function files(dir) { const out = []; for (const n of fs.readdirSync(dir)) { const p = path.join(dir, n), s = fs.lstatSync(p); if (s.isDirectory()) out.push(...files(p)); else if (s.isFile()) out.push([p, s.size]); else no(p + ' is not a plain file, so this is no copy of ours'); } return out; }
/* @storage — how many entries a folder holds, with the old checks (facts/past.js) */
function entries(dir) { return withDb(path.join(dir, 'facts.db'), (d) => d.prepare('SELECT COUNT(*) n FROM events').get().n) + require('../facts/past').read(path.join(dir, 'past.db')).n; }
/* @backup @settings — how many entries missing in the middle were accepted when this data was put in place */
function accepted(dir) { try { return Number(JSON.parse(fs.readFileSync(path.join(dir, 'gaps.json'), 'utf8')).entries) || 0; } catch (e) { return 0; } }
/* @backup @audit — the whole of a copy looked at: it opens, no page is damaged, every entry is exactly what was written once, none is missing, its devices can be read, and each file is the one that was copied
   (files.json, in copies made since there is one). The number of entries, or an error in plain words. gaps: entries missing in the middle are no reason to say no, and with a function it is told how many.
   As many as somebody accepted at a restore (gaps.json) are never one: every copy made after it has them */
function look(dir, gaps) {
  const db = path.join(dir, 'facts.db'); if (!fs.existsSync(db)) no(dir + ' is not a copy: there is no facts.db in it'); fs.readdirSync(dir).filter((n) => OURS.indexOf(n) >= 0).forEach((n) => { const p = path.join(dir, n), x = fs.lstatSync(p); if (x.isDirectory()) files(p); else if (!x.isFile()) no(p + ' is not a plain file, so this is no copy of ours'); }); if (!fs.lstatSync(db).isFile() || !fs.statSync(db).size) no('the facts.db in ' + dir + ' is empty'); const ev = require('../facts/core/event'), man = path.join(dir, 'files.json');
  if (fs.existsSync(man)) { const now = require('./copy-shop').list(dir); let was; try { was = JSON.parse(fs.readFileSync(man, 'utf8')); } catch (e) { no('its list of files cannot be read'); } const odd = Object.keys(was).filter((f) => !now[f] || now[f][1] !== was[f][1]); if (odd.length) no(odd.length + ' of its files are missing or damaged, such as ' + odd[0]); }
  try { return withDb(db, (d) => { const sound = d.prepare('PRAGMA integrity_check').get().integrity_check; if (sound !== 'ok') no('the copy is damaged: ' + String(sound).slice(0, 120)); let n = 0, bad = 0, top = 0; for (const r of d.prepare('SELECT pos, body FROM events ORDER BY pos').iterate()) { n++; top = r.pos; let e = null; try { e = JSON.parse(r.body); } catch (x) { /* counted below */ } if (!e || !ev.verify(e)) bad++; } if (bad) no(bad + ' of its ' + n + ' entries are damaged');
    const say = (k) => { const h = d.prepare('SELECT v FROM meta WHERE k = ?').get(k); try { return h ? JSON.parse(h.v) : null; } catch (e) { return null; } }; if (Number(say('head') === null ? NaN : say('head')) !== top) no('entries are missing at its end'); if (say('devices') !== null ? !Array.isArray(say('devices')) : d.prepare("SELECT 1 FROM meta WHERE k = 'devices'").get()) no('its list of screens is damaged');
    const past = say('past'), old = require('../facts/past').read(path.join(dir, 'past.db'), (e) => { if (!ev.verify(e)) bad++; }); if (bad) no(bad + ' of its old checks\' entries are damaged'); if (past && old.cut < past.cut) no('its old checks (past.db) are not there, or they are older than the rest'); const aside = d.prepare('SELECT COUNT(DISTINCT pos) n FROM quarantine').get().n, away = top - n - aside - (past ? past.facts : 0); if (away > 0) { if (!gaps && away > accepted(dir)) no(away + (away === 1 ? ' entry is' : ' entries are') + ' missing in its middle. To use it all the same, put --anyway at the end'); if (typeof gaps === 'function') gaps(away); } return n + old.n; }); }
  catch (e) { if (e.plain) throw e; return no('the copy cannot be read: ' + e.message); }
}
/* @backup @clock — whether the date in a copy's name is still to come */
function late(f) { return Date.parse(f.slice(5).replace(/T(\d\d)-(\d\d)-(\d\d)-(\d+)Z$/, 'T$1:$2:$3.$4Z')) > Date.now() + 600000; }
/* @backup @clock — the copies in a data folder, oldest first: {list, ahead}. ahead: their date is still to come, so the clock was wrong when they were made */
function copies(data) { const to = path.join(data, 'copies'), l = (fs.existsSync(to) ? fs.readdirSync(to) : []).filter((f) => NAME.test(f)).sort(); return { list: l.filter((f) => !late(f)).map((f) => path.join(to, f)), ahead: l.filter(late) }; }
/* @backup @storage — a copy beside the live data: only the files that are ours, owned by whoever owns the data, and on the disk for good before it is looked at. Its folder. Whatever would stop the change later is
   found here, while the restaurant still runs: no room (the server calls itself unwell on a nearly full disk), or a folder of somebody else in the way */
function stage(from, data, gaps) {
  let away = 0; if (!look(from, gaps && function (n) { away = n; })) no('that copy is of a restaurant that had nothing yet'); if (away) console.error('NOTE: ' + away + (away === 1 ? ' entry is' : ' entries are') + ' missing in its middle, and it is used all the same'); const mine = OURS.filter((n) => fs.existsSync(path.join(from, n))), size = (p) => (fs.lstatSync(p).isDirectory() ? files(p).reduce((n, f) => n + f[1], 0) : fs.lstatSync(p).size), need = mine.reduce((n, f) => n + size(path.join(from, f)), 0) + 1024 * 1048576, s = fs.statfsSync(data), who = fs.statSync(data); if (s.bavail * s.bsize < need) no('there is not enough room on the disk for it: ' + Math.ceil(need / 1048576) + ' MB have to be free');
  const odd = fs.readdirSync(data).filter((n) => !STAY.test(n)).filter((n) => { const x = fs.lstatSync(path.join(data, n)); return x.isDirectory() && x.uid !== who.uid; }); if (odd.length) no(path.join(data, odd[0]) + ' belongs to another user and is not ours. Move it out of there first'); const to = path.join(data, 'incoming-' + Date.now());
  try { fs.mkdirSync(to, { mode: 0o700 }); mine.forEach((n) => fs.cpSync(path.join(from, n), path.join(to, n), { recursive: true })); if (!fs.existsSync(path.join(to, 'copy-made.json'))) fs.writeFileSync(path.join(to, 'copy-made.json'), JSON.stringify({ at: Math.round(fs.statSync(path.join(from, 'facts.db')).mtimeMs) })); if (away) fs.writeFileSync(path.join(to, 'gaps.json'), JSON.stringify({ entries: away })); const own = (p) => { if (process.getuid && process.getuid() === 0) fs.lchownSync(p, who.uid, who.gid); if (fs.lstatSync(p).isDirectory()) fs.readdirSync(p).forEach((n) => own(path.join(p, n))); }; own(to); spawnSync('sync'); if (look(to, true) !== look(from, true)) no('it did not arrive whole'); return to; } catch (e) { fs.rmSync(to, { recursive: true, force: true }); throw e; }
}
/* @backup @station @permission — a device that was switched off, or whose key was replaced, since the copy was made stays off: a lost tablet does not come back with an old copy. One that is not known here at all stays as the copy has it. Which ones, by name; null when what is there cannot be read */
function carry(staged, data) {
  const get = (d) => { const r = d.prepare("SELECT v FROM meta WHERE k = 'devices'").get(); return r ? JSON.parse(r.v) : []; }; let now; try { now = new Map(withDb(path.join(data, 'facts.db'), get)); } catch (e) { return null; }
  return withDb(path.join(staged, 'facts.db'), (d) => { const l = get(d), off = []; l.forEach((p) => { const x = now.get(p[0]); if (!p[1].revoked && x && x.revoked) { p[1].revoked = Date.now(); off.push(p[1].station); } }); if (off.length) d.prepare("UPDATE meta SET v = ? WHERE k = 'devices'").run(JSON.stringify(l)); return off.filter((n) => n !== 'hub-services'); }, true);
}
/* @backup @storage — the plan, written whole or not at all */
function plan(data, p) { const f = path.join(data, PLAN); fs.writeFileSync(f + '.new', JSON.stringify(p)); settle(f + '.new'); fs.renameSync(f + '.new', f); settle(data); }
/* @backup @storage — a copy that was put beside the live data an hour ago or more and never came in: nobody waits for it any more */
function clear(data) { fs.readdirSync(data).filter((n) => /^incoming-\d+$/.test(n) && Math.abs(Date.now() - Number(n.slice(9))) > 3600000).forEach((n) => fs.rmSync(path.join(data, n), { recursive: true, force: true })); }
/* @backup @storage — finishes what a plan says, from wherever it was cut off. First everything that is there goes out to the folder "before", then the new data comes in; or, when it was being taken back, that goes on. Whether there was a plan */
function mend(data) {
  const f = path.join(data, PLAN); if (!fs.existsSync(f)) { clear(data); return false; } const p = JSON.parse(fs.readFileSync(f, 'utf8')), here = (n) => { if (!/^(incoming|before)-[\w-]+$/.test(n)) no('the plan in ' + f + ' is not ours'); return path.join(data, n); }, inn = here(p.incoming), out = here(p.before); if (p.step === 'back') { undo(data); return true; }
  if (p.step === 'out') { fs.mkdirSync(out, { recursive: true, mode: 0o700 }); fs.readdirSync(data).filter((n) => !STAY.test(n)).forEach((n) => fs.renameSync(path.join(data, n), path.join(out, n))); settle(out); settle(data); p.step = 'in'; plan(data, p); }
  if (fs.existsSync(inn)) { fs.readdirSync(inn).forEach((n) => fs.renameSync(path.join(inn, n), path.join(data, n))); settle(data); fs.rmdirSync(inn); } fs.rmSync(f); settle(data); return true;
}
/* @backup @storage — takes a put back that could not be finished: what had come in goes out again, and what was there comes back. The plan says so first and goes last, so after a power cut here the next start goes on taking it back: it must
   never go on with the put, for by then the live data may be back in its place, and the copy would be written over it */
function undo(data) {
  const f = path.join(data, PLAN), p = JSON.parse(fs.readFileSync(f, 'utf8')), inn = path.join(data, p.incoming), out = path.join(data, p.before); if (p.step !== 'back') { p.step = 'back'; plan(data, p); } fs.mkdirSync(inn, { recursive: true, mode: 0o700 });
  p.names.filter((n) => fs.existsSync(path.join(data, n)) && !fs.existsSync(path.join(inn, n))).forEach((n) => fs.renameSync(path.join(data, n), path.join(inn, n))); settle(inn); settle(data);
  if (fs.existsSync(out)) { fs.readdirSync(out).forEach((n) => fs.renameSync(path.join(out, n), path.join(data, n))); fs.rmdirSync(out); } fs.rmSync(f); settle(data);
}
/* @backup @storage @hub — whether a server has this database open: it holds it for itself alone. A damaged one is open to nobody */
function held(db) { if (!fs.existsSync(db)) return false; try { withDb(db, (d) => d.prepare('SELECT COUNT(*) FROM sqlite_master').get()); return false; } catch (e) { return /locked/.test(e.message); } }
/* @backup @storage — the staged copy and the live data change places, or nothing does */
function put(staged, before, data) {
  if (path.dirname(path.resolve(staged)) !== path.resolve(data)) no('only a folder in ' + data + ' can take its place'); if (fs.existsSync(path.join(data, before))) no(before + ' is there already'); if (!fs.existsSync(path.join(staged, 'facts.db'))) no(staged + ' holds no database');
  if (fs.existsSync(path.join(data, PLAN))) no('an earlier change is not finished yet. The next start of the server puts it right'); if (held(path.join(data, 'facts.db'))) no('the server is running, so its data stays where it is');
  plan(data, { step: 'out', incoming: path.basename(staged), before: before, names: fs.readdirSync(staged) }); try { mend(data); } catch (e) { undo(data); throw e; }
}
/* @backup @storage — one copy in another place, compared file by file, and only then the oldest there beyond 14 go. Names that are not ours are never touched */
function away(copy, to) {
  const name = path.basename(copy), part = path.join(to, name + '.part'), dir = path.join(to, name); if (!NAME.test(name)) no(copy + ' is not one of our copies'); const m = path.join(to, '.custompos-copies'); if (!fs.existsSync(m) || !fs.lstatSync(m).isFile()) no(to + ' is not there now, so nothing was copied to it. Is the stick in?'); if (fs.existsSync(path.join(dir, 'copy-made.json'))) return dir;
  fs.rmSync(part, { recursive: true, force: true }); fs.cpSync(copy, part, { recursive: true }); spawnSync('sync'); files(copy).forEach((f) => { const g = path.join(part, path.relative(copy, f[0])); if (!fs.existsSync(g) || Buffer.compare(fs.readFileSync(f[0]), fs.readFileSync(g))) no('the copy at ' + to + ' is not the same as the one here'); }); look(part, true); fs.rmSync(dir, { recursive: true, force: true }); fs.renameSync(part, dir); spawnSync('sync');
  const l = fs.readdirSync(to).filter((f) => NAME.test(f) && !late(f) && fs.lstatSync(path.join(to, f)).isDirectory()).sort(); l.slice(0, Math.max(0, l.length - KEPT)).filter((f) => f !== name).forEach((f) => fs.rmSync(path.join(to, f), { recursive: true })); return dir;
}
/* @hub @station — whether the hub knows the key a program on this machine keeps */
async function keyOk(file, hub) { const token = JSON.parse(fs.readFileSync(file, 'utf8')).token, j = await (await fetch(hub + '/v2/pull', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, cursor: 0, epoch: '', limit: 1 }) })).json(); if (j.refused) no('the server does not know the key in ' + file); }
/* @startup — one command */
async function main(a) {
  const any = a.indexOf('--anyway') >= 0; a = a.filter((x) => x !== '--anyway'); const i = a.indexOf('--data'), data = i < 0 ? '/var/lib/custompos' : a[i + 1], w = i < 0 ? a : a.slice(0, i).concat(a.slice(i + 2)), say = (t) => console.log(t);
  switch (w[0]) {
    case 'look': say(look(w[1], any) + ' entries, all good'); break; case 'entries': say(entries(w[1])); break; case 'stage': say(stage(w[1], data, any)); break; case 'put': put(w[1], w[2], data); break; case 'mend': if (mend(data)) say('A restore that was cut off is put right now.'); break; case 'swapped': if (!fs.existsSync(path.join(data, PLAN))) no('no'); break; case 'away': say('copied to ' + away(w[1], w[2])); break; case 'key-ok': await keyOk(w[1], w[2]); break;
    case 'newest': { const c = copies(data); if (c.ahead.length) console.error('the date of ' + c.ahead.join(', ') + ' is still to come: the clock was wrong when it was made, so it does not count as the newest'); if (!c.list.length) no('there is no copy yet'); say(c.list.pop()); break; }
    case 'carry': { const l = carry(w[1], data); say(l === null ? 'What was there could not be read, so look yourself: every device that was connected when the copy was made is connected again. Turn off a lost one with: device --off "its name"' : l.length ? 'Switched off since the copy was made, and it stays that way: ' + Array.from(new Set(l)).join(', ') + '. One that is still in use needs a new link.' : ''); break; }
    case 'other-disk': if (fs.statSync(w[1]).dev === fs.statSync(w[2]).dev) no(w[2] + ' is on the same disk'); break; default: no('unknown: ' + w[0]);
  }
}
module.exports = { look, entries, copies, stage, carry, put, mend, undo, away };
if (require.main === module) main(process.argv.slice(2)).catch((e) => { console.error(e.plain ? e.message : String(e && e.message || e)); process.exit(1); });
