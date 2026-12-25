# Customizing tax for your market

Sales/consumption tax works differently around the world and even between US states. customPOS keeps the
**engine** general and pushes the specifics into **config** (`FLOW.endpoints.tax`), so you tune it to your
market without touching engine code. This is the map. Everything lives under `endpoints.tax`; leave it out
entirely if you don't charge tax.

> Quick edit paths: the **builder** (Pay step) sets the rate, "tax included" toggle, and delivery tax areas.
> Per-item taxable is on each item in the **deep item editor**. For anything finer, point **Claude Code** at
> your downloaded `pos.html` and describe the rule — the config shapes below are what it will edit.

---

## 1. A single flat rate (the default)

Most US shops with one location:

```js
endpoints: { tax: { rate: 0.0825 } }     // 8.25%, added on top of the price
```

The rate is a decimal (0.0825 = 8.25%). Tax is added on top and shown as its own line. That's it.

### Which day the tax counts on

This is a setting: Office → Business settings → "A sale and its tax count". The builder has it too, beside the tax rate.

**When it is picked up or handed over.** This is how it comes.

- An order made on Monday and picked up on Thursday is in Thursday's sales and tax, paid or not.
- A sale charged to a house account counts when the order goes out, not when the account is paid.
- A deposit is not a sale yet. It is in the drawer, and it becomes part of the sale when the order goes out.
- An order that is paid but still in the shop is listed as "Paid, not picked up yet". Press **Done** when it goes out.
- Something with nothing to make counts when it is paid for, because it is handed over then.

**When it is paid (cash basis).** You turn this on.

- A sale and its tax count when the money comes in. A deposit counts when it is taken, with its share of the tax.
- What goes on a house account counts when the account is paid, oldest order first.
- A balance brought over from another system is shown as "Older balances paid". The tax in it is not known here, so ask
  your accountant how to report it.

**Your state may require its permission before you file sales tax on the cash basis.**
[Arkansas](https://www.law.cornell.edu/regulations/arkansas/006-05-06-Ark-Code-R-005-GR-78) does (rule GR-78), and
[Kentucky](https://apps.legislature.ky.gov/law/kar/titles/103/031/011/) and
[Nebraska](https://regulations.justia.com/states/nebraska/revenue-department-of/title-316/chapter-1/section-316-1-009)
want it before you change from one way to the other. Ask your accountant or the state first.

With either choice:

- A refund comes off the day it is given, and a gift card is not a sale until it is used.
- Every order keeps the tax rate it was made with. A new rate is for new orders only.
- The tax on the report is the tax each customer was charged, added up in whole cents.
- A day that is over never changes. If you change the setting, it starts that day, and an order that was already counted
  is not counted again.
- In a shop with several computers on a hub, the tax rate and this choice reach every connected computer within seconds.
  Changing them takes the owner's PIN. A computer that is off the internet gets them when it is back, and charges the old
  rate until then. Without a hub, set them on each computer.

## 2. Tax **included** in the price (VAT / GST markets)

Much of the world quotes prices tax-inclusive (EU VAT, UK, AU/NZ GST, etc.). Flip `included` and the price the
customer sees already contains the tax; the engine backs the tax portion out for your records:

```js
endpoints: { tax: { rate: 0.20, included: true } }   // 20% VAT already inside the shelf price
```

- The **total the customer pays does not change** — the tax is a slice of it, not an add-on.
- The report's "Net sales" excludes the tax; "Sales tax" shows the backed-out portion.
- Receipts label it "Tax (incl.)".
- Builder: the Pay step has a **"tax included in price / added on top"** toggle.

## 3. Per-item taxable (mixed baskets)

Some goods are exempt (many US states don't tax groceries; some don't tax clothing). Mark an item non-taxable
and it's excluded from the taxable base — discounts still prorate correctly across the rest:

```js
catalog: [
  { id:"milk",  name:"Milk",  price:3.5, taxable:false },   // grocery — exempt
  { id:"soda",  name:"Soda",  price:2.0 },                  // taxable (default)
]
```

Gift-card sales are never taxed automatically (category `"giftcard"`). Builder: each item has a **Taxable /
tax-exempt** toggle in the deep editor.

### Different rates per category (tax classes)

On/off isn't always enough — some states tax **prepared food or soda** but exempt **grocery**, or tax goods and
services differently. Define named **tax classes** with their own rates, then tag items with a class. Items with
no class use the base rate; `taxable:false` still fully exempts:

```js
endpoints: { tax: {
  rate: 0.08,                                   // the standard rate (soda, general goods)
  classes: { grocery: 0, prepared: 0.08 }       // named rates
} },
catalog: [
  { id:"milk", name:"Milk",    price:2, taxClass:"grocery"  },   // 0%
  { id:"dog",  name:"Hot Dog", price:5, taxClass:"prepared" },   // 8%
  { id:"soda", name:"Soda",    price:3 },                        // standard 8%
]
```

Each line is taxed at its own class rate — a mixed basket comes out correct ($0 + $0.40 + $0.24 = $0.64 here).
Builder: define the classes in the **Pay step** ("Tax classes"), then pick each item's class in its deep editor.

## 4. Destination tax for **delivery** (zones)

US sales tax is frequently **destination-based**: a delivery into another town/jurisdiction owes *that* place's
rate, not your shop's. Add the towns you deliver to as zones; your own rate stays the default:

```js
endpoints: { tax: {
  rate: 0.08,                                   // the shop's own (origin) rate — the default
  zones: [
    { name: "Downtown",         rate: 0.09   },
    { name: "Across the river", rate: 0.0825 },
  ]
} }
```

- At checkout on a delivery order, a **"Tax area (delivery destination)"** picker appears; choose the town and
  the tax recomputes at its rate. The ticket shows "Tax (9.00% · Downtown)".
- "Here at the shop" = your base rate (dine-in/pickup).
- Every tax-area choice is written to the **activity log** (audit trail).
- Builder: a **"Delivery tax areas"** editor appears in the Pay step for any flow with a delivery route (the
  **pizzeria** and **florist** templates ship example zones).

This is the right fit for a local shop with a handful of delivery towns. It intentionally does **not** call a
paid address-lookup tax API (Avalara/TaxJar) — that's an external dependency that would break the "one file,
runs offline, no subscription" promise. If you truly need street-address-level rates, that belongs in an
optional **hub-side** add-on, not the downloaded file.

---

## Market cheat-sheet

| Your situation | What to set |
|---|---|
| One US location, tax added at register | `{ rate: 0.0X }` |
| Groceries/clothing exempt | above + `taxable:false` on the exempt items |
| Prepared food/soda taxed, grocery exempt (different rates) | above + `classes:{…}` and an item `taxClass` |
| You deliver into other towns (destination tax) | above + `zones:[{name,rate},…]` |
| EU/UK/AU — prices already include VAT/GST | `{ rate: 0.XX, included: true }` |
| No tax at all (some booths, resale, wholesale) | omit `endpoints.tax` entirely |
| Multiple physical stores at different rates | give each store's flow its own `rate` (per-store roll-up is a separate, still-open feature) |

## What's not built yet (be honest with yourself)

- **Automatic address → rate lookup** — deliberately out of the free/offline file (see above).
- **Tax holidays / date-driven rules** and **per-store roll-up reporting** — not yet.

If your market needs one of these, it's a config/engine change Claude Code can make against your own copy —
open [`docs/IDEAS.md`](IDEAS.md) and add it, or just describe the rule to Claude Code.
