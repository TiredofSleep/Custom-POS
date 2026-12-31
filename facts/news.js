'use strict';
/* @hub @order @customer — WHAT A STORE'S E-MAILS SAY, AND WHEN (facts/news.js). The hub writes them from what it knows, whichever screen said it, and mails/mails.js sends each once:
     got     we have your order
     ready   it lies ready to be picked up
     sent    it is on its way, with the number; once more when that number is put right
     no      it cannot be filled, and why
     new     to the store itself: an order came in
   Anybody can type anybody's address into the website. So a letter holds nothing that a customer typed: not the name, not the note, not the town. A stranger who gets one learns no more than what was ordered, and nobody can
   use the store to send words of their own. What is a day old is not news any more. */
const DAY = 86400000, HOLDS = { off: 600000, late: 3600000 };
/* @money — cents as people write them; and text that cannot become markup */
const usd = function (n) { return '$' + (n / 100).toFixed(2); }, esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };

/* @hub @order — which letter an order is due: {kind, key, hold?}, or null. s: its state as its customer may see it (facts/online.js news). hold: how long it must have been so before anybody is told: a "no" because nobody answered comes from the clock,
   and that can be wrong for a moment; what was taken off is often put on again */
function due(o) {
  const s = o.s, ship = !!s.ship; if (s.state === 'sent') return s.bare ? null : { kind: 'sent', key: 'sent:' + o.id + ':' + s.nth };
  if (s.state === 'no') return { kind: 'no', key: 'no:' + o.id, hold: o.off ? 'off' : o.late ? 'late' : '' };
  return s.state === 'ready' && !ship ? { kind: 'ready', key: 'ready:' + o.id } : s.state === 'waiting' || s.state === 'taken' || s.state === 'ready' ? { kind: 'got', key: 'got:' + o.id } : null;
}
/* @render @order @customer — the letter itself: {subject, text, html}. n: what the store says of itself; link: the order's own page, or ''; more: {fixed: its number was put right, off: somebody had said yes to it, and it was taken off again} */
function letter(kind, s, n, link, more) {
  const fixed = more && more.fixed, off = more && more.off, ship = !!s.ship, less = s.less ? 'Something in it could not be had after all. Please ask us.' : '', days = n.within === 1 ? 'the next working day' : n.within + ' working days', card = s.card ? ' with ' + s.card : '';
  const pay = kind === 'no' ? (!s.card && !s.carded ? '' : off ? 'If your card paid for it, the money goes back to it. That can take some days.' : 'Your card was not charged. If your bank shows the amount, it goes away by itself.') : s.paid ? (s.state === 'waiting' ? 'Your card is good for ' + usd(s.paid) + '. It is charged when we have ' + (ship ? 'packed your order.' : 'put your order aside.') : s.held ? 'Your card is good for ' + usd(s.paid) + '. It is not charged yet.' : 'Paid ' + usd(s.paid) + card + '.') : s.card || s.carded ? 'About your card: please ask us.' : ship ? '' : 'You pay when you pick it up.';
  const T = { got: ['We have your order', ship ? 'We pack it, and write again when it is on its way. It goes out within ' + days + '.' : 'We put it aside for you, and write again when it is ready to pick up.' + (n.days > 1 ? ' When we are closed, that is after we open again.' : '')],
    ready: ['Your order is ready to pick up', 'Give your name' + (s.no ? ' or the number ' + s.no : '') + ' in the store.'], sent: [fixed ? 'The new number of your parcel' : 'Your order is on its way', 'It is with ' + s.how + '.' + (s.track ? ' Tracking number: ' + s.track : '')], no: off ? ['Your order was taken off', 'We do not keep it for you any more. Is that not right? Please call us.'] : ['Sorry, we cannot fill your order', String(s.why || '')] }[kind];
  const store = [n.name].concat(String(n.top).split('\n')).map(function (x) { return x.trim(); }).filter(Boolean), foot = 'You get this because somebody ordered at ' + n.name + ' with this e-mail address. Was it not you? Answer this e-mail and tell us.', say = [T[1], less, kind === 'ready' ? n.words : '', pay].filter(Boolean), rows = s.lines.map(function (x) { return [x.name === 'Shipping' && ship ? x.name : x.qty + ' ' + x.name, usd(x.cents)]; }).concat([['Total, with tax', usd(s.total)]]);
  return { subject: T[0] + ' · ' + n.name, text: T[0] + '\n\n' + say.join('\n\n') + '\n\n' + rows.map(function (r) { return r[0] + '  ' + r[1]; }).join('\n') + (link ? '\n\nSee your order: ' + link : '') + '\n\n' + store.join('\n') + '\n\n' + foot + '\n', html: page(T[0], say, rows, link && ['See your order', link], store, foot) };
}
/* @render — a letter as a page: no picture and nothing from elsewhere, so it tells nobody that it was opened */
function page(head, say, rows, go, store, foot) {
  const td = 'padding:7px 0;border-top:1px solid #e3e3e8;'; return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' + esc(head) + '</title></head><body style="margin:0;padding:24px 12px;background:#f4f4f6;color:#1d1d24;font:16px/1.5 -apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border-radius:12px"><tr><td style="padding:26px 24px">' +
    '<p style="margin:0 0 14px;color:#5c5c68">' + esc(store[0]) + '</p><h1 style="margin:0 0 12px;font-size:24px;line-height:1.25">' + esc(head) + '</h1>' + say.map(function (p) { return '<p style="margin:0 0 12px">' + esc(p) + '</p>'; }).join('') + (go ? '<p style="margin:20px 0"><a href="' + esc(go[1]) + '" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#5b3a8c;color:#ffffff;text-decoration:none;font-weight:600">' + esc(go[0]) + '</a></p>' : '') +
    (rows.length ? '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0">' + rows.map(function (r, k) { const b = k === rows.length - 1 ? 'font-weight:700;' : ''; return '<tr><td style="' + td + b + '">' + esc(r[0]) + '</td><td align="right" style="' + td + b + 'padding-left:14px;white-space:nowrap">' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>' : '') +
    '<p style="margin:18px 0 0">' + store.map(esc).join('<br>') + '</p></td></tr></table><p style="max-width:480px;margin:14px auto 0;color:#5c5c68;font-size:13px">' + esc(foot) + '</p></td></tr></table></body></html>';
}
/* @clock @order — whether it is still worth saying days later: that it lies there, or was taken off. A parcel that left last week is no news */
const lasts = function (d) { return d.kind === 'ready' || d.hold === 'off'; };
/* @hub @order @customer — looks for news and hands each letter over, once. opts: {door (facts/online.js), mails (mails/mails.js), url: the store's public address, wait: a test's shorter waits, copy: the shop was just put back from a copy, so its record of letters is an old one} */
function newsDesk(opts) {
  const mails = opts.mails, url = String(opts.url || '').replace(/\/+$/, ''), since = new Map(), hold = function (d) { return d.hold ? (opts.wait == null ? HOLDS[d.hold] : opts.wait * 20) : 0; }; let soon = null, anew = !!opts.copy;
  /* @clock @order — whether what must hold for a while has held: by a clock that nobody can put forward or back */
  function ripe(d) { if (!d.hold) return true; const t = performance.now(); if (!since.has(d.key)) since.set(d.key, t); return t - since.get(d.key) >= hold(d); }
  /* @hub @order — one look: every order that is due a letter gets it. With no record of what was sent before, what is there now is not said again */
  function look() {
    soon = null; try {
      const n = opts.door.news('', mails.has); const blank = anew || mails.fresh(); anew = false; if (!n) { if (blank) mails.begin([]); return; } const now = Date.now(), l = [], held = new Set(); let again = 0;
      n.orders.forEach(function (o) { if (n.each && o.s.state === 'waiting' && o.came > now - DAY && !mails.has('new:' + o.id)) l.push([{ kind: 'new', key: 'new:' + o.id }, o, n.to, o.came]); if (o.soon) { again = 1500; return; } const d = o.mail && n.on ? due(o) : null; if (!d || mails.has(d.key) || (d.kind === 'got' && mails.told(o.id))) return; if (d.hold) held.add(d.key); if (!blank && !ripe(d)) { if (opts.wait != null) again = again || opts.wait * 20; return; } if (o.said > now - DAY || (lasts(d) && mails.knows(o.id))) l.push([d, o, o.mail, d.hold === 'off' ? now : o.said]); });
      since.forEach(function (t, k) { if (!held.has(k)) since.delete(k); }); const as = function (x) { return { key: x[0].key, order: x[1].id, kind: x[0].kind, to: x[2], low: !x[1].s.paid }; }; if (blank) { mails.begin(l.map(as)); return; } const from = mails.from();
      l.forEach(function (x) { if (x[3] < from) mails.lost(as(x)); else mails.send(as(x)); }); if (again && !soon) { soon = setTimeout(look, opts.wait == null ? again : opts.wait * 5); if (soon.unref) soon.unref(); }
    } catch (e) { console.error('[e-mails] ' + (e && e.stack || e)); }
  }
  /* @hub @order — the words of one letter, when its turn has come: as things are now. Null: it is not true any more, and nobody gets it */
  function words(m) {
    const n = opts.door.news(m.order), o = n && n.orders[0]; if (!o) return null; if (m.kind === 'new') return n.each && o.s.state === 'waiting' ? Object.assign({ name: n.name }, fresh(o, n)) : null; if (!n.on || !o.mail) return null; if (o.soon) return 'wait'; const d = due(o); if (!d || d.key !== m.key || (!lasts(d) && o.said < Date.now() - 2 * DAY)) return null;
    return Object.assign({ name: n.name, reply: n.to }, letter(d.kind, o.s, n, url ? url + '/shop#order=' + encodeURIComponent(o.id) : '', { fixed: d.kind === 'sent' && mails.told(o.id, 'sent'), off: o.off }));
  }
  /* @render @order — the store's note to itself. Who ordered it stands on the screen, not in an e-mail */
  function fresh(o, n) { const s = o.s, head = 'New order: ' + usd(s.total) + (s.ship ? ', to send' : ', to pick up'), rows = s.lines.map(function (x) { return [x.qty + ' ' + x.name, usd(x.cents)]; }).concat([['Total, with tax', usd(s.total)]]), say = [s.paid ? 'The card is good for it, and is charged when you say that it is ' + (s.ship ? 'packed.' : 'ready.') : 'It is not paid yet.', 'Open Online orders on your screen. Who it is for stands there.'], foot = 'You can switch these notes off: Office, Website.'; return { subject: head, text: head + '\n\n' + say.join('\n\n') + '\n\n' + rows.map(function (r) { return r[0] + '  ' + r[1]; }).join('\n') + '\n\n' + foot + '\n', html: page(head, say, rows, null, [n.name], foot) }; }
  /* @hub — looks in a moment: several things said at once are one look */
  function tick() { if (!soon) { soon = setTimeout(look, opts.wait == null ? 300 : opts.wait); if (soon.unref) soon.unref(); } }
  const timer = setInterval(tick, 20000); if (timer.unref) timer.unref(); look(); mails.truth(words);
  return { tick: tick, look: look, close: function () { clearInterval(timer); clearTimeout(soon); mails.close(); },
    /* @hub @settings — an e-mail to the store's own address, so that somebody sees that it works; at most ten in a day */
    test: function () { const n = opts.door.news('-') || {}; if (!n.to) return Promise.resolve({ status: 'failed', why: 'Save the store\'s own e-mail address first' }); const head = 'Your e-mails work', say = ['This is a test from ' + n.name + '. Customers\' answers come to this address.'], at = Date.now(), k = 'test:' + new Date(at).toISOString().slice(0, 10) + ':'; let i = 1; while (mails.has(k + i)) i++; if (i > 10) return Promise.resolve({ status: 'failed', why: 'That were ten tests today' }); return mails.now({ key: k + i, kind: 'test', to: n.to, name: n.name, subject: head + ' · ' + n.name, text: head + '\n\n' + say[0] + '\n', html: page(head, say, [], null, [n.name], '') }); } };
}
module.exports = { newsDesk: newsDesk, letter: letter, due: due };
