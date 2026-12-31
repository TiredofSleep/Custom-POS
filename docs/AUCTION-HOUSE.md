# The auction house

One system for sale day: check-in, clerk, cashier, pick-up, the sellers' money and the office, on one record that every screen shares. Try it first, with a made-up sale:
<https://custompos.org/auction-demo.html>. No auction house has run a sale on it yet, so run it beside your present way for one sale and compare the totals.

## What you do yourself

You choose the server: a rented one, or a computer in the building. [RESTAURANT-SERVER.md](RESTAURANT-SERVER.md) says which one fits, how to rent it, and what to watch at your web address. All of it holds
for an auction house too. A sale in a barn or on a field: a rented server and a phone's hotspot. When the hotspot goes away the clerk goes on, and everything is sent afterwards.

Then say to Claude Code:

> Set up my auction house by following docs/AUCTION-HOUSE.md in https://github.com/TiredofSleep/Custom-POS. The server is rented, its number is ___, the address is ___ and our time zone is ___. (Or: it is in the building, at ___.)

Never paste a key or a password into the chat.

## For Claude Code

A person who knows Linux can follow the same steps by hand. The program needs no AI to run.

As in [RESTAURANT-SERVER.md](RESTAURANT-SERVER.md), with `auction.sh` in the place of `restaurant.sh`. Every command there works the same way:

```
apt-get update && apt-get install -y git
git clone https://github.com/TiredofSleep/Custom-POS /opt/custompos && cd /opt/custompos
bash deploy/server/auction.sh look
bash deploy/server/auction.sh rented sale.example.com America/Chicago     # or:  onsite America/Chicago
```

The owner runs `bash deploy/server/auction.sh device "Front desk"` in their own terminal for each screen, and opens the link on it. The first one asks for the house's name, its owner's name and PIN, and the sales tax.

To look at it on this computer first, without a server: `CUSTOMPOS_ADMIN_KEY=<a long made-up key> CUSTOMPOS_KIND=auction node facts/server.js --db /tmp/try/facts.db --with-blob`, then, with the same two settings,
`CUSTOMPOS_PUBLIC_URL=http://127.0.0.1:8790 node tools/add-device.js "Front desk"`.

## Before the sale

1. **Office, New sale**: the day, the buyer's premium for the room and for online, the sales tax, and whether the premium is taxed too. "25 to 100, 20 to 1000, 15" means 25% up to $100, 20% up to $1,000 and 15% above. **Ask your
   accountant which goods are taxed and what a certificate must show**: that differs from state to state. Once somebody has paid, these stay as they are.
2. **Lots**: type them, or bring in a spreadsheet saved as CSV with the columns Lot, Title, Quantity and Consignor.
3. **Sellers**: what the house takes from each: a percentage, in steps when you like, a fee for each lot, for a lot that does not sell, and for one they buy back. Write down hauling and money paid ahead there too.
4. **Team**: everybody has a PIN. Staff check in, clerk, take money and hand out. A manager is needed for a change after the buyer paid, money back, an unpaid lot at the door, and the sellers' money.

## On the day

| | |
|---|---|
| **Check-in** | Type a name, press Enter. It keeps that somebody looked at an ID, never the ID's number |
| **Clerk** | Lot, price, number, Enter. "For each" multiplies by how many, "for all of it" does not, "choice" sells one piece and stays at the lot. *Passed* takes what is left of a lot out |
| **Cashier** | One bill for each number. Cash, cards, a paper check, a wire, or several of them |
| **Pick-up** | On a phone. Tick what goes. What is not paid takes a manager's PIN |

A lot that was written down wrong, or whose seller is wrong: press it in the clerk's list. Once a lot went, the list under Office changes nothing about its money. A lot there is a question about: *Hold it back*, and it is on nobody's bill until it is settled.

## After it

- **A bidding site.** Lots, *Results of a bidding site*: the winning bids as CSV, with the lot, the price and the bidder's number. Those numbers get a W in front, so they are never a number of the room. What the clerk wrote
  down already stays. The bidder's number has to be digits, and one number may not stand for two people, or nothing is brought in. This was tried with made-up files only: look at the count and the sum it shows before you press.
- **Sellers.** Money for a lot is the seller's once its buyer has paid the whole bill. The commission on every sold lot is taken from the first money. A check that came in today can still come back: many houses wait some days.
- **This sale** shows what it brought, the premium, the tax, what is paid and owed, and proves that the bills and the statements add up. If they do not, it says where.
- **Close the sale** when no more lots will be written down. Money and pick-up go on. Lots that were sold on a screen without a connection still come in when it is back.
- **The next sale.** Every screen stays in the sale it was in, and says with a button when another one is on.

## Cards

Your own card machine works from the first day: run the card there and press what it said. A connected reader, a card typed at the counter in the card company's own field, and a pay link are the restaurant's
([PAYMENTS-MODULE.md](PAYMENTS-MODULE.md)); none of them has run a real card for an auction yet. The page never sees a card number.

## What it does not do

It takes no bids online, has no live video, sends no bills by e-mail, does no title papers and files no taxes.
