/* @auction @import — lots in and out of HiBid and Auction Flex as CSV, whatever each template calls its columns */
/* ============================================================================================
   HiBid / Auction Flex interchange (auction pack) — the bridge that lets an auctioneer keep ONE paid HiBid upload
   account and feed it from as many free customPOS workstations as they want.

   The problem it solves: HiBid itself has no public "post-in" API. In practice a lot catalog reaches HiBid as a
   CSV — built in Auction Flex / Auction Flex 360 (Sandhills' own software, which uploads to HiBid), or dropped
   straight into a seller console. Every tool names its columns differently, and each auctioneer's template is a
   little different. So this library is deliberately FORMAT-FLEXIBLE in both directions:

     - fromCSV()  : read a lot catalog exported from WHATEVER they use now (HiBid/Auction Flex/a spreadsheet),
                    auto-mapping its columns to a clean lot model — the "pull it back in" direction.
     - toCSV()    : write a lot catalog in a HiBid/Auction-Flex-shaped CSV, with EVERY column header configurable
                    (named presets + full override) so it matches their exact upload template — the "push it out"
                    direction, done once from the single paid account.
     - mergeLots(): fold many workstations' lot lists into one catalog, deduped by lot number — so unlimited free
                    stations feed one upload.
     - photoPlan(): the lot-numbered photo-filename convention HiBid/Auction Flex expect for the image ZIP.

   The canonical lot model (money in DOLLARS, rounded to the cent — the auction sheet and HiBid both read dollars):
     { lotNo, title, description, category, qty, startBid, estLow, estHigh, reserve, consignor }
   ("title" is HiBid/Auction Flex's "lead".)

   Pure, dependency-free, never throws on external data (bad rows are skipped + counted). CommonJS + browser
   global HubHiBid. Self-contained on purpose (its own CSV parser), so it is independently negative-control testable.
   ============================================================================================ */
(function (root) {
  "use strict";
  var VERSION = "0.1";

  /* ---- the lot catalog field set. `syn` are NORMALIZED header synonyms (lowercase, alnum only). ---- */
  var LOT_FIELDS = [
    { key: "lotNo", label: "Lot number", type: "string", required: true, syn: ["lot", "lotno", "lotnumber", "lotnum", "lot", "number", "no", "itemnumber", "itemno", "tag", "tagnumber"] },
    { key: "title", label: "Title (lead)", type: "string", required: true, syn: ["title", "lead", "name", "item", "itemname", "lotname", "headline", "shorttitle", "lottitle", "description1"] },
    { key: "description", label: "Description", type: "string", syn: ["description", "desc", "longdescription", "fulldescription", "details", "detail", "body", "notes", "description2"] },
    { key: "category", label: "Category", type: "string", syn: ["category", "cat", "categories", "dept", "department", "class", "classification", "type", "group"] },
    { key: "qty", label: "Quantity", type: "int", syn: ["qty", "quantity", "count", "numberofitems", "pieces", "pcs", "units", "xtimesmoney", "qtyavailable"] },
    { key: "startBid", label: "Starting bid", type: "money", syn: ["startbid", "startingbid", "openingbid", "opening", "start", "startprice", "minimumbid", "minbid", "openbid", "startingprice"] },
    { key: "estLow", label: "Estimate low", type: "money", syn: ["estlow", "lowestimate", "estimatelow", "low", "estlo", "estimatelo", "lowest", "estimatelowvalue"] },
    { key: "estHigh", label: "Estimate high", type: "money", syn: ["esthigh", "highestimate", "estimatehigh", "high", "esthi", "estimatehi", "highest", "estimatehighvalue"] },
    { key: "reserve", label: "Reserve", type: "money", syn: ["reserve", "reserveprice", "reserved", "floor", "minimumprice", "minprice"] },
    { key: "consignor", label: "Consignor / seller", type: "string", syn: ["consignor", "consigner", "seller", "sellername", "consignorname", "vendor", "account", "accountname", "client", "owner"] }
  ];
  var FIELD_KEYS = LOT_FIELDS.map(function (f) { return f.key; });

  /* ---- named export templates: field -> the exact column header to write. Fully overridable via toCSV opts. ---- */
  var COLUMN_PRESETS = {
    /* Auction Flex 360-style lot import. "Lead" is its short title; "Quantity"/"x Times Money" vary by setup. */
    auctionflex: { lotNo: "Lot", title: "Lead", description: "Description", category: "Category", qty: "Quantity", startBid: "Start Bid", estLow: "Est Low", estHigh: "Est High", reserve: "Reserve", consignor: "Seller" },
    /* A generic HiBid-ish spreadsheet upload. */
    hibid: { lotNo: "Lot Number", title: "Title", description: "Description", category: "Category", qty: "Quantity", startBid: "Starting Bid", estLow: "Low Estimate", estHigh: "High Estimate", reserve: "Reserve", consignor: "Consignor" },
    /* Plain, human-readable headers. */
    generic: { lotNo: "Lot #", title: "Title", description: "Description", category: "Category", qty: "Qty", startBid: "Starting Bid", estLow: "Est. Low", estHigh: "Est. High", reserve: "Reserve", consignor: "Consignor" }
  };

  /* @auction @parse — a column title or lot number with case, spaces and punctuation gone, for matching */
  function norm(h) { return String(h == null ? "" : h).toLowerCase().replace(/[^a-z0-9]/g, ""); }
  /* @auction @parse — a lot number for telling two lots apart: 7a is 7A, but 2-1 is not 21 */
  function lotKey(v) { return clean(v).toLowerCase().replace(/\s+/g, ""); }
  /* @auction @parse — a cell as trimmed text */
  function clean(v) { return String(v == null ? "" : v).trim(); }
  /* @auction @parse @money — an amount out of a cell with symbols in it, or null when there is none */
  function parseMoney(v) { var s = String(v == null ? "" : v).replace(/[^0-9.\-]/g, ""); if (s === "" || s === "-" || s === ".") return null; var n = parseFloat(s); return isFinite(n) ? Math.round(n * 100) / 100 : null; }
  /* @auction @parse — a whole number out of a cell (1.00 is one, 1,200 is twelve hundred), or null */
  function parseIntg(v) { var m = /-?\d+(\.\d+)?/.exec(String(v == null ? "" : v).replace(/(\d),(?=\d{3})/g, "$1")); return m ? Math.trunc(parseFloat(m[0])) : null; }
  /* @auction @parse — a cell turned into the kind of value its field needs */
  function coerce(type, raw) { if (type === "money") return parseMoney(raw); if (type === "int") return parseIntg(raw); return clean(raw); }

  /* @auction @parse — a real CSV parser: quoted fields, commas + newlines inside quotes, "" escapes, CRLF/CR, a BOM.
     Returns { headers:[...strings], rows:[[...strings]] }. Never throws. */
  function parseCSV(text) {
    var s = String(text == null ? "" : text);
    if (s.charCodeAt(0) === 0xFEFF) s = s.slice(1);
    var rows = [], field = "", row = [], inQ = false, i, c;
    for (i = 0; i < s.length; i++) {
      c = s[i];
      if (inQ) {
        if (c === '"') { if (s[i + 1] === '"') { field += '"'; i++; } else { inQ = false; } }
        else field += c;
      } else if (c === '"') { inQ = true; }
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
      else if (c === "\r") { if (s[i + 1] !== "\n") { row.push(field); rows.push(row); row = []; field = ""; } }
      else field += c;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    rows = rows.filter(function (r) { return r.length > 1 || (r.length === 1 && String(r[0]).trim() !== ""); });
    var headers = rows.length ? rows[0].map(function (h) { return String(h).trim(); }) : [];
    return { headers: headers, rows: rows.slice(1) };
  }

  /* @auction @import — guess which column feeds which lot field. Pass 1: exact normalized header == a synonym.
     Pass 2: the header CONTAINS a synonym (>=3 chars). One column maps to at most one field. -1 = unmatched. */
  function suggestMapping(headers) {
    var H = (headers || []).map(norm), map = {}, used = {};
    LOT_FIELDS.forEach(function (f) {
      for (var j = 0; j < H.length; j++) { if (used[j]) continue; if (f.syn.indexOf(H[j]) >= 0) { map[f.key] = j; used[j] = 1; break; } }
    });
    LOT_FIELDS.forEach(function (f) {
      if (map[f.key] != null) return;
      for (var j = 0; j < H.length; j++) {
        if (used[j]) continue;
        var hit = f.syn.some(function (sy) { return sy.length >= 3 && H[j].indexOf(sy) >= 0; });
        if (hit) { map[f.key] = j; used[j] = 1; break; }
      }
    });
    LOT_FIELDS.forEach(function (f) { if (map[f.key] == null) map[f.key] = -1; });
    return map;
  }

  /* @auction @import — build clean lots from parsed rows + a mapping. Skips rows missing a required field (counted),
     warns on values it couldn't read, dedupes by lot number (later non-empty fields merge in). Never throws. */
  function applyMapping(parsed, mapping) {
    var rows = (parsed && parsed.rows) || [];
    var out = [], warnings = [], skipped = 0, merged = 0, index = {};
    rows.forEach(function (r, ri) {
      var lot = {};
      LOT_FIELDS.forEach(function (f) {
        var col = mapping ? mapping[f.key] : -1;
        var raw = (col != null && col >= 0) ? r[col] : "";
        var val = coerce(f.type, raw);
        if (val != null && val !== "") lot[f.key] = val;
        else if (clean(raw) !== "" && (f.type === "money" || f.type === "int")) warnings.push({ row: ri + 2, field: f.key, msg: 'could not read "' + clean(raw) + '"' });
      });
      var missing = LOT_FIELDS.filter(function (f) { return f.required && (lot[f.key] == null || lot[f.key] === ""); });
      if (missing.length) { skipped++; return; }
      var key = lotKey(lot.lotNo);
      if (key && index[key]) {
        var ex = index[key];
        Object.keys(lot).forEach(function (k) { if (ex[k] == null || ex[k] === "") ex[k] = lot[k]; });
        merged++;
      } else {
        if (key) index[key] = lot;
        out.push(lot);
      }
    });
    return { lots: out, report: { total: rows.length, imported: out.length, skipped: skipped, merged: merged, warnings: warnings, mapping: mapping || {} } };
  }

  /* @auction @import — the one-call import: parse -> suggest mapping -> (apply caller overrides) -> clean lots.
     overrides is { fieldKey: columnIndex } to correct the auto-mapping. Returns { lots, report, headers, mapping }. */
  function fromCSV(text, overrides) {
    var parsed = parseCSV(text);
    var mapping = suggestMapping(parsed.headers);
    if (overrides) Object.keys(overrides).forEach(function (k) { mapping[k] = overrides[k]; });
    var res = applyMapping(parsed, mapping);
    res.headers = parsed.headers; res.mapping = mapping;
    return res;
  }

  /* @auction @parse — one value quoted for a CSV only when it has to be */
  function csvCell(v) { v = (v == null ? "" : String(v)); return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  /* @auction @money — an amount as HiBid reads it: no symbol, and cents only when there are some */
  function fmtMoney(n) { if (n == null || n === "") return ""; var r = Math.round(Number(n) * 100) / 100; if (!isFinite(r)) return ""; return (r === Math.floor(r)) ? String(r) : r.toFixed(2); }

  /* @auction @import — write a HiBid/Auction-Flex-shaped CSV. opts:
       preset    : "auctionflex" | "hibid" | "generic" (default "auctionflex"); pass null to start from NO columns
                   and use only `columns`.
       columns   : { fieldKey: "Header" } — overrides/augments the preset; a field absent from the final map is
                   not written, and the column ORDER follows the map's key order (preset order, then extra keys).
       money     : a function(n)->string to format money cells (default: integer or 2-dp, no symbol).
     Returns the CSV string. Fields with no header are omitted entirely. */
  function toCSV(lots, opts) {
    opts = opts || {};
    var preset = opts.preset === null ? {} : (COLUMN_PRESETS[opts.preset] || COLUMN_PRESETS.auctionflex);
    var cols = {};
    Object.keys(preset).forEach(function (k) { cols[k] = preset[k]; });
    if (opts.columns) Object.keys(opts.columns).forEach(function (k) { cols[k] = opts.columns[k]; });
    // column order: canonical field order first, then any extra keys the caller added
    var order = FIELD_KEYS.filter(function (k) { return cols[k] != null && cols[k] !== ""; });
    Object.keys(cols).forEach(function (k) { if (order.indexOf(k) < 0 && cols[k] != null && cols[k] !== "") order.push(k); });
    var money = typeof opts.money === "function" ? opts.money : fmtMoney;
    var header = order.map(function (k) { return csvCell(cols[k]); }).join(",");
    var fieldType = {}; LOT_FIELDS.forEach(function (f) { fieldType[f.key] = f.type; });
    var body = (lots || []).map(function (lot) {
      return order.map(function (k) {
        var v = lot ? lot[k] : "";
        if (fieldType[k] === "money") return csvCell(money(v));
        return csvCell(v == null ? "" : v);
      }).join(",");
    });
    return [header].concat(body).join("\n");
  }

  /* @auction @merge — fold many workstations' lot lists into one catalog, deduped by lot number (normalized). Later
     lists win per non-empty field (so a station that filled in the description augments an earlier bare row).
     Lots with no lot number are kept as-is (can't dedupe them). Order: first-seen lot number order. */
  function mergeLots() {
    var sets = Array.prototype.slice.call(arguments);
    var out = [], index = {};
    sets.forEach(function (set) {
      (set || []).forEach(function (lot) {
        if (!lot || typeof lot !== "object") return;
        var key = lotKey(lot.lotNo);
        if (key && index[key]) {
          var ex = index[key];
          Object.keys(lot).forEach(function (k) { var v = lot[k]; if (v != null && v !== "") ex[k] = v; });
        } else {
          var copy = {}; Object.keys(lot).forEach(function (k) { copy[k] = lot[k]; });
          if (key) index[key] = copy;
          out.push(copy);
        }
      });
    });
    return out;
  }

  /* @auction @media — the lot-numbered filenames HiBid/Auction Flex expect for a lot's images. The first photo is
     "<lotNo>.<ext>"; extras are "<lotNo><sep><n>.<ext>" (n from 2). pad zero-pads the lot number. */
  function photoNames(lotNo, n, opts) {
    opts = opts || {};
    var ext = (opts.ext || "jpg").replace(/^\./, ""), sep = opts.sep != null ? opts.sep : "-", pad = +opts.pad || 0;
    var base = String(lotNo == null ? "" : lotNo);
    if (pad && /^\d+$/.test(base)) { while (base.length < pad) base = "0" + base; }
    var count = Math.max(1, +n || 1), names = [];
    for (var i = 0; i < count; i++) names.push(i === 0 ? (base + "." + ext) : (base + sep + (i + 1) + "." + ext));
    return names;
  }

  /* @auction @media — for each lot, the expected primary photo filename and the pattern for extras, so an auctioneer
     can assemble the image ZIP HiBid/Auction Flex read by lot number. If opts.photosByLot ({ lotNo: count }) is
     given, `missing` lists lots with no photos. */
  function photoPlan(lots, opts) {
    opts = opts || {};
    var ext = (opts.ext || "jpg").replace(/^\./, ""), sep = opts.sep != null ? opts.sep : "-";
    var have = opts.photosByLot || null, missing = [];
    var plan = (lots || []).map(function (lot) {
      var ln = lot ? lot.lotNo : "";
      var n = have ? (+have[ln] || +have[norm(ln)] || 0) : 1;
      if (have && n === 0) missing.push(ln);
      return { lotNo: ln, primary: photoNames(ln, 1, opts)[0], pattern: String(ln) + sep + "N." + ext, names: have ? photoNames(ln, n || 1, opts) : null };
    });
    return { plan: plan, missing: missing, ext: ext, sep: sep };
  }

  /* @auction @validate — honest guards before an upload: a lot needs a number and a title, and lot numbers must be
     unique. Returns { ok, issues:[{lotNo?, msg}] }. Never throws. */
  function validateLots(lots) {
    var issues = [], seen = {};
    (lots || []).forEach(function (lot, i) {
      var where = (lot && lot.lotNo) ? ("lot " + lot.lotNo) : ("row " + (i + 1));
      if (!lot || !clean(lot.lotNo)) issues.push({ lotNo: lot && lot.lotNo, msg: where + ": missing a lot number" });
      if (!lot || !clean(lot.title)) issues.push({ lotNo: lot && lot.lotNo, msg: where + ": missing a title" });
      var k = norm(lot && lot.lotNo);
      if (k) { if (seen[k]) issues.push({ lotNo: lot.lotNo, msg: "duplicate lot number: " + lot.lotNo }); seen[k] = 1; }
    });
    return { ok: issues.length === 0, issues: issues };
  }

  var api = {
    VERSION: VERSION, LOT_FIELDS: LOT_FIELDS, FIELD_KEYS: FIELD_KEYS, COLUMN_PRESETS: COLUMN_PRESETS,
    parseCSV: parseCSV, suggestMapping: suggestMapping, applyMapping: applyMapping, fromCSV: fromCSV,
    toCSV: toCSV, mergeLots: mergeLots, photoNames: photoNames, photoPlan: photoPlan, validateLots: validateLots
  };
  if (typeof module === "object" && module !== null && module.exports) { module.exports = api; }
  if (root) { root.HubHiBid = api; }
})(typeof window !== "undefined" ? window : null);
