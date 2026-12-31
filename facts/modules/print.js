'use strict';
/* @facts @module @print @station — THE PRINTERS (facts/modules/print.js). All of them hang on one computer, the print hub (facts/print/): it takes in the shop's record like any screen, prints what is
   new, and says what it printed. No screen talks to a printer, so a phone in the dining room prints on the bar as well as the register beside it.

     printer.set   a printer: its name, where it is, and what comes out of it. set.gone takes it away
     print.ask     somebody wants a bill, a slip, a ticket again, a test, or the cash drawer open
     print.done    the print hub: what came out, or why nothing does
     print.seen    somebody went and looked whether a ticket nobody was sure of is there
     print.here    a print hub is there

   What was printed is here and not only on that computer: another one can take its place in the middle of a night and prints nothing twice. */
const { defineModule } = require('./define'), incfold = require('../core/incfold'), W = require('./paper');
const AGG = 'print', KEEP = 2 * 86400000, OLD = 2 * 3600000, WEEK = 7 * 86400000, ASKS = ['bill', 'slip', 'ticket', 'test', 'drawer'];
/* @facts @validate — the small checks every fact here needs */
const isId = function (v) { return typeof v === 'string' && /^[\w-]{1,64}$/.test(v) && !Object.prototype.hasOwnProperty.call(Object.prototype, v); }, text = function (v, max, empty) { return typeof v === 'string' && v.length <= max && (empty || v.trim().length > 0); }, plain = function (v) { return !!v && typeof v === 'object' && !Array.isArray(v); }, yes = function (v) { return typeof v === 'boolean' ? null : 'that is yes or no'; };
/* @facts @validate — a printer's own address in the restaurant's network, and nowhere else: the print hub sends whatever a printer is said to be at */
function inside(v) { const m = typeof v === 'string' && /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(v); if (!m || m.slice(1).some(function (n) { return +n > 255 || String(+n) !== n; })) return false; const a = +m[1], b = +m[2]; return a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254); }
const FIELDS = {
  name: function (v) { return text(v, 40) ? null : 'a printer has a name of up to 40 letters'; },
  hub: function (v) { return text(v, 80) ? null : 'hub is the print hub it hangs on'; },
  host: function (v) { return v === '' || inside(v) ? null : 'the address of a network printer is four numbers, like the ones in your own network'; },
  port: function (v) { return Number.isInteger(v) && v >= 9100 && v <= 9199 ? null : 'a network printer listens on 9100 to 9199'; },
  share: function (v) { return v === '' || (typeof v === 'string' && /^[A-Za-z0-9][\w.-]{0,59}$/.test(v)) ? null : 'the name of a printer on that computer has no spaces: letters, numbers, dots, dashes'; },
  wide: function (v) { return Number.isInteger(v) && v >= 24 && v <= 64 ? null : 'wide is how many letters fit on a line'; },
  tickets: function (v) { return v === null || (Array.isArray(v) && v.length <= 40 && v.every(function (s) { return text(s, 40); })) ? null : 'tickets is a list of kitchen stations, or nothing'; },
  bills: yes, drawer: yes, gone: yes
};
/* @facts @validate @print — a printer changed, field by field */
function vPrinter(p) { if (!plain(p) || !isId(p.id)) return 'id names the printer'; if (!plain(p.set) || !Object.keys(p.set).length) return 'set lists what changed'; if (Object.keys(p).length !== 2) return 'a change is id and set'; for (const k of Object.keys(p.set)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is nothing a printer has'; const why = FIELDS[k](p.set[k]); if (why) return why; } return null; }
/* @facts @validate @print — something asked for */
function vAsk(p) { if (!plain(p) || !isId(p.job)) return 'job names it'; if (!isId(p.printer)) return 'printer says where'; if (ASKS.indexOf(p.kind) < 0) return 'kind is one of ' + ASKS.join(', '); if (p.kind !== 'test' && !isId(p.check)) return 'check says which one'; if ((p.kind === 'slip' || p.kind === 'drawer') !== (p.pay != null) || (p.pay != null && !isId(p.pay))) return 'pay names the payment'; if ((p.kind === 'ticket') !== (p.lines != null) || (p.lines != null && !(Array.isArray(p.lines) && p.lines.length && p.lines.length <= 200 && p.lines.every(isId)))) return 'lines are the dishes'; if (p.again != null && (p.again !== true || p.kind !== 'ticket')) return 'again is true, for a ticket that may be there already'; return Object.keys(p).some(function (k) { return ['job', 'by', 'printer', 'kind', 'check', 'pay', 'lines', 'again'].indexOf(k) < 0; }) ? 'there is nothing more to say' : null; }
/* @facts @validate @print — the print hub's word */
function vDone(p) { if (!plain(p) || !isId(p.printer)) return 'printer says which one'; if (typeof p.ok !== 'boolean') return 'ok is yes or no'; if (p.job != null && !isId(p.job)) return 'job names what was asked'; if (p.why != null && !text(p.why, 200, true)) return 'why is short'; if (p.old != null && p.old !== true) return 'old is true, or left out'; if (p.keys != null && !(Array.isArray(p.keys) && p.keys.length <= 600 && p.keys.every(function (k) { return Array.isArray(k) && k.length === 2 && text(k[0], 80) && text(k[1], 200, true); }))) return 'keys are the dishes that came out'; return Object.keys(p).some(function (k) { return ['printer', 'ok', 'job', 'why', 'keys', 'old'].indexOf(k) < 0; }) ? 'there is nothing more to say' : null; }
/* @facts @print @station — a dish heard while some printer had its station, before a time when none had: it still waits */
function waited(v, y) { return [y.station, ''].some(function (st) { const c = v.covers.get(st); return c && [c.was, c.free !== null && [c.from, c.free]].some(function (r) { return r && y.heardAt >= r[0] && y.heardAt < r[1]; }); }); }
/* @facts @print @station — a dish the hub heard of before this printer had its station: another one may have printed it */
function earlier(p, y) { return !!p.from && y.heardAt < (p.from[y.station] != null ? p.from[y.station] : p.from['']); }
/* @facts @fold @print @station — which stations a printer has from now on, n, after it was o: since when, and from when tickets count */
function stations(s, o, n, t) {
  if (JSON.stringify([o.tickets, o.gone]) === JSON.stringify([n.tickets, n.gone])) return; const was = !o.gone && o.tickets, now = n.gone || !n.tickets ? [] : n.tickets.length ? n.tickets : [''], start = function (st) { const c = s.covers.get(st); return c && (c.free === null || t - c.free <= 1800000) ? c.from : Infinity; }, from = {}, first = {}, take = function (st) { const had = was ? (o.from[st] != null ? st : o.from[''] != null ? '' : null) : null; from[st] = had !== null ? o.from[had] : t; first[st] = had !== null ? o.first[had] : Math.min(t - 120000, start(st), start('')); };
  now.forEach(take); if (now[0] === '') { if (was) o.tickets.forEach(take); s.covers.forEach(function (c, st) { if (from[st] == null) { from[st] = from['']; first[st] = Math.min(first[''], start(st)); } }); } n.from = from; n.first = first;
  now.forEach(function (st) { const c = s.covers.get(st); if (start(st) === Infinity) s.covers.set(st, { from: first[st], free: null, was: c && [c.from, c.free] }); else c.free = null; }); s.covers.forEach(function (c, st) { if (c.free === null && now.indexOf(st) < 0 && !Array.from(s.printers.values()).some(function (p) { return p.id !== n.id && !p.gone && p.tickets && (st ? p.tickets.indexOf(st) >= 0 : !p.tickets.length); })) c.free = t; });
}
const INC = {
  init: function () { return { printers: new Map(), asks: new Map(), had: new Map(), trouble: new Map(), hubs: new Map(), covers: new Map(), lost: new Map(), n: 0 }; },
  /* @facts @fold @print — the printers as they stand, what was asked and what became of it, and what came out of each. from: since when a printer has each station; first: from
     when its tickets count, which is earlier when another printer had that station until half an hour ago (covers: station → {from, free: since when none has it}). All by the hub's clock. lost: tickets that may not be there, until somebody looked */
  step: function (s, e) {
    const p = e.payload; s.n++;
    if (e.type === 'print.here') s.hubs.set(e.station, e.at); else if (e.type === 'print.seen') s.lost.delete(p.seen);
    else if (e.type === 'printer.set') { const o = s.printers.get(p.id) || { id: p.id, name: '', hub: '', host: '', port: 9100, share: '', wide: 42, tickets: null, bills: false, drawer: false, gone: false, from: {}, first: {}, hubs: [] }, n = Object.assign({}, o, p.set), t = e.hubAt || e.at; if (n.hub && o.hubs.indexOf(n.hub) < 0) n.hubs = o.hubs.concat(n.hub); if (p.set.tickets !== undefined || p.set.gone) stations(s, o, n, t); s.printers.set(p.id, n); s.trouble.delete(p.id); }
    else if (e.type === 'print.ask') { if (!s.asks.has(p.job)) s.asks.set(p.job, Object.assign({ at: e.at, heard: e.hubAt || 0, from: e.station, state: 'asked', why: '' }, p)); if (s.asks.size > 400) s.asks.delete(s.asks.keys().next().value); }
    else if (e.type === 'print.done') {
      const a = p.job && s.asks.get(p.job); if (a && a.state === 'asked') { a.state = p.ok ? 'done' : 'no'; a.why = p.why || ''; } if (p.keys && p.ok) { let h = s.had.get(p.printer); if (!h) s.had.set(p.printer, h = new Map()); p.keys.forEach(function (k) { h.set(k[0], [e.at, k[1]]); }); if (h.size > 4000) h.forEach(function (v, k) { if (v[0] < e.at - KEEP) h.delete(k); }); }
      if (p.ok && p.keys && p.why && p.keys.length) { s.lost.set(e.id, { id: e.id, printer: p.printer, lines: p.keys.map(function (k) { return k[0].replace(/^off:/, ''); }).filter(function (k, i, l) { return l.indexOf(k) === i; }), words: Array.from(new Set(p.keys.map(function (k) { return k[1]; }))), stop: p.keys.some(function (k) { return /^off:/.test(k[0]); }), old: !!p.old, why: p.why, at: e.at }); if (s.lost.size > 200) s.lost.delete(s.lost.keys().next().value); }
      if (p.ok) s.trouble.delete(p.printer); else if (!p.job) s.trouble.set(p.printer, { why: p.why || '', at: e.at });
    }
  },
  view: function (s) { const l = Array.from(s.printers.values()).filter(function (p) { return !p.gone; }); return { printers: l, byId: s.printers, asks: s.asks, had: s.had, trouble: s.trouble, hubs: s.hubs, covers: s.covers, lost: Array.from(s.lost.values()), n: s.n }; }
};
/* @facts @fold @print — the same from a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @facts @print @station @order — what one printer still has to print, oldest first (facts/modules/paper.js), each with old: too long ago to be cooked. What was sent before a printer had that station counts
   too when no other printer printed it. maybe: dishes that may have come out (the print hub's own memory): one of those that is taken off gets a STOP.
   A dish sent more than a week ago is none, whenever the hub heard of it: an old check that is brought back (facts/past.js) is not cooked again */
function waits(v, p, checks, x, maybe) {
  if (!p.tickets) return []; const own = v.had.get(p.id) || new Map(), all = Array.from(v.had.values()), at = function (m, y) { return m[y.station] != null ? m[y.station] : m['']; }, before = function (y) { return earlier(p, y); }, any = function (k) { const h = all.find(function (m) { return m.has(k); }); return h && h.get(k); };
  const done = { get: function (k, y) { return own.get(k) || (before(y) && any(k)) || (y.off && maybe && maybe.get(k)) || undefined; }, has: function (k, y) { return own.has(k) || !!(before(y) && any(k)); } };
  return W.due(checks, done, { since: function (y) { return y.heardAt >= x.now - KEEP / 2 && y.sentAt >= x.now - WEEK && (y.heardAt >= at(p.first, y) || waited(v, y)); }, mine: function (s) { return !p.tickets.length || p.tickets.indexOf(s) >= 0; } }, x).map(function (t) { return Object.assign(t, { old: !!t.page && t.at < x.now - OLD }); });
}
const seen = new WeakMap();
/* @facts @hub @print — the printers the hub knows, with this send's own facts on top. What was read once is not read again */
function known(held) { const ours = function (e) { return e.type === 'printer.set'; }; let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, l: [] }); for (; b.n < held.master.length; b.n++) if (ours(held.master[b.n])) b.l.push(held.master[b.n]); return fold(b.l.concat(held.staged.filter(ours))).byId; }
const PRINT = defineModule({
  name: 'print', version: 1, layer: 'operations', requires: ['staff', 'checks'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'the printers, what was asked of them and what came out' },
  facts: {
    'printer.set': { authority: 'needs:settings', pin: true, validate: vPrinter, doc: 'A printer changed. payload {id, set: {name?, hub?, host?, port?, share?, wide?, tickets?, bills?, drawer?, gone?}}.' },
    'print.ask': { authority: 'self', self: 'by', validate: vAsk, doc: 'Something to print. payload {job, by, printer, kind, check?, pay?, lines?, again?}. again: this ticket may be there already, so it says so.' },
    'print.done': { authority: 'any', validate: vDone, rule: function (p, who, staff, e, held) { const x = known(held).get(p.printer); return !x ? 'there is no such printer' : x.hubs.indexOf(e.station) < 0 ? 'only the print hub it hangs on says what came out of a printer' : null; }, doc: 'What came out of a printer, or why nothing does. payload {printer, ok, job?, why?, keys?, old?}. keys with a why: it may not be there.' },
    'print.seen': { authority: 'self', self: 'by', validate: function (p) { return !plain(p) || typeof p.seen !== 'string' || !text(p.seen, 200) ? 'seen names it' : Object.keys(p).some(function (k) { return k !== 'seen' && k !== 'by'; }) ? 'there is nothing more to say' : null; }, doc: 'Somebody looked whether a ticket is there. payload {seen, by}.' },
    'print.here': { authority: 'any', validate: function (p) { return plain(p) && !Object.keys(p).length ? null : 'there is nothing to say but that'; }, doc: 'A print hub is there. payload {}.' }
  }
});
module.exports = { PRINT: PRINT, fold: fold, AGG: AGG, INC: INC, inside: inside, waits: waits, earlier: earlier };
