/* ============================================================================================
   Reconciliation (pack: auction, unit A6) — read settlement records and make `verified` REAL. This is the job
   that closes the loop (docs/OPEN-PROCESSING-HUB.md): a site is verified ONLY because the settlement record shows
   it is a boarded merchant currently settling under the hub — never self-declared. It also turns the estimated
   card volume into MEASURED actual volume, advances the pipeline stage, and reports the estimate-vs-actual variance.

   Processor-agnostic: a settlement record is the minimal { siteHost, periodStart, periodEnd, settledCents,
   txnCount } — whatever the real processor export is, map it to that. Forgiving (settlement data is external):
   skip + count bad records, never throw. Whole cents. CommonJS + browser global AuctionReconcile.
   ============================================================================================ */
(function (root) {
  "use strict";
  var VERSION = "0.1";
  var DAYS_PER_MONTH = 30.4375;

  function isInt(v) { return typeof v === "number" && isFinite(v) && Math.floor(v) === v; }
  function isStr(v) { return typeof v === "string"; }
  function hostOf(url) { try { return new URL(url).host.toLowerCase(); } catch (e) { return null; } }
  function dayNo(s) { var t = Date.parse(s + "T00:00:00Z"); return isNaN(t) ? null : Math.floor(t / 86400000); }

  function settlementOK(s) {
    if (!s || typeof s !== "object") return false;
    if (!isStr(s.siteHost) || !s.siteHost.trim()) return false;
    if (!isInt(s.settledCents) || s.settledCents < 0) return false;
    if (s.txnCount != null && (!isInt(s.txnCount) || s.txnCount < 0)) return false;
    var ps = dayNo(s.periodStart), pe = dayNo(s.periodEnd);
    return ps !== null && pe !== null && pe >= ps;
  }
  function leadOK(l) {
    return l && typeof l === "object" && l.business && isStr(l.business.siteUrl)
      && l.volume && isInt(l.volume.monthlyCardVolumeCents) && l.volume.monthlyCardVolumeCents >= 0;
  }

  /* @reconcile — match leads to settlement by site host, set `verified` strictly from settlement, record measured
     volume, advance the stage, and report variance. opts.asOf (YYYY-MM-DD, default today) and
     opts.verifyWithinDays (default 45): a settlement must be that recent to count as *currently* settling. */
  function reconcile(leads, settlements, opts) {
    opts = opts || {};
    var asOfDay = opts.asOf ? dayNo(opts.asOf) : Math.floor(Date.now() / 86400000);
    var within = isInt(opts.verifyWithinDays) ? opts.verifyWithinDays : 45;

    /* index good settlements by host, keeping the most recent period per host */
    var idx = {}, droppedSettlements = 0;
    (Array.isArray(settlements) ? settlements : []).forEach(function (s) {
      if (!settlementOK(s)) { droppedSettlements++; return; }
      var h = String(s.siteHost).toLowerCase();
      var rec = { host: h, ps: dayNo(s.periodStart), pe: dayNo(s.periodEnd), settledCents: s.settledCents, txnCount: isInt(s.txnCount) ? s.txnCount : null, periodStart: s.periodStart, periodEnd: s.periodEnd };
      if (!idx[h] || rec.pe > idx[h].pe) idx[h] = rec;
    });

    var outLeads = [], droppedLeads = 0, usable = 0, matched = 0, verifiedCount = 0;
    var totalEst = 0, totalActual = 0, variances = [];

    (Array.isArray(leads) ? leads : []).forEach(function (l) {
      if (!leadOK(l)) { droppedLeads++; return; }
      usable++;
      var est = l.volume.monthlyCardVolumeCents;
      totalEst += est;
      var h = hostOf(l.business.siteUrl);
      var s = h ? idx[h] : null;
      var out = Object.assign({}, l, { verified: false });

      if (s) {
        matched++;
        var span = s.pe - s.ps;
        var actualMonthly = span > 0 ? Math.round(s.settledCents / span * DAYS_PER_MONTH) : s.settledCents;
        var recent = (asOfDay - s.pe) <= within;
        out.volume = Object.assign({}, l.volume, { actualMonthlyCents: actualMonthly, settledCents: s.settledCents, txnCount: s.txnCount, period: s.periodStart + "/" + s.periodEnd, measured: true });
        if (recent) {
          out.verified = true;
          out.status = s.settledCents > 0 ? "live" : "boarded";
          verifiedCount++;
          totalActual += actualMonthly;
          variances.push({ site: h, estimatedMonthlyCents: est, actualMonthlyCents: actualMonthly, variancePct: est > 0 ? Math.round((actualMonthly - est) / est * 1000) / 10 : null });
        }
      }
      outLeads.push(out);
    });

    return {
      version: VERSION, asOf: opts.asOf || null,
      leads: outLeads,
      report: {
        usable: usable, matched: matched, unmatched: usable - matched, verified: verifiedCount,
        droppedLeads: droppedLeads, droppedSettlements: droppedSettlements,
        totalEstimatedMonthlyCents: totalEst, totalActualMonthlyCents: totalActual, variances: variances
      }
    };
  }

  /* @isVerified — the single source of truth for the badge: a settlement record, present and recent. Never a
     self-declared flag. Exposed so the feed/discovery layer sets `verified` from exactly the same rule. */
  function isVerified(settlement, opts) {
    opts = opts || {};
    if (!settlementOK(settlement)) return false;
    var asOfDay = opts.asOf ? dayNo(opts.asOf) : Math.floor(Date.now() / 86400000);
    var within = isInt(opts.verifyWithinDays) ? opts.verifyWithinDays : 45;
    return (asOfDay - dayNo(settlement.periodEnd)) <= within;
  }

  var api = { VERSION: VERSION, DAYS_PER_MONTH: DAYS_PER_MONTH, hostOf: hostOf, reconcile: reconcile, isVerified: isVerified };
  if (typeof module === "object" && module !== null && module.exports) { module.exports = api; }
  if (root) { root.AuctionReconcile = api; }
})(typeof window !== "undefined" ? window : null);
