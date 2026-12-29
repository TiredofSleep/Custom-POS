# The restaurant

A register, a handheld, a kitchen screen and an office for a restaurant, in one web page. Every screen shares one live record on the
restaurant's own server (the *hub*, [`facts/`](../../facts/README.md)). Free, MIT.

**Being built. Not ready to run a restaurant yet.** It takes no cards by itself: it writes down what you ran on your own card machine.

## Works today

- **Orders:** counter, table, to go, drive-thru, phone, delivery. Items with choices, seats, notes and an allergy mark.
- **Handheld:** the same page on a phone. It keeps taking orders with no connection, as long as the page stays open, and sends them when it is back.
- **Kitchen:** each station sees its own, oldest first, green to red as it waits. A line taken off says STOP.
- **Money:** all at once, by seat, evenly, or any amount. Cash with change. Tips now or from the paper slip.
- **Managers:** taking off what the kitchen has, giving food away and giving money back ask for a manager's PIN and a reason.
- **Office:** today's money, tips by person, the menu, sold out or how many are left, the team, the name and the tax.

## Good to know

- Each screen counts its own orders with its own letter: A1, A2 on one, B1 on the next. Two screens that start on the same letter at the same moment sort it out by their next order.
- The working day turns at 4 in the morning, so a late night is one day.
- What the hub refuses is said on the screen that tried it, and is not tried again later by itself.
- A screen signs out after five minutes, except in the kitchen. Leaving the kitchen page asks for a PIN.
- Every screen keeps every check. After some months (about 40,000 checks) a screen takes ten seconds to open. That is on the list below.

## Next

Card readers · opening with no connection · keeping only recent checks on each screen · a floor plan · printed tickets and receipts · schedules, shift swaps and time off · the time clock on this page ·
recipes, stock counts, deliveries and waste · happy hour and menus by time of day · online orders · longer reports.

## Try it

You need Node 22 or newer.

```
CUSTOMPOS_ADMIN_KEY=<long random> node facts/server.js --db ../custompos-hub-data/facts.db --with-blob
```

1. Give each screen its own key. The answer shows it once:
   `curl -X POST http://127.0.0.1:8790/v2/admin/enroll -H "x-custompos-admin: <the same key>" -H "content-type: application/json" -d '{"station":"counter"}'`
2. Open `http://127.0.0.1:8790/packs/restaurant/index.html`, type the screen's name and key.
3. The owner chooses a name and a PIN. Then add the menu and the team in Office.

For phones and tablets put it on a server with HTTPS: [docs/HUB-SYNC.md](../../docs/HUB-SYNC.md).

## Where things are

| To change | Open |
|---|---|
| What a check comes to, who may do what, what the kitchen sees | `facts/modules/checks.js` |
| What a menu item is | `facts/modules/menu.js` |
| Ringing and sending an order | `register.js` |
| Taking money, tips, giving back | `pay.js` |
| The kitchen screen | `kitchen.js` |
| The office | `office.js` |
| Connecting, signing in, drawing | `shop.js` |
| What happens after the hub says no | `facts/modules/refused.js` |

Checks: `node facts/test/checks-module.test.js`, then `tests/restaurant.js`, `tests/restaurant-hard.js` and `tests/restaurant-night.js`.
