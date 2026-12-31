/* @demo @website @auction — the practice auction (auction-demo.html): its three screens, a sale day from the first bidder to the last seller, and its words, for the page around them (packs/restaurant/practice/shell.js) */
window.PracticeKind = { place: 'practice auction', sample: 'sample sale', things: 'entries', store: 'custompos_auction', main: 'Desk', side: 'Clerk', guest: false,
  pages: { Desk: 'packs/auction/house/try.html', Clerk: 'packs/auction/house/try.html', Door: 'packs/auction/house/try.html' }, label: { Desk: 'Front desk', Clerk: 'Clerk', Door: 'Pick-up' }, tab: {}, who: { Desk: 'june', Clerk: 'tess', Door: 'cal' },
  say: function (l) { return l.toLowerCase() + ' screen'; }, marks: function (e) { return e.type === 'check.pay' || e.type === 'buyer.pay' ? ['Door'] : e.type === 'hammer.fall' ? ['Desk'] : []; }, ready: function () { return undefined; },
  open: function (R, me) { R.ui.tab = { Desk: 'checkin', Clerk: 'clerk', Door: 'door' }[me]; R.draw(); R.focus(); },
  end: function (R, did) { return did[4] && R.ui.tab === 'office' && (R.ui.office || 'sale') === 'sale'; }, old: function (day) { return 'This sale is from ' + day + '. Do you want a fresh one?'; },
  over: '<p><b>That was a sale day, start to finish.</b> This is the real program, still being built: no auction house has run a sale on it yet. <a href="contact.html">Ask us about yours</a> or <a href="auction-software.html">read more</a>.</p>',
  steps: [{ on: 'Desk', head: 'Check somebody in', words: 'On the Front desk, type a name, press Somebody new, and give them a number.', did: function (e) { return e.type === 'bidder.in'; } },
    { on: 'Clerk', head: 'Sell the next lot', words: 'On the Clerk screen, type a price, press Enter, type that number, press Enter.', did: function (e) { return e.type === 'hammer.fall' && e.payload.as === 'sold'; } },
    { on: 'Desk', head: 'Take the money', words: 'On the Front desk press Cashier, open a number, and take cash or the practice card reader. No card is charged.', did: function (e) { return e.type === 'check.pay' || e.type === 'buyer.pay'; } },
    { on: 'Door', head: 'Hand it out', words: 'On Pick-up, open a number that is paid and press Handed out.', did: function (e) { return e.type === 'lots.out' && !e.payload.off; } },
    { on: 'Desk', head: 'Settle with a seller', words: 'On the Front desk press Office, then Sellers. Open one and press Pay.', did: function (e) { return e.type === 'seller.paid'; } },
    { on: 'Desk', head: 'See what the sale brought', words: 'In the Office, press This sale.', did: null }] };
