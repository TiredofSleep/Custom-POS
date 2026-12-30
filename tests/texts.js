/* @proof @sms @hub — the hub's texts: one key is one text through crashes and lost answers, STOP and quiet hours hold, and only Twilio's signature is believed */
/* Everything runs against a stand-in for Twilio on this computer. No real text is ever sent. The planted mistakes at the end show the checks can fail. */
'use strict';
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const FILE = path.join(__dirname, '..', 'texts', 'texts.js');
const NOON = Date.UTC(2026, 5, 10, 17, 0, 0), NIGHT = Date.UTC(2026, 5, 11, 4, 0, 0), DAWN = Date.UTC(2026, 5, 11, 13, 5, 0);   // 12:00, 23:00 and 08:05 in Chicago

/* @proof @sms — a stand-in Twilio: remembers each message it took, and can refuse, hang up after taking it, or answer nonsense */
function standIn() { const S = { got: [], how: 'ok', url: '' };
  const s = http.createServer(function (q, r) { let t = ''; q.on('data', c => t += c); q.on('end', function () { const f = Object.fromEntries(new URLSearchParams(t)); f.auth = q.headers.authorization;
    if (S.how === 'refuse') { r.writeHead(400, { 'content-type': 'application/json' }); return r.end(JSON.stringify({ code: 21211, message: 'Invalid To' })); }
    if (S.how === 'stopped') { r.writeHead(400, { 'content-type': 'application/json' }); return r.end(JSON.stringify({ code: 21610, message: 'unsubscribed' })); }
    S.got.push(f); if (S.how === 'hangup') return q.socket.destroy(); if (S.how === 'broken') { r.writeHead(503); return r.end('oops'); } if (S.how === 'silent') return;
    r.writeHead(201, { 'content-type': 'application/json' }); r.end(JSON.stringify({ sid: 'SM' + S.got.length, status: 'queued' })); }); });
  return new Promise(ok => s.listen(0, '127.0.0.1', function () { S.url = 'http://127.0.0.1:' + s.address().port; S.close = () => { s.closeAllConnections(); s.close(); }; ok(S); })); }

/* @proof @sms — every check, against one copy of the sender (the real one, or one with a mistake planted in it); returns the names that failed */
async function suite(M, loud) {
  const bad = [], say = (ok, w) => { if (loud) console.log((ok ? '  ✓ ' : '  ✗ ') + w); if (!ok) bad.push(w); };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-texts-')), tw = await standIn(); let clock = NOON, n = 0; const open = [], told = [];
  const settings = over => Object.assign({ sid: 'ACtest', token: 'secret-token', from: '+15005550006', publicUrl: 'http://shop.test', tz: 'America/Chicago', on: true, perDay: 300, base: tw.url, timeoutMs: 400, missing: [] }, over);
  const start = (file, over) => { const t = M.openTexts({ file: file || path.join(dir, 'b' + (++n) + '.json'), settings: settings(over), now: () => clock, allowHttp: true, say: function () {}, own: { alert: ['(501) 555-0145', '5015550142'], staff: ['501-555-0170'] }, tell: x => told.push(x) }); open.push(t); return t; };
  const ask = (key, to, kind) => ({ key: key, kind: kind || 'ready', to: to == null ? '(501) 555-0142' : to, body: 'Hi Dana, your order #12 is ready.', agreed: { at: NOON - 1000, how: 'asked at the counter', words: 'May we text you?' } });
  const sign = (door, p) => crypto.createHmac('sha1', 'secret-token').update('http://shop.test' + door + Object.keys(p).sort().map(k => k + p[k]).join('')).digest('base64');
  try {
    let t = start(), r = await t.send(ask('ready:R1'));
    say(r.status === 'sent' && tw.got.length === 1 && tw.got[0].To === '+15015550142' && tw.got[0].From === '+15005550006' && tw.got[0].auth === 'Basic ' + Buffer.from('ACtest:secret-token').toString('base64'), 'a ready text goes to Twilio once, with the number written its way');
    say(/Reply STOP to opt out\.$/.test(tw.got[0].Body), 'the first text to a number says how to stop them');
    await t.send(ask('ready:R2')); say(!/Reply STOP/.test(tw.got[1].Body), 'the next one does not repeat it');
    tw.got.length = 0; const five = await Promise.all([1, 2, 3, 4, 5].map(() => t.send(ask('ready:R3')))); await t.send(ask('ready:R3'));
    say(tw.got.length === 1 && five.every(x => /sent|sending/.test(x.status)), 'five presses at once, and one later, are one text');
    // delivery reports
    const f0 = path.join(dir, 'd.json'); t = start(f0); tw.got.length = 0; await t.send(ask('ready:R4')); const sid = 'SM1';
    let p = { MessageSid: sid, MessageStatus: 'delivered', From: '+15005550006' };
    say(t.callback('/v2/twilio/status', p, 'bm9wZQ==') === 403 && t.callback('/v2/twilio/status', p, undefined) === 403 && t.status(['ready:R4']).texts['ready:R4'].status === 'sent', 'a delivery report without Twilio\'s signature is refused');
    say(t.callback('/v2/twilio/status', p, sign('/v2/twilio/status', p)) === 204 && t.status(['ready:R4']).texts['ready:R4'].status === 'delivered', 'a signed one marks the text delivered');
    p = { MessageSid: sid, MessageStatus: 'sent' }; t.callback('/v2/twilio/status', p, sign('/v2/twilio/status', p)); say(t.status(['ready:R4']).texts['ready:R4'].status === 'delivered', 'a late "sent" does not undo it');
    await t.send(ask('ready:R5', '5015550151')); p = { MessageSid: 'SM2', MessageStatus: 'undelivered', ErrorCode: '30006' }; t.callback('/v2/twilio/status', p, sign('/v2/twilio/status', p));
    r = t.status(['ready:R5']).texts['ready:R5']; say(r.status === 'undelivered' && /landline/.test(r.why), 'a landline is reported in words');
    // STOP
    p = { From: '+15015550142', Body: ' Stop! ' }; say(t.callback('/v2/twilio/reply', p, 'x') === 403 && t.callback('/v2/twilio/reply', p, sign('/v2/twilio/reply', p)) === 200, 'a signed STOP is taken, an unsigned one is not');
    tw.got.length = 0; r = await t.send(ask('ready:R6')); say(r.status === 'stopped' && tw.got.length === 0, 'someone who said STOP is not texted');
    r = await t.send(ask('alert:1', null, 'alert')); say(r.status === 'stopped' && tw.got.length === 0, 'not even by an alert');
    let t2 = start(f0); r = await t2.send(ask('ready:R7')); say(r.status === 'stopped' && tw.got.length === 0, 'and still not after the server restarts');
    p = { From: '+15015550142', Body: 'What time do you close?' }; t2.callback('/v2/twilio/reply', p, sign('/v2/twilio/reply', p)); say(t2.replies()[0].body === 'What time do you close?', 'any other reply is kept for the shop to read');
    p = { From: '+15015550142', Body: 'START' }; t2.callback('/v2/twilio/reply', p, sign('/v2/twilio/reply', p)); r = await t2.send(ask('ready:R6')); say(r.status === 'sent', 'START lets them be texted again');
    t = start(); p = { From: '+15015550142', Body: 'stop' }; t.callback('/v2/twilio/reply', p, sign('/v2/twilio/reply', p)); p = { From: '+15015550142', Body: 'Yes' }; t.callback('/v2/twilio/reply', p, sign('/v2/twilio/reply', p));
    say(t.replies().length === 1 && t.replies()[0].body === 'Yes' && (await t.send(ask('ready:Y1'))).status === 'sent', 'YES is both: they can be texted again, and the shop still sees their answer');
    for (const x of ['Please stop texting me', 'dont text this number', 'I want to opt out', 'remove me']) { p = { From: '+15015550147', Body: x }; t.callback('/v2/twilio/reply', p, sign('/v2/twilio/reply', p)); say(t.replies()[0].stop === true && !t.replies()[0].stopped, 'pointed out to the shop: "' + x + '"'); }
    p = { From: '+15015550148', Body: 'I will stop by at 5' }; t.callback('/v2/twilio/reply', p, sign('/v2/twilio/reply', p)); const by5 = await t.send(ask('ready:Y2', '5015550148')); say(by5.status === 'sent', 'but nobody is stopped by a guess ("I will stop by at 5")');
    t.stopNumbers(['(501) 555-0147', 'not a number']); tw.got.length = 0; say(t.replies().some(x => x.stopped) && (await t.send(ask('ready:Y3', '5015550147'))).status === 'stopped' && !tw.got.length, 'a number the shop stops is not texted');
    // consent, groups, landlines, plain characters
    t = start(); for (const no of [undefined, {}, { at: NOON }, { words: 'x' }]) { r = await t.send(Object.assign(ask('ready:C1'), { agreed: no })); say(r.status === 'failed' && /said yes/.test(r.why) && !tw.got.length, 'no ready text without a recorded yes (' + JSON.stringify(no) + ')'); }
    // a link to a bill: only with their yes, only such a link, and at any hour
    const bill = (key, more) => Object.assign(ask(key, null, 'pay'), { body: 'Your bill at Diner: https://hub.example.com/pay/' + 'k'.repeat(24) }, more); t = start(); tw.got.length = 0; r = await t.send(bill('pay:1', { agreed: {} })); say(r.status === 'failed' && !tw.got.length, 'no bill by text without a recorded yes'); r = await t.send(bill('pay:2', { body: 'Buy one, get one free: https://hub.example.com/' })); say(r.status === 'failed' && /no link to a bill/.test(r.why) && !tw.got.length, 'a text for a bill has to hold one'); const day = clock; clock = NOON + 11 * 3600000; r = await t.send(bill('pay:3')); const other = await t.send(ask('ready:N9')); clock = day; say(r.status === 'sent' && other.status === 'held', 'the guest who waits at the table gets it at night too; a ready text waits for morning (' + r.status + ', ' + other.status + ')'); t = start(); tw.got.length = 0;
    const g3 = Object.assign(ask('ready:G3'), { covers: ['ready:G1', 'ready:G2', 'ready:G3'] }); await t.send(g3); const g1 = await t.send(ask('ready:G1')); await t.send(Object.assign(ask('ready:G2'), { covers: g3.covers })); say(tw.got.length === 1 && g1.status === 'sent' && t.status(['ready:G2']).texts['ready:G2'].status === 'sent', 'orders named in one text are not texted again one by one');
    await t.send(ask('ready:L1', '5015550149')); p = { MessageSid: 'SM2', MessageStatus: 'undelivered', ErrorCode: '30006' }; t.callback('/v2/twilio/status', p, sign('/v2/twilio/status', p)); tw.got.length = 0; r = await t.send(ask('ready:L2', '5015550149')); say(r.status === 'failed' && /landline/.test(r.why) && !tw.got.length, 'a landline is not tried again');
    await t.send(ask('ready:P1', '5015550150')); p = { MessageSid: 'SM1', MessageStatus: 'undelivered', ErrorCode: '30003' }; t.callback('/v2/twilio/status', p, sign('/v2/twilio/status', p)); say((await t.send(ask('ready:P2', '5015550150'))).status === 'sent', 'a phone that was only switched off is');
    tw.got.length = 0; await t.send(Object.assign(ask('ready:P3'), { body: 'It’s ready — “Dana” … 2 × shirts' })); say(/^It's ready - "Dana" \.\.\. 2 x shirts/.test(tw.got[0].Body), 'fancy characters are sent as plain ones');
    tw.got.length = 0; tw.how = 'stopped'; t = start(); r = await t.send(ask('ready:R1')); tw.how = 'ok'; tw.got.length = 0; const again = await t.send(ask('ready:R9')); say(r.status === 'stopped' && again.status === 'stopped' && !tw.got.length, 'a STOP only Twilio knew about is learned from its answer');
    // plain refusals, lost answers, crashes
    tw.how = 'refuse'; t = start(); r = await t.send(ask('ready:R1')); say(r.status === 'failed' && /not a phone number/.test(r.why), 'a refusal is "failed", with the reason'); tw.how = 'ok'; tw.got.length = 0; r = await t.send(ask('ready:R1')); say(r.status === 'sent' && tw.got.length === 1, 'and can be tried again');
    for (const how of ['hangup', 'silent', 'broken']) { tw.how = how; tw.got.length = 0; const f = path.join(dir, how + '.json'); t = start(f); r = await t.send(ask('ready:R1')); tw.how = 'ok'; const r2 = await t.send(ask('ready:R1')); const r3 = await start(f).send(ask('ready:R1')); say(r.status === 'unknown' && r2.status === 'unknown' && r3.status === 'unknown' && tw.got.length === 1, 'answer lost (' + how + '): "unknown", and never sent twice'); }
    t = start(null, { base: 'http://127.0.0.1:9' }); r = await t.send(ask('ready:R1')); say(r.status === 'failed' && /could not reach Twilio/.test(r.why), 'Twilio unreachable is "failed": nothing left the building');
    const fc = path.join(dir, 'crash.json'); tw.how = 'silent'; tw.got.length = 0; t = start(fc, { timeoutMs: 60000 }); t.send(ask('ready:R1')); while (!tw.got.length) await new Promise(s => setTimeout(s, 5)); tw.how = 'ok'; r = await start(fc).send(ask('ready:R1')); say(r.status === 'unknown' && tw.got.length === 1, 'a crash while sending: not sent a second time');
    // the clock
    clock = NIGHT; tw.got.length = 0; const fn = path.join(dir, 'night.json'); t = start(fn); r = await t.send(ask('ready:R1')); await t.send(ask('ready:R2', '5015550143')); await t.send(ask('ready:R3', '5015550144')); await t.morning(); say(r.status === 'held' && tw.got.length === 0, 'at 11 at night a text waits');
    say((await t.send(ask('alert:9', '5015550145', 'alert'))).status === 'sent', 'an emergency alert does not wait'); tw.got.length = 0;
    say(t.cancel('ready:R2').ok && !t.cancel('alert:9').ok, 'a waiting text can be taken back; a sent one cannot');
    p = { From: '+15015550144', Body: 'stop' }; t.callback('/v2/twilio/reply', p, sign('/v2/twilio/reply', p));
    clock = DAWN; t = start(fn); await Promise.all([t.morning(), t.morning()]); await t.morning(); say(tw.got.length === 1 && tw.got[0].To === '+15015550142', 'after 8 the right one goes out, once: not the one taken back, not the one who said STOP');
    clock = NIGHT; t = start(); await t.send(ask('ready:R1')); await t.send(Object.assign(ask('ready:R2'), { covers: ['ready:R1', 'ready:R2'], replaces: ['ready:R1'] })); clock = DAWN; tw.got.length = 0; await t.morning(); say(tw.got.length === 1, 'two orders ready the same night are one text in the morning');
    clock = NIGHT; t = start(); await t.send(ask('ready:R1')); clock = NIGHT + 34 * 3600000; tw.got.length = 0; await t.morning(); say(tw.got.length === 0 && t.status(['ready:R1']).texts['ready:R1'].status === 'failed', 'one that waited over a day is dropped'); clock = NOON;
    // who a device may text, and how much
    clock = NOON; t = start(); tw.got.length = 0; r = await t.send(ask('alert:a', '5015550199', 'alert')); say(r.status === 'failed' && !tw.got.length && /alert number/.test(r.why), 'an alert goes only to the shop\'s own alert number'); r = await t.send(ask('shifts:a', '5015550199', 'schedule')); say(r.status === 'failed' && !tw.got.length && /team/.test(r.why), 'and a schedule only to the team'); r = await t.send(ask('shifts:b', '5015550170', 'schedule')); say(r.status === 'sent', 'somebody on the team gets theirs');
    t = start(null, { perHour: 3 }); tw.got.length = 0; told.length = 0; for (const i of [1, 2, 3, 4, 5]) r = await t.send(ask('ready:h' + i, '501555016' + i), 'Counter'); say(r.status === 'failed' && r.needsYes && tw.got.length === 3 && told.length === 1 && told[0].station === 'Counter', 'a burst from one device stops, and the shop is told once');
    say((await t.send(ask('ready:h9', '5015550169'), 'Van')).status === 'sent', 'another device carries on'); say((await t.send(ask('alert:h', '5015550145', 'alert'), 'Counter')).status === 'sent', 'and an alert still goes'); t.allow('Counter', 'Olive'); say((await t.send(ask('ready:h4', '5015550164'), 'Counter')).status === 'sent', 'with a manager\'s yes it carries on');
    clock = NOON + 61 * 60000; told.length = 0; for (const i of [1, 2, 3, 4]) r = await t.send(ask('ready:k' + i, '501555016' + i), 'Counter'); say(r.status === 'failed' && told.length === 1, 'for an hour, not for good'); clock = NOON;
    clock = NOON; t = start(); for (let i = 0; i < 50; i++) await t.send(ask('alert:n' + i, '5015550145', 'alert'), 'Noisy'); r = await t.send(ask('alert:n50', '5015550145', 'alert'), 'Noisy'); say(r.status === 'failed' && /this device/.test(r.why), 'one device may send 50 alerts a day'); say((await t.send(ask('alert:real', '5015550145', 'alert'), 'Counter')).status === 'sent', 'which does not stop another device\'s alert'); for (let d = 0; d < 6; d++) for (let i = 0; i < 50; i++) await t.send(ask('alert:m' + d + '-' + i, '5015550145', 'alert'), 'Dev' + d); r = await t.send(ask('alert:last', '5015550145', 'alert'), 'Fresh'); say(r.status === 'failed' && /the shop already sent 300/.test(r.why), 'all together 300, and then it says it was the shop, not this device');
    r = await t.send(ask('odd:1', null, 'constructor')).catch(() => 'threw'); say(r.status === 'failed', 'a kind that is no kind is answered, not thrown');
    t = start(null, { perDay: 1 }); await t.send(ask('ready:d1')); say((await t.send(ask('alert:d', '5015550145', 'alert'))).status === 'sent', 'the daily limit does not stop an alert');
    // limits and settings
    t = start(null, { perDay: 2 }); await t.send(ask('a:01')); await t.send(ask('a:02')); tw.got.length = 0; r = await t.send(ask('a:03')); say(r.status === 'failed' && /daily limit/.test(r.why) && !tw.got.length, 'the daily limit holds');
    r = await start().send(ask('win:1', null, 'marketing')); say(r.status === 'failed' && !tw.got.length, 'there is no way to send marketing');
    for (const x of ['', '911', '555-0142', '1234567890', '+1']) { r = await start().send(ask('ready:R1', x)); say(r.status === 'failed' && !tw.got.length, 'not a phone number: "' + x + '"'); }
    r = await start(null, { on: false }).send(ask('ready:R1')); say(r.status === 'off' && !tw.got.length, 'switched off means nothing leaves');
    const fb = path.join(dir, 'torn.json'); fs.writeFileSync(fb, '{"texts":{'); let msg = ''; try { start(fb); } catch (e) { msg = e.message; } say(/cannot be read/.test(msg), 'a damaged record stops texting: a STOP could be in it');
    msg = ''; try { start(null, { missing: ['CUSTOMPOS_TZ'] }); } catch (e) { msg = e.message; } say(/CUSTOMPOS_TZ/.test(msg), 'switched on but half set up: it says what is missing');
    say(!/secret-token/.test(fs.readdirSync(dir).map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('')), 'the account secret is never written to disk');
    tw.got.length = 0; t = start(null, { from: 'MGabc' }); await t.send(ask('ready:R1')); say(tw.got[0].MessagingServiceSid === 'MGabc' && !tw.got[0].From, 'a Messaging Service id works in place of a number');
  } finally { open.forEach(x => x.close()); tw.close(); fs.rmSync(dir, { recursive: true, force: true }); }
  return bad;
}
const PLANTED = [
  ['texts are not written down before sending', "    try { save(); } catch (e) { t.status = 'failed'; t.why = 'the server could not write it down, so it was not sent'; delete t.sentAt; if (first) delete book.hello[t.to]; say(e.message); return view(t); }\n", ''],
  ['the same key sends again', "if (had && !/^(failed|stopped|cancelled)$/.test(had.status)) return view(had);", ''],
  ['a lost answer reads as failed', "t.status = 'unknown'; t.why = 'Twilio did not answer", "t.status = 'failed'; t.why = 'Twilio did not answer"],
  ['a crash while sending is forgotten', "if (t.status === 'sending') {", 'if (false) {'],
  ['STOP is ignored', "if (book.stop[to]) return", 'if (false) return'],
  ['STOP is ignored in the morning', "if (book.stop[t.to]) { t.status", 'if (false) { t.status'],
  ['signatures are not checked', 'if (!signed(cfg.token, cfg.publicUrl + door, params, signature)) return 403;', ''],
  ['nothing waits for morning', 'return h < 8 || h >= 21;', 'return false;'],
  ['the daily limit is ignored', "if (kind !== 'alert' && sentToday() >= cfg.perDay)", 'if (false)'],
  ['one device can use up the alerts of all', "return (t.from || '') === (who || ''); }).length >= ALERTS_A_DAY", 'return true; }).length >= ALERTS_A_DAY'],
  ['an alert goes to anyone', "if (own[kind] && own[kind].indexOf(to) < 0)", 'if (false)'],
  ['a burst is not stopped', 'if (kind !== \'alert\' && burst(who))', 'if (false)'],
  ['a missing yes is ignored', "if ((kind === 'ready' || kind === 'pay') && !(+yes.at > 0 && yes.words))", 'if (false)'],
  ['a text for a bill may say anything', "if (kind === 'pay' && !/", "if (false && !/"],
  ['a bill waits for morning', "kind !== 'pay' && quiet()", 'quiet()'],
  ['covered orders are texted again', "(t.covers || []).indexOf(k) >= 0", 'false'],
  ['YES is swallowed', "word === 'YES' || ", ''],
  ['landlines are tried again', 'if (book.landline[to])', 'if (false)'],
  ['the night\'s first text stays too', "o.status === 'held' && o.to === to", 'false'],
  ['a damaged record starts empty', "if (!j || !j.texts || !j.stop) throw", 'if (false) throw'] ];
(async () => {
  console.log('\n— texts through the hub (stand-in Twilio; nothing real is sent) —');
  const bad = await suite(require(FILE), true), src = fs.readFileSync(FILE, 'utf8'), Module = module.constructor; let missed = 0;
  await Promise.all(PLANTED.map(async function (m) { if (src.split(m[1]).length !== 2) { console.log('  ✗ planted mistake no longer fits: ' + m[0]); missed++; return; }
    const x = new Module(FILE + '#' + m[0]); x.filename = FILE; x.paths = module.paths; x._compile(src.replace(m[1], () => m[2]), FILE); let b; try { b = await suite(x.exports, false); } catch (e) { b = [String(e.message)]; }
    console.log((b.length ? '  ✓ ' : '  ✗ ') + 'caught when ' + m[0]); if (!b.length) missed++; }));
  console.log('\n' + (bad.length || missed ? 'TEXTS: ' + bad.length + ' failed, ' + missed + ' planted mistakes missed' : 'ALL TEXT CHECKS PASSED')); process.exit(bad.length || missed ? 1 : 0);
})().catch(e => { console.error('FATAL', e); process.exit(2); });
