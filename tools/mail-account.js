'use strict';
/* @deploy @settings @customer — A STORE'S ACCOUNT AT A MAIL COMPANY, asked for in the owner's own terminal ("bash deploy/server/store.sh mail"): the five things that company gives, tried at once, and written into the
   server's settings only when it lets the shop in. The password is not shown while it is typed, and nothing is sent.   node tools/mail-account.js <the settings file> */
const fs = require('fs'), readline = require('readline'), smtp = require('../mails/smtp'), { settingsFrom } = require('../mails/mails');
/* @deploy — asks one thing after the other; hidden: what is typed is not shown */
function asker() {
  let hush = false; const out = new (require('stream').Writable)({ write: function (c, e, ok) { if (!hush) process.stdout.write(c); ok(); } }), rl = readline.createInterface({ input: process.stdin, output: out, terminal: !!process.stdin.isTTY }), lines = [], wait = []; let shut = false;
  rl.on('line', function (l) { if (wait.length) wait.shift()(l); else lines.push(l); }); rl.on('close', function () { shut = true; while (wait.length) wait.shift()(null); });
  return { ask: function (q, hidden) { process.stdout.write(q); hush = !!hidden; return new Promise(function (ok) { if (lines.length) ok(lines.shift()); else if (shut) ok(null); else wait.push(ok); }).then(function (l) { hush = false; if (hidden) process.stdout.write('\n'); if (l === null) throw new Error('it was not finished'); return l.trim(); }); }, close: function () { rl.close(); } };
}
/* @deploy @storage — the settings with these lines put in, whole or not at all. In single quotes, as the server's own start and the shell both read them */
function write(file, set) {
  const old = fs.readFileSync(file, 'utf8').replace(/\n$/, '').split('\n'), name = function (x) { return (/^#?(CUSTOMPOS_[A-Z_]+)=/.exec(x) || [])[1]; }, l = [], put = new Set();
  old.forEach(function (x) { const k = name(x); if (!k || !Object.prototype.hasOwnProperty.call(set, k)) l.push(x); else if (!put.has(k)) { put.add(k); l.push(k + "='" + set[k] + "'"); } }); Object.keys(set).forEach(function (k) { if (!put.has(k)) l.push(k + "='" + set[k] + "'"); });   /* a line that says it a second time would win over this one, so there is none */
  const t = file + '.new', fd = fs.openSync(t, 'w', 0o600); try { fs.writeSync(fd, l.join('\n') + '\n'); fs.fsyncSync(fd); } finally { fs.closeSync(fd); } fs.chmodSync(t, 0o600); fs.renameSync(t, file);
}
/* @deploy — the questions, the try, and the settings */
async function main(file) {
  const a = asker(); try {
    console.log('Your mail company shows these under a name like SMTP. Nothing is sent now, and nothing is saved before it works.\n');
    const e = { CUSTOMPOS_MAIL: 'on', CUSTOMPOS_MAIL_HOST: (await a.ask('Its server, like smtp.example.com: ')).toLowerCase(), CUSTOMPOS_MAIL_PORT: await a.ask('Port (Enter for 2525): ') || '2525' }; e.CUSTOMPOS_MAIL_USER = await a.ask('User name: '); e.CUSTOMPOS_MAIL_PASS = await a.ask('Password or token (it is not shown): ', true); e.CUSTOMPOS_MAIL_FROM = await a.ask('The address they come from, like orders@mail.example.com: ');
    const cfg = settingsFrom(e), odd = Object.values(e).some(function (v) { return !/^[\x20-\x7e]*$/.test(v) || /['\\]/.test(v); }); if (cfg.wrong.length) throw new Error(cfg.wrong.join('; ')); if (odd) throw new Error('one of these has a letter in it that the settings cannot hold (an accent, \' or \\). Make another password at the mail company');
    console.log('\nAsking ' + cfg.host + ' ...'); const r = await smtp.deliver(Object.assign(cfg, { timeoutMs: 20000 }), { from: cfg.from }); if (r.state !== 'in') throw new Error(r.why + (r.about === 'line' && /reached|answer/.test(r.why) ? '. Many rented servers block the ports 25, 465 and 587: use 2525, or another one that the mail company names' : ''));
    write(file, e); console.log('It lets you in.');
  } finally { a.close(); }
}
if (require.main === module) main(process.argv[2]).catch(function (e) { console.error('It did not work: ' + e.message + '.'); process.exit(1); });
module.exports = { write: write };
