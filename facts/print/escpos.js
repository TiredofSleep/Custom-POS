'use strict';
/* @print @station — THE LANGUAGE OF RECEIPT PRINTERS (facts/print/escpos.js): a page (facts/modules/paper.js) as the bytes nearly every kitchen and receipt printer knows, ESC/POS. Words never turn into
   commands: a guest types a name and a note, and those come out as letters or not at all */
const ESC = 27, GS = 29, LIKE = { '\u2018': "'", '\u2019': "'", '\u201c': '"', '\u201d': '"', '\u2013': '-', '\u2014': '-', '\u2212': '-', '\u2026': '...', '\u00a0': ' ', '\u20ac': 'EUR' };
/* @print @validate — letters a printer knows (code page 1252, the part it shares with Latin 1). What it does not know loses its accent, or is a question mark; what is no letter is left out */
function clean(t) { return Array.from(String(t == null ? '' : t).normalize('NFC')).map(function (c) { if (LIKE[c]) return LIKE[c]; const n = c.codePointAt(0); if (n < 32 || (n >= 127 && n < 160)) return ' '; if (n < 256) return c; const b = c.normalize('NFKD').replace(/[\u0300-\u036f]/g, ''); return /^[\x20-\x7e]+$/.test(b) ? b : '?'; }).join(''); }
/* @print @render — words in lines no wider than this, broken between words where that can be */
function wrap(t, wide) { const out = []; let l = ''; clean(t).replace(/\s+$/, '').split(' ').forEach(function (w) { while (w.length > wide) { if (l) { out.push(l); l = ''; } out.push(w.slice(0, wide)); w = w.slice(wide); } if (!l) l = w; else if (l.length + 1 + w.length <= wide) l += ' ' + w; else { out.push(l); l = w; } }); out.push(l); return out; }
/* @print @validate — whether a printer lacks letters of these words: then an allergy may be a row of question marks */
function lacks(t) { return (clean(t).match(/\?/g) || []).length > (String(t).match(/\?/g) || []).length; }
/* @print @render — a page as bytes. o: {wide: letters on a line, again: it may have come out before} */
function bytes(page, o) {
  const wide = (o && o.wide) || 42, half = Math.floor(wide / 2), b = [], raw = function () { for (let i = 0; i < arguments.length; i++) b.push(arguments[i]); }, say = function (t) { for (const c of t) b.push(c.charCodeAt(0) & 255); b.push(10); }, big = function (n) { raw(GS, 33, n); }, bold = function (n) { raw(ESC, 69, n); }, mid = function (n) { raw(ESC, 97, n); };
  raw(ESC, 64, ESC, 116, 16); if (o && o.again) { mid(1); bold(1); wrap('PRINTED AGAIN: THIS MAY BE HERE ALREADY', wide).forEach(say); bold(0); mid(0); }
  page.forEach(function (r) {
    const k = r[0], t = r[1]; if (k === 'h') { mid(1); bold(1); big(17); wrap(t, half).forEach(say); big(0); bold(0); mid(0); }
    else if (k === 'mid') { mid(1); if (r[2]) bold(1); wrap(t, wide).forEach(say); bold(0); mid(0); } else if (k === 'hr') say('-'.repeat(wide));
    else if (k === 'r') { const n = clean(r[2]), a = wrap(t, Math.max(4, wide - n.length - 1)), end = a.length - 1; if (r[3]) { bold(1); big(1); } a.forEach(function (w, i) { say(i === end ? w + ' '.repeat(Math.max(1, wide - w.length - n.length)) + n : w); }); if (r[3]) { big(0); bold(0); } }
    else if (k === 'dish') { bold(1); big(17); wrap(t, half).forEach(say); big(0); bold(0); } else if (k === 'in') { if (r[2]) bold(1); big(1); wrap(t, wide - 3).forEach(function (w) { say('   ' + w); }); big(0); bold(0); }
    else if (k === 'box') { raw(GS, 66, 1); bold(1); big(17); wrap(t, half).forEach(function (w) { say(w + ' '.repeat(half - w.length)); }); big(0); bold(0); raw(GS, 66, 0); } else wrap(t, wide).forEach(say); if ((k === 'box' || k === 'dish' || k === 'in') && lacks(t)) { bold(1); wrap('LETTERS ARE MISSING: LOOK AT THE SCREEN', wide).forEach(say); bold(0); }
  });
  raw(10, 10, 10, GS, 86, 66, 0); return Buffer.from(b);
}
/* @print @drawer @money — the pulse that opens a cash drawer hanging on a receipt printer */
function kick() { return Buffer.from([ESC, 112, 0, 25, 250]); }
module.exports = { bytes: bytes, kick: kick, clean: clean, wrap: wrap };
