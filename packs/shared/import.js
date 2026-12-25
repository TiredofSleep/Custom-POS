/* @import @switch — bring another system's export in: guess which column is which, let a person correct it, then clean and check every row */
/* ============================================================================================
   Import / migration core (shared lib) — take a merchant's data export from WHATEVER they use now (Square, Clover,
   Shopify, SPOT/Xplor, a spreadsheet, anything that exports CSV) and turn it into clean customPOS records so they can
   switch. The hard part of "switch from your old system" is that every system names its columns differently, so this
   library is built around COLUMN MAPPING: parse the CSV, auto-detect which column is which field, let the caller
   adjust, then normalize + validate.

   Four entity types, matching the engine's own shapes:
     - catalog   : { name, price, cost?, category?, barcode?, taxable, onHand?, reorderAt? }
     - customers : { name, phone?, email?, points?, gift?, balance? }
     - inventory : { name?, barcode?, onHand, reorderAt? }   (merged onto catalog by barcode/name downstream)
     - staff     : { name, pin?, wage?, role? }

   MONEY IS IN DOLLARS here, not cents — the customPOS engine stores catalog price/cost and customer gift/balance as
   dollar numbers (e.g. price: 13, 12.5), so this emits dollars (rounded to the cent) to drop straight in. (That is a
   deliberate difference from the auction/feemath libraries, which are whole-cents.)

   FORGIVING by contract: external data is messy, so nothing here throws — bad rows are skipped and counted, bad
   values are warned about, and the caller always gets a usable {records, report}. Pure, dependency-free.
   CommonJS + browser global HubImport.
   ============================================================================================ */
(function (root) {
  "use strict";
  var VERSION = "0.1";

  /* ---- field catalogs. `syn` are NORMALIZED header synonyms (lowercase, alnum only) for auto-detection. ---- */
  var ENTITIES = {
    catalog: [
      { key: "name", label: "Item name", type: "string", required: true, syn: ["name", "itemname", "item", "product", "productname", "description", "title", "service", "servicename", "menuitem"] },
      { key: "price", label: "Price", type: "money", syn: ["price", "retail", "retailprice", "unitprice", "saleprice", "sellprice", "amount", "rate", "each", "msrp", "unitretail", "listprice"] },
      { key: "cost", label: "Cost", type: "money", syn: ["cost", "unitcost", "wholesale", "wholesalecost", "cogs", "itemcost"] },
      { key: "category", label: "Category", type: "string", syn: ["category", "cat", "dept", "department", "type", "group", "class", "menucategory"] },
      { key: "barcode", label: "Barcode / SKU", type: "string", syn: ["barcode", "sku", "upc", "ean", "itemnumber", "itemno", "plu", "code", "productcode", "itemid"] },
      { key: "taxable", label: "Taxable", type: "bool", syn: ["taxable", "tax", "istaxable", "taxed", "taxstatus"] },
      { key: "onHand", label: "On hand", type: "int", syn: ["onhand", "qty", "quantity", "stock", "instock", "count", "quantityonhand", "stockonhand"] },
      { key: "reorderAt", label: "Reorder at", type: "int", syn: ["reorder", "reorderat", "reorderpoint", "par", "parlevel", "min", "minimum", "reorderlevel"] }
    ],
    customers: [
      { key: "name", label: "Name", type: "string", required: true, syn: ["name", "customer", "customername", "fullname", "client", "clientname", "contactname"] },
      { key: "phone", label: "Phone", type: "phone", syn: ["phone", "mobile", "cell", "phonenumber", "tel", "telephone", "contact", "cellphone", "mobilephone"] },
      { key: "email", label: "Email", type: "string", syn: ["email", "emailaddress", "mail", "eaddress"] },
      { key: "points", label: "Loyalty points", type: "int", syn: ["points", "loyalty", "loyaltypoints", "rewards", "rewardpoints", "pts"] },
      { key: "gift", label: "Gift / store credit", type: "money", syn: ["gift", "giftcard", "giftbalance", "giftcardbalance", "storecredit", "credit"] },
      { key: "balance", label: "Balance due", type: "money", syn: ["balance", "accountbalance", "amountdue", "owed", "duebalance", "openbalance"] }
    ],
    inventory: [
      { key: "name", label: "Item name", type: "string", syn: ["name", "item", "itemname", "product", "productname", "description"] },
      { key: "barcode", label: "Barcode / SKU", type: "string", syn: ["barcode", "sku", "upc", "itemnumber", "plu", "code", "productcode"] },
      { key: "onHand", label: "On hand", type: "int", required: true, syn: ["onhand", "qty", "quantity", "stock", "instock", "count", "quantityonhand", "stockonhand"] },
      { key: "reorderAt", label: "Reorder at", type: "int", syn: ["reorder", "reorderat", "reorderpoint", "par", "parlevel", "min", "minimum"] }
    ],
    staff: [
      { key: "name", label: "Name", type: "string", required: true, syn: ["name", "employee", "employeename", "staff", "staffname", "fullname", "worker"] },
      { key: "pin", label: "PIN", type: "string", syn: ["pin", "code", "passcode", "clockcode", "logincode"] },
      { key: "wage", label: "Wage", type: "money", syn: ["wage", "pay", "rate", "hourly", "hourlyrate", "payrate", "wagerate", "salary"] },
      { key: "role", label: "Role", type: "string", syn: ["role", "title", "position", "permission", "accesslevel", "joblevel", "jobtitle"] }
    ]
  };

  /* @import @parse — a column title or name with case, spaces and punctuation gone, for matching */
  function norm(h) { return String(h == null ? "" : h).toLowerCase().replace(/[^a-z0-9]/g, ""); }
  /* @import @parse — a cell as trimmed text */
  function clean(v) { return String(v == null ? "" : v).trim(); }
  /* @import @parse — only the digits, so one phone number matches however it was typed */
  function digits(v) { return String(v == null ? "" : v).replace(/[^0-9]/g, ""); }
  /* @import @parse @money — an amount as people and spreadsheets write it ("$1,234.50", "3,50", "(5.00)"), or null when it is not one; the register reads money the same way (readAmount) */
  function parseMoney(v) {
    var s = String(v == null ? "" : v).trim(), minus = /^\(.*\)$/.test(s) || /^[^\d]*-/.test(s), n;
    s = s.replace(/[^\d.,]/g, ""); if (!/\d/.test(s)) return null;
    s = /,\d{1,2}$/.test(s) ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
    n = Number(s); return isFinite(n) ? (minus ? -1 : 1) * Math.round(n * 100) / 100 : null;
  }
  /* @import @parse — a whole number out of a cell, or null */
  function parseIntg(v) { var s = String(v == null ? "" : v).replace(/[^0-9\-]/g, ""); if (s === "" || s === "-") return null; var n = parseInt(s, 10); return isFinite(n) ? n : null; }
  /* @import @parse — default TRUE: most items are taxable, and only an explicit no/false/exempt turns it off. */
  function parseBool(v) { var s = clean(v).toLowerCase(); if (s === "") return null; return !/^(n|no|false|0|nontaxable|non-taxable|nottaxable|exempt)$/.test(s); }

  /* @import @parse — a cell turned into the kind of value its field needs */
  function coerce(type, raw) {
    if (type === "money") return parseMoney(raw);
    if (type === "int") return parseIntg(raw);
    if (type === "bool") return parseBool(raw);
    if (type === "phone") return clean(raw);
    return clean(raw);
  }

  /* @import @parse — a real CSV parser: quoted fields, commas + newlines inside quotes, "" escapes, CRLF/CR, and a BOM.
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
      } else if (c === '"' && field.trim() === "") { inQ = true; field = ""; }   // only at the start of a cell: 6" sub is a name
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

  /* @import @parse — guess which column feeds which field. Pass 1: exact normalized header == a synonym. Pass 2:
     the header CONTAINS a synonym (>=3 chars, to avoid noise). One column maps to at most one field. Unmatched
     fields map to -1. Returns { fieldKey: columnIndex }. */
  function suggestMapping(headers, entityKey) {
    var fields = ENTITIES[entityKey] || [];
    var H = (headers || []).map(norm);
    var map = {}, used = {};
    fields.forEach(function (f) {
      for (var j = 0; j < H.length; j++) { if (used[j]) continue; if (f.syn.indexOf(H[j]) >= 0) { map[f.key] = j; used[j] = 1; break; } }
    });
    fields.forEach(function (f) {
      if (map[f.key] != null) return;
      for (var j = 0; j < H.length; j++) {
        if (used[j]) continue;
        var hit = f.syn.some(function (sy) { return sy.length >= 3 && H[j].indexOf(sy) >= 0; });
        if (hit) { map[f.key] = j; used[j] = 1; break; }
      }
    });
    fields.forEach(function (f) { if (map[f.key] == null) map[f.key] = -1; });
    return map;
  }

  /* @import @merge @customer — could these two names, at one phone, be one person: same first word, and the rest the same or cut short; the register has the same rule */
  function samePerson(a, b) {
    /* @import @parse — a name as its words, small letters */
    function w(v) { return String(v || "").trim().toLowerCase().split(/\s+/).filter(Boolean); }
    var x = w(a), y = w(b), t; if (!x.length || !y.length) return true;
    if (x.length > y.length) { t = x; x = y; y = t; }
    return x[0] === y[0] && x.every(function (s, i) { return y[i].indexOf(s) === 0 || s.indexOf(y[i]) === 0; });
  }
  /* @import @merge — what makes two rows the same customer (phone, when the names could be one person), item (barcode, else name) or worker (name) */
  function dedupeKey(entityKey, rec) {
    if (entityKey === "customers") return rec.phone ? "p:" + digits(rec.phone) : (rec.name ? "n:" + norm(rec.name) : "");
    if (entityKey === "catalog" || entityKey === "inventory") return rec.barcode ? "b:" + norm(rec.barcode) : (rec.name ? "n:" + norm(rec.name) : "");
    if (entityKey === "staff") return rec.name ? "n:" + norm(rec.name) : "";
    return "";
  }

  /* @import @validate — build normalized records from parsed rows + a mapping. Skips rows missing a required field
     (counted), warns on values it couldn't read, and collapses duplicates by the entity's natural key (customers by
     phone and name, catalog/inventory by barcode or name, staff by name), merging non-empty fields. Never throws. */
  function applyMapping(parsed, entityKey, mapping) {
    var fields = ENTITIES[entityKey] || [];
    var rows = (parsed && parsed.rows) || [];
    var out = [], warnings = [], skipped = 0, merged = 0, index = {};
    rows.forEach(function (r, ri) {
      var rec = {};
      fields.forEach(function (f) {
        var col = mapping ? mapping[f.key] : -1;
        var raw = (col != null && col >= 0) ? r[col] : "";
        var val = coerce(f.type, raw);
        if (val != null && val !== "") rec[f.key] = val;
        else if (clean(raw) !== "" && (f.type === "money" || f.type === "int")) warnings.push({ row: ri + 2, field: f.key, msg: 'could not read "' + clean(raw) + '"' });
      });
      var missing = fields.filter(function (f) { return f.required && (rec[f.key] == null || rec[f.key] === ""); });
      if (missing.length) { skipped++; return; }
      if (entityKey === "inventory" && !rec.name && !rec.barcode) { skipped++; return; }
      if (entityKey === "catalog" && rec.taxable == null) rec.taxable = true;
      var key = dedupeKey(entityKey, rec);
      var ex = key && (index[key] || []).filter(function (e) { return entityKey !== "customers" || !rec.phone || samePerson(e.name, rec.name); })[0];   // a couple on one phone stays two people
      if (ex) {
        Object.keys(rec).forEach(function (k) { if (ex[k] == null || ex[k] === "") ex[k] = rec[k]; });
        merged++;
      } else {
        if (key) (index[key] = index[key] || []).push(rec);
        out.push(rec);
      }
    });
    return { records: out, report: { entity: entityKey, total: rows.length, imported: out.length, skipped: skipped, merged: merged, warnings: warnings, mapping: mapping || {} } };
  }

  /* @import — the one-call convenience: parse -> suggest mapping -> (apply caller overrides) -> normalize.
     overrides is { fieldKey: columnIndex } to correct the auto-mapping. Returns { records, report, headers }. */
  function importCSV(text, entityKey, overrides) {
    var parsed = parseCSV(text);
    var mapping = suggestMapping(parsed.headers, entityKey);
    if (overrides) Object.keys(overrides).forEach(function (k) { mapping[k] = overrides[k]; });
    var res = applyMapping(parsed, entityKey, mapping);
    res.headers = parsed.headers;
    return res;
  }

  var api = { VERSION: VERSION, ENTITIES: ENTITIES, parseCSV: parseCSV, suggestMapping: suggestMapping, applyMapping: applyMapping, importCSV: importCSV, parseMoney: parseMoney, samePerson: samePerson };
  if (typeof module === "object" && module !== null && module.exports) { module.exports = api; }
  if (root) { root.HubImport = api; }
})(typeof window !== "undefined" ? window : null);
