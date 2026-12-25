/* @hub @watchdog @audit @storage — WHAT THE HUB TELLS THE SHOP: a short list of things a person should look at, when the last good copy was made, and every register's activity log, one file a day */
/* These are the hub's own files beside the data. They do not ride /api/db and are not facts: a fact is kept by every tablet for good, and a busy shop writes thousands of log lines a week. One place keeps them, and the
   Office asks for the day it shows.
     attention.json     what was noticed, once per thing with a count, until somebody says it is dealt with
     activity/<day>.jsonl   the log lines of that day from every register, each stamped with the name of the device that sent it; nothing here ever removes one */
'use strict';
const fs = require('fs'), path = require('path');
const MOST = 200, EACH = 40, LINE_MAX = 2000, DAY_FILE_MAX = 60e6, DEVICE_DAY = 20000, DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
/* @watchdog — a warning of the hub's own, about the whole shop: it comes first and nothing pushes it off */
const ours = x => /^(orders-not-saved|copy-|server-went-back|edited-by-hand|money-wrong|disk-low|log-full)/.test(x.kind);
/* @validate — a short plain text, or '' */
const text = (v, n) => typeof v === 'string' || typeof v === 'number' ? String(v).replace(/[\u0000-\u001f]+/g, ' ').slice(0, n) : '';

/* @clock — a moment's date on this computer, as the log names its days */
const localDay = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
/* @storage — does this file end in the middle of a line, as after a power cut? What is added then starts on a line of its own */
function torn(f, size) { if (!size) return false; const h = fs.openSync(f, 'r'), b = Buffer.alloc(1); try { fs.readSync(h, b, 0, 1, size - 1); } finally { fs.closeSync(h); } return b[0] !== 10; }
/* @hub @watchdog @storage — opens the list and the log kept in one folder. o: { now, say } */
function openNotices(dir, o) {
  o = o || {}; const now = o.now || Date.now, say = o.say || console.error, FILE = path.join(dir, 'attention.json'), LOGS = path.join(dir, 'activity'), seen = new Map(), dealt = new Map(), sent = new Map();
  let book = null;
  /* @storage — the list from disk, read once; a damaged one is put aside and said, never a reason to stop selling */
  function load() { if (book) return book; let j = null; try { j = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') { say('the attention list could not be read, so a new one was started: ' + e.message); try { fs.renameSync(FILE, FILE + '.bad'); } catch (x) {} } }
    return (book = j && Array.isArray(j.list) ? { list: j.list, copy: j.copy || null, since: j.since || now() } : { list: [], copy: null, since: now() }); }
  /* @storage — writes the list whole, a new file renamed over the old */
  function keep() { try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(FILE + '.new', JSON.stringify(book), { mode: 0o600 }); fs.renameSync(FILE + '.new', FILE); return true; } catch (e) { say('the attention list could not be saved: ' + e.message); return false; } }
  /* @watchdog — something a person should look at: { key, kind, station, number, name, note }. The same thing again counts up and moves to the top */
  function add(a) {
    if (!a || typeof a !== 'object') return; const b = load(), key = text(a.key, 200) || [a.kind, a.station, a.number, a.note].map(x => text(x, 80)).join(':'), had = b.list.find(x => x.key === key), t = now();
    if (had && t - had.at < 1000) { had.n++; return; }   // a storm of one thing is written once a second at most
    const one = { key, kind: text(a.kind, 40), station: text(a.station, 80), number: a.number == null ? undefined : text(a.number, 20), name: text(a.name, 80) || undefined, note: text(a.note, 400), first: had ? had.first : t, at: t, n: had ? had.n + 1 : 1 };
    b.list = [one].concat(b.list.filter(x => x.key !== key)); const each = new Map(); b.list = b.list.filter(x => { if (ours(x)) return true; const k = x.kind + '|' + x.station; each.set(k, (each.get(k) || 0) + 1); return each.get(k) <= EACH; });   // one device that fails all day must not push the others off
    b.list = b.list.filter(ours).concat(b.list.filter(x => !ours(x))).slice(0, MOST); keep(); }
  /* @watchdog — is this on the list, and may it come back on it? Not within the hour after somebody dealt with it */
  function open(key) { return load().list.find(x => x.key === key) || null; }
  /* @watchdog @clock — true for an hour after a person took this off the list */
  function rested(key) { return now() - (dealt.get(key) || 0) < 3600000; }
  /* @watchdog — takes one off the list: somebody dealt with it, or it put itself right. True when it was there */
  function done(key, person) { if (person) { dealt.set(key, now()); if (dealt.size > 2000) dealt.delete(dealt.keys().next().value); } const b = load(), n = b.list.length; b.list = b.list.filter(x => x.key !== key); return n !== b.list.length ? keep() : false; }
  /* @watchdog @backup — the list as the Office draws it, and the last good copy */
  function show() { const b = load(); return { list: b.list, copy: b.copy, since: b.since }; }
  /* @backup — a good copy was made just now, holding so many orders */
  function copied(records) { load().copy = { at: now(), records: records }; keep(); }

  /* @audit @storage — adds one device's log lines, each once, and answers which it has. The device's name comes from the hub, not from the line */
  function log(lines, device) {
    const have = [], byDay = new Map(), today = localDay(now()), tomorrow = localDay(now() + 864e5), mine = sent.get(device) || { day: '', n: 0 }; let refused = 0; if (mine.day !== today) { mine.day = today; mine.n = 0; } sent.set(device, mine);
    (Array.isArray(lines) ? lines : []).slice(0, 1000).forEach(x => { const id = x && text(x.id, 200); if (!id || typeof x.day !== 'string' || !DAY.test(x.day)) { refused++; return; } const on = x.day > tomorrow ? today : x.day;   // a clock that is far ahead must not hide a line in another year
      if (mine.n >= DEVICE_DAY) { refused++; if (mine.n === DEVICE_DAY) { mine.n++; add({ key: 'log-full:' + device, kind: 'log-full', station: device, note: DEVICE_DAY + ' lines in one day' }); } return; }
      const ids = known(on); have.push(id); if (ids.has(device + '|' + id)) return;
      const l = JSON.stringify({ id, ts: +x.ts || 0, at: text(x.at, 8), day: on, type: text(x.type, 20), detail: text(x.detail, 600), order: x.order == null ? null : text(x.order, 20), amt: Number.isFinite(x.amt) ? x.amt : null, station: text(x.station, 80), staff: text(x.staff, 200), device: device, got: now() });
      if (l.length > LINE_MAX * 2) { refused++; return; } mine.n++; ids.add(device + '|' + id); byDay.set(on, (byDay.get(on) || []).concat(device + '|' + id, l)); });
    let kept = 0; for (const [day, l] of byDay) { const rows = l.filter((x, i) => i % 2), f = path.join(LOGS, day + '.jsonl'); try { fs.mkdirSync(LOGS, { recursive: true }); let size = 0; try { size = fs.statSync(f).size; } catch (e) {} if (size > DAY_FILE_MAX) throw new Error('that day\'s log is full'); fs.appendFileSync(f, (torn(f, size) ? '\n' : '') + rows.join('\n') + '\n', { mode: 0o600 }); kept += rows.length; }
      catch (e) { l.forEach((x, i) => { if (i % 2 === 0) { seen.get(day).delete(x); const at = have.indexOf(x.slice(device.length + 1)); if (at >= 0) have.splice(at, 1); } }); say('the activity log could not be saved: ' + e.message); } }
    return { have, kept, refused }; }
  /* @audit @storage — the ids already in one day's file, remembered for a few days at a time */
  function known(day) { if (!seen.has(day)) { if (seen.size > 40) seen.delete(seen.keys().next().value); seen.set(day, new Set(read(day).map(x => x.device + '|' + x.id))); } return seen.get(day); }
  /* @audit @storage — one day's lines from every device, oldest first; a torn last line (a power cut) is passed over */
  function read(day) { if (!DAY.test(day)) return null; let t = ''; try { t = fs.readFileSync(path.join(LOGS, day + '.jsonl'), 'utf8'); } catch (e) { return []; }
    return t.split('\n').map(l => { try { return l ? JSON.parse(l) : null; } catch (e) { return null; } }).filter(Boolean).sort((a, b) => a.ts - b.ts); }
  return { add, done, open, rested, show, copied, log, read };
}
module.exports = { openNotices };
