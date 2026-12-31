# The online store

A counter and a website that share one stock count. Customers order online, and pick up in the store or have it sent. Try it first, with made-up goods: <https://custompos.org/store-demo.html>. No store has sold with it yet, so run it
beside your present way for some days and compare the totals.

## What you do yourself

The website has to be reachable from people's homes, so rent a small server and have a web address, like `shop.` in front of the one you own. [RESTAURANT-SERVER.md](RESTAURANT-SERVER.md) says how to rent it and what to watch at
your web address: add one record, and change nothing about your e-mail. A computer in the building is enough for the counter alone.

Then say to Claude Code:

> Set up my store by following docs/ONLINE-STORE.md in https://github.com/TiredofSleep/Custom-POS. The server is rented, its number is ___, the address is ___ and our time zone is ___.

Never paste a key or a password into the chat.

## For Claude Code

A person who knows Linux can follow the same steps by hand. The program needs no AI to run.

As in [RESTAURANT-SERVER.md](RESTAURANT-SERVER.md), with `store.sh` in the place of `restaurant.sh`. Every command there works the same way:

```
apt-get update && apt-get install -y git
git clone https://github.com/TiredofSleep/Custom-POS /opt/custompos && cd /opt/custompos
bash deploy/server/store.sh look
bash deploy/server/store.sh rented shop.example.com America/Chicago     # or:  onsite America/Chicago
```

The owner runs `bash deploy/server/store.sh device "Counter"` in their own terminal for each screen, and opens the link on it. The first one asks for the store's name, its owner's name and PIN, and the sales tax.

To look at it on this computer first, without a server: `CUSTOMPOS_ADMIN_KEY=<a long made-up key> CUSTOMPOS_KIND=store node facts/server.js --db /tmp/try/facts.db --with-blob`, then, with the same two settings,
`CUSTOMPOS_PUBLIC_URL=http://127.0.0.1:8790 node tools/add-device.js "Counter"`. The public pages are at `/shop`. `--with-blob` is what keeps pictures.

## Your goods

- **Bring in a list** under Goods: a spreadsheet saved as CSV with Name, Price, and if you have them Quantity, Barcode, Category, Size, Color, Description, Image URL. The product lists of Shopify, Square and WooCommerce are read as
  they are. You see what was found, which column the counts are from, and which lines were not understood, before anything is saved. It was tried with files made in those formats, not with a real store's own: look at the counts
  and a few prices. Some lists have no counts in them (Shopify keeps them in a second file); it says so, and then you count the shelf.
- **Pictures from a list are links** to where your old store keeps them. Press *Keep the pictures here* before you switch that store off. Some old stores refuse this; then save those pictures and add them by hand.
- **Add goods** one at a time. Sizes and colors are one thing with several rows: each has its own price, count, barcode and pictures.
- **On the shelf** left empty means nobody counts it: it can always be ordered. Words, prices and what is on the website need a manager's PIN; anybody may count.

## The website

*Office, Website*: switch it on, say how people pay and how many days an order may wait for you, with the days you are closed. Link to `/shop` from the website you have, or print the code for the window.

Your address, phone and hours at the foot of the page are the words printed on top of your receipts (*Office, Printers*).

| How people pay | |
|---|---|
| In the store | Works from the first day. An order is a promise, not money |
| By card, or in the store | Needs a card account that takes cards online: [PAYMENTS-MODULE.md](PAYMENTS-MODULE.md). The card is held when they order, charged when you press *It is ready*, and let go of when you say no |
| Always by card | The same, and nobody can order without |

Paying online is built and tested in practice, and has not charged a real card for a store yet.

## Shipping

*Office, Shipping*. It is off until you switch it on, and it needs a card account that takes cards online: what is sent is always paid first.

- **What it costs:** one price an order, free from an amount if you like. For a heavy thing, say under *Goods* what it costs more to send, each; that is paid also when shipping is free. What breaks or is too large: take the tick
  off *It can be sent*, and it is only picked up.
- **Where to:** the states you pick, with the sales tax you collect there. **This program knows no tax rates.** You collect it in your own state, and in others once you sell enough there. Most states go by where the parcel is going, some by where it
  comes from if both are in the state; then your own store's rate is the one for all of it. Some tax shipping too, and in some a town has a rate of its own, which you enter by ZIP code. Ask your accountant for the list, and where you have to register.
- **What it owed:** *Office, Sales tax* adds up each month by place, less what came back. It files nothing.
- **In your card account**, have the check of the address and of the code on the card's back switched on. Nobody stands in front of you with a parcel, and a payment that its owner disputes is your loss.

An order to send shows its town in **Online orders**. *Print the slip* prints the address large, and what is in the parcel without prices. Press **It is packed**: now the card is charged. Buy the postage where you do now (*Copy the
address* saves typing), then **It is sent** with the tracking number: the customer finds it on the order's page, with a link for USPS, UPS, FedEx and DHL. *Change the number* puts a wrong one right. If the list says that
**the card was not charged**, send nothing: try the card again, or call them. If you took it in your card account yourself, *I looked it up* says so. Somebody who comes to fetch it after all owes your own store's tax; the screen says so and what to do.

The address is seen by your staff's screens alone. The customer's own page shows the town, so somebody who gets hold of the link does not learn where they live.

## E-mails

A customer who gives an e-mail address gets one when you have the order, and when it is ready or on its way, with the number to follow it. Also when you cannot fill it. You can get a note about every new order. Without this they still see
all of it on the order's page.

Your server sends them through **an account of your own at a mail company**; this program has none and takes no part of it. What you do:

1. **Open an account.** Many rented servers may not use the usual ports for mail (25, 465 and 587); [DigitalOcean](https://docs.digitalocean.com/support/why-is-smtp-blocked/) blocks them. So pick a company that also offers 2525 or 2465, for example
   [SMTP2GO](https://support.smtp2go.com/hc/en-gb/articles/223087627-SMTP-Settings), [Postmark](https://postmarkapp.com/developer/user-guide/send-email-with-smtp) or [Resend](https://resend.com/docs/send-with-smtp). Look at their prices yourself; we are paid by none of them.
2. **Let them send for a name in front of your address**, like `mail.example.com`, not for `example.com` itself. The company shows you some records to **add** where your web address is managed. Change and delete nothing there: the e-mail you have now
   depends on the records that are there.
3. **In your own terminal on the server:** `bash deploy/server/store.sh mail`. It asks for what the company shows you, tries it, and saves it only when it works. The password goes nowhere else. `mail off` ends it.
4. ***Office, Website, E-mails*:** your own address, where answers go. Then *Send one to us*, and look in the spam folder too.

Each letter goes out once. When the mail company does not answer, it is tried again for a day; the order's box says what became of it, and when to call. If the line broke at the wrong moment, nobody knows whether it went out, and it is not sent twice. A letter holds
nothing that a customer typed, so nobody can use your shop to send words of their own, and one address gets at most five "we have it" letters a day. 300 letters go out in a day at most (`CUSTOMPOS_MAILS_PER_DAY`), and orders without a card get half of them (all of yours, when everybody pays in the store: then set the number higher), so strangers cannot use up what your real customers need. After a backup was put back, nobody knows which letters went out since; none is sent twice, and the order's box says so. They are about an order and hold no advertising; keep it that way,
because [advertising by e-mail has rules of its own](https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business).

It was tested against a pretend mail company that speaks the same language, encryption included. No letter has gone out through a real one yet.

## Every day

1. An order rings on every screen that is not told to be quiet. **Online orders** shows what to take off the shelf.
2. Put it aside with the name on it and press **It is ready**. The customer sees it on their page. Whoever gave an e-mail address, or asked for a text, gets that when you have set it up; call the others.
3. They come: take the money if it is not paid, and it is handed over. **Not coming** puts it back on the shelf.

**One count.** What is ordered online is off the shelf from that moment. When somebody brings the last one to the counter while it waits for an order, the register says for whom and asks. The counter goes on without internet, so a sale
there and an order can still meet; the order then says that there may not be enough, and you decide.

**Orders nobody means.** An order that is not paid keeps things off the shelf, so there is an end to it: sixty things in one order, three orders a day waiting for one phone number, five from one address, and forty an hour from everybody together. Who pays by card is never turned away for it.
*Online orders*, *Say no to several* answers a pile of them at once.

**Something comes back.** *Sales*, find it by the number on the receipt or by scanning the thing, *Something comes back*. Say whether it can be sold again. A manager's PIN, and the money goes back the way it came, with its tax. For another
size: bring the one back, sell the other one. A day that is over keeps its sums: what came back counts on the day it came back.

**Deliveries and counts.** *A delivery came* adds; *Count the shelf* says what is there and shows what is missing.

## What it does not do

It buys no postage and does not work out shipping by weight, and it sends nothing abroad. Its e-mails are about orders: no newsletters, and no receipts from the counter. It has no gift cards, no store credit and no customer accounts. It knows no tax rates but those you type in, and files no taxes.
