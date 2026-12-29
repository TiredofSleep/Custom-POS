# CARDPOINTE-ONBOARDING.md — signing a new shop up for card payments, screen by screen

**Who this is for:** whoever connects the next shop's card machine to its customPOS. The origin shop took **June 23 to
July 10, 2026** to go from "merchant account approved" to "first real customer charge". Most of that time went on
mistakes that this page exists to stop the next shop repeating. Followed in order, it should take about a week, and
most of that week is waiting for a test terminal to arrive in the mail.

**What this is not:** the code. The request shapes and the adapter are in [PAYMENTS-MODULE.md](PAYMENTS-MODULE.md) and
[payments/README.md](../payments/README.md). The validation runner is [tools/validate-cardconnect.js](../tools/validate-cardconnect.js).
This page is the **human process**: who to write to, what they send back, what the shop owner does with their hands, and
every page of the processor's validation form, with a blank screenshot of each.

> **Names and secrets.** This repository is public. People appear here by role. Every account number, password, key and
> device serial is a `<PLACEHOLDER>`. The screenshots were taken of the form with nothing typed in. The two from the
> origin shop's own screens had the owner's name and a support ID painted out before they were added.

---

## 1. The whole thing on one page

| # | Step | Who | How long it took | Section |
|---|---|---|---|---|
| 1 | Merchant account approved: one **MID** per store, a production terminal per counter | the shop + the sales agent | before we started | §2 |
| 2 | **Ask Integration Delivery for the test (UAT) package and the validation form.** Do not try production. | the integrator | 1 email | §3 |
| 3 | Smoke-test your code against the **public sandbox** while you wait | the integrator | 10 minutes | §4 |
| 4 | Receive the UAT package: test MID, test logins, Postman collection, the form link | Integration Delivery | ~1 day | §3 |
| 5 | Send the HSN and tracking number of the **test terminal** they ship. Receive the terminal Auth Key. | both | ~2 days | §5 |
| 6 | Plug the test terminal in, **power-cycle it twice**, then connect and tap a test card | the shop owner | the day it arrives | §5 |
| 7 | Run every scenario on the form through the **same code path production will use** | the integrator, the owner taps | ½ day | §6 |
| 8 | Submit the form. Fix what they flag. Submit again. | both | **4 rounds** for us, 3 days | §6, §7 |
| 9 | Approval → Integration Delivery issues **new** production credentials | Integration Delivery | same day | §8 |
| 10 | Production keys go into the server's env file. Pair each terminal to its store. **$1 tap, then void it.** | the integrator, the owner taps | 1 hour | §8 |
| 11 | First real sale, checked in the CardPointe portal | the shop | next morning | §8 |

> ⚠️ **The one mistake that cost the most:** production answers **`HTTP 401` with an empty body** on every call until the
> validation form is approved. It looks exactly like a wrong password. We spent about two days on wrong theories: wrong
> site name, an IP allowlist, the password length, regenerating the password. Nothing on our side was wrong.
> **Never debug a production 401 before you are certified.**

---

## 1a. Where the card number goes, and who answers for what

**The card number goes from the reader, or from Fiserv's own secure box, straight to Fiserv.** It never reaches the
point of sale, the shop's server, customPOS or the person who helps. The shop's system gets back a **token** (a
stand-in that is not the card number), the brand, the expiry and the last four digits. When a card is typed into the
secure box to be saved, its security code passes through the shop's own system once, to be checked, and is not kept.

| Who | Answers for |
|---|---|
| **Fiserv / CardPointe** | reading, carrying and keeping the card number |
| **The shop** | its own card agreement, refunds and disputed charges, the yearly card-security (PCI) form, its readers, and keeping its keys private |
| **Whoever helps** | guiding. They never take, see or keep a card number, a key, a password or a merchant statement |

### Who to call

| For | Call |
|---|---|
| Declined cards, deposits, disputed charges, statements, the yearly security form, a broken reader, the CardPointe web site | **Fiserv's own support:** open a ticket inside CardPointe, or call the line on [cardconnect.com](https://cardconnect.com/), 877-828-0720 when this was written (December 2026). They can see the shop's account; nobody here can |
| The test account, the validation form, production logins and reader keys | Fiserv's **Integration Delivery** (§2) |
| Connecting the reader to the point of sale | **us:** [custompos.org/contact.html](https://custompos.org/contact.html), "Connecting a card reader" |

Do not tell a shop that "all the liability is Fiserv's". That is not what a card agreement says; the shop's own part is
in its agreement.

---

## 2. The people, by role

| Role | Who they work for | What they do in onboarding |
|---|---|---|
| **The shop owner** | the shop | Signs the processing agreement. Plugs the terminals in. Stands at the terminal and taps test cards on validation day. Approves go-live. |
| **The sales agent** (an ISO / agency) | resells Fiserv | Sells the merchant account and sets the rates. **Does not run the technical side.** Ask them on day one for an introduction to Integration Delivery. |
| **Integration Delivery project manager** | Fiserv / CardPointe | **The person who matters.** Sends the UAT package, ships the test terminal, answers API questions, can switch on "Refunds Unsettled" for testing, reviews each form submission and issues the production credentials. |
| **ISV Integrations** | Fiserv | Appears as a choice on the form (§6, page 2). We did not deal with them directly. |
| **Portal support** | Fiserv | Owns the CardPointe web portal and the firewall in front of its card box (§9, D14). |

---

## 3. The first email, and what comes back

Write to the Integration Delivery contact, copying the sales agent. Something like:

> We are integrating customPOS with CardPointe for `<SHOP NAME>` (MIDs `<PROD_MID_STORE1>`, …). We will use the
> **hosted iFrame tokenizer** for cards typed in and the **Bolt terminal API** for cards tapped, dipped or swiped. No
> card number will reach our app or server. Please send the UAT package, a UAT test terminal and the Integration
> Validation Form.

**What came back** (the project manager's onboarding email):

1. The UAT gateway address: `https://fts-uat.cardconnect.com/cardconnect/rest`
2. A Postman collection for the gateway.
3. **A UAT MID** of our own: `<UAT_MID>`.
4. UAT API credentials (for us, the published sandbox pair).
5. **A UAT CardPointe portal login**, `https://cardpointe-uat.cardconnect.com/account`, where you can watch your test
   transactions land. The username and password are your own: keep them in a password manager.
6. The hosted iFrame tokenizer overview.
7. The UAT test card list. Any future expiry works.
8. A link to the **Visa/Mastercard Stored Credential Framework mandate**, which applies the moment you save a card.
9. The **Integration Validation Form** link. Their advice, which we should have taken literally: *reach out before you
   fill it in.*

**They asked us:** *"Will you use the hosted iFrame or call CardSecure directly?"* **Answer: the iFrame.** Sending card
numbers to CardSecure or the gateway yourself puts you in a much bigger PCI assessment (see the warning on form page 3).

**They asked next, before sending the terminal documents:** the **HSN** (the device serial) and the **shipping tracking
number** of the test terminal they mailed. Reply with both.

### The identifiers you will collect

| Name | Looks like | Comes from | Lives in |
|---|---|---|---|
| **MID** (merchant ID) | 12 digits | Fiserv, one per store | the server's env file (not secret, but keep it out of public places) |
| **UAT MID** | 12 digits | Integration Delivery | the server's env file while testing |
| **Gateway API user / password** | a user of 8–20 characters, a long generated password | UAT: the email. Production: **re-issued after approval** (§8) | the server's env file only. Shown once. |
| **Site** | `fts` | the email | env (`CP_SITE`) |
| **Bolt Auth Key** | ~44 characters of base64 | Integration Delivery, one per merchant, covers all its terminals | the server's env file only |
| **HSN** | a long serial printed on the terminal | the device / the email | env, one per terminal |
| **UAT portal login** | user + password | Integration Delivery | the owner's password manager |
| **Token** | 16 digits ending in the card's last 4 | CardSecure (the iFrame or the terminal) | safe to keep on the customer record |
| **retref** | 12 digits | the gateway, on every answer | the payment record; needed for void, refund and lookup |

**Rule:** secrets live **only** in the payments server's environment. The browser never sees the API password or the
Auth Key and never handles a card number. Read secrets from the env file with Node, never by sourcing it in a shell:
on 7/3 bash quoting turned a 10-character password into a 51-character one, and the gateway started answering 401.

---

## 4. Prove your own wiring before your account exists

Fiserv publishes a sandbox anyone can use: user `testing`, password `testing123`, MID `496160873888`, host
`fts-uat.cardconnect.com`.

```
GET https://fts-uat.cardconnect.com/cardconnect/rest/inquire/000000000000/496160873888
Authorization: Basic base64(testing:testing123)
→ 200  "Txn not found"
```

A `200 "Txn not found"` proves your HTTPS, Basic auth and JSON are right. After that, a 401 on your own credentials is
an **account** problem (usually "not certified yet"), never a code problem.

---

## 5. The test terminal

Integration Delivery mails a UAT terminal (ours was an Ingenico **Lane/3600**). Then they email its HSN, its **Auth Key**
and the UAT Bolt host, `https://bolt-uat.cardpointe.com`.

**What the shop owner does:**
1. Plug the terminal into **Ethernet and power**. Wait for it to say it is connected.
2. **Power-cycle it twice.** Ours first showed a different MID from the UAT MID: it had not pulled its test
   configuration yet. Two restarts fixed it.
3. Make sure the shop network lets the terminal reach, **outbound on port 443**: `bolt-uat.cardpointe.com` and
   `bolt-terminal-uat.cardpointe.com` for testing; `bolt.cardpointe.com`, `bolt-terminal.cardpointe.com` and
   `tms.cardconnect.com` in production. The allowlist is **outbound from the shop only**. CardPointe never allowlists
   your server, so do not spend time on that theory (we did).

**The first call that works:**

```
POST https://bolt-uat.cardpointe.com/api/v2/connect
authorization: <BOLT_AUTHKEY>            ← the raw key, no "Basic", no "Bearer"
content-type: application/json
{ "hsn": "<HSN>", "merchantId": "<UAT_MID>", "force": true }
→ 200, and the session key arrives in a RESPONSE HEADER:  X-CardConnect-SessionKey: <key>;expires=…
```

> ⚠️ `connect` is a **POST with a body**. Every GET we tried answered 401, which looks exactly like a bad key. The
> example in our terminal email also had **`hsn` and `merchantId` swapped**. If connect answers 401, check those two
> before anything else.

Then `POST /api/v4/authCard` reads the card and charges it. The amount is in **integer cents** and `capture` is a
**JSON boolean**, both unlike the gateway. The full shapes are in [PAYMENTS-MODULE.md §4](PAYMENTS-MODULE.md).
Our first UAT tap was a $1.00 contactless Visa, approved, on July 6.

---

## 6. The Integration Validation Form, every page

It is a JotForm called **"Integration Validation"**, one question per card with **Previous / Next** at the bottom. The
link comes from Integration Delivery. **Only retrefs go in the boxes, never card data.** Page 3 decides which later pages
appear: tick only what your shop will really use. A box left empty when it is required turns red, and **Next** shows
*"There are incomplete required fields. Please complete them."*:

![A required box left empty: red border and the warning banner](img/cardpointe/x1-required-box-left-empty.png)

**Before you start:** run every scenario through the code path production will use. Fiserv reads how each request
was made, not just whether it was approved. Our first round failed on exactly that (§7).
`tools/validate-cardconnect.js` runs the card-not-present, card-on-file, void and refund boxes in one command and prints
each retref under the label of its box. With `--present` it also waits for a person at the terminal for each tap.

### Page 1 — Please enter your information

![Page 1: company name, your name, your email, UAT MID](img/cardpointe/01-basic-information.png)

Company name, your name, your email, and the **UAT MID** (not a production MID). All four are required.

### Page 2 — The team or technical resource that assisted you

![Page 2: ISV Integrations, Integration Delivery, and individual staff](img/cardpointe/02-who-helped-you.png)

Tick **Integration Delivery**, or your project manager by name. *(The individual staff names on the real form were
replaced with "(a staff member)" in this screenshot.)*

### Page 3 — Which integrations you will be validating

![Page 3: the integrations checklist and Fiserv's PCI warning](img/cardpointe/03-integrations-checklist.png)

Read the text above the boxes. It is the PCI warning: send card numbers yourself (to the gateway or CardSecure) and
you need your own assessment and an **Attestation of Compliance**. Save cards and you must follow the Stored Credential
mandate. A dry cleaner like the origin shop ticks **Card Present, Card Not Present, Card on File / Recurring, Void,
Refund**. Leave ACH, Surcharge, Tip Adjustment, Unattended and Mobile SDK unticked unless the shop really uses them.
*(With nothing ticked, the button says REVIEW AND SUBMIT, because no further pages apply.)*

### Page 4 — Card Present: which endpoints you use

![Page 4: the Bolt endpoint checklist](img/cardpointe/04-card-present-endpoints.png)

Tick each Bolt call your code makes. A customPOS card-present setup makes **connect**, **authCard** and **cancel**
(cancel clears a waiting prompt when the cashier closes the screen). Add **readManual** if staff key in a card on the
terminal for a phone order, and **ping** if you check the connection.

### Page 5 — Card Present

![Page 5: Card Present, $1,000.12 and $1,100.25, and the PIN Debit question](img/cardpointe/05-card-present.png)

| Box | What to run | Should |
|---|---|---|
| Run a transaction for $1,000.12 | `authCard` on the test terminal, someone taps a test card | approve |
| Run a transaction for $1,100.25 | the same | **decline "Do Not Honor"**. That is the test passing. |
| Will you be offering PIN Debit? | — | we answered **No** |

The UAT system picks the answer from the amount ("amount-driven response codes"), so any $1,100.xx declines on purpose.
Two of our taps timed out because nobody was at the terminal yet: the runner now waits for the word "go".

### Page 6 — PIN Debit (only if you said Yes)

![Page 6: PIN Debit, one $1,000.12 transaction](img/cardpointe/06-pin-debit.png)

### Page 7 — Card Not Present

![Page 7: Visa $9.32, Visa $1,100.35, American Express $9.32](img/cardpointe/07-card-not-present.png)

One-time payments, nothing saved. Each one: a **token** from the iFrame (never a card number), with `ecomind:"E"`,
`capture:"Y"` and the **CVV** (`cvv2`).

| Box | Should | Watch out for |
|---|---|---|
| Visa – $9.32 | approve | send CVV, or round 2's flag (`cvvresp=P`) comes back |
| Visa – $1,100.35 | **decline** (Do Not Honor) | — |
| American Express – $9.32 | approve | Amex CVV is **4 digits**. A 3-digit one makes tokenizing fail. |

### Page 8 — Customer Initiated transactions

![Page 8: $55.25 token storage with sale, $0 token storage, $100.25 stored-token use](img/cardpointe/08-customer-initiated.png)

The customer is there (counter, phone or web) and you save or use their card.

| Box | Amount | Parameters that were accepted |
|---|---|---|
| Token storage w/ transaction, for future customer-initiated | $55.25 | `cof:"C"`, `cofscheduled:"N"`, `ecomind:"E"`, **`cvv2`**, `capture:"Y"` |
| Token storage, no transaction | $0 | `amount:"0"`, **`capture:"N"`**, `cof:"C"`, `cofscheduled:"N"`, **`cvv2`**. A $0 with `capture:"Y"` is refused as "Invalid amount". |
| Stored token usage, customer-initiated | $100.25 | `cof:"C"`, `cofscheduled:"N"`, `ecomind:"E"`, **no CVV**: it is a reuse, and a CVV may never be stored |

### Page 9 — Merchant Initiated transactions

![Page 9: $40.25 recurring setup, $26.50 recurring use, $150.00 unscheduled](img/cardpointe/09-merchant-initiated.png)

The shop charges without the customer there, such as a monthly account bill.

| Box | Amount | Parameters that were accepted |
|---|---|---|
| Token storage w/ transaction, for future recurring | $40.25 | `cof:"M"`, `cofscheduled:"Y"`, **`ecomind:"R"`** |
| Stored token usage, recurring | $26.50 | `cof:"M"`, `cofscheduled:"Y"`, **`ecomind:"R"`** |
| Stored token usage, merchant-initiated | $150.00 | `cof:"M"`, `cofscheduled:"N"`, `ecomind:"E"` (unscheduled) |

Round 1 sent the $40.25 as `cof:"C"` with `ecomind:"E"` and the $26.50 with `ecomind:"E"`. **Both were rejected.**
Recurring means `ecomind:"R"`, and a merchant-initiated setup means `cof:"M"`.

### Pages 10–12 — Surcharge (only if the shop surcharges)

![Page 10: will you surcharge card present / card not present](img/cardpointe/10-surcharge.png)
![Page 11: surcharging card present, $9.00](img/cardpointe/11-surcharge-card-present.png)
![Page 12: surcharging card not present, $9.00 and $50.00 with postal codes](img/cardpointe/12-surcharge-card-not-present.png)

We answered No. If a future shop surcharges, page 12 needs the specific Visa from Fiserv's "UAT Test Card Numbers for
Specific Responses" list and the two postal codes shown.

### Pages 13–15 — Tip Adjustment (restaurants, salons)

![Page 13: will you adjust tips card present / card not present](img/cardpointe/13-tip-adjustment.png)
![Page 14: tip adjustment card present, $125.56 then add $10](img/cardpointe/14-tip-adjustment-card-present.png)
![Page 15: tip adjustment card not present, $125.56 then add $10](img/cardpointe/15-tip-adjustment-card-not-present.png)

Not built or tested in customPOS yet. A restaurant pack would need it: authorise $125.56, then add a $10 tip to the
**same retref**.

### Page 16 — Void

![Page 16: void an entire transaction previously run](img/cardpointe/16-void.png)

Run a sale (we used $15.00), then `PUT /void {merchid, retref}`. Success answers `authcode:"REVERS"`. The box takes the
**original sale's** retref.

### Page 17 — Refund

![Page 17: full refund, and a partial refund of $9.00](img/cardpointe/17-refund.png)

| Box | How |
|---|---|
| Refund an entire transaction previously run | a $12.50 sale → `PUT /refund {merchid, retref}` |
| Partial refund of $9.00 (only if you support partial refunds) | a sale → `PUT /refund {…, amount:"9.00"}` |

The box takes the **refund's own** retref. A refund only works **after settlement** (9:30 PM Eastern by default).
Before that it answers *"Txn not settled"*. **Ask your project manager to turn on "Refunds Unsettled" for your UAT MID**
so you can finish in one sitting. In the real shop the rule is simple: before settlement, **void**; after it, **refund**.

### Page 18 — ACH (bank account payments)

![Page 18: ACH, $41.33, with Fiserv's published test routing and account numbers](img/cardpointe/18-ach.png)

Not used by customPOS. The numbers shown are Fiserv's published test values, printed on the form itself.

### Pages 19–21 — Mobile SDK

![Page 19: are you using the Android / iOS SDK](img/cardpointe/19-mobile-sdk.png)
![Page 20: Mobile SDK Android, $1,000.12 and $1,100.25](img/cardpointe/20-mobile-sdk-android.png)

Not used: customPOS runs in a browser. (Page 21, iOS, is identical to page 20.)

### Page 22 — Unattended (kiosks)

![Page 22: unattended, $1,000.12 and $1,100.25, then REVIEW AND SUBMIT](img/cardpointe/22-unattended.png)

The last page. Its button is **REVIEW AND SUBMIT**, which shows every answer once more before sending.

---

## 7. The four rounds, and what each one taught

| Round | What Fiserv flagged | The fix |
|---|---|---|
| 1 | **Card numbers were sent straight to the gateway** on the card-not-present and card-storage boxes ("expands your PCI DSS scope… provide AOC"). Recurring was sent without `cof:"M"` / `ecomind:"R"`. | Run every box with a **token**. Use the final parameters in §6, pages 8–9. |
| 2 | **`cvvresp=P`** (CVV not processed) on the one-time and card-storage boxes. The shop's own save-card screen also never checked a CVV. | Send `cvv2` on every first use and every storage. Saving a card now runs a $0, `capture:"N"`, `cof:"C"` check with CVV, and keeps the token **only if approved**. |
| 3 | The five CVV boxes were re-run. The project manager asked for the whole form again, clean. | — |
| 4 | **Approved** (July 9). CVV `M` (match) on first uses, `P` on stored-token reuse, as expected. | — |

**The lesson behind all four:** validation is not a quiz you answer once. It checks that your **real** code does the
right thing. Build the shop's actual screens first, run the form through them, and it passes the first time.

---

## 8. Going live

1. After approval, Integration Delivery issues **new** production credentials: one gateway API user/password that covers
   every MID of the merchant, **one** Bolt Auth Key, the HSN of each production terminal and the production Bolt host
   `bolt.cardpointe.com`. Credentials made before certification stay dead, so don't re-test them.
2. The **shop owner** writes them into the payments server's env file (make a backup copy first); whoever helps never takes, reads or keeps them. Set the environment to `prod`. Store 1
   uses the plain names, and each other store gets its own suffixed MID and terminal values.
3. **Check, read-only:** `GET /inquire/<anything>/<MID>` for each MID should now answer 200, not 401.
4. **Pair each terminal with its store.** The email did not say which HSN belonged to which MID. Probe `connect` with
   each HSN against each MID: the right pair answers **200 and a session**, a wrong MID answers **403**, and a right
   pair whose terminal is unplugged answers **500**.
5. Set each counter computer to its own store, so it charges through its own terminal and MID.
6. **$1 tap at each store, then void it.** Then take the first real sale, and find it in the CardPointe portal the
   next morning.
7. The provider and environment must come **from the server that holds the keys**, never from a setting a counter
   can sync. At the origin shop, a stale synced setting put one counter back on "manual" the day after go-live.

---

## 9. Every dead end, so the next shop skips it

| # | What you see | What it really is | Do this |
|---|---|---|---|
| D1 | Production: `401`, `WWW-Authenticate: Basic`, empty body, on everything | not certified yet | §3 first. Never debug this before approval. |
| D2 | You cannot tell if your code or your account is wrong | — | the public sandbox, §4 |
| D3 | Env quietly back to UAT after saving new keys | the settings panel saved its own stale "UAT" too | show the live env on the payment screen. Re-read the server's status after every save. |
| D4 | Bolt `connect` → 401 for every header you try | it must be a POST with `{hsn, merchantId, force:true}`, and the header is the raw Auth Key | §5 (and check for the swapped example) |
| D5 | Terminal shows a different MID | it has not loaded its test configuration | power-cycle twice |
| D6 | `authCard` → 404 | it lives at **v4** | `/api/v4/authCard` |
| D7 | `Invalid value for param: 'capture'` | Bolt wants `true`, not `"Y"` | separate request builders for gateway and terminal |
| D8 | `Amount cannot be null, must be numeric with 2 implied decimal places` | Bolt wants integer **cents** | `amount: 100` for $1.00 |
| D9 | Gateway 401 on an account that worked yesterday | the password was mangled through a shell | read env files with Node; compare the length, never print the value |
| D10 | The terminal keeps asking for a card after the screen closed | authCard waits ~2 minutes and nobody cancelled it | `POST /api/v2/cancel` when the payment screen closes |
| D11 | The card box inside the POS shows *"The requested URL was rejected. Please consult with your administrator."* (picture below) | Fiserv's firewall refused the tokenizer in that page | at a counter, save cards **on the terminal** ($0 check, or readManual keyed on its pad). Keep the iFrame for a customer's own page on your public domain. |
| D12 | The iFrame never releases a token, so "Save" stays grey | `useexpiry=true&usecvv=true` asked for fields the page collects itself | the iFrame flags must match the fields it draws |
| D13 | Refund → *"Txn not settled"* | not settled yet | void before settlement, refund after (§6, page 17) |
| D14 | A $0 check → *"Invalid amount"* | $0 must be `capture:"N"` | §6, page 8 |
| D15 | A saved card charged under the wrong store | the token was charged with the default MID | each saved card remembers the store it was saved at |
| D16 | Terminal sale → *"Non-numeric expiry"* | `authCard` returns no expiry unless asked | send `includeExpirationDate: true` |
| D17 | Terminal refuses a sale: `Invalid value for param: 'bin'` | the gateway accepts `bin`, Bolt does not | never send `bin` to Bolt. |
| D18 | A timeout, a cancel or a lost answer, and nobody knows if the card was charged | the answer was lost, not declined | put a **unique `orderId` on every charge**. Look up an unclear one with `inquireByOrderid`, void it with `voidByOrderId`. Say "declined" only for a real bank decline. A screen that calls "we don't know" a decline is how a customer gets charged twice. |

![The card box inside the POS, refused by Fiserv's firewall (name and support ID removed)](img/cardpointe/x2-iframe-rejected-by-firewall.png)

---

## 10. Ask these for the next shop, before you start

The origin shop was the first. For the second, these questions decide how much of this page you repeat:

1. **Does a new merchant on an already-validated integration need its own validation form?** We do not know yet. If
   the answer is no, the next shop goes from §3 straight to §8.
2. Does each merchant get its **own Bolt Auth Key**? (Ours had one key for both stores' terminals.)
3. Can **"Refunds Unsettled"** be on from the start in UAT?
4. What settlement time does the shop want? The default is 9:30 PM Eastern, and the account rep can change it.

## 11. Screens we still owe this page

The origin shop never captured these. Take them with the next shop, with nothing typed in, or with typed values painted
out, and add them here:

- the CardPointe portal **Credentials** tab and its API credential generator (the password is shown once)
- the UAT portal's transaction list, with a test sale in it
- the test terminal's own screens: the connected screen, the MID before and after the two restarts, the tap prompt,
  approved and declined
- the approval email (sender and names removed)
- the production portal showing the first live sale

**How these were taken:** each form page was opened in a browser and moved to with the form's own page control. Nothing
was typed in and nothing was submitted, and each card was cropped from the screen. Fiserv may change the form, so retake
any page that no longer matches.
