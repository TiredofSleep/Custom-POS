#!/usr/bin/env node
/* @build @docs — the register and the builder in small pieces: src/pos/ joined in order is pos.html, src/builder/ is builder.html. Nothing is
   translated or packed: a piece is the text of the page, cut between functions, so nobody has to open half a megabyte to change one screen.
     node tools/parts.js           writes both programs from their pieces (npm run ready does this and everything after it)
     node tools/parts.js --take    the other way: a change made in pos.html or builder.html goes into its piece
     node tools/parts.js --pieces  the pieces are right, whatever the program says: writes both programs from them. What it writes over is kept
                                   beside it (pos.html.before)
     node tools/parts.js --check   exit code 1 when a program is not its pieces
   A change on both sides is refused, never guessed at: src/joined.json says what each program was, and of which pieces, when the two last matched. Pieces that do not
   make a whole program (one gone, half a function, the marks of a merge, one name made twice) are refused, with the piece and the line. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..'), PROGRAMS = { 'pos.html': 'src/pos', 'builder.html': 'src/builder' }, NAME = /^\d\d[a-z]?-[a-z0-9-]+\.(js|html)$/;
/* @build @storage — a file's text with one kind of line end, whatever the computer */
const text = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
/* @build @storage — writes a file whole or not at all */
const write = (f, t) => { fs.writeFileSync(f + '.tmp', t); fs.renameSync(f + '.tmp', f); };
/* @build @identity — a short name for a text: two texts that differ have two names */
const sum = (t) => crypto.createHash('sha256').update(t).digest('hex').slice(0, 16);

/* @build — a program's pieces in order, [{file, text}]; anything else in the folder is refused, so a stray copy is never built in */
function pieces(root, out) {
  const dir = path.join(root, PROGRAMS[out]), l = fs.readdirSync(dir).filter((f) => !/\.tmp$/.test(f)).sort(), odd = l.filter((f) => !NAME.test(f)), seen = new Set();
  l.forEach((f) => { const n = f.split('-')[0]; if (seen.has(n)) odd.push(f); seen.add(n); });
  if (odd.length) throw new Error(PROGRAMS[out] + '/' + odd[0] + ' is not a piece: a name is two digits of its own, a dash and small letters (12-card-charges.js, or 12a-gift-cards.js to go right after it)');
  return l.map((f) => ({ file: f, text: text(path.join(dir, f)) }));
}
/* @build — the program its pieces make */
const join = (root, out) => pieces(root, out).map((p) => p.text).join('');
/* @build @storage — what each program was, and of which pieces, when it last matched them */
function book(root) {
  const f = path.join(root, 'src', 'joined.json'); if (!fs.existsSync(f)) return {};
  try { return JSON.parse(text(f)); } catch (e) { throw new Error('src/joined.json cannot be read (a merge?). Take either side of it, or delete it, and run this again'); }
}
/* @build @storage — writes that down for the programs named, when it is not what stands there already */
function note(root, outs) {
  const b = book(root), was = JSON.stringify(b); outs.forEach((out) => { b[out] = { is: sum(text(path.join(root, out))), pieces: pieces(root, out).map((p) => p.file) }; });
  if (JSON.stringify(b) !== was) write(path.join(root, 'src', 'joined.json'), JSON.stringify(b, null, 1) + '\n');
}
/* @build @validate — do these pieces make a whole program? Says the first thing wrong, with its piece and line, or nothing */
function whole(root, out, sure) {
  const l = pieces(root, out), dir = PROGRAMS[out] + '/', last = l[l.length - 1], had = (book(root)[out] || {}).pieces || [], gone = sure ? [] : had.filter((f) => !l.some((p) => p.file === f));
  if (gone.length) throw new Error(dir + gone[0] + ' is gone. If that is meant (removed, or under a new name): node tools/parts.js --pieces');
  if (!last || !/-end\.html$/.test(last.file)) throw new Error(dir + (last ? last.file : '') + ' comes after the end of the program: the last piece is the one called end.html');
  l.forEach((p) => { if (/^(<{7}|>{7})( |$)/m.test(p.text)) throw new Error(dir + p.file + ' still has the marks of a merge (<<<<<<<)'); if (p !== last && !p.text.endsWith('\n')) throw new Error(dir + p.file + ' does not end with a line end: is it whole?'); });
  const js = l.filter((p) => /\.js$/.test(p.file)); try { new vm.Script(js.map((p) => p.text).join(''), { filename: 'joined' }); } catch (e) { let n = +(/^joined:(\d+)/.exec(e.stack) || [0, 1])[1], at = js[0]; for (at of js) { const k = p => p.text.split('\n').length - 1; if (n <= k(at)) break; n -= k(at); } throw new Error(dir + at.file + ' line ' + n + ': ' + e.message + '. The program would not start, so nothing was written'); }
}

/* @build @validate — which side changed since they last matched: '' (the same), 'pieces', 'program' or 'both' */
function changed(root, out) {
  const made = join(root, out), now = text(path.join(root, out)), was = (book(root)[out] || {}).is; if (made === now) return '';
  return sum(now) === was ? 'pieces' : sum(made) === was ? 'program' : 'both';
}
/* @build @error — in words, why a program with changes on both sides is left alone */
const BOTH = (out) => out + ' and ' + PROGRAMS[out] + '/ were both changed. Nothing was written. See what you changed in ' + out + ' (git diff ' + out + '), and put it into its piece. When the pieces have everything: node tools/parts.js --pieces';

/* @build — writes the programs from their pieces; a program changed by hand is never written over, unless the caller says the pieces are
   right, and then what stood there is kept beside it. Answers what it wrote */
function build(root, sure) {
  root = root || ROOT; const outs = Object.keys(PROGRAMS), how = outs.map((out) => [out, changed(root, out)]);
  if (!sure) how.forEach(([out, side]) => { if (side === 'program') throw new Error(out + ' was changed by hand. To keep that change: node tools/parts.js --take'); if (side === 'both') throw new Error(BOTH(out)); });
  outs.forEach((out) => whole(root, out, sure));
  const wrote = how.filter((x) => x[1]).map(([out, side]) => { const f = path.join(root, out), keep = side !== 'pieces'; if (keep) fs.copyFileSync(f, f + '.before'); write(f, join(root, out)); return out + (keep ? ' (what stood there is in ' + out + '.before)' : ''); });
  note(root, outs); return wrote;
}
/* @build @parse — cuts a program changed by hand at the first line of each piece and writes the pieces that changed. The other program is
   left as it is. Either all of it is written or nothing. Answers which */
function take(root) {
  root = root || ROOT; const todo = [], outs = Object.keys(PROGRAMS).filter((out) => { const side = changed(root, out); if (side === 'both') throw new Error(BOTH(out)); return side === 'program'; });
  outs.forEach((out) => {
    const now = text(path.join(root, out)), l = pieces(root, out), lost = (p) => new Error('cannot find where ' + p.file + ' starts in ' + out + ': its first line must stand there once, as it was, and in its place. Nothing was written');
    const cuts = l.map((p, i) => { if (!i) return 0; const line = '\n' + p.text.split('\n')[0] + '\n', last = i === l.length - 1, at = (last ? now.lastIndexOf(line) : now.indexOf(line)) + 1; if (!at || (!last && now.indexOf(line, at) >= 0)) throw lost(p); return at; });
    cuts.forEach((at, i) => { if (i && at <= cuts[i - 1]) throw lost(l[i]); });
    l.forEach((p, i) => { const t = now.slice(cuts[i], cuts[i + 1]); if (t !== p.text) todo.push([PROGRAMS[out] + '/' + p.file, t]); });
  });
  todo.forEach(([f, t]) => write(path.join(root, f), t)); if (outs.length) note(root, outs); return todo.map((x) => x[0]);
}

module.exports = { ROOT, PROGRAMS, pieces, join, changed, build, take, write };
if (require.main === module) {
  try {
    if (process.argv.includes('--check')) { const bad = Object.keys(PROGRAMS).filter((out) => changed(ROOT, out)); console.log(bad.length ? bad.join(' and ') + ' and the pieces in src/ differ: run node tools/parts.js' : 'both programs are their pieces'); process.exit(bad.length ? 1 : 0); }
    const w = process.argv.includes('--take') ? take() : build(ROOT, process.argv.includes('--pieces')); console.log(w.length ? 'wrote ' + w.join(', ') : 'nothing to do');
  } catch (e) { console.error(e.message); process.exit(1); }
}
