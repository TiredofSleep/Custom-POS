/* @crm @storage — the merchant book the three office screens read: this browser's own, or the office hub's last copy; neither ever overwrites the other */
/* ============================================================================================
   @book @crm @storage — the merchant book (shared lib, unit A8): ONE source of truth for the acquisition screens. The CRM (crm.html)
   edits the book; the pipeline (pipeline.html) and the settlement reconciliation (reconcile.html) READ it, so the
   three screens are one system instead of three demo arrays. The book is a plain list of lead.js-shaped records.

   Two books can sit in one browser, under two keys, and neither ever overwrites the other:
     - this browser's OWN book (KEY), for one computer with no hub;
     - the last copy of the OFFICE HUB's book (HUB_KEY), present only while this browser is connected to one
       (packs/shared/office.js writes it after every sync). While it is there it is the book the screens read, and
       save() writes nothing: a shared book is changed on the hub, one fact at a time, never by saving a whole list.

   Deliberately tiny and FORGIVING: a missing, empty, or corrupt store reads as an empty book (never throws), so a
   screen built on it always comes up. Storage is injectable (default window.localStorage) so it is testable without
   a browser. Browser global HubBook + CommonJS. Proof: tests/auction-book.js.
   ============================================================================================ */
(function (root) {
  "use strict";
  var KEY = "custompos_crm", HUB_KEY = "custompos_crm_hub";

  /* @storage — the store given, or the browser's own; null where there is none */
  function store(s) { return s || (typeof localStorage !== "undefined" ? localStorage : null); }
  /* @storage @parse — one stored value as JSON; null when it is missing or unreadable */
  function read(key, s) {
    s = store(s); if (!s) return null;
    try { return JSON.parse(s.getItem(key) || "null"); }
    catch (e) { return null; }
  }

  /* @crm — this browser's own book as an array, always (hub or no hub). Missing, garbage or not a list reads as []. */
  function local(s) { var v = read(KEY, s); return Array.isArray(v) ? v : []; }

  /* @crm @sync — the office hub connection and its last copy: {url, station, book, notes, owed}, or null when not connected */
  function hub(s) {
    var v = read(HUB_KEY, s);
    return (v && typeof v === "object" && typeof v.url === "string" && typeof v.station === "string" && Array.isArray(v.book)) ? v : null;
  }
  /* @crm @sync — keep the hub's copy (office.js, after a sync); null disconnects, and this browser's own book is back untouched */
  function setHub(rec, s) {
    s = store(s); if (!s) return false;
    try { if (rec) s.setItem(HUB_KEY, JSON.stringify(rec)); else s.removeItem(HUB_KEY); return true; }
    catch (e) { return false; }
  }

  /* @crm — the book the screens show: the hub's copy while connected, else this browser's own. */
  function load(s) { var h = hub(s); return h ? h.book : local(s); }

  /* @crm — save this browser's own book (only ever an array). False when nothing was written: no storage, a full one,
     or a connected hub (its book is changed by facts, so a whole-list save would quietly go nowhere). */
  function save(book, s) {
    s = store(s); if (!s || hub(s)) return false;
    try { s.setItem(KEY, JSON.stringify(Array.isArray(book) ? book : [])); return true; }
    catch (e) { return false; }
  }

  /* @crm — is there a real book to show? A connected hub counts even when it is empty: its book is empty, not a demo. */
  function has(s) { return !!hub(s) || local(s).length > 0; }

  var api = { KEY: KEY, HUB_KEY: HUB_KEY, load: load, local: local, save: save, has: has, hub: hub, setHub: setHub };
  if (typeof module === "object" && module !== null && module.exports) { module.exports = api; }
  if (root) { root.HubBook = api; }
})(typeof window !== "undefined" ? window : null);
