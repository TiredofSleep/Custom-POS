/* @reconcile @money — read the processor's statement and let it alone decide who is verified; reports actual against estimate, and who is missing */
/* ============================================================================================
   Reconciliation (shared lib, unit A6) — read the processor's monthly RESIDUAL STATEMENT and make `verified`
   REAL. This is the job that closes the loop (docs/OPEN-PROCESSING-HUB.md): a merchant is verified ONLY because the
   statement shows it is a boarded account currently settling under the rail — never self-declared. It also turns
   the estimated card volume into MEASURED actual volume, advances the stage, reports the estimate-vs-actual
   variance, surfaces the residual the statement says we are owed, and flags boarded merchants that are MISSING from
   the statement (a residual we should be seeing and are not).

   Keyed the way the real statement is keyed: by MERCHANT NAME (and merchant id / MID once the account is boarded),
   NOT by website — the processor's statement does not know our site hosts. A statement line is the minimal
     { merchantName, mid?, periodStart, periodEnd, settledCents, txnCount?, agencyRevenueCents?, partnerShareCents?, offsetCents? }
   — whatever the real processor export is, map it to that. The money figures (agency revenue, our share, offsets)
   are carried STRAIGHT FROM the statement: this library computes no split and bakes in no rate — the commercial
   terms are confidential and live only in the statement itself.

   Forgiving (statement data is external): skip + count bad records, never throw. Whole cents.
   CommonJS + browser global HubReconcile.
   ============================================================================================ */
(function (root) {
  "use strict";
  var VERSION = "0.2";
  var DAYS_PER_MONTH = 30.4375;
  var BOARDED = { boarded: 1, live: 1 };   /* input statuses that mean "we expect a residual for this account" */

  /* @validate — a whole, finite number */
  function isInt(v) { return typeof v === "number" && isFinite(v) && Math.floor(v) === v; }
  /* @validate — text */
  function isStr(v) { return typeof v === "string"; }
  /* @reconcile @parse — the site a web address belongs to, or null */
  function hostOf(url) { try { return new URL(url).host.toLowerCase(); } catch (e) { return null; } }
  /* @reconcile @clock — a calendar date as a day number, or null */
  function dayNo(s) { var t = Date.parse(s + "T00:00:00Z"); return isNaN(t) ? null : Math.floor(t / 86400000); }
  /* @reconcile @parse — the match key: a merchant name normalised so "Ridgeline Auction Co." and "ridgeline auction co" collide. */
  function nameKey(s) { return isStr(s) ? s.toLowerCase().replace(/[.,]/g, "").replace(/\s+/g, " ").trim() : ""; }
  /* @reconcile @money — whole cents, or null when the statement does not say; never a made-up zero */
  function optCents(v) { return isInt(v) && v >= 0 ? v : null; }

  /* @reconcile @validate — a statement line good enough to act on: a name, whole cents, and a real period */
  function statementOK(s) {
    if (!s || typeof s !== "object") return false;
    if (!nameKey(s.merchantName)) return false;
    if (!isInt(s.settledCents) || s.settledCents < 0) return false;
    if (s.txnCount != null && (!isInt(s.txnCount) || s.txnCount < 0)) return false;
    var ps = dayNo(s.periodStart), pe = dayNo(s.periodEnd);
    return ps !== null && pe !== null && pe >= ps;
  }
  /* @reconcile @validate — a merchant that can be matched: a name, a website field and a forecast */
  function leadOK(l) {
    return l && typeof l === "object" && l.business && isStr(l.business.siteUrl) && nonEmptyName(l)
      && l.volume && isInt(l.volume.monthlyCardVolumeCents) && l.volume.monthlyCardVolumeCents >= 0;
  }
  /* @reconcile @validate — a merchant with a name left after tidying */
  function nonEmptyName(l) { return l.business && isStr(l.business.name) && nameKey(l.business.name).length > 0; }

  /* @reconcile — match leads to statement lines by merchant name, set `verified` strictly from a recent statement,
     record measured volume + the residual the statement reports, advance the stage, report variance, and flag
     boarded merchants that are absent from the statement. opts.asOf (YYYY-MM-DD, default today) and
     opts.verifyWithinDays (default 45): a statement period must be that recent to count as *currently* settling. */
  function reconcile(leads, statements, opts) {
    opts = opts || {};
    var asOfDay = opts.asOf ? dayNo(opts.asOf) : Math.floor(Date.now() / 86400000);
    var within = isInt(opts.verifyWithinDays) ? opts.verifyWithinDays : 45;

    /* index good statement lines by merchant-name key, keeping the most recent period per merchant */
    var idx = {}, droppedStatements = 0;
    (Array.isArray(statements) ? statements : []).forEach(function (s) {
      if (!statementOK(s)) { droppedStatements++; return; }
      var k = nameKey(s.merchantName);
      var rec = {
        key: k, merchantName: s.merchantName, mid: nonEmpty(s.mid) ? String(s.mid).trim() : null,
        ps: dayNo(s.periodStart), pe: dayNo(s.periodEnd), periodStart: s.periodStart, periodEnd: s.periodEnd,
        settledCents: s.settledCents, txnCount: isInt(s.txnCount) ? s.txnCount : null,
        agencyRevenueCents: optCents(s.agencyRevenueCents), partnerShareCents: optCents(s.partnerShareCents), offsetCents: optCents(s.offsetCents)
      };
      if (!idx[k] || rec.pe > idx[k].pe) idx[k] = rec;
    });

    var outLeads = [], droppedLeads = 0, usable = 0, matched = 0, verifiedCount = 0;
    var totalEst = 0, totalActual = 0, totalPartnerShare = 0, variances = [], boardedButUnsettled = [];

    (Array.isArray(leads) ? leads : []).forEach(function (l) {
      if (!leadOK(l)) { droppedLeads++; return; }
      usable++;
      var est = l.volume.monthlyCardVolumeCents;
      totalEst += est;
      var k = nameKey(l.business.name);
      var s = idx[k] || null;
      var out = Object.assign({}, l, { verified: false });

      if (s) {
        matched++;
        var span = s.pe - s.ps;
        var actualMonthly = span > 0 ? Math.round(s.settledCents / span * DAYS_PER_MONTH) : s.settledCents;
        var recent = (asOfDay - s.pe) <= within;
        out.mid = s.mid;
        out.volume = Object.assign({}, l.volume, { actualMonthlyCents: actualMonthly, settledCents: s.settledCents, txnCount: s.txnCount, period: s.periodStart + "/" + s.periodEnd, measured: true });
        /* the money comes straight off the statement — we compute no split and know no rate here */
        out.residual = { agencyRevenueCents: s.agencyRevenueCents, partnerShareCents: s.partnerShareCents, offsetCents: s.offsetCents };
        if (recent) {
          out.verified = true;
          out.status = s.settledCents > 0 ? "live" : "boarded";
          verifiedCount++;
          totalActual += actualMonthly;
          if (s.partnerShareCents != null) totalPartnerShare += s.partnerShareCents;
          variances.push({ merchant: s.merchantName, estimatedMonthlyCents: est, actualMonthlyCents: actualMonthly, variancePct: est > 0 ? Math.round((actualMonthly - est) / est * 1000) / 10 : null });
        }
      } else if (BOARDED[l.status]) {
        /* we think this account is boarded/live, but it is not on the statement — a residual we should be seeing */
        boardedButUnsettled.push({ merchant: l.business.name, status: l.status });
      }
      outLeads.push(out);
    });

    return {
      version: VERSION, asOf: opts.asOf || null,
      leads: outLeads,
      report: {
        usable: usable, matched: matched, unmatched: usable - matched, verified: verifiedCount,
        droppedLeads: droppedLeads, droppedStatements: droppedStatements,
        totalEstimatedMonthlyCents: totalEst, totalActualMonthlyCents: totalActual,
        totalPartnerShareCents: totalPartnerShare,
        boardedButUnsettled: boardedButUnsettled, variances: variances
      }
    };
  }

  /* @reconcile @invariant — the single source of truth for the badge: a statement line, present and recent. Never a
     self-declared flag. Exposed so the feed/discovery layer sets `verified` from exactly the same rule. */
  function isVerified(statement, opts) {
    opts = opts || {};
    if (!statementOK(statement)) return false;
    var asOfDay = opts.asOf ? dayNo(opts.asOf) : Math.floor(Date.now() / 86400000);
    var within = isInt(opts.verifyWithinDays) ? opts.verifyWithinDays : 45;
    return (asOfDay - dayNo(statement.periodEnd)) <= within;
  }

  /* @validate — text with something in it */
  function nonEmpty(v) { return isStr(v) && v.trim().length > 0; }

  var api = { VERSION: VERSION, DAYS_PER_MONTH: DAYS_PER_MONTH, hostOf: hostOf, nameKey: nameKey, reconcile: reconcile, isVerified: isVerified };
  if (typeof module === "object" && module !== null && module.exports) { module.exports = api; }
  if (root) { root.HubReconcile = api; }
})(typeof window !== "undefined" ? window : null);
