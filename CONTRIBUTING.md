# Contributing to customPOS

Thanks for being here. customPOS exists to prove a point: that small businesses can **own** their software
instead of renting it. If you want to help, that principle is the north star — please read it before you build.

## The stance (please don't break it)

1. **The software is free, forever.** No subscription, no per-seat fee, no feature gated behind a paywall.
   Contributions that add a paywall, a license check, a "pro" tier, or a phone-home for licensing will be
   declined. The *only* revenue is a share from our card-processing partner when a business we introduced chooses to
   process with them. That is opt-in, and the POS never depends on it.
2. **Local-first, no lock-in.** A downloaded POS must keep working with **zero dependency on us** — offline, on
   the owner's own device, forever. Don't add a required server, a required account, or a required cloud call to
   any core path. Sync (the hub) is always opt-in.
3. **The owner's data is the owner's.** It lives in their browser (and their optional hub), never on our servers.
   Anything that touches data must keep it exportable and portable (see the Data & backup panel). No telemetry,
   no analytics beacons, no silent uploads.
4. **Secrets never reach the browser or the repo.** Card-processor credentials live only in a payments adapter's
   own server environment; the hub key lives only in the hub's environment. Don't commit secrets, real business
   PII, or infrastructure details.
5. **Readable over clever.** The whole product ships as source the owner can open in
   [Claude Code](https://claude.com/claude-code) and edit in plain English. We deliberately **don't minify** the
   downloaded file. Keep the code legible and commented; that legibility *is* a feature.

## How the code is laid out

| File | What it is |
|---|---|
| `index.html` | The customPOS.com landing page (self-contained). |
| `src/pos/` → `pos.html` | **The engine**, in small pieces that are joined into one self-contained file. Config-driven via `window.CUSTOMPOS_FLOW`. |
| `src/builder/` → `builder.html` | The wizard/studio, the same way: pick a trade, configure, download the engine with your config baked in. |
| `hub.js` | Optional zero-dependency Node sync server (see [docs/HUB-SYNC.md](docs/HUB-SYNC.md)). |
| `build.js` | Inlines the engine into the builder → `dist/custompos.html` (one hostable file). |
| `tests/` | Browser-driven tests; one file per feature. |
| `docs/` | The design docs, the payments blueprint, the sync model. |
| `JOURNAL.md` | The honest running build log — please keep it flowing. |

A shop gets a single file (that's the ownership model), but nobody has to work in one. **Change a piece in `src/`, then run `npm run ready`.** No
piece is over 24 KB, so a person or a small AI plan can take in the one it needs ([CODEMAP.md](CODEMAP.md) says which).

## The bar for a change

Every change is verified in a real browser with **zero console errors** before it's considered done. Concretely:

- **Add or update a test** for what you changed. Tests live in `tests/`, each drives the actual app via
  Playwright and fails on any console error.
- **Show the test failing first.** Write it before the fix, or break the rule in a copy and see it go red. A test that
  has never failed proves nothing. `tests/planted-mistakes.js` breaks a rule on purpose and looks for the alarm, and counts the tests
  that have no such control. That number may only go down.
- **A change to money, customers, saved data or the server gets a second reader** told to break it. The commit message
  says what they found.
- **Nothing is published until every test has passed on that commit.** `ci.yml` publishes; nothing else does
  (`tests/publish-gate.js`).
- **Run the whole suite** and make sure it's green:
  ```bash
  npm i -D playwright-core
  CHROMIUM_EXE=/path/to/chromium node run-tests.js
  ```
  It does not take a test's word for it: one that is empty, checked nothing, fell silent half way, checked less than `tests-count.json` says or
  ran longer than five minutes is not passed. After adding checks, `node run-tests.js <name>.js --write` writes the new number down.
- **Keep the engine/module split honest.** A capability is *engine* only if every business needs it; otherwise
  it's a module that lights up on config. The test: *can a business skip this and still ring up and record a
  sale?* If yes, it's optional — gate it behind config, don't force it on everyone.
- **Label what you add** — one line above each new function and at the top of each new file ([the rule](CODEMAP.md#labels-the-rule-for-new-code)),
  then `npm run ready`. [CODEMAP.md](CODEMAP.md) is also the quickest way to find where something lives.
- **Update the docs you touched** — the relevant `docs/*.md`, and add a `JOURNAL.md` entry
  telling the story of the change.

## Good first contributions

- A new trade template in `builder.html` (prove the engine bends to it — no engine changes).
- A new payments adapter behind the existing processor-agnostic interface (see
  [docs/PAYMENTS-MODULE.md](docs/PAYMENTS-MODULE.md)).
- Importers/exporters for more data types (customers, inventory) in the spirit of the existing CSV import.
- Accessibility and mobile polish — the low-tech operator path matters most.

## License

By contributing you agree your work is released under the repo's [MIT license](LICENSE). When someone downloads
their POS, it's theirs. That's the whole idea.
