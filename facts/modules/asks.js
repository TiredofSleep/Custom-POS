/* @facts @catalog — WHAT IS ASKED WITH A DISH, AND WHEN IT IS SERVED (facts/modules/asks.js): the questions of an item read into one plain list, for the register, the guests' page and the hub alike.
   This repo's own file.

   A question is written on the item itself, or is a shared list many dishes ask (menu.list: the dressings once, for every salad). An answer may ask something more ("House salad" asks for the dressing) and
   may be served only at certain hours. flat() makes of all that one list in the order it is asked: each question with its options, `if: [question, option]` where it is only asked after that answer, and `from` the shared list it is. What
   somebody picked is then a list beside it, and a question that is not asked has nothing picked. */
'use strict';
const DEEP = 4, MANY = 40;
/* @facts @validate — text up to max long; empty only where allowed */
function text(v, max, mayBeEmpty) { return typeof v === 'string' && (mayBeEmpty || v.trim().length > 0) && v.length <= max; }
/* @facts @validate — an id that can be a key: short, and none of the words an object already has */
function isId(v) { return text(v, 64) && !/^(__proto__|constructor|prototype)$/.test(v); }
/* @facts @validate @money — whole cents from zero up, never a dollar decimal */
function isCents(v) { return Number.isSafeInteger(v) && v >= 0 && v <= 10000000; }
/* @facts @validate — nothing on a fact that nobody declared */
function only(p, names) { const x = Object.keys(p).filter(function (k) { return names.indexOf(k) < 0; }); return x.length ? '"' + x[0] + '" does not belong on this fact' : null; }
/* @facts @validate @catalog — the options of a question: a name and whole cents each, what it asks next (a shared list) and when it is served */
function options(v) {
  if (!Array.isArray(v) || !v.length || v.length > 60) return 'a group has 1 to 60 options';
  for (const o of v) { if (!o || typeof o !== 'object' || !text(o.name, 60) || !isCents(o.cents) || only(o, ['name', 'cents', 'ask', 'time'])) return 'an option is a name and whole cents'; if ((o.ask !== undefined && !isId(o.ask)) || (o.time !== undefined && !isId(o.time))) return 'what an option asks next, and when it is served, are names of a list and of hours'; }
  return null;
}
/* @facts @validate @catalog — how many may be picked */
function many(g) { return !Number.isInteger(g.min) || !Number.isInteger(g.max) || g.min < 0 || g.max < 1 || g.min > g.max || g.min > g.options.length ? 'min and max say how many may be picked' : null; }
/* @facts @validate @catalog — an item's choices: groups like Patty or Extras, each with how many may be picked and its options, or the name of a shared list */
function choices(v) {
  if (!Array.isArray(v) || v.length > 20) return 'choices are up to 20 groups';
  for (const g of v) {
    if (g && typeof g === 'object' && g.list !== undefined) { if (!isId(g.list) || only(g, ['list'])) return 'a shared list is asked by its name alone'; continue; }
    if (!g || typeof g !== 'object' || !text(g.name, 60) || only(g, ['name', 'min', 'max', 'options'])) return 'a group of choices has a name, how many (min, max) and its options'; const why = options(g.options) || many(g); if (why) return why;
  }
  return null;
}
/* @facts @catalog — a name as it is compared: small letters, no space around it */
const same = function (n) { return String(n).trim().toLowerCase(); };
/* @facts @catalog — an item's questions as they are asked now, in order. x: {lists, times, short}: the shared lists and the hours by their ids, and the names that ran out (small letters) */
function flat(raw, x) {
  const out = [];
  const add = function (g, after, path) {
    const from = g.list; if (g.list) { const l = x.lists.get(g.list); if (!l || l.gone || !l.options.length || path.indexOf(g.list) >= 0) return; path = path.concat(g.list); g = l; } if (out.length >= MANY) return;
    const at = out.length, q = { name: g.name, min: g.min, max: g.max, options: g.options.map(function (o) { const y = { name: o.name, cents: o.cents }, t = o.time && x.times.get(o.time); if (x.short.has(same(o.name))) y.out = true; if (t && !t.gone) y.time = t; return y; }) }; if (after) q.if = after; if (from) q.from = from; out.push(q);
    if (path.length < DEEP) g.options.forEach(function (o, i) { if (o.ask) add({ list: o.ask }, [at, i], path); });
  };
  raw.forEach(function (g) { add(g, null, []); }); return out;
}
/* @facts @order @catalog — which of the questions are asked, with what is picked so far: a list of yes and no beside them. picked(question, option) says whether it is */
function asked(list, picked) { const on = []; list.forEach(function (g, k) { on.push(!g.if || (on[g.if[0]] && !!picked(g.if[0], g.if[1]))); }); return on; }
/* @facts @order @catalog — how many must be picked of a question: what ran out cannot be, nor, with a moment given, what is not served then */
function need(g, at) { return Math.min(g.min, g.options.filter(function (o) { return !o.out && (at === undefined || served(o.time, at)); }).length); }
/* @facts @catalog — questions as they are written, read with the menu as it is (menu.js, view) */
function flatBy(raw, view) { const of = function (l, k) { return new Map(l.map(function (x) { return [x[k], x]; })); }; return flat(raw, { lists: of(view.lists, 'list'), times: of(view.times, 'time'), short: new Map(view.short.map(function (x) { return [same(x.name), x]; })) }); }
/* @facts @order @render — what is on a dish, and how it is wanted, in the cook's words. n: 1 no, 2 extra, 3 light, 4 on the side */
function how(w, n) { return n === 4 ? w[0].toUpperCase() + w.slice(1) + ' on the side' : ['', 'No ', 'Extra ', 'Light '][n] + w; }

const clocks = new Map();
/* @clock @validate — what the clock on the wall of a place says at a moment, or null when there is no such place */
function clockOf(tz) { if (!clocks.has(tz)) { let f = null; try { f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', weekday: 'short', hour: 'numeric', minute: 'numeric' }); } catch (e) { /* no such place */ } clocks.set(tz, f); } return clocks.get(tz); }
/* @clock @validate — a minute of the day; the days of the week, 0 for Sunday, each once; a zone there is */
function minute(v) { return Number.isInteger(v) && v >= 0 && v < 1440; }
/* @clock @validate — see above */
function days(v) { return Array.isArray(v) && v.length <= 7 && v.every(function (d, i) { return Number.isInteger(d) && d >= 0 && d <= 6 && v.indexOf(d) === i; }); }
/* @clock @validate — see above */
function zone(v) { return text(v, 60) && !!clockOf(v); }
/* @clock — the day of the week and the minute of the day at a moment, in a zone; without one by this device's own clock */
function wall(tz, at) { const f = tz ? clockOf(tz) : null, t = new Date(at), o = {}; if (!f) return { day: t.getDay(), minute: t.getHours() * 60 + t.getMinutes() }; f.formatToParts(t).forEach(function (x) { o[x.type] = x.value; }); return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday), minute: +o.hour * 60 + +o.minute }; }
/* @clock @catalog — is {days, from, until, tz} on at a moment. Past midnight it still belongs to the evening it began */
function isOn(d, at) { const w = wall(d.tz, at), m = w.minute, night = d.until <= d.from; return m >= d.from && (night || m < d.until) ? d.days.indexOf(w.day) >= 0 : night && m < d.until ? d.days.indexOf((w.day + 6) % 7) >= 0 : false; }
/* @clock @catalog — are these hours on at a moment: one of their spans is. No hours at all: always */
function served(t, at) { return !t || t.gone || !t.spans.length || t.spans.some(function (s) { return isOn({ days: t.days, from: s.from, until: s.until, tz: t.tz }, at); }); }
/* @clock @render — a minute of the day as people say it: 11 am, 5:30 pm */
function oclock(m) { const h = Math.floor(m / 60), r = m % 60; return (h % 12 || 12) + (r ? ':' + String(r).padStart(2, '0') : '') + (h < 12 ? ' am' : ' pm'); }
/* @clock @identity — the last birthday that makes somebody so old on this day: whoever was born then or before is old enough. Born on the 29th of February, one is a year older on the 1st of March */
function born(now, age) { const d = new Date(now.getFullYear() - age, now.getMonth(), now.getDate()); return d.getMonth() === now.getMonth() ? d : new Date(now.getFullYear() - age, now.getMonth() + 1, 0); }
/* @clock @render — hours in words: "11 am to 2 pm and 5 pm to 10 pm", with the days when it is not every day */
function hours(t) { const D = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']; return t.spans.map(function (s) { return oclock(s.from) + ' to ' + oclock(s.until); }).join(' and ') + (t.days.length === 7 ? '' : ', ' + t.days.slice().sort(function (a, b) { return a - b; }).map(function (d) { return D[d]; }).join(', ')); }

/* @facts @validate @tax — taxes of their own on a thing, beside the sales tax: up to six, each once, with its rate in millionths (100000 is 10%) */
function levies(v) { return Array.isArray(v) && v.length && v.length <= 6 && v.every(function (x, i) { return x && typeof x === 'object' && text(x.name, 40) && isPpm(x.ppm) && !only(x, ['name', 'ppm']) && v.findIndex(function (y) { return y.name === x.name; }) === i; }) ? null : 'levies are up to six taxes, each with a name and a rate'; }
/* @facts @validate @tax — a rate above nothing and up to a half */
function isPpm(v) { return Number.isInteger(v) && v > 0 && v <= 500000; }
/* @facts @validate — are two values the same, in whatever order their parts are named: a fact that came over the wire names them in its own */
function alike(a, b) { if (a === b) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false; const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(function (n) { return Object.prototype.hasOwnProperty.call(b, n) && alike(a[n], b[n]); }); }
module.exports = { alike: alike, born: born, levies: levies, isPpm: isPpm, text: text, isId: isId, isCents: isCents, only: only, options: options, many: many, choices: choices, flat: flat, asked: asked, need: need, flatBy: flatBy, how: how, same: same, clockOf: clockOf, minute: minute, days: days, zone: zone, isOn: isOn, served: served, oclock: oclock, hours: hours };
