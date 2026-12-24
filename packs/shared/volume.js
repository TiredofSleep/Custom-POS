/* @pipeline @money — a site's own past sales turned into a monthly card volume, with every assumption named in the answer */
/* ============================================================================================
   Volume estimator (shared lib, unit A3) — turn a site's own sales into an estimated monthly/annual
   CARD-PROCESSING VOLUME. This is the number a processing partner underwrites and prices on, so handing them a
   lead with this attached is the hook in the acquisition pipeline (see docs/OPEN-PROCESSING-HUB.md).

   It is honest by construction: every figure is derived from the site's real sales, every ASSUMPTION (what
   fraction of gross is paid by card, the cadence it infers) is named in the output and in mathText, and nothing
   assumed is presented as measured. Whole cents throughout. Pure, no deps; CommonJS + browser global HubVolume.

   Not auction-specific in spirit: feed it any vertical's per-period gross and it forecasts card volume. For
   auctions the per-sale "gross" is the buyer-side total (hammer + premium + tax), which feemath.js computes.
   ============================================================================================ */
(function (root) {
  "use strict";
  var VERSION = "0.1";
  var MAX_CENTS = 100 * 1000 * 1000 * 100;        /* $100,000,000 per sale ceiling, same discipline as the others */
  var DAYS_PER_MONTH = 30.4375;                    /* 365.25 / 12 */

  /* @pipeline @error — a refusal, with the field it is about */
  function VolumeError(message, path) { this.name = "VolumeError"; this.message = message; this.path = path; this.code = "VOLUME_REFUSED"; }
  VolumeError.prototype = Object.create(Error.prototype);

  /* @validate — a whole, finite number */
  function isInt(v) { return typeof v === "number" && isFinite(v) && Math.floor(v) === v; }
  /* @validate — a finite number */
  function isNum(v) { return typeof v === "number" && isFinite(v); }
  /* @clock — a calendar date as a day number, or null */
  function dayNo(s) { var t = Date.parse(s + "T00:00:00Z"); return isNaN(t) ? null : Math.floor(t / 86400000); }
  /* @render @money — whole cents as dollars */
  function fmt(cents) {
    var neg = cents < 0, n = Math.abs(cents);
    var s = (Math.floor(n / 100)).toLocaleString("en-US") + "." + ("0" + (n % 100)).slice(-2);
    return (neg ? "-$" : "$") + s;
  }

  /* @pipeline @money — forecast card-processing volume from a list of the site's sales.
       sales: [{ saleDate:"YYYY-MM-DD", grossCents:int>=0 }]  (grossCents = buyer-side gross for that sale)
       opts.cardSharePct: assumed share of gross paid by card, 0..100 (default 85, and SAID so in the output)
     Returns the totals, the inferred cadence, the monthly + annual card-volume estimate, the assumptions, and a
     line-by-line mathText. Refuses anything it cannot honestly forecast (needs >= 2 dated sales, or an explicit
     salesPerMonth cadence, so it never fabricates a cadence from a single point). */
  function estimate(sales, opts) {
    opts = opts || {};
    if (!Array.isArray(sales) || !sales.length) throw new VolumeError("sales must be a non-empty array", "sales");
    var share = opts.cardSharePct == null ? 85 : opts.cardSharePct;
    if (!isNum(share) || share < 0 || share > 100) throw new VolumeError("cardSharePct must be between 0 and 100", "cardSharePct");

    var days = [], total = 0;
    sales.forEach(function (s, i) {
      var p = "sales[" + i + "]";
      if (!s || typeof s !== "object") throw new VolumeError("a sale must be an object", p);
      if (!isInt(s.grossCents) || s.grossCents < 0 || s.grossCents > MAX_CENTS) throw new VolumeError("grossCents must be a whole cents amount in range", p + ".grossCents");
      var d = dayNo(s.saleDate);
      if (d === null) throw new VolumeError("saleDate must be YYYY-MM-DD", p + ".saleDate");
      days.push(d); total += s.grossCents;
    });

    var count = sales.length;
    var cardVolumeCents = Math.round(total * (share / 100));           /* card volume over the whole observed window */
    var avgSaleCardCents = Math.round(cardVolumeCents / count);

    /* cadence: either given explicitly, or inferred from the spread of sale dates. N dated sales span (N-1)
       intervals, so the rate is (N-1)/spanDays — inferring it from N/spanDays would overstate the cadence. */
    var salesPerMonth, cadenceBasis, spanDays = null;
    if (opts.salesPerMonth != null) {
      if (!isNum(opts.salesPerMonth) || opts.salesPerMonth <= 0) throw new VolumeError("salesPerMonth must be > 0", "salesPerMonth");
      salesPerMonth = opts.salesPerMonth; cadenceBasis = "given (" + salesPerMonth + "/month)";
    } else {
      if (count < 2) throw new VolumeError("need at least 2 dated sales to infer a cadence, or pass opts.salesPerMonth", "sales");
      var min = Math.min.apply(null, days), max = Math.max.apply(null, days);
      spanDays = max - min;
      if (spanDays <= 0) throw new VolumeError("sales must span more than one day to infer a cadence, or pass opts.salesPerMonth", "sales");
      salesPerMonth = ((count - 1) / spanDays) * DAYS_PER_MONTH;
      cadenceBasis = count + " sales across " + spanDays + " days";
    }

    var monthlyCardVolumeCents = Math.round(avgSaleCardCents * salesPerMonth);
    var annualCardVolumeCents = monthlyCardVolumeCents * 12;

    var math = [
      count + " sales, buyer-side gross " + fmt(total) + " (avg " + fmt(Math.round(total / count)) + "/sale)",
      "card volume = " + fmt(total) + " x " + share + "% paid-by-card (ASSUMED) = " + fmt(cardVolumeCents),
      "cadence: " + cadenceBasis + " => " + (Math.round(salesPerMonth * 100) / 100) + " sales/month",
      "monthly card volume = " + fmt(avgSaleCardCents) + "/sale x " + (Math.round(salesPerMonth * 100) / 100) + " = " + fmt(monthlyCardVolumeCents),
      "annual = " + fmt(monthlyCardVolumeCents) + " x 12 = " + fmt(annualCardVolumeCents)
    ];

    return {
      version: VERSION, salesCount: count, totalGrossCents: total, avgSaleGrossCents: Math.round(total / count),
      cardSharePct: share, cardVolumeCents: cardVolumeCents, avgSaleCardCents: avgSaleCardCents,
      spanDays: spanDays, salesPerMonth: salesPerMonth,
      monthlyCardVolumeCents: monthlyCardVolumeCents, annualCardVolumeCents: annualCardVolumeCents,
      assumptions: { cardSharePct: share, note: "cardSharePct is an assumption, not measured; figures are an estimate for underwriting, derived from the site's own sales." },
      mathText: math.join("\n")
    };
  }

  var api = { VERSION: VERSION, MAX_CENTS: MAX_CENTS, DAYS_PER_MONTH: DAYS_PER_MONTH, VolumeError: VolumeError, formatCents: fmt, estimate: estimate };
  if (typeof module === "object" && module !== null && module.exports) { module.exports = api; }
  if (root) { root.HubVolume = api; }
})(typeof window !== "undefined" ? window : null);
