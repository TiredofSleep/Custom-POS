/* @pipeline @report — every merchant rolled up for the office: how many at each stage, how much card volume, and where they came from */
/* ============================================================================================
   Pipeline roll-up (shared lib, unit A5) — aggregate boarding referrals (from lead.js) into the deal-flow
   picture the processing partner never builds for themselves: how many merchants are in each stage, how much
   card volume that represents, and where they came from (attribution). This is what we present to the partner —
   they keep their paper forms; we keep the pipeline (see docs/OPEN-PROCESSING-HUB.md).

   Dependency-free and FORGIVING: it reads a bag of (possibly messy) referral records, skips the ones it can't
   read and reports how many, and never throws on garbage — a dashboard must not crash on one bad record.
   Whole cents throughout. CommonJS + browser global HubPipeline.
   ============================================================================================ */
(function (root) {
  "use strict";
  var VERSION = "0.1";
  var STAGES = ["new", "submitted", "boarded", "live", "declined"];   /* display order */
  var WON = { boarded: 1, live: 1 };          /* a merchant that is (or is about to be) processing = revenue */
  var ACTIVE = { new: 1, submitted: 1 };       /* still in flight */

  /* @validate — a whole, finite number */
  function isInt(v) { return typeof v === "number" && isFinite(v) && Math.floor(v) === v; }
  /* @validate — text */
  function isStr(v) { return typeof v === "string"; }

  /* @pipeline @validate — a record is usable if it carries a whole-cents monthly forecast and a status string. */
  function usable(r) {
    return r && typeof r === "object" && r.volume && isInt(r.volume.monthlyCardVolumeCents) && r.volume.monthlyCardVolumeCents >= 0
      && isStr(r.status) && r.status.length > 0;
  }

  /* @pipeline @report — roll a list of referrals into stage counts, volume by stage, attribution by source, the won
     total and the conversion rate. Never throws; unusable records are skipped and counted in `dropped`. */
  function summarize(leads) {
    var byStage = {}, bySource = {}, dropped = 0, count = 0;
    var totalMonthly = 0, totalAnnual = 0, wonMonthly = 0, wonCount = 0, activeMonthly = 0;
    STAGES.concat(["other"]).forEach(function (s) { byStage[s] = { count: 0, monthlyCents: 0 }; });

    (Array.isArray(leads) ? leads : []).forEach(function (r) {
      if (!usable(r)) { dropped++; return; }
      count++;
      var m = r.volume.monthlyCardVolumeCents;
      var a = isInt(r.volume.annualCardVolumeCents) ? r.volume.annualCardVolumeCents : m * 12;
      var stage = STAGES.indexOf(r.status) >= 0 ? r.status : "other";
      byStage[stage].count++; byStage[stage].monthlyCents += m;
      totalMonthly += m; totalAnnual += a;
      if (WON[r.status]) { wonCount++; wonMonthly += m; }
      if (ACTIVE[r.status]) { activeMonthly += m; }
      var src = (r.attribution && isStr(r.attribution.source) && r.attribution.source) || "unknown";
      if (!bySource[src]) bySource[src] = { count: 0, monthlyCents: 0, wonCount: 0 };
      bySource[src].count++; bySource[src].monthlyCents += m;
      if (WON[r.status]) bySource[src].wonCount++;
    });

    return {
      version: VERSION, stages: STAGES.slice(), count: count, dropped: dropped,
      byStage: byStage, bySource: bySource,
      totalMonthlyCents: totalMonthly, totalAnnualCents: totalAnnual,
      wonCount: wonCount, wonMonthlyCents: wonMonthly, wonAnnualCents: wonMonthly * 12,
      activeMonthlyCents: activeMonthly,
      conversionPct: count ? Math.round((wonCount / count) * 1000) / 10 : 0
    };
  }

  /* @pipeline — the actionable slice: the new referrals not yet handed to the partner, newest-volume first. */
  function toSend(leads) {
    return (Array.isArray(leads) ? leads : []).filter(function (r) { return usable(r) && r.status === "new"; })
      .sort(function (x, y) { return y.volume.monthlyCardVolumeCents - x.volume.monthlyCardVolumeCents; });
  }

  var api = { VERSION: VERSION, STAGES: STAGES, WON: WON, ACTIVE: ACTIVE, summarize: summarize, toSend: toSend };
  if (typeof module === "object" && module !== null && module.exports) { module.exports = api; }
  if (root) { root.HubPipeline = api; }
})(typeof window !== "undefined" ? window : null);
