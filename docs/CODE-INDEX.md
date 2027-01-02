# Every function, by keyword and by file

**Generated** by `node tools/code-index.js --write` from the labels in the code. Do not edit it: edit the label. 2528 functions.

From a terminal, with today's line numbers: `node tools/code-index.js --find money refund`. For where things live, see [CODEMAP.md](../CODEMAP.md).

## By keyword

### Money, and everything that can move it

- **`@money`** — `check-invariants.js`: checkMoney · `facts/cards/cardpointe.js`: cents, dollars, read, charge, online · `facts/cards/desk.js`: paid, owes, take, short, begin, changed, ended, why · `facts/modules/asks.js`: isCents · `facts/modules/cards.js`: askRule · `facts/modules/checks.js`: vItem, vDeal, vParty, vPay, hasPay, leaves, came, step, lineCents, taxOn, levied, food, nets, returned, partyOf, byRule, partyPpm, partyGoes, partyStamp, partyIn, sums, allot, bySeat, tipOn · `facts/modules/gifts.js`: step, view, one, fold, copy, known, usd, toy, unpaid, left, payNo · `facts/modules/menu.js`: levies, priceAt · `facts/modules/menutext.js`: cents, dollars, twoPrices, sized, dishFrom · `facts/modules/paper.js`: money, gratuity, bill · `facts/modules/sale.js`: step, hasPaid, sellerPaid, vPay · `facts/modules/schedule.js`: cost · `facts/modules/ship.js`: price, byPlace · `facts/modules/stock.js`: vGot, story, dish · `facts/modules/till.js`: fold, inside, cash, sums, loose, known · `facts/modules/tips.js`: vLines, vDay, fold, share, has · `facts/news.js`: usd · `facts/online.js`: parcel · `facts/past.js`: aboutOf, move, meet, waits · `facts/pay.js`: find, pay, judged, state · `facts/print/escpos.js`: kick · `hub-guard.js`: cents, makeGuard, keepLines, worth, gives, counts, soldOnce · `hub.js`: linesOf, lineKeys, joinLines, movesOf, counted, startOf, heldOf, joinCustomer, paidFirst, turnOf, joinRecord, settledNow, nightly · `migrate.html`: money · `packs/auction/auction-sheet.html`: dollarsToCents, pctToBp, termsFor, compute, line, money, render · `packs/auction/board.html`: readSales, currentEstimate, money · `packs/auction/catalog.html`: toCents, centsToDollars · `packs/auction/crm.html`: money, toCents · `packs/auction/discover.html`: money · `packs/auction/feemath.js`: FeeMathError, refuse, show, wholeIn, centsIn, optCents, optBool, reqBool, oneOf, onlyKeys, listOf, textIn, lotText, div, roundNum, roundBp, roundMilliPct, sumCents, fmt, fmtExact, pct, bracketsText, minCapText, chargeText, checkBrackets, bracketCharge, optCap, settle, checkBuyback, optTitledFee, checkSched, checkLines, feesOf, lineCommission, commissionOf, commission, checkPrem, premiumOf, premium, taxOf, tax, checkTerms, premFor, checkPayments, checkFees, checkAdjustments, invoice, checkDeductions, extraHoldback, statement · `packs/auction/hibid.js`: parseMoney, fmtMoney · `packs/auction/house/books.js`: premium, terms, line, counter, whole, paid, bill, numbers, bills, schedule, statement, sums · `packs/auction/house/cashier.js`: now, payLine, owing, take, stillOwed · `packs/auction/house/clerk.js`: fall · `packs/auction/house/lots.js`: c · `packs/auction/house/office.js`: form · `packs/auction/house/sellers.js`: find, one · `packs/auction/pipeline.html`: money · `packs/auction/reconcile.html`: money, dollarsToCents · `packs/auction/site.html`: money · `packs/auction/sitegen.js`: money · `packs/restaurant/bill.js`: unsure · `packs/restaurant/cardform.js`: money, cents · `packs/restaurant/day.js`: money, mine, drawers · `packs/restaurant/gifts.js`: paid · `packs/restaurant/order.js`: cost, sums · `packs/restaurant/past.js`: behind · `packs/restaurant/pay.js`: bills, how, left, stillDue, take, after, gone · `packs/restaurant/register.js`: foot, taxes, more · `packs/restaurant/shelf.js`: costs · `packs/restaurant/slips.js`: list · `packs/restaurant/tips.js`: day, same, still, both, total, line · `packs/restaurant/typed.js`: KEEP, lost, known, line, go · `packs/shared/import.js`: parseMoney · `packs/shared/reconcile.js`: optCents · `packs/shared/submit.js`: money · `packs/shared/volume.js`: fmt, estimate · `packs/store/address.js`: money, price, tax · `packs/store/back.js`: sale, worth, ways, give · `packs/store/import.js`: plainly, price · `packs/store/orders.js`: unpaid · `packs/store/shop.js`: cost, sums, drawSums, drawPay · `payments/pay-server.js`: dollars, centsOf, partial, simYes, once, held, mayRefund, voidOnce, refundLost · `src/builder/07-money-settings.js`: pay, hasTender, toggleTender, toggleTip, toggleRoundUp, setDeposit, toggleDiscounts, toggleSplit, couponList, addCoupon, removeCoupon · `src/pos/06-joining-copies.js`: linesOf, lineKeys, joinLines, movesOf, counted, startOf, heldOf, joinCustomer, paidFirst, turnOf, joinRecord · `src/pos/07-numbers-and-first-run.js`: newLineId · `src/pos/09-money.js`: lineSubtotal, recordDiscount, stampTax, taxIncluded, orderTaxRate, lineTaxRate, recordTax, recordTotal, recordPaid, recordBalance, cents, lineMoney, returnedValue, tendersLeft · `src/pos/10-refunds.js`: backGroups, backWords, giveBack, lineBack, refundRecord, returnLines · `src/pos/11-customer-lines.js`: cardTenders, earnRate, squareUp, addTender, custLine, custStart, saleParts, moneyIn, settleOrder, handedOver, noteSale, soldNow, keepSale, soldBefore, saleRule, saleRulesWith, saleEvents, moneyOff, askBack · `src/pos/12-putting-right.js`: overButtons, moneyOffCard, settleOver, undoable, undoPayment, voidOrder · `src/pos/13-card-charges.js`: chargeCardOnce, cardCame, cardStart, cardAnswer, cardBox · `src/pos/15-order-steps.js`: money · `src/pos/17-backup-and-files.js`: readAmount, salesCSV · `src/pos/18-drawing-the-page.js`: splitTips, tipsForDay, tipShareFor · `src/pos/20-day-money.js`: dayExpenses, dayExpenseTotal, addExpense, voidExpense, dayMoney, daySales, accountPaid, shareOut, payAccount, voidAccountPay, drawerCounts, saveDrawerCount, saveDrawerLine, drawerLine, overShort, dayLaborCost · `src/pos/21-office-1.js`: renderReport · `src/pos/27-team-and-safety.js`: earnedToday · `src/pos/34-floor.js`: tableOpenTotal, renderFloor · `src/pos/38-who-is-it-for.js`: onPaid · `src/pos/40-sending-an-order.js`: sendDraft · `src/pos/41-detail-and-print.js`: receiptPanel · `src/pos/42-checkout-1.js`: tillSeen, tillTapped, tillPress, renderCheckout · `tools/try-version.js`: paid
- **`@card`** — `facts/cards/cardpointe.js`: call, cents, dollars, face, cardpointe, session, read, look, taken, charge, online, back, cardsFrom · `facts/cards/desk.js`: orderOf, lastClose, cardDesk, read, toy, since, say, paid, back, held, owes, left, took, take, short, ordered, drop, begin, typed, changed, lateOne, word, giveLess, letGo, final, ended, end, patience, thaw, run, hush, why, late, tick · `facts/cards/practice.js`: practice, bank · `facts/modules/cards.js`: vAsk, vBack, vNow, vTook, vReaders, isLink, vWeb, step, open, onHold, fold, book, askRule, charging, goingBack, taking, backRule, owing · `facts/modules/checks.js`: vTake, onCard · `facts/modules/gifts.js`: clean, luhn, bank, make, shown, idOf, idNow, readList · `facts/modules/paper.js`: giftWords, slip, gift · `facts/modules/sale.js`: checkId · `facts/online.js`: taking, owed · `facts/past.js`: keysOf, ended, waits · `facts/pay.js`: payDoor, offer, card, young, begin, find, pay, judged, said, state · `facts/server.js`: freshCopy · `hub.js`: joinAsks · `packs/auction/house/books.js`: counter · `packs/auction/house/cashier.js`: take · `packs/restaurant/bill.js`: unsure, words, pay · `packs/restaurant/cardform.js`: heard, cents, listen, close · `packs/restaurant/giftlist.js`: view, said, much, word · `packs/restaurant/gifts.js`: view, waits, begun, dead, field, find, why, toy, hands, put, look · `packs/restaurant/link.js`: address, show · `packs/restaurant/order.js`: payCard · `packs/restaurant/pay.js`: how · `packs/restaurant/practice-card.html`: at · `packs/restaurant/practice/shell.js`: phone · `packs/restaurant/reader.js`: cards, play, say, words, onlyHeld, open · `packs/restaurant/slips.js`: hour, list, boss, stuck, one · `packs/restaurant/typed.js`: ask, secret, KEEP, other, lost, known, shown, line, over, dead, end, go, plain · `packs/store/orders.js`: charging, unpaid, whyNot · `packs/store/shop.js`: drawPay, payCard · `payments/pay-server.js`: gwHost, authHeader, dollars, centsOf, normalize, partial, notCharged, pause, newOrderId, httpsJson, readAnswer, simYes, openBook, note, once, held, mayRefund, voidOnce, refundLost, badMoney, cors, send, authed, readBody · `src/pos/06-joining-copies.js`: joinAsks · `src/pos/09-money.js`: refundCard, sendBackCard · `src/pos/10-refunds.js`: giveBack · `src/pos/11-customer-lines.js`: payAdapter, cardTenders · `src/pos/12-putting-right.js`: settleOver, undoPayment · `src/pos/13-card-charges.js`: machineYes, chargeCardOnce, cardCame, cardOpen, cardNote, cardStart, cardSend, cardAnswer, cardBox, cardLabel · `src/pos/20-day-money.js`: payAccount, voidAccountPay · `src/pos/42-checkout-1.js`: tillPress, renderCheckout · `tools/validate-cardconnect.js`: gwHost, authHeader, httpJson, tokenize, auth, voidTx, refund, termConnect, termAuth, record, run, report
- **`@ar`** — `hub-guard.js`: holds, customer · `hub.js`: movesOf, joinCustomer · `packs/auction/feemath.js`: checkAdjustments, invoice · `src/pos/04-saving.js`: oldOrders · `src/pos/06-joining-copies.js`: movesOf, joinCustomer · `src/pos/10-refunds.js`: unsettle, refundRecord, returnLines · `src/pos/11-customer-lines.js`: holderOf, squareUp, custLine, moneyIn · `src/pos/20-day-money.js`: dayMoney, daySales, accountPaid, shareOut, accountPayKinds, payAccount, voidAccountPay
- **`@drawer`** — `facts/print/escpos.js`: kick
- **`@credit`** — `hub-guard.js`: gives, holds, customer · `hub.js`: movesOf, joinCustomer · `src/pos/06-joining-copies.js`: movesOf, joinCustomer · `src/pos/10-refunds.js`: unsettle · `src/pos/11-customer-lines.js`: holderOf, squareUp, custLine · `src/pos/12-putting-right.js`: overButtons, settleOver · `src/pos/19-managers-yes.js`: acctStop · `src/pos/38-who-is-it-for.js`: onPaid
- **`@refund`** — `facts/cards/cardpointe.js`: back · `facts/cards/desk.js`: back, left, drop, lateOne, giveLess, letGo, thaw · `facts/modules/cards.js`: vBack, goingBack, backRule · `facts/modules/checks.js`: vRefund, vReturn, leaves, onCard, back, returned, moves · `facts/modules/gifts.js`: backNo · `hub-guard.js`: order · `hub.js`: joinRecord · `packs/auction/feemath.js`: checkPayments · `packs/auction/house/books.js`: paid · `packs/restaurant/pay.js`: gone · `packs/restaurant/reader.js`: onlyHeld · `packs/store/back.js`: sale, worth, ways, give · `payments/pay-server.js`: held, mayRefund, voidOnce · `src/pos/06-joining-copies.js`: joinRecord · `src/pos/09-money.js`: lineMoney, returnedMoney, returnedValue, tendersLeft, refundCard, sendBackCard · `src/pos/10-refunds.js`: backGroups, backWords, giveBack, lineBack, unsettle, refundBlocked, refundRecord, returnLines · `src/pos/11-customer-lines.js`: holderOf, soldNow, moneyOff, askBack · `src/pos/12-putting-right.js`: overButtons, moneyOffCard, settleOver, undoable, undoPayment, voidOrder, fixBox · `tools/validate-cardconnect.js`: refund
- **`@price`** — `facts/modules/sale.js`: steps · `hub-guard.js`: order · `packs/auction/feemath.js`: roundNum, roundBp, bracketsText, minCapText, chargeText, checkBrackets, bracketCharge, optCap, settle, checkBuyback, optTitledFee, checkSched, feesOf, lineCommission, commissionOf, commission, checkPrem, premiumOf, premium, premFor · `packs/auction/house/books.js`: premium · `packs/auction/reconcile.html`: variancePct · `src/builder/09-items-and-guide.js`: itemEditor · `src/pos/09-money.js`: recordDiscount · `src/pos/19-managers-yes.js`: tooMuchOff, freeRide, bigOk · `src/pos/40-sending-an-order.js`: addLine, priceItem, baseOf, usualPrice, askLow
- **`@tax`** — `facts/modules/asks.js`: levies, isPpm · `facts/modules/checks.js`: vOpen, taxOn, levied, returned, sums · `facts/modules/menu.js`: levies · `facts/modules/settings.js`: changeNow · `facts/modules/ship.js`: vShip, place, byPlace · `facts/online.js`: parcel · `hub-guard.js`: worth · `packs/auction/auction-sheet.html`: pctToMilli, termsFor · `packs/auction/feemath.js`: isoDate, roundMilliPct, pctMilli, checkTaxTerms, certStatus, taxOf, tax · `packs/auction/house/books.js`: terms, goodsOf, cert · `packs/auction/house/office.js`: form · `packs/restaurant/day.js`: levies · `packs/restaurant/office.js`: shop · `packs/restaurant/order.js`: sums · `packs/restaurant/register.js`: begin, taxes · `packs/restaurant/taxes.js`: rate · `packs/store/address.js`: place, tax · `packs/store/office.js`: shop · `packs/store/ship.js`: ppm, row · `packs/store/shop.js`: sums, drawSums · `src/builder/07-money-settings.js`: taxPct, setTax, taxClassNames, taxClassesEditor, addTaxZone, removeTaxZone, taxZonesEditor, toggleSaleRule, saleRuleRow, toggleTaxIncluded · `src/pos/03-opening.js`: checkFlow · `src/pos/07-numbers-and-first-run.js`: keepRates · `src/pos/09-money.js`: stampTax, taxIncluded, orderTaxRate, lineTaxRate, recordTax, lineMoney · `src/pos/11-customer-lines.js`: saleParts, noteSale, saleEvents · `src/pos/17-backup-and-files.js`: salesCSV · `src/pos/20-day-money.js`: daySales, shareOut · `tools/check-shop.js`: checkFlow
- **`@payroll`** — `facts/aggregates/timeclock.js`: shiftStore, storeRules · `facts/modules/checks.js`: came, partyIn · `facts/modules/schedule.js`: cost · `facts/modules/timeclock.js`: wageRule, punches, notOwn, vSigned, changeRule, vFix, vRate, rateRule, rates, rateAt, fixRule, timeRule · `facts/modules/tips.js`: share, has, dayRule · `packs/restaurant/hours.js`: fixes, week, box · `packs/restaurant/tips.js`: day · `src/builder/07-money-settings.js`: toggleTipPool · `src/pos/18-drawing-the-page.js`: tipPoolOn, dayMs, dayWork, splitTips, tipsForDay, tipShareFor · `src/pos/20-day-money.js`: dayLaborCost · `src/pos/26-hours.js`: missedOut, toCheck, hoursOpen, leave, hubPunches, putHours, hoursBox, signCard, signHours, hoursCard · `src/pos/27-team-and-safety.js`: breakMs, workedMs, hoursToday, staffWage, earnedToday · `src/pos/30-pins.js`: clockKit · `src/pos/35-schedule.js`: weeklyHours

### An order, from the counter to the customer

- **`@order`** — `facts/cards/desk.js`: ordered · `facts/core/staff.js`: setsTicketCustomer · `facts/hub/hub.js`: bandOf · `facts/modules/asks.js`: asked, need, how · `facts/modules/cards.js`: owing · `facts/modules/checks.js`: parts, vOpen, vSet, vItem, vAge, vLine, vLines, vWhy, vDeal, vParty, vHold, vMove, on, where, note, book, bookOf, blank, step, view, fold, lineCents, food, nets, partyOf, byRule, partyPpm, partyGoes, partyStamp, sums, bySeat, tipOn, kitchen, left, lefts · `facts/modules/floor.js`: taken · `facts/modules/gifts.js`: checkOf, handed · `facts/modules/online.js`: vOrder, vAnswer, step, fold, shut, waiting, stranded, aside, known · `facts/modules/paper.js`: title, label, ticket, due · `facts/modules/print.js`: waits · `facts/modules/ship.js`: price, vSent · `facts/modules/stock.js`: used · `facts/news.js`: due, letter, lasts, newsDesk, ripe, look, words, fresh · `facts/online.js`: guestDoor, kept, parcel, dish, markOf, coming, unpaid, order, state, taking, owed, news · `facts/past.js`: keysOf, ended, meet, waits · `facts/print/hub.js`: make · `hub-guard.js`: hasItems, isOrder, worth, gives, samePerson, order, holds · `hub.js`: paidFirst, turnOf, rankOf, joinRecord, keepApart, highestHanded, reserveNumbers · `mails/mails.js`: index, send, begin, lost, turn, some, told · `packs/restaurant/gifts.js`: waits, paid · `packs/restaurant/lists.js`: say · `packs/restaurant/move.js`: stuck, live, waiting · `packs/restaurant/online.js`: web, lost, dishes, target, said, place, code · `packs/restaurant/order.js`: newId, asked, words, cost, sums, tidy, drawCart, drawSent, late, follow, ticked, send, done · `packs/restaurant/paper.js`: due · `packs/restaurant/register.js`: nextNo, begin, sell, lineRow, foot, ring, open, more, choose, onIt, extras, typed, because · `packs/store/address.js`: follow · `packs/store/back.js`: sale · `packs/store/counter.js`: aside, sell, fresh, put, line, amount, lineOf, empty · `packs/store/orders.js`: web, lost, stays, ready, short, charging, unpaid, things, lies, state, place · `packs/store/ship.js`: web, said · `packs/store/shop.js`: newId, cost, mailed, sums, dark, tidy, put, open, news, drawBasket, drawOrder, look, strange, follow, late, fresh, anew, send, done · `src/builder/07-money-settings.js`: setTimer, setCapacity, toggleCoursing · `src/pos/02-demo-shops.js`: stageOf · `src/pos/04-saving.js`: keepNew, lastTouch, oldOrders, moveOut, moveDays, movedAway, keepCustomer · `src/pos/06-joining-copies.js`: paidFirst, turnOf, rankOf, joinRecord, keepApart · `src/pos/07-numbers-and-first-run.js`: nextNumber, orderId, bringUp, freshDB · `src/pos/08-settings-and-stores.js`: storeForOrder · `src/pos/09-money.js`: stampTax, orderAgeReq, firstPerformer · `src/pos/11-customer-lines.js`: addTender, saleKey, settleOrder · `src/pos/12-putting-right.js`: whoseChip, flagsOf, unseenFlags, seenButton, statusWord, undoable, undoPayment, voidOrder, moveOrder, canMove, fixAsk, fixClose, fixBox, fixButton · `src/pos/13-card-charges.js`: waitingHere, cardOpen, cardNote, cardStart, cardAnswer · `src/pos/14-texts.js`: autoText, notTold, textReady, textSend, textResult, composeNotify · `src/pos/15-order-steps.js`: lineComplete, allComplete, coursingOn, courseOf, courseReleased, courseLabel, maxCourse, heldCourses, fireNextCourse, linesAtStation, afterChange, promiseFor, dueOf, clockChip · `src/pos/16-log-and-attention.js`: isLate · `src/pos/19-managers-yes.js`: eachOrder · `src/pos/32-bookings.js`: checkInBooking, kdsChip, bumpRecord · `src/pos/33-route-and-kitchen.js`: routePickup, routeDeliver, renderKDS · `src/pos/34-floor.js`: tableOpenOrders, tableOpenTotal · `src/pos/37-boards-and-stations.js`: renderBoard, renderTracker, askWho · `src/pos/38-who-is-it-for.js`: nobodyOk · `src/pos/40-sending-an-order.js`: addLine, sendDraft, quickDrop · `src/pos/41-detail-and-print.js`: renderDetail, dueDateText, docTicket · `src/pos/42-checkout-1.js`: tillSeen, tillPress
- **`@intake`** — `src/pos/15-order-steps.js`: needsConfig · `src/pos/32-bookings.js`: checkInBooking · `src/pos/38-who-is-it-for.js`: nobodyOk, attachCustomer, putCustomer, addCustomerAt, renderCustomerPick, renderCustomerBar · `src/pos/39-taking-an-order.js`: renderIntake, configPanel · `src/pos/40-sending-an-order.js`: addLine, priceItem, sendDraft, quickDrop
- **`@quick`** — `src/pos/40-sending-an-order.js`: quickDrop
- **`@detail`** — `src/pos/41-detail-and-print.js`: renderDetail
- **`@assemble`** — `src/pos/12-putting-right.js`: flagsOf, unseenFlags, flagChips, seenButton · `src/pos/32-bookings.js`: bumpStops, bumpRecord · `src/pos/33-route-and-kitchen.js`: renderKDS · `src/pos/40-sending-an-order.js`: bagLines, bagOrder, reconChecked, reconToggle, pieceCount, renderPipeline
- **`@rack`** — `src/pos/40-sending-an-order.js`: renderPipeline
- **`@pickup`** — `src/pos/11-customer-lines.js`: handedOver · `src/pos/33-route-and-kitchen.js`: routePickup
- **`@quote`** — `src/builder/07-money-settings.js`: toggleQuotes
- **`@garment`** — `src/pos/08-settings-and-stores.js`: assembledAt · `src/pos/40-sending-an-order.js`: genUnitTag, unitHistory, tagChip, pieceCount · `src/pos/41-detail-and-print.js`: docLineText, docTag
- **`@bag`** — `src/pos/40-sending-an-order.js`: bagLines, bagOrder, bagChip · `src/pos/41-detail-and-print.js`: docBagLabel
- **`@split`** — `src/builder/07-money-settings.js`: toggleSplit · `src/pos/40-sending-an-order.js`: bagLines
- **`@floor`** — `facts/modules/floor.js`: fold, taken, seatRule · `packs/restaurant/floor.js`: map, rooms, drawn, change, drop · `src/builder/08-staff-and-stations.js`: floorTables, addTable, removeTable, floorDesigner · `src/pos/08-settings-and-stores.js`: tableChip · `src/pos/34-floor.js`: floorStates, floorStateById, tableRec, setTableState, tableSeats, tableLabel, tableOpenOrders, tableOpenTotal, turnsToday, turnStats, renderFloor
- **`@booking`** — `facts/modules/board.js`: vBooking, step, fold · `src/pos/32-bookings.js`: saveBooking, bookedToo, providerNames, checkInBooking, renderBooking

### The delivery route

- **`@route`** — `src/pos/33-route-and-kitchen.js`: renderRoute, routePickup, routeDeliver
- **`@driver`** — `src/pos/33-route-and-kitchen.js`: renderRoute
- **`@delivery`** — `src/builder/07-money-settings.js`: addTaxZone, removeTaxZone, taxZonesEditor · `src/pos/11-customer-lines.js`: handedOver · `src/pos/13-card-charges.js`: waitingHere · `src/pos/33-route-and-kitchen.js`: routeDeliver

### Keeping every device the same

- **`@sync`** — `facts/core/event.js`: newId, verify · `facts/core/log.js`: goodAck, goodUnack, goodAdopt, goodMark, ackRow · `facts/core/registry.js`: effectsDigest · `facts/core/station.js`: strip, makeStation, markAt, restoreMark, witnessed, atCursor, noteHubClock, clockSkew, clockWrongWords, stampAheadWords, refusedLast, outbox, setEpoch, applyAcks, failCommit, commit, withTile · `facts/hub/buildwatch.js`: buildVerdict · `facts/hub/hub.js`: howFar, newEpoch, makeHub, bytesOf, rescueOver, handInDevice, tooLarge, pullSlice, stranded, countRefused, dayOf, aheadOf, noteClock, takeNewEpoch, restamp, factAt, rewound, rewindCheck, receive, reseed, pull, pullInfo, buildNote, note, changesSince, status, stationCounts, watch · `facts/hub/sqlite-store.js`: hashById · `facts/modules/refused.js`: once · `facts/print/hub.js`: round · `facts/station/record.js`: saver · `facts/store/browser.js`: makeStore, markRow · `facts/sync/http.js`: httpHub, call, paced, attach · `facts/sync/sync.js`: attach, detach, newPullOut, applyAnswer, pullFailed, atOf, pull, pullAsync, home, homeAsync · `hub.js`: custKey, fpHash, fingerprint, knows · `packs/auction/catalog.html`: status, schedulePush, start, stop, pull, pushField · `packs/auction/crm.html`: shared, renderShare · `packs/auction/pipeline.html`: renderBar, renderSend · `packs/auction/reconcile.html`: takeBook · `packs/restaurant/offline.js`: old · `packs/restaurant/past.js`: heard, behind · `packs/restaurant/shop.js`: bars · `packs/restaurant/typed.js`: lost · `packs/shared/book.js`: hub, setHub · `packs/shared/office.js`: sync, beat · `src/builder/06-guided.js`: guideFinish · `src/builder/10-download.js`: assemble · `src/pos/04-saving.js`: movedAway, custKey, drawSoon, typingNow, hubHeaders · `src/pos/06-joining-copies.js`: hlcNow, stampScale, stampNewer, syncMergeArr · `src/pos/07-numbers-and-first-run.js`: fpHash, fingerprint, orderId, newLineId, saveDB · `src/pos/08-settings-and-stores.js`: sharedOver, sharedSettings, shareSettings, settingsWaiting, settingsToShare · `src/pos/14-texts.js`: textsTick · `src/pos/16-log-and-attention.js`: officeSync · `src/pos/19-managers-yes.js`: hubYes, changedSince · `src/pos/28-facts-connection.js`: factsPull, factsSettle, factsAfter, factsRecord, factsOwedCount, factsStatusText · `src/pos/29-facts-team.js`: stationStatus, stationGate · `src/pos/30-pins.js`: stationWaiting
- **`@hub`** — `facts/aggregates/staff.js`: outrankedAlert · `facts/cards/desk.js`: orderOf, lastClose, cardDesk, read, toy, since, say, paid, back, held, owes, left, took, take, short, ordered, drop, begin, typed, changed, lateOne, word, giveLess, letGo, final, ended, end, patience, thaw, run, hush, why, late, tick · `facts/cards/practice.js`: practice · `facts/core/staff.js`: settingsRuled, settingsPinChecked, pinChecked · `facts/core/station.js`: setEpoch · `facts/hub/buildwatch.js`: buildVerdict · `facts/hub/hub.js`: clone, newEpoch, tokenHash, deepFreeze, goodStationId, makeHub, bytesOf, snapshot, saveOnce, save, retrySave, tell, stageAlert, applyAlerts, unapplyAlerts, raise, activeDevices, enroll, revoke, enrolled, bandOf, deviceOf, allowedDevice, handInDevice, stationTrust, callerOf, accessRefusal, strangerKnocked, tooLarge, pullSlice, countRefused, takeNewEpoch, restamp, factAt, factsBetween, rewound, rewindCheck, receive, checkConflicts, conflictsOf, conflictsLater, flushConflicts, fileByAgg, unfileByAgg, facts, freezeAll, aggHead, reseed, pull, scopeNote, scopeOf, buildNote, note, changesSince, get, eventsOf, stationsKnown, status, stationCounts, watch · `facts/hub/pingrant.js`: grantsFor, key, current, genuine, verify, check, door, renew · `facts/hub/projections.js`: refuseChange, lockDoors, frozenCopy, projectionsFor, ownFacts, fnsIn, follows, countOf, live, state, view, reset, cutBack, stats · `facts/hub/sqlite-store.js`: alertVersion, alertsIntoRows, openSqliteStore, bodyOf, load, factOf, alertRows, save, close, quarantined, lim, fill, pageAfter, range, rawRange, byId, hashById, idAt, aggAfter, aggCountAfter, aggKeys, bodiesAt, typesAfter, heldIn, loadMeta, markPending · `facts/modules/cards.js`: book, askRule, charging, goingBack, backRule · `facts/modules/checks.js`: note, book, bookOf, hasPay, onCard · `facts/modules/floor.js`: seatRule · `facts/modules/gifts.js`: copy, known, checkOf, payNo, backNo, handed · `facts/modules/online.js`: known · `facts/modules/print.js`: known · `facts/modules/sale.js`: saleOf, lotOf · `facts/modules/schedule.js`: about, file, put, book · `facts/modules/stock.js`: slips, fresh · `facts/modules/till.js`: known · `facts/modules/tips.js`: dayRule · `facts/news.js`: due, newsDesk, look, words, tick · `facts/online.js`: guestDoor, read, left, kept, show, asks, parcel, good, dish, markOf, coming, unpaid, order, state, taking, owed, news, addressOf · `facts/past.js`: aboutOf, openPast, meet, waits, zip · `facts/pay.js`: payDoor, offer, card, heard, abuse, young, begin, find, pay, judged, said, state · `facts/practice/build.js`: collect, server · `facts/practice/node.js`: createServer, answer · `facts/practice/open.js`: practiceShop, open · `facts/practice/sale.js`: fill · `facts/practice/shelf.js`: fill · `facts/practice/shop.js`: fill · `facts/practice/write.js`: write · `facts/server.js`: sameKey, send, refuse, serveOffice, appCode, readApp, startHubServer, shopNow, readJson, pastDoor, photoIn, shopPage, readForm, close, runHub, voiceOf · `facts/store.js`: photoDoor, front · `facts/sync/http.js`: httpHub, call, paced, attach · `facts/sync/sync.js`: attach, pull, pullAsync, home, homeAsync · `hub-guard.js`: damaged, makeGuard · `hub-notices.js`: openNotices · `hub-replay.js`: readLog, newestCheckpointAtOrBefore, replay · `hub.js`: load, save, merge, deltaSince, ckptPath, newLine, appendLog, writeCheckpoint, shapeGuard, stampSanitize, blobStore, walkBlobs, blobGuard, waits, settledNow, setAside, commit, verifyFingerprints, knows, aside, startOver, nightly, holds, wellbeing, highestHanded, reserveNumbers, cors, handle, shopCode, deviceOf, readBody, knowsCode, fromHere · `mails/mails.js`: settingsFrom, openMails, index, send, begin, lost, pump, turn, run, status · `mails/smtp.js`: deliver · `packs/auction/catalog.html`: hubHead, wanted, loadBundle · `packs/restaurant/bill.js`: ask, look · `packs/restaurant/giftlist.js`: word · `packs/restaurant/gifts.js`: put, look · `packs/restaurant/link.js`: address, ask · `packs/restaurant/order.js`: ask, late, load, follow, send · `packs/restaurant/past.js`: ask, fetchOld · `packs/restaurant/practice/shell.js`: ask, again · `packs/restaurant/sw.js`: fetchAll · `packs/restaurant/typed.js`: ask, go · `packs/shared/office.js`: connect · `packs/store/mail.js`: seen · `packs/store/shop.js`: ask, load, look, strange, follow, late, send · `src/builder/06-guided.js`: guideFinish · `src/pos/01-crash-reporter.js`: hubUrl, crashHeaders, record · `src/pos/04-saving.js`: downBar, hubCode, hubHeaders · `src/pos/14-texts.js`: hubTexts, textsAsk, textSend, textsTick · `src/pos/16-log-and-attention.js`: logLines, officeSync, attentionDone · `src/pos/18-drawing-the-page.js`: connectNotice · `src/pos/19-managers-yes.js`: hubYes, keyedHub, hubWaits · `src/pos/26-hours.js`: hubPunches, shiftIdOf, serverTook · `src/pos/27-team-and-safety.js`: onlyHere · `src/pos/28-facts-connection.js`: factsConnect, factsDisconnect, factsPull · `src/pos/32-bookings.js`: saveBooking · `texts/texts.js`: settingsFrom, openTexts, send, callback · `tools/code-index.js`: doorsIn · `tools/restaurant-data.js`: held, keyOk · `tools/try-shop.js`: ask, device
- **`@merge`** — `hub-guard.js`: keepLines, soldOnce · `hub.js`: custKey, stampScale, stampNewer, linesOf, lineKeys, joinLines, joinCustomer, paidFirst, turnOf, rankOf, joinAsks, joinRecord, keepApart, mergeArr, merge, commit · `packs/auction/catalog.html`: hlcNow, stampScale, stampNewer, newLot · `packs/auction/hibid.js`: mergeLots · `packs/shared/feed.js`: mergeFeeds · `packs/shared/import.js`: samePerson, dedupeKey · `src/pos/04-saving.js`: threeWay, joinTab, custKey · `src/pos/06-joining-copies.js`: stampNewer, linesOf, lineKeys, joinLines, joinCustomer, paidFirst, turnOf, rankOf, joinAsks, joinRecord, keepApart, syncMergeArr · `src/pos/11-customer-lines.js`: holdersByOrder, squareUp, soldNow
- **`@delta`** — `hub.js`: bare, deltaSince · `packs/auction/catalog.html`: pull · `packs/shared/feed.js`: deltaSince
- **`@mirror`** — `hub.js`: fpHash, fingerprint, verifyFingerprints · `src/pos/03-opening.js`: mirrorPrefix, rebuildFromMirror, loadDB, dropMirror · `src/pos/04-saving.js`: persistDB · `src/pos/07-numbers-and-first-run.js`: fpHash, fingerprint
- **`@storage`** — `facts/core/log.js`: makeLog, drain, journalRow, snapshotSave · `facts/core/station.js`: loadAccessNow, saveAccessNow, leaseFresh, takeLease, renewLease, sameLease, restoreMark, effectRow, loadEffects, effectRows, saveEffects, checkPersist, relistOrphans · `facts/hub/hub.js`: makeHub, snapshot, saveOnce, save, retrySave · `facts/hub/pingrant.js`: key · `facts/hub/sqlite-store.js`: alertVersion, alertsIntoRows, openSqliteStore, bodyOf, load, factOf, alertRows, save, close, quarantined, copyTo, lim, fill, pageAfter, range, rawRange, byId, hashById, idAt, aggAfter, aggCountAfter, aggKeys, bodiesAt, typesAfter, heldIn, loadMeta, markPending · `facts/modules/past.js`: idOf · `facts/modules/refused.js`: list · `facts/past.js`: pack, openPast, mine, look, writes, fail, ready, close, done, move, finish, settle, meet, read · `facts/practice/keep.js`: as, has, wait, done, base, load, write, save, more, gone, start, clear, taken · `facts/print/hub.js`: keep, onWay · `facts/server.js`: runHub · `facts/store.js`: photoDoor · `facts/store/browser.js`: clone, openBrowserStore, makeStore, markRow, lastFlush, load · `hub-notices.js`: torn, openNotices, load, keep, log, known, read · `hub.js`: load, save, setAside, wellbeing, highestHanded, shopCode · `mails/mails.js`: openMails, sweep, save, keep · `packs/auction/catalog.html`: loadLocal, saveLocal, schedulePush · `packs/restaurant/bill.js`: keep, unsure · `packs/restaurant/intake.js`: counting, keep · `packs/restaurant/move.js`: waiting · `packs/restaurant/offline.js`: keep · `packs/restaurant/order.js`: keep · `packs/restaurant/paper.js`: had, keep · `packs/restaurant/past.js`: mark, HEARD, heard, done, own, drop, due · `packs/restaurant/practice/shell.js`: full, bar, stop, yes · `packs/restaurant/sw.js`: newest · `packs/restaurant/typed.js`: KEEP, known · `packs/shared/book.js`: store, read · `packs/shared/office.js`: open, release · `packs/store/shop.js`: keep, anew, typed · `src/pos/03-opening.js`: dataId, dkey, otherShops, askWhose, newerScreen, skey, wkey, dbDefaults, mirrorPrefix, rebuildFromMirror, loadDB, savedText, dropMirror · `src/pos/04-saving.js`: persistDB, threeWay, joinTab, spaceUsed, keepNew, saveBar, moveOut · `src/pos/07-numbers-and-first-run.js`: saveDB, bringUp, freshDB · `src/pos/08-settings-and-stores.js`: stkey · `src/pos/17-backup-and-files.js`: restoreBackup · `src/pos/26-hours.js`: putHours · `src/pos/28-facts-connection.js`: factsKey, factsCfg · `src/pos/30-pins.js`: pinKey, pinGuard, pinKeep · `texts/texts.js`: save, keep · `tools/copy-shop.js`: oldChecks, pictures, copyShop · `tools/mail-account.js`: write · `tools/parts.js`: text, write, book, note · `tools/restaurant-data.js`: withDb, settle, files, entries, stage, plan, clear, mend, undo, held, put, away · `tools/try-version.js`: factsIn, pastIn
- **`@clock`** — `facts/cards/desk.js`: lastClose, since, patience · `facts/core/event.js`: validStamp · `facts/core/hlc.js`: sane, makeClock, wallOk, compare, compareEvents, newer · `facts/core/station.js`: hostMono, mono, noteHubClock, clockSkew, clockWrongWords, stampAheadWords, seedClock · `facts/hub/hub.js`: howFar, dayOf, aheadOf, noteClock, pullInfo · `facts/modules/asks.js`: clockOf, minute, days, zone, wall, isOn, served, oclock, born, hours · `facts/modules/menutext.js`: hoursFrom, hoursText · `facts/modules/online.js`: shut · `facts/modules/paper.js`: hour · `facts/modules/sale.js`: day, shut · `facts/modules/schedule.js`: isAt, when, free · `facts/modules/stock.js`: back · `facts/news.js`: lasts, ripe · `facts/past.js`: heard, due · `facts/print/hub.js`: due · `facts/server.js`: runHub, helpDesk · `hub-notices.js`: localDay, rested · `hub.js`: stampScale, stampNewer, hlcNow, counted, stampSanitize · `packs/auction/catalog.html`: hlcNow, stampScale, stampNewer · `packs/auction/sitegen.js`: iso · `packs/restaurant/day.js`: dayAt, span · `packs/restaurant/deals.js`: hour, field · `packs/restaurant/giftlist.js`: day · `packs/restaurant/hours.js`: field · `packs/restaurant/intake.js`: arrived · `packs/restaurant/me.js`: sameZone · `packs/restaurant/practice/screen.js`: pause · `packs/restaurant/practice/shell.js`: day, old · `packs/restaurant/slips.js`: hour · `packs/shared/crm.js`: nowIso, at · `packs/shared/reconcile.js`: dayNo · `packs/shared/volume.js`: dayNo · `packs/store/orders.js`: ago · `packs/store/ship.js`: month · `src/pos/06-joining-copies.js`: hlcNow, stampScale, stampNewer, counted · `src/pos/07-numbers-and-first-run.js`: saveDB · `src/pos/15-order-steps.js`: fmtDur, closedOn, promiseFor, dueOf, clockChip, hmOf, nowHM, timeOf, dayOf, todayStr, shiftDay · `src/pos/16-log-and-attention.js`: attentionList, isLate · `src/pos/20-day-money.js`: dayEnds · `src/pos/26-hours.js`: saidTime, dtLocal, spanSay, hoursRead · `src/pos/32-bookings.js`: bookedToo, kdsChip · `texts/texts.js`: hourIn, quiet, morning · `tools/restaurant-data.js`: late, copies

### Facts: every change kept (facts/)

- **`@fact`** — `facts/aggregates/staff.js`: isStr, permsErr, pinErr · `facts/aggregates/timeclock.js`: keepFact, factOf · `facts/bundle.js`: resolveAll, build, assemble · `facts/cards/desk.js`: say, final · `facts/core/event.js`: newId, wire, canonical, canonFast, stable, hashOf, validStamp, shapeError, makeEvent, verify · `facts/core/incfold.js`: acceptsOf, makeInc, feed, follower · `facts/core/log.js`: makeLog, adopt, keepSorted, goodEvent, goodAck, goodUnack, goodAdopt, goodMark, drain, journalRow, snapshotSave, ackRow, mine, lastOf, since · `facts/core/registry.js`: idRefusal, atPath, withIdRule, heldIn, registerType, registerAggregate, knows, typeDef, allTypes, effectsDigest, catalogMarkdown · `facts/core/station.js`: strip, makeStation, mine, markAt, keyOf, witnessed, effectsOf, atCursor, outbox, runEffects, applyAcks, commit, seedClock · `facts/hub/hub.js`: deepFreeze, checkConflicts, conflictsLater, freezeAll, reseed, changesSince, get, eventsOf, status · `facts/hub/sqlite-store.js`: factOf, quarantined, pageAfter, range, byId, typesAfter, heldIn · `facts/modules/asks.js`: text, isId, isCents, only, options, many, choices, same, flat, asked, need, flatBy, how, levies, isPpm, alike · `facts/modules/board.js`: text, isId, only, vReport, vSeen, vBooking, step, fold, share · `facts/modules/cards.js`: isCents, only, on, vAsk, vBack, vNow, vTook, vReaders, isLink, vWeb, step, open, onHold, fold, book, askRule, charging, goingBack, taking, backRule, owing · `facts/modules/checks.js`: ids, parts, vOpen, vSet, vItem, vAge, vLine, vLines, vWhy, vDeal, vParty, vHold, vMove, vPay, vTip, vTake, vRefund, vReturn, on, where, note, book, bookOf, hasPay, onCard, blank, came, step, view, fold, live · `facts/modules/define.js`: parseAuthority, defineModule, refusal, said, alertOf, assemble, judge · `facts/modules/floor.js`: isId, vSet, fold, taken, seatRule · `facts/modules/gifts.js`: isId, shape, vBring, step, view, one, fold, copy, known, checkOf, toy, unpaid, left, payNo, backNo, handed, boss · `facts/modules/lots.js`: isStr, isCents, vSet, vWithdraw, vRestore, clone, blank, step, view, fold · `facts/modules/menu.js`: isPhoto, vSet, parts, vList, vShort, vOut, vAdd, step, view, fold · `facts/modules/menutext.js`: plan · `facts/modules/merchants.js`: isStr, common, vSet, vStage, vNote, nameKey, whenOf, step, view, record, fold, factsOf · `facts/modules/online.js`: isId, isMail, vMail, vSet, vPause, vOrder, vAnswer, step, fold, shut, waiting, stranded, aside, known · `facts/modules/paper.js`: title, money, gratuity, hour, ticket, due, giftWords, bill, slip, gift, test · `facts/modules/past.js`: isId, vCut, fold, since, idOf · `facts/modules/print.js`: isId, inside, vPrinter, vAsk, vDone, waited, earlier, stations, step, fold, waits, known · `facts/modules/refused.js`: list, once · `facts/modules/sale.js`: isId, day, isNo, part, steps, shape, may, vFall, blank, step, fold, saleOf, hasPaid, checkId, shut, lotOf, sellerPaid, after, vPay · `facts/modules/schedule.js`: isAt, isSeen, vSet, names, answer, vPublish, vCan, step, view, fold, about, file, put, book, when · `facts/modules/settings.js`: partyPart, partyWhy, vSet, changeNow, step, fold · `facts/modules/ship.js`: isState, fits, stateOf, vShip, vTo, typed, place, price, vSent · `facts/modules/staff.js`: employeeRule, firstOk, staffNow, outrankedTell, pinned, can · `facts/modules/stock.js`: isAmount, maybe, vSet, lines, vRecipe, vGot, vCount, vWaste, step, view, fold, slips, fresh · `facts/modules/till.js`: isId, shape, id, fold, inside, cash, sums, loose, known · `facts/modules/timeclock.js`: isMs, vBreak, foldBreaks, admitBreak, wageRule, hm, punches, openShift, notOwn, vSigned, changeRule, vFix, shiftOwner, breakRule, vRate, rateRule, rates, rateAt, fixRule, timeRule · `facts/modules/tips.js`: isId, vRule, vLines, vDay, fold, share, has, dayRule · `facts/past.js`: keysOf, aboutOf, heard, ended, words, openPast, move, due, zip · `facts/practice/sale.js`: fill · `facts/practice/shelf.js`: fill · `facts/practice/shop.js`: fill · `facts/practice/write.js`: write · `facts/print/hub.js`: read, write · `facts/server.js`: sameKey, send, refuse, serveOffice, appCode, readApp, startHubServer, shopNow, readJson, pastDoor, readForm, runHub, voiceOf, helpDesk · `facts/station/record.js`: put, saver · `facts/sync/sync.js`: applyAnswer · `packs/auction/catalog.html`: factSet, wanted, loadBundle, start, stop, pull, record, pushLot, pushField, withdraw, render · `packs/auction/crm.html`: addMerchant, moveMerchant, noteMerchant · `packs/auction/house/cashier.js`: take · `packs/auction/house/clerk.js`: fall, change · `packs/restaurant/gifts.js`: put · `packs/restaurant/lists.js`: say · `packs/restaurant/online.js`: place · `packs/restaurant/past.js`: drop · `packs/restaurant/pay.js`: take · `packs/restaurant/printers.js`: ask · `packs/restaurant/reader.js`: cards · `packs/restaurant/register.js`: begin, ring · `packs/restaurant/shop.js`: plain · `packs/restaurant/typed.js`: over, dead · `packs/shared/office.js`: record · `packs/store/counter.js`: fresh, put, line, amount, empty · `packs/store/orders.js`: place · `src/pos/26-hours.js`: serverTook · `src/pos/28-facts-connection.js`: factsWanted, factsKey, factsCfg, factsEsc, factsStop, factsBoot, factsConnect, factsDisconnect, factsViews, say, factsPull, factsSettle, factsRefresh, factsCloseHistory, factsRecordNow, factsAfter, factsRecord, factsStaff, factsOwedCount, factsStatusText, factsMissing, factsAddTeam, clockKitFor · `src/pos/29-facts-team.js`: renderFactsTeam · `tools/copy-shop.js`: entriesOf · `tools/import-facts.js`: isProof, proofsWrong, own, shaLF, walk, ownAnyCase, importFrom, verify · `tools/try-version.js`: factsIn, pastIn
- **`@fold`** — `facts/aggregates/staff.js`: step, view, fold, outranked, sameText · `facts/aggregates/timeclock.js`: isClose, closeTime, effective, byStart, byKey, keyAt, placeOf, byWhen, runsPast, flag, empState, keepFact, factOf, openOf, voidedSoFar, fileShift, settle, guessedFits, target, applyClose, fitsOpen, attachOrphansTo, closeAhead, processAt, reopens, replayEmp, ovOwn, ovTarget, ovSettle, ovApply, answer, step, view, fold, detectConflicts · `facts/core/hlc.js`: compareEvents · `facts/core/incfold.js`: cloneState, acceptsOf, foldVia, placeOf, makeInc, snap, maybeSnap, append, replayFrom, feed, maintain, view, reset, held, peek, follower · `facts/core/log.js`: keepSorted, since · `facts/core/registry.js`: heldIn, registerAggregate, aggregate, allAggregates · `facts/core/station.js`: rebuildVersions, noteVersion · `facts/hub/hub.js`: conflictsOf, fileByAgg, unfileByAgg, facts · `facts/hub/projections.js`: refuseChange, lockDoors, frozenCopy, projectionsFor, ownFacts, fnsIn, follows, countOf, live, state, view, reset, cutBack, stats · `facts/hub/sqlite-store.js`: aggAfter, aggCountAfter, aggKeys, bodiesAt · `facts/modules/board.js`: step, fold · `facts/modules/cards.js`: step, fold · `facts/modules/checks.js`: blank, came, step, view, fold, live · `facts/modules/floor.js`: fold · `facts/modules/gifts.js`: step, view, one, fold · `facts/modules/lots.js`: blank, step, view, fold · `facts/modules/menu.js`: step, view, fold · `facts/modules/merchants.js`: whenOf, step, view, record, fold · `facts/modules/online.js`: step, fold · `facts/modules/past.js`: fold · `facts/modules/print.js`: stations, step, fold · `facts/modules/sale.js`: blank, step, fold · `facts/modules/schedule.js`: step, view, fold · `facts/modules/settings.js`: step, fold · `facts/modules/staff.js`: staffNow · `facts/modules/stock.js`: step, view, fold · `facts/modules/till.js`: fold · `facts/modules/timeclock.js`: foldBreaks, rates · `facts/modules/tips.js`: fold · `facts/print/hub.js`: read, look · `facts/station/views.js`: make, memo, logFold, foldOnce, followMaintSoon, followerOf · `packs/auction/auction-sheet.html`: compute · `packs/auction/catalog.html`: render · `packs/restaurant/giftlist.js`: view · `packs/restaurant/gifts.js`: view · `packs/restaurant/printers.js`: view · `packs/restaurant/shop.js`: plain · `packs/restaurant/slips.js`: list · `packs/shared/office.js`: keep · `src/pos/28-facts-connection.js`: factsViews, factsRefresh
- **`@module`** — `facts/modules/define.js`: parseAuthority, defineModule, refusal, alertOf, assemble · `src/pos/02-demo-shops.js`: enabledModules
- **`@port`** — `mails/mails.js`: pump, run · `mails/smtp.js`: reader, saying, deliver · `src/pos/11-customer-lines.js`: payAdapter · `src/pos/13-card-charges.js`: cardSend · `src/pos/14-texts.js`: textingOn, customSender, notifyAdapter · `texts/texts.js`: twilioCall, hand
- **`@switch`** — `migrate.html`: buildBundle · `src/builder/05-your-data.js`: applyImportedData

### Talking to people

- **`@sms`** — `facts/core/station.js`: effectRowValid, loadEffects, effectRows, saveEffects, effectsOf, holdEffectsOf, relistOrphans, reconcileRegistry, settleEffect, fire, runEffects · `facts/practice/open.js`: pretendTexts · `facts/server.js`: readForm · `packs/restaurant/link.js`: ask · `packs/restaurant/practice/shell.js`: phone · `packs/store/shop.js`: words · `src/builder/07-money-settings.js`: toggleAutoText, toggleNotify · `src/pos/14-texts.js`: textingOn, customSender, hubTexts, textsAsk, autoText, textAnswer, textAgreed, notTold, textReady, textSend, textResult, textWords, textsTick, canAlert, notifyAdapter, composeNotify · `src/pos/27-team-and-safety.js`: fileIncident · `src/pos/35-schedule.js`: publishSchedule · `texts/texts.js`: e164, plain, soundsLikeStop, hourIn, signed, twilioCall, settingsFrom, openTexts, save, keep, view, find, quiet, sentToday, burst, tellOnce, allow, hand, send, cancel, morning, status, land, callback, stopNumbers, replies · `tools/stop-list.js`: numbersIn
- **`@email`** — `facts/core/staff.js`: setsSavedAddress
- **`@print`** — `facts/modules/paper.js`: ticket, due, giftWords, bill, slip, gift, test · `facts/modules/print.js`: vPrinter, vAsk, vDone, waited, earlier, stations, step, fold, waits, known · `facts/past.js`: ended · `facts/print/escpos.js`: clean, wrap, lacks, bytes, kick · `facts/print/hub.js`: keep, printHub, onWay, read, write, around, make, maybe, next, look, work, round, due · `facts/print/send.js`: wrong, network, local, send · `packs/auction/feemath.js`: fmt, fmtExact, pct, pctMilli, bracketsText, minCapText, chargeText · `packs/auction/house/sheets.js`: head, whom, tr · `packs/restaurant/online.js`: code · `packs/restaurant/paper.js`: next, had, keep, due, look · `packs/restaurant/printers.js`: view, ask, bar, makes, orphans, look, WAIT · `packs/store/office.js`: shop · `src/pos/41-detail-and-print.js`: printOn, printHook, printDoc, dueDateText, docLineText, docTicket, docTag, docBagLabel
- **`@portal`** — `src/pos/37-boards-and-stations.js`: renderTracker
- **`@receipt`** — `facts/modules/paper.js`: giftWords, bill, slip · `src/pos/13-card-charges.js`: cardLabel · `src/pos/41-detail-and-print.js`: receiptPanel

### Who is allowed to do what

- **`@employee`** — `facts/aggregates/staff.js`: isStr, permsErr, pinErr, step, view, fold, emp, outranked, outrankedAlert, sameText · `facts/aggregates/timeclock.js`: mainOf · `facts/core/staff.js`: abilitiesFrom, addAbility, rolePerms, can, pinIter, pinStale, pinText, pinValid, hexBytes, toHex, pinHashSync, pinHash, newSalt, pinRecord, pinRecordSync, hasPin, pinCandidates, empByPin, empByPinSync, pinTaken, pinLockLeft, pinGuardWrong, employeeSaveCheck, pinChecked · `facts/hub/pingrant.js`: pinPrint, passPrint, check · `facts/modules/board.js`: vReport, vSeen, step, fold · `facts/modules/staff.js`: employeeRule, firstOk, outrankedTell · `facts/practice/write.js`: team, lock · `facts/server.js`: helpDesk · `facts/station/record.js`: put, saver · `packs/restaurant/office.js`: team · `packs/restaurant/practice/screen.js`: enter, known · `packs/restaurant/shop.js`: stillHere · `src/builder/06-guided.js`: guideTeam · `src/builder/08-staff-and-stations.js`: addStaff, samePin, staffRowsEditor, removeStaff · `src/pos/03-opening.js`: wkey · `src/pos/09-money.js`: firstPerformer · `src/pos/14-texts.js`: canAlert · `src/pos/16-log-and-attention.js`: actingStaff · `src/pos/19-managers-yes.js`: approvers, isBoss, nobodyAsks · `src/pos/26-hours.js`: signCard, signHours, isOff · `src/pos/27-team-and-safety.js`: teamCard, staffWage, incidentTypes, openIncidents, ackIncident, helpNow, fileIncident · `src/pos/28-facts-connection.js`: factsRecord, factsStaff, factsMissing, factsAddTeam · `src/pos/29-facts-team.js`: stationTeam, renderFactsTeam, clockStaff · `src/pos/31-time-clock-screen.js`: renderTimeclock · `src/pos/32-bookings.js`: providerNames · `src/pos/35-schedule.js`: timeoffReq, pendingTimeoff, requestTimeoff, askTimeoff, setTimeoff, coverShift · `src/pos/36-worker-page.js`: kudosFor, giveKudos, renderWorker
- **`@permission`** — `facts/aggregates/staff.js`: permsErr, pinErr, step, view, fold, outranked, outrankedAlert · `facts/cards/desk.js`: word · `facts/core/registry.js`: idRefusal, withIdRule · `facts/core/staff.js`: addOne, abilitiesFrom, addAbility, rolePerms, can, isOwner, pinIter, pinStale, pinValid, pinHashSync, pinHash, newSalt, pinRecord, pinRecordSync, hasPin, pinCandidates, empByPin, empByPinSync, pinTaken, pinLockLeft, pinGuardWrong, employeeSaveCheck, setsSavedAddress, settingsRuled, settingsPinChecked, setsTicketCustomer, pinChecked · `facts/hub/hub.js`: tokenHash, enroll, revoke, deviceOf, allowedDevice, handInDevice, accessRefusal, strangerKnocked, receive · `facts/hub/pingrant.js`: pinPrint, passPrint, grantsFor, key, current, genuine, verify, check, door, renew · `facts/modules/define.js`: refusal, assemble, judge · `facts/modules/gifts.js`: boss · `facts/modules/sale.js`: fall · `facts/modules/staff.js`: employeeRule, staffNow, outrankedTell, pinned, can · `facts/modules/timeclock.js`: notOwn, changeRule, breakRule, rateRule, fixRule, timeRule · `facts/online.js`: unpaid, addressOf · `facts/pay.js`: heard, abuse · `facts/practice/keep.js`: start, clear · `facts/practice/node.js`: createHmac, timingSafeEqual · `facts/server.js`: appCode, shopNow · `hub-guard.js`: makeGuard, order, customer · `hub.js`: shopCode, knowsCode, fromHere · `mails/mails.js`: boxOf, many · `mails/smtp.js`: saying · `packs/auction/catalog.html`: hubHead · `packs/auction/discover.html`: loadAuthority · `packs/auction/house/clerk.js`: change · `packs/restaurant/cardform.js`: listen · `packs/restaurant/me.js`: sameZone · `packs/restaurant/office.js`: allowed · `packs/restaurant/practice/shell.js`: yes · `packs/restaurant/register.js`: because · `packs/restaurant/shop.js`: stillHere · `packs/restaurant/slips.js`: boss · `packs/shared/feed.js`: authorize · `packs/shared/office.js`: connect · `payments/pay-server.js`: authHeader, authed · `src/builder/08-staff-and-stations.js`: pinScramble, sha256, approvalsEditor · `src/builder/10-download.js`: scrambled · `src/pos/01-crash-reporter.js`: crashHeaders · `src/pos/04-saving.js`: hubCode, hubHeaders · `src/pos/08-settings-and-stores.js`: shareSettings · `src/pos/11-customer-lines.js`: askBack · `src/pos/12-putting-right.js`: fixAsk · `src/pos/14-texts.js`: textAnswer, textAgreed · `src/pos/16-log-and-attention.js`: attentionCard, attentionDone · `src/pos/19-managers-yes.js`: approvers, isBoss, needsApproval, withApproval, hubYes, keyedHub, changedSince, nobodyAsks, hubWaits, yesClose, tooMuchOff, freeRide, acctStop · `src/pos/26-hours.js`: serverTook, hoursBox · `src/pos/27-team-and-safety.js`: teamCard · `src/pos/28-facts-connection.js`: factsAddTeam · `src/pos/29-facts-team.js`: pinOwner, pinIs · `src/pos/30-pins.js`: pinScramble, sha256, pinKey, pinGuard, pinKeep, pinWrong, clockEnter · `src/pos/35-schedule.js`: askTimeoff, setTimeoff · `src/pos/40-sending-an-order.js`: askLow · `texts/texts.js`: signed, burst, allow, callback, stopNumbers · `tools/restaurant-data.js`: carry · `tools/validate-cardconnect.js`: authHeader
- **`@timeclock`** — `facts/aggregates/timeclock.js`: isClose, closeTime, effective, byStart, byKey, keyAt, placeOf, byWhen, runsPast, flag, empState, keepFact, factOf, openOf, voidedSoFar, fileShift, settle, guessedFits, target, applyClose, fitsOpen, attachOrphansTo, closeAhead, processAt, reopens, replayEmp, ovOwn, ovTarget, ovSettle, ovApply, answer, step, view, fold, openShiftId, sinceStart, storeInForce, storeByName, plantByName, plantHomeAt, mainOf, shiftStore, storeRules, detectConflicts · `facts/modules/timeclock.js`: vBreak, foldBreaks, admitBreak, wageRule, hm, punches, openShift, notOwn, vSigned, changeRule, vFix, shiftOwner, breakRule, fixRule, timeRule · `packs/restaurant/hours.js`: fixes, told, longBreak, forgot, box · `src/builder/06-guided.js`: guideTeam · `src/builder/08-staff-and-stations.js`: setWelcome · `src/pos/15-order-steps.js`: nowHM · `src/pos/18-drawing-the-page.js`: dayMs, dayWork · `src/pos/20-day-money.js`: dayLaborCost · `src/pos/26-hours.js`: laborRules, openPunch, missedOut, toCheck, hoursOpen, saidTime, leave, hubPunches, shiftIdOf, dtLocal, spanSay, putHours, hoursRead, hoursBox, signCard, signHours, hoursCard · `src/pos/27-team-and-safety.js`: onBreak, curBreak, breakMs, workedMs, hoursToday, earnedToday, breakDue · `src/pos/28-facts-connection.js`: factsRefresh, factsCloseHistory, clockKitFor · `src/pos/29-facts-team.js`: stationStatus, stationTeam, stationGate, clockStaff, pinOwner · `src/pos/30-pins.js`: stationWaiting, clockEnter, clockKit, clockNow, clockIn, clockOut, startBreak, endBreak · `src/pos/31-time-clock-screen.js`: renderTimeclock
- **`@schedule`** — `facts/modules/schedule.js`: vSet, vPublish, vCan, on, waits, mayTake, step, view, fold, about, file, put, book, between, free, away, warn, minutes, cost, fill · `packs/restaurant/me.js`: words, sameZone, canWords, night · `packs/restaurant/week.js`: week, chip, yesNo, form · `src/pos/27-team-and-safety.js`: breakDue · `src/pos/35-schedule.js`: parseHM, shiftHrs, staffShifts, cellShift, weeklyHours, timeoffReq, pendingTimeoff, requestTimeoff, askTimeoff, setTimeoff, offeredShifts, offerShift, cancelOffer, coverShift, setShift, publishSchedule, renderSchedule · `src/pos/36-worker-page.js`: renderWorker
- **`@owner`** — `facts/aggregates/staff.js`: view · `facts/core/staff.js`: addAbility, can, isOwner, employeeSaveCheck · `facts/modules/staff.js`: employeeRule
- **`@identity`** — `facts/core/station.js`: loadAccessNow, saveAccessNow · `facts/hub/hub.js`: activeDevices, rescueOver, enroll, revoke, enrolled, deviceOf, allowedDevice, handInDevice, stationTrust, callerOf · `facts/modules/asks.js`: born · `facts/modules/checks.js`: vAge · `facts/modules/gifts.js`: make, idOf, idNow · `facts/server.js`: voiceOf · `hub-guard.js`: samePerson · `hub.js`: lineKeys, keepApart, reserveNumbers · `packs/auction/catalog.html`: uid · `packs/restaurant/online.js`: old · `packs/restaurant/order.js`: newId · `packs/shared/crm.js`: mint · `packs/shared/office.js`: tidyUrl · `packs/store/shop.js`: newId, fresh · `src/builder/01-small-helpers.js`: uid · `src/builder/08-staff-and-stations.js`: pinScramble, samePin · `src/builder/10-download.js`: scrambled, openShopFile · `src/pos/03-opening.js`: dataId, otherShops, askWhose · `src/pos/06-joining-copies.js`: lineKeys, keepApart · `src/pos/07-numbers-and-first-run.js`: nextNumber, orderId, newLineId · `src/pos/11-customer-lines.js`: saleKey · `src/pos/12-putting-right.js`: whoseChip · `src/pos/17-backup-and-files.js`: backupSays · `src/pos/19-managers-yes.js`: withApproval · `src/pos/28-facts-connection.js`: factsConnect · `src/pos/29-facts-team.js`: pinIs · `src/pos/30-pins.js`: pinScramble, pinSaid, pinFor, pinWait, clockEnter · `src/pos/40-sending-an-order.js`: genUnitTag · `tools/parts.js`: sum · `tools/try-shop.js`: device

### The record of what happened

- **`@log`** — `hub-replay.js`: readLog · `hub.js`: newLine, appendLog, aside, startOver · `src/pos/07-numbers-and-first-run.js`: saveSettings · `src/pos/15-order-steps.js`: adjustStock · `src/pos/16-log-and-attention.js`: logActivity · `src/pos/26-hours.js`: signHours · `src/pos/28-facts-connection.js`: factsRecordNow · `tools/validate-cardconnect.js`: log
- **`@trail`** — `packs/auction/crm.html`: noteMerchant, trailLine · `packs/shared/crm.js`: addNote, history
- **`@audit`** — `backup-verify.js`: verifyBackup · `check-invariants.js`: checkInvariants, checkMoney · `facts/cards/cardpointe.js`: look, taken · `facts/core/station.js`: auditSlice · `facts/hub/hub.js`: factsBetween, checkConflicts, conflictsOf, conflictsLater, flushConflicts · `facts/pay.js`: heard · `hub-notices.js`: log, known, read · `hub.js`: appendLog · `src/pos/08-settings-and-stores.js`: sharedSettings · `src/pos/11-customer-lines.js`: moneyOff · `src/pos/12-putting-right.js`: moneyOffCard, seenButton · `src/pos/16-log-and-attention.js`: actingStaff, logActivity, logLines, logId, officeSync, activityCSV · `src/pos/19-managers-yes.js`: withApproval · `src/pos/20-day-money.js`: addExpense, voidExpense, payAccount, voidAccountPay, saveDrawerCount, saveDrawerLine · `src/pos/30-pins.js`: pinWrong · `tools/copy-shop.js`: hash, list · `tools/restaurant-data.js`: look
- **`@error`** — `backup.js`: decrypt · `facts/core/station.js`: noteFailure, failMsg, halt, rehalt, loadEffects, checkPersist, holdEffectsOf, settleEffect, failCommit · `facts/hub/hub.js`: save, tell, stageAlert, applyAlerts, unapplyAlerts, raise, tooLarge · `facts/hub/projections.js`: refuseChange · `facts/modules/define.js`: said · `facts/past.js`: writes, fail, waits · `facts/print/send.js`: wrong · `facts/station/views.js`: checkSay · `facts/sync/sync.js`: pullFailed · `hub-replay.js`: replay · `hub.js`: newLine, setAside, handle · `mails/mails.js`: keep, end · `mails/smtp.js`: saying · `packs/auction/catalog.html`: record · `packs/auction/crm.html`: attempt · `packs/auction/directory.js`: DirectoryError · `packs/auction/feemath.js`: FeeMathError, refuse, show · `packs/auction/house/cashier.js`: stillOwed · `packs/auction/house/lots.js`: twoPeople · `packs/restaurant/intake.js`: now · `packs/restaurant/practice/shell.js`: full · `packs/restaurant/printers.js`: bar · `packs/restaurant/shop.js`: bars · `packs/shared/crm.js`: CrmError · `packs/shared/feed.js`: FeedError · `packs/shared/lead.js`: LeadError · `packs/shared/submit.js`: SubmitError · `packs/shared/volume.js`: VolumeError · `src/pos/00-page.html`: bar · `src/pos/01-crash-reporter.js`: sig, hubUrl, where, crashHeaders, record · `src/pos/04-saving.js`: persistDB, keepNew, downBar, saveBar · `src/pos/15-order-steps.js`: flash · `src/pos/18-drawing-the-page.js`: connectNotice · `src/pos/19-managers-yes.js`: eachOrder, hubWaits · `src/pos/28-facts-connection.js`: say, factsStatusText · `tools/parts.js`: BOTH · `tools/restaurant-data.js`: no · `tools/version.js`: stop
- **`@invariant`** — `check-invariants.js`: checkInvariants, checkMoney · `facts/core/station.js`: validMs, effectRowValid, applyAcks · `hub.js`: mergeArr, nightly · `packs/auction/feemath.js`: FeeMathError, refuse, wholeIn, centsIn, optCents, optBool, reqBool, oneOf, onlyKeys, listOf, textIn, lotText, isoDate, div, roundBp, roundMilliPct, sumCents, checkBrackets, optCap, checkBuyback, optTitledFee, checkSched, checkLines, checkPrem, checkTaxTerms, checkTerms, checkPayments, checkFees, checkAdjustments, checkDeductions, extraHoldback · `packs/shared/reconcile.js`: isVerified
- **`@archive`** — `hub-replay.js`: newestCheckpointAtOrBefore, replay · `hub.js`: ckptPath, writeCheckpoint, startOver · `src/pos/04-saving.js`: oldOrders, moveOut, moveDays, movedAway · `src/pos/16-log-and-attention.js`: activityCSV · `src/pos/17-backup-and-files.js`: downloadFile, csvCell, csvRows, csvParse, backupJSON, customersCSV, salesCSV, catalogCSV, slug
- **`@docs`** — `facts/core/registry.js`: allTypes, allAggregates, catalogMarkdown · `packs/shared/submit.js`: renderDocument · `src/builder/09-items-and-guide.js`: genClaudeMd · `tools/code-index.js`: commentEnding, readLabel, fileLabel, functionsIn, listFiles, survey, problems, keywords, cell, at, mapText, indexText, staleness, find
- **`@proof`** — `facts/core/event.js`: canonFast · `facts/hub/projections.js`: stats · `facts/station/views.js`: memoCheck, checkSay, canonOf · `run-tests.js`: opt, wrong · `tools/check-count.js`: hear, read · `tools/import-facts.js`: isProof, proofsWrong, verify · `tools/sample-shop.js`: sampleShop · `tools/try-shop.js`: say · `tools/try-version.js`: plain, paid, missing, factsIn, pastIn, tryOut

### Running the business

- **`@customer`** — `facts/core/staff.js`: setsTicketCustomer · `facts/modules/online.js`: isMail · `facts/modules/ship.js`: vTo, typed · `facts/news.js`: letter, newsDesk · `facts/online.js`: news · `facts/practice/open.js`: pretendMails · `facts/server.js`: readApp · `hub-guard.js`: counts, samePerson, holds, customer · `hub.js`: custKey, movesOf, counted, startOf, heldOf, joinCustomer · `mails/smtp.js`: compose · `packs/auction/board.html`: business · `packs/shared/import.js`: samePerson · `packs/store/address.js`: form · `packs/store/ship.js`: lines · `packs/store/shop.js`: mailed, words, anew · `src/builder/07-money-settings.js`: toggleLoyalty · `src/pos/04-saving.js`: custKey, phoneDigits, unnamed, samePerson, atPhone, customerOf, keepCustomer · `src/pos/06-joining-copies.js`: movesOf, counted, startOf, heldOf, joinCustomer · `src/pos/07-numbers-and-first-run.js`: freshDB, seedFirstRun · `src/pos/10-refunds.js`: unsettle · `src/pos/11-customer-lines.js`: holderOf, earnRate, holdersByOrder, squareUp, custLine, custStart · `src/pos/12-putting-right.js`: moveOrder, canMove, fixBox · `src/pos/14-texts.js`: textAnswer, textAgreed · `src/pos/17-backup-and-files.js`: customersCSV, importCustomersCSV · `src/pos/18-drawing-the-page.js`: winbackDays, lastVisits, lapsedCustomers · `src/pos/19-managers-yes.js`: acctStop · `src/pos/37-boards-and-stations.js`: askWho · `src/pos/38-who-is-it-for.js`: nobodyOk, attachCustomer, putCustomer, addCustomerAt, renderCustomerPick, onPaid, renderCustomerBar · `src/pos/40-sending-an-order.js`: usualPrice
- **`@store`** — `facts/aggregates/timeclock.js`: sinceStart, storeInForce, storeByName, plantByName, plantHomeAt, mainOf, shiftStore, storeRules · `facts/hub/hub.js`: scopeNote, scopeOf · `payments/pay-server.js`: openBook, note · `src/pos/08-settings-and-stores.js`: storesOn, storeList, storeById, storeName, isPlantStore, plantStore, defaultStoreId, stkey, homeStore, setStore, storeForOrder, storeChip, assembledAt · `src/pos/41-detail-and-print.js`: printDoc
- **`@inventory`** — `facts/modules/checks.js`: vReturn, moves, left, lefts · `facts/modules/menu.js`: vShort, vOut, vAdd · `facts/modules/online.js`: aside · `facts/modules/past.js`: since · `facts/modules/stock.js`: vSet, vRecipe, vGot, vCount, vWaste, back, step, view, fold, key, slips, fresh, uses, used, story, order, dish, enough · `facts/online.js`: left, kept, coming, unpaid · `facts/past.js`: words · `facts/practice/shop.js`: micro · `packs/restaurant/amounts.js`: unitOf, number · `packs/restaurant/intake.js`: now, sure, counting, field, each, measures, came, typed, keep, arrived · `packs/restaurant/lists.js`: all · `packs/restaurant/recipes.js`: inUse, dishes, useRow, now · `packs/restaurant/shelf.js`: costs · `packs/store/counter.js`: sell · `packs/store/goods.js`: whole, delivery, heldN · `packs/store/orders.js`: short · `packs/store/shop.js`: tidy · `src/pos/15-order-steps.js`: soldOf, remainingOf, is86, tracksStock, stockOnHand, adjustStock, isLowStock, isOutOfStock · `src/pos/17-backup-and-files.js`: catalogCSV
- **`@catalog`** — `facts/modules/asks.js`: options, many, choices, same, flat, asked, need, flatBy, isOn, served · `facts/modules/goods.js`: products, nameOf, plain, byCode, search, find · `facts/modules/menu.js`: vSet, parts, vList, step, view, levies, priceAt, fold · `facts/modules/menutext.js`: answer, question, choicesText, questionFrom, choicesFrom, sized, dishFrom, read, plan, sound, dishLine, once, write, names, ids · `facts/modules/past.js`: since · `facts/modules/stock.js`: uses, dish, enough · `facts/online.js`: show, asks, good · `facts/past.js`: words · `facts/practice/shop.js`: pick · `facts/server.js`: shopPage · `facts/store.js`: front, one · `packs/restaurant/lists.js`: askedBy, all, found, say · `packs/restaurant/office.js`: menu · `packs/restaurant/online.js`: old · `packs/restaurant/order.js`: item, asked, list, sheet, load · `packs/restaurant/recipes.js`: dishes, choices, useRow, now · `packs/restaurant/register.js`: taxes, open, onIt · `packs/store/counter.js`: tile · `packs/store/goods.js`: row, show, typed, again · `packs/store/import.js`: here · `packs/store/shop.js`: item, products, shot, put, drawAll, drawOne, load · `src/builder/05-your-data.js`: importItemsCSV, flashItems, applyImportedData · `src/builder/06-guided.js`: enabledCount, selectItem · `src/builder/08-staff-and-stations.js`: removeStation · `src/builder/09-items-and-guide.js`: addItem, removeItem, itemEditor · `src/pos/03-opening.js`: checkFlow · `src/pos/09-money.js`: lineTaxRate, lineAge · `src/pos/15-order-steps.js`: is86, needsConfig · `src/pos/17-backup-and-files.js`: catalogCSV · `src/pos/39-taking-an-order.js`: renderIntake, configPanel · `src/pos/40-sending-an-order.js`: priceItem, baseOf · `tools/check-shop.js`: checkFlow
- **`@supplies`** — `facts/modules/stock.js`: order · `packs/restaurant/shelf.js`: sellers, buy
- **`@checklist`** — `src/builder/08-staff-and-stations.js`: stationEditor
- **`@report`** — `backup-verify.js`: readStatus, writeStatus · `facts/modules/settings.js`: changeNow · `facts/modules/ship.js`: byPlace · `facts/modules/stock.js`: story · `facts/modules/till.js`: sums, loose · `facts/server.js`: pastDoor · `hub-guard.js`: soldOnce · `packs/auction/auction-sheet.html`: groupBy, render · `packs/auction/crm.html`: renderKpis · `packs/auction/feemath.js`: statement · `packs/auction/house/books.js`: sums · `packs/auction/house/office.js`: salePage · `packs/auction/pipeline.html`: renderKpis · `packs/restaurant/day.js`: dayAt, span, money, row, levies, best, hours · `packs/restaurant/hours.js`: week · `packs/restaurant/intake.js`: now · `packs/restaurant/past.js`: fetchOld, span, much · `packs/restaurant/shelf.js`: costs · `packs/shared/pipeline.js`: summarize · `packs/store/ship.js`: month · `src/builder/07-money-settings.js`: toggleSaleRule, saleRuleRow · `src/pos/04-saving.js`: lastTouch · `src/pos/07-numbers-and-first-run.js`: keepRates · `src/pos/09-money.js`: returnedMoney · `src/pos/11-customer-lines.js`: saleParts, moneyIn, handedOver, noteSale, soldNow, keepSale, soldBefore, saleRule, saleRulesWith, saleEvents · `src/pos/14-texts.js`: notTold · `src/pos/17-backup-and-files.js`: salesCSV · `src/pos/18-drawing-the-page.js`: tipsForDay, lapsedCustomers · `src/pos/20-day-money.js`: expenseCats, dayExpenses, dayExpenseTotal, dayMoney, daySales, dayEnds, drawerCounts, saveDrawerCount, saveDrawerLine, drawerLine, overShort · `src/pos/21-office-1.js`: renderReport · `src/pos/26-hours.js`: hoursCard · `src/pos/27-team-and-safety.js`: openIncidents, ackIncident, fileIncident · `src/pos/34-floor.js`: setTableState, turnsToday, turnStats · `tools/validate-cardconnect.js`: record, report
- **`@settings`** — `facts/cards/cardpointe.js`: cardpointe, cardsFrom · `facts/core/staff.js`: setsSavedAddress, settingsRuled, settingsPinChecked · `facts/modules/cards.js`: vReaders · `facts/modules/online.js`: vMail · `facts/modules/settings.js`: partyWhy, vSet, changeNow, step, fold · `facts/modules/ship.js`: vShip · `mails/mails.js`: settingsFrom · `packs/auction/auction-sheet.html`: setup · `packs/auction/house/office.js`: form, house · `packs/restaurant/office.js`: shop · `packs/store/mail.js`: set · `packs/store/office.js`: shop · `packs/store/ship.js`: row, rest · `src/builder/07-money-settings.js`: pay, hasTender, toggleTender, toggleTip, toggleTipPool, toggleRoundUp, toggleLoyalty, setDeposit, setTimer, setCapacity, toggleDiscounts, toggleAutoText, toggleNotify, toggleSplit, toggleScan, toggleQuotes, toggleCoursing, couponList, addCoupon, removeCoupon, taxPct, setTax, taxClassNames, taxClassesEditor, toggleSaleRule, toggleTaxIncluded · `src/builder/08-staff-and-stations.js`: addStaff, staffRowsEditor, approvalsEditor, removeStaff, setWelcome · `src/pos/03-opening.js`: flowId, checkFlow, flowNotice · `src/pos/07-numbers-and-first-run.js`: applySettings, saveSettings, keepRates · `src/pos/08-settings-and-stores.js`: sharedOver, sharedSettings, shareSettings, settingsWaiting, settingsToShare, smallLogo, setFlow · `src/pos/11-customer-lines.js`: saleRule, saleRulesWith · `src/pos/15-order-steps.js`: coursingOn, courseLabel, closedOn, promiseFor · `src/pos/18-drawing-the-page.js`: applyBranding, tipPoolOn, winbackDays · `src/pos/20-day-money.js`: expenseCats, accountPayKinds · `src/pos/26-hours.js`: laborRules, isOff · `src/pos/27-team-and-safety.js`: incidentTypes · `src/pos/34-floor.js`: floorStates · `src/pos/37-boards-and-stations.js`: askWho · `src/pos/41-detail-and-print.js`: printOn · `texts/texts.js`: settingsFrom · `tools/check-shop.js`: checkFlow · `tools/restaurant-data.js`: accepted
- **`@admin`** — `facts/hub/hub.js`: stranded, watch · `src/pos/07-numbers-and-first-run.js`: applySettings, saveSettings

### Auctions, and the office that signs merchants up

- **`@auction`** — `facts/modules/lots.js`: isStr, isCents, vSet, vWithdraw, vRestore, clone, blank, step, view, fold · `facts/modules/sale.js`: vFall, step, fold, saleOf, hasPaid, checkId, shut, fall, lotOf, sellerPaid, after · `packs/auction/auction-sheet.html`: opt, addRow, readLots, setup, termsFor, groupBy, compute, esc · `packs/auction/catalog.html`: $, uid, norm, esc, loadLocal, saveLocal, newLot, lotFieldsOnly, factSet, pushLot, pushField, withdraw, renderLots, cleanLotsForExport, refreshSummary, refreshHeaderPreview, refreshExportNotes, recomputeImport, recomputeImportReportOnly, colOverrides, buildColMaps, download, saleSlug · `packs/auction/discover.html`: $, esc, closeText · `packs/auction/hibid.js`: norm, lotKey, clean, parseMoney, parseIntg, coerce, parseCSV, suggestMapping, applyMapping, fromCSV, csvCell, fmtMoney, toCSV, mergeLots, photoNames, photoPlan, validateLots · `packs/auction/house/books.js`: falls, sellerOf, goodsOf, line, whole, bill, numbers, bills, schedule, statement, sellers, sums, nextNo · `packs/auction/house/cashier.js`: now, owing · `packs/auction/house/checkin.js`: numbers · `packs/auction/house/clerk.js`: lotBy, gone, loose, sold, done, before, next, form, ready, fill, fall, change · `packs/auction/house/door.js`: waiting · `packs/auction/house/ground.js`: stay, newer · `packs/auction/house/lots.js`: results, twoPeople · `packs/auction/house/office.js`: form · `packs/auction/house/sellers.js`: find, termsWords, one · `packs/auction/site.html`: $, esc, renderBrowse, show, relatedList · `packs/auction/sitegen.js`: statusWords
- **`@feed`** — `packs/auction/catalog.html`: lotFieldsOnly, cleanLotsForExport, colOverrides, buildColMaps, saleSlug · `packs/auction/directory.js`: defaultFeedUrl, feedUrls · `packs/auction/discover.html`: $, money, loadAuthority, ingest, renderSources, render, loadFromUrls · `packs/auction/site.html`: $, money, renderBrowse, renderFeed, show, relatedList, renderRelated, dl, renderSeo · `packs/shared/feed.js`: FeedError, hostOf, buildFeed, lotProblem, deltaSince, mergeFeeds, authorize, search, toJsonLd
- **`@office`** — `packs/auction/board.html`: $, addRow, readSales, currentEstimate, recompute, business, create, register · `packs/shared/office.js`: tidyUrl, say, engine, open, release, keep, sync, beat, start, connect, disconnect, record, waiting, sendLocal · `packs/shared/submit.js`: deliver · `src/pos/20-day-money.js`: addExpense, voidExpense
- **`@crm`** — `facts/modules/merchants.js`: isStr, common, vSet, vStage, vNote, nameKey, whenOf, step, view, record, fold, factsOf · `facts/server.js`: serveOffice · `packs/auction/board.html`: create, register · `packs/auction/crm.html`: $, esc, money, toCents, load, shared, seedIfEmpty, mkRecord, addMerchant, moveMerchant, noteMerchant, attempt, renderKpis, trailLine, renderList, renderShare, renderAll · `packs/auction/pipeline.html`: current, renderSources · `packs/auction/reconcile.html`: takeBook · `packs/shared/book.js`: local, hub, setHub, load, save, has · `packs/shared/crm.js`: CrmError, at, mint, recordProblem, getRec, add, setStage, addNote, get, history, search
- **`@pipeline`** — `packs/auction/crm.html`: moveMerchant · `packs/auction/pipeline.html`: $, esc, money, lead, current, renderBar, renderKpis, renderFunnel, renderSources, renderSend, renderAll · `packs/shared/crm.js`: setStage · `packs/shared/lead.js`: LeadError, volumeProblem, normalizePartner, buildLead, markSubmitted · `packs/shared/pipeline.js`: usable, summarize, toSend · `packs/shared/submit.js`: SubmitError, slug, normalizeChannel, makeRef, registrableProblem, renderDocument, buildRegistration, deliver · `packs/shared/volume.js`: VolumeError, estimate
- **`@reconcile`** — `facts/modules/merchants.js`: nameKey · `packs/auction/reconcile.html`: $, esc, money, dollarsToCents, lead, takeBook, splitCsvLine, parseStatement, variancePct, render, verifiedSites · `packs/shared/reconcile.js`: hostOf, dayNo, nameKey, optCents, statementOK, leadOK, nonEmptyName, reconcile, isVerified · `src/pos/40-sending-an-order.js`: reconChecked, reconToggle
- **`@demo`** — `facts/cards/desk.js`: toy · `facts/cards/practice.js`: practice, bank · `facts/practice/build.js`: read, collect, server, page, build · `facts/practice/node.js`: from, concat, out, createHash, createHmac, timingSafeEqual, randomBytes, nothing, createServer, answer · `facts/practice/open.js`: secret, pretendTexts, pretendMails, practiceShop, open · `facts/practice/sale.js`: fill · `facts/practice/shelf.js`: fill · `facts/practice/shop.js`: pick, micro, fill · `facts/practice/write.js`: team, lock, dice, write · `packs/auction/crm.html`: seedIfEmpty · `packs/auction/pipeline.html`: lead · `packs/auction/reconcile.html`: lead · `packs/restaurant/practice-card.html`: at · `packs/restaurant/practice/screen.js`: pause, enter, known, start · `packs/restaurant/practice/shell.js`: ask, full, look, mark, phone, frame, shown, go, layout, draw, tabs, bar, note, stop, yes, rest, day, old, open, again, sure · `packs/restaurant/reader.js`: play · `src/pos/03-opening.js`: flowId · `src/pos/08-settings-and-stores.js`: setFlow · `tools/gen-landing.js`: demoSection

### The app itself

- **`@screen`** — `built-with-claude.html`: cur · `contact.html`: $, paint, pick · `index.html`: cur · `mails/mails.js`: status · `migrate.html`: $ · `packs/auction/auction-sheet.html`: render · `packs/auction/board.html`: $ · `packs/auction/catalog.html`: $ · `packs/auction/discover.html`: $ · `packs/auction/house/lots.js`: file · `packs/auction/house/office.js`: salePage, form, house · `packs/auction/site.html`: $ · `packs/restaurant/bill.js`: draw, look, pay · `packs/restaurant/cardform.js`: close · `packs/restaurant/giftlist.js`: word · `packs/restaurant/gifts.js`: look · `packs/restaurant/hours.js`: box · `packs/restaurant/link.js`: show · `packs/restaurant/online.js`: ring · `packs/restaurant/order.js`: draw, drawCart, drawSent, sheet, shut, payCard, done · `packs/restaurant/pay.js`: how, stillDue, after · `packs/restaurant/practice/shell.js`: mark, frame, shown, go, layout, tabs · `packs/restaurant/register.js`: sell, choose, because · `packs/restaurant/shop.js`: bars, connectPage · `packs/restaurant/typed.js`: shown, end · `packs/restaurant/week.js`: form · `packs/store/address.js`: ways, form, read · `packs/store/back.js`: sale, give · `packs/store/counter.js`: sell · `packs/store/goods.js`: show, delivery · `packs/store/office.js`: shop · `packs/store/orders.js`: ring · `packs/store/shop.js`: link, here, go, news, words, draw, drawAll, drawOne, drawBasket, drawSums, drawPay, drawOrder, typed, payCard, done · `src/builder/11-screens-1.js`: render · `src/pos/00-page.html`: bar · `src/pos/03-opening.js`: askWhose, newerScreen, flowNotice · `src/pos/04-saving.js`: downBar, saveBar · `src/pos/09-money.js`: sendBackCard · `src/pos/12-putting-right.js`: overButtons, moneyOffCard, statusWord, fixAsk, fixClose, fixBox, fixButton · `src/pos/13-card-charges.js`: cardBox · `src/pos/16-log-and-attention.js`: attentionCard · `src/pos/19-managers-yes.js`: withApproval, eachOrder, nobodyAsks, hubWaits, yesClose · `src/pos/21-office-1.js`: renderReport · `src/pos/26-hours.js`: hoursBox, signCard, hoursCard · `src/pos/27-team-and-safety.js`: teamCard, helpNow, onlyHere · `src/pos/31-time-clock-screen.js`: renderTimeclock · `src/pos/32-bookings.js`: renderBooking · `src/pos/33-route-and-kitchen.js`: renderRoute, renderKDS · `src/pos/34-floor.js`: renderFloor · `src/pos/35-schedule.js`: renderSchedule · `src/pos/36-worker-page.js`: renderWorker · `src/pos/37-boards-and-stations.js`: renderBoard, renderTracker, renderPicker · `src/pos/39-taking-an-order.js`: renderIntake · `src/pos/40-sending-an-order.js`: renderPipeline · `src/pos/41-detail-and-print.js`: renderDetail · `src/pos/42-checkout-1.js`: renderCheckout
- **`@nav`** — `migrate.html`: renderTabs, switchEntity · `packs/auction/site.html`: show · `src/builder/06-guided.js`: selectStation, selectItem · `src/builder/10-download.js`: buildAndShow · `src/pos/18-drawing-the-page.js`: render
- **`@render`** — `built-with-claude.html`: paint · `facts/modules/asks.js`: how, oclock, hours · `facts/modules/gifts.js`: shown · `facts/modules/goods.js`: nameOf · `facts/modules/menutext.js`: dollars, answer, question, choicesText, hoursText, dishLine, write · `facts/modules/paper.js`: title, label, money, gratuity, hour · `facts/news.js`: letter, page, fresh · `facts/practice/build.js`: page · `facts/print/escpos.js`: wrap, bytes · `facts/print/hub.js`: around · `facts/station/views.js`: make, memo, logFold, followMaintSoon, memoCheck, freshTop · `facts/store.js`: esc, one · `index.html`: paint · `mails/smtp.js`: word, printable, compose · `migrate.html`: money, esc, renderTabs, buildMapSelects, renderResult · `packs/auction/auction-sheet.html`: opt, line, money, esc · `packs/auction/board.html`: money, recompute · `packs/auction/catalog.html`: esc, status, centsToDollars, render, renderLots, refreshSummary, refreshHeaderPreview, buildImpMaps, buildColMaps · `packs/auction/crm.html`: esc, renderKpis, trailLine, renderList, renderShare, renderAll · `packs/auction/directory.js`: escHtml, renderCrossLinks · `packs/auction/discover.html`: esc, money, closeText, renderSources · `packs/auction/house/cashier.js`: payLine, owing · `packs/auction/house/door.js`: waiting · `packs/auction/house/sellers.js`: termsWords, one · `packs/auction/house/sheets.js`: head, whom, tr · `packs/auction/pipeline.html`: esc, renderBar, renderKpis, renderFunnel, renderSources, renderSend, renderAll · `packs/auction/reconcile.html`: esc, render · `packs/auction/site.html`: esc, money, renderFeed, renderRelated, renderSeo · `packs/auction/sitegen.js`: escHtml, escXml, money, clip, renderLotPage, renderIndexPage · `packs/restaurant/bill.js`: esc, draw · `packs/restaurant/cardform.js`: money · `packs/restaurant/day.js`: row, levies, best, hours, drawers · `packs/restaurant/deals.js`: hour, field · `packs/restaurant/floor.js`: map, rooms, drawn · `packs/restaurant/giftlist.js`: day, said, much · `packs/restaurant/gifts.js`: field, why, toy, hands · `packs/restaurant/hours.js`: told · `packs/restaurant/intake.js`: field, measures, came · `packs/restaurant/lists.js`: found · `packs/restaurant/me.js`: words, canWords · `packs/restaurant/office.js`: menu, team, shop · `packs/restaurant/online.js`: dishes, link · `packs/restaurant/order.js`: esc, words, list · `packs/restaurant/pay.js`: bills · `packs/restaurant/practice/shell.js`: layout, draw, tabs, bar, rest, old · `packs/restaurant/printers.js`: bar, WAIT · `packs/restaurant/qr.js`: hard, cells, draw · `packs/restaurant/reader.js`: play, say · `packs/restaurant/recipes.js`: useRow · `packs/restaurant/register.js`: lineRow, foot, onIt, extras · `packs/restaurant/shelf.js`: buy · `packs/restaurant/slips.js`: hour, one · `packs/restaurant/taxes.js`: rate · `packs/restaurant/tips.js`: line · `packs/restaurant/typed.js`: line, plain · `packs/restaurant/week.js`: chip, yesNo · `packs/shared/office.js`: say · `packs/shared/submit.js`: money, dateOnly · `packs/shared/volume.js`: fmt · `packs/store/address.js`: money, within, states, ways, follow · `packs/store/back.js`: worth · `packs/store/counter.js`: tile · `packs/store/goods.js`: again · `packs/store/orders.js`: whyNot, ago, things, lies, state, link · `packs/store/ship.js`: lines, row · `packs/store/shop.js`: esc, src, draw · `src/builder/01-small-helpers.js`: h · `src/builder/05-your-data.js`: flashB, flashItems, escD, dataBuildMaps, dataRenderResult, dataRefreshTabs · `src/builder/06-guided.js`: flowPreview · `src/builder/07-money-settings.js`: taxClassesEditor, taxZonesEditor, saleRuleRow · `src/builder/08-staff-and-stations.js`: staffRowsEditor, approvalsEditor, floorDesigner, stationEditor · `src/builder/09-items-and-guide.js`: itemEditor · `src/pos/04-saving.js`: drawSoon, typingNow · `src/pos/08-settings-and-stores.js`: storeChip, tableChip · `src/pos/12-putting-right.js`: whoseChip, flagChips · `src/pos/14-texts.js`: textWords · `src/pos/15-order-steps.js`: fmtDur, clockChip, money, timeOf, flash · `src/pos/18-drawing-the-page.js`: hexToRgb, readableInk, applyBranding, connectNotice, render · `src/pos/20-day-money.js`: overShort · `src/pos/28-facts-connection.js`: factsEsc, factsViews · `src/pos/29-facts-team.js`: stationStatus, stationTeam, renderFactsTeam, stationGate · `src/pos/32-bookings.js`: kdsChip · `src/pos/38-who-is-it-for.js`: renderCustomerPick, renderCustomerBar · `src/pos/39-taking-an-order.js`: configPanel · `src/pos/40-sending-an-order.js`: tagChip, bagChip · `src/pos/41-detail-and-print.js`: receiptPanel · `tools/code-index.js`: cell, at, mapText, indexText · `tools/gen-landing.js`: extraSection, demoSection, stepsSection, moreSection, faqSection, page · `tools/validate-cardconnect.js`: pad
- **`@input`** — `facts/core/staff.js`: pinText · `packs/auction/auction-sheet.html`: addRow, readLots · `packs/auction/board.html`: addRow, business · `packs/auction/catalog.html`: renderLots · `packs/auction/house/clerk.js`: form, ready, fill · `packs/restaurant/floor.js`: drop · `packs/restaurant/intake.js`: sure, each, arrived · `packs/restaurant/order.js`: ticked · `packs/restaurant/register.js`: typed · `packs/store/address.js`: read · `packs/store/goods.js`: typed, heldN · `src/builder/08-staff-and-stations.js`: floorDesigner · `src/builder/11-screens-1.js`: oninput
- **`@scan`** — `src/builder/07-money-settings.js`: toggleScan
- **`@search`** — `facts/modules/goods.js`: byCode, search, find · `packs/auction/catalog.html`: norm · `packs/auction/crm.html`: $, renderList · `packs/auction/discover.html`: ingest, render, loadFromUrls · `packs/auction/house/clerk.js`: lotBy · `packs/auction/pipeline.html`: $ · `packs/auction/reconcile.html`: $ · `packs/shared/crm.js`: getRec, get, search · `packs/shared/feed.js`: search · `packs/store/shop.js`: drawAll · `src/pos/40-sending-an-order.js`: unitHistory · `tools/code-index.js`: keywords, find
- **`@startup`** — `facts/hub/buildwatch.js`: buildVerdict · `facts/hub/hub.js`: buildNote · `facts/past.js`: finish, settle · `facts/practice/keep.js`: load · `facts/practice/open.js`: practiceShop, open · `facts/server.js`: freshCopy · `packs/auction/catalog.html`: loadBundle · `packs/restaurant/offline.js`: keep, given · `packs/restaurant/practice/screen.js`: start · `packs/restaurant/practice/shell.js`: open · `packs/restaurant/shop.js`: boot · `packs/restaurant/sw.js`: fetchAll, newestPage, open · `packs/shared/office.js`: engine, start · `src/builder/06-guided.js`: startGuide · `src/pos/03-opening.js`: otherShops, askWhose, newerScreen, flowNotice · `src/pos/04-saving.js`: hubCode · `src/pos/07-numbers-and-first-run.js`: seedFirstRun · `src/pos/17-backup-and-files.js`: setupInstall · `src/pos/28-facts-connection.js`: factsWanted, factsBoot · `src/pos/37-boards-and-stations.js`: renderPicker · `tools/restaurant-data.js`: main
- **`@media`** — `facts/modules/menu.js`: isPhoto · `facts/server.js`: photoIn · `facts/store.js`: kindOf, photoDoor · `hub.js`: blobStore, walkBlobs, blobGuard · `migrate.html`: download · `packs/auction/catalog.html`: refreshExportNotes, download · `packs/auction/hibid.js`: photoNames, photoPlan · `packs/auction/site.html`: dl · `packs/store/shop.js`: src · `src/builder/01-small-helpers.js`: fileToText · `src/builder/10-download.js`: blobUrl · `tools/copy-shop.js`: pictures
- **`@validate`** — `contact.html`: missing · `facts/modules/asks.js`: text, isId, isCents, only, options, many, choices, clockOf, minute, days, zone, levies, isPpm, alike · `facts/modules/board.js`: text, isId, only, vReport, vSeen, vBooking, share · `facts/modules/cards.js`: isCents, only, on, vAsk, vBack, vNow, vTook, vReaders, isLink, vWeb · `facts/modules/checks.js`: ids, parts, vOpen, vSet, vItem, vAge, vLine, vLines, vWhy, vDeal, vParty, vHold, vMove, vPay, vTip, vTake, vRefund, vReturn, on, back · `facts/modules/floor.js`: isId, vSet · `facts/modules/gifts.js`: isId, shape, vBring, luhn · `facts/modules/menu.js`: isPhoto, vSet, parts, vList, vShort, vOut, vAdd · `facts/modules/menutext.js`: sound · `facts/modules/merchants.js`: isStr, common, vSet, vStage, vNote · `facts/modules/online.js`: isId, isMail, vMail, vSet, vPause, vOrder, vAnswer · `facts/modules/past.js`: isId, vCut · `facts/modules/print.js`: isId, inside, vPrinter, vAsk, vDone · `facts/modules/sale.js`: isId, day, isNo, part, steps, shape, may, vFall, after, vPay · `facts/modules/schedule.js`: isAt, isSeen, vSet, names, answer, vPublish, vCan · `facts/modules/settings.js`: partyPart, partyWhy, vSet, changeNow · `facts/modules/ship.js`: isState, fits, stateOf, vShip, vTo, vSent · `facts/modules/stock.js`: isAmount, maybe, vSet, lines, vRecipe, vGot, vCount, vWaste · `facts/modules/till.js`: isId, shape, id · `facts/modules/timeclock.js`: isMs, vSigned, vFix, vRate · `facts/modules/tips.js`: isId, vRule, vLines, vDay · `facts/online.js`: dish · `facts/pay.js`: card · `facts/print/escpos.js`: clean, lacks · `facts/store.js`: kindOf · `hub-guard.js`: isOrder, damaged · `hub-notices.js`: text · `hub.js`: shapeGuard, stampSanitize, blobGuard, knows · `migrate.html`: renderResult · `packs/auction/board.html`: create · `packs/auction/catalog.html`: toCents, factSet, refreshSummary, refreshExportNotes · `packs/auction/directory.js`: isStr, isHttpUrl, validateDirectory · `packs/auction/discover.html`: loadAuthority · `packs/auction/hibid.js`: validateLots · `packs/auction/sitegen.js`: isStr, isHttpUrl · `packs/shared/crm.js`: isStr, nonEmpty, isInt, recordProblem · `packs/shared/feed.js`: isStr, isHttpUrl, isInt, validateFeed, lotProblem · `packs/shared/import.js`: applyMapping · `packs/shared/lead.js`: isStr, nonEmpty, isHttpUrl, isEmail, isInt, volumeProblem, validateLead · `packs/shared/pipeline.js`: isInt, isStr, usable · `packs/shared/reconcile.js`: isInt, isStr, statementOK, leadOK, nonEmptyName, nonEmpty · `packs/shared/submit.js`: isStr, nonEmpty, isInt, registrableProblem · `packs/shared/volume.js`: isInt, isNum · `payments/pay-server.js`: mayRefund, badMoney · `src/builder/07-money-settings.js`: taxPct · `src/builder/08-staff-and-stations.js`: samePin · `src/builder/10-download.js`: jsonInScript, openShopFile · `src/pos/03-opening.js`: checkFlow, flowNotice · `src/pos/04-saving.js`: oldOrders · `src/pos/09-money.js`: lineAge, orderAgeReq · `src/pos/10-refunds.js`: refundBlocked · `src/pos/11-customer-lines.js`: moneyOff · `src/pos/12-putting-right.js`: canMove · `src/pos/13-card-charges.js`: machineYes · `src/pos/17-backup-and-files.js`: backupSays, restoreBackup · `src/pos/19-managers-yes.js`: bigOk · `src/pos/32-bookings.js`: bumpStops · `src/pos/42-checkout-1.js`: tillTapped · `texts/texts.js`: send · `tools/check-shop.js`: checkFlow, checkShop · `tools/code-index.js`: problems, staleness · `tools/parts.js`: whole, changed
- **`@parse`** — `contact.html`: val · `facts/modules/gifts.js`: clean, readList · `facts/modules/goods.js`: plain · `facts/modules/menutext.js`: tight, cents, questionFrom, choicesFrom, hoursFrom, twoPrices, sized, dishFrom, cells, table, read · `facts/modules/ship.js`: typed · `hub.js`: readBody · `mails/smtp.js`: oneLine · `migrate.html`: recomputeFromText, csvCell, toCsv · `packs/auction/auction-sheet.html`: dollarsToCents, pctToBp, pctToMilli, readLots, setup · `packs/auction/board.html`: readSales · `packs/auction/catalog.html`: recomputeImport · `packs/auction/directory.js`: hostOf, trimEnd, sitesOf · `packs/auction/hibid.js`: norm, lotKey, clean, parseMoney, parseIntg, coerce, parseCSV, csvCell · `packs/auction/house/lots.js`: c, results · `packs/auction/reconcile.html`: splitCsvLine, parseStatement · `packs/auction/sitegen.js`: slug, trimEnd, absUrl, iso · `packs/restaurant/amounts.js`: unitOf, number · `packs/restaurant/cardform.js`: heard, cents · `packs/restaurant/gifts.js`: find · `packs/restaurant/hours.js`: field · `packs/restaurant/intake.js`: typed · `packs/restaurant/online.js`: link · `packs/restaurant/qr.js`: mul, repair, pack · `packs/shared/book.js`: read · `packs/shared/feed.js`: hostOf · `packs/shared/import.js`: norm, clean, digits, parseMoney, parseIntg, parseBool, coerce, parseCSV, suggestMapping, w · `packs/shared/reconcile.js`: hostOf, nameKey · `packs/shared/submit.js`: slug · `packs/store/goods.js`: whole · `packs/store/import.js`: plain, columns, words, plainly, price, yes, wooed, fields · `packs/store/ship.js`: ppm · `payments/pay-server.js`: centsOf, normalize, readAnswer, readBody · `src/builder/05-your-data.js`: escD, dataRecompute · `src/pos/17-backup-and-files.js`: csvParse, readAmount · `src/pos/18-drawing-the-page.js`: hexToRgb · `src/pos/35-schedule.js`: parseHM · `texts/texts.js`: e164, plain, soundsLikeStop · `tools/code-index.js`: readLabel, fileLabel, functionsIn, doorsIn · `tools/parts.js`: take · `tools/stop-list.js`: numbersIn

### Making a POS, and the public site

- **`@builder`** — `src/builder/01-small-helpers.js`: h, uid · `src/builder/05-your-data.js`: flashB, chooseTrade, HI · `src/builder/06-guided.js`: enabledCount · `src/builder/08-staff-and-stations.js`: addStation, moveStation, floorTables, addTable, removeTable · `src/builder/09-items-and-guide.js`: addItem, removeItem, genClaudeMd · `src/builder/10-download.js`: jsonInScript, assemble, openShopFile, blobUrl, buildAndShow · `src/builder/11-screens-1.js`: render · `tools/sample-shop.js`: sampleShop
- **`@wizard`** — `src/builder/06-guided.js`: startGuide, guideTrade, ensureStation, dropStation, guideTeam, guideFinish · `src/builder/11-screens-1.js`: render
- **`@build`** — `contact.html`: write · `packs/auction/directory.js`: buildDirectory · `packs/auction/sitegen.js`: generate · `packs/shared/feed.js`: buildFeed · `packs/shared/lead.js`: buildLead · `src/builder/10-download.js`: scrambled, assemble · `tools/check-shop.js`: checkShop · `tools/parts.js`: text, write, sum, pieces, join, book, note, whole, changed, BOTH, build, take · `tools/version.js`: stop, above
- **`@template`** — `src/builder/05-your-data.js`: chooseTrade · `src/builder/06-guided.js`: guideTrade · `src/builder/09-items-and-guide.js`: genClaudeMd
- **`@import`** — `facts/modules/gifts.js`: vBring, readList · `facts/modules/menutext.js`: tight, cells, table, read, plan, sound, dishLine, once, write · `facts/modules/merchants.js`: factsOf · `hub.js`: counted, startOf · `migrate.html`: $, esc, renderTabs, switchEntity, recomputeFromText, buildMapSelects, renderResult, csvCell, toCsv, buildBundle, download · `packs/auction/catalog.html`: recomputeImport, buildImpMaps, recomputeImportReportOnly · `packs/auction/hibid.js`: suggestMapping, applyMapping, fromCSV, toCSV · `packs/auction/house/lots.js`: file, results, twoPeople · `packs/shared/import.js`: norm, clean, digits, parseMoney, parseIntg, parseBool, coerce, parseCSV, suggestMapping, samePerson, w, dedupeKey, applyMapping, importCSV · `packs/shared/office.js`: waiting, sendLocal · `packs/store/import.js`: plain, columns, words, plainly, price, yes, wooed, fields, here · `src/builder/01-small-helpers.js`: fileToText · `src/builder/05-your-data.js`: importItemsCSV, flashItems, HI, dataRecompute, dataBuildMaps, dataRenderResult, dataRefreshTabs, applyImportedData · `src/builder/10-download.js`: openShopFile · `src/builder/11-screens-1.js`: oninput · `src/pos/04-saving.js`: samePerson · `src/pos/06-joining-copies.js`: counted, startOf · `src/pos/07-numbers-and-first-run.js`: seedFirstRun · `src/pos/11-customer-lines.js`: custStart · `src/pos/17-backup-and-files.js`: csvParse, readAmount, importCustomersCSV · `tools/import-facts.js`: importFrom
- **`@website`** — `built-with-claude.html`: cur, paint · `contact.html`: $, val, cards, paint, missing, write, pick · `index.html`: cur, paint · `packs/auction/directory.js`: DirectoryError, hostOf, defaultFeedUrl, buildDirectory, sitesOf, feedUrls, relatedTo · `packs/auction/site.html`: renderBrowse, renderRelated, dl, renderSeo · `packs/auction/sitegen.js`: escHtml, escXml, jsonLd, slug, lotPath, absUrl, statusWords, lotJsonLd, breadcrumbJsonLd, relatedFooter, renderLotPage, renderIndexPage, renderSitemap, renderRobots, generate, renderLotPageWith, renderIndexPageWith, renderSitemapWith · `tools/gen-landing.js`: faqLd, ld, page · `tools/indexnow.js`: send
- **`@seo`** — `packs/auction/site.html`: renderBrowse, relatedList, renderRelated, renderSeo · `packs/auction/sitegen.js`: jsonLd, lotJsonLd, breadcrumbJsonLd, renderSitemap, renderRobots, renderSitemapWith · `packs/shared/feed.js`: toJsonLd · `tools/gen-landing.js`: faqLd, ld · `tools/indexnow.js`: urlsToSend, send

### The computer it runs on

- **`@station`** — `facts/aggregates/timeclock.js`: storeByName, plantByName, plantHomeAt · `facts/bundle.js`: resolveAll, build, assemble · `facts/core/hlc.js`: makeClock · `facts/core/log.js`: mine, lastOf · `facts/core/station.js`: hostMono, makeStation, validMs, noteFailure, mono, halt, rehalt, loadAccessNow, saveAccessNow, leaseFresh, takeLease, renewLease, sameLease, mine, rebuildVersions, noteVersion, clockWrongWords, stampAheadWords, refusedLast, withTile, auditSlice · `facts/hub/hub.js`: goodStationId, activeDevices, rescueOver, enroll, revoke, enrolled, bandOf, stationTrust, stranded, noteClock, pullInfo, scopeNote, scopeOf, eventsOf, stationsKnown, stationCounts, watch · `facts/modules/checks.js`: kitchen, live · `facts/modules/paper.js`: due · `facts/modules/past.js`: idOf · `facts/modules/print.js`: waited, earlier, stations, waits · `facts/modules/refused.js`: list, once · `facts/practice/keep.js`: more · `facts/print/hub.js`: keep, printHub, maybe, next, work · `facts/server.js`: pastDoor · `facts/store/browser.js`: openBrowserStore, lastFlush · `facts/sync/http.js`: attach · `facts/sync/sync.js`: attach, detach · `packs/auction/catalog.html`: start · `packs/auction/house/ground.js`: stay, newer · `packs/restaurant/day.js`: mine · `packs/restaurant/offline.js`: given, old · `packs/restaurant/online.js`: said · `packs/restaurant/paper.js`: had, keep, due, look · `packs/restaurant/past.js`: ask, behind, due · `packs/restaurant/practice/screen.js`: start · `packs/restaurant/printers.js`: makes, orphans, look · `packs/restaurant/register.js`: nextNo · `packs/restaurant/shop.js`: connectPage, boot · `packs/restaurant/sw.js`: open · `src/builder/06-guided.js`: ensureStation, dropStation, flowPreview, selectStation · `src/builder/08-staff-and-stations.js`: addStation, removeStation, moveStation, stationEditor · `src/pos/01-crash-reporter.js`: where · `src/pos/02-demo-shops.js`: enabledModules, stageOf · `src/pos/03-opening.js`: skey · `src/pos/08-settings-and-stores.js`: boundStation, bindStation, unbind, homeStore, setStore · `src/pos/15-order-steps.js`: lineComplete, allComplete, courseReleased, fireNextCourse, linesAtStation, afterChange · `src/pos/18-drawing-the-page.js`: render · `src/pos/28-facts-connection.js`: factsStop, factsBoot, factsDisconnect · `src/pos/37-boards-and-stations.js`: renderPicker · `tools/restaurant-data.js`: carry, keyOk
- **`@shell`** — `facts/server.js`: close
- **`@install`** — `src/pos/17-backup-and-files.js`: setupInstall
- **`@deploy`** — `facts/core/station.js`: reconcileRegistry · `tools/mail-account.js`: asker, write, main · `tools/try-version.js`: opt, freePort, tryOut
- **`@watchdog`** — `facts/aggregates/staff.js`: outrankedAlert · `facts/hub/hub.js`: callerOf, stationCounts · `facts/modules/board.js`: share · `facts/modules/define.js`: alertOf · `facts/modules/staff.js`: outrankedTell · `hub-notices.js`: ours, openNotices, add, open, rested, done, show · `hub.js`: waits, settledNow, nightly, wellbeing · `mails/mails.js`: tellOnce · `src/pos/16-log-and-attention.js`: attentionList, attentionCard, attentionDone · `texts/texts.js`: tellOnce
- **`@chrome`** — `tools/try-flow.js`: findChromium
- **`@backup`** — `backup-verify.js`: newestBackup, verifyBackup, readStatus, writeStatus · `backup.js`: encrypt, decrypt, readHeader · `facts/hub/hub.js`: takeNewEpoch, restamp, rewindCheck, reseed · `facts/hub/sqlite-store.js`: copyTo, rawRange · `facts/past.js`: mine, read · `facts/server.js`: freshCopy · `hub-notices.js`: show, copied · `hub.js`: startOver, nightly, holds · `packs/restaurant/typed.js`: other · `src/pos/03-opening.js`: rebuildFromMirror · `src/pos/16-log-and-attention.js`: attentionList · `src/pos/17-backup-and-files.js`: backupJSON, backupSays, restoreBackup · `tools/copy-shop.js`: hash, list, entriesOf, lastCopy, oldChecks, pictures, copyShop · `tools/restaurant-data.js`: accepted, look, late, copies, stage, carry, plan, clear, mend, undo, held, put, away
- **`@agent`** — `src/pos/41-detail-and-print.js`: printHook, printDoc

## By file

### backup-verify.js

| Function | What it does | Keywords |
|---|---|---|
| `newestBackup` | the most recent snapshot in a folder, or null | `@backup` |
| `verifyBackup` | restore a snapshot in memory and judge it: age, records lost against the live shop, broken rules; null means it never ran | `@backup` `@audit` |
| `readStatus` | the last result; with none on file it says never run, not a green tick | `@backup` `@report` |
| `writeStatus` | keep the result beside the backups for a screen to show | `@backup` `@report` |

### backup.js

| Function | What it does | Keywords |
|---|---|---|
| `encrypt` | zip and lock the data under a passphrase; the header carries everything needed to open it except the passphrase | `@backup` |
| `decrypt` | open a snapshot; throws on a wrong passphrase or any changed byte, so a bad copy is never handed back | `@backup` `@error` |
| `readHeader` | read a backup's header without the passphrase (backup-verify uses this for age/metadata) | `@backup` |

### built-with-claude.html

| Function | What it does | Keywords |
|---|---|---|
| `cur` | the theme in effect: the visitor's saved choice first, then their device setting, else dark | `@website` `@screen` |
| `paint` | sets the theme button's picture and spoken label to the theme it will switch to | `@website` `@render` |

### check-invariants.js

| Function | What it does | Keywords |
|---|---|---|
| `checkInvariants` | every record that breaks a structural rule; it checks what goes INTO the money math and never recomputes a total | `@invariant` `@audit` |
| `checkMoney` | does the money add up: what was paid on each finished order against the least and the most it can come to, what was given back against what was paid, and each account against its own lines | `@invariant` `@money` `@audit` |

### contact.html

| Function | What it does | Keywords |
|---|---|---|
| `$` | one element of the page by its id | `@website` `@screen` |
| `val` | what was typed in a box, on one line and trimmed, so a pasted line break cannot fake another line of the email | `@website` `@parse` |
| `cards` | true while the question is about card processing | `@website` |
| `paint` | shows the card-processing questions only when they apply | `@website` `@screen` |
| `missing` | the first thing missing, as [box, words], or null; the sharing box may stay unticked, and the email then says "Not yet" | `@website` `@validate` |
| `write` | the email's subject and its lines; blank answers are left out, and a card question states the sharing answer either way | `@website` `@build` |
| `pick` | selects the message, for a browser that will not copy it by itself | `@website` `@screen` |

### facts/aggregates/staff.js

| Function | What it does | Keywords |
|---|---|---|
| `isStr` | a staff fact's required text: non-empty and no longer than max (64 unless told) | `@employee` `@fact` |
| `permsErr` | a person's own permissions: only abilities the rules know, each true or false | `@employee` `@permission` `@fact` |
| `pinErr` | a PIN as the log keeps it: {salt, hash}, or (E65, 9/25 — widened, never tightened) {salt, hash, iter} with the rounds it was made at, from the old cost up to PIN_ITER_MAX so no record can make a PIN box… | `@employee` `@permission` `@fact` |
| `step` | one fact: the role lists set whole, a refusal written down, or a person changed field by field (a cleared PIN stays cleared) | `@employee` `@permission` `@fold` |
| `view` | the people in the order first seen, the role lists, the refusals; a note (fresh each time) when no active owner is left | `@employee` `@permission` `@owner` `@fold` |
| `fold` | each person field by field (latest wins; a cleared PIN stays cleared), the role lists, the refused PINs; a note when no active owner is left | `@employee` `@permission` `@fold` |
| `emp` | one person by id from the staff fold, or null | `@employee` |
| `outranked` | what a staff change will NOT decide, because a change dated later in the one order already does: [{field, by: that fact}] — an employee.set's PIN, on/off, role or permissions, or a staff.roles's lists; []… | `@employee` `@permission` `@fold` |
| `outrankedAlert` | 11/2 (a Custom POS skeptic, round 2): the hub's word on a staff change that a change dated later already decides (outranked) — null, or the alert | `@permission` `@employee` `@hub` `@watchdog` |
| `sameText` | a value as text with every object's keys in order, so {a, b} and {b, a} read the same (perms, role lists, a PIN record) | `@employee` `@fold` |

### facts/aggregates/timeclock.js

| Function | What it does | Keywords |
|---|---|---|
| `isClose` | is this fact a close: a punch out, the system's autoclose, a manager's edit | `@timeclock` `@fold` |
| `closeTime` | when a close says its shift ended: an edit's out, anything else's at | `@timeclock` `@fold` |
| `effective` | a shift's current close: the highest rank; among equals, the LATER stamp in the one order (never push order) | `@timeclock` `@fold` |
| `byStart` | two shifts by when they began (a stable sort keeps the order they were made among equals) | `@timeclock` `@fold` |
| `byKey` | two places in an employee's order by start: when the shift began, then the fact that made it | `@timeclock` `@fold` |
| `keyAt` | where a place sits (or would sit) in an employee's order by start (binary search) | `@timeclock` `@fold` |
| `placeOf` | where the shift made by fact number q sits in the shop's list (binary search: the list is in the order made) | `@timeclock` `@fold` |
| `byWhen` | which of two moments an open shift changed hands came later: the loop (by fact), the voids, the orphan passes (by pass, then fact) | `@timeclock` `@fold` |
| `runsPast` | does a shift (open: never ended) run past the moment the next one began? | `@timeclock` `@fold` |
| `flag` | a shift (by the fact that made it) in or out of one of the answer's lists: disputed, invalid, suspect | `@timeclock` `@fold` |
| `empState` | one employee's share of the fold: their facts in the one order as plain columns (kept so they alone can be replayed), their shifts and what the punches read (the open shift and since which fact, each in's… | `@timeclock` `@fold` |
| `keepFact` | a fact kept in its employee's columns: what the fold reads of it and nothing else (its stamp as three numbers when it is the usual {t, c, id}); returns its place | `@timeclock` `@fold` `@fact` |
| `factOf` | a kept fact as the fold's rules read it (for a replay and the closes waiting on a shift): id, type, payload, stamp, station, actor | `@timeclock` `@fold` `@fact` |
| `openOf` | an employee's shifts that are open now, in the order they were made (a shift never reopens, so the list is pruned as it is read): a clock-out costs that person's open shifts, never every shift ever (audit… | `@timeclock` `@fold` |
| `voidedSoFar` | has a void read so far named this shift? (a shift is never un-voided) | `@timeclock` `@fold` |
| `fileShift` | a new shift, filed under its employee with the fact that made it, and (outside a replay) at the end of the shop's list | `@timeclock` `@fold` |
| `settle` | a shift after a close: its current close decides out and status; the open shift closed hands over to the latest still open; disputed and out-before-in marked | `@timeclock` `@fold` |
| `guessedFits` | the shifts the system closed that a punch at `at` fits (in &lt;= at &lt; the guess), in the order they were made: read from the employee's autoclosed shifts, never every shift (ov: the orphan passes' copies stand… | `@timeclock` `@fold` |
| `target` | which shift a close belongs to: the in it names (the opener OR an extra tap), else the latest open shift that began before it (a close cannot precede the in it closes), else for a HUMAN punch the latest… | `@timeclock` `@fold` |
| `applyClose` | a close put on its shift (an edit on the shift it names, a punch or an autoclose on its target); false when it fits no shift yet | `@timeclock` `@fold` |
| `fitsOpen` | does this close fit the employee's OPEN shift, and did it happen no later than `before`? | `@timeclock` `@fold` |
| `attachOrphansTo` | before a second in is demoted to an extra tap, the open shift gets every close already seen that fits it (an orphan).. | `@timeclock` `@fold` |
| `closeAhead` | ...and every close still AHEAD in the order that fits it (a tablet a day ahead, a counter whose clock reset): applied now, skipped later | `@timeclock` `@fold` |
| `processAt` | one of the employee's facts (e, kept at k) through the fold's rules (the old loop's body): an in opens a shift or, only by evidence, is an extra tap (a demotion and a rewound start written down, for a later… | `@timeclock` `@fold` |
| `reopens` | would this close, had it been known then, have been applied AHEAD at an earlier in of this employee (it fits the shift that in was demoted onto and happened no later than it)? Then that in decided wrong | `@timeclock` `@fold` |
| `replayEmp` | one employee folded again from their own first fact, because a later close overturned what an earlier in decided: their shifts rebuilt, put back in the shop's list where each was made, their answer worked… | `@timeclock` `@fold` |
| `ovOwn` | a copy of a working shift for the orphan passes (its closes and edits its own), one per shift per answer | `@timeclock` `@fold` |
| `ovTarget` | the shift a close belongs to in the orphan passes, read through their copies (target's rules exactly) | `@timeclock` `@fold` |
| `ovSettle` | a copy settled as settle() settles a working shift; the open shift (o.open) hands over, and o.t says when | `@timeclock` `@fold` |
| `ovApply` | a close tried again in the orphan passes (an out that sorted before its in attaches now), on copies: an edit on the shift it names, a punch or an autoclose on its target | `@timeclock` `@fold` |
| `answer` | the employee's share of the answer after a fact (the old passes after the loop, for one person): the voids applied (a voided open shift hands over to the latest one still open and not voided), the closes… | `@timeclock` `@fold` |
| `step` | one fact: kept under its employee; a close that names a rewound in, or overturns a demotion, replays that employee (rare, and only them); anything else goes through the fold's rules once and the employee's… | `@timeclock` `@fold` |
| `view` | the answer as fold() has always given it: every shift in the order made, who is open (in the order the old fold's map gained them), the disputes, invalid and suspect shifts, the orphans — laid out from what… | `@timeclock` `@fold` |
| `fold` | the shifts from every punch in the one order: a close finds the shift it names or the open one it fits, a second in is an extra tap only by evidence, a close that fits nothing stays an orphan; voids kept… | `@timeclock` `@fold` |
| `openShiftId` | the id of the shift an employee has open now, or null when they are off the clock | `@timeclock` |
| `sinceStart` | the first moment of a "since" day (YYYY-MM-DD) on the shop's clock; no day: since always | `@timeclock` `@store` |
| `storeInForce` | the setting in force at moment t from a list of settings in the one order: each rules from its since day (none: always) and replaces every later-starting one before it; null when none rules then | `@timeclock` `@store` |
| `storeByName` | §1060: the store a station's NAME names, '' for none: a name that says "phone" (any case) names none; else the store whose name, letters and digits only, is 4 or more long and found in the station's name,… | `@timeclock` `@store` `@station` |
| `plantByName` | §1060 fix round 1 (N3; the old Devices card ticked "the plant" for these names, and the owner chose "name decides"): whether a station's NAME says it is the plant — "assembl" or "plant", any case (Assembly,… | `@timeclock` `@store` `@station` |
| `plantHomeAt` | §1060 fix round 1 (N3): the store the saved plant home in force at moment t stands in — exactly one store among them, else '' (none saved, or plant homes in two stores: no guess). stationCfg: the price… | `@timeclock` `@store` `@station` |
| `mainOf` | §1058 rule 2: the store a person's own hours go to at moment t — their MAIN STORE saved and in force then (§1060 fix round 3: picked by an owner on their staff form), '' when none | `@timeclock` `@store` `@employee` |
| `shiftStore` | §1058: the store a shift's hours belong to — {store ('' when none yet), plant (clocked in at the plant's station), why: moved \| station \| name \| main \| none, station; plantHome: true when a plant name's… | `@timeclock` `@store` `@payroll` |
| `storeRules` | §1060: the rules over what one side holds, ready to file the pay run's clock — {storeOf(entry) → shiftStore's answer, mainAt(employee, t) → the store their holiday, vacation and payout hours go to then (''… | `@timeclock` `@store` `@payroll` |
| `detectConflicts` | what the hub alerts on: two human punches that disagree, an invalid or suspect shift, a human punch still fitting no shift six hours on | `@timeclock` `@fold` |

### facts/bundle.js

| Function | What it does | Keywords |
|---|---|---|
| `resolveAll` | each module's requires, resolved: spec → module key; throws on anything the bundle cannot serve | `@fact` `@station` |
| `build` | the bundle's text (opts.extra: more modules by key, for the proofs) | `@fact` `@station` |
| `assemble` | the bundle's wrapper around its modules (gate: the build's own test copy also hands out its loader) | `@fact` `@station` |

### facts/cards/cardpointe.js

| Function | What it does | Keywords |
|---|---|---|
| `call` | one call, always answered: {status, json, headers}, and status 0 when nobody did or the answer was cut off | `@card` |
| `cents` | "12.34" as whole cents, or null | `@card` `@money` |
| `dollars` | cents as the gateway writes them, and which brand a card's first digit means | `@card` `@money` |
| `face` | what may be kept of a card: the brand and the last four digits | `@card` |
| `cardpointe` | cfg: {site, mid, user, pass, live, terminalHost, terminalKey, terminals: {reader: serial number}}, with gateway (a host) for the proofs | `@card` `@settings` |
| `session` | the key of a session with one terminal, kept until it runs out or the terminal does not know it any more | `@card` |
| `read` | one answer of the card company in the desk's words | `@card` `@money` |
| `look` | what the gateway has under an order number | `@card` `@audit` |
| `taken` | whether what was held was taken: paid with how much, none when it is still only held, no when it was cancelled | `@card` `@audit` |
| `charge` | wakes the reader and waits for the card | `@card` `@money` |
| `online` | a card typed into the card company's own field (itoke): what comes of it is a token, which only this shop's account can charge | `@card` `@money` |
| `back` | the whole of a payment is voided when it was not settled yet: the guest never sees it | `@card` `@refund` |
| `cardsFrom` | what this server has of cards, from its own settings: null, or {readers, driver, online?} | `@card` `@settings` |

### facts/cards/desk.js

| Function | What it does | Keywords |
|---|---|---|
| `orderOf` | the name the card company knows an ask by | `@hub` `@card` |
| `lastClose` | the last moment before now that the shop's own clock showed this minute of the day | `@hub` `@card` `@clock` |
| `cardDesk` | opts: hub, write (the hub's own voice, facts/server.js), driver, readers: [{reader, name, practice?}], tell (the operator), never, hang (the longest a reader may keep the hub waiting, in ms), again (when to… | `@hub` `@card` |
| `read` | everything new since the last time, for the checks and for what was asked | `@hub` `@card` |
| `toy` | whether an ask charges nobody: as it was when it was asked, whatever readers the hub has by now | `@hub` `@card` `@demo` |
| `since` | when an ask was sent. A time that is still to come was written by a clock that ran ahead: then it counts from now | `@hub` `@card` `@clock` |
| `say` | the hub's word on one ask, and with it what it does to the check: all of it, or none | `@hub` `@card` `@fact` |
| `paid` | a card gave this much: the payment goes on the check, once | `@hub` `@card` `@money` |
| `back` | the money is on its way back to the card: written on the check, once | `@hub` `@card` `@refund` |
| `held` | the card that is only held, which an ask gives something back of; null when it was taken, or is none | `@hub` `@card` |
| `owes` | what a card that is held still has to give, tip included; less, when it is said, what an ask gives back | `@hub` `@card` `@money` |
| `left` | what is left to take of a held card once this ask is through | `@hub` `@card` `@refund` |
| `took` | the hub's word on taking a held card: whether its tip is final goes with it | `@hub` `@card` |
| `take` | takes a card that was held, once it is time: a manager closed the slips, or the shop's own hour of closing went by | `@hub` `@card` `@money` |
| `short` | whether a card gave less than an order costs: then the order is not taken, and the card let go of | `@hub` `@card` `@money` |
| `ordered` | the card of an order. It is held while somebody looks at the order; a yes puts it on the check and takes it, a no lets go of it. Nobody answers: after a while the hub says no itself | `@hub` `@card` `@order` |
| `drop` | lets go of a card that was held for an order nobody makes | `@hub` `@card` `@refund` |
| `begin` | a card from a guest's phone. ask: {ask, by, check, pay, cents, tip, link or web, hold?}; card: {token, expiry, postal}, which is kept nowhere; more: facts that belong to it, all or none | `@hub` `@card` `@money` |
| `typed` | where a card was that somebody working typed in: here, or at the other end of a phone | `@hub` `@card` |
| `changed` | why a card that is about to be charged for a bill is not, after all: somebody paid, or took something off, or took the link back, since the guest pressed | `@hub` `@card` `@money` |
| `lateOne` | a card from a phone the card company had never heard of, so the guest read that it was not charged | `@hub` `@card` `@refund` |
| `word` | a manager looked up what became of a card that was being taken | `@hub` `@card` `@permission` |
| `giveLess` | before anything is given back on a card that is held, the card company is asked whether it still is | `@hub` `@card` `@refund` |
| `letGo` | all of a held card was to be let go, and the answer was lost: what the card company has now says whether it was | `@hub` `@card` `@refund` |
| `final` | a held card's tip is final from here on, or, with off, not any more | `@hub` `@card` `@fact` |
| `ended` | what came of taking one. When the card company took another sum than was asked, the check says what it took: the tip first, then the payment | `@hub` `@card` `@money` |
| `end` | what an answer means for an ask | `@hub` `@card` |
| `patience` | how long a card may still be charged after it was asked for: a reader waits for the guest, a phone does not | `@hub` `@card` `@clock` |
| `thaw` | a held card that was not let go after all: its tip may be written again | `@hub` `@card` `@refund` |
| `run` | one thing done for an ask at a time; what fails is an answer nobody has | `@hub` `@card` |
| `hush` | tells a reader to stop asking for a card, one word at a time, and waits for that only a moment | `@hub` `@card` |
| `why` | why an ask is not sent after all, judged on what the check owes now, less what other readers are taking for it at this moment; null when it may go | `@hub` `@card` `@money` |
| `late` | asked too long before the hub heard of it, or while it was away, or before it was started: from a phone with no connection, or already sent by this same hub before an older copy of it was put back | `@hub` `@card` |
| `tick` | goes over everything whose end is not known: sends what is new, stops what is not wanted, looks up what was lost | `@hub` `@card` |

### facts/cards/practice.js

| Function | What it does | Keywords |
|---|---|---|
| `practice` | opts.wait: how long a card takes, in ms; opts.kind: every card is good, whatever the amount ends in (the practice restaurant on the site) | `@hub` `@card` `@demo` |
| `bank` | what the pretend card company answers for an order, and keeps in its books | `@card` `@demo` |

### facts/core/event.js

| Function | What it does | Keywords |
|---|---|---|
| `newId` | mints the id a fact keeps forever, inside its own station's namespace; that id is the retry key, so a re-offer or a restored backup can never make the fact twice | `@fact` `@sync` |
| `wire` | a value exactly as JSON carries it; throws for what cannot travel (a BigInt, a cycle), so a fact never hashes one way in memory and another on the wire | `@fact` |
| `canonical` | the one byte-for-byte form a fact is hashed in (keys sorted): the fast road when it can, the JSON round trip when it declines; every station and the hub must get the same bytes | `@fact` |
| `canonFast` | the canonical form in ONE pass for plain wire data, byte for byte what stable(wire(v)) gives (batch `perf`, audit E59: the JSON round trip and the arrays of pieces were half of every hash — at boot, on… | `@fact` `@proof` |
| `stable` | the slow road to the canonical form: keys sorted at every level over wire data; what the fast road must equal byte for byte | `@fact` |
| `hashOf` | sha-256 over exactly the hashed fields (id through at); the hub's pos and epoch are never hashed, so filing a fact never changes its hash | `@fact` |
| `validStamp` | refuses a stamp no real clock could issue (t past MAX_T, a counter past 2^32, no station id), because one absurd stamp would freeze every clock that saw it | `@fact` `@clock` |
| `shapeError` | the ONE judgement of a well-formed event, used at every door: why it is not one (an id outside its station's namespace, a stamp from another station, a bad hash), or null | `@fact` |
| `makeEvent` | mints a fact: everything is checked BEFORE an id is spent, the payload frozen through JSON, then hashed; a refused event costs the station nothing | `@fact` |
| `verify` | well-formed and its content untouched since it was hashed; whether its station may write is the hub's call, not this one's | `@fact` `@sync` |

### facts/core/hlc.js

| Function | What it does | Keywords |
|---|---|---|
| `sane` | a stamp a real clock could have issued (finite t below MAX_T, a whole counter 0..MAX_C); anything else is ignored, never observed | `@clock` |
| `makeClock` | one station's clock: every stamp strictly after the last, a peer's stamp absorbed only if sane and at most a day ahead of the wall, a broken wall still ticking | `@clock` `@station` |
| `wallOk` | the wall time, or null when the wall is broken (throws, NaN, zero, past MAX_T), so a bad wall clock never becomes a stamp | `@clock` |
| `compare` | the ONE order of two stamps: time, then counter, then station id; nothing else may order stamps | `@clock` |
| `compareEvents` | orders two facts with no tie ever (stamp, station, sseq, id), a malformed stamp sorting first, so arrival order never leaks into a fold and a bad row never crashes one | `@clock` `@fold` |
| `newer` | stamp a is strictly later than b: the whole question a latest-wins fold asks | `@clock` |

### facts/core/incfold.js

| Function | What it does | Keywords |
|---|---|---|
| `cloneState` | a copy of a state for a checkpoint | `@fold` |
| `acceptsOf` | the facts an aggregate's fold reads: its own declaration, else its own aggregate's | `@fold` `@fact` |
| `foldVia` | the full fold through the contract: the accepted facts in the fold's order, init, every step, view (an aggregate's fold() returns this) | `@fold` |
| `placeOf` | the first place in a sorted list where a fact sorting after e sits (binary search on hlc.compareEvents) | `@fold` |
| `makeInc` | one aggregate's fold kept up to date: feed(facts) takes new facts in any order, view() answers what fold() would over every fact fed so far. o: {every, keep (checkpoint spacing and how many are kept), lazy… | `@fold` `@fact` |
| `snap` | a copy of the live state as the newest checkpoint (the oldest beyond `keep` let go) | `@fold` |
| `maybeSnap` | after stepping to `count` of `finalLen`: a checkpoint only when one is due AND this same feed would not push it out again (loading five years copies the last `keep`, never the 98 before them); never on a… | `@fold` |
| `append` | one fact stepped onto the end | `@fold` |
| `replayFrom` | the state rebuilt for facts[from..]: the newest checkpoint at or before `from` is TAKEN as the live state (no copy on this path; its place is filled later), else the state starts again from nothing | `@fold` |
| `feed` | new facts in: those this fold reads, once each by id; one step each when they come after everything held, else put in place and replayed | `@fold` `@fact` |
| `maintain` | the idle moment's work (the tablet calls it when the screen is quiet): a checkpoint of the live state when none is kept, or when `every` facts have passed since the newest | `@fold` |
| `view` | what fold() would answer over every fact fed so far; worked out once per change | `@fold` |
| `reset` | start again with nothing held (the log it followed was replaced) | `@fold` |
| `held` | how many checkpoints are held right now (10/18, tools/tablet-mem.js: what a follower's memory is, counted — never more than `keep`) | `@fold` |
| `peek` | §1094 (12/12): the running state itself, as it stands — read, never kept or changed (a question like "is this id held" asks its own Map, with no view worked out) | `@fold` |
| `follower` | a log followed one fact at a time: each call feeds only what the log gained since the last (a replaced log starts over). log: {size(), since(n)} (core/log.js) or anything with all(); returns the fold's… | `@fold` `@fact` |

### facts/core/log.js

| Function | What it does | Keywords |
|---|---|---|
| `makeLog` | one station's log over its storage (whole-array snapshot or line-per-row journal): every row verified at load, nothing ever edited, a failed write left dirty and retried in order | `@fact` `@storage` |
| `adopt` | takes a fact in once by its id; a second copy of a held id is refused (false), never a duplicate | `@fact` |
| `keepSorted` | a fact that sorts after everything already in order joins the kept orders at their end (the order a full sort gives: the sort is stable); one that sorts earlier — a peer's fact arriving late — means a fresh… | `@fact` `@fold` |
| `goodEvent` | a stored fact is loaded only if well-formed and its hash still matches; anything else is quarantined | `@fact` |
| `goodAck` | a hub echo row is believed only whole: an id, a hash, a positive whole position, an epoch string or none | `@fact` `@sync` |
| `goodUnack` | a re-offer row needs the fact's id and nothing more | `@fact` `@sync` |
| `goodAdopt` | an adoption row (this copy took its own fact back from the hub) needs the fact's id | `@fact` `@sync` |
| `goodMark` | a cursor mark is trusted only whole (a cursor of 0 or more, an epoch string or none); a torn mark means re-reading the hub, never skipping a fact | `@fact` `@sync` |
| `drain` | writes the pending journal rows in order and stops at the first failure: the log goes dirty, nothing is lost or written twice | `@fact` `@storage` |
| `journalRow` | queues one journal row behind any still waiting, then drains, so rows reach the disk strictly in order | `@fact` `@storage` |
| `snapshotSave` | rewrites the whole snapshot; a failure marks the log dirty instead of being thrown at the operator | `@fact` `@storage` |
| `ackRow` | the journal row that records where the hub filed a fact (id, hash, position, epoch) | `@fact` `@sync` |
| `mine` | one station's own facts in its clock's order: kept as they arrive (keepSorted), sorted afresh only after one arrived out of order; each caller gets its own list (audit E15, batch `perf`: a sort of all… | `@fact` `@station` |
| `lastOf` | one station's latest fact in its own clock's order, or null | `@fact` `@station` |
| `since` | the facts taken in after the first n, in the order they came (core/incfold.js follows the log with this: a new fact costs its own step, never a copy of all history) | `@fact` `@fold` |

### facts/core/registry.js

| Function | What it does | Keywords |
|---|---|---|
| `idRefusal` | why an id a new fact creates is refused, or null: letters, digits and _ . : - only, 1 to 64 of them | `@fact` `@permission` |
| `atPath` | one dotted path's value inside a payload ('bag.orderId'), or undefined | `@fact` |
| `withIdRule` | a type's admit with the id rule in front: each id it creates judged first (unless known(path, id) says a fact of this type already holds it — the shop's history), then the type's own new-facts rule | `@fact` `@permission` |
| `heldIn` | whether any fact in a list is of this type and holds this id at that path (the id rule's "known" over a log or a hub's facts) | `@fact` `@fold` |
| `registerType` | a fact type joins the spine once, with its one aggregate, tier, side effects and validator; a second registration, no aggregate or an unknown tier stops the start | `@fact` |
| `registerAggregate` | an aggregate joins once, with the fold that turns its facts into state and how it words its own alerts; no fold, no aggregate | `@fact` `@fold` |
| `knows` | is this a registered fact type; an unknown one is refused everywhere | `@fact` |
| `typeDef` | one fact type's aggregate, tier, side effects and validator | `@fact` |
| `aggregate` | one aggregate's fold, its conflict check and how it words an alert | `@fold` |
| `allTypes` | every registered fact type, for the catalog and the effects digest | `@fact` `@docs` |
| `allAggregates` | every aggregate, for the catalog | `@fold` `@docs` |
| `effectsDigest` | a short hash of which fact types owe side effects, so a station can tell a deploy changed them; a new effect is never fired blind over old history | `@fact` `@sync` |
| `catalogMarkdown` | docs/EVENT-CATALOG.md from the registry itself; a type not listed there is refused | `@fact` `@docs` |

### facts/core/staff.js

| Function | What it does | Keywords |
|---|---|---|
| `addOne` | one ability onto a set of lists: a short key (a letter, then letters, digits or _) and its words, never twice | `@permission` |
| `abilitiesFrom` | a business's list as this file holds it: its abilities in its order, then each role's defaults in its order; anything the file gets wrong (a key, its words, a role, a default naming no ability) stops the… | `@permission` `@employee` |
| `addAbility` | a module's new ability: its key, the words the Admin screen shows, and the roles that have it until the shop changes them (the owner always). ⚠️ Call it where the HUB loads it too — from the module's… | `@permission` `@employee` `@owner` |
| `rolePerms` | v1 rolePerms: what a role may do — the shop's own list for it, else v1's built-in default | `@permission` `@employee` |
| `can` | v1 can(): may this person do this — the owner always, then their own override, then their role | `@permission` `@employee` `@owner` |
| `isOwner` | v1 isOwner: is this person an owner (the role, never a per-person override) | `@permission` `@owner` |
| `pinIter` | E65: the rounds a PIN record was made with (an old record, or a nonsense one, is the old cost) | `@employee` `@permission` |
| `pinStale` | E65: a PIN hash made at less than today's cost, to be made again on that person's next good PIN | `@employee` `@permission` |
| `pinText` | a PIN as typed, trimmed (v1 empByPin / saveEmployee trim what was TYPED, never what is stored) | `@employee` `@input` |
| `pinValid` | v1 saveEmployee's rule: a PIN is at least 4 digits, digits only | `@employee` `@permission` |
| `hexBytes` | hex text to bytes (a PIN record's salt, for the browser's PBKDF2) | `@employee` |
| `toHex` | bytes to hex text (a PIN hash as the record keeps it) | `@employee` |
| `pinHashSync` | a PIN's hash at the record's own cost (E65: iter; none is the old 20,000); costs one PBKDF2 | `@employee` `@permission` |
| `pinHash` | the same hash on a tablet (the browser's own PBKDF2), at the record's own cost (E65) | `@employee` `@permission` |
| `newSalt` | 16 random bytes for a new PIN record's salt (the browser's crypto, else Node's) | `@employee` `@permission` |
| `pinRecord` | a new PIN record {salt, hash, iter} at today's cost (E65); never the PIN | `@employee` `@permission` |
| `pinRecordSync` | the same record, in Node (the feed, the proofs) | `@employee` `@permission` |
| `hasPin` | does this person have a PIN on file (a salted hash, never the PIN) | `@employee` `@permission` |
| `pinCandidates` | who a typed PIN may belong to: active people with a PIN on file (owners only when asked), in v1's order | `@employee` `@permission` |
| `empByPin` | v1 empByPin: who this PIN is, each record checked at its own cost, all at once (E65); v1's first match wins | `@employee` `@permission` |
| `empByPinSync` | the same, in Node (the proofs against v1's own empByPin) | `@employee` `@permission` |
| `pinTaken` | v1 saveEmployee's taken-PIN check, each record at its own cost (E65) | `@employee` `@permission` |
| `pinLockLeft` | E65: how long this tablet's PIN boxes stay locked, in ms (0: open). g = the tablet's guard, or nothing | `@permission` `@employee` |
| `pinGuardWrong` | E65: a wrong PIN on this tablet: the guard after it ({n, at, until, lockMs}) | `@permission` `@employee` |
| `employeeSaveCheck` | v1 saveEmployee's refusals: a name, a 4-digit PIN nobody else has, and never the shop's last active owner removed | `@employee` `@permission` `@owner` |
| `setsSavedAddress` | §1038: does this settings payload set a saved accountant, sales-tax or payroll address (any value, blank too — a blank clears it)? | `@permission` `@settings` `@email` |
| `settingsRuled` | §1094: the privileged settings a settings payload sets, as [{key, right}] (right: an ability, 'owner', 'a\|b' for either, '' for any active person); [] for none | `@permission` `@settings` `@hub` |
| `settingsPinChecked` | §1094: does this settings payload set one that travels with the PIN pass Admin's own PIN earned (every privileged key but the two written outside Admin)? | `@permission` `@settings` `@hub` |
| `setsTicketCustomer` | §1094 skeptic round 2: does this order.set payload move the ticket to another customer (it sets custId)? | `@permission` `@order` `@customer` |
| `pinChecked` | the PIN double check's one question, asked by the hub (hub/authority.js) and by the tablet that sends the passes (station/app.js grantsFor): a PIN_CHECKED fact type, or (§1038) a settings fact that sets a… | `@permission` `@hub` `@employee` |

### facts/core/station.js

| Function | What it does | Keywords |
|---|---|---|
| `hostMono` | the device's monotonic clock (never set back by hand), bound so it can be called; none when the host has none | `@clock` `@station` |
| `strip` | a fact without this copy's private marks (adopted, everPos), as it goes on the wire | `@fact` `@sync` |
| `makeStation` | builds a station: its id, clock and append-only log, recording offline and proposing to the hub, which is the authority; refuses an id with a slash | `@station` `@fact` `@sync` |
| `validMs` | a timing option in milliseconds, the default when unset; refuses anything that is not a positive number | `@station` `@invariant` |
| `noteFailure` | remembers a failure with its time for the health line, keeping the newest 500 | `@station` `@error` |
| `failMsg` | an error's message as words, never empty | `@error` |
| `mono` | the monotonic clock's time, never going backwards; a reading that fails counts as no time passed (and is noted once) | `@clock` `@station` |
| `halt` | makes this window read-only for good, keeping the first reason it stopped writing | `@station` `@error` |
| `rehalt` | makes this window read-only with a new reason, replacing the old one | `@station` `@error` |
| `loadAccessNow` | reads this device's access token from its store; a store that fails to read still records, it just cannot send | `@station` `@identity` `@storage` |
| `saveAccessNow` | saves this device's access token; a failed save is noted and retried | `@station` `@identity` `@storage` |
| `leaseFresh` | by my own clock, do I still hold this station's one-window lease | `@station` `@storage` |
| `takeLease` | asks for this station's one-window lease; too short a grant counts as refused, and a service failing at boot fails closed | `@station` `@storage` |
| `renewLease` | keeps the lease on every write; a lapsed one re-reads the store first, and a lease another window took makes this one read-only | `@station` `@storage` |
| `sameLease` | a lapsed lease THIS window takes back when the store says nobody else held it meanwhile (the same generation): the log in memory is what is on disk, so it goes on without re-reading and re-hashing every… | `@station` `@storage` |
| `mine` | this station's own facts in the log | `@fact` `@station` |
| `markAt` | the cursor mark to save: never past a fact from the hub this copy could not apply yet, so the next boot reads it again | `@sync` `@fact` |
| `restoreMark` | where I had read the hub up to, restored from the mark saved with my log | `@sync` `@storage` |
| `effectRow` | one row of the effects store as {k}: a bare key, or a row with a key; anything else is junk | `@storage` |
| `effectRowValid` | does a failed or in-flight text row name a fact of mine that really owes that text | `@invariant` `@sms` |
| `loadEffects` | reads which texts were done, in flight or failed from disk; an unreadable store holds EVERY text until an operator resolves it | `@sms` `@storage` `@error` |
| `keyOf` | the record a fact is about: its aggregate and key | `@fact` |
| `rebuildVersions` | each key's newest fact (what a record is basedOn), rebuilt only when the log holds something new: an idle sync tick rebuilt it over all history every 5 seconds (audit E15, batch `perf`) | `@station` `@fold` |
| `noteVersion` | a record's own fact becomes its key's newest (what the next record there is basedOn, as before); if a fact already held sorts after it, the map is no longer the log's own newest and the next pull rebuilds… | `@station` `@fold` |
| `effectRows` | the effects store's rows to write: done keys, failed and in-flight rows, and the registry's digest | `@sms` `@storage` |
| `saveEffects` | writes the effects store; never from a read-only window, and never over an unreadable one except when an operator resolves it | `@sms` `@storage` |
| `checkPersist` | flushes the log and any effects or access store owed to disk, noting a save that failed | `@storage` `@error` |
| `witnessed` | has the hub I last read witnessed this fact (a position under its identity) | `@sync` `@fact` |
| `effectsOf` | the side-effects (texts) this fact's type owes | `@sms` `@fact` |
| `holdEffectsOf` | marks a fact's texts done AND lists them for an operator, so a text this copy cannot account for never fires blind | `@sms` `@error` |
| `relistOrphans` | failed-text rows kept aside because their fact had not arrived: listed for the operator once it has | `@sms` `@storage` |
| `reconcileRegistry` | after an update added texts to a type, holds those texts on facts already witnessed for an operator, instead of texting all of history | `@sms` `@deploy` |
| `atCursor` | the id of my fact at the hub position my cursor is on, remembered, for the hub's check that its store did not go back in time | `@sync` `@fact` |
| `noteHubClock` | the hub's time from an answer (only with the guard on; anything that is not a time is ignored) | `@sync` `@clock` |
| `clockSkew` | how far my wall clock is from the hub's now (+ fast, - slow), or null before the hub has answered | `@sync` `@clock` |
| `clockWrongWords` | the words when my clock is more than the guard off (or my next stamp is: stampAheadWords), or null: nothing is recorded under a wrong clock | `@sync` `@clock` `@station` |
| `stampAheadWords` | E35 skeptic (9/25): my wall clock is right, but my NEXT STAMP is not — this tablet recorded earlier under a clock that ran ahead (offline, before the hub answered), and its own history seeds its clock (hlc… | `@sync` `@clock` `@station` |
| `refusedLast` | THE REFUSED GO LAST (E67, batch `sync` 9/25): a fact the hub refused (a validator tightened ahead of this tablet's build, a clock that ran ahead) moves behind every fact it has not refused, oldest first… | `@sync` `@station` |
| `outbox` | what I owe the hub, oldest first; the bundle also says which identity I last read and how far, so a hub whose store went back in time learns it before it hands out a position a second time (E6) | `@sync` `@fact` |
| `settleEffect` | records how a text attempt ended: failed (listed for the operator) or done, then saves the effects store if still the writer | `@sms` `@error` |
| `fire` | sends one text through the hook, the done-mark already on disk; a throw or rejection is recorded as failed | `@sms` |
| `runEffects` | fires each text owed by my witnessed facts at most once, the mark written to disk first; nothing from a read-only window or a held store | `@sms` `@fact` |
| `setEpoch` | takes a new hub identity: the cursor starts over, and on a change everything of mine is owed to the new witness | `@sync` `@hub` |
| `applyAcks` | applies the hub's answer (untrusted: its shape checked, never thrown on): acks, refusals, its clock and identity, then the owed texts | `@sync` `@fact` `@invariant` |
| `failCommit` | a commit that did not land: noted and returned, everything it carried still owed | `@sync` `@error` |
| `commit` | tile finished, sent: my unsent facts go to the hub oldest first in chunks of 200, one commit in flight and one queued, a hung one abandoned | `@sync` `@fact` |
| `withTile` | a commit's outcome with the tile name, or the tile plus the pending answer when it is still in flight | `@sync` `@station` |
| `auditSlice` | the next n facts of the rolling audit, wrapping to the start: every fact is reached once per lap (audit E27) | `@station` `@audit` |
| `seedClock` | seeds my clock from the log: my own stamps adopted as they are, other stations' under the drift cap | `@clock` `@fact` |

### facts/hub/buildwatch.js

| Function | What it does | Keywords |
|---|---|---|
| `buildVerdict` | one station's verdict: behind the served build for 45 minutes (or never saying its build) is OLD, with why; meanwhile 'updating' | `@sync` `@startup` `@hub` |

### facts/hub/hub.js

| Function | What it does | Keywords |
|---|---|---|
| `clone` | a deep copy through JSON, so an answer never shares an object with the hub's own state | `@hub` |
| `howFar` | how far, in words a person reads on an alert or a tablet ("20.0 hours") | `@sync` `@clock` |
| `newEpoch` | a new identity for the hub's record (time and random), so every station reads from zero and re-offers what it holds | `@hub` `@sync` |
| `tokenHash` | a device token's sha-256; the hub keeps only this, never the token itself | `@hub` `@permission` |
| `deepFreeze` | freeze a fact and everything inside it (an admitted fact never changes) | `@hub` `@fact` |
| `goodStationId` | a station id the hub accepts: non-empty text up to 64 characters, never a slash | `@hub` `@station` |
| `makeHub` | the one authority: admits a fact, gives it a position, saves before it witnesses; keeps devices, cursors and alerts; judges who may write a privileged fact (E30), refuses an oversized one (E63), counts… | `@hub` `@sync` `@storage` |
| `bytesOf` | E63: a fact's size as it travels (its JSON, in bytes), counted once per fact and remembered | `@hub` `@sync` |
| `snapshot` | the whole state the hub saves: epoch, head, the facts, devices, cursors, alerts and their keys | `@hub` `@storage` |
| `saveOnce` | one save of the hub's whole state; a refusal is kept in persistError (save() below says it out loud); only the newest ALERT_KEEP alerts stay in memory (E14) | `@hub` `@storage` |
| `save` | E10 (9/25): every save goes through here | `@hub` `@storage` `@error` |
| `retrySave` | E20 (9/25): after a refused save, try the store again with what the hub already holds (nothing new): true once it takes the write, which clears persistError — so a job that waits on the store learns it… | `@hub` `@storage` |
| `tell` | each alert told out as a copy; a listener that throws never stops the rest | `@hub` `@error` |
| `stageAlert` | stages an alert once: a key already raised or already staged is not staged again | `@hub` `@error` |
| `applyAlerts` | staged alerts join the kept list, and their keys stop a repeat | `@hub` `@error` |
| `unapplyAlerts` | staged alerts taken back out when the save that should have kept them failed | `@hub` `@error` |
| `raise` | one alert staged, saved, then told; if the save fails it is taken back and never announced (it is raised again next time) | `@hub` `@error` |
| `activeDevices` | the live devices enrolled as one station: not revoked, and a rescue device only while its window is open | `@hub` `@station` `@identity` |
| `rescueOver` | a replaced tablet's hand-in window (E38) is over: it counts as retired | `@sync` `@station` `@identity` |
| `enroll` | an operator makes a device this station: a fresh token shown once and kept only as a hash; a second enrolment replaces the old device (a rescue one revokes nobody and ends by itself); nothing if the save fails | `@hub` `@station` `@identity` `@permission` |
| `revoke` | an operator ends a station's access (a sold or lost tablet), its facts still served; nothing changes if the save fails | `@hub` `@station` `@identity` `@permission` |
| `enrolled` | whether any live device is enrolled as this station | `@hub` `@station` `@identity` |
| `bandOf` | a tablet's order-number band, 1 to 9 by first enrolment and kept across a re-enrolment; 0 when none is left or the station takes no orders | `@hub` `@station` `@order` |
| `deviceOf` | the enrolled device a token belongs to, found by its hash; null for anything else | `@hub` `@identity` `@permission` |
| `allowedDevice` | THE ONE DEVICE CHECK (10/18, enterprise batch 1 — security): the device a token belongs to when it is allowed in — enrolled, not revoked, and (a rescue key) its hand-in window not over; else null | `@hub` `@identity` `@permission` |
| `handInDevice` | §1091 THE HAND-IN CHECK: a device allowed in (allowedDevice), or a rescue key while its hand-in window is open (E38); else null | `@hub` `@identity` `@permission` `@sync` |
| `stationTrust` | §1099 skeptic (12/21): may the hub act, now, on a fact a station handed in at `hubAt` (the hub's clock)? Its devices tell: none of that station's keys revoked since (a stolen tablet, revoked, stops its… | `@hub` `@station` `@identity` |
| `callerOf` | WHO IS CALLING, for the tablets' watch only (hub/tabletfaults.js, 10/18 batch 2) and NEVER a door — a door asks allowedDevice: the station a key was enrolled as, a number for THIS device (an old tablet… | `@hub` `@identity` `@watchdog` |
| `accessRefusal` | why this device may not send, or null: the store unreadable, a device never enrolled (one counted stranger alert, E32), a revoked one | `@hub` `@permission` |
| `strangerKnocked` | a device this hub never enrolled knocked (E32 / E14, 9/25) | `@hub` `@permission` |
| `tooLarge` | E63: a fact larger than factMax is refused at the door — never stored, never served — and makes ONE 'too-large' alert per tablet (a tablet can make up type names; the key never carries one) | `@hub` `@sync` `@error` |
| `pullSlice` | E63: the facts one pull answer carries, from master[i]: at most `max`, and no more once PULL_BYTES is reached (the first fact always goes, however large, so a station never stalls) | `@hub` `@sync` |
| `stranded` | a replaced (revoked) tablet that still tries to send: how many facts it holds, kept per station so Admin → Devices says so (E38) — its offline work is not lost, it is waiting for a rescue enrolment | `@sync` `@station` `@admin` |
| `countRefused` | counts a station's refused facts, the total and the last batch, for Admin → Devices | `@hub` `@sync` |
| `dayOf` | the hub's day an alert is keyed by (a wrong clock is told once a day, not once a sync) | `@sync` `@clock` |
| `aheadOf` | a fact dated more than v1's 5 minutes past the hub's own clock is not admitted: its stamp would outrank every real later edit and file its money on a day that has not come | `@sync` `@clock` |
| `noteClock` | what a tablet's clock read when it sent (its bundle's or pull's sentAt) against the hub's: kept per station for Admin → Devices, and an alert naming the station once a day while it is off by more than 5… | `@sync` `@clock` `@station` |
| `takeNewEpoch` | THE HUB TAKES A NEW IDENTITY (E6, 9/25): a store that went back in time (a restored backup, a server image) must never hand a position out a second time under the same epoch — a tablet past it would skip… | `@hub` `@sync` `@backup` |
| `restamp` | every fact stamped with an identity | `@hub` `@sync` `@backup` |
| `factAt` | the fact this hub holds at a position (master is in position order), or null | `@hub` `@sync` |
| `factsBetween` | copies of the facts after position `from` up to and including `to`, found by position (the anchor's running hash at a position the shop PC recorded, S80) | `@hub` `@audit` |
| `rewound` | a device that read a position past this hub's head, under this hub's identity, saw a record this store no longer holds: the store went back in time (E6) | `@hub` `@sync` |
| `rewindCheck` | the first device that shows the rewind makes the hub take a new identity before anything is served or admitted; false = the store refused the new identity (answer "retry", serve nothing). §1093: the same… | `@hub` `@sync` `@backup` |
| `receive` | a device's facts, each judged in order (shape, size, hash, station, type, id, who may write it) and admitted durably or refused with its reason | `@hub` `@sync` `@permission` |
| `checkConflicts` | what a person must see: each named aggregate's own conflict check over ITS facts, after they are durable | `@hub` `@fact` `@audit` |
| `conflictsOf` | one aggregate's conflicts over ITS facts | `@hub` `@fold` `@audit` |
| `conflictsLater` | a busy floor's receives coalesced into ONE check per aggregate a few seconds later, off the answer's path: a scan no longer costs a fold of the aggregate's whole history before the tablet hears back (audit… | `@hub` `@fact` `@audit` |
| `flushConflicts` | run the checks that are waiting, now (the timer; a proof; a hub about to stop) | `@hub` `@audit` |
| `fileByAgg` | a fact filed under its aggregate (the master's own object), and the aggregate's newest position | `@hub` `@fold` |
| `unfileByAgg` | a refused save's facts taken back out of their aggregates' lists (newest last, so each is its list's tail); a followed conflict check on a shortened list starts over (its next check steps the list from the… | `@hub` `@fold` |
| `facts` | the hub's facts for its OWN read-only readers (its folds, the tracking page, the automatic work, the backups): the master's objects themselves, frozen as they are first handed out (a fact never changes once… | `@hub` `@fold` |
| `freezeAll` | every fact admitted so far frozen as facts() freezes it, without the list (10/18: the read model calls it before its follower steps them, so a shared view holds the facts' own frozen parts instead of copies… | `@hub` `@fact` |
| `aggHead` | the newest position of each named aggregate's facts: a memo keyed on it refolds only when ITS facts moved | `@hub` |
| `reseed` | RESEED (audit E1, an OPERATOR only): facts of ANY station from a copy somebody still holds — a tablet's ⬇ Full backup, after the server was lost — each checked exactly as a device's own (shape, hash,… | `@hub` `@sync` `@fact` `@backup` |
| `pull` | what a device has not seen, after its cursor: at most PULL_MAX facts and PULL_BYTES (E63), always at least one, and whether more waits | `@hub` `@sync` |
| `pullInfo` | what a tablet says about itself when it pulls (its clock now; more below): kept per station, an alert raised the way receive raises one (saved, then told) | `@sync` `@clock` `@station` |
| `scopeNote` | S58: the store a PERSON chose on a tablet (v1 stationRemember: 'all', or a store) — the tablet says it on its pulls and the hub keeps it per station, so a cleared or replaced tablet under the same name gets… | `@store` `@station` `@hub` |
| `scopeOf` | S58: the store the hub remembers for a station (undefined: nobody chose one there yet) | `@store` `@station` `@hub` |
| `buildNote` | S19: which build a tablet's page runs, since when its page is open and whether its storage is kept (its pull says), judged against the build this hub serves by v1's own rule (hub/buildwatch.js: 45 minutes… | `@sync` `@startup` `@hub` |
| `note` | a station's read cursor, moved forward only and stamped with when it last pulled | `@hub` `@sync` |
| `changesSince` | every admitted fact after a position, each a copy | `@hub` `@sync` `@fact` |
| `get` | the admitted facts with these ids, as copies; an unknown id is skipped | `@hub` `@fact` |
| `eventsOf` | every admitted fact one station wrote, as copies | `@hub` `@fact` `@station` |
| `stationsKnown` | every station the hub ever enrolled a device for, revoked ones included, sorted | `@hub` `@station` |
| `status` | where one fact stands: which live stations have read it and which still miss it | `@hub` `@sync` `@fact` |
| `stationCounts` | how many facts each station sent: only the facts that arrived since the last look are counted (§1088, owner 12/9: "the watch just needs to look for deltas ... it's not a full system scan") | `@hub` `@sync` `@station` `@watchdog` |
| `watch` | every station at a glance for Admin → Devices: how far behind, refusing, revoked, its clock, its build, its store, facts still stranded on it | `@hub` `@sync` `@station` `@admin` |

### facts/hub/pingrant.js

| Function | What it does | Keywords |
|---|---|---|
| `pinPrint` | a PIN record's fingerprint in a pass: the first 16 hex of its hash (the hash itself never leaves the hub in one) | `@permission` `@employee` |
| `passPrint` | a person's print in a pass: their PIN's print, and (11/2, a Custom POS skeptic, round 2) how many times they were switched back on (aggregates/staff.js reactivated) — so switching a person off and on again… | `@permission` `@employee` |
| `grantsFor` | the hub's PIN grants. o: {dataDir (the secret's folder), secret (a proof's own, instead of the file), now, alert(a)} | `@permission` `@hub` |
| `key` | the hub's own secret: read from its file, or made once (32 random bytes, owner-only file). §1097 fix round 1 (the skeptic): a file that is there but cannot be read (EACCES: another user's file) is never… | `@permission` `@hub` `@storage` |
| `current` | is the person this pass names still the one who earned it: active, with the same PIN? null, or why not. who: the caller's current record of that person (null: none); a caller that hands in nothing (a proof… | `@permission` `@hub` |
| `genuine` | is this a grant the hub signed, for this person on this tablet? null, or why not | `@permission` `@hub` |
| `verify` | may this fact (by emp, from station, dated at) pass on grant g? null, or why not | `@permission` `@hub` |
| `check` | a PIN typed on a tablet, checked by the hub against the person's own record: a grant, or why not. staff: the hub's fold of the staff facts; pinHash(pin, salt, iter) → Promise&lt;hex> (core/staff.js) | `@permission` `@hub` `@employee` |
| `door` | a RISKY DOOR (owner 10/18: "Server checks PIN on risky actions" — a card refund or void, a group text, a new device's setup code, a saved card erased; hub/riskdoors.js): a grant the hub signed, for this… | `@permission` `@hub` |
| `renew` | a grant still good, renewed without the PIN (the person keeps working), up to 12 hours from the PIN | `@permission` `@hub` |

### facts/hub/projections.js

| Function | What it does | Keywords |
|---|---|---|
| `refuseChange` | what a shared read says to a reader that tried to change it: copy it first | `@hub` `@fold` `@error` |
| `lockDoors` | a Map or Set made read-only: its changing calls refuse (own, not enumerable — Object.keys and JSON never see them), then frozen | `@hub` `@fold` |
| `frozenCopy` | a read-only copy of a fold's answer: every object, list, Map and Set copied once (a record in two lists stays one record; a null prototype stays null — incfold's cloneState rules) and frozen as it is made;… | `@hub` `@fold` |
| `projectionsFor` | the hub's one read model: view(agg) frozen and shared, built once per move of that aggregate's facts — followed one fact at a time where the aggregate carries inc (the SAME follower the conflict check… | `@hub` `@fold` |
| `ownFacts` | the aggregate's fold reads only its own facts (inc with no accepts of its own): its own head says when its answer moved | `@hub` `@fold` |
| `fnsIn` | whether the aggregate's view hands out a function (asked once, of the view of nothing): a closure over the state it was made from | `@hub` `@fold` |
| `follows` | whether an aggregate is followed one fact at a time: it carries inc, reads only its own facts and its view hands out no function | `@hub` `@fold` |
| `countOf` | one aggregate's count of views built and handed out again | `@hub` `@fold` |
| `live` | the follower's own answer now, every fact filed so far stepped in (frozen first); the state's own records: read, copied, never kept | `@hub` `@fold` |
| `state` | §1094 (12/12): the follower's own running STATE, every fact filed so far stepped in, with no view worked out — for a question its own Maps answer at once (hub/authority.js orderHeld: is this ticket id… | `@hub` `@fold` |
| `view` | what the aggregate's fold answers over every fact now, frozen and shared; worked out again only when its facts moved | `@hub` `@fold` |
| `reset` | start one aggregate again (its list was shortened), or every one (the facts were swapped for copies) | `@hub` `@fold` |
| `cutBack` | facts taken back off the end (a save the store refused): only what READ them starts again — a follower that read past its aggregate's list as it now stands, a view built at a head that is gone; what was… | `@hub` `@fold` |
| `stats` | per aggregate: views built, views handed out again, followed or whole-folded | `@hub` `@fold` `@proof` |

### facts/hub/sqlite-store.js

| Function | What it does | Keywords |
|---|---|---|
| `alertVersion` | an alert's version: a new one, or a counted one that counted again (the stranger's knock), is written again | `@hub` `@storage` |
| `alertsIntoRows` | a store written before 9/25 kept every alert in one meta value, rewritten on each save: move them into the rows once, inside the opening transaction, and drop the old value (nothing is lost; the next open… | `@hub` `@storage` |
| `openSqliteStore` | the hub's SQLite file, locked to one process; a store from before 9/25 has its alert list moved into rows once | `@hub` `@storage` |
| `bodyOf` | a fact as stored in its row, without the position and epoch that have columns of their own | `@hub` `@storage` |
| `load` | the store as the hub's snapshot (null when new): every fact, the meta, the newest ALERT_LOAD alert rows and every alert key | `@hub` `@storage` |
| `factOf` | one row as a fact: its body with its position; a body that is not JSON comes back as a fact that cannot verify ({id, damaged}), so the hub sets it aside and counts it | `@hub` `@storage` `@fact` |
| `alertRows` | the newest ALERT_LOAD alert rows and every alert key, as a load hands them; what the store holds of each is remembered, so a save writes only what is new or changed (E82) | `@hub` `@storage` |
| `save` | one transaction: the new facts, the meta, and only a new or changed alert row and a new key (E82); a failure leaves nothing | `@hub` `@storage` |
| `close` | closes the database once, releasing the lock that keeps a second hub off it | `@hub` `@storage` |
| `quarantined` | the facts set aside because they could not verify, with the reason, in order | `@hub` `@storage` `@fact` |
| `copyTo` | a consistent copy of the WHOLE database (facts, enrolments, cursors, alerts, quarantine) into a NEW file | `@storage` `@backup` |
| `lim` | a read's row count as a whole number from 1 to READ_MAX (a wrong one refused, not guessed) | `@hub` `@storage` |
| `fill` | a keyset read filled to n rows past the marked ones: fetch(after, limit) is asked again after the last row it gave until n are kept or it runs out | `@hub` `@storage` |
| `pageAfter` | the facts after position p, in order, at most n (the boot stream's and a pull's page) | `@hub` `@storage` `@fact` |
| `range` | the facts after p up to and including q, in order, at most n | `@hub` `@storage` `@fact` |
| `rawRange` | the rows after p up to q as stored ({pos, id, body}: the body's text, never parsed — the hourly copy's read) | `@hub` `@storage` `@backup` |
| `byId` | one fact by its id, or null | `@hub` `@storage` `@fact` |
| `hashById` | a fact's position and hash by its id ({pos, hash}; hash null for a damaged body), or null — the idempotency key's look-up through the UNIQUE(id) index | `@hub` `@storage` `@sync` |
| `idAt` | the id held at a position, or null | `@hub` `@storage` |
| `aggAfter` | one aggregate's facts after p, in position order, at most n (through events_agg) | `@hub` `@storage` `@fold` |
| `aggCountAfter` | how many of one aggregate's facts lie after p (marked rows not counted) | `@hub` `@storage` `@fold` |
| `aggKeys` | one aggregate's facts after p up to q as ordering keys only ({pos, id, station, hlc, sseq — present only when the fact carries one, null kept apart from missing}), at most n: the first pass of a rebuild,… | `@hub` `@storage` `@fold` |
| `bodiesAt` | the facts at these positions, in position order (the second pass of a rebuild); a position with no row is left out | `@hub` `@storage` `@fold` |
| `typesAfter` | the facts of any of these types after p, in position order, at most n: one indexed read per type, merged by position (the skeptic's form, 12/11: one IN read over several types cannot hand rows back in… | `@hub` `@storage` `@fact` |
| `heldIn` | THE ID RULE's "known" (core/registry.js heldIn) read from the file: does a fact of this type hold value v at this payload path? A text v is found through the type's index and json_extract, then confirmed in… | `@hub` `@storage` `@fact` |
| `loadMeta` | the store's meta without its facts: identity, head, enrolments, cursors, the newest alerts and every key (null for a new store) — the boot's first read when it streams the facts in pages | `@hub` `@storage` |
| `markPending` | positions the hub will not keep (a row that did not verify): every read skips them until the first save moves them to quarantine | `@hub` `@storage` |

### facts/modules/asks.js

| Function | What it does | Keywords |
|---|---|---|
| `text` | text up to max long; empty only where allowed | `@fact` `@validate` |
| `isId` | an id that can be a key: short, and none of the words an object already has | `@fact` `@validate` |
| `isCents` | whole cents from zero up, never a dollar decimal | `@fact` `@validate` `@money` |
| `only` | nothing on a fact that nobody declared | `@fact` `@validate` |
| `options` | the options of a question: a name and whole cents each, what it asks next (a shared list) and when it is served | `@fact` `@validate` `@catalog` |
| `many` | how many may be picked | `@fact` `@validate` `@catalog` |
| `choices` | an item's choices: groups like Patty or Extras, each with how many may be picked and its options, or the name of a shared list | `@fact` `@validate` `@catalog` |
| `same` | a name as it is compared: small letters, no space around it | `@fact` `@catalog` |
| `flat` | an item's questions as they are asked now, in order. x: {lists, times, short}: the shared lists and the hours by their ids, and the names that ran out (small letters) | `@fact` `@catalog` |
| `asked` | which of the questions are asked, with what is picked so far: a list of yes and no beside them. picked(question, option) says whether it is | `@fact` `@order` `@catalog` |
| `need` | how many must be picked of a question: what ran out cannot be, nor, with a moment given, what is not served then | `@fact` `@order` `@catalog` |
| `flatBy` | questions as they are written, read with the menu as it is (menu.js, view) | `@fact` `@catalog` |
| `how` | what is on a dish, and how it is wanted, in the cook's words. n: 1 no, 2 extra, 3 light, 4 on the side | `@fact` `@order` `@render` |
| `clockOf` | what the clock on the wall of a place says at a moment, or null when there is no such place | `@clock` `@validate` |
| `minute` | a minute of the day; the days of the week, 0 for Sunday, each once; a zone there is | `@clock` `@validate` |
| `days` | see above | `@clock` `@validate` |
| `zone` | see above | `@clock` `@validate` |
| `wall` | the day of the week and the minute of the day at a moment, in a zone; without one by this device's own clock | `@clock` |
| `isOn` | is {days, from, until, tz} on at a moment | `@clock` `@catalog` |
| `served` | are these hours on at a moment: one of their spans is | `@clock` `@catalog` |
| `oclock` | a minute of the day as people say it: 11 am, 5:30 pm | `@clock` `@render` |
| `born` | the last birthday that makes somebody so old on this day: whoever was born then or before is old enough | `@clock` `@identity` |
| `hours` | hours in words: "11 am to 2 pm and 5 pm to 10 pm", with the days when it is not every day | `@clock` `@render` |
| `levies` | taxes of their own on a thing, beside the sales tax: up to six, each once, with its rate in millionths (100000 is 10%) | `@fact` `@validate` `@tax` |
| `isPpm` | a rate above nothing and up to a half | `@fact` `@validate` `@tax` |
| `alike` | are two values the same, in whatever order their parts are named: a fact that came over the wire names them in its own | `@fact` `@validate` |

### facts/modules/board.js

| Function | What it does | Keywords |
|---|---|---|
| `text` | text up to max long; empty only where allowed | `@fact` `@validate` |
| `isId` | an id that can be a key: short, and none of the words an object already has | `@fact` `@validate` |
| `only` | nothing on a fact that nobody declared | `@fact` `@validate` |
| `vReport` | a safety report's shape | `@fact` `@employee` `@validate` |
| `vSeen` | seeing a report names it and nothing more | `@fact` `@employee` `@validate` |
| `vBooking` | an appointment's change: known fields only, each well formed | `@fact` `@booking` `@validate` |
| `step` | one fact onto the board: the first report under an id stands, seen is kept even when it comes before the report, bookings field by field | `@fact` `@fold` `@booking` `@employee` |
| `fold` | the board over a set of facts | `@fact` `@fold` `@booking` `@employee` |
| `share` | refuses what one device sends over its share of the last hour, by the hub's own clock | `@fact` `@validate` `@watchdog` |

### facts/modules/cards.js

| Function | What it does | Keywords |
|---|---|---|
| `isCents` | the small checks every fact here needs | `@fact` `@validate` |
| `only` | refuses a field nobody defined, so nothing slips in unread | `@fact` `@validate` |
| `on` | a fact with its shape checked, whatever was sent | `@fact` `@validate` |
| `vAsk` | a card asked for | `@fact` `@validate` `@card` |
| `vBack` | money given back to a card | `@fact` `@validate` `@card` `@refund` |
| `vNow` | the hub's word. An unknown one keeps what is known: the number it was sent under | `@fact` `@validate` `@card` |
| `vTook` | the hub's word on taking a card that was held | `@fact` `@validate` `@card` |
| `vReaders` | the readers | `@fact` `@validate` `@card` `@settings` |
| `isLink` | a link is long enough that nobody guesses one | `@fact` `@validate` `@card` |
| `vWeb` | a card from a guest's own phone: for a link, or for an order | `@fact` `@validate` `@card` |
| `step` | one fact onto the whole: asks (Map ask → what is known), readers | `@fact` `@fold` `@card` |
| `open` | whether nobody knows yet how it ended | `@fact` `@card` |
| `onHold` | whether a card is good for its check and its money was not taken yet | `@fact` `@card` |
| `fold` | every ask from the facts, whatever order they came in | `@fact` `@fold` `@card` |
| `book` | the hub's own list of what was asked, with this send's earlier facts on top | `@fact` `@hub` `@card` |
| `askRule` | why this ask cannot be: taken already, a reader that is not there or busy, or a card on this check nobody knows the end of | `@fact` `@hub` `@card` `@money` |
| `charging` | whether a card is being charged for a check at this moment, by the hub's own list (facts/modules/checks.js asks before dishes leave a check) | `@fact` `@hub` `@card` |
| `goingBack` | how much of a check is on its way back to cards at this moment, or nobody knows yet whether it went | `@fact` `@hub` `@card` `@refund` |
| `taking` | a card that was held and is on its way to being taken: nobody knows yet what came of it | `@fact` `@card` |
| `backRule` | why money cannot go back to a card now | `@fact` `@hub` `@card` `@refund` |
| `owing` | the held card of an online order that did not give its money when it was asked for, or nobody knows: then nothing may be sent for it. null when there is none | `@fact` `@card` `@order` |

### facts/modules/checks.js

| Function | What it does | Keywords |
|---|---|---|
| `ids` | a list of ids: 1 to 200, none twice | `@fact` `@validate` |
| `parts` | the parts of a check in s, each well formed, none unknown | `@fact` `@validate` `@order` |
| `vOpen` | a new check: its number, the tax rate in millionths (82500 is 8.25%), who opened it, and the shop's rule for large parties. party.with: how many they were at the table this check was taken off; party.ppm:… | `@fact` `@validate` `@order` `@tax` |
| `vSet` | a change to a check | `@fact` `@validate` `@order` |
| `vItem` | one line as it was rung | `@fact` `@validate` `@order` `@money` |
| `vAge` | somebody looked at an ID: for what age | `@fact` `@validate` `@order` `@identity` |
| `vLine` | a fact about one line, and nothing more | `@fact` `@validate` `@order` |
| `vLines` | a fact about several lines at once | `@fact` `@validate` `@order` |
| `vWhy` | a line taken off or given away: always with a reason | `@fact` `@validate` `@order` |
| `vDeal` | a discount on the check: a part in millionths, or whole cents, never both | `@fact` `@validate` `@order` `@money` |
| `vParty` | a large party's gratuity as a manager wants it: a part of the food in millionths, 0 for none, and why; or off: as the rule says | `@fact` `@validate` `@order` `@money` |
| `vHold` | lines that wait, or not any more | `@fact` `@validate` `@order` |
| `vMove` | lines that go to another check | `@fact` `@validate` `@order` |
| `vPay` | money that came in: for the check, the tip beside it, and what was handed over in cash | `@fact` `@validate` `@money` |
| `vTip` | the tip on one payment, as it stands now | `@fact` `@validate` |
| `vTake` | the hub is about to take a card that was only held: from here on its tip is final. off: it was not taken after all | `@fact` `@validate` `@card` |
| `vRefund` | money given back out of one payment | `@fact` `@validate` `@refund` |
| `vReturn` | things of a sale that are brought back: which lines, how many of each, and whether they can be sold again. had: how many had come back before, as whoever writes it saw it | `@fact` `@validate` `@refund` `@inventory` |
| `on` | every fact names its check, and one written by a person at a screen names them too | `@fact` `@validate` `@order` |
| `where` | the check a line is on now: a line that went to another check, and maybe on to a third. get(id) gives a check, or nothing | `@fact` `@order` |
| `note` | one admitted fact into the hub's own short list, kept check by check. get(id) gives a check, or nothing; put(id) one that may be written to | `@fact` `@hub` `@order` |
| `book` | what the hub knows of one check, with this send's earlier facts on top | `@fact` `@hub` `@order` |
| `bookOf` | the same for any check: a function of its id, or nothing when the hub knows no such check | `@fact` `@hub` `@order` |
| `hasPay` | whether the hub has a payment under that number on a check | `@fact` `@hub` `@money` |
| `leaves` | how much of a check can be left unpaid for good when money goes back: food and its tax, and no gift card | `@money` `@refund` |
| `onCard` | why so much cannot go back to the guest: it would leave less than what is on the gift cards of this check that somebody has in their hand, or a gift card would be given away. null when it can | `@fact` `@hub` `@refund` `@card` |
| `back` | what a person brings back must have been sold on this sale, and not have come back already | `@refund` `@validate` |
| `blank` | a check nothing is known of yet | `@fact` `@fold` `@order` |
| `came` | after a fact: what came in of the gratuity so far, by who served the table when the payment came in, and practice apart | `@fact` `@fold` `@money` `@payroll` |
| `step` | one fact onto its check. The first line, payment or refund under an id stands | `@fact` `@fold` `@order` `@money` |
| `view` | checks (every one, with its sums), byId, and open (still being worked on) | `@fact` `@fold` `@order` |
| `fold` | the restaurant's checks over a set of facts | `@fact` `@fold` `@order` |
| `lineCents` | one line's money in whole cents: its price with its choices, times how many | `@money` `@order` |
| `taxOn` | the tax on an amount at a rate in millionths, rounded once, half a cent up | `@money` `@tax` |
| `levied` | the taxes of their own on some of these lines, each rounded once: [{name, ppm, on, cents}] by name | `@money` `@tax` |
| `food` | whether a line is something that is sold, and not a gift card | `@money` `@order` |
| `nets` | what the lines that are paid for bring after the discount on the check | `@money` `@order` |
| `returned` | what each return brought back, in whole cents: its part of what those lines came to after the discount, and of the tax | `@money` `@tax` `@refund` |
| `partyOf` | how many they are at the table: the guests of this check | `@money` `@order` |
| `byRule` | what the shop's rule for large parties says of a check, in millionths of the food: only at a table | `@money` `@order` |
| `partyPpm` | the gratuity on a check, in millionths of the food: what a manager said, what it was when the first money came in, or what the rule says now | `@money` `@order` |
| `partyGoes` | what a new check gets of the rule when dishes of this one go onto it: they are the same people, so how many they are comes along, and what a manager said. null when there is no rule | `@money` `@order` |
| `partyStamp` | what goes with a payment: the gratuity the guest was shown, before what a manager said | `@money` `@order` |
| `partyIn` | what came in of the gratuity: [{who, cents, at, practice}], less than nothing when it went out again | `@money` `@payroll` |
| `sums` | what a check comes to: goods (after the discount), gifts (gift cards bought with it: money for later, in no sum of food), dealt (the discount), grat (the gratuity of a large party, on the goods) and gratPpm… | `@money` `@order` `@tax` |
| `allot` | shares an amount out by weight in whole cents: always adds up to the amount, the odd cents to the largest remainders | `@money` |
| `bySeat` | the check by seat: what each seat owes | `@money` `@order` |
| `tipOn` | what a tip on so much money is a part of: a gift card on the check is not served by anybody, so its money does not count. seat: the one seat this money is for | `@money` `@order` |
| `kitchen` | what a kitchen screen shows for one station (none: all of them): one ticket per send, oldest first, with what still has to be made | `@order` `@station` |
| `moves` | calls fn(item, how many more or fewer, when) for all that a check did to the shelf after a time and before another: what was rung, and what was brought back and can be sold again. store: what was taken off… | `@inventory` `@refund` |
| `left` | how many of a menu item are left: what was said last, less what was rung since (null: plenty). cut: the last one (facts/modules/past.js), when what was rung before it is put away. store: see moves | `@inventory` `@order` |
| `lefts` | the same for many at once, read off the checks one time | `@inventory` `@order` |
| `live` | the checks kept up as facts come: a check hangs on its own facts alone, so a new one, a late one or one the hub refused has only its own check read again | `@fact` `@fold` `@station` |

### facts/modules/define.js

| Function | What it does | Keywords |
|---|---|---|
| `parseAuthority` | an authority string, parsed: {kind, right} — or throws, naming the module and type | `@fact` `@module` |
| `defineModule` | one module's manifest, checked; its own fact types registered (adopted ones left as imported) | `@fact` `@module` |
| `refusal` | a module rule's refusal, always as words: the hub reads an object verdict as "admit (and tell)", so a rule that refused with an Error or an object would have let the fact in (skeptic 11/2 evening) | `@fact` `@module` `@permission` |
| `said` | a thrown thing as short text, never throwing itself (a value whose message or text throws is said as such) | `@fact` `@error` |
| `alertOf` | a tell's answer as one alert the hub can keep, or null: words to say (note) are required; the key is made per fact when the module gives none (the hub keeps one alert per key — a keyless one would have… | `@fact` `@module` `@watchdog` |
| `assemble` | a set of modules, put together: requires closed, every type judged once, ONE staff source; → {rules, pinChecked, judge, config} | `@fact` `@module` `@permission` |
| `judge` | the verdict on one fact: null (admit), why it is refused, or {alert} (admit, and a person is told) | `@fact` `@permission` |

### facts/modules/floor.js

| Function | What it does | Keywords |
|---|---|---|
| `isId` | the small checks every fact here needs | `@fact` `@validate` |
| `vSet` | {id name, set}, every field known and right, and nothing else | `@fact` `@validate` |
| `fold` | the floor from its facts | `@fact` `@fold` `@floor` |
| `taken` | what stands on each table now | `@fact` `@floor` `@order` |
| `seatRule` | one party sits at one table: two people who seat them at the same moment are told, the second one | `@fact` `@hub` `@floor` |

### facts/modules/gifts.js

| Function | What it does | Keywords |
|---|---|---|
| `isId` | the small checks every fact here needs | `@fact` `@validate` |
| `shape` | a payload with only these fields, each of its kind | `@fact` `@validate` |
| `vBring` | a list of cards, each once | `@fact` `@validate` `@import` |
| `step` | one fact onto its card. Each counts once by its own name, whatever order they come in | `@fact` `@fold` `@money` |
| `view` | cards (each that can be spent, with what is on it and all that happened to it), byId (also by a number that was replaced: then the card it is now, and gone: true), lines (which line of a check is on which… | `@fact` `@fold` `@money` |
| `one` | one card with all that came to it, also from the cards it took the place of | `@fact` `@fold` `@money` |
| `fold` | the cards from their facts | `@fact` `@fold` `@money` |
| `copy` | a copy of what is known, to go on from without touching it | `@fact` `@hub` `@money` |
| `known` | the cards as the hub knows them, with this send's own facts on top: {get(id): a card, lines, uses, done} | `@fact` `@hub` `@money` |
| `checkOf` | one check as the hub knows it at this moment, with its sums: read from its own facts, and those of every check lines came from | `@fact` `@hub` `@order` |
| `usd` | cents as people write them | `@money` |
| `toy` | whether money of practice is in what was paid on a check, and did not go back | `@fact` `@money` |
| `unpaid` | why no gift card of a check is handed out now: null when it is paid for | `@fact` `@money` |
| `left` | what of a payment with a gift card did not go back yet: {cents, tip, had} | `@fact` `@money` |
| `payNo` | why the check's own payment with a gift card cannot be: it goes only with what came off the card, to the cent | `@fact` `@hub` `@money` |
| `backNo` | the same for a refund on the check: it goes only with what went back onto the card | `@fact` `@hub` `@refund` |
| `handed` | whether a line of a check is a gift card that somebody has in their hand | `@fact` `@hub` `@order` |
| `clean` | a number as it was typed, scanned or swiped: capital letters and digits without spaces or dashes | `@card` `@parse` |
| `luhn` | the check digit of payment cards, and ours | `@card` `@validate` |
| `bank` | whether a number is one of a credit or debit card: those have no place here, and nothing of them is kept | `@card` |
| `make` | a new number nobody can guess: sixteen digits, the first a 9, as no credit card has, the last a check digit | `@card` `@identity` |
| `shown` | a number in fours, to read out or type | `@card` `@render` |
| `idOf` | the slow sum a card is kept under | `@card` `@identity` |
| `idNow` | the same at once, where there is no waiting (the practice restaurant's sample days, the proofs) | `@card` `@identity` |
| `readList` | cards out of a spreadsheet saved as CSV, or pasted: {cards: [{number, cents}], bad: [words], shop: words when the list itself looks wrong} | `@card` `@import` `@parse` |
| `boss` | what needs a manager's right, and their PIN | `@fact` `@permission` |

### facts/modules/goods.js

| Function | What it does | Keywords |
|---|---|---|
| `products` | items of one thing (a shirt in three sizes) together, in the order of the menu: [{key, title, items}] | `@catalog` |
| `nameOf` | what a check and a report call it: the thing and which one, never longer than a check takes (80), and always with which one it is | `@catalog` `@render` |
| `plain` | a code without what scanners do to it: spaces, small letters, and zeros in front of a number (a scanner may leave the first one out, or add one) | `@catalog` `@parse` |
| `byCode` | the one item with this barcode, or null: also when two have it, because then a person has to say which | `@catalog` `@search` |
| `search` | the items in which every word is found: name, part of the store, barcode, a few words about it | `@catalog` `@search` |
| `find` | what somebody means who scans or types this: the item with that barcode, all of them when several have it, and else what the words find | `@catalog` `@search` |

### facts/modules/lots.js

| Function | What it does | Keywords |
|---|---|---|
| `isStr` | a lot field's text: non-empty allowed only where said, never longer than max | `@fact` `@auction` |
| `isCents` | whole cents, zero or more, never a dollar decimal (the §1 rule: a price that is not an integer of cents is refused at the door) | `@fact` `@auction` |
| `vSet` | a lot.set's shape, judged on every such fact ever written (law 1): a lotId, and a set naming only known fields, each well-formed | `@fact` `@auction` |
| `vWithdraw` | a lot.withdraw's shape: the lot, an optional reason, and nothing else | `@fact` `@auction` |
| `vRestore` | a lot.restore's shape: just the lot | `@fact` `@auction` |
| `clone` | a fresh value copied in, so a step never keeps a reference into a payload the caller may reuse | `@fact` `@auction` |
| `blank` | one lot's starting shape (no number yet, money zero cents, not withdrawn), before any field is set | `@fact` `@auction` `@fold` |
| `step` | one fact onto the lots: set field by field, withdraw, restore; nothing is ever removed | `@fact` `@fold` `@auction` |
| `view` | byId (every lot, withdrawn ones kept), lots (all), active (in the sale now), notes (two active lots sharing a number — both kept, a person shown the clash; nobody is ever silently merged) | `@fact` `@auction` `@fold` |
| `fold` | the catalog over a set of facts (the full fold IS init + every step + view; one code path with the incremental one) | `@fact` `@auction` `@fold` |

### facts/modules/menu.js

| Function | What it does | Keywords |
|---|---|---|
| `isPhoto` | a picture: a file the hub keeps, named by its own content, or a link with a lock and nothing in it that could end the attribute it is written into | `@fact` `@validate` `@media` |
| `vSet` | a menu.set's shape: the item, and known parts only, each well formed | `@fact` `@validate` `@catalog` |
| `parts` | the shape of a fact that changes a thing of the menu part by part: key names it, and set has known parts only, each well formed | `@fact` `@validate` `@catalog` |
| `vList` | see parts; a list says how many may be picked and of what together, so that no fact leaves it half | `@fact` `@validate` `@catalog` |
| `vShort` | a menu.short's shape: the answer that ran out everywhere, by its name, and who says so; off: it is back | `@fact` `@validate` `@inventory` |
| `vOut` | a menu.out's shape: the item, how many are left, and who says so | `@fact` `@validate` `@inventory` |
| `vAdd` | a menu.add's shape: the item, how many more or less, who says so, and why | `@fact` `@validate` `@inventory` |
| `step` | one fact onto the menu | `@fact` `@fold` `@catalog` |
| `view` | byId (every item ever), items (on the menu now, in the order they are shown) and categories; lists, times and short: the shared lists, the hours things are served, and the answers that ran out | `@fact` `@fold` `@catalog` |
| `levies` | the taxes of their own on an item, as a line of a check takes them along: [{name, ppm}] | `@money` `@tax` `@catalog` |
| `priceAt` | what an item costs at a moment: {cents, deal} | `@money` `@catalog` |
| `fold` | the menu over a set of facts | `@fact` `@fold` `@catalog` |

### facts/modules/menutext.js

| Function | What it does | Keywords |
|---|---|---|
| `tight` | a long run of spaces is one: the patterns below would try every part of it | `@import` `@parse` |
| `cents` | dollars as people type them, in whole cents; null when it is not that | `@money` `@parse` |
| `dollars` | and back | `@money` `@render` |
| `answer` | one answer as text. by: {list, time}, the names of the lists and the hours by their ids | `@catalog` `@render` |
| `question` | a question as a line: "Patty (pick 1) | `@catalog` `@render` |
| `choicesText` | an item's questions, one on each line | `@catalog` `@render` |
| `questionFrom` | one question read back; throws words when it cannot be. find: {list, time}, from a name to what is kept of it, or null when there is none | `@catalog` `@parse` |
| `choicesFrom` | an item's questions, one on each line; throws words | `@catalog` `@parse` |
| `hoursFrom` | hours as people write them, "Mon-Fri 11 am to 2 pm and 5-10 pm" or "17:00-22:00": {days, spans}; throws words | `@clock` `@parse` |
| `hoursText` | and back | `@clock` `@render` |
| `twoPrices` | whether a line has a whole number before its dash and another number at its end: "Tray 10 - 12 people 89.99" or "Burger 9 - add cheese 1.50" | `@money` `@parse` |
| `sized` | sizes with their prices, "Cup 4.99, Bowl 6.99", as a dish at the lowest and what each costs more; null when it is not that | `@catalog` `@money` `@parse` |
| `dishFrom` | a dish's own line: {name, cents, about, sizes}, or null when there is no price on it | `@catalog` `@money` `@parse` |
| `cells` | a table of text: rows of cells, with quotes, by commas, semicolons or tabs, whichever its first line has most of | `@import` `@parse` |
| `table` | a spreadsheet of dishes, its columns by the names other programs give them; null when its first line has no name and price | `@import` `@parse` |
| `read` | the whole menu: {lists, times, items, bad} | `@import` `@catalog` `@parse` |
| `plan` | what it takes to have this menu: [[type, payload]], from what was read (read) and the menu as it is (view) | `@import` `@catalog` `@fact` |
| `sound` | what of a plan would be taken, and in words what would not, with its name: {facts, bad} | `@import` `@catalog` `@validate` |
| `dishLine` | a dish's own line, its name in quotes where it would be read as something else | `@import` `@catalog` `@render` |
| `once` | lists or hours with every name once: the second of the same name gets a number | `@import` `@catalog` |
| `write` | the whole menu as text, which read() reads back | `@import` `@catalog` `@render` |
| `names` | the names of the lists and the hours by their ids, and their ids by their names | `@catalog` |
| `ids` | see above | `@catalog` |

### facts/modules/merchants.js

| Function | What it does | Keywords |
|---|---|---|
| `isStr` | text no longer than max (empty only where allowed) | `@fact` `@crm` `@validate` |
| `common` | what every merchant fact shares: whose it is, an honest `when`, and no field nobody declared; null \| reason | `@fact` `@crm` `@validate` |
| `vSet` | a merchant.set's shape: known fields only, each well-formed, volume in whole cents | `@fact` `@crm` `@validate` |
| `vStage` | a merchant.stage's shape: one of the funnel's stages, never a typo's new one | `@fact` `@crm` `@validate` |
| `vNote` | a merchant.note's shape: words, 1..2000 characters | `@fact` `@crm` `@validate` |
| `nameKey` | a name as the settlement statement matches it (identical to nameKey in packs/shared/reconcile.js) | `@fact` `@crm` `@reconcile` |
| `whenOf` | when a fact happened, as an ISO date: its own `when`, or the moment it was recorded | `@fact` `@crm` `@fold` |
| `step` | one fact onto the book: a field set, a stage move, a note; a move to the stage it is already in says nothing | `@fact` `@fold` `@crm` |
| `view` | book (the lead.js-shaped records every office screen reads, named merchants only), byId, and notes (two merchants under one name: both kept, a person shown the clash) | `@fact` `@crm` `@fold` |
| `record` | one merchant as the record the screens already read (the lead.js shape: a CRM record IS a lead, no adapter) | `@fact` `@crm` `@fold` |
| `fold` | the book over a set of facts (the full fold IS init + every step + view: one code path with the incremental one) | `@fact` `@crm` `@fold` |
| `factsOf` | one CRM record as the facts that rebuild it, oldest first, its own dates kept: [{type, key, payload}] | `@fact` `@crm` `@import` |

### facts/modules/online.js

| Function | What it does | Keywords |
|---|---|---|
| `isId` | an id made of letters, digits and dashes only | `@fact` `@validate` |
| `isMail` | whether something is an e-mail address: plain letters, one @, and nothing that could mean more than one | `@fact` `@customer` `@validate` |
| `vMail` | whether customers get e-mails. to: the store's own address, where their answers go; each: it also gets a note about every new order | `@fact` `@settings` `@validate` |
| `vSet` | when orders are taken: known parts only | `@fact` `@validate` |
| `vPause` | a pause | `@fact` `@validate` |
| `vOrder` | an order as the hub wrote it | `@fact` `@validate` `@order` |
| `vAnswer` | yes with minutes and a check, or no with a reason | `@fact` `@validate` `@order` |
| `step` | the latest settings and pause, each order once, and its first answer | `@fact` `@fold` `@order` |
| `fold` | it all from the facts | `@fact` `@fold` `@order` |
| `shut` | whether orders are taken at a moment: null, or why not in words for a guest | `@fact` `@clock` `@order` |
| `waiting` | the orders that wait for an answer, the oldest first: those of the last day, or of as many days as the store says | `@fact` `@order` |
| `stranded` | orders somebody said yes to whose dishes are not on the check: that screen was switched off between the two. checks: the checks view | `@fact` `@order` |
| `aside` | what is kept for guests though it is on no check yet: orders that wait, and what a yes did not bring onto its check. [{at, order, lines}] | `@fact` `@order` `@inventory` |
| `known` | the orders the hub knows, with this send's own facts on top | `@fact` `@hub` `@order` |

### facts/modules/paper.js

| Function | What it does | Keywords |
|---|---|---|
| `title` | what people call a check, and how it stands on a ticket | `@fact` `@order` `@render` |
| `label` | a check's number with its name | `@render` `@order` |
| `money` | whole cents as people write them | `@fact` `@money` `@render` |
| `gratuity` | a large party's gratuity in words, wherever it stands | `@fact` `@money` `@render` |
| `hour` | a time of day | `@fact` `@clock` `@render` |
| `ticket` | one ticket: where it goes, what to make, and an allergy nobody can miss. word | `@fact` `@print` `@order` |
| `due` | what a printer has not printed yet, oldest first: a ticket for each time something was sent, a slip when the kitchen must stop, and one when a dish that is being made goes to another check: not when it was… | `@fact` `@print` `@station` `@order` |
| `giftWords` | a payment with a gift card in words, with what was left on the card when it was made: that stays true on a copy printed a year later | `@fact` `@print` `@receipt` `@card` |
| `bill` | a check on paper: the bill while something is due, with what a tip comes to, and the receipt afterwards | `@fact` `@print` `@receipt` `@money` |
| `slip` | the slip to sign after a card was held: a line for the tip and one for the total. guest: the copy that goes with the guest | `@fact` `@print` `@receipt` `@card` |
| `gift` | a gift card on paper, to hand out: its number in fours and as a square code, and what is on it | `@fact` `@print` `@card` |
| `test` | a page that only shows that a printer works | `@fact` `@print` |

### facts/modules/past.js

| Function | What it does | Keywords |
|---|---|---|
| `isId` | an id, as free as the menu's and the kitchen's own; a whole number; a thing with only these fields | `@fact` `@validate` |
| `vCut` | one cut | `@fact` `@validate` |
| `fold` | the cuts from their facts | `@fact` `@fold` |
| `since` | how many of a dish were left and when that was said: by a person, or at the last cut when what was sold since is partly put away | `@fact` `@inventory` `@catalog` |
| `idOf` | a screen's own record without what the hub has put away. rows: one thing each, {ev}, {ack}, {unack} or {adopt}; ids: a set of them | `@fact` `@station` `@storage` |

### facts/modules/print.js

| Function | What it does | Keywords |
|---|---|---|
| `isId` | the small checks every fact here needs | `@fact` `@validate` |
| `inside` | a printer's own address in the restaurant's network, and nowhere else: the print hub sends whatever a printer is said to be at | `@fact` `@validate` |
| `vPrinter` | a printer changed, field by field | `@fact` `@validate` `@print` |
| `vAsk` | something asked for | `@fact` `@validate` `@print` |
| `vDone` | the print hub's word | `@fact` `@validate` `@print` |
| `waited` | a dish heard while some printer had its station, before a time when none had: it still waits | `@fact` `@print` `@station` |
| `earlier` | a dish the hub heard of before this printer had its station: another one may have printed it | `@fact` `@print` `@station` |
| `stations` | which stations a printer has from now on, n, after it was o: since when, and from when tickets count | `@fact` `@fold` `@print` `@station` |
| `step` | the printers as they stand, what was asked and what became of it, and what came out of each. from: since when a printer has each station; first: from when its tickets count, which is earlier when another… | `@fact` `@fold` `@print` |
| `fold` | the same from a set of facts | `@fact` `@fold` `@print` |
| `waits` | what one printer still has to print, oldest first (facts/modules/paper.js), each with old: too long ago to be cooked | `@fact` `@print` `@station` `@order` |
| `known` | the printers the hub knows, with this send's own facts on top | `@fact` `@hub` `@print` |

### facts/modules/refused.js

| Function | What it does | Keywords |
|---|---|---|
| `list` | what the hub refused, kept as text wherever the page keeps things (save: called with the text after each change) | `@fact` `@station` `@storage` |
| `once` | a transport that offers each fact until the hub has answered it, and not after a no: the station is given the same answer again. again: which of these facts a hub had taken before (modules/define.js) | `@fact` `@station` `@sync` |

### facts/modules/sale.js

| Function | What it does | Keywords |
|---|---|---|
| `isId` | the small checks every fact here needs | `@fact` `@validate` |
| `day` | a day as it is written, and one that exists | `@fact` `@validate` `@clock` |
| `isNo` | a bidder's number as people say it: digits, or an online name's number with a letter before it | `@fact` `@validate` |
| `part` | one word for a part that is right, or what is wrong with it | `@fact` `@validate` |
| `steps` | steps of a rate as the fee math reads them: [{uptoCents, bp}], rising, the last one open | `@fact` `@validate` `@price` |
| `shape` | the ids a fact must have, the set of parts it may have, and nothing else | `@fact` `@validate` |
| `may` | a part that may be left out | `@fact` `@validate` |
| `vFall` | a lot that went: what it was, how, for how much, to whom | `@fact` `@validate` `@auction` |
| `blank` | a sale nothing is known of yet | `@fact` `@fold` |
| `step` | one fact onto its sale. The first word under an id stands, and what changes one names it | `@fact` `@fold` `@auction` `@money` |
| `fold` | the sales from their facts | `@fact` `@fold` `@auction` |
| `saleOf` | a sale as this hub has it, with what is in the same delivery | `@fact` `@hub` `@auction` |
| `hasPaid` | whether money of a buyer is in: what they were told they owe is then theirs to rely on | `@fact` `@auction` `@money` |
| `checkId` | such a name, from the sale, the number and a part of its own | `@fact` `@auction` `@card` |
| `shut` | whether a sale was closed already when this was written down | `@fact` `@auction` `@clock` |
| `fall` | a lot goes once; pieces of it go until none is left | `@auction` `@permission` |
| `lotOf` | a lot of the list, by its id | `@fact` `@hub` `@auction` |
| `sellerPaid` | whether the seller of a lot that went was paid in this sale | `@fact` `@auction` `@money` |
| `after` | what a changed lot would be, judged like a new one | `@fact` `@auction` `@validate` |
| `vPay` | a buyer's payment | `@fact` `@validate` `@money` |

### facts/modules/schedule.js

| Function | What it does | Keywords |
|---|---|---|
| `isAt` | a real moment in whole milliseconds | `@fact` `@validate` `@clock` |
| `isSeen` | the version somebody was looking at: the id of the fact that made it | `@fact` `@validate` |
| `vSet` | a shift planned or changed | `@fact` `@validate` `@schedule` |
| `names` | a fact that names one thing under key k, and who writes it, with the more it may carry | `@fact` `@validate` |
| `answer` | a yes or no to what is under key k | `@fact` `@validate` |
| `vPublish` | the shifts published together: 1 to 200, none twice, each with the version that is shown; and the time zone they were planned in | `@fact` `@validate` `@schedule` |
| `vCan` | seven days from Sunday, each a list of [from, to] in minutes from midnight; an empty day is a day they cannot work | `@fact` `@validate` `@schedule` |
| `on` | a shift that is on, for everybody to see | `@schedule` |
| `waits` | whether an asking still waits: nothing about the shift that people see has changed since it was asked for | `@schedule` |
| `mayTake` | why this person may not ask for this shift, or null. giver: the offer it would come from | `@schedule` |
| `step` | one fact onto the schedule | `@fact` `@fold` `@schedule` |
| `view` | shifts (byId and a list by start | `@fact` `@fold` `@schedule` |
| `fold` | the schedule over a set of facts | `@fact` `@fold` `@schedule` |
| `about` | what a fact is about: its shifts, its asking, or its time off | `@fact` `@hub` `@schedule` |
| `file` | the facts the hub holds, filed by what they are about, so one fact is judged by the few that matter and never by the whole schedule | `@fact` `@hub` `@schedule` |
| `put` | one fact filed under each thing it is about; an answer to an asking under its shift too. of: which shift an asking is for | `@fact` `@hub` `@schedule` |
| `book` | the part of the schedule one fact is about, as the hub has it now, with this send's earlier facts on top | `@fact` `@hub` `@schedule` |
| `when` | the moment a fact was written, by the later of its two stamps: a screen's clock turned back does not make a shift that has begun one still to come | `@fact` `@clock` |
| `between` | the shifts of a time, as planned or as everybody sees them: {shift, who, start, end, job, note} | `@schedule` |
| `free` | whether somebody can work from start to end by the times they gave, day by day on this device's clock | `@schedule` `@clock` |
| `away` | whether time off takes a shift away: one that begins in it, or runs on past four in the morning of its first day | `@schedule` |
| `warn` | what is wrong with a shift for somebody, in words: at another shift, off, cannot work then, too little rest, or over forty hours. all: every shift near it, the days before and after the week too; from and… | `@schedule` |
| `minutes` | the minutes of some shifts | `@schedule` |
| `cost` | what a week of shifts costs in whole cents at each person's hourly rate, everything over forty hours at time and a half. unknown: the people with no rate | `@schedule` `@payroll` `@money` |
| `fill` | a first draft for the open shifts of a week: only people who do that job (their own, or one they had a shift for), only when nothing is wrong with it, the fewest hours first | `@schedule` |

### facts/modules/settings.js

| Function | What it does | Keywords |
|---|---|---|
| `partyPart` | a gratuity as a part in millionths: 0 for none | `@fact` `@validate` |
| `partyWhy` | a large party's gratuity: {steps: up to 3 of {guests, ppm}, from fewer to more guests, taxed}. more: names a check's own copy may add (checks.js) | `@fact` `@settings` `@validate` |
| `vSet` | a settings.set's shape, judged on every one ever written: known settings only, each well formed, and nothing beside them | `@fact` `@settings` `@validate` |
| `changeNow` | what a new change may not do, though one already on file stands: a tax rate nobody charges, or a rule for when a sale counts that starts on any day but the one it is made | `@fact` `@settings` `@report` `@tax` `@validate` |
| `step` | one change onto the shop's settings; the rules for when a sale counts are kept in order of the day they start | `@fact` `@fold` `@settings` |
| `fold` | the shop's settings over a set of facts | `@fact` `@fold` `@settings` |

### facts/modules/ship.js

| Function | What it does | Keywords |
|---|---|---|
| `isState` | whether two letters are a place the mail goes to | `@fact` `@validate` |
| `fits` | whether a ZIP code is one, and lies in that state | `@fact` `@validate` |
| `stateOf` | the state a ZIP code lies in, or '' | `@fact` `@validate` |
| `vShip` | how a store sends. cents: for one order; free: from so much in goods on, or null for never; within: so many working days until it goes out; places: the states it sends to, each with its tax in millionths… | `@fact` `@validate` `@settings` `@tax` |
| `vTo` | an address as the hub wrote it down. at: the place whose tax counted | `@fact` `@validate` `@customer` |
| `typed` | an address as somebody typed it: {ship} without at, or {why} in words for them. name: who ordered, for a parcel that says no other name | `@fact` `@customer` `@parse` |
| `place` | what counts for an address: {at, taxPpm, fee}, or null when the store does not send there | `@fact` `@tax` |
| `price` | what sending costs. lines: [{cents, qty, more}], each at the price it is sold at; more: what one of it costs besides, because it is large or heavy: that is paid even when sending is free | `@fact` `@money` `@order` |
| `vSent` | that it is on its way: with whom, and the number to follow it by | `@fact` `@validate` `@order` |
| `byPlace` | what was sold in a time, by the place whose tax counted, for the forms a state wants: [{at, taxPpm, n, goods, ship, taxed, tax, back: {goods, taxed, tax}}], what was sold in the store (at: '') first. here:… | `@report` `@tax` `@money` |

### facts/modules/staff.js

| Function | What it does | Keywords |
|---|---|---|
| `employeeRule` | employee.set, after self-or:employees passed: owners, a person's own few fields, and never the last active owner | `@fact` `@permission` `@employee` `@owner` |
| `firstOk` | what a brand-new shop's first fact must be: its owner, active (define.js asks before anyone is on staff) | `@fact` `@employee` |
| `staffNow` | the staff list as the hub judges by it: the shop's fold of its facts so far, with this send's own laid on top | `@fact` `@fold` `@permission` |
| `outrankedTell` | a change to a person's PIN, on/off, role or permissions (or the role lists) that a change dated later already decides: admitted, and said (the shop's 56c2967f, its words: aggregates/staff.js outrankedAlert,… | `@fact` `@permission` `@employee` `@watchdog` |
| `pinned` | the shop's list of facts its hub PIN-checks decides which of these need a pass, so the two can never disagree | `@fact` `@permission` |
| `can` | may this person do this, by a staff fold's role lists (the owner always, then their own override, then the role) | `@fact` `@permission` |

### facts/modules/stock.js

| Function | What it does | Keywords |
|---|---|---|
| `isAmount` | a whole number of millionths, from zero up | `@fact` `@validate` |
| `maybe` | an amount, or null for none given | `@fact` `@validate` |
| `vSet` | a thing's known parts only, each well formed | `@fact` `@validate` `@inventory` |
| `lines` | a list of 1 (or none) to 300 lines, each naming a thing once, with an amount and what else `more` allows | `@fact` `@validate` |
| `vRecipe` | a recipe: what one uses. Only a choice (mod) may leave something out | `@fact` `@validate` `@inventory` |
| `vGot` | a delivery. `at` is when it came, when that was before a count that had it in it already | `@fact` `@validate` `@inventory` `@money` |
| `vCount` | a count. `at` is when each thing was counted: a count of the whole walk-in is sent when it is done, and the kitchen kept cooking | `@fact` `@validate` `@inventory` |
| `vWaste` | thrown away | `@fact` `@validate` `@inventory` |
| `back` | a time somebody gave for what they write down now: at most a day back (a bill: two weeks), and never still to come | `@inventory` `@clock` |
| `step` | one fact onto the shelf. A delivery, count or waste is a slip; the first under an id stands, and one taken back never counted | `@fact` `@fold` `@inventory` |
| `view` | byId and things (on the shelf now, by place and name), the slips that stand (oldest first), and the recipes | `@fact` `@fold` `@inventory` |
| `fold` | the stock over a set of facts | `@fact` `@fold` `@inventory` |
| `key` | the name a recipe is kept under: a dish, or a choice on it | `@inventory` |
| `slips` | the ids of slips the hub holds, read once and then only what is new, with this send's earlier ones | `@fact` `@hub` `@inventory` |
| `fresh` | a slip's id is new | `@fact` `@hub` `@inventory` |
| `uses` | what one of a dish uses with these choices, by the recipes in force then | `@inventory` `@catalog` |
| `used` | what a check used and when: every line the kitchen got | `@inventory` `@order` |
| `story` | every thing's story, move by move | `@inventory` `@report` `@money` |
| `order` | what to order: everything at or under its low mark, up to par, in whole packs when it is bought in packs. need 0: nobody said up to how much. [{thing, on, need, packs}] | `@inventory` `@supplies` |
| `dish` | what one of a dish costs to make, in whole cents; unknown: the things in it nobody has a price for yet; none: there is no recipe | `@inventory` `@catalog` `@money` |
| `enough` | how many of a dish what is on the shelf should be enough for, or null when it is not known | `@inventory` `@catalog` |

### facts/modules/till.js

| Function | What it does | Keywords |
|---|---|---|
| `isId` | the small checks every fact here needs | `@fact` `@validate` |
| `shape` | a payload with only these fields, each right | `@fact` `@validate` |
| `id` | an id, and whole cents, as words when they are not | `@fact` `@validate` |
| `fold` | the drawers from their facts | `@fact` `@fold` `@money` |
| `inside` | whether something written then, at that register, belongs to a drawer | `@fact` `@money` |
| `cash` | every time cash went in or out of a drawer for a check: {kind, cents, on, h, at, by} | `@fact` `@money` |
| `sums` | what should be in a drawer: {start, sales, tips, back, moved, should, off}. off: what was counted less what should be there, null before it was counted. checks: the checks view | `@fact` `@money` `@report` |
| `loose` | the cash of a time that went in or out where no drawer was begun, by register: [{at, cents, by: [ids]}] | `@fact` `@money` `@report` |
| `known` | the drawers the hub knows, with this send's own facts on top | `@fact` `@hub` `@money` |

### facts/modules/timeclock.js

| Function | What it does | Keywords |
|---|---|---|
| `isMs` | a real moment in milliseconds | `@fact` `@validate` |
| `vBreak` | why a break fact is malformed, or null | `@fact` `@timeclock` |
| `foldBreaks` | breaks by shift: { byShift: { shiftId: [{start, end\|null}] } }; an end closes that shift's open break; a fix puts what somebody with the payroll right says in the place of all of them. said: the end was… | `@fact` `@fold` `@timeclock` |
| `admitBreak` | a new break must name a real-looking shift id | `@fact` `@timeclock` |
| `wageRule` | a wage on a clock-in is a pay figure, and a clock-in is never PIN-checked (nobody is kept off the clock), so no tablet writes one: the person's wage from setup applies, as the app has sent none since the… | `@fact` `@timeclock` `@payroll` |
| `hm` | local HH:MM, as the clock station shows the wall clock | `@fact` `@timeclock` |
| `punches` | DB.punches' exact shape from the facts: [{staffId, name, in, inTs, out, outTs, breaks:[{start,startTs,end,endTs}], wage}]. staff: { byId } (the staff module's list) for names; a voided shift never pays, so… | `@fact` `@timeclock` `@payroll` |
| `openShift` | the open shift of a person (its id is the clock.in fact's), or null | `@fact` `@timeclock` |
| `notOwn` | nobody puts right their own hours: somebody else with the payroll right does | `@fact` `@timeclock` `@payroll` `@permission` |
| `vSigned` | the worker's answer to a change of their hours: which change, right or not, and their words | `@fact` `@timeclock` `@payroll` `@validate` |
| `changeRule` | a change of somebody's hours: never one's own, and it says why, because the worker is shown it | `@fact` `@timeclock` `@payroll` `@permission` |
| `vFix` | the breaks of one shift as they were: up to 20, one after the other, and why they are changed | `@fact` `@timeclock` `@payroll` `@validate` |
| `shiftOwner` | whose shift a break or a change is for, as the hub knows it: a person's id, or null while it has not heard of that clock-in | `@fact` `@timeclock` |
| `breakRule` | a break is on one's own shift | `@fact` `@timeclock` `@permission` |
| `vRate` | what somebody earns an hour from a moment on, in whole cents | `@fact` `@payroll` `@validate` |
| `rateRule` | not one's own, and not from a day still to come: until then the old one would be gone already | `@fact` `@payroll` `@permission` |
| `rates` | everybody's rate over time | `@fact` `@payroll` `@fold` |
| `rateAt` | the rate that held at a moment, in cents; 0 when none was ever set | `@fact` `@payroll` |
| `fixRule` | never on one's own shift, whoever the fact says it is about: the hub looks up whose shift that is | `@fact` `@timeclock` `@payroll` `@permission` |
| `timeRule` | the time on a punch: never later than the moment it was written, and somebody who has left punches only for work before that | `@fact` `@timeclock` `@payroll` `@permission` |

### facts/modules/tips.js

| Function | What it does | Keywords |
|---|---|---|
| `isId` | the small checks every fact here needs | `@fact` `@validate` |
| `vRule` | how tips are shared | `@fact` `@validate` |
| `vLines` | one list of a closed day: what is given is what is got, to the cent | `@fact` `@validate` `@money` |
| `vDay` | a closed day: its tips, and the gratuities of its large parties beside them | `@fact` `@validate` `@money` |
| `fold` | the rule and the closed days from the facts | `@fact` `@fold` `@money` |
| `share` | one day's split. people: [{emp, job, minutes, tips, boss}], tips in whole cents (less than nothing when more was given back) | `@fact` `@money` `@payroll` |
| `has` | what a person has in the end | `@fact` `@money` `@payroll` |
| `dayRule` | nobody who runs the place takes from the others' tips | `@fact` `@hub` `@payroll` |

### facts/news.js

| Function | What it does | Keywords |
|---|---|---|
| `usd` | cents as people write them; and text that cannot become markup | `@money` |
| `due` | which letter an order is due: {kind, key, hold?}, or null. s: its state as its customer may see it (facts/online.js news). hold: how long it must have been so before anybody is told: a "no" because nobody… | `@hub` `@order` |
| `letter` | the letter itself: {subject, text, html}. n: what the store says of itself; link: the order's own page, or ''; more: {fixed: its number was put right, off: somebody had said yes to it, and it was taken off… | `@render` `@order` `@customer` |
| `page` | a letter as a page: no picture and nothing from elsewhere, so it tells nobody that it was opened | `@render` |
| `lasts` | whether it is still worth saying days later: that it lies there, or was taken off | `@clock` `@order` |
| `newsDesk` | looks for news and hands each letter over, once. opts: {door (facts/online.js), mails (mails/mails.js), url: the store's public address, wait: a test's shorter waits, copy: the shop was just put back from a… | `@hub` `@order` `@customer` |
| `ripe` | whether what must hold for a while has held: by a clock that nobody can put forward or back | `@clock` `@order` |
| `look` | one look: every order that is due a letter gets it | `@hub` `@order` |
| `words` | the words of one letter, when its turn has come: as things are now | `@hub` `@order` |
| `fresh` | the store's note to itself | `@render` `@order` |
| `tick` | looks in a moment: several things said at once are one look | `@hub` |

### facts/online.js

| Function | What it does | Keywords |
|---|---|---|
| `guestDoor` | opts: hub, write (the hub's own voice, facts/server.js), pay (the door for cards, facts/pay.js, when this hub has one), home (whether an address is the restaurant's own: all its guests share it), texts and… | `@hub` `@order` |
| `read` | everything new since the last time | `@hub` |
| `left` | how many are left of every dish that is counted, read off all checks once and kept until something changes | `@hub` `@inventory` |
| `kept` | how many of a dish are kept for guests though they are on no check yet | `@hub` `@inventory` `@order` |
| `show` | what a guest may see of the menu | `@hub` `@catalog` |
| `asks` | one question of a dish as a guest may see it: what ran out, and when an answer is served that is not served now | `@hub` `@catalog` |
| `parcel` | the address of an order that is sent, with its tax and what sending costs: {ship, at, cents}, or why not | `@hub` `@order` `@tax` `@money` |
| `good` | see above. The hub's own page for one thing (facts/server.js) says it to a search engine too | `@hub` `@catalog` |
| `dish` | one dish as the guest picked it, priced by the hub: the line, or why not | `@hub` `@order` `@validate` |
| `markOf` | what tells two orders apart: everything the guest picked and wrote | `@hub` `@order` |
| `coming` | orders whose dishes are not on a check yet but may still be: they wait for an answer, or their card is being checked, or somebody just said yes. {at, lines} each | `@hub` `@order` `@inventory` |
| `unpaid` | an order nobody paid for keeps things off the shelf for days, and the name on it may be made up: so there is an end to what one of them, one phone and one address may keep before somebody here has looked at it | `@hub` `@order` `@inventory` `@permission` |
| `order` | one order in. from: the address it came from | `@hub` `@order` |
| `state` | what became of an order | `@hub` `@order` |
| `taking` | whether its card is being asked or charged right now: how that ends is known in a moment, and no letter says "paid" before | `@hub` `@card` `@order` |
| `owed` | whether its card is still only held, though somebody said yes: then nobody writes "paid" | `@hub` `@card` `@order` |
| `news` | what e-mails are written from (facts/news.js): how the store wants them, and every order that still has news, each with what its customer may see. said: when the newest of it was said. only: of this one… | `@hub` `@order` `@customer` |
| `addressOf` | the address a request came from: what a proxy on this same machine says of it, and else the other end of the line | `@hub` `@permission` |

### facts/past.js

| Function | What it does | Keywords |
|---|---|---|
| `keysOf` | what a fact is about, as names shared by all that must stay together: a check, a card, a link, an order from a phone, a party that waited. null: it is about none of them | `@fact` `@order` `@card` |
| `aboutOf` | the same for what just came in: a word about a gift card stays at hand for good, and its check must be there too when it is judged (facts/modules/gifts.js) | `@fact` `@hub` `@money` |
| `heard` | when a fact was written, or when the hub heard it, whichever is later | `@fact` `@clock` |
| `ended` | what ended before a time: {groups: [{facts, keys, checks}], loose: facts about no check that nobody needs any more} | `@fact` `@order` `@card` `@print` |
| `words` | what a cut says: how much there should be of everything in the kitchen at that time, and how many of the dishes that are counted. before: the cut before it, or null. store: see moves in facts/modules/checks.js | `@fact` `@inventory` `@catalog` |
| `pack` | the facts of one check as they lie in the file: small, and back again | `@storage` |
| `openPast` | past.db beside a facts database | `@fact` `@hub` `@storage` |
| `mine` | a file that a copy shares (tools/copy-shop.js) is made this folder's own before anything is written to it, so a copy never changes | `@backup` `@storage` |
| `look` | opens the file when there is one, and prepares what is asked of it | `@storage` |
| `writes` | an error unless something can be written into it | `@storage` `@error` |
| `fail` | remembers that the file cannot be used, for whoever looks after the server | `@storage` `@error` |
| `ready` | everything that is asked of the file | `@storage` |
| `close` | closes it | `@storage` |
| `done` | the number of the last cut that is in the file, 0 for none | `@storage` |
| `move` | moves everything that ended before a cut out of facts.db, which no hub may have open: all of it or nothing | `@fact` `@storage` `@money` |
| `finish` | before the hub opens facts.db: does a move that was announced and not done. {missing: past.db is not there, or an older one than facts.db knows of} | `@startup` `@storage` |
| `settle` | a check that was being brought back when the power went: when all of it is at hand, it is taken out of past.db, so it lies in one place | `@startup` `@storage` |
| `meet` | brings back what these facts, or one check by its id, are about: into facts.db first, then out of past.db | `@hub` `@order` `@money` `@storage` |
| `waits` | a delivery while past.db cannot be used: which of its facts are about a check that is not at hand and does not begin in it | `@hub` `@order` `@money` `@card` `@error` |
| `due` | whether it is time to put old checks away, and before when: the last cut is a week ago, and nobody wrote anything for half an hour (ten minutes, when it is a week late: some places are never quiet for long) | `@fact` `@clock` |
| `read` | a past.db looked through without a hub, as the tools do that make and check copies: {cut, n: how many facts lie in it}. each: gets every one of them | `@backup` `@storage` |
| `zip` | an answer made small for the way to a screen | `@fact` `@hub` |

### facts/pay.js

| Function | What it does | Keywords |
|---|---|---|
| `payDoor` | opts: desk, set (the shop's settings as they are now), place (where a guest can pay a person instead), tipless (nobody is asked for a tip here), tell, home (whether an address is the restaurant's own) | `@hub` `@card` |
| `offer` | what a page needs for a card | `@hub` `@card` |
| `card` | a token begins with a 9, which no card does: a card number that ever came here by mistake is not looked at, kept or sent | `@hub` `@card` `@validate` |
| `heard` | a card of an order was declined: when it is one of many, strangers' cards go one at a time for half an hour, and the owner hears of it at that moment | `@hub` `@permission` `@audit` |
| `abuse` | whether cards are being tried out: on this link, or, with no link, by strangers | `@hub` `@permission` |
| `young` | begin: a card on its way. ask: what the desk writes down; more: facts that belong to it, all or none; again: the phone sent this number before and heard nothing. young: a hub that was just put back from an… | `@hub` `@card` |
| `begin` | see above | `@hub` `@card` |
| `find` | the check behind a link: {link, c}, or why there is none | `@hub` `@card` `@money` |
| `pay` | see above | `@hub` `@card` `@money` |
| `judged` | the same, without a word on how certain a no is | `@hub` `@card` `@money` |
| `said` | what became of a card, in a guest's words: asked, paid, no (and why), unknown | `@hub` `@card` |
| `state` | see above | `@hub` `@card` `@money` |

### facts/practice/build.js

| Function | What it does | Keywords |
|---|---|---|
| `read` | reads a file as git stores it | `@demo` |
| `collect` | every module from the first one on, each with where its requires land | `@demo` `@hub` |
| `server` | the server as one file: window.PracticeServer | `@demo` `@hub` |
| `page` | one of the shop's own pages for the practice shop: the same, with practice/screen.js before its first script | `@demo` `@render` |
| `build` | everything it makes: file → text | `@demo` |

### facts/practice/keep.js

| Function | What it does | Keywords |
|---|---|---|
| `as` | other names than the restaurant's, for another practice shop: said once, before anything else | `@storage` |
| `has` | whether a yes was given here before | `@storage` |
| `wait` | one request of the database as a promise | `@storage` |
| `done` | a whole transaction: it is on the disk when this ends, or it says why not | `@storage` |
| `base` | the database, made the first time | `@storage` |
| `load` | takes the record for this window and reads it: {shop, from, more}, or null when there is none | `@storage` `@startup` |
| `write` | writes what is new since the last time, all of it or nothing | `@storage` |
| `save` | keeps this state. A promise that ends when it is on the disk; states that come while one is written go together | `@storage` |
| `more` | the small things the screens remember, kept with the next state | `@storage` `@station` |
| `gone` | takes the whole database away | `@storage` |
| `start` | a yes: from here on it is kept | `@storage` `@permission` |
| `clear` | takes all of it off this device, the mark first | `@storage` `@permission` |
| `taken` | whether another window has it now | `@storage` |

### facts/practice/node.js

| Function | What it does | Keywords |
|---|---|---|
| `from` | text (utf8 or hex), a list or other bytes, as Bytes | `@demo` |
| `concat` | several pieces as one | `@demo` |
| `out` | what one hash gives: words in hex, or the bytes | `@demo` |
| `createHash` | SHA-256 of what it was given, as Node's createHash | `@demo` |
| `createHmac` | HMAC-SHA-256, as Node's createHmac: what signs a PIN pass | `@demo` `@permission` |
| `timingSafeEqual` | whether two of the same length are the same | `@demo` `@permission` |
| `randomBytes` | bytes nobody can guess | `@demo` |
| `nothing` | what there is nothing to do for, and what cannot be done | `@demo` |
| `createServer` | a web server that listens to nobody | `@demo` `@hub` |
| `answer` | one request {method, url, headers, body, from}: a promise of {status, headers, text} | `@demo` `@hub` |

### facts/practice/open.js

| Function | What it does | Keywords |
|---|---|---|
| `secret` | letters nobody can guess | `@demo` |
| `pretendTexts` | texts that go nowhere: each is handed to `got`, which shows it on the pretend phone | `@demo` `@sms` |
| `pretendMails` | e-mails that go nowhere: each is handed to `got`, which shows it on the pretend phone (the real ones: mails/mails.js) | `@demo` `@customer` |
| `practiceShop` | the hub of one practice shop. kind: {kind: store or nothing, modules, shop: {fill, PEOPLE, NAME}, online: whether cards are taken on a guest's phone} | `@demo` `@hub` `@startup` |
| `open` | opens it. saved: what keep.load gave, or null for a new one with its sample days. o: {save(snapshot), text(one), mail(one)} | `@demo` `@hub` `@startup` |

### facts/practice/sale.js

| Function | What it does | Keywords |
|---|---|---|
| `fill` | writes the sample house onto an empty hub, as it stands at `now` | `@demo` `@hub` `@fact` |

### facts/practice/shelf.js

| Function | What it does | Keywords |
|---|---|---|
| `fill` | writes the sample store onto an empty hub, as it stands at `now` | `@demo` `@hub` `@fact` |

### facts/practice/shop.js

| Function | What it does | Keywords |
|---|---|---|
| `pick` | a group of choices: its options with their prices in cents | `@demo` `@catalog` |
| `micro` | so much, in millionths as the shelf counts | `@demo` `@inventory` |
| `fill` | writes the sample restaurant onto an empty hub, as it stands at `now` | `@demo` `@hub` `@fact` |

### facts/practice/write.js

| Function | What it does | Keywords |
|---|---|---|
| `team` | people from [id, name, role, PIN, job, rate] | `@demo` `@employee` |
| `lock` | the PIN of one of them as it is kept | `@demo` `@employee` |
| `dice` | numbers that look like chance and are the same every time, so the sample always adds up the same | `@demo` |
| `write` | writes what happened, [{at, type, p, who, station}], in the order it happened, each by its own screen's clock. p may be a function, asked when it is its turn; id is there after | `@demo` `@hub` `@fact` |

### facts/print/escpos.js

| Function | What it does | Keywords |
|---|---|---|
| `clean` | letters a printer knows (code page 1252, the part it shares with Latin 1) | `@print` `@validate` |
| `wrap` | words in lines no wider than this, broken between words where that can be | `@print` `@render` |
| `lacks` | whether a printer lacks letters of these words: then an allergy may be a row of question marks | `@print` `@validate` |
| `bytes` | a page as bytes. o: {wide: letters on a line, again: it may have come out before} | `@print` `@render` |
| `kick` | the pulse that opens a cash drawer hanging on a receipt printer | `@print` `@drawer` `@money` |

### facts/print/hub.js

| Function | What it does | Keywords |
|---|---|---|
| `keep` | the record on this computer: one fact on each line, so it goes on where it was after a power cut | `@print` `@storage` `@station` |
| `printHub` | o: {hub: its address, name, token, dir, send (for the proofs), every (ms), again (ms until a printer is tried again), say (words for whoever looks at this computer)} | `@print` `@station` |
| `onWay` | remembers on disk that these are on their way to a printer, before they are: after a power cut it is known that they may be there. n: 0 forgets them | `@print` `@storage` |
| `read` | everything new in the record | `@print` `@fact` `@fold` |
| `write` | writes a word of its own | `@print` `@fact` |
| `around` | what a page needs to know about the shop | `@print` `@render` |
| `make` | what one ask comes to: {data} to send, or {no: why not} | `@print` `@order` |
| `maybe` | what may have come out at another printer, of the dishes that were there before this one had their station | `@print` `@station` |
| `next` | the next thing for one printer: {marks: what it is, data(again), done: what to write down once it came out}, or null | `@print` `@station` |
| `look` | the printers and what is asked, as they stand now | `@print` `@fold` |
| `work` | empties one printer's line, one page after the other | `@print` `@station` |
| `round` | once around: takes in what is new, and sees to every printer of its own | `@print` `@sync` |
| `due` | whether old checks were put away that are still here, and nothing has happened for a while, so whoever runs this may close it and begin again | `@print` `@clock` |

### facts/print/send.js

| Function | What it does | Keywords |
|---|---|---|
| `wrong` | what is wrong with a printer, by its own two answers (is it ready, has it paper); empty when nothing is | `@print` `@error` |
| `network` | a printer in the network. o: {host, port, wait: how long the paper may take, and for the proofs call, ask, bye} | `@print` |
| `local` | a printer this computer has itself, by its name there: on Windows the name it is shared under. o: {share} | `@print` |
| `send` | sends a page to a printer as it is set up | `@print` |

### facts/server.js

| Function | What it does | Keywords |
|---|---|---|
| `sameKey` | the operator key check: SHA-256 both sides, compared in constant time | `@fact` `@hub` |
| `send` | one JSON answer, never cached | `@fact` `@hub` |
| `refuse` | a refusal that also ENDS the connection: a refused sender is cut off, never left streaming a body for a minute (pre-push review: after a 401 the old answer kept reading — gigabytes in seconds from one client) | `@fact` `@hub` |
| `serveOffice` | an --office hub's own page answers: the office screens (no merchant is in them — the book needs a device key), and / opens the CRM pointed at this hub | `@fact` `@hub` `@crm` |
| `appCode` | the code in the shop app's address: made from the operator key, so it stays the same and nobody can work it out | `@fact` `@hub` `@permission` |
| `readApp` | the shop's own downloaded app, ready to hand out: the customer list a build can carry is taken out (devices get customers from the hub, with their key) | `@fact` `@hub` `@customer` |
| `startHubServer` | start a hub on a database file: resolves {url, port, hub, store, server, close}; rejects when another hub holds the file | `@fact` `@hub` |
| `shopNow` | what the orders' guard (hub-guard.js) asks about one push: which device sent it, whether the shop has a manager to ask, what it lets a counter do by itself, and whose yes came with each order | `@fact` `@hub` `@permission` |
| `readJson` | the body as JSON, with the front door's limits: a sender with no known key (device token or operator key) gets 64 KB | `@fact` `@hub` |
| `pastDoor` | answers one question about the checks that were put away | `@fact` `@hub` `@report` `@station` |
| `photoIn` | a picture as it is: only from a device of the shop, and never more than a picture may be | `@hub` `@media` |
| `shopPage` | one of the store's public pages | `@hub` `@catalog` |
| `readForm` | a small web form (how Twilio calls back), as plain names and values | `@fact` `@hub` `@sms` |
| `close` | stop answering, and close the database only if this server opened it | `@hub` `@shell` |
| `runHub` | a hub that puts its old checks away by itself: once a week, at a quiet moment, it closes, the checks are moved, and it opens again on the same address, a second or two later | `@fact` `@hub` `@clock` `@storage` |
| `voiceOf` | the server's own voice: facts it writes itself, all of them or none that matter: true when the hub took every one. list: [{type, key, payload, actor?}] | `@fact` `@hub` `@identity` |
| `helpDesk` | writes calls for help down as the server's own facts | `@fact` `@employee` `@clock` |
| `freshCopy` | whether this hub was started from a copy a moment ago: the mark in the copy (hub.js takes it away), or, when it was started once more within five minutes, the one left here | `@startup` `@backup` `@card` |

### facts/station/record.js

| Function | What it does | Keywords |
|---|---|---|
| `put` | records one fact on station S under actor (none: no actor on it); a refused fact goes to refused(why) and the answer is false, never a throw | `@fact` `@employee` |
| `saver` | a kit's onSave: who() names the person once per save, every fact goes through rec under them, then sync(). o (each optional, each one kit's own need, named so the differences show): before(facts) runs… | `@fact` `@sync` `@employee` |

### facts/station/views.js

| Function | What it does | Keywords |
|---|---|---|
| `make` | the folds a page reads, kept one fact at a time and reused until a fact arrives, with the screen check, over what the page hands in | `@fold` `@render` |
| `memo` | a page's views made once per new fact: build() runs when the log grew (or was replaced) since the last answer; each call gets a fresh wrapper and fresh top-level lists, so a caller that sorts or reassigns… | `@render` `@fold` |
| `logFold` | one aggregate's answer over this tablet's whole log (V2[name]: 'till', 'inbox', 'textLog', 'punches' …), for every screen, tick and kit that used to fold all history itself: its follower's answer, or a… | `@render` `@fold` |
| `foldOnce` | one aggregate's answer over the whole log, worked out once per new fact: through its follower when the aggregate carries inc, else folded whole; the screen check looks it over (memoCheck) | `@fold` |
| `followMaintSoon` | the idle moment's work for the followers (core/incfold.js maintain; lazy: no copy of a fold's state ever lands on a tap): 2.5 s after the last new fact, one aggregate's checkpoint per quiet moment, until… | `@fold` `@render` |
| `followerOf` | the follower of one aggregate's fold over this tablet's log (core/incfold.js follower: fed only what the log gained since the last call; a replaced log, or a shorter one, starts it over), made on first use;… | `@fold` |
| `memoCheck` | the SCREEN CHECK (localStorage custompos-freeze-views = 1, for whoever clicks through every screen before the switch) | `@render` `@proof` |
| `checkSay` | the screen check's differences said once each, after the memo holds the answer (the page's say: the console, and the tablet's error log, 🩹 Errors) | `@proof` `@error` |
| `canonOf` | a fold's answer as one text for the screen check | `@proof` |
| `freshTop` | a fold's answer with its own top-level lists (what is inside them is shared, and read-only) | `@render` |

### facts/store.js

| Function | What it does | Keywords |
|---|---|---|
| `kindOf` | what the bytes are: jpg, png or webp by how they begin, else empty | `@media` `@validate` |
| `photoDoor` | keeps pictures in one folder: written beside and then named, so that half a picture is never one | `@media` `@hub` `@storage` |
| `esc` | text that cannot become markup, and data that cannot end the script it stands in | `@render` |
| `front` | the public addresses. opts: page (the text of shop.html), good(id) and menu() (facts/online.js), url (the shop's own address, or empty: then nothing is said that needs it) | `@catalog` `@hub` |
| `one` | the page of one thing | `@render` `@catalog` |

### facts/store/browser.js

| Function | What it does | Keywords |
|---|---|---|
| `clone` | a deep copy through JSON, so nothing the station holds shares an object with the store; undefined stays undefined | `@storage` |
| `openBrowserStore` | opens this tablet's IndexedDB and reads it all once, before the station is made; with no IndexedDB, no station id, or a store that cannot be opened or read, it refuses and replaces nothing | `@storage` `@station` |
| `makeStore` | the synchronous store over what was read: every write joins one ordered, batched queue retried with backoff; a write is refused while the store is behind or closed, and a tab whose lease another tab took is… | `@storage` `@sync` |
| `markRow` | the cursor mark is ONE row in meta, overwritten, in the same ordered queue as the facts (so it still lands only after the facts it covers): a pull that moves the cursor no longer adds a journal row forever… | `@storage` `@sync` |
| `lastFlush` | E88 (batch `sync` 9/25): the page is going away | `@storage` `@station` |
| `load` | the journal, read into the page | `@storage` |

### facts/sync/http.js

| Function | What it does | Keywords |
|---|---|---|
| `httpHub` | a station's wire to the hub over fetch; the device key rides in a header as well as the body (E31) | `@sync` `@hub` |
| `call` | one call to the hub; the device key rides in the x-custompos-token header too, so the hub's front door knows the sender before it reads a byte of the body (E31, 9/25); waitMs: a pull's own longer wait (E68)… | `@sync` `@hub` |
| `paced` | E68: the weak-signal pace | `@sync` `@hub` |
| `attach` | a station's commits go over the wire; enrolment stays the operator's step, so the station must already hold its access token | `@sync` `@hub` `@station` |

### facts/sync/sync.js

| Function | What it does | Keywords |
|---|---|---|
| `attach` | wires a station's commits to an in-process hub, and enrols a first-boot station there as the operator would; never takes an id another device holds | `@sync` `@hub` `@station` |
| `detach` | cuts a station off its hub: its commits have nowhere to go until it is attached again | `@sync` `@station` |
| `newPullOut` | a pull's tally at zero: added, refused, acked, adopted, lost, epoch changed, chunks | `@sync` |
| `applyAnswer` | one answer from the hub, applied: 'more' to ask again, 'stop' when done (or refused, or deferred) | `@sync` `@fact` |
| `pullFailed` | a pull that threw: noted on the station and on the tally; the facts stay owed, nothing is lost | `@sync` `@error` |
| `atOf` | the id of the fact the station holds at its cursor, for the hub's rewind check (E6); a station without it says nothing | `@sync` |
| `pull` | everything after my cursor from an in-process hub, chunk by chunk, through the one answer-applier; a read-only window pulls nothing | `@sync` `@hub` |
| `pullAsync` | the same pull against a hub that answers with a Promise (the wire); stops if the window went read-only while an answer was on its way | `@sync` `@hub` |
| `home` | the back-to-Home cycle: commit, pull, and commit again at once when the hub is new or lost my facts | `@sync` `@hub` |
| `homeAsync` | the back-to-Home cycle over the wire: commit, pull, and re-offer at once when the hub is new or lost my facts | `@sync` `@hub` |

### hub-guard.js

| Function | What it does | Keywords |
|---|---|---|
| `cents` | dollars as whole cents | `@money` |
| `hasItems` | true when a record carries items, as an order does | `@order` |
| `isOrder` | true for a record that is an order; an auction lot is kept in the same place and is none | `@order` `@validate` |
| `damaged` | why a record cannot be kept at all, or '' when it is sound | `@hub` `@validate` |
| `makeGuard` | makes the guard out of the hub's own rules for joining two copies, so it judges exactly what would be kept | `@hub` `@permission` `@money` |
| `keepLines` | what was sent, with every line on file put back as it is on file (added to, never rewritten) and one line sent several times taken once; the same object when nothing had to change | `@money` `@merge` |
| `worth` | what an order comes to in cents for what the customer kept: items less their part of the discount, tax as written on it, tip and round-up | `@order` `@money` `@tax` |
| `gives` | what an order gives its customers in all, now: the least they owe for it, the most gift card money and the most points | `@order` `@credit` `@money` |
| `counts` | what each line really counts for on a customer now, in the unit of its kind: a line that was replaced by one for the whole sale, or stands before a brought-in number, counts for nothing | `@customer` `@money` |
| `samePerson` | does the order still belong to who it belonged to? Two registers may have found one person twice, by the same phone, and a name may become a customer; but not once the order is finished, for then it has… | `@order` `@customer` `@identity` |
| `order` | what about this order needs a yes | `@order` `@permission` `@refund` `@price` |
| `holds` | a payment from a house account, a gift card or points stands on a customer too, as a line with the payment's own id and amount; without it nobody owes it | `@order` `@customer` `@ar` `@credit` |
| `soldOnce` | the sale as written down when a register's list and the one on file differ: what is on file stays, the rest of the register's follows, and the last line makes the sums the register's | `@money` `@report` `@merge` |
| `customer` | what about this customer needs a yes | `@customer` `@permission` `@ar` `@credit` |

### hub-notices.js

| Function | What it does | Keywords |
|---|---|---|
| `ours` | a warning of the hub's own, about the whole shop: it comes first and nothing pushes it off | `@watchdog` |
| `text` | a short plain text, or '' | `@validate` |
| `localDay` | a moment's date on this computer, as the log names its days | `@clock` |
| `torn` | does this file end in the middle of a line, as after a power cut? What is added then starts on a line of its own | `@storage` |
| `openNotices` | opens the list and the log kept in one folder. o: { now, say } | `@hub` `@watchdog` `@storage` |
| `load` | the list from disk, read once; a damaged one is put aside and said, never a reason to stop selling | `@storage` |
| `keep` | writes the list whole, a new file renamed over the old | `@storage` |
| `add` | something a person should look at: { key, kind, station, number, name, note } | `@watchdog` |
| `open` | is this on the list, and may it come back on it? Not within the hour after somebody dealt with it | `@watchdog` |
| `rested` | true for an hour after a person took this off the list | `@watchdog` `@clock` |
| `done` | takes one off the list: somebody dealt with it, or it put itself right | `@watchdog` |
| `show` | the list as the Office draws it, and the last good copy | `@watchdog` `@backup` |
| `copied` | a good copy was made just now, holding so many orders | `@backup` |
| `log` | adds one device's log lines, each once, and answers which it has | `@audit` `@storage` |
| `known` | the ids already in one day's file, remembered for a few days at a time | `@audit` `@storage` |
| `read` | one day's lines from every device, oldest first; a torn last line (a power cut) is passed over | `@audit` `@storage` |

### hub-replay.js

| Function | What it does | Keywords |
|---|---|---|
| `readLog` | every line of the change log | `@hub` `@log` |
| `newestCheckpointAtOrBefore` | the full copy to start a rebuild from, or an empty shop when there is none | `@hub` `@archive` |
| `replay` | Rebuild the store exactly as the hub held it at `target` | `@hub` `@archive` `@error` |

### hub.js

| Function | What it does | Keywords |
|---|---|---|
| `load` | the shared data from disk; a missing or unreadable file starts an empty shop rather than stopping the hub | `@hub` `@storage` |
| `save` | write the whole shared data to disk: a new file renamed over the old, so a power cut never leaves half a shop; a failed write is said in the log and answers false, the devices still hold their copies | `@hub` `@storage` |
| `custKey` | who a customer is when two copies meet: the phone AND the name (capitals and spacing aside), so two people on one phone are two customers | `@customer` `@sync` `@merge` |
| `stampScale` | put an old millisecond stamp and a hybrid stamp on one number line, so they can be compared | `@clock` `@merge` |
| `stampNewer` | the ONLY winner-picker between two versions of a record; a tie goes to the newcomer | `@clock` `@merge` |
| `hlcNow` | a stamp that never goes backward, even when the computer's clock does | `@clock` |
| `bare` | Stage B — DELTA SYNC. The hub owns a monotonic `rev`; every record that actually changes in a push is stamped `_rev = &lt;this push's rev>`, so a device can pull only what moved since the rev it last held… | `@delta` |
| `linesOf` | the lines of a list that are lines at all | `@money` `@merge` |
| `lineKeys` | which line each one is: one charge at the card processor by its reference, any other by its id, and one from before lines had ids by what it says | `@money` `@merge` `@identity` |
| `joinLines` | one list with the lines of both, oldest first; the very same list when the other has nothing to add | `@money` `@merge` |
| `movesOf` | what a customer's lines come to for one of "balance", "gift" (cents) or "points"; payments on the account are kept in a list of their own | `@customer` `@money` `@ar` `@credit` |
| `counted` | whether a line comes on top of the number we were told: it was made on that very number, whatever the clock said, or after it | `@customer` `@import` `@money` `@clock` |
| `startOf` | the last time a number was simply told to us (a customer file brought in), or null: it stands for everything before it, so a list brought in on two computers is not added up twice | `@customer` `@import` `@money` |
| `heldOf` | the number kept on the customer, in the unit its lines use | `@customer` `@money` |
| `joinCustomer` | the newer copy of a customer with the money lines of both, and the balance, gift card money and points they come to | `@customer` `@merge` `@money` `@ar` `@credit` |
| `paidFirst` | true when a copy that knows an order was paid meets one that does not: it was paid for as it stood there, so a price or a discount changed meanwhile somewhere else does not count | `@order` `@merge` `@money` |
| `turnOf` | how often a payment on this order was undone and the order opened again: the copy that knows of it is further on than one that still says paid | `@order` `@merge` `@money` |
| `rankOf` | how far along an order is, for one that was not opened again in between | `@order` `@merge` |
| `joinAsks` | the times a card was asked for on an order, from both copies | `@card` `@merge` |
| `joinRecord` | the winning copy of an order with the payments and refunds of both, the lines returned on either, how far along it is, the refund of all of it, and the sale if only one wrote it down | `@order` `@merge` `@money` `@refund` |
| `keepApart` | a computer that worked alone numbered its orders R1, R2, and so did the next one | `@order` `@merge` `@identity` |
| `mergeArr` | upsert incoming into a COPY of the base keyed by `key`; the base is authoritative for what's present (absence never deletes); a record — real or tombstone — replaces only when stampNewer says so | `@merge` `@invariant` |
| `merge` | fold one device's push into the store; the revision moves only when something really changed | `@merge` `@hub` |
| `deltaSince` | only what changed after revision `since` — what a device pulls each tick instead of the whole DB | `@delta` `@hub` |
| `ckptPath` | where the full copy for one revision is kept | `@hub` `@archive` |
| `newLine` | the power can go in the middle of a line: then the next one starts on a line of its own | `@hub` `@log` `@error` |
| `appendLog` | add one revision's exact changes to the permanent log, with the device they came from and who said yes to any of it | `@hub` `@log` `@audit` |
| `writeCheckpoint` | save a full copy, so a rebuild need not replay from the first revision | `@hub` `@archive` |
| `shapeGuard` | fill in a missing list on the way in (never inside the merge); refuses the whole push when hundreds need it | `@hub` `@validate` |
| `stampSanitize` | pull a stamp from the future back to now, and drop a future-dated delete, which would outrank real work | `@hub` `@clock` `@validate` |
| `blobStore` | keep one inline picture as a file named by its content, and return the short reference; the same picture is stored once | `@hub` `@media` |
| `walkBlobs` | swap every inline picture anywhere inside a record for its reference | `@hub` `@media` |
| `blobGuard` | keep pictures out of the shared data, which every device downloads | `@hub` `@media` `@validate` |
| `waits` | a copy that was not kept is on the shop's list for as long as that is so: also when it comes again after somebody took it off, but not within the hour | `@hub` `@watchdog` |
| `settledNow` | is what was not kept now here? Sent again by the same device, or every payment of it is on the copy that is kept | `@hub` `@watchdog` `@money` |
| `setAside` | what was not kept goes in a file of its own, once for each different copy, so nothing a device sent is simply gone; the shop is told | `@hub` `@error` `@storage` |
| `commit` | merge + record durably. The server calls this; `merge` stays pure so tests can drive it without side effects | `@hub` `@merge` |
| `fpHash` | a small fast hash; this block is byte-for-byte the same in the register and the hub | `@mirror` `@sync` |
| `fingerprint` | one short value for a whole collection, the same whatever order it is in | `@mirror` `@sync` |
| `verifyFingerprints` | compare a station's fingerprints to the hub's; return the names of the collections that disagree | `@mirror` `@hub` |
| `knows` | the shop's own page may be newer than this program: then its number counts | `@hub` `@sync` `@validate` |
| `aside` | adds a line of the hub's own to the change log: what was changed by hand, or that an older copy was put back | `@hub` `@log` |
| `startOver` | an older copy was put back: the change log says so and goes on from the number that copy has, and the full copies of what came after are put aside under another name | `@hub` `@log` `@backup` `@archive` |
| `nightly` | after a good copy: remembers it, takes an old warning off the list, and looks whether the money on every order and account adds up | `@hub` `@backup` `@watchdog` `@money` `@invariant` |
| `holds` | where the orders file is and how many orders this hub holds, for the copy to be checked against | `@hub` `@backup` |
| `wellbeing` | is this hub able to keep orders: { ok, why } | `@hub` `@watchdog` `@storage` |
| `highestHanded` | the highest ticket number ever handed out here; for data that came without that note, a safe guess far above what it shows | `@hub` `@order` `@storage` |
| `reserveNumbers` | hand one device the next block of ticket numbers, for it alone | `@hub` `@order` `@identity` |
| `cors` | let a page served from anywhere talk to this hub | `@hub` |
| `handle` | every request goes through handle(); a throw inside one (a malformed escape, a NUL in a path) is answered 400 by the server below, never a dead hub — hub.js on its own has no login, so one bad GET must not… | `@hub` `@error` |
| `shopCode` | the shop's code: from its file, or made now from letters and digits that are not mistaken for each other | `@hub` `@permission` `@storage` |
| `deviceOf` | the name this hub knows the asking device by, or '' on a hub that knows none | `@hub` |
| `readBody` | a request's body as an object, at most this long, then what to do with it; a body that cannot be read is answered 400 | `@hub` `@parse` |
| `knowsCode` | may this request see the shop's orders? The hub's own computer, asked by its own name and not by a page from elsewhere, or anyone with the code | `@hub` `@permission` |
| `fromHere` | true for a caller on this computer or the shop's own network, and false for one from the internet or passed on by a web proxy | `@hub` `@permission` |

### index.html

| Function | What it does | Keywords |
|---|---|---|
| `cur` | the theme in effect: the visitor's saved choice first, then their device setting, else dark | `@website` `@screen` |
| `paint` | sets the theme button's picture and spoken label to the theme it will switch to | `@website` `@render` |

### mails/mails.js

| Function | What it does | Keywords |
|---|---|---|
| `boxOf` | the mailbox an address ends up in: what stands after a plus, and the dots of the largest company, make no other one | `@permission` |
| `settingsFrom` | the shop's mail account from the server's environment | `@hub` `@settings` |
| `openMails` | opens the shop's e-mails on one file. opts: {file, settings, now, mono, say, tell, deliver}. fresh is true when nobody knows what was sent before: there was no record (facts/news.js then calls begin, and… | `@hub` `@storage` |
| `index` | the letters of one order, found without looking through all | `@hub` `@order` |
| `sweep` | once an hour, forgets what is older than forty days: only when the date has gone evenly with the other clock for that hour, because one that is wrong for a moment would empty the record | `@storage` |
| `save` | the record, whole or not at all (a new file renamed over the old one); throws when the disk refuses | `@storage` |
| `keep` | saves what has happened already: a full disk is said, and stops nothing | `@storage` `@error` |
| `tellOnce` | tells the shop something, at most every six hours | `@watchdog` |
| `end` | how a letter ended. What it said is not kept any longer than it is needed | `@error` |
| `many` | how many letters one mailbox may get today that a stranger can cause: five times "we have your order", and as many "we cannot fill it" after them | `@permission` |
| `send` | takes one letter: {key, order, kind, to, low}, with {name, reply, subject, text, html} or, when it is about an order, without: then its words are written when its turn comes (truth), so they are true at… | `@hub` `@order` |
| `begin` | nobody knows what was sent before this moment. l: what is news now: [{key, order, kind, to}] | `@hub` `@order` |
| `lost` | one of those: also news that is older than that moment, and comes back from a screen after it | `@hub` `@order` |
| `pump` | sends what waits, one after another | `@hub` `@port` |
| `turn` | whose turn it is: the one that waits longest for its next try | `@hub` `@order` |
| `run` | one round of it | `@hub` `@port` |
| `status` | what became of the letters of these orders, and whether any go out at all | `@hub` `@screen` |
| `some` | whether one of an order's letters ended in one of these ways; kind: of one kind | `@order` |
| `told` | whether this customer may have read one about this order, of one kind or of any; and whether any was at least on its way to them | `@order` |

### mails/smtp.js

| Function | What it does | Keywords |
|---|---|---|
| `oneLine` | words for one line of a header: no line breaks and nothing invisible, so nothing can begin a header of its own | `@parse` |
| `word` | a header's words as mail carries them: letters outside plain English go in small coded pieces | `@render` |
| `printable` | a text as mail carries it (quoted-printable): no line over 76 letters | `@render` |
| `compose` | the whole letter. m: {from, name, to, reply, subject, text, html, id, at} | `@render` `@customer` |
| `reader` | reads what the other end says, one whole answer at a time: {code, lines} | `@port` |
| `saying` | what the company said, short enough for a screen | `@port` `@error` `@permission` |
| `deliver` | hands one letter over. cfg: {host, port, user, pass, timeoutMs, ca, atOnce, bare}; atOnce: encrypted from the first byte at a port that is not one of those; bare: a test speaks without encryption. m: {from,… | `@hub` `@port` |

### migrate.html

| Function | What it does | Keywords |
|---|---|---|
| `$` | short lookup of a page element by id | `@screen` `@import` |
| `money` | shows imported dollars in the preview; blank or unreadable amounts show as zero | `@money` `@render` |
| `esc` | escapes imported text for the preview; covers text only, not quotes inside attributes | `@render` `@import` |
| `renderTabs` | draws the four section tabs with how many records are ready in each | `@nav` `@import` `@render` |
| `switchEntity` | moves to another section and brings back its pasted text and the columns already chosen | `@nav` `@import` |
| `recomputeFromText` | re-reads the pasted CSV for the open section; keeps the chosen columns unless told to guess again | `@import` `@parse` |
| `buildMapSelects` | draws the column-matching dropdowns for a section; a change updates the preview and the tab counts | `@import` `@render` |
| `renderResult` | applies the column choices, keeps the result for download, and shows counts, row warnings and the first records | `@import` `@render` `@validate` |
| `csvCell` | quotes a value only when it holds a comma, quote or line break, so the file opens correctly elsewhere | `@import` `@parse` |
| `toCsv` | builds CSV text from a header and records; the caller's picker decides the columns and must match the header order | `@import` `@parse` |
| `buildBundle` | gathers all four sections into one dated data file, or null when nothing has been imported yet | `@import` `@switch` |
| `download` | saves a file from the browser, with no server involved | `@media` `@import` |

### packs/auction/auction-sheet.html

| Function | What it does | Keywords |
|---|---|---|
| `opt` | builds the choices for a lot's tax class or bidding channel with the current one selected | `@render` `@auction` |
| `addRow` | adds one lot line to the entry table; its values go into the HTML unescaped, so pass only the built-in examples or nothing | `@auction` `@input` |
| `dollarsToCents` | typed dollars to whole cents; anything not a number stops the settlement and names the field | `@money` `@parse` |
| `pctToBp` | typed percent to basis points for premium and commission; text that is not a number stops the settlement | `@money` `@parse` |
| `pctToMilli` | typed percent to thousandths of a percent, the finer unit the fee math uses for sales tax | `@tax` `@parse` |
| `readLots` | reads the lot table into cents, skipping blank rows; a missing buyer or consignor is grouped as unassigned | `@auction` `@input` `@parse` |
| `setup` | reads the sale-wide rates, lot fee and premium-taxed choice in the units the fee math wants; the date defaults to today | `@auction` `@settings` `@parse` |
| `termsFor` | turns the form into fee-math terms: one flat premium per channel, farm and titled lots exempt, tax rounded once per invoice | `@auction` `@tax` `@money` |
| `groupBy` | gathers lots by buyer or by consignor, the two ways one sale is settled | `@auction` `@report` |
| `compute` | settles the sale through the shared fee math, one invoice per buyer and one statement per consignor; assumes every buyer paid | `@auction` `@money` `@fold` |
| `line` | one label-and-amount line in an invoice or statement; the label goes in unescaped, so only fixed text is passed | `@render` `@money` |
| `money` | unused leftover that returns the cents it was given; amounts are formatted by the shared fee math instead | `@money` `@render` |
| `render` | draws the results: sale totals, each buyer's amount due, and each consignor's net with the working behind it | `@screen` `@report` `@money` |
| `esc` | escapes typed names and math text, quotes included, before they go into the results | `@render` `@auction` |

### packs/auction/board.html

| Function | What it does | Keywords |
|---|---|---|
| `$` | short lookup of a page element by id | `@screen` `@office` |
| `addRow` | adds a dated-sales line that re-runs the estimate as it is typed; values go in unescaped, so pass only the built-in samples or blanks | `@input` `@office` |
| `readSales` | reads the dated sales in whole cents, dropping any line without a date or a readable amount | `@parse` `@money` `@office` |
| `currentEstimate` | card-volume forecast from the typed sales; a blank card share uses a default, and too few sales throws for the caller to show | `@office` `@money` |
| `money` | shows cents as dollars using the same formatter as the forecast library | `@money` `@render` |
| `recompute` | live estimate line with its working; too few sales shows a hint in place of an error | `@office` `@render` |
| `business` | the merchant's contact answers as typed; the referral library decides what is required | `@office` `@customer` `@input` |
| `create` | builds the referral from the form and estimate and shows it; a refusal clears the last one so an old referral cannot be sent | `@office` `@crm` `@validate` |
| `register` | writes the dated registration that stakes the referral claim, making the referral first if needed; the user sends the document themselves | `@office` `@crm` |

### packs/auction/catalog.html

| Function | What it does | Keywords |
|---|---|---|
| `$` | short lookup of a page element by id | `@screen` `@auction` |
| `uid` | random id for a new lot, separate from its lot number so two clerks using the same number stay two lots | `@identity` `@auction` |
| `norm` | strips case and punctuation so lot numbers match on import; also shapes the sale name into a file name | `@search` `@auction` |
| `esc` | escapes text, quotes included, before it goes into the page | `@render` `@auction` |
| `hlcNow` | edit stamp that always moves forward on this station even if the computer clock jumps back; same scheme as the POS hub | `@clock` `@merge` |
| `stampScale` | lifts old millisecond stamps to the newer microsecond scale so both kinds compare fairly | `@clock` `@merge` |
| `stampNewer` | decides whether an incoming lot replaces ours; a tie goes to the incoming copy | `@clock` `@merge` |
| `loadLocal` | restores this browser's saved lots at start; unreadable data is ignored and the page opens empty | `@storage` `@auction` |
| `saveLocal` | keeps the lots in this browser after each change; a full or blocked store fails silently | `@storage` `@auction` |
| `newLot` | makes a lot shaped as a hub record, with its own id and a fresh edit stamp, so it can ride the shared records list | `@auction` `@merge` |
| `lotFieldsOnly` | the lot without ids, stamps or blanks, the form the export and checking library expects | `@auction` `@feed` |
| `hubHead` | adds the shop code a plain hub asks for: from the link it prints (#code=), or typed once in the register on this same address | `@hub` `@permission` |
| `status` | the connection light: standalone, synced, live shared, or hub unreachable; the shared engine's state wins over plain hub sync | `@sync` `@render` |
| `schedulePush` | saves here at once and sends to the plain hub after a short pause in typing; only saves when no hub is connected | `@sync` `@storage` |
| `toCents` | dollars to whole cents, or null for a negative or unreadable amount so the caller leaves it out | `@money` `@validate` |
| `centsToDollars` | whole cents back to dollars for the lot table; zero shows as blank | `@money` `@render` |
| `factSet` | turns a lot's typed fields into a change the engine accepts; blank money and titles are left out, so clearing them records nothing | `@fact` `@validate` `@auction` |
| `wanted` | whether shared mode is asked for: it needs a hub address, a station name and a station key, else the plain path is used | `@fact` `@hub` |
| `loadBundle` | loads the facts engine from the hub's own address once; rejects if the hub is down or does not carry it | `@fact` `@hub` `@startup` |
| `start` | starts shared mode: stops plain sync, opens this station's store, attaches the hub and pulls on a timer; failure shows unreachable | `@fact` `@sync` `@station` |
| `stop` | stops the shared-mode timer and closes this station's store; called on page exit and when switching to plain sync | `@fact` `@sync` |
| `pull` | sends what is owed, then pulls and redraws, so lots entered while the hub was down go out by themselves | `@fact` `@sync` `@delta` |
| `record` | writes one lot change to this station's log; a refusal is swallowed and only turns the connection light red | `@fact` `@error` |
| `pushLot` | records every filled field of a lot at once, for a new or imported lot | `@fact` `@auction` |
| `pushField` | records only the fields changed, after a short pause, so two clerks editing different fields of a lot both keep their work | `@fact` `@sync` `@auction` |
| `withdraw` | records a removal that reaches every station; the lot stays in history and can be restored | `@fact` `@auction` |
| `render` | rebuilds the lot table from the shared log and shows lot-number clashes; waits if someone is typing in the table | `@fact` `@fold` `@render` |
| `renderLots` | draws the editable lot table; each keystroke goes to shared mode or plain sync, and removal is shared only in shared mode | `@render` `@auction` `@input` |
| `cleanLotsForExport` | all lots in export form, the one input for checking, the CSV, the photo list and the JSON file | `@auction` `@feed` |
| `refreshSummary` | refreshes the lot count and the ready-to-export line, then the header preview and the problem list | `@auction` `@validate` `@render` |
| `refreshHeaderPreview` | shows the exact CSV header row the current preset and column names would export | `@auction` `@render` |
| `refreshExportNotes` | lists the first problems to fix before upload and explains how photo files must be named by lot number | `@auction` `@validate` `@media` |
| `recomputeImport` | reads a pasted catalog, matches its columns and holds the lots until Add is pressed; can start the matching over | `@import` `@auction` `@parse` |
| `buildImpMaps` | draws the column-matching dropdowns for a pasted catalog; changing one updates the counts without redrawing the dropdowns | `@import` `@render` |
| `recomputeImportReportOnly` | re-applies the chosen columns and counts without redrawing the dropdowns, so the open one is not lost | `@import` `@auction` |
| `colOverrides` | only the export column names the user changed from the preset; a cleared box is ignored and keeps the preset name | `@auction` `@feed` |
| `buildColMaps` | draws one box per lot field to rename its export column; rebuilding for a new preset drops earlier renames | `@auction` `@render` `@feed` |
| `download` | saves text as a file from the browser, with no server involved | `@media` `@auction` |
| `saleSlug` | file-name form of the sale name, or a plain default when it is blank | `@auction` `@feed` |

### packs/auction/crm.html

| Function | What it does | Keywords |
|---|---|---|
| `$` | an element by its id | `@crm` `@search` |
| `esc` | text made safe to put in the page | `@crm` `@render` |
| `money` | whole cents as dollars, for the eye only | `@crm` `@money` |
| `toCents` | typed dollars to whole cents; null when it is not an amount | `@crm` `@money` |
| `load` | read the current book | `@crm` |
| `shared` | is this browser connected to an office hub? | `@crm` `@sync` |
| `seedIfEmpty` | example merchants for a browser with no book of its own (never on a hub; marked demo, so they are never sent to one) | `@crm` `@demo` |
| `mkRecord` | a new merchant's record from the form's values (the lead.js shape) | `@crm` |
| `addMerchant` | put a merchant in the book; returns its id | `@crm` `@fact` |
| `moveMerchant` | move a merchant in the funnel (to where it already is: nothing happens) | `@crm` `@pipeline` `@fact` |
| `noteMerchant` | write a dated note on a merchant | `@crm` `@trail` `@fact` |
| `attempt` | run a change from a button; if it could not be made, say why beside the list and show the book as it really is | `@crm` `@error` |
| `renderKpis` | the four tiles, computed from this same book by pipeline.js | `@crm` `@render` `@report` |
| `trailLine` | one line of a merchant's trail (on a shared book, with the computer it was written on) | `@crm` `@render` `@trail` |
| `renderList` | the merchant cards that match the search; a note half typed survives a refresh from another computer | `@crm` `@render` `@search` |
| `renderShare` | the bar at the top and the sharing panel: whose book this is, and how the hub connection stands | `@crm` `@render` `@sync` |
| `renderAll` | everything, from the book in hand | `@crm` `@render` |

### packs/auction/directory.js

| Function | What it does | Keywords |
|---|---|---|
| `DirectoryError` | a refusal, with the field it is about | `@website` `@error` |
| `isStr` | text | `@validate` |
| `isHttpUrl` | a web address; nothing else may become a link | `@validate` |
| `hostOf` | the site a web address belongs to, or null | `@website` `@parse` |
| `trimEnd` | a web address without its trailing slashes | `@parse` |
| `escHtml` | text made safe to put inside a page | `@render` |
| `defaultFeedUrl` | where a site's feed is when it does not say otherwise | `@website` `@feed` |
| `buildDirectory` | make OUR OWN directory doc from a list of sites | `@website` `@build` |
| `validateDirectory` | read an UNTRUSTED directory (fetched from the hub) | `@validate` |
| `sitesOf` | the list of sites from a whole directory or from a bare list | `@website` `@parse` |
| `feedUrls` | the feed URLs a cross-site discovery page should load | `@website` `@feed` |
| `relatedTo` | pick the peers THIS site should cross-link to | `@website` |
| `renderCrossLinks` | the cross-link strip as crawlable HTML | `@render` |

### packs/auction/discover.html

| Function | What it does | Keywords |
|---|---|---|
| `$` | short lookup of a page element by id | `@feed` `@screen` `@auction` |
| `esc` | escapes text from outside feeds before it is shown; quotes are left as they are, so it is weaker inside an attribute | `@render` `@auction` |
| `money` | shows a bid in the lot's own currency, falling back to a plain dollar form if the currency code is not known | `@feed` `@money` `@render` |
| `closeText` | closing time in the viewer's own time zone; a missing or unreadable date gives nothing | `@render` `@auction` |
| `loadAuthority` | loads which sites the hub has verified; a missing or failed list verifies nobody, never trusting a site's own claim | `@feed` `@validate` `@permission` |
| `ingest` | validate each feed, let the HUB AUTHORITY (not the feed) decide verified, remember what loaded, merge | `@feed` `@search` |
| `renderSources` | lists each source with its lot count, dropped lots, load state and whether the hub says its payments are secured | `@feed` `@render` |
| `render` | search + rank with the shared library, then paint | `@feed` `@search` |
| `loadFromUrls` | fetch the listed feed URLs (http only), merge with the demo set | `@feed` `@search` |

### packs/auction/feemath.js

| Function | What it does | Keywords |
|---|---|---|
| `FeeMathError` | the one refusal this library throws: it names the field and what was wrong, never a guess | `@money` `@invariant` `@error` |
| `refuse` | throws the refusal; every check below ends here, so nothing half-checked is ever computed | `@money` `@invariant` `@error` |
| `show` | a short, safe picture of a refused value for the refusal message | `@money` `@error` |
| `wholeIn` | a whole number in [lo, hi] or a refusal; a string, float, NaN or Infinity is never coerced | `@money` `@invariant` |
| `centsIn` | an amount of cents from lo (0 unless the rule needs 1) up to the $10,000,000.00 ceiling, or a refusal | `@money` `@invariant` |
| `optCents` | an optional amount of cents: absent (or null) stays null, anything present must pass centsIn | `@money` `@invariant` |
| `optBool` | an optional yes/no field: absent means false; anything but true or false is refused (no "yes", no 1) | `@money` `@invariant` |
| `reqBool` | a required yes/no field: only true or false, never a missing value read as false | `@money` `@invariant` |
| `oneOf` | one word from a closed list, or a refusal naming the list | `@money` `@invariant` |
| `onlyKeys` | a plain object holding only the named fields: a misspelt field (a cap that would be silently skipped) is refused | `@money` `@invariant` |
| `listOf` | a list (it may be empty), or a refusal | `@money` `@invariant` |
| `textIn` | non-empty text (a lot number, an id), or a refusal; a number is never quietly turned into text | `@money` `@invariant` |
| `lotText` | a lot number or line suffix: non-empty text with no space at either end, so "12" and "12 " can never count as two lots (two lot fees, no clash caught) | `@money` `@invariant` |
| `isoDate` | a real calendar date written YYYY-MM-DD (no clock, no time zone), or a refusal; 2026-02-30 is refused | `@tax` `@invariant` |
| `div` | whole-number division of a non-negative whole number, exact in floating point (no 0.9999 drift) | `@money` `@invariant` |
| `roundNum` | half-up rounding of an exact amount held in cents x 10000 (cents times basis points), done once | `@money` `@price` |
| `roundBp` | cents x basis points rounded half up ONCE, (cents*bp + 5000) div 10000; refuses a fraction, a negative, a rate above 100% or cents above the ceiling | `@money` `@price` `@invariant` |
| `roundMilliPct` | cents x a tax rate in thousandths of a percent, rounded half up ONCE | `@money` `@tax` `@invariant` |
| `sumCents` | adds amounts of cents; a total past the $10,000,000.00 ceiling is refused, never wrapped or clipped | `@money` `@invariant` |
| `fmt` | cents as dollars for the math text: 123456 -> "$1,234.56", -500 -> "-$5.00" | `@money` `@print` |
| `fmtExact` | an exact amount held in cents x `one` as dollars, showing the fraction of a cent the rounding will settle | `@money` `@print` |
| `pct` | basis points as a percent: 3000 -> "30.00%" | `@money` `@print` |
| `pctMilli` | thousandths of a percent as a percent: 9875 -> "9.875%" | `@tax` `@print` |
| `bracketsText` | a rate table in words: "30.00% up to $100.00; 20.00% above $100.00" | `@money` `@price` `@print` |
| `minCapText` | the minimum and cap in words, at the level they apply ("each item", "each line", ...) | `@money` `@price` `@print` |
| `chargeText` | one charge written out: the slices and their rates, the exact result, any minimum or cap, and the rounding (or, when the invoice rounds once over all its lines, the exact amount with no per-line rounding… | `@money` `@price` `@print` |
| `checkBrackets` | a rate table: upper bounds (inclusive) rise, rates run 0 to 100.00%, and only the last bracket is open-ended (uptoCents null) | `@money` `@price` `@invariant` |
| `bracketCharge` | the exact charge on one amount, in cents x 10000, before any minimum, cap or rounding: sliding (and flat) puts the WHOLE amount at the rate of the bracket it falls in, bounds inclusive; incremental charges… | `@money` `@price` |
| `optCap` | an optional cap: absent means no cap; a cap of $0.00 is refused, because a form that writes 0 for "no cap" would silently zero every charge (a no-charge deal is written bp 0) | `@money` `@price` `@invariant` |
| `settle` | holds an exact charge between the minimum and the cap (each in whole cents), then rounds it half up once | `@money` `@price` |
| `checkBuyback` | the buyback fee: a rate on the buyback price ({bp}) or a flat amount per buyback line ({cents}), never both | `@money` `@price` `@invariant` |
| `optTitledFee` | the titled no-sale fee: absent means a titled lot pays the plain no-sale fee; $0.00 is refused, because 0 could mean "not set" (pay the plain fee) or "free", and the math never guesses which | `@money` `@price` `@invariant` |
| `checkSched` | a consignor fee schedule checked whole: kind, basis, rate table, minimum &lt;= cap (a cap of 0 refused), the fees, and the lot-fee setting (sold lots only unless "offered") | `@money` `@price` `@invariant` |
| `checkLines` | hammer lines checked whole: lot number, price, quantity and mode, one outcome each (sold, passed or bought back), no lot line twice (nor two spellings that print alike); works out each line's money (unit x… | `@money` `@invariant` |
| `feesOf` | the schedule's fees: a lot fee once per lot (sold lots only unless lotFeeOn is "offered"), a no-sale fee once per lot with nothing sold or bought back (the titled fee if any of its lines is titled and the… | `@money` `@price` |
| `lineCommission` | one sold line's commission on the item or line basis: the charge on one item (or on the whole line), the minimum and cap at that level, rounded half up once, then times the items | `@money` `@price` |
| `commissionOf` | commission on already-checked lines: one rounding per basis unit (each item, each line, or the consignor's sold total), the minimum and cap at that same level, nothing on passed or bought-back lines | `@money` `@price` |
| `commission` | one consignor's commission and schedule fees for one sale, from their stamped schedule | `@money` `@price` |
| `checkPrem` | a buyer's-premium table: rate brackets (a kind is required once there are two or more tiers), an optional per-line minimum and cap, minimum &lt;= cap | `@money` `@price` `@invariant` |
| `premiumOf` | the premium on one already-checked line of at least 1 cent; exactOnly writes the exact amount without a per-line rounding, for an invoice that rounds once | `@money` `@price` |
| `premium` | the buyer's premium on one hammer line of at least 1 cent (a sold price; 0 is refused, never priced): the tier rates, then the per-line minimum and cap | `@money` `@price` |
| `checkTaxTerms` | a sale's tax terms: the rate, whether the premium is taxed, a rule for each listed class, and the two certificate settings (both off unless set) | `@tax` `@invariant` |
| `certStatus` | whether a buyer's exemption certificate counts on the sale date: only when it is unexpired that day; its expiry day itself, and a certificate with no expiry, count only when the tax terms say so | `@tax` |
| `taxOf` | tax on already-checked lines: each class rule decides taxable or not, the taxable premium (if premiumTaxed) is rounded once, then the rate is applied once to the whole base and rounded half up once | `@tax` `@money` |
| `tax` | sales tax on one buyer's lines for one sale: class rules (taxable; exempt; exempt only with a certificate that counts on the sale date), the premium in the base only when premiumTaxed, the rate applied once… | `@tax` `@money` |
| `checkTerms` | a sale's terms as the invoice reads them: version, a premium table for floor and online (phone and absentee optional), tax terms, and where each rounding happens (premium per line or per invoice; tax per… | `@money` `@invariant` |
| `premFor` | which premium table a line pays: its own channel's, or the floor table for a phone or absentee bid when the terms give that channel none | `@money` `@price` |
| `checkPayments` | buyer payments, each counted net: a voided or returned (bounced) payment counts 0, a refund comes off the payment it refunds and can never exceed it; a payment id used twice is refused | `@money` `@refund` `@invariant` |
| `checkFees` | buyer fees (card, storage, title, other), each a whole amount of at least 1 cent | `@money` `@invariant` |
| `checkAdjustments` | invoice adjustments, signed: a write-off or waiver can only lower what is owed, a correction may go either way, and none is zero | `@money` `@ar` `@invariant` |
| `invoice` | one buyer's invoice for one sale: hammer + premium (by channel) + tax + fees +/- adjustments, less payments net of voided, returned and refunded; disputed (held) lines are listed but never due; write-offs… | `@money` `@ar` |
| `checkDeductions` | settlement deductions (expenses or advances): each a whole amount of at least 1 cent, with only its known fields | `@money` `@invariant` |
| `extraHoldback` | the extra holdback that keeps a consignor from being paid now more than they would be owed if any held line never clears (a sliding rate that falls as the total rises, a no-sale fee larger than the lot fee,… | `@money` `@invariant` |
| `statement` | one consignor's settlement statement for one sale, from the contract's stamped schedule: gross (sold lines), commission and schedule fees, expenses, advances, and the holdback the conservative paid rule… | `@money` `@report` |

### packs/auction/hibid.js

| Function | What it does | Keywords |
|---|---|---|
| `norm` | a column title or lot number with case, spaces and punctuation gone, for matching | `@auction` `@parse` |
| `lotKey` | a lot number for telling two lots apart: 7a is 7A, but 2-1 is not 21 | `@auction` `@parse` |
| `clean` | a cell as trimmed text | `@auction` `@parse` |
| `parseMoney` | an amount out of a cell with symbols in it, or null when there is none | `@auction` `@parse` `@money` |
| `parseIntg` | a whole number out of a cell (1.00 is one, 1,200 is twelve hundred), or null | `@auction` `@parse` |
| `coerce` | a cell turned into the kind of value its field needs | `@auction` `@parse` |
| `parseCSV` | a real CSV parser: quoted fields, commas + newlines inside quotes, "" escapes, CRLF/CR, a BOM | `@auction` `@parse` |
| `suggestMapping` | guess which column feeds which lot field | `@auction` `@import` |
| `applyMapping` | build clean lots from parsed rows + a mapping | `@auction` `@import` |
| `fromCSV` | the one-call import: parse -> suggest mapping -> (apply caller overrides) -> clean lots. overrides is { fieldKey: columnIndex } to correct the auto-mapping | `@auction` `@import` |
| `csvCell` | one value quoted for a CSV only when it has to be | `@auction` `@parse` |
| `fmtMoney` | an amount as HiBid reads it: no symbol, and cents only when there are some | `@auction` `@money` |
| `toCSV` | write a HiBid/Auction-Flex-shaped CSV. opts: preset : "auctionflex" \| "hibid" \| "generic" (default "auctionflex"); pass null to start from NO columns and use only `columns`. columns : { fieldKey: "Header" }… | `@auction` `@import` |
| `mergeLots` | fold many workstations' lot lists into one catalog, deduped by lot number (normalized) | `@auction` `@merge` |
| `photoNames` | the lot-numbered filenames HiBid/Auction Flex expect for a lot's images | `@auction` `@media` |
| `photoPlan` | for each lot, the expected primary photo filename and the pattern for extras, so an auctioneer can assemble the image ZIP HiBid/Auction Flex read by lot number | `@auction` `@media` |
| `validateLots` | honest guards before an upload: a lot needs a number and a title, and lot numbers must be unique | `@auction` `@validate` |

### packs/auction/house/books.js

| Function | What it does | Keywords |
|---|---|---|
| `premium` | a rate in steps as the fee math wants it: one step is flat, more count each part at its own rate | `@money` `@price` |
| `terms` | a sale's terms for the fee math | `@money` `@tax` |
| `falls` | what went, in the order it went, without what was taken back | `@auction` |
| `sellerOf` | who sells a lot that went, and what kind of goods it is: as said when it went, and only when nothing was said, as the list has it | `@auction` |
| `goodsOf` | what kind of goods a lot is, for its tax | `@auction` `@tax` |
| `line` | one lot that went, as a line of the fee math | `@money` `@auction` |
| `counter` | the checks a buyer's cash and cards went on: every number that is somebody else's beginning is kept apart by the mark after it | `@money` `@card` |
| `whole` | a sale looked through once, for all of its bills: {falls: all that went, of: number → what they bought, checks: number → their counter checks} | `@money` `@auction` |
| `paid` | all a buyer paid: over the counter, by paper check, by wire. practice: money of a practice reader, which is none | `@money` `@refund` |
| `cert` | a buyer's certificate as it was in this sale, when there is one | `@tax` |
| `bill` | one buyer's bill: {no, person, name, channel, falls, pays, and all of the fee math's invoice}. why: words when it cannot be worked out, and then there are no sums | `@money` `@auction` |
| `numbers` | every number that bought, paid (also over the counter), was corrected or is checked in, in the order of the numbers | `@money` `@auction` |
| `bills` | all the bills of a sale: no → bill | `@money` `@auction` |
| `schedule` | what the house takes from a seller, for the fee math | `@auction` `@money` |
| `statement` | one seller's statement: {person, name, terms: whether the house wrote down what it takes, falls, waiting: lots that did not come up yet, and all of the fee math's statement} | `@money` `@auction` |
| `sellers` | everybody who sells something in a sale, by name | `@auction` |
| `sums` | the whole sale. It proves itself: what the lots brought is what the buyers were billed for, and what the sellers' statements and the house's own lots add up to. off: where it does not, in words | `@money` `@report` `@auction` |
| `nextNo` | the next number that is free: after the highest somebody has, and never one a lot was written down for already, or its lots would be theirs | `@auction` |

### packs/auction/house/cashier.js

| Function | What it does | Keywords |
|---|---|---|
| `now` | the bill this screen is at | `@auction` `@money` |
| `payLine` | one payment: what it was, and what can still be done about it | `@money` `@render` |
| `owing` | with no bill open: who still owes, the most first | `@auction` `@money` `@render` |
| `take` | opens the check this money goes on, or takes the one that is there for just this much and that nobody paid on | `@money` `@card` `@fact` |
| `stillOwed` | before any money is taken: whether the buyer still owes this much | `@money` `@error` |

### packs/auction/house/checkin.js

| Function | What it does | Keywords |
|---|---|---|
| `numbers` | the numbers somebody has in this sale | `@auction` |

### packs/auction/house/clerk.js

| Function | What it does | Keywords |
|---|---|---|
| `lotBy` | a lot of this sale by its number as it was typed | `@auction` `@search` |
| `gone` | how many of a lot went already, or all of it | `@auction` |
| `loose` | what was written down already under a lot number that is not on the list | `@auction` |
| `sold` | how many of a lot were sold | `@auction` |
| `done` | whether nothing of a lot is left to sell | `@auction` |
| `before` | what was written here last in this sale; on a screen that was just opened, what was written last at all | `@auction` |
| `next` | the lot after that one, that has not gone yet | `@auction` |
| `form` | the clerk's fields, or null on another page | `@auction` `@input` |
| `ready` | ready for the next lot: its number is there already, the cursor on the price | `@auction` `@input` |
| `fill` | what the list says of the lot: how many there are | `@auction` `@input` |
| `fall` | writes one lot down, at once on this device | `@auction` `@fact` `@money` |
| `change` | freely while nobody has paid; when the hub says it takes a manager, one is asked for, with a reason | `@auction` `@permission` `@fact` |

### packs/auction/house/door.js

| Function | What it does | Keywords |
|---|---|---|
| `waiting` | with no number open: whose lots are still here, first those who paid | `@auction` `@render` |

### packs/auction/house/ground.js

| Function | What it does | Keywords |
|---|---|---|
| `stay` | a device stays in the sale it first showed, also when that one is closed or another one begins: money, pick-up and the next lot never land in the wrong sale | `@auction` `@station` |
| `newer` | a sale that is on now beside or after the one this screen is in, and never an older one | `@auction` `@station` |

### packs/auction/house/lots.js

| Function | What it does | Keywords |
|---|---|---|
| `c` | dollars of a list as whole cents | `@money` `@parse` |
| `file` | picks a file, and reads it here: it is sent nowhere | `@import` `@screen` |
| `results` | the results of a site as rows: {lot, cents, no, name, phone, email, title, qty}, and the lines nobody can use | `@auction` `@import` `@parse` |
| `twoPeople` | a number that stands for two people: in the list, or in the list and in this sale | `@auction` `@import` `@error` |

### packs/auction/house/office.js

| Function | What it does | Keywords |
|---|---|---|
| `salePage` | the sale: its sums, what needs a look, and closing it | `@report` `@screen` |
| `form` | a sale's own terms. A new one starts with those of the last. Once somebody has paid, the hub keeps the day, the premium and the tax as they are | `@auction` `@settings` `@money` `@tax` `@screen` |
| `house` | the house: its name, and what stands under it on paper | `@settings` `@screen` |

### packs/auction/house/sellers.js

| Function | What it does | Keywords |
|---|---|---|
| `find` | one seller's statement in this sale | `@auction` `@money` |
| `termsWords` | what the house takes from a seller, in words | `@auction` `@render` |
| `one` | one seller | `@auction` `@money` `@render` |

### packs/auction/house/sheets.js

| Function | What it does | Keywords |
|---|---|---|
| `head` | the head of a page: the house on the left, what this paper is on the right | `@print` `@render` |
| `whom` | a person's name and address on a page | `@print` `@render` |
| `tr` | a row of a table, and of the sums under it | `@print` `@render` |

### packs/auction/pipeline.html

| Function | What it does | Keywords |
|---|---|---|
| `$` | an element by its id | `@pipeline` `@search` |
| `esc` | text made safe to put in the page | `@pipeline` `@render` |
| `money` | whole cents as dollars, for the eye only | `@pipeline` `@money` |
| `lead` | a demo book of referrals (the shape lead.js produces) | `@pipeline` `@demo` |
| `current` | the referrals to show and whether they are real | `@pipeline` `@crm` |
| `renderBar` | the bar at the top: whose book this is and how the hub connection stands | `@pipeline` `@render` `@sync` |
| `renderKpis` | the four tiles | `@pipeline` `@render` `@report` |
| `renderFunnel` | one bar per stage: width by volume, plus count and dollars | `@pipeline` `@render` |
| `renderSources` | where the referrals came from, biggest volume first | `@pipeline` `@render` `@crm` |
| `renderSend` | the new referrals not yet handed to the office | `@pipeline` `@render` `@sync` |
| `renderAll` | the whole screen from the book as it is now | `@pipeline` `@render` |

### packs/auction/reconcile.html

| Function | What it does | Keywords |
|---|---|---|
| `$` | an element by its id | `@reconcile` `@search` |
| `esc` | text made safe to put in the page | `@reconcile` `@render` |
| `money` | whole cents as dollars, for the eye only; a dash when there is no figure | `@reconcile` `@money` |
| `dollarsToCents` | a statement's dollars to whole cents; null when it is not an amount | `@reconcile` `@money` |
| `lead` | a demo book of leads (the shape lead.js produces) | `@reconcile` `@demo` |
| `takeBook` | take the book as it is now, say whose it is, and reconcile again when it changed | `@reconcile` `@crm` `@sync` |
| `splitCsvLine` | a forgiving CSV: one record per non-empty line, quotes honored, headers normalised to the fields we read | `@reconcile` `@parse` |
| `parseStatement` | the pasted statement as statement lines (dollars to cents here, at the edge) | `@reconcile` `@parse` |
| `variancePct` | how far the measured volume is from the estimate, in percent | `@reconcile` `@price` |
| `render` | reconcile the book against the pasted statement and show the answer | `@reconcile` `@render` |
| `verifiedSites` | the authority the public badge should trust: verified merchants, by site host (statements key by name; the lead carries the site) | `@reconcile` |

### packs/auction/site.html

| Function | What it does | Keywords |
|---|---|---|
| `$` | short lookup of a page element by id | `@feed` `@screen` `@auction` |
| `esc` | escapes text for page content; quotes are left as they are, so it is weaker inside an attribute | `@render` `@auction` |
| `money` | shows a bid in the lot's own currency, falling back to a plain dollar form if the currency code is not known | `@feed` `@money` `@render` |
| `renderBrowse` | the bidder's lot list, adding search-engine data for each lot; closed lots stay listed; meant to run once per load | `@feed` `@website` `@seo` `@auction` |
| `renderFeed` | shows the exact JSON the auctioneer would serve at the well-known address | `@feed` `@render` |
| `show` | switches between the lots, feed and search-page tabs; related auctions show only with the lots | `@feed` `@nav` `@auction` |
| `relatedList` | nearby and similar sites from the shared directory, a few at most; works from the built-in copy when the network one is unreachable | `@feed` `@auction` `@seo` |
| `renderRelated` | draws the related-auctions links; runs again if a published directory arrives after the page opens | `@feed` `@website` `@seo` `@render` |
| `dl` | saves one of the generated site files from the browser, with no server involved | `@feed` `@media` `@website` |
| `renderSeo` | previews the generated static site: page counts, the first lot's page and the sitemap; sold lots keep permanent pages | `@feed` `@seo` `@website` `@render` |

### packs/auction/sitegen.js

| Function | What it does | Keywords |
|---|---|---|
| `isStr` | text | `@validate` |
| `isHttpUrl` | a web address; nothing else may become a link | `@validate` |
| `escHtml` | lot text made safe for a page, so nobody's title can break out of it | `@website` `@render` |
| `escXml` | lot text made safe for the site map | `@website` `@render` |
| `jsonLd` | search-engine data made safe inside a script tag | `@website` `@seo` |
| `slug` | a lot number as part of a web address | `@website` `@parse` |
| `lotPath` | where a lot's page lives | `@website` |
| `trimEnd` | a web address without its trailing slashes | `@parse` |
| `absUrl` | a full address from the site's own and a path | `@website` `@parse` |
| `money` | whole cents in the feed's currency | `@render` `@money` |
| `clip` | text cut to a length, on one line | `@render` |
| `iso` | a date in standard form, or null when it is not one | `@clock` `@parse` |
| `statusWords` | what the price is called while a lot is open, sold or closed | `@website` `@auction` |
| `lotJsonLd` | one lot as schema.org Product + Offer (same shape as feed.js's toJsonLd, inlined so this file stands alone). availability: open -> InStock, sold -> SoldOut, closed -> OutOfStock; price is dollars as a string | `@website` `@seo` |
| `breadcrumbJsonLd` | the site, category and lot trail that search results show above a link | `@website` `@seo` |
| `relatedFooter` | a crawlable "Related auctions" footer baked into each page (opts.related = [{name,url}], typically from HubDirectory.relatedTo) | `@website` |
| `renderLotPage` | the full static HTML for one lot | `@website` `@render` |
| `renderIndexPage` | the catalog page: links every lot (the internal links a crawler follows) + an ItemList | `@website` `@render` |
| `renderSitemap` | every page with a lastmod | `@website` `@seo` |
| `renderRobots` | let every crawler in, and point it at the site map | `@website` `@seo` |
| `generate` | the whole static site as a { path: contents } map | `@website` `@build` |
| `renderLotPageWith` | generate() honors de-duped slugs, so these thin wrappers let the renderers use the resolved path | `@website` |
| `renderIndexPageWith` | the index, linking to the paths really used when two lot numbers collide | `@website` |
| `renderSitemapWith` | the site map, listing the paths really used when two lot numbers collide | `@website` `@seo` |

### packs/restaurant/amounts.js

| Function | What it does | Keywords |
|---|---|---|
| `unitOf` | a unit however people write it | `@inventory` `@parse` |
| `number` | a number as typed: whole, decimal, a fraction, or a whole and a fraction with a space or a dash between. null: cannot be read, or could be meant two ways (11/2) | `@inventory` `@parse` |

### packs/restaurant/bill.js

| Function | What it does | Keywords |
|---|---|---|
| `esc` | text that cannot become markup, and money | `@render` |
| `ask` | asks the hub: its answer, or null when it cannot be reached | `@hub` |
| `keep` | the number of this try, with its tip and the hub it went to; empty when the next press is a new one | `@storage` |
| `unsure` | a card was sent from this phone in the last day, on this bill or another, nobody said how it ended, and the hub was put back from a copy since: it does not know, and only people can find out | `@card` `@money` `@storage` |
| `words` | words for a card that was tried | `@card` |
| `draw` | the bill as it stands | `@screen` `@render` |
| `look` | the bill as it is now, and how a try ended | `@hub` `@screen` |
| `pay` | the card, and one press | `@card` `@screen` |

### packs/restaurant/cardform.js

| Function | What it does | Keywords |
|---|---|---|
| `money` | cents as dollars, and text that cannot become markup | `@money` `@render` |
| `heard` | what the card company's field said: {token, expiry}, {why} when the card is not right, or null when it is not finished | `@card` `@parse` |
| `cents` | dollars somebody typed, as whole cents, or null | `@card` `@parse` `@money` |
| `listen` | only the card company's own page inside this one is listened to | `@card` `@permission` |
| `close` | closes it | `@card` `@screen` |

### packs/restaurant/day.js

| Function | What it does | Keywords |
|---|---|---|
| `dayAt` | the beginning of a working day so many days after another: at four in the morning by this device's clock | `@clock` `@report` |
| `span` | the time a report is about: {from, to, words, back, on (is there a later one)} | `@clock` `@report` |
| `money` | what came in and went out on a check in this time, whenever it was opened | `@report` `@money` |
| `row` | one line of a list: words and a sum | `@report` `@render` |
| `levies` | the taxes beside the sales tax, each with what it was on | `@report` `@tax` `@render` |
| `best` | a list with the biggest first: name, how many, money | `@report` `@render` |
| `hours` | sales by the hour as bars, each with its sum in words beside it | `@report` `@render` |
| `mine` | the drawer at this register that was not counted yet | `@money` `@station` |
| `drawers` | this register's drawer, and for a manager all of a time with what was over or short | `@money` `@render` |

### packs/restaurant/deals.js

| Function | What it does | Keywords |
|---|---|---|
| `hour` | a minute of the day in words, and as a time field wants it | `@clock` `@render` |
| `field` | a minute of the day as a time field wants it | `@clock` `@render` |

### packs/restaurant/floor.js

| Function | What it does | Keywords |
|---|---|---|
| `map` | the map of one room: tile(table) gives {cls, html, act} | `@floor` `@render` |
| `rooms` | the rooms, when there is more than one | `@floor` `@render` |
| `drawn` | a table with what is being changed on it | `@floor` `@render` |
| `change` | keeps a change until the map is saved | `@floor` |
| `drop` | let go: the table settles on the nearest place | `@floor` `@input` |

### packs/restaurant/giftlist.js

| Function | What it does | Keywords |
|---|---|---|
| `view` | the gift cards as they stand | `@card` `@fold` |
| `day` | a day, short | `@clock` `@render` |
| `said` | what one thing in a card's history was | `@card` `@render` |
| `much` | whole cents out of a form, or null with words | `@card` `@render` |
| `word` | the hub's word about a manager's change, said | `@card` `@hub` `@screen` |

### packs/restaurant/gifts.js

| Function | What it does | Keywords |
|---|---|---|
| `view` | the gift cards as they stand | `@card` `@fold` |
| `waits` | the gift cards on a check that nobody has in their hand yet | `@card` `@order` |
| `paid` | whether the gift cards of a check are paid for, and the money did not go back | `@money` `@order` |
| `begun` | a new number that was written down, and that nobody said the guest has: the screen was locked, or the box went away | `@card` |
| `dead` | whether the number of a card that is being handed out is worth nothing any more: a manager gave it a new one meanwhile, its sale was undone, or all of it is spent | `@card` |
| `field` | the field for a number: typed, or from a scanner, which ends with Enter by itself | `@card` `@render` |
| `find` | the card of the number that was typed: {n, id, last, g (the card, when there is one)} | `@card` `@parse` |
| `why` | why the hub said no: to the first of these facts, for the second only follows from it; without any, to the last thing | `@card` `@render` |
| `toy` | practice money is not money, and every card with it says so | `@card` `@render` |
| `hands` | a button for each card of a check that is paid and that nobody has yet | `@card` `@render` |
| `put` | writes it, once. Nobody hands out a card before the hub took it | `@card` `@fact` `@hub` |
| `look` | waits for the hub's word and says it | `@card` `@hub` `@screen` |

### packs/restaurant/hours.js

| Function | What it does | Keywords |
|---|---|---|
| `fixes` | everything somebody changed of hours, and what the people they are about said, from the facts: [{id, emp, shift, what, in, out, brk, why, by, at, answer}]. what: changed, added, taken out, break | `@timeclock` `@payroll` |
| `told` | the changes of one shift, each on a line, with what the person said to it | `@timeclock` `@render` |
| `week` | the week on the screen: {from, to, people: [{p, shifts, minutes, over, cents, tips, grat, open}]} | `@payroll` `@report` |
| `longBreak` | a break that never ended; or one whose end was only told afterwards, or of more than two hours, that nobody looked at yet | `@timeclock` |
| `forgot` | a shift that is open since before this working day, or longer than fourteen hours: somebody forgot | `@timeclock` |
| `field` | a moment as a field for a day and a time holds it, and back | `@clock` `@parse` |
| `box` | the box for a shift: when they came, when they went, and why it is changed | `@timeclock` `@payroll` `@screen` |

### packs/restaurant/intake.js

| Function | What it does | Keywords |
|---|---|---|
| `now` | this week's story, a sentence on the open form, and the foot every form here has | `@inventory` `@report` `@error` |
| `sure` | asks once about what looks wrong: true when the same thing was asked already and the button was pressed again, not by the same double tap | `@inventory` `@input` |
| `counting` | the count under way: thing → {p: packs, n: loose, size: what a pack held when it was typed, at} | `@inventory` `@storage` |
| `field` | one field of the count | `@inventory` `@render` |
| `each` | a yes-or-no question for each thing, shown on the form: true when all are answered | `@inventory` `@input` |
| `measures` | how a thing may be measured: in packs first when it is bought in packs | `@inventory` `@render` |
| `came` | one line of a delivery. The name has a row of its own on a phone | `@inventory` `@render` |
| `typed` | the lines of the form as typed; empty ones left out | `@inventory` `@parse` |
| `keep` | a delivery half typed is kept on this device | `@inventory` `@storage` |
| `arrived` | when a delivery came, asked only when something on it was counted in the last two weeks | `@inventory` `@clock` `@input` |

### packs/restaurant/link.js

| Function | What it does | Keywords |
|---|---|---|
| `address` | the address of a link | `@card` `@hub` |
| `ask` | asks the hub one thing about texts | `@sms` `@hub` |
| `show` | the code, the text, and what became of it | `@card` `@screen` |

### packs/restaurant/lists.js

| Function | What it does | Keywords |
|---|---|---|
| `askedBy` | how many dishes ask a shared list, themselves or after an answer | `@catalog` |
| `all` | every dish and every answer there is, each once: {name, item or answer, out, of} | `@catalog` `@inventory` |
| `found` | the list under the search: what is out, then what was looked for | `@catalog` `@render` |
| `say` | it ran out, or it is back: a dish by itself, an answer wherever it is asked | `@catalog` `@fact` `@order` |

### packs/restaurant/me.js

| Function | What it does | Keywords |
|---|---|---|
| `words` | one shift in words | `@schedule` `@render` |
| `sameZone` | false, with words, while that is so: a day asked for would be another day at the restaurant | `@clock` `@schedule` `@permission` |
| `canWords` | the times somebody can work, a day on a line; days with no limit are left out | `@schedule` `@render` |
| `night` | one day's times as a person says them: what runs past midnight belongs to the night it began, and is not shown again the day after | `@schedule` |

### packs/restaurant/move.js

| Function | What it does | Keywords |
|---|---|---|
| `stuck` | why nothing can leave a check now, or nothing: money is on it, or on its way | `@order` |
| `live` | what can go: everything that was not taken off | `@order` |
| `waiting` | new checks that wait for the hub's word on the move they were opened for: [[check, the move's id]] | `@order` `@storage` |

### packs/restaurant/office.js

| Function | What it does | Keywords |
|---|---|---|
| `menu` | the menu: tap one to change it, or to say how many are left | `@catalog` `@render` |
| `allowed` | runs a change that needs a right: at once when the person signed in has it and the hub knows their PIN, otherwise it asks for somebody's | `@permission` |
| `team` | who works here | `@employee` `@render` |
| `shop` | the name and the tax | `@settings` `@tax` `@render` |

### packs/restaurant/offline.js

| Function | What it does | Keywords |
|---|---|---|
| `keep` | has the page kept. When the line drops before the first copy is whole, it is tried again every ten seconds until there is one; a browser that does not allow it is not asked twice | `@startup` `@storage` |
| `given` | a link that connects this screen (tools/add-device.js): the name and the key go into the form, and out of the address at once | `@startup` `@station` |
| `old` | whether the hub has something this page cannot read: it was updated after the page was opened | `@station` `@sync` |

### packs/restaurant/online.js

| Function | What it does | Keywords |
|---|---|---|
| `web` | what the hub knows of online orders; and how an order is called | `@order` |
| `lost` | orders with a yes that the hub has taken, whose dishes are not on the check | `@order` |
| `old` | how old a guest must be for a dish of an order; 0 for anybody | `@identity` `@catalog` |
| `dishes` | the dishes of an order as the guest sent them | `@order` `@render` |
| `target` | the check an order goes onto: the one its table has open, when nobody paid on it, or a new one | `@order` |
| `said` | what the guest wrote for the whole order goes with the first dish of every kitchen station, so no cook misses it; when it is about an allergy, with every dish | `@order` `@station` |
| `place` | puts the dishes on the check and sends them | `@order` `@fact` |
| `ring` | a short sound while somebody waits, on a screen that was told to | `@screen` |
| `link` | the guests' address, and minutes of a day as a time field holds them | `@render` `@parse` |
| `code` | a code with its words, for the door or for a table | `@print` `@order` |

### packs/restaurant/order.js

| Function | What it does | Keywords |
|---|---|---|
| `esc` | text that cannot become markup, and money | `@render` |
| `keep` | what this phone remembers: the order being made, the one that was sent, the guest's name | `@storage` |
| `ask` | asks the hub: its answer, or null when it cannot be reached | `@hub` |
| `newId` | a number for a new order, which nobody can guess | `@order` `@identity` |
| `item` | a dish of the menu by its id | `@catalog` |
| `asked` | which questions of a dish are asked, with the names picked so far: some are asked only after an answer (facts/modules/asks.js says the same for the hub) | `@order` `@catalog` |
| `words` | everything about a dish in the order, in words | `@order` `@render` |
| `cost` | one dish in the order: what it costs now, or null when it is not on the menu that way any more | `@order` `@money` |
| `sums` | the sums, each tax rounded once as the hub does: the sales tax, and those some things have beside it | `@order` `@money` `@tax` |
| `tidy` | takes out what is not sold that way any more, and says so | `@order` |
| `draw` | the page as things stand | `@screen` |
| `list` | the menu in its parts | `@render` `@catalog` |
| `drawCart` | the order before it goes: change it, say who it is for, send it | `@screen` `@order` |
| `drawSent` | what became of the order that was sent | `@screen` `@order` |
| `sheet` | one dish with its choices | `@screen` `@catalog` |
| `shut` | closes the dish | `@screen` |
| `late` | a page that was closed before the answer came: asks whether that order had arrived, so that nobody sends it once more without knowing | `@order` `@hub` |
| `load` | the menu as it is now | `@hub` `@catalog` |
| `follow` | asks what became of the order, again and again while something may still change | `@order` `@hub` |
| `ticked` | what is ticked in the open dish, each question beside it; one that is not asked has nothing | `@order` `@input` |
| `send` | sends the order: what is picked, for whom, and what the guest saw it costs; more: the card and the tip | `@order` `@hub` |
| `payCard` | the card, and then the order with it | `@card` `@screen` |
| `done` | what the hub said to an order | `@order` `@screen` |

### packs/restaurant/paper.js

| Function | What it does | Keywords |
|---|---|---|
| `next` | hands the next slip to the browser | `@print` |
| `had` | what this device printed already: a dish's id (and off: before it for a STOP) → [when, the check in words] | `@print` `@station` `@storage` |
| `keep` | remembers what was printed: [[key, the check it stood on in words]]; false when this device cannot remember, and then nothing is printed by itself, or it would never stop | `@print` `@station` `@storage` |
| `due` | what a station's printer has not printed yet, oldest first (facts/modules/paper.js) | `@print` `@station` `@order` |
| `look` | prints what is new for the station this device prints for, also while it is locked | `@print` `@station` |

### packs/restaurant/past.js

| Function | What it does | Keywords |
|---|---|---|
| `ask` | asks the hub's door for old checks: its answer, or null when none came in time | `@hub` `@station` |
| `mark` | up to which time of putting away this screen has let go: {epoch: of which hub, cut}, or null when it never did | `@storage` |
| `HEARD` | where it is kept when this screen last heard everything | `@storage` |
| `heard` | when this screen last had everything the hub has | `@storage` `@sync` |
| `done` | one request of this device's own store, as a promise | `@storage` |
| `own` | this screen's own record, or null when there is none yet: it is never made here (facts/store/browser.js does that) | `@storage` |
| `drop` | takes these facts out of the record: every row about one of them, in one go or not at all | `@storage` `@fact` |
| `behind` | whether this screen was away from before the last cut on, or nobody knows how long: a check it has as open may have been paid and put away since | `@sync` `@station` `@money` |
| `due` | whether the hub has put checks away that this screen still holds; then the next start lets go of them | `@station` `@storage` |
| `fetchOld` | fetches the checks of a time, a part at a time | `@hub` `@report` |
| `span` | the time that covers another one, asked for when there is none. null: nothing of it is put away | `@report` |
| `much` | how much is known of a check: of two that differ, the hub's and this screen's, the one with more is right | `@report` |

### packs/restaurant/pay.js

| Function | What it does | Keywords |
|---|---|---|
| `bills` | the bills somebody is likely to hand over for an amount | `@money` `@render` |
| `how` | cash handed over, or a card with its tip | `@money` `@card` `@screen` |
| `left` | what is left to pay now of the check, or of the one seat a payment is for | `@money` |
| `stillDue` | somebody else may take a payment while this box is open | `@money` `@screen` |
| `take` | one payment onto the check, once: a second press on the same screen writes nothing | `@money` `@fact` |
| `after` | the next step once money is in | `@money` `@screen` |
| `gone` | what already went back out of one payment | `@money` `@refund` |

### packs/restaurant/practice-card.html

| Function | What it does | Keywords |
|---|---|---|
| `at` | says like the real field when a card is complete, and when it is not any more | `@card` `@demo` |

### packs/restaurant/practice/screen.js

| Function | What it does | Keywords |
|---|---|---|
| `pause` | a wait of so many milliseconds | `@demo` `@clock` |
| `enter` | signs somebody of the sample team in, on the real PIN pad | `@demo` `@employee` |
| `known` | the people whose PIN is still the one of the sample | `@demo` `@employee` |
| `start` | connects this screen as somebody would by hand, with a key of its own, and signs its person in | `@demo` `@startup` `@station` |

### packs/restaurant/practice/shell.js

| Function | What it does | Keywords |
|---|---|---|
| `ask` | one request of a screen. What it changed is on this device before the screen hears of it, when it is kept at all | `@demo` `@hub` |
| `full` | whether the device has no room | `@demo` `@storage` `@error` |
| `look` | looks at what is new on the hub: ticks steps off, marks the screens where something waits, and asks once whether to keep it | `@demo` |
| `mark` | a dot on a screen that is not in view | `@demo` `@screen` |
| `phone` | a bill for the pretend phone: from the code at the table, or as a text | `@demo` `@card` `@sms` |
| `frame` | the frame of a screen, when it was opened already | `@demo` `@screen` |
| `shown` | whether a screen is in view | `@demo` `@screen` |
| `go` | opens a screen: beside the counter where there is room, else in its place | `@demo` `@screen` |
| `layout` | the screens in view, each loaded the first time somebody looks at it | `@demo` `@screen` `@render` |
| `draw` | writes a part of the page anew, and a keyboard that was on one of its buttons stays on it | `@demo` `@render` |
| `tabs` | the row of screens | `@demo` `@screen` `@render` |
| `bar` | whether it is kept, in words, and what can be done about it | `@demo` `@storage` `@render` |
| `note` | words over the page, until they are read | `@demo` |
| `stop` | another window has it now: this one stops, and says so | `@demo` `@storage` |
| `yes` | somebody said yes. Where one is kept already, by another window or by a visit before, it asks which | `@demo` `@storage` `@permission` |
| `rest` | a keyboard whose button went away goes on from the words beside it, or from the screens | `@demo` `@render` |
| `day` | the day it began, as a shop counts its days (they turn at 4 in the morning) | `@demo` `@clock` |
| `old` | its sample day is over. Said once, with the way to a fresh one | `@demo` `@clock` `@render` |
| `open` | opens the hub: new, or as it was kept | `@demo` `@startup` |
| `again` | begins again with the sample, in new screens | `@demo` `@hub` |
| `sure` | asks before something is thrown away | `@demo` |

### packs/restaurant/printers.js

| Function | What it does | Keywords |
|---|---|---|
| `view` | the printers, and what is asked of them | `@print` `@fold` |
| `ask` | one thing asked of a printer | `@print` `@fact` |
| `bar` | on every page while something does not print: which printer, why, and how many tickets wait | `@print` `@render` `@error` |
| `makes` | the printer that makes a station's tickets now | `@print` `@station` |
| `orphans` | tickets that wait for a printer and that nobody would print any more once it makes only the tickets in keep (null: none) | `@print` `@station` |
| `look` | what waits for a printer longer than it should: also when the print hub itself is off and says nothing | `@print` `@station` |
| `WAIT` | said before tickets are lost by a change | `@print` `@render` |

### packs/restaurant/qr.js

| Function | What it does | Keywords |
|---|---|---|
| `mul` | two bytes multiplied, as this code counts | `@parse` |
| `repair` | the bytes that repair a part: what is left of it after dividing | `@parse` |
| `pack` | the text as bytes in the order they are drawn, and the size it needs | `@parse` |
| `hard` | how hard a drawing is to read: long runs, blocks, corners that are none, too dark or too light | `@render` |
| `cells` | the cells, 1 for dark: the easiest of the eight ways to draw it | `@render` |
| `draw` | the drawing, with the white edge a camera needs | `@render` |

### packs/restaurant/reader.js

| Function | What it does | Keywords |
|---|---|---|
| `cards` | what was asked of the readers, and what came of it | `@card` `@fact` |
| `play` | said on every screen of a practice reader, so nobody hands over food for it | `@card` `@demo` `@render` |
| `say` | what the box says now. Written only when it changed, so a button never moves under a finger | `@card` `@render` |
| `words` | words for an ask as it stands | `@card` |
| `onlyHeld` | whether what was given back had not been taken yet | `@card` `@refund` |
| `open` | whether nobody knows yet how it ended | `@card` |

### packs/restaurant/recipes.js

| Function | What it does | Keywords |
|---|---|---|
| `inUse` | whether amounts of a thing were written already: its unit cannot become another one then | `@inventory` |
| `dishes` | the dishes that use a thing now, by name | `@inventory` `@catalog` |
| `choices` | the names of a dish's choices: all, once (in one group only; a shared list asked twice is one) and twice, with what can be left off ("No onion") | `@catalog` |
| `useRow` | one line of a recipe: what, how much, and for every one or only with a choice | `@inventory` `@catalog` `@render` |
| `now` | a dish's recipes as they are now: [[choice, its lines]], the dish itself first, and choices that are not on the menu any more too | `@inventory` `@catalog` |

### packs/restaurant/register.js

| Function | What it does | Keywords |
|---|---|---|
| `nextNo` | the next number to call out today: this screen's own letter and a count, A1, A2 | `@order` `@station` |
| `begin` | writes the new check with today's tax rate on it | `@order` `@tax` `@fact` |
| `sell` | the menu beside the check | `@order` `@screen` |
| `lineRow` | one line of a check | `@order` `@render` |
| `foot` | the sums, and what can be done next | `@order` `@money` `@render` |
| `taxes` | the taxes of an item as they are now, as a line takes them along | `@money` `@tax` `@catalog` |
| `ring` | one line onto the check, its price as it is now. tax: its taxes, when they are those of a line it comes instead of | `@order` `@fact` |
| `open` | which questions of the box are asked with what is picked so far, and whether each has its answer | `@order` `@catalog` |
| `more` | more of a line than was rung, at another price or tax by now: what is added costs what it costs now | `@money` `@order` |
| `choose` | an item's choices. When the last thing that must be picked is picked and nothing else could be, it goes on the check by itself | `@order` `@screen` |
| `onIt` | what is on the dish, each to leave off or have more of with a tap, and what was rung before and is not on the menu any more | `@order` `@render` `@catalog` |
| `extras` | how many, a note for the cook, and the allergy mark | `@order` `@render` |
| `typed` | keeps what was typed before the box is drawn again | `@order` `@input` |
| `because` | asks why, then for a manager's PIN, then writes it in the manager's name | `@order` `@permission` `@screen` |

### packs/restaurant/shelf.js

| Function | What it does | Keywords |
|---|---|---|
| `costs` | what the food of a week cost, by the recipes, beside what was sold; what was thrown away, what the counts say is missing, and what this does not know | `@inventory` `@report` `@money` |
| `sellers` | the order list by seller | `@supplies` |
| `buy` | how much to buy of one thing, in plain words | `@supplies` `@render` |

### packs/restaurant/shop.js

| Function | What it does | Keywords |
|---|---|---|
| `plain` | the same for a part whose rules only know how to read everything at once (breaks): read again when there is something new | `@fact` `@fold` |
| `bars` | what is wrong, said until it is not: no hub, or something the hub did not take | `@screen` `@sync` `@error` |
| `stillHere` | the person signed in, as the team list has them now | `@employee` `@permission` |
| `connectPage` | which hub, which device | `@screen` `@station` |
| `boot` | opens this device's own record, connects it, and keeps in step every two seconds | `@startup` `@station` |

### packs/restaurant/slips.js

| Function | What it does | Keywords |
|---|---|---|
| `hour` | a minute of the day in words, and as a time field has it | `@card` `@clock` `@render` |
| `list` | every card that is held and not taken yet, oldest first: what was asked, its check and its payment. all: also those other people took | `@card` `@money` `@fold` |
| `boss` | a manager sees every slip, everybody else their own | `@card` `@permission` |
| `stuck` | whether somebody has to look at one | `@card` |
| `one` | one slip of the list: what it is, and a field for its tip while that may still change | `@card` `@render` |

### packs/restaurant/sw.js

| Function | What it does | Keywords |
|---|---|---|
| `newest` | the newest complete copy, or null | `@storage` |
| `fetchAll` | the page and its scripts as the hub has them now, kept as one copy: that copy, or null when anything is missing | `@startup` `@hub` |
| `newestPage` | the same, once at a time: two pages opened together share it, and neither throws away what the other one keeps | `@startup` |
| `open` | the page: as the hub has it now, or after WAIT the copy from last time, while the new one goes on being fetched for the next opening | `@startup` `@station` |

### packs/restaurant/taxes.js

| Function | What it does | Keywords |
|---|---|---|
| `rate` | a rate as people write it: 82500 is 8.25% | `@tax` `@render` |

### packs/restaurant/tips.js

| Function | What it does | Keywords |
|---|---|---|
| `day` | a day's people with their tips, their hours on the clock and their job, and the split that comes of it. open: who is still on the clock | `@money` `@payroll` |
| `same` | the same people with the same cents, whatever the order | `@money` |
| `still` | whether a closed day is still what the day says now, its gratuities too | `@money` |
| `both` | a day's or a week's two lists as one: [{emp, own, gave, got, g: the same of the gratuities}], who has most first | `@money` |
| `total` | what a person has of both in the end | `@money` |
| `line` | one person's line: the tips, and under them the gratuities of large parties | `@money` `@render` |

### packs/restaurant/typed.js

| Function | What it does | Keywords |
|---|---|---|
| `ask` | asks the hub's door for cards: its answer, or null when none came | `@hub` `@card` |
| `secret` | a number nobody guesses, of so many bytes | `@card` |
| `KEEP` | the presses whose end this device does not know: [{ask, link, check, cents, tip, ep: the hub it went to (one that is put back from a copy is another), off: the word that its number is dead, far: another hub… | `@card` `@money` `@storage` |
| `other` | whether the hub cannot know any more: it was put back from a copy since, or it does not take the word that the number is dead | `@card` `@backup` |
| `lost` | lets go of what is known by now: the hub wrote the card down, so it shows by itself, or it has heard that the number is dead and this screen has read all there was before that, so no card was charged | `@card` `@money` `@sync` |
| `known` | keeps only those, and takes back the numbers of boxes that were closed while nobody was signed in | `@card` `@money` `@storage` |
| `shown` | an open box says what is so now | `@card` `@screen` |
| `line` | one of them in words, and for all of a check: on the check and over the ways to pay | `@card` `@money` `@render` |
| `over` | the box is done with: its number is dead from now on, so nothing that was held up on the way can charge a card later | `@card` `@fact` |
| `dead` | takes its number back. A register that was locked meanwhile cannot; then it is over by itself within the hour | `@card` `@fact` |
| `end` | an end that is said in a box of its own | `@card` `@screen` |
| `go` | one press. The same number goes again after an answer that never came, so it is one payment however often it is pressed | `@card` `@money` `@hub` |
| `plain` | the hub speaks to a guest there; here somebody else reads it | `@card` `@render` |

### packs/restaurant/week.js

| Function | What it does | Keywords |
|---|---|---|
| `week` | the week on the screen: its shifts as planned (near: and those of the day before and after), and the changes nobody else sees yet | `@schedule` |
| `chip` | one shift in the grid | `@schedule` `@render` |
| `yesNo` | the two answers | `@schedule` `@render` |
| `form` | one shift: who, when, which job | `@schedule` `@screen` |

### packs/shared/book.js

| Function | What it does | Keywords |
|---|---|---|
| `store` | the store given, or the browser's own; null where there is none | `@storage` |
| `read` | one stored value as JSON; null when it is missing or unreadable | `@storage` `@parse` |
| `local` | this browser's own book as an array, always (hub or no hub) | `@crm` |
| `hub` | the office hub connection and its last copy: {url, station, book, notes, owed}, or null when not connected | `@crm` `@sync` |
| `setHub` | keep the hub's copy (office.js, after a sync); null disconnects, and this browser's own book is back untouched | `@crm` `@sync` |
| `load` | the book the screens show: the hub's copy while connected, else this browser's own | `@crm` |
| `save` | save this browser's own book (only ever an array) | `@crm` |
| `has` | is there a real book to show? A connected hub counts even when it is empty: its book is empty, not a demo | `@crm` |

### packs/shared/crm.js

| Function | What it does | Keywords |
|---|---|---|
| `CrmError` | a refusal, with the field it is about | `@crm` `@error` |
| `isStr` | text | `@validate` |
| `nonEmpty` | text with something in it | `@validate` |
| `isInt` | a whole, finite number | `@validate` |
| `nowIso` | this moment, as stored in the history | `@clock` |
| `at` | the date the caller gave, or now | `@crm` `@clock` |
| `mint` | a stable, unique merchant id | `@crm` `@identity` |
| `recordProblem` | why a record cannot go in the book, in words, or null | `@crm` `@validate` |
| `getRec` | the live record (not a copy) by id, or null | `@crm` `@search` |
| `add` | put a merchant into the book (STRICT) | `@crm` |
| `setStage` | move a merchant to a new stage (STRICT), appending a dated history entry {from,to,note} | `@crm` `@pipeline` |
| `addNote` | append a dated note to a merchant's activity trail (STRICT: refuses an empty note or a missing id) | `@crm` `@trail` |
| `get` | a merchant by id, or null | `@crm` `@search` |
| `history` | a merchant's activity, oldest-first, never throwing (reads a possibly-messy record) | `@crm` `@trail` |
| `search` | filter + rank the book (FORGIVING) | `@crm` `@search` |

### packs/shared/feed.js

| Function | What it does | Keywords |
|---|---|---|
| `FeedError` | a refusal, with the field it is about | `@feed` `@error` |
| `isStr` | text | `@validate` |
| `isHttpUrl` | a web address; nothing else may become a link | `@validate` |
| `isInt` | a whole, finite number | `@validate` |
| `hostOf` | the site a web address belongs to, or null | `@feed` `@parse` |
| `buildFeed` | make a canonical, valid feed from a site's lots | `@feed` `@build` |
| `validateFeed` | read an UNTRUSTED feed. Never throws. Returns the site, the valid lots, and what was dropped and why (by id/index), so a discovery page shows the good lots and can report the bad without crashing | `@validate` |
| `lotProblem` | why a lot read from a feed is dropped, in words, or null | `@feed` `@validate` |
| `deltaSince` | only the lots that changed after `cursor` (the engine's deltaSince, read-only and outward) | `@feed` `@delta` |
| `mergeFeeds` | fold many (already-validated) feeds into one lot list, keyed by global id, newest `upd` winning, and carry each lot's site + verified so a page can badge and rank it | `@feed` `@merge` |
| `authorize` | trust is EXTERNAL. A site is verified only because the HUB's authority list (the settlement-derived verified-sites.json from reconcile.js) carries its host — NEVER because the site's own feed says so. Pass… | `@feed` `@permission` |
| `search` | filter + rank. Verified sites first, then open lots, then most-recently-updated. A query matches title, description, lotNo, category or site name (all case-folded). `opts.status` and `opts.verifiedOnly` filter | `@feed` `@search` |
| `toJsonLd` | one lot in the form search engines read | `@feed` `@seo` |

### packs/shared/import.js

| Function | What it does | Keywords |
|---|---|---|
| `norm` | a column title or name with case, spaces and punctuation gone, for matching | `@import` `@parse` |
| `clean` | a cell as trimmed text | `@import` `@parse` |
| `digits` | only the digits, so one phone number matches however it was typed | `@import` `@parse` |
| `parseMoney` | an amount as people and spreadsheets write it ("$1,234.50", "3,50", "(5.00)"), or null when it is not one; the register reads money the same way (readAmount) | `@import` `@parse` `@money` |
| `parseIntg` | a whole number out of a cell, or null | `@import` `@parse` |
| `parseBool` | default TRUE: most items are taxable, and only an explicit no/false/exempt turns it off | `@import` `@parse` |
| `coerce` | a cell turned into the kind of value its field needs | `@import` `@parse` |
| `parseCSV` | a real CSV parser: quoted fields, commas + newlines inside quotes, "" escapes, CRLF/CR, and a BOM | `@import` `@parse` |
| `suggestMapping` | guess which column feeds which field | `@import` `@parse` |
| `samePerson` | could these two names, at one phone, be one person: same first word, and the rest the same or cut short; the register has the same rule | `@import` `@merge` `@customer` |
| `w` | a name as its words, small letters | `@import` `@parse` |
| `dedupeKey` | what makes two rows the same customer (phone, when the names could be one person), item (barcode, else name) or worker (name) | `@import` `@merge` |
| `applyMapping` | build normalized records from parsed rows + a mapping | `@import` `@validate` |
| `importCSV` | the one-call convenience: parse -> suggest mapping -> (apply caller overrides) -> normalize. overrides is { fieldKey: columnIndex } to correct the auto-mapping | `@import` |

### packs/shared/lead.js

| Function | What it does | Keywords |
|---|---|---|
| `LeadError` | a refusal, with the field it is about | `@pipeline` `@error` |
| `isStr` | text | `@validate` |
| `nonEmpty` | text with something in it | `@validate` |
| `isHttpUrl` | a web address | `@validate` |
| `isEmail` | shaped like an email address | `@validate` |
| `isInt` | a whole, finite number | `@validate` |
| `volumeProblem` | why a volume estimate cannot be used, in words, or null; it must carry the assumption it rests on | `@pipeline` `@validate` |
| `normalizePartner` | normalise the referral partner: a bare string is the partner name; an object may carry name + id | `@pipeline` |
| `buildLead` | STRICT. business identity + a volume estimate + a referral partner -> a routeable lead | `@pipeline` `@build` |
| `markSubmitted` | stake the referral claim: record WHEN and HOW this merchant was registered with the processor in writing, and advance "new" -> "submitted" | `@pipeline` |
| `validateLead` | FORGIVING. read a lead at intake without crashing; return {ok, problems, lead} | `@validate` |

### packs/shared/office.js

| Function | What it does | Keywords |
|---|---|---|
| `tidyUrl` | a hub address as typed, tidied: "self" is this page's own server, a bare host gets http:// | `@office` `@identity` |
| `say` | change what the screen is told, and tell it | `@office` `@render` |
| `engine` | the engine, once: from the hub, or this site's own copy when the hub cannot be reached | `@office` `@startup` |
| `open` | open this computer's station (its saved facts and key) | `@office` `@storage` |
| `release` | let the station go (window hidden or closing), so another window here can take it | `@office` `@storage` |
| `keep` | the book folded from this computer's facts, kept as the copy every screen reads (written only when it changed) | `@office` `@fold` |
| `sync` | one round: send what is owed, take what is new, keep the copy | `@office` `@sync` |
| `beat` | the heartbeat: open if needed, sync, and (a reading screen) let the station go again | `@office` `@sync` |
| `start` | a screen starts here: its role ("edit" may record, "read" only shows) and what to call when anything changes | `@office` `@startup` |
| `connect` | connect this computer: the hub is there, it is an OFFICE hub, and it knows this name with this key — each checked before anything is kept, so a mistyped key changes nothing | `@office` `@hub` `@permission` |
| `disconnect` | stop sharing on this computer: its own book is shown again | `@office` |
| `record` | record one change: saved here at once and shown, then sent | `@office` `@fact` |
| `waiting` | this browser's own merchants that are real (no demo) and not on the hub yet | `@office` `@import` |
| `sendLocal` | send them, their dates and history kept | `@office` `@import` |

### packs/shared/pipeline.js

| Function | What it does | Keywords |
|---|---|---|
| `isInt` | a whole, finite number | `@validate` |
| `isStr` | text | `@validate` |
| `usable` | a record is usable if it carries a whole-cents monthly forecast and a status string | `@pipeline` `@validate` |
| `summarize` | roll a list of referrals into stage counts, volume by stage, attribution by source, the won total and the conversion rate | `@pipeline` `@report` |
| `toSend` | the actionable slice: the new referrals not yet handed to the partner, newest-volume first | `@pipeline` |

### packs/shared/reconcile.js

| Function | What it does | Keywords |
|---|---|---|
| `isInt` | a whole, finite number | `@validate` |
| `isStr` | text | `@validate` |
| `hostOf` | the site a web address belongs to, or null | `@reconcile` `@parse` |
| `dayNo` | a calendar date as a day number, or null | `@reconcile` `@clock` |
| `nameKey` | the match key: a merchant name normalised so "Ridgeline Auction Co." and "ridgeline auction co" collide | `@reconcile` `@parse` |
| `optCents` | whole cents, or null when the statement does not say; never a made-up zero | `@reconcile` `@money` |
| `statementOK` | a statement line good enough to act on: a name, whole cents, and a real period | `@reconcile` `@validate` |
| `leadOK` | a merchant that can be matched: a name, a website field and a forecast | `@reconcile` `@validate` |
| `nonEmptyName` | a merchant with a name left after tidying | `@reconcile` `@validate` |
| `reconcile` | match leads to statement lines by merchant name, set `verified` strictly from a recent statement, record measured volume + the residual the statement reports, advance the stage, report variance, and flag… | `@reconcile` |
| `isVerified` | the single source of truth for the badge: a statement line, present and recent | `@reconcile` `@invariant` |
| `nonEmpty` | text with something in it | `@validate` |

### packs/shared/submit.js

| Function | What it does | Keywords |
|---|---|---|
| `SubmitError` | a refusal, with the field it is about | `@pipeline` `@error` |
| `isStr` | text | `@validate` |
| `nonEmpty` | text with something in it | `@validate` |
| `isInt` | a whole, finite number | `@validate` |
| `money` | whole cents as dollars | `@render` `@money` |
| `dateOnly` | the day out of a full timestamp | `@render` |
| `slug` | a short, stable, non-sensitive token from a string | `@pipeline` `@parse` |
| `normalizeChannel` | how it will be delivered; an unknown way falls back to the default | `@pipeline` |
| `makeRef` | a reference the operator and partner can both quote for this registration | `@pipeline` |
| `registrableProblem` | what a lead needs before it can be registered | `@pipeline` `@validate` |
| `renderDocument` | the written registration itself — the light, dated, attributed text | `@pipeline` `@docs` |
| `buildRegistration` | STRICT. lead -> { channel, ref, submittedAt, document, filename } | `@pipeline` |
| `deliver` | the explicit, per-deployment seam | `@pipeline` `@office` |

### packs/shared/volume.js

| Function | What it does | Keywords |
|---|---|---|
| `VolumeError` | a refusal, with the field it is about | `@pipeline` `@error` |
| `isInt` | a whole, finite number | `@validate` |
| `isNum` | a finite number | `@validate` |
| `dayNo` | a calendar date as a day number, or null | `@clock` |
| `fmt` | whole cents as dollars | `@render` `@money` |
| `estimate` | forecast card-processing volume from a list of the site's sales. sales: [{ saleDate:"YYYY-MM-DD", grossCents:int>=0 }] (grossCents = buyer-side gross for that sale) opts.cardSharePct: assumed share of gross… | `@pipeline` `@money` |

### packs/store/address.js

| Function | What it does | Keywords |
|---|---|---|
| `money` | cents as dollars, and text that cannot become markup | `@money` `@render` |
| `place` | the place that counts for an address, or null as long as it is not whole or nobody sends there | `@tax` |
| `price` | what sending costs. lines: [{cents (each), qty, more}] | `@money` |
| `tax` | the tax, rounded once as the hub does | `@tax` `@money` |
| `within` | in how many days it goes out, in words | `@render` |
| `states` | where it can go and how soon, in words | `@render` |
| `ways` | the two ways, as buttons | `@screen` `@render` |
| `form` | the address. The state is picked from those the store sends to | `@screen` `@customer` |
| `read` | what is typed there now | `@screen` `@input` |
| `follow` | how to follow a parcel: with whom, its number, and a link to their page when it is one of the large ones | `@order` `@render` |

### packs/store/back.js

| Function | What it does | Keywords |
|---|---|---|
| `sale` | one sale as it was, and what can still be done with it | `@order` `@money` `@refund` `@screen` |
| `worth` | what is owed back for the numbers as they stand, with its tax: the same sums the sale will have afterwards | `@refund` `@money` `@render` |
| `ways` | what can still go back out of each payment, the newest first | `@refund` `@money` |
| `give` | how the money goes back: the way it came. why and who: from the return just written down; without them a PIN is asked for | `@refund` `@money` `@screen` |

### packs/store/counter.js

| Function | What it does | Keywords |
|---|---|---|
| `aside` | sales put aside: open, with something on them, and no online order's | `@order` |
| `tile` | one thing on the shelf: its picture, what it costs now and how many are left | `@catalog` `@render` |
| `sell` | onto the sale. What only waits for a guest any more is asked about: selling it here breaks a promise | `@order` `@inventory` `@screen` |
| `fresh` | the sale things go onto: the one on the screen, or a new one when there is none or it is paid already | `@order` `@fact` |
| `put` | one more of it, on the line it has already when that costs the same | `@order` `@fact` |
| `line` | a line of this sale | `@order` `@fact` |
| `amount` | a line with another number of it | `@order` `@fact` |
| `lineOf` | the line of this sale a button is about | `@order` |
| `empty` | a sale with nothing on it and no money in it is no sale | `@order` `@fact` |

### packs/store/goods.js

| Function | What it does | Keywords |
|---|---|---|
| `row` | a new size, like the one before it in price | `@catalog` |
| `show` | the form. Several sizes or colors are rows of it, each with its own price, barcode, count and pictures | `@catalog` `@screen` |
| `typed` | keeps what was typed before the form is drawn again | `@catalog` `@input` |
| `again` | the form drawn again where it stood | `@catalog` `@render` |
| `whole` | a count as it was typed: a whole number, null for nothing, undefined when it is neither | `@inventory` `@parse` |
| `delivery` | a delivery: scan or look for each thing, and how many of it | `@inventory` `@screen` |
| `heldN` | keeps the numbers typed so far | `@inventory` `@input` |

### packs/store/import.js

| Function | What it does | Keywords |
|---|---|---|
| `plain` | a column's name without what makes two of them look different | `@import` `@parse` |
| `columns` | which column is which: map of our names to a place, or -1 | `@import` `@parse` |
| `words` | the words of a description that came as a web page | `@import` `@parse` |
| `plainly` | a number with a comma before its last two places (12,50 or 1.250,00), as much of the world writes it, the way it is written here | `@import` `@parse` `@money` |
| `price` | an amount as people write it in a list: $1,250.00 or 1250. null when it is none | `@import` `@parse` `@money` |
| `yes` | yes or no as lists say it; the last word when it says nothing | `@import` `@parse` |
| `wooed` | WooCommerce gives every size a line of its own, below the thing it belongs to (Parent: its SKU, or id: and its number), and says there what kind of line it is | `@import` `@parse` |
| `fields` | the text as lines of fields: {headers, rows} | `@import` `@parse` |
| `here` | which goods of the list are here already: by barcode, or by the whole name | `@import` `@catalog` |

### packs/store/mail.js

| Function | What it does | Keywords |
|---|---|---|
| `set` | how this store wants its e-mails | `@settings` |
| `seen` | what the hub said of its e-mails; whether that is something new | `@hub` |

### packs/store/office.js

| Function | What it does | Keywords |
|---|---|---|
| `shop` | the store itself: its name, what stands on its receipts, and its tax | `@settings` `@tax` `@print` `@screen` |

### packs/store/orders.js

| Function | What it does | Keywords |
|---|---|---|
| `web` | the orders as the hub knows them | `@order` |
| `lost` | orders with a yes the hub has taken, whose things are on no sale: that screen was switched off between the two | `@order` |
| `stays` | what is left of an order on its sale: nothing when it was all taken off or brought back | `@order` |
| `ready` | the orders that lie ready, the oldest first | `@order` |
| `short` | of what an order wants, what may not be there by the count | `@order` `@inventory` |
| `charging` | whether a card is being charged for this sale at this moment, or the hub is about to: then nobody takes the money a second way | `@card` `@order` |
| `unpaid` | the held card of an order that did not give its money when it was packed or ready, or nobody knows: the ask, or null | `@card` `@order` `@money` |
| `whyNot` | why, in words | `@card` `@render` |
| `ago` | how long ago in words | `@clock` `@render` |
| `things` | the things of an order, with their pictures. c: its sale | `@order` `@render` |
| `lies` | one that lies there, in words: its number, whether it is paid, and since when | `@order` `@render` |
| `state` | what an order's box depends on: when that changes while somebody looks at it, it is drawn again | `@order` `@render` |
| `place` | puts the things on a sale | `@order` `@fact` |
| `ring` | a short sound for a new order, and again every minute while somebody waits, unless this screen was told not to | `@screen` |
| `link` | the store's public address | `@render` |

### packs/store/ship.js

| Function | What it does | Keywords |
|---|---|---|
| `web` | the online orders as this screen knows them, and one of them | `@order` |
| `ppm` | percent as somebody typed it, as a rate in millionths, or null; and back | `@tax` `@parse` |
| `lines` | an address as it stands on a parcel | `@customer` `@render` |
| `said` | what was said of its way so far, to see whether that changed while a box was open | `@order` |
| `row` | one state in the form | `@settings` `@tax` `@render` |
| `rest` | the states in the form that are not there yet | `@settings` |
| `month` | a month so many months from this one, as the days of the shop count | `@clock` `@report` |

### packs/store/shop.js

| Function | What it does | Keywords |
|---|---|---|
| `esc` | text that cannot become markup, and money | `@render` |
| `keep` | what this device remembers | `@storage` |
| `ask` | asks the hub: its answer, or null when it cannot be reached | `@hub` |
| `newId` | a number for a new order, which nobody can guess | `@order` `@identity` |
| `item` | one of the goods by its id; and those that can be bought here: what must be chosen first (a dish's choices) cannot | `@catalog` |
| `products` | the sizes of one thing together: [{key, title, items}], as facts/modules/goods.js does it | `@catalog` |
| `src` | a picture, or the first letter where there is none. alt: what it shows, when nothing beside it says so | `@media` `@render` |
| `shot` | the first picture of any of its sizes | `@catalog` |
| `link` | the address of a place in the shop | `@screen` |
| `here` | where an address leads | `@screen` |
| `go` | goes somewhere: the address changes with it, so Back works and a page can be shared | `@screen` |
| `cost` | what a line costs now, or null when it cannot be had that way any more | `@order` `@money` |
| `mailed` | whether this basket is to be sent, and not picked up (address.js) | `@order` `@customer` |
| `sums` | the sums, the tax rounded once as the hub does | `@order` `@money` `@tax` |
| `dark` | the store shows nothing at all now, because its website is switched off: that says nothing about what is in a basket | `@order` |
| `tidy` | makes the basket what can still be had, and says what changed | `@order` `@inventory` |
| `put` | so many of one thing into the basket: false when there are not that many | `@order` `@catalog` |
| `open` | orders of this device that are not over | `@order` |
| `news` | the newest order there is something to say about: one that is not over, or one that was sent in the last two weeks, so its number is found again | `@order` `@screen` |
| `words` | the sentence somebody ticks to get a text, for the way they chose | `@screen` `@customer` `@sms` |
| `draw` | the page as things stand | `@screen` `@render` |
| `drawAll` | everything, a part of the store, or what was looked for | `@screen` `@catalog` `@search` |
| `drawOne` | one thing: its pictures, its sizes, how many | `@screen` `@catalog` |
| `drawBasket` | the basket, who it is for, and sending it | `@screen` `@order` |
| `drawSums` | the sums under the basket; drawn again by themselves while an address is typed | `@screen` `@money` `@tax` |
| `drawPay` | the buttons that send the order | `@screen` `@money` `@card` |
| `drawOrder` | what became of an order | `@screen` `@order` |
| `load` | the goods as they are now | `@hub` `@catalog` |
| `look` | asks what became of an order, and says what it said | `@order` `@hub` |
| `strange` | an order this device does not know: somebody opened the link of an e-mail on another one | `@order` `@hub` |
| `follow` | asks again and again while the shopper looks at an order that is not over | `@order` `@hub` |
| `late` | a page that was closed before the answer came: asks whether that order had arrived, so that nobody sends it once more without knowing | `@order` `@hub` |
| `fresh` | the basket is another one now, so it is another order: unless the one before may still be on its way, then the hub is asked first (late) | `@order` `@identity` |
| `anew` | who somebody is and where they live stays on their device for the next order; the rest of this one does not | `@order` `@customer` `@storage` |
| `typed` | what is typed into the form, before the page is drawn again | `@storage` `@screen` |
| `send` | sends the order: what is in the basket, for whom, and what the shopper saw it costs; more: the card | `@order` `@hub` |
| `payCard` | the card, and then the order with it | `@card` `@screen` |
| `done` | what the hub said to an order | `@order` `@screen` |

### payments/pay-server.js

| Function | What it does | Keywords |
|---|---|---|
| `gwHost` | the processor's address: the test system unless the environment says prod | `@card` |
| `authHeader` | the processor login, built from the server's environment and never sent to a till | `@card` `@permission` |
| `dollars` | whole cents as the dollar text the processor wants | `@card` `@money` |
| `centsOf` | the processor's amount in whole cents: "5.00" is dollars, "500" is already cents; anything else is null, never a guess | `@card` `@money` `@parse` |
| `normalize` | one answer shape whatever the processor | `@card` `@parse` |
| `partial` | turn an approval for less than was asked into its own status, so nothing that checks for "approved" can take it as paid in full | `@card` `@money` |
| `notCharged` | nothing was charged and that is certain, so the same sale may be tried again | `@card` |
| `pause` | wait this many ms | `@card` |
| `newOrderId` | a number for this one attempt, always with letters: the gateway hides an all-digit one that looks like a card number | `@card` |
| `httpsJson` | one call to the processor; it always resolves, so a timeout or a dead line comes back as an error the till can show | `@card` |
| `readAnswer` | read what came back from a money request. "Not charged" is said only when the line never opened or the request itself was refused; a timeout, a dropped line or a server fault may still have charged the… | `@card` `@parse` |
| `simYes` | the simulator's yes, the same shape a real one has | `@card` `@money` |
| `openBook` | read the book once. A torn last line is cut off (its request was never sent, or stays open and is looked up); damage anywhere else stops the service, because a forgotten key could charge a card twice | `@card` `@store` |
| `note` | add one line and wait until it is really on the disk | `@card` `@store` |
| `once` | move money at most once for a key | `@card` `@money` |
| `held` | what the book says of one charge | `@card` `@money` `@refund` |
| `mayRefund` | may this much go back on that charge? { cents } to give back, or { no: why not } | `@card` `@money` `@refund` `@validate` |
| `voidOnce` | cancels a charge whole, and writes it down so it cannot be refunded as well | `@card` `@money` `@refund` |
| `refundLost` | a refund whose answer was lost | `@card` `@money` |
| `badMoney` | what is wrong with a money request, in words, or null | `@card` `@validate` |
| `cors` | let a till's page call this service from its own address | `@card` |
| `send` | one JSON answer with its status code | `@card` |
| `authed` | does this caller carry the shared key, compared in constant time; with no key set on the server, nobody does | `@card` `@permission` |
| `readBody` | a request's JSON; one over a megabyte is cut off, an unreadable one is empty | `@card` `@parse` |

### run-tests.js

| Function | What it does | Keywords |
|---|---|---|
| `opt` | the word after an option, or the default | `@proof` |
| `wrong` | why this test is not a pass, or "" when it is | `@proof` |

### src/builder/01-small-helpers.js

| Function | What it does | Keywords |
|---|---|---|
| `h` | tiny element maker the whole page is built with; the html attribute is set raw, so callers must escape it, string children are safe text | `@render` `@builder` |
| `uid` | random short id for new items, stations, tables and staff; not checked for clashes | `@builder` `@identity` |
| `fileToText` | hidden file input behind a button; hands the picked CSV's text to the callback, nothing leaves the browser | `@import` `@media` |

### src/builder/05-your-data.js

| Function | What it does | Keywords |
|---|---|---|
| `flashB` | bottom-of-page message in the builder; it stays up until replaced because nothing hides it | `@render` `@builder` |
| `importItemsCSV` | quick paste of name, price, category, barcode rows added to the items; the names of items whose price could not be read are kept in importItemsCSV.unread, and flashItems says so | `@import` `@catalog` |
| `flashItems` | says how many items a paste brought in, and names the ones that still need a price | `@import` `@catalog` `@render` |
| `chooseTrade` | starts the full editor from a fresh copy of a trade template, dropping any edits made to the last one | `@template` `@builder` |
| `HI` | the shared import core, or null when packs/shared/import.js did not load, which makes the data step show a notice instead | `@import` `@builder` |
| `escD` | escapes imported text before the data step puts it in HTML; covers text only, not quotes inside attributes | `@parse` `@render` |
| `dataRecompute` | re-reads one section's pasted CSV and redraws only that section so typing keeps focus; keeps the owner's column choices unless told to reset | `@import` `@parse` |
| `dataBuildMaps` | draws the column-matching dropdowns for one data section; a change re-runs that section's preview at once | `@import` `@render` |
| `dataRenderResult` | runs the column mapping for one section, keeps the result for Apply, and shows counts, warnings and the first few rows | `@import` `@render` |
| `dataRefreshTabs` | updates the ready count beside each of the four data sections | `@import` `@render` |
| `applyImportedData` | folds the imported lists into the build: items and staff replace what was there, stock attaches by barcode or name, customers become the seed | `@import` `@switch` `@catalog` |

### src/builder/06-guided.js

| Function | What it does | Keywords |
|---|---|---|
| `startGuide` | opens the guided interview at its first question with its earlier answers cleared | `@wizard` `@startup` |
| `guideTrade` | picks the trade inside the guided interview; loads a fresh template copy, so choosing again discards edits | `@wizard` `@template` |
| `ensureStation` | adds a station of this type only if the build has none, so answering the team question twice makes no duplicates | `@station` `@wizard` |
| `dropStation` | removes every station of a type; does not clean item paths, so it is used only for staff screens items never pass through | `@station` `@wizard` |
| `guideTeam` | the just-me or team answer: a team turns on time clock, schedule, worker portal and ready texts; solo removes those three stations | `@wizard` `@employee` `@timeclock` |
| `guideFinish` | last guided step: several computers sets facts storage and the hub address, refusing a malformed one because it goes into the download | `@wizard` `@sync` `@hub` |
| `flowPreview` | the customer-to-payment strip of stations; click one to edit it, and replaced in place while a name is being typed | `@render` `@station` |
| `enabledCount` | item and station counts for a build; nothing in the page calls it now | `@builder` `@catalog` |
| `selectStation` | opens one station's editor and closes any open item editor | `@station` `@nav` |
| `selectItem` | opens one item's editor and closes any open station editor | `@catalog` `@nav` |

### src/builder/07-money-settings.js

| Function | What it does | Keywords |
|---|---|---|
| `pay` | shortcut to the build's payment settings, the object the tender, tip, split and deposit switches all change | `@settings` `@money` |
| `hasTender` | whether the shop takes this way of paying, used to light the wizard's buttons | `@settings` `@money` |
| `toggleTender` | turns a way of paying on or off for the shop; the screens never offer it for cash, which is always taken | `@settings` `@money` |
| `toggleTip` | turns tip prompts on with starter presets, or off, which discards any presets the template had | `@settings` `@money` |
| `toggleTipPool` | turns on sharing tips by hours worked in the finished file | `@settings` `@payroll` |
| `toggleRoundUp` | turns on round-up-for-charity with a placeholder cause the owner should rename later | `@settings` `@money` |
| `toggleLoyalty` | turns loyalty points on with starter earning and reward values, or removes the whole program | `@settings` `@customer` |
| `setDeposit` | sets the up-front deposit share and marks the deposit payment point; zero or blank removes the deposit | `@settings` `@money` |
| `setTimer` | picks how orders age on screen: no timer, minutes since started, or a promised-by time, each with preset limits | `@settings` `@order` |
| `setCapacity` | sets the most orders the queue should hold, keeping any minutes-per-order value; zero or blank means no limit | `@settings` `@order` |
| `toggleDiscounts` | turns register discounts on or off; turning them off also throws away the shop's coupon codes | `@settings` `@money` |
| `toggleAutoText` | asks for the ready text to go out by itself; it only does once the shop has a server with Twilio set up | `@settings` `@sms` |
| `toggleNotify` | turns on the order-ready text with a starter message; the finished file still needs a sender set up | `@settings` `@sms` |
| `toggleSplit` | turns splitting a check on or off in the finished file | `@settings` `@split` `@money` |
| `toggleScan` | turns on barcode ringing, which matches the barcode typed on each item | `@settings` `@scan` |
| `toggleQuotes` | turns quotes and estimates on or off in the finished file | `@settings` `@quote` |
| `toggleCoursing` | turns on course pacing and supplies starter course names; the names stay behind if it is turned off | `@settings` `@order` |
| `couponList` | the shop's named coupons, or an empty list when discounts are only the plain on switch | `@settings` `@money` |
| `addCoupon` | adds a sample coupon; the first named code replaces the register's quick discount buttons | `@settings` `@money` |
| `removeCoupon` | removes a coupon; removing the last one leaves discounts on with the quick buttons | `@settings` `@money` |
| `taxPct` | a tax rate once it is typed, or null when it is over 25 percent, which is a slip of the finger: said, and the box shows the rate that still stands | `@tax` `@settings` `@validate` |
| `setTax` | sets the shop's sales tax from a typed percent, keeping areas, classes and included; blank or zero drops the whole tax setup with them | `@tax` `@settings` |
| `taxClassNames` | names of the shop's tax classes, which decide whether an item's editor offers a class choice | `@tax` `@settings` |
| `taxClassesEditor` | editor for charging different rates by kind of item; a class with a blank name is dropped, and items without a class use the shop rate | `@tax` `@render` `@settings` |
| `addTaxZone` | adds a delivery area starting at the shop's own rate; does nothing until a sales tax is set | `@tax` `@delivery` |
| `removeTaxZone` | removes a delivery area and drops the empty list, so deliveries fall back to the shop's own rate | `@tax` `@delivery` |
| `taxZonesEditor` | editor for destination sales tax, one name and rate per town; shown when there is a delivery route or areas already exist | `@tax` `@delivery` `@render` |
| `toggleSaleRule` | switches when a sale and its tax count: when the order is picked up or handed over, as it comes, or when it is paid (cash basis) | `@tax` `@report` `@settings` |
| `saleRuleRow` | the choice of when a sale counts, with the warning that a state may have to allow the cash basis first | `@tax` `@report` `@render` |
| `toggleTaxIncluded` | switches between tax inside the shelf price and tax added on top; does nothing until a sales tax is set | `@tax` `@settings` |

### src/builder/08-staff-and-stations.js

| Function | What it does | Keywords |
|---|---|---|
| `pinScramble` | a PIN as the shop's file keeps it: scrambled many times over, so nobody reads it off the page | `@identity` `@permission` |
| `sha256` | SHA-256 of plain text, as hex | `@permission` |
| `addStaff` | adds a person with a starter PIN nobody else has | `@employee` `@settings` |
| `samePin` | the people who share a PIN, in words, or null: a PIN has to say who it is | `@employee` `@validate` `@identity` |
| `staffRowsEditor` | one row for each person: name, PIN, wage and role; a clash of PINs is said under the list as it is typed | `@employee` `@settings` `@render` |
| `approvalsEditor` | what needs an owner's or manager's PIN: all of it once there is one, each can be switched off, and how much the counter may give by itself | `@permission` `@settings` `@render` |
| `removeStaff` | removes a person from the build and drops the staff list entirely when it is empty | `@employee` `@settings` |
| `setWelcome` | sets the note and daily specials staff see at clock-in, one special per line; empty parts are removed from the build | `@settings` `@timeclock` |
| `addStation` | adds a work station with prices hidden and opens its editor | `@station` `@builder` |
| `removeStation` | deletes a station and takes it out of every item's path, so no item is sent to a screen that is gone | `@station` `@catalog` |
| `moveStation` | swaps a station with its neighbor to change the flow order and keeps it selected; stops at either end | `@station` `@builder` |
| `floorTables` | the build's table list, created on first use, so reading it can add an empty floor to the settings | `@floor` `@builder` |
| `addTable` | adds a two-seat table at the next open grid spot, numbered by count, and selects it | `@floor` `@builder` |
| `removeTable` | takes a table off the floor plan and closes its editor | `@floor` `@builder` |
| `floorDesigner` | drag-and-drop room layout; positions snap to a grid, a small movement counts as a click, and unplaced tables are placed first | `@floor` `@render` `@input` |
| `stationEditor` | editor for one station: name, role, whether prices show, order in the flow, and the checks that hold an order there until ticked | `@station` `@render` `@checklist` |

### src/builder/09-items-and-guide.js

| Function | What it does | Keywords |
|---|---|---|
| `addItem` | adds a blank zero-price item with no work stations and opens its editor | `@catalog` `@builder` |
| `removeItem` | deletes an item from the build and closes its editor | `@catalog` `@builder` |
| `itemEditor` | editor for one item: price, path through stations, choices, add-ons, tax class, age check, stock and barcode; unset options are left out | `@catalog` `@render` `@price` |
| `genClaudeMd` | writes the shop's own CLAUDE.md from its settings: stations, items with prices, how to run it; it lists no PINs | `@docs` `@template` `@builder` |

### src/builder/10-download.js

| Function | What it does | Keywords |
|---|---|---|
| `jsonInScript` | JSON safe to place inside a script tag, so a name holding a closing tag cannot end the tag early or inject code | `@builder` `@validate` |
| `scrambled` | the setup as it goes into a one-computer file: every PIN scrambled, so whoever opens the file cannot read the owner's | `@build` `@identity` `@permission` |
| `assemble` | puts settings, imported customers and, for several stations, the v2 engine into pos.html; strips PINs from a multi-station file | `@build` `@builder` `@sync` |
| `openShopFile` | opens a shop's own file again: its settings come back as they are, with the same id, items and people, to be changed and put into today's register | `@builder` `@import` `@identity` `@validate` |
| `blobUrl` | makes a temporary download link for the finished files; the links are never released, the page is short-lived | `@builder` `@media` |
| `buildAndShow` | builds the file and moves to the download step; a failed build stays on the editor and says why | `@builder` `@nav` |

### src/builder/11-screens-1.js

| Function | What it does | Keywords |
|---|---|---|
| `render` | redraws the whole builder for the current step: guided questions, data import, editor, or download with live preview | `@screen` `@wizard` `@builder` |
| `oninput` | as a CSV is typed or pasted, stores it and guesses the columns afresh, dropping any column choices made by hand | `@import` `@input` |

### src/pos/00-page.html

| Function | What it does | Keywords |
|---|---|---|
| `bar` | the red bar, once, with the words that fit: not started, or failed on the way | `@error` `@screen` |

### src/pos/01-crash-reporter.js

| Function | What it does | Keywords |
|---|---|---|
| `sig` | makes the fault signature (message, file, line, column) that lets a repeating crash count as one | `@error` |
| `hubUrl` | finds the hub address for crash reports on its own, because it must work before the rest of the engine has loaded | `@error` `@hub` |
| `where` | the name of this screen, once the engine has loaded | `@error` `@station` |
| `crashHeaders` | the report's headers, with this device's key when it is connected; before the engine has loaded there is no key to add | `@error` `@hub` `@permission` |
| `record` | sends each distinct fault once to the hub crash endpoint, capped per page load, and can never throw or re-enter itself | `@error` `@hub` |

### src/pos/02-demo-shops.js

| Function | What it does | Keywords |
|---|---|---|
| `enabledModules` | works out which modules a shop has purely from its station types, so nobody switches modules on by hand | `@module` `@station` |
| `stageOf` | names where an order is by its least advanced unfinished line; pub gives the customer tracker wording from the flow's lifecycle labels | `@order` `@station` |

### src/pos/03-opening.js

| Function | What it does | Keywords |
|---|---|---|
| `flowId` | picks which business this page runs: the flow in the link first, then the last one chosen here, then the first available | `@settings` `@demo` |
| `dataId` | the name everything of this shop is stored under | `@storage` `@identity` |
| `dkey` | the browser storage key for this business's whole database, one per shop so demos and shops never mix | `@storage` |
| `otherShops` | other shops' orders on this computer that this file has not been told about: { id, name, orders, customers, last }, or null when there is nothing to ask | `@storage` `@identity` `@startup` |
| `askWhose` | asks once whether the orders found here belong to this shop; everything waits for the answer | `@storage` `@identity` `@startup` `@screen` |
| `newerScreen` | what an older file shows when a newer one has saved this shop: why, what to do, and the newest orders to read | `@storage` `@startup` `@screen` |
| `checkFlow` | what in a shop's settings cannot be right, in words: { stop, words } | `@settings` `@validate` `@tax` `@catalog` |
| `flowNotice` | on every screen: what in the shop's settings needs a look | `@settings` `@validate` `@screen` `@startup` |
| `skey` | the storage key that remembers which station this device is | `@storage` `@station` |
| `wkey` | the storage key that keeps a worker signed in to the worker portal on their own device | `@storage` `@employee` |
| `dbDefaults` | gives every collection an empty default so older or partial saved data loads without missing lists | `@storage` |
| `mirrorPrefix` | the key prefix for the per-collection safety copy, kept distinct so nothing listing the main keys trips over it | `@storage` `@mirror` |
| `rebuildFromMirror` | reassembles the shop from its per-collection copies when the main save is corrupt, or returns null if there are no sound records | `@mirror` `@storage` `@backup` |
| `loadDB` | reads the whole shop from this device, healing from the mirror copies when the main save is missing or damaged | `@storage` `@mirror` |
| `savedText` | the shop as last saved, or as held in this page when there was no room to save it | `@storage` |
| `dropMirror` | removes the spare copy of each collection, and the one from before the last version: it gives way before an order does, and an out-of-date one must never be healed from | `@storage` `@mirror` |

### src/pos/04-saving.js

| Function | What it does | Keywords |
|---|---|---|
| `persistDB` | writes the whole shop plus a spare copy of each changed collection, with no time stamping and no hub push | `@storage` `@mirror` `@error` |
| `threeWay` | one list or one set of named values as two tabs left it: what the other tab did stays, and only what this one changed since `was` goes on top | `@storage` `@merge` |
| `joinTab` | another tab saved while this one was holding what it had no room for: its orders, customers and lists are taken into `db` before that is written, so neither tab wipes the other's | `@storage` `@merge` |
| `spaceUsed` | how much of this browser's room is used, 0 to 1, not counting the spare copy; measured now and then, or `now` | `@storage` |
| `keepNew` | call when a new order has been added, in place of saveDB | `@storage` `@order` `@error` |
| `downBar` | on every screen, while the shop's server does not answer: since when, that the work is kept here, and how much waits | `@hub` `@error` `@screen` |
| `saveBar` | the bar at the top of every screen: red while something is not saved, yellow from 80 percent full, otherwise not there | `@storage` `@error` `@screen` |
| `lastTouch` | the last moment anything happened to an order: made, paid, refunded, handed over, returned, or paid on account | `@order` `@report` |
| `oldOrders` | the orders that can go: closed or refunded, untouched for so many days, with money that fits and nothing owed on an account | `@order` `@archive` `@ar` `@validate` |
| `moveOut` | takes those orders off this computer, once a file holds them; remembers up to when, so a hub does not bring them back and a report of those days says where they are | `@order` `@archive` `@storage` |
| `moveDays` | how old an order must be to go: half a year, or less when this computer is running out of room and nothing is that old | `@order` `@archive` |
| `movedAway` | true for an order from the hub that this computer has moved to a file and no longer keeps | `@order` `@archive` `@sync` |
| `custKey` | who a customer is when two copies meet: the phone AND the name (capitals and spacing aside), so two people on one phone are two customers | `@customer` `@sync` `@merge` |
| `phoneDigits` | a phone as its digits (a leading US 1 dropped), so it is found however it was typed | `@customer` |
| `unnamed` | true when a customer was saved with only a number: the till puts the number where the name goes | `@customer` |
| `samePerson` | could these two names, at one phone, be one person: same first word, and the rest the same or cut short; the importer has the same rule | `@customer` `@import` |
| `atPhone` | everyone on file at a phone, and the one meant (hit) if that is certain: by name when a name is given, else only when there is just one | `@customer` |
| `customerOf` | the saved customer an order, stop or draft belongs to, or undefined | `@customer` |
| `keepCustomer` | saves the customer an order is for, adding or renaming them, and returns what the order keeps of them; the caller saves | `@customer` `@order` |
| `drawSoon` | draws the screen for news from outside, now or, while somebody is typing or pressing, once the finger is up | `@render` `@sync` |
| `typingNow` | true while someone is in a box on the screen, or has a finger on a button: a redraw would wipe what they typed or lose the tap, so a hub answer waits for the next one | `@render` `@sync` |
| `hubCode` | the shop code a plain hub asks for (hub.js), kept for that one address: typed once, or in the link the hub prints (#code=), which leaves the address bar at once | `@hub` `@permission` `@startup` |
| `hubHeaders` | headers for a call to a hub: this device's key goes along only to the very hub it was connected to, never to another address | `@hub` `@permission` `@sync` |

### src/pos/06-joining-copies.js

| Function | What it does | Keywords |
|---|---|---|
| `hlcNow` | gives an edit stamp that never goes backward, so a station with a wrong wall clock still supersedes the copy it edited | `@clock` `@sync` |
| `stampScale` | puts old millisecond stamps and newer hybrid stamps on one scale so they can be compared; must match hub.js | `@clock` `@sync` |
| `stampNewer` | decides which of two edits wins in a merge, with a tie going to the first; must match hub.js | `@clock` `@sync` `@merge` |
| `linesOf` | the lines of a list that are lines at all | `@money` `@merge` |
| `lineKeys` | which line each one is: one charge at the card processor by its reference, any other by its id, and one from before lines had ids by what it says | `@money` `@merge` `@identity` |
| `joinLines` | one list with the lines of both, oldest first; the very same list when the other has nothing to add | `@money` `@merge` |
| `movesOf` | what a customer's lines come to for one of "balance", "gift" (cents) or "points"; payments on the account are kept in a list of their own | `@customer` `@money` `@ar` `@credit` |
| `counted` | whether a line comes on top of the number we were told: it was made on that very number, whatever the clock said, or after it | `@customer` `@import` `@money` `@clock` |
| `startOf` | the last time a number was simply told to us (a customer file brought in), or null: it stands for everything before it, so a list brought in on two computers is not added up twice | `@customer` `@import` `@money` |
| `heldOf` | the number kept on the customer, in the unit its lines use | `@customer` `@money` |
| `joinCustomer` | the newer copy of a customer with the money lines of both, and the balance, gift card money and points they come to | `@customer` `@merge` `@money` `@ar` `@credit` |
| `paidFirst` | true when a copy that knows an order was paid meets one that does not: it was paid for as it stood there, so a price or a discount changed meanwhile somewhere else does not count | `@order` `@merge` `@money` |
| `turnOf` | how often a payment on this order was undone and the order opened again: the copy that knows of it is further on than one that still says paid | `@order` `@merge` `@money` |
| `rankOf` | how far along an order is, for one that was not opened again in between | `@order` `@merge` |
| `joinAsks` | the times a card was asked for on an order, from both copies | `@card` `@merge` |
| `joinRecord` | the winning copy of an order with the payments and refunds of both, the lines returned on either, how far along it is, the refund of all of it, and the sale if only one wrote it down | `@order` `@merge` `@money` `@refund` |
| `keepApart` | a computer that worked alone numbered its orders R1, R2, and so did the next one | `@order` `@merge` `@identity` |
| `syncMergeArr` | folds hub records into the local list: newer stamp wins, absence never deletes, and an order status cannot move backward if advanceOnly | `@merge` `@sync` |

### src/pos/07-numbers-and-first-run.js

| Function | What it does | Keywords |
|---|---|---|
| `fpHash` | a small fast hash; this block is byte-for-byte the same in the register and the hub | `@mirror` `@sync` |
| `fingerprint` | one short value for a whole collection, the same whatever order it is in | `@mirror` `@sync` |
| `nextNumber` | the number for a new order (the caller has just loaded DB and saves it) | `@order` `@identity` |
| `orderId` | a new order's own id: its ticket number and a random part | `@order` `@identity` `@sync` |
| `newLineId` | an id nobody else will make, for an order or a line of money | `@identity` `@money` `@sync` |
| `saveDB` | the normal save: stamps every changed order and customer with a new edit time, writes to the device, then pushes to the hub if one is set | `@storage` `@sync` `@clock` |
| `bringUp` | makes one saved thing read exactly like another, keeping the object itself and its parts (matched by id, or by place) | `@storage` `@order` |
| `freshDB` | reads the shop again, as saved: the same orders and customers the screen is holding, brought up to date | `@storage` `@order` `@customer` |
| `seedFirstRun` | loads the customer list baked in by the builder, once per flow and only into an empty shop, so real data is never overwritten | `@startup` `@customer` `@import` |
| `applySettings` | lays the owner's saved settings (name, colour, logo, tax, tips, labor target) over the flow so the rest of the engine just reads FLOW | `@settings` `@admin` |
| `saveSettings` | saves an owner's settings change, applies it at once and logs which settings were touched | `@settings` `@admin` `@log` |
| `keepRates` | before a setting changes: orders from before they kept their own tax rate and sale get today's written down, so the change cannot reach back to them; the caller saves | `@settings` `@tax` `@report` |

### src/pos/08-settings-and-stores.js

| Function | What it does | Keywords |
|---|---|---|
| `sharedOver` | the shared settings laid over this computer's own; the earlier rules for when a sale counts that only this computer knows are kept in front | `@settings` `@sync` |
| `sharedSettings` | takes in what the hub says the settings are: saved, applied and logged here only when something is different; never redrawn while someone is typing | `@settings` `@sync` `@audit` |
| `shareSettings` | shares the settings that were changed: the PIN is checked by the hub first, so nothing is written that it would refuse | `@settings` `@sync` `@permission` |
| `settingsWaiting` | a settings change made here that the hub has not taken yet (the connection dropped, or the page was closed, before it went) | `@settings` `@sync` |
| `settingsToShare` | a form's settings by the names the shop shares them under, and only those that changed or that nobody has shared yet | `@settings` `@sync` |
| `smallLogo` | a picture small enough to send to every computer: one that is too big is drawn smaller, first as it is, then as a photo | `@settings` |
| `setFlow` | switches this device to another business, dropping any half-built order and loading that business's own data | `@demo` `@settings` |
| `boundStation` | tells which station this device is set up as, or null when it still needs to choose one | `@station` |
| `bindStation` | makes this device a given station and remembers it across reloads | `@station` |
| `unbind` | forgets this device's station and returns to the picker; behind the change station link | `@station` |
| `storesOn` | the switch for multi-store features: false unless the flow lists stores, so a single shop sees none of it | `@store` |
| `storeList` | the shop's stores, or an empty list when multi-store is off, so callers need no check | `@store` |
| `storeById` | finds a store by id, or null when the id is unknown or multi-store is off | `@store` |
| `storeName` | the store's display name, or blank for an unknown store | `@store` |
| `isPlantStore` | true only for the store flagged as the plant, where drop-store orders are produced | `@store` |
| `plantStore` | the store that does the production work: the one flagged plant, else the first listed, else null | `@store` |
| `defaultStoreId` | the last-resort store for an order when neither the customer nor the device has one | `@store` |
| `stkey` | the storage key that remembers which store this device sits in | `@store` `@storage` |
| `homeStore` | the store this device is set to, or null if unset or no longer in the store list | `@store` `@station` |
| `setStore` | assigns this device to a store and remembers it; an empty id clears it | `@store` `@station` |
| `storeForOrder` | decides which store owns an order: the customer's store, else this device's store, else the plant | `@store` `@order` |
| `storeChip` | draws the store badge on an order card, and nothing for a single-store shop | `@store` `@render` |
| `tableChip` | draws the table badge on an order, and nothing when it has no table | `@floor` `@render` |
| `assembledAt` | the assembled at plant note for a drop-store order, used on cards and tickets; blank if the order belongs to the plant | `@store` `@garment` |

### src/pos/09-money.js

| Function | What it does | Keywords |
|---|---|---|
| `lineSubtotal` | adds up price times quantity before discount and tax, and still counts returned lines | `@money` |
| `recordDiscount` | the discount in force, never more than the order's subtotal | `@money` `@price` |
| `stampTax` | writes today's rates on an order and on any line that has none yet; a rate already there stays | `@money` `@tax` `@order` |
| `taxIncluded` | says whether prices already contain the tax, which flips how net and total are worked out: as the order was made, else as the shop is set now | `@money` `@tax` |
| `orderTaxRate` | the order's tax rate: the one saved on it, else its delivery zone's rate when zones are set up, else the shop's own rate | `@money` `@tax` |
| `lineTaxRate` | the tax rate for one line: the one saved on it, else zero if non-taxable or a gift card, then the item's tax class, then the order's rate | `@money` `@tax` `@catalog` |
| `recordTax` | the order's tax, worked line by line with any discount spread evenly, and pulled out of the price when tax is included | `@money` `@tax` |
| `recordTotal` | what the customer owes in all: discounted lines, added tax, tip and charity round-up; line returns do not lower it | `@money` |
| `lineAge` | the minimum age to buy a line's item, read from the live catalog, or zero when unrestricted | `@catalog` `@validate` |
| `orderAgeReq` | the strictest age limit among lines not returned, which drives the ID check at checkout | `@order` `@validate` |
| `recordPaid` | net money taken on an order: all payments less refunds, since refunds are stored as negative tenders | `@money` |
| `recordBalance` | what is still owed on an order for what the customer kept, less net payments; a refunded order owes nothing | `@money` |
| `firstPerformer` | the first staff member credited on an order's lines, or null; checkout uses it when a tip is added | `@employee` `@order` |
| `cents` | dollars as whole cents, the only form refunds are added up in | `@money` |
| `lineMoney` | one line's share of the sale after its part of any discount: {net, tax}, the tax being that line's own | `@refund` `@money` `@tax` |
| `returnedMoney` | net and tax over the lines already returned, so a report can take off exactly what a return gave back | `@refund` `@report` |
| `returnedValue` | what the returned lines are worth to the customer, tax in: an order with a return owes that much less | `@refund` `@money` |
| `tendersLeft` | the payments an order still holds, in cents, one entry per card (by its reference) or kind of payment; cards first | `@refund` `@money` |
| `refundCard` | ask the processor for one card refund; true only when it says the money went back | `@refund` `@card` |
| `sendBackCard` | on every screen of this computer until somebody has done it: money the register gave back on a card that no machine knows of yet | `@card` `@refund` `@screen` |

### src/pos/10-refunds.js

| Function | What it does | Keywords |
|---|---|---|
| `backGroups` | the payments money goes back to: the last one when it covers the amount, else each its share | `@money` `@refund` |
| `backWords` | how it goes back, in the clerk's words | `@money` `@refund` |
| `giveBack` | send cents back across the payments they came from, in proportion, never more than each still holds | `@refund` `@money` `@card` |
| `lineBack` | what one item on an order is worth coming back, in cents, whatever else came back | `@refund` `@money` |
| `unsettle` | undo what the sale did to its customer: money charged to a house account or taken from a gift card goes back there (addTender), points earned are taken off and points spent returned, a refunded gift card… | `@refund` `@customer` `@ar` `@credit` |
| `refundBlocked` | why these lines cannot come back, in words, or null: a gift card that has been spent from is money already used | `@refund` `@validate` |
| `refundRecord` | give back everything the order still holds and mark it REFUNDED; false (and still PAID, to try again) when a card refund is declined, a gift card on it is used, or there is nothing left | `@refund` `@money` `@ar` |
| `returnLines` | give back the chosen lines' price and tax and mark them returned, then save | `@refund` `@money` `@ar` |

### src/pos/11-customer-lines.js

| Function | What it does | Keywords |
|---|---|---|
| `payAdapter` | picks the card processor named in the flow, falling back to one that only records the sale and charges nothing | `@card` `@port` |
| `cardTenders` | the card payments on an order, leaving out refunds; their count is part of the double-charge key | `@card` `@money` |
| `holderOf` | whose account, gift card or points paid on this order: the customer who holds that payment's line, whoever the order belongs to now | `@customer` `@ar` `@credit` `@refund` |
| `earnRate` | points for a dollar as they were when this sale was made: the owner may change them, and a finished sale does not change with them | `@customer` `@money` |
| `holdersByOrder` | which customers hold lines of which order, by its number: { "12": [customer, …] } | `@customer` `@merge` |
| `squareUp` | makes everybody's account, gift card and points fit this order | `@customer` `@money` `@ar` `@credit` `@merge` |
| `addTender` | writes one payment (or refund) on an order, with what it was for: the only place that adds one | `@money` `@order` |
| `custLine` | writes one line on a customer's account ("balance"), gift card money ("gift", both in cents) or "points", and brings the number up to it | `@customer` `@money` `@ar` `@credit` |
| `custStart` | a number told to us, not earned here: it replaces what the lines before it came to, on every computer | `@customer` `@import` `@money` |
| `saleKey` | the name an order's own lines on a customer start with: its moment and its id, so the same sale settled on two registers gives its points once | `@order` `@identity` |
| `saleParts` | what an order is made of, in whole cents: sales, tax, tip, charity round-up and gift cards sold | `@money` `@tax` `@report` |
| `moneyIn` | every time money came in or went back on an order, oldest first, each with its part and f | `@money` `@report` `@ar` |
| `settleOrder` | call after a payment: an order with nothing left to pay is paid, and one already delivered is finished | `@money` `@order` |
| `handedOver` | the customer has the goods: closed, delivered, or paid for with nothing to make, which is handed across the counter there and then | `@money` `@report` `@pickup` `@delivery` |
| `noteSale` | writes down a sale when it is handed over, and what a return or refund takes off it afterwards; safe to call at any time | `@money` `@report` `@tax` |
| `soldNow` | the sale as it was written down, or null; when two counters each took back something else from one order, only one of the two is written down, and the other is added here at its own time | `@money` `@report` `@merge` `@refund` |
| `keepSale` | call before changing an order: one handed over before orders kept this gets its past written down first, so the change lands on its own day | `@money` `@report` |
| `soldBefore` | the sale of an order that never wrote one down, worked out from its payments: sold when the last one was made, less what went back later | `@money` `@report` |
| `saleRule` | which rule was in force at a moment: "cash", or "completed" for picked up or handed over | `@money` `@report` `@settings` |
| `saleRulesWith` | the owner's choice from today on, kept beside the earlier ones; returns the list to save | `@money` `@report` `@settings` |
| `saleEvents` | when an order's sales and tax count, in cents: [{ts, net, tax, f}] | `@money` `@report` `@tax` |
| `moneyOff` | what is wrong with an order's money, or null: { cents, title, words } | `@money` `@refund` `@validate` `@audit` |
| `askBack` | what a button about money going back does: a manager's PIN where the shop asks for one, else a yes, and never on a second tap | `@money` `@refund` `@permission` |

### src/pos/12-putting-right.js

| Function | What it does | Keywords |
|---|---|---|
| `overButtons` | the two ways to settle what came in beyond an order: hand it back, or keep it for the customer as gift card money when there is a customer | `@money` `@refund` `@credit` `@screen` |
| `moneyOffCard` | the orders whose money does not fit, drawn at the counter and in the Office: what came in and went back, and a way to settle it | `@money` `@refund` `@screen` `@audit` |
| `settleOver` | gives back what came in beyond an order, from the last payment when that covers it, or keeps it on the customer's gift balance; the sale itself stays as it is | `@money` `@refund` `@card` `@credit` |
| `whoseChip` | whose order it is, for a screen the staff sees: the name and the last four digits of the phone | `@order` `@identity` `@render` |
| `flagsOf` | the warnings on a piece, as words | `@assemble` `@order` |
| `unseenFlags` | the warnings on these pieces nobody at this station has said they saw: one added later is asked for again | `@assemble` `@order` |
| `flagChips` | a piece's warnings, in red | `@assemble` `@render` |
| `seenButton` | the button that says these warnings were seen here; who and when stays on the order | `@assemble` `@order` `@audit` |
| `statusWord` | an order's status as people read it: one that was voided says so | `@order` `@screen` |
| `undoable` | the payments on an order that can still be undone: not given back, and once the order is paid only today's, because an older one is a refund | `@money` `@order` `@refund` |
| `undoPayment` | takes one payment back off an order and opens the order again if it no longer covers it: what it did to an account, a gift card or points, and what the sale gave, is put back | `@money` `@order` `@refund` `@card` |
| `voidOrder` | voids an order that has not been handed over: its money goes back first, then it leaves every screen and stays on file as VOID | `@order` `@refund` `@money` |
| `moveOrder` | gives an order to the right customer, as long as no payment on it belongs to the old one | `@order` `@customer` |
| `canMove` | an order may change hands while nothing on it belongs to its customer: not paid, and no account charge, gift card or points on it | `@order` `@customer` `@validate` |
| `fixAsk` | asks for a yes where the shop wants one, else a plain question, then does it | `@order` `@screen` `@permission` |
| `fixClose` | puts the box away | `@order` `@screen` |
| `fixBox` | the box behind "Fix this order": what the order is, and the ways to put it right that apply to it now | `@order` `@screen` `@refund` `@customer` |
| `fixButton` | the button on an order's card | `@order` `@screen` |

### src/pos/13-card-charges.js

| Function | What it does | Keywords |
|---|---|---|
| `waitingHere` | a finished order still in the shop, waiting for its customer; one delivered but not paid for is not | `@order` `@delivery` |
| `machineYes` | for a card taken outside an order's own screen: asks what the shop's card machine said | `@card` `@validate` |
| `chargeCardOnce` | charges a card at most once per key by checking the order's own tender list first, and adds the tender only if approved | `@card` `@money` |
| `cardCame` | writes a card payment down as it was approved: all of it, or the part the bank allowed | `@card` `@money` |
| `cardOpen` | the card question still open on an order, or null: a payment under the same key answers it, whatever an older copy says | `@card` `@order` |
| `cardNote` | writes on one card question of an order: what is known now, or that it is answered | `@card` `@order` |
| `cardStart` | starts a card payment on an order | `@card` `@money` `@order` |
| `cardSend` | asks the processor, and again under the same key when nobody knows: it charges once for a key | `@card` `@port` |
| `cardAnswer` | what the card answered, put on the order: money that came in is always written down, also when somebody has moved on | `@card` `@money` `@order` |
| `cardBox` | an order waiting for its card: what to do about it, and nothing else to pay with | `@card` `@money` `@screen` |
| `cardLabel` | the card line shown on checkout and receipts: brand and last four when a real processor gave them, else just Card | `@card` `@receipt` |

### src/pos/14-texts.js

| Function | What it does | Keywords |
|---|---|---|
| `textingOn` | true only when a real text sender is connected; decides what every text button promises | `@sms` `@port` |
| `customSender` | true when this copy was given its own text sender by name; the built-in one only writes the message | `@sms` `@port` |
| `hubTexts` | true when this device is connected to a hub that has texting switched on | `@sms` `@hub` |
| `textsAsk` | asks this device's hub one texting question; throws when the hub cannot be reached or refuses | `@sms` `@hub` |
| `autoText` | marks an order that has just become ready for an automatic text, when the shop asked for those; orders that were ready before are never marked | `@sms` `@order` |
| `textAnswer` | a customer's answer about texts, as it is kept: when, how, on which device, and the words they were told | `@sms` `@customer` `@permission` |
| `textAgreed` | the yes an order's customer gave to texts at this very number, or null | `@sms` `@customer` `@permission` |
| `notTold` | ready orders whose customer was never told, and why: a clean delivery log says nothing about a text that was never tried | `@sms` `@order` `@report` |
| `textReady` | texts one customer that their order is ready, or their orders in one text, through the hub; each order carries what became of it, so every device shows the same | `@sms` `@order` |
| `textSend` | asks the hub for the text written on an order, exactly as written; asking again never sends it twice | `@sms` `@hub` `@order` |
| `textResult` | writes what the hub said about an order's text onto the order; saves and redraws only when it changed | `@sms` `@order` |
| `textWords` | what the counter reads about an order's text; "texted" only once Twilio took it | `@sms` `@render` |
| `textsTick` | every few seconds: is texting on, what became of open texts, send automatic ones that are due, settle lost ones, take back a waiting one whose order is gone | `@sms` `@hub` `@sync` |
| `canAlert` | true when a safety alert can really reach a manager: a sender is connected and a manager phone is set | `@sms` `@employee` |
| `notifyAdapter` | picks the text sender named in the flow, falling back to one that records the message but sends nothing | `@sms` `@port` |
| `composeNotify` | fills the shop's ready-message template with name, order number, shop, status and balance due | `@sms` `@order` |

### src/pos/15-order-steps.js

| Function | What it does | Keywords |
|---|---|---|
| `lineComplete` | true once a line has passed every station on its path | `@order` `@station` |
| `allComplete` | true when every line is finished; what allows an order to become READY | `@order` `@station` |
| `coursingOn` | tells whether this shop holds later courses back; off means everything goes to the kitchen at once | `@settings` `@order` |
| `courseOf` | which course a line belongs to, with first course assumed when none was chosen | `@order` |
| `courseReleased` | says whether the kitchen may see a line yet: always when coursing is off, else only if its course has been fired | `@order` `@station` |
| `courseLabel` | the course's name from the shop's own list, or a plain numbered label | `@order` `@settings` |
| `maxCourse` | the highest course number on an order, at least one | `@order` |
| `heldCourses` | true while an in-progress order still has unfired courses; shows the fire button | `@order` |
| `fireNextCourse` | releases the next course to the kitchen, saves and redraws | `@order` `@station` |
| `linesAtStation` | the lines waiting at a station now: unfinished, course fired, and this station next on their path | `@station` `@order` |
| `afterChange` | call after moving lines along: flips a finished order to READY, and always saves | `@order` `@station` |
| `fmtDur` | turns seconds into short h/m or m:ss text for timer badges, never negative | `@render` `@clock` |
| `closedOn` | is the shop closed on the day of this moment | `@clock` `@settings` |
| `promiseFor` | when an order made at this moment is promised for, or 0 in a shop that promises nothing | `@clock` `@order` `@settings` |
| `dueOf` | what this order's customer was told, or 0 | `@clock` `@order` |
| `clockChip` | draws an order's green, amber or red timer, counting up its age or down to the promised time as the flow says | `@render` `@clock` `@order` |
| `soldOf` | counts units of an item sold across all saved orders plus the draft being rung; no daily reset, and returns are not put back | `@inventory` |
| `remainingOf` | how many are left of an item with a set count, or unlimited when it has none | `@inventory` |
| `is86` | true when a counted item has run out, which disables its tile at the counter | `@inventory` `@catalog` |
| `tracksStock` | an item is stock-tracked only if the catalog gives it a starting stock | `@inventory` |
| `stockOnHand` | works out on-hand from starting stock plus adjustments less units sold; never stored as its own number | `@inventory` |
| `adjustStock` | the only way stock changes by hand: turns a reason and quantity into a signed change, with a recount setting the level, and logs it | `@inventory` `@log` |
| `isLowStock` | true when tracked stock is at or below its reorder point, or at zero when none is set | `@inventory` |
| `isOutOfStock` | true when tracked stock is at zero or below; items without stock tracking are never out | `@inventory` |
| `needsConfig` | says if tapping an item must open the options panel first: it has modifiers, add-ons, flags or needs a performer | `@catalog` `@intake` |
| `money` | formats a number as dollars and cents; needs a real number and will throw on a missing one | `@money` `@render` |
| `hmOf` | a moment as local 24-hour HH:MM | `@clock` |
| `nowHM` | the time now as local 24-hour HH:MM, for stamping | `@clock` `@timeclock` |
| `timeOf` | the time to show for an order, log line or approval: worked out from its saved moment when it has one, because older ones were saved with the UTC hour | `@clock` `@render` |
| `dayOf` | the local calendar day of a timestamp, used to group sales by business day; a missing time counts as today | `@clock` |
| `todayStr` | today's date in the device's own time zone, the day key used across the engine | `@clock` |
| `shiftDay` | moves a day key forward or back by whole days, anchored at noon so daylight saving cannot skip one | `@clock` |
| `flash` | shows the bottom message bar, announced to screen readers; it goes away after 8 seconds, so it never sits on top of a button | `@render` `@error` |

### src/pos/16-log-and-attention.js

| Function | What it does | Keywords |
|---|---|---|
| `actingStaff` | names who to credit for an action, only when exactly one person is clocked in; otherwise blank or a multiple-on-shift note | `@employee` `@audit` |
| `logActivity` | appends one event with station, staff, order and amount to the owner's activity trail, keeps the latest 3000 and saves the database | `@audit` `@log` |
| `logLines` | an order of log lines both sides agree on: the hub's copy and this device's, each once | `@audit` `@hub` |
| `logId` | a log line's name; lines from before they had one get it from what they say | `@audit` |
| `officeSync` | sends the log lines the hub does not have, and in the Office asks for the shown day and for what needs attention; the screen is drawn again only when something is new | `@audit` `@sync` `@hub` |
| `attentionList` | everything a person should look at, worst first: { key, words, done }. s is what the hub said, or null on a computer alone | `@watchdog` `@backup` `@clock` |
| `isLate` | true for an order still being worked on past the time the shop promised, or past the shop's red mark for how long one may take | `@clock` `@order` |
| `attentionCard` | the "Needs attention" card at the top of the Office; not there when there is nothing | `@watchdog` `@screen` `@permission` |
| `attentionDone` | takes one line off the list, with an owner's or manager's PIN where the shop has one | `@watchdog` `@permission` `@hub` |
| `activityCSV` | exports the activity trail as a spreadsheet file, for one day or all of it | `@audit` `@archive` |

### src/pos/17-backup-and-files.js

| Function | What it does | Keywords |
|---|---|---|
| `downloadFile` | hands the user a file made in the browser, with no server involved | `@archive` |
| `csvCell` | quotes a value for CSV only when it contains a comma, quote or line break | `@archive` |
| `csvRows` | joins rows into CSV text with safe quoting; every export goes through it | `@archive` |
| `csvParse` | a CSV file as rows of cells, with quoted commas, quotes and line breaks inside a cell; empty rows are left out. packs/shared/import.js has the builder's | `@archive` `@import` `@parse` |
| `readAmount` | an amount as people and spreadsheets write it ("$1,234.50", "3,50", "(5.00)"), or null when it is not one; packs/shared/import.js reads money the same way | `@import` `@parse` `@money` |
| `backupJSON` | the whole shop's data as one readable file, wrapped with flow and date; restoreBackup reads it back | `@backup` `@archive` |
| `customersCSV` | exports customers with points, gift and account balance in the column order importCustomersCSV expects | `@customer` `@archive` |
| `salesCSV` | one day's sales for the bookkeeper, the same figures as the report: a row for each order that was sold or paid toward that day, with only what counted that day, and what was paid on it | `@archive` `@money` `@report` `@tax` |
| `catalogCSV` | exports the item list with barcode, taxable flag, on-hand and reorder point | `@catalog` `@archive` `@inventory` |
| `importCustomersCSV` | adds or updates customers from a CSV file and returns the count: by phone and name; a fuller name renames the person, a different name at a known number is someone new, so nobody's balance is overwritten;… | `@customer` `@import` |
| `slug` | the shop's name made safe for use in download file names | `@archive` |
| `backupSays` | whose backup a file is, how old, and how much is in it, beside what is here now | `@backup` `@validate` `@identity` |
| `restoreBackup` | replaces all data on this device from a backup file, refusing a newer kind of data, another shop's, and anything without a records list; no edit stamps, no hub push | `@backup` `@storage` `@validate` |
| `setupInstall` | gives the page the shop's own app name, colour and letter icon for Add to Home Screen; runs once per load | `@install` `@startup` |

### src/pos/18-drawing-the-page.js

| Function | What it does | Keywords |
|---|---|---|
| `hexToRgb` | reads a short or long hex colour into red, green and blue, or null if it is not one | `@render` `@parse` |
| `readableInk` | chooses dark or white text so buttons stay readable on the shop's brand colour | `@render` |
| `applyBranding` | paints the shop's colour, name and logo (or first-letter badge) onto the page header and accents | `@render` `@settings` |
| `connectNotice` | on every screen of a several-computers shop: says when this device is not sharing orders, and why, with a way to connect | `@render` `@hub` `@error` |
| `render` | reloads the data and redraws the page for this device's station type, or the station picker if none; called after nearly every change | `@render` `@station` `@nav` |
| `tipPoolOn` | tells whether this shop shares tips by hours worked; off unless the flow asks for it | `@payroll` `@settings` |
| `dayMs` | paid time of one punch that fell on one local day, in ms: a shift past midnight is split, breaks come off the day they fell on, a missed clock-out counts nothing | `@timeclock` `@payroll` |
| `dayWork` | who worked on a day: [{id, name, hours, cost}], one row per worker (not per name); tips, labor hours and labor cost all come from here | `@timeclock` `@payroll` |
| `splitTips` | splits pooled tips by hours worked, {worker id: dollars}, in whole cents that add up to the pool exactly | `@payroll` `@money` |
| `tipsForDay` | the tips that came in on a day, for sharing out; one given back on a later day never takes money from the staff of that day | `@money` `@payroll` `@report` |
| `tipShareFor` | one worker's cut of a day's pooled tips, by the hours they worked that day; shown in the worker portal | `@payroll` `@money` |
| `winbackDays` | days without a visit before a customer counts as lapsed, thirty unless the shop sets its own | `@customer` `@settings` |
| `lastVisits` | each customer's newest order time, {customer key: time}, from one pass over the orders | `@customer` |
| `lapsedCustomers` | lists customers with a phone who have ordered before but not within the win-back window, longest absent first | `@customer` `@report` |

### src/pos/19-managers-yes.js

| Function | What it does | Keywords |
|---|---|---|
| `approvers` | the owners and managers who can say yes: those with a PIN, from the hub's staff when this device is on one | `@permission` `@employee` |
| `isBoss` | an owner or manager | `@permission` `@employee` |
| `needsApproval` | says whether an action needs a manager PIN: yes, unless the owner switched it off; false when no manager or owner exists, so a small shop is never locked out | `@permission` |
| `withApproval` | runs an action only after a manager or owner said yes when the shop asks for one, and keeps who and why | `@permission` `@identity` `@audit` `@screen` |
| `hubYes` | asks the hub for its own pass for the PIN just typed, and puts it beside everything that was changed with that yes | `@permission` `@hub` `@sync` |
| `keyedHub` | true when this device's orders go to a hub that checks PINs itself | `@hub` `@permission` |
| `changedSince` | the orders and customers whose stamp is newer than a moment ago: what one yes changed | `@permission` `@sync` |
| `eachOrder` | draws a list of orders one by one: an order that cannot be drawn says so in its place, and the ones after it are still there | `@order` `@screen` `@error` |
| `nobodyAsks` | in the Office: a team is set up, but none of its owners or managers has a PIN, so nothing asks for a yes | `@permission` `@screen` `@employee` |
| `hubWaits` | on every screen: what the hub did not keep, and why | `@permission` `@hub` `@screen` `@error` |
| `yesClose` | puts the box away; nothing was done | `@permission` `@screen` |
| `tooMuchOff` | true when a discount is more than the counter may give by itself | `@permission` `@price` |
| `freeRide` | an order that comes to nothing though its items have a price, and no manager said yes to that yet: a coupon, an old quote, a price typed as zero | `@permission` `@price` |
| `bigOk` | whether a typed amount can be right: over the most the shop allows it is refused, over ten thousand it is asked | `@price` `@validate` |
| `acctStop` | why a customer may not simply put this on their account: nobody approved them, it goes over their limit, or an old charge is still open | `@customer` `@permission` `@credit` |

### src/pos/20-day-money.js

| Function | What it does | Keywords |
|---|---|---|
| `expenseCats` | the shop's own expense categories, or the built-in list when it has none | `@settings` `@report` |
| `dayExpenses` | the day's expenses, leaving out voided ones, which stay on file | `@money` `@report` |
| `dayExpenseTotal` | the day's overhead total, subtracted in the office report to reach net profit | `@money` `@report` |
| `addExpense` | append-only overhead entry for today; refuses a non-positive amount and answers false; also writes the activity log | `@office` `@money` `@audit` |
| `voidExpense` | marks an expense void and logs it, never deletes the row; a second void does nothing | `@office` `@money` `@audit` |
| `dayMoney` | every payment and refund of one day, on orders of any day and on house accounts, one store's or all: { by kind, back, accounts } | `@money` `@report` `@ar` |
| `daySales` | one day's sales, one store's or all, by the owner's rule for when a sale counts (saleEvents) | `@money` `@report` `@tax` `@ar` |
| `dayEnds` | the first moment of a day and of the next one, in the shop's own time | `@clock` `@report` |
| `accountPaid` | what house-account payments put toward each order, { order id: [payments] }, for one customer or all; a payment taken back is left out | `@ar` `@money` |
| `shareOut` | shares a payment out over what the customer owes, oldest first: { of: [{order id, cents, part, f}], old: cents on a balance no order explains, such as one brought over from another system } | `@ar` `@money` `@tax` |
| `accountPayKinds` | the ways a customer can pay their account: what the shop takes, and a check | `@ar` `@settings` |
| `payAccount` | takes a payment on a house account: lowers the balance and keeps the payment | `@ar` `@money` `@card` `@audit` |
| `voidAccountPay` | takes back a payment entered by mistake: the balance returns, the payment stays on file marked void | `@ar` `@money` `@card` `@audit` |
| `drawerCounts` | the drawer counts saved for one day and store, oldest first | `@report` `@money` |
| `saveDrawerCount` | keeps a drawer count beside what should have been there at that moment; a recount is added, never written over the first | `@report` `@money` `@audit` |
| `saveDrawerLine` | one more line for a day's drawer: what it started with, or what the card machine says the cards came to | `@report` `@money` `@audit` |
| `drawerLine` | the last line of this kind for a day and store, or null | `@report` `@money` |
| `overShort` | how far off a count is, in words, from cents | `@report` `@money` `@render` |
| `dayLaborCost` | hours worked that day × wage; the wage saved on the punch beats the one in setup | `@payroll` `@timeclock` `@money` |

### src/pos/21-office-1.js

| Function | What it does | Keywords |
|---|---|---|
| `renderReport` | the office: day sales, margin, expenses, net profit, drawer count, labor, stock, house accounts, refunds, audit log and backup | `@report` `@screen` `@money` |

### src/pos/26-hours.js

| Function | What it does | Keywords |
|---|---|---|
| `laborRules` | meal and rest break rules: worker-protective defaults that the flow's labor config overrides, so an unconfigured shop still reminds | `@timeclock` `@settings` |
| `openPunch` | a person's punch with no clock-out, or undefined; this is what "on the clock" means everywhere, who the activity log credits included | `@timeclock` |
| `missedOut` | true for a punch still open after 16 hours: a missed clock-out, not a shift (the hub's time clock marks the same length) | `@timeclock` `@payroll` |
| `toCheck` | true for a finished shift too long to be paid as it stands | `@timeclock` `@payroll` |
| `hoursOpen` | all that somebody has to look at: forgotten clock-outs, very long shifts, and changes the worker says are wrong | `@timeclock` `@payroll` |
| `saidTime` | the first moment after the shift began at which the clock showed this time of day, or null when that is not in the past | `@timeclock` `@clock` |
| `leave` | clocking out: after a very long shift it asks when they really left first | `@timeclock` `@payroll` |
| `hubPunches` | the hub's punches as this computer knows them | `@timeclock` `@hub` `@payroll` |
| `shiftIdOf` | the shift a punch is on the hub, or null for one kept on this computer | `@timeclock` `@hub` |
| `dtLocal` | a moment as the browser's day-and-time box writes it | `@timeclock` `@clock` |
| `spanSay` | a shift's two ends in words | `@timeclock` `@clock` |
| `putHours` | changes one shift kept on this computer, and keeps what it was before with who changed it and why | `@timeclock` `@payroll` `@storage` |
| `hoursRead` | the time in one of the two boxes; one nobody changed is the time it was filled with, to the second (an hour that comes twice in autumn is not guessed) | `@timeclock` `@clock` |
| `serverTook` | did the server take this fact? It waits for the answer; "no" also when the server cannot be reached | `@hub` `@fact` `@permission` |
| `hoursBox` | the box to put a shift right: two times, then the yes of somebody who does payroll, never the person themselves | `@timeclock` `@payroll` `@permission` `@screen` |
| `signCard` | to the worker: what was changed on their hours, by whom and why; they sign it or say it is wrong | `@timeclock` `@payroll` `@employee` `@screen` |
| `signHours` | writes down the worker's answer, on the hub or on this computer | `@timeclock` `@payroll` `@employee` `@log` |
| `hoursCard` | in the Office: shifts somebody has to look at, each with the button to put it right | `@timeclock` `@payroll` `@report` `@screen` |
| `isOff` | was this person switched off on this computer | `@employee` `@settings` |

### src/pos/27-team-and-safety.js

| Function | What it does | Keywords |
|---|---|---|
| `teamCard` | the team with its buttons | `@employee` `@permission` `@screen` |
| `onBreak` | true while the punch has a break with no end; safe to call with no punch | `@timeclock` |
| `curBreak` | the punch's unfinished break record, used to show when it began | `@timeclock` |
| `breakMs` | total unpaid break time on a punch in ms, a break still running counted up to now | `@timeclock` `@payroll` |
| `workedMs` | paid time in ms: clocked span minus breaks, an open punch counted to now, never negative; labor cost, tips and pay all rest on it | `@timeclock` `@payroll` |
| `hoursToday` | a person's paid hours summed over every punch held; despite the name there is no day filter | `@timeclock` `@payroll` |
| `staffWage` | hourly wage from the setup's staff list, 0 when unset; a zero hides every earnings figure | `@payroll` `@employee` |
| `earnedToday` | live pay estimate, hours held × setup wage, with no overtime premium | `@payroll` `@money` `@timeclock` |
| `breakDue` | the reminder text when a meal or rest break is due, else null; silent while on break, and a short break does not count as the meal | `@timeclock` `@schedule` |
| `incidentTypes` | the choices in the safety report form: the flow's own list, else the built-in one | `@employee` `@settings` |
| `openIncidents` | safety incidents nobody has acknowledged; nothing calls it, the office screen filters its own list | `@employee` `@report` |
| `ackIncident` | the office's Acknowledge button: marks a safety report seen and saves; the report itself is kept | `@employee` `@report` |
| `helpNow` | on the Office and the counter: somebody asked for help and nobody has said yet that they saw it | `@employee` `@screen` |
| `onlyHere` | on a list that does not travel: says so, in a shop with several computers | `@hub` `@screen` |
| `fileIncident` | saves a safety report or panic alert, then texts the configured manager phone if a sender is connected; the screen is told whether it really went, and a failed text never blocks the record | `@employee` `@sms` `@report` |

### src/pos/28-facts-connection.js

| Function | What it does | Keywords |
|---|---|---|
| `factsWanted` | true only when the flow asks for facts storage AND the engine bundle is on the page; decides if this device uses a hub time clock | `@fact` `@startup` |
| `factsKey` | the per-flow localStorage key that holds this device's hub address and station name, never its token | `@fact` `@storage` |
| `factsCfg` | this device's saved hub address and station name, or null when never connected or unreadable | `@fact` `@storage` |
| `factsEsc` | escapes text for HTML; any name that may come from a hub must pass through here, or it could run script on every tablet | `@render` `@fact` |
| `factsStop` | ends the pull timer and closes the station so the tab's write lease is released; also runs on pagehide so a reload can write at once | `@fact` `@station` |
| `factsBoot` | opens the device's local fact log and starts the hub pull; with no saved hub or token it asks to connect; the token stays in the log store | `@fact` `@startup` `@station` |
| `factsConnect` | tests the token and device name on the hub with an empty send before saving, so a mistype is refused now rather than lost punches later | `@fact` `@hub` `@identity` |
| `factsDisconnect` | forgets the hub on this device; asks first when punches are still unsent, and keeps those punches here | `@fact` `@hub` `@station` |
| `factsViews` | the folds a screen reads, as the origin shop keeps them (station/views.js): each followed one fact at a time and reused until a fact arrives; localStorage custompos-freeze-views = 1 turns on the shop's… | `@fact` `@fold` `@render` |
| `say` | sends a warning from the fold screen check to the console and never throws | `@fact` `@error` |
| `factsPull` | one round trip every few seconds: retake the lease, send what waits, pull what is new, refresh; each step may fail alone | `@fact` `@sync` `@hub` |
| `factsSettle` | waits, about 8 seconds at most, for a send in flight to finish, so the next refresh shows the hub's answer | `@fact` `@sync` |
| `factsRefresh` | rebuilds the page's punches from facts plus those held before joining; writes only on change and never redraws while someone types | `@fact` `@fold` `@timeclock` |
| `factsCloseHistory` | a shift from before the hub, still open on this device, ends when that person's shift on the hub begins: the shop prefers its own open shift (station/app.js openShifts), and two open shifts would pay the… | `@fact` `@timeclock` |
| `factsRecordNow` | puts one fact in this device's log at once through the shared record door and gives it back; a refusal becomes the error card, never a false welcome | `@fact` `@log` |
| `factsAfter` | after recording: refresh now so the screen is right at once, wait for the send to settle, refresh again | `@fact` `@sync` |
| `factsRecord` | records one fact and waits for its send; answers false at once when the device refused it | `@fact` `@sync` `@employee` |
| `factsStaff` | active staff as the hub knows them, PIN hashes included; empty until the first fold | `@fact` `@employee` |
| `factsOwedCount` | how many facts on this device the hub does not have yet; 0 on any error | `@fact` `@sync` |
| `factsStatusText` | the hub status line; read-only, refused device and refused punches come before "up to date", so trouble never reads as good news | `@fact` `@sync` `@error` |
| `factsMissing` | setup staff the hub does not know yet, by id; everyone on a brand-new hub, and its owner when the setup names nobody (a PIN is what lets them change the shop's settings) | `@fact` `@employee` |
| `factsAddTeam` | puts missing staff on the hub with PINs sent only as hashes; first the owner, then others under a hub-checked approver PIN; safe to rerun | `@fact` `@employee` `@permission` |
| `clockKitFor` | THE CLOCK KIT'S ADAPTER (the shop's kitFor, Part 3b §4): the kit gets a DB built from the facts — the hub's punches (the time clock module's compat projection) and the punches this device held before it… | `@fact` `@timeclock` |

### src/pos/29-facts-team.js

| Function | What it does | Keywords |
|---|---|---|
| `stationStatus` | on a hub: the line that says how this device stands with it, and Disconnect (nothing on one computer) | `@timeclock` `@sync` `@render` |
| `stationTeam` | on a hub that is connected: the team card for whoever the hub is missing (nothing on one computer) | `@timeclock` `@employee` `@render` |
| `renderFactsTeam` | the card that takes a PIN for each person the hub is missing, plus an approver when it has staff; false when nobody is missing | `@employee` `@render` `@fact` |
| `stationGate` | what a PIN screen shows first when this device is meant for a hub: connect it, connecting, read-only, a problem, or bring the team on — true when it drew one (on one computer it draws nothing) | `@timeclock` `@sync` `@render` |
| `clockStaff` | who works here, for the clock and every PIN: the hub's staff (with their PIN hashes) when this device is on a hub, else the setup's | `@timeclock` `@employee` |
| `pinOwner` | whose PIN this is, among clockStaff() narrowed by ok(): a plain compare of the setup's PINs on one computer; on a hub, the hub's PIN hashes by the origin shop's empByPin (core/staff.js: what was typed is… | `@timeclock` `@permission` |
| `pinIs` | whether this is the person's PIN: scrambled in a shop's own file, plain in the demo | `@identity` `@permission` |

### src/pos/30-pins.js

| Function | What it does | Keywords |
|---|---|---|
| `pinScramble` | a PIN as the shop's file keeps it: scrambled many times over, so nobody reads it off the page | `@identity` `@permission` |
| `sha256` | SHA-256 of plain text, as hex | `@permission` |
| `pinSaid` | why the last PIN was not taken, or the words the screen would say | `@identity` |
| `pinKey` | where this computer keeps its count of wrong PINs, apart from the shop's data | `@permission` `@storage` |
| `pinGuard` | the count of wrong PINs on this computer and until when the PIN boxes are closed | `@permission` `@storage` |
| `pinKeep` | keeps that count, in the page itself when this computer is full | `@permission` `@storage` |
| `pinWrong` | a wrong PIN: said in the log, and from the fifth in a quarter of an hour every PIN box here closes for 30 seconds, then twice as long each time, 15 minutes at most | `@permission` `@audit` |
| `pinFor` | how long the PIN boxes stay closed, in words | `@identity` |
| `pinWait` | what a closed PIN box says | `@identity` |
| `stationWaiting` | why a PIN cannot be checked yet (this device is meant for a hub and is not on it), or null | `@timeclock` `@sync` |
| `clockEnter` | the PIN pad's check mark: one check at a time; someone already on shift gets the action screen, anyone else is clocked in | `@timeclock` `@identity` `@permission` |
| `clockKit` | THE TIME CLOCK AS A KIT (the origin shop's shape, docs/V2-MODULAR-IMPORT.md Part 3b §4): the punch code, written once against a DB in the old shape (DB.punches) and handed its save | `@timeclock` `@payroll` |
| `clockNow` | the kit for this device: on a hub its adapter (clockKitFor), else the page's own DB | `@timeclock` |
| `clockIn` | page-level door to the kit, so the same button works on one computer or on a hub | `@timeclock` |
| `clockOut` | page-level door to the kit, hub or not; ends a running break too | `@timeclock` |
| `startBreak` | page-level door to the kit for the on-shift screen's break button, hub or not | `@timeclock` |
| `endBreak` | page-level door to the kit for the on-shift screen's end-break button, hub or not | `@timeclock` |

### src/pos/31-time-clock-screen.js

| Function | What it does | Keywords |
|---|---|---|
| `renderTimeclock` | PIN pad, welcome or goodbye, on-shift actions with live pay and safety report, and who is on; hub connection problems come first | `@timeclock` `@screen` `@employee` |

### src/pos/32-bookings.js

| Function | What it does | Keywords |
|---|---|---|
| `saveBooking` | changes an appointment, or adds one, and notes what the hub is owed; the caller has just read the data | `@booking` `@hub` |
| `bookedToo` | the other appointments that person has at that hour, or that hour for a shop with nobody to choose; one with "anyone" is not counted against anybody | `@booking` `@clock` |
| `providerNames` | who can be booked: the flow's performers, else every staff name | `@booking` `@employee` |
| `checkInBooking` | turns a booking into a one-line order at list price on its normal path and marks the booking with its order number | `@booking` `@order` `@intake` |
| `renderBooking` | new appointment form, today's appointments and the days to come; asks before one person is booked twice at one hour | `@booking` `@screen` |
| `kdsChip` | the kitchen ticket's age pill; its thresholds come from the kds config, separate from the shop's order timer | `@order` `@render` `@clock` |
| `bumpStops` | what a bump would skip: a checklist not ticked off, or pieces not counted, at a station some released piece still has to pass | `@assemble` `@validate` |
| `bumpRecord` | finishes every released line at all its stations at once, held courses untouched, then may mark the order ready | `@order` `@assemble` |

### src/pos/33-route-and-kitchen.js

| Function | What it does | Keywords |
|---|---|---|
| `renderRoute` | driver's manifest: schedule stops, filter by day, mark picked up or delivered; ready orders match a stop by phone, else name | `@route` `@screen` `@driver` |
| `routePickup` | opens an undetailed zero-piece order for the stop's customer, adding them if new, to be itemized later at the detail station | `@route` `@pickup` `@order` |
| `routeDeliver` | marks the ready orders and the stop delivered; a paid order is finished, and one with money still owed stays open at the counter until it is paid | `@route` `@delivery` `@order` |
| `renderKDS` | kitchen display: tickets in progress oldest first with released lines only, plus Bump and Fire next course | `@order` `@screen` `@assemble` |

### src/pos/34-floor.js

| Function | What it does | Keywords |
|---|---|---|
| `floorStates` | table states in order: the flow's own list, else the restaurant service cycle; the first one always means empty | `@floor` `@settings` |
| `floorStateById` | looks up a table state, falling back to the first one so an unknown id still draws | `@floor` |
| `tableRec` | a table's live state with its timestamps, defaulted to empty; config holds the layout, the DB holds only this | `@floor` |
| `setTableState` | saves a table's state; leaving empty starts a turn and returning to empty logs it for turn-time stats | `@floor` `@report` |
| `tableSeats` | seat count from the layout, 0 when unset; multiplies turns into covers | `@floor` |
| `tableLabel` | the table's display name from the layout, or its id when the layout no longer has it | `@floor` |
| `tableOpenOrders` | checks still on a table: everything not closed or refunded, so a paid one stays until it is closed | `@floor` `@order` |
| `tableOpenTotal` | what is still owed across a table's open checks, shown on the floor tile and the register's table buttons | `@floor` `@money` `@order` |
| `turnsToday` | seatings completed today, counted by the day the table was cleared | `@floor` `@report` |
| `turnStats` | today's completed turns, average length, and covers assuming every seat was filled | `@floor` `@report` |
| `renderFloor` | table map by state, spatial when tables carry x and y, with turn stats, open checks, and advance or jump for the chosen table | `@floor` `@screen` `@money` |

### src/pos/35-schedule.js

| Function | What it does | Keywords |
|---|---|---|
| `parseHM` | HH:MM to minutes since midnight, null when blank | `@schedule` `@parse` |
| `shiftHrs` | length of a shift in hours; an end at or before the start counts as 0, so overnight shifts are not supported | `@schedule` |
| `staffShifts` | every shift held for one person; shifts carry a weekday, not a date, so this is one standing week | `@schedule` |
| `cellShift` | the one shift in a person × weekday cell of the grid, if any | `@schedule` |
| `weeklyHours` | scheduled hours for the week, not worked ones; compared with the overtime threshold to raise the OT flag | `@schedule` `@payroll` |
| `timeoffReq` | a person's live day-off request, pending or approved; denied ones are ignored so they can ask again | `@schedule` `@employee` |
| `pendingTimeoff` | requests waiting for a manager, shown as a queue under the schedule grid | `@schedule` `@employee` |
| `requestTimeoff` | files a pending day-off request; a second one for the same day is ignored | `@schedule` `@employee` |
| `askTimeoff` | asks an owner or manager before a day off is decided; a manager cannot decide their own | `@schedule` `@permission` `@employee` |
| `setTimeoff` | a manager's decision; approving deletes that day's shift and un-publishes the week, denying also cancels an approved day | `@schedule` `@permission` `@employee` |
| `offeredShifts` | shifts put up for coverage, listed in the worker portal for others to claim | `@schedule` |
| `offerShift` | puts a shift up for coverage; it stays with its owner until someone takes it | `@schedule` |
| `cancelOffer` | takes a shift back off the coverage list; its owner never changed | `@schedule` |
| `coverShift` | moves a shift to another person; refuses if they are approved off or already working that day, and un-publishes the week | `@schedule` `@employee` |
| `setShift` | replaces a person's shift for a day, or clears it with no times; refuses on an approved day off, and any edit un-publishes the week | `@schedule` |
| `publishSchedule` | stamps the week as posted and texts each scheduled worker their shifts when a sender is connected; only names whose text really went are kept | `@schedule` `@sms` |
| `renderSchedule` | the manager's staff × weekday grid with OT flags, shift editor, coverage, day-off queue and publish | `@schedule` `@screen` |

### src/pos/36-worker-page.js

| Function | What it does | Keywords |
|---|---|---|
| `kudosFor` | shout-outs received by a person, newest first; the portal and the clock-in welcome show them | `@employee` |
| `giveKudos` | saves a thank-you note to a teammate; ignored without a recipient or a note | `@employee` |
| `renderWorker` | worker portal behind a PIN: hours, pay estimate with overtime, week, open shifts to claim, day-off requests and shout-outs | `@employee` `@screen` `@schedule` |

### src/pos/37-boards-and-stations.js

| Function | What it does | Keywords |
|---|---|---|
| `renderBoard` | read-only staff board of every order by status, showing where each piece is and any balance left after a deposit | `@order` `@screen` |
| `renderTracker` | customer-facing board of open orders: number, stage and item names only, never prices or customer details | `@portal` `@screen` `@order` |
| `renderPicker` | device setup when no station is bound: branding on first run, sample businesses in the demo, store and workstation choice | `@station` `@screen` `@startup` |
| `askWho` | does this shop want a customer on every order | `@settings` `@customer` `@order` |

### src/pos/38-who-is-it-for.js

| Function | What it does | Keywords |
|---|---|---|
| `nobodyOk` | may the order on the screen go out: with nobody on it, a shop that wants a customer asks once more | `@customer` `@order` `@intake` |
| `attachCustomer` | puts a customer on the draft by phone, or opens the "who is it?" choice when the number is on file and the name does not settle it | `@customer` `@intake` |
| `putCustomer` | puts a saved customer on the draft, optionally with the name they were missing; nothing is saved until the order is sent | `@customer` `@intake` |
| `addCustomerAt` | puts someone new on the draft at this phone, or the person already there under exactly that name; saved when the order is sent | `@customer` `@intake` |
| `renderCustomerPick` | the "who is it?" choice at a number on file: one button per person there, or a name for someone new | `@customer` `@render` `@intake` |
| `onPaid` | what a sale gives its customer once it is paid: points, and the value of gift cards bought | `@customer` `@credit` `@money` |
| `renderCustomerBar` | look up or add a customer on the draft, with points, gift balance and one-tap usual order; hidden unless the flow keeps customers | `@customer` `@render` `@intake` |

### src/pos/39-taking-an-order.js

| Function | What it does | Keywords |
|---|---|---|
| `renderIntake` | builds the draft order: search or scan, item tiles, price edits, table, deposit, capacity hold, quick drop and saved quotes | `@intake` `@screen` `@catalog` |
| `configPanel` | modifiers, add-ons, flags and performer for the item being added | `@intake` `@render` `@catalog` |

### src/pos/40-sending-an-order.js

| Function | What it does | Keywords |
|---|---|---|
| `genUnitTag` | short random-looking tag for one serialized unit; not checked for uniqueness, and staff can overwrite it by scan | `@garment` `@identity` |
| `unitHistory` | every saved order carrying this tag, the current one included; parses the whole DB on each call | `@garment` `@search` |
| `tagChip` | tag pill for a serialized piece plus a "returning" count from its history; empty for ordinary items | `@garment` `@render` |
| `addLine` | prices an item with its options and adds it to the draft, or to the order being detailed; gives a serialized unit its tag | `@intake` `@price` `@order` |
| `priceItem` | asks for the amount or price when an item is sold by weight or priced at ring; returns a copy, null if cancelled or invalid | `@price` `@catalog` `@intake` |
| `baseOf` | an item's own price today, or null for one that is weighed, priced by hand or no longer sold | `@price` `@catalog` |
| `usualPrice` | what one of "the usual" costs now: today's price and the options it had | `@price` `@customer` |
| `askLow` | goes on with an item whose price was typed; one typed under the item's own price needs a yes first | `@price` `@permission` |
| `sendDraft` | turns the draft into a numbered order: store, table, deposit, customer and their usual; no-prep orders start ready | `@intake` `@order` `@money` |
| `quickDrop` | takes an order as a piece count with no lines or prices; it waits at the detail station; exists only when the flow has one | `@quick` `@intake` `@order` |
| `bagLines` | splits pieces into numbered bags in place, solo ones alone and spread ones apart; returns the bag count, saves nothing | `@bag` `@split` `@assemble` |
| `bagOrder` | bags the order's pieces now at this station and keeps the count per station; running it again re-bags | `@bag` `@assemble` |
| `bagChip` | the bag number pill on a line; empty until the piece has been bagged | `@bag` `@render` |
| `reconChecked` | whether a piece was counted out at this station; counts are kept per station, so each one starts over | `@reconcile` `@assemble` |
| `reconToggle` | flips one piece's counted-out mark at this station; every mark must be on before the order can leave | `@reconcile` `@assemble` |
| `pieceCount` | pieces rather than lines: adds up quantities, a missing one counting as 1 | `@garment` `@assemble` |
| `renderPipeline` | one screen for every production and staging station; flags, checklist and piece count must clear before work moves on | `@assemble` `@rack` `@screen` |

### src/pos/41-detail-and-print.js

| Function | What it does | Keywords |
|---|---|---|
| `renderDetail` | lists dropped orders, then itemizes one with the intake catalog | `@detail` `@screen` `@order` |
| `printOn` | whether templated ticket, tag and bag label buttons show; off unless the flow turns print on, receipts print regardless | `@print` `@settings` |
| `printHook` | the local print agent's hook if one is installed on this computer, else null and the browser prints | `@print` `@agent` |
| `printDoc` | the one door for templated prints: hands the job, with the order's store, to the print agent, else opens a browser print window | `@print` `@store` `@agent` |
| `dueDateText` | the promised-by time for printed tickets, blank unless the timer is due-date based; the shop's own date and time | `@order` `@print` |
| `docLineText` | one ticket line as plain text: quantity, options, tag and bag number, never a price | `@print` `@garment` |
| `docTicket` | the work ticket as plain text: store, customer, pieces and promise time, with no prices | `@print` `@order` |
| `docTag` | the tag for one piece as plain text: order, customer, item, unit tag, bag and due time | `@print` `@garment` |
| `docBagLabel` | one bag's label as plain text, with its piece count and where it was assembled for a drop store | `@print` `@bag` |
| `receiptPanel` | on-screen receipt with tax, tip and every tender, refunds as negatives; its Print button prints the page, not the print agent | `@receipt` `@money` `@render` |

### src/pos/42-checkout-1.js

| Function | What it does | Keywords |
|---|---|---|
| `tillSeen` | what the buttons on an order's card were drawn from: when this differs, the card is out of date | `@money` `@order` |
| `tillTapped` | true for a moment after a payment was taken: the press is a second tap | `@money` `@validate` |
| `tillPress` | what a button on an order's card does: act on the order as it is now, or say that it has changed | `@money` `@order` `@card` |
| `renderCheckout` | pickup and payment: tips, discounts, tax area, ID check before any tender, split, cash, card, house account, then close and text | `@money` `@screen` `@card` |

### texts/texts.js

| Function | What it does | Keywords |
|---|---|---|
| `e164` | a typed phone number as Twilio wants it (+1 for a ten-digit US number), or null when it cannot be one | `@sms` `@parse` |
| `plain` | the same words in plain characters: one long dash or curly quote makes the phone companies bill a text as up to three | `@sms` `@parse` |
| `soundsLikeStop` | a reply in the customer's own words that sounds like "stop" | `@sms` `@parse` |
| `hourIn` | the hour on the shop's own clock, whatever clock the server keeps | `@sms` `@clock` |
| `signed` | Twilio's signature over the exact address it called and what it sent, compared in constant time | `@sms` `@permission` |
| `twilioCall` | one call to Twilio: { code, json } when it answered, { code: 0 } when it did not, and refused:true when the call never left | `@sms` `@port` |
| `settingsFrom` | the shop's texting settings from the server's environment | `@sms` `@hub` `@settings` |
| `openTexts` | open the shop's texts on one file: send, look up, and Twilio's two calls back. opts: { file, settings, now, say } | `@sms` `@hub` |
| `save` | the book, whole or not at all (a new file renamed over the old one); throws when the disk refuses | `@sms` `@storage` |
| `keep` | save after the fact (the text is already decided): a full disk is said out loud, never thrown at a customer's phone | `@sms` `@storage` |
| `view` | what a device may know about one text (never the account, never another customer's words) | `@sms` |
| `find` | the text a key belongs to: its own, or a live one that already covered it along with other orders | `@sms` |
| `quiet` | true while the shop's customers are asleep | `@sms` `@clock` |
| `sentToday` | how many texts went to Twilio in the last 24 hours | `@sms` |
| `burst` | true when this device has asked for as many texts in the last hour as it may; alerts do not count, and a manager's yes lifts it for an hour | `@sms` `@permission` |
| `tellOnce` | tells the shop something once an hour, however often it happens | `@sms` `@watchdog` |
| `allow` | a manager said yes: this device may text past its hourly limit for one hour | `@sms` `@permission` |
| `hand` | hand one written-down text to Twilio and record the answer; the caller has checked every rule | `@sms` `@port` |
| `send` | a device asks for one text; answers what became of it | `@sms` `@hub` `@validate` |
| `cancel` | take back a text that is still waiting for morning (the order was picked up, or marked ready by mistake); one already sent stays sent | `@sms` |
| `morning` | send what waited for morning, one at a time; a text older than a day is dropped, since the news in it is old | `@sms` `@clock` |
| `status` | what became of these texts, for the screens that asked | `@sms` |
| `land` | write one delivery report onto its text; a late "sent" never undoes "delivered" | `@sms` |
| `callback` | Twilio calling back at `door` with its signature: a delivery report, or a customer's reply | `@sms` `@hub` `@permission` |
| `stopNumbers` | the shop stops texting these numbers: a customer who asked in their own words, or an old system's stop list | `@sms` `@permission` |
| `replies` | what customers wrote back, newest first, for the shop to read | `@sms` |

### tools/check-count.js

| Function | What it does | Keywords |
|---|---|---|
| `hear` | listens to one output: every finished line is read, and goes out as it was | `@proof` |
| `read` | reads the finished lines of what the test printed | `@proof` |

### tools/check-shop.js

| Function | What it does | Keywords |
|---|---|---|
| `checkFlow` | what in a shop's settings cannot be right, in words: { stop, words } | `@settings` `@validate` `@tax` `@catalog` |
| `checkShop` | a shop file's text, checked: { flow, broken (why the program cannot run, or ''), problems (from checkFlow) } | `@validate` `@build` |

### tools/code-index.js

| Function | What it does | Keywords |
|---|---|---|
| `commentEnding` | the comment that ENDS on line i (0-based), as plain text; '' when that line is not the end of a comment | `@docs` |
| `readLabel` | a comment's keywords and its purpose (first sentence, one line), or null when it does not start with a label | `@docs` `@parse` |
| `fileLabel` | one file's own label: its first comment, wherever the shebang, the doctype or the first script tag puts it | `@docs` `@parse` |
| `functionsIn` | every named function in a file: name, line, label (null when it has none) | `@docs` `@parse` |
| `doorsIn` | the addresses a server answers, read out of its own source: what it compares a request's url with (not the addresses it calls) | `@hub` `@parse` |
| `listFiles` | the files git tracks (or is about to), so nobody's scratch file is ever in the map | `@docs` |
| `survey` | read the whole codebase once: {file: {text, imported, proof, label, functions}} | `@docs` |
| `problems` | everything wrong with the labels, in words | `@docs` `@validate` |
| `keywords` | a function's keywords with the aliases folded in and the invented ones dropped | `@docs` `@search` |
| `cell` | text that is safe inside a table cell | `@docs` `@render` |
| `at` | keywords as they are written in the code | `@docs` `@render` |
| `mapText` | docs/CODE-FILES.md: every file by area, every address the servers answer, every proof by subject | `@docs` `@render` |
| `indexText` | docs/CODE-INDEX.md: every labelled function, first by keyword (names only), then by file (with its purpose) | `@docs` `@render` |
| `staleness` | what is wrong with the written files: missing, behind the code, or a link or a `name()` in CODEMAP.md that leads nowhere, or stands in another file than the one its row links to | `@docs` `@validate` |
| `find` | print every function carrying all the words, those with the word in their name first | `@docs` `@search` |

### tools/copy-shop.js

| Function | What it does | Keywords |
|---|---|---|
| `hash` | a file's size and its SHA-256 | `@backup` `@audit` |
| `list` | each file of a folder with its size and its SHA-256: { 'blobs/x.jpg': [1234, 'ab…'] } | `@backup` `@audit` |
| `entriesOf` | how many entries a copy holds, the old checks of a restaurant (facts/past.js) too | `@backup` `@fact` |
| `lastCopy` | what the newest good copy holds: { orders, customers, entries, name }, or null when there is none that can be read | `@backup` |
| `oldChecks` | the old checks into a copy | `@backup` `@storage` |
| `pictures` | the pictures into a copy. One is named by its own content and never changes, so what the newest copy has, whole, both copies share on the disk: fourteen copies of a store's photos take the room of one | `@backup` `@storage` `@media` |
| `copyShop` | copy one shop's folder through its open database and prove the copy opens; returns { dir, records }, or throws and leaves no half copy. hub: { data: where the orders file is, orders: how many the running… | `@backup` `@storage` |

### tools/gen-landing.js

| Function | What it does | Keywords |
|---|---|---|
| `faqLd` | the search-engine copy of the questions a page shows on screen; empty when it shows none | `@website` `@seo` |
| `ld` | what search engines read about one trade's page | `@website` `@seo` |
| `extraSection` | one optional trade-specific section (t.extra), placed after the feature grid; empty when a trade has none | `@render` |
| `demoSection` | a trade's own practice page, with what stands behind it; empty when it has none | `@render` `@demo` |
| `stepsSection` | the numbered walk-through of an order; empty when a trade has none | `@render` |
| `moreSection` | a trade's own plain paragraphs (switching over, what is left to the owner); empty when it has none | `@render` |
| `faqSection` | the questions and answers on the page; the search-engine copy is made from the same list | `@render` |
| `page` | one trade's whole page | `@website` `@render` |

### tools/import-facts.js

| Function | What it does | Keywords |
|---|---|---|
| `isProof` | the imported proof files: the engine laws and the shared files' suite sections (each must run, at its upstream count) | `@fact` `@proof` |
| `proofsWrong` | what is wrong with a proofs list against the files it came with: a proof file listed but never run, run twice, or a proof that names no listed file (skeptic 11/1: a dropped entry silently stopped that proof… | `@fact` `@proof` |
| `own` | is a path this repo's own (a listed file, or inside an own folder) | `@fact` |
| `shaLF` | SHA-256 of a text file as git stores it (LF), so a Windows checkout that turned LF into CRLF still verifies | `@fact` |
| `walk` | every file under a folder, as forward-slash paths relative to base (the repo root unless given), with their real case | `@fact` |
| `ownAnyCase` | a path that is this repo's own in any letter case (a case-insensitive disk would land it on the own file) | `@fact` |
| `importFrom` | the import: refuses anything the manifest does not vouch for, then copies, then writes the provenance | `@fact` `@import` |
| `verify` | facts/ still matches what was imported: every listed file present BY ITS EXACT NAME and unchanged, nothing unvouched beside them. root: a copy of the repo to check instead (the suite's negative controls… | `@fact` `@proof` |

### tools/indexnow.js

| Function | What it does | Keywords |
|---|---|---|
| `urlsToSend` | the URLs to announce: the paths given on the command line, else every page the sitemap lists | `@seo` |
| `send` | one POST to the shared IndexNow endpoint; any participating engine shares it with the others | `@seo` `@website` |

### tools/mail-account.js

| Function | What it does | Keywords |
|---|---|---|
| `asker` | asks one thing after the other; hidden: what is typed is not shown | `@deploy` |
| `write` | the settings with these lines put in, whole or not at all | `@deploy` `@storage` |
| `main` | the questions, the try, and the settings | `@deploy` |

### tools/parts.js

| Function | What it does | Keywords |
|---|---|---|
| `text` | a file's text with one kind of line end, whatever the computer | `@build` `@storage` |
| `write` | writes a file whole or not at all | `@build` `@storage` |
| `sum` | a short name for a text: two texts that differ have two names | `@build` `@identity` |
| `pieces` | a program's pieces in order, [{file, text}]; anything else in the folder is refused, so a stray copy is never built in | `@build` |
| `join` | the program its pieces make | `@build` |
| `book` | what each program was, and of which pieces, when it last matched them | `@build` `@storage` |
| `note` | writes that down for the programs named, when it is not what stands there already | `@build` `@storage` |
| `whole` | do these pieces make a whole program? Says the first thing wrong, with its piece and line, or nothing | `@build` `@validate` |
| `changed` | which side changed since they last matched: '' (the same), 'pieces', 'program' or 'both' | `@build` `@validate` |
| `BOTH` | in words, why a program with changes on both sides is left alone | `@build` `@error` |
| `build` | writes the programs from their pieces; a program changed by hand is never written over, unless the caller says the pieces are right, and then what stood there is kept beside it | `@build` |
| `take` | cuts a program changed by hand at the first line of each piece and writes the pieces that changed | `@build` `@parse` |

### tools/restaurant-data.js

| Function | What it does | Keywords |
|---|---|---|
| `no` | ends with words for a person | `@error` |
| `withDb` | runs fn on an open facts database | `@storage` |
| `settle` | writes a folder's names, or a file, to the disk for good | `@storage` |
| `files` | every file under a folder; anything that is not a plain file or folder is refused, such as a link that points out of it | `@storage` |
| `entries` | how many entries a folder holds, with the old checks (facts/past.js) | `@storage` |
| `accepted` | how many entries missing in the middle were accepted when this data was put in place | `@backup` `@settings` |
| `look` | the whole of a copy looked at: it opens, no page is damaged, every entry is exactly what was written once, none is missing, its devices can be read, and each file is the one that was copied (files.json, in… | `@backup` `@audit` |
| `late` | whether the date in a copy's name is still to come | `@backup` `@clock` |
| `copies` | the copies in a data folder, oldest first: {list, ahead}. ahead: their date is still to come, so the clock was wrong when they were made | `@backup` `@clock` |
| `stage` | a copy beside the live data: only the files that are ours, owned by whoever owns the data, and on the disk for good before it is looked at | `@backup` `@storage` |
| `carry` | a device that was switched off, or whose key was replaced, since the copy was made stays off: a lost tablet does not come back with an old copy | `@backup` `@station` `@permission` |
| `plan` | the plan, written whole or not at all | `@backup` `@storage` |
| `clear` | a copy that was put beside the live data an hour ago or more and never came in: nobody waits for it any more | `@backup` `@storage` |
| `mend` | finishes what a plan says, from wherever it was cut off | `@backup` `@storage` |
| `undo` | takes a put back that could not be finished: what had come in goes out again, and what was there comes back | `@backup` `@storage` |
| `held` | whether a server has this database open: it holds it for itself alone | `@backup` `@storage` `@hub` |
| `put` | the staged copy and the live data change places, or nothing does | `@backup` `@storage` |
| `away` | one copy in another place, compared file by file, and only then the oldest there beyond 14 go | `@backup` `@storage` |
| `keyOk` | whether the hub knows the key a program on this machine keeps | `@hub` `@station` |
| `main` | one command | `@startup` |

### tools/sample-shop.js

| Function | What it does | Keywords |
|---|---|---|
| `sampleShop` | the made-up shop as the builder would hand it over: the app with the engine and the shop's settings inside | `@builder` `@proof` |

### tools/stop-list.js

| Function | What it does | Keywords |
|---|---|---|
| `numbersIn` | every US phone number in a file's text, once each, however it was typed | `@sms` `@parse` |

### tools/try-flow.js

| Function | What it does | Keywords |
|---|---|---|
| `findChromium` | the installed browser, wherever this machine keeps it | `@chrome` |

### tools/try-shop.js

| Function | What it does | Keywords |
|---|---|---|
| `say` | one check, said out loud | `@proof` |
| `ask` | one call to the server, through its public address unless told otherwise: { code, json } | `@hub` |
| `device` | give a made-up device its key, and the headers it would send | `@hub` `@identity` |

### tools/try-version.js

| Function | What it does | Keywords |
|---|---|---|
| `opt` | the word after an option, or the default | `@deploy` |
| `freePort` | a port nobody uses | `@deploy` |
| `plain` | a thing as text with its keys in order, without the marks a server puts on by itself (they start with "_"): two of these are the same or something changed | `@proof` |
| `paid` | what was paid on a list of orders, in whole cents, for a person to read | `@proof` `@money` |
| `missing` | what of `was` is not in `now` exactly as it was, counting each as often as it is there | `@proof` |
| `factsIn` | the staff, hours, settings and appointments in a copy: each fact's id and hash, read straight from the file so that the new version is not asked to judge itself | `@proof` `@fact` `@storage` |
| `pastIn` | the same of the old checks a restaurant has put away (facts/past.js) | `@proof` `@fact` `@storage` |
| `tryOut` | the whole try-out; throws in plain words when something is not right | `@deploy` `@proof` |

### tools/validate-cardconnect.js

| Function | What it does | Keywords |
|---|---|---|
| `gwHost` | the processor's address: the test system unless the environment says prod | `@card` |
| `authHeader` | the processor login from the environment | `@card` `@permission` |
| `httpJson` | one call to the processor; it always resolves, so one dead line does not lose the whole run | `@card` |
| `tokenize` | a test card number swapped for a token | `@card` |
| `auth` | one authorization | `@card` |
| `voidTx` | cancel one before it settles | `@card` |
| `refund` | give a settled amount back | `@card` `@refund` |
| `termConnect` | open a session with the card terminal | `@card` |
| `termAuth` | ask for a card to be tapped or dipped on the terminal | `@card` |
| `record` | keep one result under the box it fills on the form | `@card` `@report` |
| `log` | progress, silent when the output is JSON | `@log` |
| `run` | the whole list, in the form's order | `@card` |
| `pad` | text padded into a column | `@render` |
| `report` | every reference by form section, and a warning on anything not expected | `@card` `@report` |

### tools/version.js

| Function | What it does | Keywords |
|---|---|---|
| `stop` | says why, and stops | `@build` `@error` |
| `above` | is this number higher than that one | `@build` |
