/* ============================================================================================
   The shared merchant book (shared lib, unit A8) — ONE source of truth for the acquisition screens. The CRM
   (crm.html) edits the book; the pipeline (pipeline.html) and the settlement reconciliation (reconcile.html) READ
   it, so the three screens are one system instead of three demo arrays. The book is a plain list of lead.js-shaped
   records (what crm.js produces), kept under a single agreed localStorage key.

   Deliberately tiny and FORGIVING: a missing, empty, or corrupt store reads as an empty book (never throws), so a
   screen built on it always comes up — and when the book is empty a screen falls back to its own built-in demo.
   Storage is injectable (default window.localStorage) so it is testable without a browser. Browser global HubBook
   + CommonJS.
   ============================================================================================ */
(function (root) {
  "use strict";
  var KEY = "custompos_crm";

  function store(s) { return s || (typeof localStorage !== "undefined" ? localStorage : null); }

  /* @load — the book as an array, always. A missing/empty/garbage store or a non-array value reads as []. */
  function load(s) {
    s = store(s); if (!s) return [];
    try { var raw = s.getItem(KEY); var v = raw ? JSON.parse(raw) : []; return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }

  /* @save — persist the book (only ever an array). Returns whether it was written (storage can be absent/full). */
  function save(book, s) {
    s = store(s); if (!s) return false;
    try { s.setItem(KEY, JSON.stringify(Array.isArray(book) ? book : [])); return true; }
    catch (e) { return false; }
  }

  /* @has — is there a non-empty shared book? (screens use this to decide live-book vs built-in demo). */
  function has(s) { return load(s).length > 0; }

  var api = { KEY: KEY, load: load, save: save, has: has };
  if (typeof module === "object" && module !== null && module.exports) { module.exports = api; }
  if (root) { root.HubBook = api; }
})(typeof window !== "undefined" ? window : null);
