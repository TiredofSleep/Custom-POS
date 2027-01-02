/* @facts @station @sync @error — NO IS NO: a station keeps offering the hub what the hub refused, so something a person was told did not happen could happen by itself an hour
   later, after they had done it over. A page that says "not done" to people uses this: the hub's no is final and remembered, and that fact is never offered again.
   It stays in the station's own record, and list().has(id) lets the page leave it out of what it shows. This repo's own file.

     const no = list(savedText, function (text) { localStorage.setItem(KEY, text); });
     station.setTransport(once(send, no, function (id) { return station.log.everWitnessed(station.log.get(id)); }));
     no.all()        what was refused: [{id, why, seen}], oldest first
     no.see(id)      a person has read it

   A fact that needs a PIN the hub checked waits here while nobody's PIN has been given (wait(e): words, or nothing): after a new page the first send goes out before anybody signed in,
   and a week of planning must not be refused for that. It goes with the next send after that person signs in.

   Not final: a hub that is busy (it says retry); one whose clock disagrees (it may be the hub's that is wrong); one being filled again after a loss, which does not know its
   people yet; and any fact a hub had taken before (taken(id)): it did happen, so a hub put back from an older copy is asked until it has it again. */
'use strict';
const LATER = /retry|storage|^clock|not on staff|starts with its owner|no module in this hub|not a registered/;
/* @facts @station @storage — what the hub refused, kept as text wherever the page keeps things (save: called with the text after each change) */
function list(text, save) {
  const m = new Map(); try { JSON.parse(text || '[]').forEach(function (x) { if (x && typeof x.id === 'string') m.set(x.id, { id: x.id, why: String(x.why || ''), seen: !!x.seen }); }); } catch (e) { /* unreadable: begin again */ }
  const keep = function () { if (save) save(JSON.stringify(Array.from(m.values()))); };
  return { has: function (id) { return m.has(id); }, why: function (id) { return m.has(id) ? m.get(id).why : null; }, all: function () { return Array.from(m.values()); },
    add: function (id, why) { if (!m.has(id)) { m.set(id, { id: id, why: String(why || 'the hub did not say why'), seen: false }); keep(); } }, see: function (id) { const x = m.get(id); if (x && !x.seen) { x.seen = true; keep(); } } };
}
/* @facts @station @sync — a transport that offers each fact until the hub has answered it, and not after a no: the station is given the same answer again. again: which of these facts a hub had taken before (modules/define.js) */
function once(send, no, taken, wait) {
  return function (bundle) {
    const why = new Map(); bundle.events.forEach(function (e) { const w = no.has(e.id) ? no.why(e.id) : wait ? wait(e) : null; if (w) why.set(e.id, w); }); const held = bundle.events.filter(function (e) { return why.has(e.id); }), b = held.length ? Object.assign({}, bundle, { events: bundle.events.filter(function (e) { return !why.has(e.id); }) }) : bundle;
    const had = taken ? b.events.filter(function (e) { return taken(e.id); }).map(function (e) { return e.id; }) : [], out = had.length ? Object.assign({}, b, { again: had }) : b;
    return Promise.resolve(send(out)).then(function (r) {
      if (!r || !Array.isArray(r.eventAcks)) return r; r.eventAcks.forEach(function (a) { if (a && !a.ok && typeof a.id === 'string' && !LATER.test(String(a.reason || '')) && !(taken && taken(a.id))) no.add(a.id, a.reason); });
      return held.length ? Object.assign({}, r, { eventAcks: r.eventAcks.concat(held.map(function (e) { return { id: e.id, ok: false, reason: why.get(e.id) }; })) }) : r;
    });
  };
}
module.exports = { list: list, once: once };
