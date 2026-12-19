# The Open Auction Feed — a small, frozen interface for an owned network

*Draft v0.1, 2026-12-19. The shared surface is deliberately tiny; it is meant to be explainable on one page and
to stay stable. Everything else is the site's own business, self-hosted and owned.*

## Why
Big auction marketplaces (HiBid, Proxibid, Invaluable/AuctionZip) are walled gardens, each tied to its own
software. The value an auctioneer rents is the **bidder audience**, not the software. The open-network bet is:
don't out-build the garden, make it unnecessary — let every auctioneer **own their own site** (their customPOS
file) and **publish one tiny feed** so that *anyone* can run a search/discovery site over all of them. No company
owns the marketplace; the only cost is the **card processing we host**, which is also the trust anchor (below).

This file defines that tiny feed. It reuses what customPOS already has: an **append-only log with delta sync**
(`deltaSince`). The feed is that log, turned read-only and outward.

## The discipline (why it stays small)
Federated networks die when the shared surface is big or keeps changing — nobody can join and moderation
fragments (see the research in JOURNAL for 2026-12-19). So:
- **Smallest possible fields.** A lot is the handful below, no more. Extensions are additive and optional.
- **Frozen early.** Once published, a field's meaning never changes (the same law as the engine's validators:
  widen only, never narrow).
- **No center required.** A site serves a static JSON file. A search site just reads many of them. Anyone can run
  either. There is nothing central to capture or shut down.

## Discovery
A site publishes its feed at a well-known path so an aggregator can find it from the site's domain alone:

```
https://<site>/.well-known/custompos-auction.json              (the whole catalogue)
https://<site>/.well-known/custompos-auction.json?since=<cursor> (only what changed — the delta)
```

## The feed (JSON)
```json
{
  "feed": "custompos-auction",
  "version": "0.1",
  "site": { "name": "Ridgeline Auction Co.", "url": "https://ridgeline.example", "verified": false },
  "generated": "2026-12-19T15:00:00Z",
  "cursor": 42,
  "lots": [ /* Lot objects */ ]
}
```
- **`site.verified`** — the trust anchor, and the top layer of security. `true` only when the site is a
  **boarded merchant on the hub's card-processing account** (a registered ISO processing partner; see
  [OPEN-PROCESSING-HUB.md](OPEN-PROCESSING-HUB.md)), which means it has been **underwritten by a real processor**
  and is a payable, traceable business, not an anonymous poster. Card data itself is handled entirely by the
  processor's hosted iframe/tokenization — the network never touches it. A buyer paying through the network is
  therefore protected, and a scammer cannot buy reach without first passing a processor's merchant underwriting.
  An aggregator ranks verified sites first and may hide unverified ones. This is the anti-spam web-of-trust: it
  costs nothing to publish a feed, so publishing alone earns no trust; *being a boarded, underwritten merchant*
  does. A site can **never** mark itself verified — the flag is set only from the processor's boarding +
  settlement record, and is meaningless (ignored) in a self-hosted feed an aggregator has not confirmed against
  that record.
- **`cursor`** — the max `upd` in the feed. A client that holds cursor N requests `?since=N` and receives only
  lots with `upd > N`. This is `deltaSince`, exactly as the engine already does it.

### A Lot
```json
{
  "id": "ridgeline.example:101",
  "lotNo": "101",
  "title": "Antique Oak Dresser",
  "description": "Solid quarter-sawn oak, c. 1910. Minor wear.",
  "photos": ["https://ridgeline.example/img/101-1.jpg"],
  "currentBidCents": 12500,
  "currency": "USD",
  "closeAt": "2026-12-28T19:00:00Z",
  "status": "open",
  "bidUrl": "https://ridgeline.example/lot/101",
  "category": "furniture",
  "upd": 42
}
```
| Field | Meaning |
|---|---|
| `id` | Globally unique. **Site host + `:` + lot id**, so two sites never collide. The aggregator keys on this. |
| `lotNo` | The auctioneer's own lot number, as shown to bidders. |
| `title`, `description`, `category` | What it is. Plain text; an aggregator escapes it (never trusts it as HTML). |
| `photos` | Absolute image URLs (never image bytes — the engine's blob rule). |
| `currentBidCents`, `currency` | Current price, whole cents + ISO currency. |
| `closeAt` | ISO 8601 UTC close time, or null for an in-room/absentee lot. |
| `status` | `open` · `closed` · `sold`. |
| `bidUrl` | Absolute link **back to the owning site** to place a bid. Bidding and money stay on the owner's site / the hosted layer; the aggregator only *finds* lots. |
| `upd` | The delta stamp (the log position). Monotonic. Drives `?since=`. |

### schema.org correspondence (free Google indexing)
A lot maps one-to-one onto schema.org `Product` + `Offer`, so an owning site's HTML can carry the same data as
JSON-LD and be indexed by Google with no extra work: `title→name`, `description→description`, `photos→image`,
`currentBidCents/currency→offers.price/priceCurrency`, `bidUrl→offers.url`, `status→offers.availability`,
`closeAt→offers.priceValidUntil`. The feed stays compact; the HTML carries the structured data.

## What this is NOT (kept out on purpose)
- **No bidding protocol.** Bids happen on the owning site. The feed is read-only discovery.
- **No accounts/identity in the feed.** Bidder identity lives in the hosted payment layer, shared across sites.
- **No money movement.** Settlement is `packs/auction/feemath.js` + the hosted card layer.
- **No central registry.** A directory of sites can exist and anyone can run one, but it is not part of this spec.

## The liability boundary (what `verified` promises — and what it does NOT)
This must be written the same way in the feed, the UI copy, and the terms of service: **`verified` is a
payment-security assurance only.** It means the site's card processing is boarded and secured under the hub's
processor — that a buyer's *payment* is handled safely by a real, underwritten merchant. It is **not** a
guarantee of the seller's integrity, the accuracy of a listing, the condition or authenticity of any item, or
that a sale will be honored. The network guarantees the **security of the payment system**, never **vendor
integrity**. The discovery page shows the badge as "payments secured through [hub]," not "trusted seller," and
disputes about goods are between buyer and the owning site. Keeping this line bright is what limits the network's
liability to the payment rail it actually controls.

## Reference pieces in this repo
- `packs/auction/feed.js` — build a valid feed from a site's lots, validate a feed, merge many feeds, search,
  and apply `?since` deltas. A library with proofs (`tests/auction-feed.js`), negative controls and all.
- `packs/auction/discover.html` — a self-hostable search page that reads several feeds and finds lots across
  every site, verified ones first, linking back to each to bid.
- Sample feeds: `packs/auction/samples/*.feed.json` — two example sites, so discovery works the moment you open it.

## Who moves the money (and who does compliance)
The money model is **not** auction-specific — it is the general thing, written up in
[OPEN-PROCESSING-HUB.md](OPEN-PROCESSING-HUB.md). In short: to be `verified`, a site boards its card processing
under the hub's merchant account with a **registered ISO processing partner**; the processor does the
underwriting, KYC/AML and holds/secures the card data (hosted iframe + tokenization — the network never touches
a card number). The network does **not** become a money-services business and does **not** hold funds. It earns a
**processing residual** on volume and gets the processor's reporting visibility across every boarded site, which
is what lets it set `verified` honestly and reconcile. Even a single flat posted rate undercuts the big auction
marketplaces, whose per-bidder-per-lot fees plus a 15–18% buyer's premium stack up far higher — so a site saves
money *and* the network earns the residual. (Exact rates and partner terms are business specifics, kept out of
this public spec.)

## Auctions are one source
The feed shape, the `verified`/trust mechanic and the whole money model generalize: any small business that
**lists things and takes cards** is a potential source. Auction lots are the first source type; the same tiny
interface fits retail catalogues, estate/classified listings and more. That is the argument for keeping the
shared interface small and vertical-agnostic — see [OPEN-PROCESSING-HUB.md](OPEN-PROCESSING-HUB.md).

## Next (not in this first brick)
A site that *keeps* a catalogue and serves the live feed at the well-known path; the hosted directory; the
bidder identity layer; and the reconciliation job that reads the processor's settlement record and writes
`verified`.
