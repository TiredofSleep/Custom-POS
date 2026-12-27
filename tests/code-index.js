/* @proof @docs — THE MAP IS TRUE: every function and file in this repo's own source carries a label from the closed keyword list, and docs/CODE-FILES.md and docs/CODE-INDEX.md are what those labels say today, and CODEMAP.md, the short table, points at the right piece. Pure Node.
   Every rule is also shown failing on a planted mistake, so a check that stopped looking would be seen. If this fails after a change:
   label what you added, run npm run ready, and commit what it wrote.
   node tests/code-index.js */
'use strict';
const fs = require('fs'), path = require('path');
const C = require('../tools/code-index.js');
const ROOT = path.resolve(__dirname, '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
let ok = true;
/* @proof — one check, said */
function assert(name, cond, got) { console.log((cond ? '\u2713 ' : '\u2717 ') + name); if (!cond) { ok = false; [].concat(got || []).slice(0, 25).forEach((g) => console.log('    ' + g)); } }

const map = C.survey(), files = Object.keys(map), bad = C.problems(map), stale = C.staleness(map);
const own = files.filter((f) => !map[f].imported && !map[f].proof).reduce((a, f) => a.concat(map[f].functions), []);
assert('it really read the code: ' + files.length + ' files, ' + own.length + ' functions of our own', files.length > 200 && own.length > 700 && files.filter((f) => /^src\/pos\//.test(f)).reduce((n, f) => n + map[f].functions.length, 0) > 200);
assert('every function and every file is labelled, with keywords from the list', bad.length === 0, bad);
assert('the lists match the code, and every link and name() in the map exists, in the piece it is said to be in', stale.length === 0, stale);
const code = read('CODEMAP.md'), list = read('docs/CODE-FILES.md');
const pay = C.doorsIn(map['payments/pay-server.js'].text);
assert('a server\'s addresses are the ones it answers, not the processor\'s it calls', pay.indexOf('/charge') >= 0 && !pay.some((d) => /api\/v/.test(d)), pay);
assert('every proof says what it is about, not only that it is one', list.indexOf('| **other** |') < 0);
assert('every proof run-tests.js runs is in the map', fs.readdirSync(__dirname).filter((f) => /\.js$/.test(f)).every((f) => list.indexOf('](../tests/' + f + ')') > 0));

// ---------- the same rules on planted mistakes ----------
const HEAD = '/* @hub — a planted file */\n', FN = 'function planted() { return 1; }\n', LAB = '/* @money — what it is for */\n';
const one = (text, f) => C.problems(C.survey({ [f || 'tools/planted.js']: text }));
assert('control: a labelled file and function pass', one(HEAD + LAB + FN).length === 0, one(HEAD + LAB + FN));
[['a function with no label', HEAD + '\n' + FN, /planted has no label/],
  ['a comment without a keyword is not a label', HEAD + '/* what it is for */\n' + FN, /planted has no label/],
  ['a label with a line between it and its function', HEAD + LAB + 'const spacer = 0;\n' + FN, /planted has no label/],
  ['an invented keyword', HEAD + '/* @monies — what it is for */\n' + FN, /@monies/],
  ['an async function', HEAD + '\nasync ' + FN, /planted has no label/],
  ['a top-level arrow function', HEAD + '\nconst arrow = (a) => a;\n', /arrow has no label/],
  ['a file that does not say what it is', FN, /does not start with a label/]
].forEach((c) => assert('refused: ' + c[0], one(c[1]).some((p) => c[2].test(p)), one(c[1])));
assert('refused: a file no part of the map covers', one(HEAD, 'elsewhere/planted.js').some((p) => /no area of the map/.test(p)));
const CODE = { 'CODEMAP.md': code, 'docs/CODE-FILES.md': list, 'docs/CODE-INDEX.md': read('docs/CODE-INDEX.md') };
const staleWith = (change) => C.staleness(map, (p) => Object.assign({}, CODE, change)[p]);
assert('refused: a list somebody edited by hand', staleWith({ 'docs/CODE-FILES.md': list + 'x' }).some((s) => /CODE-FILES.md is behind/.test(s)));
assert('refused: an index left behind', staleWith({ 'docs/CODE-INDEX.md': CODE['docs/CODE-INDEX.md'].replace('renderCheckout', 'renderTill') }).some((s) => /CODE-INDEX.md is behind/.test(s)));
assert('refused: a link that leads nowhere', staleWith({ 'CODEMAP.md': code + '[gone](tools/gone.js)\n' }).some((s) => /tools\/gone\.js/.test(s)));
assert('refused: a function name that no longer exists', staleWith({ 'CODEMAP.md': code + '`goneAway()`\n' }).some((s) => /goneAway/.test(s)));
assert('refused: a name looked for in another piece than its own', staleWith({ 'CODEMAP.md': code.replace(/\[09-money\.js\]\(src\/pos\/09-money\.js\)/, '[10-refunds.js](src/pos/10-refunds.js)') }).some((s) => /recordTotal\(\) in src\/pos\/10-refunds/.test(s)));
console.log(ok ? '\nALL PASS' : '\nFAILED'); process.exit(ok ? 0 : 1);
