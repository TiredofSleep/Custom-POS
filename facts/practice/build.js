#!/usr/bin/env node
'use strict';
/* @demo @hub — BUILDS THE PRACTICE RESTAURANT (restaurant-demo.html): the real hub server, whole and unchanged, as one file a web page can run, and the restaurant's own pages with one script put before
   theirs. So what somebody tries on the site is the program a restaurant gets, never a copy of it that goes its own way. `npm run ready` runs it; tests/restaurant-demo.js holds that nothing here is old.
     node facts/practice/build.js              says what it would write
     node facts/practice/build.js --out        writes packs/restaurant/practice/server.js, try.html, try-order.html and try-bill.html */
const fs = require('fs'), path = require('path');
const FACTS = path.resolve(__dirname, '..'), ROOT = path.resolve(FACTS, '..'), PACK = 'packs/restaurant/';
/* what Node gives, from facts/practice/node.js */
const NODE = { crypto: 'crypto', http: 'http', path: 'path', fs: 'fs' };
/* what a hub on a real computer has and this one must not: another card company, a disk, texts that really go out. It finds an empty box in their place, so using one is an error */
const NOT = ['hub/sqlite-store.js', '../texts/texts.js', '../tools/check-shop.js', '../tools/copy-shop.js', '../hub.js', 'modules/merchants.js', 'modules/lots.js', 'modules/board.js', 'cards/cardpointe.js', 'past.js'];
const START = 'practice/hub.js';
/* @demo — reads a file as git stores it */
const read = function (f) { return fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'); };
/* @demo @hub — every module from the first one on, each with where its requires land. A require that is none of these stops the build */
function collect() {
  const mods = new Map(), todo = [START];
  while (todo.length) {
    const k = todo.shift(); if (mods.has(k)) continue; const src = read(path.join(FACTS, k)).replace(/^#!.*\n/, '\n'), table = {};
    src.replace(/\brequire\s*\(\s*(['"])([^'"\n]+)\1\s*\)/g, function (all, q, spec) {
      if (NODE[spec]) { table[spec] = '=' + NODE[spec]; return all; } if (spec[0] !== '.') { throw new Error(k + ' needs ' + spec + ', which a web page does not have'); }
      let to = path.posix.normalize(path.posix.join(path.posix.dirname(k), spec)); if (!/\.js$/.test(to)) to += '.js'; const not = NOT.indexOf(to) >= 0; table[spec] = not ? '-' + to : to; if (!not) todo.push(to); return all; });
    mods.set(k, { src: src, table: table });
  }
  return mods;
}
/* @demo @hub — the server as one file: window.PracticeServer */
function server() {
  const mods = collect(), parts = Array.from(mods.keys()).sort().map(function (k) { const m = mods.get(k); return 'def(' + JSON.stringify(k) + ', ' + JSON.stringify(m.table) + ', function (module, exports, require, process, Buffer, setImmediate, __dirname) {\n' + m.src + '\n});'; });
  return '/* the practice restaurant\'s server: the real hub in a web page, built by facts/practice/build.js. Do not edit, rebuild (npm run ready) */\n(function (G) {\n\'use strict\';\nconst mods = {}, had = {}; let node = null;\n' +
    'function def(k, table, fn) { mods[k] = { table: table, fn: fn }; }\n' +
    'function load(k) { if (had[k]) return had[k].exports; const m = mods[k]; if (!m) throw new Error(k + \' is not part of the practice restaurant\'); const mod = had[k] = { exports: {} }, need = function (s) { const t = m.table[s]; if (!t) throw new Error(k + \': no \' + s); return t[0] === \'=\' ? node[t.slice(1)] : t[0] === \'-\' ? {} : load(t); }, n = node || {}; m.fn(mod, mod.exports, need, n.process, n.Buffer, n.later, \'/\'); return mod.exports; }\n' +
    parts.join('\n') + '\nnode = load(\'practice/node.js\');\nG.PracticeServer = load(' + JSON.stringify(START) + ');\n})(window);\n';
}
/* @demo @render — one of the restaurant's own pages for the practice restaurant: the same, with practice/screen.js before its first script */
function page(name, starts) {
  let s = read(path.join(ROOT, PACK + name)); const at = s.indexOf('<script src='); if (at < 0) throw new Error(name + ' has no scripts'); s = s.slice(0, at) + '<script src="practice/screen.js"></script>\n' + s.slice(at);
  if (starts) { if (s.split(starts).length !== 2) throw new Error(name + ' does not start with ' + starts); s = s.replace(starts, '<script>Practice.start();</script>'); } if (!/<meta name="robots"/.test(s)) s = s.replace('<title>', '<meta name="robots" content="noindex">\n<title>');
  return s.replace('<!doctype html>', '<!doctype html>\n<!-- built by facts/practice/build.js from ' + name + ' for restaurant-demo.html. Do not edit, rebuild (npm run ready) -->');
}
/* @demo — everything it makes: file → text */
function build() { const o = {}; o[PACK + 'practice/server.js'] = server(); o[PACK + 'try.html'] = page('index.html', '<script>R.start();</script>'); o[PACK + 'try-order.html'] = page('order.html'); o[PACK + 'try-bill.html'] = page('bill.html'); return o; }
module.exports = { build: build };
if (require.main === module) { const o = build(), w = process.argv.indexOf('--out') >= 0; Object.keys(o).forEach(function (f) { if (w) { fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true }); fs.writeFileSync(path.join(ROOT, f), o[f]); } console.log((w ? 'wrote ' : 'would write ') + f + ' (' + Buffer.byteLength(o[f]) + ' bytes)'); }); }
