/* @order @customer @money @tax @screen — SENT HOME, OR PICKED UP (packs/store/address.js): the part of the basket where a shopper picks which, types an address and sees what sending costs. The sums are the hub's
   (facts/modules/ship.js), worked out here too so that they stand there while somebody types; the hub works them out again and takes no order whose total is another one */
(function () {
'use strict';
/* @money @render — cents as dollars, and text that cannot become markup */
const money = function (c) { return '$' + (c / 100).toFixed(2); }, esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
const PARTS = ['to', 'street', 'more', 'city', 'state', 'zip'], LINK = { USPS: 'https://tools.usps.com/go/TrackConfirmAction?tLabels=', UPS: 'https://www.ups.com/track?tracknum=', FedEx: 'https://www.fedex.com/fedextrack/?trknbr=', DHL: 'https://www.dhl.com/us-en/home/tracking.html?tracking-id=' };
/* @tax — the place that counts for an address, or null as long as it is not whole or nobody sends there */
function place(s, state, zip) { const st = s.places.find(function (p) { return p.at === state; }), z = String(zip || '').trim(); if (!st || !/^\d{5}(-\d{4})?$/.test(z)) return null; const own = s.places.find(function (p) { return p.at === z.slice(0, 5); }); return { at: own ? own.at : st.at, taxPpm: (own || st).taxPpm, fee: st.fee }; }
/* @money — what sending costs. lines: [{cents (each), qty, more}] */
function price(s, lines) { let goods = 0, more = 0; lines.forEach(function (x) { goods += x.cents * x.qty; more += (x.more || 0) * x.qty; }); return (s.free !== null && goods >= s.free ? 0 : s.cents) + more; }
/* @tax @money — the tax, rounded once as the hub does */
const tax = function (taxed, ppm) { return Math.floor((taxed * ppm + 500000) / 1000000); };
/* @render — in how many days it goes out, in words */
const within = function (s) { return 'It goes out within ' + (s.within === 1 ? 'one working day' : s.within + ' working days') + '.'; };
/* @render — where it can go and how soon, in words */
const states = function (s) { return s.places.filter(function (p) { return p.name; }).slice().sort(function (a, b) { return a.name < b.name ? -1 : 1; }); }, about = function (s) { const l = states(s); return '<p class="soft">' + within(s) + (l.length < 20 ? ' We send to ' + esc(l.map(function (p) { return p.name; }).join(', ').replace(/, ([^,]*)$/, ' and $1')) + '.' : '') + '</p>'; };
/* @screen @render — the two ways, as buttons */
function ways(who, off) { return '<div class="kinds" role="group" aria-label="How do you get it?">' + [['', 'I pick it up'], ['send', 'Send it to me']].map(function (w) { return '<button type="button" data-way="' + w[0] + '" class="' + ((who.way || '') === w[0] ? 'on' : '') + '" aria-pressed="' + ((who.way || '') === w[0]) + '"' + (off ? ' disabled' : '') + '>' + w[1] + '</button>'; }).join('') + '</div>'; }
/* @screen @customer — the address. The state is picked from those the store sends to */
function form(s, who) {
  const f = function (name, words, auto, more) { return '<label>' + words + '<input name="' + name + '" autocomplete="' + auto + '" value="' + esc(who[name]) + '" ' + more + '></label>'; }, l = states(s);
  return f('street', 'Street and house number', 'address-line1', 'required maxlength="100"') + f('more', 'Apartment, floor (if there is one)', 'address-line2', 'maxlength="60"') + f('city', 'City', 'address-level2', 'required maxlength="60"') +
    '<label>State<select name="state" required autocomplete="address-level1"><option value="">Pick one</option>' + l.map(function (p) { return '<option value="' + esc(p.at) + '"' + (p.at === who.state ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select></label>' + f('zip', 'ZIP code', 'postal-code', 'required maxlength="10" inputmode="numeric" pattern="\\s*[0-9]{5}(-[0-9]{4})?\\s*" title="Five numbers"') + f('to', 'Name on the parcel, if it is for somebody else', 'off', 'maxlength="60"');
}
/* @screen @input — what is typed there now */
function read(f) { const o = {}; PARTS.forEach(function (k) { if (f.elements[k]) o[k] = f.elements[k].value.trim(); }); return o; }
/* @order @render — how to follow a parcel: with whom, its number, and a link to their page when it is one of the large ones */
function follow(how, track) { const n = String(track || ''), u = Object.prototype.hasOwnProperty.call(LINK, how) && n ? LINK[how] + encodeURIComponent(n.replace(/ /g, '')) : ''; return 'It is with ' + esc(how) + '.' + (n ? ' Tracking number: ' + (u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(n) + '</a>' : '<b>' + esc(n) + '</b>') + '.' : ''); }
window.ShopAddress = { PARTS: PARTS, place: place, price: price, tax: tax, ways: ways, about: about, form: form, read: read, follow: follow, within: within, money: money };
})();
