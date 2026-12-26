# Getting found — the discoverability playbook for custompos.org

> The second half of the mission: *"then figure out how to help people find us."* This is the honest plan.
> **The on-page SEO is already done and good.** The needle now moves on OFF-page things — a launch, a few
> backlinks, the GitHub repo's own reach, and time. This file separates what is DONE from the handful of
> things only **you** (Brayden) can do, and gives you ready-to-post drafts so it's copy-paste, not homework.

## The honest truth about "help people find us"
Nobody types a brand they've never heard of. Discovery for a free tool like this comes from three places, in
order of how much they actually move traffic:

1. **A launch on a place developers and small-business owners already read** (Hacker News, a few subreddits,
   Indie Hackers). One good launch beats a month of SEO tuning — it brings real visitors *today* and, more
   importantly, the **backlinks** that make Google trust the site for everything else.
2. **The GitHub repo itself.** `custompos` on GitHub is a front door Google ranks and developers browse.
   Topics, a sharp description, and stars are its version of SEO.
3. **Search (SEO).** This is the long game. It's already set up correctly (below). It pays off over *months*,
   and it pays off **faster** once #1 and #2 give Google reasons to trust the domain.

⚠️ **A caution carried over from [ESTATE-INVENTORY.md](../ESTATE-INVENTORY.md):** when you check whether this
is working, quote **content actually served**, not raw request counts — most raw hits are bots. And three
traffic sources measure three different windows; don't quote them side by side as if they matched.

---

## ✅ DONE (this session and before) — no action needed
- **On-page SEO is thorough.** Every page has a real `<title>`, meta description, keyword set, canonical URL,
  Open Graph + Twitter cards, and `theme-color`. The home page and all the trade pages carry **JSON-LD
  structured data** (`SoftwareApplication` + `FAQPage` + `WebSite`) — it helps search engines
  read the page; Google decides what to show from it.
- **`robots.txt`** allows everything and points at the sitemap. ✔
- **`sitemap.xml`** — *fixed this session:* it used to list a page that no longer exists (`app.html`, removed
  when the toy demo was retired) and carried stale July dates. Now it lists only real pages, dated today. A
  sitemap that points at a dead page is a small credibility ding with crawlers; it's clean now.
- **Google Search Console verification tag** is already in the home page (`google-site-verification`), so the
  property is claimable/claimed.
- **The trade pages target real high-intent searches** — e.g. the dry-cleaner page is built around
  *"SPOT alternative"* and *"free dry cleaner POS software,"* which is exactly what a shop owner types.
- **2026-10-10: a page for the real one — [`single-pc.html`](../single-pc.html).** The Single-PC Edition (the origin
  shop's own POS, one file for one computer) gets its own front door aimed at *"free offline dry cleaner POS"* and
  *"single computer POS"*: title, description, canonical, Open Graph/Twitter, `SoftwareApplication` +
  `BreadcrumbList` + `FAQPage` structured data (the FAQ markup is the visible FAQ word for word — a test checks it),
  a "Try it in your browser" and a "Download the file" button. Linked from the home page (nav, a card, the footer),
  the dry-cleaner page, and every trade page's footer; in the sitemap. The app file itself is deliberately **not** in
  the sitemap — the landing page is the thing to rank. **After it is pushed:** Search Console → URL Inspection →
  `https://custompos.org/single-pc.html` → Request indexing, and resubmit `sitemap.xml`.
- **2026-12-24: a way to reach a person — [`contact.html`](../contact.html).** Until now no page gave an address. The form
  writes an email in the visitor's own email app, so there is no form service and nothing is stored. It is linked from the
  home page, the trade pages and the Single-PC page, and it is in the sitemap. It names no processor and quotes no rate: a
  referral partner does not set prices, and the quote comes from the processor. **After it is pushed:** Search Console →
  URL Inspection → `https://custompos.org/contact.html` → Request indexing.
- **2026-12-24: pages that answer the question.** The dry-cleaner page was a few hundred words that could have been about any shop. It now
  walks through an order, covers moving over from another system, and says what customPOS cannot do. A **laundromat** page is new: the
  starter existed, but nobody could find it. Titles fit in a search result (60 characters, 160 for descriptions).
- **The same day: false promises came off.** The trade pages said customPOS texts customers by itself, does account statements and layaway,
  and lets customers check an order from home. It does none of these. `tests/trade-pages.js` fails if they come back.
- **2026-12-26: a page for the whole system — [`dry-cleaning-software.html`](../dry-cleaning-software.html).** The origin shop's current
  system is public now as [dry-cleaner-pos](https://github.com/TiredofSleep/dry-cleaner-pos): several counters, a plant, a route. The page
  answers *"dry cleaning software"* and *"open source dry cleaning software"*; [`dry-cleaner.html`](../dry-cleaner.html) keeps *"dry cleaner
  POS"* and *"SPOT alternative"*, so the two do not compete. It has a table that says which free version fits which shop. Searched the same
  day: no other free, open-source system for a dry cleaner comes up near the top. **After it is live:** Search Console → URL Inspection →
  `https://custompos.org/dry-cleaning-software.html` → Request indexing.
- **Search Console, Bing and the GitHub "About" box** are set up. Nothing to do there.

### What people find today (searched 2026-12-24)
- *"free dry cleaner POS, SPOT alternative"* brings up directory pages (SourceForge, Capterra, G2, GetApp) and paid products. **No free,
  open-source cleaner POS shows up.** That is the opening, and why the directory listings come first.
- *"free POS, no monthly fee"* belongs to Square, NerdWallet and the big review sites. Do not chase it.
- Searching for *custompos.org* finds the site. Searching for the name alone also finds two unrelated projects called CustomPOS.

---

## 👉 What only you can do
[LAUNCH-KIT.md](LAUNCH-KIT.md) has the short list, in order, with the listing text and what each site allows. The older drafts that lived
here were removed: they were out of date, and some places no longer accept AI-written posts.

---

## What I did NOT do (and why)
- **No keyword stuffing or doorway pages.** The on-page work is already at the point of diminishing returns;
  more meta tags don't move rankings. Backlinks and a launch do.
- **No paid ads.** Not worth it for a free tool with no revenue to recover the spend; the launch venues above
  are free and better-targeted.
- **Nothing that overclaims.** "Free POS" is a scam-heavy search term; *being the
  real operator who runs it* is the one thing that cuts through, so the whole strategy leans on it.

## How to tell if it's working (without fooling yourself)
- **Search Console** (not raw logs) is the honest source for search traffic: impressions and clicks per query,
  which pages, which terms. Check it ~weekly.
- **GitHub stars/traffic** (Insights → Traffic) shows referrers and clones — that's your launch's echo.
- Remember the estate caution: **content served, not request count**; and don't compare two sources measured
  over different windows.
