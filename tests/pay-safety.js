/* @proof @card @money — against a stand-in processor: a lost answer is never called "not charged" unless that is certain, one key never charges twice, a part approval is never full payment, and no key means no service */
'use strict';
const http = require('http'), https = require('https'), fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync } = require('child_process');
const FILE = path.join(__dirname, '..', 'payments', 'pay-server.js'), SRC = fs.readFileSync(FILE, 'utf8');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'pay-safety-'));
Object.assign(process.env, { PAY_KEY: 'testkey', PAY_PROVIDER: 'cardconnect', CP_SITE: 'demo', CP_MID: '000', CP_USER: 'u', CP_PASS: 'p', CP_ENV: 'uat', CP_TERM_HSN: 'T1', CP_TERM_KEY: 't' });

/* the stand-in processor. `held` is what it really did, whatever it told the service; the word in the token (or `next`, for the terminal) picks the ending */
const P = { held: [], auths: [], refunds: [], cancels: 0, next: '', down: false, looks: 0, letter: 'C' };
/* @proof — one card request at the stand-in: decides, writes down what really happened, then answers or loses the answer */
function decide(how, body, asked, res, req) {
  P.auths.push(body);
  const t = { respstat: 'A', retref: 'R' + P.auths.length, orderid: body.orderid || body.orderId, amount: (asked / 100).toFixed(2), token: '9000000000001234', resptext: 'Approval' };
  if (/half/.test(how)) t.amount = (asked / 200).toFixed(2); if (/noamount/.test(how)) delete t.amount;
  if (/decline/.test(how)) { t.respstat = 'C'; t.resptext = 'Declined'; }
  const keep = () => P.held.push(t), say = (o, code) => { res.statusCode = code || 200; res.end(JSON.stringify(o)); };
  if (/late/.test(how)) { setTimeout(keep, 120); return req.socket.destroy(); }       // the line drops now, the bank says yes a moment later
  if (/lost/.test(how)) { keep(); return req.socket.destroy(); }                      // charged, answer lost
  if (/hang/.test(how)) { keep(); return; }                                           // charged, never answers
  if (/fault/.test(how)) { keep(); return say({}, 500); }                             // charged, then a server fault
  if (/never/.test(how)) return req.socket.destroy();                                 // not charged, answer lost
  if (/retry/.test(how)) { keep(); return say({ respstat: 'B', respcode: '62', resptext: 'Timed out' }); }
  if (/bad/.test(how)) return say({ message: 'bad request' }, 400);
  if (/cancel/.test(how)) { if (/yes/.test(how)) keep(); return say(Object.assign({ errorCode: 8, errorMessage: 'Authorization cancelled' }, /yes/.test(how) ? { authResponse: t } : {}), 500); }   // the real approval can sit inside a cancelled reply
  keep(); say(/misread/.test(how) ? Object.assign({}, t, { amount: '0.50' }) : t);     // misread: the reply shows less than the processor's own record
}
const processor = http.createServer((req, res) => {
  let b = ''; req.on('data', d => b += d); req.on('end', () => {
    const body = b ? JSON.parse(b) : {}, u = req.url, none = { respstat: P.letter, respcode: '29', resptext: 'Txn not found' };   // which letter comes with it is not known, so every one is tried
    if (P.down && !/\/auth$|authCard/.test(u)) return req.socket.destroy();
    if (/\/rest\/auth$/.test(u)) return decide(body.account, body, Math.round(Number(body.amount) * 100), res, req);
    if (/authCard$/.test(u)) return decide(P.next, body, body.amount, res, req);
    if (/\/connect$/.test(u)) { res.setHeader('X-CardConnect-SessionKey', 'S1;expires=x'); return res.end('{}'); }
    if (/inquireByOrderid/.test(u)) { P.looks++; const hit = P.held.filter(t => t.orderid === u.split('/')[4]); return res.end(JSON.stringify(hit.length === 1 ? hit[0] : hit.length ? hit : none)); }
    if (/\/rest\/void$/.test(u) && P.voidHow) { const how = P.voidHow; P.voidHow = ''; if (how === 'lost') return req.socket.destroy(); setTimeout(() => res.end(JSON.stringify({ respstat: 'A', retref: body.retref })), 150); return; }
    if (/\/rest\/void$/.test(u)) { const hit = P.held.find(t => t.retref === body.retref); if (hit) hit.setlstat = 'Voided'; return res.end(JSON.stringify(hit ? { respstat: 'A', retref: body.retref, authcode: 'REVERS' } : none)); }
    if (/voidByOrderId$/.test(u)) { P.cancels++; const hit = P.held.find(t => t.orderid === body.orderid); if (!hit) return res.end(JSON.stringify(none)); hit.setlstat = 'Voided'; return res.end(JSON.stringify({ respstat: 'A' })); }
    if (/\/refund$/.test(u)) { P.refunds.push(body); if (body.retref === P.lose) return req.socket.destroy(); return res.end(JSON.stringify({ respstat: 'A', retref: 'F1', amount: body.amount })); }
    res.statusCode = 404; res.end();
  });
});
/* what the customer's card is really out, in cents, as the stand-in processor holds it */
const taken = () => P.held.filter(t => t.respstat === 'A' && t.setlstat !== 'Voided').reduce((s, t) => s + Math.round(Number(t.amount || 0) * 100), 0);

/* @proof — a fresh copy of the service (from the given source and data folder) listening on its own port; every wait is shortened */
async function start(src, data, env) {
  const f = path.join(TMP, 'svc-' + Math.random().toString(36).slice(2) + '.js'); fs.writeFileSync(f, src);
  const was = Object.assign({}, process.env); Object.assign(process.env, { PAY_DATA: data }, env || {});
  const m = require(f); process.env = was;
  Object.assign(m.WAIT, { gateway: 200, terminal: 200, look: 3, lookAgain: 10, cancelGap: 3 });
  await new Promise(r => m.server.listen(0, '127.0.0.1', r));
  m.call = (url, body, auth) => new Promise((ok, no) => { const r = http.request({ method: 'POST', host: '127.0.0.1', port: m.server.address().port, path: url, headers: { Authorization: auth || 'Bearer testkey' } }, x => { let b = ''; x.on('data', d => b += d); x.on('end', () => ok(Object.assign(JSON.parse(b), { http: x.statusCode }))); }); r.on('error', no); r.end(JSON.stringify(body)); });
  m.stop = () => { m.server.closeAllConnections(); return new Promise(r => m.server.close(r)); };
  return m;
}
/* @proof — runs every check against one version of the service; returns name → true/false */
async function prove(src) {
  const r = {}, data = fs.mkdtempSync(path.join(TMP, 'd-')); let m = await start(src, data), n = 0;
  Object.assign(P, { held: [], auths: [], refunds: [], cancels: 0, next: '', down: false });
  /* @proof — one charge under a new key, with what it did to the customer's card */
  const pay = async (token, cents, key) => { const before = taken(); const a = await m.call('/charge', { idemKey: key || 'k' + (++n), amountCents: cents || 1250, token }); return Object.assign(a, { took: taken() - before }); };
  let a, b;
  a = await pay('ok'); r['a plain approval still works'] = a.status === 'approved' && a.amountCents === 1250 && a.took === 1250;
  a = await pay('decline'); r['a bank decline is "declined"'] = a.status === 'declined' && a.took === 0;

  const lost = [await pay('lost'), await pay('hang'), await pay('fault'), await pay('retry')];
  r['charged, answer lost: it is found and counts as the payment'] = lost.every(x => x.status === 'approved' && x.amountCents === 1250 && x.took === 1250);
  a = await pay('late'); await new Promise(ok => setTimeout(ok, 150)); r['a charge that lands after the line dropped is not called "not charged"'] = a.status === 'approved' && taken() === 1250 * 6;
  const nothing = []; for (P.letter of ['A', 'B', undefined, 'C']) nothing.push(await pay('never'));
  r['not charged, answer lost: it says so, whatever letter comes with "not found"'] = nothing.every(x => x.status === 'error' && /Nothing was charged/.test(x.message) && x.took === 0);
  a = await pay('bad'); r['a refused request is "not charged"'] = a.status === 'error' && /Nothing was charged/.test(a.message);
  P.down = true; a = await pay('lost', 700, 'stuck'); const sent = P.auths.length;
  b = await m.call('/charge', { idemKey: 'stuck', amountCents: 700, token: 'ok' });
  r['nobody can say: "unknown", and the same key does not charge again'] = a.status === 'unknown' && /Do NOT/.test(a.message) && b.status === 'unknown' && P.auths.length === sent;
  await m.stop(); m = await start(src, data); P.down = false;
  b = await m.call('/charge', { idemKey: 'stuck', amountCents: 700, token: 'ok' });
  r['after a restart the same key finds that payment instead of charging'] = b.status === 'approved' && b.amountCents === 700 && P.auths.length === sent;

  let c = P.auths.length; a = await pay('ok', 900, 'same'); b = await m.call('/charge', { idemKey: 'same', amountCents: 900, token: 'ok' });
  await m.stop(); m = await start(src, data); const again = await m.call('/charge', { idemKey: 'same', amountCents: 900, token: 'ok' });
  r['the same key charges once, also after a restart'] = P.auths.length === c + 1 && [b, again].every(x => x.status === 'approved' && x.ref === a.ref && x.repeat === true);
  c = P.auths.length; const looks = P.looks, five = await Promise.all([1, 2, 3, 4, 5].map(() => m.call('/charge', { idemKey: 'tap', amountCents: 800, token: 'ok' })));
  r['five presses at once charge once'] = P.auths.length === c + 1 && P.looks === looks && five.every(x => x.status === 'approved' && x.ref === five[0].ref);
  c = P.auths.length; const cut = m.call('/charge', { idemKey: 'crash', amountCents: 850, token: 'hang' }).catch(() => {});   // the service dies while the card is being charged
  while (P.auths.length === c) await new Promise(ok => setTimeout(ok, 2));
  const next = await start(src, data); b = await next.call('/charge', { idemKey: 'crash', amountCents: 850, token: 'ok' }); await next.stop(); await cut;
  r['a crash in the middle of a charge does not lead to a second one'] = b.status === 'approved' && b.amountCents === 850 && P.auths.length === c + 1;
  c = P.auths.length; b = await m.call('/charge', { idemKey: 'same', amountCents: 901, token: 'ok' }); a = await m.call('/charge', { amountCents: 900, token: 'ok' });
  r['a key for another amount, or no key, is refused'] = b.http === 409 && a.http === 400 && P.auths.length === c;
  a = await pay('decline', 600, 'again'); b = await pay('ok', 600, 'again'); r['after a decline the same sale can be tried again'] = a.status === 'declined' && b.status === 'approved' && b.took === 600;
  r['every attempt has its own order number'] = new Set(P.auths.map(x => x.orderid || x.orderId)).size === P.auths.length && P.auths.every(x => /^(?=.*[A-Z])[A-Z0-9]{16}$/.test(x.orderid || x.orderId));

  a = await pay('half', 1250); r['a part approval says what was taken and what is left'] = a.status === 'partial' && a.amountCents === 625 && a.requestedCents === 1250 && a.remainingCents === 625;
  a = await pay('misread', 1250); r['a short amount in the reply is checked first, and the processor\'s record wins'] = a.status === 'approved' && a.amountCents === 1250;
  P.down = true; a = await pay('half', 1250); P.down = false; r['a short amount nobody can confirm is "unknown"'] = a.status === 'unknown' && /Do NOT/.test(a.message);
  a = await pay('half lost', 1250); r['a part approval found by looking is still partial'] = a.status === 'partial' && a.amountCents === 625;
  c = P.cancels; a = await pay('noamount'); r['an approval with no amount is "unknown", not full payment, and is not cancelled'] = a.status === 'unknown' && P.cancels === c;

  /* @proof — one terminal charge with the given ending */
  const tap = async (how, cents) => { P.next = how; const before = taken(); const x = await m.call('/terminal/charge', { idemKey: 't' + (++n), amountCents: cents }); return Object.assign(x, { took: taken() - before }); };
  a = await tap('ok', 1000); b = await tap('half', 1000); r['terminal: approved, and partial'] = a.status === 'approved' && a.took === 1000 && b.status === 'partial' && b.amountCents === 500;
  a = await tap('lost', 1000); b = await tap('late', 1000); r['terminal: a lost answer is found'] = a.status === 'approved' && b.status === 'approved';
  a = await tap('cancel', 1000); b = await tap('cancel yes', 1000); r['terminal: a cancelled tap takes nothing, even if the bank had said yes'] = [a, b].every(x => x.status === 'error' && /Nothing was charged/.test(x.message) && x.took === 0);

  /* @proof — one refund; `sent` is what the processor was really asked to give back for it, in cents */
  const back = async (key, ref, cents) => { const n0 = P.refunds.length, x = await m.call('/refund', Object.assign({ idemKey: key, ref }, cents == null ? {} : { amountCents: cents })); return Object.assign(x, { sent: P.refunds.slice(n0).map(q => q.amount === undefined ? 'all' : Math.round(Number(q.amount) * 100)) }); };
  P.letter = 'C'; const R1 = (await pay('ok', 1000)).ref, b1 = await back('f1', R1, 300), b2 = await back('f1', R1, 300);
  P.lose = (await pay('ok', 1000)).ref; const gone = await back('f2', P.lose, 300), gone2 = await back('f2', P.lose, 300);
  r['a refund goes out once, and a lost one is "unknown" and not sent again'] = b1.status === 'refunded' && b1.sent[0] === 300 && b2.repeat === true && !b2.sent.length && gone.status === 'unknown' && gone.sent.length === 1 && gone2.status === 'unknown' && !gone2.sent.length;
  const over = await back('f3', R1, 701), left = await back('f3', R1, 700), none = await back('f4', R1, 1);
  r['no more goes back than is left on that charge, and the same key may then ask for less'] = over.status === 'error' && !over.sent.length && /\$7\.00/.test(over.message) && left.status === 'refunded' && none.status === 'error' && !none.sent.length;
  const R2 = (await pay('ok', 1000)).ref, two = await Promise.all([back('g1', R2, 600), back('g2', R2, 600)]);
  r['two refunds at the same moment cannot give back more than was taken'] = two.map(x => x.status).sort().join() === 'error,refunded';
  const rest = await back('f5', R2), all = await back('f6', R2); r['"all of it" means what is left'] = rest.status === 'refunded' && rest.sent[0] === 400 && all.status === 'error' && !all.sent.length;
  const l700 = await back('f7', P.lose, 701), l2 = await back('f8', P.lose, 700); r['a refund nobody is sure of counts as given back'] = l700.status === 'error' && !l700.sent.length && l2.sent.length === 1;
  const half = (await pay('half', 1000)).ref, h = [await back('h1', half, 501), await back('h2', half, 500)]; r['of a part approval only the part that was taken'] = h[0].status === 'error' && h[1].status === 'refunded';
  const strange = await back('f9', 'R999', 100); r['a charge this service never took is not refunded'] = strange.status === 'error' && !strange.sent.length;
  const V = (await pay('ok', 1000)).ref, v = await m.call('/void', { ref: V }), vb = await back('v1', V, 100); r['nor one that was voided'] = v.status === 'voided' && vb.status === 'error' && !vb.sent.length;
  const V2 = (await pay('ok', 1000)).ref; await m.call('/void', { ref: V2 }); const held2 = P.held; P.held = P.held.filter(t => t.retref !== V2); const v2 = await m.call('/void', { ref: V2 }); P.held = held2; const vb2 = await back('v2', V2, 1000); r['also when it was voided twice and the second time the processor said no'] = v2.status !== 'voided' && vb2.status === 'error' && !vb2.sent.length;
  const V3 = (await pay('ok', 1000)).ref; P.voidHow = 'lost'; const v3 = await m.call('/void', { ref: V3 }), held3 = P.held; P.held = P.held.filter(t => t.retref !== V3); await m.call('/void', { ref: V3 }); P.held = held3; const vb3 = await back('v3', V3, 1000); r['a void nobody could confirm counts as one, also after a later no'] = v3.status === 'unknown' && vb3.status === 'error' && !vb3.sent.length;
  const V4 = (await pay('ok', 1000)).ref; P.voidHow = 'slow'; const going = m.call('/void', { ref: V4 }); await new Promise(z => setTimeout(z, 40)); const vb4 = await back('v4', V4, 1000); await going; r['while a void is on its way nothing is refunded'] = vb4.status === 'error' && !vb4.sent.length;
  const V5 = (await pay('ok', 1000)).ref; await back('v5', V5, 100); const v5 = await m.call('/void', { ref: V5 }); r['a charge some money went back on is not voided'] = v5.status === 'error' && P.held.find(t => t.retref === V5).setlstat !== 'Voided';
  P.next = 'ok'; const tp = (await m.call('/terminal/charge', { idemKey: 'tb', amountCents: 900 })).ref, tb = [await back('u1', tp, 901), await back('u2', tp, 900)]; r['the same for a card held at the reader'] = tb[0].status === 'error' && tb[1].status === 'refunded';
  const R3 = (await pay('ok', 1000)).ref; await back('w1', R3, 900); await m.stop(); m = await start(src, data); const w = await back('w2', R3, 101); r['it remembers after a restart'] = w.status === 'error' && !w.sent.length;
  c = P.auths.length; const odd = await Promise.all([-5, 0, 12.5, '1250', null].map((x, i) => m.call('/charge', { idemKey: 'o' + i, amountCents: x, token: 'ok' })));
  r['an amount that is not whole cents above zero is refused'] = odd.every(x => x.http === 400) && P.auths.length === c;
  const saved = fs.readFileSync(path.join(data, fs.readdirSync(data)[0]), 'utf8'); await m.call('/charge', { idemKey: 'cv', amountCents: 500, token: 'ok-TOKEN', cvv: '987' });
  r['the book keeps no card token or security code'] = saved.length > 100 && !/TOKEN|987/.test(fs.readFileSync(path.join(data, fs.readdirSync(data)[0]), 'utf8').replace(/"(at|orderid)":"[^"]*"/g, ''));
  c = P.auths.length; b = await m.call('/charge', { idemKey: 'x1', amountCents: 500, token: 'ok' }, 'Bearer nope'); await m.stop();
  m = await start(src, data, { PAY_KEY: '' }); a = await m.call('/charge', { idemKey: 'x2', amountCents: 500, token: 'ok' }, 'Bearer '); await m.stop();
  r['the wrong key, or a service with no key, moves no money'] = a.http === 401 && b.http === 401 && P.auths.length === c;
  return r;
}
/* planted mistakes: each puts one old fault back, and the named check must notice */
const PLANTS = [
  ['while a void is on its way nothing is refunded', 'if (h && !h.voided) note(rec);', ''],
  ['a charge some money went back on is not voided', 'if (h && h.back) return', 'if (false) return'],
  ['charged, answer lost: it is found and counts as the payment', "if (out.status === 'unclear') {", "if (out.status === 'unclear') out = notCharged('No answer.'); if (false) {"],
  ['a charge that lands after the line dropped is not called "not charged"', 'Math.max(WAIT.lookAgain, landsBy - Date.now())', 'WAIT.lookAgain'],
  ['the same key charges once, also after a restart', 'if (moved) return Object.assign({}, old.result, { repeat:true });', ''],
  ['a crash in the middle of a charge does not lead to a second one', 'try { note(rec); }', 'try { book.set(rec.idemKey, rec); }'],
  ['five presses at once charge once', 'running.set(key, { want, answer });', ''],
  ['a part approval says what was taken and what is left', 'else if (got < askedCents) partial(out, askedCents);', ''],
  ['an approval with no amount is "unknown", not full payment, and is not cancelled', "if (got == null || (got === 0 && askedCents > 0)) {", 'if (got == null) out.amountCents = askedCents; if (false) {'],
  ['not charged, answer lost: it says so, whatever letter comes with "not found"', "t && !/not found/i.test(String(t.resptext || ''))", 't'],
  ['a short amount in the reply is checked first, and the processor\'s record wins', "if (out.status !== 'partial') return out;", 'return out;'],
  ['terminal: a cancelled tap takes nothing, even if the bank had said yes', "if (q.is === 'approved' && !cancelled) {", "if (q.is === 'approved') {"],
  ['no more goes back than is left on that charge, and the same key may then ask for less', 'cents != null && cents > left ?', 'false ?'],
  ['two refunds at the same moment cannot give back more than was taken', "(r.result && !/^(refunded|voided|unknown)$/.test(s))", "!r.result || !/^(refunded|voided|unknown)$/.test(s)"],
  ['a refund nobody is sure of counts as given back', "(refunded|voided|unknown)", "(refunded|voided)"],
  ['a charge this service never took is not refunded', 'if (!h) return', 'if (!h) return { cents }; if (!h) return'],
  ['nor one that was voided', 'if (h.voided) return', 'if (false) return'],
  ['also when it was voided twice and the second time the processor said no', 'if (h && !(done && out.status !== \'voided\'))', 'if (h)'],
  ['the wrong key, or a service with no key, moves no money', 'if (!KEY) return false;', 'if (!KEY) return true;'],
];
(async () => {
  let ok = true; /* @proof — prints one check and remembers a failure */
  const say = (name, v) => { console.log((v ? '✓ ' : '✗ ') + name); if (!v) ok = false; };
  await new Promise(r => processor.listen(0, '127.0.0.1', r));
  https.request = (o, cb) => http.request(Object.assign({}, o, { host: '127.0.0.1', port: processor.address().port, agent: false }), cb);   // every call the service makes to the processor lands on the stand-in
  Object.entries(await prove(SRC)).forEach(([k, v]) => say(k, v));
  for (const [name, find, repl] of PLANTS) {
    if (SRC.split(find).length !== 2) { say('planted mistake fits: ' + name, false); continue; }
    say('control: a planted mistake is caught: ' + name, (await prove(SRC.replace(find, () => repl)))[name] === false);
  }
  /* @proof — starts the real file on its own and returns its exit code and words */
  const run = (env, dir) => { const x = spawnSync(process.execPath, [FILE], { env: Object.assign({ PATH: process.env.PATH, PAY_DATA: dir, PAY_PORT: '0' }, env), encoding: 'utf8', timeout: 1500 }); return { code: x.status, out: x.stdout + x.stderr }; };
  const nokey = run({}, path.join(TMP, 'n1')); say('with no PAY_KEY it refuses to start', nokey.code === 1 && /PAY_KEY is not set/.test(nokey.out));
  const dir = path.join(TMP, 'n2'); fs.mkdirSync(dir); const line = JSON.stringify({ idemKey: 'a', kind: 'charge', amountCents: 5, orderid: 'P1', at: 'then' }) + '\n';
  fs.writeFileSync(path.join(dir, 'sim.jsonl'), line + '{"idemKey":"b"'); const torn = run({ PAY_KEY: 'k' }, dir);
  say('a line cut short by a crash is dropped, and an unanswered charge is listed at start', /never got a clear answer/.test(torn.out) && fs.readFileSync(path.join(dir, 'sim.jsonl'), 'utf8') === line);
  fs.writeFileSync(path.join(dir, 'sim.jsonl'), 'junk\n' + line); const hurt = run({ PAY_KEY: 'k' }, dir); say('a damaged book stops it instead of forgetting a charge', hurt.code === 1 && /damaged at line 1/.test(hurt.out));
  processor.closeAllConnections(); processor.close(); fs.rmSync(TMP, { recursive: true });
  console.log(ok ? 'ALL PAYMENT SAFETY CHECKS PASSED' : 'FAILED'); process.exit(ok ? 0 : 1);
})().catch(e => { console.error('FATAL', e); process.exit(2); });
