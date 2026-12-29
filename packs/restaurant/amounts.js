/* @inventory @parse — amounts as people write and read them: 12.5, 1/2, 1 1/2, 4 oz of what is kept by the pound, 1 lb 4 oz, 2 dozen (packs/restaurant/amounts.js) */
(function () {
'use strict';
const R = window.R, ONE = R.ONE = 1000000;   /* the stock keeps millionths of a unit, so an ounce of a pound is exact */
/* one of each in a common measure: ounces of weight, teaspoons, and pieces */
const KINDS = [{ oz: 1, lb: 16, g: 0.03527396195, kg: 35.27396195 }, { tsp: 1, tbsp: 3, floz: 6, cup: 48, pt: 96, qt: 192, gal: 768, ml: 0.2028841, l: 202.8841 }, { each: 1, dozen: 12 }];
const SAME = { pound: 'lb', ounce: 'oz', gram: 'g', kilo: 'kg', kilogram: 'kg', fluidounce: 'floz', pint: 'pt', quart: 'qt', gallon: 'gal', liter: 'l', litre: 'l', milliliter: 'ml', teaspoon: 'tsp', tablespoon: 'tbsp', ea: 'each', piece: 'each', pc: 'each', doz: 'dozen', dz: 'dozen' }, HALVES = { '½': '1/2', '¼': '1/4', '¾': '3/4', '⅓': '1/3', '⅔': '2/3', '⅛': '1/8' };
/* @inventory @parse — a unit however people write it: Pounds, lbs. and lb are one */
function unitOf(u) { u = String(u || '').toLowerCase().replace(/[\s.]/g, ''); const one = u.length > 2 ? u.replace(/s$/, '') : u; return SAME[u] || SAME[one] || (u === 'lbs' ? 'lb' : one); }
/* @inventory @parse — a number as typed: whole, decimal, a fraction, or a whole and a fraction with a space or a dash between. null: cannot be read, or could be meant two ways (11/2) */
function number(t) {
  t = t.trim(); if (/,/.test(t)) { if (!/^[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(t)) return null; t = t.replace(/,/g, ''); } if (/^(\d+(\.\d*)?|\.\d+)$/.test(t)) return +t;
  const m = /^(?:(\d+)[\s-]+)?(\d+)\s*\/\s*(\d+)$/.exec(t); return m && +m[3] && +m[2] < +m[3] ? +(m[1] || 0) + m[2] / m[3] : null;
}
/* @inventory @parse — one amount with its unit, or two that belong together ("1 lb 4 oz"), in millionths of the thing's unit. null: cannot be read */
R.amount = function (words, unit) {
  const own = String(unit || '').trim().toLowerCase(), all = String(words).trim(), bare = own && all.toLowerCase().endsWith(own) && /[\d½¼¾⅓⅔⅛]\s*$/.test(all.slice(0, -own.length)) ? all.slice(0, -own.length) : all;   /* a unit may be called "#10 can" */
  const t = bare.trim().replace(/(\d)?\s*([½¼¾⅓⅔⅛])/g, function (all, d, f) { return (d ? d + ' ' : '') + HALVES[f]; }), b = unitOf(unit); let n = 0, seen = 0; const re = /([\d.,/\s-]*\d\.?)\s*([a-z][a-z .]*)?/gi; let m, end = 0;
  while ((m = re.exec(t))) {
    if (t.slice(end, m.index).trim() || (seen && (!m[2] || seen === 2))) return null; const x = number(m[1]); let a = unitOf(m[2]) || (seen ? '' : b); if (a === b + 'e') a = b;   /* boxes, bunches */ if (x == null || (seen && !a)) return null; let k = 1; if (a !== b) { const kind = KINDS.find(function (y) { return y[a] && y[b]; }); if (!kind) return null; k = kind[a] / kind[b]; } n += x * k; seen++; end = re.lastIndex;
    if (seen === 1 && !m[2] && t.slice(end).trim()) return null;
  }
  if (!seen || t.slice(end).trim()) return null; n = Math.round(n * ONE); return n <= 1e12 ? n : null;
};
/* @inventory @render — an amount as plain words: at most two decimals, more only when it would say nothing */
R.plain = function (micro, unit) { const n = micro / ONE, t = Math.abs(n) < 0.1 && n ? String(+n.toPrecision(2)) : n.toLocaleString('en-US', { maximumFractionDigits: 2 }); return t + (unit && unit !== 'each' ? ' ' + unit : ''); };
/* @inventory @render — the same for the page: a unit is something a person typed */
R.much = function (micro, unit) { return R.esc(R.plain(micro, unit)); };
/* @clock @storage — a thing half typed on this device: kept under its name with who began it and when, for a day after the last key, so a locked screen or a new page loses nothing */
R.draft = {
  get: function (k) { try { const d = JSON.parse(localStorage.getItem('custompos_' + k)); return d && Date.now() - (d.last || d.at) < 86400000 ? d : null; } catch (e) { return null; } },
  set: function (k, data) { const was = R.draft.get(k), d = { at: was ? was.at : Date.now(), last: Date.now(), by: was ? was.by : R.who.id, data: data }; try { localStorage.setItem('custompos_' + k, JSON.stringify(d)); } catch (e) { /* the page itself still has it */ } },
  drop: function (k) { try { localStorage.removeItem('custompos_' + k); } catch (e) { /* it was never kept */ } },
  /* who began it and when, with a way to begin again */
  note: function (k, start) { const d = R.draft.get(k); return d ? '<p class="soft">Begun by ' + R.esc(R.name(d.by)) + ', ' + (d.at < R.today() ? R.dayName(d.at) + ' ' : '') + R.hour(d.at) + '. <button type="button" data-do="startover" data-k="' + k + '" data-start="' + start + '" style="min-height:36px;padding:0 10px">Start over</button></p>' : ''; }
};
R.acts.startover = function (d) { const x = R.draft.get(d.k); if (!x) { R.acts[d.start]({}); return; } R.box('<h1>Throw away what is typed?</h1><p>' + R.esc(R.name(x.by)) + ' began it at ' + R.hour(x.at) + '. It was not sent, so it is gone for good.</p><div class="row"><button data-do="' + d.start + '">Keep it</button><button class="bad grow" data-do="' + d.start + '" data-over="1">Throw it away</button></div>'); };
/* @clock @error — whether this device's clock was turned back: words, or empty. What it writes would be filed before things that came earlier. Only what the hub took counts: this device's own clock may have been fast before */
R.clockBack = function () { const newest = R.st.log.all().slice(-50).reduce(function (n, e) { return e.pos ? Math.max(n, (e.hlc && e.hlc.t) || 0) : n; }, 0); return Date.now() < newest - 300000 ? 'The clock of this screen is behind. Set the time first, then go on.' : ''; };
})();
