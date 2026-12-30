/* @proof @backup @storage — A RESTORE THAT GOES WRONG TWICE: one file operation of put cannot be done, and then the power goes at any later one, also while it is being taken back. After the next start the shop's
   data must be all there: running, or whole in the folder "before" (tests/restaurant-server.js) */
'use strict';
const fs = require('fs'), path = require('path'), D = require('../../tools/restaurant-data.js'), real = {}; ['renameSync', 'rmdirSync', 'rmSync', 'writeFileSync', 'writeSync', 'mkdirSync', 'unlinkSync', 'openSync'].forEach((o) => { real[o] = fs[o]; });
/* @proof @storage — every pair of the two, on small folders in dir. pictures: with a folder on both sides. {cases, bad: what was lost, and when} */
function cuts(dir, pictures) {
  const LIVE = ['attention.json', 'facts.db', 'facts.db-journal', 'texts.json'].concat(pictures ? ['blobs/a.jpg', 'blobs/b.jpg'] : []), COPY = ['attention.json', 'copy-made.json', 'facts.db'].concat(pictures ? ['blobs/a.jpg'] : []), bad = []; let cases = 0;
  for (let k = 0; k < 60; k++) for (let m = -1; m < 60; m++) {
    const data = path.join(dir, (pictures ? 'p' : 'f') + k + '_' + m), inn = path.join(data, 'incoming-1'), fill = (to, names, what) => names.forEach((n) => { fs.mkdirSync(path.dirname(path.join(to, n)), { recursive: true }); fs.writeFileSync(path.join(to, n), what); }); fill(data, LIVE, 'LIVE'); fill(inn, COPY, 'COPY'); let n = 0, later = 0, failed = false, cut = false;
    Object.keys(real).forEach((o) => { fs[o] = (...a) => { if (!failed) { if (n++ === k) { failed = true; throw new Error('EIO'); } } else if (cut || (m >= 0 && later++ === m)) { cut = true; throw new Error('the power went'); } return real[o](...a); }; });
    try { D.put(inn, 'before-1', data); } catch (e) { /* that is what it is for */ } finally { Object.assign(fs, real); } if (!failed) { fs.rmSync(data, { recursive: true }); return { cases, bad }; } if (m >= 0 && !cut) { fs.rmSync(data, { recursive: true }); break; }
    cases++; let err = ''; for (let i = 0; i < 2; i++) try { D.mend(data); err = ''; } catch (e) { err = e.message; } const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : 'none'), whole = (at) => LIVE.every((f) => read(path.join(at, f)) === 'LIVE'), db = read(path.join(data, 'facts.db'));
    if (err || !(db === 'LIVE' ? whole(data) : db === 'COPY' && whole(path.join(data, 'before-1')) && COPY.every((f) => read(path.join(data, f)) === 'COPY') && !fs.existsSync(path.join(data, 'facts.db-journal')))) bad.push([k, m, db, err]); fs.rmSync(data, { recursive: true });
  }
  return { cases, bad };
}
module.exports = { cuts };
