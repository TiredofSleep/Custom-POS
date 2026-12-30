'use strict';
/* @facts @module @money @payroll — SHARING TIPS: which part of the tips a restaurant puts together, who gets how much of it, and each day's split once somebody closed it (facts/modules/tips.js).
   The tips themselves are never written here: they are on the checks.

     tips.rule    how it is shared: `give`, the percent of their tips that those who take them put in, and `points`, what an hour in each job counts. All the tips together is 100; a cook who gets
                  half of what a server gets has 1 point and the server 2. `give: 0` means everybody keeps their own
     tips.day     a day that is closed: each person's own tips, what they gave, what they got. The latest one stands, so a day can be closed again when something changed. `grat`: the same for
                  the gratuities added to the bills of large parties. They are shared by the same rule and kept apart, because in the US the tax office counts them as wages and not as tips

   Managers and owners put nothing in and get nothing out: in the US the law keeps them out of the others' tips. A day whose sums do not come out even is refused. */
const { defineModule } = require('./define'), incfold = require('../core/incfold'), { allot } = require('./checks');
const AGG = 'tips', MOST = 1e8;
/* @facts @validate — the small checks every fact here needs */
const isId = function (v) { return typeof v === 'string' && /^[\w-]{1,64}$/.test(v) && !Object.prototype.hasOwnProperty.call(Object.prototype, v); }, isCents = function (v) { return Number.isSafeInteger(v) && Math.abs(v) <= MOST; }, plain = function (v) { return !!v && typeof v === 'object' && !Array.isArray(v); };
/* @facts @validate — how tips are shared */
function vRule(p) {
  if (!plain(p)) return 'the payload is an object'; if (!(Number.isInteger(p.give) && p.give >= 0 && p.give <= 100)) return 'give is a whole percent'; if (!Array.isArray(p.points) || p.points.length > 40) return 'points is a list of jobs';
  if (!p.points.every(function (x) { return plain(x) && typeof x.job === 'string' && x.job.trim() && x.job.length <= 40 && Number.isInteger(x.n) && x.n >= 1 && x.n <= 100 && Object.keys(x).length === 2; })) return 'each job has 1 to 100 points'; if (new Set(p.points.map(function (x) { return x.job; })).size !== p.points.length) return 'each job once';
  return p.give && !p.points.length ? 'say which jobs get a share' : Object.keys(p).some(function (k) { return k !== 'give' && k !== 'points'; }) ? 'a rule is give and points' : null;
}
/* @facts @validate @money — one list of a closed day: what is given is what is got, to the cent */
function vLines(l) {
  if (!Array.isArray(l) || l.length > 300) return 'lines is a list of people';
  if (!l.every(function (x) { return plain(x) && isId(x.emp) && isCents(x.own) && isCents(x.gave) && isCents(x.got) && x.gave >= 0 && x.got >= 0 && x.gave <= Math.max(0, x.own) && Object.keys(x).length === 4; })) return 'each line is a person with whole cents'; if (new Set(l.map(function (x) { return x.emp; })).size !== l.length) return 'each person once';
  const sum = function (k) { return l.reduce(function (n, x) { return n + x[k]; }, 0); }; return sum('gave') !== sum('got') ? 'what was given is not what was got' : null;
}
/* @facts @validate @money — a closed day: its tips, and the gratuities of its large parties beside them */
function vDay(p) { if (!plain(p)) return 'the payload is an object'; if (typeof p.day !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(p.day)) return 'day is like 2026-12-29'; return vLines(p.lines) || (p.grat !== undefined ? vLines(p.grat) : null) || (Object.keys(p).some(function (k) { return ['day', 'lines', 'grat'].indexOf(k) < 0; }) ? 'a day is its date and its lines' : null); }
const INC = {
  init: function () { return { rule: { give: 0, points: [] }, days: new Map(), n: 0 }; },
  /* @facts @fold @money — the latest rule, and the latest closing of each day */
  step: function (s, e) { const p = e.payload; s.n++; if (e.type === 'tips.rule') s.rule = { give: p.give, points: p.points }; else if (e.type === 'tips.day') s.days.set(p.day, { day: p.day, lines: p.lines, grat: p.grat || [], by: String(e.actor), at: e.at }); },
  view: function (s) { return { rule: s.rule, days: s.days, n: s.n }; }
};
/* @facts @fold @money — the rule and the closed days from the facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @facts @money @payroll — one day's split. people: [{emp, job, minutes, tips, boss}], tips in whole cents (less than nothing when more was given back). Gives [{emp, own, gave, got}] for everybody with
   tips or a share. Shared by points times minutes, to the cent. When nobody there gets a share, nobody gives */
function share(rule, people) {
  const n = new Map(rule.points.map(function (x) { return [x.job, x.n]; })), weight = people.map(function (p) { return p.boss ? 0 : (n.get(p.job || '') || 0) * Math.max(0, Math.floor(p.minutes || 0)); }), any = weight.some(function (w) { return w > 0; });
  const gave = people.map(function (p) { return p.boss || !any || p.tips <= 0 ? 0 : Math.round(p.tips * rule.give / 100); }), all = gave.reduce(function (t, x) { return t + x; }, 0), got = all ? allot(all, weight) : weight.map(function () { return 0; });
  return people.map(function (p, i) { return { emp: p.emp, own: p.tips, gave: gave[i], got: got[i] }; }).filter(function (x) { return x.own || x.gave || x.got; });
}
/* @facts @money @payroll — what a person has in the end */
function has(x) { return x.own - x.gave + x.got; }
/* @facts @hub @payroll — nobody who runs the place takes from the others' tips */
function dayRule(p, who, staff) { const all = p.lines.concat(p.grat || []), x = all.find(function (l) { const e = staff.byId.get(l.emp); return l.got && e && (e.role === 'owner' || e.role === 'manager'); }); return all.some(function (l) { return !staff.byId.has(l.emp); }) ? 'one of these people does not work here' : x ? 'managers and owners get nothing out of the others\' tips' : null; }

const boss = { authority: 'needs:payroll', pin: true };
const TIPS = defineModule({
  name: 'tips', version: 1, layer: 'operations', requires: ['staff', 'checks'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'how tips are shared, and each closed day' },
  facts: {
    'tips.rule': Object.assign({ validate: vRule, doc: 'How tips are shared from now on. payload {give, points: [{job, n}]}.' }, boss),
    'tips.day': Object.assign({ validate: vDay, rule: dayRule, doc: 'A day\'s tips as they were shared. payload {day, lines: [{emp, own, gave, got}], grat?: the same}.' }, boss)
  }
});
module.exports = { TIPS: TIPS, fold: fold, AGG: AGG, vRule: vRule, vDay: vDay, share: share, has: has };
