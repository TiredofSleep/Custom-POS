# Printing: one computer for every printer

Any screen prints on its own printer through its browser. A restaurant with several printers wants the other way: **one computer, the print
hub, that every printer hangs on.** Any phone or tablet can then print at the bar, and the kitchen's tickets come out by themselves.

**Tried only with pretend printers so far.** Print a test on each of yours before a busy night.

## What you need

- A computer that stays on in the restaurant (Windows, Mac or Linux), with [Node 22](https://nodejs.org) or newer and this repository.
- Receipt printers that speak ESC/POS, as nearly all receipt printers do. A printer with a network cable is the best kind: it says when it is out of paper.
- Your hub, on that same computer or on a rented server. The print hub calls the hub, so nothing has to be opened in your router.

## Set it up

1. Give the computer its own key, as for a screen. The operator does it on the server:
   `curl -X POST <your hub>/v2/admin/enroll -H "x-custompos-admin: <the operator's key>" -H "content-type: application/json" -d '{"station":"Print hub"}'`
2. On the computer: `npm run print`. It asks for the hub's address, the name and the key, once.
3. On any screen: Office, Printers, **Add a printer**. Give its address in your network, or its name if it is plugged into that computer.
   Say what comes out of it: kitchen tickets (all, or some stations), bills and slips, a cash drawer.
4. Press **Test**.

The address of a network printer is on the page it prints when you hold its feed button while you switch it on. Give it a fixed address in your
router, or it may have another one tomorrow. A plugged-in printer goes by the name `lpstat -p` shows on Mac and Linux. On Windows share it (Printer
properties, Sharing) and use the share's name, without spaces. The Windows way has not been tried on a real computer yet.

## Start by itself

- **Windows:** Task Scheduler, Create Task, trigger "At log on", action `node`, argument `facts\print\hub.js`, start in this folder. Under Settings
  tick "If the task fails, restart every 1 minute", and untick "Stop the task if it runs longer than". Set the computer to log on by itself and never to sleep.
- **Linux:** a systemd service with `ExecStart=/usr/bin/node /path/to/custom-pos/facts/print/hub.js`, `Restart=always` and `User=` the person who set it up.

## What it does when something goes wrong

| What | What happens |
|---|---|
| No paper, cover open, printer off | Every screen says which printer and why. The tickets wait and come out when it is back. The other printers go on |
| The power goes, or the printer hangs up, while a ticket prints | It comes out again with PRINTED AGAIN on top, because nobody can know how much of it came out |
| The second time goes wrong too | It is not tried a third time. Every screen says which ticket may be missing, until somebody presses **It is there** or **Print it again** |
| A dish is taken off and nobody knows whether its ticket came out | The kitchen gets a STOP for it all the same |
| The print hub is off | Within a minute the screens say that tickets do not come out. Tickets up to two hours old come out when it is back. Older ones are named on the screens and not printed |
| You move a station to another printer | What waited comes out there. What the old one printed does not come out again |
| Another computer takes its place | Give it the same name and a new key. What was printed is remembered by the hub, so nothing comes out twice |
| A bill or slip asked for more than five minutes ago | It is not printed any more. Ask again |
| An allergy or a dish in letters the printer does not have | The ticket says LETTERS ARE MISSING: LOOK AT THE SCREEN |
| No internet, and the hub is a rented server | New orders do not reach the kitchen printer until it is back. If that is not good enough where you are, run the hub on a computer in the restaurant |

Only one print hub runs in one folder. If it says that the hub does not know its key any more, stop it, delete `key.json` in `.custompos-print` in your home folder and start it again: it asks for a new key.

Only addresses inside your own network are taken, so nobody can make this computer talk to the outside.

Code: `facts/print/hub.js` (the program), `send.js` (talking to a printer), `escpos.js` (its language), `facts/modules/print.js` (the facts), `facts/modules/paper.js`
(what is on each page), `packs/restaurant/printers.js` (the screens). Proofs: `facts/test/print.test.js`, `tests/restaurant-printers.js`.
