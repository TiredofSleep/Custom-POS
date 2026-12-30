'use strict';
/* @print @station — GETTING IT ONTO PAPER (facts/print/send.js). Every answer is one of three: ok, it came out as far as anybody can tell · no, nothing came out, and why · unknown, it may have come out.
   A network printer is asked before and after: no paper, an open cover and a printer that was switched off are said in words. One that does not answer questions is taken at its word */
const net = require('net'), fs = require('fs'), os = require('os'), path = require('path'), { execFile } = require('child_process');
/* @print @error — what is wrong with a printer, by its own two answers (is it ready, has it paper); empty when nothing is */
function wrong(a) { return a.length < 2 ? '' : a[0] & 4 ? 'its cover is open' : (a[1] & 96) || (a[0] & 32) ? 'it has no paper' : a[0] & 64 ? 'it reports an error. Switch it off and on' : ''; }
/* @print — a printer in the network. o: {host, port, wait: how long the paper may take, and for the proofs call, ask, bye}. Its answers to the first question and to the last look different, so one that comes late is never
   taken for the other */
function network(o, data) {
  return new Promise(function (ok) {
    let step = 'call', over = false, skip = 0, t = null; const first = [], s = net.connect({ host: o.host, port: o.port }), end = function (state, why) { if (over) return; over = true; clearTimeout(t); s.destroy(); ok({ state: state, why: why || '' }); }, later = function (ms, fn) { clearTimeout(t); t = setTimeout(fn, ms); };
    const patient = function () { later(o.wait || 20000, function () { end('unknown', 'the printer took it and did not say that it came out'); }); }, write = function () { step = 'print'; s.write(Buffer.concat([data, Buffer.from([29, 114, 1])]), function () { if (over) return; step = 'after'; if (first.length) patient(); else later(o.bye || 3000, function () { step = 'bye'; s.end(); later(1000, function () { end('ok'); }); }); }); };
    later(o.call || 4000, function () { end('no', 'no printer answers at ' + o.host); });
    s.on('connect', function () { step = 'ask'; s.setNoDelay(true); s.write(Buffer.from([16, 4, 2, 16, 4, 4])); later(o.ask || 900, write); });   /* what is wrong, and the paper: answered at once, also by a printer that cannot print */
    s.on('data', function (d) {
      for (const b of d) { if (over) return; if (skip) { skip--; continue; } if ((b & 147) === 16) { skip = 3; continue; }   /* its state, told by itself in four bytes */ if ((b & 147) !== 18) { if (step !== 'ask') { const w = wrong(first) || ((b & 12) === 12 ? 'it has no paper' : ''); end(w ? 'unknown' : 'ok', w); } continue; }
        first.push(b); const w = wrong(first); if (w) end(step === 'ask' ? 'no' : 'unknown', w); else if (step === 'ask') { if (first.length >= 2) write(); } else if (step === 'after') patient(); }
    });
    s.on('error', function (e) { end(step === 'call' || step === 'ask' ? 'no' : 'unknown', step === 'call' ? 'no printer answers at ' + o.host : 'the connection to the printer broke (' + (e.code || 'error') + ')'); }); s.on('close', function () { const quiet = step === 'bye' || (step === 'after' && !first.length); end(quiet ? 'ok' : step === 'call' || step === 'ask' ? 'no' : 'unknown', quiet ? '' : 'the printer hung up'); });
  });
}
/* @print — a printer this computer has itself, by its name there: on Windows the name it is shared under. o: {share}. The computer keeps it in line when the printer is off, so ok means handed over */
function local(o, data, run) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'print-')), file = path.join(dir, 'page.bin'); fs.writeFileSync(file, data); const win = process.platform === 'win32';
  return new Promise(function (ok) { (run || execFile)(win ? 'cmd.exe' : 'lp', win ? ['/d', '/c', 'copy', '/b', file, '\\\\localhost\\' + o.share] : ['-d', o.share, '-o', 'raw', '--', file], { timeout: 15000, windowsHide: true }, function (e) { fs.rmSync(dir, { recursive: true, force: true }); ok(!e ? { state: 'ok', why: '' } : e.killed ? { state: 'unknown', why: 'this computer did not say whether it printed' } : { state: 'no', why: 'this computer has no printer called ' + o.share + ', or cannot print on it' }); }); });
}
/* @print — sends a page to a printer as it is set up */
function send(p, data) { return p.host ? network({ host: p.host, port: p.port }, data) : p.share ? local({ share: p.share }, data) : Promise.resolve({ state: 'no', why: 'nobody said yet where this printer is' }); }
module.exports = { send: send, network: network, local: local };
