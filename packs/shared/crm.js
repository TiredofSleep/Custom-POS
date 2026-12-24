/* @crm @office — the merchant record and the only ways to change it: add, move through the stages with a dated history, note, search */
/* ============================================================================================
   Merchant CRM (shared lib, unit A7) — the system of record for the acquisition side: a BOOK of merchants, each
   carried from first contact through the boarding funnel, with a dated activity trail. lead.js makes one routeable
   lead; pipeline.js rolls a bag of leads up for the office; reconcile.js verifies them from settlement. This is the
   layer UNDER all three: where a merchant is added, moved through stages, and annotated over time, so the pipeline
   and the reconciliation read from real records instead of a hand-kept list.

   A CRM record IS a lead (the lead.js shape) plus: a stable `id`, an `updated` stamp, and an `activity` trail of
   dated entries (created / stage change / note). So `HubPipeline.summarize(book)` and `HubReconcile.reconcile(book, …)`
   take a CRM book directly — no adapter.

   Stages match pipeline.js exactly: new → submitted → boarded → live (· declined). Moving a merchant's stage appends
   a dated history entry; nothing is ever silently overwritten, and a move to the SAME stage is a no-op (no churn).

   Two postures, same as the rest of the pack:
     - the mutations (add/setStage/addNote) are OUR OWN actions → they THROW a CrmError on an invalid operation
       (no name, unknown stage, empty note, missing id), caught at the edge, never shipped as corrupt state;
     - the readers (get/search/history) are FORGIVING → they skip what they can't read and never throw on garbage,
       so a screen built on a messy book stays up.
   Whole cents throughout (the CRM carries the volume forecast verbatim; it computes no money and bakes in no rate).
   Dependency-free (the stage vocabulary is duplicated, not required, to keep this independently testable).
   CommonJS + browser global HubCRM.
   ============================================================================================ */
(function (root) {
  "use strict";
  var VERSION = "0.1";
  var STAGES = ["new", "submitted", "boarded", "live", "declined"];   /* identical to HubPipeline.STAGES */
  var STAGE_OK = {}; STAGES.forEach(function (s) { STAGE_OK[s] = 1; });

  /* @crm @error — a refusal, with the field it is about */
  function CrmError(message, path) { this.name = "CrmError"; this.message = message; this.path = path; this.code = "CRM_REFUSED"; }
  CrmError.prototype = Object.create(Error.prototype);

  /* @validate — text */
  function isStr(v) { return typeof v === "string"; }
  /* @validate — text with something in it */
  function nonEmpty(v) { return isStr(v) && v.trim().length > 0; }
  /* @validate — a whole, finite number */
  function isInt(v) { return typeof v === "number" && isFinite(v) && Math.floor(v) === v; }
  /* @clock — this moment, as stored in the history */
  function nowIso() { return new Date().toISOString(); }
  /* @crm @clock — the date the caller gave, or now */
  function at(opts) { return (opts && nonEmpty(opts.at)) ? String(opts.at).trim() : nowIso(); }

  var _seq = 0;
  /* @crm @identity — a stable, unique merchant id. Caller may pass its own via opts.id (e.g. to key off an existing record). */
  function mint() { _seq = (_seq + 1) % 1000000; return "m_" + Date.now().toString(36) + "_" + _seq.toString(36) + Math.random().toString(36).slice(2, 6); }

  /* @crm @validate — why a record cannot go in the book, in words, or null */
  function recordProblem(lead) {
    if (!lead || typeof lead !== "object") return "a merchant record is required";
    if (!lead.business || !nonEmpty(lead.business.name)) return "business.name is required";
    if (!lead.volume || !isInt(lead.volume.monthlyCardVolumeCents) || lead.volume.monthlyCardVolumeCents < 0) return "volume.monthlyCardVolumeCents must be whole cents >= 0";
    return null;
  }

  /* @crm @search — the live record (not a copy) by id, or null */
  function getRec(book, id) {
    if (!Array.isArray(book) || !nonEmpty(id)) return null;
    for (var i = 0; i < book.length; i++) { if (book[i] && book[i].id === id) return book[i]; }
    return null;
  }

  /* @crm — put a merchant into the book (STRICT). Mints a stable id (unless one is given), defaults the stage to
     "new" unless it is already a valid stage, and opens the activity trail with a dated "created" entry. Mutates and
     returns the stored record. Refuses a record with no business name or no whole-cents volume. */
  function add(book, lead, opts) {
    opts = opts || {};
    if (!Array.isArray(book)) throw new CrmError("book must be an array", "book");
    var p = recordProblem(lead); if (p) throw new CrmError(p, "lead");
    var when = at(opts);
    var rec = Object.assign({}, lead);
    rec.id = nonEmpty(opts.id) ? String(opts.id).trim() : (nonEmpty(lead.id) ? String(lead.id).trim() : mint());
    rec.status = STAGE_OK[lead.status] ? lead.status : "new";
    rec.created = nonEmpty(lead.created) ? lead.created : when;
    rec.updated = when;
    rec.activity = Array.isArray(lead.activity) ? lead.activity.slice() : [];
    rec.activity.push({ at: when, kind: "created", to: rec.status });
    book.push(rec);
    return rec;
  }

  /* @crm @pipeline — move a merchant to a new stage (STRICT), appending a dated history entry {from,to,note}. Moving to
     the stage it is already in is a no-op (returns the record unchanged, no activity added). Refuses an unknown
     stage or an id not in the book — the stage vocabulary is the pipeline's, and a typo must not invent a stage. */
  function setStage(book, id, stage, opts) {
    opts = opts || {};
    var rec = getRec(book, id);
    if (!rec) throw new CrmError("no merchant with id " + id, "id");
    if (!STAGE_OK[stage]) throw new CrmError("unknown stage " + stage + " (one of " + STAGES.join("|") + ")", "stage");
    if (rec.status === stage) return rec;
    var when = at(opts);
    rec.activity.push({ at: when, kind: "stage", from: rec.status, to: stage, note: nonEmpty(opts.note) ? String(opts.note).trim() : "" });
    rec.status = stage;
    rec.updated = when;
    return rec;
  }

  /* @crm @trail — append a dated note to a merchant's activity trail (STRICT: refuses an empty note or a missing id). */
  function addNote(book, id, note, opts) {
    opts = opts || {};
    var rec = getRec(book, id);
    if (!rec) throw new CrmError("no merchant with id " + id, "id");
    if (!nonEmpty(note)) throw new CrmError("a note is required", "note");
    var when = at(opts);
    rec.activity.push({ at: when, kind: "note", detail: String(note).trim() });
    rec.updated = when;
    return rec;
  }

  /* @crm @search — a merchant by id, or null. FORGIVING. */
  function get(book, id) { return getRec(book, id); }

  /* @crm @trail — a merchant's activity, oldest-first, never throwing (reads a possibly-messy record). */
  function history(rec) {
    var a = (rec && Array.isArray(rec.activity)) ? rec.activity.slice() : [];
    a.sort(function (x, y) { return String((x && x.at) || "") < String((y && y.at) || "") ? -1 : 1; });
    return a;
  }

  /* @crm @search — filter + rank the book (FORGIVING). `opts.stage` keeps only that stage; a text query matches ALL of
     its terms (AND) against name/vertical/source/email/location/contact. Most-recently-updated first. */
  function search(book, query, opts) {
    opts = opts || {};
    var q = String(query || "").trim().toLowerCase();
    var terms = q ? q.split(/\s+/) : [];
    var out = (Array.isArray(book) ? book : []).filter(function (r) {
      if (!r || typeof r !== "object") return false;
      if (opts.stage && r.status !== opts.stage) return false;
      if (!terms.length) return true;
      var b = r.business || {}, a = r.attribution || {};
      var hay = [b.name, b.vertical, b.email, b.location, b.contact, a.source, a.campaign].map(function (x) { return x == null ? "" : String(x); }).join(" ").toLowerCase();
      return terms.every(function (t) { return hay.indexOf(t) >= 0; });
    });
    out.sort(function (x, y) { return String(y.updated || "") < String(x.updated || "") ? -1 : 1; });
    return out;
  }

  var api = { VERSION: VERSION, STAGES: STAGES, CrmError: CrmError, mint: mint, add: add, setStage: setStage, addNote: addNote, get: get, history: history, search: search };
  if (typeof module === "object" && module !== null && module.exports) { module.exports = api; }
  if (root) { root.HubCRM = api; }
})(typeof window !== "undefined" ? window : null);
