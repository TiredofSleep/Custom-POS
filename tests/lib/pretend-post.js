'use strict';
/* @proof @port @customer — A PRETEND MAIL COMPANY for the tests: a real SMTP server on this machine, with encryption and a password, that keeps every letter and delivers none. What it does to one address goes by its name:
   nobody@ does not exist, later@ is told "not now", cut@ breaks the line when the whole letter has arrived, bad@ does not take the letter itself, drop@ breaks the line when it hears the address, full@ says "not now" to the letter */
const net = require('net'), tls = require('tls'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
let pair = null;
/* @proof — a certificate for 127.0.0.1 that only this test trusts */
function certificate() {
  if (pair) return pair; const d = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-post-')); try { execFileSync('openssl', ['req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '2', '-subj', '/CN=pretend post', '-addext', 'subjectAltName=IP:127.0.0.1', '-keyout', path.join(d, 'k'), '-out', path.join(d, 'c')], { stdio: 'ignore' }); pair = { key: fs.readFileSync(path.join(d, 'k')), cert: fs.readFileSync(path.join(d, 'c')) }; } finally { fs.rmSync(d, { recursive: true, force: true }); } return pair;
}
/* @proof @parse — a letter as somebody reads it: {head, subject, from, text, html} */
function open(raw) {
  const word = (s) => s.replace(/\?=\s+=\?/g, '?==?').replace(/(?:=\?utf-8\?B\?[^?]*\?=)+/g, (w) => Buffer.concat([...w.matchAll(/\?B\?([^?]*)\?=/g)].map((m) => Buffer.from(m[1], 'base64'))).toString()), cut = raw.indexOf('\r\n\r\n'), top = raw.slice(0, cut), head = {}; top.replace(/\r\n[ \t]+/g, ' ').split('\r\n').forEach((l) => { const i = l.indexOf(':'); head[l.slice(0, i).toLowerCase()] = word(l.slice(i + 1).trim()); });
  const mark = (/boundary="([^"]+)"/.exec(head['content-type']) || [])[1], parts = raw.slice(cut + 4).split('--' + mark).slice(1, -1).map((p) => { const i = p.indexOf('\r\n\r\n'), b = p.slice(i + 4).replace(/=\r\n/g, '').replace(/((?:=[0-9A-F]{2})+)/g, (x) => Buffer.from(x.replace(/=/g, ''), 'hex').toString()); return [/text\/(\w+)/.exec(p.slice(0, i))[1], b.replace(/\r\n/g, '\n').replace(/\n$/, '')]; }), by = Object.fromEntries(parts); return { head, subject: head.subject, from: head.from, text: by.plain, html: by.html, long: Math.max(...raw.split('\r\n').map((l) => l.length)) };
}
/* @proof @port — opens it. o: {user, pass, plain: it offers no encryption, atOnce: encrypted from the first byte, login: only the older way to say a password, says: {step: answer}}. Gives {port, got: the letters, heard: every line, close} */
module.exports = async function pretendPost(o) {
  o = Object.assign({ user: 'shop', pass: 'p\u00e4ss word' }, o); const got = [], heard = [], socks = new Set(), cert = o.plain ? null : certificate(), says = o.says || {};
  const serve = (sock, secret) => {
    let buf = '', from = '', to = '', data = false, step = '', name = ''; const say = (t) => { if (!sock.destroyed) sock.write(t + '\r\n'); }; socks.add(sock); sock.on('error', () => 0); if (!step && !sock.quiet) say('220 pretend post');
    sock.on('data', (c) => { buf += c.toString('utf8'); for (;;) {
      if (data) { const i = buf.indexOf('\r\n.\r\n'); if (i < 0) return; const raw = buf.slice(0, i + 2).replace(/^\.\./gm, '.'); buf = buf.slice(i + 5); data = false; if (/^cut@/.test(to)) { got.push(Object.assign({ to, by: from, raw, cut: true }, open(raw))); sock.destroy(); return; } if (/^full@/.test(to)) { say('451 4.3.1 not that one now'); continue; } if (/^bad@/.test(to)) { say('554 5.6.0 not that letter'); continue; } got.push(Object.assign({ to, by: from, raw }, open(raw))); say(says.end || '250 2.0.0 taken'); continue; }
      const i = buf.indexOf('\r\n'); if (i < 0) return; const l = buf.slice(0, i); buf = buf.slice(i + 2); heard.push([secret ? 'secret' : 'open', l]); const w = l.toUpperCase();
      if (step === 'user') { name = Buffer.from(l, 'base64').toString(); step = 'pass'; say('334 UGFzc3dvcmQ6'); } else if (step === 'pass') { step = ''; say(name === o.user && Buffer.from(l, 'base64').toString() === o.pass ? '235 2.7.0 in' : '535 5.7.8 no'); }
      else if (w.startsWith('EHLO')) say(['250-pretend post', '250-8BITMIME', ...(secret || o.plain ? ['250-AUTH ' + (o.login ? 'LOGIN' : 'PLAIN LOGIN')] : ['250-STARTTLS']), '250 SIZE 1000000'].join('\r\n'));
      else if (w === 'STARTTLS' && !secret && !o.plain) { if (o.slip) { sock.write('220 go on\r\n250 slipped in\r\n'); return; } say('220 go on'); sock.removeAllListeners('data'); const t = new tls.TLSSocket(sock, { isServer: true, key: cert.key, cert: cert.cert }); t.quiet = true; serve(t, true); return; }
      else if (w === 'AUTH LOGIN') { step = 'user'; say('334 VXNlcm5hbWU6'); } else if (w.startsWith('AUTH PLAIN ')) say(says.auth || (Buffer.from(l.slice(11), 'base64').toString() === '\0' + o.user + '\0' + o.pass ? '235 2.7.0 in' : '535 5.7.8 no'));
      else if (w.startsWith('MAIL FROM:')) { from = l.slice(11, -1); say(says.from || '250 2.1.0 ok'); } else if (w.startsWith('RCPT TO:')) { to = l.slice(9, -1); if (/^drop@/.test(to)) { sock.destroy(); return; } say(/^nobody@/.test(to) ? '550 5.1.1 no such person' : /^later@/.test(to) ? '451 4.7.1 not now' : '250 2.1.5 ok'); }
      else if (w === 'DATA') { data = true; say('354 go on'); } else if (w === 'QUIT') { say('221 bye'); sock.end(); } else say('500 what'); } });
  };
  const srv = o.atOnce ? tls.createServer(cert, (s) => serve(s, true)) : net.createServer((s) => serve(s, false)); srv.on('tlsClientError', () => 0); await new Promise((ok) => srv.listen(o.port || 0, '127.0.0.1', ok));
  return { port: srv.address().port, got, heard, says, ca: cert && cert.cert, close: () => new Promise((ok) => { socks.forEach((s) => s.destroy()); srv.close(ok); }) };
};
