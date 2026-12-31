# The auction house

Check-in, clerk, cashier, pick-up, the sellers and the office of a sale day, on one shared record. Setting it up and using it: [docs/AUCTION-HOUSE.md](../../../docs/AUCTION-HOUSE.md). To try it: `auction-demo.html`.

**New. No auction house has run a sale on it yet**, no real card reader was tried with it, and the results of a bidding site were tried with made-up files only.

| | |
|---|---|
| [`facts/modules/sale.js`](../../../facts/modules/sale.js) | what may be written down about a sale, by whom, and what the hub refuses |
| [`books.js`](books.js) | bills, statements and the proof that they add up. **Nothing added up is ever stored:** all of it is worked out from what happened, with [`feemath.js`](../feemath.js) |
| `checkin.js` `clerk.js` `cashier.js` `door.js` | the four places of the day |
| `lots.js` `sellers.js` `office.js` `sheets.js` | the lot list and imports, the statements, the sale's sums, what is printed |
| `kind.js` `ground.js` | what makes the restaurant's page ([`shop.js`](../../restaurant/shop.js)) this one. PINs, the clock, the drawer, the ways to pay and the printers are the restaurant's own |

A buyer's cash and cards go on checks named after the sale and the number (`checkId()` in `sale.js`), so everything that guards a restaurant's payments guards these too. They are never put away with old checks.

`engine.js` and `try.html` are built: change the parts, then `npm run ready`.

Proofs: [`sale-module`](../../../facts/test/sale-module.test.js), [`auction-day`](../../../tests/auction-day.js), [`auction-hard`](../../../tests/auction-hard.js) (two clerks, no internet, a bad check), [`auction-mistakes`](../../../tests/auction-mistakes.js) (slips, odd lists, a sale closed too early), [`auction-server`](../../../tests/auction-server.js),
[`auction-demo`](../../../tests/auction-demo.js), and [`auction-feemath`](../../../tests/auction-feemath.js) for the sums.
