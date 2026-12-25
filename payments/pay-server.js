#!/usr/bin/env node
/* @card @money — the payments service a merchant runs on their own server: charge, refund, void and terminal behind one small API; the processor's keys live only here */
'use strict';
/*
 * customPOS Payments Service — a standalone card-processing service, NOT READY FOR REAL CARDS
 * ==============================================================================
 * Runs on the MERCHANT'S OWN server. Gives ANY point-of-sale — customPOS or a
 * third-party system — one small, neutral HTTP API in front of CardConnect / CardPointe
 * (Fiserv). Tested on its simulator and a stand-in processor, never the real one, and
 * customPOS does not use it yet. What is still open is listed in payments/README.md.
 *
 * How a POS would use it (the full card number never comes here; a cvv does if you send one):
 *   1. The browser captures the card with the processor's HOSTED iFrame tokenizer
 *      (or a registered physical terminal). That yields a TOKEN, not a card number.
 *   2. The POS backend calls this service with the token: POST /charge, /refund, /void.
 *   3. This service calls CardConnect and returns a normalized
 *      result. Every processor-specific quirk lives in here; the POS just speaks cents.
 *
 * Four rules it keeps about money:
 *   - every charge and refund carries the caller's idemKey; the same key never moves money twice,
 *     even after a restart (the answers are kept in PAY_DATA);
 *   - an answer that never came is looked up, then cancelled, and only then called "not charged";
 *     if neither can be confirmed the answer is "unknown", never "declined" or "error";
 *   - the amount in an answer is what the processor approved; less than asked is "partial";
 *   - with no PAY_KEY it does not start, and no money request is answered.
 *
 * Zero dependencies (Node http/https only). Credentials come from the ENVIRONMENT —
 * no secrets in this file or the repo. See payments/README.md for the full guide,
 * the REST reference, and the per-merchant go-live checklist.
 *
 *   PAY_KEY=... PAY_PROVIDER=cardconnect CP_SITE=... CP_MID=... CP_USER=... CP_PASS=... \
 *     node payments/pay-server.js
 *
 * With no processor configured it runs the SIMULATOR provider, so a POS can integrate
 * and demo end-to-end before any merchant account exists.
 */
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PAY_PORT || 8091);
const KEY = process.env.PAY_KEY || '';                                   // shared secret; callers send Authorization: Bearer <KEY>
const PROVIDER = (process.env.PAY_PROVIDER || (process.env.CP_MID ? 'cardconnect' : 'sim')).toLowerCase();

const CP = {
  site: process.env.CP_SITE || '',
  mid:  process.env.CP_MID  || '',
  user: process.env.CP_USER || '',
  pass: process.env.CP_PASS || '',
  env:  (process.env.CP_ENV || 'uat').toLowerCase()                       // 'uat' | 'prod'
};
const TERM = {
  host: process.env.CP_TERM_HOST || 'bolt-uat.cardpointe.com',
  hsn:  process.env.CP_TERM_HSN  || '',
  key:  process.env.CP_TERM_KEY  || ''
};

/* How long to wait, in ms. The gateway answers a charge within about 32 s; a terminal gives the customer 2 minutes first.
   After a lost answer: a first look, a second one in case the charge was still on its way, and a gap between cancels. */
const WAIT = { gateway: 35000, terminal: 165000, look: 3000, lookAgain: 12000, cancelGap: 2000 };

/* ---------- helpers ---------- */
/* @card — the processor's address: the test system unless the environment says prod */
function gwHost(){ return CP.env === 'prod' ? CP.site + '.cardconnect.com' : CP.site + '-uat.cardconnect.com'; }
/* @card @permission — the processor login, built from the server's environment and never sent to a till */
function authHeader(){ return 'Basic ' + Buffer.from(CP.user + ':' + CP.pass).toString('base64'); }
/* @card @money — whole cents as the dollar text the processor wants */
function dollars(cents){ return (Math.round(cents) / 100).toFixed(2); }   // gateway wants a dollar STRING
/* @card @money @parse — the processor's amount in whole cents: "5.00" is dollars, "500" is already cents; anything else is null, never a guess */
function centsOf(v){
  const t = v == null ? '' : String(v).trim();
  return /^\d+$/.test(t) ? Number(t) : /^\d*\.\d{1,2}$/.test(t) ? Math.round(Number(t) * 100) : null;
}
/* @card @parse — one answer shape whatever the processor. Only a clear yes or a clear no is passed on: a lost, retry or unreadable answer
   is "unclear", and so is an approval that does not say how much. "over" means the attempt has ended, so nothing more can land */
function normalize(kind, j, askedCents){
  const said = j && j.respstat;
  if (said !== 'A' && said !== 'C') return { status:'unclear', over:!!said, message: (j && (j.resptext || j.errorMessage)) || 'no answer from the processor' };
  const got = centsOf(j.amount), out = {
    status: said === 'C' ? 'declined' : kind === 'refund' ? 'refunded' : kind === 'void' ? 'voided' : 'approved',
    ref: j.retref || '',
    brand: j.binname || j.card || '',
    last4: (j.token && String(j.token).slice(-4)) || (j.account && String(j.account).slice(-4)) || '',
    amountCents: got == null ? undefined : got,
    authcode: j.authcode || '',
    cvv: j.cvvresp || '',
    message: j.resptext || ''
  };
  if (kind === 'charge' && said === 'A') {
    if (got == null || (got === 0 && askedCents > 0)) { out.status = 'unclear'; out.over = true; out.message = 'approved, but the processor did not say how much'; }
    else if (got < askedCents) partial(out, askedCents);
  }
  return out;
}
/* @card @money — turn an approval for less than was asked into its own status, so nothing that checks for "approved" can take it as paid in full */
function partial(out, askedCents){
  out.status = 'partial'; out.requestedCents = askedCents; out.remainingCents = askedCents - out.amountCents;
  out.message = 'Only $' + dollars(out.amountCents) + ' of $' + dollars(askedCents) + ' was approved and taken. Collect the rest another way, or void this one.';
  return out;
}
/* @card — nothing was charged and that is certain, so the same sale may be tried again */
function notCharged(why){ return { status:'error', message: why + ' Nothing was charged.' }; }
/* @card — wait this many ms */
function pause(ms){ return new Promise(ok => setTimeout(ok, ms)); }
/* @card — a number for this one attempt, always with letters: the gateway hides an all-digit one that looks like a card number */
function newOrderId(){ return ('P' + Date.now().toString(36) + crypto.randomBytes(4).toString('hex')).toUpperCase().slice(0, 16); }
/* @card — one call to the processor; it always resolves, so a timeout or a dead line comes back as an error the till can show */
function httpsJson(method, host, path, headers, body, ms){
  return new Promise((resolve) => {
    const data = body ? JSON.stringify(body) : null;
    const opts = { method, host, path, headers: Object.assign({ 'Content-Type':'application/json' }, headers) };
    if (data) opts.headers['Content-Length'] = Buffer.byteLength(data);
    const r = https.request(opts, (res) => { let b=''; res.on('data', d=>b+=d); res.on('end', () => { let j=null; try{ j=JSON.parse(b); }catch(_){} resolve({ status:res.statusCode, json:j, headers:res.headers }); }); });
    r.on('error', e => resolve({ status:0, error:e.message, neverSent:/^(ENOTFOUND|EAI_AGAIN|ECONNREFUSED|EHOSTUNREACH|ENETUNREACH)$/.test(e.code || '') }));
    r.setTimeout(ms || WAIT.gateway, () => { r.destroy(); resolve({ status:0, error:'processor timeout' }); });
    if (data) r.write(data); r.end();
  });
}

/* @card @parse — read what came back from a money request. "Not charged" is said only when the line never opened or the request itself was
   refused; a timeout, a dropped line or a server fault may still have charged the card, so it is unclear */
function readAnswer(kind, r, askedCents){
  if (r.json && r.json.respstat) return normalize(kind, r.json, askedCents);
  if (r.neverSent) return notCharged('Could not reach the processor (' + r.error + ').');
  if (r.status >= 400 && r.status < 500 && r.status !== 408 && r.status !== 429) return notCharged('The processor refused the request (HTTP ' + r.status + ').');
  return { status:'unclear', message: r.error || (r.json && r.json.errorMessage) || ('HTTP ' + r.status) };
}

/* ---------- provider: CARDCONNECT (not yet run against the real processor) ---------- */
const cardconnect = {
  async charge(amountCents, o, orderid){
    const body = { merchid:CP.mid, orderid, currency:'USD', account:o.token, amount:dollars(amountCents), capture:o.capture===false?'N':'Y' };
    if (o.expiry) body.expiry = o.expiry;                                 // MMYY when charging a tokenized PAN
    if (o.cvv) body.cvv2 = o.cvv;                                         // only on initial capture / token storage
    if (o.ecomind) body.ecomind = o.ecomind;                             // 'E' e-commerce · 'R' recurring
    if (o.cof) { body.cof = o.cof; body.cofscheduled = o.cofscheduled || 'N'; }   // 'C' customer- / 'M' merchant-initiated
    const r = await httpsJson('PUT', gwHost(), '/cardconnect/rest/auth', { Authorization:authHeader() }, body);
    return this._sure(readAnswer('charge', r, amountCents), orderid, amountCents);
  },
  async refund(ref, amountCents){
    const body = { merchid:CP.mid, retref:ref };
    if (amountCents != null) body.amount = dollars(amountCents);          // omit for a full refund
    const r = await httpsJson('PUT', gwHost(), '/cardconnect/rest/refund', { Authorization:authHeader() }, body);
    return readAnswer('refund', r, amountCents);
  },
  async void(ref){
    const r = await httpsJson('PUT', gwHost(), '/cardconnect/rest/void', { Authorization:authHeader() }, { merchid:CP.mid, retref:ref });
    const out = readAnswer('void', r);
    return out.status === 'unclear' ? { status:'unknown', ref, message:'The processor did not confirm the void (' + out.message + '). It is safe to send this void again.' } : out;
  },
  async inquire(ref){
    const r = await httpsJson('GET', gwHost(), `/cardconnect/rest/inquire/${encodeURIComponent(ref)}/${encodeURIComponent(CP.mid)}`, { Authorization:authHeader() });
    const out = normalize('inquire', r.json);
    return out.status === 'unclear' ? { status:'error', ref, message:out.message } : out;
  },
  // what the processor holds under our order id: approved (not voided) · declined · voided · none · silent
  async _look(orderid){
    const r = await httpsJson('GET', gwHost(), `/cardconnect/rest/inquireByOrderid/${encodeURIComponent(orderid)}/${encodeURIComponent(CP.mid)}/1`, { Authorization:authHeader() });
    if (r.status !== 200 || !r.json) return { is:'silent' };
    // "not found" is a sentence in the answer, so it is read first: its status letter alone would pass for a decline
    const all = [].concat(r.json).filter(t => t && !/not found/i.test(String(t.resptext || ''))), isVoid = t => /void/i.test(String(t.setlstat || ''));
    const yes = all.filter(t => t.respstat === 'A' && !isVoid(t)).pop();
    if (yes) return { is:'approved', txn:yes };
    if (all.some(isVoid)) return { is:'voided' };
    if (!all.length) return { is:'none' };
    const no = all.filter(t => t.respstat === 'C').pop();
    return no ? { is:'declined', txn:no } : { is:'silent' };
  },
  // a reply that says less was approved is checked against the processor's own record before anyone is told: a misread amount must not
  // look like a short payment, and nothing is cancelled on one reply
  async _sure(out, orderid, amountCents){
    if (out.status !== 'partial') return out;
    await pause(WAIT.look);
    const q = await this._look(orderid), seen = q.is === 'approved' ? normalize('charge', q.txn, amountCents) : null;
    if (seen && seen.status !== 'unclear') return seen;
    return { status:'unknown', ref:out.ref, message:'The card was approved, maybe for less than asked, and the amount could not be confirmed. Do NOT charge it again. Check order ' + orderid + ' with the processor.' };
  },
  // cancel by our order id; the processor's rule is to ask up to three times: voided · none · silent
  async _cancel(orderid){
    for (let n = 0; n < 3; n++) {
      if (n) await pause(WAIT.cancelGap);
      const r = await httpsJson('PUT', gwHost(), '/cardconnect/rest/voidByOrderId', { Authorization:authHeader() }, { merchid:CP.mid, orderid });
      const j = r.status === 200 && r.json; if (!j) continue;
      if (/not found/i.test(String(j.resptext || ''))) return 'none';
      if (j.respstat === 'A') return 'voided';
      if (j.respstat === 'C') return 'silent';                            // refused, such as already settled: a person decides
    }
    return 'silent';
  },
  // a charge whose answer was lost: look, look again once it can no longer land (a dropped line does not stop a charge on its way), then cancel.
  // Approved counts as the payment, unless the reader said the customer cancelled
  async settle(orderid, amountCents, cancelled, landsBy){
    await pause(WAIT.look);
    let q = await this._look(orderid);
    if (q.is === 'none' || q.is === 'silent') { await pause(Math.max(WAIT.lookAgain, landsBy - Date.now())); q = await this._look(orderid); }
    if (q.is === 'approved' && !cancelled) {
      const out = normalize('charge', q.txn, amountCents);
      return out.status === 'unclear' ? { status:'unknown', ref:out.ref, message:'The processor approved this charge but did not say how much. Check it with the processor before charging again.' } : out;
    }
    if (q.is === 'declined') return normalize('charge', q.txn, amountCents);
    if (q.is === 'voided') return notCharged('The processor shows this charge as cancelled.');
    const c = await this._cancel(orderid);
    if (c === 'voided') return notCharged('The charge did not finish and was cancelled.');
    if (c === 'none' && q.is !== 'approved') return notCharged('The charge did not finish, and the processor has no record of it.');
    return { status:'unknown', message:'The processor could not confirm whether this card was charged. Do NOT charge it again. Check order ' + orderid + ' with the processor.' };
  },
  // card-present: open a terminal session, then authorize on the tap/dip/swipe (amount is integer CENTS here)
  _sk: null,
  async termConnect(){
    const r = await httpsJson('POST', TERM.host, '/api/v2/connect', { Authorization:TERM.key }, { hsn:TERM.hsn, merchantId:CP.mid, force:true });
    const raw = r.headers && r.headers['x-cardconnect-sessionkey']; this._sk = raw ? String(raw).split(';')[0].trim() : null; return { status:this._sk?'connected':'error' };
  },
  async termCharge(amountCents, orderid){
    if (!this._sk) await this.termConnect();
    if (!this._sk) return notCharged('Could not connect to the card terminal.');
    const r = await httpsJson('POST', TERM.host, '/api/v4/authCard', { Authorization:TERM.key, 'X-CardConnect-SessionKey':this._sk }, { merchantId:CP.mid, hsn:TERM.hsn, orderId:orderid, amount:amountCents, capture:true }, WAIT.terminal);
    const out = readAnswer('charge', r, amountCents);
    if (out.status !== 'approved' && out.status !== 'partial') this._sk = null;   // a session that went stale is opened afresh next time
    // the terminal answers its own troubles in errorMessage, sometimes after the bank has said yes (with that approval tucked inside the
    // reply), so none of them means "not charged": the processor's record decides
    if (r.json && r.json.errorMessage && !r.json.respstat) return { status:'unclear', over:true, message:String(r.json.errorMessage), cancelled:/cancel/i.test(r.json.errorMessage) };
    return this._sure(out, orderid, amountCents);
  },
  tokenizer(){
    // the hosted iFrame the POS embeds so card data goes straight to the processor (SAQ-A)
    const host = CP.env === 'prod' ? 'fts.cardconnect.com' : 'fts-uat.cardconnect.com';
    return { url: `https://${host}/itoke/ajax-tokenizer.html`, mode: CP.env };
  }
};

/* ---------- provider: SIM (no processor; demos, tests, CI) ---------- */
const BRANDS = ['Visa','Mastercard','Amex'];
const simAsked = {};   // order ids already looked up once
/* @card @money — the simulator's yes, the same shape a real one has */
function simYes(cents, o){ return { status:'approved', ref:'SIM'+cents+'-'+((o&&o.token)||'tok').slice(-4), brand:BRANDS[cents%3], last4:String(cents).slice(-4).padStart(4,'0'), amountCents:cents, authcode:'OK', cvv:o&&o.cvv?'M':'' }; }
const sim = {
  // the last two digits choose the ending: .13 declined · .14 the answer is lost (the first look finds nothing out, the next finds it approved) · .15 only half approved
  async charge(cents, o){
    if (cents % 100 === 13) return { status:'declined', ref:'', message:'declined (demo: any $_.13 declines)', amountCents:cents };
    if (cents % 100 === 14) return { status:'unclear', message:'no answer (demo: any $_.14)' };
    const out = simYes(cents, o);
    if (cents % 100 === 15) { out.amountCents = Math.floor(cents / 2); return partial(out, cents); }
    return out;
  },
  async settle(orderid, cents){
    if (simAsked[orderid]) return simYes(cents);
    simAsked[orderid] = true;
    return { status:'unknown', message:'The processor could not confirm whether this card was charged. Do NOT charge it again (demo: ask again with the same idemKey).' };
  },
  async refund(ref, amountCents){ return { status:'refunded', ref:ref+'-R', amountCents }; },
  async void(ref){ return { status:'voided', ref:ref+'-V' }; },
  async inquire(ref){ return { status: ref ? 'approved' : 'error', ref: ref||'' }; },
  async termConnect(){ return { status:'connected' }; },
  async termCharge(cents){ return this.charge(cents, {}); },
  tokenizer(){ return { url:'sim://tokenizer', mode:'sim' }; }
};

const ADAPTER = PROVIDER === 'cardconnect' ? cardconnect : sim;

/* ---------- the book: one line on disk before money moves, one after, so a key's answer outlives a restart ---------- */
const DATA = process.env.PAY_DATA || path.join(__dirname, '..', 'pay-data');
const BOOK = path.join(DATA, (PROVIDER === 'cardconnect' ? 'cardconnect-' + CP.env + '-' + CP.mid.replace(/\W/g, '') : 'sim') + '.jsonl');
let book = null;                                                          // idemKey → its latest line
const running = new Map();                                                // idemKey → the request in progress
/* @card @store — read the book once. A torn last line is cut off (its request was never sent, or stays open and is looked up); damage
   anywhere else stops the service, because a forgotten key could charge a card twice */
function openBook(){
  if (book) return book;
  fs.mkdirSync(DATA, { recursive:true, mode:0o700 });
  const text = fs.existsSync(BOOK) ? fs.readFileSync(BOOK, 'utf8') : '', whole = text.slice(0, text.lastIndexOf('\n') + 1), read = new Map();
  whole.split('\n').forEach((line, i) => { if (!line) return; let r; try { r = JSON.parse(line); } catch (e) { throw new Error(BOOK + ' is damaged at line ' + (i + 1)); } read.set(r.idemKey, r); });
  if (whole.length < text.length) fs.truncateSync(BOOK, Buffer.byteLength(whole));
  return (book = read);
}
/* @card @store — add one line and wait until it is really on the disk */
function note(rec){
  const line = Buffer.from(JSON.stringify(rec) + '\n'), was = fs.existsSync(BOOK) ? fs.statSync(BOOK).size : 0, fd = fs.openSync(BOOK, 'a', 0o600);
  try { fs.writeFileSync(fd, line); fs.fsyncSync(fd); }
  catch (e) { try { fs.ftruncateSync(fd, was); } catch (_) {} throw e; }
  finally { fs.closeSync(fd); }
  book.set(rec.idemKey, rec);
}
/* @card @money — move money at most once for a key. The same key again: joins the request in progress; gets the first answer if money moved;
   asks the processor again if the answer was never known; and starts afresh only when it is certain that nothing moved */
function once(want, send, settle, may){
  const key = want.idemKey;
  const same = r => r.kind === want.kind && r.amountCents === want.amountCents && r.ref === want.ref;
  const clash = { status:'error', conflict:true, message:'That idemKey was already used for something else. Nothing was charged for this request.' };
  if (running.has(key)) { const go = running.get(key); return same(go.want) ? go.answer.then(a => Object.assign({}, a, { repeat:true })) : Promise.resolve(clash); }
  const answer = (async () => {
    const old = openBook().get(key), moved = old && old.result && /^(approved|partial|refunded)$/.test(old.result.status);
    const open = old && (!old.result || old.result.status === 'unknown');
    if ((moved || open) && !same(old)) return clash;
    if (moved) return Object.assign({}, old.result, { repeat:true });
    let rec = old, out;
    if (open) out = { status:'unclear', message:'an earlier answer was lost', cancelled:old.cancelled };
    else {
      const look = may ? may() : {}; if (look.no) return { status:'error', message:look.no };   // looked at and written down in one go, so two at the same moment cannot both pass
      rec = Object.assign({ orderid:newOrderId(), at:new Date().toISOString() }, want, look.cents == null ? {} : { cents:look.cents });
      try { note(rec); } catch (e) { return notCharged('Could not write to ' + DATA + ' (' + e.code + ').'); }
      try { out = await send(rec.orderid); } catch (e) { out = { status:'unclear', message:e.message }; }
    }
    if (out.status === 'unclear') {
      const cancelled = !!out.cancelled;
      const landsBy = out.over ? 0 : Date.parse(rec.at) + (want.kind === 'terminal' ? WAIT.terminal : WAIT.gateway);
      try { out = await settle(rec.orderid, cancelled, landsBy, out.message); } catch (e) { out = { status:'unknown', message:'Could not find out what happened (' + e.message + '). Do NOT send it again under a new key.' }; }
      if (cancelled) rec = Object.assign({}, rec, { cancelled:true });
    }
    out = Object.assign({}, out, { idemKey:key });
    try { note(Object.assign({}, rec, { result:out })); } catch (e) { console.error('  ⚠ the answer for ' + key + ' could not be saved (' + e.message + '); it will be looked up if asked again'); }
    return out;
  })().finally(() => running.delete(key));
  running.set(key, { want, answer });
  return answer;
}
/* @card @money @refund — what the book says of one charge: `took` in cents, `back` what was given back or may have been, `voided`; null when this service never took it */
function held(ref){
  let took = null, back = 0, voided = false;
  openBook().forEach(r => { const s = r.result && r.result.status;
    if (r.kind === 'refund' || r.kind === 'void') { if (r.ref !== ref || (r.result && !/^(refunded|voided|unknown)$/.test(s))) return; if (r.kind === 'void') voided = true; else back += r.cents != null ? r.cents : r.amountCents == null ? Infinity : r.amountCents; }
    else if (r.result && r.result.ref === ref && /^(approved|partial)$/.test(s)) took = (took || 0) + (r.result.amountCents || 0); });
  return took == null ? null : { took, back, voided };
}
/* @card @money @refund @validate — may this much go back on that charge? { cents } to give back, or { no: why not }. No amount means all that is left */
function mayRefund(ref, cents){
  const h = held(ref), none = ' Nothing was given back for this request.'; if (!h) return { no:'This service has no record of that charge, so it does not refund it. Use the processor\'s own page.' + none };
  if (h.voided) return { no:'That charge was voided, or a void was sent that nobody could confirm.' + none };
  const left = Math.max(0, h.took - h.back); if (!left) return { no:'All of that charge was already given back, or may have been.' + none };
  return cents != null && cents > left ? { no:'Only $' + dollars(left) + ' is left on that charge.' + none } : { cents:cents == null ? left : cents };
}
/* @card @money @refund — cancels a charge whole, and writes it down so it cannot be refunded as well. It may be sent again: a charge is voided only once */
async function voidOnce(ref){
  const h = held(ref); if (h && h.back) return { status:'error', ref, message:'Money was already given back on that charge, or may have been. It cannot be voided.' };
  const rec = { idemKey:'void ' + ref, kind:'void', ref, orderid:'', at:new Date().toISOString() }; if (h && !h.voided) note(rec);   // a key with a space in it: no till can send one
  const out = await ADAPTER.void(ref), was = openBook().get(rec.idemKey), done = (h && h.voided) || (was && was.result && /^(voided|unknown)$/.test(was.result.status));
  if (h && !(done && out.status !== 'voided')) note(Object.assign({}, rec, { result:out })); return out;   // once voided, or perhaps voided, a later "no" changes nothing: the card was not charged
}
/* @card @money — a refund whose answer was lost. No way to look one up is proven, so it is never sent again by itself */
async function refundLost(orderid, cancelled, landsBy, why){
  return { status:'unknown', message:'The processor did not confirm this refund (' + why + '). It may have gone through. Check with the processor before refunding again.' };
}
/* @card @validate — what is wrong with a money request, in words, or null. Amounts are whole cents; zero is only for checking a card without a charge */
function badMoney(b, needs, optional){
  if (typeof b.idemKey !== 'string' || !/^[\x21-\x7e]{1,100}$/.test(b.idemKey)) return 'needs an idemKey: one text per sale, 1 to 100 characters with no spaces, sent again unchanged on a retry';
  if (needs && (typeof b[needs] !== 'string' || !b[needs])) return 'needs a ' + needs;
  if (b.amountCents == null && optional) return null;
  if (!Number.isSafeInteger(b.amountCents) || b.amountCents < 0 || (b.amountCents === 0 && b.capture !== false)) return 'needs amountCents as whole cents above zero';
  return null;
}

/* ---------- HTTP server ---------- */
/* @card — let a till's page call this service from its own address */
function cors(res){ res.setHeader('Access-Control-Allow-Origin','*'); res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization'); res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS'); }
/* @card — one JSON answer with its status code */
function send(res, code, obj){ res.statusCode=code; res.setHeader('Content-Type','application/json'); res.end(JSON.stringify(obj)); }
/* @card @permission — does this caller carry the shared key, compared in constant time; with no key set on the server, nobody does */
function authed(req){
  if (!KEY) return false;
  const h = s => crypto.createHash('sha256').update(s).digest();
  return crypto.timingSafeEqual(h(req.headers['authorization'] || ''), h('Bearer ' + KEY));
}
/* @card @parse — a request's JSON; one over a megabyte is cut off, an unreadable one is empty */
function readBody(req){ return new Promise((resolve)=>{ let b=''; req.on('data',d=>{ b+=d; if(b.length>1e6) req.destroy(); }); req.on('end',()=>{ let j={}; try{ j=JSON.parse(b||'{}'); }catch(_){} resolve(j); }); }); }

const server = http.createServer(async (req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') { res.statusCode=204; return res.end(); }
  const url = req.url.split('?')[0];

  if (url === '/health') return send(res, 200, { ok:true, service:'custompos-payments', provider:PROVIDER, mode:CP.env, terminal: !!(TERM.hsn && TERM.key) });
  if (url === '/tokenizer' && req.method === 'GET') return send(res, 200, ADAPTER.tokenizer());

  // everything below moves money — require the shared key
  if (!authed(req)) return send(res, 401, { status:'error', message: KEY ? 'unauthorized — send Authorization: Bearer <PAY_KEY>' : 'locked — this service has no PAY_KEY set' });
  const answer = a => send(res, a.conflict ? 409 : 200, a);

  try {
    if (url === '/charge' && req.method === 'POST'){
      const b = await readBody(req), bad = badMoney(b, 'token'); if (bad) return send(res, 400, { status:'error', message:'charge ' + bad });
      return answer(await once({ kind:'charge', idemKey:b.idemKey, amountCents:b.amountCents }, id => ADAPTER.charge(b.amountCents, b, id), (id, cancelled, landsBy) => ADAPTER.settle(id, b.amountCents, cancelled, landsBy)));
    }
    if (url === '/refund' && req.method === 'POST'){
      const b = await readBody(req), bad = badMoney(b, 'ref', true); if (bad) return send(res, 400, { status:'error', message:'refund ' + bad }); let cents;
      return answer(await once({ kind:'refund', idemKey:b.idemKey, amountCents:b.amountCents == null ? undefined : b.amountCents, ref:b.ref }, () => ADAPTER.refund(b.ref, cents), refundLost, () => { const m = mayRefund(b.ref, b.amountCents); cents = m.cents; return m; }));
    }
    if (url === '/void'   && req.method === 'POST'){ const b=await readBody(req); if(!b.ref || typeof b.ref!=='string') return send(res,400,{status:'error',message:'void needs { ref }'}); return send(res,200, await voidOnce(b.ref)); }
    if (url.startsWith('/inquire/') && req.method === 'GET'){ return send(res,200, await ADAPTER.inquire(decodeURIComponent(url.slice('/inquire/'.length)))); }
    if (url === '/terminal/connect' && req.method === 'POST'){ return send(res,200, await ADAPTER.termConnect()); }
    if (url === '/terminal/charge'  && req.method === 'POST'){
      const b = await readBody(req), bad = badMoney({ idemKey:b.idemKey, amountCents:b.amountCents }); if (bad) return send(res, 400, { status:'error', message:'terminal charge ' + bad });
      return answer(await once({ kind:'terminal', idemKey:b.idemKey, amountCents:b.amountCents }, id => ADAPTER.termCharge(b.amountCents, id), (id, cancelled, landsBy) => ADAPTER.settle(id, b.amountCents, cancelled, landsBy)));
    }
  } catch (e) { return send(res, 500, { status:'error', message:e.message }); }

  send(res, 404, { status:'error', message:'not found' });
});

if (require.main === module) {
  if (!KEY) { console.error('PAY_KEY is not set, so the payments service will not start. Set it to a long random secret, for example:\n  PAY_KEY=$(openssl rand -hex 24) node payments/pay-server.js'); process.exit(1); }
  try { openBook(); } catch (e) { console.error('The payments service will not start: ' + e.message); process.exit(1); }
  server.listen(PORT, () => {
    console.log(`customPOS payments service on http://localhost:${PORT}  (provider: ${PROVIDER}${PROVIDER==='cardconnect'?', '+CP.env:''})`);
    if (PROVIDER === 'sim') console.log('  (simulator — no real processor; set CP_* env vars for CardConnect)');
    const open = [...openBook().values()].filter(r => !r.result || r.result.status === 'unknown');
    if (open.length) console.warn('  ⚠ ' + open.length + ' request(s) never got a clear answer. Send each again with the same idemKey, or check with the processor:\n' + open.map(r => '    ' + r.at + '  ' + r.kind + '  ' + r.idemKey + '  order ' + r.orderid).join('\n'));
  });
}
module.exports = { server, sim, cardconnect, normalize, WAIT, BOOK };
