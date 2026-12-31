# CODEMAP — where everything lives

For a person or an AI about to change something. **Look here first; do not read the big files.**

1. **You know what you want to change:** the table below names the piece to open and the proof to run.
2. **You know a word for it:** `node tools/code-index.js --find refund` (or two words: `--find money tax`) prints every function carrying that
   keyword, with its file and line.
3. **Still looking:** [docs/CODE-FILES.md](docs/CODE-FILES.md) lists every file, server address and proof. Search it; it is long.

## I want to change…

| …this | Start at | And its proof |
|---|---|---|
| The order screen, options, add-ons | [39-taking-an-order.js](src/pos/39-taking-an-order.js): `renderIntake()`, `configPanel()`; [40-sending-an-order.js](src/pos/40-sending-an-order.js): `sendDraft()` | [rules-and-fanout](tests/rules-and-fanout.js) |
| What an order costs: discount, tax, total | [09-money.js](src/pos/09-money.js): `recordDiscount()`, `lineTaxRate()`, `recordTax()`, `recordTotal()` | [tax-receipt](tests/tax-receipt.js), [tax-class](tests/tax-class.js), [tax-zone](tests/tax-zone.js) |
| Taking payment | [42-checkout-1.js](src/pos/42-checkout-1.js): `renderCheckout()`; [13-card-charges.js](src/pos/13-card-charges.js): `chargeCardOnce()`; [11-customer-lines.js](src/pos/11-customer-lines.js): `payAdapter()` | [payments](tests/payments.js), [idempotent-charge](tests/idempotent-charge.js) |
| Card processing on a server | [payments/pay-server.js](payments/pay-server.js) and [docs/PAYMENTS-MODULE.md](docs/PAYMENTS-MODULE.md) | [pay-server](tests/pay-server.js) |
| Refunds and returns | [10-refunds.js](src/pos/10-refunds.js): `refundRecord()`, `returnLines()`, `giveBack()` | [refunds](tests/refunds.js), [line-return](tests/line-return.js) |
| The end-of-day report | the Office screen is one long function in five pieces: [day and settings](src/pos/21-office-1.js), [sales, margin, expenses](src/pos/22-office-2.js), [drawer, labor, stock](src/pos/23-office-3.js), [accounts and refunds](src/pos/24-office-4.js), [log and backups](src/pos/25-office-5.js); the numbers behind it: [20-day-money.js](src/pos/20-day-money.js) | [report](tests/report.js) |
| The time clock and the team | [31-time-clock-screen.js](src/pos/31-time-clock-screen.js): `renderTimeclock()`; [facts/modules/timeclock.js](facts/modules/timeclock.js); [facts/modules/staff.js](facts/modules/staff.js) | [facts-clock](tests/facts-clock.js), [timeclock](tests/timeclock.js) |
| Who may do what | [19-managers-yes.js](src/pos/19-managers-yes.js): `needsApproval()`, `withApproval()`; [facts/core/abilities.js](facts/core/abilities.js) | [approvals](tests/approvals.js) |
| The kitchen, detail or production screens | [33-route-and-kitchen.js](src/pos/33-route-and-kitchen.js): `renderKDS()`; [41-detail-and-print.js](src/pos/41-detail-and-print.js): `renderDetail()`; [40-sending-an-order.js](src/pos/40-sending-an-order.js): `renderPipeline()` | [kds](tests/kds.js), [detail](tests/detail.js) |
| Tables, bookings, schedule, delivery route | [34-floor.js](src/pos/34-floor.js): `renderFloor()`; [32-bookings.js](src/pos/32-bookings.js): `renderBooking()`; [35-schedule.js](src/pos/35-schedule.js): `renderSchedule()`; [33-route-and-kitchen.js](src/pos/33-route-and-kitchen.js): `renderRoute()` | [floor](tests/floor.js), [booking](tests/booking.js), [schedule](tests/schedule.js), [route](tests/route.js) |
| Tickets, tags and receipts | [41-detail-and-print.js](src/pos/41-detail-and-print.js): `printDoc()`, `docTicket()`, `receiptPanel()` | [print](tests/print.js) |
| The setup wizard, or what a download contains | [06-guided.js](src/builder/06-guided.js): `startGuide()`; [10-download.js](src/builder/10-download.js): `assemble()`; [09-items-and-guide.js](src/builder/09-items-and-guide.js): `genClaudeMd()` | [guided](tests/guided.js), [builder](tests/builder.js) |
| A starter template | [02-templates-1.js](src/builder/02-templates-1.js): `TEMPLATES`; [docs/TEMPLATES.md](docs/TEMPLATES.md) | [templates](tests/templates.js) |
| Something several computers share | a module in [facts/modules/](facts/modules); start from [lots.js](facts/modules/lots.js) and [facts/README.md](facts/README.md) | [lots-module](facts/test/lots-module.test.js) |
| The shop's settings, on every computer | [08-settings-and-stores.js](src/pos/08-settings-and-stores.js): `sharedSettings()`, `shareSettings()`; [facts/modules/settings.js](facts/modules/settings.js) | [settings-module](facts/test/settings-module.test.js), [shared-settings](tests/shared-settings.js) |
| The hub that carries those facts | [facts/server.js](facts/server.js): `startHubServer()` | [wire](facts/test/wire.test.js), [cli](facts/test/cli.test.js) |
| The first hub (whole records) | [hub.js](hub.js): `mergeArr()`, `commit()`; [docs/HUB-SYNC.md](docs/HUB-SYNC.md) | [hub-merge](tests/hub-merge.js), [sync-contract](tests/sync-contract.js) |
| Backups | [backup.js](backup.js), [backup-verify.js](backup-verify.js) | [backup-encrypt](tests/backup-encrypt.js), [backup-verify](tests/backup-verify.js) |
| Moving a shop from another system | [migrate.html](migrate.html) over [packs/shared/import.js](packs/shared/import.js) | [migrate](tests/migrate.js), [import-core](tests/import-core.js) |
| A restaurant: checks, kitchen, handheld, office | [packs/restaurant/](packs/restaurant/README.md) over [checks.js](facts/modules/checks.js), [menu.js](facts/modules/menu.js) and [cards.js](facts/modules/cards.js) | [practice site](tests/restaurant-demo.js), [restaurant](tests/restaurant.js), [-hard](tests/restaurant-hard.js), [-night](tests/restaurant-night.js), [-cards](tests/restaurant-cards.js), [-floor](tests/restaurant-floor.js), [-online](tests/restaurant-online.js) |
| An auction house on sale day | [packs/auction/house/](packs/auction/house/README.md) over [sale.js](facts/modules/sale.js) | [auction-day](tests/auction-day.js), [-hard](tests/auction-hard.js), [-mistakes](tests/auction-mistakes.js), [-demo](tests/auction-demo.js), [-server](tests/auction-server.js), [sale-module](facts/test/sale-module.test.js) |
| A store and its website | [packs/store/](packs/store/README.md) over [goods.js](facts/modules/goods.js), [online.js](facts/modules/online.js), [ship.js](facts/modules/ship.js); public pages: [facts/store.js](facts/store.js); e-mails: [facts/news.js](facts/news.js), [mails/](mails/mails.js) | [store-counter](tests/store-counter.js), [-online](tests/store-online.js), [-goods](tests/store-goods.js), [-ship](tests/store-ship.js), [-parcel](tests/store-parcel.js), [-tax](tests/store-tax.js), [-mail](tests/store-mail.js), [-weak](tests/store-weak.js), [-demo](tests/store-demo.js), [-server](tests/store-server.js), [store-module](facts/test/store-module.test.js) |
| Auction lots and HiBid | [catalog.html](packs/auction/catalog.html) over [hibid.js](packs/auction/hibid.js) and [lots.js](facts/modules/lots.js) | [auction-catalog](tests/auction-catalog.js), [auction-facts-catalog](tests/auction-facts-catalog.js) |
| Auction fees and settlement | [packs/auction/feemath.js](packs/auction/feemath.js) | [auction-feemath](tests/auction-feemath.js) |
| The merchant book the office shares | [crm.html](packs/auction/crm.html), [office.js](packs/shared/office.js), [merchants.js](facts/modules/merchants.js) | [auction-office-hub](tests/auction-office-hub.js) |

## How the pieces fit

- **The register is one file, kept in small pieces.** The pieces in `src/pos/` joined in order are `pos.html`; those in `src/builder/` are
  `builder.html`. No piece is over 24 KB. Change a piece, then `npm run ready` joins them, numbers the version and refreshes the lists.
  A change made in `pos.html` itself is not lost: `node tools/parts.js --take` puts it into its piece.
  A piece that gets too big is cut in two between functions, the new one named after it (`12a-gift-cards.js` comes right after `12-…`), with a
  first line like the others'. After a merge: take the higher number in `version.json`, either side of `src/joined.json`, then `npm run ready`.
- **A shop gets one file.** `builder.html` takes `pos.html`, writes the shop's settings (`FLOW`) into it, and hands it over. A screen appears
  because the settings contain a station of that type: the `MODULES` table in [02-demo-shops.js](src/pos/02-demo-shops.js) says which.
- **Two hubs, two ages.** `hub.js` merges whole records. `facts/server.js` keeps every change as a permanent fact. New shared work goes on the
  second ([docs/WHAT-TO-BUILD.md](docs/WHAT-TO-BUILD.md)).
- **Do not edit by hand:** `pos.html`, `builder.html`, `facts.bundle.js`, `packs/restaurant/engine.js`, the practice restaurant's `try*.html` and `practice/server.js`, and the two lists (all built by `npm run ready`); files marked
  *imported* in the list; the trade pages (written by [tools/gen-landing.js](tools/gen-landing.js)); `reference/` and `single-pc/`, the
  origin shop's first release, kept for reading.

## Labels: the rule for new code

The line directly above every function says what it is for, starting with one to three keywords:

```js
/* @money @tax — tax on what is left after the discount; an exempt line contributes nothing */
```

The keywords come from one closed list (`node tools/code-index.js --tags`), so the same search finds everything. Say what the name does not:
what the function owns, refuses or costs. A file starts with a label too. After adding or changing one, run
`npm run ready` and commit what it writes. [tests/code-index.js](tests/code-index.js) fails on a missing label, an invented keyword, a list that
is behind the code, or a name above that is not where the table says.
