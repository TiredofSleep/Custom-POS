'use strict';
/* @facts @proof — THE BUNDLE: the facts engine runs in a browser-shaped context with no Node at all, a fact made inside it verifies in
   Node, and the build refuses anything it cannot serve. This repo's own file.   node facts/test/bundle.test.js */
const H = require('./harness');
const vm = require('vm'), nodeCrypto = require('crypto');
const B = require('../bundle');
const EV = require('../core/event');

/* @proof — run a bundle's text in a context with no require, no process, no module: what a browser page has, and no more */
function runInBrowserShape(code) {
  const ctx = { console: console, TextEncoder: TextEncoder, crypto: { getRandomValues: function (b) { return nodeCrypto.randomFillSync(b); } }, setTimeout: setTimeout, clearTimeout: clearTimeout };
  ctx.globalThis = ctx; ctx.window = ctx; vm.createContext(ctx); vm.runInContext(code, ctx);
  return ctx;
}

H.section('bundle · the facts engine for a browser (facts/bundle.js)');

H.test('the bundle loads with NO Node (no require, no process) and a fact made inside it verifies in Node', function () {
  const code = B.build();
  H.ok(code.indexOf('require("fs")') < 0 && code.indexOf("require('fs')") < 0, 'no Node module is named in it');
  const ctx = runInBrowserShape(code);
  H.eq(Object.keys(ctx.CustomPOSFacts).sort().join(','), Object.keys(B.EXPOSE).sort().join(','), 'it exposes exactly the engine');
  const S = ctx.CustomPOSFacts.station.makeStation({ id: 'bundled', now: function () { return 1789000000000; } });
  const e = S.record('clock.in', 'p', { empId: 'p', at: 1789000000000 });
  H.ok(EV.verify(JSON.parse(JSON.stringify(e))), 'Node verifies what the browser made');
  /* the negative control: the same fact with its payload changed after it was made does NOT verify (verify can say no) */
  const t = JSON.parse(JSON.stringify(e)); t.payload.empId = 'someone-else'; H.ok(!EV.verify(t), 'a changed fact is refused');
});

H.test('the build refuses a require it cannot serve: outside the list, a Node module, or not a plain string', function () {
  const refuse = function (extra, why) { let msg = ''; try { B.build({ extra: extra }); } catch (e) { msg = String(e.message); } H.ok(why.test(msg), 'refused: ' + (msg || '(it built)')); };
  refuse({ 'core/x.js': "module.exports = require('./nowhere');" }, /outside the bundle's list/);
  refuse({ 'core/x.js': "module.exports = require('fs');" }, /a Node module the browser does not have/);
  refuse({ 'core/x.js': "var n = 'fs'; module.exports = require(n);" }, /not require\('a plain string'\)/);
  refuse({ 'core/x.js': 'var r = require; module.exports = r("./hlc");' }, /not require\('a plain string'\)/);
  /* pre-push review: a require hidden by an escape, reached through arguments, or built by eval / Function stops the build too */
  const BS = String.fromCharCode(92);
  refuse({ 'core/x.js': 'module.exports = ' + BS + 'u0072equire("fs");' }, /an escaped name, arguments, eval or Function/);
  refuse({ 'core/x.js': 'module.exports = arguments[2]("fs");' }, /an escaped name, arguments, eval or Function/);
  refuse({ 'core/x.js': 'module.exports = eval("1");' }, /an escaped name, arguments, eval or Function/);
  refuse({ 'core/x.js': 'module.exports = new Function("return 1")();' }, /an escaped name, arguments, eval or Function/);
  /* and the last gate: every module must actually load inside the built bundle */
  refuse({ 'core/x.js': 'throw new Error("this module cannot load");' }, /a module does not load inside the bundle/);
  /* the negative control: an extra module that requires only what the bundle has DOES build, and runs */
  const code = B.build({ extra: { 'core/x.js': "module.exports = { hlcLoaded: typeof require('./hlc') === 'object' };" } });
  H.ok(code.indexOf('"core/x.js"') >= 0, 'a module that requires only the list builds');
});

/* the budget, stated as what is checked: the plan's ~150 KB was a guess before the engine's comments were counted; the bundle keeps them
   (they are the engine's documentation). The engine alone was ~187 KB raw, ~57 KB gzipped; with Stage 2's three modules (the contract,
   the staff, the time clock) it is ~216 KB raw, ~65 KB gzipped. Rollout step 4 (11/1) brought the origin shop's own staff files (its
   rules, its fold and the business's list of abilities, comments kept) in place of the rebuilt staff module: ~242 KB raw, ~74 KB gzipped;
   step 5 its one door for a fact and the folds a screen reads (station/record.js, station/views.js): ~252 KB raw, ~77 KB gzipped.
   11/2 evening: the shop's PIN round 2 and its outranked warning in its shared staff file (+6.7 KB raw), and this repo's module
   contract `tell` with its checks (+4.6 KB): ~267 KB raw, ~82 KB gzipped — the bound raised to 280 / 86.
   12/23: the shop's shared files again (its labor-by-store rules in the time clock's aggregate, the longer list of facts its hub PIN-checks,
   a running fold's state): ~287 KB raw, ~89 KB gzipped, and ~295 / 91 with the auction lots module — the bound raised to 300 / 93.
   12/24: the office's merchants module: ~308 KB raw, ~95 KB gzipped — the bound raised to 315 / 98.
   12/25: safety reports and appointments (the board module): ~321 KB raw, ~99 KB gzipped — the bound raised to 335 / 102.
   12/30: tips on the slip and the gratuity of large parties among the settings: ~333 KB raw, ~102.2 KB gzipped — the bound raised to 345 / 105.
   The plan raises this as shared files arrive, measured compressed (V2-MODULAR-IMPORT.md Part 3b, decision 5; the shop's own tablets
   load 912 KB compressed every day). The bound below catches growth, not the comments. */
H.test('the bundle stays within its size budget: under 345 KB raw and 105 KB gzipped (the engine and its modules, comments kept)', function () {
  const code = B.build(), n = Buffer.byteLength(code), gz = require('zlib').gzipSync(code).length;
  H.ok(n < 345 * 1024, 'the bundle is ' + n + ' bytes raw'); H.ok(gz < 105 * 1024, 'and ' + gz + ' bytes gzipped');
});

H.done();
