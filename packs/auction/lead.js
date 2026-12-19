/* ============================================================================================
   Boarding lead (pack: auction, unit A4) — assemble a merchant's opt-in into an underwriting-ready LEAD for the
   processing partner: business identity + the volume forecast (from volume.js) + attribution. This is what the
   acquisition pipeline hands the partner (see docs/OPEN-PROCESSING-HUB.md); handing them a lead with a volume
   number already attached is the hook.

   Dependency-free on purpose: the caller runs AuctionVolume.estimate() and passes the result in, so this library
   stays pure and independently testable (no cross-module require). Two postures, same as feed.js:
     - buildLead() is STRICT: it makes a lead we will route, so an incomplete/garbage lead throws.
     - validateLead() is FORGIVING: it reads a lead at the partner-intake side without crashing.
   CommonJS + browser global AuctionLead.
   ============================================================================================ */
(function (root) {
  "use strict";
  var VERSION = "0.1";
  var VERTICALS = { auction: 1, retail: 1, services: 1, estate: 1, other: 1 };

  function LeadError(message, path) { this.name = "LeadError"; this.message = message; this.path = path; this.code = "LEAD_REFUSED"; }
  LeadError.prototype = Object.create(Error.prototype);

  function isStr(v) { return typeof v === "string"; }
  function nonEmpty(v) { return isStr(v) && v.trim().length > 0; }
  function isHttpUrl(v) { return isStr(v) && /^https?:\/\/[^\s]+$/.test(v); }
  function isEmail(v) { return isStr(v) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
  function isInt(v) { return typeof v === "number" && isFinite(v) && Math.floor(v) === v; }

  /* a value is a volume estimate (an AuctionVolume.estimate result) if it carries the whole-cents forecast. */
  function volumeProblem(vol) {
    if (!vol || typeof vol !== "object") return "a volume estimate is required (run AuctionVolume.estimate first)";
    if (!isInt(vol.monthlyCardVolumeCents) || vol.monthlyCardVolumeCents < 0) return "volume.monthlyCardVolumeCents must be whole cents >= 0";
    if (!isInt(vol.annualCardVolumeCents) || vol.annualCardVolumeCents < 0) return "volume.annualCardVolumeCents must be whole cents >= 0";
    if (typeof vol.cardSharePct !== "number") return "volume.cardSharePct must be present (the surfaced assumption)";
    return null;
  }

  /* @build — STRICT. business identity + a volume estimate -> a routeable lead. Throws on anything incomplete. */
  function buildLead(business, volume, opts) {
    opts = opts || {};
    business = business || {};
    if (!nonEmpty(business.name)) throw new LeadError("business.name is required", "business.name");
    if (!isEmail(business.email)) throw new LeadError("business.email must be a valid email", "business.email");
    if (!isHttpUrl(business.siteUrl)) throw new LeadError("business.siteUrl must be an http(s) URL", "business.siteUrl");
    var vertical = business.vertical || "other";
    if (!VERTICALS[vertical]) throw new LeadError("business.vertical must be one of " + Object.keys(VERTICALS).join("|"), "business.vertical");
    var vp = volumeProblem(volume);
    if (vp) throw new LeadError(vp, "volume");

    return {
      leadVersion: VERSION,
      created: opts.created || new Date().toISOString(),
      status: "new",
      business: {
        name: String(business.name).trim(),
        contact: nonEmpty(business.contact) ? String(business.contact).trim() : "",
        email: String(business.email).trim(),
        phone: nonEmpty(business.phone) ? String(business.phone).trim() : "",
        location: nonEmpty(business.location) ? String(business.location).trim() : "",
        vertical: vertical,
        siteUrl: business.siteUrl
      },
      /* carry the forecast AND its honesty note, so the partner sees these are estimates, not measured facts */
      volume: {
        monthlyCardVolumeCents: volume.monthlyCardVolumeCents,
        annualCardVolumeCents: volume.annualCardVolumeCents,
        cardSharePct: volume.cardSharePct,
        salesCount: isInt(volume.salesCount) ? volume.salesCount : null,
        basis: (volume.assumptions && volume.assumptions.note) || "estimate derived from the merchant's own sales"
      },
      attribution: {
        source: nonEmpty(opts.source) ? String(opts.source).trim() : "open-network",
        campaign: nonEmpty(opts.campaign) ? String(opts.campaign).trim() : ""
      }
    };
  }

  /* @validate — FORGIVING. read a lead at intake without crashing; return {ok, problems, lead}. */
  function validateLead(lead) {
    var problems = [];
    if (!lead || typeof lead !== "object") return { ok: false, problems: [{ path: "lead", msg: "not an object" }], lead: null };
    var b = lead.business || {};
    if (!nonEmpty(b.name)) problems.push({ path: "business.name", msg: "missing" });
    if (!isEmail(b.email)) problems.push({ path: "business.email", msg: "invalid" });
    if (!isHttpUrl(b.siteUrl)) problems.push({ path: "business.siteUrl", msg: "invalid" });
    var vp = volumeProblem(lead.volume);
    if (vp) problems.push({ path: "volume", msg: vp });
    return { ok: problems.length === 0, problems: problems, lead: lead };
  }

  var api = { VERSION: VERSION, VERTICALS: VERTICALS, LeadError: LeadError, buildLead: buildLead, validateLead: validateLead };
  if (typeof module === "object" && module !== null && module.exports) { module.exports = api; }
  if (root) { root.AuctionLead = api; }
})(typeof window !== "undefined" ? window : null);
