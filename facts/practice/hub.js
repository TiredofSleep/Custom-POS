'use strict';
/* @demo @hub — THE PRACTICE RESTAURANT'S HUB: facts/server.js as every restaurant runs it, inside the page (facts/practice/build.js). Its record is in this page's memory, and on this device only when
   whoever tries it said yes (facts/practice/keep.js). Cards are the practice reader's, texts go to the pretend phone beside the counter: nothing here leaves the browser */
const { startHubServer } = require('../server'), { makeHub } = require('../hub/hub'), { crypto } = require('./node'), { practice } = require('../cards/practice'), shop = require('./shop'), keep = require('./keep');
/* the modules a restaurant's hub runs */
const MODULES = [require('../modules/staff').STAFF, require('../modules/timeclock').TIMECLOCK, require('../modules/settings').SETTINGS, require('../modules/menu').MENU, require('../modules/checks').CHECKS, require('../modules/cards').CARDS, require('../modules/schedule').SCHEDULE, require('../modules/stock').STOCK, require('../modules/floor').FLOOR, require('../modules/till').TILL, require('../modules/tips').TIPS, require('../modules/online').ONLINE, require('../modules/print').PRINT, require('../modules/past').PAST];
/* @demo — letters nobody can guess */
const secret = function () { return crypto.randomBytes(24).toString('hex'); };
/* @demo @sms — texts that go nowhere: each is handed to `got`, which shows it on the pretend phone */
function pretendTexts(got) {
  const all = {}, off = function () { return { status: 'off', why: 'this is a practice restaurant' }; };
  return { status: function (keys) { const o = {}; (keys || []).forEach(function (k) { if (all[k]) o[k] = all[k]; }); return { on: true, texts: o }; }, replies: function () { return []; }, callback: function () { return 403; }, stopNumbers: off, allow: off, cancel: off, close: function () { return undefined; },
    send: function (j) { if (!all[j.key]) { all[j.key] = { status: 'sent', at: Date.now() }; got({ body: String(j.body || '') }); } return Promise.resolve({ status: 'sent' }); } };
}
/* @demo @hub @startup — opens it. saved: what keep.load gave, or null for a new one with its sample days. o: {save(snapshot), text(one)}. Gives {ask, facts, tokens, from, close} */
async function open(saved, o) {
  let last = null; const store = { load: function () { return saved ? saved.shop : last && JSON.parse(JSON.stringify(last)); }, save: function (s) { last = s; o.save(s); return true; } };
  /* the sample days are written before anybody is asked who they are: they lie in the past, and no PIN of today is good for then. After this every entry is judged as in a real restaurant */
  let from = saved ? saved.from : 0; if (!saved) { const first = makeHub({ persist: store, authority: null, notify: function () { return undefined; } }); await shop.fill(first, Date.now()); from = first.head; }
  const door = secret(), s = await startHubServer({ store: store, modules: MODULES, adminKey: door, grantSecret: secret(), texts: pretendTexts(o.text), notify: function (a) { console.warn('[practice] ' + (a && a.kind)); },
    cards: { readers: [{ reader: 'practice', name: 'Practice reader', practice: true }], driver: practice({ kind: true }), online: { field: 'practice-card.html', practice: true } } });
  /* @demo @hub — one request of one screen */
  const ask = function (screen, method, url, headers, body) { return s.server.answer({ method: method, url: url, headers: headers, body: body, from: screen }); };
  return { ask: ask, facts: function () { return s.hub.facts(); }, from: from, close: s.close, last: function () { return last; },
    /* @demo @station — a key for one of the four screens. The one it had before stops working, as with a tablet that is replaced */
    key: async function (screen) { const r = JSON.parse((await ask('office', 'POST', '/v2/admin/enroll', { 'x-custompos-admin': door }, JSON.stringify({ station: screen, by: 'practice' }))).text); if (!r.token) throw new Error(r.refused || 'no key'); return r.token; } };
}
module.exports = { open: open, keep: keep, people: shop.PEOPLE, name: shop.NAME };
