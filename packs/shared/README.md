# `packs/shared/` — the vertical-blind libraries

These are the pieces of the [open processing hub](../../docs/OPEN-PROCESSING-HUB.md) that know nothing about any one
vertical. The auction pack ([`packs/auction/`](../auction/)) is the first consumer; the next vertical reuses the same
files instead of copying them. Each is a single file — no dependencies, pure, whole-cents — and ships with
**negative-control proofs** in [`tests/`](../../tests) (a copy of the source with one rule broken that the test must
fail; "a test that cannot fail is not evidence").

| File | What it does | Global | Proof |
|---|---|---|---|
| `feed.js` | Build / validate / merge / search a tiny listing feed; map an item to schema.org | `HubFeed` | `tests/auction-feed.js` |
| `volume.js` | A merchant's sales → estimated monthly / annual card volume | `HubVolume` | `tests/auction-volume.js` |
| `lead.js` | Opt-in → an underwriting-ready referral (no SSN/EIN/bank); `markSubmitted` stakes the dated claim | `HubLead` | `tests/auction-lead.js` |
| `submit.js` | Lead → the dated, written registration delivered to the partner up front (channel-agnostic) | `HubSubmit` | `tests/auction-submit.js` |
| `pipeline.js` | Roll referrals into the deal-flow board (stage, volume, attribution by source) | `HubPipeline` | `tests/auction-pipeline.js` |
| `crm.js` | The merchant record: add, move through the funnel with a dated history, note, search | `HubCRM` | `tests/auction-crm.js` |
| `book.js` | The one merchant book the office screens read: this browser's own, or the office hub's last copy | `HubBook` | `tests/auction-book.js` |
| `office.js` | The office hub connection (browser only): connect, record, sync, one window at a time | `HubOffice` | `tests/auction-office-hub.js` |
| `import.js` | Switch-to-customPOS importer: another system's export → this one's records | `HubImport` | `tests/import-core.js` |
| `reconcile.js` | Read the partner's monthly statement; set `verified` from it (never self-declared); measure actual volume | `HubReconcile` | `tests/auction-reconcile.js` |

**Use.** In Node, `require('../shared/<lib>.js')` (relative to a sibling pack) or `require('./packs/shared/<lib>.js')`
from the repo root; in a browser, a `<script src="../shared/<lib>.js">` tag sets the matching global.

**Adding a vertical.** Write a *listing adapter* (your data → the generic `feed.js` shape) and *your own pricing math
if any* — then inherit the whole **forecast → referral → register → pipeline → reconcile → verified → residual** back
half for free. Keep the feed interface tiny and frozen; that narrow waist is the whole discipline.
