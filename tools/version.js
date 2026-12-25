#!/usr/bin/env node
/* @build @audit — the register's version number goes up whenever pos.html changes, so two files that differ never say the same number */
/* usage:  node tools/version.js            raises the last part of the number when the program changed since it was last set, and writes it down in version.json
           node tools/version.js --check    exit code 1 when the program changed and the number did not (tests/safe-versions.js) */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), POS = path.join(__dirname, '..', 'pos.html'), BOOK = path.join(__dirname, '..', 'version.json'), LINE = /const CUSTOMPOS_VERSION = "([^"]+)"/;
const text = fs.readFileSync(POS, 'utf8'), now = LINE.exec(text)[1], sum = crypto.createHash('sha256').update(text.replace(LINE, '').replace(/\r\n/g, '\n')).digest('hex').slice(0, 16);
let book = {}; try { book = JSON.parse(fs.readFileSync(BOOK, 'utf8')); } catch (e) {}
const same = book.program === sum && book.version === now;
if (process.argv.includes('--check')) { console.log(same ? 'version ' + now + ' is this program' : 'pos.html changed and its version did not: run node tools/version.js'); process.exit(same ? 0 : 1); }
if (same) console.log('version ' + now + ' stands'); else { const p = now.split('.').map(Number), next = book.version === now ? [p[0], p[1], (p[2] || 0) + 1].join('.') : now; fs.writeFileSync(POS, text.replace(LINE, 'const CUSTOMPOS_VERSION = "' + next + '"')); fs.writeFileSync(BOOK, JSON.stringify({ version: next, program: sum }) + '\n'); console.log('version ' + next); }
