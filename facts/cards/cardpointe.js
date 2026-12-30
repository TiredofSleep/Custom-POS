'use strict';
/* @hub @card @money — CARDPOINTE: the card terminals and the gateway of the shop's own merchant account (facts/cards/cardpointe.js). The shop's keys are in the server's own settings file and are
   sent to nobody but the card company. Two addresses: the terminal service (Bolt), which wakes a reader on the counter, and the gateway, which knows what became of a payment. A card number never
   comes here: the reader sends it scrambled, and what comes back of it is thrown away but for the last four digits. The calls are those a shop already runs with (dry-cleaner-pos, src/cardpointe) */
const http = require('http'), https = require('https');
const CARD_WAIT = 165000, ANSWER = 35000, LOCAL = /^127\.0\.0\.1:(\d+)$/, TAKEN = /queued|accept|process|settled/i;   /* the gateway's words for money that is on its way to the shop */
/* @card — one call, always answered: {status, json, headers}, and status 0 when nobody did or the answer was cut off */
function call(method, host, path, headers, body, wait) {
  return new Promise(function (ok) {
    const l = LOCAL.exec(host), data = body ? JSON.stringify(body) : null, q = (l ? http : https).request({ method: method, host: l ? '127.0.0.1' : host, port: l ? +l[1] : 443, path: path, headers: Object.assign({ 'content-type': 'application/json' }, data ? { 'content-length': Buffer.byteLength(data) } : {}, headers) }, function (r) {
      let t = ''; r.setEncoding('utf8'); r.on('data', function (d) { if (t.length < 1e6) t += d; }); r.on('end', function () { let j = null; try { j = JSON.parse(t); } catch (e) { /* not an answer we can read */ } ok({ status: r.statusCode, json: j, headers: r.headers }); }); r.on('error', function () { ok({ status: 0 }); }); r.on('close', function () { ok({ status: 0 }); }); });
    q.on('error', function (e) { ok({ status: 0, why: e.code || e.message }); }); q.setTimeout(wait, function () { q.destroy(); ok({ status: 0, why: 'no answer in time' }); }); if (data) q.write(data); q.end();
  });
}
/* @card @money — "12.34" as whole cents, or null */
function cents(v) { const t = String(v == null ? '' : v).trim(); return /^\d{1,9}(\.\d{1,2})?$/.test(t) ? Math.round(+t * 100) : null; }
/* @card @money — cents as the gateway writes them, and which brand a card's first digit means */
const dollars = function (n) { return (n / 100).toFixed(2); }, BRANDS = { 3: 'Amex', 4: 'Visa', 5: 'Mastercard', 6: 'Discover', 2: 'Mastercard' };
/* @card — what may be kept of a card: the brand and the last four digits */
function face(j) { const t = String(j.token || j.account || '').replace(/\D/g, ''); return { last4: t.slice(-4), brand: BRANDS[t.length > 4 && String(j.account || j.token)[0] === '9' ? t[1] : t[0]] || 'Card' }; }
/* @card @settings — cfg: {site, mid, user, pass, live, terminalHost, terminalKey, terminals: {reader: serial number}}, with gateway (a host) for the proofs */
function cardpointe(cfg) {
  const gate = cfg.gateway || cfg.site + (cfg.live ? '' : '-uat') + '.cardconnect.com', bolt = cfg.terminalHost || (cfg.live ? 'bolt.cardpointe.com' : 'bolt-uat.cardpointe.com'), login = { authorization: 'Basic ' + Buffer.from(cfg.user + ':' + cfg.pass).toString('base64') }, keys = new Map(), halted = new Map(), wait = cfg.wait || CARD_WAIT;
  const at = function (path) { return '/cardconnect/rest/' + path; }, term = function (path, reader, sk, body, ms) { return call('POST', bolt, path, Object.assign({ authorization: cfg.terminalKey }, sk ? { 'x-cardconnect-sessionkey': sk } : {}), Object.assign({ merchantId: cfg.mid, hsn: cfg.terminals[reader] }, body), ms || ANSWER); };
  /* the terminal does not know the session any more: it was switched off and on, or another connection took its place */
  const lost = function (r) { return /session/i.test(String((r.json || {}).errorMessage || '')); };
  /* @card — the key of a session with one terminal, kept until it runs out or the terminal does not know it any more */
  async function session(reader, again) { if (again) keys.delete(reader); const k = keys.get(reader); if (k && k.till > Date.now() + 5000) return k.key; const r = await term('/api/v2/connect', reader, null, { force: true }), raw = String((r.headers && r.headers['x-cardconnect-sessionkey']) || ''), key = raw.split(';')[0].trim(), m = /expires=([^;]+)/.exec(raw); if (!key) return ''; keys.set(reader, { key: key, till: (m && Date.parse(m[1])) || Date.now() + 540000 }); return key; }
  /* @card @money — one answer of the card company in the desk's words. An approval that does not say how much is looked up, never taken for the whole */
  function read(j) { const n = cents(j.amount); if (j.respstat === 'A') return !n ? { state: 'unknown', why: 'approved, but the answer does not say how much' } : Object.assign({ state: 'paid', cents: n, ref: j.retref || '' }, face(j)); return j.respstat === 'C' ? { state: 'no', why: j.resptext || 'Declined', declined: true } : { state: 'unknown', why: j.resptext || 'no clear answer' }; }
  /* @card @audit — what the gateway has under an order number. One that was voided charged nobody */
  async function look(order) {
    let r = null; for (const name of ['inquireByOrderid', 'inquireByOrderId']) { r = await call('GET', gate, at(name + '/' + encodeURIComponent(order) + '/' + encodeURIComponent(cfg.mid) + '/1'), login, null, ANSWER); if (r.status !== 404 && r.status !== 405) break; }
    if (r.status !== 200 || r.json == null) return { state: 'unknown', why: r.why || 'the card company answered ' + (r.status || 'nothing') }; const l = (Array.isArray(r.json) ? r.json : [r.json]).filter(Boolean), off = function (t) { return /void/i.test(String(t.setlstat || '')); }, live = l.filter(function (t) { return t.respstat === 'A' && !off(t); });
    if (live.length) return read(live[live.length - 1]); if (l.some(off)) return { state: 'no', why: 'it was cancelled. No card was charged' }; const t = l[0]; return !t || /not found/i.test(String(t.resptext || '')) ? { state: 'none' } : t.respstat === 'C' && t.retref ? read(t) : { state: 'unknown', why: String(t.resptext || 'no clear answer') };
  }
  /* @card @audit — whether what was held was taken: paid with how much, none when it is still only held, no when it was cancelled */
  async function taken(x) {
    let r = null; for (const name of ['inquireByOrderid', 'inquireByOrderId']) { r = await call('GET', gate, at(name + '/' + encodeURIComponent(x.order) + '/' + encodeURIComponent(cfg.mid) + '/1'), login, null, ANSWER); if (r.status !== 404 && r.status !== 405) break; }
    if (r.status !== 200 || r.json == null) return { state: 'unknown', why: r.why || 'the card company answered ' + (r.status || 'nothing') }; const l = (Array.isArray(r.json) ? r.json : [r.json]).filter(Boolean), t = l.find(function (y) { return x.ref && y.retref === x.ref; }) || (l.length === 1 && !x.ref ? l[0] : null), st = String((t && t.setlstat) || ''), n = t && cents(t.amount);
    return !t ? { state: 'unknown', why: 'the card company does not show that payment' } : /void/i.test(st) ? { state: 'no', gone: true, why: 'it was cancelled at the card company. No card was charged' } : TAKEN.test(st) ? (n ? { state: 'paid', cents: n } : { state: 'unknown', why: 'taken, but the answer does not say how much' }) : /^\s*auth/i.test(st) ? { state: 'none' } : /reject|declin/i.test(st) ? { state: 'no', why: 'the card company did not take it: ' + st } : { state: 'unknown', why: st || 'no clear answer' };
  }
  return {
    look: look,
    /* @card @money — wakes the reader and waits for the card. Cancelled, or in use by somebody else, is a plain no. "Timed out" is not: the approval may be on
       its way. Everything unclear is looked up. A session that was lost is connected again once, and only when that was said at once, nobody pressed Cancel, and the gateway knows of no payment */
    charge: async function (x) {
      const start = Date.now(), off = function () { return halted.get(x.reader) >= start; }, stopped = { state: 'no', why: 'stopped before a card was charged' }, sk = await session(x.reader); if (off()) return stopped; if (!sk) return { state: 'no', why: 'The reader does not answer. Is it on and connected? No card was charged' };
      const quick = function () { return Date.now() - began < 2000 && !off(); }; let began = Date.now(); const ask = { amount: x.cents, capture: !x.hold, includeExpirationDate: false, orderId: x.order }; let r = await term('/api/v4/authCard', x.reader, sk, ask, wait); let early = quick();
      if (lost(r) && early) { const y = await look(x.order); if (y.state !== 'none') return y; if (off()) return stopped; const k = await session(x.reader, true); if (off()) return stopped; if (!k) return { state: 'no', why: 'The reader does not answer. Is it on and connected? No card was charged' }; began = Date.now(); r = await term('/api/v4/authCard', x.reader, k, ask, wait); early = quick(); }
      const j = r.json || {};
      if (j.respstat) { const a = read(j); return a.state === 'unknown' || (a.state === 'paid' && a.cents > x.cents) ? look(x.order).then(function (y) { return y.state === 'none' ? a : y; }) : a; }
      if (j.errorMessage) { const t = String(j.errorMessage), a = await look(x.order); return a.state === 'none' ? (/cancel|busy|in use/i.test(t) && !/time|response/i.test(t) || (lost(r) && early) ? { state: 'no', why: t } : { state: 'unknown', why: t }) : a; }
      const a = await look(x.order); return a.state === 'none' ? { state: 'unknown', why: r.why || 'the reader gave no answer' } : a;
    },
    /* @card @money — a card typed into the card company's own field (itoke): what comes of it is a token, which only this shop's account can charge. Held or charged; everything unclear is looked up. ecomind says where the
       guest was: E online, T on the phone (typed: 'phone'), and nothing at all when the card was in the shop and somebody working typed it in (typed: 'here') */
    online: async function (x) {
      const r = await call('PUT', gate, at('auth'), login, Object.assign({ merchid: cfg.mid, account: x.token, expiry: x.expiry, amount: dollars(x.cents), currency: 'USD' }, x.typed === 'here' ? {} : { ecomind: x.typed === 'phone' ? 'T' : 'E' }, { capture: x.hold ? 'N' : 'Y', orderid: x.order }, x.postal ? { postal: x.postal } : {}), ANSWER), a = r.status === 200 && r.json && r.json.respstat ? read(r.json) : r.status === 401 || r.status === 403 ? { state: 'no', why: 'The restaurant\'s card account does not answer. Your card was not charged' } : { state: 'unknown', why: r.why || 'no clear answer' };
      if (a.state === 'no' || (a.state === 'paid' && a.cents <= x.cents)) return a; const y = await look(x.order); return y.state === 'none' ? { state: 'unknown', why: a.why || 'no clear answer' } : y;
    },
    /* @card @money — takes what was held, with the tip: once for one approval, whatever is asked again. A shop needs its card company's leave to take more than was held */
    take: async function (x) { if (!x.ref) return { state: 'no', why: 'the card company\'s number for that payment is not known. Take it in your card account' }; const r = await call('PUT', gate, at('capture'), login, { merchid: cfg.mid, retref: x.ref, amount: dollars(x.cents) }, ANSWER), j = r.json || {}, n = cents(j.amount); if (n && TAKEN.test(String(j.setlstat || ''))) return { state: 'paid', cents: n }; const y = await taken(x); return y.state === 'paid' || y.state === 'no' ? y : j.respstat === 'C' ? { state: 'no', why: String(j.resptext || 'the card company said no') } : { state: 'unknown', why: r.why || j.resptext || 'no clear answer' }; },
    taken: taken,
    stop: async function (reader) { halted.set(reader, Date.now()); const sk = await session(reader); if (sk && lost(await term('/api/v2/cancel', reader, sk, {}))) { const k = await session(reader, true); if (k) await term('/api/v2/cancel', reader, k, {}); } },
    /* @card @refund — the whole of a payment is voided when it was not settled yet: the guest never sees it. Anything else is a refund, which the card company takes only after it was settled */
    back: async function (x) {
      const put = function (path, body) { return call('PUT', gate, at(path), login, Object.assign({ merchid: cfg.mid, retref: x.ref }, body), ANSWER); }; if (!x.ref) return { state: 'no', why: 'the card company\'s number for that payment is not known. Give it back in your card account' };
      if (x.whole) { const v = (await put('void', {})).json || {}; if (v.respstat === 'A') return { state: 'paid', ref: v.retref || '' }; if (v.respstat !== 'C') return { state: 'unknown', why: v.resptext || 'no answer when it was cancelled' }; if (x.held || x.voidOnly) return { state: 'no', why: String(v.resptext || 'the card company did not cancel it') }; }
      const r = await put('refund', { amount: dollars(x.cents) }), j = r.json || {}; if (j.respstat === 'A') return { state: 'paid', ref: j.retref || '' }; if (j.respstat === 'C') return { state: 'no', why: /settl/i.test(String(j.resptext)) ? 'Part of a payment can go back only after tonight\'s settlement. Try again tomorrow, or give all of it back now' : String(j.resptext || 'the card company said no') }; return { state: 'unknown', why: r.why || j.resptext || 'no answer to the refund' };
    }
  };
}
/* how the card company's field looks on our page, and how long after the last key it gives the token */
const FIELD = 'body{margin:0;color:#5b6478;font-size:15px;font-family:system-ui,sans-serif}input,select{font-size:17px;height:46px;margin:4px 0 10px;padding:0 10px;border:1px solid #c5ccda;border-radius:10px;box-sizing:border-box;background:#fff;color:#1d2433}#ccnumfield{width:100%}.error{color:#a8281e;border-color:#a8281e}';
/* @card @settings — what this server has of cards, from its own settings: null, or {readers, driver, online?}. Refuses a half-filled set in words, so a shop does not find out at the counter */
function cardsFrom(env) {
  const list = String(env.CUSTOMPOS_READERS || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean), online = /^(on|1|yes)$/i.test(String(env.CUSTOMPOS_ONLINE_CARDS || '').trim()); if (!list.length && !online) return null;
  if (list.length === 1 && list[0].toLowerCase() === 'practice') return Object.assign({ readers: [{ reader: 'practice', name: 'Practice reader', practice: true }], driver: require('./practice').practice() }, online ? { online: { field: '/packs/restaurant/practice-card.html', practice: true } } : {});
  const need = Object.assign({ SITE: 'site', MID: 'mid', USER: 'user', PASS: 'pass' }, list.length ? { TERMINAL_KEY: 'terminalKey' } : {}), cfg = { live: String(env.CUSTOMPOS_CARDPOINTE_LIVE || '') === '1', terminals: {}, gateway: env.CUSTOMPOS_CARDPOINTE_GATEWAY || '', terminalHost: env.CUSTOMPOS_CARDPOINTE_TERMINAL_HOST || '' }; Object.keys(need).forEach(function (k) { const v = String(env['CUSTOMPOS_CARDPOINTE_' + k] || '').trim(); if (!v) throw new Error((list.length ? 'CUSTOMPOS_READERS names card readers' : 'CUSTOMPOS_ONLINE_CARDS is on') + ', but CUSTOMPOS_CARDPOINTE_' + k + ' is empty'); cfg[need[k]] = v; }); if (!/^[a-z0-9-]{1,40}$/i.test(cfg.site)) throw new Error('CUSTOMPOS_CARDPOINTE_SITE is one word, the first part of the address your card company gave you');
  const readers = list.map(function (t) { const m = /^([^=]{1,40})=([\w-]{4,40})$/.exec(t); if (!m) throw new Error('CUSTOMPOS_READERS is a list like Bar=SERIAL1,Window=SERIAL2, or the word practice'); const name = m[1].trim(); if (cfg.terminals[name]) throw new Error('two card readers are called ' + name); if (Object.keys(cfg.terminals).some(function (k) { return cfg.terminals[k] === m[2]; })) throw new Error('two names for one machine: ' + m[2]); cfg.terminals[name] = m[2]; return Object.assign({ reader: name, name: name }, cfg.live ? {} : { practice: true }); });
  return Object.assign({ readers: readers, driver: cardpointe(cfg) }, online ? { online: { practice: !cfg.live, field: 'https://' + cfg.site + (cfg.live ? '' : '-uat') + '.cardconnect.com/itoke/ajax-tokenizer.html?useexpiry=true&usecvv=true&cardnumbernumericonly=true&formatinput=true&enhancedresponse=true&tokenizewheninactive=true&inactivityto=800&css=' + encodeURIComponent(FIELD) } } : {});
}
module.exports = { cardpointe: cardpointe, cardsFrom: cardsFrom };
