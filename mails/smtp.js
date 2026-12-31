/* @hub @port — ONE E-MAIL, HANDED TO THE SHOP'S MAIL COMPANY (mails/smtp.js): it writes the letter as mail programs read it, and speaks SMTP, which every mail company understands, so a shop is tied to none.
   Nothing is said before the line is encrypted and the other end has proved its name: not the password, and not who the letter is for. How it ended is one of four:
     sent      the company took it
     no        it says never: about: 'address' (nobody can be reached there) or 'letter' (it does not take this letter, or this sender)
     later     it was not taken, so it is safe to try again; about: 'account' when the user name or the password is wrong, 'line' when nobody answered
     unknown   the line broke after the whole letter had left: it may have gone out, so it is not repeated
   When to try again and how often is mails.js. No dependencies. */
'use strict';
const net = require('net'), tls = require('tls'), crypto = require('crypto');
/* the ports where the line is encrypted from the first byte; on all others it is asked for (STARTTLS) */
const AT_ONCE = [443, 465, 2465, 8465];

/* @parse — words for one line of a header: no line breaks and nothing invisible, so nothing can begin a header of its own */
const oneLine = function (s) { return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').trim(); };
/* @render — a header's words as mail carries them: letters outside plain English go in small coded pieces */
function word(s, quoted) {
  const t = oneLine(s); if (/^[\x20-\x7e]*$/.test(t) && !/=\?/.test(t)) return quoted ? '"' + t.replace(/["\\]/g, '\\$&') + '"' : t;
  const out = []; let part = ''; Array.from(t).forEach(function (c) { if (Buffer.byteLength(part + c) > 42) { out.push(part); part = ''; } part += c; }); out.push(part); return out.map(function (p) { return '=?utf-8?B?' + Buffer.from(p).toString('base64') + '?='; }).join('\r\n ');
}
/* @render — a text as mail carries it (quoted-printable): no line over 76 letters */
function printable(s) {
  return String(s).replace(/\r\n?/g, '\n').split('\n').map(function (l) { const b = Buffer.from(l), out = []; let row = ''; for (let i = 0; i < b.length; i++) { const c = b[i], end = i === b.length - 1, x = c > 32 && c < 127 && c !== 61 || (c === 32 && !end) ? String.fromCharCode(c) : '=' + c.toString(16).toUpperCase().padStart(2, '0'); if (row.length + x.length > 75) { out.push(row + '='); row = ''; } row += x; } out.push(row); return out.join('\r\n'); }).join('\r\n');
}
/* @render @customer — the whole letter. m: {from, name, to, reply, subject, text, html, id, at}. The id is the same when it is tried again, so a company that got it twice can see that */
function compose(m) {
  const cut = 'part-' + crypto.randomBytes(9).toString('hex'), part = function (type, s) { return '--' + cut + '\r\nContent-Type: ' + type + '; charset=utf-8\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\n' + printable(s) + '\r\n'; };
  return ['From: ' + word(m.name, true) + ' <' + m.from + '>', 'To: <' + m.to + '>'].concat(m.reply ? ['Reply-To: <' + m.reply + '>'] : [], ['Subject: ' + word(String(m.subject).slice(0, 200)), 'Date: ' + new Date(m.at).toUTCString().replace('GMT', '+0000'), 'Message-ID: <' + m.id + '@' + m.from.split('@')[1] + '>', 'Auto-Submitted: auto-generated', 'X-Auto-Response-Suppress: All', 'MIME-Version: 1.0', 'Content-Type: multipart/alternative; boundary="' + cut + '"']).join('\r\n') +
    '\r\n\r\n' + part('text/plain', m.text) + part('text/html', m.html) + '--' + cut + '--\r\n';
}

/* @port — reads what the other end says, one whole answer at a time: {code, lines} */
function reader(sock) {
  let buf = '', lines = [], wait = null, gone = null, all = 0; const ready = [];
  const give = function () { if (!wait) return; if (ready.length) { const w = wait; wait = null; w.ok(ready.shift()); } else if (gone) { const w = wait; wait = null; w.no(gone); } };
  const data = function (c) { buf += c.toString('utf8'); all += c.length; if (buf.length > 65536 || all > 262144) { gone = new Error('it talks without end'); sock.destroy(); give(); return; } let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).replace(/\r$/, ''); buf = buf.slice(i + 1); const m = /^(\d{3})([ -]?)(.*)$/.exec(l); if (!m) { gone = new Error('it does not speak SMTP'); sock.destroy(); break; } lines.push(m[3]); if (m[2] !== '-') { ready.push({ code: +m[1], lines: lines }); lines = []; } } give(); };
  const over = function (e) { gone = gone || (e instanceof Error ? e : new Error('the line was cut')); give(); };
  sock.on('data', data); sock.on('error', over); sock.on('close', over); sock.on('end', over);
  return { next: function () { return new Promise(function (ok, no) { wait = { ok: ok, no: no }; give(); }); }, rest: function () { return buf.length + ready.length + lines.length; }, off: function () { sock.removeListener('data', data); sock.removeListener('error', over); sock.removeListener('close', over); sock.removeListener('end', over); sock.on('error', function () { /* the encrypted line says it */ }); } };
}
/* @port @error @permission — what the company said, short enough for a screen. Some repeat what they heard: the user name, the password, their coded forms (also the beginning of one) and the address are cut out of it */
function saying(cfg, to) {
  const b = function (s) { return Buffer.from(s).toString('base64'); }, u = String(cfg.user || ''), p = String(cfg.pass || ''), secret = [p, b(p), b('\0' + u + '\0' + p), b(u + '\0' + u + '\0' + p), b(u), u].filter(function (x) { return x.length > 3; });
  return function (r) { let t = oneLine(r.code + ' ' + r.lines.join(' ')); const low = function () { return t.toLowerCase(); }; secret.forEach(function (x) { const start = x.slice(0, 8).toLowerCase(); let i; while ((i = low().indexOf(start)) >= 0) { let e = i; while (e < t.length && (t[e] !== ' ' || e - i < x.length && low().slice(i, e + 1) === x.slice(0, e + 1 - i).toLowerCase())) e++; t = t.slice(0, i) + '\u2026' + t.slice(e); } }); t = t.split(' ').map(function (w) { return w.length > 5 && secret.some(function (x) { return x.toLowerCase().indexOf(w.toLowerCase()) >= 0; }) ? '\u2026' : w; }).join(' '); if (to) { let i; while ((i = low().indexOf(to.toLowerCase())) >= 0) t = t.slice(0, i) + '(address)' + t.slice(i + to.length); } return t.slice(0, 200); };
}
/* @hub @port — hands one letter over. cfg: {host, port, user, pass, timeoutMs, ca, atOnce, bare}; atOnce: encrypted from the first byte at a port that is not one of those; bare: a test speaks without encryption. m: {from, to, raw}; without to it only looks whether the company lets this shop in and sends for that address: {state: in} */
async function deliver(cfg, m) {
  let sock = null, r = null, left = false, over = false, mine = false; const said = saying(cfg, m.to), later = function (why, about) { return { state: 'later', about: about || (mine ? 'address' : 'line'), why: why }; };   /* mine: the company let the shop in and takes letters from it, so what goes wrong from here on is about this one alone */
  const timer = setTimeout(function () { over = true; if (sock) sock.destroy(new Error('no answer in time')); }, cfg.timeoutMs || 30000);
  /* @port — says one line, and gives the answer. The line itself never stands in an error */
  const say = async function (l) { sock.write(l + '\r\n'); return r.next(); };
  try {
    const secure = cfg.atOnce || AT_ONCE.indexOf(+cfg.port) >= 0, who = { host: cfg.host, port: +cfg.port, servername: net.isIP(cfg.host) ? undefined : cfg.host, ca: cfg.ca, minVersion: 'TLSv1.2' };
    sock = secure && !cfg.bare ? tls.connect(who) : net.connect({ host: cfg.host, port: +cfg.port }); r = reader(sock); const me = 'EHLO ' + (m.from.split('@')[1] || 'localhost'); let a = await r.next(); if (a.code !== 220) return later('The mail company is not ready: ' + said(a)); a = await say(me); if (a.code !== 250) return later('The mail company does not talk to this server: ' + said(a));
    if (!secure && !cfg.bare) {
      if (!a.lines.some(function (l) { return /^STARTTLS\b/i.test(l); })) return later('The mail company offers no encrypted line at port ' + cfg.port + ', so nothing was sent', 'account'); a = await say('STARTTLS'); if (a.code !== 220) return later('The line could not be encrypted: ' + said(a)); if (r.rest()) return later('The line could not be encrypted safely');   /* words slipped in before the encryption are nobody's */
      r.off(); const plain = sock; sock = tls.connect(Object.assign({}, who, { socket: plain })); r = reader(sock); a = await say(me); if (a.code !== 250) return later('The mail company does not talk to this server: ' + said(a));
    }
    if (cfg.user) {
      const ways = (a.lines.find(function (l) { return /^AUTH[ =]/i.test(l); }) || '').toUpperCase(), b = function (s) { return Buffer.from(s).toString('base64'); };
      if (/\bLOGIN\b/.test(ways) && !/\bPLAIN\b/.test(ways)) { a = await say('AUTH LOGIN'); if (a.code === 334) a = await say(b(cfg.user)); if (a.code === 334) a = await say(b(cfg.pass)); } else a = await say('AUTH PLAIN ' + b('\0' + cfg.user + '\0' + cfg.pass));
      if (a.code !== 235) return later(a.code >= 500 ? 'The mail company did not accept the user name or the password' : 'The mail company does not let us in now (' + a.code + ')', 'account');
    }
    a = await say('MAIL FROM:<' + m.from + '>'); if (a.code >= 500) return later('The mail company does not send for ' + m.from + ': ' + said(a), 'account'); if (a.code !== 250) return later('The mail company says not now: ' + said(a));
    if (!m.to) { sock.end('RSET\r\nQUIT\r\n'); return { state: 'in', why: '' }; }
    mine = true; a = await say('RCPT TO:<' + m.to + '>'); if (a.code >= 500) return { state: 'no', about: /\b5\.7\.|relay|verif|sender|domain not|limit|quota|suspend/i.test(said(a)) ? 'letter' : 'address', why: said(a) }; if (a.code !== 250 && a.code !== 251) return later('The mail company says not now: ' + said(a), 'address');
    a = await say('DATA'); if (a.code >= 500) return { state: 'no', about: 'letter', why: said(a) }; if (a.code !== 354) return later('The mail company says not now: ' + said(a));
    left = true; a = await say(m.raw.replace(/^\./gm, '..').replace(/\r\n$/, '') + '\r\n.'); sock.end('QUIT\r\n'); if (a.code >= 200 && a.code < 300) return { state: 'sent', why: '' }; return a.code >= 500 ? { state: 'no', about: 'letter', why: said(a) } : later('The mail company says not now: ' + said(a), 'address');
  } catch (e) {
    return left ? { state: 'unknown', why: 'The line broke after it had left, so it may or may not have gone out' } : later(over ? 'The mail company does not answer at ' + cfg.host + ', port ' + cfg.port : /certificate|self.signed|altname|issuer/i.test(e.message) ? 'The mail company could not prove its name, so nothing was sent: ' + oneLine(e.message).slice(0, 120) : 'The mail company cannot be reached at ' + cfg.host + ', port ' + cfg.port + ': ' + oneLine(e.code || e.message).slice(0, 80));
  } finally { clearTimeout(timer); if (sock) { const s = sock; setTimeout(function () { s.destroy(); }, 500).unref(); } }
}
module.exports = { deliver: deliver, compose: compose, word: word, printable: printable, oneLine: oneLine, AT_ONCE: AT_ONCE };
