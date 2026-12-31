'use strict';
/* @demo @storage @permission — A PRACTICE SHOP ON THIS DEVICE, only after somebody said yes: its record in the browser's own database, and one small mark that says it is there. Before a yes nothing
   is written at all, and `clear` leaves nothing. One window at a time writes: whoever opens it last. A window that was open before finds a name on the record that is not its own, and stops */
let NAME = 'custompos-practice', MARK = 'custompos_practice';
/* @storage — other names than the restaurant's, for another practice shop: said once, before anything else */
function as(name, mark) { NAME = name; MARK = mark; }
let db = null, mine = '', written = null, next = null, busy = null, extra = null, lost = null;
/* @storage — whether a yes was given here before */
function has() { try { return localStorage.getItem(MARK) === 'yes'; } catch (e) { return false; } }
/* @storage — one request of the database as a promise */
function wait(r) { return new Promise(function (ok, no) { r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; }); }
/* @storage — a whole transaction: it is on the disk when this ends, or it says why not */
function done(tx) { return new Promise(function (ok, no) { tx.oncomplete = function () { ok(); }; tx.onabort = tx.onerror = function () { no(tx.error || new Error('it was not kept')); }; }); }
/* @storage — the database, made the first time */
async function base() {
  if (db) return db; const r = indexedDB.open(NAME, 1); r.onupgradeneeded = function () { r.result.createObjectStore('facts'); r.result.createObjectStore('meta'); };
  let late = false; const slow = new Promise(function (ok, no) { setTimeout(function () { late = true; no(new Error('this browser does not answer')); }, 6000); }), got = wait(r).then(function (d) { if (late) d.close(); return d; });
  db = await Promise.race([got, slow]); db.onversionchange = function () { db.close(); db = null; }; db.onclose = function () { db = null; }; return db;
}
/* @storage @startup — takes the record for this window and reads it: {shop, from, more}, or null when there is none. One that is damaged, or of a kind this page does not know, is not opened */
async function load() {
  mine = Array.from(crypto.getRandomValues(new Uint8Array(8)), function (b) { return b.toString(16).padStart(2, '0'); }).join(''); written = null; lost = null;
  const tx = (await base()).transaction(['facts', 'meta'], 'readwrite'), end = done(tx), meta = tx.objectStore('meta'), m = await wait(meta.get('shop')), facts = m ? await wait(tx.objectStore('facts').getAll()) : []; meta.put(mine, 'window'); await end;
  if (!m) return null; if (m.v !== 1 || !m.shop || !facts.length || facts.length !== m.n) throw new Error('what was kept is damaged'); if (!m.more || typeof m.more !== 'object') m.more = {}; written = { epoch: m.shop.epoch, n: m.n }; extra = m.more; return { shop: Object.assign({}, m.shop, { master: facts }), from: m.from, more: m.more };
}
/* @storage — writes what is new since the last time, all of it or nothing. Where another window cleared it, nothing is made again */
async function write(s) {
  if (!has()) throw lost = lost || new Error('taken');
  const tx = (await base()).transaction(['facts', 'meta'], 'readwrite'), end = done(tx), meta = tx.objectStore('meta'), facts = tx.objectStore('facts'); end.catch(function () { return null; });
  if (await wait(meta.get('window')) !== mine) { lost = lost || new Error('taken'); tx.abort(); if (!has()) gone(); throw lost; }
  try {
    let at = written && written.epoch === s.shop.epoch && written.n <= s.n ? written.n : 0; if (!at) facts.clear(); for (let i = at; i < s.n; i++) facts.put(s.shop.master[i], i);
    const rest = Object.assign({}, s.shop); delete rest.master; meta.put({ v: 1, n: s.n, shop: rest, from: s.from, more: extra }, 'shop'); } catch (e) { tx.abort(); throw e; } await end; written = { epoch: s.shop.epoch, n: s.n };
}
/* @storage — keeps this state. A promise that ends when it is on the disk; states that come while one is written go together */
function save(shop, from) { next = { shop: shop, n: shop.master.length, from: from }; if (!busy) busy = (async function () { try { while (next) { const s = next; next = null; await write(s); } } finally { busy = null; } })(); return busy; }
/* @storage @station — the small things the screens remember, kept with the next state */
function more(v) { extra = v; }
/* @storage — takes the whole database away */
function gone() { if (db) db.close(); db = null; indexedDB.deleteDatabase(NAME); }
/* @storage @permission — a yes: from here on it is kept. Kept whole, or not a bit of it is left. What was kept before is written over (ask first: has), and stays when that does not work */
async function start(shop, from) {
  const more = extra, was = has(); mine = ''; try { localStorage.setItem(MARK, 'yes'); await load().catch(function (e) { if (!db) throw e; }); written = null; extra = more; await save(shop, from); } catch (e) { if (!was) { try { localStorage.removeItem(MARK); } catch (x) { /* it is not there */ } try { gone(); } catch (x) { /* there is none */ } } throw e; }
}
/* @storage @permission — takes all of it off this device, the mark first */
async function clear() {
  try { localStorage.removeItem(MARK); } catch (e) { /* there is none */ } next = null; if (busy) await busy.catch(function () { return null; });
  const tx = (await base()).transaction(['facts', 'meta'], 'readwrite'), end = done(tx); tx.objectStore('facts').clear(); tx.objectStore('meta').clear(); await end; written = null; extra = null; gone();
}
/* @storage — whether another window has it now */
async function taken() { if (!mine || !has()) return !has(); const tx = (await base()).transaction('meta', 'readonly'); return await wait(tx.objectStore('meta').get('window')) !== mine; }
module.exports = { as: as, has: has, load: load, save: save, more: more, start: start, clear: clear, taken: taken };
