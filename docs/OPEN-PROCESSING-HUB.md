# The Open Processing Hub — free, self-hosted software as a merchant-acquisition funnel

*Draft v0.1, 2026-12-19. The idea underneath the auction network ([OPEN-AUCTION-FEED.md](OPEN-AUCTION-FEED.md)),
pulled up to where it belongs: auctions are just the first source. This doc is deliberately free of partner names,
rates and commercial terms — those are business specifics kept in a private document, not in this public repo.*

## The one-sentence version
Give small businesses genuinely useful, free, self-hosted software; the one thing in the middle is a shared
**card-processing rail**; the business is the **processing residual** on the volume that flows through it. The
open software and the discovery feed are not the product — they are the reasons a merchant signs up to process.

## The chain (how the pieces connect)
**Software is distribution → listings/discovery are the hook → processing is the product → the residual is the
money.** Every piece in this repo is plumbing along that chain: it turns a free user into a boarded merchant with
a volume number attached.

| Piece | Role in the chain |
|---|---|
| `Custom-POS.html` (the app) | **Distribution** — free, self-hosted software a business actually wants. |
| `packs/auction/site.html` + `feed.js` | **The hook** — a site lists its items and publishes a tiny feed. |
| `packs/auction/discover.html` | **The hook** — cross-site search makes listings findable (verified first). |
| `packs/auction/volume.js` | **Qualify** — turns the merchant's own sales into a card-volume forecast. |
| `packs/auction/board.html` + `lead.js` | **Convert** — opt-in capture → an underwriting-ready referral (light fields + the forecast; no sensitive data). |
| the processing rail (partner) | **The product + the money** — the merchant boards, swipes, and the network earns the residual on the volume. |
| `packs/auction/pipeline.js` + `pipeline.html` | **Track** — the deal-flow board we keep for the partner (stage, volume, attribution). |
| `packs/auction/reconcile.js` | **Close the loop** — reads settlement, sets `verified` from it (never self-declared), turns the estimate into measured actual, reports variance. |

Auctions are only the first source; the same chain runs for any business that lists things and takes cards.

## The three layers
1. **The open app (distribution).** customPOS is free, MIT-licensed, single-file, self-hosted. A cleaner, an
   auctioneer, a repair shop, a market vendor can each run their own. Open-source *is* the growth engine: it
   spreads, it can be forked, there is nothing to capture. It costs the network nothing per install.
2. **The processing rail (the business).** Every install can board its card processing under the hub's merchant
   account with a registered ISO processing partner. The processor secures the card data (hosted iframe +
   tokenization — the network never touches a card number), does the underwriting and all KYC/AML, and holds the
   funds. The network is **not** a money-services business; it is a merchant-acquisition funnel that earns a
   **residual** on the processing volume it brings in. A thousand installs that never process earn nothing — the
   money is strictly in boarded merchants who actually swipe.
3. **Discovery (per-vertical, optional).** Some verticals also want to be *found*. The auction feed is the first:
   a tiny public JSON feed any site publishes and any search page can aggregate. Other verticals can add their
   own small feed on the same pattern, or none at all. Discovery is a value-add that drives sign-ups; it is not
   required to be on the rail.

## `verified`, generalized
`verified` means exactly one thing, the same for every vertical: **this is a boarded merchant on the hub's
processing account.** It is a *payment-security* assurance — the payment is handled by a real, underwritten
merchant — and explicitly **not** a vouch for the seller, the goods, or that any sale is honored (the liability
boundary in the auction spec applies network-wide). It is set only from the processor's boarding + settlement
record, never self-declared. This is the anti-spam / anti-fraud anchor across the whole network: reach is free to
publish but trust is earned only by becoming a payable, traceable merchant.

## Why a merchant saves money anyway
A merchant joining the rail is getting ordinary card processing at a competitive posted rate — typically cheaper
than the stacked fees of the marketplaces or software suites they'd otherwise pay — *and* free software on top.
So the pitch is "cheaper for you, and the network still earns its residual": the saving to the merchant and the
revenue to the network come from the same place (displacing the incumbents' higher stacked fees), not from
charging the merchant more. Honest framing: the posted rate is the network's own rate, never described as a
wholesale cost "plus a fee."

## What this means for the processing partner (the acquisition pipeline)
The partner's entire interest is **processing volume**, so the funnel must hand them, per prospective site:
1. a **lead** — business identity + contact, captured when a merchant opts in to board;
2. a **volume forecast** — computed from the merchant's own activity (for auctions, hammer totals via
   `packs/auction/feemath.js` → estimated monthly card volume); handing an ISO an underwriting-ready lead *with* a
   volume estimate is unusual and valuable;
3. **attribution + actuals** — a partner-facing view of leads, boardings, estimated vs. actual volume, and the
   residual produced, so any co-funded advertising has a measurable return.
That pipeline is vertical-agnostic: it works whether the merchant sells antiques or dry cleaning. (The partner,
the rates, the residual split and the pitch deck are business specifics kept in a private document.)

## Honest edges (build clear-eyed)
- **Revenue follows volume, not installs.** Free software with no processing attached earns nothing; the metric
  that matters is boarded merchants who swipe.
- **Compliance stays the processor's.** Underwriting, KYC, AML and card-data security are the processor's job —
  which is what keeps the hub light and legal. The network never holds funds or card data.
- **The shared interface must stay tiny and vertical-agnostic.** The moment it bloats or forks per vertical, the
  "any source" property is lost. Keep feeds small and frozen; put vertical specifics in optional extensions.

## Status
The whole chain is built and proven as a reference implementation (each piece a small, pure library with negative-
control proofs + a page): feed/publisher/discovery (auction vertical), the volume estimator, the boarding-referral
capture, the partner attribution dashboard, and the reconciliation job that reads the processor's settlement record
and writes `verified` (from settlement only, never self-declared) while turning the estimate into measured actual.
What remains is the real-world wiring: a hosted directory, bidder identity, and plugging the reconciliation job
into the actual processor settlement export. The partner-specific pitch lives in a private doc, not here.