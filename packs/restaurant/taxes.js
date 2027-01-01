/* @tax @settings @screen — taxes of their own beside the sales tax, like one on mixed drinks or a city's on prepared food: their rate, the parts of the menu they are on, and what they come to (packs/restaurant/taxes.js).
   And the look at a guest's ID */
(function () {
'use strict';
const R = window.R, A = R.F.asks, esc = R.esc;
/* @tax @render — a rate as people write it: 82500 is 8.25% */
const rate = function (ppm) { return +(ppm / 10000).toFixed(4) + '%'; };
/* @tax @settings @render — the office's part under the sales tax */
R.taxesPart = function () {
  const m = R.menu(); return '<div class="row" style="margin-top:24px"><h2 class="grow">Other taxes</h2><button data-do="levy" data-id="">Add a tax</button></div><p class="soft">Some states and cities want more on mixed drinks, or on all prepared food. Ask your accountant which ones you owe and on what. Each is charged on top of the price, beside the sales tax, and has its own line on the receipt and in your sales.</p>' +
    m.taxes.map(function (t) { const on = t.categories.filter(function (c) { return m.categories.indexOf(c) >= 0; }), gone = t.categories.filter(function (c) { return m.categories.indexOf(c) < 0; }); return '<div class="line" style="align-items:center"><span class="grow"><b>' + esc(t.name) + ', ' + rate(t.ppm) + '</b><br><span class="soft">' + (on.length ? 'on ' + esc(on.map(function (c) { return c || 'Other'; }).join(', ')) : '') + '</span>' + (gone.length || !on.length ? '<br><span class="alert">' + (gone.length ? 'Not on the menu any more: ' + esc(gone.join(', ')) + '. Was it given a new name? Then tick that one.' : 'It is on nothing.') + '</span>' : '') + '</span><button data-do="levy" data-id="' + esc(t.tax) + '">Change</button></div>'; }).join('');
};
let was = null;   /* what the open form began with */
R.acts.levy = function (d) {
  const m = R.menu(), t = was = m.taxes.find(function (x) { return x.tax === d.id; }) || null, on = t ? t.categories : []; R.box('<h1>' + (t ? 'Change ' + esc(t.name) : 'A tax of its own') + '</h1><form data-form="levy"><label>Name, as it stands on the receipt<input name="name" required maxlength="40" value="' + esc(t ? t.name : '') + '" placeholder="Mixed drink tax"></label><label>Percent<input name="rate" required inputmode="decimal" autocomplete="off" value="' + (t ? +(t.ppm / 10000).toFixed(4) : '') + '" placeholder="10"></label><h2>On which parts of the menu</h2><div class="opts">' + Array.from(new Set(m.categories.concat(on))).map(function (c) { return '<label class="tick"><input type="checkbox" name="cat" value="' + esc(c) + '"' + (on.indexOf(c) >= 0 ? ' checked' : '') + '>' + esc(c || 'Other') + '</label>'; }).join('') + '</div><p class="soft">It is for the whole part. Beer that is taxed otherwise than mixed drinks needs a part of its own. What is on a check already keeps the rate it was rung with.</p><p class="alert" id="levySay" role="alert"></p><div class="row"><button type="button" data-do="shut">Cancel</button>' + (t ? '<button type="button" class="bad" data-do="unlevy">Take away</button>' : '') + '<button class="go grow">Save</button></div></form>');
};
R.forms.levy = function (f) {
  const say = document.getElementById('levySay'), old = was, name = f.elements.name.value.trim(), text = f.rate.value.trim().replace(/\s*%$/, ''), ppm = /^\d{1,2}(\.\d{1,4})?$/.test(text) ? Math.round(Number(text) * 10000) : 0, meanwhile = R.meanwhile('taxes', 'tax', old), set = { name: name, ppm: ppm, categories: Array.from(f.querySelectorAll('[name=cat]:checked'), function (x) { return x.value; }) }; if (!name) return; if (!A.isPpm(ppm)) { say.textContent = 'The rate is a percentage up to 50, like 10 or 4.5.'; return; } if (meanwhile) { say.textContent = meanwhile; return; } if (!set.categories.length) { say.textContent = 'Say what it is on.'; return; }
  if (/^sales tax$/i.test(name) || R.menu().taxes.some(function (t) { return A.same(t.name) === A.same(name) && (!old || t.tax !== old.tax); })) { say.textContent = 'There is a tax of that name already.'; return; } if (old) Object.keys(set).forEach(function (k) { if (A.alike(set[k], old[k])) delete set[k]; }); if (!Object.keys(set).length) { R.shut(); return; } R.allowed('settings', old ? 'Change a tax' : 'Add a tax', function (p) { R.put('menu.tax', { tax: old ? old.tax : R.id('x'), set: set }, p); });
};
R.acts.unlevy = function () { const t = was; R.allowed('settings', 'Take away ' + t.name, function (p) { R.put('menu.tax', { tax: t.tax, set: { gone: true } }, p); }); };
/* @tax @report — adds what some taxes came to onto a list by name and rate: Map → {name, ppm, on, cents} */
R.levyAdd = function (m, l) { l.forEach(function (v) { const k = v.name + ' ' + v.ppm, x = m.get(k) || { name: v.name, ppm: v.ppm, on: 0, cents: 0 }; x.on += v.on; x.cents += v.cents; m.set(k, x); }); };
/* @tax @report @render — a tax in words, with what it was charged on */
R.levyWords = function (v) { return esc(v.name) + ' <span class="soft">' + rate(v.ppm) + ' of ' + R.money(v.on) + '</span>'; };

/* ---------- old enough ---------- */
/* @identity @order @screen — before the first drink of a check: look at the ID. What stood on it is not kept, only who looked. go: what goes on afterwards */
R.oldEnough = function (c, age, go) {
  const born = A.born(new Date(), age); if (!age || (c.aged && c.aged.age >= age)) return true;
  R.box('<h1>Look at the ID</h1><p>Whoever drinks must be ' + age + '. Born on or before</p><p style="font-size:30px;font-weight:700;margin:6px 0 14px">' + born.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) + '</p><p class="soft">It is asked once for each check. When somebody else orders one later, look again.</p><div class="row"><button data-do="shut">Cancel</button><button class="go grow" data-do="idseen">I looked. They are old enough</button></div>');
  R.acts.idseen = function () { R.shut(); if (R.mine('check.age', { id: c.id, age: age })) go(); }; return false;
};
})();
