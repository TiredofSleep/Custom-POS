<h1 align="center">customPOS</h1>

<p align="center">
  <strong>Build your own point-of-sale. Download it. Own the code.</strong><br>
  A free, config-driven POS builder — then customize it locally with <a href="https://claude.com/claude-code">Claude Code</a>.<br>
  <em>No subscription. No lock-in. Your software, your machine, your data.</em><br>
  <strong>Built with AI. Runs without it.</strong>
</p>

<p align="center">
  <a href="https://github.com/TiredofSleep/Custom-POS/actions/workflows/ci.yml"><img src="https://github.com/TiredofSleep/Custom-POS/actions/workflows/ci.yml/badge.svg" alt="tests"></a>
</p>

<p align="center">
  <img src="press/02-dashboard.png" alt="customPOS owner dashboard — a day's sales, expenses and net profit" width="760">
  <br><sub><em>The back-office dashboard: a full day's money story — sales, cost of goods, labor, expenses, and the real bottom line.</em></sub>
</p>

<p align="center">
  <img src="press/05-pro-dark.png" alt="customPOS front-counter register — a full restaurant menu, themed to the shop's brand" width="720">
  <br><sub><em>The front counter — a real restaurant menu, the whole accent themed to the shop's own brand color, one self-contained file.</em></sub>
</p>

---

> **Status: working product, active build.** The public home of customPOS — generalized from a real
> single-file POS that ran a two-location wet cleaner (now runnable here as the [Single-PC Edition](#the-single-pc-edition--the-real-one-in-one-file)). A landing page, a builder wizard, a
> [gallery of 24 ready-to-run trade templates](docs/TEMPLATES.md), a full-featured engine, a sync hub, and
> record-only card payments are all live and tested (**184 test suites, zero console errors**). Star/watch to follow along.
> Looking for something in the code? [**CODEMAP.md**](CODEMAP.md) says where everything lives.
> The register is kept in about 45 small pieces that join into one file, so changing one thing means reading one piece, not half a megabyte.
>
> **Built with AI, runs without it.** Claude helped write this code. The program itself has no AI in it: it needs no AI account and no key, and sends nothing to one. An AI helper is one way to set it up or change it; a person who can code is another.
>
> New here? [**The road here**](docs/HISTORY.md) is the honest history + a whole-platform snapshot.
> How the origin shop still changes its live POS by asking Claude: [**Built with Claude**](#built-with-claude--a-live-shop-changed-by-asking).

## What this is

Most point-of-sale software is something you *rent*: a monthly subscription, your data on someone else's
server, and no way to change how it works. **customPOS is the opposite.**

You go to the builder, answer a few questions about your business, and download a **single self-contained
file** that *is* your POS. It runs in a browser, stores its own data, needs no install and no build step —
and the source code is **yours**. Keep it forever. Change anything. Owe no one.

Think **Webflow or Squarespace — but you download and own the actual working code**, not just the markup.

## Why it works this way

- **One file, zero build, runs offline.** No servers to rent, no dependencies to break. Open it in Chrome and
  it works.
- **You own it.** MIT licensed. Download it and it's yours — no account required to keep using it.
- **Customize it with AI.** The download comes with its own map (a `CLAUDE.md` + code guide) so you can point
  [Claude Code](https://claude.com/claude-code) at the file and change prices, workflows, receipts, or anything
  else — in plain English, on your own computer.
- **Modular.** Turn on only what your business needs — inventory, delivery routes, staff time-clock, checklists,
  and more — and leave the rest off.

## How we keep it free

The software is free and always will be. **Today you run cards on your own card machine, and customPOS records the
sale.** Charging a card from inside customPOS is still to come.

We can also introduce you to our card-processing partner. If you sign up with them, they pay us a share of what they
earn, and that is the only way we make money. The quote and the approval come from them. Cash only, or happy with the
processor you have? The POS is still 100% free and fully yours. **No paywalls, no feature gates, no subscription.**
Questions, or a card-processing quote: [custompos.org/contact.html](https://custompos.org/contact.html).

> *Software is free. Knowledge is free.* This project is a deliberate stance on how technology — and AI — should
> serve people: by helping them **own** their tools, not rent them.

The plan for charging cards is written down in [docs/PAYMENTS-MODULE.md](docs/PAYMENTS-MODULE.md). In that design the
browser never handles a card number, and a shop's processor credentials live only on its own server, never in the
downloaded file.

## Who it's for

Small businesses that want a real POS without a monthly bill or a vendor holding their data hostage —
**service shops** (dry cleaners, laundromats, alterations, repair), **food** (cafés, a real burger joint with a
kitchen display), **retail** (inventory, barcodes, receipts), and **appointment/service** businesses (salons with
staff, commission, and a booking calendar). More business types to come.

## Run a dry cleaner? There is a whole system for that

**[dry-cleaner-pos](https://github.com/TiredofSleep/dry-cleaner-pos)** is the general version of the system a two-store cleaner runs on every day:
several counters, a plant, a delivery route, heat-seal tags and a time clock, on tablets that keep working offline. Free, MIT, and separate
from the builder here. What it does and what it cannot do: [custompos.org/dry-cleaning-software.html](https://custompos.org/dry-cleaning-software.html).

## Run auctions? One system for the whole sale day

Bidder check-in, clerk, cashier, pick-up and the sellers' statements, on one shared record: [`packs/auction/house/`](packs/auction/house). Try it with a made-up sale at
[custompos.org/auction-demo.html](https://custompos.org/auction-demo.html), then see [docs/AUCTION-HOUSE.md](docs/AUCTION-HOUSE.md) to set it up. No auction house has run a sale on it yet.

## Run a store? The counter and the website share one stock count

Scan it at the counter, or let customers order on their phone, and pick it up or have it sent: [`packs/store/`](packs/store). Try it with made-up goods at
[custompos.org/store-demo.html](https://custompos.org/store-demo.html), then see [docs/ONLINE-STORE.md](docs/ONLINE-STORE.md) to set it up. No store has sold with it yet.

## The Single-PC Edition — the real one, in one file

customPOS was generalized from a real point of sale that ran a two-store wet cleaner from June to September 2026.
When that shop moved to its multi-computer successor on 30 September, the old version wasn't thrown away: it lives on as the
**Single-PC Edition** — [`single-pc/ozark-pos-single-pc.html`](single-pc/ozark-pos-single-pc.html), one file that runs
a dry-cleaning counter on one computer. Landing page: [custompos.org/single-pc.html](https://custompos.org/single-pc.html).

- **Download it, double-click it.** No server, no account, no install, no internet — it makes **zero network
  requests**, from disk or hosted (a test proves both: [`tests/single-pc.js`](tests/single-pc.js)).
- **It is the app that ran the shop**, not a rewrite: drop-off → detail → assemble → rack → pickup, house accounts and
  statements, cash drawers, route board, time clock and payroll. Cash, check, and cards run on your own stand-alone
  terminal (you type its approval code).
- **Honest limits.** Texting, emailed statements, a connected card reader, pay links, the customer tracker, photos,
  QuickBooks and multi-computer sync need a server — they are hidden and labelled, never faked. Data lives only in
  that browser on that computer; there is a full backup to one file, but **no one-click restore**.
- Starts empty: no customers, sample staff (PINs in [the read-me](single-pc/README.md)), placeholder store details and
  a sample dry-cleaner price book. MIT.
- **Next:** a modular multi-station edition built from the shop's newer system.

Its readable source and its own test gates are in [`reference/ozark-pos/`](reference/ozark-pos/) — see
[docs/OZARK-REFERENCE.md](docs/OZARK-REFERENCE.md).

## Built with Claude — a live shop, changed by asking

The shop customPOS grew out of, Ozark Cleaners (a two-store wet cleaner in Arkadelphia and Hot Springs, Arkansas), runs
on point-of-sale software built with Claude, the AI made by Anthropic, and still changes it this way. The owner says what
he wants in plain words; [Claude Code](https://claude.com/claude-code) changes the live system, writes a proof named after
the request, and the deploy goes live only if the whole suite passes on the server. The full story, with the real
requests, the safety rails and the honest limits: **[custompos.org/built-with-claude.html](https://custompos.org/built-with-claude.html)**
([`built-with-claude.html`](built-with-claude.html)).

As of Oct 12, 2026, counted from the shop's git history, desk logs and test file:

- **94 commits** to the live system since Oct 1, on **9 of the 12 days** (13 on Oct 12 alone).
- **1,226 proofs, 0 failed** on Oct 12. Since the Sept 30 switch, 91 proof sections have been added, and 43 of the 50
  headings that group them quote the owner's request.
- **48+ builds** named live in the desk logs since the switch, and **at least 6 deploys refused** by the server's full
  test run, with the shop keeping its running build each time.
- **2,082 of 2,128** commits since June 20, 2026 carry a `Co-Authored-By: Claude` line.

Money stays with the owner (refunds, voids and credits are owner-only on the shop's server, store credit needs a PIN the
server checks, and Claude can only suggest a credit), every data fix goes through the app's own functions onto its activity log, and the rule is that builds
go live at 7 PM Central unless the owner says go (a discipline the sessions follow, not a lock). The shop's own repositories are private, and its current multi-station system is
not in customPOS yet ([the plan](docs/V2-MODULAR-IMPORT.md)). A test, [`tests/claude-spotlight.js`](tests/claude-spotlight.js),
holds the page's FAQ markup to its visible FAQ, checks every link, and guards it against private details.

*Claude is made by Anthropic. customPOS is independent and not affiliated with Anthropic.*

## What's built

- ✅ **Landing page** — [`index.html`](index.html): the customPOS.com front door — the pitch, the honest
  monetization story, and the trust FAQ every owner asks. One self-contained file, light/dark.
- ✅ **Config-driven engine** — [`pos.html`](pos.html), one self-contained file. Everything below runs on it **by
  config alone** — a cleaner, a diner, a shop, and a salon on the exact same code:
  - **Money:** cash + change, cards (run on your own card machine, recorded here), **house accounts (A/R)**, sales tax, **discounts + coupon codes**,
    tips + commission, deposits, **split checks**, **refunds/voids**, printable receipts.
  - **Back office:** **end-of-day Z-report** (by tender / category; a sale counts when it is picked up, or when it is paid if you choose the cash basis), **cash-drawer count**, **labor hours**,
    **sales history** day by day, reorder + house-account balances.
  - **Operations:** **inventory** (stock, low/out, receive), **barcode scan + search**, **appointments** (book →
    check-in), **kitchen display** with bump + prep timers, **floor / table plan** (a spatial state machine —
    tables, salon chairs, auto bays, spa rooms), **quotes/estimates**, **checklists**, capacity/pacing,
    per-item routing & fan-out, timers/SLAs, flags, modifiers, 86 counts.
  - **People & customers:** **staff time-clock + PIN + clock-in welcome**, roles/tips/commission, customer
    profiles + "the usual", **loyalty + gift cards**, **ready messages** (send them yourself, or through your own server and Twilio: [docs/SETUP.md](docs/SETUP.md)), status board + in-store order screen.
  - **Worker rights** (defaults tilt toward the worker): **staff scheduling** (weekly grid, OT flag,
    publish), **breaks + real-time earnings** with meal/rest reminders, **time-off requests**, **shift
    coverage** (no double-book / no hidden OT), **incident reports** a manager must acknowledge, **tip pooling by hours**,
    and a **worker portal** — your own schedule, hours, and a **pay estimate with overtime shown at 1.5×**.
  - **Business health** (survive the hard days): **labor as % of sales** with a high-payroll flag, **gross
    margin** (cost of goods → real profit), **top items by sales + margin**, **busy-hours** bars to staff the
    rush, and a **win-back list** of lapsed regulars, with the invite written for you.
- ✅ **The builder** — [`builder.html`](builder.html): pick a trade, deep-configure clickable workstations & items,
  **download your POS** plus a generated **`CLAUDE.md`**. A [gallery of **24 starter templates**](docs/TEMPLATES.md)
  — retail, café, dry cleaner, repair, salon, bar, dispensary, bakery, butcher (by-weight), pizzeria, florist,
  laundromat, tattoo studio, a made-up burger joint (**Burger Born**), a **full-service restaurant** with a floor plan, and
  more — each ships with its trade's features already on. Many were seeded by AI personas role-playing real
  owners; **contributing a new one is the easiest way to help.** Live preview.
- ✅ **Switch wizard (bring your data)** — move off your current POS, self-serve. Paste or upload a CSV export
  (price book / catalog, customers, inventory on-hand, staff) from **SPOT, Xplor, Square, Clover, or anything that
  exports CSV** — it auto-maps the columns no matter what they're named, lets you fix any mapping, and previews the
  result. **Everything runs in your browser — nothing is uploaded.** No account, no AI needed. Two front doors on
  one reusable core ([`packs/shared/import.js`](packs/shared/import.js)): a **"Bring data from another POS" step
  built right into the builder** (your catalog, inventory, staff and customers fold straight into the POS you're
  building — migrated customers are even seeded into the downloaded app on first open), and a **standalone page**
  [`migrate.html`](migrate.html) that downloads a clean customPOS bundle (JSON + CSVs) for an existing install.
- 🚧 **Payments** — a card sale is **recorded** on the order, so the books and the drawer stay right. You run the card on
  your own machine; the POS charges nothing and never makes up an approval or a card number. **Not finished:** connecting
  the POS to a processor. The interface for it and a CardConnect/CardPointe design, modeled on a separate shop
  integration, are in [docs/PAYMENTS-MODULE.md](docs/PAYMENTS-MODULE.md).
- 🚧 **Payments service (for developers)** — [`payments/pay-server.js`](payments/pay-server.js): a standalone Node service
  with one small REST API (`/charge`, `/refund`, `/void`, `/inquire`, terminal + hosted-tokenizer) and a simulator. The
  test suite runs it against the simulator and a stand-in processor only, and customPOS does not use it yet. Try it on your own processor test
  account before any real money. [`tools/validate-cardconnect.js`](tools/validate-cardconnect.js) separately runs the
  processor's test list against that account. Guide: [`payments/README.md`](payments/README.md).
- ✅ **Multi-device hub** — [`hub.js`](hub.js), a zero-dependency Node sync server so several devices (each a
  different station) share one live POS. Sync is opt-in (`?hub=…`); the downloaded POS is fully local otherwise.
- ✅ **One-click build** — `node build.js` → `dist/custompos.html`, a single self-contained file that runs the
  whole builder with **no server** (host it anywhere as customPOS.com).
- ✅ **Open auction network + processing hub** — [`packs/auction/`](packs/auction): a demo of a different idea on
  the same free-software base — auctioneers self-host a site, publish a tiny feed, and are found by a cross-site
  search page, with the business model being the card-processing residual, not the software. Start at
  [`packs/auction/index.html`](packs/auction/index.html); the model is in
  [`docs/OPEN-PROCESSING-HUB.md`](docs/OPEN-PROCESSING-HUB.md). It also includes a **HiBid bridge**
  ([`packs/auction/catalog.html`](packs/auction/catalog.html) + [`hibid.js`](packs/auction/hibid.js)): an auctioneer
  who already pays for HiBid keeps it, but clerks lots across **unlimited free workstations** (live hub sync) and
  exports **one** configurable HiBid / Auction Flex upload through their single paid account.
- ✅ **Tested** — 149 browser test suites (plus 35 pure-Node proof suites) in [`tests/`](tests), each driving the
  real app or library, all green with zero console errors.

**Next:** the worker portal on personal-device auth, calendar-dated PTO balances, and hosting customPOS.com.
The whole build story is in [JOURNAL.md](JOURNAL.md).

### Try it
- **The landing page:** open [`index.html`](index.html).
- **Just the builder, no server:** `node build.js` then open `dist/custompos.html`.
- **Builder + engine over http:** `python3 -m http.server 8000` → visit `http://localhost:8000/builder.html`.
- **The practice restaurant:** <https://custompos.org/restaurant-demo.html>, the restaurant system with a made-up place in it. Made by [`facts/practice/`](facts/practice).
- **The practice auction:** <https://custompos.org/auction-demo.html>, the auction house with a sale half way through.
- **The practice store:** <https://custompos.org/store-demo.html>, a store's counter and its website.
- **The demo engine:** open [`pos.html`](pos.html) directly to play with the demo trades.
- **The switch wizard:** open [`migrate.html`](migrate.html) directly — paste a CSV export from your old POS and
  download a clean customPOS bundle (all in-browser, nothing uploaded).
- **The open auction network:** open [`packs/auction/index.html`](packs/auction/index.html) for a guided walkthrough
  (publish a site → cross-site search → board → pipeline → settlement).
- **The Single-PC Edition:** open [`single-pc/ozark-pos-single-pc.html`](single-pc/ozark-pos-single-pc.html) directly
  (Chrome or Edge) — a real dry cleaner's POS, one file, one computer.
- **Set up a real shop on several computers, or with automatic texts:** follow [docs/SETUP.md](docs/SETUP.md).
- **Try sharing on your own network:** `node hub.js`, then open the link it prints on each computer. The link carries the shop code, and nobody
  without that code gets in. It is `http://<host>:8090/pos.html?hub=http://<host>:8090#code=<the code>`
  on each device. This hub has no login, so it does not answer the internet.

### Run the tests
```bash
npm install
npx playwright install chromium              # playwright-core ships no browser
export CHROMIUM_EXE="$(node -e "console.log(require('playwright-core').chromium.executablePath())")"
npm test                                     # runs every tests/*.js, fails on any console error
```
CI runs the same suite on every push (see the badge above). Only when every test has passed on that commit does it publish
the landing page + builder + demo engine (`.github/workflows/pages.yml`).

## License

[MIT](LICENSE) © Brayden Sanders. Free to use, modify, and redistribute. When you download your POS, it's yours.
