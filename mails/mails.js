/* @hub @port @customer — THE SHOP'S E-MAILS (mails/mails.js): the hub sends them through the shop's own account at a mail company, once each, and remembers what became of every one. What they say is facts/news.js.
     · one key is one letter. It is written to disk BEFORE it is sent, so a restart never sends it twice;
     · what was plainly not taken is tried again, later and later, for a day. When the line broke after the letter had left, nobody knows, and it is not repeated;
     · what a letter says is written when its turn comes, so it is true then; one that is not true any more is dropped, and newer news of the same order takes the place of one that still waits;
     · one address gets so many letters in a day that a stranger can cause, and no more, because anybody can type anybody's address; there is a limit for the whole shop, and orders without money behind them get half of it;
     · one letter that the company cannot stand waits alone. When the company does not let the shop in, all letters wait and the shop is told, instead of knocking for every one;
     · only news of an order, and the shop's own notes to itself. Advertising needs a yes and a way out of it, so there is no kind for it.
   The password comes from the server's settings and never leaves this folder. No dependencies. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), smtp = require('./smtp');
const HOUR = 3600000, DAY = 24 * HOUR, KEEP = 40 * DAY, AGAIN = [60000, 5 * 60000, 20 * 60000, HOUR, 3 * HOUR], ONE_ADDRESS = 5, ANEW = 'The server began a new record of its e-mails, so nobody knows whether it went out';
/* @customer @parse — whether something is an e-mail address this shop writes to */
const isMail = require('../facts/modules/online').isMail;
/* @permission — the mailbox an address ends up in: what stands after a plus, and the dots of the largest company, make no other one */
function boxOf(to) { const p = String(to).toLowerCase().split('@'), name = p[0].split('+')[0]; return (/^(gmail|googlemail)\.com$/.test(p[1]) ? name.replace(/\./g, '') + '@gmail.com' : name + '@' + p[1]); }

/* @hub @settings — the shop's mail account from the server's environment; `wrong` says what is not filled in, or not right */
function settingsFrom(env) {
  const c = { on: String(env.CUSTOMPOS_MAIL || '').toLowerCase() === 'on', host: String(env.CUSTOMPOS_MAIL_HOST || '').trim(), port: +(env.CUSTOMPOS_MAIL_PORT || 2525), user: env.CUSTOMPOS_MAIL_USER || '', pass: env.CUSTOMPOS_MAIL_PASS || '', from: String(env.CUSTOMPOS_MAIL_FROM || '').trim(), perDay: Math.max(1, +env.CUSTOMPOS_MAILS_PER_DAY || 300), timeoutMs: 30000 };
  c.wrong = [[/^[A-Za-z0-9.-]{3,200}$/.test(c.host), 'CUSTOMPOS_MAIL_HOST is the mail company\'s server, like smtp.example.com'], [Number.isInteger(c.port) && c.port > 0 && c.port < 65536, 'CUSTOMPOS_MAIL_PORT is a number'], [c.user, 'CUSTOMPOS_MAIL_USER is missing'], [c.pass, 'CUSTOMPOS_MAIL_PASS is missing'], [isMail(c.from), 'CUSTOMPOS_MAIL_FROM is the address they come from, like orders@mail.shop.example']].filter(function (x) { return !x[0]; }).map(function (x) { return x[1]; });
  return c;
}

/* @hub @storage — opens the shop's e-mails on one file. opts: {file, settings, now, mono, say, tell, deliver}. fresh is true when nobody knows what was sent before: there was no record
   (facts/news.js then calls begin, and also when the shop came back from a copy). mono is a clock that nobody can put forward or back: every wait goes by it, so a wrong date for a moment stops nothing */
function openMails(opts) {
  const cfg = opts.settings, file = opts.file, now = opts.now || Date.now, mono = opts.mono || function () { return performance.now(); }, say = opts.say || function (m) { console.error('[e-mails] ' + m); }, tell = opts.tell || function () { return undefined; }, deliver = opts.deliver || smtp.deliver, warned = {}, next = new Map(), of = new Map(), seen = new Map(), slips = new Set(), odd = new Set();   /* next: when a letter has its next try; seen: since when this run knows it; slips: the letters that were not taken since the last one that was; odd: those before it, so the company is well and it is they */
  if (cfg.on && cfg.wrong.length) throw new Error('e-mail is switched on but not set up: ' + cfg.wrong.join('; '));
  let book = { from: 0, mails: {} }, fresh = true, rest = 0, falls = 0, trouble = '', running = null, closed = false, ask = null, base = { wall: now(), mono: mono() }, even = mono(), swept = mono();
  if (fs.existsSync(file)) { let j = null; try { j = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { /* said below */ } if (j && j.mails && typeof j.mails === 'object' && !Array.isArray(j.mails)) { book = { from: +j.from || 0, mails: j.mails }; fresh = false; } else { say('the record of e-mails could not be read, and lies beside the new one as ' + path.basename(file) + '.broken'); fs.renameSync(file, file + '.broken'); } }
  Object.keys(book.mails).forEach(function (k) { const m = book.mails[k]; if (!m || typeof m.status !== 'string' || typeof m.to !== 'string' || !(m.at > 0)) { delete book.mails[k]; return; } if (m.status === 'sending') Object.assign(m, { status: 'unknown', why: 'The server stopped while it was sent, so it may or may not have gone out' }); index(m); });

  /* @hub @order — the letters of one order, found without looking through all */
  function index(m) { if (!m.order) return; if (of.has(m.order)) of.get(m.order).push(m); else of.set(m.order, [m]); }
  /* @storage — once an hour, forgets what is older than forty days: only when the date has gone evenly with the other clock for that hour, because one that is wrong for a moment would empty the record */
  function sweep() { const w = now(), t = mono(); if (Math.abs((w - base.wall) - (t - base.mono)) > 600000) { base = { wall: w, mono: t }; even = t; } if (t - even < HOUR || t - swept < HOUR) return; swept = t; let n = 0; Object.keys(book.mails).forEach(function (k) { if (book.mails[k].at < w - KEEP) { delete book.mails[k]; next.delete(k); seen.delete(k); odd.delete(k); n++; } }); if (n) { of.clear(); all().forEach(index); } }
  /* @storage — the record, whole or not at all (a new file renamed over the old one); throws when the disk refuses */
  function save() { sweep(); fs.mkdirSync(path.dirname(file), { recursive: true }); const t = file + '.new', fd = fs.openSync(t, 'w', 0o600); try { fs.writeSync(fd, JSON.stringify(book)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); } fs.renameSync(t, file); }
  /* @storage @error — saves what has happened already: a full disk is said, and stops nothing */
  function keep() { try { save(); return true; } catch (e) { say('the record of e-mails could not be saved: ' + e.message); return false; } }
  /* @watchdog — tells the shop something, at most every six hours */
  function tellOnce(key, note) { if (warned[key] !== undefined && mono() - warned[key] < 6 * HOUR) return; warned[key] = mono(); tell({ kind: key, key: key, note: note }); }
  /* what a screen may know about one letter: never the account, and not the address */
  const view = function (m) { return { kind: m.kind, status: m.status, why: m.why || '', at: m.sentAt || m.at }; }, all = function () { return Object.keys(book.mails).map(function (k) { return book.mails[k]; }); };
  /* @error — how a letter ended. What it said is not kept any longer than it is needed */
  function end(m, status, why) { m.status = status; m.why = why || ''; delete m.letter; }
  /* @permission — how many letters one mailbox may get today that a stranger can cause: five times "we have your order", and as many "we cannot fill it" after them */
  function many(l) { if (l.kind !== 'got' && l.kind !== 'no') return false; const box = boxOf(l.to), t = now(); return all().filter(function (x) { return (x.kind === 'got' || x.kind === 'no') && x.at > t - DAY && x.status !== 'failed' && x.status !== 'dropped' && boxOf(x.to) === box; }).length >= (l.kind === 'got' ? ONE_ADDRESS : 2 * ONE_ADDRESS); }

  /* @hub @order — takes one letter: {key, order, kind, to, low}, with {name, reply, subject, text, html} or, when it is about an order, without: then its words are written when its turn comes (truth), so they are true at that moment. The same
     key again is the same letter. low: for an order without money behind it. It is written down, and goes out when its turn comes */
  function send(l) {
    if (!cfg.on) return { status: 'off', why: 'E-mail is not switched on' }; const key = String(l.key || ''); const old = book.mails[key]; if (old && old.status !== 'dropped') return view(old); if (!/^[\w:.-]{3,140}$/.test(key) || !isMail(l.to)) return { status: 'failed', why: 'That is not an e-mail address' };
    const m = { kind: l.kind, order: l.order || '', to: l.to, at: now(), status: 'waiting', why: '', tries: 0 }, was = []; if (l.low) m.low = true; if (l.text) m.letter = { name: l.name, reply: l.reply, subject: l.subject, text: l.text, html: l.html };
    if (many(l)) end(m, 'failed', 'That address got as many of these today as one address gets');
    else if (m.kind !== 'new') (of.get(m.order) || []).forEach(function (x) { if (x.kind !== 'new' && x.to === m.to && x.status === 'waiting') { was.push([x, Object.assign({}, x)]); end(x, 'dropped', 'Newer news took its place'); } });
    book.mails[key] = m; try { save(); } catch (e) { if (old) book.mails[key] = old; else delete book.mails[key]; was.forEach(function (w) { Object.assign(w[0], w[1]); }); say(e.message); return { status: 'failed', why: 'The server could not write it down, so it was not sent' }; }
    if (old && m.order) of.set(m.order, of.get(m.order).filter(function (x) { return x !== old; })); next.delete(key); seen.delete(key); index(m); pump(); return view(m);
  }
  /* @hub @order — nobody knows what was sent before this moment. l: what is news now: [{key, order, kind, to}]. It is not said again, nor what waits in an old record, and whoever looks at the order reads that nobody knows */
  function begin(l) { book.from = now(); fresh = false; all().forEach(function (m) { if (m.status === 'waiting') end(m, 'unknown', ANEW); }); l.forEach(lost); keep(); }
  /* @hub @order — one of those: also news that is older than that moment, and comes back from a screen after it */
  function lost(l) { if (book.mails[l.key]) return; const m = book.mails[l.key] = { kind: l.kind, order: l.order, to: l.to, at: now(), status: 'unknown', why: ANEW }; index(m); }

  /* @hub @port — sends what waits, one after another. Only one of these runs at a time */
  function pump() { if (!running && cfg.on && !closed) running = run().catch(function (e) { say(String(e && e.stack || e)); }).then(function () { running = null; }); return running || Promise.resolve(); }
  /* @hub @order — whose turn it is: the one that waits longest for its next try. Orders without money behind them get half of the day's number and no more, so strangers cannot use up what the news of the others needs */
  function turn() {
    const t = now(), l = all(), day = l.filter(function (x) { return x.sentAt > t - DAY && x.sentAt <= t && x.kind !== 'test'; }), low = day.filter(function (x) { return x.low; }).length, w = Object.keys(book.mails).filter(function (k) { const m = book.mails[k]; return m.status === 'waiting' && (next.get(k) || 0) <= mono() && (m.letter || ask); }).sort(function (a, b) { return (next.get(a) || 0) - (next.get(b) || 0); });
    const key = w.find(function (k) { const m = book.mails[k]; return m.kind === 'test' || (day.length < cfg.perDay && (!m.low || low < Math.ceil(cfg.perDay / 2))); }); if (!key && w.length) { w.forEach(function (k) { next.set(k, mono() + 10 * 60000); book.mails[k].why = 'The daily number of e-mails is used up'; }); tellOnce('mail-limit', 'The daily limit of ' + cfg.perDay + ' e-mails is reached, or the half of it that is for orders without a card. The rest wait, and go out when there is room again.'); } return key;
  }
  /* @hub @port — one round of it */
  async function run() {
    await null; for (;;) {
      const t = now(); Object.keys(book.mails).forEach(function (k) { const m = book.mails[k]; if (m.status !== 'waiting') return; if (m.at > t) m.at = t; if (!seen.has(k)) seen.set(k, mono()); if (t - m.at > DAY && mono() - seen.get(k) > HOUR) { end(m, 'failed', 'It could not be sent for a day' + (m.why ? '. ' + m.why : '')); keep(); } }); if (closed || rest > mono()) return; const key = turn(); if (!key) return; const m = book.mails[key];
      let l; try { l = m.letter || ask({ key: key, order: m.order, kind: m.kind }); } catch (e) { say('one could not be written: ' + String(e && e.stack || e)); next.set(key, mono() + 60000); continue; } if (l === 'wait') { next.set(key, mono() + 3000); continue; } if (!l) { end(m, 'dropped', 'It was not true any more when its turn came'); keep(); continue; }
      m.status = 'sending'; m.sentAt = t; m.tries++; try { save(); } catch (e) { m.status = 'waiting'; delete m.sentAt; next.set(key, mono() + 60000); say('an e-mail waits, because the disk does not take it: ' + e.message); return; }
      let r; try { r = await deliver(cfg, { from: cfg.from, to: m.to, raw: smtp.compose({ from: cfg.from, name: l.name, to: m.to, reply: l.reply, subject: l.subject, text: l.text, html: l.html, at: m.at, id: crypto.createHash('sha256').update(key + '|' + m.to).digest('hex').slice(0, 32) }) }); } catch (e) { r = { state: 'unknown', why: 'The server had a problem while it was sent' }; say(String(e && e.stack || e)); }
      const why = String(r.why || ''), mine = r.about === 'address'; if (r.state !== 'sent') say('one was not confirmed: ' + r.state + ', ' + why);
      if (r.state === 'later') {
        m.status = 'waiting'; m.why = why; delete m.sentAt; if (mine) { next.set(key, mono() + AGAIN[Math.min(m.tries - 1, AGAIN.length - 1)]); if (!odd.has(key)) slips.add(key); if (!odd.has(key) && slips.size % 3 === 0) rest = mono() + 60000; if (slips.size >= 3) trouble = why; if (slips.size >= 6) tellOnce('mail-trouble', 'The mail company takes no e-mail now, to nobody: ' + why + '. They are tried again for a day.'); }   /* it alone waits; three different ones in a row, and all do for a minute */
        else { m.tries--; next.set(key, mono()); rest = mono() + AGAIN[Math.min(falls, 2)]; falls++; trouble = why; if (r.about === 'account' || falls > 2) tellOnce('mail-trouble', 'No e-mails go out: ' + why + '. They wait for a day. Customers still see everything on the order\'s page.'); }
      } else { if (r.state !== 'no') slips.forEach(function (k) { odd.add(k); }); slips.clear(); if (r.state === 'no') delete m.sentAt; if (r.state === 'no' && r.about === 'letter') { trouble = why; tellOnce('mail-refused', 'The mail company refused an e-mail: ' + why); } else { falls = 0; trouble = ''; } end(m, r.state === 'no' ? 'failed' : r.state, r.state === 'no' && mine ? 'That address cannot be reached: ' + why : why); }
      keep();
    }
  }
  /* @hub @screen — what became of the letters of these orders, and whether any go out at all */
  function status(orders) { const out = {}; (Array.isArray(orders) ? orders : []).slice(0, 200).forEach(function (o) { const l = (of.get(o) || []).filter(function (m) { return m.kind !== 'new'; }); if (l.length) out[o] = l.map(view); }); return { on: cfg.on, from: cfg.on ? cfg.from : '', trouble: trouble, mails: out }; }
  /* @order — whether one of an order's letters ended in one of these ways; kind: of one kind */
  function some(order, kind, ways) { return (of.get(order) || []).some(function (m) { return m.kind !== 'new' && (!kind || m.kind === kind) && ways.indexOf(m.status) >= 0; }); }
  const timer = setInterval(pump, 15000); timer.unref(); if (cfg.on) pump();
  return { on: cfg.on, fresh: function () { return fresh; }, from: function () { if (book.from > now()) book.from = now(); return book.from; }, begin: begin, lost: lost, send: send, status: status, has: function (k) { return !!book.mails[k] && book.mails[k].status !== 'dropped'; },   /* what was dropped may become true again */
    /* @hub @order — fn({key, order, kind}) gives the words of a letter as they are true now, 'wait', or null when it is not true any more */
    truth: function (fn) { ask = fn; pump(); },
    /* @order — whether this customer may have read one about this order, of one kind or of any; and whether any was at least on its way to them */
    told: function (order, kind) { return some(order, kind, ['sent', 'unknown']); }, knows: function (order) { return some(order, '', ['sent', 'unknown', 'sending', 'waiting']); }, idle: function () { return running || Promise.resolve(); }, pump: pump,
    /* @hub @port — somebody waits for this one: what stood in the way is tried again at once */
    now: function (l) { rest = 0; const v = send(l); return pump().then(function () { return pump(); }).then(function () { return book.mails[l.key] ? view(book.mails[l.key]) : v; }); }, close: function () { closed = true; clearInterval(timer); } };
}
module.exports = { openMails: openMails, settingsFrom: settingsFrom, boxOf: boxOf };
