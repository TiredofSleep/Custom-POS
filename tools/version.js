#!/usr/bin/env node
/* @build @audit — the register's version number goes up whenever pos.html changes, so two files that differ never say the same number */
/* usage:  node tools/version.js            raises the last part of the number when the program changed since it was last set, and writes it down in version.json.
                                    It first joins the pieces in src/ (tools/parts.js), and refuses when they do not make a whole program. The number never goes back
           node tools/version.js --check    exit code 1 when the program changed and the number did not (tests/safe-versions.js) */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), P = require('./parts.js'), POS = path.join(P.ROOT, 'pos.html'), BOOK = path.join(P.ROOT, 'version.json'), LINE = /const CUSTOMPOS_VERSION = "([^"]+)"/;
/* @build @error — says why, and stops */
const stop = (why) => { console.error(why); process.exit(1); };
/* @build — is this number higher than that one */
const above = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const check = process.argv.includes('--check'); let book = {};
if (fs.existsSync(BOOK)) try { book = JSON.parse(fs.readFileSync(BOOK, 'utf8')); } catch (e) { stop('version.json cannot be read (a merge?). Take the side with the higher number, and run this again'); }
if (!check) try { P.build(); } catch (e) { stop(e.message); }
const text = fs.readFileSync(POS, 'utf8'), now = LINE.exec(text)[1], sum = crypto.createHash('sha256').update(text.replace(LINE, '').replace(/\r\n/g, '\n')).digest('hex').slice(0, 16);
const same = book.program === sum && book.version === now;
if (check) { console.log(same ? 'version ' + now + ' is this program' : 'pos.html changed and its version did not: run node tools/version.js'); process.exit(same ? 0 : 1); }
if (same) { console.log('version ' + now + ' stands'); process.exit(0); }
/* a number raised by hand stands; otherwise a program that changed gets the next one after the highest that was used */
const high = book.version || now, p = high.split('.').map(Number), next = book.version && above(now, high) ? now : book.program === sum ? high : [p[0], p[1], (p[2] || 0) + 1].join('.');
const piece = P.pieces(P.ROOT, 'pos.html').find((x) => LINE.test(x.text));
P.write(path.join(P.ROOT, P.PROGRAMS['pos.html'], piece.file), piece.text.replace(LINE, 'const CUSTOMPOS_VERSION = "' + next + '"')); P.build(); P.write(BOOK, JSON.stringify({ version: next, program: sum }) + '\n'); console.log('version ' + next);
