# CLAUDE.md — customPOS (orientation for any Claude session)

**Read this and [CODEMAP.md](CODEMAP.md). Nothing else until the task needs it.** This project is kept in small pieces so that a change costs little
to read, also on a small Claude plan.

## Working without reading everything
1. **Find the place** in the CODEMAP table, or with `node tools/code-index.js --find refund`. Open that one piece (none is over 24 KB).
2. **Never open whole:** `pos.html`, `builder.html`, `facts.bundle.js`, `packs/restaurant/engine.js`, `packs/restaurant/practice/server.js`, `docs/CODE-INDEX.md`, `docs/CODE-FILES.md`, `JOURNAL.md`,
   `single-pc/`, `reference/`. Search in them.
3. **Change the piece**, in `src/pos/` or `src/builder/`, never `pos.html` or `builder.html`. New functions and files need a label (the rule is in CODEMAP.md).
4. **`npm run ready`** joins the pieces, numbers the version and refreshes the lists.
5. **Prove it.** Add an assertion to the proof the table names; a new file in `tests/` only for something new. Then
   `node run-tests.js report.js --write` runs it and records its count. A proof also needs a control: a planted mistake that it catches.
6. **Run the proofs the table names**, with `small-pieces.js` and `code-index.js`, not all of them:
   `node run-tests.js refunds.js small-pieces.js code-index.js`. GitHub runs every test before
   anything is published. Print only the end of a long output.
7. **One change in one conversation.** Commit it, then start a new conversation for the next: an old one is read again with every message.

What the project should become is in [docs/WHAT-TO-BUILD.md](docs/WHAT-TO-BUILD.md). Read it before a new feature, not before a fix.

> ⚠️ **The target is the origin shop's v2, not v1.** Most of this file was written on day 1 (2026-07-06), when the origin app was one file
> that saved whole records. The shop replaced that system on 2026-09-30. It now saves every change as a permanent fact through one hub.
> That engine is in [`facts/`](facts/), and the plan is [docs/V2-MODULAR-IMPORT.md](docs/V2-MODULAR-IMPORT.md).
> - Anything more than one computer shares is a module in `facts/modules/`. Do not add new record types to `/api/db`.
>   Staff, hours, settings, auction lots, appointments and safety calls are modules. The activity trail is a file the hub keeps (`hub.js`), not a fact.
> - A payment, refund or charge to an account is added as its own line, never by replacing an order. The server judges it (`hub-guard.js`).
> - `reference/ozark-pos/` and docs/OZARK-PARITY-ROADMAP.md describe v1. They are history, not the target.
> - The mission, the business model and the public-repository rules below have not changed.

> ⚠️ **A copy made before the evening of 2026-12-23 must be refreshed, not merged.** The commits since 12/19 were rebuilt that night, so their
> ids changed. The files are the same. If git says your copy and `origin/main` have diverged, never `git pull` or merge the old line back in:
> - Nothing of your own unpushed: `git fetch origin && git reset --hard origin/main`.
> - Your own unpushed commits: `git fetch origin && git rebase --onto origin/main <the last commit you had pulled>`.

## What this is
**customPOS** is a free, config-driven **point-of-sale builder**. A small business owner configures their POS in
a web wizard (eventually at customPOS.com), then **downloads a single self-contained HTML file that they fully
own** and can customize locally with **Claude Code**. Think "Webflow/Squarespace, but you download and own the
actual working code." No SaaS, no subscription, no lock-in.

It is being **generalized from a real, in-production single-file POS** (a two-location wet cleaner). That origin
app is a ~4,000-line single HTML file (vanilla JS, `localStorage`, optional Node sync hub) — the proven
architecture we are turning into a reusable engine.

## The monetization (why the software can be free)
Revenue is **decoupled from the software**. It comes from an optional **card-payment integration**
(CardPointe / Fiserv / Clover Connect, certification in process): we give the payment module away and earn a
**percentage of card processing** through a processor partner registration. Free software is the on-ramp; we
only earn when the business processes payments. **No subscriptions, no feature gates, ever.**

## Architecture direction (the three-layer split)
Preserve the origin app's DNA: **a shop gets a single file that runs offline and is easy for Claude Code to edit.** The pieces in `src/` are
only joined, never translated or packed. Do NOT rewrite into a framework. Generalize by splitting every part into one of three layers:
- **ENGINE** — the universal spine (data layer, order lifecycle, payments interface, customers, search, drawer,
  admin core, boot). Stays in the template.
- **MODULE** — optional, pluggable capabilities toggled per business (inventory, delivery route, payroll,
  checklists, SMS, statements, assembly/back-of-house, etc.).
- **CONFIG** — pure per-business data (catalog/price book, locations, terminology, branding). This is what the
  builder wizard generates and injects into the engine.

The five generalization abstractions the engine needs: (1) a terminology layer, (2) configurable item
attributes, (3) a configurable order lifecycle, (4) a module registry that builds the UI from enabled modules,
(5) a branding layer. See the private planning docs (below) for detail.

## ⚠️ CRITICAL: this is a PUBLIC repository
**NEVER commit real business data, PII, secrets, or infrastructure details here.** Specifically:
- **No real emails, phone numbers, street addresses, or person names** in code, config, or docs (the origin app
  contains a business's and a third party's real contact info — it must never be copied in).
- **One exception, chosen by the maintainer:** `contact.html` shows a public contact address. It belongs on that page and
  nowhere else in the repo (`tests/contact.js` checks). Never add a phone or another address unless the maintainer gives it for that page.
- **Setting up a real shop** (server, devices, texts) follows [docs/SETUP.md](docs/SETUP.md), step by step.
- **No secrets** — API keys, hub keys, payment-processor credentials, passwords. Secrets live only in a server
  env file, never in the repo (that rule is inherited from the origin app).
- **No server IPs, droplet details, or deployment specifics** for any real business.
- The engine ships with a **neutral demo config only** (a placeholder "Demo Store" with sample items) — never a
  real business's price book, customers, or settings.

When porting engine code from the origin app, **scrub all business-specific data into a neutral config in the
same change** — before it is ever committed. Treat every commit as world-readable, because it is.

## Keep the journal current (standing instruction)
[JOURNAL.md](JOURNAL.md) is a living, narrative build log — the story of how customPOS was made. **After every
meaningful milestone, decision, pivot, or experiment, add an honest entry** (newest at the bottom of the day;
new day = new heading). It is long: read only its end (`tail -40 JOURNAL.md`). Write it as story, not a changelog — the *why* behind decisions, the dead ends, the
reasons. Keep it PII-free like the rest of this repo. This is a deliberate part of the project: giving the
knowledge away means showing the work.

## Notes for collaborators
- The detailed vision, engine/module/config audit, and research findings live in **private** planning docs in
  the origin repo (not published here to keep this repo clean of business-internal references). Ask the owner if
  you need them.
- Verify any engine work in Chrome with **0 console errors** before calling it done — the origin app's standard.
- Keep this file current as the project takes shape.
