/* @template @settings @demo — the made-up shops that pos.html opens with when no shop is written into it, and the table that says which screen each station type opens (src/pos/02-demo-shops.js) */
/* ===================================== THE FLOWS ===================================== */
const CUSTOMPOS_VERSION = "0.76.12";   // raised by node tools/version.js whenever this file changes; the builder stamps it into downloads
let FLOWS = {
  // ===== FLAGSHIP DEMO — a COMPLETE restaurant, not a sample. Burger Born is made up, as is its menu. Sales tax, food costs, staff on the
  // clock, a kitchen display, and a back office that runs the numbers down to net profit. This is what the
  // engine is FOR — the same depth that runs a real shop, configured for a burger joint. =====
  burgerborn: {
    label:"Burger Born (restaurant)", topology:"hub-and-spoke",
    branding:{ name:"Burger Born", brandColor:"#a3312a" },
    endpoints:{
      customer:{persist:false},
      payment:{ tenders:["cash","card"], closeGate:"balanceLE0", tip:{presets:[15,18,20]}, split:true },
      tax:{ rate:0.0825, included:false }            // 8.25% sales tax, added at checkout (editable in the Office → Settings)
    },
    timer:{ mode:"aging", warnSec:360, badSec:720, label:"ticket" }, capacity:{ perOrderMins:6, max:15 }, kds:{ warnSec:360, badSec:720 },
    labor:{ targetLaborPct:28 },
    staff:[ {id:"e1",name:"Marcy",pin:"1111",wage:15}, {id:"e2",name:"Deshawn",pin:"2222",wage:16.5}, {id:"e3",name:"Tara",pin:"3333",wage:14} ],
    welcome:{ message:"Fresh off the grill — have a great shift! 🍔", specials:["Push the Blue Plate Special","Upsell a shake"] },
    catalog:[
      // ---- BURGERS → grill (food cost ~30%) ----
      {id:"house",name:"Born Burger",price:13,cost:4.10,category:"burger",path:["grill"],
        modifiers:[{group:"Patty",required:true,options:[{name:"Single",price:0},{name:"Double",price:3}]}],
        addons:[{name:"Bacon",price:1.5},{name:"Extra cheese",price:1},{name:"Jalapeños",price:0.5},{name:"Grilled onions",price:0.5}],
        flags:["Allergy note"]},
      {id:"mushswiss",name:"Mushroom Swiss Burger",price:12.5,cost:3.85,category:"burger",path:["grill"],addons:[{name:"Bacon",price:1.5}]},
      {id:"smokehouse",name:"Smokehouse Burger",price:12.5,cost:3.80,category:"burger",path:["grill"]},
      {id:"spicy",name:"Spicy Pepper Burger",price:12.5,cost:3.80,category:"burger",path:["grill"]},
      {id:"cheeseburger",name:"Cheeseburger",price:9,cost:2.70,category:"burger",path:["grill"],
        modifiers:[{group:"Cheese",required:true,options:[{name:"American",price:0},{name:"Swiss",price:0},{name:"Cheddar",price:0},{name:"Pepper Jack",price:0}]}]},
      {id:"hamsteak",name:"Hamburger Steak Plate",price:13,cost:4.30,category:"plate",path:["grill"]},
      {id:"grillchick",name:"Grilled Chicken Sandwich",price:10,cost:3.10,category:"sandwich",path:["grill"]},
      // ---- FRIED APPS & PLATES → fry ----
      {id:"onionrings",name:"Onion Rings",price:6,cost:1.60,category:"app",path:["fry"]},
      {id:"friedpickles",name:"Fried Pickles",price:6,cost:1.40,category:"app",path:["fry"]},
      {id:"sweetfries",name:"Sweet Potato Fries",price:6,cost:1.55,category:"app",path:["fry"]},
      {id:"mozzsticks",name:"Mozzarella Sticks",price:7,cost:2.10,category:"app",path:["fry"]},
      {id:"friedmush",name:"Fried Mushrooms",price:6,cost:1.50,category:"app",path:["fry"]},
      {id:"sampler",name:"Starter Sampler",price:9,cost:2.90,category:"app",path:["fry"]},
      {id:"fishchips",name:"Fish & Chips",price:13,cost:4.50,category:"plate",path:["fry"]},
      {id:"fries",name:"Fries",price:3,cost:0.80,category:"side",path:["fry"]},
      // ---- SHAKES → shake bar ----
      {id:"shake",name:"Milkshake",price:5,cost:1.30,category:"shake",path:["shakes"],
        modifiers:[{group:"Flavor",required:true,options:[{name:"Vanilla",price:0},{name:"Chocolate",price:0},{name:"Strawberry",price:0}]}]},
      // ---- DRINKS → handed over at the counter ----
      {id:"drink",name:"Fountain Drink",price:2.5,cost:0.40,category:"drink",path:[]},
      {id:"tea",name:"Sweet Tea",price:2.5,cost:0.35,category:"drink",path:[]},
      // ---- daily special with an 86 count ----
      {id:"special",name:"Blue Plate Special",price:10,cost:3.20,category:"plate",path:["grill"],par:10}
    ],
    stations:[
      {id:"counter",type:"central",   label:"Front Counter",    view:{money:true}},
      {id:"grill",  type:"production", label:"Grill",            view:{money:false}},
      {id:"fry",    type:"production", label:"Fry Station",      view:{money:false}},
      {id:"shakes", type:"production", label:"Shake Bar",        view:{money:false}},
      {id:"kds",    type:"kds",        label:"Kitchen Display",  view:{money:false}},
      {id:"clock",  type:"timeclock",  label:"Time Clock",       view:{}},
      {id:"office", type:"report",     label:"Office",           view:{money:true}}
    ]
  },
  counter: {
    label:"Counter shop", topology:"linear",
    branding:{ name:"Corner Store", brandColor:"#1f6feb" },
    endpoints:{ customer:{persist:false}, payment:{tenders:["cash"], closeGate:"balanceLE0"} },
    timer:{ mode:"aging", warnSec:300, badSec:600, label:"prep" },   // ticket ages green->yellow->red
    capacity:{ perOrderMins:4, max:3 },                              // live wait + cap on orders in the queue
    catalog:[
      {id:"c1", name:"Coffee", price:3.50, category:"drink", path:["bar"]},
      {id:"c2", name:"Latte",  price:4.75, category:"drink", path:["bar"],
        modifiers:[{group:"Size", required:true, options:[{name:"Small",price:0},{name:"Medium",price:0.50},{name:"Large",price:1.00}]}],
        addons:[{name:"Oat milk", price:0.75},{name:"Extra shot", price:0.90}]},
      {id:"c3", name:"Muffin", price:3.25, category:"food", path:["kitchen"], par:1, flags:["Nut allergy"]},   // 86 after 1; flag needs ack at kitchen
      {id:"c4", name:"Bagel",  price:2.75, category:"food", path:["kitchen"]}
    ],
    stations:[
      {id:"order",    type:"intake",      label:"Order Counter", view:{money:true}},
      {id:"bar",      type:"production",  label:"Bar",           view:{money:false}},
      {id:"kitchen",  type:"production",  label:"Kitchen",       view:{money:false}},
      {id:"checkout", type:"fulfillment", label:"Checkout",      view:{money:true}},
      {id:"board",    type:"board",       label:"Expo Board",    view:{money:false}}
    ]
  },
  cleaners: {
    label:"Cleaners", topology:"hub-and-spoke",
    branding:{ name:"Sunrise Cleaners", brandColor:"#2ea043" },
    endpoints:{ customer:{persist:true}, payment:{tenders:["cash","card","account"], closeGate:"balanceLE0", points:["deposit-balance"], deposit:{pct:50}},
      notify:{ template:"Hi {name}, your order #{number} at {biz} is ready for pickup." } },
    timer:{ mode:"due", promiseSec:172800, warnSec:86400, label:"promise" },   // back-scheduled ready-by date
    lifecycle:{ received:"Received — in line", ready:"Ready for pickup", done:"Picked up",
      byStation:{ assembly:"In cleaning & pressing", rack:"Being racked" },
      public:{ byStation:{ assembly:"Cleaning your order", rack:"Almost ready" } } },
    catalog:[
      {id:"g1", name:"Shirt", price:6.50, category:"press", path:["assembly","rack"], serialized:true, tagLabel:"HSL",
        modifiers:[{group:"Starch", required:true, options:[{name:"None",price:0},{name:"Light",price:0},{name:"Heavy",price:0.50}]}],
        flags:["Pre-existing damage"]},
      {id:"g2", name:"Pants", price:7.00, category:"press", path:["assembly","rack"], serialized:true, tagLabel:"HSL"},
      {id:"g3", name:"Wash & Fold", price:2.75, category:"wf", path:["rack"]}
    ],
    stations:[
      {id:"counter",  type:"central",    label:"Front Counter",    view:{money:true}},
      {id:"assembly", type:"production",  label:"Assembly",        view:{money:false}},
      {id:"rack",     type:"staging",     label:"Rack",            view:{money:false}},
      {id:"board",    type:"board",       label:"Status Board",    view:{money:false}},
      {id:"tracker",  type:"tracker",     label:"Customer Tracker", view:{money:false, external:true}},
      {id:"office",   type:"report",      label:"Office",          view:{money:true}}
    ]
  },
  repair: {   // THIRD trade — added as pure config, no engine changes: approval/waiver gate, split path, aging, deposit
    label:"Repair shop", topology:"hub-and-spoke",
    branding:{ name:"Fix-It Repair", brandColor:"#e3893c" },
    endpoints:{ customer:{persist:true}, payment:{tenders:["cash","card"], closeGate:"balanceLE0", points:["deposit-balance"], deposit:{pct:50}} },
    timer:{ mode:"aging", warnSec:600, badSec:1200, label:"in shop" },
    catalog:[
      {id:"r1", name:"Phone screen", price:129.00, category:"repair", path:["diagnose","repair","ready"],
        modifiers:[{group:"Device", required:true, options:[{name:"iPhone",price:0},{name:"Android",price:0},{name:"Other",price:20}]}],
        flags:["Data-loss waiver"]},
      {id:"r2", name:"Battery", price:59.00, category:"repair", path:["repair","ready"]},         // skips diagnostics
      {id:"r3", name:"Diagnostic", price:25.00, category:"repair", path:["diagnose","ready"]}
    ],
    stations:[
      {id:"counter",  type:"central",    label:"Front Counter",     view:{money:true}},
      {id:"diagnose", type:"production",  label:"Diagnostics",      view:{money:false}},
      {id:"repair",   type:"production",  label:"Repair Bench",     view:{money:false}},
      {id:"ready",    type:"staging",     label:"Ready Shelf",      view:{money:false}, checklist:["Powered on & tested","Cleaned","Case sealed"]},
      {id:"board",    type:"board",       label:"Job Board",        view:{money:false}},
      {id:"tracker",  type:"tracker",     label:"Customer Tracker", view:{money:false, external:true}}
    ]
  },
  salon: {   // FOURTH trade — services + per-provider commission + tips + retail, config-only
    label:"Salon", topology:"hub-and-spoke",
    branding:{ name:"Studio Salon", brandColor:"#b06fdb" },
    endpoints:{ customer:{persist:true}, payment:{tenders:["cash","card"], closeGate:"balanceLE0", tip:{presets:[15,18,20]}},
      loyalty:{ earnPerDollar:1, redeemPoints:20, redeemValue:5 } },   // earn 1 pt/$1; 20 pts = $5 off
    performers:["Alex","Sam","Jordan"],
    staff:[{id:"e1",name:"Alex",pin:"1111"},{id:"e2",name:"Sam",pin:"2222"},{id:"e3",name:"Jordan",pin:"3333"}],   // clock in by PIN
    welcome:{ message:"Make someone's day today ✂️", specials:["Ask about the color special","New: keratin add-on"] },
    commission:{ pct:40 },              // 40% of service sales
    catalog:[
      {id:"s1", name:"Haircut", price:35, category:"service",  path:["chair"], performer:true},
      {id:"s2", name:"Color",   price:85, category:"service",  path:["chair"], performer:true},
      {id:"s3", name:"Shampoo", price:22, category:"retail",   path:[]},              // retail — no performer, no commission
      {id:"s4", name:"Gift card $25", price:25, category:"giftcard", path:[]}         // sold as a product; credits gift balance
    ],
    stations:[
      {id:"desk",   type:"central",    label:"Front Desk",  view:{money:true}},
      {id:"chair",  type:"production",  label:"Chair",      view:{money:false}},
      {id:"book",   type:"booking",    label:"Appointments", view:{}},
      {id:"clock",  type:"timeclock",  label:"Time Clock",  view:{}},
      {id:"office", type:"report",     label:"Back Office", view:{money:true}}
    ]
  }
};

/* Module registry: enabling a station of a type auto-enables its module (the module contract). */
const MODULES = {
  core:    { label:"Core (intake/checkout)", stationTypes:["intake","fulfillment","central"] },
  makers:  { label:"Production / kitchen",    stationTypes:["production"] },
  staging: { label:"Staging / rack",          stationTypes:["staging"] },
  board:   { label:"Status board",            stationTypes:["board"] },
  portal:  { label:"Customer tracker",        stationTypes:["tracker"] },
  office:  { label:"Commission / reports",    stationTypes:["report"] },
  detail:  { label:"Detail / itemize",        stationTypes:["detail"] },
  route:   { label:"Delivery route",          stationTypes:["route"] },
  clock:   { label:"Time clock",              stationTypes:["timeclock"] },
  booking: { label:"Appointments",            stationTypes:["booking"] },
  kds:     { label:"Kitchen display (bump)",  stationTypes:["kds"] },
  floor:   { label:"Floor / table plan",      stationTypes:["floor"] },
  schedule:{ label:"Staff scheduling",        stationTypes:["schedule"] },
  worker:  { label:"Worker portal",           stationTypes:["worker"] }
};
/* @module @station — works out which modules a shop has purely from its station types, so nobody switches modules on by hand */
function enabledModules(flow){ const types=new Set(flow.stations.map(s=>s.type)); return Object.keys(MODULES).filter(m=>MODULES[m].stationTypes.some(t=>types.has(t))); }
const STATUS_LABEL = { INPROGRESS:"In progress", READY:"Ready for pickup", PAID:"Ready for pickup", CLOSED:"Picked up" };
/* Config-driven NAMED LIFECYCLE STAGE for an order (e.g. Received → Detailing → Assembly → Racked → Ready → Picked up).
   Derives from the least-advanced incomplete line's current station, so the order reads as "where the slowest piece is."
   FLOW.lifecycle overrides the labels; FLOW.lifecycle.public overrides the customer-tracker phrasing. No trade code — pure config.
   Falls back to sensible defaults (station labels) when no lifecycle config is present, so every trade benefits. */
/* @order @station — names where an order is by its least advanced unfinished line; pub gives the customer tracker wording from the flow's lifecycle labels */
function stageOf(r, pub){
  const base = (FLOW.lifecycle) || {}; const L = (pub && base.public) ? Object.assign({}, base, base.public) : base;
  if(r.undetailed) return L.dropped || "Received — being itemized";
  if(r.status === "CLOSED") return L.done || "Picked up";
  if(r.deliveredAt) return "Delivered";
  if(r.status === "READY" || r.status === "PAID") return L.ready || "Ready for pickup";
  const inc = (r.lines||[]).filter(l => !lineComplete(l));
  if(!inc.length) return L.ready || "Ready for pickup";
  const started = (r.lines||[]).some(l => (l.stage||0) > 0 || lineComplete(l));
  if(!started) return L.received || "Received";
  let least = inc[0]; inc.forEach(l => { if((l.stage||0) < (least.stage||0)) least = l; });
  const stId = least.path[least.stage||0];
  const station = (FLOW.stations||[]).find(s => s.id === stId);
  return (L.byStation && L.byStation[stId]) || (station && (station.stageLabel || station.label)) || "In progress";
}

