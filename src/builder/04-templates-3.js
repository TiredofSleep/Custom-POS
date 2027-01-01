/* @template @catalog — the starters, part 3 of 3: burgers, the restaurant, and the empty one; then the station types (src/builder/04-templates-3.js) */
  burgerborn: { flowId:"burgerborn", label:"Burger Born (burger joint)", topology:"hub-and-spoke", blurb:"A made-up burger-joint menu — grill · fry · shakes",
    branding:{ name:"Burger Born", brandColor:"#a3312a" },
    endpoints:{ customer:{persist:false}, payment:{tenders:["cash","card"], closeGate:"balanceLE0", tip:{presets:[15,18,20]}, split:true} },
    timer:{ mode:"aging", warnSec:360, badSec:720, label:"ticket" }, capacity:{ perOrderMins:6, max:15 }, kds:{warnSec:360,badSec:720},
    catalog:[
      // ---- BURGERS → grill ----
      {id:"house",name:"Born Burger",price:13,category:"burger",path:["grill"],
        modifiers:[{group:"Patty",required:true,options:[{name:"Single",price:0},{name:"Double",price:3}]}],
        addons:[{name:"Bacon",price:1.5},{name:"Extra cheese",price:1},{name:"Jalapeños",price:0.5},{name:"Grilled onions",price:0.5}],
        flags:["Allergy note"]},
      {id:"mushswiss",name:"Mushroom Swiss Burger",price:12.5,category:"burger",path:["grill"],addons:[{name:"Bacon",price:1.5}]},
      {id:"smokehouse",name:"Smokehouse Burger",price:12.5,category:"burger",path:["grill"]},
      {id:"spicy",name:"Spicy Pepper Burger",price:12.5,category:"burger",path:["grill"]},
      {id:"cheeseburger",name:"Cheeseburger",price:9,category:"burger",path:["grill"],
        modifiers:[{group:"Cheese",required:true,options:[{name:"American",price:0},{name:"Swiss",price:0},{name:"Cheddar",price:0},{name:"Pepper Jack",price:0}]}]},
      {id:"hamsteak",name:"Hamburger Steak Plate",price:13,category:"plate",path:["grill"]},
      {id:"grillchick",name:"Grilled Chicken Sandwich",price:10,category:"sandwich",path:["grill"]},
      // ---- FRIED APPS & PLATES → fry ----
      {id:"onionrings",name:"Onion Rings",price:6,category:"app",path:["fry"]},
      {id:"friedpickles",name:"Fried Pickles",price:6,category:"app",path:["fry"]},
      {id:"sweetfries",name:"Sweet Potato Fries",price:6,category:"app",path:["fry"]},
      {id:"mozzsticks",name:"Mozzarella Sticks",price:7,category:"app",path:["fry"]},
      {id:"friedmush",name:"Fried Mushrooms",price:6,category:"app",path:["fry"]},
      {id:"sampler",name:"Starter Sampler",price:9,category:"app",path:["fry"]},
      {id:"fishchips",name:"Fish & Chips",price:13,category:"plate",path:["fry"]},
      {id:"fries",name:"Fries",price:3,category:"side",path:["fry"]},
      // ---- SHAKES → shake bar ----
      {id:"shake",name:"Milkshake",price:5,category:"shake",path:["shakes"],
        modifiers:[{group:"Flavor",required:true,options:[{name:"Vanilla",price:0},{name:"Chocolate",price:0},{name:"Strawberry",price:0}]}]},
      // ---- DRINKS → handed over at the counter (no path) ----
      {id:"drink",name:"Fountain Drink",price:2.5,category:"drink",path:[]},
      {id:"tea",name:"Sweet Tea",price:2.5,category:"drink",path:[]},
      // ---- daily special with an 86 count ----
      {id:"special",name:"Blue Plate Special",price:10,category:"plate",path:["grill"],par:10}
    ],
    stations:[
      {id:"counter",type:"central",label:"Front Counter",view:{money:true}},
      {id:"grill",type:"production",label:"Grill",view:{money:false}},
      {id:"fry",type:"production",label:"Fry Station",view:{money:false}},
      {id:"shakes",type:"production",label:"Shake Bar",view:{money:false}},
      {id:"kds",type:"kds",label:"Kitchen Display",view:{money:false}},
      {id:"office",type:"report",label:"Office",view:{money:true}}
    ] },
  bistro: { flowId:"bistro", label:"Full-service restaurant", topology:"hub-and-spoke", blurb:"Dine-in — tables, floor plan, kitchen & bar",
    branding:{ name:"My Bistro", brandColor:"#7a1f2b" },
    endpoints:{ customer:{persist:false}, payment:{tenders:["cash","card"], closeGate:"balanceLE0", tip:{presets:[18,20,22]}, split:true}, coursing:true },
    courses:["Appetizers","Entrées","Desserts"],
    timer:{ mode:"aging", warnSec:600, badSec:1200, label:"ticket" }, kds:{warnSec:420,badSec:900},
    floor:{ label:"Dining Room", warnSec:900, sections:["Main","Patio","Bar"], tables:[
      {id:"t1",label:"1",seats:2,section:"Main"}, {id:"t2",label:"2",seats:2,section:"Main"}, {id:"t3",label:"3",seats:4,section:"Main"},
      {id:"t4",label:"4",seats:4,section:"Main"}, {id:"t5",label:"5",seats:6,section:"Main"},
      {id:"p1",label:"P1",seats:4,section:"Patio"}, {id:"p2",label:"P2",seats:4,section:"Patio"},
      {id:"b1",label:"B1",seats:1,section:"Bar"}, {id:"b2",label:"B2",seats:1,section:"Bar"}, {id:"b3",label:"B3",seats:1,section:"Bar"} ] },
    catalog:[
      {id:"cala",name:"Calamari",price:12,category:"app",path:["line"],course:1},
      {id:"wedge",name:"Wedge Salad",price:9,category:"salad",path:["cold"],course:1},
      {id:"steak",name:"Ribeye",price:34,category:"entree",path:["line"],course:2,modifiers:[{group:"Temp",required:true,options:[{name:"Rare",price:0},{name:"Med rare",price:0},{name:"Medium",price:0},{name:"Well",price:0}]}]},
      {id:"salmon",name:"Salmon",price:26,category:"entree",path:["line"],course:2},
      {id:"burger",name:"Bistro Burger",price:16,category:"entree",path:["line"],course:2},
      {id:"wine",name:"House Wine",price:11,category:"drink",path:["bar"],course:1},
      {id:"beer",name:"Draft Beer",price:7,category:"drink",path:["bar"],course:1},
      {id:"cake",name:"Chocolate Cake",price:10,category:"dessert",path:["cold"],course:3}
    ],
    stations:[
      {id:"floor",type:"floor",label:"Floor",view:{}},
      {id:"server",type:"central",label:"Server Station",view:{money:true}},
      {id:"line",type:"production",label:"Kitchen Line",view:{money:false}},
      {id:"cold",type:"production",label:"Cold Station",view:{money:false}},
      {id:"bar",type:"production",label:"Bar",view:{money:false}},
      {id:"kds",type:"kds",label:"Kitchen Display",view:{money:false}},
      {id:"office",type:"report",label:"Office",view:{money:true}}
    ] },
  blank: { flowId:"blank", label:"Start from scratch", topology:"linear", blurb:"A blank slate — add your own items, stations & rules",
    branding:{ name:"My Business", brandColor:"#1f6feb" },
    endpoints:{ customer:{persist:true}, payment:{tenders:["cash","card"], closeGate:"balanceLE0", split:true }, tax:{rate:0}, discounts:true },
    catalog:[],
    stations:[ {id:"reg",type:"central",label:"Register",view:{money:true}}, {id:"office",type:"report",label:"Office",view:{money:true}} ] }
};
const STATION_TYPES = [
  ["intake","Intake — starts orders"], ["central","Counter — starts & finishes"], ["production","Work station — items pass through"],
  ["staging","Staging / rack — hold until ready"], ["fulfillment","Checkout — finishes orders"],
  ["board","Status board (view only)"], ["tracker","Customer tracker (sanitized)"], ["report","Reports / Z-report / refunds"],
  ["timeclock","Time clock (staff PIN in/out)"], ["booking","Appointments (book & check in)"],
  ["kds","Kitchen display (bump tickets)"], ["floor","Floor / table plan (dine-in)"],
  ["schedule","Staff scheduling (weekly grid)"], ["worker","Worker portal (staff self-service)"]
];
const PATH_TYPES = ["production","staging"];   // the station types an item can flow THROUGH

