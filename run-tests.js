#!/usr/bin/env node
/* @proof @audit — run every proof in tests/ one after another; the exit code says whether all passed */
/* Runs every tests/*.js in series, prints a summary, exits non-zero on any failure.
   Each test reads CHROMIUM_EXE (falling back to a default path). Usage: node run-tests.js
   --part 2/4 runs every fourth file, starting with the second: the four parts together are every test, each once. */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const dir = path.join(__dirname, 'tests');
const all = fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort();
const at = process.argv.indexOf('--part'), part = at < 0 ? [1, 1] : String(process.argv[at + 1]).split('/').map(Number);
if (!(Number.isInteger(part[0]) && Number.isInteger(part[1]) && part[0] >= 1 && part[0] <= part[1])) { console.error('--part is like 2/4'); process.exit(2); }
const files = all.filter((f, i) => i % part[1] === part[0] - 1);
if (!files.length) { console.error('no tests to run: that is not a pass'); process.exit(1); }
if (process.argv.includes('--list')) { console.log(files.join('\n')); process.exit(0); }
let pass = 0; const failed = [];

for (const f of files) {
  const res = spawnSync('node', [path.join(dir, f)], { stdio: 'inherit', env: process.env });
  if (res.status === 0) { pass++; }
  else { failed.push(f); }
}

console.log(`\n=================  ${pass}/${files.length} suites passed  =================`);
if (failed.length) { console.log('FAILED:\n  ' + failed.join('\n  ')); process.exit(1); }
process.exit(0);
