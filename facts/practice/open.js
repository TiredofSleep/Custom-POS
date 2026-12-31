'use strict';
/* @demo @hub — THE HUB OF A PRACTICE SHOP: facts/server.js as every shop runs it, inside the page (facts/practice/build.js). Its record is in this page's memory, and on this device only when whoever tries it
   said yes (facts/practice/keep.js). Cards are the practice reader's, texts go to the pretend phone: nothing here leaves the browser. Which shop it is: hub.js (a restaurant) and auction.js */
const { startHubServer } = require('../server'), { makeHub } = require('../hub/hub'), { crypto } = require('./node'), { practice } = require('../cards/practice'), keep = require('./keep');
/* @demo — letters nobody can guess */
const secret = function () { return crypto.randomBytes(24).toString('hex'); };
/* @demo @sms — texts that go nowhere: each is handed to `got`, which shows it on the pretend phone */
function pretendTexts(got) {
  const all = {}, off = function () { return { status: 'off', why: 'this is only for practice' }; };
  return { on: true, status: function (keys) { const o = {}; (keys || []).forEach(function (k) { if (all[k]) o[k] = all[k]; }); return { on: true, texts: o }; }, replies: function () { return []; }, callback: function () { return 403; }, stopNumbers: off, allow: off, cancel: off, close: function () { return undefined; },
    send: function (j) { if (!all[j.key]) { all[j.key] = { status: 'sent', at: Date.now() }; got({ body: String(j.body || '') }); } return Promise.resolve({ status: 'sent' }); } };
}
/* @demo @hub @startup — the hub of one practice shop. kind: {kind: store or nothing, modules, shop: {fill, PEOPLE, NAME}, online: whether cards are taken on a guest's phone}. Gives what its page needs: {open, keep, people, name} */
function practiceShop(kind) {
/* @demo @hub @startup — opens it. saved: what keep.load gave, or null for a new one with its sample days. o: {save(snapshot), text(one)}. Gives {ask, facts, tokens, from, close} */
async function open(saved, o) {
  let last = null; const store = { load: function () { return saved ? saved.shop : last && JSON.parse(JSON.stringify(last)); }, save: function (s) { last = s; o.save(s); return true; } };
  /* the sample days are written before anybody is asked who they are: they lie in the past, and no PIN of today is good for then. After this every entry is judged as in a real one */
  let from = saved ? saved.from : 0; if (!saved) { const first = makeHub({ persist: store, authority: null, notify: function () { return undefined; } }); await kind.shop.fill(first, Date.now()); from = first.head; }
  const door = secret(), s = await startHubServer({ kind: kind.kind, store: store, modules: kind.modules, adminKey: door, grantSecret: secret(), texts: pretendTexts(o.text), notify: function (a) { console.warn('[practice] ' + (a && a.kind)); },
    cards: { readers: [{ reader: 'practice', name: 'Practice reader', practice: true }], driver: practice({ kind: true }), online: kind.online ? { field: 'practice-card.html', practice: true } : null } });
  /* @demo @hub — one request of one screen */
  const ask = function (screen, method, url, headers, body) { return s.server.answer({ method: method, url: url, headers: headers, body: body, from: screen }); };
  return { ask: ask, facts: function () { return s.hub.facts(); }, from: from, close: s.close, last: function () { return last; },
    /* @demo @station — a key for one of the screens. The one it had before stops working, as with a tablet that is replaced */
    key: async function (screen) { const r = JSON.parse((await ask('office', 'POST', '/v2/admin/enroll', { 'x-custompos-admin': door }, JSON.stringify({ station: screen, by: 'practice' }))).text); if (!r.token) throw new Error(r.refused || 'no key'); return r.token; } };
}
return { open: open, keep: keep, people: kind.shop.PEOPLE, name: kind.shop.NAME };
}
module.exports = { practiceShop: practiceShop };
