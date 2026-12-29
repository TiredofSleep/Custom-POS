# customPOS Payments Service

A small, zero-dependency Node service that puts one plain HTTP API in front of **CardConnect / CardPointe (Fiserv)**, for
a developer connecting a point of sale to a processor. It runs on the merchant's own server.

> **Not ready for real cards.**
> - The tests run it against its built-in **simulator** and a **stand-in processor** that loses answers on purpose. It
>   has no recorded run against the real processor. The CardConnect code follows a separate shop integration
>   ([docs/PAYMENTS-MODULE.md](../docs/PAYMENTS-MODULE.md)).
> - **customPOS does not use it yet.** The POS records a card sale you ran on your own card machine.
> - Read [Known gaps](#known-gaps-before-real-money) before you build on it.
> - Signing a shop up with the processor, step by step: [docs/CARDPOINTE-ONBOARDING.md](../docs/CARDPOINTE-ONBOARDING.md).

The service and customPOS are both free. How the project is paid is on the [front page](../README.md#how-we-keep-it-free).

---

## How it is meant to work

The full card number goes from the browser or the terminal to the processor. The POS and this service get a token:

```
   Browser (any POS)                 This service (merchant's server)         CardConnect / Fiserv
   ─────────────────                 ────────────────────────────────         ────────────────────
   [hosted iFrame tokenizer]  ──card──────────────────────────────────────▶  tokenize  ──▶  TOKEN
        │  (or a registered terminal reads the tap/dip/swipe)                                  │
        ▼                                                                                      │
   token ──────────▶  POS backend  ──POST /charge {token, amountCents}──▶  charge the token ──▶ approved
```

1. The **browser** captures the card with the processor's **hosted iFrame** (card-not-present) or a
   **registered physical terminal** (card-present). Either way it produces a **token**, never a card number.
2. The **POS backend** calls this service with the token: `POST /charge`, `/refund`, `/void`.
3. This service calls CardConnect and returns a **normalized** result.

A security code is card data too. If you send `cvv` to `/charge`, it passes through the POS backend and this service, so
never store or log it. Which PCI rules apply depends on how the shop takes cards: ask the processor.

---

## Run it

```bash
# Simulator — no processor, no account. Integrate and demo end-to-end today:
PAY_KEY=devsecret node payments/pay-server.js        # or:  npm run pay

# CardConnect test system (UAT) — credentials from the environment, never the repo:
PAY_KEY=$(openssl rand -hex 24) \
PAY_PROVIDER=cardconnect CP_ENV=uat \
CP_SITE=yoursite CP_MID=496xxxxxxxxx CP_USER=apiuser CP_PASS=... \
  node payments/pay-server.js

# Real cards: CP_ENV=prod. Not before the known gaps below are closed and your processor agrees.
```

### Environment

| Var | What it is | From |
|---|---|---|
| `PAY_KEY` | Shared secret; callers send `Authorization: Bearer <PAY_KEY>` | you generate it |
| `PAY_PROVIDER` | `cardconnect` or `sim` (defaults to `cardconnect` when `CP_MID` is set, else `sim`) | you |
| `PAY_PORT` | Port to listen on (default `8091`) | you |
| `PAY_DATA` | Folder for its record of charges (default `pay-data/`). Keep it, back it up, and give each running service its own | you |
| `CP_ENV` | `uat` (testing) or `prod` (live) | you |
| `CP_SITE` | CardConnect site prefix | processor onboarding |
| `CP_MID` | Merchant ID (one per location) | processor onboarding |
| `CP_USER` / `CP_PASS` | Gateway API credentials | processor onboarding |
| `CP_TERM_HOST` / `CP_TERM_HSN` / `CP_TERM_KEY` | Physical-terminal host, serial, key | only if using a terminal |

It does not start without a `PAY_KEY`.

With no `CP_*` vars set it runs the **simulator**, so a POS can be built and demoed before any merchant account exists. No
money moves. The last two digits of the amount pick the ending:

| Amount ends in | What happens |
|---|---|
| `.13` | declined |
| `.14` | the answer is lost: the first request says `unknown`, asking again with the same key finds the payment |
| `.15` | only half is approved: `partial` |
| anything else | approved |

---

## REST API

All amounts are **integer cents** (`1250` = $12.50) — this service converts to whatever the processor wants
(the gateway takes a dollar string, a terminal takes cents; you never deal with that). Every money endpoint
requires `Authorization: Bearer <PAY_KEY>`.

| Method & path | Body | Returns |
|---|---|---|
| `GET /health` | — | `{ ok, provider, mode, terminal }` (public) |
| `GET /tokenizer` | — | `{ url, mode }` — the hosted-iFrame URL to embed (public) |
| `POST /charge` | `{ idemKey, amountCents, token, cvv?, expiry?, capture?, ecomind?, cof?, cofscheduled? }` | normalized result |
| `POST /refund` | `{ idemKey, ref, amountCents? }` (omit amount = all that is left) | normalized result |
| `POST /void` | `{ ref }` | normalized result |
| `GET /inquire/:ref` | — | normalized status |
| `POST /terminal/connect` | — | `{ status }` |
| `POST /terminal/charge` | `{ idemKey, amountCents }` | normalized result (customer taps the terminal) |

**Normalized result** (identical shape for every provider, so the POS never parses processor fields):

```json
{ "status": "approved", "ref": "123456789012", "brand": "Visa", "last4": "1443",
  "amountCents": 1250, "authcode": "OK", "cvv": "M", "message": "Approval" }
```

`ref` (the CardConnect *retref*) is what you keep on the sale and pass back to `/refund` and `/void`. `amountCents` is what
the processor approved, not what you asked for. `status` tells you what to do:

| `status` | Meaning | What the POS does |
|---|---|---|
| `approved` | paid in full | record it |
| `partial` | less was approved, **and that part was taken** (`amountCents`, `remainingCents`) | collect the rest, or `/void` it |
| `declined` | the bank said no | ask for another card |
| `error` | nothing was charged, and that is certain | try again |
| `unknown` | nobody could confirm it: **the card may have been charged** | do not charge again. Ask later with the same `idemKey`, or check with the processor |
| `refunded` / `voided` | done | record it |

### One key per sale

Send an `idemKey` with every charge and refund, make a new one for each sale, and send **the same one** on a retry. The key
is written to disk before the processor is called, so this holds after a crash too:

- if money already moved, you get the first answer again, with `"repeat": true`;
- if the first request is still going, you wait for its answer;
- if its answer was never known, the processor is asked again and the card is not charged;
- after `declined` or `error`, the card is tried again;
- the same key with a different amount is refused (HTTP 409).

### When an answer is lost

A charge can go through even though its answer never arrives. The service looks it up by its order number, looks again
once the charge can no longer land, and cancels it if it still cannot be found. Only then does it say `error`. This can
take a few minutes on a terminal, so do not give up on the request early; if you must, send it again with the same key.

A lost **refund** cannot be looked up this way. It answers `unknown` and is never sent again under that key.

### Never more back than was taken

The service keeps its own list of what each card was charged and what went back. A refund is refused (`error`, with the amount that
is left) when it is more than what is left on that charge, when the charge was voided, or when this service never took it. A
refund nobody could confirm counts as given back. So keep the `pay-data` folder when you move the service to another computer: for a
charge that is not in it, refund on the processor's own page.

### Example

```bash
# 1) browser tokenizes the card via GET /tokenizer's iFrame  ->  token "9418...1443"
# 2) charge it:
curl -sX POST http://localhost:8091/charge \
  -H "Authorization: Bearer $PAY_KEY" -H "Content-Type: application/json" \
  -d '{ "idemKey": "order-1042-1", "amountCents": 1250, "token": "9418594164541443", "cvv": "123", "ecomind": "E" }'
# -> { "status":"approved", "ref":"...", "brand":"Visa", "last4":"1443", ... }
```

---

## Integrate any POS

**customPOS** has a `PAYMENTS` interface (`charge` / `refund`) whose only adapter today records the sale. An adapter for
this service still has to be written, and the POS has to learn to wait for the processor's answer (today it expects one
at once) and to handle `partial` and `unknown`.

**Another POS** has two steps:

1. **Capture** — embed the iFrame from `GET /tokenizer` on your checkout page (or connect a terminal). You get a
   token back in the browser.
2. **Charge** — from your backend, `POST /charge` with that token and the amount in cents. Store the returned
   `ref` on the sale so you can `/refund` or `/void` later.

---

## Known gaps before real money

- **It has never talked to the real processor.** The look-up, the cancel and the terminal's messages are tested on a
  stand-in. Try each on a processor test account, and pull the network cable in the middle of a charge.
- **Part approvals are unproven.** They happen only if the merchant account allows them. We read the approved figure from
  `amount`, as dollars (`"5.00"`) or whole cents (`"500"`), and check a short one against the processor's own record before
  saying `partial`. If it is missing or cannot be confirmed the answer is `unknown`, never `approved`.
- **An `unknown` waits for someone.** The service lists open ones when it starts and looks again when asked with the same
  key. It does not look again on its own.
- **A lost refund needs a person** to check with the processor. Giving refunds their own order number might let the service
  look one up; try that on a test account first.

---

## Setting up a merchant

1. **The merchant applies** to the processor. The processor decides, sets the pricing, and gives them their own
   `CP_SITE` / `CP_MID` / `CP_USER` / `CP_PASS` (and, for card-present, a registered terminal → `CP_TERM_HSN` + key).
2. **Put those in this service's environment** on their server. Never in the browser, the POS file, or git.
3. **Check the test account:**
   ```bash
   CP_ENV=uat CP_SITE=… CP_MID=… CP_USER=… CP_PASS=… node tools/validate-cardconnect.js
   ```
   It sends the processor's list of test transactions straight to their test system and prints each *retref* beside the
   box it fills on their form (add `--present` for the terminal taps). It checks the account, not this service.
4. **Test this service** against the same account: charge, decline, refund, void and a dropped connection.
5. **Ask the processor** what validation they need for your setup before you set `CP_ENV=prod`.

---

## Deploy (before it faces the internet)

- **HTTPS only.** Put it behind a TLS reverse proxy (Caddy/nginx/a cloud load balancer). Caddy will get and
  renew the certificate for you.
- **Set `PAY_KEY`** to a long random secret and send it from the POS backend, not the browser. The service
  does not start without one.
- **Secrets live only in the server environment** — never in the repo, the browser bundle, or a downloaded POS.
- **Don't log card data.** Tokens and last4 are fine; never log a PAN or CVV.
- One service can serve one merchant (one MID); run one per merchant, or extend the adapter to select the MID
  per request if you're hosting many.

## Test

```bash
node tests/pay-server.js     # exercises the service end-to-end against the simulator (part of `npm test`)
node tests/pay-safety.js     # lost answers, repeats, part approvals and crashes, against a stand-in processor
```

*Part of [customPOS](../README.md). Free software, MIT-licensed.*
