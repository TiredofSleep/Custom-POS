/* @sms @hub @port — THE SHOP'S TEXTS: the hub sends them through the shop's own Twilio account, once each, and remembers what became of every one */
/* A device asks the hub to text someone and names the text with a key ("ready:<order>"). The rules, all kept here so no screen can skip one:
     · one key is one text. It is written to disk BEFORE Twilio is called, so two tablets, five presses or a crash never send it twice;
     · when Twilio's answer is lost the text is "unknown", never sent again by itself: Twilio takes no key of its own that would make a repeat safe;
     · someone who replied STOP is not texted, by any device, until they reply START;
     · a "ready" text needs the customer's yes: when they agreed, how, and the words they were told, kept with the text;
     · several orders ready together are one text: it names them all (`covers`), and none of them is texted again;
     · a number the phone company called a landline is not tried again;
     · from 9 at night to 8 in the morning, shop time, a text waits (an emergency alert does not), and one that waited over a day is dropped;
     · an off switch (CUSTOMPOS_TEXTS=on turns it on) and a daily cap, because a lost tablet could otherwise run up the shop's bill;
     · an alert goes only to the shop's own alert number and a schedule only to the team's numbers, never to a number a device names;
     · one device may ask for so many in an hour; after that it takes an owner's or manager's PIN, and the shop is told;
     · a "pay" text is a link to one bill, asked for by the guest who stands there: it needs their yes like the others, holds such a link, and goes at any hour, because they wait for it;
     · only these: ready messages, bills, posted shifts and safety alerts. Marketing needs written consent, so there is no kind for it.
   Twilio's two calls back (delivered or not, and what a customer replied) are believed only with Twilio's own signature.
   The account's secret comes from the server's environment and never leaves this file. No dependencies. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), https = require('https'), http = require('http');

const KINDS = Object.assign(Object.create(null), { ready: 1, schedule: 1, alert: 1, pay: 1 });
const DAY = 24 * 3600 * 1000, KEEP = 60 * DAY, MAX_BODY = 640;
const STOPS = ['STOP', 'STOPALL', 'UNSUBSCRIBE', 'CANCEL', 'END', 'QUIT', 'REVOKE', 'OPTOUT'], STARTS = ['START', 'UNSTOP', 'YES'];
/* what Twilio's delivery codes mean, in words a counter can act on */
const WHY = { 21211: 'that is not a phone number that can be texted', 21614: 'that number cannot get texts', 21610: 'they replied STOP', 30003: 'their phone is off or out of reach', 30004: 'their phone blocks this number',
  30005: 'that number is not in service', 30006: 'that is a landline', 30007: 'the phone company blocked it as spam', 30034: 'the shop\'s number is not registered with the phone companies yet', 20003: 'Twilio did not accept the shop\'s account details' };

/* @sms @parse — a typed phone number as Twilio wants it (+1 for a ten-digit US number), or null when it cannot be one */
function e164(v) { const s = String(v == null ? '' : v).trim(), d = s.replace(/\D/g, ''); if (/^\+/.test(s)) return /^[1-9]\d{7,14}$/.test(d) ? '+' + d : null; if (d.length === 10 && /^[2-9]/.test(d)) return '+1' + d; if (d.length === 11 && /^1[2-9]/.test(d)) return '+' + d; return null; }
/* @sms @parse — the same words in plain characters: one long dash or curly quote makes the phone companies bill a text as up to three */
function plain(s) { return s.replace(/[\u2010-\u2015]/g, '-').replace(/[\u2018\u2019\u201B\u2032]/g, "'").replace(/[\u201C-\u201F]/g, '"').replace(/\u2026/g, '...').replace(/\u2022/g, '-').replace(/\u00D7/g, 'x').replace(/[\u00A0\u2002-\u200A\u202F]/g, ' '); }
/* @sms @parse — a reply in the customer's own words that sounds like "stop": Twilio acts only on the single word, so a person must read it */
function soundsLikeStop(s) { return /\b(stop|unsubscribe|opt(ing)?[ -]?out|remove (me|my)|leave me alone|(do not|don'?t|quit|no more) (text|messag|contact)\w*)\b/i.test(plain(s)); }
/* @sms @clock — the hour on the shop's own clock, whatever clock the server keeps */
function hourIn(tz, at) { return +new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: '2-digit', hourCycle: 'h23' }).format(new Date(at)); }
/* @sms @permission — Twilio's signature over the exact address it called and what it sent, compared in constant time */
function signed(token, url, params, given) {
  const want = crypto.createHmac('sha1', token).update(url + Object.keys(params).sort().map(function (k) { return k + params[k]; }).join('')).digest(), got = Buffer.from(String(given || ''), 'base64');
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

/* @sms @port — one call to Twilio: { code, json } when it answered, { code: 0 } when it did not, and refused:true when the call never left */
function twilioCall(cfg, form) {
  return new Promise(function (resolve) {
    const u = new URL(cfg.base + '/2010-04-01/Accounts/' + encodeURIComponent(cfg.sid) + '/Messages.json'), body = new URLSearchParams(form).toString();
    let sentOff = false;
    const rq = (u.protocol === 'http:' ? http : https).request(u, { method: 'POST', headers: { authorization: 'Basic ' + Buffer.from(cfg.sid + ':' + cfg.token).toString('base64'), 'content-type': 'application/x-www-form-urlencoded', 'content-length': Buffer.byteLength(body) } }, function (rs) {
      let t = ''; rs.on('data', function (c) { if (t.length < 1e5) t += c; }); rs.on('error', function () { resolve({ code: 0 }); }); rs.on('aborted', function () { resolve({ code: 0 }); });
      rs.on('end', function () { let j = null; try { j = JSON.parse(t); } catch (e) {} resolve({ code: rs.statusCode, json: j }); });
    });
    rq.on('socket', function (s) { const on = function () { sentOff = true; }; if (u.protocol === 'http:') { if (s.connecting) s.once('connect', on); else on(); } else s.once('secureConnect', on); });
    rq.setTimeout(cfg.timeoutMs, function () { rq.destroy(); });
    rq.on('error', function () { resolve({ code: 0, refused: !sentOff }); });
    rq.end(body);
  });
}

/* @sms @hub @settings — the shop's texting settings from the server's environment; `missing` names what is not filled in */
function settingsFrom(env) {
  const c = { sid: env.CUSTOMPOS_TWILIO_SID || '', token: env.CUSTOMPOS_TWILIO_TOKEN || '', from: env.CUSTOMPOS_TWILIO_FROM || '', publicUrl: String(env.CUSTOMPOS_PUBLIC_URL || '').replace(/\/+$/, ''), tz: env.CUSTOMPOS_TZ || '',
    on: String(env.CUSTOMPOS_TEXTS || '').toLowerCase() === 'on', perDay: Math.max(1, +env.CUSTOMPOS_TEXTS_PER_DAY || 300), perHour: Math.max(1, +env.CUSTOMPOS_TEXTS_PER_HOUR || 60), base: 'https://api.twilio.com', timeoutMs: 20000 };
  c.missing = [['CUSTOMPOS_TWILIO_SID', c.sid], ['CUSTOMPOS_TWILIO_TOKEN', c.token], ['CUSTOMPOS_TWILIO_FROM', c.from], ['CUSTOMPOS_PUBLIC_URL', c.publicUrl], ['CUSTOMPOS_TZ', c.tz]].filter(function (x) { return !x[1]; }).map(function (x) { return x[0]; });
  return c;
}

/* @sms @hub — open the shop's texts on one file: send, look up, and Twilio's two calls back. opts: { file, settings, now, say } */
function openTexts(opts) {
  const cfg = opts.settings, file = opts.file, now = opts.now || Date.now, say = opts.say || function (m) { console.error('[texts] ' + m); };
  if (cfg.on && cfg.missing.length) throw new Error('texting is switched on but not set up: ' + cfg.missing.join(', '));
  if (cfg.on) { try { hourIn(cfg.tz, 0); } catch (e) { throw new Error('CUSTOMPOS_TZ is not a time zone (for example America/Chicago): ' + cfg.tz); } if (!/^https:\/\//.test(cfg.publicUrl) && !opts.allowHttp) throw new Error('CUSTOMPOS_PUBLIC_URL must start with https://'); }
  const nums = function (l) { return (l || []).map(e164).filter(Boolean); }, own = { alert: nums((opts.own || {}).alert), schedule: nums((opts.own || {}).staff) }, tell = opts.tell || function () {}, allowed = {}, warned = {}, HOUR = 3600000, ALERTS_A_DAY = 50;
  let book = { texts: {}, stop: {}, hello: {}, landline: {}, replies: [] };
  if (fs.existsSync(file)) { let j = null; try { j = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) {} if (!j || !j.texts || !j.stop) throw new Error('the record of sent texts cannot be read (' + path.basename(file) + '): nothing is sent until it is restored, or someone who said STOP could be texted'); book = Object.assign(book, j); }
  /* a send the last run never heard about: it may have gone out, so it is not repeated */
  Object.keys(book.texts).forEach(function (k) { const t = book.texts[k]; if (t.status === 'sending') { t.status = 'unknown'; t.why = 'the server stopped while sending'; } });

  /* @sms @storage — the book, whole or not at all (a new file renamed over the old one); throws when the disk refuses */
  function save() { const cut = now() - KEEP; Object.keys(book.texts).forEach(function (k) { if (book.texts[k].at < cut) delete book.texts[k]; });
    fs.mkdirSync(path.dirname(file), { recursive: true }); const tmp = file + '.new', fd = fs.openSync(tmp, 'w', 0o600); try { fs.writeSync(fd, JSON.stringify(book)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); } fs.renameSync(tmp, file); }
  /* @sms @storage — save after the fact (the text is already decided): a full disk is said out loud, never thrown at a customer's phone */
  function keep() { try { save(); return true; } catch (e) { say('the record of texts could not be saved: ' + e.message); return false; } }
  /* @sms — what a device may know about one text (never the account, never another customer's words) */
  function view(t) { return { status: t.status, why: t.why || '' }; }
  /* @sms — the text a key belongs to: its own, or a live one that already covered it along with other orders */
  function find(k) { if (book.texts[k]) return book.texts[k]; const c = Object.keys(book.texts).filter(function (x) { const t = book.texts[x]; return (t.covers || []).indexOf(k) >= 0 && !/^(failed|stopped|cancelled)$/.test(t.status); })[0]; return c ? book.texts[c] : null; }
  /* @sms @clock — true while the shop's customers are asleep */
  function quiet() { const h = hourIn(cfg.tz, now()); return h < 8 || h >= 21; }
  /* @sms — how many texts went to Twilio in the last 24 hours */
  function sentToday() { const cut = now() - DAY; return Object.keys(book.texts).filter(function (k) { const t = book.texts[k]; return t.sentAt && t.sentAt > cut; }).length; }
  /* @sms @permission — true when this device has asked for as many texts in the last hour as it may; alerts do not count, and a manager's yes lifts it for an hour */
  function burst(who) { if ((allowed[who] || 0) > now()) return false; const cut = now() - HOUR; return Object.keys(book.texts).filter(function (k) { const t = book.texts[k]; return t.at > cut && t.kind !== 'alert' && (t.from || '') === (who || ''); }).length >= (cfg.perHour || 60); }
  /* @sms @watchdog — tells the shop something once an hour, however often it happens */
  function tellOnce(key, a) { if ((warned[key] || 0) > now() - HOUR) return; warned[key] = now(); tell(a); }
  /* @sms @permission — a manager said yes: this device may text past its hourly limit for one hour */
  function allow(who, by) { allowed[who] = now() + HOUR; delete warned['burst:' + who]; say(by + ' let ' + who + ' send more texts for an hour'); return { ok: true }; }

  /* @sms @port — hand one written-down text to Twilio and record the answer; the caller has checked every rule */
  async function hand(key) {
    const t = book.texts[key];
    t.status = 'sending'; t.sentAt = now(); t.why = '';
    const first = !book.hello[t.to]; if (first) book.hello[t.to] = now();
    try { save(); } catch (e) { t.status = 'failed'; t.why = 'the server could not write it down, so it was not sent'; delete t.sentAt; if (first) delete book.hello[t.to]; say(e.message); return view(t); }
    const form = { To: t.to, Body: t.body + (first ? ' Reply STOP to opt out.' : ''), StatusCallback: cfg.publicUrl + '/v2/twilio/status' };
    if (/^MG/.test(cfg.from)) form.MessagingServiceSid = cfg.from; else form.From = cfg.from;
    const r = await twilioCall(cfg, form), j = r.json || {};
    if (t.status !== 'sending') { keep(); return view(t); }   /* Twilio's delivery call can beat its own answer here */
    if (r.code >= 200 && r.code < 300 && j.sid) { t.sid = j.sid; const n = early[j.sid]; t.status = 'sent'; if (n) { delete early[j.sid]; land(t, n[0], n[1]); } }
    else if (r.refused || (r.code >= 400 && r.code < 500 && r.code !== 408)) { t.status = 'failed'; t.why = r.refused ? 'the server could not reach Twilio' : (WHY[j.code] || String(j.message || 'Twilio said no (' + r.code + ')').slice(0, 160)); if (first) delete book.hello[t.to]; delete t.sentAt; if (+j.code === 21610) { book.stop[t.to] = now(); t.status = 'stopped'; } }
    else { t.status = 'unknown'; t.why = 'Twilio did not answer, so it may or may not have gone out'; }
    if (t.status !== 'sent') say('a text was not confirmed: ' + t.status + ', ' + t.why);
    keep(); return view(t);
  }

  /* @sms @hub @validate — a device asks for one text; answers what became of it. The same key gives the same answer, except that a text Twilio plainly refused may be tried again */
  async function send(ask, who) {
    const key = String(ask && ask.key || ''), kind = String(ask && ask.kind || ''), body = plain(String(ask && ask.body || '')).trim(), to = e164(ask && ask.to);
    if (!cfg.on) return { status: 'off', why: 'texting is not switched on' };
    if (!/^[A-Za-z0-9:_.-]{3,120}$/.test(key) || !KINDS[kind]) return { status: 'failed', why: 'the request was not understood' };
    const had = find(key); if (had && !/^(failed|stopped|cancelled)$/.test(had.status)) return view(had);
    const covers = (Array.isArray(ask.covers) ? ask.covers : []).slice(0, 30).map(String).filter(function (k) { return /^[A-Za-z0-9:_.-]{3,120}$/.test(k); }), yes = ask.agreed || {};
    if (!to) return { status: 'failed', why: 'that is not a phone number that can be texted' };
    if (!body || body.length > MAX_BODY) return { status: 'failed', why: body ? 'the message is too long' : 'the message is empty' };
    if (book.stop[to]) return { status: 'stopped', why: WHY[21610] };
    if (book.landline[to]) return { status: 'failed', why: WHY[30006] };
    if (kind === 'pay' && !/\/pay\/[\w-]{20,60}(\s|$)/.test(body)) return { status: 'failed', why: 'there is no link to a bill in it' };
    if ((kind === 'ready' || kind === 'pay') && !(+yes.at > 0 && yes.words)) return { status: 'failed', why: 'they have not said yes to texts' };
    if (own[kind] && own[kind].indexOf(to) < 0) { say('a device asked to text a number that is not the shop\'s own as "' + kind + '"'); return { status: 'failed', why: kind === 'alert' ? 'that is not the shop\'s alert number' : 'that number is not on the team' }; }
    if (kind !== 'alert' && burst(who)) { tellOnce('burst:' + who, { kind: 'many-texts', station: who || '', note: 'It asked for ' + (cfg.perHour || 60) + ' texts in an hour. The rest wait for a manager\'s PIN.' }); return { status: 'failed', needsYes: true, why: 'this device sent many texts in an hour, so it needs a manager\'s PIN' }; }
    const alerts = kind === 'alert' ? Object.keys(book.texts).map(function (k) { return book.texts[k]; }).filter(function (t) { return t.kind === 'alert' && t.at > now() - DAY; }) : [];
    if (alerts.length >= ALERTS_A_DAY * 6) { say('the shop asked for more than ' + ALERTS_A_DAY * 6 + ' alerts in a day'); return { status: 'failed', why: 'the shop already sent ' + ALERTS_A_DAY * 6 + ' alerts today' }; }
    if ( alerts.filter(function (t) { return (t.from || '') === (who || ''); }).length >= ALERTS_A_DAY) { say('a device asked for more than ' + ALERTS_A_DAY + ' alerts in a day'); return { status: 'failed', why: 'this device already sent ' + ALERTS_A_DAY + ' alerts today' }; }
    if (kind !== 'alert' && sentToday() >= cfg.perDay) { tellOnce('day', { kind: 'text-limit', station: who || '', note: 'The daily limit of texts is reached. No more go out until tomorrow.' }); say('the daily limit of ' + cfg.perDay + ' texts is reached'); return { status: 'failed', why: 'the shop\'s daily limit of ' + cfg.perDay + ' texts is reached' }; }
    const t = book.texts[key] = { to: to, body: body, kind: kind, at: now(), status: 'held' }; if (who) t.from = who;
    /* a text still waiting for morning gives way to a newer one that names its order too */
    (Array.isArray(ask.replaces) ? ask.replaces : []).slice(0, 30).forEach(function (k) { const o = book.texts[String(k)]; if (o && o !== t && o.status === 'held' && o.to === to) { o.status = 'cancelled'; o.why = 'a newer text covers it'; } });
    if (covers.length) t.covers = covers; if (yes.at) t.agreed = { at: +yes.at, how: String(yes.how || '').slice(0, 60), by: String(yes.by || '').slice(0, 80), words: String(yes.words || '').slice(0, 300) };
    if (kind !== 'alert' && kind !== 'pay' && quiet()) { t.why = 'it goes out after 8 in the morning'; try { save(); } catch (e) { delete book.texts[key]; say(e.message); return { status: 'failed', why: 'the server could not write it down, so it was not sent' }; } return view(t); }
    return hand(key);
  }
  /* @sms — take back a text that is still waiting for morning (the order was picked up, or marked ready by mistake); one already sent stays sent */
  function cancel(key) { const t = book.texts[String(key || '')]; if (!t || t.status !== 'held') return { ok: false }; t.status = 'cancelled'; t.why = 'taken back before it was sent'; return { ok: keep() }; }
  let busy = false;
  /* @sms @clock — send what waited for morning, one at a time; a text older than a day is dropped, since the news in it is old */
  async function morning() {
    if (!cfg.on || busy || quiet()) return 0; busy = true; let n = 0;
    try { for (const k of Object.keys(book.texts)) { const t = book.texts[k]; if (t.status !== 'held') continue;
      if (now() - t.at > DAY) { t.status = 'failed'; t.why = 'it waited over a day, so it was not sent'; keep(); continue; }
      if (book.stop[t.to]) { t.status = 'stopped'; t.why = WHY[21610]; keep(); continue; }
      await hand(k); n++; } } finally { busy = false; }
    return n;
  }
  /* @sms — what became of these texts, for the screens that asked; `on` tells a device whether to offer texting at all */
  function status(keys) { const out = {}; (Array.isArray(keys) ? keys : []).slice(0, 200).forEach(function (k) { const t = find(String(k)); if (t) out[k] = view(t); }); return { on: cfg.on, texts: out }; }

  const early = {};   /* a delivery report that arrived before Twilio's own answer to the send */
  /* @sms — write one delivery report onto its text; a late "sent" never undoes "delivered" */
  function land(t, st, code) { if (st === 'delivered') { t.status = 'delivered'; t.why = ''; } else if ((st === 'undelivered' || st === 'failed') && t.status !== 'delivered') { if (+code === 30006) book.landline[t.to] = now(); t.status = 'undelivered'; t.why = WHY[code] || ('the phone company did not deliver it' + (code ? ' (' + code + ')' : '')); } }
  /* @sms @hub @permission — Twilio calling back at `door` with its signature: a delivery report, or a customer's reply. Answers the HTTP code */
  function callback(door, params, signature) {
    if (!cfg.on) return 404;
    if (!signed(cfg.token, cfg.publicUrl + door, params, signature)) return 403;
    if (door === '/v2/twilio/status') {
      const sid = String(params.MessageSid || ''), st = String(params.MessageStatus || '').toLowerCase(), k = Object.keys(book.texts).filter(function (x) { return book.texts[x].sid === sid; })[0];
      if (k) { land(book.texts[k], st, params.ErrorCode); return keep() ? 204 : 500; }
      if (st === 'delivered' || st === 'undelivered' || st === 'failed') { early[sid] = [st, params.ErrorCode]; const ks = Object.keys(early); if (ks.length > 500) delete early[ks[0]]; }
      return 204;
    }
    const from = e164(params.From), word = String(params.Body || '').trim().toUpperCase().replace(/[^A-Z]/g, '');
    if (!from) return 204;
    if (STOPS.indexOf(word) >= 0) book.stop[from] = now(); else if (STARTS.indexOf(word) >= 0) delete book.stop[from];
    /* YES means "text me again" to Twilio, and it is also how people answer a question: it is kept for the shop to read as well */
    if (word === 'YES' || (STOPS.indexOf(word) < 0 && STARTS.indexOf(word) < 0)) { const said = String(params.Body || '').slice(0, 500), r = { from: from, body: said, at: now() }; if (soundsLikeStop(said)) r.stop = true; book.replies.push(r); book.replies = book.replies.slice(-200); }
    return keep() ? 200 : 500;   /* a STOP that could not be kept is not answered "done": Twilio tries again */
  }
  /* @sms @permission — the shop stops texting these numbers: a customer who asked in their own words, or an old system's stop list. Only the customer can undo it, with START */
  function stopNumbers(list) { let added = 0, bad = 0; list.forEach(function (x) { const n = e164(x); if (!n) { bad++; return; } if (!book.stop[n]) { book.stop[n] = now(); added++; } }); if (!keep()) throw new Error('the stop list could not be saved'); return { ok: true, added: added, unreadable: bad, total: Object.keys(book.stop).length }; }
  /* @sms — what customers wrote back, newest first, for the shop to read */
  function replies() { return book.replies.map(function (r) { return Object.assign({ stopped: !!book.stop[r.from] }, r); }).reverse(); }
  if (Object.keys(book.texts).length) keep();
  const timer = setInterval(function () { morning().catch(function (e) { say(String(e && e.message)); }); }, 60000); timer.unref();
  return { on: cfg.on, allow: allow, send: send, cancel: cancel, status: status, callback: callback, replies: replies, stopNumbers: stopNumbers, morning: morning, close: function () { clearInterval(timer); } };
}
module.exports = { openTexts: openTexts, settingsFrom: settingsFrom, e164: e164, signed: signed };
