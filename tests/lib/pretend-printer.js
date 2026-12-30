/* @proof @print — a receipt printer for the proofs, on this computer: it listens and answers as a real one does (tests/restaurant-printers.js, facts/test/print.test.js) */
'use strict';
const net = require('net');
/* @proof @print — a printer that is not there. mode: ok, mute (never answers), nopaper, open, cut (hangs up in the middle of a page), silent (takes it and does not say that it came out). pages: what came out, as words */
async function printer() {
  const d = { mode: 'ok', pages: [], calls: 0, cuts: 0 }, srv = net.createServer(function (s) { d.calls++; let b = Buffer.alloc(0), asked = false; s.on('error', function () {}); s.on('close', function () { b = Buffer.alloc(0); }); const out = function (x) { d.pages.push(x.toString('latin1').replace(/\x1b@|\x1b[tEa][\s\S]|\x1d[!B][\s\S]|\x1dVB\x00/g, '')); };
    s.on('data', function (x) { b = Buffer.concat([b, x]); if (!asked && b.length >= 6 && b[0] === 16) { asked = true; b = b.subarray(6); if (d.mode !== 'mute') s.write(Buffer.from([d.mode === 'open' ? 0x16 : 0x12, d.mode === 'nopaper' ? 0x72 : 0x12])); } if (d.mode === 'cut' && b.length) { d.cuts++; s.destroy(); return; } if (b.length > 3 && b.subarray(-3).equals(Buffer.from([29, 114, 1]))) { out(b.subarray(0, -3)); b = Buffer.alloc(0); if (d.mode !== 'silent') s.write(Buffer.from([0])); } }); s.on('end', function () { if (b.length) out(b); s.end(); }); });
  for (let p = 9100 + Math.floor(Math.random() * 90), i = 0; i < 100; i++, p = 9100 + (p - 9099) % 100) { const ok = await new Promise(function (r) { srv.once('error', function () { r(false); }); srv.listen(p, '127.0.0.1', function () { r(true); }); }); if (ok) { d.port = p; break; } } d.close = function () { return new Promise(function (r) { srv.close(r); }); }; return d;
}
module.exports = { printer: printer };
