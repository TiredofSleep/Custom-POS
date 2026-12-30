/* @proof @screen — ONE NAME, ONE BUTTON (packs/restaurant/): every file puts its actions and forms into the same two lists, so a second file that takes a name breaks the first one's button without a
   word. This reads the files and says which names are taken twice, and which buttons name an action nobody wrote.   node tests/restaurant-names.js */
'use strict';
const fs = require('fs'), path = require('path'), DIR = path.join(__dirname, '../packs/restaurant');
let bad = 0; const say = function (what, ok, got) { console.log((ok ? '✓ ' : '✗ ') + what + (ok ? '' : ' — got ' + JSON.stringify(got))); if (!ok) bad++; };
/* @proof @screen — {twice, missing} over the text of files: [name, text] */
function read(files) {
  const by = new Map(), used = new Set(), forms = new Set();
  files.forEach(function (f) { const own = new Set(); f[1].replace(/\bR\.(acts|forms)\.([a-zA-Z]+) = /g, function (x, kind, name) { own.add(kind + '.' + name); return x; }); own.forEach(function (n) { by.set(n, (by.get(n) || []).concat(f[0])); }); f[1].replace(/data-do="([a-zA-Z]+)"/g, function (x, n) { used.add('acts.' + n); return x; }); f[1].replace(/data-form="([a-zA-Z]+)"/g, function (x, n) { forms.add('forms.' + n); return x; }); });
  return { twice: Array.from(by).filter(function (x) { return x[1].length > 1; }).map(function (x) { return x[0] + ' in ' + x[1].join(' and '); }), missing: Array.from(used).concat(Array.from(forms)).filter(function (n) { return !by.has(n); }) };
}
const files = fs.readdirSync(DIR).filter(function (f) { return f.endsWith('.js') && f !== 'engine.js' && ['order.js', 'bill.js', 'cardform.js'].indexOf(f) < 0; }).map(function (f) { return [f, fs.readFileSync(path.join(DIR, f), 'utf8')]; }), r = read(files);
say(files.length + ' files: no name is taken twice', files.length > 8 && !r.twice.length, r.twice); say('every button and form has somebody who hears it', !r.missing.length, r.missing);
const guest = fs.readFileSync(path.join(DIR, 'order.js'), 'utf8'), heard = guest.slice(guest.indexOf('const acts = {')), deaf = Array.from(new Set(Array.from(guest.matchAll(/data-do="([a-z]+)"/g), function (m) { return m[1]; }))).filter(function (n) { return !new RegExp('\\b' + n + ': ').test(heard); }); say('the guest\'s own page too', guest.indexOf('const acts = {') > 0 && !deaf.length, deaf);
const c = read([['a.js', 'R.acts.seat = f; x = \'<button data-do="seat">\''], ['b.js', 'R.acts.seat = g; \'<button data-do="nobody">\'']]); say('control: a name taken twice is seen, and a button nobody hears', c.twice.join() === 'acts.seat in a.js and b.js' && c.missing.join() === 'acts.nobody', c);
console.log(bad ? '\n' + bad + ' FAILED' : '\nALL NAMES CHECKS PASSED'); process.exit(bad ? 1 : 0);
