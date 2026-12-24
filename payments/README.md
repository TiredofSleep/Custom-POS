# customPOS Payments Service

A small, zero-dependency Node service that puts one plain HTTP API in front of **CardConnect / CardPointe (Fiserv)**, for
a developer connecting a point of sale to a processor. It runs on the merchant's own server.

> **Not ready for real cards.**
> - The test suite runs it against its built-in **simulator** only. The CardConnect code follows a separate shop
>   integration ([docs/PAYMENTS-MODULE.md](../docs/PAYMENTS-MODULE.md)), but this service itself has no recorded run
>   against the processor.
> - **customPOS does not use it yet.** The POS records a card sale you ran on your own card machine.
> - Read [Known gaps](#known-gaps-before-real-money) before you build on it.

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
| `CP_ENV` | `uat` (testing) or `prod` (live) | you |
| `CP_SITE` | CardConnect site prefix | processor onboarding |
| `CP_MID` | Merchant ID (one per location) | processor onboarding |
| `CP_USER` / `CP_PASS` | Gateway API credentials | processor onboarding |
| `CP_TERM_HOST` / `CP_TERM_HSN` / `CP_TERM_KEY` | Physical-terminal host, serial, key | only if using a terminal |

With no `CP_*` vars set it runs the **simulator** (approves everything except any `$_.13` amount, which
declines) so a POS integration can be built and demoed before any merchant account exists. No money moves.

---

## REST API

All amounts are **integer cents** (`1250` = $12.50) — this service converts to whatever the processor wants
(the gateway takes a dollar string, a terminal takes cents; you never deal with that). Every money endpoint
requires `Authorization: Bearer <PAY_KEY>`.

| Method & path | Body | Returns |
|---|---|---|
| `GET /health` | — | `{ ok, provider, mode, terminal }` (public) |
| `GET /tokenizer` | — | `{ url, mode }` — the hosted-iFrame URL to embed (public) |
| `POST /charge` | `{ amountCents, token, cvv?, expiry?, capture?, ecomind?, cof?, cofscheduled? }` | normalized result |
| `POST /refund` | `{ ref, amountCents? }` (omit amount = full refund) | normalized result |
| `POST /void` | `{ ref }` | normalized result |
| `GET /inquire/:ref` | — | normalized status |
| `POST /terminal/connect` | — | `{ status }` |
| `POST /terminal/charge` | `{ amountCents }` | normalized result (customer taps the terminal) |

**Normalized result** (identical shape for every provider, so the POS never parses processor fields):

```json
{ "status": "approved", "ref": "123456789012", "brand": "Visa", "last4": "1443",
  "amountCents": 1250, "authcode": "OK", "cvv": "M", "message": "Approval" }
```

`status` is one of `approved` · `declined` · `refunded` · `voided` · `error`. `ref` (the CardConnect
*retref*) is what you keep on the sale — it's what you pass back to `/refund` and `/void`.

### Example

```bash
# 1) browser tokenizes the card via GET /tokenizer's iFrame  ->  token "9418...1443"
# 2) charge it:
curl -sX POST http://localhost:8091/charge \
  -H "Authorization: Bearer $PAY_KEY" -H "Content-Type: application/json" \
  -d '{ "amountCents": 1250, "token": "9418594164541443", "cvv": "123", "ecomind": "E" }'
# -> { "status":"approved", "ref":"...", "brand":"Visa", "last4":"1443", ... }
```

---

## Integrate any POS

**customPOS** has a `PAYMENTS` interface (`charge` / `refund`) whose only adapter today records the sale. An adapter for
this service still has to be written, and the POS has to learn to wait for the processor's answer: today it expects one
at once.

**Another POS** has two steps:

1. **Capture** — embed the iFrame from `GET /tokenizer` on your checkout page (or connect a terminal). You get a
   token back in the browser.
2. **Charge** — from your backend, `POST /charge` with that token and the amount in cents. Store the returned
   `ref` on the sale so you can `/refund` or `/void` later.

---

## Known gaps before real money

Found by reading the code; none is fixed yet.

- **A timeout is not a "no".** If the processor does not answer, `/charge` returns `error`, but the card may have been
  charged. There is no `ref` to look up in that answer, so check with the processor before trying again.
- **Nothing stops a double charge.** `/charge` takes no order number or repeat key, so sending it twice charges twice.
- **The amount is the one you asked for.** `amountCents` in a charge result repeats your request, not the amount the
  processor approved, so an approval for less would look like full payment.
- **With no `PAY_KEY` the service is open** to anyone who can reach it. It warns at startup but still runs.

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
- **Set `PAY_KEY`** to a long random secret and send it from the POS backend, not the browser. (The service
  warns loudly on startup if `PAY_KEY` is unset.)
- **Secrets live only in the server environment** — never in the repo, the browser bundle, or a downloaded POS.
- **Don't log card data.** Tokens and last4 are fine; never log a PAN or CVV.
- One service can serve one merchant (one MID); run one per merchant, or extend the adapter to select the MID
  per request if you're hosting many.

## Test

```bash
node tests/pay-server.js     # exercises the service end-to-end against the simulator (part of `npm test`)
```

*Part of [customPOS](../README.md). Free software, MIT-licensed.*
