/* @proof @audit — loaded into each test by run-tests.js: counts what the test says it checked, and whether it came to its own end */
/* A test says each check on a line of its own: "✓ …", "✗ …", "… : true". It ends with process.exit(). A test that just falls silent (something it waited for never came) ends by itself without that, and
   that is how a run that stopped half way is told from one that finished. The answer goes to the file named in CHECKS_OUT. */
'use strict';
const fs = require('fs'), out = process.env.CHECKS_OUT; delete process.env.CHECKS_OUT;   // what a test starts itself is not counted
const YES = /^\s*(?:✓|ok\b|PASS\b)|(?:^|[\s:=])(?:true|NONE)\s*$/, NO = /^\s*(?:✗|not ok\b|FAIL\b(?!ED)|BAD\b)/;
let yes = 0, no = 0, rest = '', ended = false; const write = process.stdout.write.bind(process.stdout), exit = process.exit.bind(process);
/* @proof — reads the finished lines of what the test printed */
function read(s) { rest += s; const l = rest.split('\n'); rest = l.pop(); l.forEach((x) => { x = x.replace(/\x1b\[[0-9;]*m/g, ''); if (/^\s*ALL PASS/.test(x)) return; if (NO.test(x)) no++; else if (YES.test(x)) yes++; }); }
process.stdout.write = function (s, ...a) { read(String(s)); return write(s, ...a); };
process.exit = function (c) { ended = true; return exit(c); };
process.on('exit', () => { read('\n'); if (out) fs.writeFileSync(out, JSON.stringify({ yes, no, ended })); });
