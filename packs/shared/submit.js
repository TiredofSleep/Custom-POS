/* @pipeline @docs — the written registration that stakes a referral: a dated document and a reference, whichever way it is then delivered */
/* ============================================================================================
   Submission (shared lib, unit A7) — turn a lead into the WRITTEN REGISTRATION the operator delivers to the
   processing partner, up front, to stake the referral claim (see docs/OPEN-PROCESSING-HUB.md). The residual is only
   earned on a merchant the operator registered IN WRITING before the processor had its own relationship with them,
   so this is the artifact that makes "in writing" real: a dated, attributed registration document.

   CHANNEL-AGNOSTIC on purpose. The same registration text works as an email body, a paste into a partner portal, or
   a printed/handed form — because the real partner intake channel is a per-deployment detail we don't hardcode.
   buildRegistration() produces the document + a stable reference + the normalized channel + the submission time;
   the caller then stakes the claim with HubLead.markSubmitted({ at, ref, via }) and DELIVERS the document by
   whatever channel the partner uses (deliver() here is a thin, explicit seam — it does NOT send anything itself).

   Dependency-free and pure: no network, no storage, no cross-module require. STRICT on build (an incomplete lead
   can't be registered) but it NEVER collects or emits sensitive underwriting data — the document carries only the
   light fields, same boundary as lead.js. CommonJS + browser global HubSubmit.
   ============================================================================================ */
(function (root) {
  "use strict";
  var VERSION = "0.1";
  /* the delivery channels the document is written to suit; the partner's real channel is chosen per deployment. */
  var CHANNELS = { email: "email", portal: "portal", form: "form" };
  var DEFAULT_CHANNEL = "email";

  /* @pipeline @error — a refusal, with the field it is about */
  function SubmitError(message, path) { this.name = "SubmitError"; this.message = message; this.path = path; this.code = "SUBMIT_REFUSED"; }
  SubmitError.prototype = Object.create(Error.prototype);

  /* @validate — text */
  function isStr(v) { return typeof v === "string"; }
  /* @validate — text with something in it */
  function nonEmpty(v) { return isStr(v) && v.trim().length > 0; }
  /* @validate — a whole, finite number */
  function isInt(v) { return typeof v === "number" && isFinite(v) && Math.floor(v) === v; }
  /* @render @money — whole cents as dollars */
  function money(cents) { return isInt(cents) ? "$" + (cents / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",") : "$0.00"; }
  /* @render — the day out of a full timestamp */
  function dateOnly(iso) { return isStr(iso) && iso.length >= 10 ? iso.slice(0, 10) : iso; }
  /* @pipeline @parse — a short, stable, non-sensitive token from a string: UPPER alnum, hyphen-separated words, capped. */
  function slug(s, cap) { return String(s || "").toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, cap || 18); }

  /* @pipeline — how it will be delivered; an unknown way falls back to the default */
  function normalizeChannel(c) { return (isStr(c) && CHANNELS[c.toLowerCase().trim()]) || DEFAULT_CHANNEL; }

  /* @pipeline — a reference the operator and partner can both quote for this registration: PARTNER-MERCHANT-YYYYMMDD.
     Deterministic from the same inputs so it's reproducible; opts.ref overrides it entirely. */
  function makeRef(lead, dateStr) {
    var p = slug(lead.referralPartner && lead.referralPartner.name, 10);
    var m = slug(lead.business && lead.business.name, 14);
    var d = String(dateOnly(dateStr) || "").replace(/-/g, "");
    return [p, m, d].filter(Boolean).join("-");
  }

  /* @pipeline @validate — what a lead needs before it can be registered. STRICT: we won't send the partner an unusable registration. */
  function registrableProblem(lead) {
    if (!lead || typeof lead !== "object") return ["a lead is required", "lead"];
    if (!lead.referralPartner || !nonEmpty(lead.referralPartner.name)) return ["no referral partner to attribute the registration to", "referralPartner"];
    var b = lead.business || {};
    if (!nonEmpty(b.name)) return ["business.name is required", "business.name"];
    if (!nonEmpty(b.siteUrl)) return ["business.siteUrl is required", "business.siteUrl"];
    var v = lead.volume || {};
    if (!isInt(v.monthlyCardVolumeCents) || v.monthlyCardVolumeCents < 0) return ["a volume forecast is required", "volume"];
    return null;
  }

  /* @pipeline @docs — the written registration itself — the light, dated, attributed text. Carries ONLY the referral fields; it must
     never echo sensitive underwriting data even if a caller smuggled some onto the lead. */
  function renderDocument(lead, channel, ref, dateStr) {
    var b = lead.business, v = lead.volume, partner = lead.referralPartner.name;
    var contact = [b.contact, b.email, b.phone].filter(nonEmpty).join("  ");
    var lines = [
      "MERCHANT REFERRAL — REGISTRATION",
      "Submitted in writing on " + dateOnly(dateStr) + " by " + partner + " (referral partner).",
      "",
      "Merchant: " + b.name,
      contact ? "Contact: " + contact : null,
      nonEmpty(b.location) ? "Location: " + b.location : null,
      "Business type: " + (b.vertical || "other"),
      "Website: " + b.siteUrl,
      "",
      "Estimated monthly card volume: " + money(v.monthlyCardVolumeCents) +
        (isInt(v.annualCardVolumeCents) ? "  (annual ~" + money(v.annualCardVolumeCents) + ")" : ""),
      nonEmpty(v.basis) ? "Basis: " + v.basis : "Basis: estimate derived from the merchant's own sales",
      "",
      "Reference: " + ref,
      "Channel: " + channel,
      "",
      "This registers the merchant above as a referred account of " + partner + " as of the submission date, for",
      "boarding and card processing by the processing partner. Underwriting and card-data handling are the",
      "processing partner's; " + partner + " does not collect SSN/EIN/bank details or handle cardholder data."
    ];
    return lines.filter(function (l) { return l !== null; }).join("\n");
  }

  /* @pipeline — STRICT. lead -> { channel, ref, submittedAt, document, filename }. Does NOT mutate the lead
     and does NOT stamp it (the caller stakes the claim with HubLead.markSubmitted using these fields) and does
     NOT deliver (that is deliver(), the per-deployment seam). opts: { channel, ref, at (ISO, default now) }. */
  function buildRegistration(lead, opts) {
    opts = opts || {};
    var problem = registrableProblem(lead);
    if (problem) throw new SubmitError(problem[0], problem[1]);
    var submittedAt = nonEmpty(opts.at) ? String(opts.at).trim() : new Date().toISOString();
    var channel = normalizeChannel(opts.channel);
    var ref = nonEmpty(opts.ref) ? String(opts.ref).trim() : makeRef(lead, submittedAt);
    return {
      channel: channel,
      ref: ref,
      submittedAt: submittedAt,
      document: renderDocument(lead, channel, ref, submittedAt),
      filename: "registration-" + slug(ref, 40).toLowerCase() + ".txt"
    };
  }

  /* @pipeline @office — the explicit, per-deployment seam. It does NOT send anything on its own (we have no partner endpoint
     or mailbox in a pure library). It returns what the host needs to perform the real delivery, so the delivery code
     is one obvious place to wire — never hidden inside the pipeline. Wire a real email/portal/print adapter here. */
  function deliver(registration, adapter) {
    if (!registration || !nonEmpty(registration.document)) throw new SubmitError("nothing to deliver", "registration");
    if (typeof adapter === "function") return adapter(registration);   /* host-supplied real delivery */
    return { delivered: false, reason: "no delivery adapter wired", channel: registration.channel, ref: registration.ref, document: registration.document };
  }

  var api = { VERSION: VERSION, CHANNELS: CHANNELS, DEFAULT_CHANNEL: DEFAULT_CHANNEL, SubmitError: SubmitError,
    normalizeChannel: normalizeChannel, makeRef: makeRef, buildRegistration: buildRegistration, deliver: deliver };
  if (typeof module === "object" && module !== null && module.exports) { module.exports = api; }
  if (root) { root.HubSubmit = api; }
})(typeof window !== "undefined" ? window : null);
