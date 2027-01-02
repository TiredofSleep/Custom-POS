/* @website @seo @build — writes the public page for each trade; add a trade to the list and run it again */
/* gen-landing.js — generate per-trade SEO landing pages into the repo root.
   Run: node tools/gen-landing.js   (also run by the Pages workflow so they stay fresh)
   Each page targets "<trade> POS" search intent and links straight into the builder
   pre-loaded with that trade's template (builder.html?trade=<tmpl>). Data-driven:
   add a trade to TRADES and re-run to publish a new landing page. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const OG = 'https://custompos.org/og.png';
const ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%231f6feb'/%3E%3Crect x='9' y='9' width='14' height='14' rx='3' fill='white'/%3E%3C/svg%3E";

const TRADES = [
  { slug:'restaurant', tmpl:'bistro', name:'Restaurant', h1:'Restaurant POS',
    title:'Free Restaurant POS Software',
    kw:'restaurant POS, free restaurant POS software, restaurant point of sale, POS for restaurants, table service POS, kitchen display system, KDS, split check POS',
    desc:'A free restaurant POS you download and own: floor plan, courses, kitchen display, split checks and tips. No subscription. Works offline in a browser.',
    sub:'A point-of-sale built for dine-in service — floor plan, coursing, kitchen display, split checks and tips — that you download and own. No subscription, no per-terminal fees.',
    feats:[['Floor plan & tables','Seat guests, track tables by section, watch turn times at a glance.'],
      ['Coursing & KDS','Fire apps, entrées and desserts in order; tickets bump on the kitchen display.'],
      ['Split the check','Evenly or by item, mixed tenders, with tip presets built in.'],
      ['Auto kitchen routing','One order fans out to the line, cold station and bar on its own.'],
      ['Tips pooled fairly','Split by hours worked and transparent to the whole team.'],
      ['Close with confidence','Z-report, labor %, and a cash-drawer count every night.']],
    demo:{ href:'restaurant-demo.html', line:'Busy place, many screens? We are building a bigger one for you:', big:'Try the practice restaurant', h2:'A bigger system, for a busy restaurant',
      p:['What you download here is one simple file. We are also building a second, larger restaurant POS: counter, server\'s phone, kitchen screen, guest\'s phone and office, all sharing one live record on a small server of your own. Guests can order and pay from their phones, and it has a floor plan, staff schedule, stock, recipes and tip sharing. Your menu comes in from a text or a spreadsheet, drinks can have a tax and an ID check of their own, and it sells and takes gift cards.',
        'Try the whole thing in your browser, with a made-up restaurant. No sign-up and no card. It is still being built, and no real card reader has been tried with it yet.'] } },
  { slug:'retail', tmpl:'retail', name:'Retail Store', h1:'Retail POS',
    title:'Free Retail POS Software',
    kw:'retail POS, free retail POS software, retail point of sale, POS for small retail, inventory POS, barcode POS, gift card POS',
    desc:'A free retail POS you download and own: barcode scan, stock counts, gift cards, discounts and loyalty. No monthly fee. Works offline in a browser.',
    sub:'Ring up stock fast, scan barcodes, track inventory, sell gift cards and reward regulars — in a POS you download once and own forever. No monthly fee.',
    feats:[['Scan & sell','Barcode scan and instant search for big catalogs.'],
      ['Live inventory','Stock counts, low/out flags and reorder points.'],
      ['Gift cards & loyalty','Sell gift cards and reward repeat customers automatically.'],
      ['Discounts','Percent or dollar off, right at the register.'],
      ['House accounts','Switch them on in the builder to let trusted customers run a tab and pay later.'],
      ['Own your data','Everything on your machine, exportable any time.']] },
  { slug:'salon', tmpl:'salon', name:'Salon & Spa', h1:'Salon POS',
    title:'Free Salon & Spa POS Software',
    kw:'salon POS, free salon POS software, spa POS, salon point of sale, appointment POS, commission POS, tip POS, booking software',
    desc:'A free salon and spa POS you download and own: appointments, stylist commission, tips, time clock and schedule. No subscription. Works offline.',
    sub:'Book appointments, check clients in, pay out commission and tips, and run the front desk — in a salon POS you download and own. No subscription, ever.',
    feats:[['Appointments','Book and check in clients, keep the chair full.'],
      ['Commission by stylist','Service sales for each stylist and commission, worked out on the report.'],
      ['Tips made easy','Preset tips, pooled fairly by hours worked.'],
      ['Time clock & schedule','PIN clock-in, a weekly grid, and a worker portal.'],
      ['Client profiles','Remember "the usual" and reward loyalty.'],
      ['Retail too','Sell product alongside services from one register.']] },
  { slug:'repair-shop', tmpl:'repair', name:'Repair Shop', h1:'Repair Shop POS',
    title:'Free Repair Shop POS Software',
    kw:'repair shop POS, free repair POS software, phone repair POS, computer repair POS, repair point of sale, ticketing POS, deposit POS',
    desc:'A free repair shop POS you download and own: intake, quotes, deposits, a job board and a ready shelf. No subscription. Works offline in a browser.',
    sub:'Take intakes, quote and collect a deposit, move jobs from bench to ready, and see what is waiting — in a repair POS you download and own.',
    feats:[['Intake to ready','Diagnose → repair → ready shelf, tracked on a job board.'],
      ['Quotes & deposits','Estimate the job and collect a deposit up front.'],
      ['Ready messages','Writes the "it is ready" text for each job. Send it from your own phone, or set up a server and Twilio to send it.'],
      ['Waivers & flags','Mark a job with a data-loss waiver or a condition note at intake.'],
      ['Job board','See every open ticket and how long it has been in shop.'],
      ['Own it forever','One file, your data, no lock-in or monthly bill.']] },
  { slug:'dry-cleaner', tmpl:'cleaner', name:'Dry Cleaner', h1:'Dry Cleaner POS',
    title:'Free Dry Cleaner POS, a SPOT Alternative',
    desc:'A free dry cleaning POS from a working two-store cleaner. Tag, assemble, rack and pick up, with promise dates and house accounts. No subscription.',
    kw:'dry cleaner POS, free dry cleaning POS software, laundry POS, dry cleaning point of sale, garment tracking POS, SPOT alternative, wet cleaning POS',
    sub:'Take in an order, tag it, assemble it, rack it and hand it back, with promise dates and house accounts. Made by people who run a two-store cleaner, and free to download and keep.',
    feats:[['Tag → assemble → rack','Every order moves through your real steps, and the board shows where each one is.'],
      ['Promise dates','Each order counts down to its ready date and turns red when it is late.'],
      ['House accounts','Put an order on a customer\'s account and record the payment later.'],
      ['Stains, damage & starch','Note a stain or damage at intake, and pick the starch for every shirt.'],
      ['Ready messages','Writes the "your order is ready" text for each order. Send it from your own phone, or set up a server and Twilio to send it.'],
      ['Made by a working cleaner','It grew out of the first system our own two-store wet cleaner built and ran on.']],
    steps:{ h2:'How an order moves through it', items:[
      ['Front counter','Find the customer by phone, tap in the pieces, and note stains, damage and starch.'],
      ['Detail and tag','The crew sees what came in and checks each piece.'],
      ['Assembly','Pieces come back together, and the order waits here until someone marks it complete.'],
      ['Rack','A short checklist (piece count, spots) before it is marked ready.'],
      ['Pickup','Take cash, run the card on your own machine and record it, or put it on the account.'],
      ['Close','The day\'s sales, the drawer count and what is still owed, on one page.']] },
    more:{ h2:'Coming from SPOT or another cleaner system?', ps:[
      'The builder can bring in your <b>price list, customers and staff</b> from a spreadsheet file (CSV). If your current system can export one, it matches the columns for you and lets you check them before anything is saved. Past orders and garment history do not come across, so finish open orders on the old system.',
      'Try it beside what you use now before you switch. Run a few real tickets through both, see what you miss, and only then decide.',
      'Run a plant with a drop store and a route? Look at the <a href="dry-cleaning-software.html">free dry cleaning software for several computers</a> first. To design your own instead, start the builder from the <a href="builder.html?trade=ozark">full-plant version</a>, with garment tags, bags, printed tickets, two stores and a route.'] },
    /* the origin app itself, runnable: a cleaner can skip the builder and run the real one on one PC */
    extra:{ h2:'Or run the real one, on one computer',
      p:'The point of sale that ran a two-store wet cleaner from June to September 2026 is now a free, single file: the <b>Single-PC Edition</b>. Download it, double-click it, and run a one-counter shop — drop-off to pickup, house accounts, cash drawers, payroll. No server, no account, no internet. Texting, a connected card reader and sharing across computers need a server, so that edition hides them and says so.',
      href:'single-pc.html', cta:'See the Single-PC Edition' },
    faq:[
      ['Is it a real replacement for SPOT?','For a small shop with one counter, it can be. For a busy plant, several stores or a route, use dry-cleaner-pos instead, the free version of the system our own cleaner runs on today. The list above says what this one is missing. customPOS is independent and has no connection to SPOT or Xplor.'],
      ['Can I bring my customers and prices with me?','Yes, if your current system can export them to a spreadsheet file (CSV). The builder brings in your price list, customers and staff. Past orders do not come across.'],
      ['Does it work for wet cleaning and wash and fold?','Yes. The steps are the same, and you name the services and set the prices. For a shop that is mostly wash and fold by the pound, the laundromat version is a closer start.'],
      ['What do I need to run it?','A computer or tablet with Chrome. Everything is one file that opens in the browser. A receipt printer is optional.'],
      ['Who made it?','People who run a two-store wet cleaner in Arkansas. They built their own system instead of renting one, and customPOS grew out of it.']] },
  { slug:'laundromat', tmpl:'laundromat', name:'Laundromat', h1:'Laundromat & Wash-and-Fold POS',
    title:'Free Laundromat POS for Wash and Fold',
    desc:'A free laundromat POS for wash and fold by the pound, self-serve loads and soap sales. Ready-by times and an order board. No monthly fee. Works offline.',
    kw:'laundromat POS, free laundromat POS software, wash and fold POS, wash dry fold software, laundry by the pound POS, drop-off laundry software',
    sub:'Price drop-off laundry by the pound, ring up self-serve loads and soap, and see every bag that is due back today. Download it once and keep it, with no monthly fee.',
    feats:[['By the pound','Type the weight from your scale and it works out the price.'],
      ['Self-serve and soap','Ring up washes, dryers, detergent and anything else at the same counter.'],
      ['Ready-by times','Every drop-off counts down to when you promised it, and turns red when it is late.'],
      ['Order board','See what is waiting, what is being washed and what is ready.'],
      ['Customers','Look up a regular by phone number and ring up "the usual" in a tap.'],
      ['Know what you kept','Add what a pound costs you, and the report shows profit as well as sales.']],
    steps:{ h2:'How a drop-off moves through it', items:[
      ['Counter','Find the customer by phone, weigh the bag, and type in the pounds.'],
      ['Wash & Fold','The order waits on the work screen until someone marks it done.'],
      ['Ready','The board shows it as ready, and the POS writes the message to send.'],
      ['Pickup','Take cash, or run the card on your own machine and record it.'],
      ['Close','The day\'s sales, the drawer count and what each service brought in.']] },
    more:{ h2:'What it leaves to you', ps:[
      'It is a counter system. It does not start washers, read coin boxes or connect to laundry cards, so ring up self-serve loads only if people pay at the counter.',
      'It does not read a scale. You weigh the bag and type the number.',
      'Doing shirts, pressing or alterations too? The <a href="dry-cleaner.html">dry cleaner version</a> adds tagging, assembly and a rack. With several counters or a route, see the free <a href="dry-cleaning-software.html">dry cleaning software</a>.'] },
    faq:[
      ['Can I change the price per pound?','Yes. The starting prices are only examples. Set your own prices, services and ready-by time in the builder before you download.'],
      ['Does it work if the internet goes out?','Yes. It runs from your own computer, so you can keep taking in laundry and cash. You would need the internet only for things outside it, like your card machine.'],
      ['Is there a minimum charge for small bags?','Not built in yet. You can add a "minimum wash and fold" item at a set price and use that for small bags.'],
      ['What do I need to run it?','A computer or tablet with Chrome, and the scale you already use. Everything is one file that opens in the browser.'],
      ['How is it free?','The software costs nothing and there is no paid version. If you ask us to introduce you to our card-processing partner and you sign up with them, they pay us a share of what they earn. That is optional.']] },
  { slug:'jewelry', tmpl:'retail', name:'Jewelry Store', h1:'Jewelry Store POS',
    title:'Free Jewelry Store POS Software',
    kw:'jewelry POS, free jewelry store POS software, jewelry point of sale, jeweler POS, high-value inventory POS',
    desc:'A free jewelry store POS you download and own: barcode scan, stock counts, customer profiles, gift cards and loyalty. No subscription. Works offline.',
    sub:'Sell high-value pieces, scan each item, keep count of stock, and remember your best customers — in a jewelry POS you download and own. No subscription.',
    feats:[['Scan & sell','Find a piece by barcode or name and ring it up.'],
      ['Live inventory','Stock counts, low and out flags, and reorder points.'],
      ['Repairs too','Taking in repairs? Start from the <a href="repair-shop.html">repair shop POS</a> instead: quotes, deposits and a ready shelf.'],
      ['Customer profiles','Remember who bought what, and ring up "the usual" in a tap.'],
      ['Gift cards & loyalty','Sell gift cards and reward loyal buyers.'],
      ['Your data stays yours','Kept on your own computer, and you can save a copy any time.']] },
];

/* @website @seo — the search-engine copy of the questions a page shows on screen; empty when it shows none */
function faqLd(t){
  return t.faq ? [{ "@context":"https://schema.org","@type":"FAQPage",
    "mainEntity":t.faq.map(q=>({ "@type":"Question","name":q[0],"acceptedAnswer":{ "@type":"Answer","text":q[1] } })) }] : [];
}

/* @website @seo — what search engines read about one trade's page */
function ld(t){
  return JSON.stringify([
    { "@context":"https://schema.org","@type":"SoftwareApplication",
      "name":"customPOS — "+t.h1,"applicationCategory":"BusinessApplication",
      "applicationSubCategory":t.name+" point-of-sale software",
      "operatingSystem":"Web browser (Chrome, Windows, macOS, Linux, Android, iOS)",
      "url":"https://custompos.org/"+t.slug+".html","downloadUrl":"https://custompos.org/app.html",
      "description":t.desc,"license":"https://opensource.org/licenses/MIT","isAccessibleForFree":true,
      "offers":{"@type":"Offer","price":"0","priceCurrency":"USD"},
      "featureList":t.feats.map(f=>f[0]),
      "publisher":{"@type":"Organization","name":"customPOS","url":"https://custompos.org/"} },
    { "@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[
      {"@type":"ListItem","position":1,"name":"customPOS","item":"https://custompos.org/"},
      {"@type":"ListItem","position":2,"name":t.h1,"item":"https://custompos.org/"+t.slug+".html"} ] }
  ].concat(faqLd(t)));
}

const CSS = `*{box-sizing:border-box}body{margin:0;font:16px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:var(--ink);background:var(--bg)}
:root{--brand:#1f6feb;--bg:#0f1115;--card:#1b1f28;--line:#272b33;--ink:#e6e9ef;--dim:#9aa4b2}
@media(prefers-color-scheme:light){:root{--bg:#f6f8fb;--card:#fff;--line:#e3e8ef;--ink:#12161d;--dim:#5b6675}}
a{color:var(--brand);text-decoration:none}a:hover{text-decoration:underline}
.wrap{max-width:1000px;margin:0 auto;padding:0 20px}
header.nav{position:sticky;top:0;z-index:10;backdrop-filter:blur(8px);background:color-mix(in srgb,var(--bg) 82%,transparent);border-bottom:1px solid var(--line)}
header.nav .wrap{display:flex;align-items:center;gap:14px;height:56px}header.nav a{white-space:nowrap}
@media(max-width:430px){header.nav .btn{padding:8px 12px}header.nav a[href="pos.html"]{display:none}}
.brand{font-weight:800;letter-spacing:-.02em;font-size:18px}.brand .dot{display:inline-block;width:11px;height:11px;border-radius:3px;background:var(--brand);margin-right:8px}
.spacer{flex:1}
.btn{display:inline-block;padding:11px 18px;border-radius:10px;border:1px solid var(--line);font-weight:600;cursor:pointer;background:var(--card);color:var(--ink)}
.btn.primary{background:var(--brand);border-color:var(--brand);color:#fff}.btn.big{padding:15px 26px;font-size:17px}
.hero{padding:64px 0 34px;text-align:center}
.hero h1{font-size:clamp(32px,6vw,52px);line-height:1.06;letter-spacing:-.03em;margin:0 0 16px}
.hero h1 .g{background:linear-gradient(90deg,var(--brand),#7aa2ff);-webkit-background-clip:text;background-clip:text;color:transparent}
.hero p{font-size:clamp(17px,2.5vw,20px);color:var(--dim);max-width:660px;margin:0 auto 26px}
.cta{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}
.tag{display:inline-block;font-size:12.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#2ea043;margin-bottom:14px}
section{padding:46px 0;border-top:1px solid var(--line)}
section h2{font-size:clamp(23px,4vw,31px);letter-spacing:-.02em;margin:0 0 22px;text-align:center}
.grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(260px,1fr))}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:20px}
.card h3{margin:0 0 6px;font-size:16.5px}.card p{margin:0;color:var(--dim);font-size:14.5px}
.pill{display:inline-block;font-size:13px;color:var(--dim);border:1px solid var(--line);border-radius:999px;padding:5px 13px;margin:4px}
.free{text-align:center;color:var(--dim);max-width:640px;margin:0 auto}
.prose{max-width:720px;margin:0 auto}.prose p{margin:0 0 14px}.prose ul{margin:0;padding-left:22px}.prose li,.steps li{margin:0 0 10px}
.steps{max-width:720px;margin:0 auto;padding-left:24px}
details{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px 18px;margin:0 0 10px}summary{cursor:pointer;font-weight:600}details p{margin:10px 0 0;color:var(--dim)}
footer{padding:40px 0 60px;border-top:1px solid var(--line);color:var(--dim);font-size:14px;text-align:center}`;

/* @render — one optional trade-specific section (t.extra), placed after the feature grid; empty when a trade has none */
function extraSection(t){
  if(!t.extra) return '';
  const e = t.extra;
  return `
<section><div class="wrap">
  <h2>${e.h2}</h2>
  <p class="free">${e.p}</p>
  <div class="cta" style="margin-top:20px"><a class="btn primary" href="${e.href}">${e.cta}</a></div>
</div></section>
`;
}

/* what customPOS cannot do yet, the same on every trade page: nobody should find these out after downloading */
const LIMITS = [
  ['Cards','You run cards on your own card machine, and customPOS records the sale. It does not charge the card.'],
  ['Texts','It writes the message, and you send it from your own phone. To have ready texts go out by themselves, you need a small server and a Twilio account. That part is new and has not run in a real shop yet.'],
  ['Online lookup','Customers cannot check an order from home.'],
  ['More than one computer','One computer needs nothing else. Sharing between several needs a small server that you run.'],
  ['Backups','Your data lives on your own computer. Save a backup copy often, and keep it somewhere else.'] ];

/* @render @demo — a trade's own practice page, with what stands behind it; empty when it has none */
function demoSection(t){ return t.demo ? `
<section><div class="wrap">
  <h2>${t.demo.h2}</h2>
  <div class="prose">${t.demo.p.map(x=>`<p>${x}</p>`).join('')}</div>
  <div class="cta"><a class="btn primary" href="${t.demo.href}">${t.demo.big}</a></div>
</div></section>
` : ''; }
/* @render — the numbered walk-through of an order; empty when a trade has none */
function stepsSection(t){
  if(!t.steps) return '';
  return `
<section><div class="wrap">
  <h2>${t.steps.h2}</h2>
  <ol class="steps">${t.steps.items.map(s=>`<li><b>${s[0]}.</b> ${s[1]}</li>`).join('')}</ol>
</div></section>
`;
}

/* @render — a trade's own plain paragraphs (switching over, what is left to the owner); empty when it has none */
function moreSection(t){
  if(!t.more) return '';
  return `
<section><div class="wrap">
  <h2>${t.more.h2}</h2>
  <div class="prose">${t.more.ps.map(p=>`<p>${p}</p>`).join('')}</div>
</div></section>
`;
}

/* @render — the questions and answers on the page; the search-engine copy is made from the same list */
function faqSection(t){
  if(!t.faq) return '';
  return `
<section><div class="wrap">
  <h2>Questions people ask</h2>
  <div class="prose">${t.faq.map(q=>`<details><summary>${q[0]}</summary><p>${q[1]}</p></details>`).join('')}</div>
</div></section>
`;
}

/* @website @render — one trade's whole page */
function page(t){
  const esc = s => s.replace(/&/g,'&amp;');
  const feats = t.feats.map(f=>`<div class="card"><h3>${f[0]}</h3><p>${f[1]}</p></div>`).join('\n    ');
  const others = TRADES.filter(x=>x.slug!==t.slug).map(x=>`<a class="pill" href="${x.slug}.html">${x.name}</a>`).join('');
  return `<!doctype html>
<!-- @website @seo — the public page for one trade (${t.name}), opening the builder with that trade loaded; written by tools/gen-landing.js, so edit it there -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.title)} | customPOS</title>
<meta name="description" content="${t.desc}">
<meta name="keywords" content="${t.kw}, free POS, open source POS, no subscription POS, own your POS">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<link rel="canonical" href="https://custompos.org/${t.slug}.html">
<meta name="theme-color" content="#1f6feb">
<link rel="icon" href="${ICON}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="customPOS">
<meta property="og:url" content="https://custompos.org/${t.slug}.html">
<meta property="og:title" content="${esc(t.title)} | customPOS">
<meta property="og:description" content="${t.desc}">
<meta property="og:image" content="${OG}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(t.title)} | customPOS">
<meta name="twitter:description" content="${t.desc}">
<meta name="twitter:image" content="${OG}">
<script type="application/ld+json">${ld(t)}</script>
<style>${CSS}</style>
</head>
<body>
<header class="nav"><div class="wrap">
  <a class="brand" href="/"><span class="dot"></span>customPOS</a>
  <span class="spacer"></span>
  <a href="pos.html">Live demo</a>
  <a class="btn primary" href="builder.html?trade=${t.tmpl}">Build yours</a>
</div></header>

<div class="wrap">
  <div class="hero">
    <div class="tag">Free · open source · yours to keep</div>
    <h1>${esc(t.h1)} that's <span class="g">free and yours to keep</span></h1>
    <p>${t.sub}</p>
    <div class="cta">
      <a class="btn primary big" href="builder.html?trade=${t.tmpl}">Build my ${t.name} POS</a>
      <a class="btn big" href="pos.html">See the live demo</a>
    </div>${t.demo?`
    <p style="margin-top:18px">${t.demo.line} <a href="${t.demo.href}">${t.demo.big}</a>.</p>`:''}
  </div>
</div>

<section><div class="wrap">
  <h2>Built for a ${t.name.toLowerCase()}</h2>
  <div class="grid">
    ${feats}
  </div>
</div></section>
${stepsSection(t)}
<section><div class="wrap">
  <h2>What it does not do yet</h2>
  <div class="prose"><ul>${LIMITS.map(l=>`<li><b>${l[0]}.</b> ${l[1]}</li>`).join('')}</ul></div>
</div></section>
${demoSection(t)}${moreSection(t)}${extraSection(t)}${faqSection(t)}
<section><div class="wrap">
  <h2>Free software, forever</h2>
  <p class="free">The software is <b>$0</b> — no subscription, no per-terminal fee, no upsell. Download one self-contained file, run it in any browser, and it keeps working even offline. It was built with AI and runs without it: there is no AI in the program. The one way we earn: if you ask us to introduce you to our card-processing partner and you sign up with them, they pay us a share of what they earn. That is optional. <a href="contact.html">Ask us anything →</a></p>
</div></section>

<section><div class="wrap" style="text-align:center">
  <h2>Ready to own your ${t.name.toLowerCase()} POS?</h2>
  <div class="cta"><a class="btn primary big" href="builder.html?trade=${t.tmpl}">Build my ${t.name} POS</a><a class="btn big" href="pos.html">Try the demo first</a></div>
  <div style="margin-top:26px">Other trades: ${others}</div>
</div></section>

<footer><div class="wrap">
  <p>customPOS — a free, open-source POS builder for any business. MIT-licensed.</p>
  <p style="margin-top:6px"><a href="/">Home</a> · <a href="builder.html?guided">Guided setup</a> · <a href="single-pc.html">Single-PC POS (one file)</a> · <a href="dry-cleaning-software.html">Dry cleaning software</a> · <a href="online-store.html">Online store</a> · <a href="auction-software.html">Auction software</a> · <a href="built-with-claude.html">Built with Claude</a> · <a href="contact.html">Contact</a> · <a href="https://github.com/TiredofSleep/Custom-POS">Source on GitHub</a></p>
</div></footer>
</body>
</html>
`;
}

if (require.main === module) {
  for(const t of TRADES) fs.writeFileSync(path.join(ROOT, t.slug+'.html'), page(t));
  console.log('generated landing pages:', TRADES.map(t=>t.slug+'.html').join(', '));
}
module.exports = { TRADES, page };
