/* @import @catalog @parse — A WHOLE MENU AS PLAIN TEXT (facts/modules/menutext.js): read, and written out again, so that nobody types eighty dishes into a form. A person can write it, and so can whoever reads a
   photo of a menu. A spreadsheet saved as CSV is read too. Nothing here writes a fact: plan() says which ones it would take.

     = Dressing (pick 1): Ranch, Blue cheese, Honey mustard        a shared list: many dishes ask for it
     @ Dinner: every day 5 pm to 10 pm                             hours something is served
     # Burgers (grill)                                             a part of the menu, and the station that cooks it
     Cheeseburger 9.50 - with chips                                a dish, its price, and words for the guests
     Chili: Cup 4.99, Bowl 6.99                                    one dish in several sizes
     * Cheese (pick 1): Swiss, Cheddar +0.50                       a question, on the lines under its dish
     * Side (pick 1): Chips, House salad > Dressing, Baked potato +1.00 @ Dinner      an answer that asks a shared list, and one with hours
     * Dressing                                                    the shared list itself
     ! lettuce, tomato, onion                                      what is on it, to leave off or have more of with one tap
     @ Dinner                                                      when it is served
     "Party Tray 10 - 12 people" 89.99                a name that could be read as something else, in quotes
     station: fry     no tax     not online     21+             21+: the register asks for the ID. Under the line of a part they are for all of it
     // a note to yourself */
'use strict';
const A = require('./asks'), registry = require('../core/registry'), same = A.same;
/* @import @parse — a long run of spaces is one: the patterns below would try every part of it */
const tight = function (l) { return l.replace(/\s{20,}/g, ' '); };
/* @money @parse — dollars as people type them, in whole cents; null when it is not that */
function cents(t) { const m = /^\$?\s*(\d{1,6})(?:[.,](\d{1,2}))?$/.exec(String(t).trim().replace(/,(?=\d{3}(\D|$))/g, '')); return m ? +m[1] * 100 + (m[2] ? +m[2].padEnd(2, '0') : 0) : null; }
/* @money @render — and back */
const dollars = function (n) { return (n / 100).toFixed(2); }, pieces = function (t) { return t.split(',').map(function (x) { return x.trim(); }).filter(Boolean); };
/* @catalog @render — one answer as text. by: {list, time}, the names of the lists and the hours by their ids */
function answer(o, by) { return o.name + (o.cents ? ' +' + dollars(o.cents) : '') + (o.ask && by.list(o.ask) ? ' > ' + by.list(o.ask) : '') + (o.time && by.time(o.time) ? ' @ ' + by.time(o.time) : ''); }
/* @catalog @render — a question as a line: "Patty (pick 1): Single, Double +3.00", or the name of a shared list */
function question(g, by) { return g.list ? by.list(g.list) || '' : g.name + ' (' + (g.min === g.max ? 'pick ' + g.min : 'pick ' + g.min + '-' + g.max) + '): ' + g.options.map(function (o) { return answer(o, by); }).join(', '); }
/* @catalog @render — an item's questions, one on each line */
function choicesText(list, by) { return list.map(function (g) { return question(g, by); }).filter(Boolean).join('\n'); }
/* @catalog @parse — one question read back; throws words when it cannot be. find: {list, time}, from a name to what is kept of it, or null when there is none */
function questionFrom(l, find) {
  l = tight(l);   const m = /^(.+?)\s*(?:\(\s*(?:pick\s*)?(\d+)\s*(?:(?:-|to)\s*(\d+))?\s*\))?\s*:\s*(.+)$/i.exec(l); if (!m) { const id = find.list(l); if (id) return { list: id }; throw new Error('"' + l + '" needs a colon, like: Patty (pick 1): Single, Double +3.00. Or it is the name of a shared list, and there is none of that name'); }
  const options = pieces(m[4]).map(function (o) {
    let t = o, ask, time; const at = / @ (.+)$/.exec(t); if (at) { t = t.slice(0, at.index); time = find.time(at[1].trim()); if (!time) throw new Error('"' + o + '": there are no hours called ' + at[1].trim()); } const to = / > (.+)$/.exec(t); if (to) { t = t.slice(0, to.index); ask = find.list(to[1].trim()); if (!ask) throw new Error('"' + o + '": there is no shared list called ' + to[1].trim()); }
    const p = /^(.*?)\s*\+\s*\$?(\S+)$/.exec(t.trim()), c = p ? cents(p[2]) : 0, name = (p ? p[1] : t).trim(); if (c === null || !name) throw new Error('"' + o + '" is not a choice with a price'); return Object.assign({ name: name, cents: c }, ask ? { ask: ask } : {}, time ? { time: time } : {});
  });
  const min = m[2] == null ? 0 : +m[2], max = m[3] == null ? (m[2] == null ? options.length : +m[2]) : +m[3], g = { name: m[1], min: min, max: max, options: options }, why = A.options(options) || A.many(g); if (why) throw new Error('"' + l + '": ' + why); return g;
}
/* @catalog @parse — an item's questions, one on each line; throws words */
function choicesFrom(text, find) { return text.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { return questionFrom(l, find); }); }

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'], DAY = '(sun|mon|tue|wed|thu|fri|sat)(?:days?|s|sdays?|nesdays?|urdays?|r|rs|rsdays?)?';
/* @clock @parse — hours as people write them, "Mon-Fri 11 am to 2 pm and 5-10 pm" or "17:00-22:00": {days, spans}; throws words */
function hoursFrom(t) {
  t = tight(t).replace(/—/g, '-').replace(/\b(?:through|thru|till)\b/gi, 'to'); if (/\d\s*(?:-|–|to|until)\s*(?:12 )?(?:noon|midnight)\b/i.test(t)) throw new Error('"' + t + '": write am or pm after the first time too'); t = t.replace(/\b(?:12 )?noon\b/gi, '12 pm').replace(/\b(?:12 )?midnight\b/gi, '12 am').replace(/\bweekdays?\b/gi, 'mon-fri').replace(/\bweekends?\b/gi, 'sat, sun');   const spans = [], clock = /(\d{1,2})(?::(\d\d))?\s*(am|pm)?\s*(?:-|–|to|until)\s*(\d{1,2})(?::(\d\d))?\s*(am|pm)?/gi, minute = function (h, m, p) { const n = (p ? h % 12 + (/pm/i.test(p) ? 12 : 0) : h % 24) * 60 + (+m || 0); return (p ? h >= 1 && h <= 12 : h <= 24) && (+m || 0) < 60 ? n : NaN; }; let m;
  while ((m = clock.exec(t))) { let p = m[3], q = m[6]; if (!p && !q && !(m[2] && m[5])) throw new Error('"' + m[0] + '": write am or pm'); if (p && !q) throw new Error('"' + m[0] + '": write am or pm after the second one too'); if (q && !p) { p = q; if (!(minute(+m[1], m[2], p) < minute(+m[4], m[5], q))) p = /pm/i.test(q) ? 'am' : 'pm'; } const a = minute(+m[1], m[2], p), b = minute(+m[4], m[5], q); if (!(a >= 0 && b >= 0) || a === b) throw new Error('"' + m[0] + '" is not a time'); spans.push({ from: a, until: b }); }
  if (!spans.length) throw new Error('"' + t + '" has no hours, like 11 am to 2 pm'); const rest = t.replace(clock, '#').toLowerCase(), days = new Set(); let w; const word = new RegExp('\\b' + DAY + '\\b\\.?(?:\\s*(?:-|–|to)\\s*' + DAY + '\\b\\.?)?', 'g'), left = rest.replace(word, '=').replace(/\b(every ?day|daily|each day|7 days a week)\b/g, '=').replace(/\b(and|from|at|on|open|every|each)\b|[,;.&+:\s]/g, '');
  if (!/^(=*#+|#+=*)$/.test(left)) throw new Error(/^[=#]+$/.test(left) ? '"' + t + '": the same hours count on all its days. Other days with other hours need a name of their own' : '"' + t + '": write only the days and the hours that count, like Mon-Fri 11 am to 2 pm');
  while ((w = word.exec(rest))) { let d = DAYS.indexOf(w[1]); const end = w[2] ? DAYS.indexOf(w[2]) : d; for (let i = 0; i < 7; i++) { days.add(d); if (d === end) break; d = (d + 1) % 7; } } return { days: days.size ? Array.from(days).sort() : [0, 1, 2, 3, 4, 5, 6], spans: spans };
}
/* @clock @render — and back */
function hoursText(t) { return (t.days.length === 7 ? 'every day' : t.days.slice().sort().map(function (d) { return DAYS[d][0].toUpperCase() + DAYS[d].slice(1); }).join(' ')) + ' ' + t.spans.map(function (s) { return A.oclock(s.from) + ' to ' + A.oclock(s.until); }).join(' and '); }

/* @money @parse — whether a line has a whole number before its dash and another number at its end: "Tray 10 - 12 people 89.99" or "Burger 9 - add cheese 1.50". Nobody can tell which one is the price */
function twoPrices(l) { return /\s\$?\d{1,6}\s+(?:-|–|—|\|)\s(?:.*\s)?\$?\d{1,6}(?:[.,]\d{1,2})?$/.test(tight(l)); }
/* @catalog @money @parse — sizes with their prices, "Cup 4.99, Bowl 6.99", as a dish at the lowest and what each costs more; null when it is not that */
function sized(name, t) { const s = pieces(t).map(function (p) { const m = /^(.+?)\s+\$?(\d{1,5}(?:\.\d{1,2})?)$/.exec(p); return m ? { name: m[1].trim(), cents: cents(m[2]) } : null; }); if (s.length < 2 || !s.every(Boolean)) return null; const low = s.reduce(function (n, x) { return Math.min(n, x.cents); }, Infinity); return { name: name, cents: low, about: '', sizes: s.map(function (x) { return { name: x.name, cents: x.cents - low }; }) }; }
/* @catalog @money @parse — a dish's own line: {name, cents, about, sizes}, or null when there is no price on it */
function dishFrom(l) {
  /* a name that could be read as something else stands in quotes */
  l = tight(l); const q = /^(?:"((?:[^"]|"")+)"|[“”]([^“”"]+)[“”])\s*(.*)$/.exec(l), own = q && (q[1] || q[2]).replace(/""/g, '"'), p = q && /^\$?([\d,.]+)(?:\s+(?:-|–|—|\|)\s*(.+))?$/.exec(q[3]); if (p && cents(p[1]) !== null) return { name: own, cents: cents(p[1]), about: (p[2] || '').trim(), sizes: [] }; if (q && q[3][0] === ':' && sized(own, q[3].slice(1))) return sized(own, q[3].slice(1));
  const many = /^([^:]+):\s*(.+)$/.exec(l), by = many && sized(many[1].trim(), many[2]); if (by) return by;
  if (twoPrices(l)) return null;
  const m = /^(.+?)(?:\s*(?:\.{2,}|…|\s\.\s\.)[\s.…]*|\s+)\$?(\d{1,3}(?:,\d{3})+(?:\.\d\d?)?|\d{1,6}(?:[.,]\d{1,2})?)(?:\s+(?:-|–|—|\|)\s*(.+))?$/.exec(l.replace(/\.{4,}/g, '...').replace(/(?:\s\.){3,}/g, ' . .')); return m ? { name: m[1].trim(), cents: cents(m[2]), about: (m[3] || '').trim(), sizes: [] } : null;
}
/* @import @parse — a table of text: rows of cells, with quotes, by commas, semicolons or tabs, whichever its first line has most of */
function cells(t) { const first = t.split('\n')[0], by = [',', ';', '\t'].sort(function (a, b) { return first.split(b).length - first.split(a).length; })[0], rows = [[]]; let c = '', q = false; for (let i = 0; i < t.length; i++) { const k = t[i]; if (q) { if (k === '"' && t[i + 1] === '"') { c += '"'; i++; } else if (k === '"') q = false; else c += k; } else if (k === '"' && !c.trim()) { q = true; c = ''; } else if (k === by) { rows[rows.length - 1].push(c); c = ''; } else if (k === '\n') { rows[rows.length - 1].push(c); c = ''; rows.push([]); } else c += k; } rows[rows.length - 1].push(c); return rows.filter(function (r) { return r.some(function (x) { return x.trim(); }); }); }
const COLS = { name: ['name', 'item name', 'menu item', 'dish', 'item', 'menu item name', 'title', 'product name', 'pos name'], cents: ['price', 'base price', 'item price', 'regular price', 'default price'], category: ['part of the menu', 'menu group', 'category', 'group', 'section', 'menu category', 'menu group name', 'menu'], station: ['station', 'kitchen station', 'prep station', 'prep stations', 'printer'], about: ['about', 'description', 'item description'], size: ['size', 'size name', 'variation', 'variation name'], on: ['on it', 'what is on it'], choices: ['choices'], time: ['served'], taxed: ['taxed', 'taxable', 'tax'], gone: ['archived', 'hidden', 'deleted'], kind: ['entity type', 'item type', 'type'] };
/* @import @parse — a spreadsheet of dishes, its columns by the names other programs give them; null when its first line has no name and price */
function table(text, put, bad) {
  const rows = cells(text), plain = function (x) { return x.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }, head = (rows[0] || []).map(plain), at = {}; Object.keys(COLS).forEach(function (k) { at[k] = COLS[k].reduce(function (n, w) { return n >= 0 ? n : head.indexOf(w); }, -1); }); if (at.name < 0 || at.cents < 0) return null;
  let parts = 0, odd = 0, says = ''; const by = new Map(), tax = function (v) { if (/^(y|yes|t|true|1|x|taxable|taxed)$/i.test(v)) return { taxed: true }; if (/^(n|no|f|false|0|none|no tax|untaxed|exempt|non ?-?taxable|not taxed|tax free)$/i.test(v)) return { taxed: false }; if (v) { odd++; says = says || v; } return {}; }; rows.slice(1).forEach(function (r) {
    const g = function (k) { return at[k] < 0 ? '' : String(r[at[k]] || '').trim(); }, name = g('name'), yes = function (v) { return /^(y|yes|true|1|x)$/i.test(v); }; if (!name || yes(g('gone'))) return; if (/modifier|^option|^add ?on/i.test(g('kind'))) { parts++; return; } const c = g('cents') === '' ? null : cents(g('cents')); if (c === null) { bad.push(name + ': ' + (g('cents') ? 'the price "' + g('cents') + '" cannot be read' : 'no price')); return; }
    const key = same(name) + '|' + same(g('category')), old = by.get(key); if (old) { if (g('size') && old.size) { if (old.rows.some(function (y) { return same(y.name) === same(g('size')); })) { bad.push(name + ', ' + g('size') + ': twice in the list. The first is taken'); return; } old.rows.push({ name: g('size'), cents: c }); return; } bad.push(name + ': twice in the list. The first is taken'); return; }
    by.set(key, { size: g('size'), rows: [{ name: g('size'), cents: c }], put: function (sizes, low) { put(Object.assign({ name: name, cents: low, category: g('category'), sizes: sizes }, at.station < 0 ? {} : { station: g('station') }, at.about < 0 ? {} : { about: g('about') }, at.on < 0 ? {} : { on: g('on') }, at.choices < 0 ? {} : { choices: g('choices') }, at.time < 0 ? {} : { time: g('time') }, tax(g('taxed')))); } });
  }); if (parts) bad.push(parts + (parts === 1 ? ' line is a choice' : ' lines are choices') + ', not dishes, and the file does not say of which dish. Add them by hand'); by.forEach(function (x) { const low = x.rows.reduce(function (n, y) { return Math.min(n, y.cents); }, Infinity); x.put(x.rows.length < 2 ? [] : x.rows.map(function (y) { return { name: y.name, cents: y.cents - low }; }), low); }); if (odd) bad.push('Whether it is taxed says "' + says + '" and not yes or no, ' + (odd === 1 ? 'on one line' : 'on ' + odd + ' lines') + '. Sales tax is left as it is there'); return true;
}
/* @import @catalog @parse — the whole menu: {lists, times, items, bad}. Lists and hours are spoken of by their names here; bad says in words what was not understood. kept: {lists, times} that are there already may be named too */
function read(text, kept) {
  const out = { lists: [], times: [], items: [], bad: [] }, t = String(text).replace(/^﻿/, '').replace(/\r\n?/g, '\n'), had = kept ? { lists: once(kept.lists), times: once(kept.times) } : { lists: [], times: [] }, find = { list: function (n) { const x = out.lists.concat(had.lists).find(function (y) { return same(y.name) === same(n); }); return x ? x.name : null; }, time: function (n) { const x = out.times.concat(had.times).find(function (y) { return same(y.name) === same(n); }); return x ? x.name : null; } };
  const tried = function (l, fn) { try { return fn(); } catch (e) { out.bad.push(e.message); return null; } }, clean = function (x) { [['name', 80], ['category', 40], ['station', 40], ['about', 200]].forEach(function (k) { if (x[k[0]]) x[k[0]] = x[k[0]].replace(/\s*\n\s*/g, ' ').slice(0, k[1]).trim(); }); const on = x.on === undefined ? undefined : Array.from(new Set(pieces(x.on).map(function (y) { return y.slice(0, 40); }))).slice(0, 24); return Object.assign(x, on ? { on: on } : {}); };
  const lines = t.split('\n').map(function (l) { return l.trim(); });
  lines.forEach(function (l) { const m = /^@\s*([^:]+?)\s*:\s*(.+)$/.exec(l); if (m) tried(l, function () { const h = hoursFrom(m[2]); out.times = out.times.filter(function (x) { return same(x.name) !== same(m[1]); }); out.times.push(Object.assign({ name: m[1].slice(0, 60) }, h)); }); });
  /* the lists may name each other, whichever stands first */
  const wrote = lines.filter(function (l) { return /^=/.test(l); }).map(function (l) { return l.slice(1).trim(); }); wrote.forEach(function (l) { const n = (/^([^(:]+)/.exec(l) || ['', l])[1].trim(); if (out.lists.some(function (x) { return same(x.name) === same(n); })) out.bad.push('The list ' + n + ': twice in the text. The first is taken'); else out.lists.push({ name: n.slice(0, 60), line: l }); }); out.lists = out.lists.filter(function (x) { const q = tried(x.line, function () { const g = questionFrom(x.line, find); if (g.list) throw new Error('"' + x.line + '" is a shared list and needs its answers'); return g; }); delete x.line; return q && Object.assign(x, { min: q.min, max: q.max, options: q.options }); });
  out.lists.forEach(function (x) { x.options.forEach(function (o) { if (o.ask && !find.list(o.ask)) { out.bad.push(x.name + ', ' + o.name + ': it asks ' + o.ask + ', which could not be read'); delete o.ask; } }); });
  const sheet = table(t, function (x) { const sizes = x.sizes, ch = x.choices; delete x.sizes; delete x.choices; x.questions = (sizes.length ? [{ name: 'Size', min: 1, max: 1, options: sizes }] : []).concat(ch ? tried(ch, function () { return choicesFrom(ch.replace(/\s*;\s*/g, '\n'), find); }) || [] : []); if (!sizes.length && ch === undefined) delete x.questions; if (x.time) { const n = find.time(x.time); if (!n) out.bad.push(x.name + ': there are no hours called ' + x.time); x.time = n || ''; } out.items.push(clean(x)); }, out.bad); if (sheet) return out;
  let part = { name: '', station: '' }, now = null;
  lines.forEach(function (l) {
    if (!l || /^\/\//.test(l) || /^=/.test(l) || /^@[^:]+:/.test(l)) return; let m;   /* ODD below knows all of these */
    if ((m = /^#+(?!\d)\s*(.*?)\s*(?:\(([^()]*)\))?$/.exec(l))) { part = { name: m[1].slice(0, 40), station: (m[2] || '').trim().toLowerCase().slice(0, 40) }; now = null; return; }
    if ((m = /^station\s*:\s*(.*)$/i.exec(l))) { (now || part).station = m[1].toLowerCase().slice(0, 40); return; }
    if (/^(no tax|not online|\d{1,2}\+)$/i.test(l)) { const to = now || part; if (/^no tax$/i.test(l)) to.taxed = false; else if (/^not online$/i.test(l)) to.online = false; else to.age = +l.slice(0, -1); return; }
    if (/^[*>!@]/.test(l)) {
      if (!now) { out.bad.push('"' + l + '" stands before any dish'); return; } const rest = l.slice(1).trim(); if (l[0] === '>') now.about = rest.slice(0, 200); else if (l[0] === '!') now.on = (now.on ? now.on + ', ' : '') + rest;
      else if (l[0] === '@') { const n = find.time(rest); if (n) now.time = n; else out.bad.push(now.name + ': there are no hours called ' + rest); } else { const q = tried(l, function () { return questionFrom(rest, find); }); if (q) now.questions.push(q); } return;
    }
    const d = dishFrom(l); if (!d) { out.bad.push('"' + l.slice(0, 80) + '": ' + (twoPrices(l) ? 'two numbers could be its price. Write the one that is as 9.00, or put the name in quotes' : 'no price at its end')); now = null; return; }
    now = { name: d.name.slice(0, 80), cents: d.cents, category: part.name, station: part.station, about: d.about.slice(0, 200), on: '', time: '', age: part.age || 0, taxed: part.taxed !== false, online: part.online !== false, questions: d.sizes.length ? [{ name: 'Size', min: 1, max: 1, options: d.sizes }] : [] }; out.items.push(now);
  });
  const seen = new Set(); out.items = out.items.filter(function (x) { const k = same(x.name) + '|' + same(x.category); if (seen.has(k)) { out.bad.push(x.name + ': twice in the list. The first is taken'); return false; } seen.add(k); return true; }); out.items.forEach(clean); return out;
}
/* @import @catalog @fact — what it takes to have this menu: [[type, payload]], from what was read (read) and the menu as it is (view). Lists and hours first. A dish of the same name in the same part is changed where
   the text says otherwise, and nothing that is not in the text is touched. newId(letter): an id */
function plan(x, view, newId, tz) {
  const kitchen = new Map(); view.items.forEach(function (i) { if (!kitchen.has(same(i.station))) kitchen.set(same(i.station), i.station); });   /* a screen and a printer know their station letter by letter */
  const out = [], ids = { list: new Map(), time: new Map() }, diff = function (set, old) { if (old) Object.keys(set).forEach(function (k) { if (A.alike(set[k], old[k])) delete set[k]; }); return Object.keys(set).length > 0; };
  once(view.lists).forEach(function (l) { ids.list.set(same(l.name), l); }); once(view.times).forEach(function (t) { ids.time.set(same(t.name), t); }); const lists = x.lists.map(function (l) { const old = ids.list.get(same(l.name)); if (!old) ids.list.set(same(l.name), { list: newId('q') }); return [l, old]; }), id = function (o) { const y = { name: o.name, cents: o.cents }; if (o.ask) y.ask = ids.list.get(same(o.ask)).list; if (o.time) y.time = ids.time.get(same(o.time)).time; return y; };
  x.times.forEach(function (t) { const old = ids.time.get(same(t.name)), set = { name: t.name, days: t.days, spans: t.spans }; if (!old && tz) set.tz = tz; if (!old) ids.time.set(same(t.name), { time: newId('t') }); if (diff(set, old)) out.push(['menu.time', { time: ids.time.get(same(t.name)).time, set: set }]); });
  lists.forEach(function (p) { const l = p[0], old = p[1], o = l.options.map(id), set = { name: l.name }; if (!old || !A.alike([old.min, old.max, old.options], [l.min, l.max, o])) Object.assign(set, { min: l.min, max: l.max, options: o }); if (diff(set, old && { name: old.name })) out.push(['menu.list', { list: ids.list.get(same(l.name)).list, set: set }]); });
  const at = new Map(); view.items.forEach(function (i) { at.set(same(i.name) + '|' + same(i.category), i); }); let sort = view.items.reduce(function (n, i) { return Math.max(n, i.sort); }, 0);
  x.items.forEach(function (i) { const old = at.get(same(i.name) + '|' + same(i.category)), set = {}; ['name', 'cents', 'category', 'station', 'about', 'on', 'age', 'taxed', 'online'].forEach(function (k) { if (i[k] !== undefined) set[k] = i[k]; }); if (set.station) set.station = old && same(old.station) === same(set.station) ? old.station : kitchen.has(same(set.station)) ? kitchen.get(same(set.station)) : set.station.toLowerCase(); if (i.time !== undefined) set.time = i.time ? ids.time.get(same(i.time)).time : ''; if (i.questions) set.choices = i.questions.map(function (q) { return q.list ? { list: ids.list.get(same(q.list)).list } : { name: q.name, min: q.min, max: q.max, options: q.options.map(id) }; }); if (!old) set.sort = ++sort; if (diff(set, old && Object.assign({}, old, { choices: old.raw || old.choices }))) out.push(['menu.set', { item: old ? old.item : newId('i'), set: set }]); });
  return out;
}
/* @import @catalog @validate — what of a plan would be taken, and in words what would not, with its name: {facts, bad} */
function sound(facts, view) { const bad = [], of = function (p) { const i = p.item && view && view.byId.get(p.item); return p.set.name || (i && i.name) || 'A dish'; }; return { facts: facts.filter(function (f) { const why = registry.typeDef(f[0]).validate(f[1]); if (why) bad.push(of(f[1]) + ': ' + why); return !why; }), bad: bad }; }
/* a line that begins like one of these is no dish */
const ODD = /^(\/\/|[=@*>!"]|#(?!\d)|station\s*:|(no tax|not online|\d{1,2}\+)$)/i;
/* @import @catalog @render — a dish's own line, its name in quotes where it would be read as something else */
function dishLine(i) { const l = i.name + ' ' + dollars(i.cents), d = ODD.test(l) ? null : dishFrom(l); return d && d.name === i.name && d.cents === i.cents && !d.about && !d.sizes.length ? l : '"' + i.name.replace(/"/g, '""') + '" ' + dollars(i.cents); }
/* @import @catalog — lists or hours with every name once: the second of the same name gets a number */
function once(l) { const had = new Set(); return l.map(function (x) { let n = x.name; for (let k = 2; had.has(same(n)); k++) n = x.name.slice(0, 56) + ' ' + k; had.add(same(n)); return n === x.name ? x : Object.assign({}, x, { name: n }); }); }
/* @import @catalog @render — the whole menu as text, which read() reads back */
function write(was) {
  const view = Object.assign({}, was, { lists: once(was.lists), times: once(was.times) }), by = names(view), l = []; view.times.forEach(function (t) { if (t.spans.length) l.push('@ ' + t.name + ': ' + hoursText(t)); }); view.lists.forEach(function (x) { l.push('= ' + question({ name: x.name, min: x.min, max: x.max, options: x.options }, by)); });
  view.categories.forEach(function (c) { const items = view.items.filter(function (i) { return i.category === c; }), n = new Map(); items.forEach(function (i) { n.set(i.station, (n.get(i.station) || 0) + 1); }); const st = Array.from(n.keys()).sort(function (a, b) { return n.get(b) - n.get(a); })[0]; l.push('', '# ' + c + (st || /\)$/.test(c) ? ' (' + st + ')' : ''));   /* a part may be called Kids (9 and under): the last brackets are the station's */
    items.forEach(function (i) { l.push(dishLine(i)); if (i.about) l.push('> ' + i.about); if (i.station !== st) l.push('station: ' + i.station); (i.raw || i.choices).forEach(function (g) { const q = question(g, by); if (q) l.push('* ' + q); }); if (i.on.length) l.push('! ' + i.on.join(', ')); if (i.time && by.time(i.time)) l.push('@ ' + by.time(i.time)); if (i.age) l.push(i.age + '+'); if (!i.taxed) l.push('no tax'); if (i.online === false) l.push('not online'); }); });
  return l.join('\n').trim() + '\n';
}
/* @catalog — the names of the lists and the hours by their ids, and their ids by their names */
function names(view) { const of = function (l, k) { return function (id) { const x = l.find(function (y) { return y[k] === id; }); return x ? x.name : null; }; }; return { list: of(view.lists, 'list'), time: of(view.times, 'time') }; }
/* @catalog — see above */
function ids(view) { const of = function (l, k) { return function (n) { const x = l.find(function (y) { return same(y.name) === same(n); }); return x ? x[k] : null; }; }; return { list: of(view.lists, 'list'), time: of(view.times, 'time') }; }
module.exports = { sound: sound, read: read, plan: plan, write: write, choicesText: choicesText, choicesFrom: choicesFrom, questionFrom: questionFrom, question: question, hoursFrom: hoursFrom, hoursText: hoursText, names: names, ids: ids, cents: cents };
