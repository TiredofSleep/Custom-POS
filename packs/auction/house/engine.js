/* the facts engine for a browser — built by facts/bundle.js; do not edit, rebuild */
(function (G) {
"use strict";
var __mods = {}, __cache = {};
function __def(k, table, fn) { __mods[k] = { table: table, fn: fn }; }
function __load(k) { if (__cache[k]) return __cache[k].exports; var m = __mods[k]; if (!m) throw new Error("not in the bundle: " + k); var mod = { exports: {} }; __cache[k] = mod;
  m.fn(mod, mod.exports, function (spec) { var t = m.table[spec]; if (!t) throw new Error(k + ": require(\"" + spec + "\") is not in the bundle"); return __load(t); }); return mod.exports; }
__def("station/crypto-shim.js", {}, function (module, exports, require) {
'use strict';
/* ============================================================================
 * The two things v2's core asks of Node's `crypto`, for a browser (2026-09-23):
 *   createHash('sha256').update(text, 'utf8').digest('hex')   — MUST equal Node's byte for byte: the hub verifies every
 *                                                                fact's hash, so a different hash is a refused fact
 *   randomBytes(n).toString('hex')                            — from crypto.getRandomValues
 * A plain synchronous SHA-256 (FIPS 180-4), because the station's record() is synchronous. Proven equal to Node's in
 * the suite (§31) over ASCII, accents, emoji and long text.
 * ========================================================================== */
const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
const TE = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;   /* one encoder, kept: it holds no state (batch perf) */
function utf8(str) {
  if (TE) return TE.encode(str);
  const out = []; for (let i = 0; i < str.length; i++) {
    let c = str.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) { const d = str.charCodeAt(i + 1); if (d >= 0xdc00 && d <= 0xdfff) { c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00); i++; } }
    if (c < 0x80) out.push(c); else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return Uint8Array.from(out);
}
/* FIPS 180-4 on 32-bit integer arrays (batch `perf`, 9/25, audit E59): the same digest byte for byte (proof 465 holds it to
   Node's own over every length to 1,100 bytes and a year of facts), about 3.5 times faster than the first shim — every fact a
   tablet loads at boot, takes in or makes is hashed here. */
const K32 = Int32Array.from(K), W32 = new Int32Array(64), HEX2 = [];
for (let i = 0; i < 256; i++) HEX2.push((i < 16 ? '0' : '') + i.toString(16));
function sha256hex(bytes) {
  const l = bytes.length, bitLenHi = Math.floor(l / 0x20000000), bitLenLo = (l * 8) >>> 0;
  const n = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(n); m.set(bytes); m[l] = 0x80;
  m[n - 8] = (bitLenHi >>> 24) & 255; m[n - 7] = (bitLenHi >>> 16) & 255; m[n - 6] = (bitLenHi >>> 8) & 255; m[n - 5] = bitLenHi & 255;
  m[n - 4] = (bitLenLo >>> 24) & 255; m[n - 3] = (bitLenLo >>> 16) & 255; m[n - 2] = (bitLenLo >>> 8) & 255; m[n - 1] = bitLenLo & 255;
  const W = W32;
  let h0 = 0x6a09e667 | 0, h1 = 0xbb67ae85 | 0, h2 = 0x3c6ef372 | 0, h3 = 0xa54ff53a | 0, h4 = 0x510e527f | 0, h5 = 0x9b05688c | 0, h6 = 0x1f83d9ab | 0, h7 = 0x5be0cd19 | 0;
  for (let off = 0; off < n; off += 64) {
    for (let t = 0; t < 16; t++) { const j = off + (t << 2); W[t] = (m[j] << 24) | (m[j + 1] << 16) | (m[j + 2] << 8) | m[j + 3]; }
    for (let t = 16; t < 64; t++) {
      const x = W[t - 15], y = W[t - 2];
      const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3), s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
      W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let t = 0; t < 64; t++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7)), ch = (e & f) ^ (~e & g), t1 = (h + S1 + ch + K32[t] + W[t]) | 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10)), mj = (a & b) ^ (a & c) ^ (b & c), t2 = (S0 + mj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0; h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0;
  }
  let s = ''; const H = [h0, h1, h2, h3, h4, h5, h6, h7];
  for (let i = 0; i < 8; i++) { const x = H[i]; s += HEX2[(x >>> 24) & 255] + HEX2[(x >>> 16) & 255] + HEX2[(x >>> 8) & 255] + HEX2[x & 255]; }
  return s;
}
function createHash(alg) {
  if (String(alg).toLowerCase() !== 'sha256') throw new Error('crypto-shim: only sha256');
  let text = '';
  const h = { update: function (s) { text += String(s); return h; }, digest: function (enc) { if (enc !== 'hex') throw new Error('crypto-shim: hex only'); return sha256hex(utf8(text)); } };
  return h;
}
function randomBytes(n) {
  const b = new Uint8Array(n);
  const g = (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.getRandomValues) ? globalThis.crypto : null;
  if (!g) throw new Error('crypto-shim: no crypto.getRandomValues in this browser');
  g.getRandomValues(b);
  return { toString: function (enc) { if (enc !== 'hex') throw new Error('crypto-shim: hex only'); return Array.from(b).map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); } };
}
module.exports = { createHash: createHash, randomBytes: randomBytes, sha256hex: sha256hex, utf8: utf8 };

});
__def("core/hlc.js", {}, function (module, exports, require) {
'use strict';
/* ============================================================================
 * HLC — Hybrid Logical Clock. The ONE order every station applies events in.
 * @clock @fact — the one order every station applies facts in; a peer's stamp is believed only if a real clock could have issued it
 * ----------------------------------------------------------------------------
 * A structured stamp {t, c, id} compared only by compare(): no packed floats,
 * no scale to confuse (the old system's two-clocks bug). compareEvents() falls
 * through to (station, sseq, id), so no two distinct events can ever tie and
 * arrival order can never leak into a fold (round 1).
 *
 * Bounded and self-healing (rounds 2 and 3): a peer's stamp is absorbed only if
 * a real clock could have issued it (finite t below MAX_T, integer 0..MAX_C)
 * AND it is not more than MAX_DRIFT ahead of this station's own wall — a peer
 * whose clock says 2090 orders its own events late, but it cannot drag every
 * station's clock to the ceiling where the next stamp would be out of range.
 * A counter that cannot advance rolls the millisecond instead of repeating; a
 * wall clock that is broken from boot still issues a valid, increasing stamp.
 * ========================================================================== */
const MAX_C = 4294967296, MAX_T = 1e14;
const MAX_DRIFT_MS = 24 * 3600 * 1000;                            // a day ahead of my wall is the most I will believe of a peer
/* @clock — a stamp a real clock could have issued (finite t below MAX_T, a whole counter 0..MAX_C); anything else is ignored, never observed */
function sane(stamp) { return !!stamp && Number.isFinite(stamp.t) && stamp.t > 0 && stamp.t < MAX_T && Number.isInteger(stamp.c) && stamp.c >= 0 && stamp.c <= MAX_C; }

/* @clock @station — one station's clock: every stamp strictly after the last, a peer's stamp absorbed only if sane and at most a day ahead of the wall, a broken wall still ticking */
function makeClock(stationId, opts) {
  if (stationId == null || String(stationId) === '') throw new Error('hlc: a clock must know its station');
  const id = String(stationId);
  opts = opts || {};
  const wall = opts.now || Date.now;
  const maxDrift = (opts.maxDriftMs > 0) ? opts.maxDriftMs : MAX_DRIFT_MS;
  let t = 0, c = 0;
  /* @clock — the wall time, or null when the wall is broken (throws, NaN, zero, past MAX_T), so a bad wall clock never becomes a stamp */
  function wallOk() { let w; try { w = wall(); } catch (e) { w = NaN; } return (Number.isFinite(w) && w > 0 && w < MAX_T) ? w : null; }
  return {
    now() {
      const w = wallOk();
      if (w != null && w > t) { t = w; c = 0; }
      else if (t === 0) { t = 1; c = 0; }                             // a broken wall from boot: start at the floor, count from there
      else if (c + 1 === c || c >= MAX_C) { t = t + 1; c = 0; }      // the counter cannot advance → roll the ms: strictly increasing, always
      else { c += 1; }
      return { t: t, c: c, id: id };
    },
    observe(stamp) {
      if (!sane(stamp)) return;
      const w = wallOk();
      if (w != null && stamp.t > w + maxDrift) return;               // a stamp from a clock too far ahead of mine is ordered, not obeyed
      if (stamp.t > t) { t = stamp.t; c = stamp.c; }
      else if (stamp.t === t && stamp.c > c) { c = stamp.c; }
    },
    /* my OWN history is not a peer's claim: seed the clock from it with no drift cap (a wall a year behind my last stamp is
       the wall's fault; issuing stamps before my own history would file today under last year) */
    adopt(stamp) { if (!sane(stamp)) return; if (stamp.t > t) { t = stamp.t; c = stamp.c; } else if (stamp.t === t && stamp.c > c) { c = stamp.c; } },
    peek() { return { t: t, c: c, id: id }; },
    /* how far ahead of my wall my logical time has drifted (0 when the wall is broken or I am behind it) */
    drift() { const w = wallOk(); return (w == null) ? 0 : Math.max(0, t - w); },
    id: id
  };
}

/* @clock — the ONE order of two stamps: time, then counter, then station id; nothing else may order stamps */
function compare(a, b) {
  if (a.t !== b.t) return a.t < b.t ? -1 : 1;
  if (a.c !== b.c) return a.c < b.c ? -1 : 1;
  const ai = String(a.id), bi = String(b.id);
  return ai < bi ? -1 : (ai > bi ? 1 : 0);
}
/* Order two EVENTS; tolerant of a malformed stamp (sorts earliest) so a bad row can never crash a fold. */
/* @clock @fold — orders two facts with no tie ever (stamp, station, sseq, id), a malformed stamp sorting first, so arrival order never leaks into a fold and a bad row never crashes one */
function compareEvents(a, b) {
  const ah = a && a.hlc, bh = b && b.hlc;
  if (!ah || !bh) return (!ah && !bh) ? 0 : (!ah ? -1 : 1);
  const s = compare(ah, bh); if (s) return s;
  const as = String(a.station), bs = String(b.station);
  if (as !== bs) return as < bs ? -1 : 1;
  if (a.sseq !== b.sseq) return (a.sseq || 0) < (b.sseq || 0) ? -1 : 1;
  const ai = String(a.id), bi = String(b.id);
  return ai < bi ? -1 : (ai > bi ? 1 : 0);
}
/* @clock — stamp a is strictly later than b: the whole question a latest-wins fold asks */
function newer(a, b) { return compare(a, b) > 0; }

module.exports = { makeClock: makeClock, compare: compare, compareEvents: compareEvents, newer: newer, sane: sane, MAX_DRIFT_MS: MAX_DRIFT_MS, MAX_C: MAX_C, MAX_T: MAX_T };

});
__def("core/event.js", {"crypto":"station/crypto-shim.js"}, function (module, exports, require) {
'use strict';
/* ============================================================================
 * EVENT — the only unit of change in the whole system.
 * @fact — the one shape of a change: minted once, hashed over its wire form, validated at every door, never edited
 * ----------------------------------------------------------------------------
 * An event is the code version of a person clicking through the system: one
 * intent, recorded once, immutable forever. Local or merged it has the same
 * shape — replaying the log IS replaying the clicks.
 *
 * THE HUB IS THE AUTHORITY (2026-09-22). A station mints an event offline with
 * a UNIQUE ID in its own namespace and a content hash; the hub decides whether
 * it is admitted (the device's access token names the station), gives it a
 * position, and refuses a second fact under a held id. The id is the
 * idempotency key: a retry, a re-offer, a restored backup can never make a fact
 * twice. (Before 9/22 every event was signed by a per-station key and chained
 * by a per-station receipt number, so every tablet defended itself against a
 * cloned copy of itself — six adversary rounds, never dry. That layer is gone;
 * the story is in git and ARCHITECTURE-V2.md.)
 *
 * ⚠️ THE HASH IS OVER THE WIRE FORM, NEVER THE LIVE OBJECT (round 1): a payload
 * with an `undefined` member hashed one way in memory and another after JSON.
 * makeEvent FREEZES the fact through a JSON round-trip first, so this identity
 * always holds:  hashOf(e) === hashOf(JSON.parse(JSON.stringify(e)))
 *
 * ⚠️ STAMPS ARE BOUNDED (round 2): a counter of 2^53 froze every clock that
 * observed it (c+1 rounded back to c). No stamp a real clock could not issue is
 * ever accepted or observed.
 *
 * Shape:
 *   id/type/aggregate/key/payload   the fact (payload JSON-frozen)
 *   hlc       {t,c,id} — the ONE total order (hlc.js)
 *   basedOn   last event this writer had seen for (aggregate,key)
 *   station   who made it   actor   the person   at   wall-clock ms of the moment
 *   hash      sha-256 over all of the above, in wire form
 *   pos/epoch where the hub put it, and which hub — not the fact, unhashed
 * ========================================================================== */
const crypto = require('crypto');

/* ⚠️ AN EVENT ID IS MINTED IN ITS ISSUER'S NAMESPACE (round 3): "<station>/<...>". "/" is not a legal character in a
   station id, so no station can mint into another's namespace; the hub refuses a second fact under a held id. */
let __n = 0;
/* @fact @sync — mints the id a fact keeps forever, inside its own station's namespace; that id is the retry key, so a re-offer or a restored backup can never make the fact twice */
function newId(stationId) {
  __n += 1;
  return String(stationId || 'anon') + '/' + Date.now().toString(36) + '-' + __n.toString(36) + '-' + crypto.randomBytes(6).toString('hex');
}

/* The wire form of a value — exactly what JSON carries. Throws for what JSON cannot (BigInt, cycles). */
/* @fact — a value exactly as JSON carries it; throws for what cannot travel (a BigInt, a cycle), so a fact never hashes one way in memory and another on the wire */
function wire(v) { return (v === undefined) ? undefined : JSON.parse(JSON.stringify(v)); }

/* @fact — the one byte-for-byte form a fact is hashed in (keys sorted): the fast road when it can, the JSON round trip when it declines; every station and the hub must get the same bytes */
function canonical(v) { const x = canonFast(v, 0); return x === undefined ? stable(wire(v)) : x; }
const KEYQ = new Map();   /* a key's JSON and its colon, kept (keys repeat on every fact: orderId, custId, t, c, id …) */
/* @fact @proof — the canonical form in ONE pass for plain wire data, byte for byte what stable(wire(v)) gives (batch `perf`,
   audit E59: the JSON round trip and the arrays of pieces were half of every hash — at boot, on every fact taken in, at
   the hub). Anything the round trip would change — undefined, a function, NaN or Infinity, a Date or anything with toJSON,
   a Map, a class, an array with a hole, a cycle or nesting past 100 — answers undefined, and the slow road runs instead. */
function canonFast(v, depth) {
  if (v === null) return 'null';
  const t = typeof v;
  if (t === 'string' || t === 'boolean') return JSON.stringify(v);
  if (t === 'number') return isFinite(v) ? JSON.stringify(v) : undefined;
  if (t !== 'object' || depth > 100 || typeof v.toJSON === 'function') return undefined;
  const proto = Object.getPrototypeOf(v);
  if (proto === Array.prototype) {
    let s = '[';
    for (let i = 0; i < v.length; i++) { if (!(i in v)) return undefined; const x = canonFast(v[i], depth + 1); if (x === undefined) return undefined; s += (i ? ',' : '') + x; }
    return s + ']';
  }
  if (proto !== Object.prototype && proto !== null) return undefined;
  const ks = Object.keys(v).sort(); let s = '{';
  for (let i = 0; i < ks.length; i++) {
    const x = canonFast(v[ks[i]], depth + 1); if (x === undefined) return undefined;
    let q = KEYQ.get(ks[i]); if (q === undefined) { q = JSON.stringify(ks[i]) + ':'; if (KEYQ.size < 5000) KEYQ.set(ks[i], q); }
    s += (i ? ',' : '') + q + x;
  }
  return s + '}';
}
/* @fact — the slow road to the canonical form: keys sorted at every level over wire data; what the fast road must equal byte for byte */
function stable(v) {
  if (v === null || v === undefined) return 'null';
  if (typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stable(v[k]); }).join(',') + '}';
}

const HASHED = ['id', 'type', 'aggregate', 'key', 'payload', 'hlc', 'basedOn', 'station', 'actor', 'at'];
/* @fact — sha-256 over exactly the hashed fields (id through at); the hub's pos and epoch are never hashed, so filing a fact never changes its hash */
function hashOf(e) {
  const body = {};
  HASHED.forEach(function (k) { body[k] = (e[k] === undefined ? null : e[k]); });
  return crypto.createHash('sha256').update(canonical(body), 'utf8').digest('hex');
}

const MAX_C = 4294967296;      // 2^32 same-ms events — no clock issues more
const MAX_T = 1e14;            // ~ year 5138 in ms — no shop clock is later
/* @fact @clock — refuses a stamp no real clock could issue (t past MAX_T, a counter past 2^32, no station id), because one absurd stamp would freeze every clock that saw it */
function validStamp(h) {
  return !!h && typeof h === 'object' && Number.isFinite(h.t) && h.t > 0 && h.t < MAX_T &&
    Number.isInteger(h.c) && h.c >= 0 && h.c <= MAX_C && typeof h.id === 'string' && h.id.length > 0;
}

/* Why an object is not a well-formed event, or null. One judgement, used at every door. */
/* @fact — the ONE judgement of a well-formed event, used at every door: why it is not one (an id outside its station's namespace, a stamp from another station, a bad hash), or null */
function shapeError(e) {
  if (!e || typeof e !== 'object' || Array.isArray(e)) return 'not an object';
  if (typeof e.id !== 'string' || !e.id || e.id === '__proto__' || e.id === 'constructor' || e.id === 'prototype') return 'id must be a plain non-empty string';
  if (typeof e.type !== 'string' || !e.type) return 'type must be a non-empty string';
  if (typeof e.aggregate !== 'string' || !e.aggregate) return 'aggregate must be a non-empty string';
  if (typeof e.key !== 'string') return 'key must be a string';
  if (typeof e.station !== 'string' || !e.station) return 'station must be a non-empty string';
  if (e.station.indexOf('/') >= 0) return 'station id may not contain "/" (the id namespace separator)';
  if (e.id.indexOf(e.station + '/') !== 0 || e.id.length <= e.station.length + 1) return 'id must be minted in the issuer\'s namespace ("' + e.station + '/…")';
  if (!validStamp(e.hlc)) return 'hlc stamp is malformed or out of range';
  if (e.hlc.id !== e.station) return 'hlc stamp was issued by a different station than the event claims';
  if (!Number.isFinite(e.at)) return 'at must be a finite number';
  if (typeof e.hash !== 'string' || !/^[0-9a-f]{64}$/.test(e.hash)) return 'hash is not a sha-256';
  if (e.payload === null || typeof e.payload !== 'object' || Array.isArray(e.payload)) return 'payload must be a plain object';
  return null;
}

/* makeEvent(fields) — validate BEFORE minting anything; a rejected event costs the station nothing. */
/* @fact — mints a fact: everything is checked BEFORE an id is spent, the payload frozen through JSON, then hashed; a refused event costs the station nothing */
function makeEvent(fields) {
  if (!fields || !fields.type) throw new Error('event: type is required (the path to a home)');
  if (!fields.aggregate) throw new Error('event: aggregate is required');
  if (!validStamp(fields.hlc)) throw new Error('event: hlc stamp is malformed or out of range');
  if (!fields.station || typeof fields.station !== 'string') throw new Error('event: an event must name the station that made it');
  if (fields.hlc.id !== fields.station) throw new Error('event: the stamp must be issued by the station that made the event');
  let payload;
  try { payload = wire(fields.payload == null ? {} : fields.payload); }
  catch (err) { throw new Error('event: payload is not transmissible (' + ((err && err.message) || err) + ')'); }
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('event: payload must be a plain object');
  const at = (fields.at == null ? Date.now() : Number(fields.at));
  if (!Number.isFinite(at)) throw new Error('event: at must be a finite time');
  const e = {
    id: (fields.id != null ? String(fields.id) : newId(fields.station)),
    type: String(fields.type), aggregate: String(fields.aggregate), key: String(fields.key), payload: payload,
    hlc: { t: fields.hlc.t, c: fields.hlc.c, id: fields.hlc.id },
    basedOn: (fields.basedOn == null ? null : String(fields.basedOn)),
    station: fields.station, actor: (fields.actor == null ? null : String(fields.actor)), at: at,
    hash: null, pos: null, epoch: null
  };
  e.hash = hashOf(e);
  const bad = shapeError(e); if (bad) throw new Error('event: ' + bad);
  return e;
}

/* Well-formed and its content intact. (Whether its station may write is the hub's to judge, by the device's access.) */
/* @fact @sync — well-formed and its content untouched since it was hashed; whether its station may write is the hub's call, not this one's */
function verify(e) { return shapeError(e) === null && e.hash === hashOf(e); }

module.exports = { makeEvent: makeEvent, newId: newId, hashOf: hashOf, verify: verify, shapeError: shapeError,
  validStamp: validStamp, canonical: canonical, wire: wire, HASHED: HASHED, MAX_C: MAX_C, MAX_T: MAX_T };

});
__def("core/registry.js", {"crypto":"station/crypto-shim.js"}, function (module, exports, require) {
'use strict';
/* ============================================================================
 * REGISTRY — the indexed spine. "Labeled and indexed so well that each delta
 * is a path to a home."
 * @fact @fold @docs — every fact type with the one aggregate that folds it, its tier and its side effects; an unregistered type is refused
 * ----------------------------------------------------------------------------
 * Every event type is registered with the one aggregate that folds it, its TIER,
 * its side-EFFECTS, an optional payload VALIDATE, and a human description. An
 * unregistered type is refused; an invalid payload is refused before a receipt
 * number is spent. docs/EVENT-CATALOG.md is generated from this.
 *
 *   tier 'immediate' — a completed operation on the money/clothes path: sent
 *                      the moment it finishes.
 *   tier 'trail'     — activity detail: same hash and chain, rides the next commit.
 *   effects          — side-effects ('sms') that fire ONCE, at commit, after witness.
 *   validate(payload) → null | reason
 * ========================================================================== */
const TYPES = new Map();
const AGGREGATES = new Map();

/* THE ID RULE (10/18, enterprise batch 1 — security): an id a NEW fact CREATES (a customer, an order, a bag, an employee, a price, a
   card, a reminder …) is letters, digits and _ . : - only, 1 to 64 of them. About 281 of v1's inline handlers paste an id raw into
   onclick="f('…')": an id holding a quote would be code on every screen that draws it, on every tablet. Every id the shop mints
   today fits (uid(): 'c-…', 'o-…', 'e-…'; v1's uid() 7 letters and digits; 'rt_AB1234_1x', 'emp_abcd1234_0_wxyzq', 'cd…-…', 'h…',
   'ph_…', order numbers '3-01-02-26-0001-01'). It is judged through admit, on NEW facts only: the shop's history is never re-judged,
   and a fact that only NAMES an id (an edit, a payment, a reference) is not judged by it. A type lists the ids it creates in
   def.creates — dotted paths into its payload ('bag.orderId'); an absent one is skipped (validate says whether it is required).
   A type that both creates and re-sets a record (employee.set, pricebook.item.set, punch.ack signed …) re-sets one the shop already
   holds under the same id: the caller's known(path, id) says so (the hub's facts, the tablet's log), and an id already in the shop's
   history is a reference, never judged as new — an old record whose id predates the rule can still be edited. */
const ID_RULE = /^[A-Za-z0-9_.:-]{1,64}$/;
/* @fact @permission — why an id a new fact creates is refused, or null: letters, digits and _ . : - only, 1 to 64 of them */
function idRefusal(what, v) { if (Number.isSafeInteger(v) && v >= 0) return null; /* a whole number (a store 1) is digits */ return (typeof v === 'string' && ID_RULE.test(v)) ? null : what + ' may hold only letters, digits and _ . : - (1 to 64 of them) — a new record\'s id never carries a quote, a space or a bracket'; }
/* @fact — one dotted path's value inside a payload ('bag.orderId'), or undefined */
function atPath(p, dotted) { return String(dotted).split('.').reduce(function (o, k) { return (o != null && typeof o === 'object') ? o[k] : undefined; }, p); }
/* @fact @permission — a type's admit with the id rule in front: each id it creates judged first (unless known(path, id) says a fact of
   this type already holds it — the shop's history), then the type's own new-facts rule */
function withIdRule(creates, own) {
  if (!creates.length) return own;
  return function (p, known) {
    for (let i = 0; i < creates.length; i++) { const v = atPath(p, creates[i]); if (v == null) continue; const no = idRefusal(creates[i], v); if (no && !(typeof known === 'function' && known(creates[i], v))) return no; }
    return own ? own(p, known) : null;
  };
}
/* @fact @fold — whether any fact in a list is of this type and holds this id at that path (the id rule's "known" over a log or a hub's facts) */
function heldIn(list, type, dotted, v) { for (let i = (list ? list.length : 0) - 1; i >= 0; i--) { const x = list[i]; if (x && x.type === type && atPath(x.payload, dotted) === v) return true; } return false; }

/* @fact — a fact type joins the spine once, with its one aggregate, tier, side effects and validator; a second registration, no aggregate or an unknown tier stops the start */
function registerType(type, def) {
  if (TYPES.has(type)) throw new Error('registry: type already registered: ' + type);
  if (!def || !def.aggregate) throw new Error('registry: type ' + type + ' needs an aggregate');
  const tier = def.tier || 'trail';
  if (tier !== 'immediate' && tier !== 'trail') throw new Error('registry: tier must be immediate|trail: ' + type);
  const creates = Array.isArray(def.creates) ? def.creates.slice() : [];   /* 10/18: the ids a new fact of this type creates (THE ID RULE above) */
  TYPES.set(type, { type: type, aggregate: def.aggregate, tier: tier, effects: (def.effects || []).slice(), validate: (typeof def.validate === 'function' ? def.validate : null), admit: withIdRule(creates, typeof def.admit === 'function' ? def.admit : null), creates: creates, doc: def.doc || '' });   /* admit (10/1): a rule for NEW facts only — validate is judged on every fact ever, so it may only widen (hub.js); a rule the shop's own history breaks lives here */
}
/* @fact @fold — an aggregate joins once, with the fold that turns its facts into state and how it words its own alerts; no fold, no aggregate */
function registerAggregate(name, def) {
  if (AGGREGATES.has(name)) throw new Error('registry: aggregate already registered: ' + name);
  if (typeof def.fold !== 'function') throw new Error('registry: aggregate ' + name + ' needs a fold()');
  const inc = def.inc || null;   /* 9/26 (core/incfold.js): the fold split into init / step / view, so it is kept up to date one fact at a time */
  if (inc && (typeof inc.init !== 'function' || typeof inc.step !== 'function' || typeof inc.view !== 'function')) throw new Error('registry: aggregate ' + name + '\'s inc needs init(), step(s, e) and view(s)');
  AGGREGATES.set(name, { name: name, fold: def.fold, inc: inc, detectConflicts: def.detectConflicts || function () { return []; }, describe: (typeof def.describe === 'function' ? def.describe : null), doc: def.doc || '' });   // describe(conflict) → {kind, note}: each aggregate words its own alerts
}
/* @fact — is this a registered fact type; an unknown one is refused everywhere */
function knows(type) { return TYPES.has(type); }
/* @fact — one fact type's aggregate, tier, side effects and validator */
function typeDef(type) { return TYPES.get(type); }
/* @fold — one aggregate's fold, its conflict check and how it words an alert */
function aggregate(name) { return AGGREGATES.get(name); }
/* @fact @docs — every registered fact type, for the catalog and the effects digest */
function allTypes() { return Array.from(TYPES.values()); }
/* @fold @docs — every aggregate, for the catalog */
function allAggregates() { return Array.from(AGGREGATES.values()); }
/* a digest of what the registry OWES as side-effects (type -> effects), so a station can tell that a deploy changed it:
   an effect that came into existence after a fact was witnessed is never fired blind over the whole history (round 5) */
/* @fact @sync — a short hash of which fact types owe side effects, so a station can tell a deploy changed them; a new effect is never fired blind over old history */
function effectsDigest() {
  const crypto = require('crypto');
  const body = allTypes().filter(function (t) { return t.effects.length; }).map(function (t) { return t.type + ':' + t.effects.slice().sort().join(','); }).sort().join('|');
  return crypto.createHash('sha256').update(body, 'utf8').digest('hex').slice(0, 24);
}

/* @fact @docs — docs/EVENT-CATALOG.md from the registry itself; a type not listed there is refused */
function catalogMarkdown() {
  const lines = ['# Event Catalog', '', 'Generated from `core/registry.js` — every registered event type, its home, its tier, its side-effects, and whether its payload is validated. If it is not here, the system refuses it.', ''];
  allAggregates().forEach(function (agg) {
    lines.push('## ' + agg.name, '', agg.doc, '', '| type | tier | effects | validated | what it means |', '|---|---|---|---|---|');
    allTypes().filter(function (t) { return t.aggregate === agg.name; }).forEach(function (t) {
      lines.push('| `' + t.type + '` | ' + t.tier + ' | ' + (t.effects.length ? t.effects.join(', ') : '—') + ' | ' + (t.validate ? 'yes' : '—') + ' | ' + t.doc + ' |');
    });
    lines.push('');
  });
  return lines.join('\n');
}

module.exports = { registerType: registerType, registerAggregate: registerAggregate, knows: knows, typeDef: typeDef, aggregate: aggregate, allTypes: allTypes, allAggregates: allAggregates, catalogMarkdown: catalogMarkdown, effectsDigest: effectsDigest, ID_RULE: ID_RULE, idRefusal: idRefusal, atPath: atPath, heldIn: heldIn };

});
__def("core/incfold.js", {"./hlc":"core/hlc.js"}, function (module, exports, require) {
'use strict';
/* ============================================================================
 * INCFOLD — a fold kept up to date one fact at a time, so a tap costs the same in year five as on day one (2026-09-26)
 * @fold @fact — each aggregate's fold split into init / step / view; the running state kept; a late fact replayed from a checkpoint
 * ----------------------------------------------------------------------------
 * Owner, 9/26: "i want it to always be about the same, i never want sticky or data overhead to be available as an issue."
 * Measured before (tools/perf-scale.js, this PC): every new fact re-folded ALL history — 0.24 s at a year of the shop, 1.5 s
 * at five, and more on a counter PC or a phone.
 *
 * THE CONTRACT an aggregate signs — registry.registerAggregate(AGG, { fold, inc: { … } }):
 *   inc.accepts(e)   the facts its fold reads (default: its own aggregate's, e.aggregate === AGG)
 *   inc.order        'hlc' — the fold sorts them by hlc.compareEvents (the default); 'arrival' — it reads them in log order
 *   inc.init()       a fresh state: plain data only (objects, arrays, Maps, Sets, numbers, strings, booleans, null) — no
 *                    functions, no class instances — so structuredClone copies it whole (the checkpoints)
 *   inc.step(s, e)   one fact into the state; it reads nothing but s and e (never the list of facts, never the clock)
 *   inc.view(s)      what fold() returns, worked out from the state. It may be called any number of times between steps and
 *                    never changes anything a later step reads (it may write derived fields idempotently: the same state, the
 *                    same writes). Its records may be the state's own objects: a caller reads them, never keeps them past the
 *                    next fact, never changes them.
 *   and the aggregate's fold(events) returns foldVia(inc, events, AGG): the full fold IS init + every step + view, so the
 *   incremental answer and the full answer are one code path and cannot drift apart.
 *
 * THE ENGINE (makeInc): facts arrive in any order, in any batches. A batch that sorts after everything held is one step
 * per fact. A fact that sorts earlier — a peer's fact arriving late, a tablet back from a day offline — is put in its place
 * and the state rebuilt from the newest checkpoint at or before it: a copy of the state kept every `every` facts (the
 * newest `keep` of them). Earlier than every kept checkpoint: rebuilt from the start — a whole fold, as before: rare, and
 * still right. The view is worked out once per change and handed to everyone until the next.
 * 9/26, after the five builders measured it (the copy is the cost — 1.1 s of money's state at five years):
 *   · a checkpoint the same feed would push out is never copied: loading five years makes the last `keep` copies, not 98;
 *   · a late fact TAKES the checkpoint it restores (no copy on the tap path) and its place is filled later: synchronously
 *     once `every` facts have passed (the hub), or — lazy: true, the tablet — when the screen is idle (maintain()), with a
 *     synchronous copy only if idle never comes for 4 × every facts;
 *   · the copy keeps each object's null prototype (structuredClone drops it, so a replayed state read an id like
 *     'constructor' differently from a fresh fold) and every shared reference.
 * ========================================================================== */
const hlc = require('./hlc');

const CHECKPOINT_EVERY = 1000, KEEP = 6;

/* @fold — a copy of a state for a checkpoint: Maps, Sets, arrays and plain objects, each object's prototype (null or Object's)
   kept, a shared object copied once and shared again (an order in both a list and a bay's set stays one order) */
function cloneState(s) {
  const seen = new Map();
  const c = function (x) {
    if (x === null || typeof x !== 'object') return x;
    const had = seen.get(x); if (had !== undefined) return had;
    let out;
    if (Array.isArray(x)) { out = new Array(x.length); seen.set(x, out); for (let i = 0; i < x.length; i++) out[i] = c(x[i]); return out; }
    if (x instanceof Map) { out = new Map(); seen.set(x, out); x.forEach(function (v, k) { out.set(c(k), c(v)); }); return out; }
    if (x instanceof Set) { out = new Set(); seen.set(x, out); x.forEach(function (v) { out.add(c(v)); }); return out; }
    if (x instanceof Date) { out = new Date(x.getTime()); seen.set(x, out); return out; }
    out = Object.getPrototypeOf(x) === null ? Object.create(null) : {}; seen.set(x, out);
    const ks = Object.keys(x); for (let i = 0; i < ks.length; i++) out[ks[i]] = c(x[ks[i]]);
    return out;
  };
  return c(s);
}
/* @fold @fact — the facts an aggregate's fold reads: its own declaration, else its own aggregate's */
function acceptsOf(inc, agg) { return typeof inc.accepts === 'function' ? inc.accepts : function (e) { return !!e && e.aggregate === agg; }; }
/* @fold — the full fold through the contract: the accepted facts in the fold's order, init, every step, view (an aggregate's fold() returns this) */
function foldVia(inc, events, agg) {
  const acc = acceptsOf(inc, agg), list = (events || []).filter(function (e) { return acc(e); });
  const sorted = inc.order === 'arrival' ? list : list.slice().sort(hlc.compareEvents);
  const s = inc.init();
  for (let i = 0; i < sorted.length; i++) inc.step(s, sorted[i]);
  return inc.view(s);
}
/* @fold — the first place in a sorted list where a fact sorting after e sits (binary search on hlc.compareEvents) */
function placeOf(list, e) {
  let lo = 0, hi = list.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (hlc.compareEvents(list[mid], e) <= 0) lo = mid + 1; else hi = mid; }
  return lo;
}
/* @fold @fact — one aggregate's fold kept up to date: feed(facts) takes new facts in any order, view() answers what fold() would
   over every fact fed so far. o: {every, keep (checkpoint spacing and how many are kept), lazy (true: never copy on the tap
   path — maintain() makes the checkpoints when the screen is idle; a late fact with none left rebuilds from the start, which
   is what every fact cost before)} */
function makeInc(inc, agg, o) {
  o = o || {};
  const every = Math.max(1, o.every || CHECKPOINT_EVERY), keep = Math.max(1, o.keep || KEEP), lazy = !!o.lazy, acc = acceptsOf(inc, agg), byHlc = inc.order !== 'arrival';
  let facts = [], state = inc.init(), cps = [], memo = null, lastCp = 0;
  const seen = new Set();
  const stats = { steps: 0, appended: 0, replays: 0, rebuilds: 0, checkpoints: 0 };
  /* @fold — a copy of the live state as the newest checkpoint (the oldest beyond `keep` let go) */
  function snap(n) { cps.push({ n: n, s: cloneState(state) }); lastCp = n; stats.checkpoints++; while (cps.length > keep) cps.shift(); }
  /* @fold — after stepping to `count` of `finalLen`: a checkpoint only when one is due AND this same feed would not push it out
     again (loading five years copies the last `keep`, never the 98 before them); never on a lazy tablet's tap path */
  function maybeSnap(count, finalLen) {
    if (lazy || count - lastCp < every) return;
    if (finalLen - count >= every * keep) return;
    snap(count);
  }
  /* @fold — one fact stepped onto the end */
  function append(e, finalLen) { facts.push(e); inc.step(state, e); stats.steps++; stats.appended++; maybeSnap(facts.length, finalLen); }
  /* @fold — the state rebuilt for facts[from..]: the newest checkpoint at or before `from` is TAKEN as the live state (no copy on
     this path; its place is filled later), else the state starts again from nothing */
  function replayFrom(from) {
    let ci = -1; for (let i = cps.length - 1; i >= 0; i--) if (cps[i].n <= from) { ci = i; break; }
    let start = 0;
    if (ci >= 0) { const c = cps[ci]; state = c.s; start = c.n; cps = cps.slice(0, ci); stats.replays++; }
    else { state = inc.init(); cps = []; stats.rebuilds++; }
    lastCp = cps.length ? cps[cps.length - 1].n : 0;
    const finalLen = facts.length;
    for (let i = start; i < finalLen; i++) { inc.step(state, facts[i]); stats.steps++; maybeSnap(i + 1, finalLen); }
  }
  /* @fold @fact — new facts in: those this fold reads, once each by id; one step each when they come after everything held, else put in place and replayed */
  function feed(list) {
    const mine = [];
    for (let i = 0; i < (list || []).length; i++) { const e = list[i]; if (acc(e) && !seen.has(e.id)) { seen.add(e.id); mine.push(e); } }
    if (!mine.length) return 0;
    memo = null;
    const finalLen = facts.length + mine.length;
    if (!byHlc) { mine.forEach(function (e) { append(e, finalLen); }); return mine.length; }
    mine.sort(hlc.compareEvents);
    const last = facts[facts.length - 1];
    if (!last || hlc.compareEvents(last, mine[0]) <= 0) { mine.forEach(function (e) { append(e, finalLen); }); return mine.length; }
    const from = placeOf(facts, mine[0]), tail = facts.slice(from), merged = [];
    let a = 0, b = 0;
    while (a < tail.length || b < mine.length) { if (b >= mine.length || (a < tail.length && hlc.compareEvents(tail[a], mine[b]) <= 0)) merged.push(tail[a++]); else merged.push(mine[b++]); }
    facts = facts.slice(0, from).concat(merged);
    replayFrom(from);
    return mine.length;
  }
  /* @fold — the idle moment's work (the tablet calls it when the screen is quiet): a checkpoint of the live state when none is
     kept, or when `every` facts have passed since the newest. Returns whether it copied. */
  function maintain() { if (!facts.length || (cps.length && facts.length - lastCp < every)) return false; snap(facts.length); return true; }
  /* @fold — what fold() would answer over every fact fed so far; worked out once per change */
  function view() { if (!memo) memo = { v: inc.view(state) }; return memo.v; }
  /* @fold — start again with nothing held (the log it followed was replaced) */
  function reset() { facts = []; state = inc.init(); cps = []; memo = null; lastCp = 0; seen.clear(); }
  /* @fold — how many checkpoints are held right now (10/18, tools/tablet-mem.js: what a follower's memory is, counted — never more than `keep`) */
  function held() { return cps.length; }
  /* @fold — §1094 (12/12): the running state itself, as it stands — read, never kept or changed (a question like "is this id held" asks its own Map, with no view worked out) */
  function peek() { return state; }
  return { feed: feed, view: view, reset: reset, maintain: maintain, held: held, size: function () { return facts.length; }, stats: stats, peek: peek };
}
/* @fold @fact — a log followed one fact at a time: each call feeds only what the log gained since the last (a replaced log starts
   over). log: {size(), since(n)} (core/log.js) or anything with all(); returns the fold's answer now. The function carries
   maintain() (the idle moment's checkpoint), held() (the checkpoints it holds now) and stats. */
function follower(inc, agg, o) {
  const m = makeInc(inc, agg, o); let followed = null, n = 0;
  /* @fold — §1094: what the log gained since the last call, fed (a replaced or shortened log starts over) */
  const catchUp = function (log) {
    if (log !== followed) { m.reset(); followed = log; n = 0; }
    const size = log ? (typeof log.size === 'function' ? log.size() : log.all().length) : 0;
    if (size < n) { m.reset(); n = 0; }
    if (size > n) { m.feed(typeof log.since === 'function' ? log.since(n) : log.all().slice(n)); n = size; }
  };
  const f = function (log) { catchUp(log); return m.view(); };
  /* @fold — §1094 (12/12): the running state with the log caught up, no view worked out (hub/projections.js state: the authority's "is this ticket held") */
  f.peek = function (log) { catchUp(log); return m.peek(); };
  f.maintain = m.maintain; f.stats = m.stats; f.held = m.held;
  return f;
}

module.exports = { foldVia: foldVia, makeInc: makeInc, follower: follower, placeOf: placeOf, cloneState: cloneState, CHECKPOINT_EVERY: CHECKPOINT_EVERY, KEEP: KEEP };

});
__def("core/log.js", {"./event":"core/event.js","./hlc":"core/hlc.js"}, function (module, exports, require) {
'use strict';
/* ============================================================================
 * LOG — a station's append-only record. "ALWAYS FORWARD."
 * @fact @storage @sync — a station's append-only record of facts: nothing edited or removed, a refused write waits in order, a torn row quarantined
 * ----------------------------------------------------------------------------
 * Nothing here is ever edited or removed. Two persistence shapes behind one API:
 *   snapshot  persist.load() / persist.save(events)  — the whole array (small stations, tests)
 *   journal   persist.load() / persist.append(row)   — one line per fact ({ev}), one per echo ({ack}),
 *             one per re-offer ({unack}), one per adoption ({adopt}); a 20k-event station never rewrites
 * A refused write is never thrown at the operator: the log is DIRTY, the row waits in a pending queue in
 * order, and the next successful write or flush() drains it — never re-appending the log.
 *
 * Every row is verified at load (shape + hash + signature); a torn or unknown row is quarantined and
 * counted, an unreadable store is reported as UNREADABLE (the station halts). Marks are applied in journal
 * order so the LAST word wins.
 *
 * A journal also carries CURSOR MARKS ({mark: {cursor, epoch}}, 2026-09-23 — step 2 of the wire): where this station
 * had read the hub up to, written AFTER the facts that pull brought in. Journal writes go strictly in order, so a
 * mark on disk means every fact before it is on disk too; a log restored from an older backup brings back its own,
 * older mark. A reboot therefore resumes from the mark instead of re-reading the whole hub, and can never skip a fact.
 * The snapshot shape keeps no mark (a small store simply re-reads).
 *
 * Two kinds of metadata ride beside the witness marks, unhashed, never the fact:
 *   adopted   this copy took the fact back from the hub (a write it never saw land): its texts are listed for an
 *             operator and never fired blind; the mark survives a reboot
 *   everPos   the position a fact once held before it was re-offered — round 5: "ever witnessed" survives
 *             a re-offer, so an operator's seed never re-texts what went out
 * ========================================================================== */
const ev = require('./event');
const hlc = require('./hlc');

/* @fact @storage — one station's log over its storage (whole-array snapshot or line-per-row journal): every row verified at load, nothing ever edited, a failed write left dirty and retried in order */
function makeLog(persist) {
  const journal = !!(persist && typeof persist.append === 'function');
  let events = [];
  let quarantined = 0;
  const byId = new Map();
  const pending = [];                                            // journal rows not yet on disk, in order
  let sortedCache = null;                                        // extended on append in order, dropped when a fact sorts earlier (keepSorted)
  let mineCache = null;                                          /* one station's own facts in its clock's order, kept as facts arrive */
  const api = { persistError: null, dirty: false, quarantined: 0, journal: journal, writes: 0, unreadable: false };

  /* @fact — takes a fact in once by its id; a second copy of a held id is refused (false), never a duplicate */
  function adopt(e) { if (byId.has(e.id)) return false; events.push(e); byId.set(e.id, e); keepSorted(e); return true; }
  /* @fact @fold — a fact that sorts after everything already in order joins the kept orders at their end (the order a full sort
     gives: the sort is stable); one that sorts earlier — a peer's fact arriving late — means a fresh sort next time. A tablet no
     longer re-sorts all history after every fact (audit E15, batch `perf`). */
  function keepSorted(e) {
    if (sortedCache) { const last = sortedCache[sortedCache.length - 1]; if (!last || hlc.compareEvents(last, e) <= 0) sortedCache.push(e); else sortedCache = null; }
    if (mineCache && e.station === mineCache.id) { const l = mineCache.list, m = l[l.length - 1]; if (!m || hlc.compareEvents(m, e) <= 0) l.push(e); else mineCache = null; }
  }
  /* @fact — a stored fact is loaded only if well-formed and its hash still matches; anything else is quarantined */
  function goodEvent(e) { return !!e && typeof e === 'object' && ev.shapeError(e) === null && ev.verify(e); }
  /* @fact @sync — a hub echo row is believed only whole: an id, a hash, a positive whole position, an epoch string or none */
  function goodAck(a) { return !!a && typeof a === 'object' && typeof a.id === 'string' && typeof a.hash === 'string' && Number.isInteger(a.pos) && a.pos > 0 && (a.epoch == null || typeof a.epoch === 'string'); }
  /* @fact @sync — a re-offer row needs the fact's id and nothing more */
  function goodUnack(u) { return !!u && typeof u === 'object' && typeof u.id === 'string'; }
  /* @fact @sync — an adoption row (this copy took its own fact back from the hub) needs the fact's id */
  function goodAdopt(a) { return !!a && typeof a === 'object' && typeof a.id === 'string'; }
  /* @fact @sync — a cursor mark is trusted only whole (a cursor of 0 or more, an epoch string or none); a torn mark means re-reading the hub, never skipping a fact */
  function goodMark(m) { return !!m && typeof m === 'object' && Number.isInteger(m.cursor) && m.cursor >= 0 && (m.epoch == null || typeof m.epoch === 'string'); }
  let lastMark = null;                                           // the latest cursor mark, in journal order
  (function load() {
    let raw;
    try { raw = (persist && typeof persist.load === 'function') ? persist.load() : []; }
    catch (err) { quarantined = -1; api.quarantined = -1; api.unreadable = true; return; }
    if (raw == null) raw = [];
    if (!Array.isArray(raw)) { quarantined = -1; api.quarantined = -1; api.unreadable = true; return; }
    const marks = [];
    raw.forEach(function (row) {
      if (journal && row && typeof row === 'object') {
        const kinds = ['ev', 'ack', 'unack', 'adopt', 'mark'].filter(function (k) { return row[k] !== undefined; });
        if (kinds.length !== 1) { quarantined++; return; }                          // a row is one thing; {ev, ack} together is damage
        if (kinds[0] === 'mark') { if (goodMark(row.mark)) lastMark = { cursor: row.mark.cursor, epoch: row.mark.epoch == null ? null : row.mark.epoch }; else quarantined++; return; }   // a torn mark is never trusted
        if (kinds[0] === 'ack') { if (goodAck(row.ack)) marks.push(row); else quarantined++; return; }
        if (kinds[0] === 'unack') { if (goodUnack(row.unack)) marks.push(row); else quarantined++; return; }
        if (kinds[0] === 'adopt') { if (goodAdopt(row.adopt)) marks.push(row); else quarantined++; return; }
        if (goodEvent(row.ev)) { if (!adopt(row.ev)) quarantined++; } else quarantined++;
        return;
      }
      if (goodEvent(row)) { if (!adopt(row)) quarantined++; } else quarantined++;
    });
    marks.forEach(function (m) {                                  // in journal order, so the LAST word wins
      if (m.ack) { const e = byId.get(m.ack.id); if (e && m.ack.hash === e.hash) { e.pos = m.ack.pos; e.epoch = (m.ack.epoch == null ? null : m.ack.epoch); } else quarantined++; }
      else if (m.unack) { const e = byId.get(m.unack.id); if (e) { if (e.pos != null) e.everPos = e.pos; if (Number.isInteger(m.unack.everPos)) e.everPos = m.unack.everPos; e.pos = null; e.epoch = null; } else quarantined++; }
      else { const e = byId.get(m.adopt.id); if (e) e.adopted = true; else quarantined++; }
    });
    api.quarantined = quarantined;
  })();

  /* ---- writing ---- */
  /* @fact @storage — writes the pending journal rows in order and stops at the first failure: the log goes dirty, nothing is lost or written twice */
  function drain() {                                             // journal: everything pending, in order; stop at the first failure
    while (pending.length) {
      try { persist.append(pending[0]); pending.shift(); api.writes++; }
      catch (err) { api.persistError = String((err && err.message) || err); api.dirty = true; return false; }
    }
    api.persistError = null; api.dirty = false; return true;
  }
  /* @fact @storage — queues one journal row behind any still waiting, then drains, so rows reach the disk strictly in order */
  function journalRow(row) { pending.push(row); return drain(); }
  /* @fact @storage — rewrites the whole snapshot; a failure marks the log dirty instead of being thrown at the operator */
  function snapshotSave() {
    if (!(persist && typeof persist.save === 'function')) return true;
    try { persist.save(events); api.writes++; api.persistError = null; api.dirty = false; return true; }
    catch (err) { api.persistError = String((err && err.message) || err); api.dirty = true; return false; }
  }
  /* @fact @sync — the journal row that records where the hub filed a fact (id, hash, position, epoch) */
  function ackRow(e) { return { ack: { id: e.id, hash: e.hash, pos: e.pos, epoch: e.epoch } }; }

  /* @fact @station — one station's own facts in its clock's order: kept as they arrive (keepSorted), sorted afresh only after one
     arrived out of order; each caller gets its own list (audit E15, batch `perf`: a sort of all history on every commit) */
  function mine(stationId) {
    if (mineCache && mineCache.id === stationId) return mineCache.list.slice();
    const list = events.filter(function (e) { return e.station === stationId; }).sort(hlc.compareEvents);   // one station's own clock orders its own facts
    mineCache = { id: stationId, list: list }; return list.slice();
  }
  /* @fact @station — one station's latest fact in its own clock's order, or null */
  function lastOf(stationId) { const m = mine(stationId); return m.length ? m[m.length - 1] : null; }

  api.append = function (e) {
    if (byId.has(e.id)) return byId.get(e.id);
    adopt(e);
    if (!persist) return e;
    if (journal) journalRow({ ev: e }); else snapshotSave();
    return e;
  };
  /* this copy took a fact of its own back from the hub: durable metadata, so a reboot still knows */
  api.markAdopted = function (id) {
    const e = byId.get(id); if (!e || e.adopted) return false;
    e.adopted = true;
    if (persist) { if (journal) journalRow({ adopt: { id: e.id } }); else snapshotSave(); }
    return true;
  };
  api.has = function (id) { return byId.has(id); };
  api.get = function (id) { return byId.get(id) || null; };
  api.all = function () { return events.slice(); };
  api.from = function (i) { return events.slice(i); };   /* the facts taken in since the log held i of them, in the order they came (batch perf) */
  api.sorted =function () { if (!sortedCache) sortedCache = events.slice().sort(hlc.compareEvents); return sortedCache.slice(); };
  api.mine = mine;
  api.lastOf = lastOf;
  /* Everything the current witness has not echoed — own facts unwitnessed, and anything (own or carried)
     witnessed only by an older hub. */
  api.outbox = function (epoch) {
    return events.filter(function (e) { return e.pos == null || (epoch != null && e.epoch !== epoch); });
  };
  api.ack = function (id, hash, pos, epoch) {
    const e = byId.get(id);
    if (!e) return { ok: false, reason: 'unknown event' };
    if (hash !== e.hash) return { ok: false, reason: 'hash mismatch: the hub does not hold what I wrote' };
    if (!(Number.isInteger(pos) && pos > 0)) return { ok: false, reason: 'malformed position' };
    const was = (e.pos == null || (epoch != null && e.epoch !== epoch));
    if (was) { e.pos = pos; e.epoch = (epoch == null ? null : epoch); if (persist) { if (journal) journalRow(ackRow(e)); else snapshotSave(); } }
    return { ok: true, newlyWitnessed: was };
  };
  /* The witness turned out not to hold it (or a new witness took over): owed again, and the journal says so — but
     "it was witnessed once" is kept (everPos), so an effect that already fired is never re-fired by a seed. */
  api.reoffer = function (id) {
    const e = byId.get(id);
    if (!e || e.pos == null) return false;
    e.everPos = e.pos; e.pos = null; e.epoch = null;
    if (persist) { if (journal) journalRow({ unack: { id: e.id, everPos: e.everPos } }); else snapshotSave(); }
    return true;
  };
  api.everWitnessed = function (e) { return !!e && (e.pos != null || Number.isInteger(e.everPos)); };
  /* where this station has read the hub up to — journal only, queued BEHIND the facts that pull brought in */
  api.markCursor = function (cursor, epoch) {
    if (!(persist && journal) || !Number.isInteger(cursor) || cursor < 0) return false;
    const m = { cursor: cursor, epoch: (epoch == null ? null : String(epoch)) };
    if (lastMark && lastMark.cursor === m.cursor && lastMark.epoch === m.epoch) return true;   // nothing moved: no row
    lastMark = m; journalRow({ mark: m }); return true;
  };
  api.lastMark = function () { return lastMark ? { cursor: lastMark.cursor, epoch: lastMark.epoch } : null; };
  api.flush = function () { if (!persist) return true; return journal ? drain() : snapshotSave(); };
  api.pending = function () { return pending.length; };
  api.size = function () { return events.length; };
  /* @fact @fold — the facts taken in after the first n, in the order they came (core/incfold.js follows the log with this: a new fact costs its own step, never a copy of all history) */
  api.since = function (n) { return events.slice(Math.max(0, n | 0)); };
  return api;
}

module.exports = { makeLog: makeLog };

});
__def("core/station.js", {"./hlc":"core/hlc.js","./event":"core/event.js","./registry":"core/registry.js","./log":"core/log.js"}, function (module, exports, require) {
'use strict';
/* ============================================================================
 * STATION — records offline, proposes to the hub. "Every station watching itself."
 * @station @fact @sync @storage — a tablet's own recording engine: facts saved offline, sent to the hub on tile finished, texts owed by the log, one window per station
 * ----------------------------------------------------------------------------
 * A station has an id, its own clock, its own append-only log, and it RECORDS
 * OFFLINE: no network between a tap and a saved fact. The HUB IS THE AUTHORITY
 * (2026-09-22): it admits a fact only from a device enrolled as that station
 * (the device's access token), orders it, and refuses a second fact under a
 * held id. The station never judges forks or keys any more — the id of every
 * fact is its idempotency key, and the hub's answer is final.
 *
 * THE COMMIT POINT IS "TILE FINISHED": commit() sends what the hub has not
 * echoed — this station's own facts, oldest first, in chunks a wire can carry.
 * A failed commit is logged and still owed. The transport may be synchronous
 * (tests) or return a Promise (HTTPS); overlapping commits are serialized — one
 * in flight, one queued — and an answer that never comes is given up on.
 *
 * A NEW HUB IS A NEW WITNESS: when the epoch changes, everything of mine is owed
 * again. A fact of mine the hub had witnessed and then LOST (a restored backup
 * under the same identity) is re-offered and the hub is told.
 *
 * A FACT OF MINE THAT COMES BACK FROM THE HUB and is not in my log (a disk that
 * lost a write, a restored backup, a clone of this tablet) is TAKEN BACK — never
 * a halt. Its texts never fire blind: they are marked done AND listed for an
 * operator, durably, BEFORE the fact lands.
 *
 * EFFECTS ARE OWED BY THE LOG, AND MADE DURABLE BEFORE THEY FIRE: the attempt is
 * written first; a hook that throws — or returns a Promise that rejects — is
 * remembered on disk and listed after a reboot; an operator's retryEffects()
 * writes "retrying" before it fires each once more. Any text a DEPLOY added to
 * facts already witnessed is held for the operator, never fired at the whole
 * history. An unreadable effects store is HELD and never overwritten until an
 * operator resolves it. The hook is handed a copy, never the log's row.
 *
 * ONE WINDOW PER STATION: a lease, renewed on the MONOTONIC clock while the
 * window works, honouring the TTL the service granted. close() flushes, then
 * releases and is a writer no more. A lapsed lease is never silently re-taken:
 * the window re-reads the store (reclaim) before it writes again; a crashed
 * window's reload reclaims by itself one full TTL after it was last refused.
 * A halted, closed or read-only window is INERT.
 * ========================================================================== */
const hlc = require('./hlc');
const ev = require('./event');
const registry = require('./registry');
const makeLog = require('./log').makeLog;

const DEFAULT_TILE_TIMEOUTS = { rack: 15 * 60 * 1000, assembly: 15 * 60 * 1000 };   // owner: 15 minutes, only if inactive; Detail/Quick/Pickup never kick
const FAILURE_CAP = 500;
const LEASE_MS = 30000;
const COMMIT_TIMEOUT_MS = 30000;
const REFUSED_STREAK = 3;                                        // the same fact refused this many commits in a row is a problem selfCheck names
const MAX_BUNDLE = 200;                                          // facts per push: a weekend's backlog goes out in chunks any wire can carry
const CLOCK_GUARD_MS = 5 * 60 * 1000;                            /* E35: v1's CLOCK_SKEW_MS — a tablet more than 5 minutes off the hub's clock records nothing */
const REGISTRY_ROW = '__effects_registry__';

/* the host's monotonic clock, BOUND (performance.now unbound throws "Illegal invocation" in browsers and Node alike) */
/* @clock @station — the device's monotonic clock (never set back by hand), bound so it can be called; none when the host has none */
function hostMono() {
  try { if (typeof performance !== 'undefined' && performance && typeof performance.now === 'function') { const p = performance; const v = p.now(); if (Number.isFinite(v)) return function () { return p.now(); }; } } catch (e) {}
  return null;
}
/* @fact @sync — a fact without this copy's private marks (adopted, everPos), as it goes on the wire */
function strip(e) { if (!e || (e.adopted === undefined && e.everPos === undefined)) return e; const c = Object.assign({}, e); delete c.adopted; delete c.everPos; return c; }

/* @station @fact @sync — builds a station: its id, clock and append-only log, recording offline and proposing to the hub, which is the authority; refuses an id with a slash */
function makeStation(opts) {
  if (opts.id == null || String(opts.id) === '') throw new Error('a station must know itself: id is required');
  const id = String(opts.id);
  if (id.indexOf('/') >= 0) throw new Error('a station id may not contain "/" — it is the event-id namespace separator');
  const name = opts.name || id;
  const persist = opts.persist || null;
  const nowMs = opts.now || Date.now;
  /* @station @invariant — a timing option in milliseconds, the default when unset; refuses anything that is not a positive number */
  function validMs(v, dflt, what) { if (v == null) return dflt; if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) throw new Error('station ' + id + ': ' + what + ' must be a positive number of milliseconds'); return v; }
  const leaseMs = validMs(opts.leaseMs, LEASE_MS, 'leaseMs');
  const commitTimeoutMs = validMs(opts.commitTimeoutMs, COMMIT_TIMEOUT_MS, 'commitTimeoutMs');
  const failures = [];
  /* @station @error — remembers a failure with its time for the health line, keeping the newest 500 */
  function noteFailure(f) { failures.push(Object.assign({ ts: nowMs() }, f)); if (failures.length > FAILURE_CAP) failures.splice(0, failures.length - FAILURE_CAP); }
  /* @error — an error's message as words, never empty */
  function failMsg(err) { return String((err && err.message) || err) || '(no message)'; }

  /* ---- the monotonic clock: probed once; a reading that throws or is not a number counts as "no time passed" ---- */
  let monoSrc = null, monoLast = 0, monoNoted = false;
  (function pickMono() {
    /* a caller that injects a wall clock without a monotonic one wants its timers on THAT clock (tests, simulations);
       a caller that injects neither gets the host's monotonic clock — never the wall */
    const candidates = opts.mono ? [opts.mono, hostMono(), nowMs] : (opts.now ? [nowMs] : [hostMono(), nowMs]);
    for (let i = 0; i < candidates.length; i++) {
      const fn = candidates[i]; if (typeof fn !== 'function') continue;
      try { const v = fn(); if (Number.isFinite(v)) { monoSrc = fn; monoLast = v; if (i > 0 && opts.mono) noteFailure({ kind: 'clock', error: 'the monotonic clock given at construction throws or returns a non-number — replaced by ' + (i === 1 ? 'the host clock' : 'the wall clock') }); return; } } catch (e) {}
    }
    monoSrc = nowMs;
  })();
  /* @clock @station — the monotonic clock's time, never going backwards; a reading that fails counts as no time passed (and is noted once) */
  function mono() {
    let v; try { v = monoSrc(); } catch (e) { v = NaN; }
    if (!Number.isFinite(v)) { if (!monoNoted) { monoNoted = true; noteFailure({ kind: 'clock', error: 'the monotonic clock returned a non-number — treated as no time passed' }); } return monoLast; }
    if (v > monoLast) monoLast = v;                                // never backwards
    return monoLast;
  }

  let readOnly = false, halted = null, haltKind = null;          // halted = the reason this window is not a writer
  /* @station @error — makes this window read-only for good, keeping the first reason it stopped writing */
  function halt(kind, why) { readOnly = true; if (!halted) { halted = why; haltKind = kind; } noteFailure({ kind: 'halted', what: kind, error: why }); }
  /* @station @error — makes this window read-only with a new reason, replacing the old one */
  function rehalt(kind, why) { readOnly = true; halted = why; haltKind = kind; noteFailure({ kind: 'halted', what: kind, error: why }); }

  /* ---- access: the token the hub issued this device. Losing it never stops recording — only sending, until an operator
          enrolls the device again. A store whose access names another station is not this station's store. ---- */
  const hasAccessStore = !!(persist && typeof persist.loadAccess === 'function' && typeof persist.saveAccess === 'function');
  let access = null, accessDirty = false, accessRefused = null;
  /* @station @identity @storage — reads this device's access token from its store; a store that fails to read still records, it just cannot send */
  function loadAccessNow() {
    if (!hasAccessStore) return { ok: true, value: access };
    try { const a = persist.loadAccess(); return { ok: true, value: (a && typeof a === 'object' && typeof a.token === 'string') ? { station: (a.station == null ? id : String(a.station)), token: a.token } : null }; }
    catch (e) { noteFailure({ kind: 'persist', what: 'access-load', error: failMsg(e) + ' — this station records normally and cannot send until the access store reads or an operator enrolls it again' }); return { ok: false }; }
  }
  (function () { const r = loadAccessNow(); if (r.ok) access = r.value; })();
  if (access && access.station !== id) halt('store', 'this store belongs to station "' + access.station + '", not "' + id + '" — a store is owned by one station; open it as that station, or give this one a fresh store');
  /* @station @identity @storage — saves this device's access token; a failed save is noted and retried */
  function saveAccessNow() { if (!hasAccessStore || readOnly) return true; try { persist.saveAccess(access); accessDirty = false; return true; } catch (e) { accessDirty = true; noteFailure({ kind: 'persist', what: 'access-save', error: failMsg(e) + ' — will retry' }); return false; } }

  /* ---- one window per station: take the lease, renew it on the monotonic clock, honour the TTL the service GRANTED ---- */
  const nonce = id + '-' + Math.random().toString(36).slice(2, 10);
  let leaseAt = -Infinity, leaseRefusedAt = null, leaseGrant = leaseMs;
  const hasLease = !!(persist && typeof persist.lease === 'function');
  /* @station @storage — by my own clock, do I still hold this station's one-window lease */
  function leaseFresh() { return !hasLease || mono() - leaseAt < leaseGrant; }   // by my own record, do I still hold it?
  /* @station @storage — asks for this station's one-window lease; too short a grant counts as refused, and a service failing at boot fails closed */
  function takeLease() {
    if (!hasLease) return true;
    try {
      const l = persist.lease(nonce, leaseMs);
      if (l && l.ok) {
        const granted = (l.ttlMs != null) ? Number(l.ttlMs) : leaseMs;   // a service may grant LESS than asked: renew against what it granted
        if (!(Number.isFinite(granted) && granted > 0) || granted < leaseMs / 3) { leaseRefusedAt = mono(); noteFailure({ kind: 'lease', error: 'the lease service granted ' + granted + ' ms of the ' + leaseMs + ' asked — too little to work under; treated as refused' }); return false; }
        leaseGrant = Math.min(leaseMs, granted); leaseAt = mono(); leaseRefusedAt = null; return true;
      }
      leaseRefusedAt = mono(); noteFailure({ kind: 'lease', error: 'another window holds this station', holder: l && l.holder }); return false;
    } catch (e) {
      const still = leaseFresh() && leaseAt !== -Infinity;         // a service that throws once mid-day: I still hold it by my own record → retry next time; at boot: fail CLOSED
      noteFailure({ kind: 'lease', error: 'lease service failed (' + failMsg(e) + ')' + (still ? ' — still within my lease by my own clock; will retry' : ' — failing CLOSED') });
      return still;
    }
  }
  /* @station @storage — keeps the lease on every write; a lapsed one re-reads the store first, and a lease another window took makes this one read-only */
  function renewLease() {                                       // called on EVERY write path; cheap when recent
    if (readOnly || !hasLease) return !readOnly;
    const age = mono() - leaseAt;
    if (age < leaseGrant / 3) return true;
    if (age >= leaseGrant) {                                     // provably lapsed (the tab slept): another window may have written — re-read before writing
      if (sameLease()) return true;
      readOnly = true; haltKind = 'lease'; halted = 'my lease lapsed (' + Math.round(age) + ' ms without renewal) — re-reading the store before writing again';
      if (station.reclaim()) { noteFailure({ kind: 'lease', note: 'my lease had lapsed; the store was re-read and the lease re-taken; continuing' }); return true; }
      rehalt('lease', 'lease lost — another window took this station while mine had lapsed; this one is now read-only'); return false;
    }
    if (takeLease()) return true;
    rehalt('lease', 'lease lost — another window took this station; this one is now read-only'); return false;
  }
  if (!halted && !takeLease()) halt('lease', 'another window holds ' + id + ' — opened read-only');
  /* @station @storage — a lapsed lease THIS window takes back when the store says nobody else held it meanwhile (the same
     generation): the log in memory is what is on disk, so it goes on without re-reading and re-hashing every fact — the route
     phone back from Maps, a counter PC woken from sleep (audit E71, batch `perf`). Anything else re-reads, as before. */
  function sameLease() {
    if (!hasLease) return false;
    try {
      const l = persist.lease(nonce, leaseMs); if (!(l && l.ok && l.same === true)) return false;
      const granted = (l.ttlMs != null) ? Number(l.ttlMs) : leaseMs; if (!(Number.isFinite(granted) && granted > 0) || granted < leaseMs / 3) return false;
      leaseGrant = Math.min(leaseMs, granted); leaseAt = mono(); leaseRefusedAt = null;
      noteFailure({ kind: 'lease', note: 'my lease had lapsed and nobody else held it — taken back without re-reading the store' }); return true;
    } catch (e) { return false; }
  }

  const clock = hlc.makeClock(id, { now: opts.now, maxDriftMs: opts.clockGuardMs > 0 ? opts.clockGuardMs : undefined });   /* E35 skeptic: with the clock guard on, a peer's stamp more than 5 minutes past my wall is ordered, never obeyed — a fact the hub took before the rule cannot drag this tablet's stamps where the hub refuses them */
  let log = makeLog(persist);
  if (log.unreadable) halt('log', 'my log could not be read — boot read-only rather than start over');
  /* @fact @station — this station's own facts in the log */
  function mine() { return log.mine(id); }
  let cursor = 0, hubEpoch = null, lastCommit = null;
  /* ⚠️ A FACT THIS COPY CANNOT APPLY YET IS NEVER STEPPED PAST (2026-09-23). Found with the live shadow feed: a page bundled
     before customer.created learned its `src` note refused thousands of customers, read on past them, and said "All good" — they
     were gone from that tablet for good. Now each such fact (an unknown type, or a payload this copy's validator refuses:
     the hub has code this copy lacks) is remembered by position; the pull still reads on so everything else stays current,
     but the SAVED cursor mark stays before the first one, so the next boot — the reload that brings the update — reads
     them again. The health line names them until then. */
  const unapplied = new Map();                                         // hub position → { id, type }
  /* @sync @fact — the cursor mark to save: never past a fact from the hub this copy could not apply yet, so the next boot reads it again */
  function markAt(c) { let lo = c; unapplied.forEach(function (_, pos) { if (pos - 1 < lo) lo = pos - 1; }); return Math.max(0, lo); }
  /* where I had read the hub up to comes back WITH my log (its cursor mark, written behind the facts it covers): a reboot
     resumes there instead of re-reading the whole hub, and a log restored from an older backup brings its own older mark */
  /* @sync @storage — where I had read the hub up to, restored from the mark saved with my log */
  function restoreMark(orZero) { const m = log.lastMark ? log.lastMark() : null; if (m && typeof m.epoch === 'string') { hubEpoch = m.epoch; cursor = m.cursor; } else if (orZero) cursor = 0; }
  restoreMark(false);
  const refusedStreak = new Map();                                // id -> consecutive commits the hub refused it
  const attempted = new Set();                                    // ids sent at least once and not yet echoed (the backlog)
  let transportStreak = 0;                                        // consecutive commits that never reached the hub while facts were owed

  /* ---- effects: the done-set, the attempts in flight, the attempts that FAILED, the rows kept aside — all durable ----
     a row is a key string (done), { k, id, effect, ts, attempting? | retrying? | failed? } (attempted), or the registry row;
     anything else is junk: the store is HELD until an operator resolves it, and never overwritten until then */
  const hasEffectsStore = !!(persist && typeof persist.loadEffects === 'function' && typeof persist.saveEffects === 'function');
  let effectsDone = new Set(), effectsUnknown = false, effectsDirty = false, effectsFailed = [], storedDigest = null;
  const attempting = new Map();                                   // k -> row currently between the durable mark and the hook's return
  const orphanFailed = new Map();                                 // k -> a failed/attempting row whose fact I do not hold (yet): kept aside, re-listed when it arrives
  const regDigest = registry.effectsDigest();
  /* @storage — one row of the effects store as {k}: a bare key, or a row with a key; anything else is junk */
  function effectRow(k) { return (typeof k === 'string' && k) ? { k: k } : (k && typeof k === 'object' && typeof k.k === 'string' && k.k) ? k : null; }
  /* @invariant @sms — does a failed or in-flight text row name a fact of mine that really owes that text */
  function effectRowValid(r) {                                    // a failed/attempting row must name a fact of MINE with that effect
    const e = log.get(r.id); if (!e || e.station !== id) return false;
    const def = registry.typeDef(e.type); if (!def || def.effects.indexOf(r.effect) < 0) return false;
    return r.k === e.id + '|' + r.effect;
  }
  /* @sms @storage @error — reads which texts were done, in flight or failed from disk; an unreadable store holds EVERY text until an operator resolves it */
  function loadEffects() {
    effectsDone = new Set(); effectsFailed = []; effectsUnknown = false; attempting.clear(); orphanFailed.clear(); storedDigest = null;
    try {
      const raw = hasEffectsStore ? persist.loadEffects() : [];
      if (raw == null) return;
      if (!Array.isArray(raw)) { effectsUnknown = true; noteFailure({ kind: 'persist', what: 'effects-load', error: 'effects store unreadable — all effects HELD until resolved' }); return; }
      let junk = 0, dups = 0; const seen = new Set();
      raw.forEach(function (k) {
        const r = effectRow(k); if (!r) { junk++; return; }
        if (r.k === REGISTRY_ROW) { storedDigest = (typeof r.digest === 'string') ? r.digest : null; return; }
        if (seen.has(r.k)) { dups++; return; } seen.add(r.k); effectsDone.add(r.k);
        const failed = ('failed' in r) ? (String(r.failed) || '(no message)') : (r.attempting || r.retrying) ? 'attempted — outcome unknown (the window crashed or the disk refused after the attempt); an operator decides' : null;
        if (failed == null) return;
        const row = { k: r.k, id: r.id, effect: r.effect, error: failed, ts: Number(r.ts) || 0 };
        if (effectRowValid(row)) effectsFailed.push(row); else orphanFailed.set(r.k, row);   // kept aside: its done-mark stays (nothing fires blind), listed the moment its fact arrives
      });
      if (dups) noteFailure({ kind: 'persist', what: 'effects-load', error: dups + ' duplicate effect row(s) ignored' });
      if (orphanFailed.size) noteFailure({ kind: 'persist', what: 'effects-load', error: orphanFailed.size + ' failed-effect row(s) name facts I do not hold — kept aside, never fired, listed when the fact arrives' });
      if (junk) { effectsUnknown = true; noteFailure({ kind: 'persist', what: 'effects-load', error: junk + ' unreadable effect row(s) — all effects HELD until resolved; ' + effectsFailed.length + ' intact failed row(s) carried through' }); }
    } catch (e) { effectsUnknown = true; noteFailure({ kind: 'persist', what: 'effects-load', error: failMsg(e) + ' — all effects HELD until resolved' }); }
  }
  loadEffects();
  if (persist && !hasEffectsStore && opts.onEffect) noteFailure({ kind: 'persist', what: 'effects-store', error: 'this persist has no effects store: done-marks live in memory only — a reboot cannot know what was texted; give persist.loadEffects()/saveEffects()' });
  const versionByKey = Object.create(null);
  let transport = null, effectHook = opts.onEffect || null;
  const tileTimeouts = Object.assign({}, opts.tileTimeouts || {});
  let tile = null, inFlight = false, inFlightSince = 0, generation = 0, queued = false;

  /* @fact — the record a fact is about: its aggregate and key */
  function keyOf(e) { return e.aggregate + '|' + e.key; }
  let versionsOf = null, versionsN = -1, versionsExact = false;   /* the log and size versionByKey was last brought up to; exact = it is each key's newest fact in the log */
  /* @station @fold — each key's newest fact (what a record is basedOn), rebuilt only when the log holds something new: an idle
     sync tick rebuilt it over all history every 5 seconds (audit E15, batch `perf`). While the map is exact, the facts that
     arrived since are compared into it one by one (the newest in the one order wins, as a rebuild's last write does) —
     a pull no longer sorts all history; anything else (a boot, a reclaim, a record that is not its key's newest) rebuilds whole. */
  function rebuildVersions() {
    if (versionsOf === log && versionsN === log.size()) return;
    if (versionsOf === log && versionsExact && versionsN >= 0 && versionsN < log.size()) {
      log.from(versionsN).forEach(function (e) { const k = keyOf(e), h = versionByKey[k], he = h ? log.get(h) : null; if (!he || hlc.compareEvents(he, e) < 0) versionByKey[k] = e.id; });
      versionsN = log.size(); return;
    }
    Object.keys(versionByKey).forEach(function (k) { delete versionByKey[k]; }); log.sorted().forEach(function (e) { versionByKey[keyOf(e)] = e.id; }); versionsOf = log; versionsN = log.size(); versionsExact = true;
  }
  /* @station @fold — a record's own fact becomes its key's newest (what the next record there is basedOn, as before); if a fact
     already held sorts after it, the map is no longer the log's own newest and the next pull rebuilds it whole, as it always did */
  function noteVersion(e) { const k = keyOf(e), h = versionByKey[k], he = h ? log.get(h) : null; if (he && hlc.compareEvents(he, e) > 0) versionsExact = false; versionByKey[k] = e.id; }
  /* @sms @storage — the effects store's rows to write: done keys, failed and in-flight rows, and the registry's digest */
  function effectRows() {
    const by = Object.create(null);
    effectsFailed.forEach(function (f) { by[f.k] = { k: f.k, id: f.id, effect: f.effect, failed: f.error, ts: f.ts }; });
    orphanFailed.forEach(function (f, k) { if (!by[k]) by[k] = { k: f.k, id: f.id, effect: f.effect, failed: f.error, ts: f.ts }; });
    attempting.forEach(function (row, k) { if (!by[k]) by[k] = row; });
    const rows = Array.from(effectsDone).map(function (k) { return by[k] || k; });
    rows.push({ k: REGISTRY_ROW, digest: regDigest });
    return rows;
  }
  /* the effects store is written only by a live writer, and NEVER over a held (unreadable) store except by the operator's resolve */
  /* @sms @storage — writes the effects store; never from a read-only window, and never over an unreadable one except when an operator resolves it */
  function saveEffects(resolving) {
    if (readOnly) return false;
    if (effectsUnknown && !resolving) { effectsDirty = true; return false; }
    if (!hasEffectsStore) return true;
    try { persist.saveEffects(effectRows()); effectsDirty = false; return true; }
    catch (e) { effectsDirty = true; noteFailure({ kind: 'persist', what: 'effects', error: failMsg(e) }); return false; }
  }
  /* @storage @error — flushes the log and any effects or access store owed to disk, noting a save that failed */
  function checkPersist() {
    if (readOnly) return;
    if (log.dirty) log.flush();
    if (log.persistError) { noteFailure({ kind: 'persist', what: 'log', error: log.persistError }); log.persistError = null; }
    if (effectsDirty) saveEffects();
    if (accessDirty) saveAccessNow();
  }
  /* @sync @fact — has the hub I last read witnessed this fact (a position under its identity) */
  function witnessed(e) { return e.pos != null && hubEpoch != null && e.epoch === hubEpoch; }
  /* @sms @fact — the side-effects (texts) this fact's type owes */
  function effectsOf(e) { const def = registry.typeDef(e.type); return (def && def.effects) ? def.effects : []; }
  /* a text whose sending this copy cannot know about (an adopted fact; a text a deploy added to history): never blind —
     marked done AND listed, so an operator's retryEffects() is the only way it fires. Returns whether anything changed. */
  /* @sms @error — marks a fact's texts done AND lists them for an operator, so a text this copy cannot account for never fires blind */
  function holdEffectsOf(e, why) {
    let changed = false;
    effectsOf(e).forEach(function (fx) { const k = e.id + '|' + fx; if (effectsDone.has(k)) { const o = orphanFailed.get(k); if (o) { orphanFailed.delete(k); effectsFailed.push(o); changed = true; } return; } effectsDone.add(k); effectsFailed.push({ k: k, id: e.id, effect: fx, error: why, ts: nowMs() }); changed = true; });
    if (changed) effectsDirty = true;
    return changed;
  }
  /* @sms @storage — failed-text rows kept aside because their fact had not arrived: listed for the operator once it has */
  function relistOrphans() {
    let n = 0; orphanFailed.forEach(function (row, k) { if (effectRowValid(row)) { orphanFailed.delete(k); effectsFailed.push(row); n++; } });
    if (n) effectsDirty = true; return n;
  }
  /* a DEPLOY that added a side-effect to a type: the facts already witnessed did not owe that text when they were made — hold
     every such key for the operator instead of texting the whole history on the first routine pull */
  /* @sms @deploy — after an update added texts to a type, holds those texts on facts already witnessed for an operator, instead of texting all of history */
  function reconcileRegistry() {
    if (effectsUnknown) return;
    if (storedDigest === regDigest) return;
    if (storedDigest == null && !mine().some(function (e) { return log.everWitnessed(e); })) { storedDigest = regDigest; if (hasEffectsStore) effectsDirty = true; return; }
    let held = 0;
    mine().forEach(function (e) { if (!log.everWitnessed(e)) return; if (holdEffectsOf(e, 'the app was updated: this text did not exist when this fact was witnessed — an operator decides (retryEffects)')) held++; });
    storedDigest = regDigest; if (hasEffectsStore || held) effectsDirty = true;
    if (held) noteFailure({ kind: 'effects', note: 'the registry of side-effects changed (an update): ' + held + ' already-witnessed fact(s) have new texts — HELD and listed for an operator, never fired blind' });
  }
  reconcileRegistry();
  let lostOwed = 0;                                                // facts of mine re-offered because the hub lost them under the same identity
  /* @sync @fact — the id of the fact I hold at my cursor under the identity I last read (null when I hold none there): the hub
     compares it with its own, so a store that went back in time and then grew past my cursor again is caught (E6, skeptic 9/25) */
  let atMemo = null;
  /* @sync @fact — the id of my fact at the hub position my cursor is on, remembered, for the hub's check that its store did not go back in time */
  function atCursor() {
    if (!(cursor > 0) || hubEpoch == null) return null;
    if (atMemo && atMemo.c === cursor && atMemo.ep === hubEpoch) { const m = log.get(atMemo.id); if (m && m.pos === cursor && m.epoch === hubEpoch) return atMemo.id; }
    const all = log.all(); let found = null;
    for (let i = all.length - 1; i >= 0; i--) { if (all[i].pos === cursor && all[i].epoch === hubEpoch) { found = all[i].id; break; } }
    atMemo = found ? { c: cursor, ep: hubEpoch, id: found } : null; return found;
  }
  /* ---- THIS TABLET'S CLOCK AGAINST THE HUB'S (E35, batch `sync` 9/25). Opt-in (the station page turns it on): the hub's time rides
     on every answer; the station keeps it on its own MONOTONIC clock, so a wall clock set right by hand is judged right at once ---- */
  const clockGuardMs = (opts.clockGuardMs > 0) ? opts.clockGuardMs : null;
  let hubClock = null;                                             // { hub: the hub's ms, mono: my monotonic ms when it answered }
  /* @sync @clock — the hub's time from an answer (only with the guard on; anything that is not a time is ignored) */
  function noteHubClock(ms) { if (!clockGuardMs || typeof ms !== 'number' || !Number.isFinite(ms) || ms <= 0) return; hubClock = { hub: ms, mono: mono() }; }
  /* @sync @clock — how far my wall clock is from the hub's now (+ fast, - slow), or null before the hub has answered */
  function clockSkew() { if (!hubClock) return null; return Math.round(nowMs() - (hubClock.hub + (mono() - hubClock.mono))); }
  /* @sync @clock @station — the words when my clock is more than the guard off (or my next stamp is: stampAheadWords), or null: nothing is recorded under a wrong clock */
  function clockWrongWords() { const s = clockSkew(); if (s == null) return null; if (Math.abs(s) <= clockGuardMs) return stampAheadWords(); const a = Math.abs(s);
    const far = a >= 86400000 ? (a / 86400000).toFixed(1) + ' days' : a >= 3600000 ? (a / 3600000).toFixed(1) + ' hours' : Math.round(a / 60000) + ' minutes';
    return 'this tablet\'s clock is ' + far + (s > 0 ? ' FAST' : ' SLOW') + ' against the hub — set its date and time (Settings → Date & time → automatic); nothing is recorded until it is right, so no money or hours land on the wrong day'; }
  /* @sync @clock @station — E35 skeptic (9/25): my wall clock is right, but my NEXT STAMP is not — this tablet recorded earlier under
     a clock that ran ahead (offline, before the hub answered), and its own history seeds its clock (hlc adopt), so everything it
     records now carries that future time and the hub takes none of it (5 minutes, hub.js aheadOf) until the hub's clock gets
     there. Say so and record nothing, rather than take cash no other tablet will see for hours; what it holds sends by itself. */
  function stampAheadWords() {
    const a = Math.round(clock.peek().t - (hubClock.hub + (mono() - hubClock.mono))); if (!(a > clockGuardMs)) return null;
    const far = a >= 86400000 ? (a / 86400000).toFixed(1) + ' days' : a >= 3600000 ? (a / 3600000).toFixed(1) + ' hours' : Math.round(a / 60000) + ' minutes';
    return 'this tablet recorded earlier under a clock ' + far + ' FAST, and anything it records now would be dated then too — the hub takes nothing dated ahead of it, so nothing is recorded here for about ' + far + ' (use another tablet; what this one holds is kept and sends by itself then)'; }
  /* @sync @station — THE REFUSED GO LAST (E67, batch `sync` 9/25): a fact the hub refused (a validator tightened ahead of this
     tablet's build, a clock that ran ahead) moves behind every fact it has not refused, oldest first within each — so 200 of them
     can never fill a bundle and hold back the cash recorded after. They are still offered, every time, never dropped. */
  function refusedLast(own) { if (!refusedStreak.size) return own; return own.filter(function (e) { return !refusedStreak.has(e.id); }).concat(own.filter(function (e) { return refusedStreak.has(e.id); })); }
  /* @sync @fact — what I owe the hub, oldest first; the bundle also says which identity I last read and how far, so a hub whose
     store went back in time learns it before it hands out a position a second time (E6) */
  function outbox(limit) {
    const own = refusedLast(log.outbox(hubEpoch).filter(function (e) { return e.station === id; }));   // E67: what the hub keeps refusing goes to the back
    const events = own.slice(0, limit || Infinity).map(strip);
    const bundle = { station: id, token: access ? access.token : null, events: events, more: own.length > events.length };
    if (hubEpoch != null) bundle.known = { epoch: hubEpoch, cursor: cursor, at: atCursor() };
    if (clockGuardMs) bundle.sentAt = nowMs();                                     // E35: my clock, for the hub to judge
    if (lostOwed) bundle.lost = lostOwed;
    return bundle;
  }

  /* EFFECTS — durable intent first, then the side-effect. At most once. Never from a read-only window. */
  /* @sms @error — records how a text attempt ended: failed (listed for the operator) or done, then saves the effects store if still the writer */
  function settleEffect(k, e, fx, msg, retry) {
    attempting.delete(k);
    if (msg != null) { const f = retry ? effectsFailed.find(function (x) { return x.k === k; }) : null; if (f) { f.error = msg; f.ts = nowMs(); } else effectsFailed.push({ k: k, id: e.id, effect: fx, error: msg, ts: nowMs() }); noteFailure({ kind: 'effect', id: e.id, effect: fx, error: msg }); }
    else if (retry) effectsFailed = effectsFailed.filter(function (x) { return x.k !== k; });
    if (readOnly || !leaseFresh()) { noteFailure({ kind: 'lease', error: 'the lease lapsed while a text was in flight — its outcome is left on disk as unknown for the next writer to list' }); return; }
    saveEffects();                                                                 // best effort: a row that survives is listed at the next boot as outcome unknown
  }
  /* @sms — sends one text through the hook, the done-mark already on disk; a throw or rejection is recorded as failed */
  function fire(k, e, fx, retry) {                                 // the hook may be synchronous or return a Promise; either way the mark came first
    let out;
    try { out = effectHook(fx, ev.wire(strip(e))); } catch (err) { settleEffect(k, e, fx, failMsg(err), retry); return false; }
    if (out && typeof out.then === 'function') { Promise.resolve(out).then(function () { settleEffect(k, e, fx, null, retry); }, function (err) { settleEffect(k, e, fx, failMsg(err), retry); }); return true; }
    settleEffect(k, e, fx, null, retry); return true;
  }
  /* @sms @fact — fires each text owed by my witnessed facts at most once, the mark written to disk first; nothing from a read-only window or a held store */
  function runEffects() {
    if (readOnly || !effectHook || effectsUnknown) return 0;
    if (effectsDirty && !saveEffects()) return 0;                                  // the disk still refuses: hold everything
    let n = 0;
    mine().forEach(function (e) {
      if (!witnessed(e)) return;
      effectsOf(e).forEach(function (fx) {
        const k = e.id + '|' + fx;
        if (effectsDone.has(k)) return;
        effectsDone.add(k); attempting.set(k, { k: k, id: e.id, effect: fx, ts: nowMs(), attempting: true });
        if (!saveEffects()) { effectsDone.delete(k); attempting.delete(k); return; }   // not durable → held, not fired
        if (fire(k, e, fx, false)) n++;
      });
    });
    return n;
  }
  /* @sync @hub — takes a new hub identity: the cursor starts over, and on a change everything of mine is owed to the new witness */
  function setEpoch(ep) {
    if (ep == null || typeof ep !== 'string' || ep === hubEpoch) return false;
    const changed = hubEpoch != null; hubEpoch = ep; cursor = 0; unapplied.clear();   // no mark here: an older identity's mark is harmless (the hub answers a foreign epoch from zero), and the next pull writes the new one
    if (changed) noteFailure({ kind: 'epoch', note: 'the hub changed identity — everything of mine is owed to the new witness', epoch: ep });
    return changed;
  }
  /* ⚠️ THE HUB'S ANSWER IS UNTRUSTED INPUT: validate the shape; never throw. A refusal of the whole bundle (no access, a
     revoked device, a hub that cannot read its store) is not a witness: it teaches no epoch and acks nothing. */
  /* @sync @fact @invariant — applies the hub's answer (untrusted: its shape checked, never thrown on): acks, refusals, its clock and identity, then the owed texts */
  function applyAcks(res, bundle, reason, backlog, gen) {
    const owedNow = bundle.events.length;
    if (!res || typeof res !== 'object') return failCommit(reason, owedNow, backlog, 'malformed hub response: not an object');
    if (typeof res.refused === 'string' && res.refused) { transportStreak = 0; accessRefused = res.refused; return failCommit(reason, owedNow, backlog, 'the hub refused the bundle: ' + res.refused, { hubRefused: res.refused, refused: owedNow, acked: 0 }); }
    if (typeof res.epoch !== 'string' || !res.epoch) return failCommit(reason, owedNow, backlog, 'malformed hub response: no epoch (which witness is this?)');
    if (gen != null && gen !== generation && res.epoch !== hubEpoch) return failCommit(reason, owedNow, backlog, 'a late answer from an abandoned commit named a different witness (' + res.epoch + ') — ignored');
    if (readOnly) return failCommit(reason, owedNow, backlog, 'read-only window: an answer is not applied');
    if (!renewLease()) return failCommit(reason, owedNow, backlog, 'the lease was lost while the answer was in flight — nothing applied; what the other window holds is on disk, the rest is still owed');
    transportStreak = 0; accessRefused = null;
    noteHubClock(res.now);                                                         // E35: the hub's time on its answer
    setEpoch(res.epoch);
    let acked = 0, refused = 0;
    (Array.isArray(res.eventAcks) ? res.eventAcks : []).forEach(function (a) {
      if (!a || typeof a !== 'object' || typeof a.id !== 'string') { refused++; noteFailure({ kind: 'echo-refused', reason: 'malformed ack' }); return; }
      if (a.ok) {
        const r = log.ack(a.id, a.hash, a.pos, (typeof a.epoch === 'string' ? a.epoch : hubEpoch));
        if (r.ok) { acked++; attempted.delete(a.id); refusedStreak.delete(a.id); } else { refused++; noteFailure({ kind: 'echo-refused', id: a.id, reason: r.reason }); }
      } else {
        refused++; noteFailure({ kind: 'hub-refused', id: a.id, reason: a.reason });
        if (!/retry|storage/.test(a.reason || '')) refusedStreak.set(a.id, (refusedStreak.get(a.id) || 0) + 1);
      }
    });
    if (acked && lostOwed) lostOwed = 0;
    checkPersist();
    const effects = runEffects();
    const out = { ok: true, reason: reason, sent: bundle.events.length, backlog: backlog, acked: acked, refused: refused, effects: effects };
    if (bundle.more) out.more = true;
    if (halted) out.halted = halted;
    lastCommit = out; return out;
  }
  /* @sync @error — a commit that did not land: noted and returned, everything it carried still owed */
  function failCommit(reason, owed, backlog, msg, extra) { noteFailure({ kind: 'commit', reason: reason, error: msg, held: owed }); const out = Object.assign({ ok: false, reason: reason, held: owed, backlog: backlog, error: msg }, extra || {}); lastCommit = out; return out; }

  /* COMMIT — "tile finished, sent." Sync or async transport; one in flight, one queued; a hung answer is abandoned; a big
     backlog goes out in chunks, oldest first, looping while echoes land. */
  /* @sync @fact — tile finished, sent: my unsent facts go to the hub oldest first in chunks of 200, one commit in flight and one queued, a hung one abandoned */
  function commit(reason) {
    if (readOnly) { const out = { ok: false, reason: reason, readOnly: true, error: halted || 'read-only window' }; lastCommit = out; return out; }
    renewLease(); if (readOnly) { const out = { ok: false, reason: reason, readOnly: true, error: halted }; lastCommit = out; return out; }
    if (inFlight) {
      if (mono() - inFlightSince < commitTimeoutMs) { queued = true; const out = { ok: false, reason: reason, deferred: true, error: 'a commit is already in flight; queued' }; lastCommit = out; return out; }
      inFlight = false; queued = false; generation++; noteFailure({ kind: 'commit', reason: reason, error: 'the previous commit never answered in ' + commitTimeoutMs + ' ms — abandoned; everything it carried is still owed' });
    }
    const bundle = outbox(MAX_BUNDLE);
    const backlog = bundle.events.filter(function (e) { return attempted.has(e.id); }).length;
    bundle.events.forEach(function (e) { attempted.add(e.id); });
    const owed = bundle.events.length;
    if (!owed) { const out = { ok: true, reason: reason, sent: 0, backlog: 0, acked: 0, refused: 0, effects: runEffects(), nothingOwed: true }; lastCommit = out; return out; }
    if (!transport) { transportStreak++; return failCommit(reason, owed, backlog, 'no hub connection'); }
    let res;
    try { res = transport(bundle); } catch (err) { transportStreak++; return failCommit(reason, owed, backlog, failMsg(err)); }
    if (res && typeof res.then === 'function') {
      let p; try { p = Promise.resolve(res); } catch (err) { return failCommit(reason, owed, backlog, 'transport returned a broken thenable'); }   // a thenable that is not a Promise becomes one
      const gen = ++generation; inFlight = true; inFlightSince = mono();
      const safeApply = function (r) { try { return applyAcks(r, bundle, reason, backlog, gen); } catch (err) { return failCommit(reason, owed, backlog, 'while applying the hub answer: ' + failMsg(err)); } };
      return p.then(safeApply, function (err) { transportStreak++; return failCommit(reason, owed, backlog, failMsg(err)); })
        .then(function (out) { if (gen === generation) { inFlight = false; if (queued || (out && out.ok && out.more && out.acked > 0)) { const why = (out && out.more) ? 'next-chunk' : 'queued'; queued = false; commit(why); } } return out; });
    }
    let out; try { out = applyAcks(res, bundle, reason, backlog, null); } catch (err) { return failCommit(reason, owed, backlog, 'while applying the hub answer: ' + failMsg(err)); }
    let chunks = 0;
    while (out && out.ok && out.more && out.acked > 0 && chunks < 10000) { chunks++; const next = commit(reason); if (!next || next.deferred || next.readOnly) break; out = Object.assign({}, next, { acked: out.acked + (next.acked || 0), sent: out.sent + (next.sent || 0), refused: out.refused + (next.refused || 0), chunks: chunks }); }
    lastCommit = out; return out;
  }
  /* an outcome that may be a Promise (HTTPS): hand the caller the tile AND the pending answer, never a bare {tile} */
  /* @sync @station — a commit's outcome with the tile name, or the tile plus the pending answer when it is still in flight */
  function withTile(tname, out) { if (out && typeof out.then === 'function') return { tile: tname, pending: out }; return Object.assign({ tile: tname }, out); }
  let auditAt = 0;   /* where the rolling audit (selfCheck { rehash: N }) goes on from, in the log's own order */
  /* @station @audit — the next n facts of the rolling audit, wrapping to the start: every fact is reached once per lap (audit E27) */
  function auditSlice(all, n) {
    if (n >= all.length) { auditAt = 0; return all; }
    if (auditAt >= all.length) auditAt = 0;
    const out = all.slice(auditAt, auditAt + n); if (out.length < n) out.push.apply(out, all.slice(0, n - out.length));
    auditAt = (auditAt + n) % all.length; return out;
  }

  /* my OWN history seeds my clock unconditionally (a wall clock a year behind my last stamp is the wall's fault, not my log's);
     a peer's stamp is observed under the drift cap */
  /* @clock @fact — seeds my clock from the log: my own stamps adopted as they are, other stations' under the drift cap */
  function seedClock() { log.all().forEach(function (e) { if (e.station === id) clock.adopt(e.hlc); else clock.observe(e.hlc); }); }
  seedClock();
  rebuildVersions();
  if (log.quarantined > 0) noteFailure({ kind: 'persist', what: 'load', error: log.quarantined + ' garbage row(s) quarantined at boot' });

  const station = {
    id: id, name: name, clock: clock,
    get log() { return log; },
    get cursor() { return cursor; }, set cursor(v) { cursor = v; if (!readOnly) log.markCursor(markAt(cursor), hubEpoch); },   // the mark rides behind the facts just pulled — and never past one this copy could not apply
    atCursor: atCursor,
    get epoch() { return hubEpoch; }, get readOnly() { return readOnly; }, get halted() { return halted; }, get haltKind() { return haltKind; },
    get access() { return access ? { station: access.station, enrolled: true } : null },
    get accessToken() { return access ? access.token : null; },
    get accessRefused() { return accessRefused; },
    get failures() { return failures.slice(); }, get effectsFailed() { return effectsFailed.slice(); },
    get effectsUnknown() { return effectsUnknown; },
    get tile() { return tile ? Object.assign({}, tile) : null; },
    get lastCommit() { return lastCommit; }, get inFlight() { return inFlight; },
    setTransport(fn) { transport = fn || null; },
    /* an OPERATOR's enrollment hands this device its access token (production: pasted once, like today's hub key) */
    setAccess(token) {
      if (typeof token !== 'string' || !token) return false;
      if (halted && haltKind === 'store') return false;
      access = { station: id, token: token }; accessRefused = null; saveAccessNow(); return true;
    },
    /* A key the hub NEVER issued (a setup code typed in the operator box) is dropped — only while this device
       holds nothing of its own still to send, so no record is ever stranded — and the device is back at its connect screen */
    dropUnissuedAccess() {
      if (!access) return false; if (log.outbox(hubEpoch).some(function (e) { return e.station === id; })) return false;
      access = null; accessRefused = null; saveAccessNow(); return true;
    },
    onEffect(fn) { effectHook = fn || null; },
    setEpoch: setEpoch,
    noteHubClock: noteHubClock,
    get refusedOwed() { return refusedStreak.size ? log.outbox(hubEpoch).filter(function (e) { return e.station === id && refusedStreak.has(e.id); }).length : 0; },   /* E67: facts of mine the hub refuses, still owed */
    get clockSkew() { return clockSkew(); }, get clockWrong() { return clockGuardMs ? clockWrongWords() : null; },
    mine: mine,

    /* RECORD — the offline moment. Validate, THEN mint, append. */
    record(type, key, payload, meta) {
      if (readOnly) throw new Error('station ' + id + ' is read-only: ' + (halted || 'another window holds it'));
      if (!renewLease()) throw new Error('station ' + id + ' is read-only: ' + halted);
      if (!registry.knows(type)) throw new Error('unknown event type "' + type + '" — register it; every delta needs a home');
      const def = registry.typeDef(type); meta = meta || {};
      if (def.validate) { const bad = def.validate(payload || {}); if (bad) throw new Error('invalid ' + type + ': ' + bad); }
      if (def.admit) { const no = def.admit(payload || {}, function (dotted, v) { return registry.heldIn(log.all(), type, dotted, v); } /* 10/18: an id this tablet's history already holds is a reference (THE ID RULE, core/registry.js) — read only when an id breaks the rule */); if (no) throw new Error('invalid ' + type + ': ' + no); }   /* 10/1: a rule for new facts (never applied to a fact taken from the hub — history keeps what it was) */
      if (clockGuardMs) { const cw = clockWrongWords(); if (cw) throw new Error('⏰ ' + cw); }   // E35: never a fact under a clock the hub says is wrong
      const e = ev.makeEvent({ type: type, aggregate: def.aggregate, key: key, payload: payload, hlc: clock.now(),
        basedOn: versionByKey[def.aggregate + '|' + String(key)] || null, station: id, actor: meta.actor, at: meta.at });
      log.append(e); checkPersist();
      noteVersion(e);   /* versionByKey[key] = e.id, and whether the map is still each key's newest (batch perf) */
      if (tile && (meta.actor != null || meta.touch)) { tile.lastTouch = nowMs(); tile.touchedMono = mono(); }   // a person's act resets the idle clock; a system fact does not
      if (!tile && def.tier === 'immediate' && !meta.defer) commit('event:' + type);
      return e;
    },
    commit: commit,
    openTile(tname) {
      const t = (tileTimeouts[tname] !== undefined) ? tileTimeouts[tname] : (DEFAULT_TILE_TIMEOUTS[tname] !== undefined ? DEFAULT_TILE_TIMEOUTS[tname] : null);
      tile = { name: tname, openedAt: nowMs(), lastTouch: nowMs(), touchedMono: mono(), timeoutMs: (t > 0 ? t : null) }; return station.tile;
    },
    touch() { if (tile) { tile.lastTouch = nowMs(); tile.touchedMono = mono(); } renewLease(); },
    closeTile(why) { const t = tile; tile = null; const tname = t ? t.name : null; return withTile(tname, commit((why || 'home') + (t ? ':' + t.name : ''))); },
    tick() {
      /* a window that crashed never released its lease: the reload boots read-only, and takes the station back by itself once
         a FULL TTL of its own (monotonic) time has passed since it was last refused — a live writer that keeps renewing is
         never taken over, and a wall-clock jump cannot fake the wait */
      if (readOnly && haltKind === 'lease') {
        if (leaseRefusedAt != null && mono() - leaseRefusedAt < leaseGrant) return null;
        return station.reclaim() ? { reclaimed: true } : null;
      }
      renewLease(); if (readOnly) return null;
      checkPersist();                                                                // the heartbeat retries a refused write; nothing waits in memory for a tap
      if (inFlight && mono() - inFlightSince >= commitTimeoutMs) commit('tick');   // give up on a hung answer even with no tile open
      if (!tile || !(tile.timeoutMs > 0)) return null; const idle = mono() - tile.touchedMono; if (idle < tile.timeoutMs) return null; return Object.assign({ timedOut: true, idleMs: idle }, station.closeTile('idle-timeout'));
    },
    /* an OPERATOR retries the effects whose hook failed (a gateway 503) or whose outcome is unknown: "retrying" is written
       before each fires; success drops it from the list. A retry is a human's decision, never something a reboot does. */
    retryEffects() {
      if (readOnly || !effectHook || effectsUnknown) return 0;
      if (!renewLease()) return 0;
      if (effectsDirty && !saveEffects()) return 0;
      let n = 0; const list = effectsFailed.slice();
      for (let i = 0; i < list.length; i++) {
        const f = list[i]; const e = log.get(f.id);
        if (!e || !effectRowValid(f)) { effectsFailed = effectsFailed.filter(function (x) { return x.k !== f.k; }); noteFailure({ kind: 'effect', id: f.id, error: 'retry refused: the row names no fact of mine with that effect — dropped' }); continue; }
        if (e.pos == null) continue;                                                 // a fact currently owed again is not retried until it is witnessed
        const row = effectsFailed.find(function (x) { return x.k === f.k; }); if (!row) continue;
        const was = row.error; row.error = 'retrying'; row.ts = nowMs();
        if (!saveEffects()) { row.error = was; return n; }                           // the retry mark must land before the hook fires
        if (fire(f.k, e, f.effect, true)) n++;
      }
      saveEffects(); return n;
    },
    /* the window is closing: flush what it can, give the lease back so a reload is the same station — and be a writer no more */
    close() {
      if (!readOnly) { checkPersist(); const lost = (log.dirty ? 1 : 0) + (log.pending ? log.pending() : 0); if (lost) noteFailure({ kind: 'persist', what: 'close', error: 'CLOSED WITH ' + lost + ' WRITE(S) THE DISK STILL REFUSES — a fact may die with this window' }); }
      try { if (persist && typeof persist.release === 'function') persist.release(nonce); } catch (e) {}
      rehalt('closed', 'this window was closed');
    },
    /* a read-only window whose ONLY problem was the lease may become the writer once the lease is free: it re-reads the
       access store and the log first (the other window may have written), MERGES what it held and never flushed, and only
       then drops read-only */
    reclaim() {
      if (!readOnly || haltKind !== 'lease') return false;
      if (!takeLease()) return false;
      const a = loadAccessNow();
      if (a.ok && a.value && a.value.station !== id) { rehalt('store', 'this store belongs to station "' + a.value.station + '", not "' + id + '"'); return false; }
      if (a.ok) { if (a.value) access = a.value; else if (access) accessDirty = true; }
      const unflushed = log.all(), prevFailed = effectsFailed.slice(), prevDone = new Set(effectsDone), prevAttempting = new Map(attempting);
      const fresh = makeLog(persist);
      if (fresh.unreadable) { noteFailure({ kind: 'persist', what: 'load', error: 'reclaim: my log could not be read; staying read-only' }); return false; }
      log = fresh; restoreMark(true);   // the store's own mark; none → re-read from zero, which is always safe
      let merged = 0; unflushed.forEach(function (e) { if (!log.has(e.id)) { log.append(e); merged++; } else if (e.adopted && !log.get(e.id).adopted) log.markAdopted(e.id); });   // what I held and the disk never got
      if (hasEffectsStore) {
        loadEffects();
        if (!effectsUnknown && effectsDone.size === 0 && prevDone.size) { prevDone.forEach(function (k) { effectsDone.add(k); }); noteFailure({ kind: 'persist', what: 'effects-load', error: 'reclaim: the effects store came back empty — my done-marks were carried forward' }); effectsDirty = true; }
        prevFailed.forEach(function (f) { if (effectsDone.has(f.k)) return; if (!effectRowValid(f)) return; effectsDone.add(f.k); effectsFailed.push(f); effectsDirty = true; });   // a row the store already knows was resolved by the other window
        prevAttempting.forEach(function (row, k) { if (effectsDone.has(k)) return; effectsDone.add(k); effectsFailed.push({ k: k, id: row.id, effect: row.effect, error: 'attempted before a lease lapse — outcome unknown; an operator decides', ts: row.ts }); effectsDirty = true; });
      }
      rebuildVersions(); seedClock();
      readOnly = false; halted = null; haltKind = null;
      reconcileRegistry();
      noteFailure({ kind: 'lease', note: 'reclaimed the station; state re-read from the store' + (merged ? '; ' + merged + ' unflushed row(s) merged back' : '') });
      checkPersist();
      return true;
    },
    /* @sync @station — E86 (batch `sync` 9/25): the highest position the hub has given a fact of mine, read as a pull goes out; a fact
       witnessed after it (a commit whose small answer overtook the pull's big one) is never taken for one the hub lost */
    witnessMark() { let m = 0; mine().forEach(function (e) { if (witnessed(e) && e.pos > m) m = e.pos; }); return m; },
    /* INGEST — facts from the hub, the authority. Clone, check shape and hash. A fact of MINE I do not hold is taken back
       (its texts held for an operator BEFORE it lands); a fact of mine the hub had witnessed at a position it now gives to
       another fact was LOST by the hub — mine is owed again. A different fact under an id I hold is refused, never applied.
       E86: mark (witnessMark() when the pull went out) — a fact of mine witnessed after that is newer than the answer, never lost. */
    ingest(events, head, mark) {
      let added = 0, refused = 0, acked = 0, adopted = 0, lost = 0, holdAt = null;
      if (readOnly || !renewLease()) return { added: 0, refused: 0, acked: 0, adopted: 0, readOnly: true };
      const mineAt = new Map(); if (events && events.length) mine().forEach(function (e) { if (witnessed(e)) mineAt.set(e.pos, e); });   /* an empty pull (an idle tick) reads nothing from it (batch perf) */
      (events || []).forEach(function (raw) {
        if (readOnly) { refused++; return; }
        let e; try { e = ev.wire(raw); } catch (err) { refused++; noteFailure({ kind: 'ingest-refused', reason: 'not transmissible' }); return; }
        if (e && typeof e === 'object') { delete e.adopted; delete e.everPos; }        // another copy's metadata is not mine
        const shape = ev.shapeError(e);
        if (shape || !ev.verify(e)) { refused++; noteFailure({ kind: 'ingest-refused', id: e && e.id, reason: shape || 'content does not match its hash' }); return; }
        const def = registry.typeDef(e.type);
        if (!def || def.aggregate !== e.aggregate || (def.validate && def.validate(e.payload))) {
          refused++; if (Number.isInteger(e.pos) && e.epoch === hubEpoch) unapplied.set(e.pos, { id: e.id, type: e.type });   // read again after the update, never skipped
          noteFailure({ kind: 'ingest-refused', id: e.id, reason: 'not a registered event of that aggregate, or an invalid payload — this station needs the update the hub has' }); return; }
        if (unapplied.size && Number.isInteger(e.pos)) unapplied.delete(e.pos);
        const had = (e.pos != null && e.epoch === hubEpoch) ? mineAt.get(e.pos) : null;
        if (had && had.id !== e.id && log.reoffer(had.id)) { lost++; mineAt.delete(e.pos); }   // the hub gave my witnessed position to another fact: it lost mine
        clock.observe(e.hlc);
        if (!log.has(e.id)) {
          if (e.station === id) {
            /* a write of mine that never reached (or left) my disk — its texts are HELD, durably, BEFORE the fact lands */
            const heldNow = holdEffectsOf(e, 'taken back from the hub: this copy never saw the text go out — it fired before the write was lost, or never; an operator decides (retryEffects)');
            if (heldNow && !saveEffects()) { effectsOf(e).forEach(function (fx) { const k = e.id + '|' + fx; effectsDone.delete(k); effectsFailed = effectsFailed.filter(function (x) { return x.k !== k; }); }); refused++; if (e.pos != null && (holdAt == null || e.pos < holdAt)) holdAt = e.pos; noteFailure({ kind: 'adopt-deferred', id: e.id, reason: effectsUnknown ? 'the effects store is HELD (unreadable) — the fact stays on the hub until an operator resolves it' : 'the effects store refused the hold-mark — the fact stays on the hub until the disk returns' }); return; }
            log.append(e); log.markAdopted(e.id); adopted++; clock.adopt(e.hlc); relistOrphans();
            noteFailure({ kind: 'adopted', id: e.id, note: 'a fact recorded as this station was on the hub but not in my log (a lost write, a restored backup, or another copy of this tablet) — taken back; its texts are listed for an operator' });
          } else { log.append(e); added++; }
          if (e.pos != null && e.epoch != null) log.ack(e.id, e.hash, e.pos, e.epoch);
          return;
        }
        if (log.get(e.id).hash !== e.hash) { refused++; noteFailure({ kind: 'ingest-refused', id: e.id, reason: 'the hub holds a different fact under an id I hold — kept mine, refused theirs; an operator must look' }); return; }
        if (e.pos != null && e.epoch != null) { const r = log.ack(e.id, e.hash, e.pos, e.epoch); if (r.ok && r.newlyWitnessed) acked++; }
      });
      /* a QUIET restore: the hub's whole record ends before a position it had given a fact of mine — it lost that fact */
      if (Number.isInteger(head) && head >= 0 && !readOnly) mine().forEach(function (e) { if (witnessed(e) && e.pos > head && !(Number.isInteger(mark) && e.pos > mark) && log.reoffer(e.id)) lost++; });   /* E86: only what was witnessed before the pull went out */
      if (lost) { lostOwed += lost; noteFailure({ kind: 'reoffer', note: lost + ' fact(s) of mine the hub had witnessed are gone from it (its store went back in time) — owed again, and the hub is told' }); }
      checkPersist(); rebuildVersions(); runEffects();
      return { added: added, refused: refused, acked: acked, adopted: adopted, lost: lost, holdAt: holdAt, readOnly: readOnly || undefined };
    },
    project(aggregate) { const agg = registry.aggregate(aggregate); if (!agg) throw new Error('unknown aggregate "' + aggregate + '"'); return agg.fold(log.sorted().filter(function (e) { return e.aggregate === aggregate; })); },
    outbox: function () { return outbox(); }, noteFailure: noteFailure,
    /* An operator resolves an unreadable effects store. 'seed' = every effect of mine that was EVER witnessed (pos set under any
       hub, or re-offered since) is treated as done — they fired before, or nothing can know; 'clear' = fire them all. Anything
       else is refused: the store stays held, because a typo must never text every customer in the log. Failed rows stay listed. */
    resolveEffects(how) {
      if (!effectsUnknown || readOnly) return false;
      if (how !== 'seed' && how !== 'clear') return false;
      if (!renewLease()) return false;
      if (how === 'seed') { mine().forEach(function (e) { if (!log.everWitnessed(e)) return; effectsOf(e).forEach(function (fx) { effectsDone.add(e.id + '|' + fx); }); }); }
      effectsUnknown = false; const ok = saveEffects(true); if (!ok) effectsUnknown = true; else reconcileRegistry(); return ok;
    },
    /* @station @audit — the whole audit with no argument (every fact re-hashed, as before); { rehash: N } — the Home screen's
       health line — re-checks N facts a call on a rolling window, so all history is re-hashed every few hours of Home without a
       draw ever re-hashing all of it (audit E27, batch `perf`: 1.7 s of every 5 s at 31k facts); { rehash: false } checks the
       shape of every fact and hashes none. Everything that is not per-fact is checked every call. */
    selfCheck(opts) {
      const all = log.all(), problems = [], ids = new Set(), o = opts || {}, rehash = o.rehash !== false;
      const span = (Number.isInteger(o.rehash) && o.rehash >= 0) ? auditSlice(all, o.rehash) : all;
      if (halted) problems.push('HALTED: ' + halted);
      span.forEach(function (e) {
        if (ids.has(e.id)) problems.push('duplicate event id in my log: ' + e.id); ids.add(e.id);
        if (!registry.knows(e.type)) problems.push('event of unknown type in my log: ' + e.type);
        const shape = ev.shapeError(e);
        if (shape) problems.push('malformed event in my log (' + shape + '): ' + (e && e.id));
        else if (rehash && !ev.verify(e)) problems.push('content does not match its hash (tampered or corrupted): ' + e.id);
      });
      if (!access) problems.push('this device has no hub access — an operator enrolls it; facts are kept and sent after');
      if (accessRefused) problems.push('the hub refused this device: ' + accessRefused);
      if (log.dirty || (log.pending && log.pending() > 0)) problems.push('my log has writes the disk has not taken yet');
      if (accessDirty) problems.push('the access store refused a write');
      if (effectsUnknown) problems.push('effects store unreadable — texts HELD until an operator resolves it');
      if (effectsDirty) problems.push('the effects store refused a write — texts held');
      if (effectsFailed.length) problems.push(effectsFailed.length + ' text(s) failed or outcome unknown — an operator decides (retryEffects)');
      if (orphanFailed.size) problems.push(orphanFailed.size + ' failed text row(s) name facts I do not hold yet');
      refusedStreak.forEach(function (n, fid) { if (n >= REFUSED_STREAK) problems.push('the hub refused ' + fid + ' ' + n + ' times in a row'); });
      if (transportStreak >= REFUSED_STREAK && log.outbox(hubEpoch).some(function (e) { return e.station === id; })) problems.push(transportStreak + ' commits in a row never reached the hub while facts are owed');
      if (log.quarantined > 0) problems.push(log.quarantined + ' garbage row(s) quarantined from my log');
      if (unapplied.size) problems.push(unapplied.size + ' fact(s) from the hub this copy cannot apply yet — it needs the update (reload the page); they are read again after it, never skipped');
      const cwNow = clockGuardMs ? clockWrongWords() : null; if (cwNow) problems.push('⏰ ' + cwNow);
      const own = mine();
      return { ok: problems.length === 0, problems: problems, events: all.length, audited: span.length, mine: own.length, unwitnessed: own.filter(function (e) { return !witnessed(e); }).length,
        failures: failures.length, effectsFailed: effectsFailed.length, effectsUnknown: effectsUnknown, effectsDirty: effectsDirty, orphanEffects: orphanFailed.size,
        persistDirty: !!log.dirty, pending: log.pending ? log.pending() : 0, quarantined: log.quarantined, readOnly: readOnly, halted: halted, haltKind: haltKind, cursor: cursor, epoch: hubEpoch, enrolled: !!access, tileOpen: tile ? tile.name : null, unapplied: unapplied.size };
    }
  };
  return station;
}

module.exports = { makeStation: makeStation, DEFAULT_TILE_TIMEOUTS: DEFAULT_TILE_TIMEOUTS, LEASE_MS: LEASE_MS, COMMIT_TIMEOUT_MS: COMMIT_TIMEOUT_MS, REFUSED_STREAK: REFUSED_STREAK, MAX_BUNDLE: MAX_BUNDLE, CLOCK_GUARD_MS: CLOCK_GUARD_MS };

});
__def("sync/sync.js", {}, function (module, exports, require) {
'use strict';
/* ============================================================================
 * SYNC — replicate the LOG. The hub decides; stations never wait on it.
 * @sync @hub @fact — a station's log replicated through the hub: commit what I owe, pull what I lack in order, re-offer what a new or forgetful hub lost; a failure loses nothing
 *   attach(station, hub)   wire commit to the hub (production: an HTTPS POST carrying the device's access token).
 *                          In-process, attach also stands in for the OPERATOR'S SETUP: a station whose id no device
 *                          holds at THIS hub (a first boot, a brand-new hub) is enrolled. It never takes an id another device holds —
 *                          a replacement tablet is an explicit hub.enroll(), exactly as in the shop.
 *   pull(station, hub)     everything after my cursor, in order, in chunks; a hub under another epoch sends from
 *                          zero. Facts of mine the hub had and I lost are taken back by ingest; facts of mine the
 *                          hub lost are owed again and it is told on the next commit.
 *   home(station, hub)     the "back to Home" cycle: commit → pull → (a new or forgetful hub) commit again.
 *   pullAsync / homeAsync  the same, against a hub that answers with a Promise (sync/http.js — the wire). One
 *                          function applies every answer (applyAnswer), so the two can never drift apart.
 * Every step is caught: a failure is logged and nothing is lost. A read-only window pulls nothing.
 * ========================================================================== */
/* @sync @hub @station — wires a station's commits to an in-process hub, and enrols a first-boot station there as the operator would; never takes an id another device holds */
function attach(station, hub, opts) {
  if (!(opts && opts.enroll === false) && !station.readOnly && typeof hub.enrolled === 'function' && !hub.enrolled(station.id)) {
    const t = hub.enroll(station.id, { by: 'setup' }); if (t) station.setAccess(t);
  }
  station.setTransport(function (bundle) { return hub.receive(bundle); });
  return station;
}
/* @sync @station — cuts a station off its hub: its commits have nowhere to go until it is attached again */
function detach(station) { station.setTransport(null); return station; }

/* @sync — a pull's tally at zero: added, refused, acked, adopted, lost, epoch changed, chunks */
function newPullOut() { return { ok: true, added: 0, refused: 0, acked: 0, adopted: 0, lost: 0, epochChanged: false, chunks: 0 }; }
/* @sync @fact — one answer from the hub, applied: 'more' to ask again, 'stop' when done (or refused, or deferred). A record that
   ends before my cursor under the SAME identity (a hub that went back in time and did not say so) is read again from zero,
   so every position is checked against what I hold and nothing new is skipped (E6). */
function applyAnswer(station, r, out, mark) {   /* mark: E86 — station.witnessMark() when the pull went out */
  if (!r || typeof r !== 'object' || (typeof r.refused !== 'string' && (typeof r.epoch !== 'string' || !Array.isArray(r.events)))) { out.ok = false; out.error = 'malformed hub answer'; station.noteFailure({ kind: 'pull', error: out.error }); return 'stop'; }
  if (r.refused) { out.ok = false; out.error = r.refused; station.noteFailure({ kind: 'pull', error: r.refused }); return 'stop'; }
  if (typeof r.now === 'number' && typeof station.noteHubClock === 'function') station.noteHubClock(r.now);   // E35: the hub's time on its answer
  if (r.epoch !== station.epoch) out.epochChanged = station.setEpoch(r.epoch) || out.epochChanged;   // the hub answered from zero
  else if (!out.rewound && Number.isInteger(r.head) && r.head < station.cursor && !station.readOnly) { out.rewound = true; station.noteFailure({ kind: 'reoffer', note: 'the hub\'s record ends at ' + r.head + ', before where I had read (' + station.cursor + ') under the same identity — it went back in time; reading it again from the start' }); station.cursor = 0; return 'more'; }
  const res = station.ingest(r.events, r.head, mark);
  out.added += res.added; out.refused += res.refused; out.acked += res.acked; out.adopted += res.adopted || 0; out.lost += res.lost || 0; out.chunks++;
  if (station.readOnly) { out.readOnly = true; return 'stop'; }
  if (res.holdAt != null) { station.cursor = Math.max(station.cursor, res.holdAt - 1); out.deferred = true; return 'stop'; }   // a fact of mine I could not take back yet: never step past it
  if (r.events.length) station.cursor = Math.max(station.cursor, r.events[r.events.length - 1].pos);
  return (!r.more || !r.events.length) ? 'stop' : 'more';
}
/* @sync @error — a pull that threw: noted on the station and on the tally; the facts stay owed, nothing is lost */
function pullFailed(station, out, err) { const msg = String((err && err.message) || err); station.noteFailure({ kind: 'pull', error: msg }); out.ok = false; out.error = msg; }
/* @sync — the id of the fact the station holds at its cursor, for the hub's rewind check (E6); a station without it says nothing */
function atOf(station) { return typeof station.atCursor === 'function' ? station.atCursor() : undefined; }

/* @sync @hub — everything after my cursor from an in-process hub, chunk by chunk, through the one answer-applier; a read-only window pulls nothing */
function pull(station, hub) {
  const out = newPullOut();
  if (station.readOnly) { out.ok = false; out.readOnly = true; return out; }
  try {
    for (let guard = 0; guard < 100000; guard++) {
      if (applyAnswer(station, hub.pull(station.accessToken, station.cursor, station.epoch, undefined, atOf(station)), out) === 'stop') break;
    }
  } catch (err) { pullFailed(station, out, err); }
  return out;
}
/* @sync @hub — the same pull against a hub that answers with a Promise (the wire); stops if the window went read-only while an answer was on its way */
async function pullAsync(station, hub) {
  const out = newPullOut();
  if (station.readOnly) { out.ok = false; out.readOnly = true; return out; }
  try {
    for (let guard = 0; guard < 100000; guard++) {
      const mark = typeof station.witnessMark === 'function' ? station.witnessMark() : undefined;   /* E86: a commit's answer may overtake this one */
      const r = await hub.pull(station.accessToken, station.cursor, station.epoch, undefined, atOf(station));
      if (station.readOnly) { out.readOnly = true; return out; }       // the window went inert while the answer was on its way
      if (applyAnswer(station, r, out, mark) === 'stop') break;
    }
  } catch (err) { pullFailed(station, out, err); }
  return out;
}

/* @sync @hub — the back-to-Home cycle: commit, pull, and commit again at once when the hub is new or lost my facts */
function home(station, hub, reason) {
  const c1 = station.commit(reason || 'home');
  const p = pull(station, hub);
  const c2 = (p.lost > 0 || p.epochChanged) ? station.commit('re-offer') : null;   // a new witness, or one that lost my facts: what is owed goes at once
  return { commit: c1, pull: p, reoffer: c2 };
}
/* @sync @hub — the back-to-Home cycle over the wire: commit, pull, and re-offer at once when the hub is new or lost my facts */
async function homeAsync(station, hub, reason) {
  const c1 = await station.commit(reason || 'home');
  const p = await pullAsync(station, hub);
  const c2 = (p.lost > 0 || p.epochChanged) ? await station.commit('re-offer') : null;
  return { commit: c1, pull: p, reoffer: c2 };
}

module.exports = { attach: attach, detach: detach, pull: pull, home: home, pullAsync: pullAsync, homeAsync: homeAsync };

});
__def("sync/http.js", {}, function (module, exports, require) {
'use strict';
/* ============================================================================
 * THE WIRE — a station talks to the v2 hub over HTTP(S) (2026-09-23, step 2 of ARCHITECTURE-V2's "Next").
 * @sync @hub — a station talks to the hub over HTTP(S): the device token rides in the body and a header, never the URL, and a network failure loses nothing
 * ----------------------------------------------------------------------------
 * httpHub(base) answers like an in-process hub, with Promises: receive(bundle) and pull(token, cursor, epoch, limit).
 * The device token rides in the BODY, never the URL (a URL is logged by every proxy on the way). In production
 * a TLS proxy sits in front with HTTPS; hub/server.js itself listens on 127.0.0.1.
 *   attach(station, remote)   commit goes over the wire. Enrolment is an OPERATOR step (hub/server.js /v2/admin/enroll):
 *                             the station must already hold its access token (station.setAccess), as in the shop.
 *   sync.pullAsync / sync.homeAsync do the rest with the same rules as the in-process pull.
 * A network failure is a thrown/rejected call: the station logs it and keeps the facts owed. Nothing is lost.
 * ========================================================================== */
/* @sync @hub — a station's wire to the hub over fetch; the device key rides in a header as well as the body (E31) */
function httpHub(base, opts) {
  opts = opts || {};
  const root = String(base || '').replace(/\/+$/, '');
  const timeoutMs = Number(opts.timeoutMs) || 30000;
  const doFetch = opts.fetch || (typeof fetch === 'function' ? fetch : null);
  if (!doFetch) throw new Error('httpHub needs fetch (Node 18+ or a browser)');
  /* E68 (batch `sync` 9/25): a pull may take longer than a commit, and asks for as many facts as the signal carries (pace) */
  const pullTimeoutMs = Number(opts.pullTimeoutMs) || timeoutMs, adaptive = opts.adaptive !== false;   /* the station page asks for 45 s (station/app.js) */
  const pace = { limit: Number(opts.pullLimit) || (adaptive ? 250 : 0), min: 25, max: 1000 };
  /* @sync @hub — one call to the hub; the device key rides in the x-custompos-token header too, so the hub's front door knows the
     sender before it reads a byte of the body (E31, 9/25); waitMs: a pull's own longer wait (E68) — merge 9/25 */
  function call(method, path, body, key, waitMs) {
    const tms = waitMs || timeoutMs;
    const ac = new AbortController(); const t = setTimeout(function () { ac.abort(); }, tms);
    const init = { method: method, headers: { 'content-type': 'application/json', accept: 'application/json' }, signal: ac.signal };
    if (typeof key === 'string' && key) init.headers['x-custompos-token'] = key;
    if (body !== undefined) init.body = JSON.stringify(body);
    return Promise.resolve().then(function () { return doFetch(root + path, init); })
      .then(function (r) { return r.text().then(function (txt) {
        let j = null; try { j = JSON.parse(txt); } catch (e) {}
        if (!j || typeof j !== 'object' || Array.isArray(j)) throw new Error('the hub answered HTTP ' + r.status + ' with no hub answer');
        if (typeof opts.onAnswer === 'function') { try { opts.onAnswer(j, path); } catch (e) {} }   /* opts.onAnswer: the page reads the build and the owner's reload request off every answer (E70 / S26) */
        return j; }); })
      .then(function (j) { clearTimeout(t); return j; }, function (err) { clearTimeout(t); throw (err && err.name === 'AbortError') ? new Error('the hub did not answer in ' + tms + ' ms') : err; });
  }
  /* @sync @hub — E68: the weak-signal pace. A pull that timed out asks for half as many facts next time (never under 25); a FULL page
     that came back in under a quarter of the wait asks for twice as many (never over the hub's 1000). Each answer is applied and
     its cursor kept before the next is asked for, so a phone in a weak area always moves forward. */
  function paced(lim, took, j, err) {
    if (!adaptive || !lim) return;
    if (err) { if (/did not answer/.test(String(err.message))) pace.limit = Math.max(pace.min, Math.floor(lim / 2)); return; }
    if (j && Array.isArray(j.events) && j.events.length >= lim && took < pullTimeoutMs / 4) pace.limit = Math.min(pace.max, lim * 2);
  }
  return {
    base: root,
    receive: function (bundle) { return call('POST', '/v2/receive', bundle, bundle && bundle.token); },
    pull: function (token, cursor, epoch, limit, at) { const lim = limit || pace.limit || undefined, body = { token: token, cursor: cursor, epoch: epoch, limit: lim, at: at }; if (typeof opts.info === 'function') { try { body.info = opts.info(); } catch (e) {} }   /* opts.info: what the page says of itself on each pull (its clock — E35); at: the fact held at the cursor (E6) */
      const t0 = Date.now(); return call('POST', '/v2/pull', body, token, pullTimeoutMs).then(function (j) { if (!limit) paced(lim, Date.now() - t0, j, null); return j; }, function (err) { if (!limit) paced(lim, Date.now() - t0, null, err); throw err; }); },
    get pullLimit() { return pace.limit; },
    health: function () { return call('GET', '/v2/health'); }
  };
}
/* @sync @hub @station — a station's commits go over the wire; enrolment stays the operator's step, so the station must already hold its access token */
function attach(station, remote) { station.setTransport(function (bundle) { return remote.receive(bundle); }); return station; }

module.exports = { httpHub: httpHub, attach: attach };

});
__def("store/browser.js", {}, function (module, exports, require) {
'use strict';
/* ============================================================================
 * THE BROWSER STORE — a tablet's journal in IndexedDB, behind the station's SYNCHRONOUS persist interface
 * @storage @sync @station — a tablet's journal in IndexedDB behind the station's synchronous store: one ordered write queue, a tab lease that fails closed, nothing written out of order
 * ----------------------------------------------------------------------------
 * (2026-09-23, step 2 of the wire: "the station log on disk — browser: IndexedDB with the same rows".)
 * The station asks its store for load / append (the journal), loadAccess / saveAccess, loadEffects / saveEffects,
 * and lease / release — all synchronous. IndexedDB is asynchronous. So:
 *   · openBrowserStore() reads everything ONCE, before the station is made, into an in-memory mirror; the station's
 *     synchronous calls are answered from the mirror.
 *   · Every write joins ONE queue, written to IndexedDB in order, in batched transactions. A refused write (a full
 *     disk, a quota) is retried in order with backoff, and while the store is behind, append/save THROW — so the
 *     log keeps the next rows in its own pending queue (never re-appended), the station's selfCheck says
 *     persistDirty, and nothing is ever written out of order. A row accepted before the failure is written first.
 *   · The tab lease lives in localStorage (synchronous, shared by every tab of the origin) with a GENERATION that
 *     rises whenever a different tab takes it. A tab that re-takes its lease after another tab held it knows its
 *     mirror may be stale: load() refuses, the station's reclaim fails closed, and the tab says "reload this page".
 *     It never writes over the other tab's work.
 *   · A write that was queued but not yet on disk when the page died is the same case as any lost write: the hub
 *     holds what was committed, and the next pull takes it back (texts held for an operator, never fired blind).
 *   · (batch `perf`, 9/25) The writing tab's station takes the journal's rows as IndexedDB gave them and the mirror is let
 *     go, so history is held once, not twice (E84). The cursor mark is one row in meta, overwritten in the same ordered
 *     queue, not a journal row per pull (E87). A lease this tab takes back with nobody else having held it says so
 *     (same), and the station goes on without re-reading (E71).
 * ========================================================================== */
/* @storage — a deep copy through JSON, so nothing the station holds shares an object with the store; undefined stays undefined */
function clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }

/* @storage @station — opens this tablet's IndexedDB and reads it all once, before the station is made; with no IndexedDB, no station id, or a store that cannot be opened or read, it refuses and replaces nothing */
function openBrowserStore(stationId, opts) {
  opts = opts || {};
  const idb = opts.indexedDB || (typeof indexedDB !== 'undefined' ? indexedDB : null);
  const ls = opts.localStorage !== undefined ? opts.localStorage : (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!idb) return Promise.reject(new Error('this browser has no IndexedDB, so this tablet cannot keep its log here'));
  if (typeof stationId !== 'string' || !stationId) return Promise.reject(new Error('openBrowserStore: a station id is required'));
  const name = (opts.prefix || 'custompos-') + stationId;

  return new Promise(function (ok, no) {
    const rq = idb.open(name, 1);
    rq.onupgradeneeded = function () { const d = rq.result;
      if (!d.objectStoreNames.contains('journal')) d.createObjectStore('journal', { autoIncrement: true });
      if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta'); };
    rq.onsuccess = function () { ok(rq.result); };
    rq.onerror = function () { no(new Error('this tablet\'s store could not be opened (' + ((rq.error && rq.error.message) || 'unknown') + ') — nothing was replaced')); };
    rq.onblocked = function () { no(new Error('this tablet\'s store is held by an older copy of the page — close other tabs and reload')); };
  }).then(function (db) {
    const read = function (store, how) { return new Promise(function (ok, no) {
      let tx; try { tx = db.transaction([store], 'readonly'); } catch (e) { no(e); return; }
      const r = how(tx.objectStore(store)); r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error || new Error('read failed')); }; }); };
    return Promise.all([read('journal', function (s) { return s.getAll(); }), read('meta', function (s) { return s.get('access'); }), read('meta', function (s) { return s.get('effects'); }), read('meta', function (s) { return s.get('mark'); })])
      .then(function (got) { return makeStore(db, got[0] || [], got[1] == null ? null : got[1], got[2] == null ? [] : got[2], got[3] == null ? null : got[3]); },
            function (e) { try { db.close(); } catch (_) {} throw new Error('this tablet\'s store could not be read (' + ((e && e.message) || e) + ') — nothing was replaced'); });
  });

  /* @storage @sync — the synchronous store over what was read: every write joins one ordered, batched queue retried with backoff; a write is refused while the store is behind or closed, and a tab whose lease another tab took is told to reload */
  function makeStore(db, rows, access, effects, mark) {
    const mirror = rows.slice(), meta = { access: access, effects: effects, mark: mark };
    let handedOut = false, appended = false, rowCount = mirror.length;   /* the mirror is let go once the writing tab's station has it (audit E84) */
    const queue = [], waiters = [];
    let flushing = false, lastError = null, writes = 0, timer = null, backoff = 0, closed = false, stale = false, heldGen = null, inflight = 0;
    const leaseKey = 'custompos-lease:' + stationId;

    function settle() { if (queue.length || flushing) return; while (waiters.length) waiters.shift()(); }
    function schedule(ms) { if (timer || closed) return; timer = setTimeout(function () { timer = null; flush(); }, ms || 0); }
    function flush() {
      if (closed || flushing) return;
      if (!queue.length) { settle(); return; }
      flushing = true; const batch = queue.slice(0, 500); let done = false; inflight = batch.length;
      const failed = function (e) { if (done) return; done = true; flushing = false; inflight = 0; lastError = String((e && (e.name ? e.name + ': ' : '') + (e.message || '')) || e || 'the write was refused');
        backoff = Math.min(backoff ? backoff * 2 : 250, 5000); schedule(backoff); };
      let tx;
      try {
        tx = db.transaction(['journal', 'meta'], 'readwrite');
        const j = tx.objectStore('journal'), m = tx.objectStore('meta');
        batch.forEach(function (op) { if (op.row !== undefined) j.add(op.row); else m.put(op.value, op.key); });
      } catch (e) { failed(e); return; }
      tx.oncomplete = function () { if (done) return; done = true; flushing = false; inflight = 0; queue.splice(0, batch.length); writes += batch.length; lastError = null; backoff = 0;
        if (queue.length) schedule(0); else settle(); };
      tx.onerror = function () { failed(tx.error); };
      tx.onabort = function () { failed(tx.error); };
    }
    /* @storage @sync — the cursor mark is ONE row in meta, overwritten, in the same ordered queue as the facts (so it still lands only
       after the facts it covers): a pull that moves the cursor no longer adds a journal row forever (audit E87, batch `perf`) */
    function markRow(m) { const c = clone(m); accept({ key: 'mark', value: c }); meta.mark = c; }
    /* @storage @station — E88 (batch `sync` 9/25): the page is going away. Every row still queued (past the batch already being
       written) goes to IndexedDB in one last transaction, started BEFORE db.close() — IndexedDB finishes a transaction already
       begun, so a tap a few milliseconds before the page hid is kept. A disk that refuses it refuses it: the station has said so. */
    function lastFlush() {
      const rest = queue.slice(flushing ? inflight : 0); if (!rest.length) return 0;
      try {
        const tx = db.transaction(['journal', 'meta'], 'readwrite'), j = tx.objectStore('journal'), m = tx.objectStore('meta');
        rest.forEach(function (op) { if (op.row !== undefined) j.add(op.row); else m.put(op.value, op.key); });
        tx.oncomplete = function () { writes += rest.length; };
      } catch (e) { return 0; }
      return rest.length;
    }
    function accept(op) {
      if (closed) throw new Error('this tablet\'s store is closed');
      if (lastError) throw new Error('this tablet\'s store is behind (' + lastError + ') — the row waits, in order');
      queue.push(op); schedule(0);
    }

    const persist = {
      /* @storage — the journal, read into the page. The WRITING tab's station takes the rows IndexedDB just handed this page, as they
         are (nothing else holds them), and the store lets them go: one copy of history in memory, not three — the rows, a mirror
         of them and a clone (audit E84/E59, batch `perf`). A read-only tab keeps its mirror for the day it takes the station over. */
      load: function () {
        if (stale) throw new Error('another tab wrote to this tablet while this one slept — reload this page');
        if (handedOut) throw new Error('the journal of this tablet was already read into the page — reload this page to read it again');
        const writer = heldGen != null, out = (writer && !appended) ? mirror.splice(0, mirror.length) : clone(mirror);
        if (meta.mark) out.push({ mark: clone(meta.mark) });   /* the newest cursor mark (kept in meta, one row) reads last, so it is the last word */
        if (writer) { handedOut = true; mirror.length = 0; }
        return out;
      },
      append: function (row) { if (row && row.mark !== undefined && Object.keys(row).length === 1) { markRow(row.mark); return; } const c = clone(row); accept({ row: c }); rowCount++; appended = true; if (!handedOut) mirror.push(c); },
      loadAccess: function () { return clone(meta.access); },
      saveAccess: function (a) { const c = clone(a == null ? null : a); accept({ key: 'access', value: c }); meta.access = c; },
      loadEffects: function () { return clone(meta.effects); },
      saveEffects: function (list) { const c = clone(list || []); accept({ key: 'effects', value: c }); meta.effects = c; },
      /* the whole picture, for the screen and for tests */
      health: function () { return { pending: queue.length + (flushing ? 0 : 0), lastError: lastError, writes: writes, stale: stale, rows: rowCount, mirror: mirror.length }; },
      whenWritten: function () { return new Promise(function (r) { if (!queue.length && !flushing) r(); else { waiters.push(r); schedule(0); } }); },
      close: function () { if (!closed) lastFlush(); closed = true; if (timer) { clearTimeout(timer); timer = null; } try { db.close(); } catch (e) {} }   /* E88: the queue first, then the close */
    };
    if (ls) {
      const readLease = function () { try { const v = JSON.parse(ls.getItem(leaseKey) || 'null'); return (v && typeof v === 'object') ? v : null; } catch (e) { return null; } };
      persist.lease = function (nonce, ms) {
        const now = Date.now(), cur = readLease();
        if (cur && cur.nonce && cur.nonce !== nonce && Number(cur.until) > now) return { ok: false, holder: String(cur.nonce).slice(0, 8), until: cur.until };
        const gen = cur ? (cur.nonce === nonce ? (Number(cur.gen) || 1) : (Number(cur.gen) || 0) + 1) : 1, same = !!(cur && cur.nonce === nonce && heldGen != null && gen === heldGen);   /* same: nobody else held it since I last did (audit E71) */
        ls.setItem(leaseKey, JSON.stringify({ nonce: nonce, until: now + ms, gen: gen }));
        const back = readLease();
        if (!back || back.nonce !== nonce) return { ok: false, holder: back && String(back.nonce).slice(0, 8) };   // another tab wrote in the same instant
        if (heldGen != null && gen !== heldGen) stale = true;       // someone else held it since my mirror was current
        heldGen = gen; return { ok: true, ttlMs: ms, same: same };
      };
      persist.release = function (nonce) {
        const cur = readLease(); if (cur && cur.nonce === nonce) ls.setItem(leaseKey, JSON.stringify({ nonce: '', until: 0, gen: Number(cur.gen) || 1 }));
      };
    }
    return persist;
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = { openBrowserStore: openBrowserStore };
else if (typeof window !== 'undefined') window.openBrowserStore = openBrowserStore;   // a plain <script> in the browser

});
__def("aggregates/timeclock.js", {"../core/registry":"core/registry.js","../core/hlc":"core/hlc.js","../core/incfold":"core/incfold.js"}, function (module, exports, require) {
'use strict';
/* ============================================================================
 * TIMECLOCK — the first aggregate. "Log it all and punch it all in, in order."
 * @timeclock @payroll @fact — every punch is a fact every station applies in the one order; a human punch outranks the autoclose guess, and what a person must see is shown, never guessed away
 * ----------------------------------------------------------------------------
 * No winner, no loser: every punch is a fact; every station applies every fact
 * in the one order; the shift you see is the honest result of ALL of them.
 * Kind decides authority, never survival: a human punch outranks the system's
 * autoclose guess regardless of order, and the guess stays on the record.
 *
 * A CLOSE NAMES ITS SHIFT (round 1). Resolution: by the in it names — whether
 * that in opened the shift or joined it as an extra tap (round 3: a double
 * clock-in across two devices used to orphan the real punch-out) → the
 * employee's OPEN shift → for a HUMAN punch, one guarded fallback → else an
 * ORPHAN, visible, attached on a later pass. Never guessed onto a shift a human
 * already closed.
 *
 * A CLOSE CANNOT PRECEDE THE IN IT CLOSES (round 2): every unnamed attachment
 * requires at >= shift.in. A close naming another employee's shift is an orphan.
 *
 * A SECOND IN IS AN EXTRA TAP BY EVIDENCE, NOT BY POSITION (round 4): before a
 * clock-in that arrives while a shift is open is demoted to an extra tap, every
 * close that fits the OPEN shift and happened before the new in — an orphan seen
 * earlier, or a close still AHEAD in the order (a day-ahead tablet, a rebooted
 * clock) — is applied first. Only if the shift is still open afterwards is the
 * new in a tap. A skewed clock can no longer swallow a whole day.
 *
 * TIES BETWEEN EQUAL-RANK CLOSES ARE BROKEN IN THE ONE ORDER (round 4): the
 * later stamp is the current value, never the push order of a repair pass.
 *
 * A TAP WINDOW (round 5): an in that happened within ten minutes BEFORE the open shift
 * began is a second tap on it (devices disagree by seconds), never an earlier shift;
 * the guarded punch fallback finds the latest AUTOCLOSED shift the punch fits by
 * evidence, never the last shift in the array.
 *
 * WHAT A PERSON MUST SEE (round 4): an orphaned human punch that stays an orphan
 * (kind 'orphan', once the day has moved on), two shifts of one person that
 * OVERLAP (invalid), a shift longer than 16 hours or a second clock-in 12+
 * hours after the first (kind 'suspect'), and an edit that leaves out-before-in
 * (invalid). detectConflicts() hands them all to the hub, which alerts once.
 *
 * DISPUTES ARE BETWEEN HUMANS AT THE CLOCK: two real punches with different
 * times. A manager's edit is authority, not a dispute — it resolves one.
 * ========================================================================== */
const registry = require('../core/registry');
const hlc = require('../core/hlc');
const incfold = require('../core/incfold');

const AGG = 'timeclock';
const HOUR = 3600000;
const LONG_SHIFT_MS = 16 * HOUR, LATE_TAP_MS = 12 * HOUR, ORPHAN_GRACE_MS = 6 * HOUR, TAP_WINDOW_MS = 10 * 60000;   // an in within ten minutes BEFORE the open shift began is a second tap on it (device skew), never an earlier shift
const vEmp = function (p) { return (p && typeof p.empId === 'string' && p.empId && p.empId !== '__proto__') ? null : 'empId must be a non-empty string'; };
const realTime = function (x) { return Number.isFinite(x) && x > 0 && x < 1e14; };
const vAt = function (p) { return realTime(p && p.at) ? null : 'at must be a real time'; };
const vShift = function (p) { return (p.shiftId == null || (typeof p.shiftId === 'string' && p.shiftId)) ? null : 'shiftId must be a string'; };
registry.registerType('clock.in',        { aggregate: AGG, tier: 'immediate', doc: 'A person starts a shift. payload {empId, at}. key = empId.',
  validate: function (p) { return vEmp(p) || vAt(p); } });
registry.registerType('clock.out',       { aggregate: AGG, tier: 'immediate', doc: 'A REAL punch out. payload {empId, at, shiftId?}. A human fact: outranks an autoclose regardless of order.',
  validate: function (p) { return vEmp(p) || vAt(p) || vShift(p); } });
registry.registerType('clock.autoclose', { aggregate: AGG, tier: 'immediate', doc: 'The system closed a shift it believed forgotten. payload {empId, at, reason?, shiftId?}. A guess: stays on record, never outranks a punch.',
  validate: function (p) { return vEmp(p) || vAt(p) || vShift(p); } });
registry.registerType('clock.edit',      { aggregate: AGG, tier: 'immediate', doc: 'A manager corrected a shift. payload {empId, shiftId, in?, out?}. Authority: resolves, never disputes. Must name its shift. Times are real times.',
  validate: function (p) { return vEmp(p) || ((typeof p.shiftId === 'string' && p.shiftId) ? null : 'an edit must name its shift') || ((p.in == null || realTime(p.in)) ? null : 'in must be a real time') || ((p.out == null || realTime(p.out)) ? null : 'out must be a real time'); } });

/* plan C4 (v1 delClock / addClock): a shift VOIDED stays on the record, marked, and never pays; a shift a manager ADDS
   for time the clock missed is its own closed shift. Both are payroll edits (a fresh PIN) and owe the employee a
   sign-off (the punches aggregate). */
registry.registerType('clock.void',      { aggregate: AGG, tier: 'immediate', doc: 'A manager voided a shift: it stays on the record, marked, and never pays. payload {empId, shiftId, reason?}.',
  validate: function (p) { return vEmp(p) || ((typeof p.shiftId === 'string' && p.shiftId) ? null : 'a void must name its shift'); } });
registry.registerType('clock.manual',    { aggregate: AGG, tier: 'immediate', doc: 'A manager added a shift the clock missed. payload {empId, in, out}. A closed shift of its own.',
  validate: function (p) { return vEmp(p) || ((realTime(p.in) && realTime(p.out) && p.out > p.in) ? null : 'in and out are real times, out after in'); } });

const RANK = { autoclose: 1, punch: 2, edit: 3 };
const CLOCK_TYPES = ['clock.in', 'clock.out', 'clock.autoclose', 'clock.edit', 'clock.void', 'clock.manual'], CLOCK_TYPE_SET = new Set(CLOCK_TYPES);

/* ----------------------------------------------------------------------------
 * 9/26 (core/incfold.js): the fold as init / step / view, kept up to date one fact at a time — fold() below is exactly these.
 * Everything the fold decides is ONE EMPLOYEE's business (a close naming another person's shift is an orphan), so the state
 * is kept per employee: their facts in the one order, their shifts and the working state the punches read, and their share
 * of the answer. Two decisions of the old loop read AHEAD in the order — a second in is an extra tap only if no close still
 * ahead fits the open shift before it (round 4), and an in whose stamp ran ahead rewinds the start unless some close NAMES it
 * (round 6). A fact stepped at the end has nothing ahead; so each such decision is written down (the demotions, the rewound
 * ins), and a later close that would have changed one replays that one employee from their own first fact — exactly what the
 * whole fold would have done. The old passes after the loop (voids, orphans tried again, overlaps, long shifts, late taps) are
 * each one employee's too: worked out after every fact for the shifts that changed and their neighbours by start, on copies
 * wherever the answer differs from the working shift, so the answer is ready and view() only lays it out. An employee's facts
 * are kept as plain columns (never the fact objects), so a checkpoint's copy of them is cheap.
 * ========================================================================== */
/* @timeclock @fold — is this fact a close: a punch out, the system's autoclose, a manager's edit */
function isClose(e) { return e.type === 'clock.edit' || e.type === 'clock.out' || e.type === 'clock.autoclose'; }
/* @timeclock @fold — when a close says its shift ended: an edit's out, anything else's at */
function closeTime(e) { const p = e.payload || {}; return e.type === 'clock.edit' ? p.out : p.at; }
/* @timeclock @fold — a shift's current close: the highest rank; among equals, the LATER stamp in the one order (never push order) */
function effective(s) { let best = null; s.closes.forEach(function (c) { if (!best || c.rank > best.rank || (c.rank === best.rank && hlc.compare(c.hlc, best.hlc) > 0)) best = c; }); return best; }
/* @timeclock @fold — two shifts by when they began (a stable sort keeps the order they were made among equals) */
function byStart(x, y) { return x.in - y.in; }
/* @timeclock @fold — two places in an employee's order by start: when the shift began, then the fact that made it */
function byKey(a, b) { return (a[0] - b[0]) || (a[1] - b[1]); }
/* @timeclock @fold — where a place sits (or would sit) in an employee's order by start (binary search) */
function keyAt(list, en) { let lo = 0, hi = list.length; while (lo < hi) { const m = (lo + hi) >> 1; if (byKey(list[m], en) < 0) lo = m + 1; else hi = m; } return lo; }
/* @timeclock @fold — where the shift made by fact number q sits in the shop's list (binary search: the list is in the order made) */
function placeOf(s, q) { const l = s.seqs; let lo = 0, hi = l.length; while (lo < hi) { const m = (lo + hi) >> 1; if (l[m] < q) lo = m + 1; else hi = m; } return lo; }
/* @timeclock @fold — which of two moments an open shift changed hands came later: the loop (by fact), the voids, the orphan passes (by pass, then fact) */
function byWhen(a, b) { return (a[0] - b[0]) || (a[1] - b[1]) || (a[2] - b[2]); }
/* @timeclock @fold — does a shift (open: never ended) run past the moment the next one began? */
function runsPast(prev, nextIn) { return (prev.out == null ? Infinity : prev.out) > nextIn; }
/* @timeclock @fold — a shift (by the fact that made it) in or out of one of the answer's lists: disputed, invalid, suspect */
function flag(set, q, on) { if (on) set.add(q); else set.delete(q); }

/* @timeclock @fold — one employee's share of the fold: their facts in the one order as plain columns (kept so they alone can be
   replayed), their shifts and what the punches read (the open shift and since which fact, each in's shift, the closes fitting
   nothing yet, the voids, the demotions and rewound starts a later close could overturn, the shifts the system closed), and their
   share of the answer (the order by start, the voids by shift, the copies the orphan passes made, the orphans still left) */
function empState(emp) {
  return { emp: emp, fx: { q: [], id: [], ty: [], at: [], sid: [], pin: [], pout: [], rs: [], st: [], ac: [], ht: [], hc: [], hi: [] }, closeAt: [],
    shifts: [], openBy: [], open: null, openAt: 0, byIn: new Map(), seqOf: new Map(), orphans: [], voids: [], ahead: [], inflated: [], ac: new Set(),
    order: [], okey: new Map(), voidOf: new Map(), ovIds: [], left: [] };
}
/* @timeclock @fold @fact — a fact kept in its employee's columns: what the fold reads of it and nothing else (its stamp as three numbers when it is the usual {t, c, id}); returns its place */
function keepFact(X, e, q) {
  const f = X.fx, p = e.payload || {}, h = e.hlc, plain = !!h && typeof h === 'object' && Object.keys(h).join() === 't,c,id';
  f.q.push(q); f.id.push(e.id); f.ty.push(CLOCK_TYPES.indexOf(e.type)); f.at.push(p.at); f.sid.push(p.shiftId); f.pin.push(p.in); f.pout.push(p.out); f.rs.push(p.reason);
  f.st.push(e.station); f.ac.push(e.actor); f.ht.push(plain ? h.t : null); f.hc.push(plain ? h.c : null); f.hi.push(plain ? h.id : h);
  return f.id.length - 1;
}
/* @timeclock @fold @fact — a kept fact as the fold's rules read it (for a replay and the closes waiting on a shift): id, type, payload, stamp, station, actor */
function factOf(X, k) {
  const f = X.fx;
  return { id: f.id[k], type: CLOCK_TYPES[f.ty[k]], key: X.emp, payload: { empId: X.emp, at: f.at[k], shiftId: f.sid[k], in: f.pin[k], out: f.pout[k], reason: f.rs[k] },
    hlc: f.ht[k] === null ? f.hi[k] : { t: f.ht[k], c: f.hc[k], id: f.hi[k] }, station: f.st[k], actor: f.ac[k] };
}
/* @timeclock @fold — an employee's shifts that are open now, in the order they were made (a shift never reopens, so the list is pruned as it is read): a clock-out costs that person's open shifts, never every shift ever (audit E58, batch `perf`) */
function openOf(X) { const l = X.openBy; let w = 0; for (let r = 0; r < l.length; r++) if (l[r].status === 'open') l[w++] = l[r]; l.length = w; return l; }
/* @timeclock @fold — has a void read so far named this shift? (a shift is never un-voided) */
function voidedSoFar(X, sh) { for (let i = 0; i < X.voids.length; i++) if (X.byIn.get(X.fx.sid[X.voids[i]]) === sh) return true; return false; }
/* @timeclock @fold — a new shift, filed under its employee with the fact that made it, and (outside a replay) at the end of the shop's list */
function fileShift(s, X, sh, cx) {
  X.shifts.push(sh); if (sh.status === 'open') X.openBy.push(sh); X.byIn.set(sh.id, sh); X.seqOf.set(sh.id, cx.seq); cx.touched.add(sh.id);
  if (!cx.replay) { s.all.push(sh); s.seqs.push(cx.seq); }
}
/* @timeclock @fold — a shift after a close: its current close decides out and status; the open shift closed hands over to the latest still open; disputed and out-before-in marked */
function settle(X, sh, cx) {
  const eff = effective(sh);
  if (eff) { sh.out = eff.at; sh.closedBy = eff.kind; sh.status = 'closed'; if (X.open === sh) { X.open = null; const rest = openOf(X).filter(function (x) { return x.status === 'open' && !voidedSoFar(X, x); }); if (rest.length) { rest.sort(byStart); X.open = rest[rest.length - 1]; X.openAt = cx.seq; } } }   /* §1089 (review wf_e5db6b0c-42d): a voided shift with no clock-out stays 'open' forever — it is never handed the open shift back, so a later clock-in is never filed on it as a tap */
  if (eff && eff.rank === RANK.autoclose) X.ac.add(sh); else X.ac.delete(sh);
  const punches = sh.closes.filter(function (c) { return c.rank === RANK.punch; });
  const edited = sh.closes.some(function (c) { return c.rank === RANK.edit; });
  sh.disputed = !edited && new Set(punches.map(function (c) { return c.at; })).size > 1;
  sh.invalid = (sh.out != null && sh.out < sh.in) ? 'out before in' : null;
  cx.touched.add(sh.id);
}
/* @timeclock @fold — the shifts the system closed that a punch at `at` fits (in <= at < the guess), in the order they were made: read from the employee's autoclosed shifts, never every shift (ov: the orphan passes' copies stand in for their shifts) */
function guessedFits(X, at, ov) {
  const ids = []; X.ac.forEach(function (r) { ids.push(r.id); });
  if (ov) ov.forEach(function (c, id) { if (!X.ac.has(X.byIn.get(id))) ids.push(id); });
  const out = [];
  ids.forEach(function (id) { const sh = (ov && ov.get(id)) || X.byIn.get(id); if (sh.status !== 'closed' || at < sh.in) return; const eff = effective(sh); if (eff && eff.rank === RANK.autoclose && at < eff.at) out.push(sh); });
  return out.sort(function (a, b) { return X.seqOf.get(a.id) - X.seqOf.get(b.id); });
}
/* @timeclock @fold — which shift a close belongs to: the in it names (the opener OR an extra tap), else the latest open shift that began before it (a close cannot precede the in it closes), else for a HUMAN punch the latest shift the system closed that it fits — by evidence, never by array position */
function target(X, p, rank, at) {
  if (p.shiftId) return X.byIn.get(p.shiftId) || null;
  if (!Number.isFinite(at)) return null;
  const cands = openOf(X).filter(function (s) { return s.status === 'open' && at >= s.in; });
  if (cands.length) { cands.sort(byStart); return cands[cands.length - 1]; }
  if (rank >= RANK.punch) { const fits = guessedFits(X, at, null); if (fits.length) { fits.sort(byStart); return fits[fits.length - 1]; } }
  return null;
}
/* @timeclock @fold — a close put on its shift (an edit on the shift it names, a punch or an autoclose on its target); false when it fits no shift yet */
function applyClose(X, e, cx) {
  const p = e.payload || {};
  if (e.type === 'clock.edit') {
    const sh = p.shiftId ? X.byIn.get(p.shiftId) : null;
    if (!sh) return false;
    sh.edits.push({ id: e.id, in: p.in, out: p.out, station: e.station, actor: e.actor });
    if (p.in != null) sh.in = p.in;
    if (p.out != null) sh.closes.push({ id: e.id, kind: 'edit', rank: RANK.edit, at: p.out, station: e.station, hlc: e.hlc });
    settle(X, sh, cx); if (cx.applied) cx.applied.add(e.id); return true;
  }
  const kind = (e.type === 'clock.out' ? 'punch' : 'autoclose');
  const sh = target(X, p, RANK[kind], p.at);
  if (!sh) return false;
  sh.closes.push({ id: e.id, kind: kind, rank: RANK[kind], at: p.at, station: e.station, hlc: e.hlc, reason: p.reason || null });
  settle(X, sh, cx); if (cx.applied) cx.applied.add(e.id); return true;
}
/* @timeclock @fold — does this close fit the employee's OPEN shift, and did it happen no later than `before`? */
function fitsOpen(X, e, before) {
  const p = e.payload || {}; if (!X.open) return false;
  const at = closeTime(e); if (!Number.isFinite(at) || at > before) return false;
  if (p.shiftId) return X.byIn.get(p.shiftId) === X.open;
  return e.type !== 'clock.edit' && at >= X.open.in;
}
/* @timeclock @fold — before a second in is demoted to an extra tap, the open shift gets every close already seen that fits it (an orphan)... */
function attachOrphansTo(X, before, cx) {
  if (!X.orphans.length || !X.open) return;
  const keep = [];
  X.orphans.forEach(function (k) { const e = factOf(X, k); if (X.open && fitsOpen(X, e, before) && applyClose(X, e, cx)) return; keep.push(k); });
  X.orphans = keep;
}
/* @timeclock @fold — ...and every close still AHEAD in the order that fits it (a tablet a day ahead, a counter whose clock reset): applied now, skipped later. Only a replay has closes ahead; a fact stepped at the end has none */
function closeAhead(X, before, from, cx) {
  const l = X.closeAt; let lo = 0, hi = l.length; while (lo < hi) { const m = (lo + hi) >> 1; if (l[m] < from) lo = m + 1; else hi = m; }
  for (let i = lo; i < l.length; i++) { if (!X.open) break; if (cx.applied && cx.applied.has(X.fx.id[l[i]])) continue; const e = factOf(X, l[i]); if (!isClose(e)) continue; if (fitsOpen(X, e, before)) applyClose(X, e, cx); }
}
/* @timeclock @fold — one of the employee's facts (e, kept at k) through the fold's rules (the old loop's body): an in opens a shift or, only by evidence, is an extra tap (a demotion and a rewound start written down, for a later close that may overturn them); a manual shift is added whole; a void waits for the answer; a close finds its shift or waits as an orphan */
function processAt(s, X, k, e, cx) {
  cx.seq = X.fx.q[k];
  if (cx.applied && cx.applied.has(e.id)) return;
  const p = e.payload || {}, emp = X.emp;
  if (e.type === 'clock.in') {
    /* a shift a manager has voided is nobody's open shift, so a clock-in after the void starts a NEW shift — never an extra tap on the
       voided one (that left a person off the clock while the hub alarmed "a second clock-in 12+ hours after the first"). The open shift hands over as the voids
       do in answer(): to the latest one still open and not voided, else nobody */
    if (X.open && voidedSoFar(X, X.open)) { const rest = openOf(X).filter(function (x) { return !voidedSoFar(X, x); }); rest.sort(byStart); X.open = rest.length ? rest[rest.length - 1] : null; }
    const behind = !!(X.open && Number.isFinite(p.at) && p.at < X.open.in - TAP_WINDOW_MS);    /* its wall says it happened well BEFORE the open shift began */
    /* round 6: a stamp that ran AHEAD of its own wall by at least that gap is why it sorted after — a fleet-mate's fast clock (a
       DST-stuck tablet) inflated the recorder's clock. Had the stamp been honest this tap would have opened the shift, so it is a
       second tap that REWINDS the start, never an earlier shift — unless some out NAMES this in (then it is a shift of its own, however
       its stamp sorted); an honest stamp that far behind is an earlier shift arriving late */
    const inflated = behind && !s.named.has(e.id) && e.hlc && Number.isFinite(e.hlc.t) && (e.hlc.t - p.at) >= (X.open.in - p.at);
    if (inflated) { X.inflated.push(e.id); s.inflOwner.set(e.id, emp); }
    const earlier = behind && !inflated;
    if (X.open && !earlier) { attachOrphansTo(X, p.at, cx); closeAhead(X, p.at, k + 1, cx); if (X.open) X.ahead.push({ before: p.at, open: X.open, openIn: X.open.in }); }
    if (X.open && !earlier) { const o = X.open; o.extraIns.push({ id: e.id, at: p.at, station: e.station, rewound: inflated || undefined }); X.byIn.set(e.id, o); if (inflated) { o.inWas = o.in; o.in = p.at; } cx.touched.add(o.id); return; }
    const sh = { id: e.id, empId: emp, in: p.at, out: null, closedBy: null, status: 'open', closes: [], extraIns: [], edits: [], disputed: false, invalid: null, suspect: null };
    fileShift(s, X, sh, cx); if (!earlier) { X.open = sh; X.openAt = cx.seq; } return;
  }
  if (e.type === 'clock.manual') {                               /* a shift the clock missed, added whole */
    const sh = { id: e.id, empId: emp, in: p.in, out: p.out, closedBy: 'edit', status: 'closed', closes: [{ id: e.id, kind: 'edit', rank: RANK.edit, at: p.out, station: e.station, hlc: e.hlc }], extraIns: [], edits: [], disputed: false, invalid: null, suspect: null, manual: true };
    fileShift(s, X, sh, cx); return;
  }
  if (e.type === 'clock.void') { X.voids.push(k); return; }
  if (isClose(e) && !applyClose(X, e, cx)) X.orphans.push(k);
}
/* @timeclock @fold — would this close, had it been known then, have been applied AHEAD at an earlier in of this employee (it fits
   the shift that in was demoted onto and happened no later than it)? Then that in decided wrong. Read from the demotions written
   down, never the facts */
function reopens(X, e) {
  const p = e.payload || {}, at = closeTime(e);
  if (!Number.isFinite(at)) return false;
  for (let i = 0; i < X.ahead.length; i++) { const r = X.ahead[i];
    if (at > r.before) continue;
    if (p.shiftId) { if (X.byIn.get(p.shiftId) === r.open) return true; continue; }
    if (e.type !== 'clock.edit' && at >= r.openIn) return true;
  }
  return false;
}
/* @timeclock @fold — one employee folded again from their own first fact, because a later close overturned what an earlier in
   decided: their shifts rebuilt, put back in the shop's list where each was made, their answer worked out again. Costs that
   employee's history, and only when a demotion or a rewound start is overturned (a skewed clock, a manager's edit before a tap) */
function replayEmp(s, X) {
  X.seqOf.forEach(function (q) { s.disputed.delete(q); s.invalid.delete(q); s.suspect.delete(q); });
  X.left.forEach(function (k) { s.orph.delete(X.fx.q[k]); }); s.openOut.delete(X.emp);
  X.inflated.forEach(function (id) { s.inflOwner.delete(id); });
  const fresh = empState(X.emp); fresh.fx = X.fx; fresh.closeAt = X.closeAt; Object.assign(X, fresh);
  const cx = { seq: 0, applied: new Set(), touched: new Set(), replay: true };
  for (let k = 0; k < X.fx.id.length; k++) processAt(s, X, k, factOf(X, k), cx);
  /* the shop's list: everyone else's shifts as they stand, this employee's merged back in by the fact that made each */
  const mine = X.shifts, all = [], seqs = []; let j = 0;
  s.all.forEach(function (d, i) { if (d.empId === X.emp) return; const q = s.seqs[i]; while (j < mine.length && X.seqOf.get(mine[j].id) < q) { all.push(mine[j]); seqs.push(X.seqOf.get(mine[j++].id)); } all.push(d); seqs.push(q); });
  while (j < mine.length) { all.push(mine[j]); seqs.push(X.seqOf.get(mine[j++].id)); }
  s.all = all; s.seqs = seqs;
  answer(s, X, null, true);
}
/* @timeclock @fold — a copy of a working shift for the orphan passes (its closes and edits its own), one per shift per answer */
function ovOwn(ov, raw) { let c = ov.get(raw.id); if (!c) { c = Object.assign({}, raw); c.closes = raw.closes.slice(); c.edits = raw.edits.slice(); ov.set(raw.id, c); } return c; }
/* @timeclock @fold — the shift a close belongs to in the orphan passes, read through their copies (target's rules exactly) */
function ovTarget(X, ov, p, rank, at) {
  if (p.shiftId) { const r = X.byIn.get(p.shiftId); return r ? (ov.get(r.id) || r) : null; }
  if (!Number.isFinite(at)) return null;
  const cands = X.openBy.map(function (r) { return ov.get(r.id) || r; }).filter(function (sh) { return sh.status === 'open' && at >= sh.in; });
  if (cands.length) { cands.sort(byStart); return cands[cands.length - 1]; }
  if (rank >= RANK.punch) { const fits = guessedFits(X, at, ov); if (fits.length) { fits.sort(byStart); return fits[fits.length - 1]; } }
  return null;
}
/* @timeclock @fold — a copy settled as settle() settles a working shift; the open shift (o.open) hands over, and o.t says when */
function ovSettle(X, ov, sh, o, when) {
  const eff = effective(sh);
  if (eff) { sh.out = eff.at; sh.closedBy = eff.kind; sh.status = 'closed'; if (o.open === sh.id) { o.open = null; o.t = null; const rest = X.openBy.map(function (r) { return ov.get(r.id) || r; }).filter(function (x) { return x.status === 'open' && !X.voidOf.has(x.id); });   /* §1089: never back to a voided shift */ if (rest.length) { rest.sort(byStart); o.open = rest[rest.length - 1].id; o.t = when; } } }
  const punches = sh.closes.filter(function (c) { return c.rank === RANK.punch; });
  const edited = sh.closes.some(function (c) { return c.rank === RANK.edit; });
  sh.disputed = !edited && new Set(punches.map(function (c) { return c.at; })).size > 1;
  sh.invalid = (sh.out != null && sh.out < sh.in) ? 'out before in' : null;
}
/* @timeclock @fold — a close tried again in the orphan passes (an out that sorted before its in attaches now), on copies: an edit on the shift it names, a punch or an autoclose on its target */
function ovApply(X, ov, e, o, when) {
  const p = e.payload || {};
  if (e.type === 'clock.edit') {
    const r = p.shiftId ? X.byIn.get(p.shiftId) : null; if (!r) return false;
    const sh = ovOwn(ov, r);
    sh.edits.push({ id: e.id, in: p.in, out: p.out, station: e.station, actor: e.actor });
    if (p.in != null) sh.in = p.in;
    if (p.out != null) sh.closes.push({ id: e.id, kind: 'edit', rank: RANK.edit, at: p.out, station: e.station, hlc: e.hlc });
    ovSettle(X, ov, sh, o, when); return true;
  }
  const kind = (e.type === 'clock.out' ? 'punch' : 'autoclose');
  const tg = ovTarget(X, ov, p, RANK[kind], p.at); if (!tg) return false;
  const sh = ovOwn(ov, X.byIn.get(tg.id));
  sh.closes.push({ id: e.id, kind: kind, rank: RANK[kind], at: p.at, station: e.station, hlc: e.hlc, reason: p.reason || null });
  ovSettle(X, ov, sh, o, when); return true;
}
/* @timeclock @fold — the employee's share of the answer after a fact (the old passes after the loop, for one person): the voids
   applied (a voided open shift hands over to the latest one still open and not voided), the closes fitting nothing tried again
   on copies (up to three passes), then every shift that changed — and its neighbours in the order by start — worked out again:
   overlaps, long shifts and late taps marked, on a copy whenever the answer differs from the working shift. Costs what changed
   (`full`, after a replay: the employee's every shift) */
function answer(s, X, touched, full) {
  const f = X.fx, voidOf = new Map();                           /* the voids: the last one naming a shift is the one it keeps */
  X.voids.forEach(function (k) { const t = X.byIn.get(f.sid[k]); if (t) voidOf.set(t.id, k); });
  const redo = new Set(full ? X.seqOf.keys() : touched);
  if (!full) { voidOf.forEach(function (k, id) { if (X.voidOf.get(id) !== k) redo.add(id); }); X.voidOf.forEach(function (k, id) { if (!voidOf.has(id)) redo.add(id); }); }
  X.voidOf = voidOf;
  /* who is on the clock once the voids are applied: a voided open shift is nobody's open shift (v1 openClock skips it) */
  const o = { open: X.open ? X.open.id : null, t: X.open ? [0, 0, X.openAt] : null };
  if (X.open && voidOf.has(X.open.id)) {
    let cur = X.open; const gone = new Set();
    for (let i = 0; i < X.voids.length; i++) { const k = X.voids[i], T = X.byIn.get(f.sid[k]); if (!T) continue; gone.add(T);
      if (cur !== T) continue;
      const rest = X.openBy.filter(function (x) { return x.status === 'open' && !gone.has(x); });
      if (!rest.length) { cur = null; o.t = null; break; }
      rest.sort(byStart); cur = rest[rest.length - 1]; o.t = [1, 0, f.q[k]]; }
    o.open = cur ? cur.id : null;
  }
  /* the closes that fit nothing, tried again (an out that sorted before its in attaches now), on copies of the shifts they reach */
  const ov = new Map(); let left = X.orphans;
  if (X.orphans.length) {
    let rem = X.orphans.slice();
    for (let pass = 0; pass < 3 && rem.length; pass++) {
      const still = []; rem.forEach(function (k) { if (!ovApply(X, ov, factOf(X, k), o, [2, pass, f.q[k]])) still.push(k); });
      if (still.length === rem.length) { rem = still; break; } rem = still;
    }
    left = rem;
  }
  if (!full) X.ovIds.forEach(function (id) { redo.add(id); });
  ov.forEach(function (c, id) { redo.add(id); }); X.ovIds = Array.from(ov.keys());
  /* the order by start (a voided shift overlaps nothing): each shift that changed moved to its place; it and its neighbours, old and new, marked again */
  const base = function (id) { return ov.get(id) || X.byIn.get(id); }, marks = new Set(redo);
  if (full) {
    X.order = []; X.okey = new Map();
    X.seqOf.forEach(function (q, id) { if (voidOf.has(id)) return; const en = [base(id).in, q, id]; X.order.push(en); X.okey.set(id, en); });
    X.order.sort(byKey);
  } else {
    redo.forEach(function (id) {
      const was = X.okey.get(id), now = voidOf.has(id) ? null : base(id).in;
      if (was && now !== null && was[0] === now) return;
      if (was) { const j = keyAt(X.order, was); if (X.order[j - 1]) marks.add(X.order[j - 1][2]); if (X.order[j + 1]) marks.add(X.order[j + 1][2]); X.order.splice(j, 1); X.okey.delete(id); }
      if (now !== null) { const en = [now, X.seqOf.get(id), id]; X.order.splice(keyAt(X.order, en), 0, en); X.okey.set(id, en); }
    });
    redo.forEach(function (id) { const en = X.okey.get(id); if (!en) return; const j = keyAt(X.order, en); if (X.order[j - 1]) marks.add(X.order[j - 1][2]); if (X.order[j + 1]) marks.add(X.order[j + 1][2]); });
  }
  marks.forEach(function (id) {
    const raw = X.byIn.get(id), b = ov.get(id) || raw, vk = voidOf.get(id), q = X.seqOf.get(id);
    let invalid = b.invalid;
    if (vk === undefined) { const en = X.okey.get(id), j = keyAt(X.order, en), pv = X.order[j - 1], nx = X.order[j + 1];
      if (!invalid && pv && runsPast(base(pv[2]), en[0])) invalid = 'overlaps shift ' + pv[2];
      if (!invalid && nx && runsPast(b, nx[0])) invalid = 'overlaps shift ' + nx[2]; }
    let suspect = null;   /* 12/9: a voided shift pays nothing, so it is never "a person should review" — an alarm there only cries wolf */
    if (vk !== undefined) suspect = null;
    else if (b.out != null && b.out - b.in > LONG_SHIFT_MS) suspect = 'longer than 16 hours';
    else if (b.extraIns.some(function (t) { return Number.isFinite(t.at) && t.at - b.in > LATE_TAP_MS; })) suspect = 'a second clock-in 12+ hours after the first';
    let d = raw;
    if (vk !== undefined || b !== raw || invalid !== raw.invalid || suspect !== null) {
      d = b !== raw ? b : Object.assign({}, raw); d.invalid = invalid; d.suspect = suspect;
      if (vk !== undefined) { d.voided = true; d.voidedBy = f.ac[vk] || null; d.voidReason = f.rs[vk] || null; }
    }
    s.all[placeOf(s, q)] = d;
    flag(s.disputed, q, d.disputed); flag(s.invalid, q, d.invalid); flag(s.suspect, q, d.suspect);
  });
  if (o.open !== null) s.openOut.set(X.emp, { q: X.seqOf.get(o.open), t: o.t }); else s.openOut.delete(X.emp);
  X.left.forEach(function (k) { s.orph.delete(f.q[k]); });
  left.forEach(function (k) { const edit = CLOCK_TYPES[f.ty[k]] === 'clock.edit'; s.orph.set(f.q[k], { id: f.id[k], type: CLOCK_TYPES[f.ty[k]], empId: X.emp, at: edit ? f.pout[k] : f.at[k], shiftId: f.sid[k] || null, station: f.st[k] }); });
  X.left = left.slice();
}
const INC = {
  /* @timeclock @fold — the clock facts: every punch, autoclose, edit, void and manual shift (the old fold read them from whatever it was given) */
  accepts: function (e) { return !!e && CLOCK_TYPE_SET.has(e.type); },
  /* @timeclock @fold — no punch yet: nobody's facts, no shift, nobody on the clock */
  init: function () { return { n: 0, named: new Set(), inflOwner: new Map(), emps: new Map(), all: [], seqs: [], openOut: new Map(), disputed: new Set(), invalid: new Set(), suspect: new Set(), orph: new Map() }; },
  /* @timeclock @fold — one fact: kept under its employee; a close that names a rewound in, or overturns a demotion, replays that
     employee (rare, and only them); anything else goes through the fold's rules once and the employee's answer is brought up to date */
  step: function (s, e) {
    const p = e.payload || {}, emp = p.empId || e.key, seq = s.n++;
    let X = s.emps.get(emp); if (!X) { X = empState(emp); s.emps.set(emp, X); }
    const k = keepFact(X, e, seq); if (isClose(e)) X.closeAt.push(k);
    const again = [];
    if (isClose(e) && typeof p.shiftId === 'string' && !s.named.has(p.shiftId)) { s.named.add(p.shiftId); if (s.inflOwner.has(p.shiftId)) again.push(s.inflOwner.get(p.shiftId)); }   /* an in some out NAMES is a shift of its own, whatever its stamp did */
    if (isClose(e) && again.indexOf(emp) < 0 && reopens(X, e)) again.push(emp);
    again.forEach(function (w) { replayEmp(s, s.emps.get(w)); });
    if (again.indexOf(emp) >= 0) return;
    const cx = { seq: seq, applied: null, touched: new Set(), replay: false };
    processAt(s, X, k, e, cx); answer(s, X, cx.touched, false);
  },
  /* @timeclock @fold — the answer as fold() has always given it: every shift in the order made, who is open (in the order the old
     fold's map gained them), the disputes, invalid and suspect shifts, the orphans — laid out from what the steps keep ready */
  view: function (s) {
    const open = Object.create(null);
    Array.from(s.openOut.entries()).sort(function (a, b) { return byWhen(a[1].t, b[1].t); }).forEach(function (en) { open[en[0]] = s.all[placeOf(s, en[1].q)]; });
    const inOrder = function (qs) { return Array.from(qs).sort(function (a, b) { return a - b; }).map(function (q) { return s.all[placeOf(s, q)]; }); };
    const disputes = inOrder(s.disputed).map(function (sh) { return { shiftId: sh.id, empId: sh.empId, closes: sh.closes.filter(function (c) { return c.rank === RANK.punch; }), effective: { id: effective(sh).id, at: sh.out } }; });
    const invalid = inOrder(s.invalid).map(function (sh) { return { kind: 'invalid', shiftId: sh.id, empId: sh.empId, why: sh.invalid, in: sh.in, out: sh.out, closes: [] }; });
    const suspect = inOrder(s.suspect).map(function (sh) { return { kind: 'suspect', shiftId: sh.id, empId: sh.empId, why: sh.suspect, in: sh.in, out: sh.out, closes: [] }; });
    const orphans = Array.from(s.orph.keys()).sort(function (a, b) { return a - b; }).map(function (q) { return Object.assign({}, s.orph.get(q)); });
    return { shifts: s.all, open: open, disputes: disputes, invalid: invalid, suspect: suspect, orphans: orphans };
  }
};
/* @timeclock @fold — the shifts from every punch in the one order: a close finds the shift it names or the open one it fits, a second in is an extra tap only by evidence, a close that fits nothing stays an orphan; voids kept and never paid; overlaps, 16-hour shifts and late taps marked */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @timeclock — the id of the shift an employee has open now, or null when they are off the clock */
function openShiftId(projection, emp) { const s = projection && projection.open && projection.open[emp]; return s ? s.id : null; }
/* ----------------------------------------------------------------------------
 * §1058 LABOR BY STORE (the owner: "labor needs to be recorded by each store, which station they clock in at"; a clock-in on a phone
 * goes to the store the person mainly works in). Beside the fold, never inside it: fold() above is unchanged, and a
 * shift's store is read from the facts it already has. THE RULES, in order:
 *   3. a shift a payroll edit MOVED to a store (punch.store, the punches aggregate) stays there; a punch edit (clock.edit) never moves it;
 *   1. else the store its clock-in station STANDS in (pricebook.station.set — where it is, never its scope: a plant tablet may be scoped
 *      to every store and stands in one), as set for the moment the shift was clocked in;
 *   1b. §1060 (owner 11/25: "workstations have a home, phones are assigned a home, clock ins follow the home they are logged in"; the two
 *      setup boxes are gone, "Name decides"): else, when no home is saved for that station at that moment, the store its NAME names
 *      (storeByName: CounterRiverside → Riverside; a phone's name names none) — never the plant (only a saved home marks the plant). A home
 *      saved as "no store" (store null) is a saved answer — none here — so the name never overrules it: its shifts go on to rule 2;
 *   2. else (a phone, a station with no store, a shift added by hand, a v1 entry) the person's MAIN STORE (employee.set mainStore) then —
 *      §1060 fix round 3 (owner 11/28, for new hires: "Pick on their staff form"): an owner picks it on the person's own form (Admin →
 *      Payroll & Staff → Staff), set once when they are added; their holiday, vacation and payout hours go there too (mainOf, the one copy);
 *   else no store yet — said, never guessed: Reports names the person and points at their form (and, for a shift, Time entries → Fix).
 *   Nothing is worked out from a person's other shifts (fix rounds 1 and 2 tried it, a tally and then the first filed shift, and each
 *   guessed wrong somewhere), so an edit of one shift never moves another.
 * A setting with a "since" day rules from that day on (the shifts before it keep the store they had); one without rules every shift.
 * Fix round 1 (N2, N3): a station's name is read against the stores AS THEY STOOD when the shift was clocked in (the price book's storeNames:
 * a store renamed or added later never re-files an earlier shift), the longest store name found winning; a name saying "assembl" or "plant"
 * is the plant (plantByName), under the store its name names, else the store of the one saved plant home then.
 * A caller that hands shiftStore no store book gets §1058's answers exactly (no rule 1b). */
/* @timeclock @store — the first moment of a "since" day (YYYY-MM-DD) on the shop's clock; no day: since always */
function sinceStart(day) { const m = typeof day === 'string' && /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(day); return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime() : -Infinity; }
/* @timeclock @store — the setting in force at moment t from a list of settings in the one order: each rules from its since day (none:
   always) and replaces every later-starting one before it; null when none rules then */
function storeInForce(log, t) {
  let line = [];
  (log || []).forEach(function (en) { if (!en) return; const from = sinceStart(en.since); line = line.filter(function (x) { return x.from < from; }); line.push({ from: from, en: en }); });
  let got = null; line.forEach(function (x) { if (x.from <= t) got = x.en; }); return got;
}
/* @timeclock @store @station — §1060: the store a station's NAME names, '' for none: a name that says "phone" (any case) names none; else the
   store whose name, letters and digits only, is 4 or more long and found in the station's name, any case (CounterRiverside → Riverside,
   MainStreetAssembly → Main Street; OfficePC, back-desk → none) — fix round 1 (N2, r3): the LONGEST such name, so "Riverside Delivery" is
   reachable beside "Riverside", the book's order breaking a tie. stores: the price book's stores ({id: {name}}). t, names (N2): the moment
   it was clocked in and the price book's storeNames ({id: [{name, at}]}) — the stores as they stood then: a store set after t is none yet, a
   renamed one answers to the name it had at t; a store with no names kept, or no names handed in: the book as it stands.
   The ONE copy: the rule (shiftStore) reads it, and the station's screens reach it only through that rule (the bundle carries this file). Pure */
function storeByName(name, stores, t, names) {
  const flat = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]/g, ''); }, n = flat(name);
  if (!n || /phone/i.test(String(name))) return '';
  let hit = '', len = 0;
  Object.keys(stores || {}).forEach(function (id) {
    const log = names && Object.prototype.hasOwnProperty.call(names, id) ? names[id] : null, then = log ? log.filter(function (x) { return x && (x.at == null || x.at <= t); }) : null;
    if (then && !then.length) return;   /* N2: not a store yet at t */
    const f = flat(then ? then[then.length - 1].name : stores[id] && stores[id].name);
    if (f.length >= 4 && f.length > len && n.indexOf(f) >= 0) { hit = String(id); len = f.length; }
  });
  return hit;
}
/* @timeclock @store @station — §1060 fix round 1 (N3; the old Devices card ticked "the plant" for these names, and the owner chose "name
   decides"): whether a station's NAME says it is the plant — "assembl" or "plant", any case (Assembly, AssemblyPlant, MainStreetAssembly2,
   PlantPC); a phone never is. Pure */
function plantByName(name) { const s = String(name == null ? '' : name); return !/phone/i.test(s) && /assembl|plant/i.test(s); }
/* @timeclock @store @station — §1060 fix round 1 (N3): the store the saved plant home in force at moment t stands in — exactly one store
   among them, else '' (none saved, or plant homes in two stores: no guess). stationCfg: the price book's stations. Pure */
function plantHomeAt(stationCfg, t) {
  let one = '', two = false;
  Object.keys(stationCfg || {}).forEach(function (k) { const c = stationCfg[k], at = c ? storeInForce(c.log || [c], t) : null; if (at && at.plant && at.store) { if (!one) one = String(at.store); else if (one !== String(at.store)) two = true; } });
  return two ? '' : one;
}
/* @timeclock @store @employee — §1058 rule 2: the store a person's own hours go to at moment t — their MAIN STORE saved and in force then
   (§1060 fix round 3: picked by an owner on their staff form), '' when none. The ONE copy for a shift (shiftStore) and for holiday, vacation
   and payout hours (storeRules' mainAt). Pure */
function mainOf(employee, t) {
  const main = employee ? storeInForce(employee.mainStoreLog || (employee.mainStore ? [{ store: employee.mainStore }] : []), t) : null;
  return main && main.store ? String(main.store) : '';
}
/* @timeclock @store @payroll — §1058: the store a shift's hours belong to — {store ('' when none yet), plant (clocked in at the plant's station),
   why: moved | station | name | main | none, station; plantHome: true when a plant name's store is where the saved plant stands}. shift: a
   shift ({id, empId, in}); clockInFact: the fact that made it (a clock.in carries its
   station; a clock.manual or a v1 entry has none); stationCfg: the price book's stations ({name: {log}}); employee: the staff record (mainStoreLog);
   moved: the latest punch.store naming this shift, if any; stores (§1060): the price book's stores, for rule 1b (a station with no home saved
   is filed by the store its name names) — none handed in: §1058's answers exactly; more (fix round 1): {names: the price book's storeNames
   (N2)}, optional. Pure: the same facts, the same answer */
function shiftStore(shift, clockInFact, stationCfg, employee, moved, stores, more) {
  if (moved && moved.store != null && moved.store !== '') return { store: String(moved.store), plant: false, why: 'moved', station: '' };
  const p = (clockInFact && clockInFact.payload) || {}, own = !!clockInFact && clockInFact.type === 'clock.in' && !!shift && p.empId === shift.empId;
  const t = own && Number.isFinite(p.at) ? p.at : Number((shift && shift.in) || 0);   /* the moment it was clocked in — an edit that moves the in never moves the store */
  const station = own && typeof clockInFact.station === 'string' ? clockInFact.station : '';
  const cfg = station && stationCfg && Object.prototype.hasOwnProperty.call(stationCfg, station) ? stationCfg[station] : null;
  const at = cfg ? storeInForce(cfg.log || [cfg], t) : null;
  if (at && at.store) return { store: String(at.store), plant: !!at.plant, why: 'station', station: station };
  const named = !at && stores ? storeByName(station, stores, t, more && more.names) : '';   /* §1060 rule 1b: no home saved then — its name; a home saved as no store keeps none */
  const plant = !at && stores && plantByName(station) ? named || plantHomeAt(stationCfg, t) : '';   /* N3: a name saying the plant — its store, else the plant home's */
  if (plant) return named ? { store: plant, plant: true, why: 'name', station: station } : { store: plant, plant: true, why: 'name', station: station, plantHome: true };
  if (named) return { store: named, plant: false, why: 'name', station: station };
  const home = mainOf(employee, t);   /* rule 2 */
  if (home) return { store: home, plant: false, why: 'main', station: station };
  return { store: '', plant: false, why: 'none', station: station };
}
/* @timeclock @store @payroll — §1060: the rules over what one side holds, ready to file the pay run's clock — {storeOf(entry) → shiftStore's
   answer, mainAt(employee, t) → the store their holiday, vacation and payout hours go to then ('' for none yet)}. w: {factOf(id) (the fact
   that clocked it in), stations, stores, names (the price book's), empOf(id) (the staff record), movedOf(id) (the latest punch.store)}.
   Fix round 3 (owner 11/28): each entry is filed by its own facts alone — nothing is read from the person's other shifts (round 2's first
   filed shift and round 1's tally are gone), so no edit of one shift files another anywhere. Pure */
function storeRules(w) {
  const storeOf = function (x) { return shiftStore(x, w.factOf(x.id) || null, w.stations, w.empOf(x.empId) || null, w.movedOf(x.id) || null, w.stores, { names: w.names }); };
  return { storeOf: storeOf, mainAt: function (e, t) { return mainOf(e, t); } };
}
/* what the hub alerts on: disputes, invalid shifts, suspect shifts, and HUMAN orphans the day has moved past (a punch that
   arrived before its in attaches within minutes; one still orphaned six shop-hours later is a person's lost time) */
/* @timeclock @fold — what the hub alerts on: two human punches that disagree, an invalid or suspect shift, a human punch still fitting no shift six hours on */
function detectConflicts(events) {
  const sorted = events.slice().sort(hlc.compareEvents);
  const f = fold(sorted);
  let newest = 0; sorted.forEach(function (e) { const at = e.payload && e.payload.at; if (Number.isFinite(at) && at > newest) newest = at; });
  const orphans = f.orphans.filter(function (o) { return o.type !== 'clock.autoclose' && Number.isFinite(o.at) && newest - o.at >= ORPHAN_GRACE_MS; })
    .map(function (o) { return { kind: 'orphan', eventId: o.id, shiftId: o.shiftId, empId: o.empId, type: o.type, at: o.at, station: o.station, why: 'a human punch that fits no shift', closes: [] }; });
  return f.disputes.concat(f.invalid, f.suspect, orphans);
}

registry.registerAggregate(AGG, { fold: fold, inc: INC, detectConflicts: detectConflicts,
  doc: 'Punches are facts; a shift is an IN and every close ever applied to it. A close names its in (opener or extra tap) and can never precede the in it closes; a second in is an extra tap only if nothing closes the open shift before it (closes ahead in the order are applied first); an unplaceable close is an orphan. A human punch outranks an autoclose regardless of order; equal ranks are broken by the one order. Two human punches with different times = disputed (both kept, later current, hub alerts); a manager edit resolves; out-before-in and overlapping shifts are invalid; 16h+ shifts and 12h-late taps are suspect; a human orphan the day moved past is alerted.' });

module.exports = { fold: fold, detectConflicts: detectConflicts, openShiftId: openShiftId, shiftStore: shiftStore, storeByName: storeByName, plantByName: plantByName, plantHomeAt: plantHomeAt, mainOf: mainOf, storeRules: storeRules, storeInForce: storeInForce, AGG: AGG, RANK: RANK, LONG_SHIFT_MS: LONG_SHIFT_MS, LATE_TAP_MS: LATE_TAP_MS, ORPHAN_GRACE_MS: ORPHAN_GRACE_MS, TAP_WINDOW_MS: TAP_WINDOW_MS };

});
__def("core/abilities.js", {}, function (module, exports, require) {
'use strict';
/* ============================================================================
 * THE SHOP'S ABILITIES — what a person here can be allowed to do, and what each role may do before the owner changes it
 * @permission @employee @owner — the shop's own list (v1 verbatim); core/staff.js is the same for every business, and this file is the part a business writes for itself
 * ----------------------------------------------------------------------------
 * Owner, 11/1: "we are trying to build a modular system so nobody has to spend the money to do this work again... copy,
 * paste, customize". core/staff.js (roles, PINs, can()) is shared as it is. This file is the shop's, a cleaner's: the
 * twelve abilities v1's Admin lists, in v1's order, and v1's built-in role defaults (v1 ABILITIES / ROLE_PERMS, verbatim).
 * Another business keeps core/staff.js as it is and writes its own copy of this file (start from this one). "unrack" is a
 * cleaner's ability; a restaurant leaves it out. staff.abilitiesFrom(list) checks a list the way the start does.
 *
 *   · ABILITIES: [key, the words on the Admin screen], in the order the screen lists them.
 *   · ROLE_PERMS: what owner, manager and staff may do until the shop changes a role (Admin → Roles). The owner may do
 *     everything whatever this says (staff.can); the owner's list here only fills that role's boxes on the screen.
 *   · At most 40 abilities, each with its words. A wrong key, a missing word, a role that is not owner, manager or staff,
 *     or a default naming no ability stops the start and names this file (staff.abilitiesFrom).
 *   · ONCE ANY FACT NAMES AN ABILITY, ITS KEY STAYS. Change its words freely, but never delete or rename the key: every
 *     tablet set up later checks the shop's old facts by this list, and would refuse a person's old change that names a key
 *     no longer here (with whatever else that change said, such as making them inactive). A new shop with no history may
 *     write the list any way it likes.
 *   · A module that brings its own action adds it when it loads: staff.addAbility(key, words, roles), called from the
 *     module's aggregates/ file, which the hub loads too. An ability only the tablet knows makes the hub refuse every role
 *     list and every person's change that names it.
 * ========================================================================== */
module.exports = {
  ABILITIES: [['admin', 'Open the Admin area'], ['drawer', 'Cash drawer in/out'], ['void', 'Void orders'], ['unrack', 'Un-rack ready orders (send back to production)'], ['adjust', 'Discounts & manual adjustments'], ['reports', 'View reports'], ['customers', 'Edit customers'], ['payroll', 'Edit PAYROLL (time entries & pay rates) — official record, logged'], ['employees', 'Manage employees'], ['prices', 'Edit prices & upcharges'], ['settings', 'Change settings & tax'], ['reset', 'Reset data']],
  ROLE_PERMS: { owner: ['admin', 'drawer', 'void', 'unrack', 'adjust', 'reports', 'customers', 'employees', 'payroll', 'prices', 'settings', 'reset'], manager: ['admin', 'drawer', 'void', 'unrack', 'adjust', 'reports', 'customers'], staff: ['unrack'] }
};

});
__def("core/staff.js", {"./abilities":"core/abilities.js","crypto":"station/crypto-shim.js"}, function (module, exports, require) {
'use strict';
/* ============================================================================
 * STAFF — who works here, what each may do, and the PIN that proves it is them (2026-09-23, plan A3).
 * @employee @permission @owner — roles and abilities, PINs as salted hashes, a tablet's wrong-PIN lock, and the list of facts the hub PIN-checks; the same for every business
 * ----------------------------------------------------------------------------
 * Carried over rule for rule from v1's own code (rolePerms, can, isOwner, empByPin, saveEmployee) and proven against
 * verbatim copies of those functions in the suite (§38).
 *
 *   · The owner can do everything. Anyone else: their own per-person override first, then the shop's role list, then
 *     the built-in defaults.
 *   · A PIN is at least 4 digits, unique, and a disabled employee's PIN never works. v1 trims what was typed.
 *   · WHICH abilities there are is the business's own: core/abilities.js (the shop's is v1's twelve). A module adds
 *     its own with addAbility(). Since 11/1 nothing of the shop's prices is in this file: discounts and voids are
 *     core/discountvoid.js. That is what lets Custom POS share this file as it is (V2-MODULAR-IMPORT.md Part 3b, step 2).
 *
 * PINS ARE KEPT ONLY AS SALTED HASHES (PBKDF2-SHA256, a random salt per person). ⚠️ Be honest about what that buys:
 * a 4-digit PIN has 10,000 possibilities, so no hash makes it secret from someone holding the whole log. What it
 * does is keep PINs out of sight — nobody reading the log, a backup, a feed report or a screen sees one — and v1
 * kept them in plain text on every station. The real guard is where the log lives: the shop's tablets and the hub.
 * ========================================================================== */
const ROLES = ['owner', 'manager', 'staff'];

/* ---------------- the abilities: the business's own list (core/abilities.js), then what its modules add ----------------
   ABILITIES ([key, words], in the Admin screen's order), ABILITY_KEYS and ROLE_PERMS (each role's defaults) are made
   once from the business's file and only ever added to, never replaced, so every reader that took them at load sees the
   same lists. abilitiesFrom() is the one way a list becomes them (a builder can check a business's file with it too). */
/* review 11/1: at most 40 — the staff fold refuses a role list longer than that (aggregates/staff.js), and the owner's defaults hold
   every ability, so a 41st would leave Admin → Roles unable to save; it stops the start instead */
const MAX_ABILITIES = 40;
/* @permission — one ability onto a set of lists: a short key (a letter, then letters, digits or _) and its words, never twice; `where` names who asked */
function addOne(into, key, label, where) {
  key = String(key == null ? '' : key);
  if (!/^[a-z][A-Za-z0-9_]{0,31}$/.test(key)) throw new Error(where + ': "' + key + '" is not an ability key (a letter, then letters, digits or _)');
  if (key in {}) throw new Error(where + ': "' + key + '" is a name every object already has (can() would read it off any person)');
  if (into.ABILITY_KEYS.indexOf(key) >= 0) throw new Error(where + ': "' + key + '" is already an ability');
  if (typeof label !== 'string' || !label.trim()) throw new Error(where + ': "' + key + '" needs its words (what the Admin screen shows)');
  if (into.ABILITY_KEYS.length >= MAX_ABILITIES) throw new Error(where + ': "' + key + '" would be ability ' + (MAX_ABILITIES + 1) + ' — at most ' + MAX_ABILITIES + ' (a role\'s list holds no more)');
  into.ABILITIES.push([key, label]); into.ABILITY_KEYS.push(key);
}
/* @permission @employee — a business's list as this file holds it: its abilities in its order, then each role's defaults in its order; anything the file gets wrong (a key, its words, a role, a default naming no ability) stops the start, naming the file */
function abilitiesFrom(shop) {
  const at = 'core/abilities.js', out = { ABILITIES: [], ABILITY_KEYS: [], ROLE_PERMS: { owner: [], manager: [], staff: [] } }, rp = (shop && shop.ROLE_PERMS) || {};
  ((shop && shop.ABILITIES) || []).forEach(function (a, i) { if (!Array.isArray(a)) throw new Error(at + ': ABILITIES[' + i + '] is [key, words]'); addOne(out, a[0], a[1], at); });
  Object.keys(rp).forEach(function (r) { if (ROLES.indexOf(r) < 0) throw new Error(at + ': ROLE_PERMS names "' + r + '", which is not a role (' + ROLES.join(', ') + ')'); });
  ROLES.forEach(function (r) {
    (rp[r] || []).forEach(function (k) {
      if (out.ABILITY_KEYS.indexOf(k) < 0) throw new Error(at + ': ROLE_PERMS.' + r + ' names "' + k + '", which is not in its ABILITIES');
      if (out.ROLE_PERMS[r].indexOf(k) < 0) out.ROLE_PERMS[r].push(k);
    });
  });
  return out;
}
const START = abilitiesFrom(require('./abilities'));
const ABILITIES = START.ABILITIES, ABILITY_KEYS = START.ABILITY_KEYS, ROLE_PERMS = START.ROLE_PERMS;
/* @permission @employee @owner — a module's new ability: its key, the words the Admin screen shows, and the roles that have it until the shop changes them (the owner always).
   ⚠️ Call it where the HUB loads it too — from the module's aggregates/ file, which the hub and the tablets both load — never only from
   a core/ kit the tablet alone has. The hub judges every person's change and every role list by its own list (review 11/1): an
   ability only the tablet knows makes the hub refuse the whole save that names it — a role list, or a person's change (even making
   them inactive) — while the tablet that recorded it has already applied it. */
function addAbility(key, label, roles) {
  (roles || []).forEach(function (r) { if (ROLES.indexOf(r) < 0) throw new Error('staff.addAbility: "' + r + '" is not a role (' + ROLES.join(', ') + ')'); });
  addOne(START, key, label, 'staff.addAbility');
  ['owner'].concat(roles || []).forEach(function (r) { if (ROLE_PERMS[r].indexOf(key) < 0) ROLE_PERMS[r].push(key); });
}

/* v1 rolePerms: the shop's own list for the role, else the built-in default */
/* @permission @employee — v1 rolePerms: what a role may do — the shop's own list for it, else v1's built-in default */
function rolePerms(roles, role) { return (roles && roles[role]) || ROLE_PERMS[role] || []; }
/* v1 can(): the owner always; a per-person override when there is one; else the role */
/* @permission @employee @owner — v1 can(): may this person do this — the owner always, then their own override, then their role */
function can(emp, a, roles) {
  const r = emp ? emp.role : null; if (!r) return false; if (r === 'owner') return true;
  if (emp.perms && emp.perms[a] !== undefined) return !!emp.perms[a];
  return rolePerms(roles, r).indexOf(a) >= 0;
}
/* @permission @owner — v1 isOwner: is this person an owner (the role, never a per-person override) */
function isOwner(emp) { return !!emp && emp.role === 'owner'; }

/* ---------------- PINs ---------------- */
const PIN_ITER = 20000;   /* the cost of every PIN hash made before 9/25 — a record without `iter` was made at this */
/* E65 (9/25): a PIN hash made today costs PIN_ITER_NOW rounds (5× the old — about 25 ms on a desktop, a few times that on a
   tablet; a PIN box checks the candidates at once, so a wrong PIN still answers in well under a second). The record carries
   its own cost ({salt, hash, iter}), so an old hash keeps working and is made again at today's cost on its owner's next good
   PIN (station/app.js pinRehash). ⚠️ Said plainly: no cost makes a 4-digit PIN secret from someone holding the log (10,000
   tries); it multiplies their work by 5. Two more digits multiply it by 100 — an owner decision. */
const PIN_ITER_NOW = 100000;
const PIN_ITER_MAX = 1000000;   /* the most a record may ask for (aggregates/staff.js): a PIN box must never be made to hang */
/* @employee @permission — E65: the rounds a PIN record was made with (an old record, or a nonsense one, is the old cost) */
function pinIter(rec) { const n = rec && rec.iter; return (Number.isInteger(n) && n >= PIN_ITER && n <= PIN_ITER_MAX) ? n : PIN_ITER; }
/* @employee @permission — E65: a PIN hash made at less than today's cost, to be made again on that person's next good PIN */
function pinStale(rec) { return !!(rec && rec.salt && rec.hash) && pinIter(rec) < PIN_ITER_NOW; }
/* @employee @input — a PIN as typed, trimmed (v1 empByPin / saveEmployee trim what was TYPED, never what is stored) */
function pinText(pin) { return String(pin == null ? '' : pin).trim(); }           // v1 empByPin / saveEmployee trim what was TYPED
/* @employee @permission — v1 saveEmployee's rule: a PIN is at least 4 digits, digits only */
function pinValid(pin) { return /^[0-9]{4,}$/.test(pin); }                          // v1 saveEmployee: at least 4 digits
/* @employee — hex text to bytes (a PIN record's salt, for the browser's PBKDF2) */
function hexBytes(h) { const b = new Uint8Array(h.length / 2); for (let i = 0; i < b.length; i++) b[i] = parseInt(h.substr(i * 2, 2), 16); return b; }
/* @employee — bytes to hex text (a PIN hash as the record keeps it) */
function toHex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
/* the hash of a PIN exactly as it is held (v1 compares the stored PIN exactly; only what is typed is trimmed).
   In Node (the feed, the tests) — the same bytes as the browser's: */
/* @employee @permission — a PIN's hash at the record's own cost (E65: iter; none is the old 20,000); costs one PBKDF2 */
function pinHashSync(pin, salt, iter) { return require('crypto').pbkdf2Sync(String(pin == null ? '' : pin), Buffer.from(salt, 'hex'), iter || PIN_ITER, 32, 'sha256').toString('hex'); }   /* iter: the record's own cost (pinIter) — none is the old cost */
/* anywhere: the browser's own PBKDF2 (a station), else Node's */
/* @employee @permission — the same hash on a tablet (the browser's own PBKDF2), at the record's own cost (E65) */
async function pinHash(pin, salt, iter) {
  const sub = typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.subtle;
  if (!sub) return pinHashSync(pin, salt, iter);
  const key = await sub.importKey('raw', new TextEncoder().encode(String(pin == null ? '' : pin)), 'PBKDF2', false, ['deriveBits']);
  return toHex(await sub.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: hexBytes(salt), iterations: iter || PIN_ITER }, key, 256));
}
/* @employee @permission — 16 random bytes for a new PIN record's salt (the browser's crypto, else Node's) */
function newSalt() {
  const b = new Uint8Array(16);
  if (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.getRandomValues) globalThis.crypto.getRandomValues(b);
  else { const r = require('crypto').randomBytes(16); for (let i = 0; i < 16; i++) b[i] = r[i]; }
  return toHex(b);
}
/* what the log keeps for a PIN: never the PIN */
/* @employee @permission — a new PIN record {salt, hash, iter} at today's cost (E65); never the PIN */
async function pinRecord(pin, salt) { salt = salt || newSalt(); return { salt: salt, hash: await pinHash(pin, salt, PIN_ITER_NOW), iter: PIN_ITER_NOW }; }   /* E65: today's cost, written down */
/* @employee @permission — the same record, in Node (the feed, the proofs) */
function pinRecordSync(pin, salt) { salt = salt || newSalt(); return { salt: salt, hash: pinHashSync(pin, salt, PIN_ITER_NOW), iter: PIN_ITER_NOW }; }
/* @employee @permission — does this person have a PIN on file (a salted hash, never the PIN) */
function hasPin(e) { return !!(e && e.pin && e.pin.salt && e.pin.hash); }
/* v1 empByPin: the FIRST active employee (optionally owners only) whose PIN it is; nothing for an empty PIN */
/* @employee @permission — who a typed PIN may belong to: active people with a PIN on file (owners only when asked), in v1's order */
function pinCandidates(employees, opts) { opts = opts || {}; return (employees || []).filter(function (x) { return hasPin(x) && x.active !== false && (!opts.ownerOnly || x.role === 'owner'); }); }
/* @employee @permission — v1 empByPin: who this PIN is, each record checked at its own cost, all at once (E65); v1's first match wins */
async function empByPin(pin, employees, opts) {
  pin = pinText(pin); if (!pin) return null;
  const list = pinCandidates(employees, opts);
  const got = await Promise.all(list.map(function (x) { return pinHash(pin, x.pin.salt, pinIter(x.pin)); }));   /* E65: all at once (the browser's crypto runs them side by side); still v1's FIRST match in list order */
  for (let i = 0; i < list.length; i++) if (got[i] === list[i].pin.hash) return list[i];
  return null;
}
/* @employee @permission — the same, in Node (the proofs against v1's own empByPin) */
function empByPinSync(pin, employees, opts, hashFn) {
  pin = pinText(pin); if (!pin) return null; hashFn = hashFn || pinHashSync;
  const list = pinCandidates(employees, opts);
  for (let i = 0; i < list.length; i++) if (hashFn(pin, list[i].pin.salt, pinIter(list[i].pin)) === list[i].pin.hash) return list[i];
  return null;
}
/* is this PIN already someone else's? (v1 saveEmployee refuses it — against EVERY employee, active or not) */
/* @employee @permission — v1 saveEmployee's taken-PIN check, each record at its own cost (E65) */
async function pinTaken(pin, employees, exceptId) {
  pin = pinText(pin);
  const list = (employees || []).filter(function (x) { return hasPin(x) && x.id !== exceptId; });
  for (let i = 0; i < list.length; i++) if (await pinHash(pin, list[i].pin.salt, pinIter(list[i].pin)) === list[i].pin.hash) return list[i];
  return null;
}

/* ---------------- E65 (9/25 — v2's own guard; v1 has no limit): a tablet's wrong-PIN lock ----------------
   FREE wrong PINs on one tablet, then each further wrong PIN locks every PIN box on that tablet for LOCK_MS, doubling each
   time up to MAX_MS. The count starts again only after QUIET_MS with no wrong PIN — a good PIN does NOT clear it, or anyone
   who knows their own PIN could reset the lock between guesses at the owner's. A mistyped PIN or two is never locked.
   QUIET_MS is 15 minutes (skeptic, 9/25; the builder had an hour): with an hour, a shared counter tablet whose staff mistype a
   PIN every half hour or so — an ordinary day — kept one count all day and locked the time clock and every approval for 15
   minutes at a time by afternoon. With 15 minutes only a burst locks; a guesser at the counter still waits weeks for 10,000. */
const PIN_GUARD = { FREE: 5, LOCK_MS: 30000, MAX_MS: 15 * 60000, QUIET_MS: 15 * 60000 };
/* @permission @employee — E65: how long this tablet's PIN boxes stay locked, in ms (0: open). g = the tablet's guard, or nothing. */
function pinLockLeft(g, now) { return (g && g.until > now) ? g.until - now : 0; }
/* @permission @employee — E65: a wrong PIN on this tablet: the guard after it ({n, at, until, lockMs}). Costs nothing to keep. */
function pinGuardWrong(g, now) {
  const n = ((g && g.at && now - g.at < PIN_GUARD.QUIET_MS) ? (Number(g.n) || 0) : 0) + 1;
  const lockMs = n >= PIN_GUARD.FREE ? Math.min(PIN_GUARD.MAX_MS, PIN_GUARD.LOCK_MS * Math.pow(2, n - PIN_GUARD.FREE)) : 0;
  return { n: n, at: now, until: lockMs ? now + lockMs : 0, lockMs: lockMs };
}

/* v1 saveEmployee's refusals, in v1's order. change = {name, role, pin?, active}; pinTakenBy = who already has the
   PIN (from pinTaken), or null. Returns the words v1 shows, or null when the save may go ahead. */
/* @employee @permission @owner — v1 saveEmployee's refusals: a name, a 4-digit PIN nobody else has, and never the shop's last active owner removed */
function employeeSaveCheck(employees, id, change, pinTakenBy) {
  const name = String(change.name || '').trim();
  if (!name) return 'Enter a name';
  if (change.pin != null && !pinValid(pinText(change.pin))) return 'PIN must be at least 4 digits';
  if (change.pin != null && pinTakenBy) return 'That PIN is already used by someone else';
  const e = id ? (employees || []).filter(function (x) { return x.id === id; })[0] : null;
  if (e && e.role === 'owner') {                                    // never leave the shop with no active owner
    const others = (employees || []).filter(function (x) { return x.id !== id && x.role === 'owner' && x.active !== false; }).length;
    if (others === 0 && (change.role !== 'owner' || change.active === false)) return 'You can\'t remove the last active owner';
  }
  return null;
}

/* @permission @hub @employee — THE PIN DOUBLE CHECK (E30; owner 9/25: "YES! PIN double check"): the privileged facts the HUB admits
   only with a PIN it checked itself (hub/pingrant.js) — people, roles, store credit given or taken, payroll edits. A clock-in or
   clock-out is not among them: nobody is kept off the clock by the internet. The station sends its grants for these; the hub asks.
   Owner 9/26 ("build the refund rule"): money given back and debt taken off are privileged too — the owner's approval of a refund,
   a refund, a payment voided or reversed, a correction to what a customer owes (hub/authority.js refundRule / adjustRule). Every
   tablet door that writes one is behind a PIN — the PIN box at the button (refunds, approvals, reversals) or the PIN that opened
   the screen (the owner's write-off and account credit). A grant that has ended holds the change on the tablet until that
   person's next PIN sends it, as for the other privileged facts. */
const PIN_CHECKED = ['employee.set', 'staff.roles', 'credit.issued', 'credit.removed', 'clock.manual', 'clock.edit', 'clock.void',
  'order.refundDecided', 'payment.refunded', 'payment.voided', 'charge.adjusted'];
PIN_CHECKED.push('timefix.decided');   /* §1008 (owner 11/6): deciding an employee's time clock fix is a payroll decision — an approval's own clock.edit / clock.manual is checked already; a denial is too */
PIN_CHECKED.push('pricebook.station.set', 'punch.store');   /* §1058 (owner 11/19, labor by store): where a station stands is the owner's (hub/authority.js ownerOnly); a shift moved to a store is a payroll edit — each travels with the PIN pass the hub checked */
PIN_CHECKED.push('card.removed');   /* owner 10/18 ("Server checks PIN on risky actions"): a saved card taken off file — the 🗑 asks a manager's PIN, and the hub erases the token of every card a fact says was removed */
/* §1032 (a file on the board may be private): what a PERSON does on the board — a thread
   started, a reply, a thread marked done, a file marked printed (the hub then deletes it) — travels with the PIN pass Messages already earned
   (its tile asks the PIN); a 🆘 report written signed out names nobody and is admitted without one (hub/authority.js, aggregates/support.js anonOk) */
PIN_CHECKED.push('support.opened', 'support.replied', 'support.resolved', 'support.printed');
/* §1091 (a security review): the owner's money facts the hub did not judge, and the price list,
   the stores and a forgotten shift's close — each written only behind a PIN box (the owner's queue, ⛔ Void, 🔀 Merge, Retire, the refund's void) or by
   the person Admin's PIN opened for (Prices, Stores, a suggested credit declined), so each travels with that PIN's pass (hub/authority.js §1091).
   The route door's undo of an untouched bag pickup names no PIN and is admitted before this is asked (hub/authority.js bagUndoOk) */
PIN_CHECKED.push('charge.voided', 'deposit.forgiven', 'money.merged', 'customer.retired', 'order.voided', 'order.voidDecided', 'order.discountDecided', 'credit.declined',
  'pricebook.store.set', 'pricebook.item.set', 'pricebook.upcharge.set', 'clock.autoclose');
/* §1038 (owner 11/15: "Should changing the saved accountant, tax or payroll addresses need admin and a PIN?" — 11/16: "yes"): the three
   addresses the shop saved for its accountant, its sales tax and its payroll Cc. The hub puts the owner's own address on a tablet's visible
   Cc line only when every address is one of these (hub/mail.js ccOwnerOk), so changing one is privileged: the person named has the admin
   right and the PIN pass the hub checked (hub/authority.js). They ride the broad settings fact (pricebook.settings.set), which many
   automated paths write too — so the PIN is asked only of a settings fact that SETS one of them, never of the rest */
const SAVED_ADDRESS_KEYS = ['accountantEmail', 'taxEmail', 'payrollCc'];
/* @permission @settings @email — §1038: does this settings payload set a saved accountant, sales-tax or payroll address (any value, blank too — a blank clears it)? */
function setsSavedAddress(p) { return !!p && typeof p === 'object' && SAVED_ADDRESS_KEYS.some(function (k) { return p[k] != null; }); }
/* §1094 (the security review's follow-up, 12/12 — owner: "let's do everything we can to secure our system"): the rest of the shop's settings that
   change money, prices, numbering, billing, tax, texting, printing or how bags rack rode the broad settings fact with no rule. Each key now names what the screen that
   writes it asks, no stricter: Admin → Stores & rules, its lists, its texting / card fee / support link blocks and Printing ask the "settings" right
   (station/app.js admMay 'settings', ssKit, ADM_SUBS printing); the new-tag charge's ⚡ box (hslFree) is Upcharges' "prices" right; the order
   numbering switch is the owner's (adm-numbering); the hub's own claims (the month auto-billed, the tax filed, the route reminder's week, the day's
   uncollected run) are written by no tablet, so only an owner may; the statement run's record comes from Money owed (reports or customers); the
   route list from the Route screen (any person on it). A key not named here (the bay voice, the day's auto-close claim) is no privileged setting */
const SETTINGS_RIGHTS = { splitSize: 'settings', washFoldCents: 'settings', acctHoldDays: 'settings', rackMode: 'settings', promiseDays: 'settings', billingDay: 'settings',
  storagePct: 'settings', washFoldLoadCents: 'settings', stainSeconds: 'settings', rushDays: 'settings', reminderDays: 'settings', storageDays: 'settings', autoClose: 'settings',
  holidays: 'settings', prefLists: 'settings', sms: 'settings', cardFee: 'settings', supportUrl: 'settings', print: 'settings', bibleVerse: 'settings', hslFree: 'prices',
  numbering: 'owner', autoBillMonth: 'owner', taxFiled: 'owner', routeRemindFor: 'owner', uncollectedRunFor: 'owner', statementRun: 'reports|customers', routes: '' };
/* §1094: the two written outside Admin (Money owed, the Route screen — opened in a 12-hour driver's stay with no PIN typed) need their person only, no PIN pass */
const SETTINGS_PINLESS = ['statementRun', 'routes'];
/* @permission @settings @hub — §1094: the privileged settings a settings payload sets, as [{key, right}] (right: an ability, 'owner', 'a|b' for either, '' for any active person); [] for none */
function settingsRuled(p) { return (!!p && typeof p === 'object') ? Object.keys(SETTINGS_RIGHTS).filter(function (k) { return p[k] != null; }).map(function (k) { return { key: k, right: SETTINGS_RIGHTS[k] }; }) : []; }
/* @permission @settings @hub — §1094: does this settings payload set one that travels with the PIN pass Admin's own PIN earned (every privileged key but the two written outside Admin)? */
function settingsPinChecked(p) { return settingsRuled(p).some(function (r) { return SETTINGS_PINLESS.indexOf(r.key) < 0; }); }
/* §1094 skeptic round 2 (12/12): a ticket moved to another customer (order.set {set: {custId}}) — its only station writers, 👤 Change customer (the
   "customers" right's PIN) and 🔀 Merge (the owner's PIN), already ask a PIN, so the move now travels with that PIN's pass (hub/authority.js custMoveRule) */
/* @permission @order @customer — §1094 skeptic round 2: does this order.set payload move the ticket to another customer (it sets custId)? */
function setsTicketCustomer(p) { return !!p && typeof p === 'object' && !!p.set && typeof p.set === 'object' && Object.prototype.hasOwnProperty.call(p.set, 'custId'); }
/* @permission @hub @employee — the PIN double check's one question, asked by the hub (hub/authority.js) and by the tablet that sends the passes
   (station/app.js grantsFor): a PIN_CHECKED fact type, or (§1038) a settings fact that sets a saved address, or (§1094) one that sets a privileged setting Admin writes,
   or (§1094 skeptic round 2) an order.set that moves a ticket to another customer */
function pinChecked(type, payload) { return PIN_CHECKED.indexOf(type) >= 0 || (type === 'pricebook.settings.set' && (setsSavedAddress(payload) || settingsPinChecked(payload))) || (type === 'order.set' && setsTicketCustomer(payload)); }   /* §1071 fix round 1 (12/2): a cash rounding is PIN-checked as any correction — the hub never asks it of one tied to its own cash sale (hub/authority.js roundingWhy admits that before the PIN is asked); one that is not is the owner's write-off */

module.exports = {
  PIN_CHECKED: PIN_CHECKED, SAVED_ADDRESS_KEYS: SAVED_ADDRESS_KEYS, setsSavedAddress: setsSavedAddress, pinChecked: pinChecked,
  SETTINGS_RIGHTS: SETTINGS_RIGHTS, settingsRuled: settingsRuled, settingsPinChecked: settingsPinChecked,   /* §1094 */
  setsTicketCustomer: setsTicketCustomer,   /* §1094 skeptic round 2 */
  ROLE_PERMS: ROLE_PERMS, ABILITIES: ABILITIES, ABILITY_KEYS: ABILITY_KEYS, ROLES: ROLES, addAbility: addAbility, abilitiesFrom: abilitiesFrom, PIN_ITER: PIN_ITER,
  PIN_ITER_NOW: PIN_ITER_NOW, PIN_ITER_MAX: PIN_ITER_MAX, pinIter: pinIter, pinStale: pinStale, PIN_GUARD: PIN_GUARD, pinLockLeft: pinLockLeft, pinGuardWrong: pinGuardWrong,   /* E65 */
  rolePerms: rolePerms, can: can, isOwner: isOwner,
  pinText: pinText, pinValid: pinValid, pinHash: pinHash, pinHashSync: pinHashSync, newSalt: newSalt, pinRecord: pinRecord, pinRecordSync: pinRecordSync, hasPin: hasPin,
  empByPin: empByPin, empByPinSync: empByPinSync, pinTaken: pinTaken, employeeSaveCheck: employeeSaveCheck
};

});
__def("aggregates/staff.js", {"../core/registry":"core/registry.js","../core/hlc":"core/hlc.js","../core/incfold":"core/incfold.js","../core/staff":"core/staff.js"}, function (module, exports, require) {
'use strict';
/* ============================================================================
 * STAFF — the employees and what each role may do (2026-09-23 night, plan A3; v1 DB.employees, settings.rolePerms)
 * @employee @permission @owner @fact — who works here and what each role may do: field by field, latest wins, never deleted; a PIN only as a salted hash, and never a shop without an owner
 * ----------------------------------------------------------------------------
 * The rules are core/staff.js; these facts record who works here.
 *   · employee.set changes the fields it names; latest wins per field. Never deleted: a person who leaves is made
 *     inactive, and their PIN stops working (v1: "Disabling an employee blocks their PIN (kept for history)").
 *   · A PIN IS NEVER IN A FACT. Only {salt, hash} is accepted, and a field this validator does not know is refused —
 *     so a plain PIN cannot ride in under another name.
 *   · The shop's role lists (v1 Admin → Role permissions) are one fact, set whole.
 *   · The shop is never left with no active owner: the station refuses it (v1 saveEmployee); the fold says so if
 *     facts from two stations ever cross that line.
 * ========================================================================== */
const registry = require('../core/registry');
const hlc = require('../core/hlc');
const incfold = require('../core/incfold');
const rules = require('../core/staff');

const AGG = 'staff';
const FIELDS = ['name', 'role', 'active', 'perms', 'pin', 'rate', 'dept', 'vacAnnual', 'vacUsed', 'lang', 'printSlip', 'mainStore', 'mainStoreSince'];   /* printSlip: v1 setPrintSlip — a time slip at every clock-out */   // pay fields (plan C4): v1 saveEmployee's rate, department, annual vacation, the vacation used per pay period, and the language of their screens
/* @employee @fact — a staff fact's required text: non-empty and no longer than max (64 unless told) */
function isStr(v, max) { return typeof v === 'string' && v.length > 0 && v.length <= (max || 64); }
/* @employee @permission @fact — a person's own permissions: only abilities the rules know, each true or false */
function permsErr(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return 'perms is {ability: true|false}';
  const ks = Object.keys(p); for (let i = 0; i < ks.length; i++) { if (rules.ABILITY_KEYS.indexOf(ks[i]) < 0) return 'perms: "' + ks[i] + '" is not an ability'; if (typeof p[ks[i]] !== 'boolean') return 'perms: ' + ks[i] + ' is true or false'; }
  return null;
}
/* @employee @permission @fact — a PIN as the log keeps it: {salt, hash}, or (E65, 9/25 — widened, never tightened) {salt, hash,
   iter} with the rounds it was made at, from the old cost up to PIN_ITER_MAX so no record can make a PIN box hang; never a PIN */
function pinErr(p) {
  if (p === null) return null;                                      // no PIN: this person cannot sign in
  const ks = (p && typeof p === 'object') ? Object.keys(p).sort().join(',') : '';
  if (ks !== 'hash,salt' && ks !== 'hash,iter,salt') return 'pin is {salt, hash} — never the PIN itself';
  if (!/^[0-9a-f]{32}$/.test(p.salt) || !/^[0-9a-f]{64}$/.test(p.hash)) return 'pin is a 16-byte salt and a SHA-256 hash, in hex';
  if ('iter' in p && !(Number.isInteger(p.iter) && p.iter >= rules.PIN_ITER && p.iter <= rules.PIN_ITER_MAX)) return 'pin.iter is the rounds it was hashed with, ' + rules.PIN_ITER + ' to ' + rules.PIN_ITER_MAX;
  return null;
}
registry.registerType('employee.set', { creates: ['empId'], aggregate: AGG, tier: 'immediate',
  doc: 'An employee added or changed, field by field. payload {empId, set: {name?, role? (owner|manager|staff), active?, perms? {ability: bool}, pin? {salt, hash, iter?} | null}, src?}. A PIN is only ever a salted hash.',
  validate: function (p) {
    if (!isStr(p.empId, 64) || p.empId === '__proto__') return 'empId names the employee';
    if (p.src != null && !isStr(p.src, 120)) return 'src is a short note';
    const s = p.set; if (!s || typeof s !== 'object' || Array.isArray(s)) return 'set lists what changed';
    const ks = Object.keys(s); if (!ks.length) return 'set lists what changed';
    for (let i = 0; i < ks.length; i++) if (FIELDS.indexOf(ks[i]) < 0) return 'set: "' + ks[i] + '" is not an employee field';
    if (s.name != null && !isStr(String(s.name).trim() ? s.name : '', 80)) return 'name is 1..80 characters';
    if (s.role != null && rules.ROLES.indexOf(s.role) < 0) return 'role is owner, manager or staff';
    if (s.active != null && typeof s.active !== 'boolean') return 'active is true or false';
    if (s.perms != null) { const b = permsErr(s.perms); if (b) return b; }
    if (s.rate != null && !(typeof s.rate === 'number' && s.rate >= 0 && s.rate <= 1000)) return 'rate is dollars an hour';
    if (s.dept != null && !(typeof s.dept === 'string' && s.dept.length <= 60)) return 'dept is a short name';
    if (s.vacAnnual != null && !(typeof s.vacAnnual === 'number' && s.vacAnnual >= 0 && s.vacAnnual <= 2000)) return 'vacAnnual is hours a year';
    if (s.vacUsed != null && !(typeof s.vacUsed === 'object' && !Array.isArray(s.vacUsed) && Object.keys(s.vacUsed).length <= 400 && Object.keys(s.vacUsed).every(function (k) { return /^[0-9]{10,15}$/.test(k) && typeof s.vacUsed[k] === 'number' && s.vacUsed[k] >= 0 && s.vacUsed[k] <= 1000; }))) return 'vacUsed is {pay period start (ms): hours}';
    if (s.lang != null && !(typeof s.lang === 'string' && s.lang.length <= 5)) return 'lang is a language code';
    if (s.printSlip != null && typeof s.printSlip !== 'boolean') return 'printSlip is true or false';
    if (s.mainStore != null && !(typeof s.mainStore === 'string' && /^[A-Za-z0-9_-]{0,8}$/.test(s.mainStore))) return 'mainStore is a store number, or empty';   /* §1058: where they mainly work — a phone clock-in files there (the owner sets it) */
    if (s.mainStoreSince != null && !(typeof s.mainStoreSince === 'string' && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s.mainStoreSince))) return 'mainStoreSince is a day, YYYY-MM-DD';
    if (p.refile != null && !(p.refile === true && 'mainStore' in s && s.mainStoreSince == null)) return 'refile is true, beside a main store with no since day: every past shift re-filed';   /* §1058 L1 (11/24): the owner ticked it — the Activity log says so */
    if ('pin' in s) { const b = pinErr(s.pin); if (b) return b; }
    return null; } });
registry.registerType('staff.roles', { aggregate: AGG, tier: 'immediate',
  doc: 'What each role may do (the shop\'s own lists, over v1\'s defaults), set whole. payload {rolePerms: {owner?, manager?, staff?: [ability]}, src?}.',
  validate: function (p) {
    const r = p.rolePerms; if (!r || typeof r !== 'object' || Array.isArray(r)) return 'rolePerms is {role: [abilities]}';
    const ks = Object.keys(r);
    for (let i = 0; i < ks.length; i++) {
      if (rules.ROLES.indexOf(ks[i]) < 0) return 'rolePerms: "' + ks[i] + '" is not a role';
      if (!Array.isArray(r[ks[i]]) || r[ks[i]].length > 40 || !r[ks[i]].every(function (a) { return rules.ABILITY_KEYS.indexOf(a) >= 0; })) return 'rolePerms.' + ks[i] + ' lists abilities';
    }
    if (p.src != null && !isStr(p.src, 120)) return 'src is a short note';
    return null; } });

/* v1 empByPin 8/22 + denyMsg: a wrong PIN at a gate, and a person refused something their role does not allow, are
   written down — "a silent refusal reads as a broken button, and an unlogged one hides somebody quietly testing where
   the edges are". Never the PIN that was typed. */
registry.registerType('staff.refused', { aggregate: AGG, tier: 'immediate',
  doc: 'A gate said no: a PIN nobody has (or a disabled one), or a person without the right. payload {gate, why: pin|not-allowed, empId?}. Never the PIN typed.',
  validate: function (p) { if (!isStr(p.gate, 120)) return 'gate names what was asked for'; if (p.why !== 'pin' && p.why !== 'not-allowed') return 'why is pin or not-allowed'; if (p.empId != null && !isStr(p.empId, 64)) return 'empId names the person'; return null; } });
/* @audit @permission @log — v1 doLogin (8ce455c, owner 9/10: "activity log is supposed to catch every time someone clicks a tile
   and has a successful pin entry"): a tile opened with a good PIN is written down — the person is the fact's actor, the tablet
   its station, the screen here. Never the PIN typed. Nothing folds it but the Activity log (batch counterhome, S36). */
registry.registerType('staff.signedIn', { aggregate: AGG, tier: 'immediate',
  doc: 'Someone opened a screen with a good PIN (v1 logEvent \'Signed in\'). payload {gate: the screen, in its own words}; the actor is the person. Never the PIN typed.',
  validate: function (p) { if (!isStr(p.gate, 120)) return 'gate names the screen that was opened'; if (Object.keys(p).some(function (k) { return k !== 'gate'; })) return 'a sign-in carries only the screen'; return null; } });

/* 9/26 (core/incfold.js): the fold as init / step / view, kept up to date one fact at a time — fold() below is exactly these */
const INC = {
  /* @employee @permission @fold — nobody on staff, the default role lists, no refusal yet */
  init: function () { return { byId: new Map(), employees: [], rolePerms: null, refused: [] }; },
  /* @employee @permission @fold — one fact: the role lists set whole, a refusal written down, or a person changed field by field (a cleared PIN stays cleared) */
  step: function (s, e) {
    const p = e.payload || {};
    if (e.type === 'staff.roles') { s.rolePerms = JSON.parse(JSON.stringify(p.rolePerms)); return; }
    if (e.type === 'staff.refused') { s.refused.push({ gate: p.gate, why: p.why, empId: p.empId || null, station: e.station, at: e.at }); return; }
    if (e.type !== 'employee.set') return;
    let x = s.byId.get(p.empId);
    if (!x) { x = { id: p.empId, name: '', role: 'staff', active: true, perms: {}, pin: null, rate: 0, dept: '', vacAnnual: 0, vacUsed: {}, lang: '', since: e.at }; s.byId.set(p.empId, x); s.employees.push(x); }
    const wasOff = x.active === false;
    FIELDS.forEach(function (k) { if (k in p.set) x[k] = p.set[k] == null ? (k === 'pin' ? null : x[k]) : JSON.parse(JSON.stringify(p.set[k])); });
    if ('mainStore' in p.set && p.set.mainStore != null) { x.mainStoreLog = (x.mainStoreLog || []).concat([{ store: p.set.mainStore, since: p.set.mainStoreSince || null, at: e.at || null }]); }   /* §1058: every main store set, in order — a phone shift files under the one in force when it began (aggregates/timeclock.js shiftStore) */
    if (wasOff && x.active !== false) x.reactivated = (x.reactivated || 0) + 1;   /* 11/2: each time a person is switched back on — a PIN pass names it (hub/pingrant.js passPrint), so a pass from before a switch-off never works again */
    x.changedAt = e.at;
  },
  /* @employee @permission @owner @fold — the people in the order first seen, the role lists, the refusals; a note (fresh each time) when no active owner is left */
  view: function (s) {
    const employees = s.employees, notes = [];
    if (employees.length && !employees.some(function (x) { return x.role === 'owner' && x.active !== false; })) notes.push({ kind: 'no-owner', why: 'no active owner is left — nobody can approve a discount or a void' });
    return { employees: employees, byId: s.byId, rolePerms: s.rolePerms, refused: s.refused, notes: notes };
  }
};
/* @employee @permission @fold — each person field by field (latest wins; a cleared PIN stays cleared), the role lists, the refused PINs; a note when no active owner is left */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @employee — one person by id from the staff fold, or null */
function emp(staff, id) { return (staff && staff.byId && staff.byId.get(id)) || null; }
/* 11/2 (a Custom POS skeptic, round 2): the fields that decide who may do what. The fold reads the facts in their one order (the stamps
   the tablets gave them), and a hub takes a stamp up to 5 minutes ahead — so a change dated ahead decides these over a later honest one */
const SEC_FIELDS = ['pin', 'active', 'role', 'perms'];
/* @employee @permission @fold — what a staff change will NOT decide, because a change dated later in the one order already does: [{field,
   by: that fact}] — an employee.set's PIN, on/off, role or permissions, or a staff.roles's lists; [] when it takes. facts: the staff facts so far */
function outranked(facts, e) {
  const out = []; if (!e || !e.payload) return out;
  const newest = function (ok) { let w = null; (facts || []).forEach(function (f) { if (f && f.id !== e.id && f.payload && ok(f) && hlc.compareEvents(f, e) > 0 && (!w || hlc.compareEvents(f, w) > 0)) w = f; }); return w; };
  /* a later change to the very same value leaves what e asked for in force: nothing lost (round-2 skeptic: two people switching the same person off) */
  const same = function (a, b) { return sameText(a) === sameText(b); };
  if (e.type === 'staff.roles') { const w = newest(function (f) { return f.type === 'staff.roles'; }); if (w && !same(w.payload.rolePerms, e.payload.rolePerms)) out.push({ field: 'rolePerms', by: w }); return out; }
  const p = e.payload, s = p.set; if (e.type !== 'employee.set' || !s || typeof s !== 'object') return out;
  SEC_FIELDS.forEach(function (k) {
    if (!(k in s) || (s[k] == null && k !== 'pin')) return;   /* null leaves a field as it was (a PIN set to null is cleared) */
    const w = newest(function (f) { const fs = f.type === 'employee.set' && f.payload.empId === p.empId && f.payload.set; return !!fs && typeof fs === 'object' && (k in fs) && (fs[k] != null || k === 'pin'); });
    if (w && !same(w.payload.set[k], s[k])) out.push({ field: k, by: w });
  });
  return out;
}
/* @permission @employee @hub @watchdog — 11/2 (a Custom POS skeptic, round 2): the hub's word on a staff change that a change dated later
   already decides (outranked) — null, or the alert. Admitted, it is history, and told: a tablet with its clock set ahead could otherwise keep
   an old PIN in force, or undo a switch-off, with nobody the wiser. A later change from the SAME tablet was made after this one (a tablet's
   stamps only go forward): the newer decision, honestly — not told. Here, not in hub/authority.js, since 11/2 evening: a business built from
   these files tells it in the same words (one copy). facts: the staff facts so far; staff: the fold (byId, for the names) */
function outrankedAlert(facts, e, staff) {
  const lost = outranked(facts, e).filter(function (l) { return l.by.station !== e.station; }); if (!lost.length) return null;
  const nm = function (id) { const w = id != null && staff && staff.byId ? staff.byId.get(String(id)) : null; return w ? w.name : (id != null ? String(id).slice(0, 64) : 'nobody named'); };
  const WORDS = { pin: 'PIN', active: 'on/off', role: 'role', perms: 'permissions', rolePerms: 'role lists' };
  const what = lost.map(function (l) { return WORDS[l.field] || l.field; }).join(', ');
  const whose = e.type === 'staff.roles' ? 'the shop\'s ' : nm(e.payload && e.payload.empId) + '\'s ';
  /* every tablet that outranks a field is named, with what it decides (round-2 skeptic: a PIN from one tablet and on/off from another named only the first) */
  /* and each is judged by what the hub saw (skeptic 11/2 evening): this change was made AFTER that tablet's change reached the hub, or that
     change was dated more than a minute past its own arrival — its stamp ran ahead of the hub's clock (a clock set fast: revoke it). Made
     BEFORE it arrived, by honest clocks, this change is the older one, delivered late (a tablet that was offline, or one re-offering to a
     restored hub): the later change is simply the newer decision — said, with no revoke (telling the owner to revoke an honest tablet
     and make the stale change again would put the stale value back) */
  const madeAt = Number(e.hlc && e.hlc.t) || Number(e.at) || 0;
  const byTab = {}; lost.forEach(function (l) {
    const t = String(l.by.station), b = (byTab[t] = byTab[t] || { who: nm(l.by.actor), what: [], fast: false }), arrived = Number(l.by.hubAt) || 0;
    b.what.push(WORDS[l.field] || l.field);
    if (madeAt >= arrived || (Number(l.by.hlc && l.by.hlc.t) || 0) > arrived + 60000) b.fast = true;   /* no arrival known (0): the clock wording */
  });
  const say = function (t) { return byTab[t].what.join(', ') + ' from tablet ' + t + ' (by ' + byTab[t].who + ')'; };
  const tabs = Object.keys(byTab), fast = tabs.filter(function (t) { return byTab[t].fast; }), late = tabs.filter(function (t) { return !byTab[t].fast; });
  const head = '⚠ ' + nm(e.actor) + '\'s change to ' + whose + what + ' (tablet ' + e.station + ') did not take: ';
  const lateSaid = 'it was made before, and reached the hub after, a change made later — ' + late.map(say).join('; ') + ' — so the later change is in force (a tablet that was offline, or a restored hub, delivers late)';
  const revoke = 'If that is expected (two people changed the same person at about the same time), nothing to do. If not, revoke ' + (fast.length > 1 ? 'tablets ' : 'tablet ') + fast.join(' and ') + ' (Admin → Devices), then make the change again.';
  const note = !late.length ? head + 'a change dated later is already on the hub — ' + fast.map(say).join('; ') + '. ' + revoke
    : !fast.length ? head + lateSaid + '. Make it again only if the earlier change is the one you want.'
    : head + lateSaid + '; and a change dated later was already on the hub when it was made — ' + fast.map(say).join('; ') + '. ' + revoke;
  return { key: 'staff-outranked:' + e.id, kind: 'staff-outranked', station: e.station, note: note };
}
/* @employee @fold — a value as text with every object's keys in order, so {a, b} and {b, a} read the same (perms, role lists, a PIN record) */
function sameText(v) {
  if (v === undefined) return 'undefined';
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(sameText).join(',') + ']';
  return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + sameText(v[k]); }).join(',') + '}';
}
registry.registerAggregate(AGG, { fold: fold, inc: INC, detectConflicts: function (events) { return fold(events).notes; }, describe: function (d) { return { kind: 'staff-note', note: String((d && d.why) || 'a staff question') }; },
  doc: 'Who works here and what each may do. Field by field, latest wins; never deleted (made inactive); a PIN only as a salted hash.' });
module.exports = { fold: fold, emp: emp, outranked: outranked, outrankedAlert: outrankedAlert, AGG: AGG, FIELDS: FIELDS, SEC_FIELDS: SEC_FIELDS };

});
__def("station/record.js", {}, function (module, exports, require) {
'use strict';
/* ============================================================================
 * RECORD — the tablet's one door for a fact, and the one way a kit's save reaches it (moved out of station/app.js 2026-10-31)
 * @fact @employee @station — a fact recorded under the person who authorised it, a refusal said and never thrown; a kit's facts recorded, then sent
 * ----------------------------------------------------------------------------
 * Moved here from station/app.js (owner 10/31: "the point is for all the systems to grow stronger together... and to be sure that
 * what i am sharing with people is functional because i use it daily"). The page's rec() is put() with the page's own default
 * actor (the person working the screen) and its toast; every kit's onSave is one saver(), where the page used to write the same
 * three steps out by hand at each kit (record each fact under the right person, then sync), 24 times.
 * ========================================================================== */

/* @fact @employee — records one fact on station S under actor (none: no actor on it); a refused fact goes to refused(why) and the answer is false, never a throw */
function put(S, type, key, payload, actor, refused) {
  try { S.record(type, key, payload, actor ? { actor: actor } : undefined); return true; } catch (e) { if (refused) refused(e.message); return false; }
}
/* @fact @sync @employee — a kit's onSave: who() names the person once per save, every fact goes through rec under them, then sync().
   o (each optional, each one kit's own need, named so the differences show): before(facts) runs first; stop: after a refused fact the
   rest are not recorded; then(facts) runs after the facts and before the sync; after(facts) runs after the sync; ok: the answer is
   whether every fact was recorded (a kit that raises an alarm on false asks for it) — without ok there is no answer, as before */
function saver(rec, sync, who, o) {
  o = o || {};
  return function (facts) {
    var w = who(), ok = true;
    if (o.before) o.before(facts);
    facts.forEach(function (f) { if (o.stop && !ok) return; if (!rec(f.type, f.key, f.payload, w)) ok = false; });
    if (o.then) o.then(facts);
    sync();
    if (o.after) o.after(facts);
    if (o.ok) return ok;
  };
}

module.exports = { put: put, saver: saver };

});
__def("station/views.js", {}, function (module, exports, require) {
'use strict';
/* ============================================================================
 * VIEWS — what every screen reads, folded from the tablet's facts once per new fact (moved out of station/app.js 2026-10-31)
 * @fold @render @station — each aggregate's answer over the whole log, worked out once per new fact through its follower; the screen check; fresh top-level lists
 * ----------------------------------------------------------------------------
 * Moved here from station/app.js word for word (owner 10/31: "the point is for all the systems to grow stronger together...
 * and to be sure that what i am sharing with people is functional because i use it daily"): the code Custom POS shares is the
 * code this shop runs. What the shop folds stays on its page (views(), viewsAll()); how a fold is kept, reused and checked is here.
 * The page hands in what this file used to reach for:
 *   V2           the modules by name (V2[name].fold, V2[name].AGG), with V2.incfold and V2.registry when followers are wanted
 *   log()        the tablet's log now (null before a station is open)
 *   follow       the followers' setting (the tablet keeps two checkpoints: station/app.js TABLET_FOLLOW)
 *   checkOn()    whether the screen check is on (the page's localStorage custompos-freeze-views = 1)
 *   say(why)     where a difference the screen check found is said (the console and the tablet's error log)
 *   setTimeout / clearTimeout   the page's timers, or null: without them the idle moment's work never starts by itself
 * ========================================================================== */

/* @fold @render — the folds a page reads, kept one fact at a time and reused until a fact arrives, with the screen check, over what the page hands in */
function make(o) {
  var V2 = o.V2, logOf = o.log, follow = o.follow, checkOn = o.checkOn || function () { return false; }, say = o.say || function () {},
    later = o.setTimeout || null, cancel = o.clearTimeout || null;
  var logFoldMemo = {}, follows = {}, checkMisses = [], checkNew = [];
  /* @render @fold — a page's views made once per new fact: build() runs when the log grew (or was replaced) since the last answer;
     each call gets a fresh wrapper and fresh top-level lists, so a caller that sorts or reassigns them changes nobody else's; what is
     inside is READ-ONLY (a followed fold's records are its live state) */
  function memo(build) {
    var m = { log: null, n: -1, v: null };
    return function () {
      var lg = logOf(), n = lg ? lg.size() : 0;
      if (!m.v || m.log !== lg || m.n !== n) { m = { log: lg, n: n, v: build() }; checkSay(); }
      return freshTop(m.v);
    };
  }
  /* @render @fold — one aggregate's answer over this tablet's whole log (V2[name]: 'till', 'inbox', 'textLog', 'punches' …), for
     every screen, tick and kit that used to fold all history itself: its follower's answer, or a whole fold once per new fact */
  function logFold(name) { var o = foldOnce(name); checkSay(); return freshTop(o); }
  /* @fold — one aggregate's answer over the whole log, worked out once per new fact: through its follower when the aggregate
     carries inc, else folded whole; the screen check looks it over (memoCheck) */
  function foldOnce(name) {
    var lg = logOf(), n = lg ? lg.size() : 0, k = logFoldMemo[name];
    if (!k || k.log !== lg || k.n !== n) { var fw = followerOf(name); k = logFoldMemo[name] = { log: lg, n: n, out: memoCheck(name, fw ? fw(lg) : V2[name].fold(lg ? lg.all() : []), !!fw) }; if (fw) followMaintSoon(); }
    return k.out;
  }
  var followMaintTimer = null;
  /* @fold @render — the idle moment's work for the followers (core/incfold.js maintain; lazy: no copy of a fold's state ever lands
     on a tap): 2.5 s after the last new fact, one aggregate's checkpoint per quiet moment, until none is due */
  function followMaintSoon() {
    if (typeof later !== 'function') return;
    if (followMaintTimer && cancel) cancel(followMaintTimer);
    followMaintTimer = later(function () { followMaintTimer = null;
      var ks = Object.keys(follows); for (var i = 0; i < ks.length; i++) { var f = follows[ks[i]]; if (f && typeof f.maintain === 'function' && f.maintain()) { followMaintSoon(); return; } } }, 2500);
    if (followMaintTimer && followMaintTimer.unref) followMaintTimer.unref();
  }
  /* @fold — the follower of one aggregate's fold over this tablet's log (core/incfold.js follower: fed only what the log gained
     since the last call; a replaced log, or a shorter one, starts it over), made on first use; null while the aggregate has no inc */
  function followerOf(name) {
    if (!Object.prototype.hasOwnProperty.call(follows, name)) { var m = V2[name], def = (m && m.AGG && V2.incfold && V2.registry) ? V2.registry.aggregate(m.AGG) : null; follows[name] = (def && def.inc) ? V2.incfold.follower(def.inc, m.AGG, follow) : null; }
    return follows[name];
  }
  /* @render @proof — the SCREEN CHECK (localStorage custompos-freeze-views = 1, for whoever clicks through every screen before the
     switch). A whole fold's answer is deep-frozen, so a screen that writes into what the next screen reads throws and names
     itself in the error log. A FOLLOWED fold's answer is its live state and is never frozen (the next step would throw):
     it is compared with a fresh whole fold instead — a difference is named, aggregate and all, in the error log (checkSay) —
     and the screens are handed that whole fold, deep-frozen. Off, nothing is frozen, nothing compared, nothing costs. */
  function memoCheck(name, o, followed) {
    if (!checkOn()) return o;
    if (followed) { var lg = logOf(), full = V2[name].fold(lg ? lg.all() : []), a = canonOf(o), b = canonOf(full);
      if (a !== b) { var at = 0; while (at < a.length && a[at] === b[at]) at++;
        var why = 'screen check: the ' + name + ' fold (' + V2[name].AGG + '), followed one fact at a time, differs from its whole fold at ' + (lg ? lg.size() : 0) + ' facts — char ' + at + ': followed …' + a.slice(Math.max(0, at - 40), at + 60) + ' | whole …' + b.slice(Math.max(0, at - 40), at + 60);
        checkMisses.push({ name: name, agg: V2[name].AGG, n: lg ? lg.size() : 0, why: why }); if (checkMisses.length > 50) checkMisses.shift(); checkNew.push(why); }
      o = full; }
    (function freeze(x) { if (!x || typeof x !== 'object' || Object.isFrozen(x)) return; Object.freeze(x); var t = Object.prototype.toString.call(x); if (t === '[object Map]' || t === '[object Set]') x.forEach(function (y) { freeze(y); }); else Object.keys(x).forEach(function (k) { freeze(x[k]); }); })(o);
    return o;
  }
  /* @proof @error — the screen check's differences said once each, after the memo holds the answer (the page's say: the console,
     and the tablet's error log, 🩹 Errors) */
  function checkSay() { if (!checkNew.length) return; var said = checkNew.splice(0); said.forEach(function (w) { say(w); }); }
  return { memo: memo, logFold: logFold, foldOnce: foldOnce, followerOf: followerOf, checkSay: checkSay, follows: follows, misses: checkMisses };
}
/* @proof — a fold's answer as one text for the screen check: Maps and Sets with their order (from any window), undefined kept apart */
function canonOf(v) { return JSON.stringify(v, function (k, x) { var t = Object.prototype.toString.call(x); if (t === '[object Map]') return { __map: Array.from(x.entries()) }; if (t === '[object Set]') return { __set: Array.from(x.values()) }; return x === undefined ? '__undefined' : x; }); }
/* @render — a fold's answer with its own top-level lists (what is inside them is shared, and read-only) */
function freshTop(o) { if (Array.isArray(o)) return o.slice(); if (!o || typeof o !== 'object') return o; var c = {}; Object.keys(o).forEach(function (k) { c[k] = Array.isArray(o[k]) ? o[k].slice() : o[k]; }); return c; }

module.exports = { make: make, canonOf: canonOf, freshTop: freshTop };

});
__def("modules/define.js", {"../core/registry":"core/registry.js"}, function (module, exports, require) {
/* @facts @module — THE MODULE CONTRACT (docs/V2-MODULAR-IMPORT.md, Part 3): defineModule() checks one module's manifest and registers
   its fact types; assemble() puts a set of modules together and hands the hub ONE judge of who may write what.
   This repo's own file.

   A module names, for each fact type it owns:
     validate   the shape, judged on every fact ever written (law 1: it may only widen after a release)
     admit      optional policy, judged on NEW facts only (the place for anything that may change)
     authority  who may write it:
                  'any'             any enrolled device (a fact about no one in particular)
                  'self'            only the person the fact is about (payload[self], default 'staffId')
                  'self-or:<right>' that person, an owner, or someone holding <right>
                  'needs:<right>'   an owner, or someone holding <right>
                  'owner'           an owner only
                  'hub-only'        only the hub's own stations (opts.trusted) — never a tablet
     pin        true: the hub must also hold a PIN check it made itself for that person on that tablet (a grant), not just the tablet's word.
                The grants ride with a send as the origin shop's do: bundle.grants = { personId: grant }, and opts.grantCheck is
                facts/hub/pingrant.js verify(grant, station, person, at) → null | why (imported, the shop's own file)
     late       optional true, only with 'self' or 'self-or' and no pin: a person's fact about their own work is taken from somebody who has been switched off too: a tablet that was out of touch brings what
                they did (an order rung, cash in the drawer). It is work done, not a permission: refusing it only loses it, and the page is what locks them out
     rule       optional (p, who, staff, e) → null | reason: the module's own extra rule, run after the authority passes — it can only refuse more
     tell       optional (e, staff, bundle) → null | {note, key?, kind?, station?}: the fact is ADMITTED and a person is told (the hub's
                alerts, as the origin shop's hub does: {alert}) — run last, only on a fact every rule above admitted, and told only once the
                hub admits it (its clock check comes after). It never refuses; one that throws, or answers with no note, is told as a
                'tell-fault', never a refusal. A missing key is made per fact (tell:<module>:<fact id>)
   A rule's refusal is always words: one that refuses with an Error or an object is turned into words, never read as "admit".
   A type an imported aggregate already registered is ADOPTED ({ adopt: true, authority, pin }): the module gives it authority and
   leaves its validator and fold as imported.

   The judge reads the person from the fact's actor (hashed into the fact, so it cannot be swapped after) and their rights from the
   module that provides `staff` (its staff(master, staged) → { byId: Map, isOwner(who), can(who, right) }, and optionally abilities() → the
   rights a person here can be given, which every module's rights must be among). A hub with no staff yet
   (a brand-new shop) admits, so its first owner can be written; from the first staff fact on, every rule applies.
   Said plainly, as the origin shop says it: the hub cannot tell who is HOLDING a tablet. A person's name on a fact is what that tablet
   put there. The hub-checked PIN (pin: true) and an instant revoke are the defence for the facts that matter, not a guarantee. */
'use strict';
const registry = require('../core/registry');

const NAME = /^[a-z][a-z0-9-]{0,39}$/;
const TYPE = /^[a-z][a-zA-Z0-9]*\.[a-z][a-zA-Z0-9.]*$/;
const RIGHT = /^[a-z][a-z0-9-]{0,39}$/;
const KINDS = ['any', 'self', 'self-or', 'needs', 'owner', 'hub-only'];

/* @facts @module — an authority string, parsed: {kind, right} — or throws, naming the module and type */
function parseAuthority(a, where) {
  const s = String(a || ''), i = s.indexOf(':'), kind = i < 0 ? s : s.slice(0, i), right = i < 0 ? null : s.slice(i + 1);
  if (KINDS.indexOf(kind) < 0) throw new Error(where + ': authority "' + s + '" is not one of ' + KINDS.join(', ') + ' (with :<right> for self-or and needs)');
  if ((kind === 'self-or' || kind === 'needs') !== !!right) throw new Error(where + ': authority "' + s + '" — self-or and needs take a right (self-or:payroll), the others take none');
  if (right && !RIGHT.test(right)) throw new Error(where + ': the right "' + right + '" is not a short lower-case word');
  /* skeptic 11/1: "constructor" fits the word rule, and every person has it (can() reads perms[right] off a plain object) — the same refusal
     core/staff.js addAbility makes */
  if (right && right in {}) throw new Error(where + ': the right "' + right + '" is a name every object already has — everyone would hold it');
  return { kind: kind, right: right };
}

/* @facts @module — one module's manifest, checked; its own fact types registered (adopted ones left as imported). Returns it frozen. */
function defineModule(m) {
  if (!m || typeof m !== 'object') throw new Error('defineModule needs a manifest');
  if (!NAME.test(String(m.name || ''))) throw new Error('a module needs a short lower-case name (got ' + JSON.stringify(m.name) + ')');
  const at = 'module ' + m.name;
  if (!(Number.isSafeInteger(m.version) && m.version > 0)) throw new Error(at + ': version is a whole number from 1');
  const requires = Array.isArray(m.requires) ? m.requires.slice() : [];
  requires.forEach(function (r) { if (!NAME.test(String(r))) throw new Error(at + ': requires names a module by its name (got ' + JSON.stringify(r) + ')'); });
  const facts = m.facts || {}, types = Object.keys(facts);
  if (!types.length && !m.provides) throw new Error(at + ': a module owns at least one fact type or provides something');
  const agg = m.aggregate || null;
  if (types.some(function (t) { return !facts[t].adopt; }) && !(agg && NAME.test(String(agg.name || '')) && typeof agg.fold === 'function')) throw new Error(at + ': its own fact types need an aggregate { name, fold }');
  const prefixes = new Set();
  const rules = {};
  types.forEach(function (t) {
    const f = facts[t], where = at + ' · ' + t;
    if (!TYPE.test(t)) throw new Error(where + ': a fact type is prefix.verb (clock.in)');
    prefixes.add(t.split('.')[0]);
    const a = parseAuthority(f.authority, where);
    if (f.pin && (a.kind === 'any' || a.kind === 'hub-only')) throw new Error(where + ': a hub-checked PIN needs a person to check — not with "' + a.kind + '"');
    if (f.late != null && (f.late !== true || (a.kind !== 'self' && a.kind !== 'self-or') || f.pin)) throw new Error(where + ': late is true, for a fact a person writes about their own work, with no PIN — or absent');
    if (f.rule != null && typeof f.rule !== 'function') throw new Error(where + ': rule is a function (p, who, staff, e, held) → null | reason, or absent');
    if (f.tell != null && typeof f.tell !== 'function') throw new Error(where + ': tell is a function (e, staff, bundle) → null | alert, or absent');
    if (f.tell && (a.kind === 'any' || a.kind === 'hub-only')) throw new Error(where + ': tell reads the person — not with "' + a.kind + '"');
    rules[t] = { kind: a.kind, right: a.right, pin: !!f.pin, late: !!f.late, self: f.self || 'staffId', rule: f.rule || null, tell: f.tell || null, module: m.name };
    if (f.adopt) { if (!registry.knows(t)) throw new Error(where + ': adopt names a type nobody registered'); return; }
    if (typeof f.validate !== 'function') throw new Error(where + ': validate(payload) → null | reason is required (law 7: validate at the door)');
    if (f.admit != null && typeof f.admit !== 'function') throw new Error(where + ': admit is a function or absent');
    if (registry.knows(t)) throw new Error(where + ': already registered — a type has one home');
  });
  /* law 6: one aggregate reads only its own prefixes — every own type shares the aggregate, and no prefix is another module's */
  const needsConfig = {};
  Object.keys(m.needsConfig || {}).forEach(function (k) { const d = m.needsConfig[k]; if (d === undefined) throw new Error(at + ': needsConfig.' + k + ' has no default (every setting a module reads ships with a safe default)'); needsConfig[k] = d; });
  if (agg && !registry.aggregate(agg.name)) registry.registerAggregate(agg.name, { fold: agg.fold, inc: agg.inc, doc: agg.doc || (m.name + ' — ' + types.join(', ')) });
  types.forEach(function (t) {
    const f = facts[t]; if (f.adopt) return;
    registry.registerType(t, { aggregate: agg.name, tier: f.tier || 'immediate', effects: [], validate: f.validate, admit: f.admit || null, creates: f.creates || [], doc: f.doc || (m.name + ': ' + t) });
  });
  return Object.freeze({ name: m.name, version: m.version, layer: m.layer || 'operations', requires: requires, rules: rules, prefixes: Array.from(prefixes),
    aggregate: agg ? agg.name : null, views: m.views || {}, needsConfig: needsConfig, provides: m.provides || {}, hubServices: m.hubServices || [] });
}

/* @facts @module @permission — a module rule's refusal, always as words: the hub reads an object verdict as "admit (and tell)", so a rule
   that refused with an Error or an object would have let the fact in (skeptic 11/2 evening) */
function refusal(why, r, e) {
  if (typeof why === 'string') return why;
  return 'the ' + r.module + ' module\'s rule refused this ' + e.type + (why && typeof why.message === 'string' ? ' (' + said(why) + ')' : '');
}
/* @facts @error — a thrown thing as short text, never throwing itself (a value whose message or text throws is said as such) */
function said(x) { try { return String((x && x.message) || x).slice(0, 160); } catch (y) { return 'an error that cannot be shown'; } }
/* @facts @module @watchdog — a tell's answer as one alert the hub can keep, or null: words to say (note) are required; the key is made per
   fact when the module gives none (the hub keeps one alert per key — a keyless one would have hidden every later keyless one), and the
   kind and station are filled in (skeptic 11/2 evening). An answer with nothing to say is a fault in the module, told as one — never dropped */
function alertOf(t, r, e) {
  if (!t) return null;
  if (typeof t !== 'object' || Array.isArray(t) || typeof t.note !== 'string' || !t.note) return { key: 'tell-fault:' + e.id, kind: 'tell-fault', station: e.station, note: '⚠ The ' + r.module + ' module\'s check on a ' + e.type + ' from ' + e.station + ' answered with nothing to say — the fact was admitted. Tell whoever looks after that module.' };
  return { key: typeof t.key === 'string' && t.key ? t.key : 'tell:' + r.module + ':' + e.id, kind: typeof t.kind === 'string' && t.kind ? t.kind : 'tell', station: typeof t.station === 'string' && t.station ? t.station : e.station, note: t.note };
}

/* @facts @module @permission — a set of modules, put together: requires closed, every type judged once, ONE staff source; → {rules, pinChecked, judge, config} */
function assemble(mods, opts) {
  opts = opts || {};
  const byName = new Map(), rules = {};
  mods.forEach(function (m) { if (byName.has(m.name)) throw new Error('module ' + m.name + ' is listed twice'); byName.set(m.name, m); });
  mods.forEach(function (m) { m.requires.forEach(function (r) { if (!byName.has(r)) throw new Error('module ' + m.name + ' requires ' + r + ', which is not in this build'); }); });
  mods.forEach(function (m) { Object.keys(m.rules).forEach(function (t) { if (rules[t]) throw new Error(t + ' is claimed by both ' + rules[t].module + ' and ' + m.name); rules[t] = m.rules[t]; }); });
  const staffers = mods.filter(function (m) { return typeof m.provides.staff === 'function'; });
  if (staffers.length > 1) throw new Error('two modules provide staff (' + staffers.map(function (m) { return m.name; }).join(', ') + ') — the hub needs one list of people');
  const needPeople = Object.keys(rules).filter(function (t) { return ['self', 'self-or', 'needs', 'owner'].indexOf(rules[t].kind) >= 0; });
  if (needPeople.length && !staffers.length) throw new Error('these facts name a person, but no module provides staff: ' + needPeople.join(', '));
  const staffOf = staffers.length ? staffers[0].provides.staff : null;
  const firstOk = staffers.length && typeof staffers[0].provides.firstOk === 'function' ? staffers[0].provides.firstOk : null;   /* what a brand-new shop's first fact must be */
  /* a right no person can ever be given is a mistake found at start, not a rule only owners pass (skeptic 11/1): when the staff module says
     which abilities this business has (core/abilities.js, and what modules add), every right a module names must be one of them */
  const abilities = staffers.length && typeof staffers[0].provides.abilities === 'function' ? staffers[0].provides.abilities() : null;
  if (abilities) Object.keys(rules).forEach(function (t) { const r = rules[t].right; if (r && abilities.indexOf(r) < 0) throw new Error(t + ' (module ' + rules[t].module + ') names the right "' + r + '", which is not among this business\'s abilities (core/abilities.js, or a module\'s staff.addAbility)'); });
  const trusted = opts.trusted || ['hub-services'];
  const grantCheck = typeof opts.grantCheck === 'function' ? opts.grantCheck : null;
  const pinChecked = Object.keys(rules).filter(function (t) { return rules[t].pin; });
  if (pinChecked.length && !grantCheck && !opts.noPins) throw new Error('these facts need a PIN the hub checks, but no grant check was given: ' + pinChecked.join(', '));
  const config = {}; mods.forEach(function (m) { Object.assign(config, m.needsConfig); });

  /* @facts @permission — the verdict on one fact: null (admit), why it is refused, or {alert} (admit, and a person is told) */
  function judge(e, master, staged, bundle) {
    const r = rules[e.type];
    /* a registered type no module in THIS hub claims is refused: a hub runs the rules it was given, it never fails open (stage-2
       review: a hub built from some modules left the others' privileged types unjudged) */
    if (!r) return 'no module in this hub owns a ' + e.type;
    if (r.kind === 'hub-only') return trusted.indexOf(e.station) >= 0 ? null : 'only the hub writes a ' + e.type;
    if (trusted.indexOf(e.station) >= 0) return null;
    /* a fact any device may write has no person to judge, but its module may still refuse it (so many an hour) */
    const held = { master: master || [], staged: staged || [] };
    if (r.kind === 'any') { if (!r.rule) return null; let no = null; try { no = r.rule(e.payload || {}, null, null, e, held); } catch (x) { no = 'the ' + r.module + ' module\'s rule failed on this ' + e.type; } return no ? refusal(no, r, e) : null; }
    const staff = staffOf(master || [], staged || []);
    /* a brand-new shop: nobody to judge by yet — but its first fact must be what the staff module says a shop starts with (its owner),
       or nobody could ever be made an owner afterwards (stage-2 review) */
    if (!staff.byId.size) return (firstOk && !firstOk(e)) ? 'a new shop starts with its owner (an active owner, written first)' : null;
    const who = e.actor != null ? staff.byId.get(String(e.actor)) : null;
    if (!who) return 'a ' + e.type + ' must name an active person (actor), and ' + (e.actor == null ? 'it names no one' : 'that person is not on staff');
    if (who.active === false && !(r.late && String((e.payload || {})[r.self]) === String(who.id))) return who.name + ' is not active';
    const p = e.payload || {}, owner = staff.isOwner(who);
    let why = null;
    if (r.kind === 'owner' && !owner) why = 'only an owner may write a ' + e.type;
    else if (r.kind === 'needs' && !owner && !staff.can(who, r.right)) why = who.name + ' does not have "' + r.right + '"';
    else if (r.kind === 'self' && String(p[r.self]) !== String(who.id)) why = who.name + ' may write a ' + e.type + ' only about themselves';
    else if (r.kind === 'self-or' && String(p[r.self]) !== String(who.id) && !owner && !staff.can(who, r.right)) why = who.name + ' may write only their own (another person\'s needs "' + r.right + '")';
    if (why) return why;
    /* the module's own extra rule: it may only refuse more — and a rule that throws refuses THIS fact only (closed, never open; never the
       whole send, which would wedge the tablet resending it) */
    const ask = function (h) { try { return r.rule(p, who, staff, e, h); } catch (x) { return 'the ' + r.module + ' module\'s rule failed on this ' + e.type; } }; let late = null;
    if (r.rule) {
      why = ask(held);
      /* again: the station says that a hub had taken this fact before (refused.js, once). So this hub was put back to an older copy, and may hear it after what came later: the rule is asked once more, and does not ask
         what was due just then. Only where that makes the difference, and a person is told each time */
      if (why && bundle && Array.isArray(bundle.again) && bundle.again.indexOf(e.id) >= 0 && !ask(Object.assign({}, held, { again: true }))) { late = { key: 'again:' + e.id, kind: 'again', station: e.station, note: 'Station ' + e.station + ' gave back a ' + e.type + ' which this hub had lost (put back to an older copy?). It was taken, though by now the hub would say: ' + said(refusal(why, r, e)) + '. Compare that day\'s checks.' }; why = null; }
      if (why) return refusal(why, r, e);
    }
    /* the PIN the hub checked: the send's grant for this person, judged as the origin shop's hub judges it (hub/authority.js) — signed by
       this hub, for this tablet and this person, for a fact done before it ended, and sent within its grace; and earned with the PIN this
       person has NOW (who: a changed PIN or an inactive person ends every pass made before — the shop's df9fc814) */
    if (r.pin && grantCheck) {
      const gs = (bundle && bundle.grants && typeof bundle.grants === 'object' && !Array.isArray(bundle.grants)) ? bundle.grants : {}, id = String(who.id);
      const bad = grantCheck(Object.prototype.hasOwnProperty.call(gs, id) ? gs[id] : null, e.station, id, e.at, who);
      if (bad) return 'a ' + e.type + ' needs ' + who.name + '\'s PIN checked by the hub (' + bad + ') — ' + who.name + ' enters it again on this tablet';
    }
    /* the module's own telling, on a fact every rule admitted: it stays admitted, and a person is told (the origin shop's {alert}) — a tell
       that throws is told as well, never turned into a refusal (that would wedge the tablet resending it) */
    if (r.tell) {
      let told = null;
      try { told = r.tell(e, staff, bundle); } catch (x) { told = { key: 'tell-fault:' + e.id, kind: 'tell-fault', note: '⚠ The hub could not run the ' + r.module + ' module\'s check on a ' + e.type + ' from ' + e.station + ' (' + said(x) + ') — it was admitted unchecked.' }; }
      const a = alertOf(told, r, e);
      if (a) return { alert: a };
    }
    return late ? { alert: late } : null;
  }
  return { rules: rules, pinChecked: pinChecked, judge: judge, config: config, modules: mods.map(function (m) { return m.name; }) };
}

module.exports = { defineModule: defineModule, assemble: assemble, parseAuthority: parseAuthority };

});
__def("modules/staff.js", {"./define":"modules/define.js","../core/staff":"core/staff.js","../aggregates/staff":"aggregates/staff.js"}, function (module, exports, require) {
/* @facts @module @permission — THE STAFF MODULE: who works here, what each may do and the PIN that proves it is them — the origin shop's
   own staff files (imported, unedited) given this repo's module shape, so the hub judges every person-naming fact by ONE list of people.
   This repo's own file, and a thin one (docs/V2-MODULAR-IMPORT.md Part 3b, rollout step 4). What is the shop's, imported:
     facts/aggregates/staff.js   the facts and their fold: employee.set (field by field, latest wins, never deleted; a PIN only as a salted
                                 hash), staff.roles (what each role may do, set whole), staff.refused, staff.signedIn
     facts/core/staff.js         the rules: roles, can() (the owner always, then the person's own override, then the role's list), PINs
                                 (PBKDF2-SHA256, the same bytes in a browser and in Node), PIN_CHECKED (the facts the hub PIN-checks)
     facts/core/abilities.js     THE BUSINESS'S OWN FILE (yours): the abilities a person may be given and each role's defaults — the first
                                 import brings the origin shop's list as a working start; edit it, no later import writes over it
     facts/hub/pingrant.js       the PIN the hub checks: a signed 30-minute pass for one person on one tablet
   What this file adds is the shop's hub rules in this repo's module shape (the shop keeps them in its own hub/authority.js):
     employee.set   that person (their own PIN, time slip and language only), an owner, or someone holding "employees" — and only an
                    owner makes or changes an owner; the shop always keeps an active owner
     staff.roles    an owner, or someone holding "employees"
     both           with a PIN the hub checked (core/staff.js PIN_CHECKED), as at the shop; and one that a change dated later already
                    decides is admitted and TOLD (staff-outranked, the shop's own words), never silent
     staff.refused, staff.signedIn   any enrolled tablet (the shop's hub admits them from any tablet: they record a gate, never a change)
   A brand-new shop with nobody on staff admits its first fact only if it is its owner (define.js asks firstOk). */
'use strict';
const { defineModule } = require('./define');
const S = require('../core/staff');
const AGG = require('../aggregates/staff');   /* registers employee.set, staff.roles, staff.refused, staff.signedIn */

const SELF_FIELDS = ['pin', 'printSlip', 'lang'];   /* the shop's own list (hub/authority.js): what a person may change about themselves */

/* @facts @permission @employee @owner — employee.set, after self-or:employees passed: owners, a person's own few fields, and never the last active owner */
function employeeRule(p, who, staff) {
  const s = (p.set && typeof p.set === 'object') ? p.set : {}, ks = Object.keys(s), target = staff.byId.get(p.empId) || null;
  if ((s.role === 'owner' || (target && target.role === 'owner')) && !S.isOwner(who)) return 'only an owner makes or changes an owner';
  if (String(p.empId) === String(who.id) && !staff.can(who, 'employees') && ks.some(function (k) { return SELF_FIELDS.indexOf(k) < 0; })) return who.name + ' may change only their own PIN, time slip and language';
  /* the shop always keeps an active owner: its tablets refuse it (core/staff.js employeeSaveCheck) and its fold says so after the fact; here
     the hub refuses it too (stage-2 review: without this nobody could ever make an owner again). A null role or active leaves the field
     as it was (the shop's fold), so only a real other role, or active false, counts */
  if (target && target.role === 'owner' && target.active !== false && ((s.role != null && s.role !== 'owner') || s.active === false)) {
    const others = staff.employees.filter(function (x) { return x.id !== target.id && x.role === 'owner' && x.active !== false; }).length;
    if (!others) return 'the shop must keep an active owner — make someone else an owner first';
  }
  return null;
}
/* @facts @employee — what a brand-new shop's first fact must be: its owner, active (define.js asks before anyone is on staff) */
function firstOk(e) { const s = e && e.type === 'employee.set' && e.payload && e.payload.set; return !!(s && s.role === 'owner' && s.active !== false); }

/* the hub reads the list often (every person-naming fact): the staff facts already read are kept, and only new ones are added. Only the two
   types that change what the judge reads (people and the role lists) are kept: staff.refused and staff.signedIn change neither, and any
   tablet may write them. Skeptic 11/1: with them kept and laid on top, one tablet flooded staff.refused, then sent one staff.signedIn and
   999 facts, and the hub folded every staff fact again for each of them — about 20 s with every tablet waiting. A send's own staff changes
   are folded once per change it adds (the `top` memo), never once per fact judged. */
const CHANGES = { 'employee.set': 1, 'staff.roles': 1 };
const memo = { seen: 0, facts: [], first: null, view: null, n: -1, top: null };
/* @facts @fold @permission — the staff list as the hub judges by it: the shop's fold of its facts so far, with this send's own laid on top */
function staffNow(master, staged) {
  if (master.length < memo.seen || (master.length && memo.first !== master[0])) { memo.seen = 0; memo.facts = []; memo.n = -1; memo.first = master[0] || null; memo.top = null; }
  for (; memo.seen < master.length; memo.seen++) { const m = master[memo.seen]; if (CHANGES[m.type]) memo.facts.push(m); }
  const mine = (staged || []).filter(function (x) { return CHANGES[x.type]; });
  let view;
  if (mine.length) {
    const key = memo.facts.length + '|' + mine.length + '|' + mine[mine.length - 1].id;
    if (!memo.top || memo.top.key !== key) memo.top = { key: key, view: AGG.fold(memo.facts.concat(mine)) };
    view = memo.top.view;
  } else { if (memo.n !== memo.facts.length) { memo.view = AGG.fold(memo.facts); memo.n = memo.facts.length; } view = memo.view; }
  return { byId: view.byId, employees: view.employees, rolePerms: view.rolePerms, isOwner: S.isOwner, can: function (who, right) { return S.can(who, right, view.rolePerms); } };
}

/* @facts @permission @employee @watchdog — a change to a person's PIN, on/off, role or permissions (or the role lists) that a change dated
   later already decides: admitted, and said (the shop's 56c2967f, its words: aggregates/staff.js outrankedAlert, imported). A tablet with its
   clock set ahead could otherwise keep an old PIN in force, or undo a switch-off, with nobody the wiser. The staff facts so far are the ones
   staffNow just read (define.js asks for the staff before it tells); a send re-offering what a restored hub lost (lost > 0) comes back in
   the tablet's order, not the order made, so it is never told as outranked — as at the shop */
function outrankedTell(e, staff, bundle) { return (bundle && bundle.lost > 0) ? null : AGG.outrankedAlert(memo.facts, e, staff); }

/* @fact @permission — the shop's list of facts its hub PIN-checks decides which of these need a pass, so the two can never disagree */
const pinned = function (t) { return S.PIN_CHECKED.indexOf(t) >= 0; };
const STAFF = defineModule({
  name: 'staff', version: 3, layer: 'core',
  facts: {
    'employee.set': { adopt: true, authority: 'self-or:employees', self: 'empId', pin: pinned('employee.set'), rule: employeeRule, tell: outrankedTell },
    'staff.roles': { adopt: true, authority: 'needs:employees', pin: pinned('staff.roles'), tell: outrankedTell },
    'staff.refused': { adopt: true, authority: 'any' },
    'staff.signedIn': { adopt: true, authority: 'any' }
  },
  views: { list: function (facts) { return AGG.fold(facts); } },
  provides: { staff: staffNow, firstOk: firstOk, abilities: function () { return S.ABILITY_KEYS.slice(); } }
});

/* @facts @permission — may this person do this, by a staff fold's role lists (the owner always, then their own override, then the role) */
function can(who, right, view) { return S.can(who, right, view && view.rolePerms); }

module.exports = { STAFF: STAFF, fold: AGG.fold, can: can, isOwner: S.isOwner, rules: S, employeeRule: employeeRule,
  pinRecord: S.pinRecord, pinRecordSync: S.pinRecordSync, empByPin: S.empByPin, pinValid: S.pinValid, pinText: S.pinText, ABILITIES: S.ABILITIES };

});
__def("modules/timeclock.js", {"./define":"modules/define.js","../aggregates/timeclock":"aggregates/timeclock.js"}, function (module, exports, require) {
/* @facts @module @timeclock — THE TIME CLOCK MODULE: clock-ins and clock-outs every station shares, breaks, and the corrections a
   manager makes, as facts (docs/V2-MODULAR-IMPORT.md, Part 3's worked example). This repo's own file.
   What comes from the engine: the clock.* types and their fold (facts/aggregates/timeclock.js, imported) — which clock-out closes which
   shift, orphans kept visible, a real punch always outranking an automatic close, both sides of a genuine dispute kept. This module
   ADOPTS those types and gives each its authority:
     clock.in, clock.out            the person themselves, an owner, or someone with "payroll" — and NO PIN check by the hub: nobody is
                                    ever kept off the clock because the internet is down
     clock.edit, clock.void, clock.manual   "payroll" (or an owner) AND a PIN the hub checked (facts/modules/pingrant.js)
     clock.autoclose                the hub only
   What Custom POS adds: unpaid breaks (break.start / break.end, the same authority as a punch), the wage a clock-in already written
   carries (no tablet writes one since 11/1 — wageRule; a shift with none reads null, so the person's wage applies), and a COMPAT PROJECTION: punches(facts, staff) rebuilds DB.punches' exact shape from the facts, so the
   existing tip-pool, labor-cost and report code reads shared punches without being rewritten first. */
'use strict';
const { defineModule } = require('./define');
const TC = require('../aggregates/timeclock');

/* @fact @validate — a real moment in milliseconds */
const isMs = function (v) { return typeof v === 'number' && Number.isFinite(v) && v > 0; };
/* @facts @timeclock — why a break fact is malformed, or null */
function vBreak(p) { if (typeof p.empId !== 'string' || !p.empId) return 'empId names the person'; if (typeof p.shiftId !== 'string' || !p.shiftId) return 'a break names its shift'; return isMs(p.at) ? null : 'at is a real time'; }
/* @facts @fold @timeclock — breaks by shift: { byShift: { shiftId: [{start, end|null}] } }; an end closes that shift's open break; a fix
   puts what somebody with the payroll right says in the place of all of them. said: the end was only told later, and when */
function foldBreaks(evs) {
  /* stage-2 review: a plain {} let a fact naming shift "constructor" break every device's fold for good (facts are forever); a map with no
     prototype cannot be poisoned. The facts go in the order they were made (their hybrid clock), not by the time a tablet wrote in them,
     and an end written a moment before its start (a skewed tablet) closes the break at its start instead of leaving it open forever. */
  const byShift = Object.create(null), at = function (e) { return e.hlc ? [e.hlc.t || 0, e.hlc.c || 0] : [e.payload.at, 0]; };
  evs.slice().sort(function (a, b) { const x = at(a), y = at(b); return (x[0] - y[0]) || (x[1] - y[1]) || String(a.id).localeCompare(String(b.id)); }).forEach(function (e) {
    if (e.type !== 'break.start' && e.type !== 'break.end' && e.type !== 'break.fix') return;
    const p = e.payload, list = byShift[p.shiftId] = byShift[p.shiftId] || [];
    if (e.type === 'break.fix') byShift[p.shiftId] = p.breaks.map(function (b) { return { start: b.start, end: b.end }; });
    else if (e.type === 'break.start') { if (!list.some(function (b) { return b.end == null; })) list.push({ start: p.at, end: null }); }
    else if (e.type === 'break.end') { const open = list.filter(function (b) { return b.end == null; })[0]; if (open) { open.end = Math.max(p.at, open.start); if (e.at - p.at > 600000) open.said = e.at; } }
  });
  return { byShift: byShift };
}
/* a shift id a break may name: an event id (station/…), as every clock-in's is — judged on NEW facts only (law 1). The station part is the
   hub's own rule for a station name (any text but "/", 1 to 64 characters): skeptic 11/1 found a device the hub enrolled as "Front Counter"
   could clock in and out but never start a break, because this allowed no space */
const SHIFT_ID = /^[^/]{1,64}\/[A-Za-z0-9_.:-]{1,128}$/;
/* @facts @timeclock — a new break must name a real-looking shift id */
function admitBreak(p) { return SHIFT_ID.test(String(p.shiftId)) ? null : 'a break names its shift by the clock-in\'s id'; }
/* @facts @timeclock @payroll — a wage on a clock-in is a pay figure, and a clock-in is never PIN-checked (nobody is kept off the clock), so
   no tablet writes one: the person's wage from setup applies, as the app has sent none since the stage-2 review. Skeptic 11/1: a lost
   tablet's key could put any wage on a punch by naming the owner, while the same figure as a rate (employee.set) needs "employees" and
   the owner's PIN checked by the hub. A punch the hub writes itself is not judged here. */
function wageRule(p) { return p.wage != null ? 'a clock-in carries no wage from a tablet — a pay rate is set on the person (employee.set), with a PIN the hub checked' : null; }

/* @facts @timeclock — local HH:MM, as the clock station shows the wall clock */
function hm(ms) { return new Date(ms).toTimeString().slice(0, 5); }
/* @facts @timeclock @payroll — DB.punches' exact shape from the facts: [{staffId, name, in, inTs, out, outTs, breaks:[{start,startTs,end,endTs}], wage}].
   staff: { byId } (the staff module's list) for names; a voided shift never pays, so it is left out, as DB.punches never held one.
   ids (optional, rollout step 5): a Map this fills with each punch → its shift's id (the clock-in fact's), for the clock kit's adapter
   (pos.html clockKitFor), which names the shift a clock-out or a break belongs to; the punch itself keeps DB.punches' exact shape. */
function punches(facts, staff, ids) {
  const clock = facts.filter(function (e) { return /^clock\./.test(e.type); });
  const view = TC.fold(clock), src = new Map(); clock.forEach(function (e) { if (e.type === 'clock.in' || e.type === 'clock.manual') src.set(e.id, e); });
  /* a break names the clock-in its tablet saw open; a second clock-in from a tablet that had not yet seen the first is an extra tap of the
     same shift (the engine's fold, extraIns), so each break is folded under the shift its clock-in belongs to — skeptic 11/1: a break named
     after the extra tap vanished from the punches and was paid as worked time (a start and its end may name different taps) */
  const shiftOf = new Map(); (view.shifts || []).forEach(function (s) { shiftOf.set(s.id, s.id); (s.extraIns || []).forEach(function (t) { if (t && t.id) shiftOf.set(t.id, s.id); }); });
  const brk = foldBreaks(facts.filter(function (e) { return /^break\./.test(e.type); }).map(function (e) {
    const to = shiftOf.get(e.payload.shiftId); return (to && to !== e.payload.shiftId) ? Object.assign({}, e, { payload: Object.assign({}, e.payload, { shiftId: to }) }) : e; }));
  const byId = (staff && staff.byId) || new Map();
  /* a very long shift: what the person said about when they left goes with their clock-out; a change made for them says who, why and what it was before, and whether they signed it (a change without a reason is from before this, and reads as it always did) */
  const said = new Map(), edits = new Map(), signed = new Map(), owner = new Map(), outs = new Map(); (view.shifts || []).forEach(function (s) { owner.set(s.id, String(s.empId)); });
  facts.forEach(function (e) { const p = e.payload, sid = p.shiftId && (shiftOf.get(p.shiftId) || p.shiftId); if (e.type === 'clock.out') outs.set(e.id, e); if (sid && owner.get(sid) !== String(p.empId)) return;   /* a fact that names somebody else than whose shift it is says nothing about it */
    if (e.type === 'clock.out' && p.said && sid) said.set(sid, p.said); else if (e.type === 'clock.edit' && typeof p.why === 'string') edits.set(sid, e); else if (e.type === 'hours.signed') signed.set(p.edit + '|' + p.empId, p); });
  return (view.shifts || []).filter(function (s) { return s.status !== 'void' && !s.voided; }).map(function (s) {
    /* the wage written at punch time; none written is null (not 0), so pos.html falls back to the person's wage as DB.punches always did — a 0 would cost the shift nothing (10/31: the history fixture caught a manual shift costed at $0) */
    const who = byId.get(String(s.empId)), from = src.get(s.id), wage = from && typeof from.payload.wage === 'number' ? from.payload.wage : null;
    const out = s.out != null ? s.out : null;
    /* a break ends no later than its shift: a closed shift with a break never ended would count as on break until NOW, and pos.html's
       paid time (clocked minus breaks, floored at 0) would fall to nothing (stage-2 review) */
    const cap = function (t) { return out != null ? Math.min(t, out) : t; };
    const row = { staffId: s.empId, name: who ? who.name : String(s.empId), in: hm(s.in), inTs: s.in, out: out != null ? hm(out) : null, outTs: out,
      breaks: (brk.byShift[s.id] || []).map(function (b) { const st = cap(b.start), en = b.end != null ? cap(b.end) : (out != null ? out : null); return { start: hm(st), startTs: st, end: en != null ? hm(en) : null, endTs: en }; }), wage: wage };
    if (said.has(s.id)) row.said = said.get(s.id);
    /* any clock-out that says, or was written, more than fourteen hours after they came keeps the shift on the list, whichever one counts now */
    if (s.closes.some(function (c) { const o = outs.get(c.id), end = o ? Math.max(o.payload.at, o.at || 0) : 0; return o && (s.in >= HOURS_FROM || o.payload.at >= HOURS_FROM) && end - s.in > LONG_SHIFT; })) row.long = true;
    const fx = edits.get(s.id); if (fx) { const by = byId.get(String(fx.actor)), sg = signed.get(fx.id + '|' + s.empId), own = s.closes.filter(function (c) { return c.kind !== 'edit'; }).pop();
      row.fix = { id: fx.id, by: by ? by.name : String(fx.actor), why: String(fx.payload.why || ''), ts: fx.at, in: from ? (from.payload.at != null ? from.payload.at : from.payload.in) : s.in, out: own ? own.at : null }; if (sg) { row.fix.ok = !!sg.ok; if (sg.note) row.fix.note = sg.note; } }
    if (ids) ids.set(row, s.id);
    return row;
  }).sort(function (a, b) { return a.inTs - b.inTs; });
}
/* the rule for very long shifts starts with the version that brought it: a shift that had ended before then keeps its hours and its pay. The page has the same two numbers */
const LONG_SHIFT = 14 * 3600000, HOURS_FROM = Date.UTC(2026, 11, 20);
/* @facts @timeclock — the open shift of a person (its id is the clock.in fact's), or null */
function openShift(facts, empId) { return TC.openShiftId(TC.fold(facts.filter(function (e) { return /^clock\./.test(e.type); })), empId); }

/* @facts @timeclock @payroll @permission — nobody puts right their own hours: somebody else with the payroll right does. Only an owner, who has nobody above them, may */
function notOwn(p, who) { return who && String(who.id) === String(p.empId) && who.role !== 'owner' ? who.name + ' cannot change their own hours: somebody else who does payroll has to' : null; }
/* @facts @timeclock @payroll @validate — the worker's answer to a change of their hours: which change, right or not, and their words */
function vSigned(p) { if (typeof p.empId !== 'string' || !p.empId) return 'empId names the person'; if (typeof p.edit !== 'string' || !p.edit || p.edit.length > 200) return 'edit names the change'; if (typeof p.ok !== 'boolean') return 'ok is yes or no'; return p.note == null || (typeof p.note === 'string' && p.note.length <= 300) ? null : 'the note is up to 300 characters'; }
/* @facts @timeclock @payroll @permission — a change of somebody's hours: never one's own, and it says why, because the worker is shown it */
function changeRule(p, who) { return notOwn(p, who) || (typeof p.why === 'string' && p.why.trim() && p.why.length <= 300 ? null : 'a change of hours says why, in up to 300 characters'); }
/* @facts @timeclock @payroll @validate — the breaks of one shift as they were: up to 20, one after the other, and why they are changed */
function vFix(p) {
  if (typeof p.empId !== 'string' || !p.empId) return 'empId names the person'; if (typeof p.shiftId !== 'string' || !p.shiftId) return 'a break names its shift'; if (typeof p.why !== 'string' || !p.why.trim() || p.why.length > 300) return 'a change of hours says why, in up to 300 characters';
  if (!Array.isArray(p.breaks) || p.breaks.length > 20) return 'breaks lists up to 20'; let till = 0; return p.breaks.every(function (b) { const ok = b && isMs(b.start) && isMs(b.end) && b.start >= till && b.end > b.start; till = b && b.end; return ok; }) ? null : 'each break has a start and an end after it, and they do not overlap';
}
/* @facts @timeclock — whose shift a break or a change is for, as the hub knows it: a person's id, or null while it has not heard of that clock-in */
function shiftOwner(id, held) { const s = held.staged.concat(held.master).find(function (x) { return x.id === id && (x.type === 'clock.in' || x.type === 'clock.manual'); }); return s ? String(s.payload.empId) : null; }
/* @facts @timeclock @permission — a break is on one's own shift. One the hub has not heard of yet blocks nobody */
function breakRule(p, who, staff, e, held) { const o = shiftOwner(p.shiftId, held); return o !== null && o !== String(p.empId) ? 'that is not a shift of theirs' : timeRule(p, who, staff, e, held); }
/* @facts @payroll @validate — what somebody earns an hour from a moment on, in whole cents */
function vRate(p) { return typeof p.empId !== 'string' || !p.empId ? 'empId names the person' : !Number.isInteger(p.cents) || p.cents < 0 || p.cents > 100000 ? 'cents is whole cents an hour, up to 1000 dollars' : isMs(p.from) ? null : 'from is a real time'; }
/* @facts @payroll @permission — not one's own, and not from a day still to come: until then the old one would be gone already */
function rateRule(p, who, staff, e) { return notOwn(p, who) || (p.from > Math.max(e.at || 0, (e.hlc && e.hlc.t) || 0) + AHEAD ? 'a rate counts from today or from a day before' : null); }
/* @facts @payroll @fold — everybody's rate over time: Map person → [{from, cents}], in order. Each new word on it, a person's own record (employee.set) or a rate with its day (pay.rate), counts from its
   moment on, in the place of all that was said for after it. The first one holds for all before it too. So a raise changes nothing that was worked already, and a slip is put right by saying from which day */
function rates(facts) {
  const m = new Map(); facts.filter(function (e) { return e.type === 'pay.rate' || (e.type === 'employee.set' && e.payload.set && 'rate' in e.payload.set); }).sort(function (a, b) { return a.hlc.t - b.hlc.t || a.hlc.c - b.hlc.c || (a.id < b.id ? -1 : 1); }).forEach(function (e) {
    const p = e.payload, set = e.type === 'employee.set', from = set ? e.at : p.from, cents = set ? Math.round((+p.set.rate || 0) * 100) : p.cents; const l = m.get(p.empId); m.set(p.empId, l ? l.filter(function (x) { return x.from < from; }).concat([{ from: from, cents: cents }]) : [{ from: 0, cents: cents }]); }); return m;
}
/* @facts @payroll — the rate that held at a moment, in cents; 0 when none was ever set */
function rateAt(list, at) { let r = null; (list || []).forEach(function (x) { if (x.from <= at) r = x; }); return r ? r.cents : 0; }
/* @facts @timeclock @payroll @permission — never on one's own shift, whoever the fact says it is about: the hub looks up whose shift that is */
function fixRule(p, who, staff, e, held) { const own = notOwn(p, who); if (own) return own; return shiftOwner(p.shiftId, held) === String(p.empId) ? null : 'that is not a shift of theirs'; }
const AHEAD = 5 * 60000;
/* @facts @timeclock @payroll @permission — the time on a punch: never later than the moment it was written, and somebody who has left punches only for work before that */
function timeRule(p, who, staff, e, held) {
  const at = p.at != null ? p.at : e.type === 'clock.in' ? p.in : p.out, wrote = Math.max(e.at || 0, (e.hlc && e.hlc.t) || 0); if (typeof at !== 'number') return null; if (at > wrote + AHEAD) return 'a punch is never for a time still to come'; if (!who || who.active !== false) return null;
  let left = 0; held.master.concat(held.staged).forEach(function (x) { if (x.type === 'employee.set' && x.payload.empId === who.id && x.payload.set && x.payload.set.active != null) left = x.payload.set.active ? Infinity : x.at; }); return at <= left ? null : who.name + ' does not work here any more';
}
const PUNCH = { authority: 'self-or:payroll', self: 'empId', late: true };   /* late: hours worked with no connection still count when the person was marked as left in between */
const FIX = { authority: 'needs:payroll', self: 'empId', pin: true, rule: notOwn };
const TIMECLOCK = defineModule({
  name: 'timeclock', version: 1, layer: 'operations', requires: ['staff'],
  aggregate: { name: 'breaks', fold: foldBreaks, doc: 'unpaid breaks inside a shift (Custom POS\'s; the engine\'s clock has none)' },
  facts: {
    'clock.in': Object.assign({ adopt: true, rule: function (p, who, staff, e, held) { return wageRule(p) || timeRule(p, who, staff, e, held); } }, PUNCH), 'clock.out': Object.assign({ adopt: true, rule: timeRule }, PUNCH),
    'clock.edit': Object.assign({ adopt: true }, FIX, { rule: changeRule }), 'clock.void': Object.assign({ adopt: true }, FIX), 'clock.manual': Object.assign({ adopt: true }, FIX),
    'clock.autoclose': { adopt: true, authority: 'hub-only' },
    'hours.signed': { authority: 'self', self: 'empId', validate: vSigned, doc: 'A worker signs a change of their hours, or says it is wrong. payload {empId, edit, ok, note?}' },
    'break.fix': { authority: 'needs:payroll', self: 'empId', pin: true, validate: vFix, admit: admitBreak, rule: fixRule, doc: 'The breaks of a shift put right, in the place of all that were tapped. payload {empId, shiftId, breaks: [{start, end}], why}' },
    'pay.rate': { authority: 'needs:employees', pin: true, validate: vRate, rule: rateRule, doc: 'What somebody earns an hour from a moment on. payload {empId, cents, from}' },
    'break.start': Object.assign({ validate: vBreak, admit: admitBreak, rule: breakRule, doc: 'A break starts inside a shift. payload {empId, shiftId, at}' }, PUNCH),
    'break.end': Object.assign({ validate: vBreak, admit: admitBreak, rule: breakRule, doc: 'The open break of a shift ends. payload {empId, shiftId, at}' }, PUNCH)
  },
  views: { shifts: function (facts) { return TC.fold(facts.filter(function (e) { return /^clock\./.test(e.type); })); }, breaks: foldBreaks, punches: punches },
  needsConfig: { 'labor.mealAfterHrs': 5, 'labor.mealMins': 30, 'labor.restEveryHrs': 4, 'labor.restMins': 10, 'timeclock.autoCloseAfterHrs': 0 }
});

module.exports = { TIMECLOCK: TIMECLOCK, LONG_SHIFT: LONG_SHIFT, HOURS_FROM: HOURS_FROM, punches: punches, openShift: openShift, foldBreaks: foldBreaks, rates: rates, rateAt: rateAt };

});
__def("modules/settings.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js"}, function (module, exports, require) {
/* @facts @module @settings @tax — THE SHOP'S SETTINGS: its name, colour and logo, the sales tax, tips, the labor target, and which day a sale counts, as facts every
   computer in the shop reads. This repo's own file. Before it, a setting stayed on the computer it was typed on: a new tax rate set in the Office never reached
   the counter, which went on charging the old one.

     settings.set   what changed, FIELD BY FIELD, latest wins per field, nothing deleted. Two people who change different settings both keep their change.
                    It needs the "settings" right and a PIN the hub checked: one tablet must not be able to change what every customer is charged.

   WHEN A SALE COUNTS is a list, not one value: a change starts with the day it is made (`from`) and the days before keep theirs, so a report of a month that is over
   never changes. A change that reaches back is refused here (changeNow), whatever a screen says. */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');

const AGG = 'settings', DAY_AND_A_BIT = 26 * 3600000;   /* the longest day of the year has 25 hours */
const TAX_MAX = 0.25;                                   /* a new rate above this is a slip of the finger (825 for 8.25) */
const LOGO_MAX = 200000;                                /* a fact is at most 256 KB as it travels, and every device keeps every one */
const PARTY_MAX = 500000;                               /* half, in millionths */
/* @facts @validate — a gratuity as a part in millionths: 0 for none */
function partyPart(n) { return Number.isInteger(n) && n >= 0 && n <= PARTY_MAX; }
/* @facts @settings @validate — a large party's gratuity: {steps: up to 3 of {guests, ppm}, from fewer to more guests, taxed}. more: names a check's own copy may add (checks.js) */
function partyWhy(v, more) {
  const near = function (n, max) { return Number.isInteger(n) && n >= 1 && n <= max; };
  return v && typeof v.taxed === 'boolean' && Array.isArray(v.steps) && v.steps.length <= 3 && Object.keys(v).every(function (k) { return ['steps', 'taxed'].concat(more || []).indexOf(k) >= 0; })
    && v.steps.every(function (x, i) { return x && Object.keys(x).sort().join() === 'guests,ppm' && near(x.guests, 500) && near(x.ppm, PARTY_MAX) && (!i || v.steps[i - 1].guests < x.guests); }) ? null : 'the gratuity for large parties is { steps: [{ guests, ppm }], taxed }, up to half';
}
/* each setting and what it may be: null when it is fine, or what is wrong with it. This may only widen after a release (a fact is kept for good) */
const FIELDS = {
  bizName: function (v) { return typeof v === 'string' && v.trim() && v.length <= 120 ? null : 'the name is 1 to 120 characters'; },
  receiptTop: function (v) { return typeof v === 'string' && v.length <= 300 ? null : 'what stands on the receipt is at most 300 characters'; },
  brandColor: function (v) { return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? null : 'the colour is six hex digits'; },
  logo: function (v) { return v === null || (typeof v === 'string' && /^data:image\/[a-z.+-]{1,20};base64,[A-Za-z0-9+/=]+$/.test(v) && v.length <= LOGO_MAX) ? null : 'the logo is a small picture, or none'; },
  taxRate: function (v) { return typeof v === 'number' && v >= 0 && v <= 1 ? null : 'the tax rate is between 0 and 1 (0.0825 is 8.25%)'; },
  taxIncluded: function (v) { return typeof v === 'boolean' ? null : 'tax included is yes or no'; },
  slipTips: function (v) { return v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).sort().join() === 'at,on,tz' && typeof v.on === 'boolean' && Number.isInteger(v.at) && v.at >= 0 && v.at < 1440 && typeof v.tz === 'string' && /^[A-Za-z0-9_+\/-]{1,60}$/.test(v.tz) ? null : 'tips on the slip are { on, at: the minute of the day the cards are taken, tz: the time zone }'; },
  tipPresets: function (v) { return Array.isArray(v) && v.length <= 10 && v.every(function (n) { return typeof n === 'number' && n > 0 && n <= 100; }) ? null : 'tips are up to 10 percentages'; },
  partyTips: function (v) { return partyWhy(v); },
  targetLaborPct: function (v) { return typeof v === 'number' && v >= 0 && v <= 100 ? null : 'the labor target is a percentage'; },
  openDays: function (v) { return Array.isArray(v) && v.length >= 1 && v.length <= 7 && v.every(function (n, i) { return Number.isInteger(n) && n >= 0 && n <= 6 && (!i || v[i - 1] < n); }) ? null : 'open days are numbers from 0 (Sunday) to 6, in order'; },
  closedDates: function (v) { return Array.isArray(v) && v.length <= 200 && v.every(function (d) { return typeof d === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d); }) ? null : 'closed dates are like 2026-12-25, up to 200'; },
  askCustomer: function (v) { return typeof v === 'boolean' ? null : 'asking for a customer is yes or no'; },
  saleRule: function (v) { return v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).sort().join() === 'from,rule' && (v.rule === 'cash' || v.rule === 'completed') && Number.isSafeInteger(v.from) && v.from > 0 ? null : 'when a sale counts is { rule: cash or completed, from: the start of a day }'; }
};

/* @facts @settings @validate — a settings.set's shape, judged on every one ever written: known settings only, each well formed, and nothing beside them */
function vSet(p) {
  const s = p.set;
  if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed';
  if (Object.keys(p).length !== 1) return 'a settings change carries only what changed';
  for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is not a setting'; const why = FIELDS[k](s[k]); if (why) return why; }
  return null;
}
/* @facts @settings @report @tax @validate — what a new change may not do, though one already on file stands: a tax rate nobody charges, or a rule for when a sale counts that starts on any day but the one it is made */
function changeNow(p, who, staff, e) {
  if (p.set.taxRate > TAX_MAX) return 'a sales tax rate over 25 percent is not taken: type 8.25 for 8.25%';
  if (p.set.slipTips) { try { new Intl.DateTimeFormat('en-US', { timeZone: p.set.slipTips.tz }); } catch (e2) { return 'the hub does not know the time zone ' + p.set.slipTips.tz + '. Set the time zone of this device, then save again'; } }
  const r = p.set.saleRule; if (!r) return null;
  return r.from <= e.at && e.at - r.from <= DAY_AND_A_BIT ? null : 'a change to when a sale counts starts today: days that are over stay as they are';
}

const INC = {
  init: function () { return { set: {}, rules: [], n: 0, last: null }; },
  /* @fact @fold @settings — one change onto the shop's settings; the rules for when a sale counts are kept in order of the day they start */
  step: function (s, e) {
    const c = e.payload.set;
    Object.keys(FIELDS).forEach(function (k) { if (k !== 'saleRule' && c[k] !== undefined) s.set[k] = JSON.parse(JSON.stringify(c[k])); });
    if (c.saleRule) s.rules = s.rules.filter(function (x) { return x.from !== c.saleRule.from; }).concat({ from: c.saleRule.from, rule: c.saleRule.rule }).sort(function (a, b) { return a.from - b.from; });
    s.n++; s.last = { at: e.at, by: e.actor == null ? null : String(e.actor), station: e.station, what: Object.keys(c) };
  },
  /* @facts @fold @settings — set (field → value now), rules (when a sale counts, oldest first), n (how many changes), last (who, where, when, what) */
  view: function (s) { return { set: Object.assign({}, s.set), rules: s.rules.slice(), n: s.n, last: s.last }; }
};
/* @facts @fold @settings — the shop's settings over a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

const SETTINGS = defineModule({
  name: 'settings', version: 1, layer: 'core', requires: ['staff'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'the shop\'s settings, field by field, latest wins per field; when a sale counts is a dated list' },
  facts: { 'settings.set': { authority: 'needs:settings', pin: true, validate: vSet, rule: changeNow, doc: 'Settings changed. payload {set: {bizName?, receiptTop?, brandColor?, logo?, taxRate?, taxIncluded?, tipPresets?, slipTips?, partyTips?, targetLaborPct?, openDays?, closedDates?, askCustomer?, saleRule?}}.' } },
  views: { settings: fold }
});

module.exports = { SETTINGS: SETTINGS, fold: fold, AGG: AGG, INC: INC, FIELDS: Object.keys(FIELDS), LOGO_MAX: LOGO_MAX, TAX_MAX: TAX_MAX, PARTY_MAX: PARTY_MAX, partyWhy: partyWhy, partyPart: partyPart };

});
__def("modules/board.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js"}, function (module, exports, require) {
/* @facts @module @booking @employee — WHAT THE WHOLE SHOP MUST SEE: safety reports and appointments, as facts every computer reads. This repo's own file. Before it, a call
   for help stayed on the computer it was made on, and two counters could give the same person the same hour.

     safety.report   what happened, who says so, and whether they need help now. Written once: a second one under the same id changes nothing.
     safety.seen     somebody has seen it. A report is never taken away.
     booking.set     an appointment made or changed, FIELD BY FIELD, latest wins per field. One taken off is status REMOVED, kept in history.

   Any device of the shop may write them: nobody is asked for a PIN before they can call for help, and an appointment gives nothing away. */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');

const AGG = 'board', STATUS = ['BOOKED', 'CHECKEDIN', 'REMOVED'];
/* @facts @validate — text up to max long; empty only where allowed */
function text(v, max, mayBeEmpty) { return typeof v === 'string' && (mayBeEmpty || v.trim().length > 0) && v.length <= max; }
/* the fields of an appointment and what each may be: null when it is fine, or what is wrong with it */
const BOOKING = {
  name: function (v) { return text(v, 120, true) ? null : 'the name is up to 120 characters'; },
  service: function (v) { return text(v, 80) ? null : 'service names what is booked'; },
  date: function (v) { return typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v) ? null : 'the date is like 2026-05-31'; },
  time: function (v) { return typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? null : 'the time is like 09:30'; },
  staff: function (v) { return text(v, 120, true) ? null : 'staff is a name'; },
  phone: function (v) { return text(v, 40, true) ? null : 'the phone is up to 40 characters'; },
  status: function (v) { return STATUS.indexOf(v) >= 0 ? null : 'status is one of ' + STATUS.join(', '); },
  orderNo: function (v) { return (typeof v === 'number' && Number.isFinite(v)) || text(v, 40) ? null : 'orderNo is the order it became'; }
};
/* @facts @validate — an id that can be a key: short, and none of the words an object already has */
function isId(v) { return text(v, 64) && !/^(__proto__|constructor|prototype)$/.test(v); }
/* @facts @validate — nothing on a fact that nobody declared */
function only(p, names) { const x = Object.keys(p).filter(function (k) { return names.indexOf(k) < 0; }); return x.length ? '"' + x[0] + '" does not belong on this fact' : null; }
/* @facts @employee @validate — a safety report's shape */
function vReport(p) {
  if (!isId(p.id)) return 'id names the report';
  if (!text(p.kind, 80) || !text(p.name, 120) || (p.note != null && !text(p.note, 1000, true)) || typeof p.urgent !== 'boolean') return 'a report says what, who, and whether it is urgent';
  if (p.staffId != null && !text(p.staffId, 64)) return 'staffId names the person';
  return Number.isSafeInteger(p.ts) && p.ts > 0 ? only(p, ['id', 'kind', 'name', 'note', 'urgent', 'staffId', 'ts']) : 'ts is a moment in milliseconds';
}
/* @facts @employee @validate — seeing a report names it and nothing more */
function vSeen(p) { return isId(p.id) ? only(p, ['id']) : 'id names the report'; }
/* @facts @booking @validate — an appointment's change: known fields only, each well formed */
function vBooking(p) {
  if (!isId(p.id)) return 'id names the appointment'; const s = p.set;
  if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed';
  for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(BOOKING, k)) return '"' + k + '" is not part of an appointment'; const why = BOOKING[k](s[k]); if (why) return why; }
  return only(p, ['id', 'set']);
}

const INC = {
  init: function () { return { reports: new Map(), seen: new Map(), bookings: new Map() }; },
  /* @fact @fold @booking @employee — one fact onto the board: the first report under an id stands, seen is kept even when it comes before the report, bookings field by field */
  step: function (s, e) {
    const p = e.payload || {};
    if (e.type === 'safety.report') { if (!s.reports.has(p.id)) s.reports.set(p.id, Object.assign({}, p, { station: e.station })); }
    else if (e.type === 'safety.seen') { if (!s.seen.has(p.id)) s.seen.set(p.id, { at: e.at, station: e.station }); }
    else if (e.type === 'booking.set') s.bookings.set(p.id, Object.assign({ id: p.id }, s.bookings.get(p.id), p.set));
  },
  /* @facts @fold @booking @employee — reports (each with ack and who saw it where) and bookings, in the order they were first written */
  view: function (s) { return { reports: Array.from(s.reports.values()).map(function (r) { return Object.assign({}, r, { ack: s.seen.has(r.id), seen: s.seen.get(r.id) || null }); }), bookings: Array.from(s.bookings.values()).map(function (b) { return Object.assign({}, b); }) }; }
};
/* @facts @fold @booking @employee — the board over a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

/* so many of each from one device in an hour, and no more: anybody may call for help, so a broken or stolen device must not be able to fill every register. More wait on that device */
const A_HOUR = { 'safety.report': 60, 'safety.seen': 600, 'booking.set': 600 };
/* @facts @validate @watchdog — refuses what one device sends over its share of the last hour, by the hub's own clock */
function share(p, who, staff, e, held) {
  let n = 0; const most = A_HOUR[e.type], from = Date.now() - 3600000, mine = function (x) { if (x.type === e.type && x.station === e.station) n++; };
  held.staged.forEach(mine); for (let i = held.master.length - 1; i >= 0 && n < most && !(held.master[i].hubAt < from); i--) mine(held.master[i]);
  return n >= most ? 'more than ' + most + ' of these from one device in an hour' : null;
}

const BOARD = defineModule({
  name: 'board', version: 1, layer: 'operations',
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'safety reports (written once, then seen) and appointments (field by field, latest wins per field)' },
  facts: {
    'safety.report': { authority: 'any', rule: share, validate: vReport, doc: 'A safety report. payload {id, kind, name, note?, urgent, staffId?, ts}.' },
    'safety.seen': { authority: 'any', rule: share, validate: vSeen, doc: 'Somebody has seen a safety report. payload {id}.' },
    'booking.set': { authority: 'any', rule: share, validate: vBooking, doc: 'An appointment made or changed, field by field. payload {id, set: {name?, service?, date?, time?, staff?, phone?, status?, orderNo?}}.' }
  },
  views: { board: function (facts) { return fold(facts); } }
});

module.exports = { BOARD: BOARD, A_HOUR: A_HOUR, fold: fold, AGG: AGG };

});
__def("modules/lots.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js"}, function (module, exports, require) {
/* @facts @module @auction — THE AUCTION LOTS MODULE: the lot list that every workstation shares, as facts. This repo's own file,
   and the first NEW facts module (docs/WHAT-TO-BUILD.md §3). It replaces the catalog's old sync (whole records through /api/db, newest
   wins), under which two clerks editing one lot lost an edit without a word, and a withdrawn lot lingered on the other computers.

   SHAPE — it follows the shop's own v2 staff module (facts/aggregates/staff.js employee.set): one fact changes the fields it names,
   latest wins PER FIELD, and nothing is ever deleted.
     lot.set        a lot added or changed, FIELD BY FIELD. Two clerks who set different fields of one lot BOTH keep their edit.
     lot.withdraw   a lot taken out of the sale. Kept in history, hidden from the active catalog.
     lot.restore    a lot withdrawn by mistake put back. (The two decide `withdrawn` between them, latest wins; a lot.set NEVER changes
                    `withdrawn`, so a late edit can never bring a lot back by accident — only an explicit restore can.)

   IDENTITY IS A MINTED ID, NOT THE LOT NUMBER (the shop's side, docs/WHAT-TO-BUILD.md §6, having run this on the pushed module). Keying
   by lotNo repeated §5's bug: one clerk's lot 101 (an oak dresser) and another's lot 101 (a pedal tractor) would fold into one wrong
   lot with nobody told — a lotNo is how you find a lot, not which lot it is. So each lot has its own `lotId`, made when it is added, and
   `lotNo` is a FIELD. Two active lots that carry the same number are BOTH kept, and the fold flags the clash for a person (view().notes).

   Add and change are one field-level fact (lot.set), not two (lot.added + lot.changed): across stations two clerks may each believe they
   are ADDING the same lot, so the two types would fold identically (the shop's side agreed, §6). MONEY IS WHOLE CENTS in every field
   (the §1 rule); the catalog UI uses dollars and converts at the edge. Authority is 'any' enrolled device: cataloging is not a money or a
   staff act, and the module stays runnable with no staff module (a gate can be added later as requires:['staff'] + authority 'needs:…'). */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');

const AGG = 'lots';
/* the fields a lot carries — the HiBid/Auction Flex lot (packs/auction/hibid.js), lotNo among them (identity is lotId), money as whole cents, plus photos */
const FIELDS = ['lotNo', 'title', 'description', 'category', 'qty', 'startBidCents', 'estLowCents', 'estHighCents', 'reserveCents', 'consignor', 'photos', 'sale', 'seller', 'goods'];   /* the last three: which sale it is in, who sells it and what kind of goods it is for the tax (facts/modules/sale.js) */
const CENTS = ['startBidCents', 'estLowCents', 'estHighCents', 'reserveCents'];

/* @facts @auction — a lot field's text: non-empty allowed only where said, never longer than max */
function isStr(v, max, mayBeEmpty) { return typeof v === 'string' && (mayBeEmpty || v.length > 0) && v.length <= max; }
/* @facts @auction — whole cents, zero or more, never a dollar decimal (the §1 rule: a price that is not an integer of cents is refused at the door) */
function isCents(v) { return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 1e11; }

/* @facts @auction — a lot.set's shape, judged on every such fact ever written (law 1): a lotId, and a set naming only known fields, each well-formed */
function vSet(p) {
  if (!isStr(p.lotId, 64) || p.lotId === '__proto__') return 'lotId names the lot (its own id, not its number)';
  if (p.src != null && !isStr(p.src, 120)) return 'src is a short note';
  const s = p.set;
  if (!s || typeof s !== 'object' || Array.isArray(s)) return 'set lists what changed';
  const ks = Object.keys(s);
  if (!ks.length) return 'set lists what changed';
  for (let i = 0; i < ks.length; i++) if (FIELDS.indexOf(ks[i]) < 0) return 'set: "' + ks[i] + '" is not a lot field';
  if (s.lotNo != null && !isStr(s.lotNo, 64, true)) return 'lotNo is up to 64 characters';
  if (s.title != null && !isStr(String(s.title).trim() ? s.title : '', 200)) return 'title is 1..200 characters';
  if (s.description != null && !isStr(s.description, 5000, true)) return 'description is up to 5000 characters';
  if (s.category != null && !isStr(s.category, 80, true)) return 'category is a short name';
  if (s.qty != null && !(Number.isInteger(s.qty) && s.qty >= 1 && s.qty <= 100000)) return 'qty is a whole count from 1';
  for (let i = 0; i < CENTS.length; i++) if (s[CENTS[i]] != null && !isCents(s[CENTS[i]])) return CENTS[i] + ' is whole cents (an integer, never a dollar decimal)';
  if (s.consignor != null && !isStr(s.consignor, 120, true)) return 'consignor is a short name';
  if (s.sale != null && s.sale !== '' && !/^[\w-]{1,64}$/.test(s.sale)) return 'sale names a sale'; if (s.seller != null && s.seller !== '' && !/^[\w-]{1,64}$/.test(s.seller)) return 'seller names a person'; if (s.goods != null && ['', 'general', 'farm', 'titled', 'other'].indexOf(s.goods) < 0) return 'goods is general, farm, titled or other';
  if (s.photos != null && !(Array.isArray(s.photos) && s.photos.length <= 40 && s.photos.every(function (u) { return isStr(u, 500); }))) return 'photos is up to 40 links';
  return null;
}
/* @facts @auction — a lot.withdraw's shape: the lot, an optional reason, and nothing else */
function vWithdraw(p) {
  if (!isStr(p.lotId, 64) || p.lotId === '__proto__') return 'lotId names the lot';
  if (p.reason != null && !isStr(p.reason, 200, true)) return 'reason is a short note';
  const extra = Object.keys(p).filter(function (k) { return k !== 'lotId' && k !== 'reason' && k !== 'src'; });
  if (extra.length) return 'a withdrawal carries only the lot and a reason';
  if (p.src != null && !isStr(p.src, 120)) return 'src is a short note';
  return null;
}
/* @facts @auction — a lot.restore's shape: just the lot */
function vRestore(p) {
  if (!isStr(p.lotId, 64) || p.lotId === '__proto__') return 'lotId names the lot';
  const extra = Object.keys(p).filter(function (k) { return k !== 'lotId' && k !== 'src'; });
  if (extra.length) return 'a restore carries only the lot';
  if (p.src != null && !isStr(p.src, 120)) return 'src is a short note';
  return null;
}

/* @facts @auction — a fresh value copied in, so a step never keeps a reference into a payload the caller may reuse */
function clone(v) { return v == null ? v : JSON.parse(JSON.stringify(v)); }
/* @facts @auction @fold — one lot's starting shape (no number yet, money zero cents, not withdrawn), before any field is set */
function blank(lotId, at) { return { lotId: lotId, lotNo: '', title: '', description: '', category: '', qty: 1, startBidCents: 0, estLowCents: 0, estHighCents: 0, reserveCents: 0, consignor: '', photos: [], sale: '', seller: '', goods: '', withdrawn: false, withdrawnReason: null, since: at, changedAt: at }; }

/* @facts @auction @fold — the catalog from the facts: lots by their own id (a Map, never prototype-poisonable), in the order first seen.
   The engine feeds the facts in their one order (the hybrid clock), so for each field the latest fact wins; `withdrawn` is decided only by
   lot.withdraw / lot.restore (latest of the two wins), never by a lot.set, so a late edit cannot bring a lot back by accident. */
const INC = {
  init: function () { return { byId: new Map(), order: [] }; },
  /* @fact @fold @auction — one fact onto the lots: set field by field, withdraw, restore; nothing is ever removed */
  step: function (s, e) {
    const p = e.payload || {};
    let x = s.byId.get(p.lotId);
    if (!x) { x = blank(p.lotId, e.at); s.byId.set(p.lotId, x); s.order.push(x); }
    if (e.type === 'lot.set') {
      const set = p.set || {};
      FIELDS.forEach(function (k) { if (k in set && set[k] != null) x[k] = clone(set[k]); });
    } else if (e.type === 'lot.withdraw') {
      x.withdrawn = true; x.withdrawnReason = p.reason != null ? String(p.reason) : null;
    } else if (e.type === 'lot.restore') {
      x.withdrawn = false; x.withdrawnReason = null;
    }
    x.changedAt = e.at;
  },
  /* @facts @auction @fold — byId (every lot, withdrawn ones kept), lots (all), active (in the sale now), notes (two active lots sharing a
     number — both kept, a person shown the clash; nobody is ever silently merged) */
  view: function (s) {
    const lots = s.order.slice(), active = lots.filter(function (x) { return !x.withdrawn; });
    const byNo = new Map();
    active.forEach(function (x) { if (x.lotNo) { const k = x.sale + '\n' + x.lotNo, g = byNo.get(k) || []; g.push(x.lotId); byNo.set(k, g); } });   /* each sale counts its lots from one */
    const notes = [];
    byNo.forEach(function (ids, k) { const no = k.slice(k.indexOf('\n') + 1); if (ids.length > 1) notes.push({ kind: 'dup-lotNo', lotNo: no, ids: ids, why: 'two active lots share number ' + no + ' — give one a different number' }); });
    return { byId: s.byId, lots: lots, active: active, notes: notes };
  }
};
/* @facts @auction @fold — the catalog over a set of facts (the full fold IS init + every step + view; one code path with the incremental one) */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

const LOTS = defineModule({
  name: 'lots', version: 1, layer: 'operations',
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'auction lots by their own id; field by field, latest wins per field; lotNo is a field (a clash is shown, never merged); a withdrawn lot is kept, and can be restored' },
  facts: {
    'lot.set': { authority: 'any', validate: vSet, doc: 'A lot added or changed, field by field. payload {lotId, set: {lotNo?, title?, description?, category?, qty?, startBidCents?, estLowCents?, estHighCents?, reserveCents?, consignor?, photos?, sale?, seller?, goods?}, src?}. Identity is lotId; money is whole cents.' },
    'lot.withdraw': { authority: 'any', validate: vWithdraw, doc: 'A lot taken out of the sale (kept in history, hidden from the active catalog). payload {lotId, reason?, src?}.' },
    'lot.restore': { authority: 'any', validate: vRestore, doc: 'A lot withdrawn by mistake put back in the sale. payload {lotId, src?}.' }
  },
  views: { lots: function (facts) { return fold(facts); } }
});

module.exports = { LOTS: LOTS, fold: fold, FIELDS: FIELDS, CENTS: CENTS, AGG: AGG };

});
__def("modules/merchants.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js"}, function (module, exports, require) {
/* @facts @module @crm — THE MERCHANTS MODULE: the office's merchant book (packs/auction/crm.html), as facts, so every office computer
   shares one book. This repo's own file.

   SHAPE — the lots module's (facts/modules/lots.js): one fact changes the fields it names, latest wins PER FIELD, nothing is deleted.
     merchant.set     a merchant added or changed, FIELD BY FIELD. Two people who set different fields BOTH keep their edit.
     merchant.stage   a merchant moved through the funnel. The latest move decides the stage; every move stays in the trail.
     merchant.note    a dated note. Notes only add up, so two people writing at once never lose one.
   `when` (optional, on all three) is the day a thing HAPPENED when it is written down later: a browser's own book sent to the hub keeps
   its dates. It only labels the trail. Which fact wins is always the engine's own clock, never `when`.

   IDENTITY IS A MINTED ID, never the name: two merchants entered under one name are both kept and the clash is shown (view().notes) —
   it matters here, because the settlement statement is matched BY NAME (packs/shared/reconcile.js), so a double entry would count one
   residual twice.

   WHO SEES IT: a hub hands every fact it holds to every device enrolled on it. So the book lives on its OWN hub (facts/server.js
   --office) and never on the shop's or the auction's, where every clerk's tablet would receive it. A hub without this module refuses
   these facts. The field list is closed: no SSN, EIN or bank field exists here (packs/shared/lead.js has the same rule), no rate and no
   residual. Money is whole cents. */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');

const AGG = 'merchants';
/* the funnel, in order — identical to HubPipeline.STAGES / HubCRM.STAGES (facts/test/merchants-module.test.js checks it) */
const STAGES = ['new', 'submitted', 'boarded', 'live', 'declined'];
/* the text fields and the longest each may be */
const TEXT = { name: 200, vertical: 40, contact: 120, email: 200, phone: 40, location: 200, siteUrl: 500, source: 120, campaign: 120, partner: 120 };
const FIELDS = Object.keys(TEXT).concat(['monthlyCardVolumeCents', 'cardSharePct']);

/* @facts @crm @validate — text no longer than max (empty only where allowed) */
function isStr(v, max, mayBeEmpty) { return typeof v === 'string' && (mayBeEmpty || v.trim().length > 0) && v.length <= max; }
/* @facts @crm @validate — what every merchant fact shares: whose it is, an honest `when`, and no field nobody declared; null | reason */
function common(p, allowed) {
  if (!isStr(p.merchantId, 64) || p.merchantId === '__proto__') return 'merchantId names the merchant (its own id, not its name)';
  if (p.when != null && !(isStr(p.when, 40) && !isNaN(Date.parse(p.when)))) return 'when is a date';
  const extra = Object.keys(p).filter(function (k) { return k !== 'merchantId' && k !== 'when' && allowed.indexOf(k) < 0; });
  return extra.length ? '"' + extra[0] + '" does not belong on this fact' : null;
}
/* @facts @crm @validate — a merchant.set's shape: known fields only, each well-formed, volume in whole cents */
function vSet(p) {
  const bad = common(p, ['set']); if (bad) return bad;
  const s = p.set, ks = (s && typeof s === 'object' && !Array.isArray(s)) ? Object.keys(s) : [];
  if (!ks.length) return 'set lists what changed';
  for (let i = 0; i < ks.length; i++) {
    const k = ks[i], v = s[k];
    if (FIELDS.indexOf(k) < 0) return 'set: "' + k + '" is not a merchant field';
    if (k === 'monthlyCardVolumeCents') { if (!(Number.isInteger(v) && v >= 0 && v <= 1e12)) return k + ' is whole cents (an integer, never a dollar decimal)'; }
    else if (k === 'cardSharePct') { if (!(typeof v === 'number' && v >= 0 && v <= 100)) return k + ' is a percentage from 0 to 100'; }
    else if (!isStr(v, TEXT[k], k !== 'name')) return k + ' is ' + (k === 'name' ? '1' : '0') + '..' + TEXT[k] + ' characters';
  }
  return null;
}
/* @facts @crm @validate — a merchant.stage's shape: one of the funnel's stages, never a typo's new one */
function vStage(p) {
  const bad = common(p, ['to', 'note']); if (bad) return bad;
  if (STAGES.indexOf(p.to) < 0) return 'to is one of ' + STAGES.join(', ');
  return p.note != null && !isStr(p.note, 2000, true) ? 'note is up to 2000 characters' : null;
}
/* @facts @crm @validate — a merchant.note's shape: words, 1..2000 characters */
function vNote(p) { return common(p, ['text']) || (isStr(p.text, 2000) ? null : 'text is a note of 1..2000 characters'); }

/* @facts @crm @reconcile — a name as the settlement statement matches it (identical to nameKey in packs/shared/reconcile.js) */
function nameKey(s) { return String(s || '').toLowerCase().replace(/[.,]/g, '').replace(/\s+/g, ' ').trim(); }
/* @facts @crm @fold — when a fact happened, as an ISO date: its own `when`, or the moment it was recorded */
function whenOf(e) { const w = e.payload && e.payload.when; return new Date(w != null ? w : e.at).toISOString(); }

/* @facts @crm @fold — the book from the facts, one fact at a time, in the engine's one order */
const INC = {
  init: function () { return { byId: new Map(), order: [] }; },
  /* @fact @fold @crm — one fact onto the book: a field set, a stage move, a note; a move to the stage it is already in says nothing */
  step: function (s, e) {
    const p = e.payload || {}, when = whenOf(e);
    let x = s.byId.get(p.merchantId);
    if (!x) { x = { id: p.merchantId, status: 'new', created: when, updated: when, fields: {}, activity: [{ at: when, kind: 'created', to: 'new', by: e.station }] }; s.byId.set(p.merchantId, x); s.order.push(x); }
    if (e.type === 'merchant.set') Object.keys(p.set || {}).forEach(function (k) { if (FIELDS.indexOf(k) >= 0) x.fields[k] = p.set[k]; });
    else if (e.type === 'merchant.stage') {
      if (x.status === p.to) return;   /* a move to where it already is says nothing new (crm.js: the same stage is a no-op) */
      x.activity.push({ at: when, kind: 'stage', from: x.status, to: p.to, note: p.note || '', by: e.station }); x.status = p.to;
    } else if (e.type === 'merchant.note') x.activity.push({ at: when, kind: 'note', detail: p.text, by: e.station });
    x.updated = when > x.updated ? when : x.updated;
  },
  /* @facts @crm @fold — book (the lead.js-shaped records every office screen reads, named merchants only), byId, and notes (two merchants
     under one name: both kept, a person shown the clash) */
  view: function (s) {
    const book = s.order.filter(function (x) { return !!x.fields.name; }).map(record), byName = new Map(), notes = [];
    book.forEach(function (r) { const k = nameKey(r.business.name), g = byName.get(k) || []; g.push(r); byName.set(k, g); });
    byName.forEach(function (g) { if (g.length > 1) notes.push({ kind: 'dup-name', name: g[0].business.name, ids: g.map(function (r) { return r.id; }), why: g.length + ' merchants are entered as "' + g[0].business.name + '" — a statement line would count for each of them' }); });
    return { book: book, byId: new Map(book.map(function (r) { return [r.id, r]; })), notes: notes };
  }
};
/* @facts @crm @fold — one merchant as the record the screens already read (the lead.js shape: a CRM record IS a lead, no adapter) */
function record(x) {
  const f = x.fields, t = function (k) { return f[k] || ''; }, month = f.monthlyCardVolumeCents || 0;
  return { id: x.id, status: x.status, created: x.created, updated: x.updated,
    business: { name: f.name, vertical: t('vertical') || 'other', contact: t('contact'), email: t('email'), phone: t('phone'), location: t('location'), siteUrl: t('siteUrl') },
    volume: { monthlyCardVolumeCents: month, annualCardVolumeCents: month * 12, cardSharePct: f.cardSharePct == null ? null : f.cardSharePct },
    referralPartner: { name: t('partner'), id: '' }, attribution: { source: t('source') || 'open-network', campaign: t('campaign') },
    activity: x.activity.map(function (a) { return Object.assign({}, a); }) };
}
/* @facts @crm @fold — the book over a set of facts (the full fold IS init + every step + view: one code path with the incremental one) */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

/* @facts @crm @import — one CRM record as the facts that rebuild it, oldest first, its own dates kept: [{type, key, payload}]. What the
   "send this browser's merchants" button records (packs/shared/office.js); fields a fact would refuse are left out, never thrown */
function factsOf(rec) {
  const b = rec.business || {}, v = rec.volume || {}, a = rec.attribution || {}, set = {}, id = rec.id, out = [];
  const src = { name: b.name, vertical: b.vertical, contact: b.contact, email: b.email, phone: b.phone, location: b.location, siteUrl: b.siteUrl, source: a.source, campaign: a.campaign,
    partner: rec.referralPartner && rec.referralPartner.name, monthlyCardVolumeCents: v.monthlyCardVolumeCents, cardSharePct: v.cardSharePct };
  FIELDS.forEach(function (k) { const one = {}; one[k] = src[k]; if (src[k] != null && src[k] !== '' && !vSet({ merchantId: 'x', set: one })) set[k] = src[k]; });
  if (!set.name || !isStr(id, 64)) return [];
  const put = function (type, p, when) { p.merchantId = id; if (when && !isNaN(Date.parse(when))) p.when = String(when); out.push({ type: type, key: id, payload: p }); };
  put('merchant.set', { set: set }, rec.created);
  let at = 'new';
  (Array.isArray(rec.activity) ? rec.activity : []).forEach(function (h) {
    if (!h) return;
    if ((h.kind === 'stage' || h.kind === 'created') && STAGES.indexOf(h.to) >= 0 && h.to !== at) { put('merchant.stage', { to: h.to, note: String(h.note || '').slice(0, 2000) }, h.at); at = h.to; }
    else if (h.kind === 'note' && isStr(h.detail, 1e9)) for (let i = 0; i < h.detail.length; i += 2000) { const t = h.detail.slice(i, i + 2000); if (t.trim()) put('merchant.note', { text: t }, h.at); }   /* a long note arrives in parts, never cut short */
  });
  if (STAGES.indexOf(rec.status) >= 0 && rec.status !== at) put('merchant.stage', { to: rec.status }, rec.updated);
  return out;
}

const MERCHANTS = defineModule({
  name: 'merchants', version: 1, layer: 'operations',
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'the office merchant book by minted id; field by field, latest wins per field; every stage move and note kept; a shared name is shown, never merged' },
  facts: {
    'merchant.set': { authority: 'any', validate: vSet, doc: 'A merchant added or changed, field by field. payload {merchantId, set: {name?, vertical?, contact?, email?, phone?, location?, siteUrl?, source?, campaign?, partner?, monthlyCardVolumeCents?, cardSharePct?}, when?}.' },
    'merchant.stage': { authority: 'any', validate: vStage, doc: 'A merchant moved in the funnel. payload {merchantId, to: ' + STAGES.join('|') + ', note?, when?}.' },
    'merchant.note': { authority: 'any', validate: vNote, doc: 'A dated note on a merchant. payload {merchantId, text, when?}.' }
  },
  views: { merchants: function (facts) { return fold(facts); } }
});

module.exports = { MERCHANTS: MERCHANTS, fold: fold, factsOf: factsOf, nameKey: nameKey, FIELDS: FIELDS, STAGES: STAGES, AGG: AGG };

});
__def("modules/sale.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js"}, function (module, exports, require) {
'use strict';
/* @facts @module @auction @money — A SALE DAY AT AN AUCTION (facts/modules/sale.js): who holds which number, what each lot went for and to whom, what every buyer paid, what was carried out, and what the sellers
   got. What it all comes to is worked out from this and never written down: packs/auction/house/books.js, with the fee math of packs/auction/feemath.js. The lots themselves are facts/modules/lots.js.

     sale.set      a sale: its name, its day, the buyer's premium, the tax, open or closed. Once somebody has paid, what a buyer owes cannot change under them
     person.set    somebody the house deals with, a buyer or a seller or both, kept from sale to sale. That an ID was looked at is kept; what is on it never is
     bidder.in     a person gets a number for a sale (or an online name stands for one), with their tax certificate as it is that day (bidder.cert: it came later). bidder.drop: the number was given by mistake
     hammer.fall   a lot went: sold, passed, or bought back by its seller. hammer.fix: it was not so. Free while nobody has paid, a manager's after that
     buyer.pay     a paper check, a wire, or money that came in on the bidding site. Cash and cards go over the counter like in any shop: on a check of their own (checks.js) whose name says whose they are
                   (checkId), so drawers, readers and refunds work as they do everywhere. books.js counts both
     buyer.back / buyer.bounced / buyer.adjust   money handed back, a check the bank returned, and a correction with its reason
     lots.out      what the buyer carried away
     seller.set / seller.cost / seller.paid      what the house takes from a seller, what was spent or paid ahead for them, and the money they got */
const { defineModule } = require('./define'), incfold = require('../core/incfold');
const AGG = 'sale', CHANNELS = ['floor', 'online', 'phone', 'absentee'], MODES = ['each', 'onemoney', 'choice'], CLASSES = ['general', 'farm', 'titled', 'other'], RULE = ['taxable', 'exemptWithCert', 'exempt'], HOWS = ['check', 'wire', 'online'], OUT = ['check', 'cash', 'ach'], FELL = ['sold', 'passed', 'buyback'], MOST = 1e9;
/* @facts @validate — the small checks every fact here needs */
const isId = function (v) { return typeof v === 'string' && /^[\w-]{1,64}$/.test(v) && v !== '__proto__'; }, text = function (v, max, empty) { return typeof v === 'string' && v.length <= max && (empty || v.trim().length > 0); }, whole = function (v, a, b) { return Number.isInteger(v) && v >= a && v <= b; }, cents = function (v) { return whole(v, 0, MOST); }, flag = function (v) { return typeof v === 'boolean'; };
/* @facts @validate @clock — a day as it is written, and one that exists */
const day = function (v) { if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(v)) return false; const d = new Date(v + 'T00:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === v; };
/* @facts @validate — a bidder's number as people say it: digits, or an online name's number with a letter before it */
const isNo = function (v) { return typeof v === 'string' && /^[A-Z]{0,2}[1-9]\d{0,5}$/.test(v); };
/* @facts @validate — one word for a part that is right, or what is wrong with it */
const part = function (ok, why) { return function (v) { return ok(v) ? null : why; }; };
/* @facts @validate @price — steps of a rate as the fee math reads them: [{uptoCents, bp}], rising, the last one open */
const steps = function (v) { return Array.isArray(v) && v.length >= 1 && v.length <= 20 && v.every(function (b, i) { const last = i === v.length - 1; return b && typeof b === 'object' && Object.keys(b).every(function (k) { return k === 'uptoCents' || k === 'bp'; }) && whole(b.bp, 0, 10000) && (last ? b.uptoCents === null : whole(b.uptoCents, 1, MOST) && (!i || b.uptoCents > v[i - 1].uptoCents)); }); };
/* what a sale, a person and a seller's terms are made of. This may only widen after a release (a fact is kept for good) */
const SALE = { name: part(function (v) { return text(v, 80); }, 'the name is up to 80 characters'), date: part(day, 'the day is written 2026-12-31'), place: part(function (v) { return text(v, 120, true); }, 'the place is short'), floor: part(steps, 'the premium in the room is steps of a rate'), online: part(steps, 'the premium online is steps of a rate'), capCents: part(function (v) { return v === null || whole(v, 1, MOST); }, 'the most premium on one lot is whole cents, or none'), taxMilli: part(function (v) { return whole(v, 0, 25000); }, 'the tax is thousandths of a percent, 25 percent at most'), premiumTaxed: part(flag, 'premiumTaxed is yes or no'),
  classes: part(function (v) { return !!v && typeof v === 'object' && Object.keys(v).length === CLASSES.length && CLASSES.every(function (k) { return RULE.indexOf(v[k]) >= 0; }); }, 'classes says for each kind of goods whether it is taxed'), first: part(function (v) { return whole(v, 1, 99999); }, 'the first number is from 1'), state: part(function (v) { return v === 'open' || v === 'closed'; }, 'a sale is open or closed'), words: part(function (v) { return text(v, 1000, true); }, 'the words on the bill are up to 1000 characters') };
const PERSON = { name: part(function (v) { return text(v, 80); }, 'the name is up to 80 characters'), phone: part(function (v) { return text(v, 30, true); }, 'the phone is short'), email: part(function (v) { return text(v, 120, true); }, 'the email is up to 120 characters'), address: part(function (v) { return text(v, 200, true); }, 'the address is up to 200 characters'), idSeen: part(flag, 'idSeen is yes or no'), cert: part(function (v) { return text(v, 60, true); }, 'the certificate is its number'), certState: part(function (v) { return text(v, 30, true); }, 'the state is short'), certUntil: part(function (v) { return v === '' || day(v); }, 'the certificate ends on a day'), note: part(function (v) { return text(v, 300, true); }, 'the note is up to 300 characters') };
const SELLER = { steps: part(steps, 'the commission is steps of a rate'), kind: part(function (v) { return ['flat', 'sliding', 'incremental'].indexOf(v) >= 0; }, 'kind is flat, sliding or incremental'), basis: part(function (v) { return ['item', 'line', 'consignor'].indexOf(v) >= 0; }, 'basis is item, line or consignor'), minCents: part(function (v) { return v === null || cents(v); }, 'the least is whole cents, or none'), lotFee: part(cents, 'the fee for a lot is whole cents'), noSale: part(cents, 'the fee for a lot that did not sell is whole cents'), backBp: part(function (v) { return whole(v, 0, 10000); }, 'the fee for a lot bought back is a rate') };
/* @facts @validate — the ids a fact must have, the set of parts it may have, and nothing else */
function shape(ids, parts, more) {
  return function (p) {
    if (!p || typeof p !== 'object' || Array.isArray(p)) return 'the payload is an object'; for (const k of ids) if (!isId(p[k])) return k + ' names it';
    if (parts) { const s = p.set; if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed'; for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(parts, k)) return 'nobody knows what ' + k + ' is'; const no = parts[k](s[k]); if (no) return no; } }
    const m = more || {}; for (const k of Object.keys(m)) { const no = m[k](p[k]); if (no) return no; } const x = Object.keys(p).find(function (k) { return ids.indexOf(k) < 0 && !(k in m) && !(parts && k === 'set'); }); return x ? 'nobody knows what ' + x + ' is' : null;
  };
}
/* @facts @validate — a part that may be left out */
const may = function (f) { return function (v) { return v === undefined ? null : f(v); }; };
const NO = part(isNo, 'the number is digits, with up to two letters before them'), CENTS1 = part(function (v) { return whole(v, 1, MOST); }, 'the money is whole cents, from one'), WHY = part(function (v) { return text(v, 200); }, 'say why, in up to 200 characters'), REF = may(part(function (v) { return text(v, 40, true); }, 'the number on the check is up to 40 characters')), ID = part(isId, 'it needs an id of its own');
/* @facts @validate @auction — a lot that went: what it was, how, for how much, to whom */
function vFall(p) {
  const no = shape(['sale', 'id', 'by'], null, { lot: may(function (v) { return v === null || isId(v) ? null : 'lot is the id of a lot on the list'; }), lotNo: part(function (v) { return text(v, 20); }, 'the lot number is up to 20 characters'), title: part(function (v) { return text(v, 200, true); }, 'the title is up to 200 characters'), as: part(function (v) { return FELL.indexOf(v) >= 0; }, 'as is one of ' + FELL.join(', ')), unitCents: part(cents, 'the price is whole cents'), qty: part(function (v) { return whole(v, 1, 100000); }, 'how many is a number from 1'), mode: part(function (v) { return MODES.indexOf(v) >= 0; }, 'mode is one of ' + MODES.join(', ')), no: may(function (v) { return v === null || isNo(v) ? null : 'the number is digits, with up to two letters before them'; }), channel: may(part(function (v) { return CHANNELS.indexOf(v) >= 0; }, 'channel is one of ' + CHANNELS.join(', '))), goods: may(part(function (v) { return CLASSES.indexOf(v) >= 0; }, 'goods is one of ' + CLASSES.join(', '))), seller: may(function (v) { return v === null || isId(v) ? null : 'seller is a person'; }) })(p); if (no) return no;
  if (p.as === 'sold' && (!isNo(p.no) || p.unitCents < 1 || CHANNELS.indexOf(p.channel) < 0)) return 'a lot that is sold has a price, a buyer\'s number and a channel'; if (p.as !== 'sold' && p.no != null) return 'only a lot that is sold has a buyer'; if (p.mode === 'choice' && p.qty !== 1) return 'of a choice, each piece is a line of its own'; return p.mode === 'each' && p.unitCents * p.qty > MOST ? 'that is more money than one line may be' : null;
}
/* @facts @fold — a sale nothing is known of yet */
function blank(id) { return { sale: id, name: '', date: '', place: '', floor: [{ uptoCents: null, bp: 0 }], online: [{ uptoCents: null, bp: 0 }], capCents: null, taxMilli: 0, premiumTaxed: true, classes: { general: 'exemptWithCert', farm: 'exemptWithCert', titled: 'exemptWithCert', other: 'exemptWithCert' }, first: 1, state: 'open', words: '', known: false, bidders: new Map(), falls: new Map(), pays: new Map(), backs: new Map(), adjusts: new Map(), sellers: new Map(), costs: new Map(), paid: new Map(), dropped: new Map(), closedAt: 0, n: 0 }; }
const INC = {
  init: function () { return { sales: new Map(), people: new Map(), n: 0 }; },
  /* @facts @fold @auction @money — one fact onto its sale. The first word under an id stands, and what changes one names it */
  step: function (s, e) {
    const p = e.payload, by = e.actor == null ? null : String(e.actor), at = e.at; s.n++;
    if (e.type === 'person.set') { const o = s.people.get(p.person) || { person: p.person, name: '', phone: '', email: '', address: '', idSeen: false, cert: '', certState: '', certUntil: '', note: '', barred: '', since: at }; s.people.set(p.person, Object.assign({}, o, p.set)); return; }
    if (e.type === 'person.bar') { const o = s.people.get(p.person); if (o) s.people.set(p.person, Object.assign({}, o, { barred: p.off ? '' : p.why })); return; }
    let x = s.sales.get(p.sale); if (!x) s.sales.set(p.sale, x = blank(p.sale)); x.n++; const first = function (m, id, v) { if (!m.has(id)) m.set(id, Object.assign({ by: by, at: at }, v)); };
    if (e.type === 'sale.set') { x.known = true; Object.assign(x, p.set); if (p.set.state === 'closed') x.closedAt = at; }
    else if (e.type === 'bidder.in') first(x.bidders, p.no, { no: p.no, person: p.person, channel: p.channel, cert: p.cert || '', certUntil: p.certUntil || '' });
    else if (e.type === 'bidder.cert') { const y = x.bidders.get(p.no); if (y) x.bidders.set(p.no, Object.assign({}, y, { cert: p.cert, certUntil: p.certUntil || '' })); }
    else if (e.type === 'bidder.drop') { x.bidders.delete(p.no); x.dropped.set(p.no, at); }
    else if (e.type === 'hammer.fall') first(x.falls, p.id, { id: p.id, lot: p.lot || null, lotNo: p.lotNo, title: p.title, as: p.as, unitCents: p.unitCents, qty: p.qty, mode: p.mode, no: p.no || null, channel: p.channel || 'floor', goods: p.goods || null, seller: p.seller === undefined ? null : p.seller || '', off: null, held: false, outAt: 0, fixes: 0 });
    else if (e.type === 'hammer.fix' || e.type === 'hammer.mend') { const f = x.falls.get(p.id); if (f) { const n = Object.assign({}, f, p.set, { fixes: f.fixes + 1 }); if (p.set.seller === null) n.seller = ''; if (p.set.off !== undefined) n.off = p.set.off ? { by: by, at: at, why: p.why || '' } : null; x.falls.set(p.id, n); } }
    else if (e.type === 'buyer.pay') first(x.pays, p.pay, { pay: p.pay, no: p.no, how: p.how, cents: p.cents, ref: p.ref || '', on: e.station, bounced: false });
    else if (e.type === 'buyer.bounced') { const y = x.pays.get(p.pay); if (y) x.pays.set(p.pay, Object.assign({}, y, { bounced: !p.off })); }
    else if (e.type === 'buyer.back') first(x.backs, p.id, { id: p.id, no: p.no, pay: p.pay, cents: p.cents, how: p.how, why: p.why, on: e.station });
    else if (e.type === 'buyer.adjust') first(x.adjusts, p.id, { id: p.id, no: p.no, cents: p.cents, why: p.why });
    else if (e.type === 'lots.out') p.ids.forEach(function (id) { const f = x.falls.get(id); if (f) x.falls.set(id, Object.assign({}, f, { outAt: p.off ? 0 : f.outAt || at })); });
    else if (e.type === 'seller.set') x.sellers.set(p.person, Object.assign({ person: p.person, steps: [{ uptoCents: null, bp: 0 }], kind: 'flat', basis: 'line', minCents: null, lotFee: 0, noSale: 0, backBp: 0 }, x.sellers.get(p.person), p.set));
    else if (e.type === 'seller.cost') first(x.costs, p.id, { id: p.id, person: p.person, cents: p.cents, what: p.what, ahead: !!p.ahead });
    else if (e.type === 'seller.paid') first(x.paid, p.id, { id: p.id, person: p.person, cents: p.cents, how: p.how, ref: p.ref || '', on: e.station });
  },
  /* @facts @fold @auction — the sales, the newest day first, and the people by name */
  view: function (s) { const sales = Array.from(s.sales.values()).filter(function (x) { return x.known; }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : a.name.localeCompare(b.name); }); return { byId: s.sales, sales: sales, open: sales.filter(function (x) { return x.state === 'open'; }), people: s.people, n: s.n }; }
};
/* @facts @fold @auction — the sales from their facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
const TYPES = /^(sale|person|bidder|hammer|buyer|lots|seller)\./, seen = new WeakMap();
/* @facts @hub @auction — a sale as this hub has it, with what is in the same delivery. The hub's own list only grows, so it is read once */
function saleOf(held, id) {
  let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, s: INC.init() }); for (; b.n < held.master.length; b.n++) if (held.master[b.n].aggregate === AGG) INC.step(b.s, held.master[b.n]);
  const more = held.staged.filter(function (e) { return e.aggregate === AGG && (e.payload.sale === id || !e.payload.sale); }); if (!more.length) return { x: b.s.sales.get(id) || blank(id), people: b.s.people };
  const x = b.s.sales.get(id), s = { sales: new Map(), people: new Map(b.s.people), n: 0 }; if (x) { const c = Object.assign({}, x); ['bidders', 'dropped', 'falls', 'pays', 'backs', 'adjusts', 'sellers', 'costs', 'paid'].forEach(function (k) { c[k] = new Map(x[k]); }); s.sales.set(id, c); } more.forEach(function (e) { INC.step(s, e); }); return { x: s.sales.get(id) || blank(id), people: s.people };
}
/* @facts @auction @money — whether money of a buyer is in: what they were told they owe is then theirs to rely on */
function hasPaid(x, no) { return Array.from(x.pays.values()).some(function (y) { return (no == null || y.no === no) && !y.bounced; }); }
/* @facts @auction @card @money — the same over the counter: on a check named after the sale and the number (or after the sale alone). Read once, like the sale itself */
const counters = new WeakMap(); function cardPaid(held, sale, no) { let b = counters.get(held.master); if (!b || held.master.length < b.n) counters.set(held.master, b = { n: 0, ids: new Set() }); for (; b.n < held.master.length; b.n++) { const e = held.master[b.n]; if (e.type === 'check.pay' && OURS.test(e.payload.id)) b.ids.add(e.payload.id); } const id = 'sale_' + sale + '_' + (no == null ? '' : no + '_'), is = function (x) { return String(x).indexOf(id) === 0; }; return Array.from(b.ids).some(is) || held.staged.some(function (e) { return e.type === 'check.pay' && is(e.payload.id); }); }
/* @facts @auction @card — the check a buyer's card goes on: its name says whose it is */
const OURS = /^sale_/;
/* @facts @auction @card — such a name, from the sale, the number and a part of its own */
function checkId(sale, no, n) { return 'sale_' + sale + '_' + no + '_' + n; }
/* @facts @auction @clock — whether a sale was closed already when this was written down. A screen without a connection sends what it sold before the closing afterwards, and that counts */
function shut(x, e) { return x.state !== 'open' && !(e.at < x.closedAt); }
/* what each fact may not do, though its shape is right: null, or why not */
const RULES = {
  sale: function (p, who, staff, e, held) { const x = saleOf(held, p.sale).x, money = ['date', 'floor', 'online', 'capCents', 'taxMilli', 'premiumTaxed', 'classes'].filter(function (k) { return k in p.set && JSON.stringify(p.set[k]) !== JSON.stringify(x[k]); }); return money.length && (hasPaid(x) || cardPaid(held, p.sale)) ? 'somebody has paid in this sale already: the day, the premium and the tax stay as they are' : null; },
  in: function (p, who, staff, e, held) { const o = saleOf(held, p.sale), b = o.x.bidders.get(p.no), q = o.people.get(p.person); return !o.x.known ? 'there is no such sale' : shut(o.x, e) ? 'that sale is closed' : !q ? 'nobody knows that person' : q.barred ? q.name + ' may not bid here: ' + q.barred : b ? 'number ' + p.no + ' is taken already. Give another one' : o.x.dropped.get(p.no) >= e.at ? 'number ' + p.no + ' was just taken back from somebody. Give another one, or try again in a few minutes' : null; },
  cert: function (p, who, staff, e, held) { const x = saleOf(held, p.sale).x; return !x.bidders.has(p.no) ? 'nobody has that number' : hasPaid(x, p.no) || cardPaid(held, p.sale, p.no) ? 'number ' + p.no + ' has paid already. Give the tax back as a correction' : null; },
  drop: function (p, who, staff, e, held) { const x = saleOf(held, p.sale).x; return !x.bidders.has(p.no) ? 'nobody has that number' : Array.from(x.falls.values()).some(function (f) { return f.no === p.no && !f.off; }) || hasPaid(x, p.no) || cardPaid(held, p.sale, p.no) ? 'number ' + p.no + ' has bought or paid something: it stays' : null; },
  /* @auction @permission — a lot goes once; pieces of it go until none is left */
  fall: function (p, who, staff, e, held) {
    const x = saleOf(held, p.sale).x; if (!x.known) return 'there is no such sale'; if (shut(x, e)) return 'that sale is closed'; if (x.falls.has(p.id)) return 'that is written down already'; if (p.lot == null) return null;
    const had = Array.from(x.falls.values()).filter(function (f) { return f.lot === p.lot && !f.off; }); if (!had.length) return null; const last = had.find(function (f) { return f.as !== 'sold'; }) || had[0], n = had.reduce(function (t, f) { return t + f.qty; }, 0), lot = lotOf(held, p.lot); /* pieces go one by one; the ones nobody wants may pass, or go back to the seller */ return last.as === 'sold' && p.mode !== 'onemoney' && last.mode !== 'onemoney' && lot && n + p.qty <= lot.qty ? null : 'lot ' + p.lotNo + ' is written down already' + (last.as === 'sold' ? ': number ' + last.no : '') + '. Look at it first';
  },
  fix: function (p, who, staff, e, held) { const x = saleOf(held, p.sale).x, f = x.falls.get(p.id); if (!f) return 'there is no such lot'; if (shut(x, e)) return 'that sale is closed'; const no = after(f, p.set); if (no) return no; const free = e.type === 'hammer.mend'; if (free) return null; if (f.outAt) return 'that lot was handed out already: a manager changes it'; const ns = [f.no, p.set.no].filter(Boolean); return ns.some(function (n) { return hasPaid(x, n) || cardPaid(held, p.sale, n); }) ? 'that buyer has paid already: a manager changes it' : Array.from(x.paid.values()).length && sellerPaid(x, f, held) ? 'the seller has their money already: a manager changes it' : null; },
  pay: function (p, who, staff, e, held) { const x = saleOf(held, p.sale).x; return !x.known ? 'there is no such sale' : x.pays.has(p.pay) ? 'that payment is written down already' : !x.bidders.has(p.no) && !Array.from(x.falls.values()).some(function (f) { return f.no === p.no; }) ? 'nobody has number ' + p.no : null; },
  bounced: function (p, who, staff, e, held) { const x = saleOf(held, p.sale).x, y = x.pays.get(p.pay); return !y ? 'there is no such payment' : y.how !== 'check' ? 'only a check comes back from the bank' : null; },
  back: function (p, who, staff, e, held) { const x = saleOf(held, p.sale).x, y = x.pays.get(p.pay), was = Array.from(x.backs.values()).filter(function (b) { return b.pay === p.pay; }); return !y || y.no !== p.no ? 'there is no such payment' : x.backs.has(p.id) ? 'that is written down already' : y.bounced ? 'the bank returned that check: there is nothing to give back' : p.had != null && p.had !== was.reduce(function (n, b) { return n + b.cents; }, 0) ? 'somebody gave money back on that payment a moment ago. Look at it again' : was.reduce(function (n, b) { return n + b.cents; }, 0) + p.cents > y.cents ? 'that is more than is left of that payment' : null; },
  adjust: function (p, who, staff, e, held) { return saleOf(held, p.sale).x.adjusts.has(p.id) ? 'that is written down already' : null; },
  out: function (p, who, staff, e, held) { const x = saleOf(held, p.sale).x; return p.ids.some(function (id) { const f = x.falls.get(id); return !f || f.off || f.as !== 'sold'; }) ? 'one of those was not sold' : null; },
  cost: function (p, who, staff, e, held) { return saleOf(held, p.sale).x.costs.has(p.id) ? 'that is written down already' : null; },
  paid: function (p, who, staff, e, held) { const x = saleOf(held, p.sale).x; return x.paid.has(p.id) ? 'that is written down already' : p.had != null && p.had !== Array.from(x.paid.values()).reduce(function (n, y) { return y.person === p.person ? n + y.cents : n; }, 0) ? 'somebody paid this seller a moment ago. Look at the statement again' : null; }
};
/* @facts @hub @auction — a lot of the list, by its id */
function lotOf(held, id) { let n = null; held.master.concat(held.staged).forEach(function (e) { if (e.type === 'lot.set' && e.payload.lotId === id) n = Object.assign(n || { qty: 1 }, e.payload.set); }); return n; }
/* @facts @auction @money — whether the seller of a lot that went was paid in this sale */
function sellerPaid(x, f, held) { const lot = f.lot ? lotOf(held, f.lot) : null, who = f.seller != null ? f.seller : lot && lot.seller; return !!who && Array.from(x.paid.values()).some(function (y) { return y.person === who; }); }
/* @facts @auction @validate — what a changed lot would be, judged like a new one */
function after(f, set) { const n = Object.assign({}, f, set); return vFall(Object.assign({ sale: 's', id: 'i', by: 'b', lotNo: n.lotNo, title: n.title, as: n.as, unitCents: n.unitCents, qty: n.qty, mode: n.mode, channel: n.channel, no: n.no }, {})); }
/* what may be changed of a lot that went */
const FIX = { as: part(function (v) { return FELL.indexOf(v) >= 0; }, 'as is one of ' + FELL.join(', ')), unitCents: part(cents, 'the price is whole cents'), qty: part(function (v) { return whole(v, 1, 100000); }, 'how many is a number from 1'), mode: part(function (v) { return MODES.indexOf(v) >= 0; }, 'mode is one of ' + MODES.join(', ')), no: part(function (v) { return v === null || isNo(v); }, 'the number is digits, with up to two letters before them'), channel: part(function (v) { return CHANNELS.indexOf(v) >= 0; }, 'channel is one of ' + CHANNELS.join(', ')), title: part(function (v) { return text(v, 200, true); }, 'the title is up to 200 characters'), goods: part(function (v) { return CLASSES.indexOf(v) >= 0; }, 'goods is one of ' + CLASSES.join(', ')), seller: part(function (v) { return v === null || isId(v); }, 'seller is a person'), off: part(flag, 'off is yes or no'), held: part(flag, 'held is yes or no') };
const by = { authority: 'self', self: 'by', late: true }, boss = function (right) { return { authority: 'needs:' + right, pin: true }; }, yes = may(part(flag, 'off is yes or no'));
/* @facts @validate @money — a buyer's payment */
const vPay = function (p) { const no = shape(['sale', 'pay', 'by'], null, { no: NO, how: part(function (v) { return HOWS.indexOf(v) >= 0; }, 'how is one of ' + HOWS.join(', ')), cents: CENTS1, ref: REF })(p); return no; };
const SALEDAY = defineModule({
  name: 'sale', version: 1, layer: 'operations', requires: ['staff', 'lots'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'an auction\'s sales: bidders, what each lot went for, money in, lots out, money to the sellers; nothing changed or deleted' },
  facts: {
    'sale.set': Object.assign({ validate: shape(['sale'], SALE), rule: RULES.sale, doc: 'A sale. payload {sale, set: {name?, date?, place?, floor?, online?, capCents?, taxMilli?, premiumTaxed?, classes?, first?, state?, words?}}. floor, online: [{uptoCents, bp}], the last one open.' }, boss('settings')),
    'person.set': Object.assign({ validate: shape(['person', 'by'], PERSON), doc: 'A buyer or seller. payload {person, by, set: {name?, phone?, email?, address?, idSeen?, cert?, certState?, certUntil?, note?}}.' }, by),
    'person.bar': Object.assign({ validate: shape(['person'], null, { why: may(WHY), off: yes }), rule: function (p) { return p.off || p.why ? null : 'say why'; }, doc: 'Somebody may not bid here, or may again. payload {person, why} or {person, off}.' }, boss('adjust')),
    'bidder.in': Object.assign({ validate: shape(['sale', 'person', 'by'], null, { no: NO, channel: part(function (v) { return CHANNELS.indexOf(v) >= 0; }, 'channel is one of ' + CHANNELS.join(', ')), cert: may(PERSON.cert), certUntil: may(PERSON.certUntil) }), rule: RULES.in, doc: 'A person gets a number. payload {sale, person, by, no, channel, cert?, certUntil?}. cert: their tax certificate as it was that day; one that comes later changes no old bill.' }, by),
    'bidder.cert': Object.assign({ validate: shape(['sale', 'by'], null, { no: NO, cert: PERSON.cert, certUntil: may(PERSON.certUntil) }), rule: RULES.cert, doc: 'The tax certificate of a number, or none (empty), before they pay. payload {sale, by, no, cert, certUntil?}.' }, by),
    'bidder.drop': Object.assign({ validate: shape(['sale', 'by'], null, { no: NO }), rule: RULES.drop, doc: 'A number nobody used is free again. payload {sale, by, no}.' }, by),
    'hammer.fall': Object.assign({ validate: vFall, rule: RULES.fall, doc: 'A lot went. payload {sale, id, by, lot?, lotNo, title, as, unitCents, qty, mode, no?, channel?, goods?, seller?}.' }, by),
    'hammer.fix': Object.assign({ validate: shape(['sale', 'id', 'by'], FIX, { why: may(WHY) }), rule: RULES.fix, doc: 'It was not so, and nobody has paid yet. payload {sale, id, by, set, why?}.' }, by),
    'hammer.mend': Object.assign({ validate: shape(['sale', 'id'], FIX, { why: WHY }), rule: RULES.fix, doc: 'The same after money went over the counter, or a lot that is in dispute. payload {sale, id, set, why}.' }, boss('adjust')),
    'buyer.pay': Object.assign({ validate: vPay, rule: RULES.pay, doc: 'Money from a buyer. payload {sale, pay, by, no, how, cents, ref?}.' }, by),
    'buyer.bounced': Object.assign({ validate: shape(['sale', 'pay'], null, { off: yes }), rule: RULES.bounced, doc: 'The bank returned a check. payload {sale, pay, off?}.' }, boss('adjust')),
    'buyer.back': Object.assign({ validate: shape(['sale', 'id', 'pay'], null, { no: NO, cents: CENTS1, how: part(function (v) { return ['check', 'wire'].indexOf(v) >= 0; }, 'how is check or wire'), why: WHY, had: may(part(cents, 'had is whole cents')) }), rule: RULES.back, doc: 'Money handed back. payload {sale, id, pay, no, cents, how, why, had?}. had: what had gone back of it before.' }, boss('adjust')),
    'buyer.adjust': Object.assign({ validate: shape(['sale', 'id'], null, { no: NO, cents: part(function (v) { return whole(v, -MOST, MOST) && v !== 0; }, 'the money is whole cents, more or less'), why: WHY }), rule: RULES.adjust, doc: 'A correction of what a buyer owes. payload {sale, id, no, cents, why}.' }, boss('adjust')),
    'lots.out': Object.assign({ validate: shape(['sale', 'by'], null, { ids: part(function (v) { return Array.isArray(v) && v.length >= 1 && v.length <= 500 && v.every(isId) && new Set(v).size === v.length; }, 'ids names what went'), off: yes }), rule: RULES.out, doc: 'What the buyer carried away, or did not after all. payload {sale, by, ids, off?}.' }, by),
    'seller.set': Object.assign({ validate: shape(['sale', 'person'], SELLER), doc: 'What the house takes from a seller. payload {sale, person, set: {steps?, kind?, basis?, minCents?, lotFee?, noSale?, backBp?}}.' }, boss('settings')),
    'seller.cost': Object.assign({ validate: shape(['sale', 'id', 'person'], null, { cents: CENTS1, what: part(function (v) { return text(v, 80); }, 'say what it was for'), ahead: may(part(flag, 'ahead is yes or no')) }), rule: RULES.cost, doc: 'Spent for a seller, or paid to them ahead. payload {sale, id, person, cents, what, ahead?}.' }, boss('adjust')),
    'seller.paid': Object.assign({ validate: shape(['sale', 'id', 'person'], null, { cents: CENTS1, how: part(function (v) { return OUT.indexOf(v) >= 0; }, 'how is one of ' + OUT.join(', ')), ref: REF, had: may(part(cents, 'had is whole cents')) }), rule: RULES.paid, doc: 'Money a seller got. payload {sale, id, person, cents, how, ref?, had?}. had: what they had got before, as whoever paid saw it, so two desks never pay the same twice.' }, boss('adjust'))
  },
  views: { sale: fold }
});
module.exports = { SALE: SALEDAY, fold: fold, AGG: AGG, checkId: checkId, OURS: OURS, isNo: isNo, CHANNELS: CHANNELS, MODES: MODES, CLASSES: CLASSES, HOWS: HOWS, day: day };

});
__def("modules/asks.js", {}, function (module, exports, require) {
/* @facts @catalog — WHAT IS ASKED WITH A DISH, AND WHEN IT IS SERVED (facts/modules/asks.js): the questions of an item read into one plain list, for the register, the guests' page and the hub alike.
   This repo's own file.

   A question is written on the item itself, or is a shared list many dishes ask (menu.list: the dressings once, for every salad). An answer may ask something more ("House salad" asks for the dressing) and
   may be served only at certain hours. flat() makes of all that one list in the order it is asked: each question with its options, `if: [question, option]` where it is only asked after that answer, and `from` the shared list it is. What
   somebody picked is then a list beside it, and a question that is not asked has nothing picked. */
'use strict';
const DEEP = 4, MANY = 40;
/* @facts @validate — text up to max long; empty only where allowed */
function text(v, max, mayBeEmpty) { return typeof v === 'string' && (mayBeEmpty || v.trim().length > 0) && v.length <= max; }
/* @facts @validate — an id that can be a key: short, and none of the words an object already has */
function isId(v) { return text(v, 64) && !/^(__proto__|constructor|prototype)$/.test(v); }
/* @facts @validate @money — whole cents from zero up, never a dollar decimal */
function isCents(v) { return Number.isSafeInteger(v) && v >= 0 && v <= 10000000; }
/* @facts @validate — nothing on a fact that nobody declared */
function only(p, names) { const x = Object.keys(p).filter(function (k) { return names.indexOf(k) < 0; }); return x.length ? '"' + x[0] + '" does not belong on this fact' : null; }
/* @facts @validate @catalog — the options of a question: a name and whole cents each, what it asks next (a shared list) and when it is served */
function options(v) {
  if (!Array.isArray(v) || !v.length || v.length > 60) return 'a group has 1 to 60 options';
  for (const o of v) { if (!o || typeof o !== 'object' || !text(o.name, 60) || !isCents(o.cents) || only(o, ['name', 'cents', 'ask', 'time'])) return 'an option is a name and whole cents'; if ((o.ask !== undefined && !isId(o.ask)) || (o.time !== undefined && !isId(o.time))) return 'what an option asks next, and when it is served, are names of a list and of hours'; }
  return null;
}
/* @facts @validate @catalog — how many may be picked */
function many(g) { return !Number.isInteger(g.min) || !Number.isInteger(g.max) || g.min < 0 || g.max < 1 || g.min > g.max || g.min > g.options.length ? 'min and max say how many may be picked' : null; }
/* @facts @validate @catalog — an item's choices: groups like Patty or Extras, each with how many may be picked and its options, or the name of a shared list */
function choices(v) {
  if (!Array.isArray(v) || v.length > 20) return 'choices are up to 20 groups';
  for (const g of v) {
    if (g && typeof g === 'object' && g.list !== undefined) { if (!isId(g.list) || only(g, ['list'])) return 'a shared list is asked by its name alone'; continue; }
    if (!g || typeof g !== 'object' || !text(g.name, 60) || only(g, ['name', 'min', 'max', 'options'])) return 'a group of choices has a name, how many (min, max) and its options'; const why = options(g.options) || many(g); if (why) return why;
  }
  return null;
}
/* @facts @catalog — a name as it is compared: small letters, no space around it */
const same = function (n) { return String(n).trim().toLowerCase(); };
/* @facts @catalog — an item's questions as they are asked now, in order. x: {lists, times, short}: the shared lists and the hours by their ids, and the names that ran out (small letters) */
function flat(raw, x) {
  const out = [];
  const add = function (g, after, path) {
    const from = g.list; if (g.list) { const l = x.lists.get(g.list); if (!l || l.gone || !l.options.length || path.indexOf(g.list) >= 0) return; path = path.concat(g.list); g = l; } if (out.length >= MANY) return;
    const at = out.length, q = { name: g.name, min: g.min, max: g.max, options: g.options.map(function (o) { const y = { name: o.name, cents: o.cents }, t = o.time && x.times.get(o.time); if (x.short.has(same(o.name))) y.out = true; if (t && !t.gone) y.time = t; return y; }) }; if (after) q.if = after; if (from) q.from = from; out.push(q);
    if (path.length < DEEP) g.options.forEach(function (o, i) { if (o.ask) add({ list: o.ask }, [at, i], path); });
  };
  raw.forEach(function (g) { add(g, null, []); }); return out;
}
/* @facts @order @catalog — which of the questions are asked, with what is picked so far: a list of yes and no beside them. picked(question, option) says whether it is */
function asked(list, picked) { const on = []; list.forEach(function (g, k) { on.push(!g.if || (on[g.if[0]] && !!picked(g.if[0], g.if[1]))); }); return on; }
/* @facts @order @catalog — how many must be picked of a question: what ran out cannot be, nor, with a moment given, what is not served then */
function need(g, at) { return Math.min(g.min, g.options.filter(function (o) { return !o.out && (at === undefined || served(o.time, at)); }).length); }
/* @facts @catalog — questions as they are written, read with the menu as it is (menu.js, view) */
function flatBy(raw, view) { const of = function (l, k) { return new Map(l.map(function (x) { return [x[k], x]; })); }; return flat(raw, { lists: of(view.lists, 'list'), times: of(view.times, 'time'), short: new Map(view.short.map(function (x) { return [same(x.name), x]; })) }); }
/* @facts @order @render — what is on a dish, and how it is wanted, in the cook's words. n: 1 no, 2 extra, 3 light, 4 on the side */
function how(w, n) { return n === 4 ? w[0].toUpperCase() + w.slice(1) + ' on the side' : ['', 'No ', 'Extra ', 'Light '][n] + w; }

const clocks = new Map();
/* @clock @validate — what the clock on the wall of a place says at a moment, or null when there is no such place */
function clockOf(tz) { if (!clocks.has(tz)) { let f = null; try { f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', weekday: 'short', hour: 'numeric', minute: 'numeric' }); } catch (e) { /* no such place */ } clocks.set(tz, f); } return clocks.get(tz); }
/* @clock @validate — a minute of the day; the days of the week, 0 for Sunday, each once; a zone there is */
function minute(v) { return Number.isInteger(v) && v >= 0 && v < 1440; }
/* @clock @validate — see above */
function days(v) { return Array.isArray(v) && v.length <= 7 && v.every(function (d, i) { return Number.isInteger(d) && d >= 0 && d <= 6 && v.indexOf(d) === i; }); }
/* @clock @validate — see above */
function zone(v) { return text(v, 60) && !!clockOf(v); }
/* @clock — the day of the week and the minute of the day at a moment, in a zone; without one by this device's own clock */
function wall(tz, at) { const f = tz ? clockOf(tz) : null, t = new Date(at), o = {}; if (!f) return { day: t.getDay(), minute: t.getHours() * 60 + t.getMinutes() }; f.formatToParts(t).forEach(function (x) { o[x.type] = x.value; }); return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday), minute: +o.hour * 60 + +o.minute }; }
/* @clock @catalog — is {days, from, until, tz} on at a moment. Past midnight it still belongs to the evening it began */
function isOn(d, at) { const w = wall(d.tz, at), m = w.minute, night = d.until <= d.from; return m >= d.from && (night || m < d.until) ? d.days.indexOf(w.day) >= 0 : night && m < d.until ? d.days.indexOf((w.day + 6) % 7) >= 0 : false; }
/* @clock @catalog — are these hours on at a moment: one of their spans is. No hours at all: always */
function served(t, at) { return !t || t.gone || !t.spans.length || t.spans.some(function (s) { return isOn({ days: t.days, from: s.from, until: s.until, tz: t.tz }, at); }); }
/* @clock @render — a minute of the day as people say it: 11 am, 5:30 pm */
function oclock(m) { const h = Math.floor(m / 60), r = m % 60; return (h % 12 || 12) + (r ? ':' + String(r).padStart(2, '0') : '') + (h < 12 ? ' am' : ' pm'); }
/* @clock @identity — the last birthday that makes somebody so old on this day: whoever was born then or before is old enough. Born on the 29th of February, one is a year older on the 1st of March */
function born(now, age) { const d = new Date(now.getFullYear() - age, now.getMonth(), now.getDate()); return d.getMonth() === now.getMonth() ? d : new Date(now.getFullYear() - age, now.getMonth() + 1, 0); }
/* @clock @render — hours in words: "11 am to 2 pm and 5 pm to 10 pm", with the days when it is not every day */
function hours(t) { const D = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']; return t.spans.map(function (s) { return oclock(s.from) + ' to ' + oclock(s.until); }).join(' and ') + (t.days.length === 7 ? '' : ', ' + t.days.slice().sort(function (a, b) { return a - b; }).map(function (d) { return D[d]; }).join(', ')); }

/* @facts @validate @tax — taxes of their own on a thing, beside the sales tax: up to six, each once, with its rate in millionths (100000 is 10%) */
function levies(v) { return Array.isArray(v) && v.length && v.length <= 6 && v.every(function (x, i) { return x && typeof x === 'object' && text(x.name, 40) && isPpm(x.ppm) && !only(x, ['name', 'ppm']) && v.findIndex(function (y) { return y.name === x.name; }) === i; }) ? null : 'levies are up to six taxes, each with a name and a rate'; }
/* @facts @validate @tax — a rate above nothing and up to a half */
function isPpm(v) { return Number.isInteger(v) && v > 0 && v <= 500000; }
/* @facts @validate — are two values the same, in whatever order their parts are named: a fact that came over the wire names them in its own */
function alike(a, b) { if (a === b) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false; const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(function (n) { return Object.prototype.hasOwnProperty.call(b, n) && alike(a[n], b[n]); }); }
module.exports = { alike: alike, born: born, levies: levies, isPpm: isPpm, text: text, isId: isId, isCents: isCents, only: only, options: options, many: many, choices: choices, flat: flat, asked: asked, need: need, flatBy: flatBy, how: how, same: same, clockOf: clockOf, minute: minute, days: days, zone: zone, isOn: isOn, served: served, oclock: oclock, hours: hours };

});
__def("modules/menutext.js", {"./asks":"modules/asks.js","../core/registry":"core/registry.js"}, function (module, exports, require) {
/* @import @catalog @parse — A WHOLE MENU AS PLAIN TEXT (facts/modules/menutext.js): read, and written out again, so that nobody types eighty dishes into a form. A person can write it, and so can whoever reads a
   photo of a menu. A spreadsheet saved as CSV is read too. Nothing here writes a fact: plan() says which ones it would take.

     = Dressing (pick 1): Ranch, Blue cheese, Honey mustard        a shared list: many dishes ask for it
     @ Dinner: every day 5 pm to 10 pm                             hours something is served
     # Burgers (grill)                                             a part of the menu, and the station that cooks it
     Cheeseburger 9.50 - with chips                                a dish, its price, and words for the guests
     Chili: Cup 4.99, Bowl 6.99                                    one dish in several sizes
     * Cheese (pick 1): Swiss, Cheddar +0.50                       a question, on the lines under its dish
     * Side (pick 1): Chips, House salad > Dressing, Baked potato +1.00 @ Dinner      an answer that asks a shared list, and one with hours
     * Dressing                                                    the shared list itself
     ! lettuce, tomato, onion                                      what is on it, to leave off or have more of with one tap
     @ Dinner                                                      when it is served
     "Party Tray 10 - 12 people" 89.99                a name that could be read as something else, in quotes
     station: fry     no tax     not online     21+             21+: the register asks for the ID. Under the line of a part they are for all of it
     // a note to yourself */
'use strict';
const A = require('./asks'), registry = require('../core/registry'), same = A.same;
/* @import @parse — a long run of spaces is one: the patterns below would try every part of it */
const tight = function (l) { return l.replace(/\s{20,}/g, ' '); };
/* @money @parse — dollars as people type them, in whole cents; null when it is not that */
function cents(t) { const m = /^\$?\s*(\d{1,6})(?:[.,](\d{1,2}))?$/.exec(String(t).trim().replace(/,(?=\d{3}(\D|$))/g, '')); return m ? +m[1] * 100 + (m[2] ? +m[2].padEnd(2, '0') : 0) : null; }
/* @money @render — and back */
const dollars = function (n) { return (n / 100).toFixed(2); }, pieces = function (t) { return t.split(',').map(function (x) { return x.trim(); }).filter(Boolean); };
/* @catalog @render — one answer as text. by: {list, time}, the names of the lists and the hours by their ids */
function answer(o, by) { return o.name + (o.cents ? ' +' + dollars(o.cents) : '') + (o.ask && by.list(o.ask) ? ' > ' + by.list(o.ask) : '') + (o.time && by.time(o.time) ? ' @ ' + by.time(o.time) : ''); }
/* @catalog @render — a question as a line: "Patty (pick 1): Single, Double +3.00", or the name of a shared list */
function question(g, by) { return g.list ? by.list(g.list) || '' : g.name + ' (' + (g.min === g.max ? 'pick ' + g.min : 'pick ' + g.min + '-' + g.max) + '): ' + g.options.map(function (o) { return answer(o, by); }).join(', '); }
/* @catalog @render — an item's questions, one on each line */
function choicesText(list, by) { return list.map(function (g) { return question(g, by); }).filter(Boolean).join('\n'); }
/* @catalog @parse — one question read back; throws words when it cannot be. find: {list, time}, from a name to what is kept of it, or null when there is none */
function questionFrom(l, find) {
  l = tight(l);   const m = /^(.+?)\s*(?:\(\s*(?:pick\s*)?(\d+)\s*(?:(?:-|to)\s*(\d+))?\s*\))?\s*:\s*(.+)$/i.exec(l); if (!m) { const id = find.list(l); if (id) return { list: id }; throw new Error('"' + l + '" needs a colon, like: Patty (pick 1): Single, Double +3.00. Or it is the name of a shared list, and there is none of that name'); }
  const options = pieces(m[4]).map(function (o) {
    let t = o, ask, time; const at = / @ (.+)$/.exec(t); if (at) { t = t.slice(0, at.index); time = find.time(at[1].trim()); if (!time) throw new Error('"' + o + '": there are no hours called ' + at[1].trim()); } const to = / > (.+)$/.exec(t); if (to) { t = t.slice(0, to.index); ask = find.list(to[1].trim()); if (!ask) throw new Error('"' + o + '": there is no shared list called ' + to[1].trim()); }
    const p = /^(.*?)\s*\+\s*\$?(\S+)$/.exec(t.trim()), c = p ? cents(p[2]) : 0, name = (p ? p[1] : t).trim(); if (c === null || !name) throw new Error('"' + o + '" is not a choice with a price'); return Object.assign({ name: name, cents: c }, ask ? { ask: ask } : {}, time ? { time: time } : {});
  });
  const min = m[2] == null ? 0 : +m[2], max = m[3] == null ? (m[2] == null ? options.length : +m[2]) : +m[3], g = { name: m[1], min: min, max: max, options: options }, why = A.options(options) || A.many(g); if (why) throw new Error('"' + l + '": ' + why); return g;
}
/* @catalog @parse — an item's questions, one on each line; throws words */
function choicesFrom(text, find) { return text.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { return questionFrom(l, find); }); }

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'], DAY = '(sun|mon|tue|wed|thu|fri|sat)(?:days?|s|sdays?|nesdays?|urdays?|r|rs|rsdays?)?';
/* @clock @parse — hours as people write them, "Mon-Fri 11 am to 2 pm and 5-10 pm" or "17:00-22:00": {days, spans}; throws words */
function hoursFrom(t) {
  t = tight(t).replace(/—/g, '-').replace(/\b(?:through|thru|till)\b/gi, 'to'); if (/\d\s*(?:-|–|to|until)\s*(?:12 )?(?:noon|midnight)\b/i.test(t)) throw new Error('"' + t + '": write am or pm after the first time too'); t = t.replace(/\b(?:12 )?noon\b/gi, '12 pm').replace(/\b(?:12 )?midnight\b/gi, '12 am').replace(/\bweekdays?\b/gi, 'mon-fri').replace(/\bweekends?\b/gi, 'sat, sun');   const spans = [], clock = /(\d{1,2})(?::(\d\d))?\s*(am|pm)?\s*(?:-|–|to|until)\s*(\d{1,2})(?::(\d\d))?\s*(am|pm)?/gi, minute = function (h, m, p) { const n = (p ? h % 12 + (/pm/i.test(p) ? 12 : 0) : h % 24) * 60 + (+m || 0); return (p ? h >= 1 && h <= 12 : h <= 24) && (+m || 0) < 60 ? n : NaN; }; let m;
  while ((m = clock.exec(t))) { let p = m[3], q = m[6]; if (!p && !q && !(m[2] && m[5])) throw new Error('"' + m[0] + '": write am or pm'); if (p && !q) throw new Error('"' + m[0] + '": write am or pm after the second one too'); if (q && !p) { p = q; if (!(minute(+m[1], m[2], p) < minute(+m[4], m[5], q))) p = /pm/i.test(q) ? 'am' : 'pm'; } const a = minute(+m[1], m[2], p), b = minute(+m[4], m[5], q); if (!(a >= 0 && b >= 0) || a === b) throw new Error('"' + m[0] + '" is not a time'); spans.push({ from: a, until: b }); }
  if (!spans.length) throw new Error('"' + t + '" has no hours, like 11 am to 2 pm'); const rest = t.replace(clock, '#').toLowerCase(), days = new Set(); let w; const word = new RegExp('\\b' + DAY + '\\b\\.?(?:\\s*(?:-|–|to)\\s*' + DAY + '\\b\\.?)?', 'g'), left = rest.replace(word, '=').replace(/\b(every ?day|daily|each day|7 days a week)\b/g, '=').replace(/\b(and|from|at|on|open|every|each)\b|[,;.&+:\s]/g, '');
  if (!/^(=*#+|#+=*)$/.test(left)) throw new Error(/^[=#]+$/.test(left) ? '"' + t + '": the same hours count on all its days. Other days with other hours need a name of their own' : '"' + t + '": write only the days and the hours that count, like Mon-Fri 11 am to 2 pm');
  while ((w = word.exec(rest))) { let d = DAYS.indexOf(w[1]); const end = w[2] ? DAYS.indexOf(w[2]) : d; for (let i = 0; i < 7; i++) { days.add(d); if (d === end) break; d = (d + 1) % 7; } } return { days: days.size ? Array.from(days).sort() : [0, 1, 2, 3, 4, 5, 6], spans: spans };
}
/* @clock @render — and back */
function hoursText(t) { return (t.days.length === 7 ? 'every day' : t.days.slice().sort().map(function (d) { return DAYS[d][0].toUpperCase() + DAYS[d].slice(1); }).join(' ')) + ' ' + t.spans.map(function (s) { return A.oclock(s.from) + ' to ' + A.oclock(s.until); }).join(' and '); }

/* @money @parse — whether a line has a whole number before its dash and another number at its end: "Tray 10 - 12 people 89.99" or "Burger 9 - add cheese 1.50". Nobody can tell which one is the price */
function twoPrices(l) { return /\s\$?\d{1,6}\s+(?:-|–|—|\|)\s(?:.*\s)?\$?\d{1,6}(?:[.,]\d{1,2})?$/.test(tight(l)); }
/* @catalog @money @parse — sizes with their prices, "Cup 4.99, Bowl 6.99", as a dish at the lowest and what each costs more; null when it is not that */
function sized(name, t) { const s = pieces(t).map(function (p) { const m = /^(.+?)\s+\$?(\d{1,5}(?:\.\d{1,2})?)$/.exec(p); return m ? { name: m[1].trim(), cents: cents(m[2]) } : null; }); if (s.length < 2 || !s.every(Boolean)) return null; const low = s.reduce(function (n, x) { return Math.min(n, x.cents); }, Infinity); return { name: name, cents: low, about: '', sizes: s.map(function (x) { return { name: x.name, cents: x.cents - low }; }) }; }
/* @catalog @money @parse — a dish's own line: {name, cents, about, sizes}, or null when there is no price on it */
function dishFrom(l) {
  /* a name that could be read as something else stands in quotes */
  l = tight(l); const q = /^(?:"((?:[^"]|"")+)"|[“”]([^“”"]+)[“”])\s*(.*)$/.exec(l), own = q && (q[1] || q[2]).replace(/""/g, '"'), p = q && /^\$?([\d,.]+)(?:\s+(?:-|–|—|\|)\s*(.+))?$/.exec(q[3]); if (p && cents(p[1]) !== null) return { name: own, cents: cents(p[1]), about: (p[2] || '').trim(), sizes: [] }; if (q && q[3][0] === ':' && sized(own, q[3].slice(1))) return sized(own, q[3].slice(1));
  const many = /^([^:]+):\s*(.+)$/.exec(l), by = many && sized(many[1].trim(), many[2]); if (by) return by;
  if (twoPrices(l)) return null;
  const m = /^(.+?)(?:\s*(?:\.{2,}|…|\s\.\s\.)[\s.…]*|\s+)\$?(\d{1,3}(?:,\d{3})+(?:\.\d\d?)?|\d{1,6}(?:[.,]\d{1,2})?)(?:\s+(?:-|–|—|\|)\s*(.+))?$/.exec(l.replace(/\.{4,}/g, '...').replace(/(?:\s\.){3,}/g, ' . .')); return m ? { name: m[1].trim(), cents: cents(m[2]), about: (m[3] || '').trim(), sizes: [] } : null;
}
/* @import @parse — a table of text: rows of cells, with quotes, by commas, semicolons or tabs, whichever its first line has most of */
function cells(t) { const first = t.split('\n')[0], by = [',', ';', '\t'].sort(function (a, b) { return first.split(b).length - first.split(a).length; })[0], rows = [[]]; let c = '', q = false; for (let i = 0; i < t.length; i++) { const k = t[i]; if (q) { if (k === '"' && t[i + 1] === '"') { c += '"'; i++; } else if (k === '"') q = false; else c += k; } else if (k === '"' && !c.trim()) { q = true; c = ''; } else if (k === by) { rows[rows.length - 1].push(c); c = ''; } else if (k === '\n') { rows[rows.length - 1].push(c); c = ''; rows.push([]); } else c += k; } rows[rows.length - 1].push(c); return rows.filter(function (r) { return r.some(function (x) { return x.trim(); }); }); }
const COLS = { name: ['name', 'item name', 'menu item', 'dish', 'item', 'menu item name', 'title', 'product name', 'pos name'], cents: ['price', 'base price', 'item price', 'regular price', 'default price'], category: ['part of the menu', 'menu group', 'category', 'group', 'section', 'menu category', 'menu group name', 'menu'], station: ['station', 'kitchen station', 'prep station', 'prep stations', 'printer'], about: ['about', 'description', 'item description'], size: ['size', 'size name', 'variation', 'variation name'], on: ['on it', 'what is on it'], choices: ['choices'], time: ['served'], taxed: ['taxed', 'taxable', 'tax'], gone: ['archived', 'hidden', 'deleted'], kind: ['entity type', 'item type', 'type'] };
/* @import @parse — a spreadsheet of dishes, its columns by the names other programs give them; null when its first line has no name and price */
function table(text, put, bad) {
  const rows = cells(text), plain = function (x) { return x.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }, head = (rows[0] || []).map(plain), at = {}; Object.keys(COLS).forEach(function (k) { at[k] = COLS[k].reduce(function (n, w) { return n >= 0 ? n : head.indexOf(w); }, -1); }); if (at.name < 0 || at.cents < 0) return null;
  let parts = 0, odd = 0, says = ''; const by = new Map(), tax = function (v) { if (/^(y|yes|t|true|1|x|taxable|taxed)$/i.test(v)) return { taxed: true }; if (/^(n|no|f|false|0|none|no tax|untaxed|exempt|non ?-?taxable|not taxed|tax free)$/i.test(v)) return { taxed: false }; if (v) { odd++; says = says || v; } return {}; }; rows.slice(1).forEach(function (r) {
    const g = function (k) { return at[k] < 0 ? '' : String(r[at[k]] || '').trim(); }, name = g('name'), yes = function (v) { return /^(y|yes|true|1|x)$/i.test(v); }; if (!name || yes(g('gone'))) return; if (/modifier|^option|^add ?on/i.test(g('kind'))) { parts++; return; } const c = g('cents') === '' ? null : cents(g('cents')); if (c === null) { bad.push(name + ': ' + (g('cents') ? 'the price "' + g('cents') + '" cannot be read' : 'no price')); return; }
    const key = same(name) + '|' + same(g('category')), old = by.get(key); if (old) { if (g('size') && old.size) { if (old.rows.some(function (y) { return same(y.name) === same(g('size')); })) { bad.push(name + ', ' + g('size') + ': twice in the list. The first is taken'); return; } old.rows.push({ name: g('size'), cents: c }); return; } bad.push(name + ': twice in the list. The first is taken'); return; }
    by.set(key, { size: g('size'), rows: [{ name: g('size'), cents: c }], put: function (sizes, low) { put(Object.assign({ name: name, cents: low, category: g('category'), sizes: sizes }, at.station < 0 ? {} : { station: g('station') }, at.about < 0 ? {} : { about: g('about') }, at.on < 0 ? {} : { on: g('on') }, at.choices < 0 ? {} : { choices: g('choices') }, at.time < 0 ? {} : { time: g('time') }, tax(g('taxed')))); } });
  }); if (parts) bad.push(parts + (parts === 1 ? ' line is a choice' : ' lines are choices') + ', not dishes, and the file does not say of which dish. Add them by hand'); by.forEach(function (x) { const low = x.rows.reduce(function (n, y) { return Math.min(n, y.cents); }, Infinity); x.put(x.rows.length < 2 ? [] : x.rows.map(function (y) { return { name: y.name, cents: y.cents - low }; }), low); }); if (odd) bad.push('Whether it is taxed says "' + says + '" and not yes or no, ' + (odd === 1 ? 'on one line' : 'on ' + odd + ' lines') + '. Sales tax is left as it is there'); return true;
}
/* @import @catalog @parse — the whole menu: {lists, times, items, bad}. Lists and hours are spoken of by their names here; bad says in words what was not understood. kept: {lists, times} that are there already may be named too */
function read(text, kept) {
  const out = { lists: [], times: [], items: [], bad: [] }, t = String(text).replace(/^﻿/, '').replace(/\r\n?/g, '\n'), had = kept ? { lists: once(kept.lists), times: once(kept.times) } : { lists: [], times: [] }, find = { list: function (n) { const x = out.lists.concat(had.lists).find(function (y) { return same(y.name) === same(n); }); return x ? x.name : null; }, time: function (n) { const x = out.times.concat(had.times).find(function (y) { return same(y.name) === same(n); }); return x ? x.name : null; } };
  const tried = function (l, fn) { try { return fn(); } catch (e) { out.bad.push(e.message); return null; } }, clean = function (x) { [['name', 80], ['category', 40], ['station', 40], ['about', 200]].forEach(function (k) { if (x[k[0]]) x[k[0]] = x[k[0]].replace(/\s*\n\s*/g, ' ').slice(0, k[1]).trim(); }); const on = x.on === undefined ? undefined : Array.from(new Set(pieces(x.on).map(function (y) { return y.slice(0, 40); }))).slice(0, 24); return Object.assign(x, on ? { on: on } : {}); };
  const lines = t.split('\n').map(function (l) { return l.trim(); });
  lines.forEach(function (l) { const m = /^@\s*([^:]+?)\s*:\s*(.+)$/.exec(l); if (m) tried(l, function () { const h = hoursFrom(m[2]); out.times = out.times.filter(function (x) { return same(x.name) !== same(m[1]); }); out.times.push(Object.assign({ name: m[1].slice(0, 60) }, h)); }); });
  /* the lists may name each other, whichever stands first */
  const wrote = lines.filter(function (l) { return /^=/.test(l); }).map(function (l) { return l.slice(1).trim(); }); wrote.forEach(function (l) { const n = (/^([^(:]+)/.exec(l) || ['', l])[1].trim(); if (out.lists.some(function (x) { return same(x.name) === same(n); })) out.bad.push('The list ' + n + ': twice in the text. The first is taken'); else out.lists.push({ name: n.slice(0, 60), line: l }); }); out.lists = out.lists.filter(function (x) { const q = tried(x.line, function () { const g = questionFrom(x.line, find); if (g.list) throw new Error('"' + x.line + '" is a shared list and needs its answers'); return g; }); delete x.line; return q && Object.assign(x, { min: q.min, max: q.max, options: q.options }); });
  out.lists.forEach(function (x) { x.options.forEach(function (o) { if (o.ask && !find.list(o.ask)) { out.bad.push(x.name + ', ' + o.name + ': it asks ' + o.ask + ', which could not be read'); delete o.ask; } }); });
  const sheet = table(t, function (x) { const sizes = x.sizes, ch = x.choices; delete x.sizes; delete x.choices; x.questions = (sizes.length ? [{ name: 'Size', min: 1, max: 1, options: sizes }] : []).concat(ch ? tried(ch, function () { return choicesFrom(ch.replace(/\s*;\s*/g, '\n'), find); }) || [] : []); if (!sizes.length && ch === undefined) delete x.questions; if (x.time) { const n = find.time(x.time); if (!n) out.bad.push(x.name + ': there are no hours called ' + x.time); x.time = n || ''; } out.items.push(clean(x)); }, out.bad); if (sheet) return out;
  let part = { name: '', station: '' }, now = null;
  lines.forEach(function (l) {
    if (!l || /^\/\//.test(l) || /^=/.test(l) || /^@[^:]+:/.test(l)) return; let m;   /* ODD below knows all of these */
    if ((m = /^#+(?!\d)\s*(.*?)\s*(?:\(([^()]*)\))?$/.exec(l))) { part = { name: m[1].slice(0, 40), station: (m[2] || '').trim().toLowerCase().slice(0, 40) }; now = null; return; }
    if ((m = /^station\s*:\s*(.*)$/i.exec(l))) { (now || part).station = m[1].toLowerCase().slice(0, 40); return; }
    if (/^(no tax|not online|\d{1,2}\+)$/i.test(l)) { const to = now || part; if (/^no tax$/i.test(l)) to.taxed = false; else if (/^not online$/i.test(l)) to.online = false; else to.age = +l.slice(0, -1); return; }
    if (/^[*>!@]/.test(l)) {
      if (!now) { out.bad.push('"' + l + '" stands before any dish'); return; } const rest = l.slice(1).trim(); if (l[0] === '>') now.about = rest.slice(0, 200); else if (l[0] === '!') now.on = (now.on ? now.on + ', ' : '') + rest;
      else if (l[0] === '@') { const n = find.time(rest); if (n) now.time = n; else out.bad.push(now.name + ': there are no hours called ' + rest); } else { const q = tried(l, function () { return questionFrom(rest, find); }); if (q) now.questions.push(q); } return;
    }
    const d = dishFrom(l); if (!d) { out.bad.push('"' + l.slice(0, 80) + '": ' + (twoPrices(l) ? 'two numbers could be its price. Write the one that is as 9.00, or put the name in quotes' : 'no price at its end')); now = null; return; }
    now = { name: d.name.slice(0, 80), cents: d.cents, category: part.name, station: part.station, about: d.about.slice(0, 200), on: '', time: '', age: part.age || 0, taxed: part.taxed !== false, online: part.online !== false, questions: d.sizes.length ? [{ name: 'Size', min: 1, max: 1, options: d.sizes }] : [] }; out.items.push(now);
  });
  const seen = new Set(); out.items = out.items.filter(function (x) { const k = same(x.name) + '|' + same(x.category); if (seen.has(k)) { out.bad.push(x.name + ': twice in the list. The first is taken'); return false; } seen.add(k); return true; }); out.items.forEach(clean); return out;
}
/* @import @catalog @fact — what it takes to have this menu: [[type, payload]], from what was read (read) and the menu as it is (view). Lists and hours first. A dish of the same name in the same part is changed where
   the text says otherwise, and nothing that is not in the text is touched. newId(letter): an id */
function plan(x, view, newId, tz) {
  const kitchen = new Map(); view.items.forEach(function (i) { if (!kitchen.has(same(i.station))) kitchen.set(same(i.station), i.station); });   /* a screen and a printer know their station letter by letter */
  const out = [], ids = { list: new Map(), time: new Map() }, diff = function (set, old) { if (old) Object.keys(set).forEach(function (k) { if (A.alike(set[k], old[k])) delete set[k]; }); return Object.keys(set).length > 0; };
  once(view.lists).forEach(function (l) { ids.list.set(same(l.name), l); }); once(view.times).forEach(function (t) { ids.time.set(same(t.name), t); }); const lists = x.lists.map(function (l) { const old = ids.list.get(same(l.name)); if (!old) ids.list.set(same(l.name), { list: newId('q') }); return [l, old]; }), id = function (o) { const y = { name: o.name, cents: o.cents }; if (o.ask) y.ask = ids.list.get(same(o.ask)).list; if (o.time) y.time = ids.time.get(same(o.time)).time; return y; };
  x.times.forEach(function (t) { const old = ids.time.get(same(t.name)), set = { name: t.name, days: t.days, spans: t.spans }; if (!old && tz) set.tz = tz; if (!old) ids.time.set(same(t.name), { time: newId('t') }); if (diff(set, old)) out.push(['menu.time', { time: ids.time.get(same(t.name)).time, set: set }]); });
  lists.forEach(function (p) { const l = p[0], old = p[1], o = l.options.map(id), set = { name: l.name }; if (!old || !A.alike([old.min, old.max, old.options], [l.min, l.max, o])) Object.assign(set, { min: l.min, max: l.max, options: o }); if (diff(set, old && { name: old.name })) out.push(['menu.list', { list: ids.list.get(same(l.name)).list, set: set }]); });
  const at = new Map(); view.items.forEach(function (i) { at.set(same(i.name) + '|' + same(i.category), i); }); let sort = view.items.reduce(function (n, i) { return Math.max(n, i.sort); }, 0);
  x.items.forEach(function (i) { const old = at.get(same(i.name) + '|' + same(i.category)), set = {}; ['name', 'cents', 'category', 'station', 'about', 'on', 'age', 'taxed', 'online'].forEach(function (k) { if (i[k] !== undefined) set[k] = i[k]; }); if (set.station) set.station = old && same(old.station) === same(set.station) ? old.station : kitchen.has(same(set.station)) ? kitchen.get(same(set.station)) : set.station.toLowerCase(); if (i.time !== undefined) set.time = i.time ? ids.time.get(same(i.time)).time : ''; if (i.questions) set.choices = i.questions.map(function (q) { return q.list ? { list: ids.list.get(same(q.list)).list } : { name: q.name, min: q.min, max: q.max, options: q.options.map(id) }; }); if (!old) set.sort = ++sort; if (diff(set, old && Object.assign({}, old, { choices: old.raw || old.choices }))) out.push(['menu.set', { item: old ? old.item : newId('i'), set: set }]); });
  return out;
}
/* @import @catalog @validate — what of a plan would be taken, and in words what would not, with its name: {facts, bad} */
function sound(facts, view) { const bad = [], of = function (p) { const i = p.item && view && view.byId.get(p.item); return p.set.name || (i && i.name) || 'A dish'; }; return { facts: facts.filter(function (f) { const why = registry.typeDef(f[0]).validate(f[1]); if (why) bad.push(of(f[1]) + ': ' + why); return !why; }), bad: bad }; }
/* a line that begins like one of these is no dish */
const ODD = /^(\/\/|[=@*>!"]|#(?!\d)|station\s*:|(no tax|not online|\d{1,2}\+)$)/i;
/* @import @catalog @render — a dish's own line, its name in quotes where it would be read as something else */
function dishLine(i) { const l = i.name + ' ' + dollars(i.cents), d = ODD.test(l) ? null : dishFrom(l); return d && d.name === i.name && d.cents === i.cents && !d.about && !d.sizes.length ? l : '"' + i.name.replace(/"/g, '""') + '" ' + dollars(i.cents); }
/* @import @catalog — lists or hours with every name once: the second of the same name gets a number */
function once(l) { const had = new Set(); return l.map(function (x) { let n = x.name; for (let k = 2; had.has(same(n)); k++) n = x.name.slice(0, 56) + ' ' + k; had.add(same(n)); return n === x.name ? x : Object.assign({}, x, { name: n }); }); }
/* @import @catalog @render — the whole menu as text, which read() reads back */
function write(was) {
  const view = Object.assign({}, was, { lists: once(was.lists), times: once(was.times) }), by = names(view), l = []; view.times.forEach(function (t) { if (t.spans.length) l.push('@ ' + t.name + ': ' + hoursText(t)); }); view.lists.forEach(function (x) { l.push('= ' + question({ name: x.name, min: x.min, max: x.max, options: x.options }, by)); });
  view.categories.forEach(function (c) { const items = view.items.filter(function (i) { return i.category === c; }), n = new Map(); items.forEach(function (i) { n.set(i.station, (n.get(i.station) || 0) + 1); }); const st = Array.from(n.keys()).sort(function (a, b) { return n.get(b) - n.get(a); })[0]; l.push('', '# ' + c + (st || /\)$/.test(c) ? ' (' + st + ')' : ''));   /* a part may be called Kids (9 and under): the last brackets are the station's */
    items.forEach(function (i) { l.push(dishLine(i)); if (i.about) l.push('> ' + i.about); if (i.station !== st) l.push('station: ' + i.station); (i.raw || i.choices).forEach(function (g) { const q = question(g, by); if (q) l.push('* ' + q); }); if (i.on.length) l.push('! ' + i.on.join(', ')); if (i.time && by.time(i.time)) l.push('@ ' + by.time(i.time)); if (i.age) l.push(i.age + '+'); if (!i.taxed) l.push('no tax'); if (i.online === false) l.push('not online'); }); });
  return l.join('\n').trim() + '\n';
}
/* @catalog — the names of the lists and the hours by their ids, and their ids by their names */
function names(view) { const of = function (l, k) { return function (id) { const x = l.find(function (y) { return y[k] === id; }); return x ? x.name : null; }; }; return { list: of(view.lists, 'list'), time: of(view.times, 'time') }; }
/* @catalog — see above */
function ids(view) { const of = function (l, k) { return function (n) { const x = l.find(function (y) { return same(y.name) === same(n); }); return x ? x[k] : null; }; }; return { list: of(view.lists, 'list'), time: of(view.times, 'time') }; }
module.exports = { sound: sound, read: read, plan: plan, write: write, choicesText: choicesText, choicesFrom: choicesFrom, questionFrom: questionFrom, question: question, hoursFrom: hoursFrom, hoursText: hoursText, names: names, ids: ids, cents: cents };

});
__def("modules/menu.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js","./asks":"modules/asks.js"}, function (module, exports, require) {
/* @facts @module @catalog — THE RESTAURANT'S MENU, AND A STORE'S GOODS: what is sold, for how much, with which choices, and which kitchen station makes it, as facts every register and
   kitchen screen reads. This repo's own file.

     menu.set   an item added or changed, FIELD BY FIELD, latest wins per field. Taken off the menu is `gone: true`, kept in history. It needs the "prices" right and a
                PIN the hub checked: one tablet must not be able to change what every customer pays.
     menu.out   sold out, or so many left (`left`: 0 is sold out, a number counts down as they are ordered, null is plenty again). Anybody working may say it:
                the cook knows first.
     menu.add   more of it came in, or some broke or was brought back (`n`, less than nothing takes away). It counts on from what menu.out said; where nobody counts it changes nothing.
                Two people who add at once both count, which two who each say how many there are would not.

     menu.list  answers many dishes ask for, kept once: the dressings, the sides. A dish asks for one by its id, and an answer may ask for another (facts/modules/asks.js).
     menu.time  hours something is served, like a baked potato from 5: for a dish or for one answer. Guests cannot order it outside of them; somebody working is asked.
     menu.tax   a tax of its own beside the sales tax, like one on mixed drinks: its rate and the parts of the menu it is on. It needs the "settings" right. A line takes it along as it was when it was rung.
     menu.short an answer that ran out, by its name, wherever it is asked. Anybody working may say it.

     menu.deal  a price for certain hours: so much off some parts of the menu, on these days, from and until. It needs the "prices" right too.

   Money is whole cents. An item's price is copied onto each order when it is rung (facts/modules/checks.js), so a new price never changes an old check. */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');

const A = require('./asks'), text = A.text, isId = A.isId, isCents = A.isCents, only = A.only, clockOf = A.clockOf, isOn = A.isOn;

const AGG = 'menu';
/* each part of an item and what it may be: null when it is fine, or what is wrong with it. This may only widen after a release (a fact is kept for good) */
const FIELDS = {
  name: function (v) { return text(v, 80) ? null : 'the name is 1 to 80 characters'; },
  cents: function (v) { return isCents(v) ? null : 'the price is whole cents'; },
  category: function (v) { return text(v, 40, true) ? null : 'the category is a short name'; },
  station: function (v) { return text(v, 40, true) ? null : 'the station is a short name (empty: handed over at the counter)'; },
  choices: A.choices,
  on: function (v) { return Array.isArray(v) && v.length <= 24 && v.every(function (x, i) { return text(x, 40) && v.indexOf(x) === i; }) ? null : 'what is on it is up to 24 short names'; },
  age: function (v) { return Number.isInteger(v) && v >= 0 && v <= 99 ? null : 'age is how old a guest must be, 0 for anybody'; },
  time: function (v) { return v === '' || isId(v) ? null : 'time names the hours it is served'; },
  taxed: function (v) { return typeof v === 'boolean' ? null : 'taxed is yes or no'; },
  sort: function (v) { return Number.isInteger(v) && Math.abs(v) <= 100000 ? null : 'sort is a whole number'; },
  about: function (v) { return text(v, 200, true) ? null : 'what it is, in up to 200 characters'; },
  online: function (v) { return typeof v === 'boolean' ? null : 'online is yes or no: whether guests may order it from their own phone'; },
  /* what a store says of its goods besides: pictures (one the hub keeps, by its own content, or a link), the barcode, the long words, when it is low. A thing in several sizes or colors is an item for each: of names the
     first of them, title what they are together, kind which one this is; name says both, for a check and a report */
  photos: function (v) { return Array.isArray(v) && v.length <= 8 && v.every(isPhoto) ? null : 'photos are up to 8 pictures: kept by the hub, or links that begin with https'; },
  code: function (v) { return text(v, 40, true) ? null : 'the code is up to 40 characters'; }, long: function (v) { return text(v, 4000, true) ? null : 'the long words are up to 4000 characters'; }, low: function (v) { return Number.isInteger(v) && v >= 0 && v <= 100000 ? null : 'low is a whole number'; },
  of: function (v) { return v === '' || isId(v) ? null : 'of names the first of its sizes'; }, title: function (v) { return text(v, 80, true) ? null : 'the title is up to 80 characters'; }, kind: function (v) { return text(v, 40, true) ? null : 'the size or color is up to 40 characters'; },
  send: function (v) { return typeof v === 'boolean' ? null : 'send is yes or no: whether it can go by mail'; }, sendCents: function (v) { return isCents(v) ? null : 'what one of it costs more to send is whole cents'; },
  gone: function (v) { return typeof v === 'boolean' ? null : 'gone is yes or no'; }
};
/* @facts @validate @media — a picture: a file the hub keeps, named by its own content, or a link with a lock and nothing in it that could end the attribute it is written into */
function isPhoto(v) { return typeof v === 'string' && (/^[0-9a-f]{64}\.(jpg|png|webp)$/.test(v) || (v.length <= 500 && /^https:\/\/[^\s"'<>\\`]+$/.test(v))); }
/* @facts @validate @catalog — a menu.set's shape: the item, and known parts only, each well formed */
function vSet(p) {
  if (!isId(p.item)) return 'item names the item'; const s = p.set;
  if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed';
  for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is not part of a menu item'; const why = FIELDS[k](s[k]); if (why) return why; }
  return only(p, ['item', 'set']);
}
/* each part of a price for certain hours. from and until are minutes after midnight where the restaurant is (tz), whatever a screen is set to; until before from: it goes on past midnight */
const DEAL = {
  name: function (v) { return text(v, 60) ? null : 'the name is up to 60 characters'; }, ppm: function (v) { return Number.isInteger(v) && v >= 0 && v <= 1000000 ? null : 'the part off is in millionths'; }, cents: function (v) { return isCents(v) ? null : 'so much off is whole cents'; },
  categories: function (v) { return Array.isArray(v) && v.length <= 60 && v.every(function (x) { return text(x, 40, true); }) ? null : 'the parts of the menu are a list of names'; }, days: function (v) { return A.days(v) ? null : 'days are 0 (Sunday) to 6'; },
  from: function (v) { return A.minute(v) ? null : 'from is a minute of the day'; }, until: function (v) { return A.minute(v) ? null : 'until is a minute of the day'; }, tz: function (v) { return A.zone(v) ? null : 'the time zone is one like America/Chicago'; }, gone: function (v) { return typeof v === 'boolean' ? null : 'gone is yes or no'; }
};
/* @facts @validate @catalog — the shape of a fact that changes a thing of the menu part by part: key names it, and set has known parts only, each well formed */
function parts(key, known, what) { return function (p) { if (!isId(p[key])) return key + ' names it'; const s = p.set; if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed'; for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(known, k)) return '"' + k + '" is not part of ' + what; const why = known[k](s[k]); if (why) return why; } return only(p, [key, 'set']); }; }
const vDeal = parts('deal', DEAL, 'a price for certain hours');
/* each part of a shared list of answers, and of the hours something is served */
const LIST = { name: function (v) { return text(v, 60) ? null : 'the name is up to 60 characters'; }, min: function (v) { return Number.isInteger(v) && v >= 0 && v <= 60 ? null : 'min says how many must be picked'; }, max: function (v) { return Number.isInteger(v) && v >= 1 && v <= 60 ? null : 'max says how many may be picked'; }, options: A.options, gone: DEAL.gone };
const TIME = { name: LIST.name, days: DEAL.days, spans: function (v) { return Array.isArray(v) && v.length <= 6 && v.every(function (x) { return x && typeof x === 'object' && A.minute(x.from) && A.minute(x.until) && x.from !== x.until && !only(x, ['from', 'until']); }) ? null : 'the hours are from and until, in minutes of the day'; }, tz: DEAL.tz, gone: DEAL.gone };
/* @facts @validate @catalog — see parts; a list says how many may be picked and of what together, so that no fact leaves it half */
function vList(p) { const why = parts('list', LIST, 'a shared list')(p); if (why) return why; const s = p.set, n = ['min', 'max', 'options'].filter(function (k) { return s[k] !== undefined; }).length; return n && n < 3 ? 'min, max and options go together' : n ? A.many(s) : null; }
/* each part of a tax of its own: its name, its rate in millionths, and the parts of the menu it is on */
const TAX = { name: function (v) { return text(v, 40) ? null : 'the name is up to 40 characters'; }, ppm: function (v) { return A.isPpm(v) ? null : 'ppm is the rate in millionths'; }, categories: DEAL.categories, gone: DEAL.gone }, vTax = parts('tax', TAX, 'a tax of its own');
const vTime = parts('time', TIME, 'the hours something is served');
/* @facts @validate @inventory — a menu.short's shape: the answer that ran out everywhere, by its name, and who says so; off: it is back */
function vShort(p) { return !text(p.name, 60) ? 'name is the answer that ran out' : !isId(p.by) ? 'by names who says so' : p.off !== undefined && p.off !== true ? 'off is yes, or not there' : only(p, ['name', 'by', 'off']); }
/* @facts @validate @inventory — a menu.out's shape: the item, how many are left, and who says so */
function vOut(p) {
  if (!isId(p.item)) return 'item names the item'; if (!isId(p.by)) return 'by names who says so';
  return p.left === null || (Number.isInteger(p.left) && p.left >= 0 && p.left <= 100000) ? only(p, ['item', 'left', 'by']) : 'left is how many there are, or null for plenty';
}
/* @facts @validate @inventory — a menu.add's shape: the item, how many more or less, who says so, and why */
function vAdd(p) { return !isId(p.item) ? 'item names the item' : !isId(p.by) ? 'by names who says so' : !Number.isInteger(p.n) || !p.n || Math.abs(p.n) > 100000 ? 'n is how many more or less' : p.why !== undefined && !text(p.why, 80, true) ? 'why is up to 80 characters' : only(p, ['item', 'n', 'by', 'why']); }

const INC = {
  init: function () { return { items: new Map(), deals: new Map(), lists: new Map(), times: new Map(), short: new Map(), taxes: new Map() }; },
  /* @fact @fold @catalog — one fact onto the menu */
  step: function (s, e) {
    const p = e.payload, take = function (m, id, blank) { m.set(id, Object.assign(blank, m.get(id), JSON.parse(JSON.stringify(p.set)))); };
    if (e.type === 'menu.list') { take(s.lists, p.list, { list: p.list, name: '', min: 0, max: 1, options: [], gone: false }); return; } if (e.type === 'menu.time') { take(s.times, p.time, { time: p.time, name: '', days: [0, 1, 2, 3, 4, 5, 6], spans: [], tz: '', gone: false }); return; }
    if (e.type === 'menu.tax') { take(s.taxes, p.tax, { tax: p.tax, name: '', ppm: 0, categories: [], gone: false }); return; } if (e.type === 'menu.short') { if (p.off) s.short.delete(A.same(p.name)); else s.short.set(A.same(p.name), { name: p.name.trim(), by: p.by, at: e.at }); return; }
    if (e.type === 'menu.deal') { s.deals.set(p.deal, Object.assign({ deal: p.deal, name: '', ppm: 0, cents: 0, categories: [], days: [], from: 0, until: 0, tz: '', gone: false }, s.deals.get(p.deal), JSON.parse(JSON.stringify(p.set)))); return; } let x = s.items.get(p.item);
    if (!x) s.items.set(p.item, x = { item: p.item, name: '', cents: 0, category: '', station: '', choices: [], on: [], time: '', age: 0, taxed: true, sort: 0, about: '', online: true, gone: false, left: null, leftAt: 0, got: 0, photos: [], code: '', long: '', low: 0, of: '', title: '', kind: '', send: true, sendCents: 0 });   /* got: how many came in since somebody said how many there are; they are in left already */
    if (e.type === 'menu.set') Object.keys(FIELDS).forEach(function (k) { if (p.set[k] !== undefined) x[k] = JSON.parse(JSON.stringify(p.set[k])); });
    else if (e.type === 'menu.out') { x.left = p.left; x.leftAt = e.at; x.got = 0; }
    else if (e.type === 'menu.add' && x.left !== null) { x.left += p.n; x.got += p.n; }
  },
  /* @facts @fold @catalog — byId (every item ever), items (on the menu now, in the order they are shown) and categories; lists, times and short: the shared lists, the hours things are served, and the answers that
     ran out. An item's choices are all of its questions in one plain list (asks.js); raw is how they were written, and served its hours */
  view: function (s) {
    const deep = function (x) { return s.short.size ? x.choices.length : x.choices.some(function (g) { return g.list || g.options.some(function (o) { return o.ask || o.time; }); }); }; let byId = null;
    s.items.forEach(function (x, id) { const t = x.time && s.times.get(x.time), d = deep(x); if (!(t && !t.gone) && !d) return; if (!byId) byId = new Map(s.items); const y = Object.assign({}, x); if (d) { y.raw = x.choices; y.choices = A.flat(x.choices, s); } if (t && !t.gone) y.served = t; byId.set(id, y); }); if (!byId) byId = s.items;
    const items = Array.from(byId.values()).filter(function (x) { return !x.gone && x.name; }).sort(function (a, b) { return a.sort - b.sort || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0); }), cats = [];
    items.forEach(function (x) { if (cats.indexOf(x.category) < 0) cats.push(x.category); });
    const live = function (m) { return Array.from(m.values()).filter(function (x) { return !x.gone && x.name; }).sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; }); };
    return { byId: byId, items: items, categories: cats, lists: live(s.lists), times: live(s.times), taxes: live(s.taxes).filter(function (t) { return t.ppm; }), short: Array.from(s.short.values()), deals: Array.from(s.deals.values()).filter(function (d) { return !d.gone && d.name; }).sort(function (a, b) { return a.from - b.from || (a.name < b.name ? -1 : 1); }) };
  }
};
/* @money @tax @catalog — the taxes of their own on an item, as a line of a check takes them along: [{name, ppm}] */
function levies(view, item) { const l = []; view.taxes.forEach(function (t) { if (t.categories.indexOf(item.category) >= 0 && l.length < 6 && !l.some(function (x) { return x.name === t.name; })) l.push({ name: t.name, ppm: t.ppm }); }); return l; }
/* @money @catalog — what an item costs at a moment: {cents, deal}. The best price for the guest counts, one at a time, never below nothing */
function priceAt(view, item, at) { let best = { cents: item.cents, deal: null }; view.deals.forEach(function (d) { if (d.categories.indexOf(item.category) < 0 || !isOn(d, at)) return; const off = d.ppm ? Math.floor((item.cents * d.ppm + 500000) / 1000000) : d.cents, n = Math.max(0, item.cents - off); if (n < best.cents) best = { cents: n, deal: d }; }); return best; }
/* @facts @fold @catalog — the menu over a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

const MENU = defineModule({
  name: 'menu', version: 1, layer: 'operations', requires: ['staff'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'the menu, field by field, latest wins per field; sold out or how many are left' },
  facts: {
    'menu.set': { authority: 'needs:prices', pin: true, validate: vSet, doc: 'A menu item added or changed. payload {item, set: {name?, cents?, category?, station?, choices?, on?, time?, age?, taxed?, sort?, about?, online?, photos?, code?, long?, low?, of?, title?, kind?, send?, sendCents?, gone?}}.' },
    'menu.deal': { authority: 'needs:prices', pin: true, validate: vDeal, doc: 'A price for certain hours. payload {deal, set: {name?, ppm?, cents?, categories?, days?, from?, until?, tz?, gone?}}.' },
    'menu.list': { authority: 'needs:prices', pin: true, validate: vList, doc: 'A list of answers many dishes ask for. payload {list, set: {name?, min?, max?, options?, gone?}}; an option is {name, cents, ask?, time?}.' },
    'menu.time': { authority: 'needs:prices', pin: true, validate: vTime, doc: 'Hours something is served. payload {time, set: {name?, days?, spans?: [{from, until}], tz?, gone?}}.' },
    'menu.tax': { authority: 'needs:settings', pin: true, validate: vTax, doc: 'A tax of its own on some parts of the menu, beside the sales tax. payload {tax, set: {name?, ppm?, categories?, gone?}}; ppm in millionths.' },
    'menu.short': { authority: 'self', self: 'by', validate: vShort, doc: 'An answer that ran out, for every dish that asks for it, by its name. payload {name, by, off?}.' },
    'menu.out': { authority: 'self', self: 'by', validate: vOut, doc: 'Sold out, or how many are left. payload {item, left, by}.' },
    'menu.add': { authority: 'self', self: 'by', validate: vAdd, doc: 'More of it came in, or less. payload {item, n, by, why?}.' }
  },
  views: { menu: fold }
});

module.exports = { MENU: MENU, fold: fold, AGG: AGG, INC: INC, clockOf: clockOf, isOn: isOn, priceAt: priceAt, levies: levies, FIELDS: Object.keys(FIELDS), isPhoto: isPhoto, text: text, isId: isId, isCents: isCents, only: only };

});
__def("modules/checks.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js","../core/hlc":"core/hlc.js","./menu":"modules/menu.js","./asks":"modules/asks.js","./settings":"modules/settings.js","./gifts":"modules/gifts.js","./cards":"modules/cards.js","./past":"modules/past.js"}, function (module, exports, require) {
/* @facts @module @order @money — A RESTAURANT'S CHECKS: every table, counter and to-go order, what the kitchen has to make, and what was paid, as facts every
   register and kitchen screen shares. This repo's own file. Two people may work on one check at once, on two screens, and both keep what they did.

     check.open     a check begins: dine-in, counter, to-go, drive-thru, phone or delivery. The sales tax rate is copied onto it, so a later rate never changes it.
     check.set      its table, name, guests, server or kind changes, field by field. `gone` puts away a check nothing was ever sold on.
     check.item     one line: the item, its price and choices AS THEY WERE when rung, for which seat, for which kitchen station. `instead`: it takes the place of a line
                    the kitchen does not have yet, in one step.
     check.drop     a line taken off again before the kitchen had it. Anybody may.
     check.return   things of a sale brought back to a store: the sale stays what it was on its day, and what they came to is owed back
     check.send     lines go to the kitchen
     check.bump     the kitchen made them.      check.recall   it was bumped by mistake
     check.void     a line taken off AFTER the kitchen had it. A manager's, with a reason and a PIN the hub checked. The kitchen is told.
     check.comp     a line given away (`off: true` takes that back). A manager's, the same way.
     check.deal     a discount on the whole check: a part of it, or so many cents (`off: true` takes it back). A manager's, the same way. The latest one stands.
     check.party    the gratuity of a large party, as a manager wants it on this check: a part of the food, or none (`off: true`: as the rule says again). The rule itself (from so many
                    guests, so much) is copied onto the check when it is opened, like the tax rate. The first payment says what the guest was shown (`party`), and from then on that stays.
     check.hold     lines the kitchen should not have yet: the next course (`off: true`: it may)
     check.move     lines go to another check, with all that is known of them: whether the kitchen has them, a note, an allergy, that they were given away. Never off a check that
                    somebody paid on. What a screen that has not heard of it yet says of such a line counts where the line is now. `seats` is added to their seats.
     check.pay      money that came in: cash, a card on the shop's own machine, or a card on a reader the hub talks to (only the hub writes that one: facts/cards/desk.js). NEVER refused for being too much: it is in the drawer already.
     check.tip      the tip written on the paper slip afterwards
     check.refund   money given back, out of one payment, never more than it brought. What is given back is no longer paid. `forgive`: that many cents of it are not
                    asked for again either (cold food, eaten and forgiven).

   Nothing is changed or deleted. All money is whole cents, and every screen works out the same totals from the same facts (sums, below). */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');
const hlc = require('../core/hlc');
const { text, isId, isCents, only } = require('./menu'), { levies } = require('./asks'), { partyWhy, partyPart } = require('./settings');

const AGG = 'checks', KINDS = ['dinein', 'counter', 'togo', 'drive', 'phone', 'delivery'], HOWS = ['cash', 'machine', 'reader', 'gift'];
/* @facts @validate — a list of ids: 1 to 200, none twice */
function ids(v) { return Array.isArray(v) && v.length > 0 && v.length <= 200 && v.every(isId) && new Set(v).size === v.length; }
/* what may be said about a check itself */
const FIELDS = {
  kind: function (v) { return KINDS.indexOf(v) >= 0 ? null : 'kind is one of ' + KINDS.join(', '); },
  table: function (v) { return text(v, 20, true) ? null : 'the table is a short name'; },
  name: function (v) { return text(v, 80, true) ? null : 'the name is up to 80 characters'; },
  guests: function (v) { return Number.isInteger(v) && v >= 0 && v <= 500 ? null : 'guests is a whole number'; },
  server: function (v) { return isId(v) ? null : 'server names a person'; },
  gone: function (v) { return typeof v === 'boolean' ? null : 'gone is yes or no'; }
};
/* @facts @validate @order — the parts of a check in s, each well formed, none unknown */
function parts(s) { for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is not part of a check'; const why = FIELDS[k](s[k]); if (why) return why; } return null; }
/* @facts @validate @order @tax — a new check: its number, the tax rate in millionths (82500 is 8.25%), who opened it, and the shop's rule for large parties. party.with: how many they were at the table
   this check was taken off; party.ppm: what a manager had made it there */
function vOpen(p) {
  if (!text(p.no, 12)) return 'no is the number people call out'; if (!Number.isInteger(p.taxPpm) || p.taxPpm < 0 || p.taxPpm > 1000000) return 'taxPpm is the tax rate in millionths';
  if (!p.set || typeof p.set !== 'object' || Array.isArray(p.set) || !p.set.kind) return 'set says what kind of check it is';
  if (p.party !== undefined) { const why = partyWhy(p.party, ['with', 'ppm']), w = p.party && p.party.with; if (why) return why; if (!p.party.steps.length) return 'a rule for large parties has steps'; if (w !== undefined && !(Number.isInteger(w) && w >= 0 && w <= 500)) return 'with is a whole number of guests'; if (p.party.ppm !== undefined && !partyPart(p.party.ppm)) return 'ppm is a gratuity in millionths'; }
  return parts(p.set) || only(p, ['id', 'by', 'no', 'taxPpm', 'set', 'party']);
}
/* @facts @validate @order — a change to a check */
function vSet(p) { return !p.set || typeof p.set !== 'object' || Array.isArray(p.set) || !Object.keys(p.set).length ? 'set lists what changed' : parts(p.set) || only(p, ['id', 'by', 'set']); }
/* @facts @validate @order @money — one line as it was rung */
function vItem(p) {
  if (!isId(p.line)) return 'line names the line'; if (!isId(p.item)) return 'item names what was sold'; if (!text(p.name, 80)) return 'name is what it is called';
  if (!isCents(p.cents)) return 'the price is whole cents'; if (!Number.isInteger(p.qty) || p.qty < 1 || p.qty > 999) return 'qty is a whole number from 1';
  if (p.mods != null && !(Array.isArray(p.mods) && p.mods.length <= 60 && p.mods.every(function (m) { return m && typeof m === 'object' && text(m.name, 60) && isCents(m.cents) && !only(m, ['name', 'cents']); }))) return 'mods are names with whole cents';
  if (p.seat != null && !(Number.isInteger(p.seat) && p.seat >= 1 && p.seat <= 100)) return 'seat is a number from 1';
  if (p.station != null && !text(p.station, 40, true)) return 'station is a short name'; if (p.note != null && !text(p.note, 420, true)) return 'the note is up to 420 characters';
  if (p.instead != null && (!isId(p.instead) || p.instead === p.line)) return 'instead names the line it replaces'; if (p.allergy != null && typeof p.allergy !== 'boolean') return 'allergy is yes or no'; if (p.taxed != null && typeof p.taxed !== 'boolean') return 'taxed is yes or no'; if (p.levies !== undefined) { const why = levies(p.levies); if (why) return why; }
  if (p.gift !== undefined && (p.gift !== true || p.qty !== 1 || p.taxed !== false || p.cents < 100 || p.cents > 200000 || p.levies || p.station || (p.mods && p.mods.length))) return 'a gift card is one, from $1 to $2,000, with no tax and nothing on it';
  return only(p, ['id', 'by', 'line', 'item', 'name', 'cents', 'qty', 'mods', 'seat', 'station', 'note', 'allergy', 'taxed', 'levies', 'gift', 'instead']);
}
/* @facts @validate @order @identity — somebody looked at an ID: for what age. Nothing of what stood on it */
function vAge(p) { return !Number.isInteger(p.age) || p.age < 1 || p.age > 99 ? 'age is how old they must be' : only(p, ['id', 'by', 'age']); }
/* @facts @validate @order — a fact about one line, and nothing more */
function vLine(p) { return isId(p.line) ? only(p, ['id', 'by', 'line']) : 'line names the line'; }
/* @facts @validate @order — a fact about several lines at once */
function vLines(p) { return ids(p.lines) ? only(p, ['id', 'by', 'lines']) : 'lines names up to 200 lines, each once'; }
/* @facts @validate @order — a line taken off or given away: always with a reason */
function vWhy(p) { if (!isId(p.line)) return 'line names the line'; if (!text(p.reason, 200)) return 'say why'; if (p.off != null && p.off !== true) return 'off is true, or left out'; return only(p, ['id', 'line', 'reason', 'off']); }
/* @facts @validate @order @money — a discount on the check: a part in millionths, or whole cents, never both */
function vDeal(p) { if (p.off === true) return only(p, ['id', 'off']); if (p.off != null) return 'off is true, or left out'; const part = p.ppm != null, cents = p.cents != null; if (part === cents) return 'a discount is a part of the check, or whole cents'; if (part ? !(Number.isInteger(p.ppm) && p.ppm > 0 && p.ppm <= 1000000) : !(isCents(p.cents) && p.cents)) return part ? 'the part is in millionths, up to all of it' : 'the discount is whole cents'; return text(p.reason, 200) ? only(p, ['id', 'ppm', 'cents', 'reason']) : 'say why'; }
/* @facts @validate @order @money — a large party's gratuity as a manager wants it: a part of the food in millionths, 0 for none, and why; or off: as the rule says */
function vParty(p) { if (p.off === true) return only(p, ['id', 'off']); if (p.off != null) return 'off is true, or left out'; return !partyPart(p.ppm) ? 'the gratuity is in millionths, up to half of the food' : text(p.reason, 200) ? only(p, ['id', 'ppm', 'reason']) : 'say why'; }
/* @facts @validate @order — lines that wait, or not any more */
function vHold(p) { return !ids(p.lines) ? 'lines names up to 200 lines, each once' : p.off != null && p.off !== true ? 'off is true, or left out' : only(p, ['id', 'by', 'lines', 'off']); }
/* @facts @validate @order — lines that go to another check */
function vMove(p) { return !ids(p.lines) ? 'lines names up to 200 lines, each once' : !isId(p.to) || p.to === p.id ? 'to names another check' : p.seats != null && !(Number.isInteger(p.seats) && p.seats >= 0 && p.seats <= 100) ? 'seats is a whole number' : p.guests != null && !(Number.isInteger(p.guests) && p.guests >= 0 && p.guests <= 500) ? 'guests is a whole number' : only(p, ['id', 'by', 'to', 'lines', 'seats', 'guests']); }
/* @facts @validate @money — money that came in: for the check, the tip beside it, and what was handed over in cash */
function vPay(p) {
  if (!isId(p.pay)) return 'pay names the payment'; if (HOWS.indexOf(p.how) < 0) return 'how is one of ' + HOWS.join(', ');
  if (!isCents(p.cents) || !isCents(p.tip) || p.cents + p.tip < 1) return 'cents and tip are whole cents, and not both nothing';
  if (p.seat != null && !(Number.isInteger(p.seat) && p.seat >= 1 && p.seat <= 100)) return 'seat is a number from 1';
  if (p.given != null && (p.how !== 'cash' || !isCents(p.given) || p.given < p.cents + p.tip)) return 'given is the cash handed over: at least what was paid';
  if (p.practice != null && (p.practice !== true || (p.how !== 'reader' && p.how !== 'gift'))) return 'practice is said of a practice reader only, or of a gift card that was bought with it'; if (p.hold != null && (p.hold !== true || p.how !== 'reader')) return 'hold is said of a card on a reader only'; if (p.party !== undefined && !partyPart(p.party)) return 'party is the gratuity the guest was shown';
  return only(p, ['id', 'by', 'pay', 'how', 'cents', 'tip', 'seat', 'given', 'practice', 'hold', 'party']);
}
/* @facts @validate — the tip on one payment, as it stands now */
function vTip(p) { return !isId(p.pay) ? 'pay names the payment' : !isCents(p.tip) ? 'the tip is whole cents' : only(p, ['id', 'by', 'pay', 'tip']); }
/* @facts @validate @card — the hub is about to take a card that was only held: from here on its tip is final. off: it was not taken after all */
function vTake(p) { return !isId(p.pay) ? 'pay names the payment' : p.off != null && p.off !== true ? 'off is true, or left out' : only(p, ['id', 'pay', 'off']); }
/* @facts @validate @refund — money given back out of one payment */
function vRefund(p) {
  if (!isId(p.pay)) return 'pay names the payment'; if (!isId(p.refund)) return 'refund names the refund'; if (!isCents(p.cents) || !isCents(p.tip) || p.cents + p.tip < 1) return 'cents and tip are whole cents, and not both nothing';
  if (p.forgive != null && !(isCents(p.forgive) && p.forgive <= p.cents)) return 'forgive is whole cents, no more than is given back'; if (p.had != null && !isCents(p.had)) return 'had is whole cents'; return text(p.reason, 200) ? only(p, ['id', 'pay', 'refund', 'cents', 'tip', 'reason', 'forgive', 'had']) : 'say why';
}
/* @facts @validate @refund @inventory — things of a sale that are brought back: which lines, how many of each, and whether they can be sold again. had: how many had come back before, as whoever writes it saw it */
function vReturn(p) { if (!isId(p.ret)) return 'ret names the return'; if (!Array.isArray(p.lines) || !p.lines.length || p.lines.length > 200) return 'lines says what came back'; const at = new Set(); for (const l of p.lines) { if (!l || typeof l !== 'object' || !isId(l.line) || at.has(l.line)) return 'each line is named once'; at.add(l.line); if (!Number.isInteger(l.n) || l.n < 1 || l.n > 999) return 'n is how many came back'; if (typeof l.shelf !== 'boolean') return 'shelf is yes or no: whether it can be sold again'; const no = only(l, ['line', 'n', 'shelf']); if (no) return no; } if (!Number.isInteger(p.had) || p.had < 0) return 'had is how many came back before'; return text(p.reason, 200) ? only(p, ['id', 'ret', 'lines', 'reason', 'had']) : 'say why'; }
/* @facts @validate @order — every fact names its check, and one written by a person at a screen names them too */
function on(shape, byWhom) { return function (p) { return !isId(p.id) ? 'id names the check' : byWhom && !isId(p.by) ? 'by names who did it' : shape(p); }; }

/* ---------- what the hub itself looks up before it takes a fact: which lines the kitchen has, and what each payment brought ---------- */
const seen = new WeakMap(), fresh = function () { return { lines: new Map(), pays: new Map(), backs: new Set(), moved: new Map(), rets: new Set() }; }, NONE = fresh();
/* @facts @order — the check a line is on now: a line that went to another check, and maybe on to a third. get(id) gives a check, or nothing */
function where(get, id, line) { let c = get(id); for (let n = 0; c && c.moved.has(line) && n < 50; n++) c = get(c.moved.get(line)); return c; }
/* @facts @hub @order — one admitted fact into the hub's own short list, kept check by check. get(id) gives a check, or nothing; put(id) one that may be written to */
function note(get, put, e) {
  const p = e.payload, c = put(p.id), at = function (l) { const k = where(put, p.id, l); return k && k.lines.get(l); }, y = c.pays.get(p.pay);
  if (e.type === 'check.item') { if (!c.lines.has(p.line) && !c.moved.has(p.line)) c.lines.set(p.line, { sent: false, off: false, went: null, qty: p.qty, back: 0, gift: p.gift === true, cents: p.cents }); const o = c.lines.get(p.instead); if (o) o.off = true; }
  else if (e.type === 'check.drop' || e.type === 'check.void') { const x = at(p.line); if (x) x.off = true; }
  else if (e.type === 'check.send') p.lines.forEach(function (l) { const x = at(l); if (x) x.sent = true; });
  else if (e.type === 'check.move') p.lines.forEach(function (l) { const t = put(p.to), x = c.lines.get(l); if (!x || x.off || t.lines.has(l)) return; c.lines.delete(l); c.moved.set(l, p.to); t.moved.delete(l); t.lines.set(l, x); x.went = e.hlc; });
  else if (e.type === 'check.pay') { if (!y) c.pays.set(p.pay, { how: p.how, cents: p.cents, tip: p.tip, tipAt: null, by: p.by, backCents: 0, backTip: 0, hold: !!p.hold, taken: false }); }
  else if (e.type === 'check.take') { if (y) y.taken = !p.off; }
  else if (e.type === 'check.tip') { if (y && (!y.tipAt || hlc.compareEvents(y.tipAt, e) < 0)) { y.tip = p.tip; y.tipAt = e; } }
  else if (e.type === 'check.refund') { if (y) { y.backCents += p.cents; y.backTip += p.tip; } c.backs.add(p.refund); }
  else if (e.type === 'check.return') { if (c.rets.has(p.ret)) return; c.rets.add(p.ret); p.lines.forEach(function (l) { const x = c.lines.get(l.line); if (x) x.back += l.n; }); }
}
const stage = new WeakMap();
/* @facts @hub @order — what the hub knows of one check, with this send's earlier facts on top. The list of all facts is read once, then only what is new */
function book(held, id) { return bookOf(held)(id) || NONE; }
/* @facts @hub @order — the same for any check: a function of its id, or nothing when the hub knows no such check */
function bookOf(held) {
  let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, at: new Map() });
  for (; b.n < held.master.length; b.n++) { const e = held.master[b.n]; if (e.type.indexOf('check.') === 0) note(null, function (id) { let c = b.at.get(id); if (!c) b.at.set(id, c = fresh()); return c; }, e); }
  const mine = held.staged.filter(function (e) { return e.type.indexOf('check.') === 0; }), base = function (id) { return b.at.get(id); }; if (!mine.length) return base; let k = stage.get(held.staged); if (k && k.b === b && k.n > held.staged.length) k = null;
  const copy = function (m) { return new Map(Array.from(m, function (kv) { return [kv[0], Object.assign({}, kv[1])]; })); }; if (!k || k.b !== b || k.at !== b.n) stage.set(held.staged, k = { b: b, at: b.n, n: 0, top: new Map() }); const top = k.top;
  const put = function (id) { let c = top.get(id); if (!c) { const h = b.at.get(id) || NONE; top.set(id, c = { lines: copy(h.lines), pays: copy(h.pays), backs: new Set(h.backs), moved: new Map(h.moved), rets: new Set(h.rets) }); } return c; };
  for (; k.n < held.staged.length; k.n++) if (held.staged[k.n].type.indexOf('check.') === 0) note(null, put, held.staged[k.n]); return function (id) { return top.get(id) || base(id); };
}
/* @facts @hub @money — whether the hub has a payment under that number on a check */
function hasPay(held, id, pay) { return book(held, id).pays.has(pay); }
/* @money @refund — how much of a check can be left unpaid for good when money goes back: food and its tax, and no gift card */
function leaves(c) { return Math.max(0, c.sums.total - c.sums.gifts - c.sums.forgiven); }
/* @facts @hub @refund @card — why so much cannot go back to the guest: it would leave less than what is on the gift cards of this check that somebody has in their hand, or a gift card would be given away. null when it can */
function onCard(held, id, cents, forgive) {
  const c = book(held, id), G = require('./gifts'); let some = false, need = 0, left = -cents; c.lines.forEach(function (x, l) { if (x.gift && !x.off) { some = true; if (G.handed(held, l)) need += x.cents; } }); if (!some) return null;
  if (need && cents) { c.pays.forEach(function (y) { left += y.cents - y.backCents; }); if (left - require('./cards').goingBack(held, id) < need) return 'that is the money for a gift card that was handed out. Tap the gift card on the check and undo its sale first'; }
  return forgive && forgive > leaves(G.checkOf(held, id)) ? 'a gift card is not given away. Take it off the check first, and then give its money back' : null;
}
/* what each fact may not do, though its shape is right: null, or why not */
const RULES = {
  move: function (p, who, staff, e, held) { const get = bookOf(held), c = get(p.id), t = get(p.to); return !c || !t ? 'there is no such check' : c.pays.size ? 'somebody paid on that check already: take the rest of the money there' : require('./cards').charging(held, p.id) ? 'a card is being charged for that check at this moment. Wait until that is over' : p.lines.some(function (l) { const x = c.lines.get(l); return !x || x.off || (x.went && hlc.compare(e.hlc, x.went) < 0); }) ? 'somebody took one of those off, or moved it, already' : p.lines.some(function (l) { return t.lines.has(l); }) ? 'one of those is there already' : p.lines.some(function (l) { return c.lines.get(l).gift; }) && Array.from(t.pays.values()).some(function (y) { return y.how === 'gift' && y.backCents < y.cents; }) ? 'a gift card does not pay for a gift card' : null; },
  party: function (p, who, staff, e, held) { return require('./cards').charging(held, p.id) ? 'a card is being charged for that check at this moment. Wait until that is over' : null; },
  item: function (p, who, staff, e, held) { const c = book(held, p.id), l = c.lines, x = l.get(p.instead); return p.gift && Array.from(c.pays.values()).some(function (y) { return y.how === 'gift' && y.backCents < y.cents; }) ? 'a gift card does not pay for a gift card' : l.has(p.line) || c.moved.has(p.line) ? 'that line is on the check already' : p.instead == null ? null : !x ? 'the line it replaces is not on the check' : x.gift ? 'take the gift card off, and ring the other thing by itself' : x.sent ? 'the kitchen has that already: a manager takes it off' : x.off ? 'somebody took that line off already' : null; },
  drop: function (p, who, staff, e, held) { const c = where(bookOf(held), p.id, p.line), x = c && c.lines.get(p.line); return x && x.sent ? 'the kitchen has that already: a manager takes it off' : x && x.gift ? RULES.void(p, who, staff, e, held) : null; },
  /* @order @permission @money — a gift card somebody has in their hand stays on its check until what it put on the card is off again (facts/modules/gifts.js). One is never given away here */
  void: function (p, who, staff, e, held) { const c = where(bookOf(held), p.id, p.line), x = c && c.lines.get(p.line); return x && x.gift && require('./gifts').handed(held, p.line) ? 'that gift card was handed out: take what is on it off first' : null; },
  comp: function (p, who, staff, e, held) { const c = where(bookOf(held), p.id, p.line), x = c && c.lines.get(p.line); return x && x.gift && !p.off ? 'a gift card is not given away on a check: a manager puts something on one under Office, Gift cards' : null; },
  pay: function (p, who, staff, e, held) { return book(held, p.id).pays.has(p.pay) ? 'that payment is written down already' : p.how === 'reader' ? 'only the hub knows what a card reader said' : p.how === 'gift' ? require('./gifts').payNo(held, p) : null; },
  tip: function (p, who, staff, e, held) { const x = book(held, p.id).pays.get(p.pay); return !x ? 'there is no such payment' : x.how === 'gift' ? 'that tip came off the gift card: it cannot be changed here' : x.how === 'reader' && !x.hold ? 'that tip was charged with the card: it cannot be changed here' : x.taken ? 'that card was taken already, so its tip is final' : x.hold && x.backCents >= x.cents ? 'that payment was given back' : p.tip < x.backTip ? 'part of that tip was given back already' : x.by === String(who.id) || staff.isOwner(who) || staff.can(who, 'adjust') ? null : 'only the person who took that payment, or a manager, changes its tip'; },
  refund: function (p, who, staff, e, held) { const b = book(held, p.id), x = b.pays.get(p.pay); return !x ? 'there is no such payment' : x.how === 'reader' ? 'that goes back to the card, through the reader\'s own company' : b.backs.has(p.refund) ? 'that refund is written down already' : p.had != null && p.had !== x.backCents + x.backTip ? 'somebody gave money back on that payment a moment ago. Look at it again' : x.backCents + p.cents > x.cents || x.backTip + p.tip > x.tip ? 'that is more than is left of that payment' : !held.again && onCard(held, p.id, p.cents, p.forgive) || (x.how === 'gift' ? require('./gifts').backNo(held, p) : null); },
  /* @refund @validate — what a person brings back must have been sold on this sale, and not have come back already */
  back: function (p, who, staff, e, held) { const b = book(held, p.id); let had = 0; b.lines.forEach(function (x) { had += x.back; }); if (b.rets.has(p.ret)) return 'that is written down already'; if (require('./cards').charging(held, p.id)) return 'a card is being charged for that check at this moment. Wait until that is over';
    for (const l of p.lines) { const x = b.lines.get(l.line); if (!x || x.off) return 'that is not on this sale'; if (!x.sent) return 'that was never sold: take it off instead'; if (x.gift) return 'a gift card is not brought back like goods: a manager undoes its sale'; } return p.had !== had ? 'somebody wrote down a return on this sale a moment ago. Look at it again' : p.lines.some(function (l) { const x = b.lines.get(l.line); return x.back + l.n > x.qty; }) ? 'that is more than was sold' : null; }
};

/* @facts @fold @order — a check nothing is known of yet */
function blank(id) { return { id: id, no: '', taxPpm: 0, kind: 'counter', table: '', name: '', guests: 0, server: null, gone: false, openedAt: 0, openedBy: null, known: false, openedOn: '', lines: new Map(), pays: new Map(), refunds: new Map(), moved: new Map(), deal: null, party: null, with: 0, said: null, stays: null, came: [], most: 0, n: 0, returns: new Map(), out: null, aged: null }; }
/* what may change what came in of a gratuity: not a word to the kitchen, nor a tip */
const MONEY = new Set(['check.open', 'check.item', 'check.drop', 'check.void', 'check.comp', 'check.deal', 'check.party', 'check.set', 'check.move', 'check.pay', 'check.refund', 'check.return']);
/* @fact @fold @money @payroll — after a fact: what came in of the gratuity so far, by who served the table when the payment came in, and practice apart. Each payment holds as much of it as of the money it still
   holds; what was paid on top of the most it ever came to holds none. Where that is not what is written down, the difference is, at that moment, so nothing that was there before changes */
function came(c, e) {
  if (!c.party || !c.pays.size) return; const pays = Array.from(c.pays.values()), refunds = Array.from(c.refunds.values()), s = sums(Object.assign({}, c, { lines: Array.from(c.lines.values()), pays: pays, refunds: refunds })), now = s.grat ? Math.round(s.grat * Math.min(s.total, Math.max(0, s.paid)) / s.total) : 0, by = new Map();
  const add = function (who, practice, cents) { const k = (practice ? 'p ' : 'r ') + who; if (!by.has(k)) by.set(k, { who: who, practice: practice, cents: 0 }); by.get(k).cents += cents; };
  let room = c.most = Math.max(c.most, s.total); allot(now, pays.map(function (y) { const n = Math.min(room, Math.max(0, refunds.reduce(function (t, r) { return r.pay === y.pay ? t - r.cents : t; }, y.cents))); room -= n; return n; })).forEach(function (n, i) { add(pays[i].server, pays[i].practice, n); }); c.came.forEach(function (x) { add(x.who, x.practice, -x.cents); }); by.forEach(function (x) { if (x.cents) c.came.push({ who: x.who, cents: x.cents, at: e.at, practice: x.practice }); });
}
const INC = {
  init: function () { return { checks: new Map() }; },
  /* @fact @fold @order @money — one fact onto its check. The first line, payment or refund under an id stands */
  step: function (s, e) {
    const p = e.payload, who = e.actor == null ? null : String(e.actor); let c = s.checks.get(p.id); if (!c) s.checks.set(p.id, c = blank(p.id)); c.out = null; c.n++;
    const all = new Set([c]), on = function (l) { const k = where(function (id) { return s.checks.get(id); }, p.id, l), y = k && k.lines.get(l); if (y) { k.out = null; all.add(k); } return y; }, x = p.line != null ? (e.type === 'check.item' ? c.lines.get(p.line) : on(p.line)) : null, each = function (fn) { p.lines.forEach(function (l) { const y = on(l); if (y) fn(y); }); };
    if (e.type === 'check.open') { if (c.known) return; c.known = true; c.no = p.no; c.taxPpm = p.taxPpm; c.openedAt = e.at; c.openedBy = p.by; c.openedOn = String(e.station); c.server = p.by; c.party = p.party || null; c.with = (p.party && p.party.with) || 0; Object.assign(c, p.set); }
    else if (e.type === 'check.set') { const own = c.guests, off = c.party && c.party.with != null && p.set.guests != null; Object.assign(c, p.set); if (off) { c.with = p.set.guests; if (!own) c.guests = 0; } }
    else if (e.type === 'check.item') { if (!x && c.moved.has(p.line)) return; if (!x) c.lines.set(p.line, { line: p.line, item: p.item, name: p.name, cents: p.cents, qty: p.qty, mods: (p.mods || []).map(function (m) { return { name: m.name, cents: m.cents }; }), seat: p.seat || null, station: p.station || '', note: p.note || '', allergy: !!p.allergy, taxed: p.taxed !== false, levies: p.levies ? p.levies.map(function (v) { return { name: v.name, ppm: v.ppm }; }) : [], gift: p.gift === true, by: p.by, at: e.at, n: c.n, sentAt: 0, sent: null, madeAt: 0, off: null, comp: null, held: false }); const o = c.lines.get(p.instead); if (o && !x) c.lines.get(p.line).held = o.held; if (o && !o.off) o.off = { by: who, at: e.at, reason: '' }; }
    else if (e.type === 'check.deal') c.deal = p.off ? null : { ppm: p.ppm || 0, cents: p.cents || 0, reason: p.reason, by: who, at: e.at };
    else if (e.type === 'check.party') c.said = p.off ? null : { ppm: p.ppm, reason: p.reason, by: who, at: e.at };
    else if (e.type === 'check.age') { if (!c.aged || c.aged.age < p.age) c.aged = { by: who, at: e.at, age: p.age }; }
    else if (e.type === 'check.hold') each(function (y) { y.held = !p.off; });
    else if (e.type === 'check.move') { let t = s.checks.get(p.to); if (!t) s.checks.set(p.to, t = blank(p.to)); t.out = null; t.n++; all.add(t); p.lines.forEach(function (l) { const y = c.lines.get(l); if (!y || y.off || t.lines.has(l)) return; c.lines.delete(l); c.moved.set(l, p.to); t.moved.delete(l); y.n = t.n; if (y.seat && p.seats) y.seat = Math.min(100, y.seat + p.seats); t.lines.set(l, y); }); if (p.guests) t.guests = Math.min(500, t.guests + p.guests); }
    else if (e.type === 'check.send') each(function (y) { if (!y.sentAt && !y.off) { y.sentAt = e.at; y.heardAt = e.hubAt || e.at; y.sent = e.id; } });
    else if (e.type === 'check.bump') each(function (y) { y.madeAt = e.at; });
    else if (e.type === 'check.recall') each(function (y) { y.madeAt = 0; });
    else if (e.type === 'check.drop') { if (x && !x.off) x.off = { by: who, at: e.at, reason: '' }; }
    else if (e.type === 'check.void') { if (x && !x.off) x.off = { by: who, at: e.at, reason: p.reason }; }
    else if (e.type === 'check.comp') { if (x) x.comp = p.off ? null : { by: who, at: e.at, reason: p.reason }; }
    else if (e.type === 'check.pay') { if (!c.pays.size) c.stays = p.party == null ? byRule(c) : p.party; if (!c.pays.has(p.pay)) c.pays.set(p.pay, { pay: p.pay, how: p.how, cents: p.cents, tip: p.tip, seat: p.seat || null, given: p.given == null ? null : p.given, practice: !!p.practice, hold: !!p.hold, server: c.server || c.openedBy || p.by, taken: false, tipped: false, by: p.by, at: e.at, on: e.station, h: e.hlc, tips: [{ cents: p.tip, on: e.station, h: e.hlc, at: e.at, by: p.by }] }); }
    else if (e.type === 'check.tip') { const y = c.pays.get(p.pay); if (y) { if (p.tip !== y.tip) y.tips.push({ cents: p.tip - y.tip, on: e.station, h: e.hlc, at: e.at, by: who }); y.tip = p.tip; y.tipped = true; } }
    else if (e.type === 'check.take') { const y = c.pays.get(p.pay); if (y) y.taken = !p.off; }
    else if (e.type === 'check.refund') { if (!c.refunds.has(p.refund)) c.refunds.set(p.refund, { refund: p.refund, pay: p.pay, cents: p.cents, tip: p.tip, reason: p.reason, forgive: p.forgive || 0, by: who, at: e.at, on: e.station, h: e.hlc, n: c.n }); }
    else if (e.type === 'check.return') { if (!c.returns.has(p.ret)) { c.returns.set(p.ret, { ret: p.ret, lines: p.lines.map(function (l) { return { line: l.line, n: l.n, shelf: l.shelf }; }), reason: p.reason, by: who, at: e.at, hubAt: e.hubAt || 0 }); p.lines.forEach(function (l) { const y = c.lines.get(l.line); if (y) c.lines.set(l.line, Object.assign({}, y, { back: (y.back || 0) + l.n })); }); } }
    if (MONEY.has(e.type)) all.forEach(function (k) { came(k, e); });
  },
  /* @facts @fold @order — checks (every one, with its sums), byId, and open (still being worked on). A check nothing happened to is not worked out again */
  view: function (s) {
    const checks = Array.from(s.checks.values()).map(function (c) { if (c.out) return c.out; const lines = Array.from(c.lines.values()), pays = Array.from(c.pays.values()), refunds = Array.from(c.refunds.values()), o = Object.assign({}, c, { lines: lines, pays: pays, refunds: refunds, returns: Array.from(c.returns.values()) }); o.sums = sums(o); o.rung = lines.reduce(function (n, x) { return Math.max(n, x.at); }, o.returns.reduce(function (n, r) { return Math.max(n, r.at); }, 0)); o.cooking = lines.some(function (x) { return x.sentAt && !x.madeAt && x.station; }); return (c.out = o); });
    return { checks: checks, byId: new Map(checks.map(function (c) { return [c.id, c]; })), open: checks.filter(function (c) { return c.sums.state === 'open'; }) };
  }
};
/* @facts @fold @order — the restaurant's checks over a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

/* @money @order — one line's money in whole cents: its price with its choices, times how many */
function lineCents(x) { return (x.cents + x.mods.reduce(function (n, m) { return n + m.cents; }, 0)) * x.qty; }
/* @money @tax — the tax on an amount at a rate in millionths, rounded once, half a cent up */
function taxOn(cents, ppm) { return Math.floor((cents * ppm + 500000) / 1000000); }
/* @money @tax — the taxes of their own on some of these lines, each rounded once: [{name, ppm, on, cents}] by name. They are on what value(line) says, never on each other. A line keeps them as they were when it was rung */
function levied(lines, value) {
  const m = new Map(); lines.forEach(function (x) { (x.levies || []).forEach(function (v) { const k = v.name + ' ' + v.ppm, y = m.get(k); if (y) y.on += value(x); else m.set(k, { name: v.name, ppm: v.ppm, on: value(x), cents: 0 }); }); }); if (!m.size) return [];
  const l = Array.from(m.values()); l.forEach(function (y) { y.cents = taxOn(y.on, y.ppm); }); return l.sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : a.ppm - b.ppm; });
}
/* @money @order — whether a line is something that is sold, and not a gift card */
const food = function (x) { return !x.gift; };
/* @money @order — what the lines that are paid for bring after the discount on the check: Map line → whole cents. The discount is shared out by price, so its cents add up and the tax is on what is
   really paid. A gift card is no food: it costs what goes on it, whatever the discount */
function nets(c) { const every = c.lines.filter(function (x) { return !x.off && !x.comp; }), sold = every.filter(food), full = sold.map(lineCents), all = full.reduce(function (n, x) { return n + x; }, 0), cut = !c.deal ? 0 : c.deal.ppm ? taxOn(all, c.deal.ppm) : Math.min(all, c.deal.cents), less = cut ? allot(cut, full) : null; const m = new Map(sold.map(function (x, i) { return [x.line, full[i] - (less ? less[i] : 0)]; })); if (every.length !== sold.length) every.forEach(function (x) { if (x.gift) m.set(x.line, lineCents(x)); }); return m; }
/* @money @tax @refund — what each return brought back, in whole cents: its part of what those lines came to after the discount, and of the tax. Each is what the sale comes to before it less what it comes to after it, so all of them
   together are never a cent more or less than the whole. A line taken off, or given away, brings nothing */
function returned(c) {
  if (!c.returns || !c.returns.length) return []; const net = nets(c), kept = new Map(), lines = c.lines.filter(function (x) { return net.has(x.line); }), here = function (x) { return Math.round(net.get(x.line) * (x.qty - (kept.get(x.line) || 0)) / x.qty); }, worth = function () { let goods = 0, taxed = 0; lines.forEach(function (x) { const n = here(x); goods += n; if (x.taxed) taxed += n; }); const more = levied(lines, here); return { goods: goods, taxed: taxed, levies: more, tax: more.reduce(function (n, v) { return n + v.cents; }, taxOn(taxed, c.taxPpm)) }; }; let was = worth();
  return c.returns.map(function (r) { r.lines.forEach(function (l) { const x = c.lines.find(function (y) { return y.line === l.line; }); if (x) kept.set(l.line, Math.min(x.qty, (kept.get(l.line) || 0) + l.n)); }); const now = worth(), o = Object.assign({}, r, { goods: was.goods - now.goods, taxed: was.taxed - now.taxed, tax: was.tax - now.tax, levies: was.levies.map(function (v, i) { return { name: v.name, ppm: v.ppm, on: v.on - now.levies[i].on, cents: v.cents - now.levies[i].cents }; }) }); was = now; return o; });
}
/* @money @order — how many they are at the table: the guests of this check. One that dishes were taken off to knows it as `with`, also when somebody puts it right there: its guests stay 0, so the day and a later join count nobody twice */
function partyOf(c) { return Math.max(c.guests || 0, c.with || 0); }
/* @money @order — what the shop's rule for large parties says of a check, in millionths of the food: only at a table. What a manager made it on the check it was taken off goes before */
function byRule(c) { return c.party && c.party.ppm != null ? c.party.ppm : c.party && c.kind === 'dinein' ? c.party.steps.reduce(function (n, x) { return partyOf(c) >= x.guests ? x.ppm : n; }, 0) : 0; }
/* @money @order — the gratuity on a check, in millionths of the food: what a manager said, what it was when the first money came in, or what the rule says now */
function partyPpm(c) { return !c.party ? 0 : c.said ? c.said.ppm : c.stays != null ? c.stays : byRule(c); }
/* @money @order — what a new check gets of the rule when dishes of this one go onto it: they are the same people, so how many they are comes along, and what a manager said. null when there is no rule */
function partyGoes(c) { if (!c.party) return null; const n = partyOf(c), ppm = c.said ? c.said.ppm : c.party.ppm; return Object.assign({ steps: c.party.steps, taxed: c.party.taxed, with: n }, ppm == null ? {} : { ppm: ppm }); }
/* @money @order — what goes with a payment: the gratuity the guest was shown, before what a manager said. Nothing where there is no rule */
function partyStamp(c) { return c.party ? { party: c.stays != null ? c.stays : byRule(c) } : {}; }
/* @money @payroll — what came in of the gratuity: [{who, cents, at, practice}], less than nothing when it went out again */
function partyIn(c) { return c.came; }
/* @money @order @tax — what a check comes to: goods (after the discount), gifts (gift cards bought with it: money for later, in no sum of food), dealt (the discount), grat (the gratuity of a large party, on the goods) and gratPpm (its part), tax (all of it: salesTax, and the levies some lines have), total, paid, due, over (owed back to the guest), tips, refunds, and its state:
   open, settled (paid or given away, everything sent), or gone (nothing was ever sold on it) */
function sums(c) {
  const live = c.lines.filter(function (x) { return !x.off; }), sold = live.filter(function (x) { return !x.comp; }), add = function (l, f) { return l.reduce(function (n, x) { return n + f(x); }, 0); }, net = nets(c), paidFor = function (x) { return net.get(x.line); }, dishes = sold.filter(food), full = add(dishes, lineCents);
  const more = levied(sold, paidFor), cents = function (v) { return v.cents; }, taxOf = function (l, all) { return add(levied(l, paidFor), cents) + taxOn(add(l.filter(function (x) { return x.taxed; }), paidFor) + (all && c.party && c.party.taxed ? gratOf(l) : 0), c.taxPpm); }, ppm = partyPpm(c), gratOf = function (l) { return taxOn(add(l.filter(food), paidFor), ppm); }, worth = function (l) { return add(l, paidFor) + gratOf(l) + taxOf(l, true); }, goods = add(dishes, paidFor), gifts = add(sold, paidFor) - goods, grat = gratOf(sold), tax = taxOf(sold, true), total = goods + gifts + grat + tax;
  /* what was forgiven was forgiven for the food of that moment, by the order of the facts, because two clocks may differ: never more than what is left of it on the check */
  const forgiven = c.refunds.filter(function (r) { return r.forgive; }).sort(function (a, b) { return a.n && b.n ? a.n - b.n : a.at - b.at; }).reduce(function (n, r) { return Math.min(n + r.forgive, worth(dishes.filter(function (x) { return x.n && r.n ? x.n < r.n : x.at <= r.at; }))); }, 0), returns = returned(c), brought = add(returns, function (r) { return r.goods + r.tax; }), owed = Math.max(0, total - forgiven - brought);
  const back = add(c.refunds, function (r) { return r.cents; }), paid = add(c.pays, function (p) { return p.cents; }) - back, due = Math.max(0, owed - paid), extra = Math.max(0, paid - owed);
  const gone = (c.gone || (c.moved && c.moved.size > 0)) && !live.length && !c.pays.length, done = live.length > 0 || c.pays.length > 0;
  return { returns: returns, brought: brought, goods: goods, gifts: gifts, grat: grat, gratPpm: ppm, gratTax: tax - taxOf(sold), dealt: full - goods, comped: add(live, lineCents) - add(sold, lineCents), tax: tax, salesTax: tax - add(more, cents), levies: more, total: total, paid: paid, due: due, over: extra, forgiven: forgiven, tip: add(c.pays, function (p) { return p.tip; }) - add(c.refunds, function (r) { return r.tip; }), refunded: back,
    unsent: live.filter(function (x) { return !x.gift && !x.sentAt; }).length, state: gone ? 'gone' : done && !due && !extra && live.every(function (x) { return x.sentAt || x.gift; }) ? 'settled' : 'open' };
}
/* @money — shares an amount out by weight in whole cents: always adds up to the amount, the odd cents to the largest remainders */
function allot(cents, weights) {
  const all = weights.reduce(function (n, w) { return n + w; }, 0); if (!all) return weights.map(function (w, i) { return i ? 0 : cents; });
  const big = BigInt(cents), sum = BigInt(all), out = weights.map(function (w) { return Number(big * BigInt(w) / sum); }), rest = weights.map(function (w, i) { return { i: i, r: Number(big * BigInt(w) % sum) }; }).sort(function (a, b) { return b.r - a.r || a.i - b.i; });
  let left = cents - out.reduce(function (n, x) { return n + x; }, 0); for (let k = 0; left > 0; k++, left--) out[rest[k].i]++; return out;
}
/* @money @order — the check by seat: what each seat owes. Food for the whole table is shared evenly, and the seats add up to the check's total to the cent */
function bySeat(c) {
  const sold = c.lines.filter(function (x) { return !x.off && !x.comp; }), seats = Array.from(new Set(sold.map(function (x) { return x.seat; }).filter(Boolean))).sort(function (a, b) { return a - b; }), n = seats.length; if (!n) return [];
  const of = function (fits) { const l = sold.filter(fits), shared = l.reduce(function (t, x) { return t + (x.seat ? 0 : lineCents(x)); }, 0); return seats.map(function (s) { return l.reduce(function (t, x) { return t + (x.seat === s ? lineCents(x) * n : 0); }, 0) + shared; }); };
  const goods = allot(c.sums.goods, of(food)), gifts = allot(c.sums.gifts, of(function (x) { return x.gift; })), grat = allot(c.sums.grat, of(food)), gratTax = allot(c.sums.gratTax, of(food)), taxes = [allot(c.sums.salesTax - c.sums.gratTax, of(function (x) { return x.taxed; }))].concat(c.sums.levies.map(function (v) { return allot(v.cents, of(function (x) { return (x.levies || []).some(function (y) { return y.name === v.name && y.ppm === v.ppm; }); })); })), spared = allot(c.sums.forgiven, c.refunds.map(function (r) { return r.forgive; })), back = function (p) { return c.refunds.reduce(function (t, r, i) { return t + (r.pay === p.pay ? r.cents - spared[i] : 0); }, 0); };
  return seats.map(function (s, i) { const paid = c.pays.reduce(function (t, p) { return t + (p.seat === s ? p.cents - back(p) : 0); }, 0), total = goods[i] + gifts[i] + grat[i] + gratTax[i] + taxes.reduce(function (n, t) { return n + t[i]; }, 0); return { seat: s, total: total, gifts: gifts[i], paid: paid, due: Math.min(c.sums.due, Math.max(0, total - paid)) }; });
}
/* @money @order — what a tip on so much money is a part of: a gift card on the check is not served by anybody, so its money does not count. seat: the one seat this money is for */
function tipOn(c, cents, seat) { if (!c.sums.gifts) return cents; const s = seat ? bySeat(c).find(function (x) { return x.seat === seat; }) : c.sums; return s && s.total ? Math.round(cents * (1 - s.gifts / s.total)) : cents; }
/* @order @station — what a kitchen screen shows for one station (none: all of them): one ticket per send, oldest first, with what still has to be made. A line taken
   off after it was sent stays on, marked, until the cook has seen it and bumped it */
function kitchen(view, station) {
  const out = new Map();
  view.checks.forEach(function (c) { if (c.cooking) c.lines.forEach(function (x) {
    if (!x.sentAt || x.madeAt || !x.station || (station && x.station !== station)) return; const k = x.sent + ' ' + c.id; if (!out.has(k)) out.set(k, { send: x.sent, check: c.id, no: c.no, kind: c.kind, table: c.table, name: c.name, server: c.server, at: x.sentAt, lines: [] }); out.get(k).lines.push(x);
  }); });
  return Array.from(out.values()).sort(function (a, b) { return a.at - b.at || (a.send < b.send ? -1 : 1); });
}
/* @inventory @refund — calls fn(item, how many more or fewer, when) for all that a check did to the shelf after a time and before another: what was rung, and what was brought back and can be sold again.
   store: what was taken off a sale lies on the shelf again from that moment, also when somebody counted while it was put aside; a dish that is taken off does not go back into the pan */
function moves(c, after, before, store, fn) {
  const within = function (t) { return t > after && t < before; };
  c.lines.forEach(function (x) { if (x.off && !store) return; if (within(x.at)) fn(x.item, -x.qty, x.at); if (x.off && within(x.off.at)) fn(x.item, x.qty - (x.back || 0), x.off.at); });
  (c.returns || []).forEach(function (r) { if (within(r.at)) r.lines.forEach(function (l) { const x = l.shelf && c.lines.find(function (y) { return y.line === l.line; }); if (x && (store || !x.off)) fn(x.item, l.n, r.at); }); });
}
/* @inventory @order — how many of a menu item are left: what was said last, less what was rung since (null: plenty). cut: the last one (facts/modules/past.js), when what was rung before it is put away. store: see moves */
function left(item, view, cut, store) { if (!item || item.left == null) return null; return Math.max(0, lefts([item], view, cut, store).get(item.item)); }
/* @inventory @order — the same for many at once, read off the checks one time: Map item → number, only those that are counted. Less than nothing when more was sold than there were */
function lefts(items, view, cut, store) {
  const n = new Map(), from = new Map(), P = require('./past'); let first = Infinity; items.forEach(function (x) { if (x.left != null) { const b = P.since(cut, x); n.set(x.item, b.left); from.set(x.item, b.at); first = Math.min(first, b.at); } });
  if (n.size) view.checks.forEach(function (k) { if (store || k.rung > first || (k.returns && k.returns.length)) moves(k, first, Infinity, store, function (i, q, at) { if (n.has(i) && at > from.get(i)) n.set(i, n.get(i) + q); }); }); return n;
}

/* @facts @fold @station — the checks kept up as facts come: a check hangs on its own facts alone, so a new one, a late one or one the hub refused has only its own check read
   again. Checks that lines went between are read together from then on (first: the one that stands for all of them). drop(fact) lets go of a refused one */
function live() {
  const facts = new Map(), done = new Map(), again = new Set(), had = new Set(), up = new Map(), first = function (id) { let n = id; while (up.has(n)) n = up.get(n); if (n !== id) up.set(id, n); return n; }; let v = null;
  /* @facts @fold — two checks that are read together from now on */
  const join = function (a, b) { const x = first(a), y = first(b); if (x === y) return; const m = facts.get(x) || [], n = facts.get(y) || []; facts.delete(y); facts.set(x, m.concat(n)); up.set(y, x); again.delete(y); again.add(x); };
  return {
    feed: function (list) { list.forEach(function (e) { if (e.aggregate !== AGG || had.has(e.id)) return; had.add(e.id); if (e.type === 'check.move') join(e.payload.id, e.payload.to); const id = first(e.payload.id), l = facts.get(id); if (l) l.push(e); else facts.set(id, [e]); again.add(id); }); },
    drop: function (e) { const id = first(e.payload.id), l = facts.get(id); if (!had.has(e.id) || !l) return; [e.payload.id, e.payload.to].forEach(function (k) { if (k) done.delete(k); }); facts.set(id, l.filter(function (x) { return x.id !== e.id; })); again.add(id); },
    view: function () { if (v && !again.size) return v; again.forEach(function (id) { const l = fold(facts.get(id)).checks; if (!l.length) done.delete(id); l.forEach(function (c) { done.set(c.id, c); }); }); again.clear(); const checks = Array.from(done.values()); return (v = { checks: checks, byId: done, open: checks.filter(function (c) { return c.sums.state === 'open'; }) }); }
  };
}

const by = { authority: 'self', self: 'by', late: true }, boss = function (right) { return { authority: 'needs:' + right, pin: true }; };
const CHECKS = defineModule({
  name: 'checks', version: 1, layer: 'operations', requires: ['staff', 'menu'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'a restaurant\'s checks: lines, the kitchen, payments, tips and refunds; nothing changed or deleted' },
  facts: {
    'check.open': Object.assign({ validate: on(vOpen, true), doc: 'A check begins. payload {id, by, no, taxPpm, set: {kind, table?, name?, guests?, server?}, party?: {steps: [{guests, ppm}], taxed, with?}}.' }, by),
    'check.set': Object.assign({ validate: on(vSet, true), doc: 'A check changed. payload {id, by, set: {kind?, table?, name?, guests?, server?, gone?}}.' }, by),
    'check.item': Object.assign({ validate: on(vItem, true), rule: RULES.item, doc: 'A line as it was rung. payload {id, by, line, item, name, cents, qty, mods?, seat?, station?, note?, allergy?, taxed?, levies?: [{name, ppm}], gift?, instead?}. gift: the line is a gift card (facts/modules/gifts.js).' }, by),
    'check.age': Object.assign({ validate: on(vAge, true), doc: 'Somebody looked at the guest\'s ID. payload {id, by, age}. No birth date is kept.' }, by),
    'check.drop': Object.assign({ validate: on(vLine, true), rule: RULES.drop, doc: 'A line taken off before the kitchen had it. payload {id, by, line}.' }, by),
    'check.send': Object.assign({ validate: on(vLines, true), doc: 'Lines sent to the kitchen. payload {id, by, lines}.' }, by),
    'check.bump': Object.assign({ validate: on(vLines, true), doc: 'Lines made. payload {id, by, lines}.' }, by),
    'check.recall': Object.assign({ validate: on(vLines, true), doc: 'Lines bumped by mistake. payload {id, by, lines}.' }, by),
    'check.pay': Object.assign({ validate: on(vPay, true), rule: RULES.pay, doc: 'Money that came in. payload {id, by, pay, how, cents, tip, seat?, given?, hold?, party?}. hold: the card is only held, and taken with its tip later. how gift: only right after the gift.use with the same number.' }, by),
    'check.tip': Object.assign({ validate: on(vTip, true), rule: RULES.tip, doc: 'The tip on one payment. payload {id, by, pay, tip}.' }, by),
    'check.take': { authority: 'hub-only', validate: on(vTake), doc: 'The hub takes a card that was held, so its tip is final. payload {id, pay, off?}.' },
    'check.void': Object.assign({ validate: on(vWhy), rule: RULES.void, doc: 'A line taken off after the kitchen had it. payload {id, line, reason}.' }, boss('void')),
    'check.comp': Object.assign({ validate: on(vWhy), rule: RULES.comp, doc: 'A line given away, or not after all. payload {id, line, reason, off?}.' }, boss('adjust')),
    'check.deal': Object.assign({ validate: on(vDeal), doc: 'A discount on the whole check, or none after all. payload {id, ppm or cents, reason} or {id, off}.' }, boss('adjust')),
    'check.party': Object.assign({ validate: on(vParty), rule: RULES.party, doc: 'The gratuity of a large party as a manager wants it on this check, or as the rule says. payload {id, ppm, reason} or {id, off}.' }, boss('adjust')),
    'check.hold': Object.assign({ validate: on(vHold, true), doc: 'Lines that wait for the next course, or not any more. payload {id, by, lines, off?}.' }, by),
    'check.move': Object.assign({ validate: on(vMove, true), rule: RULES.move, doc: 'Lines that go to another check. payload {id, by, to, lines, seats?, guests?}. seats: added to each seat; guests: that come along.' }, by),
    'check.refund': Object.assign({ validate: on(vRefund), rule: RULES.refund, doc: 'Money given back. payload {id, pay, refund, cents, tip, reason, forgive?, had?}. had: what had gone back before, as whoever gives it saw it, so two registers never hand over the same twice.' }, boss('void')),
    'check.return': Object.assign({ validate: on(vReturn), rule: RULES.back, doc: 'Things of a sale that were brought back. The sale stays what it was; what they came to is owed back. payload {id, ret, lines: [{line, n, shelf}], reason, had}. shelf: they can be sold again. had: how many had come back before.' }, boss('void'))
  },
  views: { checks: fold }
});

module.exports = { CHECKS: CHECKS, levied: levied, hasPay: hasPay, onCard: onCard, leaves: leaves, fold: fold, AGG: AGG, KINDS: KINDS, HOWS: HOWS, lineCents: lineCents, nets: nets, taxOn: taxOn, sums: sums, allot: allot, bySeat: bySeat, tipOn: tipOn, partyOf: partyOf, partyPpm: partyPpm, byRule: byRule, partyGoes: partyGoes, partyStamp: partyStamp, partyIn: partyIn, kitchen: kitchen, left: left, lefts: lefts, moves: moves, live: live };

});
__def("modules/refused.js", {}, function (module, exports, require) {
/* @facts @station @sync @error — NO IS NO: a station keeps offering the hub what the hub refused, so something a person was told did not happen could happen by itself an hour
   later, after they had done it over. A page that says "not done" to people uses this: the hub's no is final and remembered, and that fact is never offered again.
   It stays in the station's own record, and list().has(id) lets the page leave it out of what it shows. This repo's own file.

     const no = list(savedText, function (text) { localStorage.setItem(KEY, text); });
     station.setTransport(once(send, no, function (id) { return station.log.everWitnessed(station.log.get(id)); }));
     no.all()        what was refused: [{id, why, seen}], oldest first
     no.see(id)      a person has read it

   A fact that needs a PIN the hub checked waits here while nobody's PIN has been given (wait(e): words, or nothing): after a new page the first send goes out before anybody signed in,
   and a week of planning must not be refused for that. It goes with the next send after that person signs in.

   Not final: a hub that is busy (it says retry); one whose clock disagrees (it may be the hub's that is wrong); one being filled again after a loss, which does not know its
   people yet; and any fact a hub had taken before (taken(id)): it did happen, so a hub put back from an older copy is asked until it has it again. */
'use strict';
const LATER = /retry|storage|^clock|not on staff|starts with its owner|no module in this hub|not a registered/;
/* @facts @station @storage — what the hub refused, kept as text wherever the page keeps things (save: called with the text after each change) */
function list(text, save) {
  const m = new Map(); try { JSON.parse(text || '[]').forEach(function (x) { if (x && typeof x.id === 'string') m.set(x.id, { id: x.id, why: String(x.why || ''), seen: !!x.seen }); }); } catch (e) { /* unreadable: begin again */ }
  const keep = function () { if (save) save(JSON.stringify(Array.from(m.values()))); };
  return { has: function (id) { return m.has(id); }, why: function (id) { return m.has(id) ? m.get(id).why : null; }, all: function () { return Array.from(m.values()); },
    add: function (id, why) { if (!m.has(id)) { m.set(id, { id: id, why: String(why || 'the hub did not say why'), seen: false }); keep(); } }, see: function (id) { const x = m.get(id); if (x && !x.seen) { x.seen = true; keep(); } } };
}
/* @facts @station @sync — a transport that offers each fact until the hub has answered it, and not after a no: the station is given the same answer again. again: which of these facts a hub had taken before (modules/define.js) */
function once(send, no, taken, wait) {
  return function (bundle) {
    const why = new Map(); bundle.events.forEach(function (e) { const w = no.has(e.id) ? no.why(e.id) : wait ? wait(e) : null; if (w) why.set(e.id, w); }); const held = bundle.events.filter(function (e) { return why.has(e.id); }), b = held.length ? Object.assign({}, bundle, { events: bundle.events.filter(function (e) { return !why.has(e.id); }) }) : bundle;
    const had = taken ? b.events.filter(function (e) { return taken(e.id); }).map(function (e) { return e.id; }) : [], out = had.length ? Object.assign({}, b, { again: had }) : b;
    return Promise.resolve(send(out)).then(function (r) {
      if (!r || !Array.isArray(r.eventAcks)) return r; r.eventAcks.forEach(function (a) { if (a && !a.ok && typeof a.id === 'string' && !LATER.test(String(a.reason || '')) && !(taken && taken(a.id))) no.add(a.id, a.reason); });
      return held.length ? Object.assign({}, r, { eventAcks: r.eventAcks.concat(held.map(function (e) { return { id: e.id, ok: false, reason: why.get(e.id) }; })) }) : r;
    });
  };
}
module.exports = { list: list, once: once };

});
__def("modules/schedule.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js","../core/hlc":"core/hlc.js","../core/staff":"core/staff.js","./menu":"modules/menu.js"}, function (module, exports, require) {
/* @facts @module @schedule @employee — WHO WORKS WHEN: the schedule, shifts nobody has yet, shifts given away and picked up, days off and the times a person can work, as facts
   every screen reads. This repo's own file. Hours really worked are the time clock's (facts/modules/timeclock.js), never this.

     shift.set      a shift planned or changed, field by field: who (null: open, anybody may ask for it), start, end, job, note. `gone` takes it off. Only the plan:
     shift.publish  nobody but the planner sees a change before it is published. The shifts named are shown to everybody as they are planned now.
     shift.offer    a person gives a shift of theirs away: to anybody, or to one person.      shift.keep   they keep it after all
     shift.take     a person asks for an open shift, or for one on offer.                     shift.leave  not after all
     shift.answer   yes or no to that. Yes moves the shift. The one who asks never answers.
     time.off       a person asks for time off.     time.cancel  takes that back.             time.answer  yes or no
     time.can       the times a person can work, by day of the week; null: any time

   Two people work on one schedule, and a phone may be out of touch for an hour. So whatever changes a shift says which version of it the person was looking at (`seen`), and the hub
   refuses what was meant for an older one, in words. A late tap can never undo what a manager answered meanwhile, and every screen reads the same schedule.

   Planning and answering need the "schedule" right (a manager has it) and a PIN the hub checked. Asking is a person's own. Times are moments in milliseconds; the times a person
   can work are minutes from midnight on the shop's own clock. */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');
const hlc = require('../core/hlc');
const S = require('../core/staff');
const { text, isId, only } = require('./menu');

const AGG = 'schedule', HOUR = 3600000, DAY = 24 * HOUR, WEEK_FULL = 40 * 60, REST = 8 * HOUR, DAWN = 4 * HOUR, MOST = 200;
S.addAbility('schedule', 'Make the schedule', ['manager']);

/* @facts @validate @clock — a real moment in whole milliseconds */
function isAt(v) { return Number.isSafeInteger(v) && v > 1e12 && v < 1e14; }
const FIELDS = {
  who: function (v) { return v === null || isId(v) ? null : 'who names a person, or null for an open shift'; },
  start: function (v) { return isAt(v) ? null : 'start is a real time'; }, end: function (v) { return isAt(v) ? null : 'end is a real time'; },
  job: function (v) { return text(v, 40, true) ? null : 'the job is a short name'; }, note: function (v) { return text(v, 200, true) ? null : 'the note is up to 200 characters'; },
  gone: function (v) { return typeof v === 'boolean' ? null : 'gone is yes or no'; }
};
/* @facts @validate — the version somebody was looking at: the id of the fact that made it */
function isSeen(v) { return text(v, 200); }
/* @facts @validate @schedule — a shift planned or changed. Start and end always come together, so no two planners can make a shift that ends before it begins */
function vSet(p) {
  if (!isId(p.shift)) return 'shift names the shift'; const s = p.set; if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed';
  for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is not part of a shift'; const why = FIELDS[k](s[k]); if (why) return why; }
  if ((s.start == null) !== (s.end == null)) return 'start and end come together'; if (s.start != null && !(s.end > s.start && s.end - s.start <= DAY)) return 'a shift ends after it starts, within a day'; return p.seen === null || isSeen(p.seen) ? only(p, ['shift', 'set', 'seen']) : 'seen names the version it changes, or null for a new shift';
}
/* @facts @validate — a fact that names one thing under key k, and who writes it, with the more it may carry */
function names(k, more) { return function (p) { return !isId(p[k]) ? k + ' is missing' : !isId(p.by) ? 'by names who' : (more ? more.check(p) : null) || only(p, [k, 'by'].concat(more ? more.keys : [])); }; }
/* @facts @validate — a yes or no to what is under key k */
function answer(k, more, fine) { return function (p) { return !isId(p[k]) ? k + ' is missing' : typeof p.ok !== 'boolean' ? 'ok is yes or no' : p.note != null && !text(p.note, 200, true) ? 'the note is up to 200 characters' : !fine(p[more]) ? more + ' says what the answer was given to' : only(p, [k, 'ok', 'note', more]); }; }
/* @facts @validate @schedule — the shifts published together: 1 to 200, none twice, each with the version that is shown; and the time zone they were planned in */
function vPublish(p) { return !Array.isArray(p.shifts) || !p.shifts.length || p.shifts.length > MOST || !p.shifts.every(function (x) { return x && isId(x.shift) && isSeen(x.seen) && !only(x, ['shift', 'seen']); }) || new Set(p.shifts.map(function (x) { return x.shift; })).size !== p.shifts.length ? 'shifts names 1 to ' + MOST + ' shifts, each once, with the version shown' : p.tz != null && !text(p.tz, 64) ? 'tz names a time zone' : only(p, ['shifts', 'tz']); }
/* @facts @validate @schedule — seven days from Sunday, each a list of [from, to] in minutes from midnight; an empty day is a day they cannot work */
function vCan(p) {
  if (!isId(p.by)) return 'by names who'; if (p.week === null) return only(p, ['by', 'week']); if (!Array.isArray(p.week) || p.week.length !== 7) return 'week is seven days, or null for any time';
  for (const d of p.week) if (!Array.isArray(d) || d.length > 4 || !d.every(function (x) { return Array.isArray(x) && x.length === 2 && x.every(function (n) { return Number.isInteger(n) && n >= 0 && n <= 1440; }) && x[0] < x[1]; })) return 'a day is a list of [from, to] in minutes'; return only(p, ['by', 'week']);
}
const SEEN = { keys: ['seen'], check: function (p) { return isSeen(p.seen) ? null : 'seen names the version it was meant for'; } };
const OFFER = { keys: ['offer', 'to', 'seen'], check: function (p) { return SEEN.check(p) ? SEEN.check(p) : !isId(p.offer) ? 'offer names the offer' : p.to != null && (!isId(p.to) || p.to === p.by) ? 'to names somebody else' : null; } };
const TAKE = { keys: ['take', 'seen'], check: function (p) { return isId(p.take) ? SEEN.check(p) : 'take names the asking'; } };
const OFF = { keys: ['from', 'to', 'note'], check: function (p) { return !isAt(p.from) || !isAt(p.to) || p.to <= p.from || p.to - p.from > 366 * DAY ? 'from and to are real times, in order' : p.note != null && !text(p.note, 200, true) ? 'the note is up to 200 characters' : null; } };

/* @schedule — a shift that is on, for everybody to see */
function on(x) { return x && x.live && !x.live.gone ? x.live : null; }
/* @schedule — whether an asking still waits: nothing about the shift that people see has changed since it was asked for */
function waits(t, x) { return t.ok === null && !!x && x.shown === t.seen && !mayTake(x, t.by); }
/* @schedule — why this person may not ask for this shift, or null. giver: the offer it would come from */
function mayTake(x, who) { const l = on(x); return !l ? 'that shift is not on the schedule' : l.who === who ? 'that shift is theirs already' : l.who === null ? null : !x.offer ? 'nobody is giving that shift away' : x.offer.to && x.offer.to !== who ? 'that shift is offered to somebody else' : null; }

const INC = {
  init: function () { return { shifts: new Map(), takes: new Map(), off: new Map(), can: new Map(), tz: null }; },
  /* @fact @fold @schedule — one fact onto the schedule. What no longer fits when it is read (a shift given away twice, an answer to something taken back) changes nothing */
  step: function (s, e) {
    const p = e.payload, by = e.actor == null ? null : String(e.actor); let x = p.shift != null ? s.shifts.get(p.shift) : null;
    if (e.type === 'shift.set') { if (!x) s.shifts.set(p.shift, x = { shift: p.shift, plan: { who: null, start: 0, end: 0, job: '', note: '', gone: false }, live: null, offer: null, last: null, shown: null }); else if (p.seen !== x.last) return; Object.assign(x.plan, p.set); x.last = e.id; }
    else if (e.type === 'shift.publish') { p.shifts.forEach(function (n) { const y = s.shifts.get(n.shift); if (!y || !y.plan.start || n.seen !== y.last) return; if (JSON.stringify(y.live) !== JSON.stringify(y.plan)) { y.live = Object.assign({}, y.plan); y.offer = null; y.shown = e.id; } y.last = e.id; }); if (p.tz) s.tz = p.tz; }
    else if (e.type === 'shift.offer') { const l = on(x); if (l && l.who === p.by && p.seen === x.shown) { x.offer = { offer: p.offer, by: p.by, to: p.to || null, at: e.at }; x.last = x.shown = e.id; } }
    else if (e.type === 'shift.keep') { if (x && x.offer && x.offer.by === p.by && p.seen === x.shown) { x.offer = null; x.last = x.shown = e.id; } }
    else if (e.type === 'shift.take') { if (x && !mayTake(x, p.by) && p.seen === x.shown && !s.takes.has(p.take)) s.takes.set(p.take, { take: p.take, shift: p.shift, by: p.by, from: x.live.who, start: x.live.start, seen: p.seen, at: e.at, ok: null, answeredBy: null, note: '' }); }
    else if (e.type === 'shift.leave') { const t = s.takes.get(p.take); if (t && t.by === p.by && t.ok === null) s.takes.delete(p.take); }
    else if (e.type === 'shift.answer') { const t = s.takes.get(p.take), y = t && s.shifts.get(t.shift); if (!t || t.ok !== null || (p.ok && (!waits(t, y) || p.seen !== y.last))) return; t.ok = p.ok; t.answeredBy = by; t.note = p.note || ''; if (p.ok) { y.plan.who = y.live.who = t.by; y.offer = null; y.last = y.shown = e.id; } }
    else if (e.type === 'time.off') { if (!s.off.has(p.off)) s.off.set(p.off, { off: p.off, by: p.by, from: p.from, to: p.to, note: p.note || '', at: e.at, ok: null, answeredBy: null, why: '', gone: false }); }
    else if (e.type === 'time.cancel') { const o = s.off.get(p.off); if (o && o.by === p.by) o.gone = true; }
    else if (e.type === 'time.answer') { const o = s.off.get(p.off); if (o && !o.gone && o.ok === p.was) { o.ok = p.ok; o.answeredBy = by; o.why = p.note || ''; } }
    else if (e.type === 'time.can') s.can.set(p.by, p.week);
  },
  /* @fact @fold @schedule — shifts (byId and a list by start; `changed`: planned differently from what everybody sees), takes still waiting for an answer, time off, who can work when, and the time zone of the planner.
     A shift's `last` is its version now, `shown` the version people see: what `seen` must be */
  view: function (s) {
    const list = Array.from(s.shifts.values()).filter(function (x) { return x.plan.start; }).map(function (x) { return Object.assign({}, x, { changed: x.live ? JSON.stringify(x.live) !== JSON.stringify(x.plan) : !x.plan.gone }); }).sort(function (a, b) { return a.plan.start - b.plan.start || (a.shift < b.shift ? -1 : 1); });
    const takes = Array.from(s.takes.values()), off = Array.from(s.off.values()).filter(function (o) { return !o.gone; }), byId = new Map(list.map(function (x) { return [x.shift, x]; }));
    return { shifts: list, byId: byId, takes: takes, waiting: takes.filter(function (t) { return waits(t, byId.get(t.shift)); }), off: off, asked: off.filter(function (o) { return o.ok === null; }), can: s.can, tz: s.tz };
  }
};
/* @facts @fold @schedule — the schedule over a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

/* ---------- the hub's own look at the schedule before it takes a fact ---------- */
const seen = new WeakMap();
/* @facts @hub @schedule — what a fact is about: its shifts, its asking, or its time off */
function about(p) { return Array.isArray(p.shifts) ? p.shifts.map(function (x) { return 's' + x.shift; }) : (p.shift != null ? ['s' + p.shift] : []).concat(p.take != null ? ['t' + p.take] : [], p.off != null ? ['o' + p.off] : []); }
/* @facts @hub @schedule — the facts the hub holds, filed by what they are about, so one fact is judged by the few that matter and never by the whole schedule */
function file(held) { let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, by: new Map(), of: new Map() }); for (; b.n < held.master.length; b.n++) put(b.by, held.master[b.n], b.of); return b; }
/* @facts @hub @schedule — one fact filed under each thing it is about; an answer to an asking under its shift too. of: which shift an asking is for */
function put(by, e, of, more) { if (!/^(shift|time)\./.test(e.type) || !e.payload) return; const p = e.payload, keys = about(p); if (e.type === 'shift.take' && !of.has(p.take)) of.set(p.take, p.shift); else if (p.take != null) { const s = of.get(p.take) || (more && more.get(p.take)); if (s != null) keys.push('s' + s); } keys.forEach(function (k) { if (!by.has(k)) by.set(k, []); by.get(k).push(e); }); }
/* @facts @hub @schedule — the part of the schedule one fact is about, as the hub has it now, with this send's earlier facts on top */
function book(p, held) {
  const f = file(held), mine = new Map(), of = new Map(); held.staged.forEach(function (e) { put(mine, e, of, f.of); }); const facts = new Map(), shift = p.take != null && p.shift == null ? f.of.get(p.take) || of.get(p.take) : null;
  about(p).concat(shift != null ? ['s' + shift] : []).forEach(function (k) { [f.by, mine].forEach(function (m) { (m.get(k) || []).forEach(function (e) { facts.set(e.id, e); }); }); });
  const s = INC.init(); Array.from(facts.values()).sort(hlc.compareEvents).forEach(function (e) { INC.step(s, e); }); return s;
}
const OLD = 'that shift was changed after you looked at it. Look again', GONE = 'nobody is asking for that any more';
/* @facts @clock — the moment a fact was written, by the later of its two stamps: a screen's clock turned back does not make a shift that has begun one still to come */
function when(e) { return Math.max(e.at || 0, (e.hlc && e.hlc.t) || 0); }
const RULES = {
  set: function (p, who, staff, e, held) { const x = book(p, held).shifts.get(p.shift); return !x ? (p.seen === null && p.set.start != null ? null : 'there is no such shift') : p.seen === x.last ? null : p.seen === null ? 'that shift is on the schedule already' : OLD; },
  publish: function (p, who, staff, e, held) { const s = book(p, held).shifts, n = p.shifts.filter(function (y) { return !s.has(y.shift) || s.get(y.shift).last !== y.seen; }).length; return n ? (n === 1 ? 'one of those shifts was' : n + ' of those shifts were') + ' changed after you looked. Look again, then show everybody' : null; },
  offer: function (p, who, staff, e, held) { const x = book(p, held).shifts.get(p.shift), l = on(x); return !l || l.who !== String(who.id) ? 'that shift is not ' + who.name + '\'s to give away' : p.seen !== x.shown ? OLD : l.start <= when(e) ? 'that shift has begun' : null; },
  keep: function (p, who, staff, e, held) { const x = book(p, held).shifts.get(p.shift); return x && x.offer && x.offer.by === String(who.id) && p.seen === x.shown ? null : 'a manager had answered already, or that shift was changed. Look again'; },
  take: function (p, who, staff, e, held) { const s = book(p, held), x = s.shifts.get(p.shift), me = String(who.id); return s.takes.has(p.take) || Array.from(s.takes.values()).some(function (t) { return t.by === me && waits(t, x); }) ? 'you asked for that shift already' : mayTake(x, me) || (p.seen !== x.shown ? OLD : x.live.start <= when(e) ? 'that shift has begun' : null); },
  leave: function (p, who, staff, e, held) { const t = book(p, held).takes.get(p.take); return t && t.by === String(who.id) && t.ok === null ? null : 'a manager had answered that already'; },
  answer: function (p, who, staff, e, held) { const s = book(p, held), t = s.takes.get(p.take), x = t && s.shifts.get(t.shift), asks = t && staff.byId.get(t.by); return !t ? GONE : t.ok !== null ? 'that was answered already' : t.by === String(who.id) && !staff.isOwner(who) ? 'somebody else answers what you ask for' : !p.ok ? null : !asks || asks.active === false ? 'that person does not work here any more' : !waits(t, x) ? 'that shift is not free any more' : p.seen !== x.last ? OLD : null; },
  off: function (p, who, staff, e, held) { return book(p, held).off.has(p.off) ? 'that is written down already' : null; },
  cancel: function (p, who, staff, e, held) { const o = book(p, held).off.get(p.off); return o && o.by === String(who.id) ? null : 'there is no such time off of ' + who.name + '\'s'; },
  timeAnswer: function (p, who, staff, e, held) { const o = book(p, held).off.get(p.off); return !o || o.gone ? GONE : o.by === String(who.id) && !staff.isOwner(who) ? 'somebody else answers what you ask for' : o.ok !== p.was ? 'somebody answered that meanwhile. Look again' : null; }
};

/* ---------- sums and warnings: nothing here is a fact ---------- */
/* @schedule — the shifts of a time, as planned or as everybody sees them: {shift, who, start, end, job, note} */
function between(view, from, to, live) { return view.shifts.map(function (x) { const s = live ? x.live : x.plan; return s && !s.gone && s.start >= from && s.start < to ? Object.assign({ shift: x.shift }, s) : null; }).filter(Boolean); }
/* @schedule @clock — whether somebody can work from start to end by the times they gave, day by day on this device's clock */
function free(week, start, end) {
  if (!week) return true; let at = start;
  while (at < end) { const d = new Date(at), m = d.getHours() * 60 + d.getMinutes(), next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime(), to = Math.min(end, next), z = new Date(to), till = to === next ? 1440 : z.getHours() * 60 + z.getMinutes(); if (!week[d.getDay()].some(function (x) { return x[0] <= m && till <= x[1]; })) return false; at = to; }
  return true;
}
/* @schedule — whether time off takes a shift away: one that begins in it, or runs on past four in the morning of its first day. Friday's close is not Saturday off */
function away(o, s) { return s.start < o.to && s.end > o.from + (s.start < o.from ? DAWN : 0); }
/* @schedule — what is wrong with a shift for somebody, in words: at another shift, off, cannot work then, too little rest, or over forty hours. all: every shift near it, the days
   before and after the week too; from and to: the week the forty hours are counted in */
function warn(view, s, who, all, from, to) {
  if (!who) return []; const out = [], own = all.filter(function (x) { return x.who === who && x.shift !== s.shift; });
  if (own.some(function (x) { return x.start < s.end && s.start < x.end; })) out.push('at another shift then');
  if (view.off.some(function (o) { return o.by === who && o.ok && away(o, s); })) out.push('has that time off'); else if (view.off.some(function (o) { return o.by === who && o.ok === null && away(o, s); })) out.push('asked for that time off');
  if (!free(view.can.get(who), s.start, s.end)) out.push('cannot work then'); if (own.some(function (x) { return (x.end < s.start && s.start - x.end < REST) || (s.end < x.start && x.start - s.end < REST); }) && !own.some(function (x) { return x.end === s.start || x.start === s.end; })) out.push('less than 8 hours to rest');
  if (minutes(own.filter(function (x) { return (from == null || x.start >= from) && (to == null || x.start < to); }).concat([s])) > WEEK_FULL) out.push('over 40 hours'); return out;
}
/* @schedule — the minutes of some shifts */
function minutes(list) { return list.reduce(function (n, x) { return n + Math.round((x.end - x.start) / 60000); }, 0); }
/* @schedule @payroll @money — what a week of shifts costs in whole cents at each person's hourly rate, everything over forty hours at time and a half. unknown: the people with no rate */
function cost(list, team) {
  const by = new Map(); list.forEach(function (x) { if (x.who) by.set(x.who, (by.get(x.who) || 0) + Math.round((x.end - x.start) / 60000)); }); let cents = 0; const unknown = [];
  by.forEach(function (min, id) { const p = team.find(function (t) { return t.id === id; }), rate = p && Number(p.rate) > 0 ? Math.round(p.rate * 100) : 0; if (!rate) { unknown.push(id); return; } const over = Math.max(0, min - WEEK_FULL); cents += Math.round((min * 2 + over) * rate / 120); }); return { cents: cents, unknown: unknown };
}
/* @schedule — a first draft for the open shifts of a week: only people who do that job (their own, or one they had a shift for), only when nothing is wrong with it, the fewest hours first. The
   shifts with the fewest people who could take them go first. What has begun is left alone. A person looks at it before it is published. Answers [{shift, who, seen}] */
function fill(view, team, from, to, now) {
  const all = between(view, from - DAY, to + DAY), inIt = function (s) { return s.start >= from && s.start < to; }, does = new Set(); view.shifts.forEach(function (x) { if (x.plan.who && !x.plan.gone) does.add(x.plan.who + '|' + x.plan.job); }); team.forEach(function (p) { if (p.dept) does.add(p.id + '|' + p.dept); }); const out = [];
  for (;;) {
    let best = null; all.filter(function (s) { return s.who === null && !s.skip && inIt(s) && s.start > (now || 0); }).forEach(function (s) { const c = team.filter(function (p) { return p.active !== false && does.has(p.id + '|' + s.job) && !warn(view, s, p.id, all, from, to).length; }); if (!c.length) s.skip = true; else if (!best || c.length < best.c.length) best = { s: s, c: c }; });
    if (!best) return out; const h = function (p) { return minutes(all.filter(function (x) { return x.who === p.id && inIt(x); })); }; best.c.sort(function (a, b) { return h(a) - h(b) || (a.id < b.id ? -1 : 1); }); best.s.who = best.c[0].id; out.push({ shift: best.s.shift, who: best.s.who, seen: view.byId.get(best.s.shift).last });
  }
}

const mine = { authority: 'self', self: 'by' }, boss = { authority: 'needs:schedule', pin: true };
const SCHEDULE = defineModule({
  name: 'schedule', version: 1, layer: 'operations', requires: ['staff'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'who works when: planned and published shifts, shifts given away and picked up, time off, and the times people can work' },
  facts: {
    'shift.set': Object.assign({ validate: vSet, rule: RULES.set, doc: 'A shift planned or changed. payload {shift, seen, set: {who?, start?, end?, job?, note?, gone?}}.' }, boss),
    'shift.publish': Object.assign({ validate: vPublish, rule: RULES.publish, doc: 'Shifts shown to everybody as planned now. payload {shifts: [{shift, seen}], tz?}.' }, boss),
    'shift.answer': Object.assign({ validate: answer('take', 'seen', function (v) { return v == null || isSeen(v); }), rule: RULES.answer, doc: 'Yes or no to somebody asking for a shift. payload {take, ok, seen, note?}.' }, boss),
    'time.answer': Object.assign({ validate: answer('off', 'was', function (v) { return v === null || typeof v === 'boolean'; }), rule: RULES.timeAnswer, doc: 'Yes or no to time off. payload {off, ok, was, note?}.' }, boss),
    'shift.offer': Object.assign({ validate: names('shift', OFFER), rule: RULES.offer, doc: 'A shift given away. payload {shift, by, seen, offer, to?}.' }, mine),
    'shift.keep': Object.assign({ validate: names('shift', SEEN), rule: RULES.keep, doc: 'Kept after all. payload {shift, by, seen}.' }, mine),
    'shift.take': Object.assign({ validate: names('shift', TAKE), rule: RULES.take, doc: 'Somebody asks for a shift. payload {shift, by, seen, take}.' }, mine),
    'shift.leave': Object.assign({ validate: names('take'), rule: RULES.leave, doc: 'Not after all. payload {take, by}.' }, mine),
    'time.off': Object.assign({ validate: names('off', OFF), rule: RULES.off, doc: 'Somebody asks for time off. payload {off, by, from, to, note?}.' }, mine),
    'time.cancel': Object.assign({ validate: names('off'), rule: RULES.cancel, doc: 'They take that back. payload {off, by}.' }, mine),
    'time.can': Object.assign({ validate: vCan, doc: 'The times somebody can work. payload {by, week}.' }, mine)
  },
  views: { schedule: fold }
});

module.exports = { SCHEDULE: SCHEDULE, MOST: MOST, away: away, fold: fold, AGG: AGG, between: between, free: free, mayTake: mayTake, warn: warn, minutes: minutes, cost: cost, fill: fill };

});
__def("modules/stock.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js","../core/staff":"core/staff.js","./menu":"modules/menu.js"}, function (module, exports, require) {
/* @facts @module @inventory — THE KITCHEN'S STOCK: what is on the shelf, what each dish uses, deliveries, counts and waste, as facts every screen reads. This repo's own file. What was
   sold is not written here again: it is read from the checks (facts/modules/checks.js), so a sale and the stock can never tell two stories.

     stock.set     a thing on the shelf, field by field: name, the unit it is counted in, the pack it is bought in, order below (low) and up to (par), who sells it, where it stands
     stock.recipe  what one of a menu item uses; or what a choice on it uses besides (less than nothing: a choice that leaves something out)
     stock.got     a delivery: what came and what it cost. The last price is what a thing costs from then on
     stock.count   somebody counted. From then on that is what there is
     stock.waste   thrown away, dropped, burnt
     stock.undo    a delivery, a count or a waste written down wrong, taken back

   Amounts are whole millionths of a thing's unit, money is whole cents. Food is used when the kitchen gets the order: a line taken off after that, or given away, was still cooked.
   What a thing SHOULD be is the last count, and what came, less what was used and thrown away. What is missing shows at the next count. Setting up and taking back need the "stock" right (a
   manager has it) and a PIN the hub checked; counting, receiving and waste anybody working may write. */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');
const S = require('../core/staff');
const { text, isId, isCents, only } = require('./menu');

const AGG = 'stock', MOST = 1000000000000, DAY = 86400000;
S.addAbility('stock', 'Stock, recipes and deliveries', ['manager']);

/* @facts @validate — a whole number of millionths, from zero up */
function isAmount(v) { return Number.isSafeInteger(v) && v >= 0 && v <= MOST; }
/* @facts @validate — an amount, or null for none given */
function maybe(name) { return function (v) { return v === null || isAmount(v) ? null : name + ' is an amount, or null'; }; }
const FIELDS = {
  name: function (v) { return text(v, 80) ? null : 'the name is 1 to 80 characters'; }, unit: function (v) { return text(v, 20) ? null : 'the unit is a short word, like lb'; },
  pack: function (v) { return v === null || (v && typeof v === 'object' && text(v.name, 30) && isAmount(v.micro) && v.micro > 0 && !only(v, ['name', 'micro'])) ? null : 'a pack is a name and how much is in it'; },
  low: maybe('low'), par: maybe('par'), vendor: function (v) { return text(v, 80, true) ? null : 'the seller is a short name'; }, place: function (v) { return text(v, 40, true) ? null : 'the place is a short name'; },
  gone: function (v) { return typeof v === 'boolean' ? null : 'gone is yes or no'; }
};
/* @facts @validate @inventory — a thing's known parts only, each well formed */
function vSet(p) {
  if (!isId(p.thing)) return 'thing names it'; const s = p.set; if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed';
  for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is not part of a thing on the shelf'; const why = FIELDS[k](s[k]); if (why) return why; } return only(p, ['thing', 'set']);
}
/* @facts @validate — a list of 1 (or none) to 300 lines, each naming a thing once, with an amount and what else `more` allows */
function lines(l, least, more, keys) {
  if (!Array.isArray(l) || l.length < least || l.length > 300) return 'the list has ' + least + ' to 300 lines'; const seen = new Set();
  for (const x of l) { if (!x || typeof x !== 'object' || !isId(x.thing) || seen.has(x.thing)) return 'each line names a different thing'; seen.add(x.thing); const why = more(x) || only(x, ['thing', 'micro'].concat(keys)); if (why) return why; } return null;
}
/* @facts @validate @inventory — a recipe: what one uses. Only a choice (mod) may leave something out */
function vRecipe(p) { return !isId(p.item) ? 'item names the dish' : p.mod != null && !text(p.mod, 60) ? 'mod names the choice' : lines(p.uses, 0, function (x) { return isAmount(p.mod ? Math.abs(x.micro) : x.micro) && x.micro !== 0 ? null : 'how much is used'; }, []) || only(p, ['item', 'mod', 'uses']); }
/* @facts @validate @inventory @money — a delivery. `at` is when it came, when that was before a count that had it in it already */
function vGot(p) { return !isId(p.got) ? 'got names the delivery' : !isId(p.by) ? 'by names who' : p.vendor != null && !text(p.vendor, 80, true) ? 'the seller is a short name' : p.bill != null && !text(p.bill, 40, true) ? 'the bill number is short' : p.at != null && !Number.isSafeInteger(p.at) ? 'at is when it came' : lines(p.lines, 1, function (x) { return isAmount(x.micro) && x.micro > 0 && isCents(x.cents) ? null : 'how much came and what it cost'; }, ['cents']) || only(p, ['got', 'by', 'vendor', 'bill', 'at', 'lines']); }
/* @facts @validate @inventory — a count. `at` is when each thing was counted: a count of the whole walk-in is sent when it is done, and the kitchen kept cooking */
function vCount(p) { return !isId(p.count) ? 'count names the count' : !isId(p.by) ? 'by names who' : lines(p.lines, 1, function (x) { return isAmount(x.micro) && (x.at == null || Number.isSafeInteger(x.at)) ? null : 'how much there is'; }, ['at']) || only(p, ['count', 'by', 'lines']); }
/* @facts @validate @inventory — thrown away */
function vWaste(p) { return !isId(p.waste) ? 'waste names it' : !isId(p.by) ? 'by names who' : !text(p.why, 200) ? 'why is a few words' : p.dish != null && !text(p.dish, 100) ? 'dish says which' : lines(p.lines, 1, function (x) { return isAmount(x.micro) && x.micro ? null : 'how much was thrown away'; }, []) || only(p, ['waste', 'by', 'lines', 'why', 'dish']); }

/* @inventory @clock — a time somebody gave for what they write down now: at most a day back (a bill: two weeks), and never still to come */
function back(e, at, far) { return at == null ? e.at : Math.min(e.at, Math.max(e.at - (far || DAY), at)); }
const INC = {
  init: function () { return { things: new Map(), recipes: new Map(), slips: new Map(), undone: new Set(), n: 0 }; },
  /* @fact @fold @inventory — one fact onto the shelf. A delivery, count or waste is a slip; the first under an id stands, and one taken back never counted */
  step: function (s, e) {
    const p = e.payload, slip = function (id, what, more) { if (!s.slips.has(id)) s.slips.set(id, Object.assign({ id: id, what: what, at: e.at, by: p.by }, more)); };
    if (e.type === 'stock.set') { let x = s.things.get(p.thing); if (!x) s.things.set(p.thing, x = { thing: p.thing, name: '', unit: '', pack: null, low: null, par: null, vendor: '', place: '', gone: false }); Object.assign(x, p.set); }
    else if (e.type === 'stock.recipe') { const k = key(p.item, p.mod); if (!s.recipes.has(k)) s.recipes.set(k, []); s.recipes.get(k).push({ at: e.at, uses: p.uses }); s.n++; }
    else if (e.type === 'stock.got') slip(p.got, 'got', { vendor: p.vendor || '', bill: p.bill || '', lines: p.lines.map(function (l) { return { thing: l.thing, micro: l.micro, cents: l.cents, at: back(e, p.at, 14 * DAY) }; }) });
    else if (e.type === 'stock.count') slip(p.count, 'count', { lines: p.lines.map(function (l) { return { thing: l.thing, micro: l.micro, at: back(e, l.at) }; }) });
    else if (e.type === 'stock.waste') slip(p.waste, 'waste', { why: p.why, dish: p.dish || '', lines: p.lines });
    else if (e.type === 'stock.undo') s.undone.add(p.what);
  },
  /* @facts @fold @inventory — byId and things (on the shelf now, by place and name), the slips that stand (oldest first), and the recipes */
  view: function (s) {
    const things = Array.from(s.things.values()).filter(function (x) { return !x.gone && x.name; }).sort(function (a, b) { const x = a.place + '\u0000' + a.name, y = b.place + '\u0000' + b.name; return x < y ? -1 : x > y ? 1 : 0; });
    return { byId: s.things, things: things, slips: Array.from(s.slips.values()).filter(function (x) { return !s.undone.has(x.id); }).sort(function (a, b) { return a.at - b.at || (a.id < b.id ? -1 : 1); }), all: s.slips, recipes: s.recipes, edition: s.n };
  }
};
/* @facts @fold @inventory — the stock over a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @inventory — the name a recipe is kept under: a dish, or a choice on it */
function key(item, mod) { return JSON.stringify([item, mod || '']); }

/* ---------- the hub's own look before it takes a fact ---------- */
const seen = new WeakMap();
/* @facts @hub @inventory — the ids of slips the hub holds, read once and then only what is new, with this send's earlier ones */
function slips(held) { let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, ids: new Set() }); const id = function (e) { return e.type === 'stock.got' ? e.payload.got : e.type === 'stock.count' ? e.payload.count : e.type === 'stock.waste' ? e.payload.waste : null; }; for (; b.n < held.master.length; b.n++) { const x = id(held.master[b.n]); if (x) b.ids.add(x); } return { has: function (x) { return b.ids.has(x) || held.staged.some(function (e) { return id(e) === x; }); } }; }
/* @facts @hub @inventory — a slip's id is new */
function fresh(k) { return function (p, who, staff, e, held) { return slips(held).has(p[k]) ? 'that is written down already' : null; }; }

/* ---------- sums: nothing here is a fact ---------- */
/* @inventory @catalog — what one of a dish uses with these choices, by the recipes in force then: Map thing → millionths, never less than none */
function uses(view, item, mods, at) {
  const out = new Map(), put = function (k) { const l = view.recipes.get(k); if (!l) return; let r = l[0]; if (at != null) for (let i = 1; i < l.length && l[i].at <= at; i++) r = l[i]; else r = l[l.length - 1]; r.uses.forEach(function (u) { out.set(u.thing, (out.get(u.thing) || 0) + u.micro); }); };
  put(key(item)); (mods || []).forEach(function (m) { put(key(item, m)); }); out.forEach(function (n, k) { if (n <= 0) out.delete(k); }); return out;
}
const kept = new WeakMap();
/* @inventory @order — what a check used and when: every line the kitchen got. Worked out once for a check as it stands and the recipes as they are */
function used(view, c) {
  const k = kept.get(c); if (k && k.n === view.edition && k.r === view.recipes) return k.l; const l = [];
  c.lines.forEach(function (x) { if (!x.sentAt) return; uses(view, x.item, x.mods.map(function (m) { return m.name; }), x.sentAt).forEach(function (n, thing) { l.push({ thing: thing, at: x.sentAt, micro: n * x.qty }); }); }); kept.set(c, { n: view.edition, r: view.recipes, l: l }); return l;
}
/* @inventory @report @money — every thing's story, move by move. Map thing → {on: what there should be (null: not known), counted, cost: {cents, micro} or null, and for the time asked:
   got, gotCents, used, usedCents, waste, wasteCents, off (found at counts less what there should have been: below none is missing), offCents}. Cents here are not rounded: round a sum once.
   o1.cut: a cut (facts/modules/past.js) to begin from, for the sales before it are put away; o1.end: nothing from then on */
function story(view, checks, from, to, o1) {
  const cut = o1 && o1.cut || null, end = o1 && o1.end || Infinity, moves = new Map(), price = new Map(), add = function (thing, m) { if (m.k === 'got' && m.cents) { const p = price.get(thing); if (!p || m.at < p.at) price.set(thing, m); } if (m.at >= end || (cut && m.at < cut.at)) return; if (!moves.has(thing)) moves.set(thing, []); moves.get(thing).push(m); };
  view.slips.forEach(function (s) { s.lines.forEach(function (l) { add(l.thing, { at: l.at || s.at, k: s.what, micro: l.micro, cents: l.cents }); }); }); checks.forEach(function (c) { used(view, c).forEach(function (u) { add(u.thing, { at: u.at, k: 'use', micro: u.micro }); }); });
  const rank = { got: 0, use: 1, waste: 2, count: 3 }, out = new Map(); view.things.concat(cut ? Array.from(cut.shelf.keys(), function (k) { return { thing: k }; }) : []).forEach(function (t) { if (!moves.has(t.thing)) moves.set(t.thing, []); });
  moves.forEach(function (l, thing) {
    const o = { on: null, counted: 0, cost: null, got: 0, gotCents: 0, used: 0, usedCents: 0, waste: 0, wasteCents: 0, off: 0, offCents: 0 }; l.sort(function (a, b) { return a.at - b.at || rank[a.k] - rank[b.k]; });
    const first = price.get(thing); if (first) o.cost = { cents: first.cents, micro: first.micro }; const b = cut && cut.shelf.get(thing); if (b) { o.on = b.on; o.counted = b.counted; if (b.cost) o.cost = b.cost; }
    l.forEach(function (m) {
      const now = m.at >= (from == null ? -Infinity : from) && m.at < (to == null ? Infinity : to); if (m.k === 'got' && m.cents) o.cost = { cents: m.cents, micro: m.micro }; const worth = function (n) { return o.cost ? n * o.cost.cents / o.cost.micro : 0; };
      if (m.k === 'count') { if (now && o.counted) { o.off += m.micro - o.on; o.offCents += worth(m.micro - o.on); } o.on = m.micro; o.counted = m.at; return; }
      if (m.k === 'got') { o.on = (o.on || 0) + m.micro; if (now) { o.got += m.micro; o.gotCents += m.cents; } return; } if (o.on !== null) o.on -= m.micro; if (now) { const k = m.k === 'use' ? 'used' : 'waste'; o[k] += m.micro; o[k + 'Cents'] += worth(m.micro); }
    }); out.set(thing, o);
  }); return out;
}
/* @inventory @supplies — what to order: everything at or under its low mark, up to par, in whole packs when it is bought in packs. need 0: nobody said up to how much. [{thing, on, need, packs}] */
function order(view, st) { return view.things.filter(function (t) { const s = st.get(t.thing); return t.low !== null && s.on !== null && s.on <= t.low; }).map(function (t) { const s = st.get(t.thing), need = Math.max(0, (t.par === null ? t.low : t.par) - Math.max(0, s.on)); return { thing: t, on: s.on, need: need, packs: t.pack ? Math.max(1, Math.ceil(need / t.pack.micro)) : null }; }); }
/* @inventory @catalog @money — what one of a dish costs to make, in whole cents; unknown: the things in it nobody has a price for yet; none: there is no recipe */
function dish(view, st, item, mods) { const u = uses(view, item, mods); let cents = 0; const unknown = []; u.forEach(function (n, thing) { const s = st.get(thing); if (s && s.cost) cents += n * s.cost.cents / s.cost.micro; else unknown.push(thing); }); return { cents: Math.round(cents), unknown: unknown, none: !u.size }; }
/* @inventory @catalog — how many of a dish what is on the shelf should be enough for, or null when it is not known */
function enough(view, st, item) { const u = uses(view, item), l = []; u.forEach(function (n, thing) { const s = st.get(thing), t = view.byId.get(thing); if (s && s.on !== null && t && !t.gone) l.push(Math.max(0, Math.floor(s.on / n))); }); return l.length ? Math.min.apply(null, l) : null; }

const boss = { authority: 'needs:stock', pin: true }, by = { authority: 'self', self: 'by', late: true };   /* late: counted with no connection, and marked as left meanwhile: it was counted all the same */
const STOCK = defineModule({
  name: 'stock', version: 1, layer: 'operations', requires: ['staff'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'the kitchen\'s stock: things, recipes, deliveries, counts and waste' },
  facts: {
    'stock.set': Object.assign({ validate: vSet, doc: 'A thing on the shelf added or changed. payload {thing, set: {name?, unit?, pack?, low?, par?, vendor?, place?, gone?}}.' }, boss),
    'stock.recipe': Object.assign({ validate: vRecipe, doc: 'What a dish, or a choice on it, uses. payload {item, mod?, uses: [{thing, micro}]}.' }, boss),
    'stock.undo': Object.assign({ validate: function (p) { return isId(p.what) ? only(p, ['what']) : 'what names the slip'; }, rule: function (p, who, staff, e, held) { return slips(held).has(p.what) ? null : 'there is no such slip'; }, doc: 'A delivery, count or waste taken back. payload {what}.' }, boss),
    'stock.got': Object.assign({ validate: vGot, rule: fresh('got'), doc: 'A delivery. payload {got, by, vendor?, bill?, at?, lines: [{thing, micro, cents}]}.' }, by),
    'stock.count': Object.assign({ validate: vCount, rule: fresh('count'), doc: 'A count. payload {count, by, lines: [{thing, micro, at?}]}.' }, by),
    'stock.waste': Object.assign({ validate: vWaste, rule: fresh('waste'), doc: 'Thrown away. payload {waste, by, lines: [{thing, micro}], why, dish?}.' }, by)
  },
  views: { stock: fold }
});

module.exports = { STOCK: STOCK, fold: fold, AGG: AGG, key: key, uses: uses, used: used, story: story, order: order, dish: dish, enough: enough };

});
__def("modules/cards.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js","./checks":"modules/checks.js","./menu":"modules/menu.js","./settings":"modules/settings.js"}, function (module, exports, require) {
'use strict';
/* @facts @module @card @money — CARD READERS: a screen asks for a card, and the hub, which alone talks to the reader, writes down every step of what came of it. A screen can be closed, a phone
   can lose its connection and the hub can be started again in the middle: what was asked, what was sent and what the card company said are facts, so nobody has to guess whether a card was charged.

     card.ask      a screen asks: this check, this reader, this much, this tip. Never sent when it is old: a phone that comes back an hour later must not make a reader ask for a card. The hub looks up what became of it
     card.stop     never mind, if no card was charged yet
     card.back     a manager gives money back to a card
     card.settle   nobody, not even the card company, could say how one ended: a manager looked it up and says so
     card.now      the hub's word on one of them: sent, unknown, paid or no. Only the hub writes it
     card.link     somebody working gives a guest a link to one check, to pay it on their own phone. Whoever has the link sees that check and nothing else.
                   With `here` it is the register's own: somebody working types the card in there (packs/restaurant/typed.js), and it is good for an hour
     card.unlink   the link does not work any more
     card.web      a card typed in on a guest's own phone, for a link or with an order (facts/pay.js). Only the hub writes it, and what it got from the card company's field is in no fact
     card.close    a manager: take these cards that are only held, with the tips as they stand now
     card.took     the hub's word on taking one that was held. Only the hub writes it
     card.readers  which readers there are. Only the hub writes it

   An ask with hold only holds the money of the check: "paid" then means that the card is good for it. The guest writes a tip on the slip, somebody types it in, and the hub takes both together, once,
   at closing. Until then nothing was charged, and nothing need be given back.

   No card number is ever here: the last four digits, the brand, and the card company's own number for the payment. The money itself goes on the check as a check.pay the hub writes. */
const { defineModule } = require('./define');
const incfold = require('../core/incfold');
const { hasPay } = require('./checks'), { isId } = require('./menu');
const { partyPart } = require('./settings');
const AGG = 'cards', FRESH = 90000, HELD = 300000, MOST = 1e7, STATES = ['sent', 'unknown', 'paid', 'no'];
/* @facts @validate — the small checks every fact here needs */
const isCents = function (v) { return Number.isSafeInteger(v) && v >= 0 && v <= MOST; }, text = function (v, max, empty) { return typeof v === 'string' && v.length <= max && (empty || v.trim().length > 0); };
/* @facts @validate — refuses a field nobody defined, so nothing slips in unread */
function only(p, names) { const x = Object.keys(p).find(function (k) { return names.indexOf(k) < 0; }); return x ? 'nobody knows what ' + x + ' is' : null; }
/* @facts @validate — a fact with its shape checked, whatever was sent */
const on = function (fn) { return function (p) { return !p || typeof p !== 'object' || Array.isArray(p) ? 'the payload is an object' : fn(p); }; };
/* @facts @validate @card — a card asked for */
function vAsk(p) { return !isId(p.ask) ? 'ask names this one' : !isId(p.check) || !isId(p.pay) ? 'check and pay say what it pays' : !text(p.reader, 40) ? 'reader says which one' : !isCents(p.cents) || !isCents(p.tip) || !p.cents ? 'cents and tip are whole cents' : p.cents + p.tip > MOST ? 'that is too much for one card' : p.seat != null && !(Number.isInteger(p.seat) && p.seat >= 1 && p.seat <= 100) ? 'seat is a number from 1' : p.practice != null && p.practice !== true ? 'practice is true, or left out' : p.hold != null && (p.hold !== true || p.tip) ? 'a card that is held has no tip yet' : p.party !== undefined && !partyPart(p.party) ? 'party is the gratuity the guest was shown' : only(p, ['ask', 'by', 'check', 'pay', 'reader', 'cents', 'tip', 'seat', 'practice', 'hold', 'party']); }
/* @facts @validate @card @refund — money given back to a card */
function vBack(p) { return !isId(p.ask) ? 'ask names this one' : !isId(p.check) || !isId(p.pay) ? 'check and pay say which payment' : !isCents(p.cents) || !isCents(p.tip) || p.cents + p.tip < 1 ? 'cents and tip are whole cents, and not both nothing' : p.forgive != null && !(isCents(p.forgive) && p.forgive <= p.cents) ? 'forgive is whole cents, no more than is given back' : !text(p.reason, 200) ? 'say why' : only(p, ['ask', 'check', 'pay', 'cents', 'tip', 'reason', 'forgive']); }
/* @facts @validate @card — the hub's word. An unknown one keeps what is known: the number it was sent under */
function vNow(p) { return !isId(p.ask) ? 'ask names this one' : STATES.indexOf(p.state) < 0 ? 'state is one of ' + STATES.join(', ') : p.cents != null && !isCents(p.cents) ? 'cents is what the card gave' : ['why', 'brand', 'last4', 'ref', 'order'].some(function (k) { return p[k] != null && !text(p[k], k === 'why' ? 200 : 40, true); }) ? 'words are short' : p.last4 && !/^\d{4}$/.test(p.last4) ? 'last4 is four digits, never more of a card' : ['practice', 'declined', 'lost'].some(function (k) { return p[k] != null && p[k] !== true; }) ? 'practice, declined and lost are true, or left out' : only(p, ['ask', 'state', 'why', 'cents', 'brand', 'last4', 'ref', 'order', 'practice', 'declined', 'lost']); }
/* @facts @validate @card — the hub's word on taking a card that was held */
function vTook(p) { return !isId(p.ask) ? 'ask names this one' : STATES.indexOf(p.state) < 0 ? 'state is one of ' + STATES.join(', ') : (p.cents != null && !isCents(p.cents)) || (p.over != null && !isCents(p.over)) ? 'cents is what was taken' : p.why != null && !text(p.why, 200, true) ? 'words are short' : only(p, ['ask', 'state', 'cents', 'why', 'over']); }
/* @facts @validate @card @settings — the readers */
function vReaders(p) { return !Array.isArray(p.list) || p.list.length > 60 || !p.list.every(function (r) { return r && typeof r === 'object' && text(r.reader, 40) && text(r.name, 60) && (r.practice == null || r.practice === true) && !only(r, ['reader', 'name', 'practice']); }) ? 'list says which readers there are' : p.online != null && ['', 'practice', 'live'].indexOf(p.online) < 0 ? 'online says whether cards are taken online' : only(p, ['list', 'online']); }
/* @facts @validate @card — a link is long enough that nobody guesses one */
const isLink = function (v) { return typeof v === 'string' && /^[\w-]{20,60}$/.test(v); };
/* @facts @validate @card — a card from a guest's own phone: for a link, or for an order */
function vWeb(p) { return !isLink(p.ask) ? 'ask names this one' : !isId(p.check) || !isId(p.pay) || !isId(p.by) ? 'check, pay and by say what it pays' : !isCents(p.cents) || !isCents(p.tip) || !p.cents || p.cents + p.tip > MOST ? 'cents and tip are whole cents' : (p.link == null) === (p.web == null) || !isLink(p.link || p.web) ? 'it is for a link or for an order' : ['hold', 'practice'].some(function (k) { return p[k] != null && p[k] !== true; }) ? 'hold and practice are true, or left out' : p.party !== undefined && !partyPart(p.party) ? 'party is the gratuity the guest was shown' : only(p, ['ask', 'by', 'check', 'pay', 'cents', 'tip', 'link', 'web', 'hold', 'practice', 'party']); }

/* @facts @fold @card — one fact onto the whole: asks (Map ask → what is known), readers. The first ask under an id stands; paid and no are final, also when
   the hub's clock was wrong for a while and an ending comes before its ask (early) */
function step(s, e) {
  const p = e.payload; if (e.type === 'card.readers') { s.readers = p.list; s.online = p.online || ''; s.n++; return; }
  if (e.type === 'card.link') { if (!s.links.has(p.link)) s.links.set(p.link, { link: p.link, check: p.check, by: p.by, at: e.at, off: false, here: p.here === true }); s.n++; return; } if (e.type === 'card.unlink') { const l = s.links.get(p.link); if (l) l.off = true; s.n++; return; }
  if (e.type === 'card.close') { s.asks.forEach(function (x) { if (onHold(x) && x.took !== 'sent' && x.took !== 'unknown' && e.payload.asks.indexOf(x.ask) >= 0) x.close = true; }); s.n++; return; } const a = s.asks.get(p.ask);
  if (e.type === 'card.ask' || e.type === 'card.back' || e.type === 'card.web') { if (!a) s.asks.set(p.ask, { ask: p.ask, kind: e.type === 'card.back' ? 'back' : 'pay', link: p.link || '', web: p.web || '', check: p.check, pay: p.pay, reader: p.reader || null, cents: p.cents, tip: p.tip, seat: p.seat || null, party: p.party, reason: p.reason || '', forgive: p.forgive || 0, by: String(e.actor), at: e.at, hubAt: e.hubAt || 0, state: 'asked', stop: false, settle: null, why: '', got: null, practice: !!p.practice, hold: !!p.hold, took: '', tookAt: 0, tookCents: null, tookWhy: '', over: 0, word: null, close: false, brand: '', last4: '', ref: '', order: '', sentAt: 0, endAt: 0, declined: false, lost: false }); if (!a && s.early.has(p.ask)) step(s, s.early.get(p.ask)); if (!a && s.early.has('took ' + p.ask)) step(s, s.early.get('took ' + p.ask)); }
  else if (!a) { if (e.type === 'card.took') s.early.set('took ' + p.ask, e); if (e.type === 'card.now' && (p.state === 'paid' || p.state === 'no')) s.early.set(p.ask, e); return; }
  else if (e.type === 'card.took') { if (a.took !== 'paid') { a.took = p.state; a.tookAt = e.at; a.tookCents = p.cents == null ? null : p.cents; a.tookWhy = p.why || ''; a.over = p.over || 0; a.close = false; if (p.state !== 'unknown') a.word = null; } }
  else if (e.type === 'card.stop') a.stop = true;
  else if (e.type === 'card.settle') a[onHold(a) && a.took ? 'word' : 'settle'] = { charged: p.charged, cents: p.cents == null ? null : p.cents, note: p.note, by: String(e.actor) };
  else if (e.type === 'card.now' && a.state !== 'paid' && a.state !== 'no') { a.state = p.state; ['why', 'brand', 'last4', 'ref', 'order'].forEach(function (k) { if (p[k] != null) a[k] = p[k]; }); if (p.cents != null) a.got = p.cents; if (p.practice) a.practice = true; if (p.declined) a.declined = true; if (p.lost) a.lost = true; if (p.state === 'sent') a.sentAt = e.at; if (p.state === 'paid' || p.state === 'no') a.endAt = e.at; }
  s.n++;
}
const INC = { init: function () { return { asks: new Map(), readers: [], online: '', links: new Map(), early: new Map(), n: 0 }; }, step: step, view: function (s) { const all = Array.from(s.asks.values()); return { asks: all, byId: s.asks, readers: s.readers, online: s.online, links: s.links, open: all.filter(open), held: all.filter(onHold), n: s.n }; } };
/* @facts @card — whether nobody knows yet how it ended */
function open(a) { return a.state !== 'paid' && a.state !== 'no'; }
/* @facts @card — whether a card is good for its check and its money was not taken yet */
function onHold(a) { return a.kind === 'pay' && a.hold && a.state === 'paid' && a.took !== 'paid'; }
/* @facts @fold @card — every ask from the facts, whatever order they came in */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

/* ---------- what the hub looks at before it takes one ---------- */
const seen = new WeakMap();
/* @facts @hub @card — the hub's own list of what was asked, with this send's earlier facts on top. The list of all facts is read once, then only what is new */
function book(held) {
  let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, s: INC.init() }); for (; b.n < held.master.length; b.n++) if (held.master[b.n].aggregate === AGG) step(b.s, held.master[b.n]);
  const mine = held.staged.filter(function (e) { return e.aggregate === AGG; }); if (!mine.length) return b.s; const s = { asks: new Map(Array.from(b.s.asks, function (kv) { return open(kv[1]) || onHold(kv[1]) || mine.some(function (e) { return e.payload.ask === kv[0]; }) ? [kv[0], Object.assign({}, kv[1])] : kv; })), readers: b.s.readers, online: b.s.online, links: new Map(Array.from(b.s.links, function (kv) { return [kv[0], Object.assign({}, kv[1])]; })), early: new Map(b.s.early), n: 0 }; mine.forEach(function (e) { step(s, e); }); return s;
}
/* @facts @hub @card @money — why this ask cannot be: taken already, a reader that is not there or busy, or a card on this check nobody knows the end of */
function askRule(p, who, staff, e, held) {
  const s = book(held), all = Array.from(s.asks.values()).filter(open); if (s.asks.has(p.ask)) return 'that was asked already'; if (Array.from(s.asks.values()).some(function (a) { return a.kind === 'pay' && a.pay === p.pay && a.state !== 'no'; })) return 'that payment was asked for already';
  if (hasPay(held, p.check, p.pay)) return 'that payment is written down already'; if (e.at - Date.now() > FRESH) return 'the clock of this screen is ahead of the hub\'s. Set it right, then ask again'; if (Date.now() - e.at > FRESH) return null;   /* too late to send: the hub looks up whether it was charged before (facts/cards/desk.js) */
  const r = s.readers.find(function (y) { return y.reader === p.reader; }); if (!r) return 'that card reader is not connected to the hub'; if (!!r.practice !== !!p.practice) return 'that card reader was changed. Load this page again, then ask again';
  if (all.some(function (a) { return a.check === p.check && a.state === 'unknown'; })) return 'nobody knows yet whether the last card on this check was charged. Do not charge another one before that is settled';
  return all.some(function (a) { return a.kind === 'pay' && a.reader === p.reader && a.state !== 'unknown' && Date.now() - (a.sentAt || a.hubAt || a.at) < HELD; }) ? 'that card reader is busy with another check' : null;
}
/* @facts @hub @card — whether a card is being charged for a check at this moment, by the hub's own list (facts/modules/checks.js asks before dishes leave a check) */
function charging(held, check) { return Array.from(book(held).asks.values()).some(function (a) { return a.kind === 'pay' && a.check === check && open(a); }); }
/* @facts @hub @card @refund — how much of a check is on its way back to cards at this moment, or nobody knows yet whether it went */
function goingBack(held, check) { return Array.from(book(held).asks.values()).reduce(function (n, a) { return a.kind === 'back' && a.check === check && open(a) ? n + a.cents : n; }, 0); }
/* @facts @card — a card that was held and is on its way to being taken: nobody knows yet what came of it */
function taking(a) { return onHold(a) && (a.took === 'sent' || a.took === 'unknown'); }
/* @facts @hub @card @refund — why money cannot go back to a card now. How much is left of the payment is checked where the checks are: the hub's card desk (facts/cards/desk.js) */
function backRule(p, who, staff, e, held) { const s = book(held), l = Array.from(s.asks.values()), paid = l.find(function (a) { return a.kind === 'pay' && a.pay === p.pay && a.check === p.check && a.state === 'paid'; }); return s.asks.has(p.ask) ? 'that was asked already' : e.at - Date.now() > FRESH ? 'the clock of this screen is ahead of the hub\'s. Set it right, then ask again' : Date.now() - e.at > FRESH ? null : !paid ? 'that payment did not come in on this reader' : taking(paid) ? 'that card is being taken at this moment. Try again in a minute' : l.some(function (a) { return a.kind === 'back' && a.pay === p.pay && open(a); }) ? 'something is being given back on that payment already. Wait for its end' : require('./checks').onCard(held, p.check, p.cents, p.forgive); }

const own = { authority: 'self', self: 'by' }, hub = { authority: 'hub-only' };
const CARDS = defineModule({
  name: 'cards', version: 1, layer: 'operations', requires: ['staff', 'checks'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'cards asked for at a reader, and what the hub knows came of each' },
  facts: {
    'card.ask': Object.assign({ validate: on(vAsk), rule: askRule, doc: 'A card asked for. payload {ask, by, check, pay, reader, cents, tip, seat?, practice?, hold?, party?}. hold: only hold the money, the tip comes later.' }, own),
    'card.stop': Object.assign({ validate: on(function (p) { return isId(p.ask) ? only(p, ['ask', 'by']) : 'ask names this one'; }), doc: 'Never mind, if no card was charged yet. payload {ask, by}.' }, own),
    'card.back': { authority: 'needs:void', pin: true, validate: on(vBack), rule: backRule, doc: 'Money given back to a card. payload {ask, check, pay, cents, tip, reason, forgive?}.' },
    'card.settle': { authority: 'needs:adjust', pin: true, validate: on(function (p) { return !isId(p.ask) ? 'ask names this one' : typeof p.charged !== 'boolean' ? 'charged is yes or no' : !text(p.note, 200) ? 'say where you looked' : p.cents != null && !(p.charged && isCents(p.cents) && p.cents) ? 'cents is what the card gave' : only(p, ['ask', 'charged', 'cents', 'note']); }), rule: function (p, who, staff, e, held) { const a = book(held).asks.get(p.ask); return !a ? 'there is no such card' : a.took === 'unknown' ? (p.cents > a.tookCents ? 'the card was asked for $' + (a.tookCents / 100).toFixed(2) + ', so it gave no more than that' : null) : a.took === 'no' && onHold(a) && p.charged ? (p.cents > a.cents + a.tip ? 'the card was asked for $' + ((a.cents + a.tip) / 100).toFixed(2) + ', so it gave no more than that' : null) : a.state !== 'unknown' ? 'how that one ended is known' : p.cents > a.cents + a.tip ? 'the card was asked for $' + ((a.cents + a.tip) / 100).toFixed(2) + ', so it gave no more than that' : p.charged && a.kind === 'back' && !hasPay(held, a.check, a.pay) ? 'that payment is not on the check, so nothing can have gone back from it' : null; }, doc: 'A manager looked up how one ended, or took a held card that the hub could not take in the card account. payload {ask, charged, cents?, note}.' },
    'card.close': { authority: 'needs:adjust', pin: true, validate: on(function (p) { return !isId(p.close) ? 'close names this closing' : !Array.isArray(p.asks) || !p.asks.length || p.asks.length > 1000 || !p.asks.every(isId) ? 'asks names the cards, up to 1000' : only(p, ['close', 'asks']); }), rule: function (p, who, staff, e) { return e.at - Date.now() > FRESH ? 'the clock of this screen is ahead of the hub\'s. Set it right, then take them' : Date.now() - e.at > FRESH ? 'this closing came too late. Look at the slips and take the cards again' : null; }, doc: 'Take these held cards, with their tips as they stand. payload {close, asks}.' },
    'card.link': Object.assign({ validate: on(function (p) { return !isLink(p.link) ? 'link is 20 to 60 letters and digits' : !isId(p.check) ? 'check says which one' : p.here !== undefined && p.here !== true ? 'here is true, or left out' : only(p, ['link', 'by', 'check', 'here']); }), rule: function (p, who, staff, e, held) { return book(held).links.has(p.link) ? 'that link is there already' : null; }, doc: 'A link for a guest to pay one check, or (here) the register\'s own number for a card that is typed in there. payload {link, by, check, here?}.' }, own),
    'card.unlink': Object.assign({ validate: on(function (p) { return !isLink(p.link) ? 'link names it' : only(p, ['link', 'by']); }), doc: 'That link does not work any more. payload {link, by}.' }, own),
    'card.web': Object.assign({ validate: on(vWeb), doc: 'A card from a guest\'s own phone. payload {ask, by, check, pay, cents, tip, link or web, hold?, practice?}.' }, hub),
    'card.took': Object.assign({ validate: on(vTook), doc: 'The hub\'s word on taking a card that was held. payload {ask, state, cents?, why?, over?}. over: more was taken than is on the check, so this much is still to go back.' }, hub),
    'card.now': Object.assign({ validate: on(vNow), doc: 'The hub\'s word on one. payload {ask, state, why?, cents?, brand?, last4?, ref?, order?, practice?, declined?, lost?}. declined: the card company itself said no. lost: it had not heard of it, so the hub looks again later.' }, hub),
    'card.readers': Object.assign({ validate: on(vReaders), doc: 'The readers there are. payload {list: [{reader, name, practice?}], online?}. online: cards are taken on guests\' phones, live or for practice.' }, hub)
  }
});
/* @facts @card @order — the held card of an online order that did not give its money when it was asked for, or nobody knows: then nothing may be sent for it. null when there is none */
function owing(held, web) { return Array.from(book(held).asks.values()).find(function (a) { return a.web === web && onHold(a) && (a.took === 'no' || a.took === 'unknown'); }) || null; }
module.exports = { owing: owing, CARDS: CARDS, fold: fold, AGG: AGG, INC: INC, open: open, onHold: onHold, charging: charging, goingBack: goingBack, FRESH: FRESH };

});
__def("modules/floor.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js"}, function (module, exports, require) {
'use strict';
/* @facts @module @floor — THE FLOOR: where the tables stand, and who is coming or waiting for one (facts/modules/floor.js). Which table is taken is never written here: a table is taken while a check
   that names it is open, so the map can never disagree with the money.

     table.set   a table as it stands: its name, how many it seats, its shape and its place on the map (a grid of 24 by 14). Gone: not used any more
     guest.set   a party that is waiting or has booked: their name, how many, for when, and what became of them. Anybody working may write one, in their own name */
const { defineModule } = require('./define'), incfold = require('../core/incfold');
const AGG = 'floor', WIDE = 24, HIGH = 14, SHAPES = ['square', 'round', 'long', 'tall', 'bar'], STATES = ['waiting', 'booked', 'seated', 'left'];
/* @facts @validate — the small checks every fact here needs */
const isId = function (v) { return typeof v === 'string' && /^[\w-]{1,64}$/.test(v); }, text = function (v, max, empty) { return typeof v === 'string' && v.length <= max && (empty || v.trim().length > 0); }, whole = function (v, a, b) { return Number.isInteger(v) && v >= a && v <= b; };
/* what a table and a party are made of: null when a part is fine, or what is wrong with it. This may only widen after a release (a fact is kept for good) */
const TABLE = { name: function (v) { return text(v, 20) ? null : 'the name is up to 20 characters'; }, seats: function (v) { return whole(v, 1, 60) ? null : 'a table seats 1 to 60'; }, shape: function (v) { return SHAPES.indexOf(v) >= 0 ? null : 'the shape is one of ' + SHAPES.join(', '); }, x: function (v) { return whole(v, 0, WIDE - 1) ? null : 'x is a place on the map'; }, y: function (v) { return whole(v, 0, HIGH - 1) ? null : 'y is a place on the map'; }, room: function (v) { return text(v, 30, true) ? null : 'the room is a short name'; }, gone: function (v) { return typeof v === 'boolean' ? null : 'gone is yes or no'; } };
const GUEST = { name: function (v) { return text(v, 60) ? null : 'the name is up to 60 characters'; }, guests: function (v) { return whole(v, 1, 500) ? null : 'how many is a number from 1'; }, at: function (v) { return Number.isSafeInteger(v) && v > 0 ? null : 'at is when they come'; }, phone: function (v) { return text(v, 30, true) ? null : 'the phone is short'; }, note: function (v) { return text(v, 120, true) ? null : 'the note is short'; }, state: function (v) { return STATES.indexOf(v) >= 0 ? null : 'state is one of ' + STATES.join(', '); }, table: function (v) { return text(v, 20, true) ? null : 'the table is its name'; } };
/* @facts @validate — {id name, set}, every field known and right, and nothing else */
function vSet(name, parts, more) { return function (p) { if (!p || typeof p !== 'object' || Array.isArray(p)) return 'the payload is an object'; if (!isId(p[name])) return name + ' names it'; const s = p.set; if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed'; for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(parts, k)) return 'nobody knows what ' + k + ' is'; const no = parts[k](s[k]); if (no) return no; } const x = Object.keys(p).find(function (k) { return [name, 'set'].concat(more).indexOf(k) < 0; }); return x ? 'nobody knows what ' + x + ' is' : null; }; }
const INC = {
  init: function () { return { tables: new Map(), guests: new Map(), n: 0 }; },
  /* @facts @fold @floor — one fact onto the floor: the latest word on each part stands */
  step: function (s, e) { const p = e.payload, on = e.type === 'table.set' ? s.tables : s.guests, id = e.type === 'table.set' ? p.table : p.guest; let o = on.get(id); if (!o) on.set(id, o = e.type === 'table.set' ? { table: id, name: '', seats: 4, shape: 'square', x: 0, y: 0, room: '', gone: false } : { guest: id, name: '', guests: 2, at: e.at, since: e.at, phone: '', note: '', state: 'waiting', table: '', by: p.by }); on.set(id, Object.assign({}, o, p.set)); s.n++; },
  /* tables in the order people name them, by room; parties by when they come */
  view: function (s) { const tables = Array.from(s.tables.values()).filter(function (t) { return !t.gone && t.name; }).sort(function (a, b) { return a.room.localeCompare(b.room) || a.name.localeCompare(b.name, 'en', { numeric: true }); }), guests = Array.from(s.guests.values()).filter(function (g) { return g.name; }).sort(function (a, b) { return a.at - b.at || a.since - b.since; }); return { tables: tables, byId: s.tables, guests: guests, waiting: guests.filter(function (g) { return g.state === 'waiting'; }), booked: guests.filter(function (g) { return g.state === 'booked'; }), rooms: Array.from(new Set(tables.map(function (t) { return t.room; }))), n: s.n }; }
};
/* @facts @fold @floor — the floor from its facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @facts @floor @order — what stands on each table now: Map table id → its open checks, the longest first. A name is the same however it is typed; one that is no table's is left to the list */
function taken(view, checks) { const by = new Map(view.tables.map(function (t) { return [t.name.trim().toLowerCase(), t.table]; })), out = new Map(); checks.open.forEach(function (c) { const t = c.kind === 'dinein' && by.get(c.table.trim().toLowerCase()); if (!t) return; if (!out.has(t)) out.set(t, []); out.get(t).push(c); }); out.forEach(function (l) { l.sort(function (a, b) { return a.openedAt - b.openedAt; }); }); return out; }
const seen = new WeakMap();
/* @facts @hub @floor — one party sits at one table: two people who seat them at the same moment are told, the second one */
function seatRule(p, who, staff, e, held) { if (p.set.state !== 'seated') return null; let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, at: new Map() }); const put = function (m, x) { if (x.type === 'guest.set' && x.payload.set.state) m.set(x.payload.guest, x.payload.set); }; for (; b.n < held.master.length; b.n++) put(b.at, held.master[b.n]); const top = new Map(); held.staged.forEach(function (x) { put(top, x); }); const g = top.get(p.guest) || b.at.get(p.guest); return g && g.state === 'seated' && g.table !== p.set.table ? 'that party sits at table ' + (g.table || '?') + ' already. Look at both checks' : null; }
const FLOOR = defineModule({
  name: 'floor', version: 1, layer: 'operations', requires: ['staff'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'where the tables stand, and who waits for one' },
  facts: {
    'table.set': { authority: 'needs:settings', pin: true, validate: vSet('table', TABLE, []), doc: 'A table as it stands. payload {table, set: {name?, seats?, shape?, x?, y?, room?, gone?}}.' },
    'guest.set': { authority: 'self', self: 'by', late: true, validate: vSet('guest', GUEST, ['by']), rule: seatRule, doc: 'A party that waits or has booked. payload {guest, by, set: {name?, guests?, at?, phone?, note?, state?, table?}}.' }
  }
});
module.exports = { FLOOR: FLOOR, fold: fold, AGG: AGG, taken: taken, WIDE: WIDE, HIGH: HIGH, SHAPES: SHAPES };

});
__def("modules/till.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js","../core/hlc":"core/hlc.js"}, function (module, exports, require) {
'use strict';
/* @facts @module @money — THE CASH DRAWERS: what was put in at the start, what went in or out for another reason, and what was counted at the end (facts/modules/till.js). The cash guests paid is
   never written here: it is on the checks, by the register that took it, so what should be in a drawer is worked out and cannot be typed wrong.

     till.open    a drawer begins: which register it stands at, and the money put in it
     till.move    money in or out that no guest paid: change from the bank, a supplier paid in cash
     till.close   it was counted. Whoever counts is not shown what it should be before they have written what it is

   What belongs to a drawer goes by the order things were written in (hlc), which only ever goes forward, and never by the clock on the wall: turning a clock back hides nothing. */
const { defineModule } = require('./define'), incfold = require('../core/incfold'), hlc = require('../core/hlc');
const AGG = 'till';
/* @facts @validate — the small checks every fact here needs */
const isId = function (v) { return typeof v === 'string' && /^[\w-]{1,64}$/.test(v); }, isCents = function (v) { return Number.isSafeInteger(v) && v >= 0 && v <= 1e9; }, text = function (v, max, empty) { return typeof v === 'string' && v.length <= max && (empty || v.trim().length > 0); };
/* @facts @validate — a payload with only these fields, each right */
function shape(checks) { return function (p) { if (!p || typeof p !== 'object' || Array.isArray(p)) return 'the payload is an object'; for (const k of Object.keys(checks)) { const no = checks[k](p[k]); if (no) return no; } const x = Object.keys(p).find(function (k) { return !checks[k]; }); return x ? 'nobody knows what ' + x + ' is' : null; }; }
/* @facts @validate — an id, and whole cents, as words when they are not */
const id = function (v) { return isId(v) ? null : 'an id names it'; }, cents = function (v) { return isCents(v) ? null : 'it is whole cents'; };
const INC = {
  init: function () { return { tills: new Map(), n: 0 }; },
  /* @facts @fold @money — one fact onto its drawer. The first opening and the first count stand */
  step: function (s, e) { const p = e.payload, t = s.tills.get(p.till); if (e.type === 'till.open') { if (!t) s.tills.set(p.till, { till: p.till, at: p.at, cents: p.cents, by: p.by, from: e.at, h: e.hlc, moves: [], to: 0, end: null, counted: null, closedBy: null, note: '' }); } else if (t && !t.end && e.type === 'till.move') { if (!t.moves.some(function (m) { return m.move === p.move; })) t.moves.push({ move: p.move, cents: p.cents, out: p.out, why: p.why, by: String(e.actor), at: e.at }); } else if (t && !t.end) { t.to = e.at; t.end = e.hlc; t.counted = p.counted; t.closedBy = p.by; t.note = p.note || ''; } s.n++; },
  view: function (s) { const l = Array.from(s.tills.values()); return { tills: l, byId: s.tills, open: l.filter(function (t) { return !t.end; }), n: s.n }; }
};
/* @facts @fold @money — the drawers from their facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @facts @money — whether something written then, at that register, belongs to a drawer */
function inside(t, x) { return x.on === t.at && hlc.compare(x.h, t.h) >= 0 && (!t.end || hlc.compare(x.h, t.end) < 0); }
/* @facts @money — every time cash went in or out of a drawer for a check: {kind, cents, on, h, at, by}. A tip written in later counts when and where it was written */
function cash(c) { const out = []; c.pays.forEach(function (p) { if (p.how !== 'cash') return; out.push({ kind: 'sales', cents: p.cents, on: p.on, h: p.h, at: p.at, by: p.by }); p.tips.forEach(function (x) { if (x.cents) out.push(Object.assign({ kind: 'tips' }, x)); }); c.refunds.forEach(function (r) { if (r.pay === p.pay) out.push({ kind: 'back', cents: -(r.cents + r.tip), on: r.on, h: r.h, at: r.at, by: r.by }); }); }); return out; }
/* @facts @money @report — what should be in a drawer: {start, sales, tips, back, moved, should, off}. off: what was counted less what should be there, null before it was counted. checks: the
   checks view */
function sums(t, checks) {
  const o = { start: t.cents, sales: 0, tips: 0, back: 0, moved: 0, should: 0, off: null }; checks.checks.forEach(function (c) { if (c.pays.length) cash(c).forEach(function (x) { if (inside(t, x)) o[x.kind] += x.kind === 'back' ? -x.cents : x.cents; }); });
  t.moves.forEach(function (m) { o.moved += m.out ? -m.cents : m.cents; }); o.should = o.start + o.sales + o.tips - o.back + o.moved; if (t.counted !== null) o.off = t.counted - o.should; return o;
}
/* @facts @money @report — the cash of a time that went in or out where no drawer was begun, by register: [{at, cents, by: [ids]}]. With the drawers it adds up to all the cash there was */
function loose(view, checks, from, to) {
  const by = new Map(), out = new Map(); view.tills.forEach(function (t) { by.set(t.at, (by.get(t.at) || []).concat(t)); });
  checks.checks.forEach(function (c) { if (c.pays.length) cash(c).forEach(function (x) { if (x.h.t < from || x.h.t >= to || (by.get(x.on) || []).some(function (t) { return inside(t, x); })) return; const o = out.get(x.on) || { at: x.on, cents: 0, by: [] }; o.cents += x.cents; if (o.by.indexOf(x.by) < 0) o.by.push(x.by); out.set(x.on, o); }); }); return Array.from(out.values()).filter(function (o) { return o.cents; });
}
const seen = new WeakMap();
/* @facts @hub @money — the drawers the hub knows, with this send's own facts on top. What was read once is not read again. A refused fact is sent again by its register, so a rule here must refuse
   it for good: an opening made while another drawer stood open stays refused after that one was counted */
function known(held) { const ours = function (e) { return e.aggregate === AGG; }; let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, l: [] }); for (; b.n < held.master.length; b.n++) if (ours(held.master[b.n])) b.l.push(held.master[b.n]); return fold(b.l.concat(held.staged.filter(ours))); }
const own = { authority: 'self', self: 'by', late: true };
const TILL = defineModule({
  name: 'till', version: 1, layer: 'operations', requires: ['staff', 'checks'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'cash drawers: what was put in, moved and counted' },
  facts: {
    'till.open': Object.assign({ validate: shape({ till: id, by: id, at: function (v) { return text(v, 80) ? null : 'at is the register it stands at'; }, cents: cents }), rule: function (p, who, staff, e, held) { const v = known(held); return v.byId.has(p.till) ? 'that drawer was begun already' : p.at !== e.station ? 'a drawer is begun at its own register' : v.tills.some(function (t) { return t.at === p.at && (!t.end || hlc.compare(t.end, e.hlc) > 0); }) ? 'this register had a drawer that was not counted yet. Count it first' : null; }, doc: 'A drawer begins. payload {till, by, at, cents}.' }, own),
    'till.move': { authority: 'needs:drawer', pin: true, validate: shape({ till: id, move: id, cents: function (v) { return isCents(v) && v ? null : 'how much is whole cents'; }, out: function (v) { return typeof v === 'boolean' ? null : 'out is yes or no'; }, why: function (v) { return text(v, 200) ? null : 'say why'; } }), rule: function (p, who, staff, e, held) { const t = known(held).byId.get(p.till); return !t ? 'there is no such drawer' : t.end && hlc.compare(e.hlc, t.end) > 0 ? 'that drawer was counted already' : null; }, doc: 'Money in or out that no guest paid. payload {till, move, cents, out, why}. Who: the person whose PIN it was.' },
    'till.close': Object.assign({ validate: shape({ till: id, by: id, counted: cents, note: function (v) { return v == null || text(v, 200, true) ? null : 'the note is short'; } }), rule: function (p, who, staff, e, held) { const t = known(held).byId.get(p.till); return !t ? 'there is no such drawer' : t.end ? 'that drawer was counted already' : t.at !== e.station && !staff.isOwner(who) && !staff.can(who, 'drawer') ? 'that drawer stands at another register: a manager counts it' : null; }, doc: 'A drawer was counted. payload {till, by, counted, note?}.' }, own)
  }
});
module.exports = { TILL: TILL, fold: fold, AGG: AGG, sums: sums, loose: loose };

});
__def("modules/tips.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js","./checks":"modules/checks.js"}, function (module, exports, require) {
'use strict';
/* @facts @module @money @payroll — SHARING TIPS: which part of the tips a restaurant puts together, who gets how much of it, and each day's split once somebody closed it (facts/modules/tips.js).
   The tips themselves are never written here: they are on the checks.

     tips.rule    how it is shared: `give`, the percent of their tips that those who take them put in, and `points`, what an hour in each job counts. All the tips together is 100; a cook who gets
                  half of what a server gets has 1 point and the server 2. `give: 0` means everybody keeps their own
     tips.day     a day that is closed: each person's own tips, what they gave, what they got. The latest one stands, so a day can be closed again when something changed. `grat`: the same for
                  the gratuities added to the bills of large parties. They are shared by the same rule and kept apart, because in the US the tax office counts them as wages and not as tips

   Managers and owners put nothing in and get nothing out: in the US the law keeps them out of the others' tips. A day whose sums do not come out even is refused. */
const { defineModule } = require('./define'), incfold = require('../core/incfold'), { allot } = require('./checks');
const AGG = 'tips', MOST = 1e8;
/* @facts @validate — the small checks every fact here needs */
const isId = function (v) { return typeof v === 'string' && /^[\w-]{1,64}$/.test(v) && !Object.prototype.hasOwnProperty.call(Object.prototype, v); }, isCents = function (v) { return Number.isSafeInteger(v) && Math.abs(v) <= MOST; }, plain = function (v) { return !!v && typeof v === 'object' && !Array.isArray(v); };
/* @facts @validate — how tips are shared */
function vRule(p) {
  if (!plain(p)) return 'the payload is an object'; if (!(Number.isInteger(p.give) && p.give >= 0 && p.give <= 100)) return 'give is a whole percent'; if (!Array.isArray(p.points) || p.points.length > 40) return 'points is a list of jobs';
  if (!p.points.every(function (x) { return plain(x) && typeof x.job === 'string' && x.job.trim() && x.job.length <= 40 && Number.isInteger(x.n) && x.n >= 1 && x.n <= 100 && Object.keys(x).length === 2; })) return 'each job has 1 to 100 points'; if (new Set(p.points.map(function (x) { return x.job; })).size !== p.points.length) return 'each job once';
  return p.give && !p.points.length ? 'say which jobs get a share' : Object.keys(p).some(function (k) { return k !== 'give' && k !== 'points'; }) ? 'a rule is give and points' : null;
}
/* @facts @validate @money — one list of a closed day: what is given is what is got, to the cent */
function vLines(l) {
  if (!Array.isArray(l) || l.length > 300) return 'lines is a list of people';
  if (!l.every(function (x) { return plain(x) && isId(x.emp) && isCents(x.own) && isCents(x.gave) && isCents(x.got) && x.gave >= 0 && x.got >= 0 && x.gave <= Math.max(0, x.own) && Object.keys(x).length === 4; })) return 'each line is a person with whole cents'; if (new Set(l.map(function (x) { return x.emp; })).size !== l.length) return 'each person once';
  const sum = function (k) { return l.reduce(function (n, x) { return n + x[k]; }, 0); }; return sum('gave') !== sum('got') ? 'what was given is not what was got' : null;
}
/* @facts @validate @money — a closed day: its tips, and the gratuities of its large parties beside them */
function vDay(p) { if (!plain(p)) return 'the payload is an object'; if (typeof p.day !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(p.day)) return 'day is like 2026-12-29'; return vLines(p.lines) || (p.grat !== undefined ? vLines(p.grat) : null) || (Object.keys(p).some(function (k) { return ['day', 'lines', 'grat'].indexOf(k) < 0; }) ? 'a day is its date and its lines' : null); }
const INC = {
  init: function () { return { rule: { give: 0, points: [] }, days: new Map(), n: 0 }; },
  /* @facts @fold @money — the latest rule, and the latest closing of each day */
  step: function (s, e) { const p = e.payload; s.n++; if (e.type === 'tips.rule') s.rule = { give: p.give, points: p.points }; else if (e.type === 'tips.day') s.days.set(p.day, { day: p.day, lines: p.lines, grat: p.grat || [], by: String(e.actor), at: e.at }); },
  view: function (s) { return { rule: s.rule, days: s.days, n: s.n }; }
};
/* @facts @fold @money — the rule and the closed days from the facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @facts @money @payroll — one day's split. people: [{emp, job, minutes, tips, boss}], tips in whole cents (less than nothing when more was given back). Gives [{emp, own, gave, got}] for everybody with
   tips or a share. Shared by points times minutes, to the cent. When nobody there gets a share, nobody gives */
function share(rule, people) {
  const n = new Map(rule.points.map(function (x) { return [x.job, x.n]; })), weight = people.map(function (p) { return p.boss ? 0 : (n.get(p.job || '') || 0) * Math.max(0, Math.floor(p.minutes || 0)); }), any = weight.some(function (w) { return w > 0; });
  const gave = people.map(function (p) { return p.boss || !any || p.tips <= 0 ? 0 : Math.round(p.tips * rule.give / 100); }), all = gave.reduce(function (t, x) { return t + x; }, 0), got = all ? allot(all, weight) : weight.map(function () { return 0; });
  return people.map(function (p, i) { return { emp: p.emp, own: p.tips, gave: gave[i], got: got[i] }; }).filter(function (x) { return x.own || x.gave || x.got; });
}
/* @facts @money @payroll — what a person has in the end */
function has(x) { return x.own - x.gave + x.got; }
/* @facts @hub @payroll — nobody who runs the place takes from the others' tips */
function dayRule(p, who, staff) { const all = p.lines.concat(p.grat || []), x = all.find(function (l) { const e = staff.byId.get(l.emp); return l.got && e && (e.role === 'owner' || e.role === 'manager'); }); return all.some(function (l) { return !staff.byId.has(l.emp); }) ? 'one of these people does not work here' : x ? 'managers and owners get nothing out of the others\' tips' : null; }

const boss = { authority: 'needs:payroll', pin: true };
const TIPS = defineModule({
  name: 'tips', version: 1, layer: 'operations', requires: ['staff', 'checks'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'how tips are shared, and each closed day' },
  facts: {
    'tips.rule': Object.assign({ validate: vRule, doc: 'How tips are shared from now on. payload {give, points: [{job, n}]}.' }, boss),
    'tips.day': Object.assign({ validate: vDay, rule: dayRule, doc: 'A day\'s tips as they were shared. payload {day, lines: [{emp, own, gave, got}], grat?: the same}.' }, boss)
  }
});
module.exports = { TIPS: TIPS, fold: fold, AGG: AGG, vRule: vRule, vDay: vDay, share: share, has: has };

});
__def("modules/ship.js", {"./menu":"modules/menu.js","./checks":"modules/checks.js"}, function (module, exports, require) {
'use strict';
/* @facts @order @tax @money @customer — ORDERS THAT ARE SENT (facts/modules/ship.js): where a store sends to, what that costs, and the sales tax of the place it goes to. The store says all of it itself: this program
   knows no tax rates and no carrier's prices. No facts of its own: they are online.js's. The public page works the sums out too, to show them (packs/store/address.js), but the hub's count */
const { text, isCents, only } = require('./menu'), C = require('./checks');
/* every place in the United States the mail goes to: its name, and the first three numbers of its ZIP codes. Without them somebody could pick a neighbor state that has no tax, and the parcel would still arrive by its
   ZIP code. ODD: the few that stand under the numbers of another state, and islands of the Pacific that are not Guam */
const STATES = {}, ODD = { '06390': 'NY', '20588': 'MD', '20598': 'VA', '73960': 'TX', '83414': 'WY', 96799: 'AS', 96939: 'PW', 96940: 'PW', 96941: 'FM', 96942: 'FM', 96943: 'FM', 96944: 'FM', 96950: 'MP', 96951: 'MP', 96952: 'MP', 96960: 'MH', 96970: 'MH' };
('AL Alabama 350-369|AK Alaska 995-999|AZ Arizona 850-865|AR Arkansas 716-729|CA California 900-961|CO Colorado 800-816|CT Connecticut 060-069|DE Delaware 197-199|DC Washington, D.C. 200,202-205,569|FL Florida 320-339,341-349|GA Georgia 300-319,398-399|HI Hawaii 967-968|ID Idaho 832-838|IL Illinois 600-629|IN Indiana 460-479|IA Iowa 500-528|KS Kansas 660-679|KY Kentucky 400-427|LA Louisiana 700-714|ME Maine 039-049|MD Maryland 206-219|MA Massachusetts 010-027,055|MI Michigan 480-499|MN Minnesota 550-567|MS Mississippi 386-397|MO Missouri 630-658|MT Montana 590-599|NE Nebraska 680-693|NV Nevada 889-898|NH New Hampshire 030-038|NJ New Jersey 070-089|NM New Mexico 870-884|NY New York 005,100-149|NC North Carolina 270-289|ND North Dakota 580-588|OH Ohio 430-459|OK Oklahoma 730-732,734-749|OR Oregon 970-979|PA Pennsylvania 150-196|RI Rhode Island 028-029|SC South Carolina 290-299|SD South Dakota 570-577|TN Tennessee 370-385|TX Texas 733,750-799,885|UT Utah 840-847|VT Vermont 050-054,056-059|VA Virginia 201,220-246|WA Washington 980-994|WV West Virginia 247-268|WI Wisconsin 530-549|WY Wyoming 820-831|PR Puerto Rico 006-007,009|VI U.S. Virgin Islands 008|GU Guam 969|AA Armed Forces Americas 340|AE Armed Forces Europe 090-098|AP Armed Forces Pacific 962-966').split('|').forEach(function (s) { const m = /^(\S+) (.+) (\S+)$/.exec(s); STATES[m[1]] = { name: m[2], zips: m[3].split(',').map(function (r) { return r.split('-').map(Number); }) }; });
/* @facts @validate — whether two letters are a place the mail goes to */
const isState = function (v) { return typeof v === 'string' && Object.prototype.hasOwnProperty.call(STATES, v); };
/* what a carrier is called, and what the customer is asked when they want a text about an order that is sent */
const HOWS = ['USPS', 'UPS', 'FedEx', 'DHL'], ASK = 'Text me when my order is on its way. Message and data rates may apply. Reply STOP to stop.', PARTS = ['on', 'cents', 'free', 'within', 'places'];
/* @facts @validate — whether a ZIP code is one, and lies in that state */
function fits(state, zip) { if (!isState(state) || !/^\d{5}(-\d{4})?$/.test(zip)) return false; const n = +zip.slice(0, 3), odd = ODD[zip.slice(0, 5)]; return odd ? odd === state : STATES[state].zips.some(function (r) { return n >= r[0] && n <= (r[1] || r[0]); }); }
/* @facts @validate — the state a ZIP code lies in, or '' */
function stateOf(zip) { return Object.keys(STATES).find(function (s) { return fits(s, zip); }) || ''; }
/* @facts @validate @settings @tax — how a store sends. cents: for one order; free: from so much in goods on, or null for never; within: so many working days until it goes out; places: the states it sends to, each with its
   tax in millionths and whether that state taxes the shipping too (fee), and ZIP codes in them that have a tax of their own */
function vShip(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return 'shipping says how orders are sent'; if (typeof s.on !== 'boolean') return 'on is yes or no'; if (!isCents(s.cents)) return 'the price is whole cents'; if (s.free !== null && !isCents(s.free)) return 'free from is whole cents, or null for never'; if (!Number.isInteger(s.within) || s.within < 1 || s.within > 30) return 'it goes out within 1 to 30 working days';
  if (!Array.isArray(s.places) || s.places.length > 3000) return 'places are a list of up to 3000'; const seen = new Set();
  for (const p of s.places) { if (!p || typeof p !== 'object' || !(isState(p.at) || /^\d{5}$/.test(p.at)) || typeof p.at !== 'string') return 'a place is a state, like AR, or a ZIP code'; if (seen.has(p.at)) return p.at + ' is there twice'; seen.add(p.at); if (!Number.isInteger(p.taxPpm) || p.taxPpm < 0 || p.taxPpm > 250000) return 'the tax of ' + p.at + ' is a rate in millionths, up to a quarter'; if (isState(p.at) ? typeof p.fee !== 'boolean' : p.fee !== undefined) return isState(p.at) ? 'fee says whether ' + p.at + ' taxes the shipping' : 'a ZIP code has only a tax'; const x = only(p, ['at', 'taxPpm', 'fee']); if (x) return x; }
  return s.on && !s.places.some(function (p) { return isState(p.at); }) ? 'say which states you send to' : only(s, PARTS);
}
const WHERE = { to: 60, street: 100, more: 60, city: 60 };
/* @facts @validate @customer — an address as the hub wrote it down. at: the place whose tax counted */
function vTo(t) { if (!t || typeof t !== 'object' || Array.isArray(t)) return 'ship is an address'; for (const k of Object.keys(WHERE)) if (!text(t[k], WHERE[k], k === 'more')) return 'the address is not whole'; if (!fits(t.state, t.zip)) return 'the ZIP code and the state do not fit'; return !(t.at === t.state || t.at === t.zip.slice(0, 5)) ? 'at is its state or its ZIP code' : only(t, ['to', 'street', 'more', 'city', 'state', 'zip', 'at']); }
/* @facts @customer @parse — an address as somebody typed it: {ship} without at, or {why} in words for them. name: who ordered, for a parcel that says no other name */
function typed(a, name) {
  if (!a || typeof a !== 'object' || Array.isArray(a)) return { why: 'The address is missing.' }; const s = function (v) { return typeof v === 'string' ? v.replace(/[\s\p{Cc}\p{Cf}]+/gu, ' ').trim() : ''; }, t = { to: s(a.to) || name, street: s(a.street), more: s(a.more), city: s(a.city), state: s(a.state).toUpperCase(), zip: s(a.zip) };
  if (!t.street) return { why: 'The street and the house number, please.' }; if (!t.city) return { why: 'The city, please.' }; if (Object.keys(WHERE).some(function (k) { return t[k].length > WHERE[k]; })) return { why: 'The address is too long for a label.' }; if (!isState(t.state)) return { why: 'Pick the state.' }; if (!/^\d{5}(-\d{4})?$/.test(t.zip)) return { why: 'The ZIP code has five numbers.' }; return fits(t.state, t.zip) ? { ship: t } : { why: 'That ZIP code is not in ' + STATES[t.state].name + '. Look at both again.' };
}
/* @facts @tax — what counts for an address: {at, taxPpm, fee}, or null when the store does not send there. A ZIP code with a tax of its own goes before its state */
function place(s, state, zip) { const st = fits(state, zip) && s.places.find(function (p) { return p.at === state; }), z = st && s.places.find(function (p) { return p.at === zip.slice(0, 5); }); return !st ? null : { at: z ? z.at : st.at, taxPpm: (z || st).taxPpm, fee: st.fee }; }
/* @facts @money @order — what sending costs. lines: [{cents, qty, more}], each at the price it is sold at; more: what one of it costs besides, because it is large or heavy: that is paid even when sending is free */
function price(s, lines) { let goods = 0, more = 0; lines.forEach(function (x) { goods += x.cents * x.qty; more += (x.more || 0) * x.qty; }); return (s.free !== null && goods >= s.free ? 0 : s.cents) + more; }
/* @facts @validate @order — that it is on its way: with whom, and the number to follow it by */
function vSent(p) { return !text(p.how, 30) ? 'how names who carries it' : typeof p.track !== 'string' || !/^[A-Za-z0-9 -]{0,60}$/.test(p.track) ? 'the tracking number is up to 60 letters and numbers' : p.again !== undefined && p.again !== true ? 'again is true or left out' : only(p, ['order', 'by', 'how', 'track', 'again']); }
/* @report @tax @money — what was sold in a time, by the place whose tax counted, for the forms a state wants: [{at, taxPpm, n, goods, ship, taxed, tax, back: {goods, taxed, tax}}], what was sold in the store (at: '') first. here: it was to be sent there and was fetched in the store after all, so its tax is to be looked at. at '?': a parcel whose order is not known here.
   A sale counts when it was opened, and what came back when it came back, as in the day's report. checks: those of the time; orders: the store's online orders; fee: the item that is the shipping */
function byPlace(checks, orders, fee, from, to) {
  const of = new Map(), rows = new Map(); orders.forEach(function (o) { const c = o.answer && o.answer.ok ? o.answer.check : null; if (o.ship && c) of.set(c, o); }); const row = function (c) { const o = of.get(c.id), at = o ? o.ship.at : c.lines.some(function (x) { return x.item === fee; }) ? '?' : '', here = !!(o && o.out && !o.sent), k = at + ' ' + c.taxPpm + here; if (!rows.has(k)) rows.set(k, { at: at, here: here, taxPpm: c.taxPpm, n: 0, goods: 0, ship: 0, taxed: 0, tax: 0, back: { goods: 0, taxed: 0, tax: 0 } }); return rows.get(k); };
  checks.forEach(function (c) { if (c.openedAt >= from && c.openedAt < to && c.sums.state !== 'gone' && c.lines.some(function (x) { return !x.off; })) { const r = row(c), net = C.nets(c); r.n++; r.tax += c.sums.tax; c.lines.forEach(function (x) { const n = net.get(x.line); if (n === undefined) return; r[x.item === fee ? 'ship' : 'goods'] += n; if (x.taxed) r.taxed += n; }); } c.sums.returns.forEach(function (b) { if (b.at < from || b.at >= to) return; const r = row(c); ['goods', 'taxed', 'tax'].forEach(function (k) { r.back[k] += b[k]; }); }); });
  return Array.from(rows.values()).sort(function (a, b) { return (a.at < b.at ? -1 : a.at > b.at ? 1 : 0) || a.here - b.here || a.taxPpm - b.taxPpm; });
}
module.exports = { byPlace: byPlace, stateOf: stateOf, STATES: STATES, HOWS: HOWS, ASK: ASK, isState: isState, fits: fits, vShip: vShip, vTo: vTo, vSent: vSent, typed: typed, place: place, price: price };

});
__def("modules/online.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js","./menu":"modules/menu.js","./asks":"modules/asks.js","./ship":"modules/ship.js","./cards":"modules/cards.js"}, function (module, exports, require) {
'use strict';
/* @facts @module @order — ORDERS FROM A GUEST'S OWN PHONE: from home for pick-up, or at a table through its code (facts/modules/online.js). The guest has no key to the shop, so the hub checks and
   prices what they send and writes it down itself (facts/online.js). It goes on a check, and to the kitchen, only when somebody working says yes.

     web.set      when orders are taken: on or off, the hours, how long it takes, a few words for the guests. Needs the "settings" right and a PIN the hub checked
     web.pause    no more for now, until a time; anybody working may say it: the kitchen knows first
     web.order    one order, priced by the hub. Only the hub writes it
     web.paid     the card that came with an order is good for it. Until then nobody is asked about that order. Only the hub writes it
     web.answer   yes, with how many minutes and the check it goes on; or no, and why. The first answer stands
     web.out      it was handed over at the counter, once: a store's orders lie there for days
     web.sent     it was given to the mail: with whom, and the number to follow it by. Said again when that number was typed wrong. What sending costs and its tax is ship.js; on the order it is a line of its own (FEE) */
const { defineModule } = require('./define'), incfold = require('../core/incfold'), M = require('./menu'), A = require('./asks'), SHIP = require('./ship');
const AGG = 'online', FEE = 'ship-fee', text = M.text, only = M.only, DAY = 86400000;
/* @facts @validate — an id made of letters, digits and dashes only */
const isId = function (v) { return M.isId(v) && /^[\w-]+$/.test(v); }, minutes = function (v) { return Number.isInteger(v) && v >= 1 && v <= 600; }, minute = function (v) { return Number.isInteger(v) && v >= 0 && v < 1440; };
/* @facts @customer @validate — whether something is an e-mail address: plain letters, one @, and nothing that could mean more than one */
function isMail(v) { return typeof v === 'string' && v.length <= 200 && /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@([A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z][A-Za-z0-9-]{0,61}[A-Za-z0-9]$/.test(v) && v.indexOf('@') <= 64; }
/* @facts @settings @validate — whether customers get e-mails. to: the store's own address, where their answers go; each: it also gets a note about every new order */
function vMail(m) { return !m || typeof m !== 'object' || Array.isArray(m) ? 'mail says who gets e-mails' : typeof m.on !== 'boolean' || typeof m.each !== 'boolean' ? 'on and each are yes or no' : !(isMail(m.to) || (m.to === '' && !m.on && !m.each)) ? 'to is the store\'s own e-mail address' : only(m, ['on', 'to', 'each']); }
/* each part of when orders are taken. hours: Sunday to Saturday, each [from, until] in minutes after midnight where the restaurant is, or null for closed; the same minute twice is the whole day */
const FIELDS = {
  ship: SHIP.vShip, mail: vMail, on: function (v) { return typeof v === 'boolean' ? null : 'on is yes or no'; }, minutes: function (v) { return minutes(v) ? null : 'it takes 1 to 600 minutes'; }, words: function (v) { return text(v, 300, true) ? null : 'the words are up to 300 characters'; },
  pay: function (v) { return ['here', 'may', 'first'].indexOf(v) >= 0 ? null : 'they pay here, may pay online, or pay first'; },
  hours: function (v) { return Array.isArray(v) && v.length === 7 && v.every(function (h) { return h === null || (Array.isArray(h) && h.length === 2 && h.every(minute)); }) ? null : 'hours are seven days, each from and until, or closed'; }, tz: function (v) { return text(v, 60) && M.clockOf(v) ? null : 'the time zone is one like America/Chicago'; },
  days: function (v) { return Number.isInteger(v) && v >= 1 && v <= 7 ? null : 'an order waits for an answer 1 to 7 days'; }
};
/* @facts @validate — when orders are taken: known parts only */
function vSet(p) { const s = p.set; if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed'; for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is not a part of it'; const why = FIELDS[k](s[k]); if (why) return why; } return only(p, ['set']); }
/* @facts @validate — a pause */
function vPause(p) { return !isId(p.by) ? 'by names who says so' : p.until !== null && !(Number.isSafeInteger(p.until) && p.until > 0) ? 'until is a time, or null to go on' : only(p, ['by', 'until']); }
/* @facts @validate @order — an order as the hub wrote it */
function vOrder(p) {
  if (!isId(p.order)) return 'order names it'; if (!text(p.name, 60)) return 'a name is needed'; if (!text(p.phone, 30, true)) return 'the phone number is short'; if (!text(p.table, 20, true)) return 'the table is a short name'; if (!text(p.note, 200, true)) return 'the note is up to 200 characters';
  if (typeof p.allergy !== 'boolean') return 'allergy is yes or no'; if (typeof p.mark !== 'string' || !/^[0-9a-f]{16}$/.test(p.mark)) return 'mark tells two orders apart';
  if (!M.isCents(p.total)) return 'the total is whole cents'; if (p.check != null && !isId(p.check)) return 'check names where it goes'; if (p.taxPpm != null && !(Number.isSafeInteger(p.taxPpm) && p.taxPpm >= 0 && p.taxPpm <= 1000000)) return 'the tax is a rate in millionths'; if (p.tip != null && !(M.isCents(p.tip) && p.check != null)) return 'a tip is whole cents, and goes with a card'; if (!Array.isArray(p.lines) || !p.lines.length || p.lines.filter(function (x) { return !(x && x.item === FEE); }).length > 60 || p.lines.length > 61) return 'an order has 1 to 60 dishes';
  for (const x of p.lines) if (!x || typeof x !== 'object' || !isId(x.line) || !M.isId(x.item) || !text(x.name, 80) || !M.isCents(x.cents) || !Number.isInteger(x.qty) || x.qty < 1 || x.qty > 99 || !text(x.station, 40, true) || !text(x.note, 200, true) || typeof x.allergy !== 'boolean' || typeof x.taxed !== 'boolean' || !Array.isArray(x.mods) || x.mods.length > 60 || !x.mods.every(function (m) { return m && text(m.name, 60) && M.isCents(m.cents) && !only(m, ['name', 'cents']); }) || (x.levies !== undefined && A.levies(x.levies)) || only(x, ['line', 'item', 'name', 'cents', 'qty', 'station', 'note', 'allergy', 'taxed', 'levies', 'mods'])) return 'a dish is not right';
  if (p.text !== undefined && p.text !== true) return 'text says that they want to be texted'; if (p.mail !== undefined && !isMail(p.mail)) return 'mail is an e-mail address'; if (p.ship !== undefined) { const why = SHIP.vTo(p.ship); if (why) return why; } return only(p, ['mail', 'ship', 'order', 'name', 'phone', 'table', 'note', 'allergy', 'mark', 'total', 'lines', 'check', 'tip', 'taxPpm', 'text']);
}
/* @facts @validate @order — yes with minutes and a check, or no with a reason */
function vAnswer(p) { if (!isId(p.order)) return 'order names it'; if (!isId(p.by)) return 'by names who says so'; return p.ok === true ? (!minutes(p.minutes) ? 'say in how many minutes' : !isId(p.check) ? 'check names where it goes' : only(p, ['order', 'by', 'ok', 'minutes', 'check'])) : p.ok === false ? (text(p.why, 200) ? only(p, ['order', 'by', 'ok', 'why']) : 'say why not') : 'ok is yes or no'; }
const INC = {
  init: function () { return { set: { on: false, minutes: 20, words: '', hours: null, tz: '', pay: 'here', days: 1, ship: { on: false, cents: 0, free: null, within: 3, places: [] }, mail: { on: false, to: '', each: false } }, until: 0, orders: new Map(), n: 0 }; },
  /* @facts @fold @order — the latest settings and pause, each order once, and its first answer */
  step: function (s, e) {
    const p = e.payload; s.n++; if (e.type === 'web.set') s.set = Object.assign({}, s.set, JSON.parse(JSON.stringify(p.set))); else if (e.type === 'web.pause') s.until = p.until || 0; else if (e.type === 'web.order') { if (!s.orders.has(p.order)) s.orders.set(p.order, Object.assign({}, p, { at: e.at, answer: null, paid: false, out: null, sent: null })); } else if (e.type === 'web.paid') { const o = s.orders.get(p.order); if (o) o.paid = true; } else if (e.type === 'web.out') { const o = s.orders.get(p.order); if (o && !o.out) o.out = { by: p.by, at: e.at, hubAt: e.hubAt || 0 }; } else if (e.type === 'web.sent') { const o = s.orders.get(p.order); if (o && (o.sent || !o.out)) { o.out = o.out || { by: p.by, at: e.at, hubAt: e.hubAt || 0 }; o.sent = { by: o.out.by, at: o.out.at, said: e.at, how: p.how, track: p.track, nth: !o.sent ? 1 : (o.sent.nth || 1) + (o.sent.how !== p.how || o.sent.track !== p.track ? 1 : 0) }; } }
    else { const o = s.orders.get(p.order); if (o && !o.answer) o.answer = { ok: p.ok, by: p.by, at: e.at, id: e.id, minutes: p.minutes || 0, check: p.check || '', why: p.why || '' }; }
  },
  view: function (s) { const l = Array.from(s.orders.values()); return { set: s.set, until: s.until, byId: s.orders, orders: l, n: s.n }; }
};
/* @facts @fold @order — it all from the facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @facts @clock @order — whether orders are taken at a moment: null, or why not in words for a guest */
function shut(v, at) { const s = v.set; return !s.on ? 'Online orders are switched off.' : v.until > at ? 'The kitchen is very busy. Try again a little later.' : s.hours && !s.hours.some(function (h, d) { return h && M.isOn({ from: h[0], until: h[1], days: [d], tz: s.tz }, at); }) ? 'Orders are not taken at this hour.' : null; }
/* @facts @order — the orders that wait for an answer, the oldest first: those of the last day, or of as many days as the store says. One that is paid with a card waits for the card first */
function waiting(v, at) { return v.orders.filter(function (o) { return !o.answer && (!o.check || o.paid) && o.at > at - (v.set.days || 1) * DAY; }).sort(function (a, b) { return a.at - b.at; }); }
/* @facts @order — orders somebody said yes to whose dishes are not on the check: that screen was switched off between the two. checks: the checks view */
function stranded(v, checks, at) { return v.orders.filter(function (o) { if (!o.answer || !o.answer.ok || o.answer.at < at - DAY) return false; const c = checks.byId.get(o.answer.check); return !c || !o.lines.every(function (x) { return c.moved.has(x.line) || c.lines.some(function (y) { return y.line === x.line; }); }); }); }
/* @facts @order @inventory — what is kept for guests though it is on no check yet: orders that wait, and what a yes did not bring onto its check. [{at, order, lines}] */
function aside(v, checks, at) { return waiting(v, at).map(function (o) { return { at: o.at, order: o, lines: o.lines }; }).concat(stranded(v, checks, at).map(function (o) { const c = checks.byId.get(o.answer.check); return { at: o.at, order: o, lines: o.lines.filter(function (x) { return !c || !(c.moved.has(x.line) || c.lines.some(function (y) { return y.line === x.line; })); }) }; })); }
/* what somebody says yes to when they want a text about a store's order: the words stand on the public page, and go along with the text (texts/texts.js keeps them) */
const ASK = 'Text me when my order is ready. Message and data rates may apply. Reply STOP to stop.';
const seen = new WeakMap();
/* @facts @hub @order — the orders the hub knows, with this send's own facts on top. What was read once is not read again */
function known(held) { const ours = function (e) { return e.aggregate === AGG; }; let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, l: [] }); for (; b.n < held.master.length; b.n++) if (ours(held.master[b.n])) b.l.push(held.master[b.n]); return fold(b.l.concat(held.staged.filter(ours))); }
const ONLINE = defineModule({
  name: 'online', version: 1, layer: 'operations', requires: ['staff', 'menu', 'checks'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'orders from guests\' own phones, and when they are taken' },
  facts: {
    'web.set': { authority: 'needs:settings', pin: true, validate: vSet, doc: 'When online orders are taken. payload {set: {on?, minutes?, words?, hours?, tz?, pay?, days?, ship?, mail?}}. mail: whether customers get e-mails about their order, and the store\'s own address. ship: how orders are sent (ship.js). days: how long an order may wait for an answer. pay: here (at the restaurant), may (online if they like) or first (always online).' },
    'web.pause': { authority: 'self', self: 'by', validate: vPause, doc: 'No more online orders until a time, or null to go on. payload {by, until}.' },
    'web.order': { authority: 'hub-only', validate: vOrder, doc: 'An order a guest sent, priced by the hub. payload {order, name, phone, table, note, allergy, mark, total, lines, check?, tip?, text?, ship?, mail?}. mail: where news of it goes. ship: the address it is sent to. text: they want to be texted when it is ready. check: it is paid with a card, and goes on this check.' },
    'web.paid': { authority: 'hub-only', validate: function (p) { return !isId(p.order) ? 'order names it' : only(p, ['order']); }, doc: 'The card of an order is good for it. payload {order}.' },
    'web.answer': { authority: 'self', self: 'by', validate: vAnswer, rule: function (p, who, staff, e, held) { const o = known(held).byId.get(p.order); return !o ? 'there is no such order' : o.answer ? 'somebody answered that order already' : p.ok && o.check && !o.paid ? 'its card is not approved yet' : p.ok && o.check && p.check !== o.check ? 'that order is paid, so it goes on a check of its own' : null; }, doc: 'Yes or no to an order. payload {order, by, ok: true, minutes, check} or {order, by, ok: false, why}.' },
    'web.out': { authority: 'self', self: 'by', validate: function (p) { return !isId(p.order) ? 'order names it' : !isId(p.by) ? 'by names who says so' : only(p, ['order', 'by']); }, rule: function (p, who, staff, e, held) { const o = known(held).byId.get(p.order); return !o ? 'there is no such order' : !o.answer || !o.answer.ok ? 'nobody said yes to that order' : o.out ? 'that order was handed over already' : o.check && require('./cards').owing(held, o.order) ? 'its card was not charged' : null; }, doc: 'An order was handed over. payload {order, by}.' },
    'web.sent': { authority: 'self', self: 'by', validate: function (p) { return !isId(p.order) ? 'order names it' : !isId(p.by) ? 'by names who says so' : SHIP.vSent(p); }, rule: function (p, who, staff, e, held) { const o = known(held).byId.get(p.order); return !o ? 'there is no such order' : !o.ship ? 'that order has no address: it is picked up' : !o.answer || !o.answer.ok ? 'nobody said yes to that order' : o.out && !o.sent ? 'that order was handed over already' : o.sent && p.again !== true ? 'somebody said already that it is sent. Look at its number again' : !o.sent && o.check && require('./cards').owing(held, o.order) ? 'its card was not charged' : null; }, doc: 'An order is on its way. payload {order, by, how, track, again?}. again: true puts right what was said before.' }
  }
});
module.exports = { ONLINE: ONLINE, fold: fold, INC: INC, AGG: AGG, shut: shut, waiting: waiting, stranded: stranded, aside: aside, ASK: ASK, isMail: isMail, FEE: FEE, SHIP: SHIP };

});
__def("modules/paper.js", {"./checks":"modules/checks.js"}, function (module, exports, require) {
'use strict';
/* @facts @print @receipt @station — WHAT STANDS ON PAPER (facts/modules/paper.js): the kitchen's tickets, the bill, the slip to sign, and which tickets are still to print. One place, so a slip out of
   the browser (packs/restaurant/paper.js) and one out of the print hub (facts/print/) say the same.

   A page is a list of rows, whatever prints it: ['h', words] · ['mid', words, bold?] · ['hr'] · ['r', left, right, big?] · ['dish', words] · ['in', words, bold?] · ['box', words] · ['p', words]
   x: what the page around it knows: {set, name(id), card(pay), hour(at), now} */
const C = require('./checks'), DAY = 86400000, COOKED = 45 * 60000;
const KIND = { counter: 'COUNTER', dinein: 'TABLE', togo: 'TO GO', drive: 'DRIVE-THRU', phone: 'PHONE', delivery: 'DELIVERY' }, WORD = { counter: 'Counter', dinein: 'Table', togo: 'To go', drive: 'Drive-thru', phone: 'Phone', delivery: 'Delivery' };
/* @facts @order @render — what people call a check, and how it stands on a ticket */
function title(c) { return c.kind === 'dinein' && c.table ? 'Table ' + c.table : c.name || WORD[c.kind] + ' ' + c.no; }
/* @render @order — a check's number with its name */
const label = function (c) { return '#' + c.no + ', ' + title(c); };
/* @facts @money @render — whole cents as people write them */
function money(n) { const a = Math.abs(n); return (n < 0 ? '-' : '') + '$' + String(Math.floor(a / 100)).replace(/\B(?=(\d{3})+$)/g, ',') + '.' + String(a % 100).padStart(2, '0'); }
/* @facts @money @render — a large party's gratuity in words, wherever it stands: Gratuity 20%, party of 8 */
function gratuity(c) { const n = C.partyOf(c); return 'Gratuity ' + c.sums.gratPpm / 10000 + '%' + (c.said || n < 2 ? '' : ', party of ' + n); }
/* @facts @clock @render — a time of day */
function hour(at) { const d = new Date(at), m = d.getMinutes(), h = d.getHours(); return (h % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? ' am' : ' pm'); }
/* @facts @print @order — one ticket: where it goes, what to make, and an allergy nobody can miss. word: STOP, or NOW and its new place. was: how the check stood on the ticket before */
function ticket(c, lines, at, x, word, was, first) {
  const late = Math.round((x.now - at) / 60000), stop = word === 'STOP', l = [['h', word || title(c)], ['mid', '#' + c.no + ' ' + KIND[c.kind] + (word ? ', ' + title(c) : '')]]; if (was && was !== label(c)) l.push(['mid', 'ON THE TICKET ' + was + (first ? ', SENT ' + x.hour(first) : ''), true]); l.push(['mid', x.hour(at) + ', ' + x.name(c.server)]); if (late > 5) l.push(['mid', 'SENT ' + late + ' MINUTES AGO', true]); l.push(['hr']);
  lines.forEach(function (y) { if (stop) l.push(['dish', 'DO NOT MAKE']); l.push(['dish', y.qty + ' ' + y.name]); y.mods.forEach(function (m) { l.push(['in', m.name]); }); if (y.allergy) l.push(['box', 'ALLERGY: ' + y.note]); else if (y.note) l.push(['in', y.note, true]); if (y.seat) l.push(['in', 'seat ' + y.seat]); }); return l;
}
/* @facts @print @station @order — what a printer has not printed yet, oldest first: a ticket for each time something was sent, a slip when the kitchen must stop, and one when a dish that is being made goes
   to another check: not when it was sent so long ago that it is eaten by now, because a kitchen with paper only marks nothing as made. It is remembered dish by dish, so one sent by two screens is on one
   ticket. done: dish → [when, the check in words] (and off: before it for a STOP); when 0: nobody is sure. o: {mine(station): whether it is this printer's, since(dish): whether it is recent enough}. Each: {at, keys, page: null when there is only something to remember} */
function due(checks, done, o, x) {
  const out = new Map(), more = [], went = new Map();
  checks.forEach(function (c) { let now = null; c.lines.forEach(function (y) {
    if (!y.sentAt || !y.station || !o.mine(y.station) || !o.since(y)) return; now = now || label(c); const was = done.get(y.line, y), stop = 'off:' + y.line;
    if (!was) { const k = y.sent + ' ' + c.id; if (!out.has(k)) out.set(k, { at: y.sentAt, c: c, keys: [], lines: [] }); const t = out.get(k); t.keys.push([y.line, now]); if (y.off) t.keys.push([stop, now]); else if (!y.madeAt) t.lines.push(y); }
    else if (y.off) { if (!done.has(stop, y)) more.push({ at: y.off.at, keys: (was[0] ? [] : [[y.line, now]]).concat([[stop, now]]), page: ticket(c, [y], y.off.at, x, 'STOP', was[1]) }); }
    else if (was[1] !== now && !y.madeAt && y.sentAt > x.now - COOKED) { const k = was[1] + ' ' + c.id; if (!went.has(k)) went.set(k, { c: c, was: was[1], keys: [], lines: [] }); const t = went.get(k); t.keys.push([y.line, now]); t.lines.push(y); } }); });
  went.forEach(function (t) { more.push({ at: x.now, keys: t.keys, page: ticket(t.c, t.lines, x.now, x, 'NOW ' + title(t.c), t.was, Math.min.apply(null, t.lines.map(function (y) { return y.sentAt; }))) }); });
  return Array.from(out.values()).map(function (t) { return { at: t.at, keys: t.keys, page: t.lines.length ? ticket(t.c, t.lines, t.at, x) : null }; }).concat(more).sort(function (a, b) { return a.at - b.at; });
}
/* @facts @print @receipt @card — a payment with a gift card in words, with what was left on the card when it was made: that stays true on a copy printed a year later */
function giftWords(v, pay) { const u = v.uses.get(pay), c = u && v.byId.get(u.gift), at = c ? c.log.findIndex(function (y) { return y.kind === 'use' && y.pay === pay; }) : -1; return at < 0 ? 'Gift card' : 'Gift card ' + c.last + ', ' + money(c.log.slice(0, at + 1).reduce(function (n, y) { return n + y.cents; }, 0)) + ' left'; }
/* @facts @print @receipt @money — a check on paper: the bill while something is due, with what a tip comes to, and the receipt afterwards */
function bill(c, x) {
  const s = c.sums, set = x.set, l = [['h', set.bizName || 'Receipt']], r = function (a, b, big) { l.push(['r', a, b, big]); }; if (set.receiptTop) set.receiptTop.split('\n').forEach(function (t) { l.push(['mid', t]); }); l.push(['mid', '#' + c.no + ', ' + title(c)], ['mid', new Date(c.openedAt).toLocaleDateString('en-US') + ' ' + x.hour(c.openedAt) + ', ' + x.name(c.server)], ['hr']);
  c.lines.filter(function (y) { return !y.off; }).forEach(function (y) { r(y.qty + ' ' + y.name, y.comp ? '0.00' : (C.lineCents(y) / 100).toFixed(2)); y.mods.forEach(function (m) { l.push(['in', m.name + (m.cents ? ' ' + money(m.cents) : '')]); }); }); l.push(['hr']);
  if (s.dealt) { r('Before the discount', money(s.goods + s.dealt)); r('Discount', money(-s.dealt)); } r('Subtotal', money(s.goods)); if (s.grat) r(gratuity(c), money(s.grat)); if (s.gifts) r('Gift card, no tax', money(s.gifts)); if (s.levies.length) { r('Sales tax', money(s.salesTax)); s.levies.forEach(function (v) { r(v.name + ', ' + +(v.ppm / 10000).toFixed(4) + '%', money(v.cents)); }); } else r('Tax', money(s.tax)); r('Total', money(s.total), true);
  s.returns.forEach(function (b) { b.lines.forEach(function (y) { const z = c.lines.find(function (w) { return w.line === y.line; }); r('Brought back: ' + y.n + ' ' + (z ? z.name : ''), ''); }); r('  less, with its tax', money(-b.goods - b.tax)); });
  c.pays.forEach(function (p) { r((p.how === 'cash' ? 'Cash' : p.how === 'reader' ? x.card(p.pay) : p.how === 'gift' ? x.gift(p.pay) : 'Card') + (p.practice ? ', NO REAL MONEY' : ''), money(p.cents)); if (p.tip) r('  and a tip', money(p.tip)); }); c.refunds.forEach(function (y) { r('Given back', money(-y.cents - y.tip)); }); if (s.over) r('Owed back to you', money(s.over), true); else if (s.paid || !s.due) r('Left to pay', money(s.due), true);
  if (s.due && s.grat) l.push(['hr'], ['mid', 'The gratuity is in the total.']); else if (C.tipOn(c, s.due) && (set.tipPresets || []).length) { l.push(['hr'], ['mid', 'If you want to leave a tip']); set.tipPresets.slice(0, 4).forEach(function (t) { r(t + '%', money(Math.round(C.tipOn(c, s.due) * t / 100))); }); } l.push(['mid', 'Thank you']); return l;
}
/* @facts @print @receipt @card — the slip to sign after a card was held: a line for the tip and one for the total. guest: the copy that goes with the guest */
function slip(c, p, guest, x) {
  const blank = '$ __________', l = [['h', x.set.bizName || 'Restaurant'], ['mid', label(c)], ['mid', new Date(p.at).toLocaleDateString('en-US') + ' ' + x.hour(p.at) + ', ' + x.name(p.by)], ['mid', x.card(p.pay)]]; if (p.practice) l.push(['mid', 'PRACTICE: NO REAL MONEY', true]); l.push(['hr'], ['r', 'Amount', money(p.cents), true], ['p', ''], ['r', c.sums.grat ? 'More tip' : 'Tip', blank, true], ['p', ''], ['r', 'Total', blank, true]);
  if (c.sums.grat) l.push(['p', ''], ['mid', 'A gratuity of ' + c.sums.gratPpm / 10000 + '% is in the amount.']); else if (C.tipOn(c, p.cents, p.seat)) (x.set.tipPresets || []).slice(0, 4).forEach(function (t, i) { if (!i) l.push(['p', '']); l.push(['mid', t + '% is ' + money(Math.round(C.tipOn(c, p.cents, p.seat) * t / 100))]); }); if (!guest) l.push(['p', ''], ['p', ''], ['p', 'X ____________________________']); l.push(['mid', guest ? 'Your copy. Thank you' : 'Sign this one and leave it here']); return l;
}
/* @facts @print @card — a gift card on paper, to hand out: its number in fours and as a square code, and what is on it */
function gift(number, cents, x) { return [['h', x.set.bizName || 'Gift card'], ['mid', 'GIFT CARD', true], ['p', ''], ['mid', money(cents), true], ['p', ''], ['mid', number], ['qr', number.replace(/ /g, '')], ['mid', 'Bring this with you. Whoever has the number can spend it, so keep it like cash.'], ['mid', 'It has no end date and no fees. ' + new Date(x.now).toLocaleDateString('en-US')]]; }
/* @facts @print — a page that only shows that a printer works */
function test(name, x) { return [['h', 'Test'], ['mid', x.set.bizName || ''], ['mid', name || ''], ['mid', x.hour(x.now)], ['r', 'Left', 'right'], ['dish', '1 Big'], ['mid', 'This printer works.']]; }
module.exports = { giftWords: giftWords, gratuity: gratuity, title: title, label: label, money: money, hour: hour, ticket: ticket, due: due, bill: bill, slip: slip, gift: gift, test: test, DAY: DAY };

});
__def("modules/print.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js","./paper":"modules/paper.js"}, function (module, exports, require) {
'use strict';
/* @facts @module @print @station — THE PRINTERS (facts/modules/print.js). All of them hang on one computer, the print hub (facts/print/): it takes in the shop's record like any screen, prints what is
   new, and says what it printed. No screen talks to a printer, so a phone in the dining room prints on the bar as well as the register beside it.

     printer.set   a printer: its name, where it is, and what comes out of it. set.gone takes it away
     print.ask     somebody wants a bill, a slip, a ticket again, a test, or the cash drawer open
     print.done    the print hub: what came out, or why nothing does
     print.seen    somebody went and looked whether a ticket nobody was sure of is there
     print.here    a print hub is there

   What was printed is here and not only on that computer: another one can take its place in the middle of a night and prints nothing twice. */
const { defineModule } = require('./define'), incfold = require('../core/incfold'), W = require('./paper');
const AGG = 'print', KEEP = 2 * 86400000, OLD = 2 * 3600000, WEEK = 7 * 86400000, ASKS = ['bill', 'slip', 'ticket', 'test', 'drawer'];
/* @facts @validate — the small checks every fact here needs */
const isId = function (v) { return typeof v === 'string' && /^[\w-]{1,64}$/.test(v) && !Object.prototype.hasOwnProperty.call(Object.prototype, v); }, text = function (v, max, empty) { return typeof v === 'string' && v.length <= max && (empty || v.trim().length > 0); }, plain = function (v) { return !!v && typeof v === 'object' && !Array.isArray(v); }, yes = function (v) { return typeof v === 'boolean' ? null : 'that is yes or no'; };
/* @facts @validate — a printer's own address in the restaurant's network, and nowhere else: the print hub sends whatever a printer is said to be at */
function inside(v) { const m = typeof v === 'string' && /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(v); if (!m || m.slice(1).some(function (n) { return +n > 255 || String(+n) !== n; })) return false; const a = +m[1], b = +m[2]; return a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254); }
const FIELDS = {
  name: function (v) { return text(v, 40) ? null : 'a printer has a name of up to 40 letters'; },
  hub: function (v) { return text(v, 80) ? null : 'hub is the print hub it hangs on'; },
  host: function (v) { return v === '' || inside(v) ? null : 'the address of a network printer is four numbers, like the ones in your own network'; },
  port: function (v) { return Number.isInteger(v) && v >= 9100 && v <= 9199 ? null : 'a network printer listens on 9100 to 9199'; },
  share: function (v) { return v === '' || (typeof v === 'string' && /^[A-Za-z0-9][\w.-]{0,59}$/.test(v)) ? null : 'the name of a printer on that computer has no spaces: letters, numbers, dots, dashes'; },
  wide: function (v) { return Number.isInteger(v) && v >= 24 && v <= 64 ? null : 'wide is how many letters fit on a line'; },
  tickets: function (v) { return v === null || (Array.isArray(v) && v.length <= 40 && v.every(function (s) { return text(s, 40); })) ? null : 'tickets is a list of kitchen stations, or nothing'; },
  bills: yes, drawer: yes, gone: yes
};
/* @facts @validate @print — a printer changed, field by field */
function vPrinter(p) { if (!plain(p) || !isId(p.id)) return 'id names the printer'; if (!plain(p.set) || !Object.keys(p.set).length) return 'set lists what changed'; if (Object.keys(p).length !== 2) return 'a change is id and set'; for (const k of Object.keys(p.set)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is nothing a printer has'; const why = FIELDS[k](p.set[k]); if (why) return why; } return null; }
/* @facts @validate @print — something asked for */
function vAsk(p) { if (!plain(p) || !isId(p.job)) return 'job names it'; if (!isId(p.printer)) return 'printer says where'; if (ASKS.indexOf(p.kind) < 0) return 'kind is one of ' + ASKS.join(', '); if (p.kind !== 'test' && !isId(p.check)) return 'check says which one'; if ((p.kind === 'slip' || p.kind === 'drawer') !== (p.pay != null) || (p.pay != null && !isId(p.pay))) return 'pay names the payment'; if ((p.kind === 'ticket') !== (p.lines != null) || (p.lines != null && !(Array.isArray(p.lines) && p.lines.length && p.lines.length <= 200 && p.lines.every(isId)))) return 'lines are the dishes'; if (p.again != null && (p.again !== true || p.kind !== 'ticket')) return 'again is true, for a ticket that may be there already'; return Object.keys(p).some(function (k) { return ['job', 'by', 'printer', 'kind', 'check', 'pay', 'lines', 'again'].indexOf(k) < 0; }) ? 'there is nothing more to say' : null; }
/* @facts @validate @print — the print hub's word */
function vDone(p) { if (!plain(p) || !isId(p.printer)) return 'printer says which one'; if (typeof p.ok !== 'boolean') return 'ok is yes or no'; if (p.job != null && !isId(p.job)) return 'job names what was asked'; if (p.why != null && !text(p.why, 200, true)) return 'why is short'; if (p.old != null && p.old !== true) return 'old is true, or left out'; if (p.keys != null && !(Array.isArray(p.keys) && p.keys.length <= 600 && p.keys.every(function (k) { return Array.isArray(k) && k.length === 2 && text(k[0], 80) && text(k[1], 200, true); }))) return 'keys are the dishes that came out'; return Object.keys(p).some(function (k) { return ['printer', 'ok', 'job', 'why', 'keys', 'old'].indexOf(k) < 0; }) ? 'there is nothing more to say' : null; }
/* @facts @print @station — a dish heard while some printer had its station, before a time when none had: it still waits */
function waited(v, y) { return [y.station, ''].some(function (st) { const c = v.covers.get(st); return c && [c.was, c.free !== null && [c.from, c.free]].some(function (r) { return r && y.heardAt >= r[0] && y.heardAt < r[1]; }); }); }
/* @facts @print @station — a dish the hub heard of before this printer had its station: another one may have printed it */
function earlier(p, y) { return !!p.from && y.heardAt < (p.from[y.station] != null ? p.from[y.station] : p.from['']); }
/* @facts @fold @print @station — which stations a printer has from now on, n, after it was o: since when, and from when tickets count */
function stations(s, o, n, t) {
  if (JSON.stringify([o.tickets, o.gone]) === JSON.stringify([n.tickets, n.gone])) return; const was = !o.gone && o.tickets, now = n.gone || !n.tickets ? [] : n.tickets.length ? n.tickets : [''], start = function (st) { const c = s.covers.get(st); return c && (c.free === null || t - c.free <= 1800000) ? c.from : Infinity; }, from = {}, first = {}, take = function (st) { const had = was ? (o.from[st] != null ? st : o.from[''] != null ? '' : null) : null; from[st] = had !== null ? o.from[had] : t; first[st] = had !== null ? o.first[had] : Math.min(t - 120000, start(st), start('')); };
  now.forEach(take); if (now[0] === '') { if (was) o.tickets.forEach(take); s.covers.forEach(function (c, st) { if (from[st] == null) { from[st] = from['']; first[st] = Math.min(first[''], start(st)); } }); } n.from = from; n.first = first;
  now.forEach(function (st) { const c = s.covers.get(st); if (start(st) === Infinity) s.covers.set(st, { from: first[st], free: null, was: c && [c.from, c.free] }); else c.free = null; }); s.covers.forEach(function (c, st) { if (c.free === null && now.indexOf(st) < 0 && !Array.from(s.printers.values()).some(function (p) { return p.id !== n.id && !p.gone && p.tickets && (st ? p.tickets.indexOf(st) >= 0 : !p.tickets.length); })) c.free = t; });
}
const INC = {
  init: function () { return { printers: new Map(), asks: new Map(), had: new Map(), trouble: new Map(), hubs: new Map(), covers: new Map(), lost: new Map(), n: 0 }; },
  /* @facts @fold @print — the printers as they stand, what was asked and what became of it, and what came out of each. from: since when a printer has each station; first: from
     when its tickets count, which is earlier when another printer had that station until half an hour ago (covers: station → {from, free: since when none has it}). All by the hub's clock. lost: tickets that may not be there, until somebody looked */
  step: function (s, e) {
    const p = e.payload; s.n++;
    if (e.type === 'print.here') s.hubs.set(e.station, e.at); else if (e.type === 'print.seen') s.lost.delete(p.seen);
    else if (e.type === 'printer.set') { const o = s.printers.get(p.id) || { id: p.id, name: '', hub: '', host: '', port: 9100, share: '', wide: 42, tickets: null, bills: false, drawer: false, gone: false, from: {}, first: {}, hubs: [] }, n = Object.assign({}, o, p.set), t = e.hubAt || e.at; if (n.hub && o.hubs.indexOf(n.hub) < 0) n.hubs = o.hubs.concat(n.hub); if (p.set.tickets !== undefined || p.set.gone) stations(s, o, n, t); s.printers.set(p.id, n); s.trouble.delete(p.id); }
    else if (e.type === 'print.ask') { if (!s.asks.has(p.job)) s.asks.set(p.job, Object.assign({ at: e.at, heard: e.hubAt || 0, from: e.station, state: 'asked', why: '' }, p)); if (s.asks.size > 400) s.asks.delete(s.asks.keys().next().value); }
    else if (e.type === 'print.done') {
      const a = p.job && s.asks.get(p.job); if (a && a.state === 'asked') { a.state = p.ok ? 'done' : 'no'; a.why = p.why || ''; } if (p.keys && p.ok) { let h = s.had.get(p.printer); if (!h) s.had.set(p.printer, h = new Map()); p.keys.forEach(function (k) { h.set(k[0], [e.at, k[1]]); }); if (h.size > 4000) h.forEach(function (v, k) { if (v[0] < e.at - KEEP) h.delete(k); }); }
      if (p.ok && p.keys && p.why && p.keys.length) { s.lost.set(e.id, { id: e.id, printer: p.printer, lines: p.keys.map(function (k) { return k[0].replace(/^off:/, ''); }).filter(function (k, i, l) { return l.indexOf(k) === i; }), words: Array.from(new Set(p.keys.map(function (k) { return k[1]; }))), stop: p.keys.some(function (k) { return /^off:/.test(k[0]); }), old: !!p.old, why: p.why, at: e.at }); if (s.lost.size > 200) s.lost.delete(s.lost.keys().next().value); }
      if (p.ok) s.trouble.delete(p.printer); else if (!p.job) s.trouble.set(p.printer, { why: p.why || '', at: e.at });
    }
  },
  view: function (s) { const l = Array.from(s.printers.values()).filter(function (p) { return !p.gone; }); return { printers: l, byId: s.printers, asks: s.asks, had: s.had, trouble: s.trouble, hubs: s.hubs, covers: s.covers, lost: Array.from(s.lost.values()), n: s.n }; }
};
/* @facts @fold @print — the same from a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @facts @print @station @order — what one printer still has to print, oldest first (facts/modules/paper.js), each with old: too long ago to be cooked. What was sent before a printer had that station counts
   too when no other printer printed it. maybe: dishes that may have come out (the print hub's own memory): one of those that is taken off gets a STOP.
   A dish sent more than a week ago is none, whenever the hub heard of it: an old check that is brought back (facts/past.js) is not cooked again */
function waits(v, p, checks, x, maybe) {
  if (!p.tickets) return []; const own = v.had.get(p.id) || new Map(), all = Array.from(v.had.values()), at = function (m, y) { return m[y.station] != null ? m[y.station] : m['']; }, before = function (y) { return earlier(p, y); }, any = function (k) { const h = all.find(function (m) { return m.has(k); }); return h && h.get(k); };
  const done = { get: function (k, y) { return own.get(k) || (before(y) && any(k)) || (y.off && maybe && maybe.get(k)) || undefined; }, has: function (k, y) { return own.has(k) || !!(before(y) && any(k)); } };
  return W.due(checks, done, { since: function (y) { return y.heardAt >= x.now - KEEP / 2 && y.sentAt >= x.now - WEEK && (y.heardAt >= at(p.first, y) || waited(v, y)); }, mine: function (s) { return !p.tickets.length || p.tickets.indexOf(s) >= 0; } }, x).map(function (t) { return Object.assign(t, { old: !!t.page && t.at < x.now - OLD }); });
}
const seen = new WeakMap();
/* @facts @hub @print — the printers the hub knows, with this send's own facts on top. What was read once is not read again */
function known(held) { const ours = function (e) { return e.type === 'printer.set'; }; let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, l: [] }); for (; b.n < held.master.length; b.n++) if (ours(held.master[b.n])) b.l.push(held.master[b.n]); return fold(b.l.concat(held.staged.filter(ours))).byId; }
const PRINT = defineModule({
  name: 'print', version: 1, layer: 'operations', requires: ['staff', 'checks'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'the printers, what was asked of them and what came out' },
  facts: {
    'printer.set': { authority: 'needs:settings', pin: true, validate: vPrinter, doc: 'A printer changed. payload {id, set: {name?, hub?, host?, port?, share?, wide?, tickets?, bills?, drawer?, gone?}}.' },
    'print.ask': { authority: 'self', self: 'by', validate: vAsk, doc: 'Something to print. payload {job, by, printer, kind, check?, pay?, lines?, again?}. again: this ticket may be there already, so it says so.' },
    'print.done': { authority: 'any', validate: vDone, rule: function (p, who, staff, e, held) { const x = known(held).get(p.printer); return !x ? 'there is no such printer' : x.hubs.indexOf(e.station) < 0 ? 'only the print hub it hangs on says what came out of a printer' : null; }, doc: 'What came out of a printer, or why nothing does. payload {printer, ok, job?, why?, keys?, old?}. keys with a why: it may not be there.' },
    'print.seen': { authority: 'self', self: 'by', validate: function (p) { return !plain(p) || typeof p.seen !== 'string' || !text(p.seen, 200) ? 'seen names it' : Object.keys(p).some(function (k) { return k !== 'seen' && k !== 'by'; }) ? 'there is nothing more to say' : null; }, doc: 'Somebody looked whether a ticket is there. payload {seen, by}.' },
    'print.here': { authority: 'any', validate: function (p) { return plain(p) && !Object.keys(p).length ? null : 'there is nothing to say but that'; }, doc: 'A print hub is there. payload {}.' }
  }
});
module.exports = { PRINT: PRINT, fold: fold, AGG: AGG, INC: INC, inside: inside, waits: waits, earlier: earlier };

});
__def("modules/past.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js"}, function (module, exports, require) {
'use strict';
/* @facts @module @order @money @station — OLD CHECKS (facts/modules/past.js). A restaurant has few checks open at once and thousands that ended long ago. The hub puts the ones that ended more than five
   weeks ago in a file of their own (facts/past.js), so that every screen starts and works as fast in its tenth year as in its first week. They are not gone: a report, a refund or a search brings them back.

     past.cut     the hub: everything that ended before `at` is put away. shelf: how much of each thing there should be in the kitchen at that moment, and what it cost, since the sales it is worked
                  out from are put away. left: how many of a counted dish were left then (less than nothing when more was sold than there were), and what had come in of it since it was counted (got) */
const { defineModule } = require('./define'), incfold = require('../core/incfold');
const AGG = 'past';
/* @facts @validate — an id, as free as the menu's and the kitchen's own; a whole number; a thing with only these fields */
const isId = function (v) { return typeof v === 'string' && v.length >= 1 && v.length <= 64; }, whole = function (v) { return Number.isSafeInteger(v); }, has = function (o, l) { return !!o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).every(function (k) { return l.indexOf(k) >= 0; }); };
/* @facts @validate — one cut */
function vCut(p) {
  if (!has(p, ['cut', 'at', 'shelf', 'left'])) return 'the payload is cut, at, shelf and left'; if (!whole(p.cut) || p.cut < 1) return 'cut is a number from 1 up'; if (!whole(p.at) || p.at <= 0) return 'at is a time';
  if (!Array.isArray(p.shelf) || p.shelf.length > 5000 || !p.shelf.every(function (x) { return has(x, ['thing', 'on', 'counted', 'cents', 'micro']) && isId(x.thing) && (x.on === null || whole(x.on)) && whole(x.counted) && (x.cents == null) === (x.micro == null) && (x.cents == null || (whole(x.cents) && whole(x.micro) && x.micro > 0)); })) return 'shelf says what there should be of each thing';
  return Array.isArray(p.left) && p.left.length <= 100000 && p.left.every(function (x) { return has(x, ['item', 'left', 'got']) && isId(x.item) && whole(x.left) && (x.got === undefined || whole(x.got)); }) ? null : 'left says how many of a dish there were';
}
const INC = {
  init: function () { return { cuts: new Map() }; },
  /* @facts @fold — the latest word on a cut stands: a hub that was put back from a copy counts on from there, and a screen may know a cut that was lost with it */
  step: function (s, e) { const p = e.payload, was = s.cuts.get(p.cut); if (!was || p.at > was.at) s.cuts.set(p.cut, { cut: p.cut, at: p.at, shelf: new Map(p.shelf.map(function (x) { return [x.thing, { on: x.on, counted: x.counted, cost: x.cents == null ? null : { cents: x.cents, micro: x.micro } }]; })), left: new Map(p.left.map(function (x) { return [x.item, x.left]; })), got: new Map(p.left.map(function (x) { return [x.item, x.got || 0]; })) }); },
  view: function (s) { const all = Array.from(s.cuts.values()), l = all.filter(function (x) { return !all.some(function (y) { return y.cut < x.cut && y.at > x.at; }); }).sort(function (a, b) { return a.cut - b.cut; }); return { cuts: l, last: l.length ? l[l.length - 1] : null }; }
};
/* @facts @fold — the cuts from their facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @facts @inventory @catalog — how many of a dish were left and when that was said: by a person, or at the last cut when what was sold since is partly put away. What came in after that cut is added */
function since(cut, item) { return cut && item.leftAt < cut.at && cut.left.has(item.item) ? { left: cut.left.get(item.item) + (item.got || 0) - ((cut.got && cut.got.get(item.item)) || 0), at: cut.at - 1 } : { left: item.left, at: item.leftAt }; }
/* @facts @station @storage — a screen's own record without what the hub has put away. rows: one thing each, {ev}, {ack}, {unack} or {adopt}; ids: a set of them. What was not sent yet is in none of them */
function idOf(row) { const x = row && (row.ev || row.ack || row.unack || row.adopt); return x ? x.id : null; }
const PAST = defineModule({
  name: 'past', version: 1, layer: 'operations', requires: ['staff', 'checks'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'when old checks were put away, and what the kitchen\'s stock was then' },
  facts: { 'past.cut': { authority: 'hub-only', validate: vCut, doc: 'Checks that ended before a time are put away. payload {cut, at, shelf: [{thing, on, counted, cents?, micro?}], left: [{item, left, got?}]}.' } }
});
module.exports = { PAST: PAST, AGG: AGG, INC: INC, fold: fold, since: since, idOf: idOf };

});
__def("modules/gifts.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js","./checks":"modules/checks.js","../core/staff":"core/staff.js","./cards":"modules/cards.js"}, function (module, exports, require) {
'use strict';
/* @facts @module @money @card — GIFT CARDS (facts/modules/gifts.js). What is on a gift card is the guest's money, which the restaurant holds until it is spent: selling one is not a sale, has no tax, and counts
   in no sum of food and drink. It is a sale on the day the guest eats.

     gift.load    a card is handed out: a line on a check that was paid, and the number it stands for from now on. Handed out again with the same number, a card gets more on it
     gift.use     so much of a card pays a check. The hub looks at what is on it, so two registers never spend the same dollar. The check's own payment (check.pay, how: gift) is taken only beside it
     gift.back    a payment goes back onto its card. The check's own refund (check.refund) is taken only beside it
     gift.off     a card's sale is undone: what the line put on it comes off, so the line can be taken off the check
     gift.add     a manager puts something on a card, or takes it off: for a guest who was let down, or to set a mistake right
     gift.move    a lost card: all that is on it goes to a new number, and the old one is worth nothing
     gift.bring   the cards of the system there was before, with what is on each

   THE NUMBER OF A CARD IS MONEY: whoever knows it can spend it. So it is never written down here. What is kept is a slow sum of it (idOf), by which it is found again when somebody brings it, and its last four
   places. A card has no end and no fees.
   These facts stay at hand for good: a check is put away after five weeks (facts/past.js), and what is on a card must still be known in ten years. So nothing here is worked out from a check. */
const { defineModule } = require('./define'), incfold = require('../core/incfold'), C = require('./checks'), K = require('../core/staff');
const AGG = 'gifts', MOST = 200000, LEAST = 100, BIG = 1000000, MANY = 1000, SALT = 'c05705b19c8d4f2ea6f0676966746361', ROUNDS = 20000, LONG = 14;   /* LONG: fewer places than this can be worked out from the sum. MOST: at once onto one card, $2,000. BIG: on one that is brought in */
/* @facts @validate — the small checks every fact here needs */
const isId = function (v) { return typeof v === 'string' && /^[\w-]{1,64}$/.test(v); }, isGift = function (v) { return typeof v === 'string' && /^[0-9a-f]{32}$/.test(v); }, isLast = function (v) { return typeof v === 'string' && /^[0-9A-Z]{4}$/.test(v); }, whole = function (v, most) { return Number.isSafeInteger(v) && v >= 0 && v <= most; }, text = function (v) { return typeof v === 'string' && v.length <= 200 && v.trim().length > 0; };
const WHY = { id: 'an id names it', gift: 'gift is the sum of a card\'s number, never the number', last: 'last is the last four places of the number', cents: 'it is whole cents, and something', tip: 'the tip is whole cents', practice: 'practice is true, or left out', why: 'say why', had: 'had is whole cents', more: 'it is whole cents, up to $2,000 more or less' };
const IS = { id: isId, gift: isGift, last: isLast, cents: function (v) { return whole(v, 1e7) && v > 0; }, tip: function (v) { return whole(v, 1e7); }, practice: function (v) { return v === undefined || v === true; }, why: text, had: function (v) { return whole(v, 2e7); }, more: function (v) { return Number.isSafeInteger(v) && v !== 0 && Math.abs(v) <= MOST; } };
/* @facts @validate — a payload with only these fields, each of its kind */
function shape(kinds, also) { return function (p) { if (!p || typeof p !== 'object' || Array.isArray(p)) return 'the payload is an object'; for (const k of Object.keys(kinds)) if (!IS[kinds[k]](p[k])) return k + ': ' + WHY[kinds[k]]; const x = Object.keys(p).find(function (k) { return !kinds[k]; }); return x ? 'nobody knows what ' + x + ' is' : also ? also(p) : null; }; }
/* @facts @validate @import — a list of cards, each once */
function vBring(p) { if (!p || typeof p !== 'object' || Array.isArray(p)) return 'the payload is an object'; if (!isId(p.bring)) return 'bring names this list'; if (Object.keys(p).length !== 2 || !Array.isArray(p.cards) || !p.cards.length || p.cards.length > MANY) return 'cards is a list of up to ' + MANY; const at = new Set(); for (const c of p.cards) { if (!c || typeof c !== 'object' || Object.keys(c).sort().join() !== 'cents,gift,last' || !isGift(c.gift) || !isLast(c.last) || !whole(c.cents, BIG) || !c.cents) return 'each card is its sum, its last four places, and what is on it, up to $10,000'; if (at.has(c.gift)) return 'a card is in the list twice'; at.add(c.gift); } return null; }

const INC = {
  init: function () { return { cards: new Map(), to: new Map(), from: new Map(), lines: new Map(), uses: new Map(), done: new Set(), n: 0 }; },
  /* @facts @fold @money — one fact onto its card. Each counts once by its own name, whatever order they come in */
  step: function (s, e) {
    const p = e.payload, who = e.actor == null ? null : String(e.actor), once = function (k) { if (s.done.has(k)) return false; s.done.add(k); return true; }; s.n++;
    const card = function (id, last) { let c = s.cards.get(id); if (!c) s.cards.set(id, c = { gift: id, last: last || '', practice: false, log: [] }); if (last) c.last = last; return c; }, log = function (c, kind, cents, more) { c.log.push(Object.assign({ kind: kind, cents: cents, at: e.at, by: who, check: p.check || null, why: p.why || '' }, more)); };
    if (e.type === 'gift.load') { if (!once('load ' + p.load)) return; const c = card(p.gift, p.last); if (p.practice) c.practice = true; log(c, 'load', p.cents, { line: p.line }); s.lines.set(p.line, { gift: p.gift, last: p.last, cents: p.cents, load: p.load, practice: !!p.practice }); }
    else if (e.type === 'gift.off') { const l = s.lines.get(p.line); if (!l || l.load !== p.load || !once('off ' + p.load)) return; s.lines.delete(p.line); log(card(l.gift), 'off', -l.cents); }
    else if (e.type === 'gift.use') { if (!once('use ' + p.pay)) return; log(card(p.gift), 'use', -(p.cents + p.tip), { tip: p.tip, pay: p.pay }); s.uses.set(p.pay, { pay: p.pay, gift: p.gift, check: p.check, cents: p.cents, tip: p.tip, practice: !!p.practice, backs: new Map() }); }
    else if (e.type === 'gift.back') { const u = s.uses.get(p.pay); if (!u || !once('back ' + p.refund)) return; u.backs.set(p.refund, { cents: p.cents, tip: p.tip }); log(card(u.gift), 'back', p.cents + p.tip); }
    else if (e.type === 'gift.add') { if (once('add ' + p.add)) log(card(p.gift, p.last), 'add', p.cents); }
    else if (e.type === 'gift.move') { if (s.to.has(p.gift)) return; s.to.set(p.gift, p.to); s.from.set(p.to, (s.from.get(p.to) || []).concat(p.gift)); const c = card(p.to, p.last), o = card(p.gift); if (o.practice) c.practice = true; log(c, 'move', 0, { from: o.last }); }
    else if (e.type === 'gift.bring') { if (once('bring ' + p.bring)) p.cards.forEach(function (x) { log(card(x.gift, x.last), 'bring', x.cents); }); }
  },
  /* @facts @fold @money — cards (each that can be spent, with what is on it and all that happened to it), byId (also by a number that was replaced: then the card it is now, and gone: true), lines (which line of a check is on which card), uses (by payment), owed: what is on all of
     them together, without practice */
  view: function (s) {
    const cards = [], by = new Map(); let owed = 0; s.cards.forEach(function (c, id) { if (s.to.has(id)) return; const o = one(s, id); cards.push(o); by.set(id, o); if (!o.practice) owed += o.cents; });
    s.to.forEach(function (x, id) { by.set(id, one(s, id)); }); return { cards: cards, byId: by, lines: s.lines, uses: s.uses, owed: owed, n: s.n };
  }
};
/* @facts @fold @money — one card with all that came to it, also from the cards it took the place of. A number that was replaced gives the card it is now, and gone: true. Nothing for a number nobody has */
function one(s, id) {
  let top = id; for (let i = 0; s.to.has(top) && i < 1000; i++) top = s.to.get(top); const own = s.cards.get(top); if (!own) return undefined; const all = [top]; for (let i = 0; i < all.length && all.length < 1000; i++) all.push.apply(all, s.from.get(all[i]) || []);
  const log = all.length === 1 ? own.log.slice() : [].concat.apply([], all.map(function (k) { return s.cards.get(k).log; })).sort(function (a, b) { return a.at - b.at; }), o = { gift: top, last: own.last, practice: own.practice, cents: log.reduce(function (n, x) { return n + x.cents; }, 0), at: log.length ? log[0].at : 0, lately: log.length ? log[log.length - 1].at : 0, log: log }; if (top !== id) o.gone = true; return o;
}
/* @facts @fold @money — the cards from their facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

/* ---------- what the hub looks at before it takes one ---------- */
const seen = new WeakMap(), stage = new WeakMap();
/* @facts @hub @money — a copy of what is known, to go on from without touching it */
function copy(s) { const m = function (x, f) { return new Map(Array.from(x, function (kv) { return [kv[0], f(kv[1])]; })); }; return { cards: m(s.cards, function (c) { return Object.assign({}, c, { log: c.log.slice() }); }), to: new Map(s.to), from: new Map(s.from), lines: new Map(s.lines), uses: m(s.uses, function (u) { return Object.assign({}, u, { backs: new Map(u.backs) }); }), done: new Set(s.done), n: s.n }; }
/* @facts @hub @money — the cards as the hub knows them, with this send's own facts on top: {get(id): a card, lines, uses, done}. Every fact is read once: what the hub holds, and then each of this send */
function known(held) {
  const ours = function (e) { return e.aggregate === AGG; }; let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, s: INC.init() }); for (; b.n < held.master.length; b.n++) if (ours(held.master[b.n])) INC.step(b.s, held.master[b.n]); let s = b.s;
  if (held.staged.some(ours)) { let k = stage.get(held.staged); if (!k || k.b !== b || k.at !== b.n || k.n > held.staged.length) stage.set(held.staged, k = { b: b, at: b.n, n: 0, s: copy(b.s) }); for (; k.n < held.staged.length; k.n++) if (ours(held.staged[k.n])) INC.step(k.s, held.staged[k.n]); s = k.s; }
  return { get: function (id) { return one(s, id); }, lines: s.lines, uses: s.uses, done: s.done };
}
/* @facts @hub @order — one check as the hub knows it at this moment, with its sums: read from its own facts, and those of every check lines came from */
function checkOf(held, id) { const all = held.master.concat(held.staged).filter(function (e) { return e.aggregate === C.AGG; }), ids = new Set([id]); for (let n = -1; n !== ids.size;) { n = ids.size; all.forEach(function (e) { if (e.type === 'check.move' && (ids.has(e.payload.id) || ids.has(e.payload.to))) { ids.add(e.payload.id); ids.add(e.payload.to); } }); } return C.fold(all.filter(function (e) { return ids.has(e.payload.id) || ids.has(e.payload.to); })).byId.get(id) || null; }
/* @money — cents as people write them */
const usd = function (n) { return '$' + Math.floor(n / 100) + '.' + String(n % 100).padStart(2, '0'); };
/* @facts @money — whether money of practice is in what was paid on a check, and did not go back */
function toy(c) { return c.pays.some(function (p) { return p.practice && c.refunds.reduce(function (n, r) { return r.pay === p.pay ? n - r.cents - r.tip : n; }, p.cents + p.tip) > 0; }); }
/* @facts @money — why no gift card of a check is handed out now: null when it is paid for. Money that is owed back to the guest may still be there */
function unpaid(c) { return !c.pays.length || c.sums.due || c.sums.paid < c.sums.gifts ? 'the check is not paid' : null; }
/* @facts @money — what of a payment with a gift card did not go back yet: {cents, tip, had} */
function left(u) { const o = { cents: u.cents, tip: u.tip, had: 0 }; u.backs.forEach(function (b) { o.cents -= b.cents; o.tip -= b.tip; o.had += b.cents + b.tip; }); return o; }
const NO = 'there is no gift card with that number', OLD = 'that card was replaced by a new one';
const RULES = {
  load: function (p, who, staff, e, held) { const v = known(held), c = checkOf(held, p.check), x = c && c.lines.find(function (y) { return y.line === p.line; }), g = v.get(p.gift); return !x || !x.gift || x.off ? 'there is no such gift card on that check' : v.lines.has(p.line) ? 'that gift card was handed out already' : x.cents !== p.cents ? 'that is not what was paid for it' : v.done.has('load ' + p.load) ? 'that is written down already' : (held.again ? c.pays.reduce(function (n, y) { return n + y.cents; }, 0) < c.sums.gifts && 'the check is not paid' : unpaid(c) || (c.sums.paid - require('./cards').goingBack(held, p.check) < c.sums.gifts ? 'the money for it is on its way back to a card at this moment. Wait until that is over' : null)) || ( toy(c) !== !!p.practice ? 'practice money and real money do not go together' : g && g.gone ? OLD : g && g.practice !== !!p.practice ? 'that card has ' + (g.practice ? 'practice' : 'real') + ' money on it' : null); },
  use: function (p, who, staff, e, held) { const v = known(held), g = v.get(p.gift), c = checkOf(held, p.check); return !g ? NO : g.gone ? OLD : v.uses.has(p.pay) || C.hasPay(held, p.check, p.pay) ? 'that payment is written down already' : g.practice !== !!p.practice ? 'that card has ' + (g.practice ? 'practice' : 'real') + ' money on it' : g.cents < p.cents + p.tip ? 'only ' + usd(g.cents) + ' is on that card' : !c ? 'there is no such check' : c.lines.some(function (x) { return x.gift && !x.off; }) ? 'a gift card does not pay for a gift card' : !held.again && c.sums.due < p.cents ? 'somebody took a payment a moment ago: ' + usd(c.sums.due) + ' is left to pay' : require('./cards').charging(held, p.check) ? 'a card is being charged for that check at this moment. Wait until that is over' : null; },
  back: function (p, who, staff, e, held) { const u = known(held).uses.get(p.pay), l = u && left(u); return !u || u.check !== p.check || !C.hasPay(held, p.check, p.pay) ? 'there is no such payment' : u.backs.has(p.refund) ? 'that refund is written down already' : p.had !== l.had ? 'somebody gave money back on that payment a moment ago. Look at it again' : p.cents > l.cents || p.tip > l.tip ? 'that is more than is left of that payment' : null; },
  off: function (p, who, staff, e, held) { const v = known(held), l = v.lines.get(p.line), g = l && v.get(l.gift); return !l || l.load !== p.load ? 'that gift card was not handed out' : g.cents < l.cents ? 'some of it was spent: only ' + usd(Math.max(0, g.cents)) + ' is on that card' : null; },
  add: function (p, who, staff, e, held) { const v = known(held), g = v.get(p.gift); return v.done.has('add ' + p.add) ? 'that is written down already' : !g ? (p.cents < 0 ? NO : null) : g.gone ? OLD : g.practice ? 'that card has practice money on it' : g.cents + p.cents < 0 ? 'only ' + usd(g.cents) + ' is on that card' : null; },
  move: function (p, who, staff, e, held) { const v = known(held), g = v.get(p.gift); return !g ? NO : g.gone ? OLD : !!v.get(p.to) ? 'the new number is a gift card already' : null; },
  bring: function (p, who, staff, e, held) { const v = known(held), n = p.cards.filter(function (c) { return !!v.get(c.gift); }).length; return v.done.has('bring ' + p.bring) ? 'that list was brought in already' : n ? n + ' of these cards are here already' : null; }
};
/* @facts @hub @money — why the check's own payment with a gift card cannot be: it goes only with what came off the card, to the cent */
function payNo(held, p) { const u = known(held).uses.get(p.pay); return u && u.check === p.id && u.cents === p.cents && u.tip === p.tip && u.practice === !!p.practice ? null : 'nothing came off a gift card for that payment'; }
/* @facts @hub @refund — the same for a refund on the check: it goes only with what went back onto the card */
function backNo(held, p) { const u = known(held).uses.get(p.pay), b = u && u.check === p.id && u.backs.get(p.refund); return b && b.cents === p.cents && b.tip === p.tip ? null : 'nothing went back onto the gift card for that refund'; }
/* @facts @hub @order — whether a line of a check is a gift card that somebody has in their hand */
function handed(held, line) { return known(held).lines.has(line); }

/* ---------- the number ---------- */
/* @card @parse — a number as it was typed, scanned or swiped: capital letters and digits without spaces or dashes. Empty when it is none: fewer than eight places could be guessed */
function clean(t) { const s = String(t == null ? '' : t).trim(), m = /^%?[^;]*;(\d{8,32})=?[^?]*\?/.exec(s), n = (m ? m[1] : s).replace(/[\s-]/g, '').toUpperCase(); return /^[0-9A-Z]{8,32}$/.test(n) ? n : ''; }
/* @card @validate — the check digit of payment cards, and ours */
function luhn(n) { let sum = 0; for (let i = 0; i < n.length; i++) { let d = +n[n.length - 1 - i]; if (i % 2) { d *= 2; if (d > 9) d -= 9; } sum += d; } return sum % 10 === 0; }
/* @card — whether a number is one of a credit or debit card: those have no place here, and nothing of them is kept */
function bank(n) { return /^(4\d{12}(\d{3}){0,2}|5[1-5]\d{14}|2(22[1-9]|2[3-9]\d|[3-6]\d\d|7[01]\d|720)\d{12}|3[47]\d{13}|3[0689]\d{12}|35\d{14}|6(011|5\d\d|4[4-9]\d)\d{12})$/.test(n) && luhn(n); }
/* @card @identity — a new number nobody can guess: sixteen digits, the first a 9, as no credit card has, the last a check digit */
function make(random) { const r = random || function (b) { return globalThis.crypto.getRandomValues(b); }; let n = '9'; while (n.length < 15) { const b = r(new Uint8Array(24)); for (let i = 0; i < b.length && n.length < 15; i++) if (b[i] < 250) n += b[i] % 10; } return n + '0123456789'.split('').find(function (d) { return luhn(n + d); }); }
/* @card @render — a number in fours, to read out or type */
function shown(n) { return n.replace(/(.{4})(?=.)/g, '$1 '); }
/* @card @identity — the slow sum a card is kept under. Everybody's hub makes the same one, so the card is found by its number alone */
async function idOf(n) { return (await K.pinHash(n, SALT, ROUNDS)).slice(0, 32); }
/* @card @identity — the same at once, where there is no waiting (the practice restaurant's sample days, the proofs) */
function idNow(n) { return K.pinHashSync(n, SALT, ROUNDS).slice(0, 32); }
/* @card @import @parse — cards out of a spreadsheet saved as CSV, or pasted: {cards: [{number, cents}], bad: [words], shop: words when the list itself looks wrong}. The columns are found by their names, or else by what is in them */
function readList(t) {
  const rows = String(t || '').replace(String.fromCharCode(0xFEFF), '').split(/\r?\n/).filter(function (l) { return l.trim(); }).map(function (l) { const out = [], by = l.indexOf('\t') >= 0 ? '\t' : l.indexOf(',') >= 0 || l.indexOf(';') < 0 ? ',' : ';'; let cell = '', q = false; for (let i = 0; i < l.length; i++) { const ch = l[i]; if (ch === '"') { if (q && l[i + 1] === '"') { cell += '"'; i++; } else q = !q; } else if (ch === by && !q) { out.push(cell.trim()); cell = ''; } else cell += ch; } out.push(cell.trim()); return out; }), bad = [], cards = [], at = new Map();
  const num = function (x) { return clean(String(x || '').replace(/^[='"]+|["']+$/g, '')); }, money = function (x) { const m = /^\$?\s*(\d{1,3}(?:,\d{3})+|\d{1,7})(?:\.(\d{1,2}))?$/.exec(String(x || '').trim()); return m ? +m[1].replace(/,/g, '') * 100 + +((m[2] || '') + '00').slice(0, 2) : null; }; if (!rows.length) return { cards: [], bad: [], shop: '' };
  let head = rows[0].map(function (x) { return x.toLowerCase(); }), a = head.findIndex(function (x) { return /^(gift )?(card )?(number|no\.?|#|code)$|card (number|code|#|no)/.test(x); }), b = head.findIndex(function (x) { return /balance|remaining|left/.test(x); }); if (b < 0) b = head.findIndex(function (x) { return /amount|value/.test(x); }); const named = a >= 0 && b >= 0;
  if (!named) { const body = rows.find(function (r) { return r.some(num) && r.some(function (x) { return money(x) !== null; }); }); a = body ? body.findIndex(function (x) { return num(x) && (x.replace(/\D/g, '').length >= 8); }) : -1; b = body ? body.findIndex(function (x, i) { return i !== a && money(x) !== null; }) : -1; }
  if (a < 0 || b < 0) return { cards: [], bad: [], shop: 'No column with card numbers and one with what is on them was found. The first line should name them: Card number, Balance.' };
  rows.forEach(function (r, i) { if (named && !i) return; const n = num(r[a]), m = money(r[b]), w = 'Line ' + (i + 1) + ': '; if (!named && !i && !n && m === null) return; if (/^\d(\.\d+)?E\+?\d+$/i.test(r[a] || '')) { bad.push(w + 'the spreadsheet shortened the number. Make that column text, then save it again.'); return; } if (!n) { bad.push(w + (r[a] ? 'that number has fewer than 8 places, or something else in it.' : 'no number.')); return; } if (m === null) { bad.push(w + 'what is on it is not an amount.'); return; } if (!m) return; if (m > BIG) { bad.push(w + 'more than $10,000 is not taken.'); return; } if (at.has(n)) { bad.push(w + 'the same card as in line ' + at.get(n) + '.'); return; } at.set(n, i + 1); cards.push({ number: n, cents: m }); });
  const long = cards.filter(function (c) { return /^\d{16,}$/.test(c.number); }); return { cards: cards, bad: bad, shop: long.length >= 5 && long.every(function (c) { return /0$/.test(c.number); }) ? 'Every number ends in 0. A spreadsheet does that to long numbers: it forgets the last places. Make that column text when you open the file, or paste the file as it came.' : '' };
}

/* @facts @permission — what needs a manager's right, and their PIN */
const boss = function (right) { return { authority: 'needs:' + right, pin: true }; }, own = { authority: 'self', self: 'by' };
const GIFTS = defineModule({
  name: 'gifts', version: 1, layer: 'operations', requires: ['staff', 'checks', 'cards'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'gift cards: what was put on each and what was spent' },
  facts: {
    'gift.load': Object.assign({ validate: shape({ gift: 'gift', last: 'last', load: 'id', by: 'id', check: 'id', line: 'id', cents: 'cents', practice: 'practice' }), rule: RULES.load, doc: 'A gift card that was paid for is handed out. payload {gift, last, load, by, check, line, cents, practice?}. gift: the sum of its number, never the number.' }, own),
    'gift.use': Object.assign({ validate: shape({ gift: 'gift', pay: 'id', by: 'id', check: 'id', cents: 'cents', tip: 'tip', practice: 'practice' }), rule: RULES.use, doc: 'So much of a card pays a check. payload {gift, pay, by, check, cents, tip, practice?}. The check.pay with the same number goes right after it.' }, own),
    'gift.back': Object.assign({ validate: shape({ pay: 'id', refund: 'id', check: 'id', cents: 'tip', tip: 'tip', had: 'had' }, function (p) { return p.cents + p.tip ? null : 'something goes back'; }), rule: RULES.back, doc: 'A payment goes back onto its card. payload {pay, refund, check, cents, tip, had}. The check.refund with the same number goes right after it.' }, boss('void')),
    'gift.off': Object.assign({ validate: shape({ line: 'id', load: 'id', why: 'why' }), rule: RULES.off, doc: 'The sale of a card is undone. payload {line, load, why}.' }, boss('void')),
    'gift.add': Object.assign({ validate: shape({ gift: 'gift', last: 'last', add: 'id', cents: 'more', why: 'why' }), rule: RULES.add, doc: 'A manager puts something on a card, or takes it off. payload {gift, last, add, cents, why}. cents: less than nothing takes it off.' }, boss('adjust')),
    'gift.move': Object.assign({ validate: shape({ gift: 'gift', to: 'gift', last: 'last', why: 'why' }, function (p) { return p.gift === p.to ? 'the new number is another one' : null; }), rule: RULES.move, doc: 'All that is on a card goes to a new number. payload {gift, to, last, why}.' }, boss('adjust')),
    'gift.bring': Object.assign({ validate: vBring, rule: RULES.bring, doc: 'The cards of the system there was before. payload {bring, cards: [{gift, last, cents}]}.' }, boss('settings'))
  }
});
module.exports = { GIFTS: GIFTS, AGG: AGG, INC: INC, fold: fold, MOST: MOST, LEAST: LEAST, MANY: MANY, LONG: LONG, left: left, toy: toy, unpaid: unpaid, checkOf: checkOf, payNo: payNo, backNo: backNo, handed: handed, clean: clean, bank: bank, make: make, shown: shown, idOf: idOf, idNow: idNow, readList: readList };

});
G.CustomPOSFacts = { station: __load("core/station.js"), sync: __load("sync/sync.js"), http: __load("sync/http.js"), browserStore: __load("store/browser.js"), registry: __load("core/registry.js"), event: __load("core/event.js"), hlc: __load("core/hlc.js"), incfold: __load("core/incfold.js"), log: __load("core/log.js"), timeclock: __load("aggregates/timeclock.js"), modules: __load("modules/define.js"), staff: __load("modules/staff.js"), clock: __load("modules/timeclock.js"), settings: __load("modules/settings.js"), board: __load("modules/board.js"), lots: __load("modules/lots.js"), merchants: __load("modules/merchants.js"), record: __load("station/record.js"), views: __load("station/views.js"), sale: __load("modules/sale.js"), gifts: __load("modules/gifts.js"), asks: __load("modules/asks.js"), menutext: __load("modules/menutext.js"), past: __load("modules/past.js"), paper: __load("modules/paper.js"), print: __load("modules/print.js"), online: __load("modules/online.js"), tips: __load("modules/tips.js"), floor: __load("modules/floor.js"), till: __load("modules/till.js"), cards: __load("modules/cards.js"), stock: __load("modules/stock.js"), schedule: __load("modules/schedule.js"), menu: __load("modules/menu.js"), checks: __load("modules/checks.js"), refused: __load("modules/refused.js") };
})(typeof globalThis !== "undefined" ? globalThis : this);
