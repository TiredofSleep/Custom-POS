/* @auction @station — what is the auction's own on the page ground it shares with the restaurant (packs/restaurant/shop.js): its key on this device, its store, its name and its parts (packs/auction/house/kind.js). Loaded before shop.js */
window.CustomPOSPage = { key: 'custompos_auction', store: 'custompos-auction-', name: 'Auction house', idle: 1800000, tipless: true, modules: [window.CustomPOSFacts.sale.SALE, window.CustomPOSFacts.lots.LOTS],
  tabs: [['checkin', 'Check-in'], ['clerk', 'Clerk'], ['cashier', 'Cashier'], ['door', 'Pick-up'], ['office', 'Office']] };
