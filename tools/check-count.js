/* @proof @audit — loaded into each test by run-tests.js: counts what the test says it checked, and whether it came to its own end */
/* A test says each check on a line of its own: "✓ …", "✗ …", "… : true". It ends with process.exit(). A test that just falls silent (something it waited for never came) ends by itself without that, and
   that is how a run that stopped half way is told from one that finished. Anything that says something went wrong counts against it, on either output: a cross anywhere, "… : false", "2 FAILED". The answer
   goes to the file named in CHECKS_OUT. */
'use strict';
const fs = require('fs'), file = process.env.CHECKS_OUT; delete process.env.CHECKS_OUT;   // what a test starts itself is not counted
const YES = /^\s*(?:✓|ok\b|PASS\b)|(?:^|[\s:=])(?:true|NONE)\s*$/, NO = /✗|^\s*(?:not ok\b|FAIL\b|BAD\b)|[:=]\s*false\s*$|\b[1-9]\d* (?:FAILED|failed)\b|^\s*FAILED\b/;
let yes = 0, no = 0, ended = false; const exit = process.exit.bind(process), rest = [];
/* @proof — listens to one output: every finished line is read, and goes out as it was */
function hear(out, i) { const write = out.write.bind(out); rest[i] = ''; out.write = function (s, ...a) { read(i, String(s)); return write(s, ...a); }; }
/* @proof — reads the finished lines of what the test printed */
function read(i, s) { const l = (rest[i] + s).split('\n'); rest[i] = l.pop(); l.forEach((x) => { x = x.replace(/\x1b\[[0-9;]*m/g, ''); if (/^\s*ALL PASS/.test(x)) return; if (NO.test(x)) no++; else if (!i && YES.test(x)) yes++; }); }
hear(process.stdout, 0); hear(process.stderr, 1);
process.exit = function (c) { ended = true; return exit(c); };
process.on('exit', () => { read(0, '\n'); read(1, '\n'); if (file) fs.writeFileSync(file, JSON.stringify({ yes, no, ended })); });
