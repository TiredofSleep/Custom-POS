# The auction pack — an open auction network on an open processing hub

**Looking for the system a house runs on sale day?** That is [`house/`](house/README.md): check-in, clerk, cashier, pick-up and the sellers' money. What follows is the network around it.

This pack is two things stacked. On top: a **free, self-hosted way for auctioneers to list items, be found across
many independent sites, and settle a sale** — with no marketplace in the middle. Underneath: the **open processing
hub** that pays for it — the real asset is card processing, and the open software + discovery are how a merchant
ends up signing up for it. Auctions are simply the first *source*; the same pieces fit any business that lists
things and takes cards. The why is in [`docs/OPEN-AUCTION-FEED.md`](../../docs/OPEN-AUCTION-FEED.md) (the feed spec +
the liability boundary) and [`docs/OPEN-PROCESSING-HUB.md`](../../docs/OPEN-PROCESSING-HUB.md) (the general model).

> **Start here:** open [`index.html`](index.html) — a guided walkthrough of the whole chain with demo data.

## The chain

**Software is distribution → listings are the hook → card processing is the product → the residual is the money.**
Each link is one file. The **vertical-blind libraries live in [`packs/shared/`](../shared/)** — reused by any
vertical — while the **auction-specific pieces live here** in `packs/auction/` (the pages + `feemath.js`). Each
library is a single file, no dependencies, pure, whole-cents, and ships with **negative-control proofs** (a copy of
the source with one rule broken that the test must fail — "a test that cannot fail is not evidence"). In Node,
`require('../shared/<lib>.js')` for a shared library or `require('./feemath.js')` for the auction math; in a browser,
a `<script>` tag sets a global (`HubFeed`, `HubVolume`, `HubLead`, `HubSubmit`, `HubPipeline`,
`HubReconcile`, `AuctionFeeMath`).

| File | Role | Proof |
|---|---|---|
| `../shared/feed.js` | Build / validate / merge / search a tiny site feed; map a lot to schema.org. `authorize()` makes the verified badge come from the hub&rsquo;s settlement-derived list, never a site&rsquo;s own feed | `tests/auction-feed.js` |
| `site.html` | What an auctioneer self-hosts: lists lots, emits the `.well-known` feed, **generates a static indexable site** | `tests/auction-site.js` |
| `sitegen.js` | Turns a feed into real static pages — one indexable HTML page per lot (canonical + JSON-LD), an index, `sitemap.xml`, `robots.txt`; sold lots become permanent "sold for $X" pages | `tests/auction-sitegen.js` |
| `directory.js` | The light network hub (the "webring"): a directory of participating sites, `relatedTo` peer ranking (verified-first), crawlable dofollow cross-links, and the feed-URL list that drives discovery | `tests/auction-directory.js` |
| `discover.html` + `verified-sites.json` | Cross-site search over many feeds, verified-first &mdash; the &ldquo;payments secured&rdquo; badge is decided by the hub&rsquo;s `verified-sites.json` authority (fetched), never by a site&rsquo;s own feed claim | `tests/auction-discover.js` |
| `../shared/volume.js` | A site's sales → estimated monthly/annual card volume | `tests/auction-volume.js` |
| `../shared/lead.js` + `board.html` | Opt-in → an underwriting-ready referral (no SSN/EIN/bank, ever); `markSubmitted` stakes the dated claim | `tests/auction-lead.js`, `tests/auction-board.js` |
| `../shared/submit.js` | Lead → the dated, written registration delivered to the partner up front (channel-agnostic; no sensitive data) | `tests/auction-submit.js` |
| `../shared/crm.js` + `crm.html` | The merchant book of record under the pipeline: add a merchant, move them through the funnel with a dated history, add notes, search. A CRM record IS a lead, so pipeline/reconcile read it with no adapter; the screen keeps the book in-browser and shows the pipeline summary computed live from it | `tests/auction-crm.js`, `tests/auction-crm-screen.js` |
| `../shared/book.js` | The one merchant book the three office screens read: this browser's own, or the last copy of the office hub's. Neither ever overwrites the other | `tests/auction-book.js`, `tests/auction-unify.js` |
| `../shared/office.js` | The office hub connection: one merchant book on every office computer, each change its own fact ([how to set it up](#one-merchant-book-on-every-office-computer)) | `tests/auction-office-hub.js`, `facts/test/merchants-module.test.js` |
| `../shared/pipeline.js` + `pipeline.html` | The deal-flow board kept for the processing office (stage, volume, attribution). Reads the shared CRM book when there is one, its own demo otherwise | `tests/auction-pipeline.js`, `tests/auction-dashboard.js` |
| `../shared/reconcile.js` + `reconcile.html` | Reads settlement; sets `verified` from it (never self-declared); measures actual volume. The screen is the office tool: paste the processor&rsquo;s residual statement, see who is verified / the variance / the residual owed / boarded merchants missing from the statement, and export the hub-verified host list the public badge should trust. Reconciles the shared CRM book when there is one | `tests/auction-reconcile.js`, `tests/auction-reconcile-screen.js` |
| `feemath.js` | The money math of a sale (commission, premium, tax, invoice, statement) | `tests/auction-feemath.js` |
| `hibid.js` + `catalog.html` | **Feed HiBid without leaving it.** Clerk lots on unlimited free workstations, then export ONE configurable HiBid / Auction Flex upload (+ a lot-numbered photo plan); import an existing catalog back in. **Live sharing is the v2 facts module** (`facts/modules/lots.js`): field-by-field merge, a withdrawal that is kept and can be restored, and lots keyed by their own id so a reused number is flagged, not merged. v1 (no key) stays the free single-workstation / plain-hub path. | `tests/hibid.js`, `tests/auction-catalog.js`, `tests/auction-facts-catalog.js`, `facts/test/lots-module.test.js` |
| `index.html` | The guided demo front door | `tests/auction-index.js` |

### Running the demo
Open [`index.html`](index.html) (or any page) straight from disk. One exception: `discover.html` fetches live feeds,
which browsers block over `file://`, so it falls back to a built-in demo — to see real cross-site fetching, serve the
folder over http (e.g. `python3 -m http.server`) and open `discover.html` there. Run every proof with
`node run-tests.js` from the repo root.

### Trust & safety, in one place
`verified` means only that a site's payments are secured through the processing rail — **never** a vouch for the
seller or the goods. The network is not a money-services business: it never touches card data (the processor's
hosted iframe + tokenization does), never holds funds, and never collects a merchant's SSN/EIN/bank (that lives
only on the processor's own secure application). `verified` is set only from a real, recent settlement record.

### Adding another vertical
Only `feemath.js` and the auction pages are auction-specific. `feed.js`, `volume.js`, `lead.js`, `submit.js`,
`crm.js`, `pipeline.js` and `reconcile.js` are already vertical-blind and live in [`packs/shared/`](../shared/). A new vertical writes a *listing adapter* (its data → the generic feed)
and *its own pricing math if any* — then inherits the whole forecast → referral → pipeline → reconcile → verified →
residual back half for free. Keep the feed interface tiny and frozen; that narrow waist is the whole discipline.

---

## One merchant book on every office computer

`crm.html`, `pipeline.html` and `reconcile.html` work on one computer with nothing to set up. To share one book across the office, run
the **office hub** (Node 22+), on its own database and separate from any shop or auction hub:

```
CUSTOMPOS_ADMIN_KEY=<long random> node facts/server.js --office --db ../custompos-office-data/office.db --port 8791 --host <this computer's address on your network>
```

Give each computer its own name and key (shown once; only its hash is kept):

```
curl -X POST http://<hub>:8791/v2/admin/enroll -H "x-custompos-admin: <the operator key>" -H "content-type: application/json" -d '{"station":"front-office"}'
```

Then, on that computer, open `http://<hub>:8791/`, go to **Share this book with the office**, and enter the name and key. The pipeline and
the reconciliation on that computer follow with nothing more to set up.

- **Why its own hub.** A hub hands every fact to every device enrolled on it. On the auction's hub, every clerk's tablet would hold the
  merchant book. So a shop hub refuses merchant facts, and the office hub refuses everything else.
- **Two people, one merchant.** Changes merge field by field; every note and stage move is kept, with the computer it came from. Two
  merchants entered under one name are both kept and shown, because a statement is matched by name.
- **Hub down.** Changes are saved on the computer, shown as *waiting to send*, and go by themselves when it is back.
- **Merchants already in a browser** stay there untouched. A button sends the real ones up with their dates; the demo ones never go.
- **A lost computer** is cut off on its own: the same call to `/v2/admin/revoke`. It keeps the copy it already had, but gets nothing new.
- **Beyond your own network**, put HTTPS in front ([docs/HUB-SYNC.md](../../docs/HUB-SYNC.md)): over plain `http` the keys and the book can be read on the way.

## Feeding HiBid — keep your account, add free workstations (`hibid.js` + `catalog.html`)

Most auctioneers already run on **HiBid** and pay for it. The open network above is the long game; this is the piece
an auctioneer can use **today without leaving HiBid**. HiBid has no public post-in API — a catalog reaches it as a
**CSV**, built in **Auction Flex / Auction Flex 360** (Sandhills' own software, which uploads to HiBid) or dropped into
a seller console, with lot photos in a **ZIP named by lot number**. So the bridge is file-based and deliberately
**format-flexible** in both directions.

**The workflow it unlocks — one paid upload account, unlimited free clerking stations:**
1. Open [`catalog.html`](catalog.html) on every data-entry computer and share **one live lot list**. Two ways:
   - **Live sharing (v2, best for several stations):** run the facts hub (`node facts/server.js`), enroll each
     workstation once for its own key, and enter the hub address + this station's name + key. Edits merge **field by
     field** (two clerks on one lot both keep their edit), a withdrawal is kept and can be restored, and a lot is keyed
     by its own id — so two clerks who reuse a number get **both lots and a flagged clash**, never a silent merge. A lost
     workstation is cut off on its own (its key revoked), without disturbing the others.
   - **Free & solo (v1):** leave the key blank to clerk on one computer, or point several at a plain `node hub.js`
     (`catalog.html?hub=<url>`) and **merge** each station's export at the end.
2. Clerks enter lots from anywhere — unlimited free stations.
3. One person picks a column template (**Auction Flex 360 / HiBid / generic**, every header editable to match the
   real template), downloads the **lots CSV** and the **lot-numbered photo checklist**, and uploads through the
   **single paid HiBid account**.
4. Coming the other way: paste or upload an existing HiBid/Auction Flex/spreadsheet export and it is **auto-mapped**
   back into the catalog (columns match no matter what they're named).

No hub? Each station still catalogs locally and you **merge** their exports (deduped by lot number) at the end.

**The library** is one file, no dependencies. In Node: `const HB = require('./packs/auction/hibid.js')`; in a browser,
`<script src="packs/auction/hibid.js">` sets the global `HubHiBid`. Money is in **dollars** (rounded to the cent),
matching the lot entry and HiBid. It never throws on external data — bad rows are skipped and counted.

| Function | What it does |
|---|---|
| `fromCSV(text, overrides?)` | Import a lot catalog from any system; auto-maps columns → `{ lots, report, headers, mapping }` |
| `suggestMapping(headers)` / `applyMapping(parsed, mapping)` | The two halves of the auto-map, if you want to drive it yourself |
| `toCSV(lots, opts)` | Export a HiBid/Auction-Flex-shaped CSV. `opts.preset` = `auctionflex`\|`hibid`\|`generic` (or `null` to use only `opts.columns`); `opts.columns` = `{ field: "Header" }` to match any exact template; `opts.money` to format money cells |
| `COLUMN_PRESETS` | The named header templates (all overridable) |
| `mergeLots(...sets)` | Fold many stations' lot lists into one, deduped by lot number (later non-empty fields win) |
| `photoNames(lotNo, n, opts)` / `photoPlan(lots, opts)` | The lot-numbered photo filename convention (`<lot>.jpg`, `<lot>-2.jpg`, …) + which lots are missing photos |
| `validateLots(lots)` | Pre-upload guards: every lot needs a number and a title; lot numbers must be unique |

The lot model: `{ lotNo, title, description, category, qty, startBid, estLow, estHigh, reserve, consignor }`
(`title` is Auction Flex's "lead"). **Proofs:** `node tests/hibid.js` (pure Node, 7 proofs / 12 negative controls)
and `node tests/auction-catalog.js` (two workstations converging through a live `hub.js`).

---

## The money math (`feemath.js`)

This is the money math an auction company settles a sale with: what a consignor pays in commission and fees, what a
buyer pays in premium and tax, the buyer's invoice, and the consignor's settlement statement. It was the first piece of
the auction pack, written for an auction customer and kept generic so any auction company can use it.

It is a library with no screens and no storage. It never moves money: it works out the numbers and shows its working,
and a person decides what happens next.

- **One file, no dependencies.** In Node: `const F = require('./packs/auction/feemath.js')`. In a browser, a plain
  `<script src="packs/auction/feemath.js">` sets the global `AuctionFeeMath`.
- **Proofs:** `node tests/auction-feemath.js` (pure Node, no browser). `node run-tests.js` runs it with every other suite.

## The rules it enforces

1. **Whole cents only.** Every amount is a whole number of cents. Rates are whole **basis points** (1000 = 10.00%). Tax
   rates are whole **thousandths of a percent** (9875 = 9.875%).
2. **Rounding is half up, done once**, at the level the rule names: `(cents x bp + 5000) div 10000`. A tax is
   `(cents x rate + 50000) div 100000`. The division is exact whole-number division, so a total never drifts by a cent.
3. **A ceiling of $10,000,000.00.** Every amount, and every total the math adds up (an invoice total and a statement's
   holdback included), stays at or under it. A sold price is at least 1 cent. A quantity may be up to 1,000,000,000 (the
   plan sets no quantity limit, so the same number is reused and the money ceiling does the real work).
4. **Bad input is refused, never fixed up.** A fraction of a cent, a number written as text, NaN, Infinity, a negative
   where none belongs, an amount over the ceiling, a field the rule does not know (a misspelt `capcents` would silently
   drop a cap), an impossible date, a tax class with no rule, a value that could mean two things (a cap of $0.00): each
   throws a `FeeMathError` with `code: 'FEEMATH_REFUSED'` and a `path` naming the field. Nothing is clipped or guessed.
5. **Inputs are never changed**, and the same input always gives the same output. No clock, no randomness, no I/O.
6. **Every result shows its working.** Each one carries `mathVersion: 1` and `mathText`, the arithmetic written out for a
   person to check ("Lot 7: $100.00 x 30.00% + $10.00 x 20.00% = $32.00"). The working always adds up to the number
   charged: when an invoice rounds its premium once, no line claims a rounding of its own.

## The functions

### `roundBp(cents, bp)` and `roundMilliPct(cents, rateMilliPct)`
Cents times a rate, rounded half up once. Return whole cents. Refuse a fraction, a negative, a rate above 100%, or cents
above the ceiling.

### `commission(sched, lines)`
One consignor's commission and schedule fees for one sale.

The **schedule** (stamped into the consignor's contract):

| Field | Meaning |
|---|---|
| `kind` | `flat` (one rate), `sliding` (the WHOLE amount at the rate of the bracket it falls in) or `incremental` (each slice at its own rate) |
| `basis` | `item` (each unit's price), `line` (the hammer line's total) or `consignor` (the consignor's sold total in the sale) |
| `brackets` | `[{ uptoCents, bp }]`, bounds rising, **each bound included in its bracket** ("up to $100.00" includes $100.00); the last bracket has `uptoCents: null` |
| `minCents`, `capCents` | optional minimum and cap, applied at the basis's own level: each item, each line, or the consignor's total. A cap of $0.00 is refused (leave it out for no cap; write the rate as bp 0 for no commission) |
| `lotFeeCents` | optional fee per lot |
| `lotFeeOn` | `sold` (the default: lots that sold) or `offered` (every lot offered) |
| `noSaleFeeCents`, `titledNoSaleFeeCents` | optional fee for a lot that did not sell; the titled amount applies when the lot is titled and the schedule sets one. A titled fee of $0.00 is refused (leave it out and titled lots pay the plain fee) |
| `buybackFee` | optional `{ bp }` (a rate on the buyback price) or `{ cents }` (a flat amount per buyback). A rate on a buyback with no price is refused |

Each **line** is `{ lotNo, line?, unitCents, qty, mode, passed?, buyback?, titled? }`, where `mode` is `each` (times the
money: the line is `unitCents x qty`), `onemoney` (one price for the whole lot) or `choice` (one line per item taken,
such as 12A and 12B, so `qty` must be 1). `lotNo` is text with no space at either end; a choice or split lot puts its
suffix in `line`. Two spellings that print the same (`12A`, and `12` with line `A`) are refused, and so is a buyback
that says `passed: false`.

Returns `{ cents, perUnit[], fees[], feesCents, totalCents, mathText, ... }`. `cents` is the commission alone, `feesCents`
the schedule's fees, `totalCents` both. Passed and bought-back lines earn no commission.

### `premium(prem, lineCents)`
The buyer's premium on one hammer line of at least 1 cent. `prem` is `{ kind?, brackets, minCents?, capCents? }`. A
premium with two or more tiers must say `sliding` or `incremental`, because the math never guesses which one. The minimum
and cap apply per line (a cap of $0.00 is refused). Returns `{ cents, exact, clamp, parts[], mathText }`. `exact` is the
unrounded amount after the minimum and cap (in cents x 10000), kept for an invoice that rounds once over all its lines.

### `tax(lines, taxTerms, cert, saleDate)`
Sales tax on one buyer's lines. `taxTerms` is
`{ rateMilliPct, premiumTaxed, classes, certValidOnExpiryDay?, certWithoutExpiryCounts? }`, and `classes` gives each class
(`general`, `farm`, `titled`, `other`) a rule: `taxable`, `exempt`, or `exemptWithCert` (exempt only with a certificate
that counts on the sale date). The premium is in the base only when `premiumTaxed` is true. The rate is applied once to
the whole base. Each line is `{ lotNo, taxClass, lineCents (at least 1 cent), premiumCents? }`. `saleDate` is written
`YYYY-MM-DD`. Returns `{ cents, baseCents, cert: { counts, status, reason }, lines[], mathText }`. The certificate's
`status` (`valid`, `expired`, `expiresToday`, `noExpiry`, `none`) lets a screen warn about an expired certificate.

### `invoice(terms, lines, payments, fees, adjustments, ctx)`
One buyer's invoice for one sale:

**balance = hammer + premium + tax + fees +/- adjustments - payments**

- `terms` carries a premium table for `floor` and `online` (with `phone` and `absentee` optional; when a sale has none
  for them, those bids pay the floor's), the tax terms, and `rounding: { premium: 'line' | 'invoice', tax: 'invoice' }`.
  Rounded per invoice, the premium is the exact sum of the line premiums (each after its own minimum and cap) rounded
  once, and the taxed premium is the taxable lines' exact premium rounded once.
- Each line also carries its `channel` and `taxClass`. A line marked `held: true` (disputed, or two hammers on one lot)
  is listed but never due. If lines carry a `bidderNo`, they must all name the same buyer.
- Payments count net. A voided or returned (bounced) payment counts 0. A refund comes off its payment, can never be
  larger than it, and is refused on a voided or returned payment.
- A write-off or waiver can only lower what is owed, and together they may bring the balance to $0.00 and **no lower**:
  forgiving more than is still owed would become a refund claim, which is a person's decision. The total of write-offs
  and waivers comes back as `forgivenCents`.
- Adjustments can never take the invoice below zero or past the ceiling.
- `ctx` is `{ saleDate, cert }`, for the tax.

Returns every part, `totalCents`, `paidCents`, `balanceCents` (negative means overpaid), `forgivenCents` and `mathText`.

### `statement(contract, lines, expenses, advances, unpaidRisk)`
One consignor's settlement statement for one sale, from the contract's stamped schedule:

**net = gross - commission - fees - expenses - advances - holdback**, so gross = net + commission + fees + expenses +
advances + holdback.

- **gross** is the consignor's sold lines.
- **The paid rule (the conservative one):** a line counts as paid by its buyer only when that buyer's **whole invoice for
  the sale** is at $0.00 or less **without counting write-offs and waivers as payment**. Each sold line carries its
  `hammerId`, its buyer's invoice balance (`buyerBalanceCents`) and how much of that invoice was forgiven
  (`buyerForgivenCents`, the invoice's `forgivenCents`; 0 if none). A buyer who paid $600 of a $1,100 invoice and had the
  rest written off has not paid for a $1,000 lot. The contract setting `forgivenCountsAsPaid: true` counts forgiveness as
  paid instead (then `buyerForgivenCents` may be left out).
- Lines that name the same `bidderNo` must agree on its balance and forgiven amount, and a line that names a `contractId`
  must be on this statement's contract.
- Under `unpaidRisk: 'consignor'`, an unpaid line is held back in full. Under `'house'`, the house pays it as if
  collected. A disputed line is held back under both.
- Commission is worked out on every sold line, so when every held line is collected the consignor is owed exactly what
  was held back.
- **The further holdback.** A held line may never clear (a hammer is voided, a lot comes back unsold). Then the consignor
  is owed commission and fees on what is left, and that can be **more** than was deducted: a sliding rate that falls as
  the total rises, a no-sale fee larger than the lot fee, a minimum larger than the hammer. The statement holds that
  difference back too (`extraHoldbackCents`, beside `heldLinesCents`), so nothing is paid now that a later statement
  would take back. It is the worst case over every way the held lines could end, exact on the item and line bases and,
  on the consignor basis, for up to 16 held lines. Past 16 on the consignor basis a safe bound is used, which can hold
  back somewhat more than the exact worst case (in testing, about one lot's no-sale fee). Whatever is held back is
  released when the lines clear.
- A net below zero is shown as it is ("nothing is payable now"), not clipped.

### Also exported
`MATH_VERSION` (1), `MAX_CENTS`, `MAX_BP`, `MAX_MILLI_PCT`, `FeeMathError`, and `formatCents(cents)` ("$1,234.56").

## Choices made where the plan left one open

Each of these is the cautious reading. Where an auction company may reasonably decide otherwise, it is a setting.

| Question | What the math does | To change it |
|---|---|---|
| Does "up to $100.00" include $100.00? | Yes, every bracket bound is included | Write the bound you mean (`9999` for "under $100.00") |
| Lot fee on lots that did not sell? | No, sold lots only, and once per lot (not per choice taking) | `lotFeeOn: 'offered'` |
| Titled no-sale with no titled fee set? | The plain no-sale fee. A titled fee of $0.00 is refused as ambiguous | Set `titledNoSaleFeeCents` |
| A cap of $0.00 | Refused: it would zero every charge | Leave the cap out, or write bp 0 |
| A buyback | No commission and no no-sale fee. The buyback fee is per buyback line. Not in gross. A rate fee needs a price | |
| One-money and choice lines on an item basis | One unit at the hammer price. A choice line must have qty 1 | |
| How large a quantity? | Up to 1,000,000,000; the $10,000,000.00 money ceiling is the real limit | |
| A minimum on a consignor who sold nothing | No commission at all | |
| A multi-tier premium with no kind | Refused, never guessed | Say `sliding` or `incremental` |
| Phone and absentee bids with no premium table of their own | The floor table | Give them their own table |
| A certificate on its expiry day | Counts as expired | `certValidOnExpiryDay: true` |
| A certificate with no expiry date | Does not count | `certWithoutExpiryCounts: true` |
| Which classes a certificate covers | Every class marked `exemptWithCert` (mark only the classes the certificate covers) | |
| A tax class with no rule | Refused, never guessed | Give the class a rule |
| Fees in the tax base | Never, in math version 1 | A new math version |
| Taxed premium when the premium rounds per invoice | The taxed lines' exact premium, rounded once, then the tax rounded once | |
| Is a written-off or waived invoice "paid" for the consignor? | No: forgiveness is not payment, so the consignor's line waits (consignor risk) | Contract `forgivenCountsAsPaid: true` |
| Forgiving more than is owed | Refused; forgiveness stops at $0.00 | Record a correction (a person's decision) |
| A held line that may never clear | Held back in full, plus the worst case of the commission and fees it could leave owing | |
| Contract charges (their rule is not defined yet) | Refused; record each as an expense | A new math version |
| Line-by-line payment matching | Not used. Only a whole invoice at $0.00 or less counts as paid | A later version |

## Questions to settle with the auction company

Each has a cautious default today; the answer becomes a setting, not a rewrite.

1. Does a write-off or waiver count as the buyer having paid, for paying the consignor? (Default: no. `forgivenCountsAsPaid`.)
2. Is an exemption certificate good through its expiry date, or expired on it? (Default: expired on it. `certValidOnExpiryDay`.)
3. Does a certificate with no expiry date count? (Default: no. `certWithoutExpiryCounts`.)
4. Is the lot fee charged on every lot offered, or only on lots that sell? (Default: sold only. `lotFeeOn`.)
5. Should a titled lot that does not sell pay a different no-sale fee, and could it ever be free? (Default: the plain fee; $0.00 is refused.)
6. How large can one consignor's sale be? Totals past $10,000,000.00 are refused today.
7. Are contract charges (advertising, trucking and so on) ever a percentage of gross, or always flat? Until that is known they go in as expenses.

## Not in this unit

No facts, hub, screens or storage, and no spreadsheet page (that comes next). No card fee is calculated: a fee arrives as an
amount. No digest of a statement is made. No published vendor example is pinned in the proofs, because none has had all of its
inputs checked yet. Every proof figure is worked by hand in the test file's comments.

## The proofs

`tests/auction-feemath.js` holds 24 proofs: the sliding-vs-incremental headline ($22.00 vs $32.00 on $110.00), inclusive
bracket bounds, the three bases on the same sales, the minimum and cap at each basis, the fees, the premium by channel, tax
with valid, expired and missing certificates, rounding at each level, refusals of bad input, an invoice and a statement worked
end to end, the paid rule, the version stamp and working, purity, the module's shape, the function labels, a personal-data
guard, and, from a second look by an independent reference build, a differential fuzz and a code review: the premium rounded
once over capped lines with the premium taxed, fee edges, large quantities, the further holdback (checked by brute force over
every way the held lines could end), forgiveness that is not payment, working that matches the number, and one buyer / one
consignor / one spelling per lot. Each proof names the failure it prevents and has **negative controls**: copies of
`feemath.js` with one rule broken, which the proof must fail. A test that cannot fail is not evidence.
