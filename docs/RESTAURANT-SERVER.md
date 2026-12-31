# The restaurant's server

Every screen of the restaurant talks to one small server. It can be a rented one or a computer in the building. Both are set up by the same script.
(An auction house and a store use the same script under other names: [AUCTION-HOUSE.md](AUCTION-HOUSE.md), [ONLINE-STORE.md](ONLINE-STORE.md).)

## Which one

| | Rented (our advice) | A computer in the building |
|---|---|---|
| Costs | a few dollars a month | the computer |
| The internet goes out | screens keep ringing and hold what they have, and send it when it is back. Until then one screen does not see another's checks, the kitchen screen and its printers get no new orders, and cards cannot be taken | screens, kitchen and printers go on together. Cards still need the internet |
| Guests order and pay on their own phones | yes | no: guests cannot reach it |
| First day on a new screen | open the link | open the link, and trust the computer's certificate once |
| Fire, theft, a broken disk | the machine is elsewhere and can be copied daily by whoever rents it out | only as good as the copy you keep in another place |
| Somebody has to look after | nothing in the building but the print hub | the computer, its power and its cable |

Many restaurants do best with a rented server and, for the kitchen printers, a small print hub in the building ([PRINTING.md](PRINTING.md)). Choose the computer in the building when
your internet often fails. A second way onto the internet, such as a phone's hotspot, helps the rented one.

## What you do yourself

**Rented.** The steps show DigitalOcean. Any Ubuntu server will do.
1. Make an account at digitalocean.com and turn on two-step login.
2. Create a Droplet: Ubuntu 24.04 (LTS), Basic, 1 GB of memory or more, in the region nearest you. Sign in with an **SSH key**, which Claude Code can make on your computer.
3. Turn on **automated backups**, daily if you can.
4. Where your web address is managed, **add** one `A` record, for example `pos`, that points to the server's number. Change or delete nothing else there: your email depends on it.

**In the building.** A small computer that stays on, with its own network cable, 2 GB of memory or more, and nothing else on it. Put Ubuntu Server 24.04 on it. In your router, reserve its
address, so that it never changes: every screen is tied to that address. Give guests a Wi-Fi of their own, apart from the one the restaurant's computers use; most routers call it a guest network. A small battery (UPS) for it and the router is worth its price.

Then say to Claude Code:

> Set up my restaurant's server by following docs/RESTAURANT-SERVER.md in https://github.com/TiredofSleep/Custom-POS. It is rented, its number is ___, the address is ___ and our time zone is ___. (Or: it is in the building, at ___.)

Never paste a key or a password into the chat.

## For Claude Code

A person who knows Linux can follow the same steps by hand. The program needs no AI to run.

On the machine, as root:

```
apt-get update && apt-get install -y git
git clone https://github.com/TiredofSleep/Custom-POS /opt/custompos && cd /opt/custompos
bash deploy/server/restaurant.sh look
bash deploy/server/restaurant.sh rented pos.example.com America/Chicago     # or:  onsite America/Chicago
```

The script installs what is needed, gives the server a user of its own, starts it with the machine, gets the certificate, switches the firewall on (only sign-in and web pages get
through), makes a copy each night, and checks all of it at the end. Running it again does no harm, also when it was cut off. Do not go on until no line says NOT. From another computer, check that
port 8790 does not answer.

| Command | What it does |
|---|---|
| `look` | says whether the machine will do. Changes nothing |
| `rented <address> <time zone>`, `onsite [address] <time zone>` | the set-up. The time zone, such as America/Chicago, goes on tickets and bills. Another address later: it stops and says what to do first |
| `device "Front counter"` | a link for one screen. Open it once, on that screen, and press Connect. It works like a door key, so the owner runs this in their own terminal, never through a chat. `device --off "Front counter"` turns a lost one off |
| `print-hub` | in the building only: this computer prints for every screen |
| `check` | is everything as it should be? |
| `copy` | a checked copy, now |
| `away <folder>` | each night's copy goes there too, such as a USB stick |
| `update` | the newest version. It is tried on a copy first, and the old one comes back by itself when the new one does not work |
| `back` | the version before the last update, tried on a copy first |
| `restore <folder of a copy>` | looks at every entry of a copy, tries it, and only then puts it in place. What was there is kept beside it. A screen that was added after that copy needs a new link; one that was switched off stays off |
| `forget <before-…>` | removes what a restore kept, once nobody needs it. `check` lists them |

Update when the restaurant is closed. Screens take the new version when they are opened again.

**The first screen** makes the owner: a name and a PIN. Do that right away, before any other link is handed out.

**A computer in the building** makes its own certificate, because an address like 192.168.1.50 cannot have a public one. Each screen learns to trust it once: open `http://<its address>` there and
follow the three steps. The set-up writes down the certificate's fingerprint; where a screen shows it, compare the two. The certificate is good for that one address and nothing else. Without it the sign-in does not work. When the computer is replaced, each screen has to do it again.

**Copies.** The nightly ones are in `/var/lib/custompos/copies` (14 are kept). One copy has to live somewhere else: the backups of whoever rents out the machine, or `away`. They hold guests'
names and phone numbers, so keep them safe. Try `restore` once before you need it.

**Old checks** live in a file of their own, `past.db`, beside `facts.db`. The hub moves them there once a week, at a quiet moment, and is away for some seconds while it does. The two belong together, and each copy has
both. When the hub says that `past.db` is not there, or is an older one: the last five weeks are all there and work goes on. Stop the server, put `past.db` from the newest copy beside `facts.db`, with the same owner, and start it again.
It says the same of a `past.db` that is damaged, or that it may read but not write (`past` in `/v2/health`), every day until it is put right. Today's checks and cards go on; only a change to an old check waits on
its screen, reports of that time say that they cannot be had, and a screen that was off for more than five weeks says that a check which looks open there may be paid.

What to know: the very first time takes longest, about 20 seconds for a year of a busy place, and the screens keep what they write until the hub is back. A place that is never quiet for half an hour is done at the
first ten quiet minutes once a week has gone by. A screen that was off for more than five weeks catches up before it shows anything. What such a screen still had to send counts in every report, but not in how much is
left on the shelf: the next count puts that right. **Going back to a version from before there was a `past.db`** shows no old checks until the newer version runs again; nothing of them is lost.

**A USB stick for the copies.** Ubuntu Server does not open a stick by itself, and a folder on a stick that is not open is a folder on the computer's own disk. For Claude Code: find it with `lsblk -f`, make sure with
the owner that it is the right one and that nothing on it is lost, `mkdir -p /media/copies`, add one line to `/etc/fstab` with its UUID (`UUID=… /media/copies auto nofail,x-systemd.device-timeout=5 0 2`), then
`systemctl daemon-reload && mount /media/copies`, and `restaurant.sh away /media/copies`. `check` says NOT when the other place is the same disk or the stick is out.

**The power goes** in the middle of an update or a restore: switch the computer on again. It starts with the old or with the new, never with half. Then run `check`.

**A new computer in the place of the old one:** set it up at the same address, then `restore` the newest copy from the stick. The screens keep their keys. Each has to trust the new computer's certificate once.

**A copy with something missing in its middle** is refused. When it is the only one there is, `restore <folder> --anyway` uses it.

**The computer needs another address:** see first that no screen still waits to send something, then run the set-up with the new address and `--move`. After it every screen is connected and trusts the
certificate anew.

**Card readers, cards online and texts** are switched on in `/etc/custompos.env`, which the owner fills in: [PAYMENTS-MODULE.md](PAYMENTS-MODULE.md) and "texts" in [SETUP.md](SETUP.md). Then
`systemctl restart custompos`.

**Kept up to date by itself:** Ubuntu and Caddy. Node, which the server runs on, is renewed by `update`: run that every month or two.

> **How far this has been tried.** Every command, with cut power, damaged copies and broken versions, is tried by `tests/restaurant-server.js` on a pretend machine, and both kinds were set up by hand on a pretend
> Ubuntu 24.04. Fetching Caddy from its makers and a certificate for a real web address could not be tried there. No real restaurant runs on it yet. Try it for some quiet days beside what you use now.
