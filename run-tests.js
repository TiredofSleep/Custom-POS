#!/usr/bin/env node
/* @proof @audit — run every proof in tests/ one after another; the exit code says whether all passed */
/* Runs every tests/*.js in series, prints a summary, exits non-zero on any failure.
   Each test reads CHROMIUM_EXE (falling back to a default path). Usage: node run-tests.js [name.js …]
   --part 2/4 runs every fourth file, starting with the second: the four parts together are every test, each once.
   A test passes only when it ended by itself with nothing wrong, said what it checked, and checked at least as much as tests-count.json says (tools/check-count.js counts).
   --write puts what was counted into that file; a number that went down there is read by a person like any other change. --limit 300: the seconds one test may take. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

/* @proof — the word after an option, or the default */
function opt(name, or) { const i = process.argv.indexOf(name); return i < 0 ? or : String(process.argv[i + 1]); }
const dir = path.resolve(opt('--dir', path.join(__dirname, 'tests'))), countsFile = path.resolve(opt('--counts', path.join(__dirname, 'tests-count.json'))), limit = +opt('--limit', 300);
const all = fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort(), names = process.argv.slice(2).filter((a, i, l) => /\.js$/.test(a) && !/^--(dir|counts)$/.test(l[i - 1] || '')).map(a => path.basename(a));
const part = opt('--part', '1/1').split('/').map(Number);
if (!(Number.isInteger(part[0]) && Number.isInteger(part[1]) && part[0] >= 1 && part[0] <= part[1])) { console.error('--part is like 2/4'); process.exit(2); }
if (!(limit > 0)) { console.error('--limit is a number of seconds'); process.exit(2); }
const files = names.length ? names : all.filter((f, i) => i % part[1] === part[0] - 1), gone = files.filter(f => !all.includes(f));
if (gone.length) { console.error('no such test: ' + gone.join(', ')); process.exit(2); }
if (!files.length) { console.error('no tests to run: that is not a pass'); process.exit(1); }
if (process.argv.includes('--list')) { console.log(files.join('\n')); process.exit(0); }
const write = process.argv.includes('--write'), out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'custompos-count-')), 'n.json');
let known = {}; try { known = JSON.parse(fs.readFileSync(countsFile, 'utf8')); } catch (e) { if (!write) { console.error('cannot read ' + countsFile + ': ' + e.message); process.exit(2); } }

/* @proof — why this test is not a pass, or "" when it is */
function wrong(f) {
  fs.rmSync(out, { force: true }); const before = new Set(fs.readdirSync(__dirname));
  const res = spawnSync(process.execPath, ['-r', path.join(__dirname, 'tools', 'check-count.js'), path.join(dir, f)], { stdio: 'inherit', env: Object.assign({}, process.env, { CHECKS_OUT: out }), timeout: limit * 1000, killSignal: 'SIGKILL' });
  const left = fs.readdirSync(__dirname).filter(x => !before.has(x)); if (left.length) return 'left ' + left.join(', ') + ' in the project folder, where the next test would find it';
  if (res.error && res.error.code === 'ETIMEDOUT') return 'stopped: over the time limit of ' + limit + ' seconds';
  if (res.status !== 0) return 'failed (' + (res.signal || 'exit ' + res.status) + ')';
  let n = null; try { n = JSON.parse(fs.readFileSync(out, 'utf8')); } catch (e) { return 'did not say what it checked'; }
  if (n.no) return 'says that ' + n.no + ' of its checks failed, and ended as if it had passed';
  if (!n.yes) return 'checked nothing';
  if (!n.ended) return 'stopped half way: it fell silent after ' + n.yes + ' checks and never came to its end';
  if (write) { known[f] = n.yes; return ''; }
  if (!(known[f] > 0)) return 'is not in ' + path.basename(countsFile) + ' yet: run it once with --write';
  return n.yes < known[f] ? 'checked ' + n.yes + ' things; before it was ' + known[f] : '';
}
let pass = 0; const failed = [];
for (const f of files) { const why = wrong(f); if (!why) pass++; else { failed.push(f + ': ' + why); console.log('NOT PASSED  ' + f + ': ' + why); } }
fs.rmSync(path.dirname(out), { recursive: true, force: true });
if (write) { const o = {}; Object.keys(known).filter(f => all.includes(f)).sort().forEach(f => { o[f] = known[f]; }); fs.writeFileSync(countsFile, JSON.stringify(o, null, 1) + '\n'); }

console.log(`\n=================  ${pass}/${files.length} suites passed  =================`);
if (failed.length) { console.log('FAILED:\n  ' + failed.join('\n  ')); process.exit(1); }
process.exit(0);
