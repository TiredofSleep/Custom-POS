# Launch kit — put customPOS out there (in order)

> This is the *do-it-now* companion to [DISCOVERABILITY.md](DISCOVERABILITY.md) (which is the why/strategy).
> **Refreshed 2026-12-24** (what each site allows, how the project is paid, what customPOS cannot do yet). Built around the three things that are new and true: the **Single-PC Edition** (the real POS as one free
> file), **a live shop changed by asking Claude** ([custompos.org/built-with-claude.html](https://custompos.org/built-with-claude.html)),
> and the honest numbers behind both. Every number below is the one on the live site, dated **as of Oct 12, 2026** — keep it that
> way: a post that overclaims gets picked apart in the first hour and the real-shop story is the whole advantage.

**Attach a screenshot to every post that allows one** (they roughly double how a launch performs):
- `press/08-built-with-claude.png` — three real requests in the owner's words, what changed, and the numbers. Best for the Claude angle.
- `press/07-single-pc.png` — the Single-PC Edition's home screen. Best for the "free, one file" angle.
- `press/02-dashboard.png` — the money dashboard. Best for small-business readers.

## ⏱️ Where things stand, and the next step
- ✅ **Search engines:** custompos.org is verified in Google Search Console and Bing; the sitemap is submitted.
- ✅ **GitHub "About":** description, website and topics are set.
- 👉 **Next: the directory listings (§3).** People searching for a free cleaner POS land on directory pages, and customPOS is on none of
  them. The text there can be pasted.
- 👉 **Then one post (§2), in your own words.** One place at a time, and stay to answer.
- 👉 **Search Console → URL Inspection → Request indexing** for `auction-software.html` and `auction-demo.html` (new), `restaurant-demo.html`, `dry-cleaning-software.html`, `dry-cleaner.html`, `laundromat.html`, `contact.html`.

---

## §1 — The facts every post may use (and nothing else)
- The owner runs a **two-store wet cleaner** in Arkansas (Ozark Cleaners). The shop has run on its own POS since **June 2026**.
- The POS is **built and changed with Claude Code**: the owner says what he needs in plain words; Claude changes the code, writes a
  test named after the request, and the change goes live only if every test passes.
- **Oct 1–12:** 94 changes to the live system, on 9 of those 12 days (13 on Oct 12 alone); 48+ builds put live; the shop's test suite
  stands at **1,226 tests, all passing**. (As of Oct 12, 2026.)
- Money stays the owner's decision (no refunds or charges by the AI), every data fix lands on an activity log, secrets never in code,
  and a deploy is refused if any test fails.
- customPOS is **free and MIT**. The **builder** makes a POS from a few questions; the **Single-PC Edition** is the shop's own first
  system as one HTML file (~2 MB) that runs on one computer with zero network requests. ~100 automated test suites in the repo.
- Next: a **multi-station edition** built from the shop's newer, event-sourced system, brought in as modules — the first module set
  is for **auctions** (lots, consignors, bidders, settlement; the fee math is already in the repo).
- customPOS is **independent and not affiliated with Anthropic**.
- **How it is paid for, said every time:** the software is free. If someone asks to be introduced to the card-processing partner and signs
  up with them, the partner pays the project a share of what it earns. Name no processor and quote no rate. Never write "not selling anything".
- **customPOS is not the program the shop runs today.** It grew out of the shop's first system. The Single-PC Edition *is* that first system.
- **What customPOS cannot do yet:** charge a card, send a text by itself, or let customers look up an order from home.

---

## §2 — Posts: what to say, and what each place allows
**Write these yourself.** Do not paste text an AI wrote. Hacker News forbids it outright, readers everywhere spot it, and your own plain
account of running a cleaner is the thing nobody else has. Use the points below as notes. Read each place's rules page on the day you post:
these were gathered from search results on 2026-12-24, because the sites themselves could not be opened from here.

| Place | What it allows | Good for |
|---|---|---|
| **Cleaner and laundry owner groups** (Facebook groups, trade associations, suppliers you know) | Ask the person who runs it first | The people it is really for. Start here |
| **r/smallbusiness** | Promotion only in the weekly "Promote your business" thread. A post of its own gets removed | Owners tired of monthly fees |
| **Show HN** (Hacker News) | Something people can try, so link `https://custompos.org/single-pc.html`, not the article. **No AI-written or AI-edited comments** | Developers |
| **r/selfhosted** | Rules on self-promotion and AI-built projects have been changing. Check the sidebar, and say plainly that it is built with Claude Code | People who run their own software |
| **r/ClaudeAI** | Check the sidebar | How the shop changes its POS by asking |
| **r/opensource** | Reported to ban AI-built projects. **Skip it** | |

**Points worth making, in your words:**
- Who you are: you own a two-store wet cleaner in Arkansas, and you got tired of renting your point of sale.
- What you did: built your own with Claude Code, and it has run the shop since June 2026.
- One real request, and what changed because of it (there are several on the Built with Claude page).
- What is free: the shop's own first system as one file, and a builder for other trades.
- What it cannot do yet (from §1). Say it before someone else does.
- How it is paid for (from §1).
- One question you want answered, such as "what would stop you using this in your shop?"

---

## §3 — Directory listings (this text can be pasted)
Make the account yourself, in your own name. Leave phone numbers and "click here" out of the description. Capterra's guidelines ban both.

1. **AlternativeTo.net:** add customPOS as an alternative to SPOT, Square POS, Clover and Loyverse.
2. **SourceForge:** create an open-source project that points at the GitHub page. Its "alternatives to SPOT" pages rank near the top.
3. **Capterra** (the same company runs GetApp and Software Advice): ask for the free basic listing, category *Dry Cleaning Software*. Do not
   pay for clicks.

**Short description:**
```
Free, open-source point of sale you download once and keep. Runs in a browser on one computer, works offline, no subscription.
```
**Long description:**
```
customPOS is a free, open-source point of sale for small shops: dry and wet cleaners, laundromats, repair shops, salons, restaurants and
retail. Answer a few questions and download one file that runs in a browser on your own computer. It covers taking in orders, tracking them
to pickup, promise dates, house accounts, cash drawer counts, a staff time clock and daily reports. Cleaners can also download the
Single-PC Edition, the system a two-store wet cleaner ran on from June to September 2026.

Cards are run on your own card machine and recorded in the POS. It does not send texts by itself, and customers cannot look up orders
online. Sharing between several computers needs a small server that you run.
```

**A second listing, for dry-cleaner-pos.** The same three sites, and the stronger one of the two for cleaners. Website:
`https://custompos.org/dry-cleaning-software.html`. Add it as an alternative to SPOT, CleanCloud and Geelus. Picture: `press/14-dry-cleaner-pos.png`.

Short:
```
Free, open-source dry cleaning software for several counters, a plant and a delivery route. You own the code and the records.
```
Long:
```
dry-cleaner-pos is free, open-source software for dry cleaners and laundries. It is the general version of the system a two-store cleaner
runs on every day. It covers drop-off, piece-by-piece detail, heat-seal barcodes, assembly by scan, rack spots, pickup, house accounts,
monthly statements, cash drawers, sales tax by store, a delivery route, a time clock and payroll hours. Tablets keep working when the
internet is down, and much of it is in Spanish too. A customer list from another system comes in from a CSV file.

There is no monthly software fee. You need a small server of your own (about $6 a month) and an AI coding helper or someone who can code;
there is no support line. It starts with your own card machine. Texts and e-mail need your own accounts.
```

**awesome-selfhosted (later, and in your own words).** The first release was cut on 2026-10-14, and their rules ask for more than four
months, so it can be proposed after **2027-02-14**. They do not take AI-written entries, so Claude should not draft it.

---

## Etiquette that keeps you from getting flagged
- **One venue at a time.** Don't cross-post the same hour; you can't be present in five threads at once.
- **Be the owner, not a marketer.** Every community here rewards "I built this for my own shop" and punishes ad-speak. No
  superlatives, no "revolutionary", no "fully autonomous" — a person decides, and the page says so.
- **Answer everything** for the first few hours — questions, skepticism, feature asks. Replies > the post.
- **Never fake it.** No sock-puppet upvotes, no invented reviews, no customer names. The real-shop story is the whole advantage.
- **Numbers carry their date** ("as of Oct 12, 2026"). Refresh them from the live page before reusing a post later.

## Measuring it (without fooling yourself)
Baseline before any launch post (Oct 14, 2026): Google showed custompos.org **192 times with 10 clicks in 28 days** (average position
18; only 2 pages indexed), and the GitHub repo had **2 views in 14 days, 0 stars**. Search Console (impressions and clicks by query)
is the honest search signal; GitHub Insights → Traffic shows a launch's echo (ignore clones — most are automated). Quote **real
visitors**, not raw request counts — most raw hits are bots.
