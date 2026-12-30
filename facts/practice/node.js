'use strict';
/* @demo @hub — what Node gives the hub's server, for a server that runs inside a web page (facts/practice/build.js): bytes, hashes, a web server that is only a function, and a disk that is not there.
   The practice restaurant runs the real facts/server.js on these, so it keeps the same rules as a real shop's hub. Nothing here is used by a real hub */
const S = require('../station/crypto-shim');
/* @demo — bytes that can say themselves as text, as Node's Buffer does. Only what the server uses */
class Bytes extends Uint8Array {
  toString(enc) { if (enc === 'hex') return Array.from(this, function (b) { return b.toString(16).padStart(2, '0'); }).join(''); return new TextDecoder().decode(this); }
}
/* @demo — text (utf8 or hex), a list or other bytes, as Bytes */
function from(v, enc) { if (typeof v !== 'string') return new Bytes(v); if (enc === 'hex') return new Bytes((v.match(/../g) || []).map(function (h) { return parseInt(h, 16); })); return new Bytes(new TextEncoder().encode(v)); }
/* @demo — several pieces as one */
function concat(list) { const out = new Bytes(list.reduce(function (n, b) { return n + b.length; }, 0)); let at = 0; list.forEach(function (b) { out.set(b, at); at += b.length; }); return out; }
const Buf = { from: from, concat: concat, byteLength: function (t) { return typeof t === 'string' ? new TextEncoder().encode(t).length : t.length; } };
/* @demo — what one hash gives: words in hex, or the bytes */
function out(bytes, enc) { const hex = S.sha256hex(bytes); return enc === 'hex' ? hex : from(hex, 'hex'); }
/* @demo — SHA-256 of what it was given, as Node's createHash */
function createHash(alg) { if (String(alg).toLowerCase() !== 'sha256') throw new Error('only sha256 here'); const parts = [], h = { update: function (v) { parts.push(typeof v === 'string' ? from(v) : v); return h; }, digest: function (enc) { return out(parts.length === 1 ? parts[0] : concat(parts), enc); } }; return h; }
/* @demo @permission — HMAC-SHA-256, as Node's createHmac: what signs a PIN pass */
function createHmac(alg, key) {
  let k = typeof key === 'string' ? from(key) : from(key); if (k.length > 64) k = createHash(alg).update(k).digest(); const pad = function (x) { const b = new Bytes(64).fill(x); k.forEach(function (v, i) { b[i] ^= v; }); return b; }, inner = createHash(alg).update(pad(0x36)), h = { update: function (v) { inner.update(v); return h; }, digest: function (enc) { return createHash(alg).update(pad(0x5c)).update(inner.digest()).digest(enc); } }; return h;
}
/* @demo @permission — whether two of the same length are the same */
function timingSafeEqual(a, b) { if (a.length !== b.length) throw new Error('two lengths'); let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; }
/* @demo — bytes nobody can guess */
function randomBytes(n) { return globalThis.crypto.getRandomValues(new Bytes(n)); }
/* @demo — what there is nothing to do for, and what cannot be done */
const nothing = function () { return undefined; }, noDisk = function () { throw new Error('there is no disk in a web page'); };
/* @demo @hub — a web server that listens to nobody: `answer` hands it one request and gives back what it said */
function createServer(handler) {
  return { once: nothing, on: nothing, address: function () { return { port: 0 }; }, listen: function (port, host, ready) { setTimeout(ready, 0); }, close: function (done) { if (done) setTimeout(done, 0); }, closeAllConnections: nothing,
    /* @demo @hub — one request {method, url, headers, body, from}: a promise of {status, headers, text} */
    answer: function (q) { return new Promise(function (ok) {
      const heads = {}, on = {}, res = { headersSent: false, on: nothing, setHeader: function (k, v) { heads[k.toLowerCase()] = String(v); }, writeHead: function (code, h) { res.headersSent = true; res.code = code; Object.keys(h || {}).forEach(function (k) { heads[k.toLowerCase()] = String(h[k]); }); }, end: function (t) { res.headersSent = true; ok({ status: res.code || 200, headers: heads, text: t == null ? '' : String(t) }); } };
      const socket = { remoteAddress: q.from || 'here', end: nothing, destroy: nothing }, headers = {}; Object.keys(q.headers || {}).forEach(function (k) { headers[k.toLowerCase()] = String(q.headers[k]); });
      const req = { method: q.method, url: q.url, headers: headers, socket: socket, setTimeout: nothing, destroy: nothing, on: function (n, f) { on[n] = f; return req; } }; handler(req, res);
      setTimeout(function () { if (q.body && on.data) on.data(from(q.body)); if (on.end) on.end(); }, 0);
    }); } };
}
const path = { sep: '/', join: function () { return Array.from(arguments).join('/'); }, resolve: function () { return Array.from(arguments).join('/'); }, dirname: function (p) { return String(p).replace(/\/[^/]*$/, ''); }, basename: function (p) { return String(p).split('/').pop(); }, relative: noDisk, isAbsolute: function (p) { return p[0] === '/'; } };
const fs = { existsSync: function () { return false; }, mkdirSync: noDisk, readFileSync: noDisk, writeFileSync: noDisk };
module.exports = { Buffer: Buf, crypto: { createHash: createHash, createHmac: createHmac, timingSafeEqual: timingSafeEqual, randomBytes: randomBytes }, http: { createServer: createServer }, path: path, fs: fs, process: { env: {} }, later: function (f) { return setTimeout(f, 0); } };
