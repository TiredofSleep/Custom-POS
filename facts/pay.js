'use strict';
/* @hub @card @money — THE DOOR FOR A GUEST WHO PAYS (facts/pay.js): a link to one check, or a card with an order. The card number is typed into the card company's own field, on the guest's own phone, and
   never comes to this hub: what comes is a token, which this hub hands to the card company and writes down nowhere. The hub believes nothing it is told but the token and the tip.

     offer()                    what a page needs to take a card: null when this shop takes none online
     card(j)                    a card as a page sent it, checked: {token, expiry, postal} or {refused}
     begin(ask, card, from)     one card, on its way through the card desk (facts/cards/desk.js); null, or why not
     pay(j, from)               pays a check by its link. Sent twice under one try it is one
     state(j)                   the check behind a link as its guest may see it, and what became of a try, also when the link was taken back meanwhile. The link is the secret: nobody can guess another's */
const C = require('./modules/checks'), K = require('./modules/cards'), P = require('./modules/paper');
const TRIES = 40, SPAN = 600000, BAD = 6, EACH_BAD = 5, ALL_BAD = 15, MOST_BAD = 40, WIDE_BAD = 10, OUT = 5, EACH_OUT = 3, HOME = 4, KEEP = 30 * 86400000, HOUR = 3600000;
/* Somebody who tries out stolen cards needs many. So: so many tries from one address in ten minutes (TRIES); so many cards the card company declined on one link in an hour (BAD). With an order anybody can
   come, so there it is stricter: so many declined from one address in an hour (EACH_BAD), and so many on their way at one moment, in all (OUT) and from one address (EACH_OUT). So many
   from everywhere in ten minutes (ALL_BAD): for half an hour one card at a time, and one declined card for each address; so an honest guest can still pay. So many in an hour (MOST_BAD): no more until it
   is over. One line may have a whole block of long (v6) addresses, so declined cards are also counted for the first 48 bits (WIDE_BAD). All guests on the restaurant's own Wi-Fi share one address, that of its registers: it may do HOME times as much. A link was made by somebody who works here, so what strangers do never stops one */
/* @hub @card — opts: desk, set (the shop's settings as they are now), place (where a guest can pay a person instead), tipless (nobody is asked for a tip here), tell, home (whether an address is the restaurant's own) */
function payDoor(opts) {
  const place = opts.place || 'at the restaurant', desk = opts.desk, tried = new Map(), cameFrom = new Map(); let rest = 0; const COPY = 300000, begun = performance.now(), wide = function (a) { a = String(a); return a.indexOf(':') < 0 ? '' : a.split(':').slice(0, 3).join(':'); };   /* cameFrom: the address behind each card of an order, for an hour, in memory only */
  /* @hub @error — a no with its words */
  const no = function (why, more) { return Object.assign({ refused: why }, more); }, isTry = function (v) { return typeof v === 'string' && /^[\w-]{20,60}$/.test(v); }, cents = function (v) { return Number.isSafeInteger(v) && v >= 0 && v <= 1e7; };
  /* @hub @card — what a page needs for a card */
  function offer() { return desk && desk.online ? { field: desk.online.field, practice: !!desk.online.practice, tips: opts.tipless ? null : (opts.set().tipPresets || []).filter(function (x) { return x > 0 && x <= 100; }).slice(0, 4) } : null; }
  /* @hub @card @validate — a token begins with a 9, which no card does: a card number that ever came here by mistake is not looked at, kept or sent */
  function card(j) {
    const c = j && typeof j === 'object' ? j : {}, words = function (v) { return typeof v === 'string' ? v : ''; }, m = /^20(\d\d)(0[1-9]|1[0-2])$/.exec(words(c.expiry)), now = new Date(), zip = words(c.postal).trim(); if (typeof c.token !== 'string' || !/^9\d{14,18}$/.test(c.token)) return no('Type the card in again, please.'); if (!m || +m[1] * 12 + +m[2] < (now.getUTCFullYear() % 100) * 12 + now.getUTCMonth()) return no('Look at the date on the card again.'); if ((c.postal != null && typeof c.postal !== 'string') || zip && !/^[A-Za-z0-9][A-Za-z0-9 -]{2,9}$/.test(zip)) return no('Look at the ZIP code again.');
    return { token: c.token, expiry: m[2] + m[1], postal: zip, phone: c.phone === true };
  }
  /* @hub @permission — the cards strangers sent with an order that the card company declined, since a time */
  const bad = function (from) { return desk.view().asks.filter(function (a) { return a.web && a.declined && a.endAt > from; }); };
  /* @hub @permission — the cards somebody working typed in that the card company declined in the last hour, all of them or those for one check: each box has a number of its own, so the number alone counts for nothing */
  const typedBad = function (check) { const v = desk.view(), from = Date.now() - HOUR; return v.asks.filter(function (a) { return a.link && a.declined && a.endAt > from && (!check || a.check === check) && (v.links.get(a.link) || {}).here; }).length; };
  /* @hub @permission @audit — a card of an order was declined: when it is one of many, strangers' cards go one at a time for half an hour, and the owner hears of it at that moment */
  function heard(a) { const now = Date.now(); if (a.link && (desk.view().links.get(a.link) || {}).here && typedBad() === ALL_BAD) opts.tell({ kind: 'many-declined-typed', key: 'many-declined-typed', note: 'Fifteen cards that were typed in at the registers were declined within an hour, as when somebody tries out stolen cards. Look at who typed them in: each is on its check.' }); if (a.web && bad(now - HOUR).length === MOST_BAD) opts.tell({ kind: 'many-declined-shut', key: 'many-declined-shut', note: 'So many cards were declined with online orders in the last hour that no more are taken until it is over. The links you send work as always.' }); if (!a.web || now < rest || bad(now - SPAN).length < ALL_BAD) return; rest = now + 3 * SPAN; opts.tell({ kind: 'many-declined', key: 'many-declined', note: 'Many cards were declined online in ten minutes, as when somebody tries out stolen cards. For half an hour only one card at a time is taken with online orders. The links you send work as always.' }); }
  /* @hub @permission — whether cards are being tried out: on this link, or, with no link, by strangers */
  function abuse(link, from) {
    const now = Date.now(), many = 'Too many tries. Please pay ' + place + '.', home = opts.home && opts.home(from) ? HOME : 1, l = (tried.get(from) || []).filter(function (t) { return t > now - SPAN && t <= now; }); if (l.length >= TRIES * home) return no(many);
    const own = link && desk.view().links.get(link); if (own && own.here) { if (typedBad(own.check) >= BAD || typedBad() >= MOST_BAD) return no('Too many cards were declined. Take this payment another way.'); }
    else if (link) { if (desk.view().asks.filter(function (a) { return a.link === link && a.declined && a.endAt > now - HOUR; }).length >= BAD) return no(many); }
    else {
      const slow = now < rest || bad(now - SPAN).length >= ALL_BAD; if (bad(now - HOUR).length >= MOST_BAD) return no('Cards cannot be taken here right now. Please pay ' + place + '.'); cameFrom.forEach(function (x, k) { if (x.at < now - HOUR) cameFrom.delete(k); }); const his = function (a) { return (cameFrom.get(a.ask) || {}).from === from; }, out = desk.view().open.filter(function (a) { return a.web && !(slow && a.state === 'unknown'); });   /* slow: a card whose answer was lost does not hold the only place */
      if (home === 1 && wide(from) && bad(now - HOUR).filter(function (a) { return wide((cameFrom.get(a.ask) || {}).from || '') === wide(from); }).length >= WIDE_BAD) return no(many);
      if (bad(now - HOUR).filter(his).length >= (home > 1 ? EACH_BAD * home : slow ? 1 : EACH_BAD)) return no(many); if (out.length >= (slow ? 1 : OUT) || out.filter(his).length >= EACH_OUT * home) return no('Many cards are being checked at this moment. Try again in a minute.');
    }
    l.push(now); tried.set(from, l); if (tried.size > 5000) tried.forEach(function (x, k) { if (!x.some(function (t) { return t > now - SPAN; })) tried.delete(k); }); return null;
  }
  if (desk) desk.declined(heard);
  /* @hub @card — begin: a card on its way. ask: what the desk writes down; more: facts that belong to it, all or none; again: the phone sent this number before and heard nothing. young: a hub that was just put back from an
     older copy may have forgotten that card, and the card company may not show it yet, so it says to wait: { refused, wait: true }, and the phone keeps the number */
  function young(ask, again) { if (opts.ready && !opts.ready()) return no('Our computer cannot save at this moment, so no card is taken. Press again in a minute, or ask us.', { wait: true }); const left = opts.fromCopy && again === true && !desk.view().byId.get(ask) ? COPY - (performance.now() - begun) : 0; return left > 0 ? no('The restaurant\'s computer was just started again and may not know yet whether this card was charged. Press again in ' + Math.max(2, Math.ceil(left / 60000)) + ' minutes, or ask us.', { wait: true }) : null; }
  /* @hub @card — see above */
  function begin(ask, c, from, more, again) { const why = young(ask.ask, again) || abuse(ask.link, from) || desk.begin(ask, c, more); if (!why && ask.web) cameFrom.set(ask.ask, { from: from, at: Date.now() }); return why; }
  /* @hub @card @money — the check behind a link: {link, c}, or why there is none */
  function find(id) { const l = isTry(id) ? desk.view().links.get(id) : null, c = l && desk.checks().byId.get(l.check); return !l || !c || !c.known ? { state: 'none' } : l.off || c.gone || l.at < Date.now() - (l.here ? HOUR : KEEP) ? { state: 'over' } : { link: l, c: c }; }
  /* @hub @card @money — see above */
  function pay(j, from) { const r = judged(j, from); if (r.refused && !r.wait && j.again === true && typeof j.epoch === 'string' && j.epoch && j.epoch !== opts.epoch() && isTry(j.try) && !desk.view().byId.get(j.try)) { r.refused += ' A card that was sent before may have been charged already: ask us before you pay.'; r.wait = true; } r.epoch = opts.epoch(); return r; }
  /* @hub @card @money — the same, without a word on how certain a no is */
  function judged(j, from) {
    if (!isTry(j.try)) return no('That did not work. Load this page again.'); const old = desk.view().byId.get(j.try); if (old) return old.link && old.link === j.id ? { ok: true } : no('That did not work. Load this page again.');
    const wait = young(j.try, j.again); if (wait) return wait;   /* before a word about the link, which the copy may not know either. Any other no from here on is certain: this card was not charged; unless the first press went to this hub before it was put back from a copy (pay, epoch) */
    const f = find(j.id); if (!f.c) return no('This link does not work any more. Please ask us.'); if (!offer()) return no('Cards cannot be taken here right now. Please pay ' + place + '.');
    const s = f.c.sums; if (s.due <= 0) return no('Nothing is left to pay.', { again: true }); if (desk.view().open.some(function (a) { return a.check === f.c.id; })) return no('It is being paid at this moment. Look again in a minute.', { again: true });
    if (!cents(j.due) || !cents(j.tip) || j.due + j.tip > 1e7) return no('That sum is not right.'); if (j.due !== s.due) return no('The bill changed. Look at it again.', { again: true }); const c = card(j.card); if (c.refused) return c;
    return begin(Object.assign({ ask: j.try, by: f.link.by, check: f.c.id, pay: 'w' + j.try, cents: s.due, tip: j.tip, link: f.link.link }, C.partyStamp(f.c)), c, from, null, j.again) || { ok: true };
  }
  /* @hub @card — what became of a card, in a guest's words: asked, paid, no (and why), unknown. What a manager wrote about it is not for the guest */
  function said(a) { return a.state === 'paid' ? { state: 'paid', cents: a.got == null ? a.cents + a.tip : a.got, last4: a.last4, brand: a.brand } : a.state === 'no' ? { state: 'no', why: a.settle && !a.declined ? 'We looked it up: your card was not charged' : (a.why || 'Declined').slice(0, 200) } : { state: a.state === 'unknown' ? 'unknown' : 'asked' }; }
  /* @hub @card @money — see above */
  function state(j) {
    const f = find(j.id), set = opts.set(), a = isTry(j.try) ? desk.view().byId.get(j.try) : null; const mine = a && a.link === j.id ? { try: said(a) } : {}; if (!f.c) return Object.assign({ epoch: opts.epoch(), state: f.state }, f.state === 'over' ? mine : {}); const c = f.c, o = offer(), paid = c.pays.reduce(function (n, p) { return n + p.cents + p.tip; }, 0) - c.refunds.reduce(function (n, r) { return n + r.cents + r.tip; }, 0);
    return Object.assign({ epoch: opts.epoch(), state: !c.pays.length && c.lines.every(function (x) { return x.off; }) ? 'empty' : c.sums.due <= 0 ? 'paid' : o ? 'open' : 'off', name: set.bizName || 'Your bill', place: place, top: set.receiptTop || '', no: c.no, table: c.table || '', due: Math.max(0, c.sums.due), tipOn: c.sums.gifts ? C.tipOn(c, Math.max(0, c.sums.due)) : undefined, total: c.sums.total, tax: c.sums.tax, taxes: c.sums.levies.length ? [{ name: 'Sales tax', cents: c.sums.salesTax }].concat(c.sums.levies.map(function (v) { return { name: v.name, cents: v.cents }; })) : undefined, grat: c.sums.grat || undefined, gratWords: c.sums.grat ? P.gratuity(c) : undefined, off: c.sums.dealt, paid: paid, lines: c.lines.filter(function (x) { return !x.off; }).map(function (x) { return { qty: x.qty, name: x.name, cents: x.comp ? 0 : C.lineCents(x), more: x.mods.map(function (m) { return m.name; }).join(', ') }; }) }, mine, o || {}, o && /^sale_/.test(c.id) ? { tips: null } : o && c.sums.grat && o.tips ? { tips: [] } : {});   /* nobody tips an auction's cashier */
  }
  return { offer: offer, card: card, begin: begin, pay: pay, state: state, said: said, ask: function (id) { return desk ? desk.view().byId.get(id) || null : null; } };
}
module.exports = { payDoor: payDoor };
