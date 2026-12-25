# Hub sync — how several devices share one POS

customPOS is **local-first**: a downloaded POS keeps all its data in the browser and works with no server at
all. The **hub** (`hub.js`) is *optional* — turn it on only when you want several devices (registers, a kitchen
display, a back office) to share one live POS. This doc explains exactly how sync behaves, how conflicts are
resolved, and how to secure the hub before it touches the internet.

## Turning it on

A device syncs only when a hub URL is present, in one of three ways (checked in this order):

1. `?hub=https://hub.example.com` in the URL,
2. `window.CUSTOMPOS_HUB` set on the page,
3. `localStorage['custompos_hub']`.

No hub configured → the POS is 100% local and never makes a network call for data. This is opt-in by design.

## The data flow

- **Push:** every local save (`saveDB`) POSTs the whole DB to `/api/db`. The hub merges it into the shared
  store and returns the merged DB, which the device adopts.
- **Pull:** each device polls `GET /api/db` every 3 seconds and adopts the merged store.
- **Persistence:** the hub writes the store to a JSON file (`hub-data/db.json` by default), so it survives a
  restart.

Polling every 3s is deliberate for the reference hub — it's simple, robust, and fine for a handful of devices on
a shop LAN. For larger or higher-frequency deployments, a WebSocket/SSE push channel is the natural upgrade (the
merge semantics below stay the same); it just replaces the poll.

## Conflict resolution — version-aware last-write-wins

The store is a **union merged by record id**:

- **Records** upsert by `id`. Each record carries `upd`, a modification timestamp the client stamps whenever the
  record's *content* changes (see `saveDB` — it diffs each record against the last saved copy and bumps `upd`
  only on a real change, so no-op saves don't churn it). On merge, the hub keeps the copy with the **newer
  `upd`**. A device that pushes a **stale** copy of a record (older `upd`) therefore **cannot clobber** a newer
  edit made on another device. Records with no `upd` fall back to plain last-write-wins (the incoming write).
- **Customers** upsert by `custKey`: the phone and the name together (capitals and spacing aside), so two people on one phone are two
  customers. When a name changes, `id` keeps the old answer. They carry `upd` like records do. Update the hub and the registers
  together: an older hub or register still matches by phone alone and folds a couple into one. The customer list a build starts with is loaded with no `upd`, so a computer opened later never puts first-day
  balances over the hub's.
- **`seq`** (the order-number counter) takes the **max** of the two, so numbers never go backwards.

**What this does and doesn't guarantee.** It guarantees that a lagging device can't overwrite fresher data at the
*record* granularity — the common real-world hazard (a back-office tab that hasn't refreshed pushing an old order
state). It does **not** do field-level three-way merging: if two devices edit the *same* record inside the same
few-second window, the later `upd` wins for that whole record. For a small shop where one register owns a ticket
at a time, that's the right, predictable behavior. If you need per-field merging, that's a future enhancement, not
a silent gap — it's called out here on purpose.

The merge is unit-tested in [`tests/hub-merge.js`](../tests/hub-merge.js) (newer-wins, stale-rejected, union-add,
no-upd fallback, customer upsert, seq-max) and end-to-end in [`tests/sync.js`](../tests/sync.js).

## Ticket numbers

Two devices that count for themselves print the same number on two tickets. So a device asks the hub for numbers (`POST /api/numbers`, body `{ seq }`) and
gets a block of 200 that nobody else gets, `{ from, to }`. The hub writes the block to disk before answering. A device asks again when it has fewer than
100 left, so it can work offline for a long day. With none left it uses a code such as `X7KQ2M`. A block starts above every number handed out, used by an
order, or known to the asking device. How far they have gone is also kept in `<data file>.numbers`, which copies leave out: after an older copy is put back,
that file still knows, and when it is missing the hub skips 10,000 ahead, past what any device should still hold. Gaps are normal.

## Security & auth

There are two ways to run a hub, and only one belongs on the internet.

- **`node hub.js`** knows no people. It answers only the shop's own network (this computer, private addresses, and Tailscale) and gives anyone
  else, or anything passed on by a web proxy, a 403. Every other computer needs the **shop code** as well. The hub prints it when it starts, inside
  a link to open on each computer; a register without it asks for it once. The computer the hub runs on needs none. It never serves its own data folder.
  A web proxy on the hub's own computer must pass on where a request came from (`X-Forwarded-For`, which nginx, Caddy and Apache can all send). One
  that does not makes every visitor look like this computer, and this computer needs no code.
- **`node facts/server.js --db <file> --with-blob`** is the one for the internet. Everything under `/api/` needs the key of a connected device,
  sent as `x-custompos-token`. Each device has its own key, so a lost tablet is turned off without touching the others. The one exception is
  `GET /api/blob/<hash>`: a picture is asked for by a 64-character hash nobody can guess. Put it behind HTTPS. [SETUP.md](SETUP.md) has the steps.

**The server checks a manager's yes itself.** On `facts/server.js`, an order or customer that gives money back, lowers a price, takes an item off, or
takes a debt down is kept only with a pass the server gave for an owner's or manager's PIN (`hub-guard.js`). Without one, that order is not kept, the
others in the same send are, and the register says which one waits and asks for the PIN. A record that is damaged is never kept. Both kinds go to
`set-aside.jsonl` beside the data, so nothing a register sent is simply gone.

**What the server keeps beside the orders** (none of it travels in `/api/db`):

| File | What it holds |
|---|---|
| `attention.json` | What a person should look at. The Office shows it as "Needs attention" |
| `activity/<day>.jsonl` | Every register's activity log, each line stamped with the device it came from. Never shortened |
| `set-aside.jsonl` | Orders and customers that were not kept, and why |
| `delta-log.jsonl` | Every change, the device it came from, and who said yes |

**When an older copy is put back,** each register notices, reads everything again and sends back what the server lost. If the orders file is missing but
the shop's other files are there, the server does not start: an empty shop would look fine and be copied over the good copies.

**Every send carries a data number** (`DATA_NO` in `pos.html`). A register with a lower number than the server's is refused and told to open the newer
file. Update all registers together: an old and a new register that settle the same order at the same moment can still give its points twice.

A device sends its key only to the hub it was connected to, never to another address. When the hub refuses a device, the screen says so, and the
orders rung on it stay on it until it is connected again.

**Secrets never live in the browser or the downloaded file.** Twilio's keys sit in the server's own settings file. Card-processor credentials belong only to a payments adapter's
own server environment (see [PAYMENTS-MODULE.md](PAYMENTS-MODULE.md)); the hub only ever holds business data, and
that business data belongs to the owner — export it any time from the back office (Data & backup).

## Cost

The software is free. A hub is the only piece that costs anything to run, and only if you want cross-device sync:
a small always-on server (a few dollars a month). One computer? Skip the hub entirely — the POS is complete on
its own.
