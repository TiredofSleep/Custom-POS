# Setting up your shop

Three steps. Most shops with one counter need only the first.

| Step | You need it when | It costs |
|---|---|---|
| 1. Get your POS | always | nothing |
| 2. A small server | you have more than one computer, or want automatic texts | a few dollars a month |
| 3. Twilio | you want "your order is ready" texts to go out by themselves | a small registration fee, a small monthly fee, and about a cent a text |

You do not need to know how to code. You need [Claude Code](https://claude.com/claude-code), and you tell it what you want. The parts marked
**You** are yours alone: accounts, passwords, payment cards and keys. Do not paste a password or a key into the chat.

> **How far this has been tested.** The server, its locks and the texting are tested automatically on every change, with a stand-in for Twilio.
> The server steps have also been rehearsed on a clean Ubuntu 24.04 machine beside another site, and the try-out's checks below all pass on a real rented server. None of it has run in a real shop yet, or with a real Twilio account. Try it for a week beside what you use now.

---

## 1. Get your POS

Say this to Claude Code:

> Download https://github.com/TiredofSleep/Custom-POS and read docs/SETUP.md. Then open the builder and help me set up my shop.

Pick your trade, enter your prices and your team, and at the last question choose how you will run it.

- **Just one computer:** download the file, open it in Chrome, and you are done. Export a backup often and keep it somewhere else.
- **Several computers:** first choose the web address your POS will have, for example `pos.yourshop.com`, and type it in with `https://` in front.
  Download the file and go on to step 2.

## 2. Set up the server

*A restaurant has its own steps and its own script: [RESTAURANT-SERVER.md](RESTAURANT-SERVER.md).*

One small rented computer holds the shop's orders so every counter sees the same thing. These steps use DigitalOcean. Any Ubuntu server works.

**You**
1. Make an account at [digitalocean.com](https://www.digitalocean.com/) and turn on two-step login.
2. Create a Droplet: Ubuntu 24.04 (LTS), the Basic plan with 1 GB of memory, in the region nearest you. Choose **SSH key** to sign in, and let
   Claude Code make the key on your computer.
3. Turn on **automated backups**, daily if you can. They add 20% (weekly) or 30% (daily) to the price
   ([their prices](https://docs.digitalocean.com/products/backups/details/pricing/)).
4. Where your web address is managed, **add** one `A` record for `pos` that points to the server's number. Do not change or delete any other
   record: your email depends on them.

Then say:

> Set up my server by following "For Claude Code: the server" in docs/SETUP.md. The server's number is ___ and the address is ___.

When it is done you get one link for each device. Open each link once on its own device and press **Connect**. A link works like a door key, so do
not post it. On the first device, open the time clock and set up your team's PINs.
If one computer already has orders on it, connect that one first, so new ticket numbers start after its last one.

**Ticket numbers.** Each device gets its own set of 200 numbers, so no two devices print the same one, even offline. The front counter may be at 14 while
the back room is at 203. A device that has never reached the server gives a code like X7KQ2M instead.

**If a tablet is lost,** say: "Turn off the device called ___." It stops seeing the shop at once.

## 3. Turn on automatic texts

Leave this out if you are happy to send the ready message from your own phone.

**You**
1. Make an account at [twilio.com](https://www.twilio.com/), turn on two-step login, and add a payment card. A trial account can text only numbers
   you have confirmed.
2. Buy a local phone number that can send texts.
3. Register your business for texting. US phone companies require it (Twilio calls it
   [A2P 10DLC](https://www.twilio.com/docs/messaging/compliance/a2p-10dlc)) and unregistered texts get blocked. Have your legal business name, address
   and tax number (EIN) ready. Describe what you send: "Tells a customer their order is ready for pickup." It must match what you
   really send: if you ever text links, say so. Twilio shows the fees before you pay, and approval can take days or longer.
4. Ask before you text. The counter screen shows the words to say, and keeps each customer's answer with the date. Nobody gets a ready text without
   a yes, so customers you bring in from an old system have to be asked once. Tell Twilio this is how customers agree.
5. Type the account's three values into the settings file on the server yourself. Claude Code can open the file for you. It does not need to see them.

Then say:

> Twilio has approved my shop. Turn on texts by following "For Claude Code: texts" in docs/SETUP.md.

**What it does.** Two minutes after an order is marked ready, the customer gets one text. The two minutes let you undo a slip. Nobody is texted between
9 at night and 8 in the morning. Anyone who replies STOP is not texted again unless they reply START. If a text does not arrive, the office
screen says so and asks you to call. It also lists ready orders whose customer was never told, and why. Orders that come ready together share one text. When
someone writes "please stop texting me" in their own words, Twilio does nothing, so the office screen points it out with a button to stop. It does not
send marketing.

---

## For Claude Code: the server

Files to use are in [`deploy/server/`](../deploy/server). Replace `pos.example.com` with the shop's address everywhere.

1. Check that the address points to the server before going on. Caddy cannot get a certificate until it does. **Add DNS records only. Never edit or delete one.**
2. Update Ubuntu, turn on `unattended-upgrades`, and allow only OpenSSH, 80 and 443 in `ufw`. Allow OpenSSH before enabling it.
3. Install Node 22.13 or newer so that `/usr/bin/node` exists, and Caddy, each from its own official package source.
4. Make a system user `custompos` with no login. Put this repository in `/opt/custompos`, owned by root, with no filled-in secrets in it.
5. Copy `custompos.env.example` to `/etc/custompos.env`, owned by root, mode 600. Fill in the operator key (`openssl rand -hex 32`, written straight
   into the file and never printed) and the address. Leave texts off.
6. Copy the shop's downloaded file to `/etc/custompos-shop.html`, readable by `custompos`. The server refuses a file that holds PINs or was not
   made for several computers, and it takes out any customer list.
7. Install `custompos.service` and the `Caddyfile`, start both, and enable the service.
8. Check from **your own computer**, not the server: `https://<address>/v2/health` answers ok, `https://<address>/api/db` answers 401, and port
   8790 does not answer at all. Do not go on until all three are true.
9. Add each device, with the settings loaded for that one command:
   `sudo bash -c 'set -a; . /etc/custompos.env; node /opt/custompos/tools/add-device.js "Front counter"'`.
   Give the owner each link privately. To turn one off, put `--off` before the name.
10. Backups. Install `custompos-copy.service` and `custompos-copy.timer`, enable the timer, and run the service once. It makes a checked copy each
    night in `/var/lib/custompos/copies`. Then have the owner's own computer fetch the newest copy each day, so one exists away from the server.
    Fetch one now and open it. Tell the owner plainly if any part of this is not working. A copy that holds many fewer orders or customers than the
    last one is refused and pushes nothing out; when that is right, run `copy-shop.js --anyway`. The Office says when the last good copy is over a
    day and a half old.
11. Restart the machine once, and check that the shop comes back by itself.

**To restore a copy:** stop the service, move the current data folder aside (do not delete it), put the copy's files in `/var/lib/custompos` owned by
`custompos`, and start the service. The server sees that it runs on a copy and says so in the Office, and the registers send back what they still have
from after it was made.

If the server says the orders are missing, it found a shop's other files without its orders and did not start on purpose. Put the newest copy back.
The registers send back what was rung after it. Leave them on for a few minutes, then look at "Needs attention" in the Office.

**To change the POS or update:**

1. Make a copy. Keep the old shop file and the old repository folder beside the new ones.
2. Check the new shop file: `node tools/check-shop.js <file>`. It says when the program cannot run or a setting cannot be right, such as 825% tax.
   The server refuses such a file too, and then does not start.
3. Try them on last night's copy, from the new folder: `node tools/try-version.js --app <new shop file>`. It starts the new version on a throwaway
   copy, checks that every order, payment and customer comes through, and clears it away. If it says "Do not update yet", stop there.
4. Put the new ones in place, restart the service, and repeat the checks in point 8. `/v2/health` names the version it hands out.
5. If anything is wrong, put the old file and folder back and restart.

On a single computer there is no server to try it on. The new file keeps a copy of everything as it was, says so, and offers a practice window that
works on a copy and sends nothing.

Registers load the new version by themselves when nobody has touched them for two minutes. In the middle of an order they only say that one is ready.
One that still runs the old version after 45 minutes is named in the Office.

## For Claude Code: trying it beside another site

To try all this with made-up orders on a server that already runs something else, use [`deploy/server/try.sh`](../deploy/server/try.sh). It has its own user,
folder, port and memory limit (it wants 250 MB free), cannot see other programs' folders, and leaves the firewall, DNS and installed programs alone. It adds one marked block to the Caddyfile after Caddy has checked it,
watches the other site, and puts the old file back if that site stops answering. `remove` takes everything away. The steps are at the top of the file. Do not
follow "the server" above on a shared machine: those steps assume the machine is the shop's own.

## For Claude Code: texts

1. The owner fills in the Twilio lines of `/etc/custompos.env`. Check that they are filled in without printing them. Set `CUSTOMPOS_TZ` to the shop's
   time zone.
2. Registration puts the Twilio number in a Messaging Service. **Leave it there:** taking it out makes every text fail (error 30034). The service's own
   setting for incoming messages overrides the number's, so set both to `https://<address>/v2/twilio/reply`, method POST, and set the backup address
   to something the shop owns or leave it empty. Check that neither still points at an old system. Delivery reports need no setup.
   If the shop texted from another system before, get its list of people who said STOP and load it before the first text:
   `node tools/stop-list.js <file>`, with the settings loaded as for `add-device.js`.
3. In the builder, "text customers when ready" and "send it by itself" must both be on. If they were not, change the shop's file and replace it.
4. Set `CUSTOMPOS_TEXTS=on` and restart the service. Its log says `texts: on`, or says what is missing.
5. Try it with the owner's own phone. Mark a test order ready, wait two minutes, and check that one text arrives and the order says it was delivered.
   Reply STOP, and check that a second test order is refused. Reply START, and check that a third arrives. Reply YES and then with a
   question, and check that both show in the office. Then try a landline, an order marked ready after 9 at night, and one marked ready with the tablet's
   internet off. Do not call it done until all of these have happened.
6. To stop all texts at any time, set `CUSTOMPOS_TEXTS=off` and restart the service.
