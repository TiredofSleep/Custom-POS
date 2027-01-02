# Every file, and what it is for

**Generated** by `node tools/code-index.js --write` from the labels in the code. Do not edit it: edit the label. To change something, start at
[CODEMAP.md](../CODEMAP.md); this list is for looking things up.

## The register, in pieces

Joined in this order they are `pos.html`. Change a piece, never `pos.html` itself, then `npm run ready`.

| File | What it is for | Keywords | Functions |
|---|---|---|---|
| [`src/pos/00-page.html`](../src/pos/00-page.html) | the whole POS engine in one file: runs any shop from the FLOW settings the builder writes into it, saves on the device, hub sync optional | `@build` `@station` | 1 |
| [`src/pos/01-crash-reporter.js`](../src/pos/01-crash-reporter.js) | what the page does with a fault: it keeps the last ones, shows a bar and can send them to the hub (src/pos/01-crash-reporter.js) | `@error` `@startup` | 5 |
| [`src/pos/02-demo-shops.js`](../src/pos/02-demo-shops.js) | the made-up shops that pos.html opens with when no shop is written into it, and the table that says which screen each station type opens (src/pos/02-demo-shops.js) | `@template` `@settings` `@demo` | 2 |
| [`src/pos/03-opening.js`](../src/pos/03-opening.js) | which shop this file is and where its orders are kept; a file older than its data shows and changes nothing (src/pos/03-opening.js) | `@storage` `@identity` `@startup` | 16 |
| [`src/pos/04-saving.js`](../src/pos/04-saving.js) | saving the shop on this computer, two open windows, a full disk, and moving old orders into a file (src/pos/04-saving.js) | `@storage` `@merge` | 23 |
| [`src/pos/05-talking-to-the-hub.js`](../src/pos/05-talking-to-the-hub.js) | sending what changed to the plain hub and fetching what others did (src/pos/05-talking-to-the-hub.js) | `@sync` `@hub` |  |
| [`src/pos/06-joining-copies.js`](../src/pos/06-joining-copies.js) | how two copies of an order or a customer become one without losing a payment | `@merge` `@sync` `@money` | 18 |
| [`src/pos/07-numbers-and-first-run.js`](../src/pos/07-numbers-and-first-run.js) | the fingerprint that proves two copies equal, order numbers, saving with a time, and a new shop's first data (src/pos/07-numbers-and-first-run.js) | `@mirror` `@order` `@startup` | 12 |
| [`src/pos/08-settings-and-stores.js`](../src/pos/08-settings-and-stores.js) | settings shared by every computer, and more than one store (src/pos/08-settings-and-stores.js) | `@settings` `@store` | 24 |
| [`src/pos/09-money.js`](../src/pos/09-money.js) | what an order costs: discount, tax, tip and total, what is paid and what is still owed (src/pos/09-money.js) | `@money` `@tax` `@price` | 20 |
| [`src/pos/10-refunds.js`](../src/pos/10-refunds.js) | giving money back: the whole order or a line, on the payments it came in on (src/pos/10-refunds.js) | `@refund` `@money` | 8 |
| [`src/pos/11-customer-lines.js`](../src/pos/11-customer-lines.js) | what an order gives or takes from a customer: account, gift card and points, each as a line of its own (src/pos/11-customer-lines.js) | `@customer` `@money` `@ar` `@credit` | 23 |
| [`src/pos/12-putting-right.js`](../src/pos/12-putting-right.js) | more paid than it costs, a payment undone, an order voided or moved to the right customer (src/pos/12-putting-right.js) | `@order` `@money` `@permission` | 18 |
| [`src/pos/13-card-charges.js`](../src/pos/13-card-charges.js) | charging a card once: starting, waiting, an answer that never came, and the box on the screen (src/pos/13-card-charges.js) | `@card` `@money` | 11 |
| [`src/pos/14-texts.js`](../src/pos/14-texts.js) | the texts to customers: what may be sent, what became of it, and what still needs a person (src/pos/14-texts.js) | `@sms` `@customer` | 16 |
| [`src/pos/15-order-steps.js`](../src/pos/15-order-steps.js) | how an order moves from station to station, its promise time, and what is left in stock (src/pos/15-order-steps.js) | `@order` `@station` `@clock` `@inventory` | 33 |
| [`src/pos/16-log-and-attention.js`](../src/pos/16-log-and-attention.js) | the activity log, and the list of things that need a person (src/pos/16-log-and-attention.js) | `@log` `@audit` `@watchdog` | 10 |
| [`src/pos/17-backup-and-files.js`](../src/pos/17-backup-and-files.js) | files out of and into the shop: backup, restore, spreadsheets (src/pos/17-backup-and-files.js) | `@backup` `@archive` | 14 |
| [`src/pos/18-drawing-the-page.js`](../src/pos/18-drawing-the-page.js) | the shop's colours, the notices at the top and the drawing of the page; also sharing tips and customers who stopped coming (src/pos/18-drawing-the-page.js) | `@render` `@screen` | 14 |
| [`src/pos/19-managers-yes.js`](../src/pos/19-managers-yes.js) | what needs a manager: who may say yes, the PIN box, and the pass from the hub (src/pos/19-managers-yes.js) | `@permission` `@identity` | 15 |
| [`src/pos/20-day-money.js`](../src/pos/20-day-money.js) | the numbers behind the day: expenses, what came in, house account payments, the drawer and labor (src/pos/20-day-money.js) | `@report` `@drawer` `@ar` | 19 |
| [`src/pos/21-office-1.js`](../src/pos/21-office-1.js) | the Office screen, part 1 of 5: choosing the day, and the business settings (src/pos/21-office-1.js) | `@report` `@settings` `@screen` | 1 |
| [`src/pos/22-office-2.js`](../src/pos/22-office-2.js) | the Office screen, part 2 of 5: sales, how today went, margin, expenses, top items and busy hours (src/pos/22-office-2.js) | `@report` `@money` `@screen` |  |
| [`src/pos/23-office-3.js`](../src/pos/23-office-3.js) | the Office screen, part 3 of 5: the drawer, labor, tips, safety reports and stock (src/pos/23-office-3.js) | `@report` `@drawer` `@employee` `@inventory` |  |
| [`src/pos/24-office-4.js`](../src/pos/24-office-4.js) | the Office screen, part 4 of 5: house accounts, regulars to win back, texts, and refunds (src/pos/24-office-4.js) | `@report` `@ar` `@refund` `@screen` |  |
| [`src/pos/25-office-5.js`](../src/pos/25-office-5.js) | the Office screen, part 5 of 5: approvals, ID checks, commission, what to watch, the activity log, and backups (src/pos/25-office-5.js) | `@report` `@audit` `@backup` |  |
| [`src/pos/26-hours.js`](../src/pos/26-hours.js) | hours worked: open and forgotten shifts, and putting hours right with a name on it (src/pos/26-hours.js) | `@timeclock` `@payroll` | 19 |
| [`src/pos/27-team-and-safety.js`](../src/pos/27-team-and-safety.js) | the team in the Office, breaks and earnings, and asking for help (src/pos/27-team-and-safety.js) | `@employee` `@timeclock` | 15 |
| [`src/pos/28-facts-connection.js`](../src/pos/28-facts-connection.js) | this computer on the facts hub: connecting, sending and drawing what is shared (src/pos/28-facts-connection.js) | `@fact` `@hub` `@station` | 23 |
| [`src/pos/29-facts-team.js`](../src/pos/29-facts-team.js) | the team on the facts hub: who is on it, and adding them (src/pos/29-facts-team.js) | `@fact` `@employee` `@identity` | 7 |
| [`src/pos/30-pins.js`](../src/pos/30-pins.js) | PINs: how they are kept, checked and slowed down, and punching in and out (src/pos/30-pins.js) | `@identity` `@permission` `@timeclock` | 17 |
| [`src/pos/31-time-clock-screen.js`](../src/pos/31-time-clock-screen.js) | the time clock station (src/pos/31-time-clock-screen.js) | `@timeclock` `@screen` | 1 |
| [`src/pos/32-bookings.js`](../src/pos/32-bookings.js) | appointments, and turning one into an order (src/pos/32-bookings.js) | `@booking` `@screen` | 8 |
| [`src/pos/33-route-and-kitchen.js`](../src/pos/33-route-and-kitchen.js) | the delivery route, and the kitchen screen (src/pos/33-route-and-kitchen.js) | `@route` `@delivery` `@screen` | 4 |
| [`src/pos/34-floor.js`](../src/pos/34-floor.js) | tables: their states, turns and the floor screen (src/pos/34-floor.js) | `@floor` `@screen` | 11 |
| [`src/pos/35-schedule.js`](../src/pos/35-schedule.js) | the week's schedule, days off and swapping shifts (src/pos/35-schedule.js) | `@schedule` `@employee` | 17 |
| [`src/pos/36-worker-page.js`](../src/pos/36-worker-page.js) | shout-outs, and a worker's own page (src/pos/36-worker-page.js) | `@employee` `@screen` | 3 |
| [`src/pos/37-boards-and-stations.js`](../src/pos/37-boards-and-stations.js) | the status board, the order screen for customers, and choosing which station a computer is (src/pos/37-boards-and-stations.js) | `@screen` `@station` | 4 |
| [`src/pos/38-who-is-it-for.js`](../src/pos/38-who-is-it-for.js) | finding or adding the customer of an order (src/pos/38-who-is-it-for.js) | `@customer` `@intake` | 7 |
| [`src/pos/39-taking-an-order.js`](../src/pos/39-taking-an-order.js) | the order screen: items, options, add-ons and the draft (src/pos/39-taking-an-order.js) | `@intake` `@order` `@catalog` | 2 |
| [`src/pos/40-sending-an-order.js`](../src/pos/40-sending-an-order.js) | pieces with their own number, adding a line, prices under the price list, sending the order, a quick drop, and bags (src/pos/40-sending-an-order.js) | `@intake` `@order` `@garment` | 17 |
| [`src/pos/41-detail-and-print.js`](../src/pos/41-detail-and-print.js) | the detail station, and tickets, tags and receipts (src/pos/41-detail-and-print.js) | `@detail` `@print` `@receipt` | 10 |
| [`src/pos/42-checkout-1.js`](../src/pos/42-checkout-1.js) | the checkout, part 1 of 2: a press at the till, the order's card, tips, discount, ID check (src/pos/42-checkout-1.js) | `@pickup` `@money` `@screen` | 4 |
| [`src/pos/43-checkout-2.js`](../src/pos/43-checkout-2.js) | the checkout, part 2 of 2: splitting, cash, card, account, handing over, and the receipt (src/pos/43-checkout-2.js) | `@pickup` `@money` `@card` |  |
| [`src/pos/44-start.js`](../src/pos/44-start.js) | what runs once everything above is there (src/pos/44-start.js) | `@startup` |  |

## The builder, in pieces

Joined in this order they are `builder.html`, which writes a shop's settings into the register and hands over the finished file.

| File | What it is for | Keywords | Functions |
|---|---|---|---|
| [`src/builder/00-page.html`](../src/builder/00-page.html) | the shop-setup wizard: pick a trade, edit the settings, then download pos.html with them baked in plus a CLAUDE.md | `@builder` `@wizard` `@template` |  |
| [`src/builder/01-small-helpers.js`](../src/builder/01-small-helpers.js) | making elements, new ids, and picking a file (src/builder/01-small-helpers.js) | `@render` `@builder` | 3 |
| [`src/builder/02-templates-1.js`](../src/builder/02-templates-1.js) | the starters, part 1 of 3: shops, counters, trucks, bars, bakeries, florists (src/builder/02-templates-1.js) | `@template` `@catalog` |  |
| [`src/builder/03-templates-2.js`](../src/builder/03-templates-2.js) | the starters, part 2 of 3: laundromat, tattoo, cafe, dry cleaner, repair, salon (src/builder/03-templates-2.js) | `@template` `@catalog` |  |
| [`src/builder/04-templates-3.js`](../src/builder/04-templates-3.js) | the starters, part 3 of 3: burgers, the restaurant, and the empty one; then the station types (src/builder/04-templates-3.js) | `@template` `@catalog` |  |
| [`src/builder/05-your-data.js`](../src/builder/05-your-data.js) | what the wizard remembers, and bringing in items, customers and staff from a file (src/builder/05-your-data.js) | `@import` `@wizard` | 11 |
| [`src/builder/06-guided.js`](../src/builder/06-guided.js) | the guided questions, the picture of the flow, and what is selected (src/builder/06-guided.js) | `@wizard` `@builder` | 10 |
| [`src/builder/07-money-settings.js`](../src/builder/07-money-settings.js) | tips, discounts, coupons, taxes and when a sale counts (src/builder/07-money-settings.js) | `@settings` `@tax` `@builder` | 30 |
| [`src/builder/08-staff-and-stations.js`](../src/builder/08-staff-and-stations.js) | staff and PINs, the stations, and the floor plan (src/builder/08-staff-and-stations.js) | `@employee` `@station` `@floor` | 16 |
| [`src/builder/09-items-and-guide.js`](../src/builder/09-items-and-guide.js) | the item editor, and the CLAUDE.md a shop gets (src/builder/09-items-and-guide.js) | `@catalog` `@docs` | 4 |
| [`src/builder/10-download.js`](../src/builder/10-download.js) | putting a shop's settings into pos.html, and handing over the file (src/builder/10-download.js) | `@build` `@builder` | 6 |
| [`src/builder/11-screens-1.js`](../src/builder/11-screens-1.js) | drawing the wizard, part 1 of 3: the guided questions and your data (src/builder/11-screens-1.js) | `@wizard` `@screen` | 2 |
| [`src/builder/12-screens-2.js`](../src/builder/12-screens-2.js) | drawing the wizard, part 2 of 3: choosing a trade, and the editor (src/builder/12-screens-2.js) | `@wizard` `@screen` |  |
| [`src/builder/13-screens-3.js`](../src/builder/13-screens-3.js) | drawing the wizard, part 3 of 3: the download (src/builder/13-screens-3.js) | `@wizard` `@screen` |  |

## Moving in from another system

One page that works on its own.

| File | What it is for | Keywords | Functions |
|---|---|---|---|
| [`migrate.html`](../migrate.html) | the moving wizard: paste CSVs from any old system, match columns, download clean customPOS data; nothing is uploaded | `@switch` `@import` | 12 |

## The facts engine

Everything more than one computer shares. Files marked *imported* come from the origin shop and are never edited here.

| File | What it is for | Keywords | Functions |
|---|---|---|---|
| [`facts/aggregates/staff.js`](../facts/aggregates/staff.js) *(imported)* | who works here and what each role may do: field by field, latest wins, never deleted; a PIN only as a salted hash, and never a shop without an owner | `@employee` `@permission` `@owner` `@fact` | 14 |
| [`facts/aggregates/timeclock.js`](../facts/aggregates/timeclock.js) *(imported)* | every punch is a fact every station applies in the one order; a human punch outranks the autoclose guess, and what a person must see is shown, never guessed away | `@timeclock` `@payroll` `@fact` | 54 |
| [`facts/bundle.js`](../facts/bundle.js) | THE FACTS ENGINE FOR A BROWSER: every station-side engine module in one file, zero dependencies | `@fact` `@station` | 3 |
| [`facts/cards/cardpointe.js`](../facts/cards/cardpointe.js) | CARDPOINTE: the card terminals and the gateway of the shop's own merchant account (facts/cards/cardpointe.js) | `@hub` `@card` `@money` | 13 |
| [`facts/cards/desk.js`](../facts/cards/desk.js) | THE CARD DESK: the hub's own hands on the card readers (facts/cards/desk.js) | `@hub` `@card` `@money` | 34 |
| [`facts/cards/practice.js`](../facts/cards/practice.js) | a reader that is not there: for trying the register, and for the proofs | `@hub` `@card` `@demo` | 2 |
| [`facts/core/abilities.js`](../facts/core/abilities.js) *(imported)* | the shop's own list (v1 verbatim); core/staff.js is the same for every business, and this file is the part a business writes for itself | `@permission` `@employee` `@owner` |  |
| [`facts/core/event.js`](../facts/core/event.js) *(imported)* | the one shape of a change: minted once, hashed over its wire form, validated at every door, never edited | `@fact` | 10 |
| [`facts/core/hlc.js`](../facts/core/hlc.js) *(imported)* | the one order every station applies facts in; a peer's stamp is believed only if a real clock could have issued it | `@clock` `@fact` | 6 |
| [`facts/core/incfold.js`](../facts/core/incfold.js) *(imported)* | each aggregate's fold split into init / step / view; the running state kept; a late fact replayed from a checkpoint | `@fold` `@fact` | 16 |
| [`facts/core/log.js`](../facts/core/log.js) *(imported)* | a station's append-only record of facts: nothing edited or removed, a refused write waits in order, a torn row quarantined | `@fact` `@storage` `@sync` | 31 |
| [`facts/core/registry.js`](../facts/core/registry.js) *(imported)* | every fact type with the one aggregate that folds it, its tier and its side effects; an unregistered type is refused | `@fact` `@fold` `@docs` | 13 |
| [`facts/core/staff.js`](../facts/core/staff.js) *(imported)* | roles and abilities, PINs as salted hashes, a tablet's wrong-PIN lock, and the list of facts the hub PIN-checks; the same for every business | `@employee` `@permission` `@owner` | 30 |
| [`facts/core/station.js`](../facts/core/station.js) *(imported)* | a tablet's own recording engine: facts saved offline, sent to the hub on tile finished, texts owed by the log, one window per station | `@station` `@fact` `@sync` `@storage` | 50 |
| [`facts/hub/buildwatch.js`](../facts/hub/buildwatch.js) *(imported)* | every tablet's build judged against the one the hub serves, with v1's 45 minutes' grace to update itself v1 marks each station on every push (hub-server.js markPushingDevice): behind the served build is… | `@sync` `@startup` `@hub` | 2 |
| [`facts/hub/hub.js`](../facts/hub/hub.js) *(imported)* | the one authority: enrols devices, admits each fact once from the station it names, orders it, saves before it answers, and treats an unreadable store as damage | `@hub` `@sync` `@fact` `@permission` | 69 |
| [`facts/hub/pingrant.js`](../facts/hub/pingrant.js) *(imported)* | a person's PIN, checked by the HUB, grants that person on that tablet a short signed pass; the privileged facts they write travel with it, and without one the hub refuses them | `@permission` `@hub` `@employee` `@owner` | 10 |
| [`facts/hub/projections.js`](../facts/hub/projections.js) *(imported)* | one shared answer per aggregate, keyed by that aggregate's own head, followed one fact at a time and handed out frozen | `@hub` `@fold` | 14 |
| [`facts/hub/sqlite-store.js`](../facts/hub/sqlite-store.js) *(imported)* | the hub's facts, enrolments, cursors and alerts in one SQLite file, each save one all-or-nothing transaction | `@hub` `@storage` `@fact` | 27 |
| [`facts/modules/asks.js`](../facts/modules/asks.js) | WHAT IS ASKED WITH A DISH, AND WHEN IT IS SERVED (facts/modules/asks.js): the questions of an item read into one plain list, for the register, the guests' page and the hub alike | `@fact` `@catalog` | 26 |
| [`facts/modules/board.js`](../facts/modules/board.js) | WHAT THE WHOLE SHOP MUST SEE: safety reports and appointments, as facts every computer reads | `@fact` `@module` `@booking` `@employee` | 9 |
| [`facts/modules/cards.js`](../facts/modules/cards.js) | CARD READERS: a screen asks for a card, and the hub, which alone talks to the reader, writes down every step of what came of it | `@fact` `@module` `@card` `@money` | 21 |
| [`facts/modules/checks.js`](../facts/modules/checks.js) | A RESTAURANT'S CHECKS: every table, counter and to-go order, what the kitchen has to make, and what was paid, as facts every register and kitchen screen shares | `@fact` `@module` `@order` `@money` | 53 |
| [`facts/modules/define.js`](../facts/modules/define.js) | THE MODULE CONTRACT (docs/V2-MODULAR-IMPORT.md, Part 3): defineModule() checks one module's manifest and registers its fact types; assemble() puts a set of modules together and hands the hub ONE judge of… | `@fact` `@module` | 7 |
| [`facts/modules/floor.js`](../facts/modules/floor.js) | THE FLOOR: where the tables stand, and who is coming or waiting for one (facts/modules/floor.js) | `@fact` `@module` `@floor` | 5 |
| [`facts/modules/gifts.js`](../facts/modules/gifts.js) | GIFT CARDS (facts/modules/gifts.js) | `@fact` `@module` `@money` `@card` | 26 |
| [`facts/modules/goods.js`](../facts/modules/goods.js) | A STORE'S GOODS, read off the menu (facts/modules/menu.js): the sizes of a thing together, the one behind a barcode and words that find it | `@fact` `@catalog` `@inventory` | 6 |
| [`facts/modules/lots.js`](../facts/modules/lots.js) | THE AUCTION LOTS MODULE: the lot list that every workstation shares, as facts | `@fact` `@module` `@auction` | 10 |
| [`facts/modules/menu.js`](../facts/modules/menu.js) | THE RESTAURANT'S MENU, AND A STORE'S GOODS: what is sold, for how much, with which choices, and which kitchen station makes it, as facts every register and kitchen screen reads | `@fact` `@module` `@catalog` | 12 |
| [`facts/modules/menutext.js`](../facts/modules/menutext.js) | A WHOLE MENU AS PLAIN TEXT (facts/modules/menutext.js): read, and written out again, so that nobody types eighty dishes into a form | `@import` `@catalog` `@parse` | 23 |
| [`facts/modules/merchants.js`](../facts/modules/merchants.js) | THE MERCHANTS MODULE: the office's merchant book (packs/auction/crm.html), as facts, so every office computer shares one book | `@fact` `@module` `@crm` | 12 |
| [`facts/modules/online.js`](../facts/modules/online.js) | ORDERS FROM A GUEST'S OWN PHONE: from home for pick-up, or at a table through its code (facts/modules/online.js) | `@fact` `@module` `@order` | 14 |
| [`facts/modules/paper.js`](../facts/modules/paper.js) | WHAT STANDS ON PAPER (facts/modules/paper.js): the kitchen's tickets, the bill, the slip to sign, and which tickets are still to print | `@fact` `@print` `@receipt` `@station` | 12 |
| [`facts/modules/past.js`](../facts/modules/past.js) | OLD CHECKS (facts/modules/past.js) | `@fact` `@module` `@order` `@money` `@station` | 5 |
| [`facts/modules/print.js`](../facts/modules/print.js) | THE PRINTERS (facts/modules/print.js) | `@fact` `@module` `@print` `@station` | 12 |
| [`facts/modules/refused.js`](../facts/modules/refused.js) | NO IS NO: a station keeps offering the hub what the hub refused, so something a person was told did not happen could happen by itself an hour later, after they had done it over | `@fact` `@station` `@sync` `@error` | 2 |
| [`facts/modules/sale.js`](../facts/modules/sale.js) | A SALE DAY AT AN AUCTION (facts/modules/sale.js): who holds which number, what each lot went for and to whom, what every buyer paid, what was carried out, and what the sellers got | `@fact` `@module` `@auction` `@money` | 20 |
| [`facts/modules/schedule.js`](../facts/modules/schedule.js) | WHO WORKS WHEN: the schedule, shifts nobody has yet, shifts given away and picked up, days off and the times a person can work, as facts every screen reads | `@fact` `@module` `@schedule` `@employee` | 25 |
| [`facts/modules/settings.js`](../facts/modules/settings.js) | THE SHOP'S SETTINGS: its name, colour and logo, the sales tax, tips, the labor target, and which day a sale counts, as facts every computer in the shop reads | `@fact` `@module` `@settings` `@tax` | 6 |
| [`facts/modules/ship.js`](../facts/modules/ship.js) | ORDERS THAT ARE SENT (facts/modules/ship.js): where a store sends to, what that costs, and the sales tax of the place it goes to | `@fact` `@order` `@tax` `@money` `@customer` | 10 |
| [`facts/modules/staff.js`](../facts/modules/staff.js) | THE STAFF MODULE: who works here, what each may do and the PIN that proves it is them — the origin shop's own staff files (imported, unedited) given this repo's module shape, so the hub judges every… | `@fact` `@module` `@permission` | 6 |
| [`facts/modules/stock.js`](../facts/modules/stock.js) | THE KITCHEN'S STOCK: what is on the shelf, what each dish uses, deliveries, counts and waste, as facts every screen reads | `@fact` `@module` `@inventory` | 21 |
| [`facts/modules/till.js`](../facts/modules/till.js) | THE CASH DRAWERS: what was put in at the start, what went in or out for another reason, and what was counted at the end (facts/modules/till.js) | `@fact` `@module` `@money` | 9 |
| [`facts/modules/timeclock.js`](../facts/modules/timeclock.js) | THE TIME CLOCK MODULE: clock-ins and clock-outs every station shares, breaks, and the corrections a manager makes, as facts (docs/V2-MODULAR-IMPORT.md, Part 3's worked example) | `@fact` `@module` `@timeclock` | 20 |
| [`facts/modules/tips.js`](../facts/modules/tips.js) | SHARING TIPS: which part of the tips a restaurant puts together, who gets how much of it, and each day's split once somebody closed it (facts/modules/tips.js) | `@fact` `@module` `@money` `@payroll` | 8 |
| [`facts/news.js`](../facts/news.js) | WHAT A STORE'S E-MAILS SAY, AND WHEN (facts/news.js) | `@hub` `@order` `@customer` | 11 |
| [`facts/online.js`](../facts/online.js) | THE DOOR FOR GUESTS (facts/online.js): what a phone with no key may ask the hub | `@hub` `@order` | 18 |
| [`facts/past.js`](../facts/past.js) | WHERE OLD CHECKS GO (facts/past.js) | `@fact` `@hub` `@storage` `@money` | 22 |
| [`facts/pay.js`](../facts/pay.js) | THE DOOR FOR A GUEST WHO PAYS (facts/pay.js): a link to one check, or a card with an order | `@hub` `@card` `@money` | 12 |
| [`facts/practice/auction.js`](../facts/practice/auction.js) | THE PRACTICE AUCTION'S HUB: the modules an auction house's hub runs, with a sample sale on it (facts/practice/open.js, sale.js) | `@demo` `@hub` `@auction` |  |
| [`facts/practice/build.js`](../facts/practice/build.js) | BUILDS THE PRACTICE RESTAURANT (restaurant-demo.html) THE PRACTICE AUCTION (auction-demo.html) AND THE PRACTICE STORE (store-demo.html): the real hub server, whole and unchanged, as one file a web page can… | `@demo` `@hub` | 5 |
| [`facts/practice/hub.js`](../facts/practice/hub.js) | THE PRACTICE RESTAURANT'S HUB: the modules a restaurant's hub runs, with a sample restaurant on it (facts/practice/open.js, shop.js) | `@demo` `@hub` |  |
| [`facts/practice/keep.js`](../facts/practice/keep.js) | A PRACTICE SHOP ON THIS DEVICE, only after somebody said yes: its record in the browser's own database, and one small mark that says it is there | `@demo` `@storage` `@permission` | 13 |
| [`facts/practice/node.js`](../facts/practice/node.js) | what Node gives the hub's server, for a server that runs inside a web page (facts/practice/build.js): bytes, hashes, a web server that is only a function, and a disk that is not there | `@demo` `@hub` | 10 |
| [`facts/practice/open.js`](../facts/practice/open.js) | THE HUB OF A PRACTICE SHOP: facts/server.js as every shop runs it, inside the page (facts/practice/build.js) | `@demo` `@hub` | 5 |
| [`facts/practice/sale.js`](../facts/practice/sale.js) | THE SAMPLE AUCTION HOUSE: a made-up house, last week's sale that is all settled, and today's, half of it sold: some buyers have paid, some have not, and the rest of the lots wait for whoever tries it | `@demo` `@auction` `@catalog` | 1 |
| [`facts/practice/shelf.js`](../facts/practice/shelf.js) | THE SAMPLE STORE: a made-up shop with goods in several sizes and colors, a team, a week behind it and orders from its website, so every page has something on it | `@demo` `@catalog` | 1 |
| [`facts/practice/shop.js`](../facts/practice/shop.js) | THE SAMPLE RESTAURANT: a made-up place with a menu, tables, a team, a week behind it and three orders on the floor now, so every page has something on it | `@demo` `@catalog` | 3 |
| [`facts/practice/store.js`](../facts/practice/store.js) | THE PRACTICE STORE'S HUB: the modules a store's hub runs, with a sample store on it (facts/practice/open.js, shelf.js) | `@demo` `@hub` `@catalog` |  |
| [`facts/practice/write.js`](../facts/practice/write.js) | what the sample shops share: a team with PINs, numbers that look like chance, and the way their days get onto an empty hub (facts/practice/shop.js, sale.js) | `@demo` `@hub` `@fact` | 4 |
| [`facts/print/escpos.js`](../facts/print/escpos.js) | THE LANGUAGE OF RECEIPT PRINTERS (facts/print/escpos.js): a page (facts/modules/paper.js) as the bytes nearly every kitchen and receipt printer knows, ESC/POS | `@print` `@station` | 5 |
| [`facts/print/hub.js`](../facts/print/hub.js) | THE PRINT HUB (facts/print/hub.js): one computer in the restaurant that every printer hangs on | `@print` `@station` `@startup` | 13 |
| [`facts/print/send.js`](../facts/print/send.js) | GETTING IT ONTO PAPER (facts/print/send.js) | `@print` `@station` | 4 |
| [`facts/server.js`](../facts/server.js) | THE FACTS HUB ON THE WIRE: enrol a device, take its facts, hand out what is new, say it is alive | `@fact` `@hub` | 18 |
| [`facts/station/crypto-shim.js`](../facts/station/crypto-shim.js) *(imported)* | the two things the engine asks of Node's crypto, for a browser; its SHA-256 must equal Node's byte for byte | `@fact` `@chrome` | 4 |
| [`facts/station/record.js`](../facts/station/record.js) *(imported)* | a fact recorded under the person who authorised it, a refusal said and never thrown; a kit's facts recorded, then sent | `@fact` `@employee` `@station` | 2 |
| [`facts/station/views.js`](../facts/station/views.js) *(imported)* | each aggregate's answer over the whole log, worked out once per new fact through its follower; the screen check; fresh top-level lists | `@fold` `@render` `@station` | 10 |
| [`facts/store.js`](../facts/store.js) | WHAT A STORE'S HUB HAS MORE THAN ANOTHER: it keeps the pictures of the goods, and it hands out the public shop's pages with the words a search engine and a shared link need already in them… | `@fact` `@hub` `@catalog` `@media` | 5 |
| [`facts/store/browser.js`](../facts/store/browser.js) *(imported)* | a tablet's journal in IndexedDB behind the station's synchronous store: one ordered write queue, a tab lease that fails closed, nothing written out of order | `@storage` `@sync` `@station` | 11 |
| [`facts/sync/http.js`](../facts/sync/http.js) *(imported)* | a station talks to the hub over HTTP(S): the device token rides in the body and a header, never the URL, and a network failure loses nothing | `@sync` `@hub` | 5 |
| [`facts/sync/sync.js`](../facts/sync/sync.js) *(imported)* | a station's log replicated through the hub: commit what I owe, pull what I lack in order, re-offer what a new or forgetful hub lost; a failure loses nothing attach(station, hub) wire commit to the hub… | `@sync` `@hub` `@fact` | 10 |

## The first hub, its backups and payments

The original sync hub (whole records) and the programs around it.

| File | What it is for | Keywords | Functions |
|---|---|---|---|
| [`backup-verify.js`](../backup-verify.js) | prove the newest backup restores to a sound shop: decrypt it, count it against the live data, check its rules, and publish the result with its age | `@backup` `@audit` | 4 |
| [`backup.js`](../backup.js) | an encrypted snapshot of a shop's data that proves itself when opened: a wrong passphrase or one changed byte is refused, never restored as garbage | `@backup` `@storage` | 3 |
| [`check-invariants.js`](../check-invariants.js) | read-only rules over a shop's data (numbers used twice, lines with no price); the exit code is the count, so it can gate a deploy | `@invariant` `@audit` | 2 |
| [`hub-guard.js`](../hub-guard.js) | THE GUARD AT THE HUB'S DOOR: judges what a device sends before it is kept, by what would really change on file | `@hub` `@permission` `@money` `@validate` | 14 |
| [`hub-notices.js`](../hub-notices.js) | WHAT THE HUB TELLS THE SHOP: a short list of things a person should look at, when the last good copy was made, and every register's activity log, one file a day | `@hub` `@watchdog` `@audit` `@storage` | 16 |
| [`hub-replay.js`](../hub-replay.js) | rebuild the hub's data exactly as it stood at any revision, from a full copy plus the change log | `@hub` `@archive` | 3 |
| [`hub.js`](../hub.js) | the original hub: serves the app and keeps one shared copy of the orders and customers; it has no login, so it belongs on a private network | `@hub` `@sync` | 55 |
| [`payments/pay-server.js`](../payments/pay-server.js) | the payments service a merchant runs on their own server: charge, refund, void and terminal behind one small API; the processor's keys live only here | `@card` `@money` | 24 |

## Texts to customers

The shop's texts, sent by its server through its own Twilio account.

| File | What it is for | Keywords | Functions |
|---|---|---|---|
| [`texts/texts.js`](../texts/texts.js) | THE SHOP'S TEXTS: the hub sends them through the shop's own Twilio account, once each, and remembers what became of every one | `@sms` `@hub` `@port` | 26 |

## E-mails to customers

A store's e-mails about its orders, sent by its server through its own account at a mail company.

| File | What it is for | Keywords | Functions |
|---|---|---|---|
| [`mails/mails.js`](../mails/mails.js) | THE SHOP'S E-MAILS (mails/mails.js): the hub sends them through the shop's own account at a mail company, once each, and remembers what became of every one | `@hub` `@port` `@customer` | 19 |
| [`mails/smtp.js`](../mails/smtp.js) | ONE E-MAIL, HANDED TO THE SHOP'S MAIL COMPANY (mails/smtp.js): it writes the letter as mail programs read it, and speaks SMTP, which every mail company understands, so a shop is tied to none | `@hub` `@port` | 7 |

## The auction house

Check-in, clerk, cashier, pick-up and office on sale day, on the house's own hub, with the restaurant's shell and money boxes.

| File | What it is for | Keywords | Functions |
|---|---|---|---|
| [`packs/auction/house/books.js`](../packs/auction/house/books.js) | THE BOOKS OF A SALE (packs/auction/house/books.js): each buyer's bill, each seller's statement and the whole sale, worked out from what was written down (facts/modules/sale.js, lots.js, checks.js) with the… | `@money` `@auction` `@report` | 18 |
| [`packs/auction/house/cashier.js`](../packs/auction/house/cashier.js) | THE CASHIER (packs/auction/house/cashier.js): a buyer's bill, and the money for it | `@auction` `@money` `@screen` | 5 |
| [`packs/auction/house/checkin.js`](../packs/auction/house/checkin.js) | CHECK-IN (packs/auction/house/checkin.js): a person gets a number for this sale | `@auction` `@customer` `@screen` | 1 |
| [`packs/auction/house/clerk.js`](../packs/auction/house/clerk.js) | THE CLERK (packs/auction/house/clerk.js): lot, price, number, Enter | `@auction` `@screen` `@money` | 12 |
| [`packs/auction/house/door.js`](../packs/auction/house/door.js) | PICK-UP (packs/auction/house/door.js): what a buyer may carry away | `@auction` `@screen` `@order` | 1 |
| [`packs/auction/house/ground.js`](../packs/auction/house/ground.js) | THE AUCTION'S GROUND (packs/auction/house/ground.js): which sale this device works on, and the sale's books kept at hand | `@auction` `@screen` `@station` | 2 |
| [`packs/auction/house/index.html`](../packs/auction/house/index.html) | a sale day from start to finish on one page: check-in, clerk, cashier, pick-up and the office | `@auction` `@screen` |  |
| [`packs/auction/house/kind.js`](../packs/auction/house/kind.js) | what is the auction's own on the page ground it shares with the restaurant (packs/restaurant/shop.js): its key on this device, its store, its name and its parts (packs/auction/house/kind.js) | `@auction` `@station` |  |
| [`packs/auction/house/lots.js`](../packs/auction/house/lots.js) | THE LOTS OF A SALE (packs/auction/house/lots.js): added one by one or brought in from a list, with who sells each | `@auction` `@catalog` `@import` `@screen` | 4 |
| [`packs/auction/house/office.js`](../packs/auction/house/office.js) | THE OFFICE OF AN AUCTION (packs/auction/house/office.js): the sums of the sale, the sale's own terms, drawers, the team and the house | `@auction` `@screen` `@settings` `@report` | 3 |
| [`packs/auction/house/sellers.js`](../packs/auction/house/sellers.js) | THE SELLERS (packs/auction/house/sellers.js): who brought what, what the house takes, what was spent for them, and the money they got | `@auction` `@money` `@screen` | 3 |
| [`packs/auction/house/sheets.js`](../packs/auction/house/sheets.js) | PAPER FOR AN AUCTION (packs/auction/house/sheets.js): the bid card, a buyer's bill, a seller's statement and the sums of the sale, on letter paper through the browser, so any printer this computer knows will do | `@auction` `@print` `@receipt` | 3 |
| [`packs/auction/house/sw.js`](../packs/auction/house/sw.js) | the auction's page without a connection: the same small program as the restaurant's (packs/restaurant/sw.js), with a copy of its own | `@startup` `@storage` `@station` |  |
| [`packs/auction/practice/kind.js`](../packs/auction/practice/kind.js) | the practice auction (auction-demo.html): its three screens, a sale day from the first bidder to the last seller, and its words, for the page around them (packs/restaurant/practice/shell.js) | `@demo` `@website` `@auction` |  |

## The store

Counter, website, online orders, returns, goods and office, on the store's own hub, with the restaurant's shell and money boxes.

| File | What it is for | Keywords | Functions |
|---|---|---|---|
| [`packs/store/address.js`](../packs/store/address.js) | SENT HOME, OR PICKED UP (packs/store/address.js): the part of the basket where a shopper picks which, types an address and sees what sending costs | `@order` `@customer` `@money` `@tax` `@screen` | 10 |
| [`packs/store/back.js`](../packs/store/back.js) | PAST SALES, AND WHAT IS BROUGHT BACK (packs/store/back.js): a sale is found by its number, its name, or a thing on it; the receipt again; and returns: which things, whether they can be sold again, a… | `@order` `@refund` `@screen` | 4 |
| [`packs/store/counter.js`](../packs/store/counter.js) | THE COUNTER OF A STORE (packs/store/counter.js): scan a thing or tap it, see what it comes to, take the money | `@order` `@screen` | 9 |
| [`packs/store/goods.js`](../packs/store/goods.js) | THE GOODS OF A STORE (packs/store/goods.js): what there is, how many, pictures, sizes and colors, what came in and what the shelf really holds | `@catalog` `@inventory` `@media` `@screen` | 7 |
| [`packs/store/import.js`](../packs/store/import.js) | A LIST OF GOODS BROUGHT IN (packs/store/import.js): a spreadsheet saved as CSV, or the list another store program gives out (Shopify, Square, WooCommerce and others) | `@import` `@catalog` `@screen` | 9 |
| [`packs/store/index.html`](../packs/store/index.html) | a store on one page: the counter, orders from the website, past sales and returns, the goods and the office | `@catalog` `@screen` |  |
| [`packs/store/kind.js`](../packs/store/kind.js) | what is a store's own on the page ground it shares with the restaurant (packs/restaurant/shop.js): its key on this device, its store, its name, its parts and its words (packs/store/kind.js) | `@catalog` `@station` |  |
| [`packs/store/mail.js`](../packs/store/mail.js) | E-MAILS TO CUSTOMERS, on the staff's screens (packs/store/mail.js): whether they go out, to which of the store's own addresses the answers come, one to try it, and what became of the ones about an order | `@customer` `@settings` `@screen` | 2 |
| [`packs/store/office.js`](../packs/store/office.js) | THE OFFICE OF A STORE (packs/store/office.js): the sums of the day, the website, prices for certain days, who works when, the team, printers and the store's own name and tax | `@screen` `@settings` `@report` | 1 |
| [`packs/store/orders.js`](../packs/store/orders.js) | ORDERS FROM THE WEBSITE (packs/store/orders.js): who waits, what to take off the shelf for them, word to them that it is ready, and handing it over | `@order` `@screen` | 15 |
| [`packs/store/practice/kind.js`](../packs/store/practice/kind.js) | the practice store (store-demo.html): its counter, the screen where online orders are got ready, and a customer's phone; the way of one order from start to finish, and its words, for the page around them… | `@demo` `@website` `@catalog` |  |
| [`packs/store/ship.js`](../packs/store/ship.js) | SENDING ORDERS (packs/store/ship.js): the address and the slip for a parcel, that it is on its way and with which number, what sending costs and to which states, and the sales tax by the place it is owed to | `@order` `@customer` `@settings` `@tax` `@screen` | 7 |
| [`packs/store/shop.html`](../packs/store/shop.html) | the store's public page: what there is, one thing by itself, the basket, and what became of an order (packs/store/shop.js) | `@catalog` `@order` `@screen` |  |
| [`packs/store/shop.js`](../packs/store/shop.js) | the store's public page (packs/store/shop.js): look around, look at one thing, fill a basket, order it, and see what became of it | `@catalog` `@order` `@screen` | 38 |
| [`packs/store/sw.js`](../packs/store/sw.js) | the store's page without a connection: the same small program as the restaurant's (packs/restaurant/sw.js), with a copy of its own | `@startup` `@storage` `@station` |  |

## The auction pack: pages

Open one in a browser; each works on its own.

| File | What it is for | Keywords | Functions |
|---|---|---|---|
| [`packs/auction/auction-sheet.html`](../packs/auction/auction-sheet.html) | settlement sheet: type in a sale's lots and get buyer invoices and consignor statements with the math shown; nothing is saved | `@auction` `@money` `@report` | 14 |
| [`packs/auction/board.html`](../packs/auction/board.html) | opt-in form that turns a merchant's sales into a card-volume estimate and a referral; never asks for tax ids or bank details | `@office` `@crm` `@auction` | 9 |
| [`packs/auction/catalog.html`](../packs/auction/catalog.html) | clerk auction lots on many workstations through one hub, then export one HiBid upload and a photo checklist; works alone too | `@auction` `@catalog` `@sync` | 39 |
| [`packs/auction/crm.html`](../packs/auction/crm.html) | an element by its id | `@crm` `@search` | 17 |
| [`packs/auction/discover.html`](../packs/auction/discover.html) | self-hosted search across many auction sites' feeds; it only finds lots, and bidding stays on each owning site | `@auction` `@search` `@feed` | 9 |
| [`packs/auction/index.html`](../packs/auction/index.html) | front door to the auction demo, one card per working page in the order a sale and a referral move through them | `@auction` `@demo` `@nav` |  |
| [`packs/auction/pipeline.html`](../packs/auction/pipeline.html) | an element by its id | `@pipeline` `@search` | 11 |
| [`packs/auction/reconcile.html`](../packs/auction/reconcile.html) | an element by its id | `@reconcile` `@search` | 11 |
| [`packs/auction/site.html`](../packs/auction/site.html) | one auctioneer's own demo site: lists lots for bidders and search engines and produces the feed that shared search reads | `@auction` `@website` `@feed` | 10 |

## The auction pack: libraries

Plain rules with no screen, usable from a page or from Node.

| File | What it is for | Keywords | Functions |
|---|---|---|---|
| [`packs/auction/directory.js`](../packs/auction/directory.js) | the public list of auction sites that link to each other, so each one lifts the others in search | `@website` `@auction` | 13 |
| [`packs/auction/feemath.js`](../packs/auction/feemath.js) | owns every auction money number; refuses any input it cannot compute exactly | `@money` `@price` `@tax` `@invariant` | 54 |
| [`packs/auction/hibid.js`](../packs/auction/hibid.js) | lots in and out of HiBid and Auction Flex as CSV, whatever each template calls its columns | `@auction` `@import` | 17 |
| [`packs/auction/sitegen.js`](../packs/auction/sitegen.js) | a plain page for every lot, plus the index and site map, so a search engine sees an auction before it closes | `@website` `@seo` `@auction` | 24 |

## The restaurant

Register, handheld, kitchen screen and office, on the shop's own hub.

| File | What it is for | Keywords | Functions |
|---|---|---|---|
| [`packs/restaurant/amounts.js`](../packs/restaurant/amounts.js) | amounts as people write and read them: 12.5, 1/2, 1 1/2, 4 oz of what is kept by the pound, 1 lb 4 oz, 2 dozen (packs/restaurant/amounts.js) | `@inventory` `@parse` | 2 |
| [`packs/restaurant/bill.html`](../packs/restaurant/bill.html) | a guest's bill on their own phone, opened by the link they were given, and paid there (packs/restaurant/bill.js) | `@card` `@money` `@screen` |  |
| [`packs/restaurant/bill.js`](../packs/restaurant/bill.js) | a guest's bill on their own phone (packs/restaurant/bill.js): what is on it, what is left, and paying it with a card | `@card` `@money` `@screen` | 8 |
| [`packs/restaurant/bring.js`](../packs/restaurant/bring.js) | a whole menu in at once, from text somebody typed or from a spreadsheet, and out again as the same text (packs/restaurant/bring.js) | `@import` `@catalog` `@screen` |  |
| [`packs/restaurant/cardform.js`](../packs/restaurant/cardform.js) | a card that is typed in (packs/restaurant/cardform.js): the tip, the card company's own field, and one button | `@card` `@money` `@screen` | 5 |
| [`packs/restaurant/day.js`](../packs/restaurant/day.js) | the office's first page: what was sold and paid on a day or in a week, by hour, item and person, and the cash drawers (packs/restaurant/day.js) | `@report` `@money` `@screen` | 9 |
| [`packs/restaurant/deals.js`](../packs/restaurant/deals.js) | less than the usual price: a discount on a whole check, and prices for certain hours, like happy hour (packs/restaurant/deals.js) | `@money` `@catalog` `@screen` | 2 |
| [`packs/restaurant/floor.js`](../packs/restaurant/floor.js) | the floor: a map of the tables with what stands on them, who is waiting, and setting the map up (packs/restaurant/floor.js) | `@floor` `@screen` | 5 |
| [`packs/restaurant/giftlist.js`](../packs/restaurant/giftlist.js) | THE OFFICE'S PAGE OF GIFT CARDS (packs/restaurant/giftlist.js): what is owed on all of them, each with its history, a card without a sale, a lost card, and the cards of the system there was before | `@money` `@card` `@settings` `@screen` | 5 |
| [`packs/restaurant/gifts.js`](../packs/restaurant/gifts.js) | GIFT CARDS AT THE REGISTER (packs/restaurant/gifts.js): selling one on a check, handing it out once it is paid, paying with one, and giving money back onto one | `@money` `@card` `@screen` | 12 |
| [`packs/restaurant/hours.js`](../packs/restaurant/hours.js) | the hours for payday: a week, each person's shifts on the clock, a forgotten punch put right, a list for whoever does the wages; and on a person's own page what was changed of theirs, to say yes or no to… | `@timeclock` `@payroll` `@screen` | 7 |
| [`packs/restaurant/index.html`](../packs/restaurant/index.html) | the restaurant's register, handheld, kitchen screen and office in one page | `@screen` `@order` |  |
| [`packs/restaurant/intake.js`](../packs/restaurant/intake.js) | writing down what happens to the stock: a count, a delivery, what is thrown away, and taking one back (packs/restaurant/intake.js) | `@inventory` `@input` | 10 |
| [`packs/restaurant/kitchen.js`](../packs/restaurant/kitchen.js) | the kitchen's screen: what to make, oldest first, one tap when it is done (packs/restaurant/kitchen.js) | `@station` `@order` `@screen` |  |
| [`packs/restaurant/link.js`](../packs/restaurant/link.js) | a check paid on the guest's own phone: a link to that one check, as a code to scan at the table or as a text (packs/restaurant/link.js) | `@card` `@sms` `@screen` | 3 |
| [`packs/restaurant/lists.js`](../packs/restaurant/lists.js) | what many dishes share: lists of answers like the dressings, the hours things are served, and what ran out today (packs/restaurant/lists.js) | `@catalog` `@screen` | 4 |
| [`packs/restaurant/me.js`](../packs/restaurant/me.js) | a person's own page: on and off the clock, their shifts, shifts to pick up or give away, time off, and when they can work (packs/restaurant/me.js) | `@employee` `@schedule` `@timeclock` `@screen` | 4 |
| [`packs/restaurant/move.js`](../packs/restaurant/move.js) | dishes that go to another check: some of them onto a check of their own or somebody else's, or all of them when two tables become one (packs/restaurant/move.js) | `@order` `@screen` | 3 |
| [`packs/restaurant/office.js`](../packs/restaurant/office.js) | the office's parts, the menu, what is sold out, the team, the name and the tax (packs/restaurant/office.js) | `@screen` `@catalog` `@employee` `@settings` | 4 |
| [`packs/restaurant/offline.js`](../packs/restaurant/offline.js) | asks the browser to keep this page, so that it opens with no connection too (packs/restaurant/offline.js, sw.js) | `@startup` `@station` | 3 |
| [`packs/restaurant/online.js`](../packs/restaurant/online.js) | orders guests sent from their own phones (packs/restaurant/online.js): who waits for an answer, yes or no to it, and the office's page about when orders are taken, with the codes to print | `@order` `@screen` | 10 |
| [`packs/restaurant/order.html`](../packs/restaurant/order.html) | a guest's own page: the menu, their order, and what became of it (packs/restaurant/order.js) | `@order` `@screen` |  |
| [`packs/restaurant/order.js`](../packs/restaurant/order.js) | a guest orders from their own phone (packs/restaurant/order.js): the menu, what they picked, their name, and then what became of it | `@order` `@screen` | 23 |
| [`packs/restaurant/paper.js`](../packs/restaurant/paper.js) | what goes on paper: the bill, the receipt, and the kitchen's tickets on a device that stands beside a printer (packs/restaurant/paper.js) | `@print` `@receipt` `@station` | 5 |
| [`packs/restaurant/party.js`](../packs/restaurant/party.js) | large parties: a gratuity that is on the bill from so many guests on, set up in the office, changed on one check by a manager with a reason (packs/restaurant/party.js) | `@money` `@order` `@screen` |  |
| [`packs/restaurant/past.js`](../packs/restaurant/past.js) | old checks on a screen (packs/restaurant/past.js) | `@station` `@storage` `@report` | 12 |
| [`packs/restaurant/pay.js`](../packs/restaurant/pay.js) | taking money for a check, tips from the paper slips, and giving money back (packs/restaurant/pay.js) | `@money` `@card` `@screen` | 7 |
| [`packs/restaurant/practice-card.html`](../packs/restaurant/practice-card.html) | stands where the card company's own field stands on a real hub (packs/restaurant/cardform.js) | `@card` `@demo` | 1 |
| [`packs/restaurant/practice/kind.js`](../packs/restaurant/practice/kind.js) | the practice restaurant (restaurant-demo.html): its four screens, the way of one order from start to finish, and its words, for the page around them (shell.js) | `@demo` `@website` |  |
| [`packs/restaurant/practice/screen.js`](../packs/restaurant/practice/screen.js) | FIRST ON EVERY PAGE OF A PRACTICE SHOP (try.html, try-order.html, try-bill.html, packs/auction/house/try.html): it gives the shop's own program what it finds in a real one | `@demo` `@screen` | 4 |
| [`packs/restaurant/practice/shell.js`](../packs/restaurant/practice/shell.js) | THE PAGE AROUND A PRACTICE SHOP (restaurant-demo.html, auction-demo.html, store-demo.html): pretend screens around one real hub, all in this page | `@demo` `@website` `@screen` | 21 |
| [`packs/restaurant/printers.js`](../packs/restaurant/printers.js) | THE PRINTERS OF THE HOUSE (packs/restaurant/printers.js): every one hangs on the print hub (facts/print/), and any screen can use any of them | `@print` `@station` `@screen` | 7 |
| [`packs/restaurant/qr.js`](../packs/restaurant/qr.js) | a square code a phone's camera reads (a QR code), drawn here so that no picture service hears of it (packs/restaurant/qr.js): up to 106 bytes, and it still reads with some of it scratched off | `@print` `@render` | 6 |
| [`packs/restaurant/reader.js`](../packs/restaurant/reader.js) | a card on a reader the hub talks to: the guest picks the tip, the hub wakes the reader, and this screen only shows what the hub says became of it (packs/restaurant/reader.js) | `@card` `@money` `@screen` | 6 |
| [`packs/restaurant/recipes.js`](../packs/restaurant/recipes.js) | setting the shelf up: what the kitchen buys, and what each dish and each choice on it uses (packs/restaurant/recipes.js) | `@inventory` `@catalog` `@screen` | 5 |
| [`packs/restaurant/register.js`](../packs/restaurant/register.js) | the checks on the floor, ringing an order and sending it (packs/restaurant/register.js) | `@order` `@screen` | 14 |
| [`packs/restaurant/shelf.js`](../packs/restaurant/shelf.js) | the shelf: what there should be, what to order, and what the week's food cost (packs/restaurant/shelf.js) | `@inventory` `@screen` `@report` | 3 |
| [`packs/restaurant/shop.js`](../packs/restaurant/shop.js) | THE RESTAURANT PAGE'S GROUND: this device on the shop's hub, who is signed in, one door for writing a fact, and drawing (packs/restaurant/shop.js) | `@station` `@fact` `@screen` | 5 |
| [`packs/restaurant/slips.js`](../packs/restaurant/slips.js) | the card first, the tip afterwards: the reader holds the money of the check, the guest writes a tip on the slip, somebody types it in here, and the hub takes both together at closing… | `@card` `@money` `@receipt` `@screen` | 5 |
| [`packs/restaurant/sw.js`](../packs/restaurant/sw.js) | THE PAGE WITHOUT A CONNECTION (packs/restaurant/sw.js): a small program the browser keeps beside the register's page | `@startup` `@storage` `@station` | 4 |
| [`packs/restaurant/taxes.js`](../packs/restaurant/taxes.js) | taxes of their own beside the sales tax, like one on mixed drinks or a city's on prepared food: their rate, the parts of the menu they are on, and what they come to (packs/restaurant/taxes.js) | `@tax` `@settings` `@screen` | 1 |
| [`packs/restaurant/tips.js`](../packs/restaurant/tips.js) | tips by person: what each took, what goes into the pool and out of it, a day closed for good, and what each person sees of their own (packs/restaurant/tips.js) | `@money` `@payroll` `@screen` | 6 |
| [`packs/restaurant/typed.js`](../packs/restaurant/typed.js) | a card somebody working types in at the register, for a guest whose card cannot be tapped or put in a reader, or who is on the phone (packs/restaurant/typed.js) | `@card` `@money` `@screen` | 13 |
| [`packs/restaurant/typing.js`](../packs/restaurant/typing.js) | TYPING THAT A REDRAW NEVER TAKES AWAY (packs/restaurant/typing.js), for the shops whose pages have fields in them all day: an auction and a store | `@screen` `@input` |  |
| [`packs/restaurant/week.js`](../packs/restaurant/week.js) | the planner's week: who works when, what it costs beside what is usually sold, what people ask for, and publishing (packs/restaurant/week.js) | `@schedule` `@employee` `@screen` `@payroll` | 4 |

## Shared libraries

Used by more than one page.

| File | What it is for | Keywords | Functions |
|---|---|---|---|
| [`packs/shared/book.js`](../packs/shared/book.js) | the merchant book the three office screens read: this browser's own, or the office hub's last copy; neither ever overwrites the other | `@crm` `@storage` | 8 |
| [`packs/shared/crm.js`](../packs/shared/crm.js) | the merchant record and the only ways to change it: add, move through the stages with a dated history, note, search | `@crm` `@office` | 15 |
| [`packs/shared/feed.js`](../packs/shared/feed.js) | the Open Auction Feed: strict when it writes a site's own feed, forgiving when it reads somebody else's | `@feed` `@auction` | 13 |
| [`packs/shared/import.js`](../packs/shared/import.js) | bring another system's export in: guess which column is which, let a person correct it, then clean and check every row | `@import` `@switch` | 14 |
| [`packs/shared/lead.js`](../packs/shared/lead.js) | one merchant's opt-in made ready to register: who they are, the volume estimate, and which partner referred them | `@pipeline` `@office` | 11 |
| [`packs/shared/office.js`](../packs/shared/office.js) | the connection that makes the merchant book one book on every office computer | `@office` `@sync` `@crm` | 14 |
| [`packs/shared/pipeline.js`](../packs/shared/pipeline.js) | every merchant rolled up for the office: how many at each stage, how much card volume, and where they came from | `@pipeline` `@report` | 5 |
| [`packs/shared/reconcile.js`](../packs/shared/reconcile.js) | read the processor's statement and let it alone decide who is verified; reports actual against estimate, and who is missing | `@reconcile` `@money` | 12 |
| [`packs/shared/submit.js`](../packs/shared/submit.js) | the written registration that stakes a referral: a dated document and a reference, whichever way it is then delivered | `@pipeline` `@docs` | 13 |
| [`packs/shared/volume.js`](../packs/shared/volume.js) | a site's own past sales turned into a monthly card volume, with every assumption named in the answer | `@pipeline` `@money` | 6 |

## Setting up a server

Run once on a shop's own server, and the page its screens open first.

| File | What it is for | Keywords | Functions |
|---|---|---|---|
| [`deploy/server/trust.html`](../deploy/server/trust.html) | the page at http://&lt;the computer on site>: how each screen learns to trust that computer, once (deploy/server/restaurant.sh puts the address in) | `@deploy` `@screen` |  |

## The public site

The home page and one page per trade.

| File | What it is for | Keywords | Functions |
|---|---|---|---|
| [`auction-demo.html`](../auction-demo.html) | the practice auction: the real auction program with a made-up house and a sale that is half over, for anybody to try (packs/auction/practice/, facts/practice/) | `@website` `@seo` `@demo` |  |
| [`auction-software.html`](../auction-software.html) | the public page for the auction house: a sale day on one record, the practice auction to try, what it costs and what it cannot do | `@website` `@seo` `@auction` |  |
| [`built-with-claude.html`](../built-with-claude.html) | public article on how a real shop changes its live point of sale by asking Claude, with the safety rails and limits | `@website` `@seo` | 2 |
| [`contact.html`](../contact.html) | the public contact page: a form that writes the visitor's own email, and what happens to a card-processing question | `@website` `@seo` | 7 |
| [`dry-cleaner.html`](../dry-cleaner.html) | the public page for one trade (Dry Cleaner), opening the builder with that trade loaded; written by tools/gen-landing.js, so edit it there | `@website` `@seo` |  |
| [`dry-cleaning-software.html`](../dry-cleaning-software.html) | the public page for dry-cleaner-pos: the free system for several computers, a plant and a route; what it costs, what it cannot do, and which free version fits which shop | `@website` `@seo` |  |
| [`index.html`](../index.html) | the public home page: what the project is, the trades it covers, and links into the builder and demo | `@website` `@seo` | 2 |
| [`jewelry.html`](../jewelry.html) | the public page for one trade (Jewelry Store), opening the builder with that trade loaded; written by tools/gen-landing.js, so edit it there | `@website` `@seo` |  |
| [`laundromat.html`](../laundromat.html) | the public page for one trade (Laundromat), opening the builder with that trade loaded; written by tools/gen-landing.js, so edit it there | `@website` `@seo` |  |
| [`online-store.html`](../online-store.html) | the page about the online store and its counter (packs/store/) | `@website` `@seo` |  |
| [`repair-shop.html`](../repair-shop.html) | the public page for one trade (Repair Shop), opening the builder with that trade loaded; written by tools/gen-landing.js, so edit it there | `@website` `@seo` |  |
| [`restaurant-demo.html`](../restaurant-demo.html) | the practice restaurant: the real restaurant program with a made-up restaurant, for anybody to try (packs/restaurant/practice/, facts/practice/) | `@website` `@seo` `@demo` |  |
| [`restaurant.html`](../restaurant.html) | the public page for one trade (Restaurant), opening the builder with that trade loaded; written by tools/gen-landing.js, so edit it there | `@website` `@seo` |  |
| [`retail.html`](../retail.html) | the public page for one trade (Retail Store), opening the builder with that trade loaded; written by tools/gen-landing.js, so edit it there | `@website` `@seo` |  |
| [`salon.html`](../salon.html) | the public page for one trade (Salon & Spa), opening the builder with that trade loaded; written by tools/gen-landing.js, so edit it there | `@website` `@seo` |  |
| [`store-demo.html`](../store-demo.html) | the practice store: the real store program with made-up goods, for anybody to try (packs/store/practice/, facts/practice/) | `@website` `@seo` `@demo` |  |

## Tools

Run by a person or by the build, never by a shop.

| File | What it is for | Keywords | Functions |
|---|---|---|---|
| [`build.js`](../build.js) | make the one-file builder: the engine and the facts bundle packed inside it, so it works with no server | `@build` `@builder` |  |
| [`run-tests.js`](../run-tests.js) | run every proof in tests/ one after another; the exit code says whether all passed | `@proof` `@audit` | 2 |
| [`tools/add-device.js`](../tools/add-device.js) | add one of the shop's devices: asks the hub for its key and prints the one link that connects it | `@hub` `@station` `@identity` |  |
| [`tools/check-count.js`](../tools/check-count.js) | loaded into each test by run-tests.js: counts what the test says it checked, and whether it came to its own end | `@proof` `@audit` | 2 |
| [`tools/check-shop.js`](../tools/check-shop.js) | checks one shop's file before anybody sells with it: does the program in it run, and can the settings be right? | `@validate` `@settings` `@build` | 2 |
| [`tools/code-index.js`](../tools/code-index.js) | send money back on the tender it came in on; refuses more than was taken *\/ > function refund(order, cents) { … } The keywords come from the closed list below: @card beside @cards would split a search in… | `@money` `@refund` | 15 |
| [`tools/copy-shop.js`](../tools/copy-shop.js) | one complete, checked copy of a shop's data while the server keeps running: the facts database, the orders, the pictures and the texts | `@backup` `@storage` | 7 |
| [`tools/gen-landing.js`](../tools/gen-landing.js) | writes the public page for each trade; add a trade to the list and run it again | `@website` `@seo` `@build` | 8 |
| [`tools/import-facts.js`](../tools/import-facts.js) | brings the facts engine into facts/ from the private exporter's output, exactly as its manifest lists, and checks that facts/ still matches what was brought in. usage: node tools/import-facts.js &lt;export… | `@fact` `@import` | 8 |
| [`tools/indexnow.js`](../tools/indexnow.js) | tell IndexNow search engines (Bing, Yandex, Seznam, Naver…) which pages changed, so they re-read them now instead of whenever they next crawl | `@seo` `@website` | 2 |
| [`tools/mail-account.js`](../tools/mail-account.js) | A STORE'S ACCOUNT AT A MAIL COMPANY, asked for in the owner's own terminal ("bash deploy/server/store.sh mail"): the five things that company gives, tried at once, and written into the server's settings… | `@deploy` `@settings` `@customer` | 3 |
| [`tools/parts.js`](../tools/parts.js) | the register and the builder in small pieces: src/pos/ joined in order is pos.html, src/builder/ is builder.html | `@build` `@docs` | 12 |
| [`tools/persona-templates.wf.js`](../tools/persona-templates.wf.js) | an agent workflow that has invented shop owners each design a POS, then checks which designs are ready to be starter templates | `@template` `@builder` |  |
| [`tools/restaurant-data.js`](../tools/restaurant-data.js) | THE RESTAURANT'S DATA FOLDER, when a copy goes in, out or away (tools/restaurant-data.js). deploy/server/restaurant.sh calls it | `@backup` `@storage` `@deploy` | 20 |
| [`tools/sample-shop.js`](../tools/sample-shop.js) | write a made-up shop's file for several computers, to try a server with before a real shop is on it | `@builder` `@proof` `@deploy` | 1 |
| [`tools/stop-list.js`](../tools/stop-list.js) | load the people who told an old texting system STOP, so this one never texts them | `@sms` `@import` `@permission` | 1 |
| [`tools/try-flow.js`](../tools/try-flow.js) | try a settings file in the real engine: does it load with no console errors, and can it ring up a sale | `@builder` `@audit` | 1 |
| [`tools/try-shop.js`](../tools/try-shop.js) | try a running server the way a shop would use it, with made-up orders: strangers refused, two devices sharing, their own ticket numbers, a lost tablet shut off | `@hub` `@proof` `@deploy` | 3 |
| [`tools/try-version.js`](../tools/try-version.js) | start this version of the server on a throwaway copy of the shop's newest copy, and check that every order, payment and customer comes through, before it touches the real data | `@deploy` `@backup` `@proof` | 8 |
| [`tools/validate-cardconnect.js`](../tools/validate-cardconnect.js) | run the processor's whole validation list against the TEST system and print every reference number their form asks for | `@card` `@install` | 14 |
| [`tools/version.js`](../tools/version.js) | the register's version number goes up whenever pos.html changes, so two files that differ never say the same number | `@build` `@audit` | 2 |

## The addresses each server answers

| Server | Addresses |
|---|---|
| [`facts/server.js`](../facts/server.js) | `/api/attention` · `/api/crash` · `/api/db` · `/api/log` · `/app/…` · `/v2/admin/copy` · `/v2/admin/enroll` · `/v2/admin/stop` · `/v2/admin/watch` · `/v2/good/…` · `/v2/health` · `/v2/help` · `/v2/mail` · `/v2/menu` · `/v2/order` · `/v2/order-state` · `/v2/past` · `/v2/pay` · `/v2/pay-state` · `/v2/photo` · `/v2/pin-grant` · `/v2/pull` · `/v2/receive` · `/v2/text` · `/v2/text-status` · `/v2/twilio/reply` · `/v2/twilio/status` |
| [`hub.js`](../hub.js) | `/api/attention` · `/api/blob/…` · `/api/crash` · `/api/db` · `/api/health` · `/api/log` · `/api/numbers` · `/api/verify` |
| [`payments/pay-server.js`](../payments/pay-server.js) | `/charge` · `/health` · `/inquire/…` · `/refund` · `/terminal/charge` · `/terminal/connect` · `/tokenizer` · `/void` |

## The proofs, by subject

Each one runs alone (`node tests/<name>.js`); `node run-tests.js` runs everything in `tests/`.

| Subject | Proof | What it proves |
|---|---|---|
| **ar** | [`house-account.js`](../tests/house-account.js) | a sale charged to a house account counts as owed, not collected; a part payment lowers the balance and the final one clears it |
| **assemble** | [`assembly.js`](../tests/assembly.js) | an order cannot leave assembly until every piece counted in is counted out, and pieces over the bag limit split into a second bag |
| **auction** | [`auction-board.js`](../tests/auction-board.js) | the boarding form (packs/auction/board.html) over lead.js + volume.js |
|  | [`auction-book.js`](../tests/auction-book.js) | the shared merchant book (pack: auction, unit A8): the proofs |
|  | [`auction-catalog.js`](../tests/auction-catalog.js) | the auction catalog page (packs/auction/catalog.html): the "one paid HiBid account, unlimited free workstations" workflow, end to end |
|  | [`auction-crm-screen.js`](../tests/auction-crm-screen.js) | the merchant CRM screen (packs/auction/crm.html) over crm.js + pipeline.js |
|  | [`auction-crm.js`](../tests/auction-crm.js) | the merchant book keeps a dated trail of every stage and note, and refuses a nameless or volume-less record, an unknown stage or an empty note |
|  | [`auction-dashboard.js`](../tests/auction-dashboard.js) | the pipeline dashboard (packs/auction/pipeline.html) over pipeline.js |
|  | [`auction-day.js`](../tests/auction-day.js) | A SALE DAY (packs/auction/house/) on a real hub, from nothing to the last seller paid, across a counter, a clerk's screen and a phone at the door: a list brought in, numbers given, lots written down by… |
|  | [`auction-directory.js`](../tests/auction-directory.js) | the site directory throws on our own bad url but only drops a bad entry in untrusted data, never links a site to itself, and escapes its cross-links |
|  | [`auction-discover.js`](../tests/auction-discover.js) | the discovery page (packs/auction/discover.html) over the feed library |
|  | [`auction-facts-catalog.js`](../tests/auction-facts-catalog.js) | the auction catalog page (packs/auction/catalog.html) in FACTS MODE (v2): two independent workstations, each enrolled with its own key, share one live catalog through the facts hub (facts/server.js --with-blob) |
|  | [`auction-feed.js`](../tests/auction-feed.js) | feeds merge by host and lot number with the newest winning, a hostile feed never crashes a page, and only the hub's list can mark a site verified |
|  | [`auction-feemath.js`](../tests/auction-feemath.js) | commission, fees, premium and tax to the cent, each rule with a broken copy that must fail; forgiveness is not payment and guesses are refused |
|  | [`auction-hard.js`](../tests/auction-hard.js) | A SALE DAY THAT GOES WRONG (packs/auction/house/): two clerks sell one lot, a clerk's line is cut and the page is opened again without it, two desks and two cashiers at the same moment, a lot in question, a… |
|  | [`auction-index.js`](../tests/auction-index.js) | the demo index (packs/auction/index.html) is a working front door |
|  | [`auction-lead.js`](../tests/auction-lead.js) | a referral is refused without a partner, name or volume forecast, never carries SSN, EIN or bank data, and is stamped with a date when submitted |
|  | [`auction-mistakes.js`](../tests/auction-mistakes.js) | WHAT GOES WRONG AT A SALE, on real screens: a double tap, a slip in a correction, the wrong seller, lists as spreadsheets and bidding sites write them, two desks that hand the same money back, another sale… |
|  | [`auction-office-hub.js`](../tests/auction-office-hub.js) | ONE MERCHANT BOOK ON EVERY OFFICE COMPUTER: crm.html, pipeline.html and reconcile.html over packs/shared/office.js and a REAL office hub (node facts/server.js --office, its own process, serving the screens… |
|  | [`auction-pipeline.js`](../tests/auction-pipeline.js) | referrals roll up by stage and source with won volume and conversion; bad records are skipped and counted, never crash the board |
|  | [`auction-reconcile-screen.js`](../tests/auction-reconcile-screen.js) | the settlement reconciliation screen (packs/auction/reconcile.html) over the reconcile library |
|  | [`auction-reconcile.js`](../tests/auction-reconcile.js) | only a recent matching settlement marks a site verified, never its own claim; the residual is read off the statement and a missing merchant is flagged |
|  | [`auction-sheet.js`](../tests/auction-sheet.js) | the settlement sheet (packs/auction/auction-sheet.html) over the fee-math library |
|  | [`auction-site.js`](../tests/auction-site.js) | the publisher site (packs/auction/site.html) over the feed library |
|  | [`auction-sitegen.js`](../tests/auction-sitegen.js) | each lot becomes a crawlable page at a stable address, a sold lot stays up as sold and in the sitemap, and hostile lot text cannot break out as script |
|  | [`auction-submit.js`](../tests/auction-submit.js) | the written partner registration is dated and referenced, refuses a lead lacking partner, name or volume, and never leaks SSN, EIN or bank data |
|  | [`auction-unify.js`](../tests/auction-unify.js) | the three office screens are ONE system over the shared book (book.js). crm.html WRITES the merchant book; pipeline.html and reconcile.html READ it |
|  | [`auction-volume.js`](../tests/auction-volume.js) | the card-volume forecast matches hand-worked figures and shows its assumptions; it refuses to invent a sales cadence from a single sale |
|  | [`hibid.js`](../tests/hibid.js) | lot CSVs from any system map themselves, rows with no lot number are skipped, many stations' lots merge, and duplicates are flagged before upload |
|  | [`lib/auction-kit.js`](../tests/lib/auction-kit.js) | A SALE TO BREAK, on real screens (for tests/auction-mistakes.js): a hub, the desk of owner Ola (4821), staff Sam (6147), two bidders, two sellers and four lots |
| **audit** | [`planted-mistakes.js`](../tests/planted-mistakes.js) | PLANTED MISTAKES: five rules nothing watched (a break is not paid, the activity trail keeps 3000 lines, a voided expense stays on file, a first-day customer list never lands on real data, not any file is a… |
|  | [`publish-gate.js`](../tests/publish-gate.js) | THE WEBSITE CHANGES ONLY AFTER EVERY TEST PASSED on that very commit: read from the workflow files, with each way round it planted and caught |
|  | [`runner-honest.js`](../tests/runner-honest.js) | THE TEST RUN IS HONEST: run-tests.js does not take a test for passed when it is empty, checked nothing, stopped half way, checks less than it did before, or never ends |
| **backup** | [`backup-encrypt.js`](../tests/backup-encrypt.js) | an encrypted backup returns byte-identical; a wrong passphrase or one flipped byte throws instead of handing back a plausible wrong shop |
|  | [`backup-verify.js`](../tests/backup-verify.js) | a backup is restored and counted: half the customers gone, stale or undecryptable all fail, and one never verified reads as unknown, not good |
|  | [`backup.js`](../tests/backup.js) | the owner downloads the whole shop as JSON and CSV, merges customers back in from CSV, and restoring a backup replaces the data |
|  | [`lib/restore-cuts.js`](../tests/lib/restore-cuts.js) | A RESTORE THAT GOES WRONG TWICE: one file operation of put cannot be done, and then the power goes at any later one, also while it is being taken back |
|  | [`trusted-copies.js`](../tests/trusted-copies.js) | COPIES THAT CAN BE TRUSTED: an older copy put back is noticed and the registers send back what it lost; a copy much smaller than the last is refused and pushes nothing out; a missing orders file stops the… |
| **booking** | [`booking.js`](../tests/booking.js) | a customer, service, time and provider are booked, and check-in turns the booking into a live order ready to pay at the desk |
| **build** | [`facts/test/shards.js`](../facts/test/shards.js) | how the origin suite is split into parts that run side by side |
|  | [`build-stamp.js`](../tests/build-stamp.js) | every download carries its engine version and build details in the page and its guide file, and the running POS shows the version at setup |
|  | [`injection.js`](../tests/injection.js) | a downloaded POS opens as its own single business, with its branding and no demo picker, and runs an order end to end |
|  | [`single-pc.js`](../tests/single-pc.js) | the one-computer edition asks for nothing but its own file, from disk or served, never syncs, and its landing page states its limits |
|  | [`small-pieces.js`](../tests/small-pieces.js) | THE PROGRAM IN SMALL PIECES: pos.html and builder.html are exactly their pieces in src/, no piece is too big for one look, each says what it is and stands on its own, a change made on either side is never… |
| **builder** | [`builder-import.js`](../tests/builder-import.js) | the builder's "Bring your data" step (builder.html) wired to the shared import core (HubImport), plus the engine's first-run customer seed (pos.html seedFirstRun + window.CUSTOMPOS_SEED) |
|  | [`builder-timeclock.js`](../tests/builder-timeclock.js) | staff with PINs, a clock-in message, specials and a time clock station set in the builder all reach the downloaded POS, which runs in preview |
|  | [`builder.js`](../tests/builder.js) | pick a trade, name it, build: the download is the engine plus that flow, a guide file is written for the business, and the live preview really runs |
|  | [`deep-editor.js`](../tests/deep-editor.js) | items, prices, routing, flags, loyalty and a station checklist edited in the builder all land in the config, which still builds a running POS |
|  | [`floor-designer.js`](../tests/floor-designer.js) | tables added, edited and dragged on the builder's canvas are saved into the flow with their seats, section and position |
|  | [`guided.js`](../tests/guided.js) | the guided interview bakes the owner's own menu, team, manager role, refund gate, pooled tips and ready text into the download, with how-to-run advice |
|  | [`standalone-builder.js`](../tests/standalone-builder.js) | the self-contained builder opened from disk assembles and previews a working POS with no server, using the engine embedded in it |
|  | [`station-reorder.js`](../tests/station-reorder.js) | moving a workstation earlier in the builder changes its place in the generated flow, all the way to the front |
| **card** | [`card-said-yes.js`](../tests/card-said-yes.js) | PAID BY CARD MEANS THE CARD WAS CHARGED: the register asks what the card machine said, holds an order whose card answer is late, lost or for less, says when money has to go back on the machine, and sets the… |
|  | [`idempotent-charge.js`](../tests/idempotent-charge.js) | a double tap or retry with the same key returns the first tender and never charges twice; a genuinely new charge still goes through |
|  | [`pay-safety.js`](../tests/pay-safety.js) | against a stand-in processor: a lost answer is never called "not charged" unless that is certain, one key never charges twice, a part approval is never full payment, and no key means no service |
|  | [`pay-server.js`](../tests/pay-server.js) | the payments service refuses a charge without the key or a card token, and approves, declines, refunds, voids and looks up on the simulator |
|  | [`payments.js`](../tests/payments.js) | with no processor connected a card sale is recorded as a card tender with no invented approval or card number, and the order still closes |
|  | [`restaurant-cards.js`](../tests/restaurant-cards.js) | PAYING WITH A CARD READER, ON REAL SCREENS (packs/restaurant/reader.js, facts/cards/desk.js), with the practice reader: a tip and a payment, a decline, a card that covers half, a lost answer that is found… |
|  | [`restaurant-pay.js`](../tests/restaurant-pay.js) | A GUEST PAYS ON THEIR OWN PHONE, ON REAL SCREENS (packs/restaurant/link.js, bill.js, cardform.js, order.js), with the practice card: a link to a check, declined and then paid; an order paid when it is sent,… |
|  | [`restaurant-restored.js`](../tests/restaurant-restored.js) | A CARD ON ITS WAY WHEN SOMETHING GOES WRONG AROUND IT: the hub is put back from an older copy, once and twice, before the screen heard how the card ended; a clock that is wrong; and a guest's own page,… |
|  | [`restaurant-slips.js`](../tests/restaurant-slips.js) | THE CARD FIRST, THE TIP AFTERWARDS (packs/restaurant/slips.js, facts/cards/desk.js), on real screens with the practice reader: the card is held, the slip is printed, tips are typed in from it, a manager… |
|  | [`restaurant-typed.js`](../tests/restaurant-typed.js) | A CARD TYPED IN AT THE REGISTER, ON REAL SCREENS (packs/restaurant/typed.js), with the practice card: the card company's own field stands in the register's box, declined and then paid, an answer that is… |
| **catalog** | [`lib/store-kit.js`](../tests/lib/store-kit.js) | A STORE TO SELL IN, on real screens (for tests/store-*.js): a hub, the counter of owner Ola (4821) with staff Sam (6147), five things on the shelf (one in two sizes, one nobody counts), 10% tax, and a… |
|  | [`restaurant-menu.js`](../tests/restaurant-menu.js) | A REAL MENU, ON REAL SCREENS (packs/restaurant/bring.js, lists.js, register.js, order.js): a whole menu brought in from text, a dressing asked only after the salad, "No onion" in one tap, what ran out, what… |
|  | [`store-goods.js`](../tests/store-goods.js) | THE GOODS OF A STORE, ON REAL SCREENS (packs/store/goods.js, import.js): a thing with sizes and a picture is on the website a moment later, a delivery and a count change what is there, staff cannot change a… |
| **checklist** | [`checklist-capacity.js`](../tests/checklist-capacity.js) | a station's work cannot be marked done until every checklist step is ticked, and a counter at its queue limit refuses to send another order |
| **clock** | [`facts/test/harness.js`](../facts/test/harness.js) | the test runner the imported proofs use, with one fixed time zone for every run |
|  | [`engine-clock.js`](../tests/engine-clock.js) | the app and the hub rank the same stamps the same way, and the sync clock never runs backward even when the computer's clock freezes or does |
|  | [`shop-clock.js`](../tests/shop-clock.js) | every time and date a person reads is the shop's own clock, not UTC: promised dates on tickets and tags, orders, quotes, the activity log, approvals, ID checks, stock changes and the auction sheet; orders… |
| **credit** | [`credit-once.js`](../tests/credit-once.js) | CREDIT IS SPENT ONCE AND OVERPAID MONEY GOES BACK: a gift card or points used on one open order are gone for the next, a reward never pays more than the order, and a customer who paid too much gets it back… |
| **customer** | [`customers-no-phone.js`](../tests/customers-no-phone.js) | customers saved without a phone stay separate people on every device and on the hub, an order never touches another person's balance, and an old copy never overwrites a newer one |
|  | [`loyalty-giftcards.js`](../tests/loyalty-giftcards.js) | a bought gift card and earned points come back when the customer is recalled, both pay down an order, and spent gift money is gone |
|  | [`profile-recall.js`](../tests/profile-recall.js) | a returning customer is recalled by phone, and one tap adds their usual order again with the same provider |
|  | [`shared-phone.js`](../tests/shared-phone.js) | two people who share one phone number stay two customers: the till asks who it is, each keeps their own account, points and orders, on every computer, through a file, a rename and the route |
|  | [`store-mail.js`](../tests/store-mail.js) | A STORE THAT WRITES E-MAILS, ON REAL SCREENS (packs/store/mail.js, shop.js, orders.js; facts/news.js, mails/): the owner switches it on and tries it, a shopper gives an address, the letters arrive at a… |
|  | [`winback.js`](../tests/winback.js) | the report lists regulars not seen for a long while, leaves out recent visitors, and one tap marks a lapsed one invited |
| **demo** | [`auction-demo.js`](../tests/auction-demo.js) | the practice auction (auction-demo.html) as somebody finds it on the site: plain files, no server behind them |
|  | [`repair-trade.js`](../tests/repair-trade.js) | a repair shop runs on the same engine by config alone: a battery skips diagnostics, a waiver gates the work, and the balance closes the ticket |
|  | [`restaurant-demo.js`](../tests/restaurant-demo.js) | the practice restaurant (restaurant-demo.html) as somebody finds it on the site: plain files, no server behind them |
|  | [`store-demo.js`](../tests/store-demo.js) | the practice store (store-demo.html) as somebody finds it on the site: plain files, no server behind them |
| **deploy** | [`auction-server.js`](../tests/auction-server.js) | THE AUCTION HOUSE'S OWN SERVER (deploy/server/auction.sh): the restaurant's set-up, on a pretend machine, opens the auction's page and says so |
|  | [`lib/pretend-machine.js`](../tests/lib/pretend-machine.js) | A PRETEND MACHINE for deploy/server/restaurant.sh: a folder that looks like the root of an Ubuntu computer, and stand-ins for the commands that would change a real one (systemctl, ufw, apt-get, caddy …) |
|  | [`restaurant-server.js`](../tests/restaurant-server.js) | THE RESTAURANT'S OWN SERVER, as far as it can be tried without a machine of its own (deploy/server/restaurant.sh, docs/RESTAURANT-SERVER.md): a copy that is put back starts again and again, a new version is… |
|  | [`store-server.js`](../tests/store-server.js) | THE STORE'S OWN SERVER (deploy/server/store.sh): the restaurant's set-up, on a pretend machine, opens the shop for customers at the bare address, and the staff's page for a screen's own link |
|  | [`try-server.js`](../tests/try-server.js) | the try-out that runs beside another site: its checks pass on a good server and fail on a bad one, and its one change to the web server's file comes out exactly |
| **detail** | [`detail.js`](../tests/detail.js) | a quick drop holds only a piece count until the detail bench itemizes it; each piece gets its price and tag, then the order moves on to assembly |
| **docs** | [`code-index.js`](../tests/code-index.js) | THE MAP IS TRUE: every function and file in this repo's own source carries a label from the closed keyword list, and docs/CODE-FILES.md and docs/CODE-INDEX.md are what those labels say today, and… |
| **employee** | [`facts/test/proofs/995-staff-shared.test.js`](../facts/test/proofs/995-staff-shared.test.js) | the staff rules, with the abilities coming from a list the business writes |
|  | [`incident.js`](../tests/incident.js) | a worker files an injury report or sends a panic alert from the shift screen; the manager's report counts them open until acknowledged |
|  | [`kudos.js`](../tests/kudos.js) | a shout-out sent from one worker's portal shows on the teammate's portal and greets them when they clock in |
|  | [`worker-signin.js`](../tests/worker-signin.js) | a worker stays signed in across a reload only if they chose to; logging out, or unticking the box, brings the PIN pad back |
|  | [`worker.js`](../tests/worker.js) | behind a PIN, a worker sees their own week, claims a shift a co-worker offered, and asks for a day off without a manager's screen |
| **error** | [`crash-reporter.js`](../tests/crash-reporter.js) | a screen crash reaches the hub's crash log but never the synced data; a repeated fault counts once and a storm of faults is capped |
| **fact** | [`facts/test/board-module.test.js`](../facts/test/board-module.test.js) | THE BOARD MODULE (facts/modules/board.js), over real HTTP against facts/server.js: a call for help made at one computer is on the other; an appointment changed in two places keeps both changes; nothing… |
|  | [`facts/test/bundle.test.js`](../facts/test/bundle.test.js) | THE BUNDLE: the facts engine runs in a browser-shaped context with no Node at all, a fact made inside it verifies in Node, and the build refuses anything it cannot serve |
|  | [`facts/test/cards-module.test.js`](../facts/test/cards-module.test.js) | CARD READERS (facts/modules/cards.js, facts/cards/desk.js, cardpointe.js), over real HTTP against facts/server.js, with a reader made of paper whose answers each proof gives by hand, and with a pretend card… |
|  | [`facts/test/checks-module.test.js`](../facts/test/checks-module.test.js) | A RESTAURANT'S CHECKS AND MENU (facts/modules/checks.js, menu.js), over real HTTP against facts/server.js: two registers and a kitchen on one shop, each with its own key |
|  | [`facts/test/cli.test.js`](../facts/test/cli.test.js) | THE HUB AS A SHOP STARTS IT: the documented command, run as its own process (stage-2 review: every other test built the hub in-process WITH modules, so none noticed the command ran with no rules at all) |
|  | [`facts/test/engine-laws.test.js`](../facts/test/engine-laws.test.js) | the engine's laws, one proof each: nothing dropped, one order everywhere, the hub decides |
|  | [`facts/test/floor-module.test.js`](../facts/test/floor-module.test.js) | THE FLOOR AND THE CASH DRAWERS (facts/modules/floor.js, till.js) beside real checks (checks.js): the rules over real HTTP against facts/server.js, then the sums alone |
|  | [`facts/test/gifts.test.js`](../facts/test/gifts.test.js) | GIFT CARDS (facts/modules/gifts.js, checks.js): over real HTTP against facts/server.js, a card is sold, spent at two registers, given back, lost and brought in from another system; then the sums alone |
|  | [`facts/test/lots-module.test.js`](../facts/test/lots-module.test.js) | THE AUCTION LOTS MODULE (facts/modules/lots.js), over real HTTP against facts/server.js: the gap the catalog's old sync had, and the two the shop's side raised before any real lot is written… |
|  | [`facts/test/mail.test.js`](../facts/test/mail.test.js) | A STORE'S E-MAILS (mails/smtp.js, mails/mails.js, facts/news.js) against a pretend mail company with real encryption (tests/lib/pretend-post.js): each letter once and never to the wrong end, what happens… |
|  | [`facts/test/menu-module.test.js`](../facts/test/menu-module.test.js) | THE MENU'S QUESTIONS, HOURS AND TEXT (facts/modules/asks.js, menutext.js, menu.js): shared lists, an answer that asks more, what ran out, when something is served, and a whole menu read from text and… |
|  | [`facts/test/merchants-module.test.js`](../facts/test/merchants-module.test.js) | THE MERCHANTS MODULE (facts/modules/merchants.js), over real HTTP against facts/server.js: two office computers keep one merchant book |
|  | [`facts/test/modules.test.js`](../facts/test/modules.test.js) | THE MODULE CONTRACT (facts/modules/define.js): a manifest that breaks a law is refused when it is defined; a set of modules that does not close is refused when it is assembled; and the one judge the hub… |
|  | [`facts/test/online-module.test.js`](../facts/test/online-module.test.js) | ORDERS FROM GUESTS' OWN PHONES (facts/online.js, facts/modules/online.js) over real HTTP against facts/server.js: a phone without a key reads the menu, orders, and asks what became of it |
|  | [`facts/test/past.test.js`](../facts/test/past.test.js) | OLD CHECKS PUT AWAY (facts/past.js, facts/modules/past.js), over real HTTP against facts/server.js and real files: nothing is lost, counted twice or changed, also when the power goes in the middle, and an… |
|  | [`facts/test/pay.test.js`](../facts/test/pay.test.js) | A CARD ON THE GUEST'S OWN PHONE (facts/pay.js, facts/cards/desk.js), over real HTTP against facts/server.js, with a card company made of paper: a link to pay a check, an order paid when it is sent, and… |
|  | [`facts/test/print.test.js`](../facts/test/print.test.js) | THE PRINT HUB (facts/print/, facts/modules/print.js, facts/modules/paper.js): a real hub over HTTP, a real print hub with its record on disk, and a pretend printer that listens as a real one does, and can… |
|  | [`facts/test/sale-module.test.js`](../facts/test/sale-module.test.js) | A SALE DAY (facts/modules/sale.js) over real HTTP against facts/server.js, and its books (packs/auction/house/books.js) against sums done by hand here, another way |
|  | [`facts/test/schedule-module.test.js`](../facts/test/schedule-module.test.js) | WHO WORKS WHEN (facts/modules/schedule.js), over real HTTP against facts/server.js: a manager and three people on two screens |
|  | [`facts/test/settings-module.test.js`](../facts/test/settings-module.test.js) | THE SETTINGS MODULE (facts/modules/settings.js), over real HTTP against facts/server.js: a tax rate set on one computer is on the others; two people who change different settings both keep their change;… |
|  | [`facts/test/ship.test.js`](../facts/test/ship.test.js) | ORDERS THAT ARE SENT (facts/modules/ship.js, online.js, facts/online.js) over real HTTP against facts/server.js, with a card company made of paper: what it costs, the tax of the place it goes to, what the… |
|  | [`facts/test/staff.test.js`](../facts/test/staff.test.js) | THE STAFF MODULE AND THE PIN THE HUB CHECKS (facts/modules/staff.js over the origin shop's aggregates/staff.js, core/staff.js and hub/pingrant.js), over real HTTP against facts/server.js |
|  | [`facts/test/stock-module.test.js`](../facts/test/stock-module.test.js) | THE KITCHEN'S STOCK (facts/modules/stock.js) beside real checks (checks.js): the rules over real HTTP against facts/server.js, then the sums alone |
|  | [`facts/test/store-module.test.js`](../facts/test/store-module.test.js) | A STORE'S GOODS (facts/modules/menu.js, goods.js) AND ITS ORDERS FROM THE WEBSITE (facts/online.js) over real HTTP against facts/server.js: one count of what is on the shelf, for the counter and the website… |
|  | [`facts/test/taxes.test.js`](../facts/test/taxes.test.js) | MORE TAXES THAN THE SALES TAX (facts/modules/checks.js, menu.js): a drinks tax on the drinks only, kept with the line as it was rung, through discounts, seats, returns and moved dishes; and the look at an ID |
|  | [`facts/test/timeclock-module.test.js`](../facts/test/timeclock-module.test.js) | THE TIME CLOCK MODULE (facts/modules/timeclock.js), over real HTTP against facts/server.js with the staff module: a clock-in on one tablet is on every tablet (the gap Custom POS's DB.punches has today: it… |
|  | [`facts/test/tips-module.test.js`](../facts/test/tips-module.test.js) | SHARING TIPS (facts/modules/tips.js): the split to the cent, then who may close a day and what the hub refuses, over real HTTP against facts/server.js |
|  | [`facts/test/wire.test.js`](../facts/test/wire.test.js) | THE WIRE: the facts engine over HTTP, against this repo's own small hub (facts/server.js) |
|  | [`builder-facts.js`](../tests/builder-facts.js) | THE BUILDER'S "SEVERAL COMPUTERS" (Stage 2): a download built for several stations carries the v2 engine and opens its time clock on the shared hub; a download for one computer carries none of it (the… |
|  | [`facts-clock-kit.js`](../tests/facts-clock-kit.js) | THE TIME CLOCK AS A KIT (rollout step 5, docs/V2-MODULAR-IMPORT.md Part 3b §4), in a real browser against a real hub |
|  | [`facts-clock.js`](../tests/facts-clock.js) | THE TIME CLOCK IN FACTS MODE, in a real browser (Unit 2.4) |
|  | [`facts-engine.js`](../tests/facts-engine.js) | THE FACTS ENGINE: its proofs, run from the standard suite |
|  | [`lib/restaurant-book.js`](../tests/lib/restaurant-book.js) | a restaurant's record of many weeks, written as a hub would have it, for the proofs about old checks (facts/test/past.test.js, tests/restaurant-past.js) |
|  | [`public-refusal.js`](../tests/public-refusal.js) | THE PUBLIC REFUSAL SUITE. Pure Node, no browser. Every module this repo carries — the facts engine in facts/ and each trade pack in packs/ — is scanned for what must never be published: phone numbers (the… |
| **floor** | [`floor.js`](../tests/floor.js) | a table moves through its service states or jumps to any of them, sections filter the plan, and table state is still there after a redraw |
|  | [`restaurant-floor.js`](../tests/restaurant-floor.js) | THE FLOOR, THE DAY AND THE DRAWERS, AS PEOPLE USE THEM (packs/restaurant/floor.js, day.js): the owner draws the map, a phone seats people from the waiting list, the map says who owes what, a drawer is… |
|  | [`table-check.js`](../tests/table-check.js) | a check tagged to a table shows its table, and the floor shows that table occupied with the open amount and the check behind it |
|  | [`turns.js`](../tests/turns.js) | a table's turn runs from seated to cleared; the floor then counts it with its length and covers, and the table is empty again |
| **hub** | [`blob-guard.js`](../tests/blob-guard.js) | the hub moves inline images out of synced records to files, leaving a short reference; the same image on many records costs one file |
|  | [`delta-sync.js`](../tests/delta-sync.js) | the hub stamps each real change with a new revision and serves only what moved since; re-pushing the same data bumps nothing |
|  | [`guard-tricks.js`](../tests/guard-tricks.js) | THE GUARD CANNOT BE TALKED ROUND: money made out of one sale twice, a debt that melts away, a price lowered in two steps; and honest work that must pass without a question |
|  | [`hub-bad-requests.js`](../tests/hub-bad-requests.js) | a malformed address gets a refusal and never kills the hub, and a path into a sibling folder is refused with its file never served |
|  | [`hub-merge.js`](../tests/hub-merge.js) | the newer edit wins and a stale push is refused; new records are added, customers match by phone and name, and the order counter keeps the highest |
|  | [`hub-replay.js`](../tests/hub-replay.js) | any past revision is rebuilt byte-identical from checkpoint plus log, and a missing revision is refused by number rather than skipped |
|  | [`server-guard.js`](../tests/server-guard.js) | THE SERVER GUARDS THE MONEY: a refund, a lower price, a wiped debt or a deleted order from a connected device needs a manager's PIN checked by the server; a damaged record is set aside and named |
|  | [`shape-guard.js`](../tests/shape-guard.js) | the hub repairs and logs a record missing its lines at the door, never inside the merge, and refuses a flood of broken ones without changing anything |
|  | [`shop-code.js`](../tests/shop-code.js) | THE SHOP'S OWN HUB ASKS FOR A CODE: nobody on the Wi-Fi, and no web page, reads the customers or changes an order without it; the computer the hub runs on needs none |
|  | [`shop-online.js`](../tests/shop-online.js) | a shop on the internet, start to finish: its own app at a private address, strangers locked out, two tablets sharing orders, ready texts sent once |
|  | [`stamp-sanitize.js`](../tests/stamp-sanitize.js) | an edit stamped far in the future is kept but pulled back to now, while a future-dated delete is dropped so it cannot erase a live record |
|  | [`sync-contract.js`](../tests/sync-contract.js) | a record left out of a push is kept, only a newer tombstone deletes, a paid order never rolls back, and mixed clock scales still rank by real time |
|  | [`yes-on-the-server.js`](../tests/yes-on-the-server.js) | A YES IS FOR ONE THING, FROM ONE COMPUTER: the shop's own rules reach the server, a pass opens only what it was given for, texts need a PIN beyond the hour's limit, and a yes nobody could check changes nothing |
| **import** | [`import-core.js`](../tests/import-core.js) | another system's export maps its own columns and coerces its values; rows missing a required field are skipped, repeats merge, and mess never throws |
|  | [`import.js`](../tests/import.js) | a pasted item list becomes catalog items with price, category and barcode; the header row is skipped and a missing barcode is fine |
|  | [`migrate.js`](../tests/migrate.js) | the switch wizard (migrate.html) over the import core (packs/shared/import.js) |
| **install** | [`pwa.js`](../tests/pwa.js) | the POS installs as an app under the business's own name, color and home-screen icon |
| **invariant** | [`check-invariants.js`](../tests/check-invariants.js) | the read-only audit catches duplicate orders, bad quantities, prices and tenders, limbo statuses and id-less tombstones, but allows a shared phone |
| **inventory** | [`inventory.js`](../tests/inventory.js) | selling down flags low, then out of stock with the tile disabled; receiving, waste and a recount correct the count and are logged |
|  | [`restaurant-shelf.js`](../tests/restaurant-shelf.js) | THE STOCK WHEN PEOPLE DO THINGS IN THE WRONG ORDER (packs/restaurant/amounts.js, shelf.js, intake.js, recipes.js): a bill typed after the count, a double tap, a form left open, a renamed choice, a pack that… |
|  | [`restaurant-stock.js`](../tests/restaurant-stock.js) | THE RESTAURANT'S STOCK (packs/restaurant/shelf.js, recipes.js): setting up, a recipe in ounces, a delivery, a count from a phone in the walk-in, what was sold and thrown away coming off, the order list, and… |
| **log** | [`activity-log.js`](../tests/activity-log.js) | the office log records orders, cash, price overrides and refunds, filters to overrides alone, totals the theft-sensitive ones and exports to CSV |
| **mirror** | [`mirror-fingerprint.js`](../tests/mirror-fingerprint.js) | station and hub share one byte-identical fingerprint, so silent drift is named by collection and healed even when revision numbers agree |
| **money** | [`cash-basis.js`](../tests/cash-basis.js) | sales, tax and tips count on the day they are paid: split payments add up to the cent, house accounts count when paid, a finished day never changes, and a random year of trading balances |
|  | [`cash-change.js`](../tests/cash-change.js) | cash opens an amount-tendered pad with live change due, does not close the sale by itself, and the tender records paid, handed over and change |
|  | [`counters-agree.js`](../tests/counters-agree.js) | TWO COUNTERS, ONE ORDER, THE SAME MOMENT: whatever two registers do to one order before they hear of each other, both end the same, and nobody is given their money, gift card or points twice |
|  | [`day-money.js`](../tests/day-money.js) | the drawer is counted by the day money came in: old orders paid today, deposits, house accounts, refunds; an unpaid delivery stays open; prices import as written |
|  | [`deposit-balance.js`](../tests/deposit-balance.js) | a deposit is taken at intake, the ready text carries what is still owed, and the staff board shows the balance due |
|  | [`restaurant-deals.js`](../tests/restaurant-deals.js) | LESS THAN THE USUAL PRICE, AND THE NEXT COURSE, AS PEOPLE USE THEM (packs/restaurant/deals.js, register.js): a discount with a manager's PIN, a happy hour the owner sets up, and food that waits until it is… |
|  | [`restaurant-gifts.js`](../tests/restaurant-gifts.js) | GIFT CARDS ON REAL SCREENS (packs/restaurant/gifts.js, giftlist.js): sold, handed out, spent on two registers, given back, lost, undone, and a list of the old system's cards brought in |
|  | [`restaurant-party.js`](../tests/restaurant-party.js) | THE GRATUITY OF A LARGE PARTY, ON REAL SCREENS (packs/restaurant/party.js): the owner sets it up, a table of eight has it by itself, a manager takes it off with a reason, dishes that are split off take it… |
|  | [`restaurant-taxes.js`](../tests/restaurant-taxes.js) | A TAX ON THE DRINKS, AND THE LOOK AT AN ID, ON REAL SCREENS (packs/restaurant/taxes.js): the owner sets it up, a server rings a drink, and the sum is one and the same on the register, the receipt, the… |
|  | [`restaurant-tips.js`](../tests/restaurant-tips.js) | SHARING TIPS, ON REAL SCREENS (packs/restaurant/tips.js): the owner says how, the split follows hours and jobs, a day is closed and stays, what changes after it is told, and each person sees their own. node… |
|  | [`roundup.js`](../tests/roundup.js) | checkout offers to round up for a named cause, adds the difference to the balance, and the report totals what was given |
|  | [`sale-counts.js`](../tests/sale-counts.js) | a sale counts when it is picked up or handed over unless the owner chose the cash basis; the rate saved on each order is used, tax adds up as charged, and changing the rule or the rate never touches a day… |
|  | [`split.js`](../tests/split.js) | a check split evenly takes cash and card shares in turn, and the last share brings the balance to exactly zero |
|  | [`till-press.js`](../tests/till-press.js) | A PRESSED PAYMENT IS SAVED, ONCE: whatever a hub answer does in between, and however fast the finger is |
|  | [`two-counters.js`](../tests/two-counters.js) | NO COUNTER ERASES ANOTHER'S MONEY: payments, refunds and account charges made on two registers at the same moment are all kept, and too much money is said out loud |
|  | [`two-returns.js`](../tests/two-returns.js) | two different returns on one order at the same moment, clocks that disagree with a customer file, and an old register beside a new one: the books still add up |
| **order** | [`age-check.js`](../tests/age-check.js) | an age-restricted item hides payment until the ID check is confirmed and logs the check; an order without one rings straight through |
|  | [`deposit-and-flags.js`](../tests/deposit-and-flags.js) | an allergy flag blocks completion until acknowledged, and an order with a deposit asks for exactly the rest at pickup before it closes |
|  | [`fix-order.js`](../tests/fix-order.js) | A WRONG ORDER IS PUT RIGHT ON THE RECORD: voided with a reason and its money given back first, a wrong payment undone so the right one can be taken, or moved to the right customer; never erased, and the… |
|  | [`lib/restaurant-kit.js`](../tests/lib/restaurant-kit.js) | what the restaurant's browser proofs share: a real hub, and screens connected to it with their own keys (tests/restaurant.js, tests/restaurant-hard.js) |
|  | [`lib/ship-shop.js`](../tests/lib/ship-shop.js) | A STORE THAT SENDS ITS GOODS, over real HTTP against facts/server.js, with a card company made of paper and, when asked, a mail company too (for facts/test/ship.test.js and mail.test.js) |
|  | [`restaurant-hard.js`](../tests/restaurant-hard.js) | THE RESTAURANT PAGE ON A HARD NIGHT (packs/restaurant/): what a second reviewer broke, each kept as a proof |
|  | [`restaurant-move.js`](../tests/restaurant-move.js) | DISHES FROM ONE CHECK TO ANOTHER, ON REAL SCREENS (packs/restaurant/move.js): some onto a new check, all of them onto another table's, what the kitchen sees, and what cannot go. node tests/restaurant-move.js |
|  | [`restaurant-night.js`](../tests/restaurant-night.js) | THE RESTAURANT PAGE AND ITS PEOPLE (packs/restaurant/), what a second reviewer broke, each kept as a proof |
|  | [`restaurant-online.js`](../tests/restaurant-online.js) | A GUEST ORDERS FROM THEIR OWN PHONE, ON REAL SCREENS (packs/restaurant/order.js, online.js, qr.js): the owner opens it, a guest picks and sends, somebody says yes, the kitchen cooks it and the guest sees it… |
|  | [`restaurant.js`](../tests/restaurant.js) | THE RESTAURANT PAGE (packs/restaurant/) on a real hub: a shop set up from nothing, then one service across a counter screen, a phone as the handheld and a kitchen screen: choices, seats, an allergy,… |
|  | [`right-order.js`](../tests/right-order.js) | THE RIGHT ORDER TO THE RIGHT PERSON, SAFELY MADE: the name is on every work screen, an allergy is seen and answered at each station before work moves on, a kitchen cannot skip a checklist, and an order… |
|  | [`store-counter.js`](../tests/store-counter.js) | THE COUNTER OF A STORE, ON REAL SCREENS (packs/store/counter.js, back.js): scanning, sizes, a sale put aside and found on the other counter, cash and card, part now and part later, and what comes back: its… |
|  | [`store-online.js`](../tests/store-online.js) | THE WEBSITE OF A STORE AND ITS COUNTER, ON REAL SCREENS (packs/store/shop.js, orders.js): one count for both |
|  | [`store-parcel.js`](../tests/store-parcel.js) | PARCELS ON A DAY WHERE THINGS GO WRONG (packs/store/orders.js, ship.js, shop.js), each found by a reviewer and failing before it was mended: a card that is refused when the parcel is packed, a thing that… |
|  | [`store-ship.js`](../tests/store-ship.js) | A STORE THAT SENDS ITS ORDERS, ON REAL SCREENS (packs/store/address.js, shop.js, ship.js, orders.js): what it costs is seen while the address is typed and is what the card is charged, the parcel gets its… |
|  | [`store-weak.js`](../tests/store-weak.js) | WHAT GOES WRONG ON AN ORDINARY DAY IN A STORE, ON REAL SCREENS: an order that was put aside, counted around and never fetched; more sold than was counted; a scan at the wrong moment or of an unknown code;… |
|  | [`ticket-numbers.js`](../tests/ticket-numbers.js) | no two devices of one shop ever give the same ticket number: at the same moment, offline, after the hub restarts, and after it is restored from an older copy |
|  | [`timer.js`](../tests/timer.js) | a waiting ticket turns from green to red as it ages, and an order past its promised time shows overdue |
|  | [`unfinished-work.js`](../tests/unfinished-work.js) | UNFINISHED WORK COMES BACK, PROMISES ARE KEPT: an order being rung survives a reload and a closed page, and is never on two screens; a promise never lands on a day the shop is closed; nobody is booked twice… |
| **payroll** | [`day-hours.js`](../tests/day-hours.js) | tips, labor hours and labor cost count only the hours worked on that day; a shift past midnight is split, breaks come off the day they fell on, a missed clock-out earns nothing, and the shares add up to the… |
|  | [`money-commission.js`](../tests/money-commission.js) | a service cannot be added without its performer; the report credits them commission and tips, and their chair never shows prices |
|  | [`paystub.js`](../tests/paystub.js) | the worker's portal splits clocked hours into regular and overtime, shows the overtime premium, and adds up to the estimated gross |
|  | [`tippool.js`](../tests/tippool.js) | the day's tips are shared by hours worked; the report's shares add up to the pool, and a worker sees their own share on their portal |
| **permission** | [`facts/test/proofs/996-pin-grants.test.js`](../facts/test/proofs/996-pin-grants.test.js) | a PIN the hub checked earns one person on one tablet a short signed pass |
|  | [`approvals.js`](../tests/approvals.js) | a refund stays blocked on a staff PIN and goes through on an owner PIN, and the audit log says who approved what |
|  | [`managers-yes.js`](../tests/managers-yes.js) | A MANAGER'S YES: once the shop has an owner, a clerk alone cannot sell for nothing, give a discount, refund, charge a stranger's account, change settings or bring data in; five wrong PINs close the box; a… |
|  | [`one-yes.js`](../tests/one-yes.js) | ONE YES IS FOR ONE THING: not for an order that was paid meanwhile, not for the next visit, not for five more of it, and nothing is written down as approved when nothing was done |
| **port** | [`lib/pretend-post.js`](../tests/lib/pretend-post.js) | A PRETEND MAIL COMPANY for the tests: a real SMTP server on this machine, with encryption and a password, that keeps every letter and delivers none |
| **portal** | [`board-tracker-modules.js`](../tests/board-tracker-modules.js) | the staff board shows where an order is while the customer tracker shows no prices, modifiers or station names; stations switch on their modules |
| **price** | [`by-weight.js`](../tests/by-weight.js) | a by-weight item asks for the amount and rings unit price times weight rounded to the cent; a zero amount adds no line, fixed prices ring flat |
|  | [`coupon.js`](../tests/coupon.js) | a coupon takes a percentage or flat amount off with tax recomputed on what is left; an unknown code changes nothing and clearing restores the price |
|  | [`custom-price.js`](../tests/custom-price.js) | an open-price item asks for its price, a line's price and quantity can be changed on the draft, and minus at one removes the line |
| **print** | [`lib/pretend-printer.js`](../tests/lib/pretend-printer.js) | a receipt printer for the proofs, on this computer: it listens and answers as a real one does (tests/restaurant-printers.js, facts/test/print.test.js) |
|  | [`print.js`](../tests/print.js) | one ticket per order, one tag per piece and one label per bag, every one routed by the order's store and never by the workstation |
|  | [`restaurant-paper.js`](../tests/restaurant-paper.js) | PAPER FROM THE RESTAURANT PAGE (packs/restaurant/paper.js): the bill and the receipt add up, a kitchen printer prints each order once, also after it was loaded again or was out of touch, and says STOP when… |
|  | [`restaurant-printers.js`](../tests/restaurant-printers.js) | EVERY PRINTER ON ONE PRINT HUB, FROM REAL SCREENS (packs/restaurant/printers.js, facts/print/): a manager adds two printers, a phone in the dining room prints a bill at the front and the kitchen gets its… |
|  | [`restaurant-tickets.js`](../tests/restaurant-tickets.js) | THE KITCHEN'S PRINTER ON A MESSY NIGHT (packs/restaurant/paper.js): one dish sent by two screens, an order that comes while a slip is printing, a table that moves, a stop after it |
| **quote** | [`quotes.js`](../tests/quotes.js) | a draft saved as a quote clears the register, loading it back uses the quote up, and it then rings up like any order |
| **refund** | [`line-return.js`](../tests/line-return.js) | returning one item refunds its share of the total, tax included; the rest of the order stands and the report nets sales, tax and refunds |
|  | [`refunds.js`](../tests/refunds.js) | a refund never gives back more than is left on the order, goes to the payment it came from, and undoes what the sale did to gift cards, points and house accounts; a card refund the processor declines is… |
| **report** | [`busy-hours.js`](../tests/busy-hours.js) | the report buckets sales by hour of day and flags the busiest one |
|  | [`expenses-pnl.js`](../tests/expenses-pnl.js) | net profit is sales less goods, labor and recorded expenses; voiding an expense gives the money back, and both entries are logged |
|  | [`labor-cost.js`](../tests/labor-cost.js) | the report shows labor cost from clocked hours and as a share of sales, and flags it when it runs well past the target |
|  | [`margin.js`](../tests/margin.js) | items with a cost give the report a margin card: cost of goods, gross profit and margin, matched to hand-worked figures |
|  | [`multistore-report.js`](../tests/multistore-report.js) | sales and order counts roll up by store, and choosing one store scopes the whole report to it |
|  | [`report-headline.js`](../tests/report-headline.js) | the report opens with one plain-language verdict that joins sales, margin and labor share, right for a known good day |
|  | [`report-history.js`](../tests/report-history.js) | the day report counts only its own day, never all history; paging back shows yesterday and one tap returns to today |
|  | [`report.js`](../tests/report.js) | the end-of-day report agrees by tender, category, tax and labor hours, calls the drawer short or over, and backs a refund out of its own tender |
|  | [`top-items.js`](../tests/top-items.js) | items rank by revenue rather than by count, each with its quantity, takings and own margin |
| **route** | [`route.js`](../tests/route.js) | marking a stop picked up opens an unitemized order for that customer, and marking it delivered closes their paid order (an unpaid one: tests/day-money.js) |
| **scan** | [`scan.js`](../tests/scan.js) | a scanned barcode rings its item, a partial name with Enter rings the first match, and the list hides everything that does not match |
| **schedule** | [`coverage.js`](../tests/coverage.js) | a shift offered for coverage is marked, and reassigning it moves it to the co-worker and off the first worker's week |
|  | [`restaurant-shifts.js`](../tests/restaurant-shifts.js) | THE SCHEDULE WHEN PEOPLE DO THINGS AT ONCE (packs/restaurant/week.js, me.js): two managers, forms left open, double taps, a page loaded again with no connection, a week copied twice, a break tapped on two… |
|  | [`restaurant-week.js`](../tests/restaurant-week.js) | THE RESTAURANT'S SCHEDULE AND TIME CLOCK (packs/restaurant/week.js, me.js): a manager on one screen, two people on phones |
|  | [`schedule.js`](../tests/schedule.js) | the weekly grid totals hours and flags overtime, publishing texts the staff, and editing a published week un-publishes it |
|  | [`timeoff.js`](../tests/timeoff.js) | a requested day off waits for the manager, an approved one blocks scheduling that day, and cancelling it opens the day again |
| **screen** | [`render-live.js`](../tests/render-live.js) | every station screen is drawn against one rich, realistic shop, and none may throw or leave anything in the crash reporter |
|  | [`restaurant-names.js`](../tests/restaurant-names.js) | ONE NAME, ONE BUTTON (packs/restaurant/): every file puts its actions and forms into the same two lists, so a second file that takes a name breaks the first one's button without a word |
| **settings** | [`admin-settings.js`](../tests/admin-settings.js) | a tax rate or shop name changed in the Office reaches the live flow and the next order's tax, and both survive a reload with no re-download |
|  | [`branding.js`](../tests/branding.js) | a saved brand color and logo restyle the app and survive a reload; light colors get dark ink, and removing the logo brings back the letter badge |
|  | [`shared-settings.js`](../tests/shared-settings.js) | SETTINGS FOR THE WHOLE SHOP, in real browsers on a real hub: a tax rate changed in the Office is charged at the counter within seconds |
| **sms** | [`notify.js`](../tests/notify.js) | a ready order with a customer offers a text, filled with their name, order number and shop name, and is marked sent so it is not offered again |
|  | [`texts.js`](../tests/texts.js) | the hub's texts: one key is one text through crashes and lost answers, STOP and quiet hours hold, and only Twilio's signature is believed |
| **startup** | [`first-run.js`](../tests/first-run.js) | the first-visit branding prompt never blocks the app; skip and apply both dismiss it for good, and apply saves the brand color |
| **station** | [`facts/test/proofs/994-shared-station.test.js`](../facts/test/proofs/994-shared-station.test.js) | the tablet's one door for a fact, and the folds every screen reads |
|  | [`coursing.js`](../tests/coursing.js) | the kitchen sees only the fired course; later courses wait as held on the display until someone fires them |
|  | [`kds.js`](../tests/kds.js) | the kitchen display shows live tickets with a running prep timer, and bumping one clears it and makes the order ready to pay |
|  | [`restaurant-away.js`](../tests/restaurant-away.js) | A TABLET THAT WAS IN A DRAWER (packs/restaurant/past.js): it knows a check as open; the check was paid on another screen and then put away |
|  | [`restaurant-offline.js`](../tests/restaurant-offline.js) | THE REGISTER OPENED WITH NO CONNECTION (packs/restaurant/sw.js, offline.js): the page is loaded again while the hub cannot be reached, somebody signs in, takes an order and cash, loads it once more, and all… |
|  | [`restaurant-past.js`](../tests/restaurant-past.js) | OLD CHECKS ON REAL SCREENS (packs/restaurant/past.js): a screen lets go of what the hub has put away, by itself, where nobody is signed in; every report of an old day, an old week, the kitchen and the… |
|  | [`rules-and-fanout.js`](../tests/rules-and-fanout.js) | a required choice blocks adding until made, a sold-out item disables itself, and makers see the choices but never the prices |
| **storage** | [`facts/test/fake-idb.js`](../facts/test/fake-idb.js) | a small in-memory IndexedDB, so the browser store can be proven in Node; it can be told to fail |
|  | [`full-computer.js`](../tests/full-computer.js) | A FAILED SAVE IS LOUD: on a computer with no room left an order stays on the screen under a red bar, money already taken is not forgotten, a warning comes well before, and old orders can be moved to a file |
|  | [`mirror-persist.js`](../tests/mirror-persist.js) | a corrupt saved shop is rebuilt from per-collection mirrors and never opens empty; a corrupt mirror is harmless and the next save repairs it |
|  | [`practice.js`](../tests/practice.js) | A NEW VERSION IS TRIED ON A COPY: the first time another version opens a shop's orders it keeps them as they were; a practice window works on a copy, says so on screen and paper, sends nothing out, and… |
|  | [`safe-versions.js`](../tests/safe-versions.js) | SAFE VERSIONS: an older file does not touch what a newer one saved; a shop's file opens only its own books; a file whose settings cannot be right does not sell; a device moves to the new version by itself,… |
| **store** | [`multistore.js`](../tests/multistore.js) | an order belongs to the device's store and the customer keeps it; drop-store orders say where they are assembled, and the tracker shows no prices |
| **sync** | [`delta-pull.js`](../tests/delta-pull.js) | a fresh device pulls everything, a caught-up one only the record that changed, and a pull never wipes the device's own local punches |
|  | [`delta-push.js`](../tests/delta-push.js) | ringing an order uploads only that order, and a save with nothing changed sends no request at all |
|  | [`odd-moments.js`](../tests/odd-moments.js) | ODD MOMENTS AT THE COUNTER: a slow clock, a card nobody has an answer for after one that was declined, an order rung with no hub and the page closed, an older copy put back, and data no screen should trip over |
|  | [`sync.js`](../tests/sync.js) | an order rung on one device reaches the hub and appears on a second, separate device |
| **tax** | [`exempt-and-rate.js`](../tests/exempt-and-rate.js) | an item marked not taxable is not taxed when it is rung up, a tax rate nobody charges is refused in the Office and the builder, and a refunded service pays no commission |
|  | [`store-tax.js`](../tests/store-tax.js) | THE SALES TAX OF A MONTH THAT WAS PUT AWAY (packs/store/ship.js, packs/restaurant/past.js, facts/past.js): after five weeks the hub takes old sales out of what the screens hold, and a return for a quarter… |
|  | [`tax-class.js`](../tests/tax-class.js) | each line is taxed by its own class: exempt groceries add nothing, and a mixed basket taxes only the rest, unclassed items at the default |
|  | [`tax-included.js`](../tests/tax-included.js) | tax inside the price never raises the total; checkout shows it as included and the report takes it out of net sales |
|  | [`tax-receipt.js`](../tests/tax-receipt.js) | a discount lowers the base the tax is worked on, and the receipt shows the same subtotal, discount, tax and total that was paid |
|  | [`tax-zone.js`](../tests/tax-zone.js) | an order is taxed at the shop's own rate until a delivery town is chosen, then at that town's, and switching back restores the shop's |
| **template** | [`burgerborn.js`](../tests/burgerborn.js) | the burger restaurant template builds its menu and one order fans out: the grill sees only the burger, the fryer only the rings |
|  | [`ozark-grade.js`](../tests/ozark-grade.js) | a full-plant cleaner runs from config alone: tagged pieces, bagging, count-out, rack, a price-free tracker, delivery, and payment at the counter that closes the order |
|  | [`templates.js`](../tests/templates.js) | every starter template in the builder boots through the engine with no console error, including while an item is tapped on its first register |
| **timeclock** | [`breaks.js`](../tests/breaks.js) | the on-shift screen starts and ends breaks and shows live earnings, and a worker hours past the meal rule with no meal taken is reminded |
|  | [`hours-and-leavers.js`](../tests/hours-and-leavers.js) | HOURS AND LEAVERS: a very long shift asks when the person really left and pays nothing until somebody who may do payroll has looked at it, never the person themselves; the change is shown to the worker, who… |
|  | [`rest-break.js`](../tests/rest-break.js) | hours worked with no break bring up a rest reminder, not a meal one, and taking a break clears it |
|  | [`restaurant-hours.js`](../tests/restaurant-hours.js) | THE HOURS FOR PAYDAY, ON REAL SCREENS (packs/restaurant/hours.js): a forgotten clock-out put right, what cannot be written, the worker's own word on it, and the list for whoever does the wages. node… |
|  | [`timeclock.js`](../tests/timeclock.js) | a PIN clocks a worker in with the day's message and out again; a wrong PIN is refused and the pad stays up |
| **validate** | [`words-not-code.js`](../tests/words-not-code.js) | WORDS ARE WORDS: a name, note, address or item that holds a piece of page code is shown as it was typed and never runs, on every screen |
| **watchdog** | [`needs-attention.js`](../tests/needs-attention.js) | ONE LIST THE OWNER SEES: what the server, the copies and every register noticed is on one card in the Office, every register's log is there with a name on each line, and a server that cannot be reached is… |
|  | [`notices-again.js`](../tests/notices-again.js) | WHAT A SECOND READER FOUND IN THE NOTICES AND COPIES: a warning stays until it is true no more, one device cannot fill the list or the log, an older copy put back is said once, a copy without the orders is… |
| **website** | [`auction-software.js`](../tests/auction-software.js) | the page for the auction house can be found and reached, says what it costs, that it is new and what it cannot do, names no processor and no rate, and fits a phone |
|  | [`claude-spotlight.js`](../tests/claude-spotlight.js) | the showcase page's links, FAQ data and figures hold true, it stays readable on a phone, and planted private data trips its privacy guard |
|  | [`cleaning-software.js`](../tests/cleaning-software.js) | the page for dry-cleaner-pos can be found and reached, says what it costs and what it cannot do, and fits a phone; no page still says the multi-computer version is to come |
|  | [`contact.js`](../tests/contact.js) | the contact page writes the visitor's own email correctly, promises no rate and names no processor, and every public page leads to it |
|  | [`landing.js`](../tests/landing.js) | the home page states the pitch, the cost and the trust answers, its buttons lead to the builder and the demo, and it fits a phone |
|  | [`online-store.js`](../tests/online-store.js) | the page for the online store can be found and reached, says what it costs, that it is new and what it cannot do, names no processor and no rate, and fits a phone |
|  | [`trade-pages.js`](../tests/trade-pages.js) | every trade page can be found, opens the right starter, fits a phone, and promises nothing the download cannot do |
