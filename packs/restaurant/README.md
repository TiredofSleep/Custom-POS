# The restaurant

A register, a handheld, a kitchen screen and an office for a restaurant, in one web page. Every screen shares one live record on the
restaurant's own server (the *hub*, [`facts/`](../../facts/README.md)). Free, MIT.

**Being built. Not ready to run a restaurant yet.** Card readers work with a practice reader and a pretend card company. No real reader has been tried with it yet, so for real
payments use your own card machine and write down what it said.

## Works today

- **Orders:** counter, table, to go, drive-thru, phone, delivery. Items with choices, seats, notes and an allergy mark.
- **Handheld:** the same page on a phone. It keeps taking orders with no connection and sends them when it is back. The page itself opens without one too, once it was opened with one.
- **Kitchen:** each station sees its own, oldest first, green to red as it waits. A line taken off says STOP.
- **Money:** all at once, by seat, evenly, or any amount. Cash with change. Tips now or from the paper slip.
- **Card readers:** the guest picks a tip, the reader asks for the card, and the payment is on the check by itself. A lost answer is looked up, never charged again. Money goes back to the same card. No card number ever comes here.
- **Card first, tip after:** the card is only held, the slip is printed, and somebody types the tips in later. A manager takes all of them at once, or the hub does it at an hour you set.
- **Tables:** a map you draw by dragging, one for each room. Colors show who sits, eats and has waited long. A waiting list, and tables booked ahead.
- **Prices:** a discount on a whole check, and prices for certain hours, like happy hour.
- **The menu:** sides or dressings that many dishes ask for are written once. A question can follow an answer: the salad asks for its dressing, the fries do not. A dish or a side can be for certain hours. What is on a dish can be left out, made extra or put on the side with one tap. When the kitchen runs out of something, anybody says so once and it is gone everywhere, online too, until somebody says it is back.
- **Bringing a menu in:** paste it as text or open a spreadsheet file in Office, Menu. You see what would change before anything does. It comes out again the same way.
- **Other taxes:** one more on mixed drinks, or a city's on prepared food: the rate and the parts of the menu it is on. Each has its own line on the bill and in the day's sales.
- **ID check:** a drink marked 21 and over asks the server to look at the ID, once for each check, and shows the day to compare with. Only who looked is kept, nothing that stood on the ID.
- **Gift cards:** sold on a check and handed out once it is paid, on paper with a number the register makes up, or with the number on a plastic card you have. Any register takes them, for a part or all of a check and the tip. They never end and have no fees. A lost card gets a new number. The cards of your old system come in from its list, with what is on each. See below.
- **Courses:** hold a line for later, then send the rest.
- **Cash drawers:** begin one, take money out or put it in, count it. Who counts is not told what should be there. Cash that is in no drawer is named, with the register and the person.
- **Paper:** bills and receipts, and kitchen tickets that print by themselves on a device beside a printer, with a STOP slip when a dish is taken off and a NOW slip when a table moves while it cooks.
- **One print hub:** one computer every printer hangs on, for all screens. It says on every screen when a printer has no paper: [docs/PRINTING.md](../../docs/PRINTING.md).
- **Moving:** some dishes to another check, or all of them, when two tables become one. The kitchen's tickets go along.
- **Online orders:** guests order for pick-up from their own phone, or at a table by scanning its code. The hub prices it. Somebody working says yes before it goes to the kitchen, and the guest's page says when it is ready. They pay at the restaurant, or online with a card when you switch that on: the card is held, charged with your yes, and let go of with your no.
- **Paying on the guest's phone:** a code to scan at the table, or a link in a text. The guest sees the bill, picks a tip and types the card into the card company's own field. The payment comes onto the check by itself.
- **Typing a card in at the register:** for a guest on the phone, or a shop without a reader. The same field of the card company stands in the register's box. The register never sees the number and keeps nothing of it.
- **Tips:** everybody keeps their own, or a part goes into a pool shared by hours and points for each job. A day is closed, and each person sees their own.
- **Large parties:** a gratuity that is on the bill by itself, like 18% from six guests and 20% from ten. You set the numbers. A manager can take it off with a reason. A party that wants separate checks has it on each. It goes to the server as the money comes in, and stands apart from tips in the day, the pool and the payroll file.
- **Managers:** taking off what the kitchen has, giving food away and giving money back ask for a manager's PIN and a reason.
- **Schedule:** a week, people by days. Open shifts, copying the week before, a first draft for the open ones, and a warning when somebody is off, cannot work then, has too little rest or goes over forty hours. The planned labor cost stands beside what a usual week sells. Nobody sees a change before you show it to everybody.
- **Me:** each person clocks in and out, takes breaks, sees their shifts, gives one away or asks for one, asks for time off and says when they can work. A manager says yes or no.
- **Office:** a day or a week: what was sold, by hour, item and person, tips, wages, discounts, and what was given away. It prints. Also the menu, sold out or how many are left, the team, the name and the tax.

## Good to know

- Each screen counts its own orders with its own letter: A1, A2 on one, B1 on the next. Two screens that start on the same letter at the same moment sort it out by their next order.
- A tip picked on the screen before the card cannot be changed afterwards. A tip from the slip can, until the card is taken.
- With the tip after the card, your card company must allow taking more than was held. Ask how much more, before you use it.
- What belongs to a cash drawer goes by the order things happened in. Turning a clock back hides nothing.
- Prices for certain hours go by the restaurant's time zone, whatever a tablet is set to.
- A screen whose clock is off by more than a minute asks for no card, and says so.
- The working day turns at 4 in the morning, so a late night is one day.
- What the hub refuses is said on the screen that tried it, and is not tried again later by itself.
- Everybody's device must be set to the restaurant's time zone. The page says so when it is not.
- Planning done with no connection waits on that screen. If the page is loaded again meanwhile, it is sent when the manager types their PIN there.
- Opening with no connection needs HTTPS, as browsers only allow it there (or on the hub's own computer). Card readers, manager PINs and online orders need the hub.
- A forgotten clock-out shows in red on the schedule. Put it right in Office, Hours. So does a break nobody ended, on that page.
- A new rate of pay asks from which day it counts. Hours before that day keep the old one.
- Without a print hub, automatic kitchen tickets need a browser that prints without asking: start Chrome with `--kiosk-printing` on that device.
- Online orders need the hub on an address guests can reach, with HTTPS. The guest's page is `/order`, and `/order/12` for table 12. A guest's name and phone number stay in the restaurant's own record, like the rest of an order.
- Which taxes you owe, and on what, is a question for your accountant: states and cities differ. Each tax is on the price, never on another tax. A drink keeps the rate it was rung with. A tax goes by the part of the menu, so beer that is taxed otherwise than mixed drinks needs a part of its own. Prices with the tax already in them are not built.
- When a part of the menu gets another name, a tax that was on it is on nothing, and Office says so in red. Tick the new name there.
- The gratuity of a large party is on the food and drink after a discount, before tax. A new rule is for new checks. Paid is paid: what the guest was shown stays when somebody corrects the number of guests later, and only a manager changes it. It belongs to whoever served the table when the money came in. A table nobody counted is asked about before its bill is printed or paid. An order that was paid online when it was sent has none.
- Two different parties joined by mistake and taken apart again: check the guests on both. The bills are right, but the new check's guests are not in the day's count.
- In the US a gratuity the guest did not choose is a service charge and counts as wages, not as a tip ([IRS](https://www.irs.gov/businesses/small-businesses-self-employed/tip-recordkeeping-and-reporting)). Whether sales tax is due on it depends on the state. There is a switch for that: ask your accountant.
- Managers and owners keep their own tips and get nothing from the pool. Who else may share is up to the law where you are.
- A screen signs out after five minutes, except in the kitchen. Leaving the kitchen page asks for a PIN.
- A screen keeps five weeks of checks at hand, and every check that is still open or owed on. Once a week, when nobody has worked for half an hour, the hub puts the rest away in a file of its own. Nothing is lost: reports read it by themselves, and Older checks finds one by its number, name or table and brings it back for a refund or a copy of the receipt. A screen forgets them when it is loaded again, which it does by itself at the PIN pad. A kitchen screen that is never left is only as fast as the day it was opened: load it again now and then.

## Gift cards

- **What is on a card is money you owe.** It is no sale until it is spent, and has no sales tax when you sell it. Office, Gift cards, says how much it is altogether. Ask your accountant how to book it, and what your state says about cards nobody spends.
- **The number is the money.** Whoever knows it can spend it. It is shown while you hand the card out, until you press that the guest has it, and never again: nobody can look it up, we and you included. If the screen was locked in between, the page of all checks asks about it. When a printed card goes wrong, or a guest loses one, a manager gives it a new number in Office, Gift cards.
- **Your own plastic cards** work with any scanner that types, or by hand. Order them with long numbers in no order: when one ends in 0001 and the next in 0002, a dishonest guest can guess them.
- **Money back for a card somebody has:** undo its sale first. Tap the gift card on the check, then give the money back. One that nobody has yet is taken off the check first. "Leave it" is for food, never for a gift card.
- **Short numbers.** Printed cards with fewer than 14 places can be worked out by somebody who gets a copy of your records, and spent. The register says so. Give such a guest a new number when they come in.
- **Tips** are worked out of the food, not of a gift card on the same check.
- **The hub has to answer.** With no connection no gift card is sold or taken, or the same dollar could be spent twice.
- **From another system:** download its list of cards with what is on each, after closing time, and bring it in under Office, Gift cards. In Toast it is the report Gift Card Balances. Compare the sum before you say yes, and stop taking cards in the old system.
- **Wrong card sold:** tap it on the check, and a manager undoes the sale. That works while nothing of it was spent.

## What a shop can take cards with

| The shop has | How it works here |
|---|---|
| A card machine of its own, from any company | Somebody types the amount on it, then presses Approved or Declined on the screen. Works with all of them, because the two are not connected |
| A reader connected to the hub | It must come from the card company, set up for the shop's own account. Several registers can share one |
| No reader | Somebody types the card into the card company's field on the register, or the guest does on their own phone |

A plain swipe reader, a camera or any other program that reads the card and types it for you is not part of this, also when it saves nothing. The card number would go through the shop's computer and
through this program, and the card rules (PCI DSS) are about every program a number passes through, not only about the ones that keep it.

## Next

Trying a real card reader and real printers · trying cards online with a real card account.

## Try it

**Without installing anything:** [the practice restaurant](https://custompos.org/restaurant-demo.html), a made-up place with a week of orders in it. It is this program and its real hub, all inside the web page
([`facts/practice/`](../../facts/practice), [`practice/`](practice)). Orders are kept on your own device if you say yes, and Clear takes them away.

**On your computer:**

You need Node 22 or newer.

```
CUSTOMPOS_ADMIN_KEY=<long random> node facts/server.js --db ../custompos-hub-data/facts.db --with-blob
```

1. Give each screen its own key. The answer shows it once:
   `curl -X POST http://127.0.0.1:8790/v2/admin/enroll -H "x-custompos-admin: <the same key>" -H "content-type: application/json" -d '{"station":"counter"}'`
2. Open `http://127.0.0.1:8790/packs/restaurant/index.html`, type the screen's name and key.
3. The owner chooses a name and a PIN. Then add the menu and the team in Office.

To try the card reader without one, start the server with `CUSTOMPOS_READERS=practice`. It charges nobody and says so on every screen. An amount
that ends in .01 is declined, .02 pays half, .03 loses the answer and finds it, .04 loses it for good. Real readers:
[docs/PAYMENTS-MODULE.md](../../docs/PAYMENTS-MODULE.md).

For a real restaurant, put it on a server of its own, rented or in the building. One script does it: [docs/RESTAURANT-SERVER.md](../../docs/RESTAURANT-SERVER.md).

## Where things are

| To change | Open |
|---|---|
| What a check comes to, who may do what, what the kitchen sees | `facts/modules/checks.js` |
| What a menu item is | `facts/modules/menu.js` |
| Ringing and sending an order | `register.js` |
| Taking money, tips, giving back | `pay.js` |
| Card readers on the screen | `reader.js` |
| What is asked of a reader and what came of it | `facts/modules/cards.js`; the hub's hands on it are `facts/cards/` |
| The map, seating, the waiting list | `floor.js`, with `facts/modules/floor.js` |
| Tips from the slips, taking held cards | `slips.js` |
| Paper: receipts, kitchen tickets | `paper.js`; what is on each page is `facts/modules/paper.js` |
| Printers on the print hub | `printers.js`, with `facts/modules/print.js` and `facts/print/` |
| Moving dishes, joining checks | `move.js` |
| The gratuity of large parties | `party.js`; what it comes to is in `facts/modules/checks.js` (`partyPpm`, `partyIn`) |
| Sharing tips | `tips.js`, with `facts/modules/tips.js` |
| Hours for payday, a punch put right | `hours.js` |
| Opening with no connection | `offline.js` and `sw.js` |
| Online orders | the guest's page `order.html` and `order.js`; ours `online.js` and `qr.js`; the rules `facts/modules/online.js`; the door `facts/online.js` |
| Paying on the guest's phone | the guest's page `bill.html` and `bill.js`; the card in both guest pages `cardform.js`; ours `link.js`; a card typed in at the register `typed.js`; the door `facts/pay.js`; the pretend field `practice-card.html` |
| Discounts, prices for certain hours | `deals.js` |
| Lists many dishes ask, when something is served, what ran out | `lists.js`; the rules `facts/modules/asks.js` |
| A whole menu from text or a spreadsheet, and out again | `bring.js`; how it is read `facts/modules/menutext.js` |
| Taxes beside the sales tax, the look at an ID | `taxes.js`; what they come to is in `facts/modules/checks.js` (`levied`) |
| Gift cards: selling, handing out, paying with one | `gifts.js`; the rules `facts/modules/gifts.js` |
| Gift cards in the office: what is owed, a lost card, the old system's cards | `giftlist.js` |
| The day, the week, cash drawers | `day.js`, with `facts/modules/till.js` |
| The kitchen screen | `kitchen.js` |
| The office | `office.js` |
| Old checks: put away, found, brought back | `past.js`; the rules `facts/modules/past.js`; the hub's part `facts/past.js` |
| Who works when: the rules, the warnings, the first draft, what it costs | `facts/modules/schedule.js` |
| The planner's week | `week.js` |
| A person's own page and the clock | `me.js` |
| Stock: what there should be, by the recipes and what was sold | `facts/modules/stock.js` |
| The shelf, the order list, the week's food cost | `shelf.js` |
| Counting, deliveries, throwing away | `intake.js`, and `amounts.js` reads what people type |
| What the kitchen buys, and what each dish uses | `recipes.js` |
| Connecting, signing in, drawing | `shop.js` |
| What happens after the hub says no | `facts/modules/refused.js` |

Checks: `node facts/test/checks-module.test.js`, `menu-module.test.js`, `taxes.test.js`, `gifts.test.js`, `cards-module.test.js`, `floor-module.test.js`, `tips-module.test.js`, `online-module.test.js`, `pay.test.js`, `print.test.js`, `schedule-module.test.js`, `stock-module.test.js` and `past.test.js`, then `tests/restaurant.js`, `tests/restaurant-hard.js`, `tests/restaurant-night.js`, `tests/restaurant-week.js`, `tests/restaurant-shifts.js`, `tests/restaurant-stock.js`, `tests/restaurant-shelf.js`, `tests/restaurant-cards.js`, `tests/restaurant-party.js`, `tests/restaurant-typed.js`, `tests/restaurant-pay.js`, `tests/restaurant-server.js`, `tests/restaurant-slips.js`, `tests/restaurant-printers.js`, `tests/restaurant-floor.js`, `tests/restaurant-deals.js`, `tests/restaurant-menu.js`, `tests/restaurant-taxes.js`, `tests/restaurant-gifts.js` and `tests/restaurant-names.js`.
