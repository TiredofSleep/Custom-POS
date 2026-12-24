/* @pipeline @office — one merchant's opt-in made ready to register: who they are, the volume estimate, and which partner referred them */
/* ============================================================================================
   Boarding lead (shared lib, unit A4) — assemble a merchant's opt-in into an underwriting-ready LEAD for the
   processing partner: business identity + the volume forecast (from volume.js) + the referral-partner identity +
   attribution. This is what the acquisition pipeline hands the partner (see docs/OPEN-PROCESSING-HUB.md); handing
   them a lead with a volume number already attached is the hook.

   WHY the referral partner + a submission step are first-class here: under a referral/residual arrangement a
   merchant only EARNS the referrer anything when the referrer registers that merchant with the processor IN
   WRITING, up front — a dated, attributed submission. So:
     - every lead must name the referral partner (no partner named = no one to pay a residual to) — buildLead
       REFUSES a lead with no partner;
     - the lead starts "new" (captured, NOT yet registered) and only becomes "submitted" through markSubmitted(),
       which stamps WHEN and HOW it was registered. That submission stamp is the referral claim.
   The real submission channel (how "in writing" is delivered) is configurable per deployment; this library only
   records it.

   Dependency-free on purpose: the caller runs HubVolume.estimate() and passes the result in, so this library
   stays pure and independently testable (no cross-module require). Two postures, same as feed.js:
     - buildLead() is STRICT: it makes a lead we will route, so an incomplete/garbage lead throws.
     - validateLead() is FORGIVING: it reads a lead at the partner-intake side without crashing.
   CommonJS + browser global HubLead.
   ============================================================================================ */
(function (root) {
  "use strict";
  var VERSION = "0.2";
  var VERTICALS = { auction: 1, retail: 1, services: 1, estate: 1, other: 1 };

  /* @pipeline @error — a refusal, with the field it is about */
  function LeadError(message, path) { this.name = "LeadError"; this.message = message; this.path = path; this.code = "LEAD_REFUSED"; }
  LeadError.prototype = Object.create(Error.prototype);

  /* @validate — text */
  function isStr(v) { return typeof v === "string"; }
  /* @validate — text with something in it */
  function nonEmpty(v) { return isStr(v) && v.trim().length > 0; }
  /* @validate — a web address */
  function isHttpUrl(v) { return isStr(v) && /^https?:\/\/[^\s]+$/.test(v); }
  /* @validate — shaped like an email address */
  function isEmail(v) { return isStr(v) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
  /* @validate — a whole, finite number */
  function isInt(v) { return typeof v === "number" && isFinite(v) && Math.floor(v) === v; }

  /* a value is a volume estimate (an HubVolume.estimate result) if it carries the whole-cents forecast. */
  /* @pipeline @validate — why a volume estimate cannot be used, in words, or null; it must carry the assumption it rests on */
  function volumeProblem(vol) {
    if (!vol || typeof vol !== "object") return "a volume estimate is required (run HubVolume.estimate first)";
    if (!isInt(vol.monthlyCardVolumeCents) || vol.monthlyCardVolumeCents < 0) return "volume.monthlyCardVolumeCents must be whole cents >= 0";
    if (!isInt(vol.annualCardVolumeCents) || vol.annualCardVolumeCents < 0) return "volume.annualCardVolumeCents must be whole cents >= 0";
    if (typeof vol.cardSharePct !== "number") return "volume.cardSharePct must be present (the surfaced assumption)";
    return null;
  }

  /* @pipeline — normalise the referral partner: a bare string is the partner name; an object may carry name + id. The NAME is
     required — a lead with no partner to attribute the residual to is worthless, so buildLead refuses it. */
  function normalizePartner(p) {
    if (nonEmpty(p)) return { name: String(p).trim(), id: "" };
    if (p && typeof p === "object" && nonEmpty(p.name)) return { name: String(p.name).trim(), id: nonEmpty(p.id) ? String(p.id).trim() : "" };
    return null;
  }

  /* @pipeline @build — STRICT. business identity + a volume estimate + a referral partner -> a routeable lead. Throws on
     anything incomplete. The lead starts "new" (captured, not yet registered with the processor); call
     markSubmitted() to stake the referral claim. opts.partner is required; opts.source/campaign feed attribution. */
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
    var partner = normalizePartner(opts.partner);
    if (!partner) throw new LeadError("opts.partner (the referral partner who earns the residual) is required", "referralPartner");

    return {
      leadVersion: VERSION,
      created: opts.created || new Date().toISOString(),
      status: "new",
      /* WHO earns the residual on this account. Required: no partner, no referral claim. */
      referralPartner: partner,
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
      /* the referral claim: empty until markSubmitted() registers the merchant with the processor in writing. */
      submission: { submittedAt: null, ref: "", via: "" },
      attribution: {
        source: nonEmpty(opts.source) ? String(opts.source).trim() : "open-network",
        campaign: nonEmpty(opts.campaign) ? String(opts.campaign).trim() : ""
      }
    };
  }

  /* @pipeline — stake the referral claim: record WHEN and HOW this merchant was registered with the processor
     in writing, and advance "new" -> "submitted". Returns a NEW lead (does not mutate). This dated, attributed
     stamp is the thing that earns the residual, so it refuses a lead that names no referral partner.
     opts: { at (ISO, default now), ref (the submission/confirmation reference), via (channel, default "written") }. */
  function markSubmitted(lead, opts) {
    opts = opts || {};
    if (!lead || typeof lead !== "object") throw new LeadError("a lead is required", "lead");
    if (!lead.referralPartner || !nonEmpty(lead.referralPartner.name)) throw new LeadError("cannot submit a lead with no referral partner to attribute the residual to", "referralPartner");
    var out = Object.assign({}, lead);
    out.referralPartner = Object.assign({}, lead.referralPartner);
    out.submission = {
      submittedAt: nonEmpty(opts.at) ? String(opts.at).trim() : new Date().toISOString(),
      ref: nonEmpty(opts.ref) ? String(opts.ref).trim() : "",
      via: nonEmpty(opts.via) ? String(opts.via).trim() : "written"
    };
    if (out.status === "new") out.status = "submitted";
    return out;
  }

  /* @validate — FORGIVING. read a lead at intake without crashing; return {ok, problems, lead}. A lead that names
     no referral partner is flagged (not thrown): at intake we still want to SEE it, not crash. */
  function validateLead(lead) {
    var problems = [];
    if (!lead || typeof lead !== "object") return { ok: false, problems: [{ path: "lead", msg: "not an object" }], lead: null };
    var b = lead.business || {};
    if (!nonEmpty(b.name)) problems.push({ path: "business.name", msg: "missing" });
    if (!isEmail(b.email)) problems.push({ path: "business.email", msg: "invalid" });
    if (!isHttpUrl(b.siteUrl)) problems.push({ path: "business.siteUrl", msg: "invalid" });
    if (!lead.referralPartner || !nonEmpty(lead.referralPartner.name)) problems.push({ path: "referralPartner", msg: "missing" });
    var vp = volumeProblem(lead.volume);
    if (vp) problems.push({ path: "volume", msg: vp });
    return { ok: problems.length === 0, problems: problems, lead: lead };
  }

  var api = { VERSION: VERSION, VERTICALS: VERTICALS, LeadError: LeadError, buildLead: buildLead, markSubmitted: markSubmitted, validateLead: validateLead };
  if (typeof module === "object" && module !== null && module.exports) { module.exports = api; }
  if (root) { root.HubLead = api; }
})(typeof window !== "undefined" ? window : null);
