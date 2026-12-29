/* @print @render — a square code a phone's camera reads (a QR code), drawn here so that no picture service hears of it (packs/restaurant/qr.js): up to 106 bytes, and it still reads with some of it
   scratched off. R.qr(text) gives the drawing, R.qrCells(text) its cells */
(function (root) {
'use strict';
const V = [null, [26, 10, 1, 0], [44, 16, 1, 18], [70, 26, 1, 22], [100, 18, 2, 26], [134, 24, 2, 30], [172, 16, 4, 34]];   /* by size: all bytes, repair bytes in a part, parts, where the small square is */
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x << 1 ^ (x & 128 ? 0x11d : 0); }
/* @parse — two bytes multiplied, as this code counts */
const mul = function (a, b) { return a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0; };
/* @parse — the bytes that repair a part: what is left of it after dividing */
function repair(data, n) { let g = [1]; for (let i = 0; i < n; i++) { const h = g.concat(0); g.forEach(function (c, k) { h[k + 1] ^= mul(c, EXP[i]); }); g = h; } const r = data.concat(new Array(n).fill(0)); for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) for (let k = 0; k <= n; k++) r[i + k] ^= mul(g[k], f); } return r.slice(data.length); }
/* @parse — the text as bytes in the order they are drawn, and the size it needs */
function pack(text) {
  const b = Array.from(new TextEncoder().encode(text)), v = V.findIndex(function (x) { return x && x[0] - x[1] * x[2] - 2 >= b.length; }); if (v < 0) throw new Error('too long for a code'); const all = V[v][0], ec = V[v][1], parts = V[v][2], room = all - ec * parts;
  let bits = '0100' + b.length.toString(2).padStart(8, '0') + b.map(function (x) { return x.toString(2).padStart(8, '0'); }).join('') + '0000'; bits = bits.slice(0, room * 8); bits += '0'.repeat((8 - bits.length % 8) % 8); const d = bits.match(/.{8}/g).map(function (x) { return parseInt(x, 2); }); for (let i = 0; d.length < room; i++) d.push(i % 2 ? 0x11 : 0xec);
  const n = room / parts, l = Array.from({ length: parts }, function (_, i) { return d.slice(i * n, i * n + n); }), r = l.map(function (x) { return repair(x, ec); }), out = []; for (let i = 0; i < n; i++) l.forEach(function (x) { out.push(x[i]); }); for (let i = 0; i < ec; i++) r.forEach(function (x) { out.push(x[i]); }); return { v: v, bytes: out };
}
const MASK = [function (r, c) { return (r + c) % 2; }, function (r) { return r % 2; }, function (r, c) { return c % 3; }, function (r, c) { return (r + c) % 3; }, function (r, c) { return (Math.floor(r / 2) + Math.floor(c / 3)) % 2; }, function (r, c) { return r * c % 2 + r * c % 3; }, function (r, c) { return (r * c % 2 + r * c % 3) % 2; }, function (r, c) { return ((r + c) % 2 + r * c % 3) % 2; }];
/* @render — how hard a drawing is to read: long runs, blocks, corners that are none, too dark or too light */
function hard(m) {
  const n = m.length; let p = 0, dark = 0; for (let r = 0; r < n; r++) for (const turn of [false, true]) { let s = ''; for (let c = 0; c < n; c++) s += turn ? m[c][r] : m[r][c]; (s.match(/0{5,}|1{5,}/g) || []).forEach(function (x) { p += x.length - 2; }); for (let c = 0; c + 11 <= n; c++) { const w = s.substr(c, 11); if (w === '10111010000' || w === '00001011101') p += 40; } }
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { dark += m[r][c]; if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) p += 3; } return p + 10 * Math.floor(Math.abs(dark / n / n * 100 - 50) / 5);
}
/* @render — the cells, 1 for dark: the easiest of the eight ways to draw it */
function cells(text) {
  const k = pack(text), n = 17 + 4 * k.v, base = Array.from({ length: n }, function () { return new Array(n).fill(null); }), put = function (r, c, v) { if (r >= 0 && c >= 0 && r < n && c < n) base[r][c] = v; };
  [[3, 3], [3, n - 4], [n - 4, 3]].forEach(function (p) { for (let r = -4; r <= 4; r++) for (let c = -4; c <= 4; c++) { const d = Math.max(Math.abs(r), Math.abs(c)); put(p[0] + r, p[1] + c, d === 2 || d === 4 ? 0 : 1); } }); for (let i = 8; i < n - 8; i++) base[6][i] = base[i][6] = 1 - i % 2;
  const a = V[k.v][3]; if (a) for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) base[a + r][a + c] = Math.max(Math.abs(r), Math.abs(c)) === 1 ? 0 : 1;
  const form = function (m, bits) { const bit = function (i) { return bits >> i & 1; }; for (let i = 0; i < 15; i++) { const a = i < 6 ? [i, 8] : i < 8 ? [i + 1, 8] : i === 8 ? [8, 7] : [8, 14 - i], b = i < 8 ? [8, n - 1 - i] : [n - 15 + i, 8]; m[a[0]][a[1]] = bit(i); m[b[0]][b[1]] = bit(i); } m[n - 8][8] = 1; }; form(base, 0);
  const path = []; for (let c = n - 1, up = true; c > 0; c -= 2, up = !up) { if (c === 6) c--; for (let i = 0; i < n; i++) { const r = up ? n - 1 - i : i; [c, c - 1].forEach(function (x) { if (base[r][x] === null) path.push([r, x]); }); } }
  let best = null, least = Infinity; MASK.forEach(function (f, w) { const m = base.map(function (r) { return r.slice(); }); path.forEach(function (p, i) { const b = i >> 3 < k.bytes.length ? k.bytes[i >> 3] >> 7 - i % 8 & 1 : 0; m[p[0]][p[1]] = b ^ (f(p[0], p[1]) ? 0 : 1); }); let e = w; for (let i = 0; i < 10; i++) e = e << 1 ^ (e >> 9) * 0x537; form(m, (w << 10 | e) ^ 0x5412); const h = hard(m); if (h < least) { least = h; best = m; } }); return best;
}
/* @render — the drawing, with the white edge a camera needs */
function draw(text) { const m = cells(text), n = m.length + 8; return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" role="img" aria-label="Code to scan"><rect width="100%" height="100%" fill="#fff"/><path d="' + m.map(function (r, y) { return r.map(function (v, x) { return v ? 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z' : ''; }).join(''); }).join('') + '"/></svg>'; }
if (typeof module !== 'undefined') module.exports = { cells: cells, draw: draw }; else { root.R.qr = draw; root.R.qrCells = cells; }
})(typeof window === 'undefined' ? null : window);
