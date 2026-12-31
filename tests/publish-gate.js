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
console.log('\n— the site is really put together, the way the workflow does it, on a copy —');
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'site-')), copy = path.join(tmp, 'repo'), steps = (now['pages.yml'].split('- name: Assemble the site')[1].match(/run: \|\n((?: {10}.*\n|\n)+)/) || [])[1].replace(/^ {10}/gm, '');
spawnSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }).stdout.split('\0').filter((f) => f && !/^(tests|docs)\//.test(f) && fs.existsSync(path.join(ROOT, f))).forEach((f) => { fs.mkdirSync(path.dirname(path.join(copy, f)), { recursive: true }); fs.copyFileSync(path.join(ROOT, f), path.join(copy, f)); });
/* @proof — run the workflow's own lines from nothing; stops at the first that fails, as the workflow does */
const assemble = (sh) => { fs.rmSync(path.join(copy, '_site'), { recursive: true, force: true }); const r = spawnSync('bash', ['-e', '-c', sh], { cwd: copy, encoding: 'utf8' }); return r.status ? 'exit ' + r.status + ': ' + r.stderr.trim().split('\n').pop() : ''; };
const how = assemble(steps); say(steps.split('\n').length > 30 && !how, 'every line of it works' + (how ? ': ' + how : ''));
/* @proof — the pages of the sitemap, and every picture, script and page they name, that are not on the site */
const gone = () => { const at = path.join(copy, '_site'), out = []; const map = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8'); (map.match(/<loc>[^<]*/g) || []).map((x) => x.replace(/<loc>https:\/\/custompos\.org\//, '') || 'index.html').forEach((pg) => { const f = path.join(at, pg); if (!fs.existsSync(f)) return out.push(pg); if (!/\.html$/.test(pg)) return;
  (fs.readFileSync(f, 'utf8').match(/<(?:a|img|script|link|iframe)\b[^>]*?\s(?:href|src)="[^"]+"/g) || []).map((x) => /(?:href|src)="([^"]+)"$/.exec(x)[1].split(/[?#]/)[0]).filter((x) => x && !/^[a-z]+:|^\/\/|[$'{}+]/i.test(x)).forEach((x) => { if (!fs.existsSync(path.join(at, x.replace(/^\//, '')))) out.push(pg + ' → ' + x); }); }); return out; };
const lost = how ? ['not put together'] : gone(); say(!lost.length, 'every page of the sitemap is on it, with all it names' + (lost.length ? ': ' + lost.slice(0, 8).join(', ') : ''));
say(/^exit/.test(assemble(steps.replace(/^mkdir -p .*press.*$/m, ''))), 'planted and caught: a folder that is not made first'); if (!how) { assemble(steps); fs.rmSync(path.join(copy, '_site/press/15-auction.png'), { force: true }); fs.rmSync(path.join(copy, '_site/contact.html')); } const l2 = gone(); say(!how && l2.includes('contact.html') && l2.some((x) => /15-auction/.test(x)), 'planted and caught: a page and a picture that were forgotten');
fs.rmSync(tmp, { recursive: true, force: true });
console.log(bad ? '\n' + bad + ' PUBLISH-GATE CHECK(S) FAILED' : '\nALL PUBLISH-GATE CHECKS PASSED'); process.exit(bad ? 1 : 0);
