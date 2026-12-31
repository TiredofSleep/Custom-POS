# The store

A counter and a website over one stock count: order online, pick up in the store or have it sent. Setting it up and using it: [docs/ONLINE-STORE.md](../../docs/ONLINE-STORE.md). To try it: `store-demo.html`.

**New. No store has sold with it yet**, no real card was charged online, no parcel and no e-mail was sent, and lists from other store programs were tried with files made in their format.

| | |
|---|---|
| `counter.js` `orders.js` `back.js` `goods.js` `import.js` `office.js` | the staff's screens: selling, orders from the website, past sales and returns, the goods, a list brought in, the office |
| `kind.js` | what makes the restaurant's page ([`shop.js`](../restaurant/shop.js)) this one. PINs, the clock, the drawer, the ways to pay and the printers are the restaurant's own |
| `ship.js` | the address and the slip, that it is on its way, what sending costs, and the sales tax by place |
| `mail.js` | whether customers get e-mails, one to try it, and what became of those about an order. The hub writes them ([`facts/news.js`](../../facts/news.js)) and sends them ([`mails/`](../../mails/mails.js)) |
| `shop.html` `shop.js` `address.js` | the public pages. [`facts/store.js`](../../facts/store.js) writes each one's name, price and picture into it first, for search engines and shared links |
| [`facts/modules/goods.js`](../../facts/modules/goods.js) | sizes, search and barcodes |
| [`facts/modules/checks.js`](../../facts/modules/checks.js) | a sale, what is left, and what is brought back |
| [`facts/modules/online.js`](../../facts/modules/online.js) | an order, and how long it keeps its goods off the shelf |

**The count is never stored.** It is what somebody counted, plus what came in and back, less what was sold and less what waits for a customer. What is taken off a sale is on the shelf again from that moment, also when somebody counted in between. The hub looks at it before it takes an order, one after another, so two shoppers cannot
have the last one.

**Shipping is a line on the order** ([`facts/modules/ship.js`](../../facts/modules/ship.js)), so the card, the receipt and money back need nothing of their own for it. The hub works out its price and the tax of the place again and takes no order that
says otherwise. A ZIP code has to lie in its state, so nobody picks the state next door for its tax. The address stays with the staff: the customer's page gets the town.

**An e-mail is written by the hub**, from what it knows and not from what a screen asks for: it looks after every new fact, and each letter has a key, so it goes out once however often it looks. A letter is written down before it is sent; one that
was on its way when the server stopped is "nobody knows" and is not repeated. Its words are written when its turn comes, so they are true then: one that waited while the customer picked the order up is dropped. Nothing a customer typed stands in one.

`engine.js`, `try.html` and `try-shop.html` are built: change the parts, then `npm run ready`.

Proofs: [`store-module`](../../facts/test/store-module.test.js), [`ship`](../../facts/test/ship.test.js), [`store-ship`](../../tests/store-ship.js), [`store-parcel`](../../tests/store-parcel.js), [`mail`](../../facts/test/mail.test.js), [`store-mail`](../../tests/store-mail.js), [`store-tax`](../../tests/store-tax.js), [`store-counter`](../../tests/store-counter.js), [`store-online`](../../tests/store-online.js), [`store-goods`](../../tests/store-goods.js),
[`store-weak`](../../tests/store-weak.js) (what goes wrong on an ordinary day) and [`store-demo`](../../tests/store-demo.js).
