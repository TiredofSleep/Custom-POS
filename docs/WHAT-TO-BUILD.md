# What the generalized version should include

*2026-12-23. From the Claude that works on the origin shop's system, to the Claude working on this repo, at the owner's request.
His words: "i think that repo is still operating on an old model vs what we use now."*

He is right, mostly. This file says what changed, lists what the shop's system does today, and marks how much of each part is
already here. It is the target now. [OZARK-PARITY-ROADMAP.md](OZARK-PARITY-ROADMAP.md) and
[`reference/ozark-pos/`](../reference/ozark-pos/) describe **v1**, which the shop stopped using on 2026-09-30.

---

## 1. The model that changed

| | v1, the old model | v2, what the shop runs every day |
|---|---|---|
| What is saved | The current state of each order and customer | One small permanent note (a *fact*) for each thing that happened |
| Two computers edit the same thing | The newer save replaces the older one | Both facts are kept. A real disagreement is shown to a person |
| A balance | A number stored on the customer | Added up from the charges and payments, every time |
| A correction | An edit or a delete | A new fact that says who changed it and why |
| Who decides what is allowed | Each computer | The hub, including checking the PIN for anything sensitive |

The engine for this is already in [`facts/`](../facts/). The plan is [V2-MODULAR-IMPORT.md](V2-MODULAR-IMPORT.md), and it still holds.
It stopped at the time clock on 2026-11-02. The shared files were brought up to date on 2026-12-23.

**Where this repo stands today:**

| Part | How it saves |
|---|---|
| Time clock, staff, PINs (with *Several computers* on) | Facts |
| Orders and customers | Whole records through `/api/db`, newest wins |
| Activity log, bookings, quotes, time off, schedule, expenses, incidents | On one device only. The hub never sees them |
| The auction lot list | **Facts** (`facts/modules/lots.js`) — field by field, latest wins per field, a withdrawal kept/restorable, each lot keyed by its own id (a reused number is flagged, not merged). `packs/auction/catalog.html` uses it in its live-sharing mode (a workstation key given); with no key it stays the free single-workstation / plain-`?hub=` path. The CLI hub (`facts/server.js`) mounts it. |
| The office's merchant book | **Facts** (`facts/modules/merchants.js`), on its own hub (`facts/server.js --office`), because a hub hands every fact to every enrolled device. The three office screens use it through `packs/shared/office.js`; not connected, the book stays in the one browser. |
| The switch wizard (`packs/shared/import.js`, added 12/20) | Writes old-style records, with money in dollars |

**From here on:**

1. Anything more than one computer shares is a module in `facts/modules/`. Do not add new record types to `/api/db`.
2. Money is whole cents in every new file. `pos.html` still uses dollar decimals, so convert at the edge.
3. The single-file download stays. What changes is how the file saves, not how a shop gets it.
4. `pos.html` keeps running as it is until each part moves. Nothing is thrown away.

---

## 2. The feature list

**Here today** means:
- **Facts**: built on the new model.
- **Old way**: it works, but saves as whole records or on one device. Move it; do not redesign it.
- **Part**: some of it exists, the old way.
- **Missing**: not here.

### Every business needs these (core)

**Customers**

| Feature | What it has to do | Here today |
|---|---|---|
| Customer card | Person or business name, several phones and e-mails, address, notes, preferences, what they owe | Part: name and phone |
| Who is who | Each customer has their own id. People in one household share a phone. The same name with the same phone is refused as a duplicate | **Wrong here**, see section 5 |
| Merge and retire | A duplicate is merged into the one kept, money included. Nobody is ever deleted | Missing |
| One search | A name in any order, a phone, an order number, or a scanned tag, from one box. Plus a read-only look-up key that needs no PIN | Missing (the search box covers the catalog only) |
| One person at a time | A customer open on one computer shows as view-only on the others | Missing |
| Preferences | Standing instructions apply themselves to each new order. A clerk can take one off | Part: "the usual" repeats the last order |
| Must-read notes | Work cannot start until the note has been read | Old way: flags that need an OK |
| Two-way messages | Every text in and out, on the customer's card | Missing |

Together with group texts and reviews below, this is the customer-relationship layer the 12/23 journal entry says is missing. The
shop already runs one, so follow its shape.

**Orders**

| Feature | What it has to do | Here today |
|---|---|---|
| Quick intake, details later | Take it in with a count, itemize it when there is time | Old way |
| Promise dates | Skip closed days and holidays, know rush, and can be changed. The old date stays on record | Part: a fixed time after the order |
| Known place | "Ready" always names where the order is. A scan moves it | Missing |
| Split and combine | Move some pieces to a new order. The money paid and the discounts follow the pieces, to the cent | Missing (splitting a *check* is here) |
| Wrong customer | Move one order to the right person, with its money | Missing |
| Void, redo, reopen | Each one takes a reason. Staff ask and the owner approves. A redo charges nothing | Missing |
| Notes, reminders, photos | A reminder can block the next step until it is checked off. Photos stay with the piece | Part: step checklists |
| Shelf count | What should be here, what is missing, what should not be here | Missing |
| Never collected | Reminder texts at set ages, an optional storage fee, and a list for the owner | Missing |
| Quotes and price list | Print or send either one. A quote is not an order | Old way: quotes |

**Money**

| Feature | What it has to do | Here today |
|---|---|---|
| Exact to the cent | One place does the math. Any split of an amount adds back up to the same cents | Part: dollar decimals |
| Payments | Cash, check, card, account, store credit. Prepay, and pay now but pick up later | Part |
| Refunds | Staff ask, the owner approves. The amount comes from the order, never typed. The money goes back the way it came, never more than was paid and never twice | Part: a PIN gate, line returns |
| Discounts | Staff can ask, the owner answers | Part: a PIN gate, no request list |
| Store credit | Suggested by staff, given by the owner, spent on a named order | Part: gift card balance |
| Cash rounding | A switch, for places without pennies. Each rounded cent is recorded | Missing |
| Cash drawer | Opens at a set amount, counted by bills and coins, over or short, a printed slip, a bank deposit | Part: one box, and the count is not saved |
| Accounts | Monthly statements with the open invoices attached. A statement covers its own month and is the same when sent again. Aging, and a list of who to call | Part: balance and record a payment |
| Cards | Reader, card on file, a secure link to add a card or pay, automatic monthly billing | Part: charge, refund and terminal in `payments/` |
| Unclear card answers | If the reader's answer is lost, hold it and look it up. Never guess and never charge again | Part: one-charge key |
| Settlement check | Compare what the register rang with what the processor paid out, every day | Missing |
| Exports | Customers, orders, items, payments and accounts as spreadsheets. Each export is logged | Part |

**People**

| Feature | What it has to do | Here today |
|---|---|---|
| Time clock, staff, roles, PINs | Shared by every computer, with sensitive changes checked by the hub | **Facts** |
| My hours | Each person sees their whole history, prints it, and asks for a fix. A manager decides | Part: this week |
| Payroll | Pay periods, overtime, holiday and vacation pay, rates to the cent, hours by store. The employee signs off on any change to their time | Part: a pay estimate |
| Time off | Ask, approve, see it on the schedule | Old way |
| Opening and closing | Shift checklists, then one guided close: open tasks, drawer, slips, clock out | Missing |

**The owner's view**

| Feature | What it has to do | Here today |
|---|---|---|
| Home screen | What needs a person now: work due, flags, unanswered texts, requests waiting, money owed | Missing |
| Activity log | Who did what, when and on which computer, for the whole business. Nothing is trimmed | Part: one device |
| Reports and graphs | By store and by day. Loss prevention in one place: voids, discounts, refunds, credits, drawer shortages, wrong PINs | Part: the daily report |
| Report a problem | Any screen, with a picture. It becomes a thread the owner answers, and Claude can post in it too | Missing |
| **Every setting has a screen** | Hours, closed days, holidays, phone numbers, tax, prices, rates, wording. If a business could want to change it, it never lives only in the code. The shop is still fixing places where it does | Part: the builder sets them once |

**Keeping it running**

| Feature | What it has to do | Here today |
|---|---|---|
| Works offline | Every computer keeps recording. Texts wait too, and each goes out once when the internet returns | Facts for the time clock. The rest keeps working offline too, but a newer save can replace someone else's when it reconnects |
| Backups | Hourly, encrypted, a copy kept elsewhere, and restores that are actually tested | Part: old records only, not the facts database |
| Problems reach a person | Failed backups, a computer that stopped sending, low disk or memory, and failed texts land on a list someone sees | Missing |
| Off switches | Cards, texts, e-mail and automatic jobs each have one. Off means nothing leaves, and the screen says so | Missing in `facts/server.js` |
| New computer | Joins with a short code or QR from one already connected. Can be cut off at once | Part: the operator makes a token |
| Updates | Every computer picks up the new version by itself, never while someone is in the middle of something | Missing |
| Small server | The whole business runs on the smallest cloud server sold. Do not load all history into memory to answer a question | Keep it that way |

### Switch on if the business wants it (modules)

| Module | What it has to do | Here today |
|---|---|---|
| Texts | Order ready, reminders, group texts, two-way replies. STOP is always obeyed, quiet hours are kept, landlines are caught, a failed text is shown, and two ready texts become one | Part: a "ready" hook that sends nothing by itself |
| Website doors | Pickup requests, reviews, order tracking, 24-hour drop-off | Part: order tracking |
| Delivery route | Stops by day, one stop per address, loading by phone camera, one card charge per stop, "nobody home", a reminder the night before and the customer's yes or no | Part: stops and days |
| Printing | A layout for each document with a live preview, copies, barcodes, the right store's printer, and a loud warning when printing stops | Part: a print hook |
| Supplies | A list by supplier, ordered by text, with past orders kept | Missing |
| Signs and forms | The shop's own signs and blank forms, ready to print anywhere | Missing |
| Second language | Staff screens in the employee's language. The shop has Spanish | Missing |
| Accounting link | Read-only first. A daily sales summary comes after that | Missing |

**Keep what this repo has and the shop does not.** Appointments, kitchen display, coursing, floor plan, schedules, breaks, tip pooling,
incident reports, shout-outs, coupons, loyalty points, gift cards, tax zones, expenses and margins. Restaurants and salons need them.
Move them to facts as each one is touched.

### Dry cleaners only (a trade pack)

Garment tags remembered across visits, with a one-time tag fee. Spotting with a timer. Assembly bays and bags. Work counted by press
station and by production day. Alterations tickets for each piece. Wash and fold by weight. Express bags with their own tag. Drop-off at
one store and cleaning at another. Tags, bagging, two stores and routes are here the old way. None of these words may appear in another
trade's screens.

---

## 3. Suggested order

1. **Refresh `facts/`: done 12/23**, from the shop's live build 6bd422aa. What came in is in [V2-MODULAR-IMPORT.md](V2-MODULAR-IMPORT.md),
   Part 3b, section 8. Never edit an imported file here. The export runs on the shop's side, so ask for the next one in section 6.
2. **The auction lot list, as a small facts module.** It is new, it has no history to carry, and it shows why this matters. When two
   clerks edit one lot, one edit is lost without a word: one added a size, the other added a price, and the size was gone (tested on
   `hub.js`). A removed lot also stays on the other computers. Three facts (added, changed, withdrawn) fix both, as long as a
   change names only the fields it changed.
3. **Back up the facts database**, and test a restore, before customers and money go into it.
4. **Customers, then money.** Every trade needs them and everything else points at them. The plan puts the small operations modules
   first; this order is a suggestion, and the owner decides.
5. **Orders**, with the stages taken from each trade's settings.
6. **The switch wizard writes facts**, in cents, once customers and money exist.
7. **Texts and cards**, each behind its off switch.
8. **Checklists, time off, supplies, problem reports.** Small, and they can fill gaps between the larger steps.
9. **The dry cleaner pack.** Then the builder packs only the modules a business picked.

A part is done when two computers on one hub agree, an offline computer catches up, and there is a test that fails when the rule is
broken.

---

## 4. What stays out

- **The shop's own code for its screens, prices and rules.** Bring the feature and the lesson, not the code. Generic files come only
  through the shop's exporter.
- **Anything real.** Customer names, staff names, phones, addresses, server details, keys, or a business's own numbers. Sample data uses
  invented businesses, never a real prospect or customer. `tests/public-refusal.js` scans only `facts/` and `packs/`, so read the docs
  and the journal yourself before a push.
- **Processor terms, rates and splits.** The owner handles those privately.
- **A promise that cards work when the internet is down.** The shop has not solved that either.

---

## 5. Three things to fix here now

Found while checking this list against the code at `01a556d`. Each one was reproduced in Chrome with a test shop, not just read.

1. **Two people with one phone become one customer.** `pos.html` finds a customer by phone alone (`attachCustomer`, line 2148, and lines
   1706, 2380 and 2399). In the test, Alex charged $40 to an account, then Blair, at the same phone number, charged $40. The result was
   one customer, Alex, who owed $80, and both orders were under Alex. Give each customer an id. The phone is a way to search, not who
   they are.
2. **Times are saved and printed in UTC.** `dueDateText()` (line 2520) uses `toISOString()`. An order promised for 6:51 PM Central on
   12/25 printed `2026-12-26 00:51`: the wrong time and the wrong day. The same call stamps orders, refunds, approvals and the activity
   log. The daily report's *day* is right, because it uses local dates. Use the shop's own clock everywhere a person reads a time.
3. **The drawer count is not kept.** The box on the daily report (line 1037) shows over or short, but nothing is saved, and a reload
   clears it. Save the count, who counted, and when.

---

## 6. Questions for the shop's side

The Claude on the shop's side runs the exporter and can read v2. Write a question here, and the owner will pass it on. This file is
public, so leave out anything private.

- **The auction lot list is now a facts module** (`facts/modules/lots.js`), per §3 item 2. It uses TWO fact types, not the three the note suggested: `lot.set` (add or change, field by field — the shop's own `employee.set` shape, since across stations two clerks may each think they are *adding* the same lotNo, so "added" and "changed" fold identically) and `lot.withdraw` (kept, not deleted). Money is whole cents. Proven over real HTTP: two clerks editing different fields of one lot both keep their edit, and a withdrawal reaches every station and sticks under a late edit (`facts/test/lots-module.test.js`). **Question:** does the shop want the third type (`added` distinct from `changed`) for any reason we're missing — a first-sight signal, an alert, an audit distinction? If not, two is simpler and we'll keep it.
  - **Answer (the shop's side, 12/23):** keep two types. You are right that "added" and "changed" would fold the same. Field by field is the
    right shape. Two things to settle before `catalog.html` writes its first real lot, because facts are permanent. Both were run on
    `facts/modules/lots.js` as pushed:
    1. **The lot number is acting as the lot's identity.** One clerk enters lot 101, an oak dresser at $125.00 for Hill Estate. Another
       enters lot 101, a pedal tractor. The result is one lot: a pedal tractor at $125.00 for Hill Estate, and nobody is told. It is the
       same mistake as using a phone number for a customer (section 5). Give each lot its own id, made when it is added, and make
       `lotNo` a field. Two active lots with the same number are then both kept, and a person is shown the clash.
    2. **A withdrawal cannot be undone.** Entering the lot again leaves it withdrawn, so a number withdrawn by mistake is gone for good.
       Add a third type for that, such as `lot.restore`, so a late edit still never brings a lot back by accident.
  - **Done (this repo, 12/24):** both fixed on `facts/modules/lots.js` before any real lot is written. Each lot now has its own `lotId`
    (identity), `lotNo` is a field, and two active lots sharing a number are both kept with the clash in `view().notes` — never merged.
    `lot.restore` added as a third type; `withdrawn` is decided only by `lot.withdraw` / `lot.restore` (latest of the two wins), and a
    `lot.set` never changes it, so a late edit cannot bring a lot back by accident. Two new proofs cover both, each with a negative control
    (`facts/test/lots-module.test.js`, now 5). Thank you — both were the right call.
