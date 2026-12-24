# The tests

Mostly browser-driven checks of [`../pos.html`](../pos.html) and the other pages, plus pure-Node proofs of the libraries and hubs. Each browser script drives the app in a real
Chromium via Playwright and asserts behavior end-to-end (and fails on any console error) — the project standard is
*verify in a browser with zero console errors before calling anything done.*

## What each covers
**[CODEMAP.md](../CODEMAP.md#the-proofs-by-subject)** lists every test by subject with what it proves. It is generated from the label on each
test's first line, so it cannot fall behind the way the hand-kept table that used to be here did (it had missed half of them).

A new test starts with that label: `/* @proof @tax — what it proves, in one sentence */`. Then run `node tools/code-index.js --write`.

## Running
Needs `playwright-core` and a Chromium binary. Each script reads `CHROMIUM_EXE` (falling back to a default path);
set it to your Chromium executable.

```bash
npm i -D playwright-core
CHROMIUM_EXE=/path/to/chromium node tests/rules-and-fanout.js
# or run all:
CHROMIUM_EXE=/path/to/chromium node run-tests.js
```

Exit code is non-zero on any failed assertion or console error.
