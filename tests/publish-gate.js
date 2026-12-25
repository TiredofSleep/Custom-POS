/* @proof @audit — THE WEBSITE CHANGES ONLY AFTER EVERY TEST PASSED on that very commit: read from the workflow files, with each way round it planted and caught */
/* It also proves that the parts the tests are dealt into are, together, every test once. Plain Node, no browser. */
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..'), DIR = path.join(ROOT, '.github/workflows');
let bad = 0; const say = (ok, w) => { console.log((ok ? '  ✓ ' : '  ✗ ') + w); if (!ok) bad++; };
/* @proof — a workflow's text without its comments, and the indented block under one key */
const bare = (t) => t.replace(/(^|\s)#.*$/gm, ''), block = (t, key, n) => { const m = new RegExp('^ {' + n + '}' + key + ':(.*(?:\\n(?: {' + (n + 1) + ',}.*)?)*)', 'm').exec(t); return m ? m[1] : ''; };
/* @proof — everything wrong with how the site is published, given the workflow files as {name: text} */
function wrong(files) {
  const out = [], w = {}; Object.keys(files).forEach((f) => { w[f] = bare(files[f]); });
  const makers = Object.keys(w).filter((f) => /deploy-pages|upload-pages-artifact|gh-pages|pages:\s*write/.test(w[f]));
  if (makers.join() !== 'ci.yml,pages.yml') out.push('publishing is done in ' + makers.join(', '));
  if (!/^\s*workflow_call:\s*$/.test(block(w['pages.yml'], 'on', 0))) out.push('pages.yml can start by itself');
  const callers = []; Object.keys(w).forEach((f) => { const jobs = block(w[f], 'jobs', 0); (jobs.match(/^ {2}[\w-]+:/gm) || []).forEach((j) => { const name = j.trim().slice(0, -1), b = block(jobs, name, 2); if (/uses:.*pages\.yml/.test(b)) callers.push([f, b]); }); });
  if (callers.length !== 1 || callers[0][0] !== 'ci.yml') out.push('pages.yml is called from ' + callers.length + ' places');
  callers.forEach(([, b]) => { if (!/^ {4}needs: browser-tests\s*$/m.test(b)) out.push('publishing does not wait for the tests'); if (/always\(\)|failure\(\)|cancelled\(\)|!\s*success/.test(b)) out.push('publishing goes on after a failed test'); if (!/refs\/heads\/main/.test(b)) out.push('another branch can publish'); });
  const tests = block(block(w['ci.yml'], 'jobs', 0), 'browser-tests', 2), parts = (/part: \[([^\]]*)\]/.exec(tests) || [])[1] || '';
  if (/continue-on-error|\|\| *true/.test(tests)) out.push('a failed test is let through');
  const of = (/run-tests\.js --part \$\{\{ matrix\.part \}\}\/(\d+)/.exec(tests) || [])[1]; if (!of || parts.split(',').map((x) => +x).join() !== Array.from({ length: +of }, (_, i) => i + 1).join()) out.push('some tests are never run');
  if (!/ls-remote origin refs\/heads\/main/.test(w['pages.yml']) || (w['pages.yml'].match(/if: steps\.newest\.outputs\.yes == 'true'/g) || []).length !== 3) out.push('an older version can replace a newer one');
  return out;
}
console.log('\n— nothing is published before the tests pass —');
const now = {}; fs.readdirSync(DIR).forEach((f) => { now[f] = fs.readFileSync(path.join(DIR, f), 'utf8').replace(/\r\n/g, '\n'); });
say(!wrong(now).length, 'the website waits for every test on the same commit' + (wrong(now).length ? ': ' + wrong(now).join('; ') : ''));
[['publishing does not wait', 'ci.yml', '    needs: browser-tests\n', ''], ['only a note says it waits', 'ci.yml', '    needs: browser-tests\n', '    # needs: browser-tests\n'], ['publishing goes on after a failure', 'ci.yml', "if: github.event_name", "if: always() && github.event_name"], ['a push publishes at once', 'pages.yml', '  workflow_call:\n', '  workflow_call:\n  push:\n'],
  ['one part is left out', 'ci.yml', '[ 1, 2, 3, 4 ]', '[ 1, 2, 3 ]'], ['a failed test is let through', 'ci.yml', '    timeout-minutes: 30\n', '    timeout-minutes: 30\n    continue-on-error: true\n'], ['an older version is published late', 'pages.yml', "        if: steps.newest.outputs.yes == 'true'\n        uses: actions/deploy", "        uses: actions/deploy"]]
  .forEach(([w, f, a, b]) => { const f2 = Object.assign({}, now, { [f]: now[f].replace(a, b) }); say(f2[f] !== now[f] && wrong(f2).length > 0, 'planted and caught: ' + w); });
say(wrong(Object.assign({}, now, { 'other.yml': 'on:\n  push:\njobs:\n  x:\n    steps:\n      - uses: actions/deploy-pages@v4\n' })).length > 0, 'planted and caught: a second workflow that publishes');
const list = (...a) => { const r = spawnSync(process.execPath, [path.join(ROOT, 'run-tests.js'), '--list', ...a], { encoding: 'utf8' }); return r.status ? 'exit ' + r.status : r.stdout.trim().split('\n'); };
const every = fs.readdirSync(__dirname).filter((f) => f.endsWith('.js')).sort(), dealt = [1, 2, 3, 4].map((n) => list('--part', n + '/4'));
say(JSON.stringify(list()) === JSON.stringify(every), 'run whole, it runs every test'); say(JSON.stringify([].concat(...dealt).sort()) === JSON.stringify(every), 'the four parts together are every test, each once (' + dealt.map((d) => d.length).join(' + ') + ')');
say(list('--part', '5/4') === 'exit 2' && list('--part', '900/900') === 'exit 1', 'a part that does not exist is a failure, not a pass');
console.log(bad ? '\n' + bad + ' PUBLISH-GATE CHECK(S) FAILED' : '\nALL PUBLISH-GATE CHECKS PASSED'); process.exit(bad ? 1 : 0);
