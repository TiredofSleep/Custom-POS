'use strict';
/* @facts @catalog @inventory — A STORE'S GOODS, read off the menu (facts/modules/menu.js): the sizes of a thing together, the one behind a barcode and words that find it. No facts of its own */
/* @catalog — items of one thing (a shirt in three sizes) together, in the order of the menu: [{key, title, items}] */
function products(items) { const by = new Map(); items.forEach(function (x) { const k = x.of || x.item; let p = by.get(k); if (!p) by.set(k, p = { key: k, title: x.title || x.name, items: [] }); p.items.push(x); }); return Array.from(by.values()); }
/* @catalog @render — what a check and a report call it: the thing and which one, never longer than a check takes (80), and always with which one it is */
function nameOf(title, kind) { const t = String(title).trim(), k = String(kind || '').trim(); return !k ? t.slice(0, 80) : t.slice(0, 78 - k.length).trim() + ', ' + k; }
/* @catalog @parse — a code without what scanners do to it: spaces, small letters, and zeros in front of a number (a scanner may leave the first one out, or add one) */
function plain(t) { const s = String(t == null ? '' : t).trim().toUpperCase(); return /^\d{6,14}$/.test(s) ? s.replace(/^0+/, '') || s : s; }
/* @catalog @search — the one item with this barcode, or null: also when two have it, because then a person has to say which */
function byCode(items, t) { const c = plain(t); if (!c) return null; const l = items.filter(function (x) { return x.code && plain(x.code) === c; }); return l.length === 1 ? l[0] : null; }
/* @catalog @search — the items in which every word is found: name, part of the store, barcode, a few words about it */
function search(items, t) { const w = String(t).toLowerCase().split(/\s+/).filter(Boolean); return items.filter(function (x) { const s = [x.name, x.category, x.code, x.about].join(' ').toLowerCase(); return w.every(function (k) { return s.indexOf(k) >= 0; }); }); }
/* @catalog @search — what somebody means who scans or types this: the item with that barcode, all of them when several have it, and else what the words find. A number as long as a barcode is one: part of another is not it */
function find(items, t) { const c = plain(t), l = c ? items.filter(function (x) { return x.code && plain(x.code) === c; }) : []; return l.length || !c || /^\s*\d{6,}\s*$/.test(t) ? l : search(items, t); }
module.exports = { find: find, products: products, nameOf: nameOf, plain: plain, byCode: byCode, search: search };
