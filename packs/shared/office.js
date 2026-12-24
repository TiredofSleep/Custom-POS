/* @office @sync @crm — the connection that makes the merchant book one book on every office computer */
/* ============================================================================================
   @office @crm @sync — THE OFFICE HUB CONNECTION (shared lib, unit A9): what makes the merchant book in book.js one book on every
   office computer. The hub is `node facts/server.js --office`; the facts are facts/modules/merchants.js; the engine
   (globalThis.CustomPOSFacts) is loaded from the hub's own /facts.bundle.js.

   How it runs:
     - crm.html connects once (hub address, this computer's name, its key). The key is kept in the engine's own store on
       this computer (IndexedDB), never in the book, a URL or a log. pipeline.html and reconcile.html then just work.
     - Every change is one fact, saved on this computer first and sent at once. With the hub out of reach it stays
       "waiting to send" and goes when the hub is back; nothing is lost.
     - After each sync the whole book is folded and kept as HubBook's hub copy, which every screen reads.
     - The engine allows ONE window per computer name. So the CRM (role "edit") holds the station only while its window is
       showing, the two reading screens (role "read") borrow it for a moment per sync, and whoever does not hold it
       follows the copy the other one writes (the browser's storage event).

   Browser only. Global HubOffice. Proof: tests/auction-office-hub.js (two computers, three screens, a real hub).
   ============================================================================================ */
(function (root) {
  "use strict";
  var PREFIX = "custompos-office-", EVERY = { edit: 2500, read: 4000 }, RETRY = 1000;
  var role = "read", changed = function () {}, timer = null, busy = false;
  var F = null, st = null, disk = null, remote = null, lastNo = null;       /* the engine, the open station, its store, the wire, the hub's last refusal */
  var state = { mode: "off", why: "", owed: 0 };                            /* off | connecting | on | offline | follow | refused */

  /* @office @identity — a hub address as typed, tidied: "self" is this page's own server, a bare host gets http:// */
  function tidyUrl(u) {
    u = String(u || "").trim().replace(/\/+$/, "");
    if (u === "self") return root.location.origin;
    return u && !/^https?:\/\//i.test(u) ? "http://" + u : u;
  }
  /* @office @render — change what the screen is told, and tell it */
  function say(mode, why) { state = { mode: mode, why: why || "", owed: st && !st.readOnly ? st.log.outbox(st.epoch).length : state.owed }; changed(state); }

  /* @office @startup — the engine, once: from the hub, or this site's own copy when the hub cannot be reached */
  function engine(url) {
    if (root.CustomPOSFacts) return Promise.resolve(root.CustomPOSFacts);
    var from = function (src) { return new Promise(function (ok, no) {
      var s = document.createElement("script"); s.src = src;
      s.onload = function () { root.CustomPOSFacts && root.CustomPOSFacts.merchants ? ok(root.CustomPOSFacts) : no(new Error("that hub's engine is too old for the merchant book")); };
      s.onerror = function () { no(new Error("the hub cannot be reached")); };
      document.head.appendChild(s);
    }); };
    return from(url + "/facts.bundle.js").catch(function () { return from("../../facts.bundle.js"); });
  }

  /* @office @storage — open this computer's station (its saved facts and key). False when another window holds it: this one follows. */
  function open(token) {
    var h = root.HubBook.hub();
    if (st) return Promise.resolve(true);
    if (!h) return Promise.resolve(false);
    return engine(h.url).then(function (eng) { F = eng; return F.browserStore.openBrowserStore(h.station, { prefix: PREFIX }); }).then(function (d) {
      var now = root.HubBook.hub();                                          /* disconnected, or opened by another round, while this one waited */
      if (st || !now || now.url !== h.url || now.station !== h.station) { d.close(); return !!st; }
      var s = F.station.makeStation({ id: h.station, persist: d });
      if (s.readOnly) { s.close(); d.close(); say("follow", "another window on this computer has the book open — make changes there"); return false; }
      if (token) s.setAccess(token);
      if (!s.accessToken) { s.close(); d.close(); say("refused", "this computer needs its key again"); return false; }
      var wire = F.http.httpHub(h.url);
      remote = { receive: wire.receive, pull: function (a, b, c, d2, e) { return wire.pull(a, b, c, d2, e).then(function (r) { lastNo = (r && r.refused) || null; return r; }); } };
      F.http.attach(s, remote); st = s; disk = d;
      return true;
    });
  }
  /* @office @storage — let the station go (window hidden or closing), so another window here can take it. What is unsent stays saved. */
  function release() {
    var s = st, d = disk; st = null; disk = null;
    if (s) { try { s.close(); } catch (e) {} }
    if (d) { try { d.close(); } catch (e) {} }
  }

  /* @office @fold — the book folded from this computer's facts, kept as the copy every screen reads (written only when it changed).
     False when this browser refused to store it: the changes are safe with the engine, but the screens show an older copy. */
  function keep() {
    var h = root.HubBook.hub(); if (!h || !st) return true;
    var v = F.merchants.fold(st.log.all()), next = { url: h.url, station: h.station, book: v.book, notes: v.notes };
    return JSON.stringify(next) === JSON.stringify(h) || root.HubBook.setHub(next);
  }

  /* @office @sync — one round: send what is owed, take what is new, keep the copy. Never throws; the state says how it went. */
  function sync() {
    var s = st; if (!s) return Promise.resolve();
    var landed = function (n) { return (s.inFlight && n > 0) ? new Promise(function (r) { setTimeout(r, 50); }).then(function () { return landed(n - 1); }) : null; };
    lastNo = null;
    return Promise.resolve(landed(100)).then(function () { return F.sync.homeAsync(s, remote); }).then(function (r) {
      if (s !== st) return;                                                  /* released while the answer was on its way: nothing was applied */
      if (s.readOnly) { release(); say("follow", "another window on this computer took over the book"); return; }
      var kept = keep();
      if (lastNo) say("refused", lastNo);
      else if (!r.pull.ok) say("offline", "the hub cannot be reached");
      else if (s.refusedOwed) say("refused", "the hub refused " + s.refusedOwed + " change(s) made here");
      else if (!kept) say("offline", "this browser's storage is full — the screens show an older copy");
      else say("on");
    }, function (e) { if (s === st) say("offline", String((e && e.message) || e)); });
  }

  /* @office @sync — the heartbeat: open if needed, sync, and (a reading screen) let the station go again */
  function beat() {
    if (timer) { clearTimeout(timer); timer = null; }
    if (busy || !root.HubBook.hub()) return Promise.resolve();
    if (document.visibilityState === "hidden") return Promise.resolve();     /* a hidden window holds nothing; visibilitychange starts it again */
    busy = true;
    return open().then(function (got) { return got ? sync() : null; }, function (e) { say("offline", String((e && e.message) || e)); }).then(function () {
      busy = false;
      if (role === "read" || document.visibilityState === "hidden") release();
      if (root.HubBook.hub() && !timer) timer = setTimeout(beat, state.mode === "follow" ? RETRY : EVERY[role]);
    });
  }

  /* @office @startup — a screen starts here: its role ("edit" may record, "read" only shows) and what to call when anything changes */
  function start(opts) {
    role = opts.role === "edit" ? "edit" : "read"; changed = opts.onChange || changed;
    root.addEventListener("storage", function (e) {
      if (e.key !== root.HubBook.HUB_KEY && e.key !== root.HubBook.KEY && e.key !== null) return;
      if (!root.HubBook.hub()) { release(); state = { mode: "off", why: "", owed: 0 }; }
      changed(state); if (state.mode === "off") beat();
    });
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") release(); else beat(); });
    root.addEventListener("pagehide", release);
    root.addEventListener("pageshow", function (e) { if (e.persisted) beat(); });
    if (root.HubBook.hub()) { say("connecting"); return beat(); }
    changed(state); return Promise.resolve();
  }

  /* @office @hub @permission — connect this computer: the hub is there, it is an OFFICE hub, and it knows this name with this key — each
     checked before anything is kept, so a mistyped key changes nothing. Rejects with words for a person. */
  function connect(url, station, token) {
    url = tidyUrl(url); station = String(station || "").trim(); token = String(token || "").trim();
    if (!url || !station) return Promise.reject(new Error("the hub address and this computer's name are both needed"));
    if (!token) return Promise.reject(new Error("this computer's key is needed (the hub gives each computer its own)"));
    var ask = function (path, body) {
      return fetch(url + path, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : undefined)
        .then(function (r) { return r.json(); }).catch(function () { throw new Error("no hub answered at " + url); });
    };
    return ask("/v2/health").then(function (j) {
      if (!j || !Array.isArray(j.modules) || j.modules.indexOf("merchants") < 0) throw new Error("that is not an office hub — start one with: node facts/server.js --office");
      return ask("/v2/receive", { station: station, token: token, events: [] });
    }).then(function (j) {
      if (j && j.refused) throw new Error("the hub refused this computer: " + j.refused);
      var h = root.HubBook.hub(); release();
      root.HubBook.setHub({ url: url, station: station, book: h && h.url === url ? h.book : [], notes: [] });
      say("connecting"); return open(token);
    }).then(function (got) { if (got) return sync(); }).then(function () { beat(); return state; });
  }
  /* @office — stop sharing on this computer: its own book is shown again. The hub keeps everything; unsent changes stay saved here. */
  function disconnect() { if (timer) { clearTimeout(timer); timer = null; } release(); root.HubBook.setHub(null); state = { mode: "off", why: "", owed: 0 }; changed(state); }

  /* @office @fact — record one change: saved here at once and shown, then sent. Throws in plain words when this window cannot. */
  function record(type, id, payload) {
    if (!st) throw new Error(state.mode === "follow" ? "another window on this computer has the book open — make changes there" : "the book is still opening — try again in a moment");
    payload.merchantId = id; st.record(type, id, payload, { actor: null });
    keep(); say(state.mode, state.why); sync();
  }

  /* @office @import — this browser's own merchants that are real (no demo) and not on the hub yet */
  function waiting() {
    var there = {}; root.HubBook.load().forEach(function (r) { there[r.id] = 1; });
    return root.HubBook.hub() ? root.HubBook.local().filter(function (r) { return r && r.id && !r.demo && !there[r.id]; }) : [];
  }
  /* @office @import — send them, their dates and history kept. One already on the hub is skipped, never written over. → how many went */
  function sendLocal() {
    if (!st) throw new Error("the book is not open in this window");
    var n = 0;
    waiting().forEach(function (r) {
      var facts = F.merchants.factsOf(r);
      facts.forEach(function (f) { st.record(f.type, f.key, f.payload, { actor: null, defer: true }); });
      if (facts.length) n++;
    });
    keep(); return sync().then(function () { return n; });
  }

  root.HubOffice = { start: start, connect: connect, disconnect: disconnect, record: record, waiting: waiting, sendLocal: sendLocal, syncNow: function () { return st ? sync() : beat(); }, state: function () { return state; } };
})(window);
