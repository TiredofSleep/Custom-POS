/* a practice shop's server: the real hub in a web page, built by facts/practice/build.js. Do not edit, rebuild (npm run ready) */
(function (G) {
'use strict';
const mods = {}, had = {}; let node = null;
function def(k, table, fn) { mods[k] = { table: table, fn: fn }; }
function load(k) { if (had[k]) return had[k].exports; const m = mods[k]; if (!m) throw new Error(k + ' is not part of the practice shop'); const mod = had[k] = { exports: {} }, need = function (s) { const t = m.table[s]; if (!t) throw new Error(k + ': no ' + s); return t[0] === '=' ? node[t.slice(1)] : t[0] === '-' ? {} : load(t); }, n = node || {}; m.fn(mod, mod.exports, need, n.process, n.Buffer, n.later, '/'); return mod.exports; }
def("../packs/auction/feemath.js", {}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
/* ============================================================================
 * AUCTION FEE MATH (pack: auction, unit A1) — the pure money math an auction company settles with: the consignor's
 * commission and schedule fees, the buyer's premium, sales tax by class, the buyer's invoice and the consignor's
 * settlement statement. MATH_VERSION 1.
 * @money @price @tax @invariant — owns every auction money number; refuses any input it cannot compute exactly
 * ----------------------------------------------------------------------------
 * The rules it enforces (README.md in this folder says them in plain words):
 *   - Whole cents everywhere. Rates are whole basis points (1000 = 10.00%). Tax rates are whole thousandths of a
 *     percent (9875 = 9.875%).
 *   - Rounding is half up, done ONCE, at the level the rule names: roundBp = (cents*bp + 5000) div 10000.
 *   - Every amount is a whole number of cents from 0 to MAX_CENTS ($10,000,000.00), a sold price is at least 1 cent,
 *     and every total stays under the same ceiling. A float, a string, NaN, a negative, an unknown field (a typo) or
 *     anything above the ceiling is REFUSED with a FeeMathError. Nothing is ever coerced or clipped.
 *   - Inputs are never changed. No requires, no clock, no I/O, no randomness: the same input gives the same output.
 *   - Every result carries mathVersion and mathText, the arithmetic written out for a person to check.
 * Loads as CommonJS (module.exports) and, in a browser, as the global AuctionFeeMath.
 * ========================================================================== */
(function (factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module !== null && module.exports) { module.exports = api; }
  if (typeof window === 'object' && window !== null) { window.AuctionFeeMath = api; }
  else if (typeof self === 'object' && self !== null) { self.AuctionFeeMath = api; }
}(function () {
  'use strict';

  const MATH_VERSION = 1;
  const MAX_CENTS = 1000 * 1000 * 1000;   /* $10,000,000.00: the ceiling for any one amount and for any total */
  const MAX_BP = 10000;                   /* 100.00% */
  const MAX_MILLI_PCT = 100000;           /* 100.000% */
  const MAX_QTY = MAX_CENTS;              /* the plan sets no quantity ceiling, so it reuses the one number; unit x qty can pass 2^53 only far above the money ceiling, so the line check after the multiply stays exact */
  const BP_ONE = 10000;                   /* basis points in 100% */
  const EXACT_HELD = 16;                  /* consignor basis: held lines up to which every way they could end is tried (65,536 ways, a few milliseconds) */
  const MILLI_ONE = 100000;               /* thousandths of a percent in 100% */

  const KINDS = ['flat', 'sliding', 'incremental'];
  const BASES = ['item', 'line', 'consignor'];
  const MODES = ['each', 'onemoney', 'choice'];
  const CHANNELS = ['floor', 'online', 'phone', 'absentee'];
  const TAX_CLASSES = ['general', 'farm', 'titled', 'other'];
  const TAX_RULES = ['taxable', 'exemptWithCert', 'exempt'];
  const FEE_KINDS = ['card', 'storage', 'title', 'other'];
  const ADJ_KINDS = ['writeoff', 'waive', 'correction'];
  const PAY_METHODS = ['cash', 'check', 'card', 'wire', 'ach', 'platform', 'other'];
  const RISKS = ['consignor', 'house'];

  const SCHED_KEYS = ['kind', 'basis', 'brackets', 'minCents', 'capCents', 'lotFeeCents', 'noSaleFeeCents',
    'titledNoSaleFeeCents', 'buybackFee', 'lotFeeOn'];
  const PREM_KEYS = ['kind', 'brackets', 'capCents', 'minCents'];
  const TAX_KEYS = ['rateMilliPct', 'premiumTaxed', 'classes', 'certValidOnExpiryDay', 'certWithoutExpiryCounts'];
  const TERMS_KEYS = ['v', 'premium', 'tax', 'rounding', 'cardFeeBp', 'payByHours', 'pickupBusinessDays',
    'storagePerDayCents', 'confirmAboveCents', 'record'];
  const LINE_KEYS = ['lotNo', 'line', 'hammerId', 'bidderNo', 'contractId', 'title', 'unitCents', 'qty', 'mode',
    'channel', 'taxClass', 'passed', 'buyback', 'titled', 'held', 'buyerBalanceCents', 'buyerForgivenCents'];
  const TAX_LINE_KEYS = ['lotNo', 'line', 'taxClass', 'lineCents', 'premiumCents', 'premiumExact'];
  const CERT_KEYS = ['certId', 'partyId', 'state', 'form', 'number', 'expires', 'photoId'];
  const PAY_KEYS = ['payId', 'cents', 'method', 'ref', 'drawerId', 'voided', 'returned', 'refundedCents'];
  const FEE_KEYS = ['kind', 'cents', 'rateBp', 'reason'];
  const ADJ_KEYS = ['kind', 'cents', 'reason'];
  const EXPENSE_KEYS = ['cents', 'what'];
  const ADVANCE_KEYS = ['cents', 'method', 'ref'];
  const CONTRACT_KEYS = ['contractId', 'partyId', 'saleId', 'schedule', 'charges', 'absolute', 'unpaidRisk',
    'settleBusinessDays', 'signedOn', 'docPhotoId', 'forgivenCountsAsPaid'];
  const CTX_KEYS = ['saleDate', 'cert'];

  /* ---------- refusals and input checks ---------- */

  /* @money @invariant @error — the one refusal this library throws: it names the field and what was wrong, never a guess. */
  function FeeMathError(path, message) {
    this.name = 'FeeMathError';
    this.code = 'FEEMATH_REFUSED';
    this.path = path;
    this.message = path + ': ' + message;
    this.stack = (new Error(this.message)).stack;
  }
  FeeMathError.prototype = Object.create(Error.prototype);
  FeeMathError.prototype.constructor = FeeMathError;

  /* @money @invariant @error — throws the refusal; every check below ends here, so nothing half-checked is ever computed. */
  function refuse(path, message) { throw new FeeMathError(path, message); }

  /* @money @error — a short, safe picture of a refused value for the refusal message. */
  function show(v) {
    if (typeof v === 'string') return JSON.stringify(v.length > 40 ? v.slice(0, 40) + '...' : v);
    if (typeof v === 'number' || typeof v === 'boolean' || v === null || v === undefined) return String(v);
    if (Array.isArray(v)) return 'a list';
    return typeof v === 'object' ? 'an object' : typeof v;
  }

  /* @money @invariant — a whole number in [lo, hi] or a refusal; a string, float, NaN or Infinity is never coerced. */
  function wholeIn(v, lo, hi, path) {
    if (typeof v !== 'number' || !Number.isInteger(v)) refuse(path, 'must be a whole number, got ' + show(v));
    if (v < lo) refuse(path, 'must be at least ' + lo + ', got ' + v);
    if (v > hi) refuse(path, (hi === MAX_CENTS ? 'is above the ' + fmt(MAX_CENTS) + ' ceiling' : 'must be at most ' + hi) + ', got ' + v);
    return v;
  }

  /* @money @invariant — an amount of cents from lo (0 unless the rule needs 1) up to the $10,000,000.00 ceiling, or a refusal. */
  function centsIn(v, path, lo) { return wholeIn(v, lo === undefined ? 0 : lo, MAX_CENTS, path); }

  /* @money @invariant — an optional amount of cents: absent (or null) stays null, anything present must pass centsIn. */
  function optCents(v, path) { return v === undefined || v === null ? null : centsIn(v, path); }

  /* @money @invariant — an optional yes/no field: absent means false; anything but true or false is refused (no "yes", no 1). */
  function optBool(v, path) {
    if (v === undefined) return false;
    if (v !== true && v !== false) refuse(path, 'must be true or false, got ' + show(v));
    return v;
  }

  /* @money @invariant — a required yes/no field: only true or false, never a missing value read as false. */
  function reqBool(v, path) {
    if (v !== true && v !== false) refuse(path, 'must be true or false, got ' + show(v));
    return v;
  }

  /* @money @invariant — one word from a closed list, or a refusal naming the list. */
  function oneOf(v, list, path) {
    if (list.indexOf(v) < 0) refuse(path, 'must be one of ' + list.join(', ') + ', got ' + show(v));
    return v;
  }

  /* @money @invariant — a plain object holding only the named fields: a misspelt field (a cap that would be silently skipped) is refused. */
  function onlyKeys(o, allowed, path) {
    if (o === null || typeof o !== 'object' || Array.isArray(o)) refuse(path, 'must be an object, got ' + show(o));
    Object.keys(o).forEach((k) => {
      if (allowed.indexOf(k) < 0) refuse(path + '.' + k, 'is not a field this rule knows (a typo?); allowed: ' + allowed.join(', '));
    });
    return o;
  }

  /* @money @invariant — a list (it may be empty), or a refusal. */
  function listOf(v, path) {
    if (!Array.isArray(v)) refuse(path, 'must be a list, got ' + show(v));
    return v;
  }

  /* @money @invariant — non-empty text (a lot number, an id), or a refusal; a number is never quietly turned into text. */
  function textIn(v, path) {
    if (typeof v !== 'string' || v.trim() === '') refuse(path, 'must be non-empty text, got ' + show(v));
    return v;
  }

  /* @money @invariant — a lot number or line suffix: non-empty text with no space at either end, so "12" and "12 " can never count as two lots (two lot fees, no clash caught). */
  function lotText(v, path) {
    textIn(v, path);
    if (v.trim() !== v) refuse(path, 'must not start or end with a space, got ' + show(v) + '; one lot is written one way');
    return v;
  }

  /* @tax @invariant — a real calendar date written YYYY-MM-DD (no clock, no time zone), or a refusal; 2026-02-30 is refused. */
  function isoDate(v, path) {
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) refuse(path, 'must be a date written YYYY-MM-DD, got ' + show(v));
    const y = Number(v.slice(0, 4)), m = Number(v.slice(5, 7)), d = Number(v.slice(8, 10));
    const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (m < 1 || m > 12 || d < 1 || d > days[m - 1]) refuse(path, 'is not a real calendar date: ' + v);
    return v;
  }

  /* ---------- whole-number arithmetic and the one rounding rule ---------- */

  /* @money @invariant — whole-number division of a non-negative whole number, exact in floating point (no 0.9999 drift). */
  function div(a, b) { return (a - (a % b)) / b; }

  /* @money @price — half-up rounding of an exact amount held in cents x 10000 (cents times basis points), done once. */
  function roundNum(num) { return div(num + 5000, BP_ONE); }

  /* @money @price @invariant — cents x basis points rounded half up ONCE, (cents*bp + 5000) div 10000; refuses a fraction, a negative, a rate above 100% or cents above the ceiling. */
  function roundBp(cents, bp) {
    centsIn(cents, 'cents');
    wholeIn(bp, 0, MAX_BP, 'bp');
    return roundNum(cents * bp);
  }

  /* @money @tax @invariant — cents x a tax rate in thousandths of a percent, rounded half up ONCE: (cents*rate + 50000) div 100000. */
  function roundMilliPct(cents, milliPct) {
    centsIn(cents, 'cents');
    wholeIn(milliPct, 0, MAX_MILLI_PCT, 'rateMilliPct');
    return div(cents * milliPct + 50000, MILLI_ONE);
  }

  /* @money @invariant — adds amounts of cents; a total past the $10,000,000.00 ceiling is refused, never wrapped or clipped. */
  function sumCents(list, path) {
    let t = 0;
    for (let i = 0; i < list.length; i++) {
      t += list[i];
      if (t > MAX_CENTS) refuse(path, 'the total passes the ' + fmt(MAX_CENTS) + ' ceiling');
    }
    return t;
  }

  /* ---------- the math written out ---------- */

  /* @money @print — cents as dollars for the math text: 123456 -> "$1,234.56", -500 -> "-$5.00". */
  function fmt(c) {
    const neg = c < 0, a = neg ? -c : c, r = a % 100;
    const d = String(div(a, 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-$' : '$') + d + '.' + (r < 10 ? '0' : '') + r;
  }

  /* @money @print — an exact amount held in cents x `one` as dollars, showing the fraction of a cent the rounding will settle. */
  function fmtExact(num, one) {
    const r = num % one;
    if (r === 0) return fmt(num / one);
    return fmt(div(num, one)) + String(one + r).slice(1).replace(/0+$/, '');
  }

  /* @money @print — basis points as a percent: 3000 -> "30.00%". */
  function pct(bp) { const r = bp % 100; return div(bp, 100) + '.' + (r < 10 ? '0' : '') + r + '%'; }

  /* @tax @print — thousandths of a percent as a percent: 9875 -> "9.875%". */
  function pctMilli(m) { return div(m, 1000) + '.' + String(1000 + (m % 1000)).slice(1) + '%'; }

  /* @money @price @print — a rate table in words: "30.00% up to $100.00; 20.00% above $100.00". */
  function bracketsText(b) {
    return b.map((br, i) => {
      const lo = i === 0 ? null : b[i - 1].uptoCents;
      if (br.uptoCents === null) return pct(br.bp) + (lo === null ? ' on any amount' : ' above ' + fmt(lo));
      return pct(br.bp) + (lo === null ? ' up to ' : ' over ' + fmt(lo) + ' up to ') + fmt(br.uptoCents);
    }).join('; ');
  }

  /* @money @price @print — the minimum and cap in words, at the level they apply ("each item", "each line", ...). */
  function minCapText(minCents, capCents, level) {
    const parts = [];
    if (minCents !== null) parts.push('minimum ' + fmt(minCents));
    if (capCents !== null) parts.push('cap ' + fmt(capCents));
    return parts.length ? ' ' + parts.join(' and ').replace(/^m/, 'M').replace(/^c/, 'C') + ' on ' + level + '.' : '';
  }

  /* @money @price @print — one charge written out: the slices and their rates, the exact result, any minimum or cap, and the rounding (or, when the invoice rounds once over all its lines, the exact amount with no per-line rounding claimed). */
  function chargeText(kind, b, bc, st, exactOnly) {
    let s = bc.parts.length ? bc.parts.map((p) => fmt(p.sliceCents) + ' x ' + pct(p.bp)).join(' + ') : fmt(0);
    if (kind === 'sliding' && b.length > 1) s += ' (all of it at its bracket\'s rate)';
    s += ' = ' + fmtExact(bc.exact, BP_ONE);
    if (st.clamp === 'min') s += ', raised to the ' + fmt(st.cents) + ' minimum';
    if (st.clamp === 'cap') s += ', held to the ' + fmt(st.cents) + ' cap';
    if (st.clamp === null && st.num % BP_ONE !== 0) s += exactOnly ? ', kept exact (the invoice rounds its premium once)' : ', rounded half up to ' + fmt(st.cents);
    return s;
  }

  /* ---------- rate tables ---------- */

  /* @money @price @invariant — a rate table: upper bounds (inclusive) rise, rates run 0 to 100.00%, and only the last bracket is open-ended (uptoCents null). */
  function checkBrackets(b, path) {
    listOf(b, path);
    if (b.length === 0) refuse(path, 'needs at least one bracket');
    let prev = 0;
    return b.map((raw, i) => {
      const p = path + '[' + i + ']', last = i === b.length - 1;
      onlyKeys(raw, ['uptoCents', 'bp'], p);
      wholeIn(raw.bp, 0, MAX_BP, p + '.bp');
      if (raw.uptoCents === null) {
        if (!last) refuse(p + '.uptoCents', 'only the last bracket may be open-ended (null)');
      } else {
        if (last) refuse(p + '.uptoCents', 'the last bracket must be open-ended: uptoCents null');
        centsIn(raw.uptoCents, p + '.uptoCents', 1);
        if (raw.uptoCents <= prev) refuse(p + '.uptoCents', 'must be above the bracket before it (' + fmt(prev) + ')');
        prev = raw.uptoCents;
      }
      return { uptoCents: raw.uptoCents, bp: raw.bp };
    });
  }

  /* @money @price — the exact charge on one amount, in cents x 10000, before any minimum, cap or rounding: sliding (and flat) puts the WHOLE amount at the rate of the bracket it falls in, bounds inclusive; incremental charges each slice at its own rate. */
  function bracketCharge(kind, b, amount) {
    if (kind !== 'incremental') {
      let i = 0;
      while (b[i].uptoCents !== null && amount > b[i].uptoCents) { i++; }
      return { exact: amount * b[i].bp, parts: [{ sliceCents: amount, bp: b[i].bp, bracket: i }] };
    }
    let exact = 0, from = 0;
    const parts = [];
    for (let j = 0; j < b.length && from < amount; j++) {
      const top = b[j].uptoCents === null ? amount : Math.min(amount, b[j].uptoCents);
      if (top > from) {
        exact += (top - from) * b[j].bp;
        parts.push({ sliceCents: top - from, bp: b[j].bp, bracket: j });
      }
      from = top;
    }
    return { exact: exact, parts: parts };
  }

  /* @money @price @invariant — an optional cap: absent means no cap; a cap of $0.00 is refused, because a form that writes 0 for "no cap" would silently zero every charge (a no-charge deal is written bp 0). */
  function optCap(v, path) {
    const c = optCents(v, path);
    if (c === 0) refuse(path, 'a cap of $0.00 would zero every charge; leave the field out for no cap, or write the rate as bp 0');
    return c;
  }

  /* @money @price — holds an exact charge between the minimum and the cap (each in whole cents), then rounds it half up once. */
  function settle(exact, minCents, capCents) {
    let num = exact, clamp = null;
    if (minCents !== null && num < minCents * BP_ONE) { num = minCents * BP_ONE; clamp = 'min'; }
    if (capCents !== null && num > capCents * BP_ONE) { num = capCents * BP_ONE; clamp = 'cap'; }
    return { exact: exact, num: num, clamp: clamp, cents: roundNum(num) };
  }

  /* ---------- the consignor's schedule and hammer lines ---------- */

  /* @money @price @invariant — the buyback fee: a rate on the buyback price ({bp}) or a flat amount per buyback line ({cents}), never both. */
  function checkBuyback(v, path) {
    if (v === undefined || v === null) return null;
    onlyKeys(v, ['bp', 'cents'], path);
    const hasBp = v.bp !== undefined, hasCents = v.cents !== undefined;
    if (hasBp === hasCents) refuse(path, 'must be {bp} or {cents}, exactly one of them');
    return hasBp ? { bp: wholeIn(v.bp, 0, MAX_BP, path + '.bp') } : { cents: centsIn(v.cents, path + '.cents') };
  }

  /* @money @price @invariant — the titled no-sale fee: absent means a titled lot pays the plain no-sale fee; $0.00 is refused, because 0 could mean "not set" (pay the plain fee) or "free", and the math never guesses which. */
  function optTitledFee(v, path) {
    const c = optCents(v, path);
    if (c === 0) refuse(path, 'is $0.00, which could mean "not set" or "titled lots pay nothing"; leave it out for the plain no-sale fee');
    return c;
  }

  /* @money @price @invariant — a consignor fee schedule checked whole: kind, basis, rate table, minimum <= cap (a cap of 0 refused), the fees, and the lot-fee setting (sold lots only unless "offered"). */
  function checkSched(s, path) {
    onlyKeys(s, SCHED_KEYS, path);
    const out = {
      kind: oneOf(s.kind, KINDS, path + '.kind'),
      basis: oneOf(s.basis, BASES, path + '.basis'),
      brackets: checkBrackets(s.brackets, path + '.brackets'),
      minCents: optCents(s.minCents, path + '.minCents'),
      capCents: optCap(s.capCents, path + '.capCents'),
      lotFeeCents: optCents(s.lotFeeCents, path + '.lotFeeCents') || 0,
      noSaleFeeCents: optCents(s.noSaleFeeCents, path + '.noSaleFeeCents') || 0,
      titledNoSaleFeeCents: optTitledFee(s.titledNoSaleFeeCents, path + '.titledNoSaleFeeCents'),
      buybackFee: checkBuyback(s.buybackFee, path + '.buybackFee'),
      lotFeeOn: s.lotFeeOn === undefined ? 'sold' : oneOf(s.lotFeeOn, ['sold', 'offered'], path + '.lotFeeOn')
    };
    if (out.kind === 'flat' && out.brackets.length !== 1) refuse(path + '.brackets', 'a flat schedule has exactly one bracket (uptoCents null)');
    if (out.minCents !== null && out.capCents !== null && out.minCents > out.capCents) {
      refuse(path + '.minCents', 'the minimum ' + fmt(out.minCents) + ' is above the cap ' + fmt(out.capCents));
    }
    return out;
  }

  /* @money @invariant — hammer lines checked whole: lot number, price, quantity and mode, one outcome each (sold, passed or bought back), no lot line twice (nor two spellings that print alike); works out each line's money (unit x qty only for "each"). */
  function checkLines(lines, path) {
    listOf(lines, path);
    const seen = Object.create(null), printed = Object.create(null);
    return lines.map((raw, i) => {
      const p = path + '[' + i + ']';
      onlyKeys(raw, LINE_KEYS, p);
      const lotNo = lotText(raw.lotNo, p + '.lotNo');
      const line = raw.line === undefined ? '' : lotText(raw.line, p + '.line');
      const key = lotNo + '\u0000' + line;
      if (seen[key]) refuse(p, 'lot ' + lotNo + line + ' appears twice; a clash is held for a person, never charged twice');
      seen[key] = true;
      if (printed[lotNo + line] !== undefined && printed[lotNo + line] !== key) refuse(p, 'lot ' + show(lotNo) + ' line ' + show(line) + ' prints as ' + lotNo + line + ', like another line here; write each lot number one way');
      printed[lotNo + line] = key;
      if (raw.buyback === true && raw.passed === false) refuse(p + '.passed', 'a buyback is not a sale, so it cannot say passed: false');
      const passed = optBool(raw.passed, p + '.passed'), buyback = optBool(raw.buyback, p + '.buyback');
      const outcome = buyback ? 'buyback' : passed ? 'passed' : 'sold';
      const mode = oneOf(raw.mode, MODES, p + '.mode');
      const qty = wholeIn(raw.qty, 1, MAX_QTY, p + '.qty');
      if (mode === 'choice' && qty !== 1) refuse(p + '.qty', 'a choice taking is one line per item (12A, 12B), so qty must be 1');
      const unit = centsIn(raw.unitCents, p + '.unitCents', outcome === 'sold' ? 1 : 0);
      const lineCents = mode === 'each' ? unit * qty : unit;
      if (lineCents > MAX_CENTS) refuse(p, 'the line ' + fmt(unit) + ' x ' + qty + ' is above the ' + fmt(MAX_CENTS) + ' ceiling');
      const held = optBool(raw.held, p + '.held');
      if (held && outcome !== 'sold') refuse(p + '.held', 'only a sold line can be held as disputed');
      return {
        i: i, lotNo: lotNo, line: line, label: lotNo + line, unitCents: unit, qty: qty, mode: mode, outcome: outcome,
        units: mode === 'each' ? qty : 1, lineCents: lineCents, titled: optBool(raw.titled, p + '.titled'), held: held, raw: raw
      };
    });
  }

  /* ---------- commission and schedule fees ---------- */

  /* @money @price — the schedule's fees: a lot fee once per lot (sold lots only unless lotFeeOn is "offered"), a no-sale fee once per lot with nothing sold or bought back (the titled fee if any of its lines is titled and the schedule has one), a buyback fee per buyback line. */
  function feesOf(s, ls) {
    const order = [], byLot = Object.create(null), fees = [];
    ls.forEach((l) => {
      const k = l.lotNo;
      if (!byLot[k]) { byLot[k] = []; order.push(k); }
      byLot[k].push(l);
    });
    order.forEach((k) => {
      const g = byLot[k];
      const anySold = g.some((o) => o.outcome === 'sold'), anyBuyback = g.some((o) => o.outcome === 'buyback');
      if (s.lotFeeCents > 0 && (anySold || s.lotFeeOn === 'offered')) {
        fees.push({ kind: 'lot', lotNo: g[0].lotNo, cents: s.lotFeeCents, text: 'Lot fee, lot ' + g[0].lotNo + ': ' + fmt(s.lotFeeCents) });
      }
      if (!anySold && !anyBuyback) {
        const useTitled = g.some((o) => o.titled) && s.titledNoSaleFeeCents !== null;
        const c = useTitled ? s.titledNoSaleFeeCents : s.noSaleFeeCents;
        if (c > 0) fees.push({ kind: useTitled ? 'titledNoSale' : 'noSale', lotNo: g[0].lotNo, cents: c, text: (useTitled ? 'Titled no-sale fee' : 'No-sale fee') + ', lot ' + g[0].lotNo + ': ' + fmt(c) });
      }
    });
    ls.forEach((l) => {
      if (l.outcome !== 'buyback' || s.buybackFee === null) return;
      const byRate = s.buybackFee.bp !== undefined;
      if (byRate && l.lineCents === 0) refuse('lines[' + l.i + '].unitCents', 'a buyback fee of ' + pct(s.buybackFee.bp) + ' needs the buyback price, and lot ' + l.label + ' has none; the math never charges a rate on an unknown amount');
      const c = byRate ? roundNum(l.lineCents * s.buybackFee.bp) : s.buybackFee.cents;
      if (c > 0) {
        fees.push({ kind: 'buyback', lotNo: l.lotNo, line: l.line, cents: c,
          text: 'Buyback fee, lot ' + l.label + ': ' + (byRate ? fmt(l.lineCents) + ' x ' + pct(s.buybackFee.bp) + ' = ' + fmtExact(l.lineCents * s.buybackFee.bp, BP_ONE) + (l.lineCents * s.buybackFee.bp % BP_ONE ? ', rounded half up to ' + fmt(c) : '') : fmt(c) + ' flat') });
      }
    });
    return fees;
  }

  /* @money @price — one sold line's commission on the item or line basis: the charge on one item (or on the whole line), the minimum and cap at that level, rounded half up once, then times the items. A total past the ceiling is refused by the caller's sum. */
  function lineCommission(s, l) {
    const item = s.basis === 'item';
    const basisCents = item ? l.unitCents : l.lineCents;
    const units = item ? l.units : 1;
    const bc = bracketCharge(s.kind, s.brackets, basisCents), st = settle(bc.exact, s.minCents, s.capCents);
    return { basisCents: basisCents, units: units, bc: bc, st: st, cents: st.cents * units };
  }

  /* @money @price — commission on already-checked lines: one rounding per basis unit (each item, each line, or the consignor's sold total), the minimum and cap at that same level, nothing on passed or bought-back lines. */
  function commissionOf(s, ls) {
    const sold = ls.filter((l) => l.outcome === 'sold');
    const level = s.basis === 'item' ? 'each item' : s.basis === 'line' ? 'each line' : 'the consignor\'s sold total';
    const text = ['Commission: ' + s.kind + ', ' + s.basis + ' basis. Rates: ' + bracketsText(s.brackets) + '.' + minCapText(s.minCents, s.capCents, level)];
    const perUnit = [];
    let cents = 0;
    if (s.basis === 'consignor') {
      if (sold.length > 0) {
        const total = sumCents(sold.map((l) => l.lineCents), 'lines (the consignor\'s sold total)');
        const bc = bracketCharge(s.kind, s.brackets, total), st = settle(bc.exact, s.minCents, s.capCents);
        perUnit.push({ lotNo: null, line: null, basisCents: total, units: 1, exact: bc.exact, eachCents: st.cents, cents: st.cents, clamp: st.clamp });
        cents = st.cents;
        text.push('  Sold total ' + fmt(total) + ' over ' + sold.length + ' line' + (sold.length === 1 ? '' : 's') + ': ' + chargeText(s.kind, s.brackets, bc, st) + '.');
      } else {
        text.push('  Nothing sold, so no commission (a minimum applies only to a sale).');
      }
    } else {
      sold.forEach((l) => {
        const lc = lineCommission(s, l), basisCents = lc.basisCents, units = lc.units, bc = lc.bc, st = lc.st, c = lc.cents;
        cents = sumCents([cents, c], 'commission total');
        perUnit.push({ lotNo: l.lotNo, line: l.line, basisCents: basisCents, units: units, exact: bc.exact, eachCents: st.cents, cents: c, clamp: st.clamp });
        text.push('  Lot ' + l.label + (units > 1 ? ' (' + units + ' at ' + fmt(basisCents) + ' each), each: ' : ': ') +
          chargeText(s.kind, s.brackets, bc, st) + (units > 1 ? '; x ' + units + ' = ' + fmt(c) : '') + '.');
      });
      if (sold.length === 0) text.push('  Nothing sold, so no commission.');
    }
    text.push('Commission total: ' + fmt(cents) + '.');
    const fees = feesOf(s, ls);
    const feesCents = sumCents(fees.map((f) => f.cents), 'fees');
    if (fees.length) text.push('Schedule fees: ' + fees.map((f) => f.text).join('; ') + '. Fees total: ' + fmt(feesCents) + (s.lotFeeCents > 0 ? ' (lot fee on ' + (s.lotFeeOn === 'offered' ? 'every lot offered' : 'sold lots only') + ')' : '') + '.');
    else text.push('Schedule fees: none.');
    return {
      mathVersion: MATH_VERSION, kind: s.kind, basis: s.basis, brackets: s.brackets.map((b) => ({ uptoCents: b.uptoCents, bp: b.bp })),
      minCents: s.minCents, capCents: s.capCents, lotFeeOn: s.lotFeeOn,
      cents: cents, perUnit: perUnit, fees: fees.map((f) => Object.assign({}, f)), feesCents: feesCents,
      totalCents: sumCents([cents, feesCents], 'commission + fees'), mathText: text.join('\n')
    };
  }

  /* @money @price — one consignor's commission and schedule fees for one sale, from their stamped schedule; `cents` is the commission alone, `feesCents` the lot, no-sale and buyback fees, `totalCents` both. */
  function commission(sched, lines) {
    return commissionOf(checkSched(sched, 'sched'), checkLines(lines, 'lines'));
  }

  /* ---------- buyer's premium ---------- */

  /* @money @price @invariant — a buyer's-premium table: rate brackets (a kind is required once there are two or more tiers), an optional per-line minimum and cap, minimum <= cap. */
  function checkPrem(p, path) {
    onlyKeys(p, PREM_KEYS, path);
    const brackets = checkBrackets(p.brackets, path + '.brackets');
    let kind = 'flat';
    if (p.kind === undefined) {
      if (brackets.length > 1) refuse(path + '.kind', 'a premium with ' + brackets.length + ' tiers must say sliding or incremental; the math never guesses');
    } else {
      kind = oneOf(p.kind, KINDS, path + '.kind');
    }
    if (kind === 'flat' && brackets.length !== 1) refuse(path + '.brackets', 'a flat premium has exactly one bracket (uptoCents null)');
    const out = { kind: kind, brackets: brackets, minCents: optCents(p.minCents, path + '.minCents'), capCents: optCap(p.capCents, path + '.capCents') };
    if (out.minCents !== null && out.capCents !== null && out.minCents > out.capCents) {
      refuse(path + '.minCents', 'the minimum ' + fmt(out.minCents) + ' is above the cap ' + fmt(out.capCents));
    }
    return out;
  }

  /* @money @price — the premium on one already-checked line of at least 1 cent; exactOnly writes the exact amount without a per-line rounding, for an invoice that rounds once. */
  function premiumOf(p, lineCents, exactOnly) {
    const head = 'Premium, ' + p.kind + ': ' + bracketsText(p.brackets) + '.' + minCapText(p.minCents, p.capCents, 'each line');
    const bc = bracketCharge(p.kind, p.brackets, lineCents), st = settle(bc.exact, p.minCents, p.capCents);
    return {
      mathVersion: MATH_VERSION, kind: p.kind, cents: st.cents, exact: st.num, rawExact: bc.exact, clamp: st.clamp,
      parts: bc.parts.map((x) => Object.assign({}, x)), mathText: head + ' ' + chargeText(p.kind, p.brackets, bc, st, exactOnly) + '.'
    };
  }

  /* @money @price — the buyer's premium on one hammer line of at least 1 cent (a sold price; 0 is refused, never priced): the tier rates, then the per-line minimum and cap; `cents` is rounded half up, `exact` (cents x 10000, after the minimum and cap) is kept for an invoice that rounds once over all its lines. */
  function premium(prem, lineCents) {
    return premiumOf(checkPrem(prem, 'prem'), centsIn(lineCents, 'lineCents', 1), false);
  }

  /* ---------- sales tax ---------- */

  /* @tax @invariant — a sale's tax terms: the rate, whether the premium is taxed, a rule for each listed class, and the two certificate settings (both off unless set). */
  function checkTaxTerms(t, path) {
    onlyKeys(t, TAX_KEYS, path);
    const classes = onlyKeys(t.classes, TAX_CLASSES, path + '.classes');
    const rules = Object.create(null);
    Object.keys(classes).forEach((c) => { rules[c] = oneOf(classes[c], TAX_RULES, path + '.classes.' + c); });
    if (Object.keys(rules).length === 0) refuse(path + '.classes', 'must give a rule for at least one class');
    return {
      rateMilliPct: wholeIn(t.rateMilliPct, 0, MAX_MILLI_PCT, path + '.rateMilliPct'),
      premiumTaxed: reqBool(t.premiumTaxed, path + '.premiumTaxed'),
      rules: rules,
      certValidOnExpiryDay: optBool(t.certValidOnExpiryDay, path + '.certValidOnExpiryDay'),
      certWithoutExpiryCounts: optBool(t.certWithoutExpiryCounts, path + '.certWithoutExpiryCounts')
    };
  }

  /* @tax — whether a buyer's exemption certificate counts on the sale date: only when it is unexpired that day; its expiry day itself, and a certificate with no expiry, count only when the tax terms say so. */
  function certStatus(cert, saleDate, t) {
    if (cert === undefined || cert === null) return { counts: false, status: 'none', reason: 'no exemption certificate on file' };
    onlyKeys(cert, CERT_KEYS, 'cert');
    if (cert.expires === undefined || cert.expires === null) {
      return t.certWithoutExpiryCounts
        ? { counts: true, status: 'noExpiry', reason: 'certificate on file with no expiry date, counted (certWithoutExpiryCounts)' }
        : { counts: false, status: 'noExpiry', reason: 'certificate on file has NO expiry date, so it does not count (set certWithoutExpiryCounts to count it)' };
    }
    const exp = isoDate(cert.expires, 'cert.expires');
    if (saleDate < exp) return { counts: true, status: 'valid', reason: 'certificate valid: it expires ' + exp + ', after the sale date ' + saleDate };
    if (saleDate === exp) {
      return t.certValidOnExpiryDay
        ? { counts: true, status: 'expiresToday', reason: 'certificate expires ' + exp + ', the sale date, counted (certValidOnExpiryDay)' }
        : { counts: false, status: 'expiresToday', reason: 'certificate expires ' + exp + ', the sale date itself, so it counts as expired (set certValidOnExpiryDay to count it)' };
    }
    return { counts: false, status: 'expired', reason: 'certificate EXPIRED ' + exp + ', before the sale date ' + saleDate };
  }

  /* @tax @money — tax on already-checked lines: each class rule decides taxable or not, the taxable premium (if premiumTaxed) is rounded once, then the rate is applied once to the whole base and rounded half up once. */
  function taxOf(ls, t, cert, saleDate) {
    const cs = certStatus(cert, saleDate, t);
    const text = ['Tax: ' + pctMilli(t.rateMilliPct) + (t.premiumTaxed ? ', premium taxed' : ', premium NOT taxed') + '. Sale date ' + saleDate + '; ' + cs.reason + '.'];
    let hammerBase = 0, premExact = 0;
    const out = ls.map((l) => {
      const rule = t.rules[l.taxClass];
      if (rule === undefined) refuse('lines (lot ' + l.label + ').taxClass', 'class "' + l.taxClass + '" has no rule in the tax terms; the math never guesses taxable or exempt');
      const taxable = rule === 'taxable' || (rule === 'exemptWithCert' && !cs.counts);
      const why = rule === 'exempt' ? 'exempt class' : rule === 'exemptWithCert' ? (cs.counts ? 'exempt: certificate counts' : 'taxed: no certificate that counts') : 'taxable class';
      if (taxable) {
        hammerBase = sumCents([hammerBase, l.lineCents], 'tax base');
        premExact += l.premExact;
      }
      text.push('  Lot ' + l.label + ' (' + l.taxClass + ', ' + why + '): ' + (taxable ? fmt(l.lineCents) + (t.premiumTaxed ? ' + premium ' + fmtExact(l.premExact, BP_ONE) : '') + ' in the base' : 'not in the base'));
      return { lotNo: l.lotNo, line: l.line, taxClass: l.taxClass, rule: rule, taxable: taxable, why: why };
    });
    const premBase = t.premiumTaxed ? roundNum(premExact) : 0;
    const base = sumCents([hammerBase, premBase], 'tax base');
    const cents = roundMilliPct(base, t.rateMilliPct);
    const exactTax = base * t.rateMilliPct;
    text.push('Tax base ' + fmt(hammerBase) + (t.premiumTaxed ? ' + taxed premium ' + fmt(premBase) : '') + ' = ' + fmt(base) +
      '; x ' + pctMilli(t.rateMilliPct) + ' = ' + fmtExact(exactTax, MILLI_ONE) + (exactTax % MILLI_ONE ? ', rounded half up once' : '') + '. Tax: ' + fmt(cents) + '.');
    return {
      mathVersion: MATH_VERSION, cents: cents, baseCents: base, hammerBaseCents: hammerBase, premiumBaseCents: premBase,
      cert: { counts: cs.counts, status: cs.status, reason: cs.reason }, lines: out, mathText: text.join('\n')
    };
  }

  /* @tax @money — sales tax on one buyer's lines for one sale: class rules (taxable; exempt; exempt only with a certificate that counts on the sale date), the premium in the base only when premiumTaxed, the rate applied once and rounded half up once. */
  function tax(lines, taxTerms, cert, saleDate) {
    const t = checkTaxTerms(taxTerms, 'taxTerms');
    const date = isoDate(saleDate, 'saleDate');
    listOf(lines, 'lines');
    const seen = Object.create(null);
    const ls = lines.map((raw, i) => {
      const p = 'lines[' + i + ']';
      onlyKeys(raw, TAX_LINE_KEYS, p);
      const lotNo = lotText(raw.lotNo, p + '.lotNo');
      const line = raw.line === undefined ? '' : lotText(raw.line, p + '.line');
      if (seen[lotNo + '\u0000' + line]) refuse(p, 'lot ' + lotNo + line + ' appears twice');
      seen[lotNo + '\u0000' + line] = true;
      if (raw.premiumCents !== undefined && raw.premiumExact !== undefined) refuse(p, 'give premiumCents or premiumExact, not both');
      const premExact = raw.premiumExact !== undefined
        ? wholeIn(raw.premiumExact, 0, MAX_CENTS * BP_ONE, p + '.premiumExact')
        : (raw.premiumCents === undefined ? 0 : centsIn(raw.premiumCents, p + '.premiumCents') * BP_ONE);
      return { lotNo: lotNo, line: line, label: lotNo + line, taxClass: oneOf(raw.taxClass, TAX_CLASSES, p + '.taxClass'), lineCents: centsIn(raw.lineCents, p + '.lineCents', 1), premExact: premExact };
    });
    return taxOf(ls, t, cert, date);
  }

  /* ---------- the buyer's invoice ---------- */

  /* @money @invariant — a sale's terms as the invoice reads them: version, a premium table for floor and online (phone and absentee optional), tax terms, and where each rounding happens (premium per line or per invoice; tax per invoice). */
  function checkTerms(T, path) {
    onlyKeys(T, TERMS_KEYS, path);
    wholeIn(T.v, 1, Number.MAX_SAFE_INTEGER, path + '.v');
    const pr = onlyKeys(T.premium, CHANNELS, path + '.premium');
    if (pr.floor === undefined) refuse(path + '.premium.floor', 'is required');
    if (pr.online === undefined) refuse(path + '.premium.online', 'is required');
    const premiumTables = {};
    CHANNELS.forEach((c) => { if (pr[c] !== undefined) premiumTables[c] = checkPrem(pr[c], path + '.premium.' + c); });
    const rd = onlyKeys(T.rounding, ['premium', 'tax'], path + '.rounding');
    return {
      v: T.v, premium: premiumTables, tax: checkTaxTerms(T.tax, path + '.tax'),
      rounding: { premium: oneOf(rd.premium, ['line', 'invoice'], path + '.rounding.premium'), tax: oneOf(rd.tax, ['invoice'], path + '.rounding.tax') }
    };
  }

  /* @money @price — which premium table a line pays: its own channel's, or the floor table for a phone or absentee bid when the terms give that channel none. */
  function premFor(T, channel) { return T.premium[channel] || T.premium.floor; }

  /* @money @refund @invariant — buyer payments, each counted net: a voided or returned (bounced) payment counts 0, a refund comes off the payment it refunds and can never exceed it; a payment id used twice is refused. */
  function checkPayments(list) {
    listOf(list, 'payments');
    const seen = Object.create(null);
    return list.map((raw, i) => {
      const p = 'payments[' + i + ']';
      onlyKeys(raw, PAY_KEYS, p);
      const payId = textIn(raw.payId, p + '.payId');
      if (seen[payId]) refuse(p + '.payId', 'payment ' + payId + ' appears twice');
      seen[payId] = true;
      const cents = centsIn(raw.cents, p + '.cents', 1);
      const method = oneOf(raw.method, PAY_METHODS, p + '.method');
      const voided = optBool(raw.voided, p + '.voided'), returned = optBool(raw.returned, p + '.returned');
      const refunded = raw.refundedCents === undefined ? 0 : centsIn(raw.refundedCents, p + '.refundedCents');
      if (refunded > cents) refuse(p + '.refundedCents', 'a refund (' + fmt(refunded) + ') can never exceed the payment (' + fmt(cents) + ')');
      if (refunded > 0 && (voided || returned)) refuse(p + '.refundedCents', 'a voided or returned payment brought nothing in, so nothing can be refunded from it');
      const netCents = voided || returned ? 0 : cents - refunded;
      return { payId: payId, cents: cents, method: method, voided: voided, returned: returned, refundedCents: refunded, netCents: netCents };
    });
  }

  /* @money @invariant — buyer fees (card, storage, title, other), each a whole amount of at least 1 cent. */
  function checkFees(list) {
    listOf(list, 'fees');
    return list.map((raw, i) => {
      const p = 'fees[' + i + ']';
      onlyKeys(raw, FEE_KEYS, p);
      if (raw.rateBp !== undefined) wholeIn(raw.rateBp, 0, MAX_BP, p + '.rateBp');
      return { kind: oneOf(raw.kind, FEE_KINDS, p + '.kind'), cents: centsIn(raw.cents, p + '.cents', 1) };
    });
  }

  /* @money @ar @invariant — invoice adjustments, signed: a write-off or waiver can only lower what is owed, a correction may go either way, and none is zero. */
  function checkAdjustments(list) {
    listOf(list, 'adjustments');
    return list.map((raw, i) => {
      const p = 'adjustments[' + i + ']';
      onlyKeys(raw, ADJ_KEYS, p);
      const kind = oneOf(raw.kind, ADJ_KINDS, p + '.kind');
      const cents = wholeIn(raw.cents, -MAX_CENTS, MAX_CENTS, p + '.cents');
      if (cents === 0) refuse(p + '.cents', 'an adjustment of zero changes nothing; leave it out');
      if (kind !== 'correction' && cents > 0) refuse(p + '.cents', 'a ' + kind + ' lowers what is owed, so it must be negative, got ' + cents);
      return { kind: kind, cents: cents };
    });
  }

  /* @money @ar — one buyer's invoice for one sale: hammer + premium (by channel) + tax + fees +/- adjustments, less payments net of voided, returned and refunded; disputed (held) lines are listed but never due; write-offs and waivers (forgivenCents, which a statement line carries) may bring the balance to $0.00 and no lower. ctx = {saleDate, cert} for the tax. */
  function invoice(terms, lines, payments, fees, adjustments, ctx) {
    const T = checkTerms(terms, 'terms');
    onlyKeys(ctx, CTX_KEYS, 'ctx');
    const saleDate = isoDate(ctx.saleDate, 'ctx.saleDate');
    const ls = checkLines(lines, 'lines');
    let bidderNo = null;
    ls.forEach((l) => {
      const p = 'lines[' + l.i + ']';
      if (l.outcome !== 'sold') refuse(p, 'lot ' + l.label + ' was not sold (passed or bought back), so it has no place on a buyer\'s invoice');
      oneOf(l.raw.channel, CHANNELS, p + '.channel');
      oneOf(l.raw.taxClass, TAX_CLASSES, p + '.taxClass');
      if (l.raw.bidderNo === undefined) return;
      textIn(l.raw.bidderNo, p + '.bidderNo');
      if (bidderNo !== null && l.raw.bidderNo !== bidderNo) refuse(p + '.bidderNo', 'an invoice is one buyer\'s, but this line is bidder ' + l.raw.bidderNo + ' and an earlier one is bidder ' + bidderNo);
      bidderNo = l.raw.bidderNo;
    });
    const due = ls.filter((l) => !l.held);
    const held = ls.filter((l) => l.held);
    const perLine = T.rounding.premium === 'line';
    let premExactSum = 0;
    const outLines = due.map((l) => {
      const pr = premiumOf(premFor(T, l.raw.channel), l.lineCents, !perLine);
      premExactSum += pr.exact;
      return { lotNo: l.lotNo, line: l.line, label: l.label, lineCents: l.lineCents, channel: l.raw.channel, taxClass: l.raw.taxClass,
        premiumCents: perLine ? pr.cents : null, premiumExact: pr.exact, premiumText: pr.mathText };
    });
    const hammerCents = sumCents(due.map((l) => l.lineCents), 'hammer total');
    const premiumCents = perLine ? sumCents(outLines.map((o) => o.premiumCents), 'premium total') : centsIn(roundNum(premExactSum), 'premium total');
    const taxRes = taxOf(outLines.map((o) => ({ lotNo: o.lotNo, line: o.line, label: o.label, taxClass: o.taxClass, lineCents: o.lineCents,
      premExact: perLine ? o.premiumCents * BP_ONE : o.premiumExact })), T.tax, ctx.cert, saleDate);
    const feeList = checkFees(fees), adjList = checkAdjustments(adjustments), payList = checkPayments(payments);
    const feesCents = sumCents(feeList.map((f) => f.cents), 'fees total');
    const adjCents = adjList.reduce((a, x) => a + x.cents, 0);
    if (adjCents > MAX_CENTS || adjCents < -MAX_CENTS) refuse('adjustments', 'together pass the ' + fmt(MAX_CENTS) + ' ceiling');
    const charges = sumCents([hammerCents, premiumCents, taxRes.cents, feesCents], 'invoice charges');
    const totalCents = charges + adjCents;
    if (totalCents < 0) refuse('adjustments', 'take the invoice below zero (' + fmt(totalCents) + '); a write-off can never exceed what is owed');
    if (totalCents > MAX_CENTS) refuse('adjustments', 'take the invoice total past the ' + fmt(MAX_CENTS) + ' ceiling (' + fmt(totalCents) + ')');
    const paidCents = sumCents(payList.map((p) => p.netCents), 'payments total');
    const balanceCents = totalCents - paidCents;
    /* Forgiveness (write-offs and waivers) is never money in. It may bring what is still owed down to $0.00 and no further:
       forgiving more than is owed would become a refund claim, and a refund is a person's decision (record a correction). */
    const forgivenCents = -adjList.reduce((a, x) => a + (x.kind === 'correction' ? 0 : x.cents), 0);
    const owedBeforeForgiven = balanceCents + forgivenCents;
    if (forgivenCents > Math.max(0, owedBeforeForgiven)) {
      refuse('adjustments', 'write-offs and waivers of ' + fmt(forgivenCents) + ' are more than the ' + fmt(Math.max(0, owedBeforeForgiven)) + ' still owed before them; forgiveness never turns into a refund');
    }

    const text = ['Invoice (terms v' + T.v + ', math version ' + MATH_VERSION + '; premium rounded per ' + T.rounding.premium + ', tax per invoice).'];
    outLines.forEach((o) => {
      text.push('  Lot ' + o.label + ' (' + o.channel + '): hammer ' + fmt(o.lineCents) + '; ' + o.premiumText);
    });
    held.forEach((l) => text.push('  Lot ' + l.label + ': ' + fmt(l.lineCents) + ' HELD (disputed), not due.'));
    text.push('Hammer ' + fmt(hammerCents) + ' + premium ' + fmt(premiumCents) + (perLine ? '' : ' (' + fmtExact(premExactSum, BP_ONE) + ' rounded once)') +
      ' + tax ' + fmt(taxRes.cents) + ' + fees ' + fmt(feesCents) + (adjCents ? ' ' + (adjCents < 0 ? '- ' + fmt(-adjCents) : '+ ' + fmt(adjCents)) + ' adjustments' : '') + ' = total ' + fmt(totalCents) + '.');
    text.push(taxRes.mathText);
    feeList.forEach((f) => text.push('  Fee (' + f.kind + '): ' + fmt(f.cents)));
    adjList.forEach((a) => text.push('  Adjustment (' + a.kind + '): ' + (a.cents < 0 ? '-' + fmt(-a.cents) : '+' + fmt(a.cents))));
    payList.forEach((p) => text.push('  Payment ' + p.payId + ' (' + p.method + ') ' + fmt(p.cents) +
      (p.voided ? ' VOIDED, counts 0' : p.returned ? ' RETURNED, counts 0' : p.refundedCents ? ' less refund ' + fmt(p.refundedCents) + ' = ' + fmt(p.netCents) : '')));
    text.push('Total ' + fmt(totalCents) + ' - paid ' + fmt(paidCents) + ' = balance ' + fmt(balanceCents) + (balanceCents < 0 ? ' (overpaid: the buyer is owed ' + fmt(-balanceCents) + ')' : balanceCents === 0 ? (forgivenCents ? ' (settled, ' + fmt(forgivenCents) + ' of it forgiven, not paid)' : ' (paid in full)') : ' due') + '.');

    return {
      mathVersion: MATH_VERSION, termsV: T.v, saleDate: saleDate, bidderNo: bidderNo, forgivenCents: forgivenCents,
      lines: outLines.map((o) => ({ lotNo: o.lotNo, line: o.line, lineCents: o.lineCents, channel: o.channel, taxClass: o.taxClass, premiumCents: o.premiumCents, premiumExact: o.premiumExact })),
      held: held.map((l) => ({ lotNo: l.lotNo, line: l.line, lineCents: l.lineCents })),
      hammerCents: hammerCents, premiumCents: premiumCents, taxCents: taxRes.cents, tax: taxRes, feesCents: feesCents, adjustmentsCents: adjCents,
      totalCents: totalCents, payments: payList, paidCents: paidCents, balanceCents: balanceCents, mathText: text.join('\n')
    };
  }

  /* ---------- the consignor's settlement statement ---------- */

  /* @money @invariant — settlement deductions (expenses or advances): each a whole amount of at least 1 cent, with only its known fields. */
  function checkDeductions(list, keys, path) {
    listOf(list, path);
    return list.map((raw, i) => {
      const p = path + '[' + i + ']';
      onlyKeys(raw, keys, p);
      const out = Object.assign({}, raw);
      out.cents = centsIn(raw.cents, p + '.cents', 1);
      return out;
    });
  }

  /* @money @invariant — the extra holdback that keeps a consignor from being paid now more than they would be owed if any held line never clears (a sliding rate that falls as the total rises, a no-sale fee larger than the lot fee, a minimum): the worst, over every way the held lines could end (each one paid, or its lot left unsold), of commission + fees - the held hammer that did clear, less the commission and fees already deducted. Exact on the item and line bases, and on the consignor basis up to 16 held lines; past that a safe bound that can only hold back a little more. */
  function extraHoldback(s, ls, held, heldCount, com) {
    const deducted = com.cents + com.feesCents;
    if (heldCount === 0) return { cents: 0, worstCents: deducted };
    const lots = Object.create(null), order = [];
    ls.forEach((l) => {
      if (!lots[l.lotNo]) { lots[l.lotNo] = { held: [], cleared: false }; order.push(l.lotNo); }
      if (held[l.i]) lots[l.lotNo].held.push(l);
      else if (l.outcome === 'sold') lots[l.lotNo].cleared = true;
    });
    const byLot = (fees) => { const m = Object.create(null); fees.forEach((f) => { m[f.lotNo] = (m[f.lotNo] || 0) + f.cents; }); return m; };
    const feesIfSold = byLot(com.fees);
    const feesIfUnsold = byLot(feesOf(s, ls.map((l) => (held[l.i] ? Object.assign({}, l, { outcome: 'passed' }) : l))));
    let worst = 0;
    if (s.basis !== 'consignor') {
      /* Commission is per line here, so the worst case splits lot by lot: in each lot, either none of its held lines clears
         (its fees as an unsold lot, if nothing else in it sold) or the best set of them does (each adds its commission and
         gives back its own hammer). */
      let clearedCom = com.cents;
      order.forEach((k) => {
        const g = lots[k], unsold = feesIfUnsold[k] || 0, sold = feesIfSold[k] || 0;
        if (g.held.length === 0) { worst += unsold; return; }
        const gain = g.held.map((l) => { const c = lineCommission(s, l).cents; clearedCom -= c; return c - l.lineCents; });
        const up = gain.filter((x) => x > 0);
        const best = up.length ? up.reduce((a, x) => a + x, 0) : Math.max.apply(null, gain);
        worst += Math.max(unsold, sold + best);
      });
      worst += clearedCom;
    } else {
      /* One commission on the consignor's total. A lot whose sold lines are all held is "open": its fees depend on whether
         any of them clears. Up to EXACT_HELD held lines, every way they could end is tried (exact). Past that, a safe
         bound: within a bracket, commission - (total - paid total) never rises (a rate is at most 100%, and one more cent
         moves the rounded charge by at most a cent), so its largest value is at the smallest total the held lines could
         add or where a bracket starts; each open lot's fees then take their larger case on their own, which can only hold
         back a little more than the true worst. */
      let paidTotal = 0, anyPaid = false, heldTotal = 0, smallest = MAX_CENTS, fixedFees = 0;
      const heldList = [];
      ls.forEach((l) => {
        if (l.outcome !== 'sold') return;
        if (held[l.i]) { heldList.push(l); heldTotal += l.lineCents; smallest = Math.min(smallest, l.lineCents); } else { paidTotal += l.lineCents; anyPaid = true; }
      });
      const open = order.filter((k) => lots[k].held.length > 0 && !lots[k].cleared);
      order.forEach((k) => { if (open.indexOf(k) < 0) fixedFees += feesIfSold[k] || 0; });
      const comAt = (t) => settle(bracketCharge(s.kind, s.brackets, t).exact, s.minCents, s.capCents).cents;
      if (heldList.length <= EXACT_HELD) {
        worst = -MAX_CENTS * 4;
        for (let m = 0; m < (1 << heldList.length); m++) {
          let t = paidTotal;
          const soldOpen = Object.create(null);
          heldList.forEach((l, j) => { if (m & (1 << j)) { t += l.lineCents; soldOpen[l.lotNo] = true; } });
          let v = (anyPaid || m > 0 ? comAt(t) : 0) + fixedFees - (t - paidTotal);
          open.forEach((k) => { v += soldOpen[k] ? (feesIfSold[k] || 0) : (feesIfUnsold[k] || 0); });
          if (v > worst) worst = v;
        }
      } else {
        let worstCom = anyPaid ? comAt(paidTotal) : 0;
        [paidTotal + smallest].concat(s.brackets.filter((b) => b.uptoCents !== null).map((b) => b.uptoCents + 1)
          .filter((t) => t > paidTotal + smallest && t <= paidTotal + heldTotal))
          .forEach((t) => { worstCom = Math.max(worstCom, comAt(t) - (t - paidTotal)); });
        worst = worstCom + fixedFees;
        open.forEach((k) => { worst += Math.max(feesIfUnsold[k] || 0, feesIfSold[k] || 0); });
      }
    }
    return { cents: Math.max(0, worst - deducted), worstCents: worst };
  }

  /* @money @report — one consignor's settlement statement for one sale, from the contract's stamped schedule: gross (sold lines), commission and schedule fees, expenses, advances, and the holdback the conservative paid rule demands; net = gross - commission - fees - expenses - advances - holdback. A line counts as buyer-paid only when that buyer's WHOLE invoice for the sale is at 0 or less without counting write-offs and waivers as paid (unless the contract says forgivenCountsAsPaid); the holdback also covers the worst case of held lines that never clear. */
  function statement(contract, lines, expenses, advances, unpaidRisk) {
    onlyKeys(contract, CONTRACT_KEYS, 'contract');
    const risk = oneOf(unpaidRisk, RISKS, 'unpaidRisk');
    if (contract.unpaidRisk !== undefined && contract.unpaidRisk !== risk) {
      refuse('unpaidRisk', 'is "' + risk + '" but the contract says ' + show(contract.unpaidRisk) + '; the contract\'s own word is the rule');
    }
    if (contract.charges !== undefined && contract.charges !== null && listOf(contract.charges, 'contract.charges').length > 0) {
      refuse('contract.charges', 'math version 1 does not apply contract charges (their rule is not defined yet); record each one as an expense');
    }
    const forgivenPaid = optBool(contract.forgivenCountsAsPaid, 'contract.forgivenCountsAsPaid');
    const s = checkSched(contract.schedule, 'contract.schedule');
    const ls = checkLines(lines, 'lines');
    const seenHammer = Object.create(null), byBidder = Object.create(null), forgiven = [];
    let consignor = contract.contractId === undefined ? null : textIn(contract.contractId, 'contract.contractId');
    ls.forEach((l) => {
      const p = 'lines[' + l.i + ']';
      if (l.raw.contractId !== undefined) {
        textIn(l.raw.contractId, p + '.contractId');
        if (consignor !== null && l.raw.contractId !== consignor) refuse(p + '.contractId', 'lot ' + l.label + ' is on contract ' + l.raw.contractId + ', not ' + consignor + '; a statement pays one consignor');
        consignor = l.raw.contractId;
      }
      if (l.outcome !== 'sold') return;
      const hid = textIn(l.raw.hammerId, p + '.hammerId');
      if (seenHammer[hid]) refuse(p + '.hammerId', 'hammer ' + hid + ' is on this statement twice; a line is paid once');
      seenHammer[hid] = true;
      const bal = wholeIn(l.raw.buyerBalanceCents, -MAX_CENTS, MAX_CENTS, p + '.buyerBalanceCents');
      if (l.raw.buyerForgivenCents === undefined && !forgivenPaid) {
        refuse(p + '.buyerForgivenCents', 'is required: how much of this buyer\'s invoice was written off or waived (the invoice\'s forgivenCents, 0 if none), because forgiven money is not paid money');
      }
      const forg = l.raw.buyerForgivenCents === undefined ? 0 : centsIn(l.raw.buyerForgivenCents, p + '.buyerForgivenCents');
      forgiven[l.i] = forg;
      if (l.raw.bidderNo === undefined) return;
      const b = textIn(l.raw.bidderNo, p + '.bidderNo'), prev = byBidder[b];
      if (prev && (prev.bal !== bal || prev.forg !== forg)) {
        refuse(p + '.buyerBalanceCents', 'bidder ' + b + ' has one invoice for the sale, but two of its lines here disagree on it (' + fmt(prev.bal) + ' / ' + fmt(prev.forg) + ' forgiven vs ' + fmt(bal) + ' / ' + fmt(forg) + '); the paid rule reads the whole invoice');
      }
      byBidder[b] = { bal: bal, forg: forg };
    });
    const com = commissionOf(s, ls);
    const exp = checkDeductions(expenses, EXPENSE_KEYS, 'expenses');
    const adv = checkDeductions(advances, ADVANCE_KEYS, 'advances');
    const expensesCents = sumCents(exp.map((e) => e.cents), 'expenses total');
    const advancesCents = sumCents(adv.map((a) => a.cents), 'advances total');

    const text = ['Settlement statement' + (contract.contractId ? ' for contract ' + contract.contractId : '') + ' (math version ' + MATH_VERSION + '). Unpaid risk: ' + risk +
      (risk === 'consignor' ? ' (a line waits until its buyer has paid the whole invoice).' : ' (the house pays unpaid lines as if collected).') +
      (forgivenPaid ? ' Write-offs and waivers count as paid (forgivenCountsAsPaid).' : '')];
    let gross = 0, heldLines = 0, heldCount = 0;
    const heldIdx = Object.create(null);
    const outLines = ls.map((l) => {
      if (l.outcome !== 'sold') {
        text.push('  Lot ' + l.label + ': ' + (l.outcome === 'passed' ? 'passed, no sale' : 'bought back at ' + fmt(l.lineCents)) + ', not in gross.');
        return { hammerId: l.raw.hammerId === undefined ? null : l.raw.hammerId, lotNo: l.lotNo, line: l.line, lineCents: l.lineCents, inGross: false, status: l.outcome, buyerPaid: null, heldCents: 0 };
      }
      gross = sumCents([gross, l.lineCents], 'gross');
      const bal = l.raw.buyerBalanceCents, forg = forgiven[l.i];
      const owed = forgivenPaid ? bal : bal + forg;   /* what the buyer would still owe if nothing had been forgiven */
      const paid = owed <= 0;
      let status, heldCents = 0;
      if (l.held) { status = 'disputed'; heldCents = l.lineCents; }
      else if (paid) { status = 'paid'; }
      else if (risk === 'consignor') { status = 'unpaidHeld'; heldCents = l.lineCents; }
      else { status = 'unpaidHouse'; }
      if (heldCents > 0) { heldIdx[l.i] = true; heldCount++; }
      heldLines = sumCents([heldLines, heldCents], 'holdback');
      const owes = bal > 0 ? 'buyer still owes ' + fmt(bal) + ' on the sale' : 'buyer\'s invoice is at ' + fmt(bal) + ' only because ' + fmt(forg) + ' of it was written off or waived, which is not payment';
      const said = status === 'disputed' ? 'DISPUTED, held back'
        : status === 'paid' ? 'buyer paid in full (invoice balance ' + fmt(bal) + (forg && forgivenPaid ? ', ' + fmt(forg) + ' forgiven and counted as paid' : '') + ')'
          : status === 'unpaidHeld' ? owes + ', held back' : owes + ', paid as if collected (house risk)';
      text.push('  Lot ' + l.label + ' (hammer ' + l.raw.hammerId + '): ' + fmt(l.lineCents) + ', ' + said + '.');
      return { hammerId: l.raw.hammerId, lotNo: l.lotNo, line: l.line, lineCents: l.lineCents, inGross: true, status: status, buyerPaid: paid, buyerBalanceCents: bal, buyerForgivenCents: forg, heldCents: heldCents };
    });
    const extra = extraHoldback(s, ls, heldIdx, heldCount, com);
    const holdback = sumCents([heldLines, extra.cents], 'holdback');
    const net = gross - com.cents - com.feesCents - expensesCents - advancesCents - holdback;

    text.push('Gross (sold lines): ' + fmt(gross) + '.');
    text.push(com.mathText.split('\n').map((x) => '  ' + x).join('\n'));
    exp.forEach((e) => text.push('  Expense' + (e.what ? ' (' + e.what + ')' : '') + ': ' + fmt(e.cents)));
    adv.forEach((a) => text.push('  Advance already paid' + (a.ref ? ' (' + a.ref + ')' : '') + ': ' + fmt(a.cents)));
    if (extra.cents > 0) {
      text.push('  Held back a further ' + fmt(extra.cents) + ': if the held lines never clear, commission and fees less the held hammer that does clear could come to ' +
        fmt(extra.worstCents) + ', more than the ' + fmt(com.cents + com.feesCents) + ' deducted here; the difference waits until they clear.');
    }
    text.push(fmt(gross) + ' gross - ' + fmt(com.cents) + ' commission - ' + fmt(com.feesCents) + ' fees - ' + fmt(expensesCents) + ' expenses - ' +
      fmt(advancesCents) + ' advances - ' + fmt(holdback) + ' held back' + (extra.cents ? ' (' + fmt(heldLines) + ' of held lines + ' + fmt(extra.cents) + ' further)' : '') +
      ' = ' + fmt(net) + (net < 0 ? ' (nothing is payable now)' : ' net to the consignor') + '.');

    return {
      mathVersion: MATH_VERSION, contractId: contract.contractId === undefined ? null : contract.contractId, unpaidRisk: risk, forgivenCountsAsPaid: forgivenPaid, lines: outLines,
      grossCents: gross,
      commission: { kind: com.kind, basis: com.basis, brackets: com.brackets, minCents: com.minCents, capCents: com.capCents, cents: com.cents, perUnit: com.perUnit, mathText: com.mathText },
      fees: com.fees, feesCents: com.feesCents, expenses: exp, expensesCents: expensesCents, advances: adv, advancesCents: advancesCents,
      heldLinesCents: heldLines, extraHoldbackCents: extra.cents, holdbackCents: holdback, netCents: net, mathText: text.join('\n')
    };
  }

  return Object.freeze({
    MATH_VERSION: MATH_VERSION,
    MAX_CENTS: MAX_CENTS,
    MAX_BP: MAX_BP,
    MAX_MILLI_PCT: MAX_MILLI_PCT,
    FeeMathError: FeeMathError,
    roundBp: roundBp,
    roundMilliPct: roundMilliPct,
    commission: commission,
    premium: premium,
    tax: tax,
    invoice: invoice,
    statement: statement,
    formatCents: fmt
  });
}));

});
def("../packs/auction/house/books.js", {"../feemath.js":"../packs/auction/feemath.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
/* @money @auction @report — THE BOOKS OF A SALE (packs/auction/house/books.js): each buyer's bill, each seller's statement and the whole sale, worked out from what was written down (facts/modules/sale.js,
   lots.js, checks.js) with the fee math of packs/auction/feemath.js. Nothing here is kept, so nothing can disagree with the record. The same file for the page and for the proofs.
   d is what there is to know: { sale: the sale's view, lots: the lots' view, checks: the checks' view } */
(function (factory) {
  'use strict';
  if (typeof module === 'object' && module && module.exports) module.exports = factory(require('../feemath.js')); else window.AuctionBooks = factory(window.AuctionFeeMath);
}(function (FM) {
  'use strict';
  /* @money @price — a rate in steps as the fee math wants it: one step is flat, more count each part at its own rate */
  function premium(steps, cap) { return Object.assign({ kind: steps.length > 1 ? 'incremental' : 'flat', brackets: steps }, cap ? { capCents: cap } : {}); }
  /* @money @tax — a sale's terms for the fee math */
  function terms(x) { return { v: 1, premium: { floor: premium(x.floor, x.capCents), online: premium(x.online, x.capCents) }, tax: { rateMilliPct: x.taxMilli, premiumTaxed: x.premiumTaxed, classes: x.classes, certValidOnExpiryDay: true, certWithoutExpiryCounts: true }, rounding: { premium: 'line', tax: 'invoice' } }; }
  /* @auction — what went, in the order it went, without what was taken back. A lot that went in pieces has each of them numbered: 12-1, 12-2. When the list has a lot of that name too, with another mark between */
  function falls(x) { const l = Array.from(x.falls.values()).filter(function (f) { return !f.off; }).sort(function (a, b) { return a.at - b.at; }), n = new Map(); l.forEach(function (f) { const k = f.lotNo.trim(); n.set(k, (n.get(k) || 0) + 1); }); const at = new Map(), mark = new Map(); n.forEach(function (many, k) { mark.set(k, ['-', '/', '.', ' no. '].find(function (m) { for (let i = 1; i <= many; i++) if (n.has(k + m + i)) return false; return true; }) || ' piece '); }); return l.map(function (f) { const k = f.lotNo.trim(), i = (at.get(k) || 0) + 1; at.set(k, i); return Object.assign({ piece: n.get(k) > 1 ? mark.get(k) + i : '' }, f, { lotNo: k }); }); }
  /* @auction — who sells a lot that went, and what kind of goods it is: as said when it went, and only when nothing was said, as the list has it. A list that is changed later moves no money */
  function sellerOf(d, f) { const l = f.lot && d.lots.byId.get(f.lot); return f.seller != null ? f.seller : (l && l.seller) || ''; }
  /* @auction @tax — what kind of goods a lot is, for its tax */
  function goodsOf(d, f) { const l = f.lot && d.lots.byId.get(f.lot); return f.goods || (l && l.goods) || 'general'; }
  /* @money @auction — one lot that went, as a line of the fee math */
  function line(d, f) { const goods = goodsOf(d, f); return Object.assign({ lotNo: f.lotNo, hammerId: f.id, unitCents: f.unitCents, qty: f.qty, mode: f.mode, titled: goods === 'titled' }, f.piece ? { line: f.piece } : {}, f.as === 'sold' ? { bidderNo: f.no, channel: f.channel, taxClass: goods, held: !!f.held } : f.as === 'passed' ? { passed: true } : { buyback: true }); }
  /* @money @card — the checks a buyer's cash and cards went on: every number that is somebody else's beginning is kept apart by the mark after it */
  function counter(d, sale, no) { const id = 'sale_' + sale + '_' + no + '_', l = []; d.checks.byId.forEach(function (c, k) { if (String(k).indexOf(id) === 0 && String(k).indexOf('_', id.length) < 0) l.push(c); }); return l; }
  /* @money @auction — a sale looked through once, for all of its bills: {falls: all that went, of: number → what they bought, checks: number → their counter checks}. The name of a sale has no line under it after its number, so a
     check is cut at its last two */
  function whole(d, sale) { const k = { falls: falls(d.sale.byId.get(sale)), of: new Map(), checks: new Map() }, put = function (m, no, y) { const l = m.get(no); if (l) l.push(y); else m.set(no, [y]); }, id = 'sale_' + sale + '_'; k.falls.forEach(function (f) { if (f.as === 'sold') put(k.of, f.no, f); }); d.checks.byId.forEach(function (c, i) { const s = String(i); if (s.indexOf(id) !== 0) return; const r = s.slice(id.length).split('_'); if (r.length === 2) put(k.checks, r[0], c); }); return k; }
  /* @money @refund — all a buyer paid: over the counter, by paper check, by wire. practice: money of a practice reader, which is none */
  function paid(d, x, no, k) {
    const l = []; (k ? k.checks.get(no) || [] : counter(d, x.sale, no)).forEach(function (c) { c.pays.forEach(function (p) { const back = c.refunds.reduce(function (n, r) { return r.pay === p.pay ? n + r.cents + r.tip : n; }, 0); l.push({ payId: 'c ' + c.id + ' ' + p.pay, cents: p.cents + p.tip, method: p.how === 'cash' ? 'cash' : 'card', refundedCents: back, at: p.at, by: p.by, check: c.id, pay: p.pay, practice: !!p.practice, ref: '' }); }); });
    x.pays.forEach(function (p) { if (p.no !== no) return; l.push({ payId: 's ' + p.pay, cents: p.cents, method: p.how === 'check' ? 'check' : p.how === 'wire' ? 'wire' : 'platform', returned: p.bounced, refundedCents: Array.from(x.backs.values()).reduce(function (n, b) { return b.pay === p.pay ? n + b.cents : n; }, 0), at: p.at, by: p.by, pay: p.pay, practice: false, ref: p.ref }); }); return l.sort(function (a, b) { return a.at - b.at; });
  }
  /* @tax — a buyer's certificate as it was in this sale, when there is one */
  function cert(q) { return q && q.cert ? Object.assign({ number: q.cert }, q.certUntil ? { expires: q.certUntil } : {}) : null; }
  /* @money @auction — one buyer's bill: {no, person, name, channel, falls, pays, and all of the fee math's invoice}. why: words when it cannot be worked out, and then there are no sums.
     The corrections are added here: one may be more than the bill, and then the house owes the buyer. What was handed back of a check that the bank returned is owed again too */
  function bill(d, sale, no, k) {
    const x = d.sale.byId.get(sale), b = x.bidders.get(no), q = b && d.sale.people.get(b.person), mine = k ? k.of.get(no) || [] : falls(x).filter(function (f) { return f.as === 'sold' && f.no === no; }), pays = paid(d, x, no, k), adj = Array.from(x.adjusts.values()).filter(function (a) { return a.no === no; }), out = { no: no, person: b ? b.person : '', name: q ? q.name : '', phone: q ? q.phone : '', channel: b ? b.channel : '', falls: mine, pays: pays, adjusts: adj, out: mine.filter(function (f) { return f.outAt; }).length, why: '' };
    try { const v = FM.invoice(terms(x), mine.map(function (f) { return line(d, f); }), pays.map(function (p) { return Object.assign({ payId: p.payId, cents: p.cents, method: p.method, refundedCents: p.returned ? 0 : p.refundedCents }, p.returned ? { returned: true } : {}); }), [], [], { saleDate: x.date, cert: cert(b) }), more = adj.reduce(function (n, a) { return n + a.cents; }, 0), total = v.totalCents + more, got = v.paidCents - pays.reduce(function (n, p) { return n + (p.returned ? p.refundedCents : 0); }, 0);
      return Object.assign(out, v, { no: no, adjustmentsCents: more, totalCents: total, paidCents: got, balanceCents: total - got }); } catch (e) { return Object.assign(out, { why: e.message, totalCents: null, balanceCents: null }); }
  }
  /* @money @auction — every number that bought, paid (also over the counter), was corrected or is checked in, in the order of the numbers */
  function numbers(d, sale) { const x = d.sale.byId.get(sale), s = new Set(x.bidders.keys()), id = 'sale_' + sale + '_'; x.adjusts.forEach(function (a) { s.add(a.no); }); d.checks.byId.forEach(function (c, i) { const k = String(i); if (k.indexOf(id) !== 0 || !c.pays.length) return; const r = k.slice(id.length).split('_'); if (r.length === 2) s.add(r[0]); }); x.falls.forEach(function (f) { if (f.no && !f.off) s.add(f.no); }); x.pays.forEach(function (p) { s.add(p.no); }); return Array.from(s).sort(function (a, b) { return a.localeCompare(b, 'en', { numeric: true }); }); }
  /* @money @auction — all the bills of a sale: no → bill */
  function bills(d, sale, k) { const w = k || whole(d, sale); return new Map(numbers(d, sale).map(function (n) { return [n, bill(d, sale, n, w)]; })); }
  /* @auction @money — what the house takes from a seller, for the fee math */
  function schedule(t) { const s = t || { steps: [{ uptoCents: null, bp: 0 }], kind: 'flat', basis: 'line', minCents: null, lotFee: 0, noSale: 0, backBp: 0 }; return Object.assign({ kind: s.steps.length > 1 ? (s.kind === 'flat' ? 'sliding' : s.kind) : 'flat', basis: s.basis, brackets: s.steps, lotFeeCents: s.lotFee, noSaleFeeCents: s.noSale }, s.backBp ? { buybackFee: { bp: s.backBp } } : {}, s.minCents ? { minCents: s.minCents } : {}); }
  /* @money @auction — one seller's statement: {person, name, terms: whether the house wrote down what it takes, falls, waiting: lots that did not come up yet, and all of the fee math's statement}. What they got already is taken off, so net is what
     is still theirs now. A lot counts when its buyer has paid the whole bill */
  function statement(d, sale, person, all, k) {
    const x = d.sale.byId.get(sale), q = d.sale.people.get(person), bs = all || bills(d, sale), mine = (k ? k.falls : falls(x)).filter(function (f) { return sellerOf(d, f) === person; }), went = new Set(mine.map(function (f) { return f.lot; })), costs = Array.from(x.costs.values()).filter(function (c) { return c.person === person; }), got = Array.from(x.paid.values()).filter(function (p) { return p.person === person; }), t = x.sellers.get(person);
    const out = { person: person, name: q ? q.name : '', terms: t || null, falls: mine, costs: costs, got: got, gotCents: got.reduce(function (n, p) { return n + p.cents; }, 0), waiting: d.lots.active.filter(function (l) { return l.sale === sale && l.seller === person && !went.has(l.lotId); }).length, why: '' }, bad = mine.find(function (f) { return f.as === 'sold' && bs.get(f.no).why; });
    try { if (bad) throw new Error('the bill of number ' + bad.no + ' cannot be worked out: ' + bs.get(bad.no).why); return Object.assign(out, FM.statement({ contractId: person, schedule: schedule(t) }, mine.map(function (f) { const b = f.as === 'sold' ? bs.get(f.no) : null, l = line(d, f); delete l.channel; delete l.taxClass; return Object.assign(l, { contractId: person }, b ? { buyerBalanceCents: b.balanceCents, buyerForgivenCents: b.forgivenCents } : {}); }), costs.filter(function (c) { return !c.ahead; }).map(function (c) { return { cents: c.cents, what: c.what }; }), costs.filter(function (c) { return c.ahead; }).map(function (c) { return { cents: c.cents, ref: c.what }; }).concat(got.map(function (p) { return Object.assign({ cents: p.cents, method: p.how }, p.ref ? { ref: p.ref } : {}); })), 'consignor')); } catch (e) { return Object.assign(out, { why: e.message, netCents: null }); }
  }
  /* @auction — everybody who sells something in a sale, by name */
  function sellers(d, sale) { const x = d.sale.byId.get(sale), s = new Set(x.sellers.keys()); d.lots.active.forEach(function (l) { if (l.sale === sale && l.seller) s.add(l.seller); }); falls(x).forEach(function (f) { const p = sellerOf(d, f); if (p) s.add(p); }); x.costs.forEach(function (c) { s.add(c.person); }); x.paid.forEach(function (p) { s.add(p.person); }); const name = function (p) { return (d.sale.people.get(p) || {}).name || ''; }; return Array.from(s).sort(function (a, b) { return name(a).localeCompare(name(b)); }); }
  /* @money @report @auction — the whole sale. It proves itself: what the lots brought is what the buyers were billed for, and what the sellers' statements and the house's own lots add up to. off: where it does not, in words */
  function sums(d, sale) {
    const x = d.sale.byId.get(sale), k = whole(d, sale), bs = bills(d, sale, k), l = k.falls, up = new Set(l.map(function (f) { return f.lot; })), sold = l.filter(function (f) { return f.as === 'sold'; }), of = function (f) { return f.mode === 'each' ? f.unitCents * f.qty : f.unitCents; }, add = function (a, fn) { return a.reduce(function (n, y) { return n + fn(y); }, 0); }, b = Array.from(bs.values()), st = sellers(d, sale).map(function (p) { return statement(d, sale, p, bs, k); }), off = [], how = { cash: 0, card: 0, check: 0, wire: 0, platform: 0 }; let practice = 0;
    b.forEach(function (y) { if (y.why) off.push('Number ' + y.no + ': ' + y.why); y.pays.forEach(function (p) { const n = (p.returned ? 0 : p.cents) - p.refundedCents; if (p.practice) practice += n; how[p.method] += n; }); }); st.forEach(function (y) { if (y.why) off.push((y.name || 'A seller') + ': ' + y.why); });
    const hammer = add(sold, of), held = add(sold.filter(function (f) { return f.held; }), of), own = add(sold.filter(function (f) { return !sellerOf(d, f); }), of), ownHeld = add(sold.filter(function (f) { return f.held && !sellerOf(d, f); }), of), seen = new Map(), good = off.length === 0, r = { bills: bs, statements: st, lots: l.length, sold: sold.length, passed: l.filter(function (f) { return f.as === 'passed'; }).length, back: l.filter(function (f) { return f.as === 'buyback'; }).length, waiting: d.lots.active.filter(function (y) { return y.sale === sale && !up.has(y.lotId); }).length,
      hammer: hammer, held: held, own: own - ownHeld, twice: [], how: how, practice: practice, off: off, buyers: b.filter(function (y) { return y.falls.length; }).length, strangers: Array.from(new Set(sold.map(function (f) { return f.no; }).filter(function (n) { return !x.bidders.has(n); }))) };
    l.forEach(function (f) { const w = f.lotNo.toLowerCase(); seen.set(w, (seen.get(w) || []).concat(f)); }); seen.forEach(function (g) { if (g.length > 1 && g.some(function (f) { return !f.lot && f.mode !== 'choice'; })) r.twice.push({ lotNo: g[0].lotNo, nos: g.map(function (f) { return f.no || ''; }) }); });
    if (good) { Object.assign(r, { premium: add(b, function (y) { return y.premiumCents; }), tax: add(b, function (y) { return y.taxCents; }), adjusted: add(b, function (y) { return y.adjustmentsCents; }), total: add(b, function (y) { return y.totalCents; }), paid: add(b, function (y) { return y.paidCents; }), owed: add(b, function (y) { return Math.max(0, y.balanceCents); }), over: add(b, function (y) { return Math.max(0, -y.balanceCents); }), commission: add(st, function (y) { return y.commission.cents + y.feesCents; }), costs: add(st, function (y) { return y.expensesCents; }), gross: add(st, function (y) { return y.grossCents; }), got: add(st, function (y) { return y.gotCents; }), due: add(st, function (y) { return Math.max(0, y.netCents); }), waits: add(st, function (y) { return y.holdbackCents; }), ahead: add(st, function (y) { return y.advancesCents; }) }); r.ahead -= r.got; r.house = r.premium + r.commission + r.own + r.adjusted;
      if (add(b, function (y) { return y.hammerCents; }) + held !== hammer) off.push('The bills do not add up to what the lots brought.'); if (r.house !== r.total - r.tax - (r.gross - (held - ownHeld)) + r.commission) off.push('What is for the house does not add up.'); if (how.cash + how.card + how.check + how.wire + how.platform !== r.paid) off.push('The ways to pay do not add up to what was paid.'); if (r.gross + own !== hammer) off.push('The sellers\' statements do not add up to what the lots brought.'); if (r.total - r.paid !== r.owed - r.over) off.push('What was billed, paid and owed does not add up.'); }
    return r;
  }
  /* @auction — the next number that is free: after the highest somebody has, and never one a lot was written down for already, or its lots would be theirs */
  function nextNo(d, sale) { const x = d.sale.byId.get(sale), used = new Set(); let n = x.first - 1; x.bidders.forEach(function (b, k) { if (/^\d+$/.test(k) && +k > n) n = +k; }); x.falls.forEach(function (f) { if (!f.off && f.no) used.add(f.no); }); do n++; while (used.has(String(n))); return String(n); }
  return { bill: bill, bills: bills, statement: statement, sellers: sellers, sums: sums, falls: falls, sellerOf: sellerOf, goodsOf: goodsOf, numbers: numbers, nextNo: nextNo, terms: terms, counter: counter, schedule: schedule };
}));

});
def("aggregates/staff.js", {"../core/registry":"core/registry.js","../core/hlc":"core/hlc.js","../core/incfold":"core/incfold.js","../core/staff":"core/staff.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* ============================================================================
 * STAFF — the employees and what each role may do (2026-09-23 night, plan A3; v1 DB.employees, settings.rolePerms)
 * @employee @permission @owner @fact — who works here and what each role may do: field by field, latest wins, never deleted; a PIN only as a salted hash, and never a shop without an owner
 * ----------------------------------------------------------------------------
 * The rules are core/staff.js; these facts record who works here.
 *   · employee.set changes the fields it names; latest wins per field. Never deleted: a person who leaves is made
 *     inactive, and their PIN stops working (v1: "Disabling an employee blocks their PIN (kept for history)").
 *   · A PIN IS NEVER IN A FACT. Only {salt, hash} is accepted, and a field this validator does not know is refused —
 *     so a plain PIN cannot ride in under another name.
 *   · The shop's role lists (v1 Admin → Role permissions) are one fact, set whole.
 *   · The shop is never left with no active owner: the station refuses it (v1 saveEmployee); the fold says so if
 *     facts from two stations ever cross that line.
 * ========================================================================== */
const registry = require('../core/registry');
const hlc = require('../core/hlc');
const incfold = require('../core/incfold');
const rules = require('../core/staff');

const AGG = 'staff';
const FIELDS = ['name', 'role', 'active', 'perms', 'pin', 'rate', 'dept', 'vacAnnual', 'vacUsed', 'lang', 'printSlip', 'mainStore', 'mainStoreSince'];   /* printSlip: v1 setPrintSlip — a time slip at every clock-out */   // pay fields (plan C4): v1 saveEmployee's rate, department, annual vacation, the vacation used per pay period, and the language of their screens
/* @employee @fact — a staff fact's required text: non-empty and no longer than max (64 unless told) */
function isStr(v, max) { return typeof v === 'string' && v.length > 0 && v.length <= (max || 64); }
/* @employee @permission @fact — a person's own permissions: only abilities the rules know, each true or false */
function permsErr(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return 'perms is {ability: true|false}';
  const ks = Object.keys(p); for (let i = 0; i < ks.length; i++) { if (rules.ABILITY_KEYS.indexOf(ks[i]) < 0) return 'perms: "' + ks[i] + '" is not an ability'; if (typeof p[ks[i]] !== 'boolean') return 'perms: ' + ks[i] + ' is true or false'; }
  return null;
}
/* @employee @permission @fact — a PIN as the log keeps it: {salt, hash}, or (E65, 9/25 — widened, never tightened) {salt, hash,
   iter} with the rounds it was made at, from the old cost up to PIN_ITER_MAX so no record can make a PIN box hang; never a PIN */
function pinErr(p) {
  if (p === null) return null;                                      // no PIN: this person cannot sign in
  const ks = (p && typeof p === 'object') ? Object.keys(p).sort().join(',') : '';
  if (ks !== 'hash,salt' && ks !== 'hash,iter,salt') return 'pin is {salt, hash} — never the PIN itself';
  if (!/^[0-9a-f]{32}$/.test(p.salt) || !/^[0-9a-f]{64}$/.test(p.hash)) return 'pin is a 16-byte salt and a SHA-256 hash, in hex';
  if ('iter' in p && !(Number.isInteger(p.iter) && p.iter >= rules.PIN_ITER && p.iter <= rules.PIN_ITER_MAX)) return 'pin.iter is the rounds it was hashed with, ' + rules.PIN_ITER + ' to ' + rules.PIN_ITER_MAX;
  return null;
}
registry.registerType('employee.set', { creates: ['empId'], aggregate: AGG, tier: 'immediate',
  doc: 'An employee added or changed, field by field. payload {empId, set: {name?, role? (owner|manager|staff), active?, perms? {ability: bool}, pin? {salt, hash, iter?} | null}, src?}. A PIN is only ever a salted hash.',
  validate: function (p) {
    if (!isStr(p.empId, 64) || p.empId === '__proto__') return 'empId names the employee';
    if (p.src != null && !isStr(p.src, 120)) return 'src is a short note';
    const s = p.set; if (!s || typeof s !== 'object' || Array.isArray(s)) return 'set lists what changed';
    const ks = Object.keys(s); if (!ks.length) return 'set lists what changed';
    for (let i = 0; i < ks.length; i++) if (FIELDS.indexOf(ks[i]) < 0) return 'set: "' + ks[i] + '" is not an employee field';
    if (s.name != null && !isStr(String(s.name).trim() ? s.name : '', 80)) return 'name is 1..80 characters';
    if (s.role != null && rules.ROLES.indexOf(s.role) < 0) return 'role is owner, manager or staff';
    if (s.active != null && typeof s.active !== 'boolean') return 'active is true or false';
    if (s.perms != null) { const b = permsErr(s.perms); if (b) return b; }
    if (s.rate != null && !(typeof s.rate === 'number' && s.rate >= 0 && s.rate <= 1000)) return 'rate is dollars an hour';
    if (s.dept != null && !(typeof s.dept === 'string' && s.dept.length <= 60)) return 'dept is a short name';
    if (s.vacAnnual != null && !(typeof s.vacAnnual === 'number' && s.vacAnnual >= 0 && s.vacAnnual <= 2000)) return 'vacAnnual is hours a year';
    if (s.vacUsed != null && !(typeof s.vacUsed === 'object' && !Array.isArray(s.vacUsed) && Object.keys(s.vacUsed).length <= 400 && Object.keys(s.vacUsed).every(function (k) { return /^[0-9]{10,15}$/.test(k) && typeof s.vacUsed[k] === 'number' && s.vacUsed[k] >= 0 && s.vacUsed[k] <= 1000; }))) return 'vacUsed is {pay period start (ms): hours}';
    if (s.lang != null && !(typeof s.lang === 'string' && s.lang.length <= 5)) return 'lang is a language code';
    if (s.printSlip != null && typeof s.printSlip !== 'boolean') return 'printSlip is true or false';
    if (s.mainStore != null && !(typeof s.mainStore === 'string' && /^[A-Za-z0-9_-]{0,8}$/.test(s.mainStore))) return 'mainStore is a store number, or empty';   /* §1058: where they mainly work — a phone clock-in files there (the owner sets it) */
    if (s.mainStoreSince != null && !(typeof s.mainStoreSince === 'string' && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s.mainStoreSince))) return 'mainStoreSince is a day, YYYY-MM-DD';
    if (p.refile != null && !(p.refile === true && 'mainStore' in s && s.mainStoreSince == null)) return 'refile is true, beside a main store with no since day: every past shift re-filed';   /* §1058 L1 (11/24): the owner ticked it — the Activity log says so */
    if ('pin' in s) { const b = pinErr(s.pin); if (b) return b; }
    return null; } });
registry.registerType('staff.roles', { aggregate: AGG, tier: 'immediate',
  doc: 'What each role may do (the shop\'s own lists, over v1\'s defaults), set whole. payload {rolePerms: {owner?, manager?, staff?: [ability]}, src?}.',
  validate: function (p) {
    const r = p.rolePerms; if (!r || typeof r !== 'object' || Array.isArray(r)) return 'rolePerms is {role: [abilities]}';
    const ks = Object.keys(r);
    for (let i = 0; i < ks.length; i++) {
      if (rules.ROLES.indexOf(ks[i]) < 0) return 'rolePerms: "' + ks[i] + '" is not a role';
      if (!Array.isArray(r[ks[i]]) || r[ks[i]].length > 40 || !r[ks[i]].every(function (a) { return rules.ABILITY_KEYS.indexOf(a) >= 0; })) return 'rolePerms.' + ks[i] + ' lists abilities';
    }
    if (p.src != null && !isStr(p.src, 120)) return 'src is a short note';
    return null; } });

/* v1 empByPin 8/22 + denyMsg: a wrong PIN at a gate, and a person refused something their role does not allow, are
   written down — "a silent refusal reads as a broken button, and an unlogged one hides somebody quietly testing where
   the edges are". Never the PIN that was typed. */
registry.registerType('staff.refused', { aggregate: AGG, tier: 'immediate',
  doc: 'A gate said no: a PIN nobody has (or a disabled one), or a person without the right. payload {gate, why: pin|not-allowed, empId?}. Never the PIN typed.',
  validate: function (p) { if (!isStr(p.gate, 120)) return 'gate names what was asked for'; if (p.why !== 'pin' && p.why !== 'not-allowed') return 'why is pin or not-allowed'; if (p.empId != null && !isStr(p.empId, 64)) return 'empId names the person'; return null; } });
/* @audit @permission @log — v1 doLogin (8ce455c, owner 9/10: "activity log is supposed to catch every time someone clicks a tile
   and has a successful pin entry"): a tile opened with a good PIN is written down — the person is the fact's actor, the tablet
   its station, the screen here. Never the PIN typed. Nothing folds it but the Activity log (batch counterhome, S36). */
registry.registerType('staff.signedIn', { aggregate: AGG, tier: 'immediate',
  doc: 'Someone opened a screen with a good PIN (v1 logEvent \'Signed in\'). payload {gate: the screen, in its own words}; the actor is the person. Never the PIN typed.',
  validate: function (p) { if (!isStr(p.gate, 120)) return 'gate names the screen that was opened'; if (Object.keys(p).some(function (k) { return k !== 'gate'; })) return 'a sign-in carries only the screen'; return null; } });

/* 9/26 (core/incfold.js): the fold as init / step / view, kept up to date one fact at a time — fold() below is exactly these */
const INC = {
  /* @employee @permission @fold — nobody on staff, the default role lists, no refusal yet */
  init: function () { return { byId: new Map(), employees: [], rolePerms: null, refused: [] }; },
  /* @employee @permission @fold — one fact: the role lists set whole, a refusal written down, or a person changed field by field (a cleared PIN stays cleared) */
  step: function (s, e) {
    const p = e.payload || {};
    if (e.type === 'staff.roles') { s.rolePerms = JSON.parse(JSON.stringify(p.rolePerms)); return; }
    if (e.type === 'staff.refused') { s.refused.push({ gate: p.gate, why: p.why, empId: p.empId || null, station: e.station, at: e.at }); return; }
    if (e.type !== 'employee.set') return;
    let x = s.byId.get(p.empId);
    if (!x) { x = { id: p.empId, name: '', role: 'staff', active: true, perms: {}, pin: null, rate: 0, dept: '', vacAnnual: 0, vacUsed: {}, lang: '', since: e.at }; s.byId.set(p.empId, x); s.employees.push(x); }
    const wasOff = x.active === false;
    FIELDS.forEach(function (k) { if (k in p.set) x[k] = p.set[k] == null ? (k === 'pin' ? null : x[k]) : JSON.parse(JSON.stringify(p.set[k])); });
    if ('mainStore' in p.set && p.set.mainStore != null) { x.mainStoreLog = (x.mainStoreLog || []).concat([{ store: p.set.mainStore, since: p.set.mainStoreSince || null, at: e.at || null }]); }   /* §1058: every main store set, in order — a phone shift files under the one in force when it began (aggregates/timeclock.js shiftStore) */
    if (wasOff && x.active !== false) x.reactivated = (x.reactivated || 0) + 1;   /* 11/2: each time a person is switched back on — a PIN pass names it (hub/pingrant.js passPrint), so a pass from before a switch-off never works again */
    x.changedAt = e.at;
  },
  /* @employee @permission @owner @fold — the people in the order first seen, the role lists, the refusals; a note (fresh each time) when no active owner is left */
  view: function (s) {
    const employees = s.employees, notes = [];
    if (employees.length && !employees.some(function (x) { return x.role === 'owner' && x.active !== false; })) notes.push({ kind: 'no-owner', why: 'no active owner is left — nobody can approve a discount or a void' });
    return { employees: employees, byId: s.byId, rolePerms: s.rolePerms, refused: s.refused, notes: notes };
  }
};
/* @employee @permission @fold — each person field by field (latest wins; a cleared PIN stays cleared), the role lists, the refused PINs; a note when no active owner is left */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @employee — one person by id from the staff fold, or null */
function emp(staff, id) { return (staff && staff.byId && staff.byId.get(id)) || null; }
/* 11/2 (a Custom POS skeptic, round 2): the fields that decide who may do what. The fold reads the facts in their one order (the stamps
   the tablets gave them), and a hub takes a stamp up to 5 minutes ahead — so a change dated ahead decides these over a later honest one */
const SEC_FIELDS = ['pin', 'active', 'role', 'perms'];
/* @employee @permission @fold — what a staff change will NOT decide, because a change dated later in the one order already does: [{field,
   by: that fact}] — an employee.set's PIN, on/off, role or permissions, or a staff.roles's lists; [] when it takes. facts: the staff facts so far */
function outranked(facts, e) {
  const out = []; if (!e || !e.payload) return out;
  const newest = function (ok) { let w = null; (facts || []).forEach(function (f) { if (f && f.id !== e.id && f.payload && ok(f) && hlc.compareEvents(f, e) > 0 && (!w || hlc.compareEvents(f, w) > 0)) w = f; }); return w; };
  /* a later change to the very same value leaves what e asked for in force: nothing lost (round-2 skeptic: two people switching the same person off) */
  const same = function (a, b) { return sameText(a) === sameText(b); };
  if (e.type === 'staff.roles') { const w = newest(function (f) { return f.type === 'staff.roles'; }); if (w && !same(w.payload.rolePerms, e.payload.rolePerms)) out.push({ field: 'rolePerms', by: w }); return out; }
  const p = e.payload, s = p.set; if (e.type !== 'employee.set' || !s || typeof s !== 'object') return out;
  SEC_FIELDS.forEach(function (k) {
    if (!(k in s) || (s[k] == null && k !== 'pin')) return;   /* null leaves a field as it was (a PIN set to null is cleared) */
    const w = newest(function (f) { const fs = f.type === 'employee.set' && f.payload.empId === p.empId && f.payload.set; return !!fs && typeof fs === 'object' && (k in fs) && (fs[k] != null || k === 'pin'); });
    if (w && !same(w.payload.set[k], s[k])) out.push({ field: k, by: w });
  });
  return out;
}
/* @permission @employee @hub @watchdog — 11/2 (a Custom POS skeptic, round 2): the hub's word on a staff change that a change dated later
   already decides (outranked) — null, or the alert. Admitted, it is history, and told: a tablet with its clock set ahead could otherwise keep
   an old PIN in force, or undo a switch-off, with nobody the wiser. A later change from the SAME tablet was made after this one (a tablet's
   stamps only go forward): the newer decision, honestly — not told. Here, not in hub/authority.js, since 11/2 evening: a business built from
   these files tells it in the same words (one copy). facts: the staff facts so far; staff: the fold (byId, for the names) */
function outrankedAlert(facts, e, staff) {
  const lost = outranked(facts, e).filter(function (l) { return l.by.station !== e.station; }); if (!lost.length) return null;
  const nm = function (id) { const w = id != null && staff && staff.byId ? staff.byId.get(String(id)) : null; return w ? w.name : (id != null ? String(id).slice(0, 64) : 'nobody named'); };
  const WORDS = { pin: 'PIN', active: 'on/off', role: 'role', perms: 'permissions', rolePerms: 'role lists' };
  const what = lost.map(function (l) { return WORDS[l.field] || l.field; }).join(', ');
  const whose = e.type === 'staff.roles' ? 'the shop\'s ' : nm(e.payload && e.payload.empId) + '\'s ';
  /* every tablet that outranks a field is named, with what it decides (round-2 skeptic: a PIN from one tablet and on/off from another named only the first) */
  /* and each is judged by what the hub saw (skeptic 11/2 evening): this change was made AFTER that tablet's change reached the hub, or that
     change was dated more than a minute past its own arrival — its stamp ran ahead of the hub's clock (a clock set fast: revoke it). Made
     BEFORE it arrived, by honest clocks, this change is the older one, delivered late (a tablet that was offline, or one re-offering to a
     restored hub): the later change is simply the newer decision — said, with no revoke (telling the owner to revoke an honest tablet
     and make the stale change again would put the stale value back) */
  const madeAt = Number(e.hlc && e.hlc.t) || Number(e.at) || 0;
  const byTab = {}; lost.forEach(function (l) {
    const t = String(l.by.station), b = (byTab[t] = byTab[t] || { who: nm(l.by.actor), what: [], fast: false }), arrived = Number(l.by.hubAt) || 0;
    b.what.push(WORDS[l.field] || l.field);
    if (madeAt >= arrived || (Number(l.by.hlc && l.by.hlc.t) || 0) > arrived + 60000) b.fast = true;   /* no arrival known (0): the clock wording */
  });
  const say = function (t) { return byTab[t].what.join(', ') + ' from tablet ' + t + ' (by ' + byTab[t].who + ')'; };
  const tabs = Object.keys(byTab), fast = tabs.filter(function (t) { return byTab[t].fast; }), late = tabs.filter(function (t) { return !byTab[t].fast; });
  const head = '⚠ ' + nm(e.actor) + '\'s change to ' + whose + what + ' (tablet ' + e.station + ') did not take: ';
  const lateSaid = 'it was made before, and reached the hub after, a change made later — ' + late.map(say).join('; ') + ' — so the later change is in force (a tablet that was offline, or a restored hub, delivers late)';
  const revoke = 'If that is expected (two people changed the same person at about the same time), nothing to do. If not, revoke ' + (fast.length > 1 ? 'tablets ' : 'tablet ') + fast.join(' and ') + ' (Admin → Devices), then make the change again.';
  const note = !late.length ? head + 'a change dated later is already on the hub — ' + fast.map(say).join('; ') + '. ' + revoke
    : !fast.length ? head + lateSaid + '. Make it again only if the earlier change is the one you want.'
    : head + lateSaid + '; and a change dated later was already on the hub when it was made — ' + fast.map(say).join('; ') + '. ' + revoke;
  return { key: 'staff-outranked:' + e.id, kind: 'staff-outranked', station: e.station, note: note };
}
/* @employee @fold — a value as text with every object's keys in order, so {a, b} and {b, a} read the same (perms, role lists, a PIN record) */
function sameText(v) {
  if (v === undefined) return 'undefined';
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(sameText).join(',') + ']';
  return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + sameText(v[k]); }).join(',') + '}';
}
registry.registerAggregate(AGG, { fold: fold, inc: INC, detectConflicts: function (events) { return fold(events).notes; }, describe: function (d) { return { kind: 'staff-note', note: String((d && d.why) || 'a staff question') }; },
  doc: 'Who works here and what each may do. Field by field, latest wins; never deleted (made inactive); a PIN only as a salted hash.' });
module.exports = { fold: fold, emp: emp, outranked: outranked, outrankedAlert: outrankedAlert, AGG: AGG, FIELDS: FIELDS, SEC_FIELDS: SEC_FIELDS };

});
def("aggregates/timeclock.js", {"../core/registry":"core/registry.js","../core/hlc":"core/hlc.js","../core/incfold":"core/incfold.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* ============================================================================
 * TIMECLOCK — the first aggregate. "Log it all and punch it all in, in order."
 * @timeclock @payroll @fact — every punch is a fact every station applies in the one order; a human punch outranks the autoclose guess, and what a person must see is shown, never guessed away
 * ----------------------------------------------------------------------------
 * No winner, no loser: every punch is a fact; every station applies every fact
 * in the one order; the shift you see is the honest result of ALL of them.
 * Kind decides authority, never survival: a human punch outranks the system's
 * autoclose guess regardless of order, and the guess stays on the record.
 *
 * A CLOSE NAMES ITS SHIFT (round 1). Resolution: by the in it names — whether
 * that in opened the shift or joined it as an extra tap (round 3: a double
 * clock-in across two devices used to orphan the real punch-out) → the
 * employee's OPEN shift → for a HUMAN punch, one guarded fallback → else an
 * ORPHAN, visible, attached on a later pass. Never guessed onto a shift a human
 * already closed.
 *
 * A CLOSE CANNOT PRECEDE THE IN IT CLOSES (round 2): every unnamed attachment
 * requires at >= shift.in. A close naming another employee's shift is an orphan.
 *
 * A SECOND IN IS AN EXTRA TAP BY EVIDENCE, NOT BY POSITION (round 4): before a
 * clock-in that arrives while a shift is open is demoted to an extra tap, every
 * close that fits the OPEN shift and happened before the new in — an orphan seen
 * earlier, or a close still AHEAD in the order (a day-ahead tablet, a rebooted
 * clock) — is applied first. Only if the shift is still open afterwards is the
 * new in a tap. A skewed clock can no longer swallow a whole day.
 *
 * TIES BETWEEN EQUAL-RANK CLOSES ARE BROKEN IN THE ONE ORDER (round 4): the
 * later stamp is the current value, never the push order of a repair pass.
 *
 * A TAP WINDOW (round 5): an in that happened within ten minutes BEFORE the open shift
 * began is a second tap on it (devices disagree by seconds), never an earlier shift;
 * the guarded punch fallback finds the latest AUTOCLOSED shift the punch fits by
 * evidence, never the last shift in the array.
 *
 * WHAT A PERSON MUST SEE (round 4): an orphaned human punch that stays an orphan
 * (kind 'orphan', once the day has moved on), two shifts of one person that
 * OVERLAP (invalid), a shift longer than 16 hours or a second clock-in 12+
 * hours after the first (kind 'suspect'), and an edit that leaves out-before-in
 * (invalid). detectConflicts() hands them all to the hub, which alerts once.
 *
 * DISPUTES ARE BETWEEN HUMANS AT THE CLOCK: two real punches with different
 * times. A manager's edit is authority, not a dispute — it resolves one.
 * ========================================================================== */
const registry = require('../core/registry');
const hlc = require('../core/hlc');
const incfold = require('../core/incfold');

const AGG = 'timeclock';
const HOUR = 3600000;
const LONG_SHIFT_MS = 16 * HOUR, LATE_TAP_MS = 12 * HOUR, ORPHAN_GRACE_MS = 6 * HOUR, TAP_WINDOW_MS = 10 * 60000;   // an in within ten minutes BEFORE the open shift began is a second tap on it (device skew), never an earlier shift
const vEmp = function (p) { return (p && typeof p.empId === 'string' && p.empId && p.empId !== '__proto__') ? null : 'empId must be a non-empty string'; };
const realTime = function (x) { return Number.isFinite(x) && x > 0 && x < 1e14; };
const vAt = function (p) { return realTime(p && p.at) ? null : 'at must be a real time'; };
const vShift = function (p) { return (p.shiftId == null || (typeof p.shiftId === 'string' && p.shiftId)) ? null : 'shiftId must be a string'; };
registry.registerType('clock.in',        { aggregate: AGG, tier: 'immediate', doc: 'A person starts a shift. payload {empId, at}. key = empId.',
  validate: function (p) { return vEmp(p) || vAt(p); } });
registry.registerType('clock.out',       { aggregate: AGG, tier: 'immediate', doc: 'A REAL punch out. payload {empId, at, shiftId?}. A human fact: outranks an autoclose regardless of order.',
  validate: function (p) { return vEmp(p) || vAt(p) || vShift(p); } });
registry.registerType('clock.autoclose', { aggregate: AGG, tier: 'immediate', doc: 'The system closed a shift it believed forgotten. payload {empId, at, reason?, shiftId?}. A guess: stays on record, never outranks a punch.',
  validate: function (p) { return vEmp(p) || vAt(p) || vShift(p); } });
registry.registerType('clock.edit',      { aggregate: AGG, tier: 'immediate', doc: 'A manager corrected a shift. payload {empId, shiftId, in?, out?}. Authority: resolves, never disputes. Must name its shift. Times are real times.',
  validate: function (p) { return vEmp(p) || ((typeof p.shiftId === 'string' && p.shiftId) ? null : 'an edit must name its shift') || ((p.in == null || realTime(p.in)) ? null : 'in must be a real time') || ((p.out == null || realTime(p.out)) ? null : 'out must be a real time'); } });

/* plan C4 (v1 delClock / addClock): a shift VOIDED stays on the record, marked, and never pays; a shift a manager ADDS
   for time the clock missed is its own closed shift. Both are payroll edits (a fresh PIN) and owe the employee a
   sign-off (the punches aggregate). */
registry.registerType('clock.void',      { aggregate: AGG, tier: 'immediate', doc: 'A manager voided a shift: it stays on the record, marked, and never pays. payload {empId, shiftId, reason?}.',
  validate: function (p) { return vEmp(p) || ((typeof p.shiftId === 'string' && p.shiftId) ? null : 'a void must name its shift'); } });
registry.registerType('clock.manual',    { aggregate: AGG, tier: 'immediate', doc: 'A manager added a shift the clock missed. payload {empId, in, out}. A closed shift of its own.',
  validate: function (p) { return vEmp(p) || ((realTime(p.in) && realTime(p.out) && p.out > p.in) ? null : 'in and out are real times, out after in'); } });

const RANK = { autoclose: 1, punch: 2, edit: 3 };
const CLOCK_TYPES = ['clock.in', 'clock.out', 'clock.autoclose', 'clock.edit', 'clock.void', 'clock.manual'], CLOCK_TYPE_SET = new Set(CLOCK_TYPES);

/* ----------------------------------------------------------------------------
 * 9/26 (core/incfold.js): the fold as init / step / view, kept up to date one fact at a time — fold() below is exactly these.
 * Everything the fold decides is ONE EMPLOYEE's business (a close naming another person's shift is an orphan), so the state
 * is kept per employee: their facts in the one order, their shifts and the working state the punches read, and their share
 * of the answer. Two decisions of the old loop read AHEAD in the order — a second in is an extra tap only if no close still
 * ahead fits the open shift before it (round 4), and an in whose stamp ran ahead rewinds the start unless some close NAMES it
 * (round 6). A fact stepped at the end has nothing ahead; so each such decision is written down (the demotions, the rewound
 * ins), and a later close that would have changed one replays that one employee from their own first fact — exactly what the
 * whole fold would have done. The old passes after the loop (voids, orphans tried again, overlaps, long shifts, late taps) are
 * each one employee's too: worked out after every fact for the shifts that changed and their neighbours by start, on copies
 * wherever the answer differs from the working shift, so the answer is ready and view() only lays it out. An employee's facts
 * are kept as plain columns (never the fact objects), so a checkpoint's copy of them is cheap.
 * ========================================================================== */
/* @timeclock @fold — is this fact a close: a punch out, the system's autoclose, a manager's edit */
function isClose(e) { return e.type === 'clock.edit' || e.type === 'clock.out' || e.type === 'clock.autoclose'; }
/* @timeclock @fold — when a close says its shift ended: an edit's out, anything else's at */
function closeTime(e) { const p = e.payload || {}; return e.type === 'clock.edit' ? p.out : p.at; }
/* @timeclock @fold — a shift's current close: the highest rank; among equals, the LATER stamp in the one order (never push order) */
function effective(s) { let best = null; s.closes.forEach(function (c) { if (!best || c.rank > best.rank || (c.rank === best.rank && hlc.compare(c.hlc, best.hlc) > 0)) best = c; }); return best; }
/* @timeclock @fold — two shifts by when they began (a stable sort keeps the order they were made among equals) */
function byStart(x, y) { return x.in - y.in; }
/* @timeclock @fold — two places in an employee's order by start: when the shift began, then the fact that made it */
function byKey(a, b) { return (a[0] - b[0]) || (a[1] - b[1]); }
/* @timeclock @fold — where a place sits (or would sit) in an employee's order by start (binary search) */
function keyAt(list, en) { let lo = 0, hi = list.length; while (lo < hi) { const m = (lo + hi) >> 1; if (byKey(list[m], en) < 0) lo = m + 1; else hi = m; } return lo; }
/* @timeclock @fold — where the shift made by fact number q sits in the shop's list (binary search: the list is in the order made) */
function placeOf(s, q) { const l = s.seqs; let lo = 0, hi = l.length; while (lo < hi) { const m = (lo + hi) >> 1; if (l[m] < q) lo = m + 1; else hi = m; } return lo; }
/* @timeclock @fold — which of two moments an open shift changed hands came later: the loop (by fact), the voids, the orphan passes (by pass, then fact) */
function byWhen(a, b) { return (a[0] - b[0]) || (a[1] - b[1]) || (a[2] - b[2]); }
/* @timeclock @fold — does a shift (open: never ended) run past the moment the next one began? */
function runsPast(prev, nextIn) { return (prev.out == null ? Infinity : prev.out) > nextIn; }
/* @timeclock @fold — a shift (by the fact that made it) in or out of one of the answer's lists: disputed, invalid, suspect */
function flag(set, q, on) { if (on) set.add(q); else set.delete(q); }

/* @timeclock @fold — one employee's share of the fold: their facts in the one order as plain columns (kept so they alone can be
   replayed), their shifts and what the punches read (the open shift and since which fact, each in's shift, the closes fitting
   nothing yet, the voids, the demotions and rewound starts a later close could overturn, the shifts the system closed), and their
   share of the answer (the order by start, the voids by shift, the copies the orphan passes made, the orphans still left) */
function empState(emp) {
  return { emp: emp, fx: { q: [], id: [], ty: [], at: [], sid: [], pin: [], pout: [], rs: [], st: [], ac: [], ht: [], hc: [], hi: [] }, closeAt: [],
    shifts: [], openBy: [], open: null, openAt: 0, byIn: new Map(), seqOf: new Map(), orphans: [], voids: [], ahead: [], inflated: [], ac: new Set(),
    order: [], okey: new Map(), voidOf: new Map(), ovIds: [], left: [] };
}
/* @timeclock @fold @fact — a fact kept in its employee's columns: what the fold reads of it and nothing else (its stamp as three numbers when it is the usual {t, c, id}); returns its place */
function keepFact(X, e, q) {
  const f = X.fx, p = e.payload || {}, h = e.hlc, plain = !!h && typeof h === 'object' && Object.keys(h).join() === 't,c,id';
  f.q.push(q); f.id.push(e.id); f.ty.push(CLOCK_TYPES.indexOf(e.type)); f.at.push(p.at); f.sid.push(p.shiftId); f.pin.push(p.in); f.pout.push(p.out); f.rs.push(p.reason);
  f.st.push(e.station); f.ac.push(e.actor); f.ht.push(plain ? h.t : null); f.hc.push(plain ? h.c : null); f.hi.push(plain ? h.id : h);
  return f.id.length - 1;
}
/* @timeclock @fold @fact — a kept fact as the fold's rules read it (for a replay and the closes waiting on a shift): id, type, payload, stamp, station, actor */
function factOf(X, k) {
  const f = X.fx;
  return { id: f.id[k], type: CLOCK_TYPES[f.ty[k]], key: X.emp, payload: { empId: X.emp, at: f.at[k], shiftId: f.sid[k], in: f.pin[k], out: f.pout[k], reason: f.rs[k] },
    hlc: f.ht[k] === null ? f.hi[k] : { t: f.ht[k], c: f.hc[k], id: f.hi[k] }, station: f.st[k], actor: f.ac[k] };
}
/* @timeclock @fold — an employee's shifts that are open now, in the order they were made (a shift never reopens, so the list is pruned as it is read): a clock-out costs that person's open shifts, never every shift ever (audit E58, batch `perf`) */
function openOf(X) { const l = X.openBy; let w = 0; for (let r = 0; r < l.length; r++) if (l[r].status === 'open') l[w++] = l[r]; l.length = w; return l; }
/* @timeclock @fold — has a void read so far named this shift? (a shift is never un-voided) */
function voidedSoFar(X, sh) { for (let i = 0; i < X.voids.length; i++) if (X.byIn.get(X.fx.sid[X.voids[i]]) === sh) return true; return false; }
/* @timeclock @fold — a new shift, filed under its employee with the fact that made it, and (outside a replay) at the end of the shop's list */
function fileShift(s, X, sh, cx) {
  X.shifts.push(sh); if (sh.status === 'open') X.openBy.push(sh); X.byIn.set(sh.id, sh); X.seqOf.set(sh.id, cx.seq); cx.touched.add(sh.id);
  if (!cx.replay) { s.all.push(sh); s.seqs.push(cx.seq); }
}
/* @timeclock @fold — a shift after a close: its current close decides out and status; the open shift closed hands over to the latest still open; disputed and out-before-in marked */
function settle(X, sh, cx) {
  const eff = effective(sh);
  if (eff) { sh.out = eff.at; sh.closedBy = eff.kind; sh.status = 'closed'; if (X.open === sh) { X.open = null; const rest = openOf(X).filter(function (x) { return x.status === 'open' && !voidedSoFar(X, x); }); if (rest.length) { rest.sort(byStart); X.open = rest[rest.length - 1]; X.openAt = cx.seq; } } }   /* §1089 (review wf_e5db6b0c-42d): a voided shift with no clock-out stays 'open' forever — it is never handed the open shift back, so a later clock-in is never filed on it as a tap */
  if (eff && eff.rank === RANK.autoclose) X.ac.add(sh); else X.ac.delete(sh);
  const punches = sh.closes.filter(function (c) { return c.rank === RANK.punch; });
  const edited = sh.closes.some(function (c) { return c.rank === RANK.edit; });
  sh.disputed = !edited && new Set(punches.map(function (c) { return c.at; })).size > 1;
  sh.invalid = (sh.out != null && sh.out < sh.in) ? 'out before in' : null;
  cx.touched.add(sh.id);
}
/* @timeclock @fold — the shifts the system closed that a punch at `at` fits (in <= at < the guess), in the order they were made: read from the employee's autoclosed shifts, never every shift (ov: the orphan passes' copies stand in for their shifts) */
function guessedFits(X, at, ov) {
  const ids = []; X.ac.forEach(function (r) { ids.push(r.id); });
  if (ov) ov.forEach(function (c, id) { if (!X.ac.has(X.byIn.get(id))) ids.push(id); });
  const out = [];
  ids.forEach(function (id) { const sh = (ov && ov.get(id)) || X.byIn.get(id); if (sh.status !== 'closed' || at < sh.in) return; const eff = effective(sh); if (eff && eff.rank === RANK.autoclose && at < eff.at) out.push(sh); });
  return out.sort(function (a, b) { return X.seqOf.get(a.id) - X.seqOf.get(b.id); });
}
/* @timeclock @fold — which shift a close belongs to: the in it names (the opener OR an extra tap), else the latest open shift that began before it (a close cannot precede the in it closes), else for a HUMAN punch the latest shift the system closed that it fits — by evidence, never by array position */
function target(X, p, rank, at) {
  if (p.shiftId) return X.byIn.get(p.shiftId) || null;
  if (!Number.isFinite(at)) return null;
  const cands = openOf(X).filter(function (s) { return s.status === 'open' && at >= s.in; });
  if (cands.length) { cands.sort(byStart); return cands[cands.length - 1]; }
  if (rank >= RANK.punch) { const fits = guessedFits(X, at, null); if (fits.length) { fits.sort(byStart); return fits[fits.length - 1]; } }
  return null;
}
/* @timeclock @fold — a close put on its shift (an edit on the shift it names, a punch or an autoclose on its target); false when it fits no shift yet */
function applyClose(X, e, cx) {
  const p = e.payload || {};
  if (e.type === 'clock.edit') {
    const sh = p.shiftId ? X.byIn.get(p.shiftId) : null;
    if (!sh) return false;
    sh.edits.push({ id: e.id, in: p.in, out: p.out, station: e.station, actor: e.actor });
    if (p.in != null) sh.in = p.in;
    if (p.out != null) sh.closes.push({ id: e.id, kind: 'edit', rank: RANK.edit, at: p.out, station: e.station, hlc: e.hlc });
    settle(X, sh, cx); if (cx.applied) cx.applied.add(e.id); return true;
  }
  const kind = (e.type === 'clock.out' ? 'punch' : 'autoclose');
  const sh = target(X, p, RANK[kind], p.at);
  if (!sh) return false;
  sh.closes.push({ id: e.id, kind: kind, rank: RANK[kind], at: p.at, station: e.station, hlc: e.hlc, reason: p.reason || null });
  settle(X, sh, cx); if (cx.applied) cx.applied.add(e.id); return true;
}
/* @timeclock @fold — does this close fit the employee's OPEN shift, and did it happen no later than `before`? */
function fitsOpen(X, e, before) {
  const p = e.payload || {}; if (!X.open) return false;
  const at = closeTime(e); if (!Number.isFinite(at) || at > before) return false;
  if (p.shiftId) return X.byIn.get(p.shiftId) === X.open;
  return e.type !== 'clock.edit' && at >= X.open.in;
}
/* @timeclock @fold — before a second in is demoted to an extra tap, the open shift gets every close already seen that fits it (an orphan)... */
function attachOrphansTo(X, before, cx) {
  if (!X.orphans.length || !X.open) return;
  const keep = [];
  X.orphans.forEach(function (k) { const e = factOf(X, k); if (X.open && fitsOpen(X, e, before) && applyClose(X, e, cx)) return; keep.push(k); });
  X.orphans = keep;
}
/* @timeclock @fold — ...and every close still AHEAD in the order that fits it (a tablet a day ahead, a counter whose clock reset): applied now, skipped later. Only a replay has closes ahead; a fact stepped at the end has none */
function closeAhead(X, before, from, cx) {
  const l = X.closeAt; let lo = 0, hi = l.length; while (lo < hi) { const m = (lo + hi) >> 1; if (l[m] < from) lo = m + 1; else hi = m; }
  for (let i = lo; i < l.length; i++) { if (!X.open) break; if (cx.applied && cx.applied.has(X.fx.id[l[i]])) continue; const e = factOf(X, l[i]); if (!isClose(e)) continue; if (fitsOpen(X, e, before)) applyClose(X, e, cx); }
}
/* @timeclock @fold — one of the employee's facts (e, kept at k) through the fold's rules (the old loop's body): an in opens a shift or, only by evidence, is an extra tap (a demotion and a rewound start written down, for a later close that may overturn them); a manual shift is added whole; a void waits for the answer; a close finds its shift or waits as an orphan */
function processAt(s, X, k, e, cx) {
  cx.seq = X.fx.q[k];
  if (cx.applied && cx.applied.has(e.id)) return;
  const p = e.payload || {}, emp = X.emp;
  if (e.type === 'clock.in') {
    /* a shift a manager has voided is nobody's open shift, so a clock-in after the void starts a NEW shift — never an extra tap on the
       voided one (that left a person off the clock while the hub alarmed "a second clock-in 12+ hours after the first"). The open shift hands over as the voids
       do in answer(): to the latest one still open and not voided, else nobody */
    if (X.open && voidedSoFar(X, X.open)) { const rest = openOf(X).filter(function (x) { return !voidedSoFar(X, x); }); rest.sort(byStart); X.open = rest.length ? rest[rest.length - 1] : null; }
    const behind = !!(X.open && Number.isFinite(p.at) && p.at < X.open.in - TAP_WINDOW_MS);    /* its wall says it happened well BEFORE the open shift began */
    /* round 6: a stamp that ran AHEAD of its own wall by at least that gap is why it sorted after — a fleet-mate's fast clock (a
       DST-stuck tablet) inflated the recorder's clock. Had the stamp been honest this tap would have opened the shift, so it is a
       second tap that REWINDS the start, never an earlier shift — unless some out NAMES this in (then it is a shift of its own, however
       its stamp sorted); an honest stamp that far behind is an earlier shift arriving late */
    const inflated = behind && !s.named.has(e.id) && e.hlc && Number.isFinite(e.hlc.t) && (e.hlc.t - p.at) >= (X.open.in - p.at);
    if (inflated) { X.inflated.push(e.id); s.inflOwner.set(e.id, emp); }
    const earlier = behind && !inflated;
    if (X.open && !earlier) { attachOrphansTo(X, p.at, cx); closeAhead(X, p.at, k + 1, cx); if (X.open) X.ahead.push({ before: p.at, open: X.open, openIn: X.open.in }); }
    if (X.open && !earlier) { const o = X.open; o.extraIns.push({ id: e.id, at: p.at, station: e.station, rewound: inflated || undefined }); X.byIn.set(e.id, o); if (inflated) { o.inWas = o.in; o.in = p.at; } cx.touched.add(o.id); return; }
    const sh = { id: e.id, empId: emp, in: p.at, out: null, closedBy: null, status: 'open', closes: [], extraIns: [], edits: [], disputed: false, invalid: null, suspect: null };
    fileShift(s, X, sh, cx); if (!earlier) { X.open = sh; X.openAt = cx.seq; } return;
  }
  if (e.type === 'clock.manual') {                               /* a shift the clock missed, added whole */
    const sh = { id: e.id, empId: emp, in: p.in, out: p.out, closedBy: 'edit', status: 'closed', closes: [{ id: e.id, kind: 'edit', rank: RANK.edit, at: p.out, station: e.station, hlc: e.hlc }], extraIns: [], edits: [], disputed: false, invalid: null, suspect: null, manual: true };
    fileShift(s, X, sh, cx); return;
  }
  if (e.type === 'clock.void') { X.voids.push(k); return; }
  if (isClose(e) && !applyClose(X, e, cx)) X.orphans.push(k);
}
/* @timeclock @fold — would this close, had it been known then, have been applied AHEAD at an earlier in of this employee (it fits
   the shift that in was demoted onto and happened no later than it)? Then that in decided wrong. Read from the demotions written
   down, never the facts */
function reopens(X, e) {
  const p = e.payload || {}, at = closeTime(e);
  if (!Number.isFinite(at)) return false;
  for (let i = 0; i < X.ahead.length; i++) { const r = X.ahead[i];
    if (at > r.before) continue;
    if (p.shiftId) { if (X.byIn.get(p.shiftId) === r.open) return true; continue; }
    if (e.type !== 'clock.edit' && at >= r.openIn) return true;
  }
  return false;
}
/* @timeclock @fold — one employee folded again from their own first fact, because a later close overturned what an earlier in
   decided: their shifts rebuilt, put back in the shop's list where each was made, their answer worked out again. Costs that
   employee's history, and only when a demotion or a rewound start is overturned (a skewed clock, a manager's edit before a tap) */
function replayEmp(s, X) {
  X.seqOf.forEach(function (q) { s.disputed.delete(q); s.invalid.delete(q); s.suspect.delete(q); });
  X.left.forEach(function (k) { s.orph.delete(X.fx.q[k]); }); s.openOut.delete(X.emp);
  X.inflated.forEach(function (id) { s.inflOwner.delete(id); });
  const fresh = empState(X.emp); fresh.fx = X.fx; fresh.closeAt = X.closeAt; Object.assign(X, fresh);
  const cx = { seq: 0, applied: new Set(), touched: new Set(), replay: true };
  for (let k = 0; k < X.fx.id.length; k++) processAt(s, X, k, factOf(X, k), cx);
  /* the shop's list: everyone else's shifts as they stand, this employee's merged back in by the fact that made each */
  const mine = X.shifts, all = [], seqs = []; let j = 0;
  s.all.forEach(function (d, i) { if (d.empId === X.emp) return; const q = s.seqs[i]; while (j < mine.length && X.seqOf.get(mine[j].id) < q) { all.push(mine[j]); seqs.push(X.seqOf.get(mine[j++].id)); } all.push(d); seqs.push(q); });
  while (j < mine.length) { all.push(mine[j]); seqs.push(X.seqOf.get(mine[j++].id)); }
  s.all = all; s.seqs = seqs;
  answer(s, X, null, true);
}
/* @timeclock @fold — a copy of a working shift for the orphan passes (its closes and edits its own), one per shift per answer */
function ovOwn(ov, raw) { let c = ov.get(raw.id); if (!c) { c = Object.assign({}, raw); c.closes = raw.closes.slice(); c.edits = raw.edits.slice(); ov.set(raw.id, c); } return c; }
/* @timeclock @fold — the shift a close belongs to in the orphan passes, read through their copies (target's rules exactly) */
function ovTarget(X, ov, p, rank, at) {
  if (p.shiftId) { const r = X.byIn.get(p.shiftId); return r ? (ov.get(r.id) || r) : null; }
  if (!Number.isFinite(at)) return null;
  const cands = X.openBy.map(function (r) { return ov.get(r.id) || r; }).filter(function (sh) { return sh.status === 'open' && at >= sh.in; });
  if (cands.length) { cands.sort(byStart); return cands[cands.length - 1]; }
  if (rank >= RANK.punch) { const fits = guessedFits(X, at, ov); if (fits.length) { fits.sort(byStart); return fits[fits.length - 1]; } }
  return null;
}
/* @timeclock @fold — a copy settled as settle() settles a working shift; the open shift (o.open) hands over, and o.t says when */
function ovSettle(X, ov, sh, o, when) {
  const eff = effective(sh);
  if (eff) { sh.out = eff.at; sh.closedBy = eff.kind; sh.status = 'closed'; if (o.open === sh.id) { o.open = null; o.t = null; const rest = X.openBy.map(function (r) { return ov.get(r.id) || r; }).filter(function (x) { return x.status === 'open' && !X.voidOf.has(x.id); });   /* §1089: never back to a voided shift */ if (rest.length) { rest.sort(byStart); o.open = rest[rest.length - 1].id; o.t = when; } } }
  const punches = sh.closes.filter(function (c) { return c.rank === RANK.punch; });
  const edited = sh.closes.some(function (c) { return c.rank === RANK.edit; });
  sh.disputed = !edited && new Set(punches.map(function (c) { return c.at; })).size > 1;
  sh.invalid = (sh.out != null && sh.out < sh.in) ? 'out before in' : null;
}
/* @timeclock @fold — a close tried again in the orphan passes (an out that sorted before its in attaches now), on copies: an edit on the shift it names, a punch or an autoclose on its target */
function ovApply(X, ov, e, o, when) {
  const p = e.payload || {};
  if (e.type === 'clock.edit') {
    const r = p.shiftId ? X.byIn.get(p.shiftId) : null; if (!r) return false;
    const sh = ovOwn(ov, r);
    sh.edits.push({ id: e.id, in: p.in, out: p.out, station: e.station, actor: e.actor });
    if (p.in != null) sh.in = p.in;
    if (p.out != null) sh.closes.push({ id: e.id, kind: 'edit', rank: RANK.edit, at: p.out, station: e.station, hlc: e.hlc });
    ovSettle(X, ov, sh, o, when); return true;
  }
  const kind = (e.type === 'clock.out' ? 'punch' : 'autoclose');
  const tg = ovTarget(X, ov, p, RANK[kind], p.at); if (!tg) return false;
  const sh = ovOwn(ov, X.byIn.get(tg.id));
  sh.closes.push({ id: e.id, kind: kind, rank: RANK[kind], at: p.at, station: e.station, hlc: e.hlc, reason: p.reason || null });
  ovSettle(X, ov, sh, o, when); return true;
}
/* @timeclock @fold — the employee's share of the answer after a fact (the old passes after the loop, for one person): the voids
   applied (a voided open shift hands over to the latest one still open and not voided), the closes fitting nothing tried again
   on copies (up to three passes), then every shift that changed — and its neighbours in the order by start — worked out again:
   overlaps, long shifts and late taps marked, on a copy whenever the answer differs from the working shift. Costs what changed
   (`full`, after a replay: the employee's every shift) */
function answer(s, X, touched, full) {
  const f = X.fx, voidOf = new Map();                           /* the voids: the last one naming a shift is the one it keeps */
  X.voids.forEach(function (k) { const t = X.byIn.get(f.sid[k]); if (t) voidOf.set(t.id, k); });
  const redo = new Set(full ? X.seqOf.keys() : touched);
  if (!full) { voidOf.forEach(function (k, id) { if (X.voidOf.get(id) !== k) redo.add(id); }); X.voidOf.forEach(function (k, id) { if (!voidOf.has(id)) redo.add(id); }); }
  X.voidOf = voidOf;
  /* who is on the clock once the voids are applied: a voided open shift is nobody's open shift (v1 openClock skips it) */
  const o = { open: X.open ? X.open.id : null, t: X.open ? [0, 0, X.openAt] : null };
  if (X.open && voidOf.has(X.open.id)) {
    let cur = X.open; const gone = new Set();
    for (let i = 0; i < X.voids.length; i++) { const k = X.voids[i], T = X.byIn.get(f.sid[k]); if (!T) continue; gone.add(T);
      if (cur !== T) continue;
      const rest = X.openBy.filter(function (x) { return x.status === 'open' && !gone.has(x); });
      if (!rest.length) { cur = null; o.t = null; break; }
      rest.sort(byStart); cur = rest[rest.length - 1]; o.t = [1, 0, f.q[k]]; }
    o.open = cur ? cur.id : null;
  }
  /* the closes that fit nothing, tried again (an out that sorted before its in attaches now), on copies of the shifts they reach */
  const ov = new Map(); let left = X.orphans;
  if (X.orphans.length) {
    let rem = X.orphans.slice();
    for (let pass = 0; pass < 3 && rem.length; pass++) {
      const still = []; rem.forEach(function (k) { if (!ovApply(X, ov, factOf(X, k), o, [2, pass, f.q[k]])) still.push(k); });
      if (still.length === rem.length) { rem = still; break; } rem = still;
    }
    left = rem;
  }
  if (!full) X.ovIds.forEach(function (id) { redo.add(id); });
  ov.forEach(function (c, id) { redo.add(id); }); X.ovIds = Array.from(ov.keys());
  /* the order by start (a voided shift overlaps nothing): each shift that changed moved to its place; it and its neighbours, old and new, marked again */
  const base = function (id) { return ov.get(id) || X.byIn.get(id); }, marks = new Set(redo);
  if (full) {
    X.order = []; X.okey = new Map();
    X.seqOf.forEach(function (q, id) { if (voidOf.has(id)) return; const en = [base(id).in, q, id]; X.order.push(en); X.okey.set(id, en); });
    X.order.sort(byKey);
  } else {
    redo.forEach(function (id) {
      const was = X.okey.get(id), now = voidOf.has(id) ? null : base(id).in;
      if (was && now !== null && was[0] === now) return;
      if (was) { const j = keyAt(X.order, was); if (X.order[j - 1]) marks.add(X.order[j - 1][2]); if (X.order[j + 1]) marks.add(X.order[j + 1][2]); X.order.splice(j, 1); X.okey.delete(id); }
      if (now !== null) { const en = [now, X.seqOf.get(id), id]; X.order.splice(keyAt(X.order, en), 0, en); X.okey.set(id, en); }
    });
    redo.forEach(function (id) { const en = X.okey.get(id); if (!en) return; const j = keyAt(X.order, en); if (X.order[j - 1]) marks.add(X.order[j - 1][2]); if (X.order[j + 1]) marks.add(X.order[j + 1][2]); });
  }
  marks.forEach(function (id) {
    const raw = X.byIn.get(id), b = ov.get(id) || raw, vk = voidOf.get(id), q = X.seqOf.get(id);
    let invalid = b.invalid;
    if (vk === undefined) { const en = X.okey.get(id), j = keyAt(X.order, en), pv = X.order[j - 1], nx = X.order[j + 1];
      if (!invalid && pv && runsPast(base(pv[2]), en[0])) invalid = 'overlaps shift ' + pv[2];
      if (!invalid && nx && runsPast(b, nx[0])) invalid = 'overlaps shift ' + nx[2]; }
    let suspect = null;   /* 12/9: a voided shift pays nothing, so it is never "a person should review" — an alarm there only cries wolf */
    if (vk !== undefined) suspect = null;
    else if (b.out != null && b.out - b.in > LONG_SHIFT_MS) suspect = 'longer than 16 hours';
    else if (b.extraIns.some(function (t) { return Number.isFinite(t.at) && t.at - b.in > LATE_TAP_MS; })) suspect = 'a second clock-in 12+ hours after the first';
    let d = raw;
    if (vk !== undefined || b !== raw || invalid !== raw.invalid || suspect !== null) {
      d = b !== raw ? b : Object.assign({}, raw); d.invalid = invalid; d.suspect = suspect;
      if (vk !== undefined) { d.voided = true; d.voidedBy = f.ac[vk] || null; d.voidReason = f.rs[vk] || null; }
    }
    s.all[placeOf(s, q)] = d;
    flag(s.disputed, q, d.disputed); flag(s.invalid, q, d.invalid); flag(s.suspect, q, d.suspect);
  });
  if (o.open !== null) s.openOut.set(X.emp, { q: X.seqOf.get(o.open), t: o.t }); else s.openOut.delete(X.emp);
  X.left.forEach(function (k) { s.orph.delete(f.q[k]); });
  left.forEach(function (k) { const edit = CLOCK_TYPES[f.ty[k]] === 'clock.edit'; s.orph.set(f.q[k], { id: f.id[k], type: CLOCK_TYPES[f.ty[k]], empId: X.emp, at: edit ? f.pout[k] : f.at[k], shiftId: f.sid[k] || null, station: f.st[k] }); });
  X.left = left.slice();
}
const INC = {
  /* @timeclock @fold — the clock facts: every punch, autoclose, edit, void and manual shift (the old fold read them from whatever it was given) */
  accepts: function (e) { return !!e && CLOCK_TYPE_SET.has(e.type); },
  /* @timeclock @fold — no punch yet: nobody's facts, no shift, nobody on the clock */
  init: function () { return { n: 0, named: new Set(), inflOwner: new Map(), emps: new Map(), all: [], seqs: [], openOut: new Map(), disputed: new Set(), invalid: new Set(), suspect: new Set(), orph: new Map() }; },
  /* @timeclock @fold — one fact: kept under its employee; a close that names a rewound in, or overturns a demotion, replays that
     employee (rare, and only them); anything else goes through the fold's rules once and the employee's answer is brought up to date */
  step: function (s, e) {
    const p = e.payload || {}, emp = p.empId || e.key, seq = s.n++;
    let X = s.emps.get(emp); if (!X) { X = empState(emp); s.emps.set(emp, X); }
    const k = keepFact(X, e, seq); if (isClose(e)) X.closeAt.push(k);
    const again = [];
    if (isClose(e) && typeof p.shiftId === 'string' && !s.named.has(p.shiftId)) { s.named.add(p.shiftId); if (s.inflOwner.has(p.shiftId)) again.push(s.inflOwner.get(p.shiftId)); }   /* an in some out NAMES is a shift of its own, whatever its stamp did */
    if (isClose(e) && again.indexOf(emp) < 0 && reopens(X, e)) again.push(emp);
    again.forEach(function (w) { replayEmp(s, s.emps.get(w)); });
    if (again.indexOf(emp) >= 0) return;
    const cx = { seq: seq, applied: null, touched: new Set(), replay: false };
    processAt(s, X, k, e, cx); answer(s, X, cx.touched, false);
  },
  /* @timeclock @fold — the answer as fold() has always given it: every shift in the order made, who is open (in the order the old
     fold's map gained them), the disputes, invalid and suspect shifts, the orphans — laid out from what the steps keep ready */
  view: function (s) {
    const open = Object.create(null);
    Array.from(s.openOut.entries()).sort(function (a, b) { return byWhen(a[1].t, b[1].t); }).forEach(function (en) { open[en[0]] = s.all[placeOf(s, en[1].q)]; });
    const inOrder = function (qs) { return Array.from(qs).sort(function (a, b) { return a - b; }).map(function (q) { return s.all[placeOf(s, q)]; }); };
    const disputes = inOrder(s.disputed).map(function (sh) { return { shiftId: sh.id, empId: sh.empId, closes: sh.closes.filter(function (c) { return c.rank === RANK.punch; }), effective: { id: effective(sh).id, at: sh.out } }; });
    const invalid = inOrder(s.invalid).map(function (sh) { return { kind: 'invalid', shiftId: sh.id, empId: sh.empId, why: sh.invalid, in: sh.in, out: sh.out, closes: [] }; });
    const suspect = inOrder(s.suspect).map(function (sh) { return { kind: 'suspect', shiftId: sh.id, empId: sh.empId, why: sh.suspect, in: sh.in, out: sh.out, closes: [] }; });
    const orphans = Array.from(s.orph.keys()).sort(function (a, b) { return a - b; }).map(function (q) { return Object.assign({}, s.orph.get(q)); });
    return { shifts: s.all, open: open, disputes: disputes, invalid: invalid, suspect: suspect, orphans: orphans };
  }
};
/* @timeclock @fold — the shifts from every punch in the one order: a close finds the shift it names or the open one it fits, a second in is an extra tap only by evidence, a close that fits nothing stays an orphan; voids kept and never paid; overlaps, 16-hour shifts and late taps marked */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @timeclock — the id of the shift an employee has open now, or null when they are off the clock */
function openShiftId(projection, emp) { const s = projection && projection.open && projection.open[emp]; return s ? s.id : null; }
/* ----------------------------------------------------------------------------
 * §1058 LABOR BY STORE (the owner: "labor needs to be recorded by each store, which station they clock in at"; a clock-in on a phone
 * goes to the store the person mainly works in). Beside the fold, never inside it: fold() above is unchanged, and a
 * shift's store is read from the facts it already has. THE RULES, in order:
 *   3. a shift a payroll edit MOVED to a store (punch.store, the punches aggregate) stays there; a punch edit (clock.edit) never moves it;
 *   1. else the store its clock-in station STANDS in (pricebook.station.set — where it is, never its scope: a plant tablet may be scoped
 *      to every store and stands in one), as set for the moment the shift was clocked in;
 *   1b. §1060 (owner 11/25: "workstations have a home, phones are assigned a home, clock ins follow the home they are logged in"; the two
 *      setup boxes are gone, "Name decides"): else, when no home is saved for that station at that moment, the store its NAME names
 *      (storeByName: CounterRiverside → Riverside; a phone's name names none) — never the plant (only a saved home marks the plant). A home
 *      saved as "no store" (store null) is a saved answer — none here — so the name never overrules it: its shifts go on to rule 2;
 *   2. else (a phone, a station with no store, a shift added by hand, a v1 entry) the person's MAIN STORE (employee.set mainStore) then —
 *      §1060 fix round 3 (owner 11/28, for new hires: "Pick on their staff form"): an owner picks it on the person's own form (Admin →
 *      Payroll & Staff → Staff), set once when they are added; their holiday, vacation and payout hours go there too (mainOf, the one copy);
 *   else no store yet — said, never guessed: Reports names the person and points at their form (and, for a shift, Time entries → Fix).
 *   Nothing is worked out from a person's other shifts (fix rounds 1 and 2 tried it, a tally and then the first filed shift, and each
 *   guessed wrong somewhere), so an edit of one shift never moves another.
 * A setting with a "since" day rules from that day on (the shifts before it keep the store they had); one without rules every shift.
 * Fix round 1 (N2, N3): a station's name is read against the stores AS THEY STOOD when the shift was clocked in (the price book's storeNames:
 * a store renamed or added later never re-files an earlier shift), the longest store name found winning; a name saying "assembl" or "plant"
 * is the plant (plantByName), under the store its name names, else the store of the one saved plant home then.
 * A caller that hands shiftStore no store book gets §1058's answers exactly (no rule 1b). */
/* @timeclock @store — the first moment of a "since" day (YYYY-MM-DD) on the shop's clock; no day: since always */
function sinceStart(day) { const m = typeof day === 'string' && /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(day); return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime() : -Infinity; }
/* @timeclock @store — the setting in force at moment t from a list of settings in the one order: each rules from its since day (none:
   always) and replaces every later-starting one before it; null when none rules then */
function storeInForce(log, t) {
  let line = [];
  (log || []).forEach(function (en) { if (!en) return; const from = sinceStart(en.since); line = line.filter(function (x) { return x.from < from; }); line.push({ from: from, en: en }); });
  let got = null; line.forEach(function (x) { if (x.from <= t) got = x.en; }); return got;
}
/* @timeclock @store @station — §1060: the store a station's NAME names, '' for none: a name that says "phone" (any case) names none; else the
   store whose name, letters and digits only, is 4 or more long and found in the station's name, any case (CounterRiverside → Riverside,
   MainStreetAssembly → Main Street; OfficePC, back-desk → none) — fix round 1 (N2, r3): the LONGEST such name, so "Riverside Delivery" is
   reachable beside "Riverside", the book's order breaking a tie. stores: the price book's stores ({id: {name}}). t, names (N2): the moment
   it was clocked in and the price book's storeNames ({id: [{name, at}]}) — the stores as they stood then: a store set after t is none yet, a
   renamed one answers to the name it had at t; a store with no names kept, or no names handed in: the book as it stands.
   The ONE copy: the rule (shiftStore) reads it, and the station's screens reach it only through that rule (the bundle carries this file). Pure */
function storeByName(name, stores, t, names) {
  const flat = function (s) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]/g, ''); }, n = flat(name);
  if (!n || /phone/i.test(String(name))) return '';
  let hit = '', len = 0;
  Object.keys(stores || {}).forEach(function (id) {
    const log = names && Object.prototype.hasOwnProperty.call(names, id) ? names[id] : null, then = log ? log.filter(function (x) { return x && (x.at == null || x.at <= t); }) : null;
    if (then && !then.length) return;   /* N2: not a store yet at t */
    const f = flat(then ? then[then.length - 1].name : stores[id] && stores[id].name);
    if (f.length >= 4 && f.length > len && n.indexOf(f) >= 0) { hit = String(id); len = f.length; }
  });
  return hit;
}
/* @timeclock @store @station — §1060 fix round 1 (N3; the old Devices card ticked "the plant" for these names, and the owner chose "name
   decides"): whether a station's NAME says it is the plant — "assembl" or "plant", any case (Assembly, AssemblyPlant, MainStreetAssembly2,
   PlantPC); a phone never is. Pure */
function plantByName(name) { const s = String(name == null ? '' : name); return !/phone/i.test(s) && /assembl|plant/i.test(s); }
/* @timeclock @store @station — §1060 fix round 1 (N3): the store the saved plant home in force at moment t stands in — exactly one store
   among them, else '' (none saved, or plant homes in two stores: no guess). stationCfg: the price book's stations. Pure */
function plantHomeAt(stationCfg, t) {
  let one = '', two = false;
  Object.keys(stationCfg || {}).forEach(function (k) { const c = stationCfg[k], at = c ? storeInForce(c.log || [c], t) : null; if (at && at.plant && at.store) { if (!one) one = String(at.store); else if (one !== String(at.store)) two = true; } });
  return two ? '' : one;
}
/* @timeclock @store @employee — §1058 rule 2: the store a person's own hours go to at moment t — their MAIN STORE saved and in force then
   (§1060 fix round 3: picked by an owner on their staff form), '' when none. The ONE copy for a shift (shiftStore) and for holiday, vacation
   and payout hours (storeRules' mainAt). Pure */
function mainOf(employee, t) {
  const main = employee ? storeInForce(employee.mainStoreLog || (employee.mainStore ? [{ store: employee.mainStore }] : []), t) : null;
  return main && main.store ? String(main.store) : '';
}
/* @timeclock @store @payroll — §1058: the store a shift's hours belong to — {store ('' when none yet), plant (clocked in at the plant's station),
   why: moved | station | name | main | none, station; plantHome: true when a plant name's store is where the saved plant stands}. shift: a
   shift ({id, empId, in}); clockInFact: the fact that made it (a clock.in carries its
   station; a clock.manual or a v1 entry has none); stationCfg: the price book's stations ({name: {log}}); employee: the staff record (mainStoreLog);
   moved: the latest punch.store naming this shift, if any; stores (§1060): the price book's stores, for rule 1b (a station with no home saved
   is filed by the store its name names) — none handed in: §1058's answers exactly; more (fix round 1): {names: the price book's storeNames
   (N2)}, optional. Pure: the same facts, the same answer */
function shiftStore(shift, clockInFact, stationCfg, employee, moved, stores, more) {
  if (moved && moved.store != null && moved.store !== '') return { store: String(moved.store), plant: false, why: 'moved', station: '' };
  const p = (clockInFact && clockInFact.payload) || {}, own = !!clockInFact && clockInFact.type === 'clock.in' && !!shift && p.empId === shift.empId;
  const t = own && Number.isFinite(p.at) ? p.at : Number((shift && shift.in) || 0);   /* the moment it was clocked in — an edit that moves the in never moves the store */
  const station = own && typeof clockInFact.station === 'string' ? clockInFact.station : '';
  const cfg = station && stationCfg && Object.prototype.hasOwnProperty.call(stationCfg, station) ? stationCfg[station] : null;
  const at = cfg ? storeInForce(cfg.log || [cfg], t) : null;
  if (at && at.store) return { store: String(at.store), plant: !!at.plant, why: 'station', station: station };
  const named = !at && stores ? storeByName(station, stores, t, more && more.names) : '';   /* §1060 rule 1b: no home saved then — its name; a home saved as no store keeps none */
  const plant = !at && stores && plantByName(station) ? named || plantHomeAt(stationCfg, t) : '';   /* N3: a name saying the plant — its store, else the plant home's */
  if (plant) return named ? { store: plant, plant: true, why: 'name', station: station } : { store: plant, plant: true, why: 'name', station: station, plantHome: true };
  if (named) return { store: named, plant: false, why: 'name', station: station };
  const home = mainOf(employee, t);   /* rule 2 */
  if (home) return { store: home, plant: false, why: 'main', station: station };
  return { store: '', plant: false, why: 'none', station: station };
}
/* @timeclock @store @payroll — §1060: the rules over what one side holds, ready to file the pay run's clock — {storeOf(entry) → shiftStore's
   answer, mainAt(employee, t) → the store their holiday, vacation and payout hours go to then ('' for none yet)}. w: {factOf(id) (the fact
   that clocked it in), stations, stores, names (the price book's), empOf(id) (the staff record), movedOf(id) (the latest punch.store)}.
   Fix round 3 (owner 11/28): each entry is filed by its own facts alone — nothing is read from the person's other shifts (round 2's first
   filed shift and round 1's tally are gone), so no edit of one shift files another anywhere. Pure */
function storeRules(w) {
  const storeOf = function (x) { return shiftStore(x, w.factOf(x.id) || null, w.stations, w.empOf(x.empId) || null, w.movedOf(x.id) || null, w.stores, { names: w.names }); };
  return { storeOf: storeOf, mainAt: function (e, t) { return mainOf(e, t); } };
}
/* what the hub alerts on: disputes, invalid shifts, suspect shifts, and HUMAN orphans the day has moved past (a punch that
   arrived before its in attaches within minutes; one still orphaned six shop-hours later is a person's lost time) */
/* @timeclock @fold — what the hub alerts on: two human punches that disagree, an invalid or suspect shift, a human punch still fitting no shift six hours on */
function detectConflicts(events) {
  const sorted = events.slice().sort(hlc.compareEvents);
  const f = fold(sorted);
  let newest = 0; sorted.forEach(function (e) { const at = e.payload && e.payload.at; if (Number.isFinite(at) && at > newest) newest = at; });
  const orphans = f.orphans.filter(function (o) { return o.type !== 'clock.autoclose' && Number.isFinite(o.at) && newest - o.at >= ORPHAN_GRACE_MS; })
    .map(function (o) { return { kind: 'orphan', eventId: o.id, shiftId: o.shiftId, empId: o.empId, type: o.type, at: o.at, station: o.station, why: 'a human punch that fits no shift', closes: [] }; });
  return f.disputes.concat(f.invalid, f.suspect, orphans);
}

registry.registerAggregate(AGG, { fold: fold, inc: INC, detectConflicts: detectConflicts,
  doc: 'Punches are facts; a shift is an IN and every close ever applied to it. A close names its in (opener or extra tap) and can never precede the in it closes; a second in is an extra tap only if nothing closes the open shift before it (closes ahead in the order are applied first); an unplaceable close is an orphan. A human punch outranks an autoclose regardless of order; equal ranks are broken by the one order. Two human punches with different times = disputed (both kept, later current, hub alerts); a manager edit resolves; out-before-in and overlapping shifts are invalid; 16h+ shifts and 12h-late taps are suspect; a human orphan the day moved past is alerted.' });

module.exports = { fold: fold, detectConflicts: detectConflicts, openShiftId: openShiftId, shiftStore: shiftStore, storeByName: storeByName, plantByName: plantByName, plantHomeAt: plantHomeAt, mainOf: mainOf, storeRules: storeRules, storeInForce: storeInForce, AGG: AGG, RANK: RANK, LONG_SHIFT_MS: LONG_SHIFT_MS, LATE_TAP_MS: LATE_TAP_MS, ORPHAN_GRACE_MS: ORPHAN_GRACE_MS, TAP_WINDOW_MS: TAP_WINDOW_MS };

});
def("cards/desk.js", {"../modules/cards":"modules/cards.js","../modules/checks":"modules/checks.js","../modules/online":"modules/online.js","../modules/settings":"modules/settings.js","crypto":"=crypto"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @hub @card @money — THE CARD DESK: the hub's own hands on the card readers (facts/cards/desk.js). It reads what was asked (facts/modules/cards.js), sends each to its reader once, and writes down
   what came of it, together with the payment on the check. Three things it never does: charge one ask twice, charge an old one, or say how one ended without knowing. What is sent is written down
   before it is sent, so a hub that was switched off in the middle asks the card company what became of it, and does not charge again. A `driver` talks to the readers (practice.js, cardpointe.js):

     charge({order, cents, reader})   → {state: 'paid', cents, brand, last4, ref} | {state: 'no', why} | {state: 'unknown', why}
     stop(reader)                     the reader stops waiting for a card
     look(order)                      → the same three, or {state: 'none'}: the card company never heard of it
     online({order, token, expiry, postal, cents, hold}) → as charge: a card a guest typed into the card company's own field. A no of the card company itself comes with declined: true
     back({order, ref, cents, whole}) → {state: 'paid', ref} | {state: 'no', why} | {state: 'unknown', why}. voidOnly: cancel it or say no, but never send a refund

   A charge with hold: true only holds the money. Then, at closing:
     take({order, ref, cents})        takes it, tip included → {state: 'paid', cents} | no | unknown. One approval is taken once, however often this is asked
     taken({order, ref})              → {state: 'paid', cents} | no, with gone: true when it was cancelled | unknown | {state: 'none'}: still only held
   and back({..., held: true}) lets go of it: nothing was charged, so nothing is given back */
const K = require('../modules/cards'), C = require('../modules/checks'), O = require('../modules/online'), S = require('../modules/settings');
const NEVER = 180000, REPEAT = 4000, DAY = 86400000, LEAVE = 10800000, SLOW = 8000, ONLINE = 300000, LATER = [60000, 300000, 900000, 1800000, 3600000, DAY];   /* LEAVE: an order that is paid and that nobody answers is let go of after three hours, or after the days a store says an order may wait. A card from a phone has no reader that waits: it is sent within SLOW of the press or not at all, and when the card company has not heard of it ONLINE after that, it was not charged. To be sure, the hub looks again so long after it said so (LATER). A reader waits for a card at most this long: only after it does "never heard of it" mean that nothing was charged */
/* @hub @card — the name the card company knows an ask by. It is made from the ask alone, so a hub that was put back from an older copy, and heard of this ask again from the register, looks up the
   same one */
function orderOf(ask) { return 'CP' + require('crypto').createHash('sha256').update(String(ask)).digest('hex').slice(0, 17).toUpperCase(); }
/* @hub @card @clock — the last moment before now that the shop's own clock showed this minute of the day. A time zone nobody knows counts as UTC */
function lastClose(now, at, tz) { let p; const f = function (z) { return new Intl.DateTimeFormat('en-US', { timeZone: z, hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date(now)); }; try { p = f(tz); } catch (e) { p = f('UTC'); } const n = function (k) { return +p.find(function (x) { return x.type === k; }).value; }; return Math.floor(now / 60000) * 60000 - ((n('hour') * 60 + n('minute') - at + 1440) % 1440) * 60000; }
/* @hub @card — opts: hub, write (the hub's own voice, facts/server.js), driver, readers: [{reader, name, practice?}], tell (the operator), never, hang (the longest a reader may keep the hub waiting, in ms), again (when to look again, in ms), repeat (how often a reader is told to stop, in ms), online: {field, practice} when cards are taken on guests' phones, leave (how long an order that is paid may wait for an answer, in ms), store (it is a store: such an order waits as many days as the others), slow and later (see SLOW and LATER) */
function cardDesk(opts) {
  const hub = opts.hub, write = opts.write, driver = opts.driver, never = opts.never == null ? NEVER : opts.never, again = opts.again || [3000, 10000, 30000, 60000, 120000], tell = opts.tell || function () {};
  const busy = new Map(), looks = new Map(), stopped = new Map(), stopping = new Map(), first = new Map(), skewAt = new Map(), soon = new Set(), hang = opts.hang || 240000, told = new Set(), owed = new Map(), checks = C.live(), repeat = opts.repeat || REPEAT, play = new Set(opts.readers.filter(function (r) { return r.practice; }).map(function (r) { return r.reader; }));
  const leave = opts.leave || LEAVE, slow = opts.slow || SLOW, later = opts.later || LATER, hears = [], wrote = new Map(), mode = opts.readers.length ? play.size > 0 : opts.online ? !!opts.online.practice : null;   /* whether this hub charges nobody; null when it takes no cards */
  let lates = 0, slips = null, began = Date.now(), last = began, at = 0, list = null, closed = false, s = K.INC.init(), web = O.INC.init(), shop = S.INC.init();   /* owed: an ending that is known and could not be saved yet */
  /* @hub @card — everything new since the last time, for the checks and for what was asked. The hub's own order is right for both: its word on an ask always comes after the ask */
  function read() { const all = hub.facts(); if (all !== list && all.length < at) { at = 0; s = K.INC.init(); web = O.INC.init(); shop = S.INC.init(); } list = all; if (all.length > at) { const l = all.slice(at); at = all.length; checks.feed(l); l.forEach(function (e) { if (e.aggregate === K.AGG) K.INC.step(s, e); else if (e.aggregate === O.AGG) O.INC.step(web, e); else if (e.aggregate === S.AGG) { S.INC.step(shop, e); if (e.type === 'settings.set' && e.payload.set.slipTips) slips = e.payload.set.slipTips; } }); } }
  /* @hub @card @demo — whether an ask charges nobody: as it was when it was asked, whatever readers the hub has by now */
  function toy(a) { return a.practice; }
  /* @hub @card @clock — when an ask was sent. A time that is still to come was written by a clock that ran ahead: then it counts from now */
  function since(a) { const t = a.sentAt || a.at; if (t <= Date.now() + 1000) return t; if (!first.has(a.ask)) first.set(a.ask, Date.now()); return first.get(a.ask); }
  /* @hub @card @fact — the hub's word on one ask, and with it what it does to the check: all of it, or none */
  function say(a, state, x, more) { const p = { ask: a.ask, state: state }; ['why', 'cents', 'brand', 'last4', 'ref', 'order'].forEach(function (k) { if (x && x[k] != null && x[k] !== '') p[k] = k === 'cents' ? x[k] : k === 'last4' ? String(x[k]).replace(/\D/g, '').slice(-4) : String(x[k]).slice(0, k === 'why' ? 200 : 40); }); if (p.last4 && p.last4.length !== 4) delete p.last4; if (toy(a)) p.practice = true; if (state === 'no' && x && x.declined) p.declined = true; if (state === 'no' && x && x.lost) p.lost = true; const ok = write((more || []).concat([{ type: 'card.now', key: a.ask, payload: p }])); read(); if (ok && p.lost) wrote.set(a.ask, performance.now()); if (ok && p.declined) hears.forEach(function (f) { f(a); }); return ok; }
  /* @hub @card @money — a card gave this much: the payment goes on the check, once. The check first and then the tip, when it gave less than it was asked */
  function paid(a, x) {
    read(); const c = checks.view().byId.get(a.check), got = x.cents == null ? a.cents + a.tip : x.cents; if (a.web) return say(a, 'paid', Object.assign({}, x, { cents: got }), short(a, got) ? [] : [{ type: 'web.paid', key: 'online', payload: { order: a.web } }]);   /* it goes on a check when somebody said yes */ const cents = got > a.cents + a.tip ? got - a.tip : Math.min(a.cents, got), more = [];   /* more than was asked (a hub put back from a copy finds the charge of before, and part of it was paid since): that is too much on the check, never a tip */
    if (got > a.cents + a.tip) tell({ kind: 'card-gave-more', key: 'more:' + a.ask, note: 'A card was charged ' + (got / 100).toFixed(2) + ' where ' + ((a.cents + a.tip) / 100).toFixed(2) + ' was asked. It is on the check, which shows what is too much. Give that back.' });
    const had = c && c.pays.find(function (y) { return y.pay === a.pay; }); if (had && had.how !== 'reader') tell({ kind: 'card-number-twice', key: 'card2:' + a.ask, note: 'A register used the number of a card payment for another payment too. Both are on the check. Look at that register.' });
    if (!had || had.how !== 'reader') more.push({ type: 'check.pay', key: a.check, actor: a.by, payload: Object.assign({ id: a.check, by: a.by, pay: had ? 'k' + a.order : a.pay, how: 'reader', cents: cents, tip: got - cents }, a.seat ? { seat: a.seat } : {}, a.party === undefined ? {} : { party: a.party }, toy(a) ? { practice: true } : {}, a.hold ? { hold: true } : {}) });
    const wait = c ? c.lines.filter(function (l) { return !l.sentAt && !l.off && !l.held; }).map(function (l) { return l.line; }) : []; if (wait.length) more.push({ type: 'check.send', key: a.check, actor: a.by, payload: { id: a.check, by: a.by, lines: wait.slice(0, 200) } });
    return say(a, 'paid', Object.assign({}, x, { cents: got }), more);
  }
  /* @hub @card @refund — the money is on its way back to the card: written on the check, once */
  function back(a, x) { read(); const c = checks.view().byId.get(a.check), had = c && c.refunds.find(function (r) { return r.refund === a.ask; }), more = c && had && had.pay === a.pay ? [] : [{ type: 'check.refund', key: a.check, actor: a.by, payload: Object.assign({ id: a.check, pay: a.pay, refund: had ? 'k' + a.order : a.ask, cents: a.cents, tip: a.tip, reason: a.reason }, a.forgive ? { forgive: a.forgive } : {}) }], p = held(a); if (p && !left(a, p)) more.push({ type: 'card.took', key: p.ask, payload: { ask: p.ask, state: 'paid', cents: 0 } }); else if (p) more.push.apply(more, thaw(a)); return say(a, 'paid', x, more); }
  /* @hub @card — the card that is only held, which an ask gives something back of; null when it was taken, or is none */
  function held(a) { return Array.from(s.asks.values()).find(function (y) { return K.onHold(y) && y.check === a.check && y.pay === a.pay; }) || null; }
  /* @hub @card @money — what a card that is held still has to give, tip included; less, when it is said, what an ask gives back */
  function owes(a) { const c = checks.view().byId.get(a.check), p = c && c.pays.find(function (y) { return y.how === 'reader' && (y.pay === a.pay || y.pay === 'k' + a.order); }); return p ? { check: c, pay: p, cents: c.refunds.reduce(function (n, r) { return r.pay === p.pay ? n - r.cents - r.tip : n; }, p.cents + p.tip) } : null; }
  /* @hub @card @refund — what is left to take of a held card once this ask is through */
  function left(a, p) { const o = owes(p); return o ? o.cents - (o.check.refunds.some(function (r) { return r.refund === a.ask; }) ? 0 : a.cents + a.tip) : 0; }
  /* @hub @card — the hub's word on taking a held card: whether its tip is final goes with it */
  function took(a, state, x, more) { const p = { ask: a.ask, state: state }; if (x && x.cents != null) p.cents = x.cents; if (x && x.over) p.over = x.over; if (x && x.why) p.why = String(x.why).slice(0, 200); const ok = write((more || []).concat([{ type: 'card.took', key: a.ask, payload: p }])); read(); return ok; }
  /* @hub @card @money — takes a card that was held, once it is time: a manager closed the slips, or the shop's own hour of closing went by. What the card company has is looked at before anything is sent, also the first time */
  function take(a, all) {
    if (busy.has(a.ask) || all.some(function (y) { return y.kind === 'back' && y.check === a.check && y.pay === a.pay && K.open(y); })) return; const o = owes(a), now = Date.now(); if (!o) return;
    if (a.took === 'no' && a.word && a.word.charged) { ended(a, o, word(a, o)); return; }   /* a manager took it in the card account: it is not asked again, that might charge it twice */
    if (a.took === '' || a.took === 'no') {
      if (!a.close && !(a.web && a.took === '' && mode !== null) && !((a.tookAt || a.endAt) < (slips ? lastClose(now, slips.at, slips.tz) : now - DAY))) return; if (o.cents <= 0) { took(a, 'paid', { cents: 0 }, [final(a, o)]); return; }
      if (mode === null && !a.practice) { took(a, 'no', { why: 'no card reader is connected to the hub. Take it in your card account, or connect one' }); return; } if (a.practice !== !!mode) { if (a.practice) took(a, 'paid', { cents: o.cents }, [final(a, o)]); else took(a, 'no', { why: 'this card was held on another set-up of the hub. Take it in your card account' }); return; }
      if (!took(a, 'sent', { cents: o.cents }, [final(a, o)])) return; looks.delete('take ' + a.ask);
    }
    const l = looks.get('take ' + a.ask); if (l && l.next > now) return; looks.set('take ' + a.ask, { n: (l ? l.n : 0) + 1, next: now + again[Math.min(l ? l.n : 0, again.length - 1)] }); if (a.practice !== !!mode) { if (a.practice) ended(a, o, { state: 'paid', cents: o.cents }); else ended(a, o, a.word ? word(a, o) : { state: 'unknown', why: 'this card was held on another set-up of the hub. Look in your card account' }); return; }
    const x = { order: a.order, ref: a.ref, cents: o.cents }; busy.set(a.ask, ''); let t = null; const limit = new Promise(function (ok) { t = setTimeout(function () { ok({ state: 'unknown', why: 'the card company did not answer' }); }, hang); if (t.unref) t.unref(); });
    Promise.race([Promise.resolve().then(function () { return driver.taken(x); }).then(function (y) { return y && y.state === 'none' ? (closed ? null : a.word && !a.word.charged ? word(a, o) : driver.take(x)) : y; }), limit]).catch(function (e) { return { state: 'unknown', why: 'no answer: ' + String((e && e.message) || e).slice(0, 80) }; }).then(function (y) { clearTimeout(t); busy.delete(a.ask); if (closed) return; ended(a, o, a.word && !(y && (y.state === 'paid' || y.state === 'no')) ? word(a, o) : y || { state: 'unknown' }); });
  }
  /* @hub @card @money — whether a card gave less than an order costs: then the order is not taken, and the card let go of */
  function short(a, got) { return (got == null ? a.cents + a.tip : got) < a.cents + a.tip; }
  /* @hub @card @order — the card of an order. It is held while somebody looks at the order; a yes puts it on the check and takes it, a no lets go of it. Nobody answers: after a while the hub says no itself */
  function ordered(a, all) {
    if (busy.has(a.ask)) return; if (owes(a)) { take(a, all); return; } const o = web.orders.get(a.web), now = Date.now(), days = web.set.days || 1, wait = days > 1 || opts.store ? days * DAY : leave, no = short(a, a.got);
    if (!no && o && !o.answer) { if (now - o.at > wait) { write([{ type: 'web.answer', key: 'online', payload: { order: o.order, by: 'hub', ok: false, why: 'Nobody could answer in time. Your card was not charged.' } }]); read(); } return; }
    if (!no && o && o.answer.ok && now - o.answer.at < DAY) { const c = checks.view().byId.get(a.check); if (c && c.known && write([{ type: 'check.pay', key: a.check, actor: o.answer.by, payload: Object.assign({ id: a.check, by: o.answer.by, pay: a.pay, how: 'reader', cents: a.cents, tip: a.tip, hold: true }, toy(a) ? { practice: true } : {}) }])) { read(); take(a, all); } return; }
    drop(a);
  }
  /* @hub @card @refund — lets go of a card that was held for an order nobody makes. What the card company has is asked first, so asking again and again does it once */
  function drop(a) {
    if (a.word || (a.practice && mode !== true)) { const n = a.word && a.word.charged ? (a.word.cents == null ? a.cents + a.tip : a.word.cents) : 0; took(a, 'paid', n ? { cents: n, over: n, why: 'a manager looked it up: it was taken' } : { cents: 0 }); return; } if (a.practice !== !!mode) return;
    const k = 'drop ' + a.ask, l = looks.get(k), n = (l ? l.n : 0) + 1, sum = a.got == null ? a.cents + a.tip : a.got, x = { order: a.order, ref: a.ref, cents: sum }; if (l && l.next > Date.now()) return; looks.set(k, { n: n, next: Date.now() + again[Math.min(n - 1, again.length - 1)] }); busy.set(a.ask, ''); let t = null; const limit = new Promise(function (ok) { t = setTimeout(function () { ok(null); }, hang); if (t.unref) t.unref(); });
    Promise.race([Promise.resolve().then(function () { return driver.taken(x); }).then(function (y) { return y && y.state === 'none' && !closed ? Promise.resolve(driver.back(Object.assign({ whole: true, held: true }, x))).then(function (z) { return z && z.state === 'paid' ? { state: 'no', gone: true } : { state: 'unknown', why: z && z.why }; }) : y; }), limit]).catch(function () { return null; }).then(function (y) {
      clearTimeout(t); busy.delete(a.ask); if (closed) return; const st = y && y.state; if (st === 'no' && y.gone) { if (took(a, 'paid', { cents: 0 })) looks.delete(k); return; } if (st === 'paid') { const c = y.cents == null ? sum : y.cents; if (took(a, 'paid', { cents: c, over: c, why: 'the card company took it all the same' })) tell({ kind: 'card-took-other', key: 'take:' + a.ask, note: 'The card of an order that was not made was charged all the same. Give it back in your card account.' }); return; }
      if (n >= 3 && a.took !== 'unknown') { took(a, 'unknown', { cents: sum, why: (y && y.why) || 'the card company does not say whether it was let go of' }); tell({ kind: 'card-not-known', key: 'take:' + a.ask, note: 'The card of an order that was not made is perhaps still held. It is under Online orders. The hub keeps trying to let go of it.' }); }
    });
  }
  /* @hub @card @money — a card from a guest's phone. ask: {ask, by, check, pay, cents, tip, link or web, hold?}; card: {token, expiry, postal}, which is kept nowhere; more: facts that belong to it, all or none. Null
     when it is on its way, or why not. The card company is asked first whether it knows this number: a hub that was put back from an older copy forgot */
  function begin(ask, card, more) {
    const no = function (why, again) { return Object.assign({ refused: why }, again ? { again: true } : {}); }; if (!opts.online || closed) return no('Cards cannot be taken here right now. Please pay at the restaurant.'); read(); if (s.asks.has(ask.ask)) return null; if (Array.from(s.asks.values()).some(function (y) { return K.open(y) && y.check === ask.check; })) return no('It is being paid at this moment. Look again in a minute.', true);
    const id = orderOf(ask.ask), p = opts.online.practice ? { practice: true } : {}; if (!write((more || []).concat([{ type: 'card.web', key: ask.ask, actor: ask.by, payload: Object.assign({}, ask, p) }, { type: 'card.now', key: ask.ask, payload: Object.assign({ ask: ask.ask, state: 'sent', order: id }, p) }]))) return no('That could not be saved, so your card was not charged. Please pay at the restaurant.'); read();
    const from = Date.now(); run(s.asks.get(ask.ask), async function () {
      const x = await driver.look(id), st = x && x.state; if (st === 'paid' || st === 'no') return x; if (st !== 'none') return { state: 'no', why: 'The card company does not answer. Your card was not charged. Try again in a minute', lost: true }; if (closed) return null; if (Date.now() - from > slow || Date.now() < from) return { state: 'no', why: 'The card company is slow right now. Your card was not charged. Try again in a minute', lost: true };   /* lost: this number may be one from before an older copy of the hub was put back */
      const bad = changed(ask); return bad ? { state: 'no', why: bad } : driver.online(Object.assign({ order: id, token: card.token, expiry: card.expiry, postal: card.postal, cents: ask.cents + ask.tip }, ask.hold ? { hold: true } : {}, typed(ask, card)));
    }); return null;
  }
  /* @hub @card — where a card was that somebody working typed in: here, or at the other end of a phone. Nothing when the guest typed it. After changed(), which reads the newest */
  function typed(ask, card) { const l = ask.link && s.links.get(ask.link), c = l && l.here && checks.view().byId.get(ask.check); return c ? { typed: c.kind === 'phone' || c.kind === 'delivery' || card.phone ? 'phone' : 'here' } : {}; }
  /* @hub @card @money — why a card that is about to be charged for a bill is not, after all: somebody paid, or took something off, or took the link back, since the guest pressed. Null when it may go */
  function changed(ask) { if (!ask.link) return null; read(); const c = checks.view().byId.get(ask.check), l = s.links.get(ask.link); return !l || l.off ? 'This link was taken back. Your card was not charged' : !c || c.gone || c.sums.due < ask.cents ? 'The bill changed. Your card was not charged. Look at it again' : null; }
  /* @hub @card @refund — a card from a phone the card company had never heard of, so the guest read that it was not charged. If it was charged after that, it is found here and given back: sent once, and when nobody
     knows whether it went, a person looks. Written down (card.took), so a hub that is started again does not begin anew: it looks once more and goes on from there. What another run of the hub said no to is
     only cancelled, which cannot happen twice, and never refunded: this one may be an older copy that forgot that the money went back */
  function lateOne(a) {
    const k = 'late ' + a.ask, now = performance.now(); if (!wrote.has(a.ask) && first.has(k) && Math.abs(Date.now() - now - skewAt.get(k)) > 60000) { first.delete(k); looks.delete(k); }   /* the machine's clock was put right: count again */ if (!first.has(k)) { first.set(k, wrote.has(a.ask) ? wrote.get(a.ask) : now - Math.max(0, Date.now() - a.endAt)); skewAt.set(k, Date.now() - now); }   /* on a clock that only goes forward: the machine's own may be days wrong and be put right meanwhile */
    const from = first.get(k); if (lates >= 3 || now > from + later[later.length - 1] + DAY || busy.has(a.ask) || a.practice !== !!mode) return; if (!looks.has(k)) looks.set(k, { n: Math.max(0, later.filter(function (t) { return now >= from + t; }).length - 1), next: 0 });
    const l = looks.get(k); if (l.n >= later.length || l.next > now || now < from + later[l.n]) return; lates++; const done = function (cents, over, why) { if (took(a, 'paid', Object.assign({ cents: cents, why: why }, over ? { over: over } : {}))) looks.delete(k); }; busy.set(a.ask, ''); let t = null; const limit = new Promise(function (ok) { t = setTimeout(function () { ok(null); }, hang); if (t.unref) t.unref(); });
    Promise.race([Promise.resolve().then(function () { return driver.look(a.order); }), limit]).catch(function () { return null; }).then(function (x) {
      const st = x && x.state, sum = x && x.cents != null ? x.cents : a.cents + a.tip; if (closed || st !== 'paid') { if (!closed && st === 'no' && a.took) done(0, 0, 'charged late, and given back'); looks.set(k, st === 'none' || st === 'no' ? { n: l.n + 1, next: 0 } : { n: l.n, next: now + 60000 }); return; }
      if (a.took) { done(sum, sum, 'charged after the guest read that it was not. Nobody knows whether it went back'); tell({ kind: 'card-charged-late', key: 'late2:' + a.ask, note: 'A card online was charged after the guest read that it was not, and nobody knows whether it went back. Look in your card account' + (a.order ? ' for ' + a.order : '') + '.' }); return; }
      if (!took(a, 'sent', { cents: sum })) return; tell({ kind: 'card-charged-late', key: 'late:' + a.ask, note: 'A card online was charged after the guest read that it was not. The hub gives it back.' }); looks.set(k, { n: l.n, next: 0 });
      return Promise.resolve(driver.back(Object.assign({ order: a.order, ref: x.ref, cents: sum, whole: true }, a.hold ? { held: true } : {}, wrote.has(a.ask) ? {} : { voidOnly: true }))).then(function (y) { if (!closed && y && y.state === 'paid') done(0, 0, 'charged late, and given back'); });
    }).catch(function () {}).then(function () { clearTimeout(t); lates--; busy.delete(a.ask); });
  }
  /* @hub @card @permission — a manager looked up what became of a card that was being taken. What the card company knows wins over it */
  function word(a, o) { return a.word.charged ? { state: 'paid', cents: a.word.cents == null ? o.cents : a.word.cents } : { state: 'no', why: 'a manager looked it up: it was not taken' }; }
  /* @hub @card @refund — before anything is given back on a card that is held, the card company is asked whether it still is. Then: less is taken and nothing is sent (a part), or it is let go of (all of it);
     or it was taken after all, and that is written down first and the money really sent back */
  function giveLess(a, h, whole) {
    const x = { order: h.order, ref: h.ref, cents: owes(h).cents }, other = h.practice !== !!mode; if (!owes(h).pay.taken && !write([final(h, owes(h))])) return; read();   /* nobody types a tip while the card company is asked */ busy.set(a.ask, ''); const limit = new Promise(function (ok) { const t = setTimeout(function () { ok(null); }, hang); if (t.unref) t.unref(); });
    Promise.race([Promise.resolve().then(function () { return other ? (h.practice ? { state: 'none' } : null) : driver.taken(x); }), limit]).catch(function () { return null; }).then(function (y) {
      busy.delete(a.ask); if (closed) return; const o = owes(h), s1 = y && y.state; if (s1 === 'paid') { ended(h, o, y); return; }   /* the next look finds it taken, and sends the money back */ if (s1 === 'no' && y.gone) { end(a, whole ? { state: 'paid' } : { state: 'no', why: 'that card was let go of at the card company: nothing was charged' }); return; }
      if (s1 !== 'none') { end(a, { state: 'no', why: 'the card company does not say whether that card was charged already, so nothing was given back. Try again' }); return; } if (!whole || h.practice !== !!mode) { end(a, { state: 'paid' }); return; }
      if (!say(a, 'sent', { order: orderOf(a.ask) }, o.pay.taken ? [] : [final(h, o)])) return; run(a, function () { return driver.back({ order: h.order, ref: h.ref, cents: a.cents + a.tip, whole: true, held: true }); });
    });
  }
  /* @hub @card @refund — all of a held card was to be let go, and the answer was lost: what the card company has now says whether it was */
  function letGo(a, h) {
    const l = looks.get(a.ask); if (l && l.next > Date.now()) return; looks.set(a.ask, { n: (l ? l.n : 0) + 1, next: Date.now() + again[Math.min(l ? l.n : 0, again.length - 1)] }); const x = { order: h.order, ref: h.ref, cents: owes(h).cents };
    run(a, function () { return Promise.resolve(driver.taken(x)).then(function (y) { const s1 = y && y.state; return s1 === 'no' && y.gone ? { state: 'paid' } : s1 === 'none' ? { state: 'no', why: 'the card was not let go of. It is still held' } : { state: 'unknown', why: (y && y.why) || 'no answer' }; }); });
  }
  /* @hub @card @fact — a held card's tip is final from here on, or, with off, not any more */
  function final(a, o, off) { return { type: 'check.take', key: a.check, payload: Object.assign({ id: a.check, pay: o.pay.pay }, off ? { off: true } : {}) }; }
  /* @hub @card @money — what came of taking one. When the card company took another sum than was asked, the check says what it took: the tip first, then the payment */
  function ended(a, o, x) {
    if (x.state === 'no') { if (took(a, 'no', x, [final(a, o, true)])) { looks.delete('take ' + a.ask); tell({ kind: 'card-not-taken', key: 'take:' + a.ask, note: 'A card that was held could not be taken. It is under Card slips.' }); } return; } if (x.state !== 'paid') { const why = String(x.why || 'the card company gave no answer').slice(0, 200), l = looks.get('take ' + a.ask); if (a.took !== 'unknown' || a.tookWhy !== why) took(a, 'unknown', { cents: o.cents, why: why }); if (l && l.n === 3) tell({ kind: 'card-not-known', key: 'take:' + a.ask, note: 'Nobody knows yet whether a card that was held was taken. It is under Card slips. The hub keeps asking.' }); return; }
    const got = x.cents == null ? o.cents : x.cents, more = [], c = o.check, given = o.pay.cents + o.pay.tip - o.cents, over = Math.max(0, Math.min(given, got - o.cents)), off = got - o.cents - over, back = c.refunds.reduce(function (n, r) { return r.pay === o.pay.pay ? n + r.tip : n; }, 0), tip = Math.max(back, o.pay.tip + off), rest = -off - (o.pay.tip - tip);
    if (tip !== o.pay.tip) more.push({ type: 'check.tip', key: a.check, actor: a.by, payload: { id: a.check, by: a.by, pay: o.pay.pay, tip: tip } }); if (rest > 0) more.push({ type: 'check.refund', key: a.check, actor: a.by, payload: { id: a.check, pay: o.pay.pay, refund: 't' + a.order, cents: rest, tip: 0, reason: 'The card gave less' } });
    if (took(a, 'paid', { cents: got, over: over, why: off || over ? 'the card gave $' + (got / 100).toFixed(2) + ', not $' + (o.cents / 100).toFixed(2) : '' }, more.concat(o.pay.taken ? [] : [final(a, o)]))) { looks.delete('take ' + a.ask); if (off || over) tell({ kind: 'card-took-other', key: 'take:' + a.ask, note: 'The card company took another sum than was asked. The check says what it took.' }); }
  }
  /* @hub @card — what an answer means for an ask. An answer nobody can read is not a no */
  function end(a, x) {
    if (x && x.state === 'paid' && a.kind === 'pay' && x.cents === 0) x = { state: 'unknown', why: 'approved for nothing' }; const s = x && x.state; let ok; if (s === 'paid') ok = a.kind === 'pay' ? paid(a, x) : back(a, x); else if (s === 'no') ok = say(a, 'no', x, a.kind === 'back' ? thaw(a) : []); else ok = a.state === 'unknown' || say(a, 'unknown', { why: (x && x.why) || 'the card company gave no answer' });
    if ((s === 'paid' || s === 'no') && !ok) { const o = owed.get(a.ask) || { n: 0 }; owed.set(a.ask, { x: x, n: o.n + 1, next: Date.now() + Math.min(10000, again[Math.min(o.n, again.length - 1)]) }); tell({ kind: 'card-not-written', key: 'card:' + a.ask, note: 'The hub could not write down how a card payment ended. It keeps the answer and tries again by itself.' }); return; }   /* known, only not saved: nobody is asked again */
    if (s === 'paid' || s === 'no') { looks.delete(a.ask); owed.delete(a.ask); stopped.delete(a.ask); } else { const l = looks.get(a.ask) || { n: 0 }, over = since(a) + patience(a) + 100, next = Date.now() + again[Math.min(l.n, again.length - 1)]; looks.set(a.ask, Object.assign({}, l, { next: over > Date.now() ? Math.min(next, over) : next })); if (!told.has(a.ask)) { told.add(a.ask); tell({ kind: 'card-unknown', key: 'card:' + a.ask, note: 'Nobody knows yet whether a card was charged. The hub keeps asking the card company.' }); } }
  }
  /* @hub @card @clock — how long a card may still be charged after it was asked for: a reader waits for the guest, a phone does not */
  function patience(a) { return a.link || a.web ? Math.min(never, slow + ONLINE) : never; }
  /* @hub @card @refund — a held card that was not let go after all: its tip may be written again */
  function thaw(a) { const p = held(a), o = p && owes(p); return o && o.pay.taken ? [final(p, o, true)] : []; }
  /* @hub @card — one thing done for an ask at a time; what fails is an answer nobody has */
  function run(a, fn, reader) { busy.set(a.ask, reader || ''); let t = null; const limit = new Promise(function (ok) { t = setTimeout(function () { ok({ state: 'unknown', why: 'the reader did not answer' }); }, hang); if (t.unref) t.unref(); }); return Promise.race([Promise.resolve().then(fn), limit]).catch(function (e) { return { state: 'unknown', why: 'no answer: ' + String((e && e.message) || e).slice(0, 80) }; }).then(async function (x) { clearTimeout(t); if (reader && !(x && (x.state === 'paid' || x.state === 'no'))) await hush(reader); busy.delete(a.ask); if (closed) return; end(a, x); tick(); }); }
  /* @hub @card — tells a reader to stop asking for a card, one word at a time, and waits for that only a moment. While it is on its way (stopping) the reader is given nothing new */
  function hush(reader) { if (!stopping.has(reader)) stopping.set(reader, Promise.resolve().then(function () { return driver.stop(reader); }).catch(function () {}).then(function () { stopping.delete(reader); })); return Promise.race([stopping.get(reader), new Promise(function (ok) { setTimeout(ok, 5000).unref(); })]); }
  /* @hub @card @money — why an ask is not sent after all, judged on what the check owes now, less what other readers are taking for it at this moment; null when it may go */
  function why(a, all) {
    if (a.stop) return 'stopped before ' + (a.kind === 'back' ? 'anything went back' : 'a card was charged');
    const c = checks.view().byId.get(a.check); if (!c || c.gone) return 'that check is not there'; if (a.kind === 'back') { const p = c.pays.find(function (y) { return y.pay === a.pay; }), gone = c.refunds.filter(function (r) { return r.pay === a.pay && !(s.asks.get(r.refund) && s.asks.get(r.refund).kind === 'back'); }).concat(all.filter(function (y) { return y !== a && y.kind === 'back' && y.pay === a.pay && y.state !== 'no' && y.state !== 'asked'; })), b = gone.reduce(function (t, r) { return { cents: t.cents + r.cents, tip: t.tip + r.tip }; }, { cents: 0, tip: 0 }); if (c.refunds.some(function (r) { return r.refund === a.ask; })) return 'that number was used for another refund already'; return !p || a.cents > p.cents - b.cents || a.tip > p.tip - b.tip ? 'that is more than is left of that payment' : null; }
    const other = all.filter(function (y) { return y !== a && y.kind === 'pay' && y.check === a.check && (y.state === 'sent' || y.state === 'unknown'); }).reduce(function (t, y) { return t + y.cents; }, 0), due = c.sums.due - other;
    if (c.pays.some(function (y) { return y.pay === a.pay; })) return 'that payment is written down already'; return a.cents > due ? (due > 0 ? 'only $' + (due / 100).toFixed(2) + ' is left to pay' : other ? 'another reader is taking that now' : 'nothing is left to pay') : null;
  }
  /* @hub @card — asked too long before the hub heard of it, or while it was away, or before it was started: from a phone with no connection, or already sent by this same hub before an older copy of it was put back. Never
     sent; what became of it is looked up */
  function late(a) { const heard = a.hubAt || a.at; return heard - a.at > K.FRESH || Date.now() - heard > K.FRESH || a.at < began; }
  /* @hub @card — goes over everything whose end is not known: sends what is new, stops what is not wanted, looks up what was lost */
  function tick() {
    if (closed) return; if (Date.now() < last - 1000) { began = Math.min(began, Date.now()); looks.clear(); stopped.clear(); owed.forEach(function (o) { o.next = 0; }); } last = Date.now();   /* the hub's clock was set back: every wait begins again */
    read(); const all = Array.from(s.asks.values());
    all.filter(K.open).forEach(function (a) {
      if (busy.has(a.ask)) { if (a.stop && a.kind === 'pay' && a.state === 'sent' && busy.get(a.ask) && !(Date.now() - stopped.get(a.ask) < repeat)) { stopped.set(a.ask, Date.now()); hush(a.reader); } return; }   /* told again until it ended */
      const o = owed.get(a.ask); if (o) { if (o.next <= Date.now()) end(a, o.x); return; }
      if (a.state === 'asked') {
        if (a.kind === 'pay' && a.practice !== !!mode && opts.readers.length) { say(a, a.practice ? 'no' : 'unknown', { order: orderOf(a.ask), why: a.practice ? 'it was a practice card. No card was charged' : 'this card was asked for on another set-up of the hub. Look in your card account whether it was charged' }); return; }
        if (a.kind === 'pay' && a.at < began && a.at > began - 60000 && (a.hubAt || a.at) >= began - 1000) soon.add(a.ask);   /* a register that is a little slow, right after a start: settled at once, below */
        const id = orderOf(a.ask); const hold = a.kind === 'back' ? held(a) : null; if (late(a) && !hold && !(a.stop && a.kind === 'back')) { say(a, 'unknown', { order: id, why: a.kind === 'back' ? 'The hub heard of this too late and sent nothing now. Look in your card account whether the money went back before' : 'The hub heard of this too late to send it. It asks the card company whether it was charged before' }); return; }
        const no = why(a, all); if (no) { end(a, { state: 'no', why: no }); return; } if (a.kind === 'pay' && stopping.has(a.reader) && Date.now() - (a.hubAt || a.at) > 45000) { say(a, 'no', { why: 'the reader did not answer. Is it on and connected? No card was charged' }); return; } const whole = hold && left(a, hold) <= 0;
        if (hold && (hold.took === 'sent' || hold.took === 'unknown')) { end(a, { state: 'no', why: 'that card is being taken at this moment. Try again in a minute' }); return; } if (hold) { giveLess(a, hold, whole); return; }
        if (a.kind === 'pay' && (stopping.has(a.reader) || Array.from(busy.values()).indexOf(a.reader) >= 0)) return;
        if (!say(a, 'sent', { order: id })) return;   /* nothing is sent that is not written down first */
        if (a.kind === 'pay') run(a, function () { return driver.charge(Object.assign({ order: id, cents: a.cents + a.tip, reader: a.reader }, a.hold ? { hold: true } : {})); }, a.reader);
        else { const p = all.find(function (y) { return y.kind === 'pay' && y.pay === a.pay && y.state === 'paid'; }), c = checks.view().byId.get(a.check), after = p && p.hold, was = p && (after ? p.tookCents : p.got == null ? p.cents + p.tip : p.got), o = p && owes(p), before = after ? o.cents !== was : c.refunds.some(function (r) { return r.pay === a.pay; }); if (p && p.practice !== !!mode) { end(a, { state: 'no', why: p.practice ? 'that was a practice card, so there is nothing to give back' : 'that card was charged on another set-up of this hub. Give it back in your card account' }); return; } run(a, function () { return p ? driver.back({ order: p.order, ref: p.ref, cents: a.cents + a.tip, whole: !before && a.cents + a.tip === was, held: false }) : { state: 'no', why: 'that payment is not known to the reader' }; }); }
        return;
      }
      const phone = !!(a.link || a.web), said = a.settle, word = said && (said.charged ? { state: 'paid', cents: said.cents == null ? undefined : said.cents, why: 'settled by a manager: ' + said.note } : { state: 'no', why: 'settled by a manager: ' + said.note, lost: phone }), over = Date.now() - since(a) > patience(a);
      if (word && a.kind === 'back') { end(a, word); return; } if (a.kind === 'back' && held(a)) { letGo(a, held(a)); return; } const l = looks.get(a.ask), fresh = a.settle && (!l || l.settle !== a.settle); if (l && l.next > Date.now() && !fresh) return; looks.set(a.ask, { n: (l && !fresh ? l.n : 0) + 1, next: 0, settle: a.settle });
      const other = a.kind === 'pay' && a.practice !== !!mode; if (other && a.practice) { end(a, { state: 'no', why: 'it was a practice card. No card was charged' }); return; }
      if (a.kind === 'back') { if (a.state !== 'unknown') end(a, { state: 'unknown', why: 'The hub was away when the card company answered. Look in your card account whether the money went back' }); else looks.set(a.ask, { n: 99, next: Infinity }); return; }
      if (other) { if (word && (over || a.settle.charged)) { end(a, word); return; } if (!/another set-up/.test(a.why)) say(a, 'unknown', { why: 'this card was asked for on another set-up of the hub. Look in your card account whether it was charged' }); looks.set(a.ask, { n: 9, next: Date.now() + 5000, settle: a.settle }); return; }
      run(a, async function () { const just = soon.has(a.ask); if (a.reader && ((!l && a.state === 'sent') || just)) await hush(a.reader); const ended = over || (just && !stopping.has(a.reader));   /* a hub that was away: the reader may still be asking */ let x; try { x = await driver.look(a.order); } catch (e) { x = null; } x = x || { state: 'unknown' };
        if (x.state === 'paid' || x.state === 'no') return x;   /* what the card company knows wins over anybody's word */ if (a.settle !== said) return { state: 'unknown', why: 'the card company has nothing yet' };   /* a manager said something else meanwhile: look again */ if (word && (over || said.charged)) return word; return x.state === 'none' ? (ended ? { state: 'no', why: just ? 'the hub was just started. No card was charged. Ask again' : 'the card company never heard of it. No card was charged', lost: phone } : { state: 'unknown', why: 'the card company has nothing yet' }) : x; });
    });
    all.forEach(function (a) { if (a.lost && a.state === 'no' && a.took !== 'paid') lateOne(a); }); Array.from(s.asks.values()).filter(K.onHold).forEach(function (a) { (a.web ? ordered : take)(a, Array.from(s.asks.values())); });
  }
  read(); { const l = opts.readers.map(function (r) { return Object.assign({ reader: r.reader, name: r.name }, r.practice ? { practice: true } : {}); }); const on = !opts.online ? '' : opts.online.practice ? 'practice' : 'live'; if (JSON.stringify(s.readers) !== JSON.stringify(l) || s.online !== on) write([{ type: 'card.readers', key: 'readers', payload: Object.assign({ list: l }, on ? { online: on } : {}) }]); }
  const timer = setInterval(tick, opts.every || 1000); if (timer.unref) timer.unref(); tick();
  return { tick: tick, online: opts.online || null, begin: begin, declined: function (f) { hears.push(f); }, view: function () { read(); return K.INC.view(s); }, checks: function () { read(); return checks.view(); }, set: function () { read(); return S.INC.view(shop).set; }, close: function () { closed = true; clearInterval(timer); } };
}
module.exports = { cardDesk: cardDesk, lastClose: lastClose, orderOf: orderOf, NEVER: NEVER };

});
def("cards/practice.js", {}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @hub @card @demo — a reader that is not there: for trying the register, and for the proofs. It charges nobody. How an amount ends says what happens: .01 declined, .02 the card covers half, .03 the
   answer is lost and found again, .04 the answer is lost and nothing was charged; anything else is approved (facts/cards/practice.js) */
/* @hub @card @demo — opts.wait: how long a card takes, in ms; opts.kind: every card is good, whatever the amount ends in (the practice restaurant on the site) */
function practice(opts) {
  const wait = opts && opts.wait != null ? opts.wait : 2500, books = new Map(), waiting = new Map(), end = function (x) { return opts && opts.kind ? 0 : x.cents % 100; }; let n = 0;
  /* @card @demo — what the pretend card company answers for an order, and keeps in its books */
  function bank(x) { const e = end(x), a = { held: !!x.hold, state: 'paid', cents: e === 2 ? Math.floor(x.cents / 2) : x.cents, brand: 'Practice', last4: '0000', ref: 'PRACTICE' + (++n) }; if (e === 1) return { state: 'no', why: 'Declined', declined: true }; if (e === 4) return { state: 'unknown', why: 'no answer' }; books.set(x.order, a); return e === 3 ? { state: 'unknown', why: 'no answer' } : a; }
  return {
    charge: function (x) { return new Promise(function (ok) { const t = setTimeout(function () { waiting.delete(x.reader); ok(bank(x)); }, wait); waiting.set(x.reader, function () { clearTimeout(t); waiting.delete(x.reader); ok({ state: 'no', why: 'stopped before a card was charged' }); }); }); },
    /* a card from a guest's own phone: a moment, and the same books */
    online: function (x) { return new Promise(function (ok) { setTimeout(function () { ok(bank(x)); }, Math.min(wait, 900)); }); },
    /* taking what was held. An amount that ends in .07 is not taken, .08 loses its answer the first time, .09 takes only the check */
    take: function (x) { const a = books.get(x.order), e = end(x); if (!a) return Promise.resolve({ state: 'paid', cents: x.cents }); if (e === 7) return Promise.resolve({ state: 'no', why: 'the bank does not let more go' }); if (a.held) { a.held = false; a.took = e === 9 ? a.cents : x.cents; if (e === 8) return Promise.resolve({ state: 'unknown', why: 'no answer' }); } return Promise.resolve({ state: 'paid', cents: a.took }); },
    taken: function (x) { const a = books.get(x.order); return Promise.resolve(!a ? { state: 'paid', cents: x.cents }   /* it was started again and forgot: nobody is charged either way */ : a.gone ? { state: 'no', gone: true, why: 'it was cancelled' } : a.held ? { state: 'none' } : { state: 'paid', cents: a.took }); },
    stop: function (reader) { const f = waiting.get(reader); if (f) f(); return Promise.resolve(); },
    look: function (order) { return Promise.resolve(books.get(order) || { state: 'none' }); },
    back: function (x) { const a = books.get(x.order); if (a && x.held && end(x) !== 1) a.gone = true; return Promise.resolve(end(x) === 1 ? { state: 'no', why: 'the card company said no' } : { state: 'paid', ref: 'PRACTICE' + (++n) }); }
  };
}
module.exports = { practice: practice };

});
def("core/abilities.js", {}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* ============================================================================
 * THE SHOP'S ABILITIES — what a person here can be allowed to do, and what each role may do before the owner changes it
 * @permission @employee @owner — the shop's own list (v1 verbatim); core/staff.js is the same for every business, and this file is the part a business writes for itself
 * ----------------------------------------------------------------------------
 * Owner, 11/1: "we are trying to build a modular system so nobody has to spend the money to do this work again... copy,
 * paste, customize". core/staff.js (roles, PINs, can()) is shared as it is. This file is the shop's, a cleaner's: the
 * twelve abilities v1's Admin lists, in v1's order, and v1's built-in role defaults (v1 ABILITIES / ROLE_PERMS, verbatim).
 * Another business keeps core/staff.js as it is and writes its own copy of this file (start from this one). "unrack" is a
 * cleaner's ability; a restaurant leaves it out. staff.abilitiesFrom(list) checks a list the way the start does.
 *
 *   · ABILITIES: [key, the words on the Admin screen], in the order the screen lists them.
 *   · ROLE_PERMS: what owner, manager and staff may do until the shop changes a role (Admin → Roles). The owner may do
 *     everything whatever this says (staff.can); the owner's list here only fills that role's boxes on the screen.
 *   · At most 40 abilities, each with its words. A wrong key, a missing word, a role that is not owner, manager or staff,
 *     or a default naming no ability stops the start and names this file (staff.abilitiesFrom).
 *   · ONCE ANY FACT NAMES AN ABILITY, ITS KEY STAYS. Change its words freely, but never delete or rename the key: every
 *     tablet set up later checks the shop's old facts by this list, and would refuse a person's old change that names a key
 *     no longer here (with whatever else that change said, such as making them inactive). A new shop with no history may
 *     write the list any way it likes.
 *   · A module that brings its own action adds it when it loads: staff.addAbility(key, words, roles), called from the
 *     module's aggregates/ file, which the hub loads too. An ability only the tablet knows makes the hub refuse every role
 *     list and every person's change that names it.
 * ========================================================================== */
module.exports = {
  ABILITIES: [['admin', 'Open the Admin area'], ['drawer', 'Cash drawer in/out'], ['void', 'Void orders'], ['unrack', 'Un-rack ready orders (send back to production)'], ['adjust', 'Discounts & manual adjustments'], ['reports', 'View reports'], ['customers', 'Edit customers'], ['payroll', 'Edit PAYROLL (time entries & pay rates) — official record, logged'], ['employees', 'Manage employees'], ['prices', 'Edit prices & upcharges'], ['settings', 'Change settings & tax'], ['reset', 'Reset data']],
  ROLE_PERMS: { owner: ['admin', 'drawer', 'void', 'unrack', 'adjust', 'reports', 'customers', 'employees', 'payroll', 'prices', 'settings', 'reset'], manager: ['admin', 'drawer', 'void', 'unrack', 'adjust', 'reports', 'customers'], staff: ['unrack'] }
};

});
def("core/event.js", {"crypto":"=crypto"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* ============================================================================
 * EVENT — the only unit of change in the whole system.
 * @fact — the one shape of a change: minted once, hashed over its wire form, validated at every door, never edited
 * ----------------------------------------------------------------------------
 * An event is the code version of a person clicking through the system: one
 * intent, recorded once, immutable forever. Local or merged it has the same
 * shape — replaying the log IS replaying the clicks.
 *
 * THE HUB IS THE AUTHORITY (2026-09-22). A station mints an event offline with
 * a UNIQUE ID in its own namespace and a content hash; the hub decides whether
 * it is admitted (the device's access token names the station), gives it a
 * position, and refuses a second fact under a held id. The id is the
 * idempotency key: a retry, a re-offer, a restored backup can never make a fact
 * twice. (Before 9/22 every event was signed by a per-station key and chained
 * by a per-station receipt number, so every tablet defended itself against a
 * cloned copy of itself — six adversary rounds, never dry. That layer is gone;
 * the story is in git and ARCHITECTURE-V2.md.)
 *
 * ⚠️ THE HASH IS OVER THE WIRE FORM, NEVER THE LIVE OBJECT (round 1): a payload
 * with an `undefined` member hashed one way in memory and another after JSON.
 * makeEvent FREEZES the fact through a JSON round-trip first, so this identity
 * always holds:  hashOf(e) === hashOf(JSON.parse(JSON.stringify(e)))
 *
 * ⚠️ STAMPS ARE BOUNDED (round 2): a counter of 2^53 froze every clock that
 * observed it (c+1 rounded back to c). No stamp a real clock could not issue is
 * ever accepted or observed.
 *
 * Shape:
 *   id/type/aggregate/key/payload   the fact (payload JSON-frozen)
 *   hlc       {t,c,id} — the ONE total order (hlc.js)
 *   basedOn   last event this writer had seen for (aggregate,key)
 *   station   who made it   actor   the person   at   wall-clock ms of the moment
 *   hash      sha-256 over all of the above, in wire form
 *   pos/epoch where the hub put it, and which hub — not the fact, unhashed
 * ========================================================================== */
const crypto = require('crypto');

/* ⚠️ AN EVENT ID IS MINTED IN ITS ISSUER'S NAMESPACE (round 3): "<station>/<...>". "/" is not a legal character in a
   station id, so no station can mint into another's namespace; the hub refuses a second fact under a held id. */
let __n = 0;
/* @fact @sync — mints the id a fact keeps forever, inside its own station's namespace; that id is the retry key, so a re-offer or a restored backup can never make the fact twice */
function newId(stationId) {
  __n += 1;
  return String(stationId || 'anon') + '/' + Date.now().toString(36) + '-' + __n.toString(36) + '-' + crypto.randomBytes(6).toString('hex');
}

/* The wire form of a value — exactly what JSON carries. Throws for what JSON cannot (BigInt, cycles). */
/* @fact — a value exactly as JSON carries it; throws for what cannot travel (a BigInt, a cycle), so a fact never hashes one way in memory and another on the wire */
function wire(v) { return (v === undefined) ? undefined : JSON.parse(JSON.stringify(v)); }

/* @fact — the one byte-for-byte form a fact is hashed in (keys sorted): the fast road when it can, the JSON round trip when it declines; every station and the hub must get the same bytes */
function canonical(v) { const x = canonFast(v, 0); return x === undefined ? stable(wire(v)) : x; }
const KEYQ = new Map();   /* a key's JSON and its colon, kept (keys repeat on every fact: orderId, custId, t, c, id …) */
/* @fact @proof — the canonical form in ONE pass for plain wire data, byte for byte what stable(wire(v)) gives (batch `perf`,
   audit E59: the JSON round trip and the arrays of pieces were half of every hash — at boot, on every fact taken in, at
   the hub). Anything the round trip would change — undefined, a function, NaN or Infinity, a Date or anything with toJSON,
   a Map, a class, an array with a hole, a cycle or nesting past 100 — answers undefined, and the slow road runs instead. */
function canonFast(v, depth) {
  if (v === null) return 'null';
  const t = typeof v;
  if (t === 'string' || t === 'boolean') return JSON.stringify(v);
  if (t === 'number') return isFinite(v) ? JSON.stringify(v) : undefined;
  if (t !== 'object' || depth > 100 || typeof v.toJSON === 'function') return undefined;
  const proto = Object.getPrototypeOf(v);
  if (proto === Array.prototype) {
    let s = '[';
    for (let i = 0; i < v.length; i++) { if (!(i in v)) return undefined; const x = canonFast(v[i], depth + 1); if (x === undefined) return undefined; s += (i ? ',' : '') + x; }
    return s + ']';
  }
  if (proto !== Object.prototype && proto !== null) return undefined;
  const ks = Object.keys(v).sort(); let s = '{';
  for (let i = 0; i < ks.length; i++) {
    const x = canonFast(v[ks[i]], depth + 1); if (x === undefined) return undefined;
    let q = KEYQ.get(ks[i]); if (q === undefined) { q = JSON.stringify(ks[i]) + ':'; if (KEYQ.size < 5000) KEYQ.set(ks[i], q); }
    s += (i ? ',' : '') + q + x;
  }
  return s + '}';
}
/* @fact — the slow road to the canonical form: keys sorted at every level over wire data; what the fast road must equal byte for byte */
function stable(v) {
  if (v === null || v === undefined) return 'null';
  if (typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stable(v[k]); }).join(',') + '}';
}

const HASHED = ['id', 'type', 'aggregate', 'key', 'payload', 'hlc', 'basedOn', 'station', 'actor', 'at'];
/* @fact — sha-256 over exactly the hashed fields (id through at); the hub's pos and epoch are never hashed, so filing a fact never changes its hash */
function hashOf(e) {
  const body = {};
  HASHED.forEach(function (k) { body[k] = (e[k] === undefined ? null : e[k]); });
  return crypto.createHash('sha256').update(canonical(body), 'utf8').digest('hex');
}

const MAX_C = 4294967296;      // 2^32 same-ms events — no clock issues more
const MAX_T = 1e14;            // ~ year 5138 in ms — no shop clock is later
/* @fact @clock — refuses a stamp no real clock could issue (t past MAX_T, a counter past 2^32, no station id), because one absurd stamp would freeze every clock that saw it */
function validStamp(h) {
  return !!h && typeof h === 'object' && Number.isFinite(h.t) && h.t > 0 && h.t < MAX_T &&
    Number.isInteger(h.c) && h.c >= 0 && h.c <= MAX_C && typeof h.id === 'string' && h.id.length > 0;
}

/* Why an object is not a well-formed event, or null. One judgement, used at every door. */
/* @fact — the ONE judgement of a well-formed event, used at every door: why it is not one (an id outside its station's namespace, a stamp from another station, a bad hash), or null */
function shapeError(e) {
  if (!e || typeof e !== 'object' || Array.isArray(e)) return 'not an object';
  if (typeof e.id !== 'string' || !e.id || e.id === '__proto__' || e.id === 'constructor' || e.id === 'prototype') return 'id must be a plain non-empty string';
  if (typeof e.type !== 'string' || !e.type) return 'type must be a non-empty string';
  if (typeof e.aggregate !== 'string' || !e.aggregate) return 'aggregate must be a non-empty string';
  if (typeof e.key !== 'string') return 'key must be a string';
  if (typeof e.station !== 'string' || !e.station) return 'station must be a non-empty string';
  if (e.station.indexOf('/') >= 0) return 'station id may not contain "/" (the id namespace separator)';
  if (e.id.indexOf(e.station + '/') !== 0 || e.id.length <= e.station.length + 1) return 'id must be minted in the issuer\'s namespace ("' + e.station + '/…")';
  if (!validStamp(e.hlc)) return 'hlc stamp is malformed or out of range';
  if (e.hlc.id !== e.station) return 'hlc stamp was issued by a different station than the event claims';
  if (!Number.isFinite(e.at)) return 'at must be a finite number';
  if (typeof e.hash !== 'string' || !/^[0-9a-f]{64}$/.test(e.hash)) return 'hash is not a sha-256';
  if (e.payload === null || typeof e.payload !== 'object' || Array.isArray(e.payload)) return 'payload must be a plain object';
  return null;
}

/* makeEvent(fields) — validate BEFORE minting anything; a rejected event costs the station nothing. */
/* @fact — mints a fact: everything is checked BEFORE an id is spent, the payload frozen through JSON, then hashed; a refused event costs the station nothing */
function makeEvent(fields) {
  if (!fields || !fields.type) throw new Error('event: type is required (the path to a home)');
  if (!fields.aggregate) throw new Error('event: aggregate is required');
  if (!validStamp(fields.hlc)) throw new Error('event: hlc stamp is malformed or out of range');
  if (!fields.station || typeof fields.station !== 'string') throw new Error('event: an event must name the station that made it');
  if (fields.hlc.id !== fields.station) throw new Error('event: the stamp must be issued by the station that made the event');
  let payload;
  try { payload = wire(fields.payload == null ? {} : fields.payload); }
  catch (err) { throw new Error('event: payload is not transmissible (' + ((err && err.message) || err) + ')'); }
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('event: payload must be a plain object');
  const at = (fields.at == null ? Date.now() : Number(fields.at));
  if (!Number.isFinite(at)) throw new Error('event: at must be a finite time');
  const e = {
    id: (fields.id != null ? String(fields.id) : newId(fields.station)),
    type: String(fields.type), aggregate: String(fields.aggregate), key: String(fields.key), payload: payload,
    hlc: { t: fields.hlc.t, c: fields.hlc.c, id: fields.hlc.id },
    basedOn: (fields.basedOn == null ? null : String(fields.basedOn)),
    station: fields.station, actor: (fields.actor == null ? null : String(fields.actor)), at: at,
    hash: null, pos: null, epoch: null
  };
  e.hash = hashOf(e);
  const bad = shapeError(e); if (bad) throw new Error('event: ' + bad);
  return e;
}

/* Well-formed and its content intact. (Whether its station may write is the hub's to judge, by the device's access.) */
/* @fact @sync — well-formed and its content untouched since it was hashed; whether its station may write is the hub's call, not this one's */
function verify(e) { return shapeError(e) === null && e.hash === hashOf(e); }

module.exports = { makeEvent: makeEvent, newId: newId, hashOf: hashOf, verify: verify, shapeError: shapeError,
  validStamp: validStamp, canonical: canonical, wire: wire, HASHED: HASHED, MAX_C: MAX_C, MAX_T: MAX_T };

});
def("core/hlc.js", {}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* ============================================================================
 * HLC — Hybrid Logical Clock. The ONE order every station applies events in.
 * @clock @fact — the one order every station applies facts in; a peer's stamp is believed only if a real clock could have issued it
 * ----------------------------------------------------------------------------
 * A structured stamp {t, c, id} compared only by compare(): no packed floats,
 * no scale to confuse (the old system's two-clocks bug). compareEvents() falls
 * through to (station, sseq, id), so no two distinct events can ever tie and
 * arrival order can never leak into a fold (round 1).
 *
 * Bounded and self-healing (rounds 2 and 3): a peer's stamp is absorbed only if
 * a real clock could have issued it (finite t below MAX_T, integer 0..MAX_C)
 * AND it is not more than MAX_DRIFT ahead of this station's own wall — a peer
 * whose clock says 2090 orders its own events late, but it cannot drag every
 * station's clock to the ceiling where the next stamp would be out of range.
 * A counter that cannot advance rolls the millisecond instead of repeating; a
 * wall clock that is broken from boot still issues a valid, increasing stamp.
 * ========================================================================== */
const MAX_C = 4294967296, MAX_T = 1e14;
const MAX_DRIFT_MS = 24 * 3600 * 1000;                            // a day ahead of my wall is the most I will believe of a peer
/* @clock — a stamp a real clock could have issued (finite t below MAX_T, a whole counter 0..MAX_C); anything else is ignored, never observed */
function sane(stamp) { return !!stamp && Number.isFinite(stamp.t) && stamp.t > 0 && stamp.t < MAX_T && Number.isInteger(stamp.c) && stamp.c >= 0 && stamp.c <= MAX_C; }

/* @clock @station — one station's clock: every stamp strictly after the last, a peer's stamp absorbed only if sane and at most a day ahead of the wall, a broken wall still ticking */
function makeClock(stationId, opts) {
  if (stationId == null || String(stationId) === '') throw new Error('hlc: a clock must know its station');
  const id = String(stationId);
  opts = opts || {};
  const wall = opts.now || Date.now;
  const maxDrift = (opts.maxDriftMs > 0) ? opts.maxDriftMs : MAX_DRIFT_MS;
  let t = 0, c = 0;
  /* @clock — the wall time, or null when the wall is broken (throws, NaN, zero, past MAX_T), so a bad wall clock never becomes a stamp */
  function wallOk() { let w; try { w = wall(); } catch (e) { w = NaN; } return (Number.isFinite(w) && w > 0 && w < MAX_T) ? w : null; }
  return {
    now() {
      const w = wallOk();
      if (w != null && w > t) { t = w; c = 0; }
      else if (t === 0) { t = 1; c = 0; }                             // a broken wall from boot: start at the floor, count from there
      else if (c + 1 === c || c >= MAX_C) { t = t + 1; c = 0; }      // the counter cannot advance → roll the ms: strictly increasing, always
      else { c += 1; }
      return { t: t, c: c, id: id };
    },
    observe(stamp) {
      if (!sane(stamp)) return;
      const w = wallOk();
      if (w != null && stamp.t > w + maxDrift) return;               // a stamp from a clock too far ahead of mine is ordered, not obeyed
      if (stamp.t > t) { t = stamp.t; c = stamp.c; }
      else if (stamp.t === t && stamp.c > c) { c = stamp.c; }
    },
    /* my OWN history is not a peer's claim: seed the clock from it with no drift cap (a wall a year behind my last stamp is
       the wall's fault; issuing stamps before my own history would file today under last year) */
    adopt(stamp) { if (!sane(stamp)) return; if (stamp.t > t) { t = stamp.t; c = stamp.c; } else if (stamp.t === t && stamp.c > c) { c = stamp.c; } },
    peek() { return { t: t, c: c, id: id }; },
    /* how far ahead of my wall my logical time has drifted (0 when the wall is broken or I am behind it) */
    drift() { const w = wallOk(); return (w == null) ? 0 : Math.max(0, t - w); },
    id: id
  };
}

/* @clock — the ONE order of two stamps: time, then counter, then station id; nothing else may order stamps */
function compare(a, b) {
  if (a.t !== b.t) return a.t < b.t ? -1 : 1;
  if (a.c !== b.c) return a.c < b.c ? -1 : 1;
  const ai = String(a.id), bi = String(b.id);
  return ai < bi ? -1 : (ai > bi ? 1 : 0);
}
/* Order two EVENTS; tolerant of a malformed stamp (sorts earliest) so a bad row can never crash a fold. */
/* @clock @fold — orders two facts with no tie ever (stamp, station, sseq, id), a malformed stamp sorting first, so arrival order never leaks into a fold and a bad row never crashes one */
function compareEvents(a, b) {
  const ah = a && a.hlc, bh = b && b.hlc;
  if (!ah || !bh) return (!ah && !bh) ? 0 : (!ah ? -1 : 1);
  const s = compare(ah, bh); if (s) return s;
  const as = String(a.station), bs = String(b.station);
  if (as !== bs) return as < bs ? -1 : 1;
  if (a.sseq !== b.sseq) return (a.sseq || 0) < (b.sseq || 0) ? -1 : 1;
  const ai = String(a.id), bi = String(b.id);
  return ai < bi ? -1 : (ai > bi ? 1 : 0);
}
/* @clock — stamp a is strictly later than b: the whole question a latest-wins fold asks */
function newer(a, b) { return compare(a, b) > 0; }

module.exports = { makeClock: makeClock, compare: compare, compareEvents: compareEvents, newer: newer, sane: sane, MAX_DRIFT_MS: MAX_DRIFT_MS, MAX_C: MAX_C, MAX_T: MAX_T };

});
def("core/incfold.js", {"./hlc":"core/hlc.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* ============================================================================
 * INCFOLD — a fold kept up to date one fact at a time, so a tap costs the same in year five as on day one (2026-09-26)
 * @fold @fact — each aggregate's fold split into init / step / view; the running state kept; a late fact replayed from a checkpoint
 * ----------------------------------------------------------------------------
 * Owner, 9/26: "i want it to always be about the same, i never want sticky or data overhead to be available as an issue."
 * Measured before (tools/perf-scale.js, this PC): every new fact re-folded ALL history — 0.24 s at a year of the shop, 1.5 s
 * at five, and more on a counter PC or a phone.
 *
 * THE CONTRACT an aggregate signs — registry.registerAggregate(AGG, { fold, inc: { … } }):
 *   inc.accepts(e)   the facts its fold reads (default: its own aggregate's, e.aggregate === AGG)
 *   inc.order        'hlc' — the fold sorts them by hlc.compareEvents (the default); 'arrival' — it reads them in log order
 *   inc.init()       a fresh state: plain data only (objects, arrays, Maps, Sets, numbers, strings, booleans, null) — no
 *                    functions, no class instances — so structuredClone copies it whole (the checkpoints)
 *   inc.step(s, e)   one fact into the state; it reads nothing but s and e (never the list of facts, never the clock)
 *   inc.view(s)      what fold() returns, worked out from the state. It may be called any number of times between steps and
 *                    never changes anything a later step reads (it may write derived fields idempotently: the same state, the
 *                    same writes). Its records may be the state's own objects: a caller reads them, never keeps them past the
 *                    next fact, never changes them.
 *   and the aggregate's fold(events) returns foldVia(inc, events, AGG): the full fold IS init + every step + view, so the
 *   incremental answer and the full answer are one code path and cannot drift apart.
 *
 * THE ENGINE (makeInc): facts arrive in any order, in any batches. A batch that sorts after everything held is one step
 * per fact. A fact that sorts earlier — a peer's fact arriving late, a tablet back from a day offline — is put in its place
 * and the state rebuilt from the newest checkpoint at or before it: a copy of the state kept every `every` facts (the
 * newest `keep` of them). Earlier than every kept checkpoint: rebuilt from the start — a whole fold, as before: rare, and
 * still right. The view is worked out once per change and handed to everyone until the next.
 * 9/26, after the five builders measured it (the copy is the cost — 1.1 s of money's state at five years):
 *   · a checkpoint the same feed would push out is never copied: loading five years makes the last `keep` copies, not 98;
 *   · a late fact TAKES the checkpoint it restores (no copy on the tap path) and its place is filled later: synchronously
 *     once `every` facts have passed (the hub), or — lazy: true, the tablet — when the screen is idle (maintain()), with a
 *     synchronous copy only if idle never comes for 4 × every facts;
 *   · the copy keeps each object's null prototype (structuredClone drops it, so a replayed state read an id like
 *     'constructor' differently from a fresh fold) and every shared reference.
 * ========================================================================== */
const hlc = require('./hlc');

const CHECKPOINT_EVERY = 1000, KEEP = 6;

/* @fold — a copy of a state for a checkpoint: Maps, Sets, arrays and plain objects, each object's prototype (null or Object's)
   kept, a shared object copied once and shared again (an order in both a list and a bay's set stays one order) */
function cloneState(s) {
  const seen = new Map();
  const c = function (x) {
    if (x === null || typeof x !== 'object') return x;
    const had = seen.get(x); if (had !== undefined) return had;
    let out;
    if (Array.isArray(x)) { out = new Array(x.length); seen.set(x, out); for (let i = 0; i < x.length; i++) out[i] = c(x[i]); return out; }
    if (x instanceof Map) { out = new Map(); seen.set(x, out); x.forEach(function (v, k) { out.set(c(k), c(v)); }); return out; }
    if (x instanceof Set) { out = new Set(); seen.set(x, out); x.forEach(function (v) { out.add(c(v)); }); return out; }
    if (x instanceof Date) { out = new Date(x.getTime()); seen.set(x, out); return out; }
    out = Object.getPrototypeOf(x) === null ? Object.create(null) : {}; seen.set(x, out);
    const ks = Object.keys(x); for (let i = 0; i < ks.length; i++) out[ks[i]] = c(x[ks[i]]);
    return out;
  };
  return c(s);
}
/* @fold @fact — the facts an aggregate's fold reads: its own declaration, else its own aggregate's */
function acceptsOf(inc, agg) { return typeof inc.accepts === 'function' ? inc.accepts : function (e) { return !!e && e.aggregate === agg; }; }
/* @fold — the full fold through the contract: the accepted facts in the fold's order, init, every step, view (an aggregate's fold() returns this) */
function foldVia(inc, events, agg) {
  const acc = acceptsOf(inc, agg), list = (events || []).filter(function (e) { return acc(e); });
  const sorted = inc.order === 'arrival' ? list : list.slice().sort(hlc.compareEvents);
  const s = inc.init();
  for (let i = 0; i < sorted.length; i++) inc.step(s, sorted[i]);
  return inc.view(s);
}
/* @fold — the first place in a sorted list where a fact sorting after e sits (binary search on hlc.compareEvents) */
function placeOf(list, e) {
  let lo = 0, hi = list.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (hlc.compareEvents(list[mid], e) <= 0) lo = mid + 1; else hi = mid; }
  return lo;
}
/* @fold @fact — one aggregate's fold kept up to date: feed(facts) takes new facts in any order, view() answers what fold() would
   over every fact fed so far. o: {every, keep (checkpoint spacing and how many are kept), lazy (true: never copy on the tap
   path — maintain() makes the checkpoints when the screen is idle; a late fact with none left rebuilds from the start, which
   is what every fact cost before)} */
function makeInc(inc, agg, o) {
  o = o || {};
  const every = Math.max(1, o.every || CHECKPOINT_EVERY), keep = Math.max(1, o.keep || KEEP), lazy = !!o.lazy, acc = acceptsOf(inc, agg), byHlc = inc.order !== 'arrival';
  let facts = [], state = inc.init(), cps = [], memo = null, lastCp = 0;
  const seen = new Set();
  const stats = { steps: 0, appended: 0, replays: 0, rebuilds: 0, checkpoints: 0 };
  /* @fold — a copy of the live state as the newest checkpoint (the oldest beyond `keep` let go) */
  function snap(n) { cps.push({ n: n, s: cloneState(state) }); lastCp = n; stats.checkpoints++; while (cps.length > keep) cps.shift(); }
  /* @fold — after stepping to `count` of `finalLen`: a checkpoint only when one is due AND this same feed would not push it out
     again (loading five years copies the last `keep`, never the 98 before them); never on a lazy tablet's tap path */
  function maybeSnap(count, finalLen) {
    if (lazy || count - lastCp < every) return;
    if (finalLen - count >= every * keep) return;
    snap(count);
  }
  /* @fold — one fact stepped onto the end */
  function append(e, finalLen) { facts.push(e); inc.step(state, e); stats.steps++; stats.appended++; maybeSnap(facts.length, finalLen); }
  /* @fold — the state rebuilt for facts[from..]: the newest checkpoint at or before `from` is TAKEN as the live state (no copy on
     this path; its place is filled later), else the state starts again from nothing */
  function replayFrom(from) {
    let ci = -1; for (let i = cps.length - 1; i >= 0; i--) if (cps[i].n <= from) { ci = i; break; }
    let start = 0;
    if (ci >= 0) { const c = cps[ci]; state = c.s; start = c.n; cps = cps.slice(0, ci); stats.replays++; }
    else { state = inc.init(); cps = []; stats.rebuilds++; }
    lastCp = cps.length ? cps[cps.length - 1].n : 0;
    const finalLen = facts.length;
    for (let i = start; i < finalLen; i++) { inc.step(state, facts[i]); stats.steps++; maybeSnap(i + 1, finalLen); }
  }
  /* @fold @fact — new facts in: those this fold reads, once each by id; one step each when they come after everything held, else put in place and replayed */
  function feed(list) {
    const mine = [];
    for (let i = 0; i < (list || []).length; i++) { const e = list[i]; if (acc(e) && !seen.has(e.id)) { seen.add(e.id); mine.push(e); } }
    if (!mine.length) return 0;
    memo = null;
    const finalLen = facts.length + mine.length;
    if (!byHlc) { mine.forEach(function (e) { append(e, finalLen); }); return mine.length; }
    mine.sort(hlc.compareEvents);
    const last = facts[facts.length - 1];
    if (!last || hlc.compareEvents(last, mine[0]) <= 0) { mine.forEach(function (e) { append(e, finalLen); }); return mine.length; }
    const from = placeOf(facts, mine[0]), tail = facts.slice(from), merged = [];
    let a = 0, b = 0;
    while (a < tail.length || b < mine.length) { if (b >= mine.length || (a < tail.length && hlc.compareEvents(tail[a], mine[b]) <= 0)) merged.push(tail[a++]); else merged.push(mine[b++]); }
    facts = facts.slice(0, from).concat(merged);
    replayFrom(from);
    return mine.length;
  }
  /* @fold — the idle moment's work (the tablet calls it when the screen is quiet): a checkpoint of the live state when none is
     kept, or when `every` facts have passed since the newest. Returns whether it copied. */
  function maintain() { if (!facts.length || (cps.length && facts.length - lastCp < every)) return false; snap(facts.length); return true; }
  /* @fold — what fold() would answer over every fact fed so far; worked out once per change */
  function view() { if (!memo) memo = { v: inc.view(state) }; return memo.v; }
  /* @fold — start again with nothing held (the log it followed was replaced) */
  function reset() { facts = []; state = inc.init(); cps = []; memo = null; lastCp = 0; seen.clear(); }
  /* @fold — how many checkpoints are held right now (10/18, tools/tablet-mem.js: what a follower's memory is, counted — never more than `keep`) */
  function held() { return cps.length; }
  /* @fold — §1094 (12/12): the running state itself, as it stands — read, never kept or changed (a question like "is this id held" asks its own Map, with no view worked out) */
  function peek() { return state; }
  return { feed: feed, view: view, reset: reset, maintain: maintain, held: held, size: function () { return facts.length; }, stats: stats, peek: peek };
}
/* @fold @fact — a log followed one fact at a time: each call feeds only what the log gained since the last (a replaced log starts
   over). log: {size(), since(n)} (core/log.js) or anything with all(); returns the fold's answer now. The function carries
   maintain() (the idle moment's checkpoint), held() (the checkpoints it holds now) and stats. */
function follower(inc, agg, o) {
  const m = makeInc(inc, agg, o); let followed = null, n = 0;
  /* @fold — §1094: what the log gained since the last call, fed (a replaced or shortened log starts over) */
  const catchUp = function (log) {
    if (log !== followed) { m.reset(); followed = log; n = 0; }
    const size = log ? (typeof log.size === 'function' ? log.size() : log.all().length) : 0;
    if (size < n) { m.reset(); n = 0; }
    if (size > n) { m.feed(typeof log.since === 'function' ? log.since(n) : log.all().slice(n)); n = size; }
  };
  const f = function (log) { catchUp(log); return m.view(); };
  /* @fold — §1094 (12/12): the running state with the log caught up, no view worked out (hub/projections.js state: the authority's "is this ticket held") */
  f.peek = function (log) { catchUp(log); return m.peek(); };
  f.maintain = m.maintain; f.stats = m.stats; f.held = m.held;
  return f;
}

module.exports = { foldVia: foldVia, makeInc: makeInc, follower: follower, placeOf: placeOf, cloneState: cloneState, CHECKPOINT_EVERY: CHECKPOINT_EVERY, KEEP: KEEP };

});
def("core/registry.js", {"crypto":"=crypto"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* ============================================================================
 * REGISTRY — the indexed spine. "Labeled and indexed so well that each delta
 * is a path to a home."
 * @fact @fold @docs — every fact type with the one aggregate that folds it, its tier and its side effects; an unregistered type is refused
 * ----------------------------------------------------------------------------
 * Every event type is registered with the one aggregate that folds it, its TIER,
 * its side-EFFECTS, an optional payload VALIDATE, and a human description. An
 * unregistered type is refused; an invalid payload is refused before a receipt
 * number is spent. docs/EVENT-CATALOG.md is generated from this.
 *
 *   tier 'immediate' — a completed operation on the money/clothes path: sent
 *                      the moment it finishes.
 *   tier 'trail'     — activity detail: same hash and chain, rides the next commit.
 *   effects          — side-effects ('sms') that fire ONCE, at commit, after witness.
 *   validate(payload) → null | reason
 * ========================================================================== */
const TYPES = new Map();
const AGGREGATES = new Map();

/* THE ID RULE (10/18, enterprise batch 1 — security): an id a NEW fact CREATES (a customer, an order, a bag, an employee, a price, a
   card, a reminder …) is letters, digits and _ . : - only, 1 to 64 of them. About 281 of v1's inline handlers paste an id raw into
   onclick="f('…')": an id holding a quote would be code on every screen that draws it, on every tablet. Every id the shop mints
   today fits (uid(): 'c-…', 'o-…', 'e-…'; v1's uid() 7 letters and digits; 'rt_AB1234_1x', 'emp_abcd1234_0_wxyzq', 'cd…-…', 'h…',
   'ph_…', order numbers '3-01-02-26-0001-01'). It is judged through admit, on NEW facts only: the shop's history is never re-judged,
   and a fact that only NAMES an id (an edit, a payment, a reference) is not judged by it. A type lists the ids it creates in
   def.creates — dotted paths into its payload ('bag.orderId'); an absent one is skipped (validate says whether it is required).
   A type that both creates and re-sets a record (employee.set, pricebook.item.set, punch.ack signed …) re-sets one the shop already
   holds under the same id: the caller's known(path, id) says so (the hub's facts, the tablet's log), and an id already in the shop's
   history is a reference, never judged as new — an old record whose id predates the rule can still be edited. */
const ID_RULE = /^[A-Za-z0-9_.:-]{1,64}$/;
/* @fact @permission — why an id a new fact creates is refused, or null: letters, digits and _ . : - only, 1 to 64 of them */
function idRefusal(what, v) { if (Number.isSafeInteger(v) && v >= 0) return null; /* a whole number (a store 1) is digits */ return (typeof v === 'string' && ID_RULE.test(v)) ? null : what + ' may hold only letters, digits and _ . : - (1 to 64 of them) — a new record\'s id never carries a quote, a space or a bracket'; }
/* @fact — one dotted path's value inside a payload ('bag.orderId'), or undefined */
function atPath(p, dotted) { return String(dotted).split('.').reduce(function (o, k) { return (o != null && typeof o === 'object') ? o[k] : undefined; }, p); }
/* @fact @permission — a type's admit with the id rule in front: each id it creates judged first (unless known(path, id) says a fact of
   this type already holds it — the shop's history), then the type's own new-facts rule */
function withIdRule(creates, own) {
  if (!creates.length) return own;
  return function (p, known) {
    for (let i = 0; i < creates.length; i++) { const v = atPath(p, creates[i]); if (v == null) continue; const no = idRefusal(creates[i], v); if (no && !(typeof known === 'function' && known(creates[i], v))) return no; }
    return own ? own(p, known) : null;
  };
}
/* @fact @fold — whether any fact in a list is of this type and holds this id at that path (the id rule's "known" over a log or a hub's facts) */
function heldIn(list, type, dotted, v) { for (let i = (list ? list.length : 0) - 1; i >= 0; i--) { const x = list[i]; if (x && x.type === type && atPath(x.payload, dotted) === v) return true; } return false; }

/* @fact — a fact type joins the spine once, with its one aggregate, tier, side effects and validator; a second registration, no aggregate or an unknown tier stops the start */
function registerType(type, def) {
  if (TYPES.has(type)) throw new Error('registry: type already registered: ' + type);
  if (!def || !def.aggregate) throw new Error('registry: type ' + type + ' needs an aggregate');
  const tier = def.tier || 'trail';
  if (tier !== 'immediate' && tier !== 'trail') throw new Error('registry: tier must be immediate|trail: ' + type);
  const creates = Array.isArray(def.creates) ? def.creates.slice() : [];   /* 10/18: the ids a new fact of this type creates (THE ID RULE above) */
  TYPES.set(type, { type: type, aggregate: def.aggregate, tier: tier, effects: (def.effects || []).slice(), validate: (typeof def.validate === 'function' ? def.validate : null), admit: withIdRule(creates, typeof def.admit === 'function' ? def.admit : null), creates: creates, doc: def.doc || '' });   /* admit (10/1): a rule for NEW facts only — validate is judged on every fact ever, so it may only widen (hub.js); a rule the shop's own history breaks lives here */
}
/* @fact @fold — an aggregate joins once, with the fold that turns its facts into state and how it words its own alerts; no fold, no aggregate */
function registerAggregate(name, def) {
  if (AGGREGATES.has(name)) throw new Error('registry: aggregate already registered: ' + name);
  if (typeof def.fold !== 'function') throw new Error('registry: aggregate ' + name + ' needs a fold()');
  const inc = def.inc || null;   /* 9/26 (core/incfold.js): the fold split into init / step / view, so it is kept up to date one fact at a time */
  if (inc && (typeof inc.init !== 'function' || typeof inc.step !== 'function' || typeof inc.view !== 'function')) throw new Error('registry: aggregate ' + name + '\'s inc needs init(), step(s, e) and view(s)');
  AGGREGATES.set(name, { name: name, fold: def.fold, inc: inc, detectConflicts: def.detectConflicts || function () { return []; }, describe: (typeof def.describe === 'function' ? def.describe : null), doc: def.doc || '' });   // describe(conflict) → {kind, note}: each aggregate words its own alerts
}
/* @fact — is this a registered fact type; an unknown one is refused everywhere */
function knows(type) { return TYPES.has(type); }
/* @fact — one fact type's aggregate, tier, side effects and validator */
function typeDef(type) { return TYPES.get(type); }
/* @fold — one aggregate's fold, its conflict check and how it words an alert */
function aggregate(name) { return AGGREGATES.get(name); }
/* @fact @docs — every registered fact type, for the catalog and the effects digest */
function allTypes() { return Array.from(TYPES.values()); }
/* @fold @docs — every aggregate, for the catalog */
function allAggregates() { return Array.from(AGGREGATES.values()); }
/* a digest of what the registry OWES as side-effects (type -> effects), so a station can tell that a deploy changed it:
   an effect that came into existence after a fact was witnessed is never fired blind over the whole history (round 5) */
/* @fact @sync — a short hash of which fact types owe side effects, so a station can tell a deploy changed them; a new effect is never fired blind over old history */
function effectsDigest() {
  const crypto = require('crypto');
  const body = allTypes().filter(function (t) { return t.effects.length; }).map(function (t) { return t.type + ':' + t.effects.slice().sort().join(','); }).sort().join('|');
  return crypto.createHash('sha256').update(body, 'utf8').digest('hex').slice(0, 24);
}

/* @fact @docs — docs/EVENT-CATALOG.md from the registry itself; a type not listed there is refused */
function catalogMarkdown() {
  const lines = ['# Event Catalog', '', 'Generated from `core/registry.js` — every registered event type, its home, its tier, its side-effects, and whether its payload is validated. If it is not here, the system refuses it.', ''];
  allAggregates().forEach(function (agg) {
    lines.push('## ' + agg.name, '', agg.doc, '', '| type | tier | effects | validated | what it means |', '|---|---|---|---|---|');
    allTypes().filter(function (t) { return t.aggregate === agg.name; }).forEach(function (t) {
      lines.push('| `' + t.type + '` | ' + t.tier + ' | ' + (t.effects.length ? t.effects.join(', ') : '—') + ' | ' + (t.validate ? 'yes' : '—') + ' | ' + t.doc + ' |');
    });
    lines.push('');
  });
  return lines.join('\n');
}

module.exports = { registerType: registerType, registerAggregate: registerAggregate, knows: knows, typeDef: typeDef, aggregate: aggregate, allTypes: allTypes, allAggregates: allAggregates, catalogMarkdown: catalogMarkdown, effectsDigest: effectsDigest, ID_RULE: ID_RULE, idRefusal: idRefusal, atPath: atPath, heldIn: heldIn };

});
def("core/staff.js", {"./abilities":"core/abilities.js","crypto":"=crypto"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* ============================================================================
 * STAFF — who works here, what each may do, and the PIN that proves it is them (2026-09-23, plan A3).
 * @employee @permission @owner — roles and abilities, PINs as salted hashes, a tablet's wrong-PIN lock, and the list of facts the hub PIN-checks; the same for every business
 * ----------------------------------------------------------------------------
 * Carried over rule for rule from v1's own code (rolePerms, can, isOwner, empByPin, saveEmployee) and proven against
 * verbatim copies of those functions in the suite (§38).
 *
 *   · The owner can do everything. Anyone else: their own per-person override first, then the shop's role list, then
 *     the built-in defaults.
 *   · A PIN is at least 4 digits, unique, and a disabled employee's PIN never works. v1 trims what was typed.
 *   · WHICH abilities there are is the business's own: core/abilities.js (the shop's is v1's twelve). A module adds
 *     its own with addAbility(). Since 11/1 nothing of the shop's prices is in this file: discounts and voids are
 *     core/discountvoid.js. That is what lets Custom POS share this file as it is (V2-MODULAR-IMPORT.md Part 3b, step 2).
 *
 * PINS ARE KEPT ONLY AS SALTED HASHES (PBKDF2-SHA256, a random salt per person). ⚠️ Be honest about what that buys:
 * a 4-digit PIN has 10,000 possibilities, so no hash makes it secret from someone holding the whole log. What it
 * does is keep PINs out of sight — nobody reading the log, a backup, a feed report or a screen sees one — and v1
 * kept them in plain text on every station. The real guard is where the log lives: the shop's tablets and the hub.
 * ========================================================================== */
const ROLES = ['owner', 'manager', 'staff'];

/* ---------------- the abilities: the business's own list (core/abilities.js), then what its modules add ----------------
   ABILITIES ([key, words], in the Admin screen's order), ABILITY_KEYS and ROLE_PERMS (each role's defaults) are made
   once from the business's file and only ever added to, never replaced, so every reader that took them at load sees the
   same lists. abilitiesFrom() is the one way a list becomes them (a builder can check a business's file with it too). */
/* review 11/1: at most 40 — the staff fold refuses a role list longer than that (aggregates/staff.js), and the owner's defaults hold
   every ability, so a 41st would leave Admin → Roles unable to save; it stops the start instead */
const MAX_ABILITIES = 40;
/* @permission — one ability onto a set of lists: a short key (a letter, then letters, digits or _) and its words, never twice; `where` names who asked */
function addOne(into, key, label, where) {
  key = String(key == null ? '' : key);
  if (!/^[a-z][A-Za-z0-9_]{0,31}$/.test(key)) throw new Error(where + ': "' + key + '" is not an ability key (a letter, then letters, digits or _)');
  if (key in {}) throw new Error(where + ': "' + key + '" is a name every object already has (can() would read it off any person)');
  if (into.ABILITY_KEYS.indexOf(key) >= 0) throw new Error(where + ': "' + key + '" is already an ability');
  if (typeof label !== 'string' || !label.trim()) throw new Error(where + ': "' + key + '" needs its words (what the Admin screen shows)');
  if (into.ABILITY_KEYS.length >= MAX_ABILITIES) throw new Error(where + ': "' + key + '" would be ability ' + (MAX_ABILITIES + 1) + ' — at most ' + MAX_ABILITIES + ' (a role\'s list holds no more)');
  into.ABILITIES.push([key, label]); into.ABILITY_KEYS.push(key);
}
/* @permission @employee — a business's list as this file holds it: its abilities in its order, then each role's defaults in its order; anything the file gets wrong (a key, its words, a role, a default naming no ability) stops the start, naming the file */
function abilitiesFrom(shop) {
  const at = 'core/abilities.js', out = { ABILITIES: [], ABILITY_KEYS: [], ROLE_PERMS: { owner: [], manager: [], staff: [] } }, rp = (shop && shop.ROLE_PERMS) || {};
  ((shop && shop.ABILITIES) || []).forEach(function (a, i) { if (!Array.isArray(a)) throw new Error(at + ': ABILITIES[' + i + '] is [key, words]'); addOne(out, a[0], a[1], at); });
  Object.keys(rp).forEach(function (r) { if (ROLES.indexOf(r) < 0) throw new Error(at + ': ROLE_PERMS names "' + r + '", which is not a role (' + ROLES.join(', ') + ')'); });
  ROLES.forEach(function (r) {
    (rp[r] || []).forEach(function (k) {
      if (out.ABILITY_KEYS.indexOf(k) < 0) throw new Error(at + ': ROLE_PERMS.' + r + ' names "' + k + '", which is not in its ABILITIES');
      if (out.ROLE_PERMS[r].indexOf(k) < 0) out.ROLE_PERMS[r].push(k);
    });
  });
  return out;
}
const START = abilitiesFrom(require('./abilities'));
const ABILITIES = START.ABILITIES, ABILITY_KEYS = START.ABILITY_KEYS, ROLE_PERMS = START.ROLE_PERMS;
/* @permission @employee @owner — a module's new ability: its key, the words the Admin screen shows, and the roles that have it until the shop changes them (the owner always).
   ⚠️ Call it where the HUB loads it too — from the module's aggregates/ file, which the hub and the tablets both load — never only from
   a core/ kit the tablet alone has. The hub judges every person's change and every role list by its own list (review 11/1): an
   ability only the tablet knows makes the hub refuse the whole save that names it — a role list, or a person's change (even making
   them inactive) — while the tablet that recorded it has already applied it. */
function addAbility(key, label, roles) {
  (roles || []).forEach(function (r) { if (ROLES.indexOf(r) < 0) throw new Error('staff.addAbility: "' + r + '" is not a role (' + ROLES.join(', ') + ')'); });
  addOne(START, key, label, 'staff.addAbility');
  ['owner'].concat(roles || []).forEach(function (r) { if (ROLE_PERMS[r].indexOf(key) < 0) ROLE_PERMS[r].push(key); });
}

/* v1 rolePerms: the shop's own list for the role, else the built-in default */
/* @permission @employee — v1 rolePerms: what a role may do — the shop's own list for it, else v1's built-in default */
function rolePerms(roles, role) { return (roles && roles[role]) || ROLE_PERMS[role] || []; }
/* v1 can(): the owner always; a per-person override when there is one; else the role */
/* @permission @employee @owner — v1 can(): may this person do this — the owner always, then their own override, then their role */
function can(emp, a, roles) {
  const r = emp ? emp.role : null; if (!r) return false; if (r === 'owner') return true;
  if (emp.perms && emp.perms[a] !== undefined) return !!emp.perms[a];
  return rolePerms(roles, r).indexOf(a) >= 0;
}
/* @permission @owner — v1 isOwner: is this person an owner (the role, never a per-person override) */
function isOwner(emp) { return !!emp && emp.role === 'owner'; }

/* ---------------- PINs ---------------- */
const PIN_ITER = 20000;   /* the cost of every PIN hash made before 9/25 — a record without `iter` was made at this */
/* E65 (9/25): a PIN hash made today costs PIN_ITER_NOW rounds (5× the old — about 25 ms on a desktop, a few times that on a
   tablet; a PIN box checks the candidates at once, so a wrong PIN still answers in well under a second). The record carries
   its own cost ({salt, hash, iter}), so an old hash keeps working and is made again at today's cost on its owner's next good
   PIN (station/app.js pinRehash). ⚠️ Said plainly: no cost makes a 4-digit PIN secret from someone holding the log (10,000
   tries); it multiplies their work by 5. Two more digits multiply it by 100 — an owner decision. */
const PIN_ITER_NOW = 100000;
const PIN_ITER_MAX = 1000000;   /* the most a record may ask for (aggregates/staff.js): a PIN box must never be made to hang */
/* @employee @permission — E65: the rounds a PIN record was made with (an old record, or a nonsense one, is the old cost) */
function pinIter(rec) { const n = rec && rec.iter; return (Number.isInteger(n) && n >= PIN_ITER && n <= PIN_ITER_MAX) ? n : PIN_ITER; }
/* @employee @permission — E65: a PIN hash made at less than today's cost, to be made again on that person's next good PIN */
function pinStale(rec) { return !!(rec && rec.salt && rec.hash) && pinIter(rec) < PIN_ITER_NOW; }
/* @employee @input — a PIN as typed, trimmed (v1 empByPin / saveEmployee trim what was TYPED, never what is stored) */
function pinText(pin) { return String(pin == null ? '' : pin).trim(); }           // v1 empByPin / saveEmployee trim what was TYPED
/* @employee @permission — v1 saveEmployee's rule: a PIN is at least 4 digits, digits only */
function pinValid(pin) { return /^[0-9]{4,}$/.test(pin); }                          // v1 saveEmployee: at least 4 digits
/* @employee — hex text to bytes (a PIN record's salt, for the browser's PBKDF2) */
function hexBytes(h) { const b = new Uint8Array(h.length / 2); for (let i = 0; i < b.length; i++) b[i] = parseInt(h.substr(i * 2, 2), 16); return b; }
/* @employee — bytes to hex text (a PIN hash as the record keeps it) */
function toHex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
/* the hash of a PIN exactly as it is held (v1 compares the stored PIN exactly; only what is typed is trimmed).
   In Node (the feed, the tests) — the same bytes as the browser's: */
/* @employee @permission — a PIN's hash at the record's own cost (E65: iter; none is the old 20,000); costs one PBKDF2 */
function pinHashSync(pin, salt, iter) { return require('crypto').pbkdf2Sync(String(pin == null ? '' : pin), Buffer.from(salt, 'hex'), iter || PIN_ITER, 32, 'sha256').toString('hex'); }   /* iter: the record's own cost (pinIter) — none is the old cost */
/* anywhere: the browser's own PBKDF2 (a station), else Node's */
/* @employee @permission — the same hash on a tablet (the browser's own PBKDF2), at the record's own cost (E65) */
async function pinHash(pin, salt, iter) {
  const sub = typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.subtle;
  if (!sub) return pinHashSync(pin, salt, iter);
  const key = await sub.importKey('raw', new TextEncoder().encode(String(pin == null ? '' : pin)), 'PBKDF2', false, ['deriveBits']);
  return toHex(await sub.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: hexBytes(salt), iterations: iter || PIN_ITER }, key, 256));
}
/* @employee @permission — 16 random bytes for a new PIN record's salt (the browser's crypto, else Node's) */
function newSalt() {
  const b = new Uint8Array(16);
  if (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.getRandomValues) globalThis.crypto.getRandomValues(b);
  else { const r = require('crypto').randomBytes(16); for (let i = 0; i < 16; i++) b[i] = r[i]; }
  return toHex(b);
}
/* what the log keeps for a PIN: never the PIN */
/* @employee @permission — a new PIN record {salt, hash, iter} at today's cost (E65); never the PIN */
async function pinRecord(pin, salt) { salt = salt || newSalt(); return { salt: salt, hash: await pinHash(pin, salt, PIN_ITER_NOW), iter: PIN_ITER_NOW }; }   /* E65: today's cost, written down */
/* @employee @permission — the same record, in Node (the feed, the proofs) */
function pinRecordSync(pin, salt) { salt = salt || newSalt(); return { salt: salt, hash: pinHashSync(pin, salt, PIN_ITER_NOW), iter: PIN_ITER_NOW }; }
/* @employee @permission — does this person have a PIN on file (a salted hash, never the PIN) */
function hasPin(e) { return !!(e && e.pin && e.pin.salt && e.pin.hash); }
/* v1 empByPin: the FIRST active employee (optionally owners only) whose PIN it is; nothing for an empty PIN */
/* @employee @permission — who a typed PIN may belong to: active people with a PIN on file (owners only when asked), in v1's order */
function pinCandidates(employees, opts) { opts = opts || {}; return (employees || []).filter(function (x) { return hasPin(x) && x.active !== false && (!opts.ownerOnly || x.role === 'owner'); }); }
/* @employee @permission — v1 empByPin: who this PIN is, each record checked at its own cost, all at once (E65); v1's first match wins */
async function empByPin(pin, employees, opts) {
  pin = pinText(pin); if (!pin) return null;
  const list = pinCandidates(employees, opts);
  const got = await Promise.all(list.map(function (x) { return pinHash(pin, x.pin.salt, pinIter(x.pin)); }));   /* E65: all at once (the browser's crypto runs them side by side); still v1's FIRST match in list order */
  for (let i = 0; i < list.length; i++) if (got[i] === list[i].pin.hash) return list[i];
  return null;
}
/* @employee @permission — the same, in Node (the proofs against v1's own empByPin) */
function empByPinSync(pin, employees, opts, hashFn) {
  pin = pinText(pin); if (!pin) return null; hashFn = hashFn || pinHashSync;
  const list = pinCandidates(employees, opts);
  for (let i = 0; i < list.length; i++) if (hashFn(pin, list[i].pin.salt, pinIter(list[i].pin)) === list[i].pin.hash) return list[i];
  return null;
}
/* is this PIN already someone else's? (v1 saveEmployee refuses it — against EVERY employee, active or not) */
/* @employee @permission — v1 saveEmployee's taken-PIN check, each record at its own cost (E65) */
async function pinTaken(pin, employees, exceptId) {
  pin = pinText(pin);
  const list = (employees || []).filter(function (x) { return hasPin(x) && x.id !== exceptId; });
  for (let i = 0; i < list.length; i++) if (await pinHash(pin, list[i].pin.salt, pinIter(list[i].pin)) === list[i].pin.hash) return list[i];
  return null;
}

/* ---------------- E65 (9/25 — v2's own guard; v1 has no limit): a tablet's wrong-PIN lock ----------------
   FREE wrong PINs on one tablet, then each further wrong PIN locks every PIN box on that tablet for LOCK_MS, doubling each
   time up to MAX_MS. The count starts again only after QUIET_MS with no wrong PIN — a good PIN does NOT clear it, or anyone
   who knows their own PIN could reset the lock between guesses at the owner's. A mistyped PIN or two is never locked.
   QUIET_MS is 15 minutes (skeptic, 9/25; the builder had an hour): with an hour, a shared counter tablet whose staff mistype a
   PIN every half hour or so — an ordinary day — kept one count all day and locked the time clock and every approval for 15
   minutes at a time by afternoon. With 15 minutes only a burst locks; a guesser at the counter still waits weeks for 10,000. */
const PIN_GUARD = { FREE: 5, LOCK_MS: 30000, MAX_MS: 15 * 60000, QUIET_MS: 15 * 60000 };
/* @permission @employee — E65: how long this tablet's PIN boxes stay locked, in ms (0: open). g = the tablet's guard, or nothing. */
function pinLockLeft(g, now) { return (g && g.until > now) ? g.until - now : 0; }
/* @permission @employee — E65: a wrong PIN on this tablet: the guard after it ({n, at, until, lockMs}). Costs nothing to keep. */
function pinGuardWrong(g, now) {
  const n = ((g && g.at && now - g.at < PIN_GUARD.QUIET_MS) ? (Number(g.n) || 0) : 0) + 1;
  const lockMs = n >= PIN_GUARD.FREE ? Math.min(PIN_GUARD.MAX_MS, PIN_GUARD.LOCK_MS * Math.pow(2, n - PIN_GUARD.FREE)) : 0;
  return { n: n, at: now, until: lockMs ? now + lockMs : 0, lockMs: lockMs };
}

/* v1 saveEmployee's refusals, in v1's order. change = {name, role, pin?, active}; pinTakenBy = who already has the
   PIN (from pinTaken), or null. Returns the words v1 shows, or null when the save may go ahead. */
/* @employee @permission @owner — v1 saveEmployee's refusals: a name, a 4-digit PIN nobody else has, and never the shop's last active owner removed */
function employeeSaveCheck(employees, id, change, pinTakenBy) {
  const name = String(change.name || '').trim();
  if (!name) return 'Enter a name';
  if (change.pin != null && !pinValid(pinText(change.pin))) return 'PIN must be at least 4 digits';
  if (change.pin != null && pinTakenBy) return 'That PIN is already used by someone else';
  const e = id ? (employees || []).filter(function (x) { return x.id === id; })[0] : null;
  if (e && e.role === 'owner') {                                    // never leave the shop with no active owner
    const others = (employees || []).filter(function (x) { return x.id !== id && x.role === 'owner' && x.active !== false; }).length;
    if (others === 0 && (change.role !== 'owner' || change.active === false)) return 'You can\'t remove the last active owner';
  }
  return null;
}

/* @permission @hub @employee — THE PIN DOUBLE CHECK (E30; owner 9/25: "YES! PIN double check"): the privileged facts the HUB admits
   only with a PIN it checked itself (hub/pingrant.js) — people, roles, store credit given or taken, payroll edits. A clock-in or
   clock-out is not among them: nobody is kept off the clock by the internet. The station sends its grants for these; the hub asks.
   Owner 9/26 ("build the refund rule"): money given back and debt taken off are privileged too — the owner's approval of a refund,
   a refund, a payment voided or reversed, a correction to what a customer owes (hub/authority.js refundRule / adjustRule). Every
   tablet door that writes one is behind a PIN — the PIN box at the button (refunds, approvals, reversals) or the PIN that opened
   the screen (the owner's write-off and account credit). A grant that has ended holds the change on the tablet until that
   person's next PIN sends it, as for the other privileged facts. */
const PIN_CHECKED = ['employee.set', 'staff.roles', 'credit.issued', 'credit.removed', 'clock.manual', 'clock.edit', 'clock.void',
  'order.refundDecided', 'payment.refunded', 'payment.voided', 'charge.adjusted'];
PIN_CHECKED.push('timefix.decided');   /* §1008 (owner 11/6): deciding an employee's time clock fix is a payroll decision — an approval's own clock.edit / clock.manual is checked already; a denial is too */
PIN_CHECKED.push('pricebook.station.set', 'punch.store');   /* §1058 (owner 11/19, labor by store): where a station stands is the owner's (hub/authority.js ownerOnly); a shift moved to a store is a payroll edit — each travels with the PIN pass the hub checked */
PIN_CHECKED.push('card.removed');   /* owner 10/18 ("Server checks PIN on risky actions"): a saved card taken off file — the 🗑 asks a manager's PIN, and the hub erases the token of every card a fact says was removed */
/* §1032 (a file on the board may be private): what a PERSON does on the board — a thread
   started, a reply, a thread marked done, a file marked printed (the hub then deletes it) — travels with the PIN pass Messages already earned
   (its tile asks the PIN); a 🆘 report written signed out names nobody and is admitted without one (hub/authority.js, aggregates/support.js anonOk) */
PIN_CHECKED.push('support.opened', 'support.replied', 'support.resolved', 'support.printed');
/* §1091 (a security review): the owner's money facts the hub did not judge, and the price list,
   the stores and a forgotten shift's close — each written only behind a PIN box (the owner's queue, ⛔ Void, 🔀 Merge, Retire, the refund's void) or by
   the person Admin's PIN opened for (Prices, Stores, a suggested credit declined), so each travels with that PIN's pass (hub/authority.js §1091).
   The route door's undo of an untouched bag pickup names no PIN and is admitted before this is asked (hub/authority.js bagUndoOk) */
PIN_CHECKED.push('charge.voided', 'deposit.forgiven', 'money.merged', 'customer.retired', 'order.voided', 'order.voidDecided', 'order.discountDecided', 'credit.declined',
  'pricebook.store.set', 'pricebook.item.set', 'pricebook.upcharge.set', 'clock.autoclose');
/* §1038 (owner 11/15: "Should changing the saved accountant, tax or payroll addresses need admin and a PIN?" — 11/16: "yes"): the three
   addresses the shop saved for its accountant, its sales tax and its payroll Cc. The hub puts the owner's own address on a tablet's visible
   Cc line only when every address is one of these (hub/mail.js ccOwnerOk), so changing one is privileged: the person named has the admin
   right and the PIN pass the hub checked (hub/authority.js). They ride the broad settings fact (pricebook.settings.set), which many
   automated paths write too — so the PIN is asked only of a settings fact that SETS one of them, never of the rest */
const SAVED_ADDRESS_KEYS = ['accountantEmail', 'taxEmail', 'payrollCc'];
/* @permission @settings @email — §1038: does this settings payload set a saved accountant, sales-tax or payroll address (any value, blank too — a blank clears it)? */
function setsSavedAddress(p) { return !!p && typeof p === 'object' && SAVED_ADDRESS_KEYS.some(function (k) { return p[k] != null; }); }
/* §1094 (the security review's follow-up, 12/12 — owner: "let's do everything we can to secure our system"): the rest of the shop's settings that
   change money, prices, numbering, billing, tax, texting, printing or how bags rack rode the broad settings fact with no rule. Each key now names what the screen that
   writes it asks, no stricter: Admin → Stores & rules, its lists, its texting / card fee / support link blocks and Printing ask the "settings" right
   (station/app.js admMay 'settings', ssKit, ADM_SUBS printing); the new-tag charge's ⚡ box (hslFree) is Upcharges' "prices" right; the order
   numbering switch is the owner's (adm-numbering); the hub's own claims (the month auto-billed, the tax filed, the route reminder's week, the day's
   uncollected run) are written by no tablet, so only an owner may; the statement run's record comes from Money owed (reports or customers); the
   route list from the Route screen (any person on it). A key not named here (the bay voice, the day's auto-close claim) is no privileged setting */
const SETTINGS_RIGHTS = { splitSize: 'settings', washFoldCents: 'settings', acctHoldDays: 'settings', rackMode: 'settings', promiseDays: 'settings', billingDay: 'settings',
  storagePct: 'settings', washFoldLoadCents: 'settings', stainSeconds: 'settings', rushDays: 'settings', reminderDays: 'settings', storageDays: 'settings', autoClose: 'settings',
  holidays: 'settings', prefLists: 'settings', sms: 'settings', cardFee: 'settings', supportUrl: 'settings', print: 'settings', bibleVerse: 'settings', hslFree: 'prices',
  numbering: 'owner', autoBillMonth: 'owner', taxFiled: 'owner', routeRemindFor: 'owner', uncollectedRunFor: 'owner', statementRun: 'reports|customers', routes: '' };
/* §1094: the two written outside Admin (Money owed, the Route screen — opened in a 12-hour driver's stay with no PIN typed) need their person only, no PIN pass */
const SETTINGS_PINLESS = ['statementRun', 'routes'];
/* @permission @settings @hub — §1094: the privileged settings a settings payload sets, as [{key, right}] (right: an ability, 'owner', 'a|b' for either, '' for any active person); [] for none */
function settingsRuled(p) { return (!!p && typeof p === 'object') ? Object.keys(SETTINGS_RIGHTS).filter(function (k) { return p[k] != null; }).map(function (k) { return { key: k, right: SETTINGS_RIGHTS[k] }; }) : []; }
/* @permission @settings @hub — §1094: does this settings payload set one that travels with the PIN pass Admin's own PIN earned (every privileged key but the two written outside Admin)? */
function settingsPinChecked(p) { return settingsRuled(p).some(function (r) { return SETTINGS_PINLESS.indexOf(r.key) < 0; }); }
/* §1094 skeptic round 2 (12/12): a ticket moved to another customer (order.set {set: {custId}}) — its only station writers, 👤 Change customer (the
   "customers" right's PIN) and 🔀 Merge (the owner's PIN), already ask a PIN, so the move now travels with that PIN's pass (hub/authority.js custMoveRule) */
/* @permission @order @customer — §1094 skeptic round 2: does this order.set payload move the ticket to another customer (it sets custId)? */
function setsTicketCustomer(p) { return !!p && typeof p === 'object' && !!p.set && typeof p.set === 'object' && Object.prototype.hasOwnProperty.call(p.set, 'custId'); }
/* @permission @hub @employee — the PIN double check's one question, asked by the hub (hub/authority.js) and by the tablet that sends the passes
   (station/app.js grantsFor): a PIN_CHECKED fact type, or (§1038) a settings fact that sets a saved address, or (§1094) one that sets a privileged setting Admin writes,
   or (§1094 skeptic round 2) an order.set that moves a ticket to another customer */
function pinChecked(type, payload) { return PIN_CHECKED.indexOf(type) >= 0 || (type === 'pricebook.settings.set' && (setsSavedAddress(payload) || settingsPinChecked(payload))) || (type === 'order.set' && setsTicketCustomer(payload)); }   /* §1071 fix round 1 (12/2): a cash rounding is PIN-checked as any correction — the hub never asks it of one tied to its own cash sale (hub/authority.js roundingWhy admits that before the PIN is asked); one that is not is the owner's write-off */

module.exports = {
  PIN_CHECKED: PIN_CHECKED, SAVED_ADDRESS_KEYS: SAVED_ADDRESS_KEYS, setsSavedAddress: setsSavedAddress, pinChecked: pinChecked,
  SETTINGS_RIGHTS: SETTINGS_RIGHTS, settingsRuled: settingsRuled, settingsPinChecked: settingsPinChecked,   /* §1094 */
  setsTicketCustomer: setsTicketCustomer,   /* §1094 skeptic round 2 */
  ROLE_PERMS: ROLE_PERMS, ABILITIES: ABILITIES, ABILITY_KEYS: ABILITY_KEYS, ROLES: ROLES, addAbility: addAbility, abilitiesFrom: abilitiesFrom, PIN_ITER: PIN_ITER,
  PIN_ITER_NOW: PIN_ITER_NOW, PIN_ITER_MAX: PIN_ITER_MAX, pinIter: pinIter, pinStale: pinStale, PIN_GUARD: PIN_GUARD, pinLockLeft: pinLockLeft, pinGuardWrong: pinGuardWrong,   /* E65 */
  rolePerms: rolePerms, can: can, isOwner: isOwner,
  pinText: pinText, pinValid: pinValid, pinHash: pinHash, pinHashSync: pinHashSync, newSalt: newSalt, pinRecord: pinRecord, pinRecordSync: pinRecordSync, hasPin: hasPin,
  empByPin: empByPin, empByPinSync: empByPinSync, pinTaken: pinTaken, employeeSaveCheck: employeeSaveCheck
};

});
def("hub/buildwatch.js", {}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* ============================================================================
 * WHICH TABLET RUNS OLD SOFTWARE — v1's own build verdict from markPushingDevice, VERBATIM (2026-09-25, batch `sync`: S19)
 * ----------------------------------------------------------------------------
 * Every function inside kit() is v1's own, copied by a script (never retyped) from hub-server.js:
 *   buildVerdict 3676-3688 (inline)
 * @sync @startup @hub — every tablet's build judged against the one the hub serves, with v1's 45 minutes' grace to update itself
 * v1 marks each station on every push (hub-server.js markPushingDevice): behind the served build is NORMAL for a while after a
 * deploy (stations update only when free), so the alarm waits 45 minutes (behindSince) before calling one OLD, says why
 * ('stuck on … for N min — hub is serving …', or 'it never reports a build (too old to)'), and shows 'updating…' meanwhile
 * (updatingSince). v2's hub runs it on every pull (hub/hub.js buildNote); the Devices list and the owner's Home alarm read it.
 * kit(env) needs Date (the hub's clock: Date.now()).
 * ========================================================================== */
function kit(env) {
  var Date = env.Date || global.Date;
/* @sync @startup @hub — one station's verdict: behind the served build for 45 minutes (or never saying its build) is OLD, with why; meanwhile 'updating'. */
function buildVerdict(d, rev, missing){
      const GRACE = 45 * 60 * 1000;                       // 45 min of auto-update grace before we call it stale
      if (d.appRev && d.appRev === rev) { delete d.behindSince; }
      else if (!d.behindSince) { d.behindSince = Date.now(); }
      const behindFor = d.behindSince ? (Date.now() - d.behindSince) : 0;
      const why = [];
      if (missing.length) why.push('its push carried no ' + missing.join('/') + ' — that code predates the feature');
      if (!d.appRev)      why.push('it never reports a build (too old to)');
      else if (d.appRev !== rev && behindFor > GRACE)
        why.push('stuck on ' + d.appRev + ' for ' + Math.round(behindFor / 60000) + ' min — hub is serving ' + rev + ', so auto-update is not taking');
      if (why.length) { d.oldBuild = true; d.oldBuildWhy = why.join('; '); d.oldBuildAt = Date.now(); }
      else { delete d.oldBuild; delete d.oldBuildWhy; delete d.oldBuildAt; }
      // informational only — the Devices tab shows "updating…", nothing alarms
      if (d.appRev && d.appRev !== rev) d.updatingSince = d.behindSince; else delete d.updatingSince;
}
  return { buildVerdict: buildVerdict };
}
/*ADAPTER*/
module.exports = { kit: kit };

});
def("hub/hub.js", {"crypto":"=crypto","../core/registry":"core/registry.js","../core/event":"core/event.js","../core/incfold":"core/incfold.js","./projections":"hub/projections.js","./buildwatch":"hub/buildwatch.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* ============================================================================
 * HUB — the ONE authority. "A hub watching all."
 * @hub @sync @fact @permission — the one authority: enrols devices, admits each fact once from the station it names, orders it, saves before it answers, and treats an unreadable store as damage
 * ----------------------------------------------------------------------------
 * (2026-09-22) The hub decides; stations propose. It:
 *   · ENROLLS DEVICES: an operator enrolls a device as a station and the hub
 *     hands back a secret ACCESS TOKEN (only its sha-256 is kept). Enrolling a
 *     station again — a replacement tablet — revokes the old device's token.
 *     Revoking a station (a sold or lost tablet) ends its access; its facts
 *     stay served. A clone of a tablet is simply that tablet: its facts carry
 *     unique ids and are admitted once each, and revoking the token ends both.
 *   · ADMITS a fact only from a device enrolled AS THAT FACT'S STATION, only
 *     when its content matches its hash, its type is registered and its payload
 *     is valid. A device writes only as itself; nobody relays for anybody.
 *   · IS THE IDEMPOTENCY KEY'S KEEPER: the same id with the same hash is a
 *     retry and gets the same position back; a different fact under a held id
 *     is refused and alerted. Nothing is ever admitted twice.
 *   · ORDERS: every admitted fact gets the next position; stations learn by
 *     cursor (pull), and a station that names another epoch starts from zero.
 *   · IS DURABLE BEFORE IT SPEAKS: a fact is echoed only after the store took
 *     the write; a failed save undoes exactly what this receive staged and
 *     answers "retry". Alerts are saved before anyone is told.
 *   · TREATS A STORE IT CANNOT READ AS DAMAGE, not absence: it witnesses
 *     nothing and never overwrites it. A damaged or partial store takes a NEW
 *     epoch, so every station re-offers what it holds.
 * What it no longer does (retired 9/22, in git): per-station signing keys,
 * key pins and rotations, receipt numbers and gap refusals, carried relays,
 * twin-hub detection by writer nonce. Two hub processes on one store is the
 * database's job: hub/sqlite-store.js holds an exclusive lock on its file (2026-09-23).
 * ========================================================================== */
const crypto = require('crypto');
const registry = require('../core/registry');
const ev = require('../core/event');
const incfold = require('../core/incfold');
const projections = require('./projections');   /* 10/18 (enterprise batch 2): the one read model — every reader's view of an aggregate, and the conflict check's follower, held once */
/* @hub @fold — 10/17: THE HUB'S FOLLOWERS KEEP ONE CHECKPOINT, NOT SIX. A follower keeps up to KEEP (6) whole copies of its aggregate's state
   so a late fact replays from a recent one — right for a tablet, wrong for the hub's conflict check, which holds its followers for the life of
   the process: measured on a busy shop's history, the orders follower held 47 MB at 6 checkpoints and 14 MB at one, customers 14 MB
   and 5 MB. With the shop's other followers and folds, a hub a shop-day old held ~258 MB
   — more than a small server should spend. With one, a fact up to ~1,000 places late still replays from it; one older (a tablet
   back after days offline) folds that aggregate from the start once (orders ~1.2 s) and the answer is the same. */
const HUB_FOLLOW = { keep: 1 };
/* 9/26 (core/incfold.js): a conflict check that is exactly its fold's notes — detectConflicts(x) { return fold(x).notes; } — is
   followed one fact at a time when its aggregate carries inc; any other check is called whole, as it always was */
const NOTES_ONLY = /^function\s*[\w$]*\s*\(\s*([\w$]+)\s*\)\s*\{\s*return\s+fold\(\s*\1\s*\)\.notes;?\s*\}$/;

const MAX_BUNDLE_IN = 1000;                                       // facts per receive; a station sends 200 at a time
const PULL_MAX = 1000;                                            // facts per pull answer; the station loops on `more`
/* E14 / E82 (9/25): the hub keeps the newest ALERT_KEEP alerts in memory and in each save; the store keeps every alert as a
   row, never deleted (hub/sqlite-store.js), and a kept key still stops a repeat. A stranger's knock (a device this hub never
   enrolled) is one counted alert, saved and told at most once per STRANGER_EVERY_MS. */
const ALERT_KEEP = 1000;
const STRANGER_EVERY_MS = 60000;
/* E63 (9/25 — v2's own guard; v1 keeps one database blob): a fact is at most FACT_MAX bytes as it travels (its JSON), and a
   pull answer stops adding facts once it holds PULL_BYTES (always at least one fact), so one tablet can neither grow the store
   by megabytes a fact nor make a fresh pull too large to send. The largest fact the proofs make is under 2 KB; a whole rack's
   inventory scan is well under the cap. Each can be lowered for a proof (opts.factMax, opts.pullBytes). */
const FACT_MAX = 256 * 1024;
const PULL_BYTES = 2 * 1024 * 1024;
const RESCUE_MS = 24 * 3600 * 1000;                               /* E38: how long a replaced tablet may hand in its offline work */
const CLOCK_SKEW_MS = 5 * 60 * 1000;                              /* v1 hub-server CLOCK_SKEW_MS: a stamp more than 5 minutes ahead of the hub is not trusted */
/* @hub — a deep copy through JSON, so an answer never shares an object with the hub's own state */
function clone(o) { return JSON.parse(JSON.stringify(o)); }
/* @sync @clock — how far, in words a person reads on an alert or a tablet ("20.0 hours") */
function howFar(ms) { const a = Math.abs(Number(ms) || 0); return a >= 86400000 ? (a / 86400000).toFixed(1) + ' days' : a >= 3600000 ? (a / 3600000).toFixed(1) + ' hours' : Math.round(a / 60000) + ' minutes'; }
/* @hub @sync — a new identity for the hub's record (time and random), so every station reads from zero and re-offers what it holds */
function newEpoch() { return 'hub-' + Date.now().toString(36) + '-' + crypto.randomBytes(4).toString('hex'); }
/* @hub @permission — a device token's sha-256; the hub keeps only this, never the token itself */
function tokenHash(t) { return crypto.createHash('sha256').update(String(t), 'utf8').digest('hex'); }
/* @hub @fact — freeze a fact and everything inside it (an admitted fact never changes) */
function deepFreeze(o) { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.keys(o).forEach(function (k) { deepFreeze(o[k]); }); } return o; }
/* @hub @station — a station id the hub accepts: non-empty text up to 64 characters, never a slash */
function goodStationId(s) { return typeof s === 'string' && s.length > 0 && s.length <= 64 && s.indexOf('/') < 0; }

/* @hub @sync @storage — the one authority: admits a fact, gives it a position, saves before it witnesses; keeps devices, cursors and alerts;
   judges who may write a privileged fact (E30), refuses an oversized one (E63), counts strangers as one alert (E32); says at once
   when its store refuses a write (E10), and retrySave() tries the store again with nothing new (E20) */
function makeHub(opts) {
  opts = opts || {};
  const notify = opts.notify || function () {};
  const hubNow = opts.now || Date.now;
  const persist = opts.persist || null;
  const authority = typeof opts.authority === 'function' ? opts.authority : null;   // E30: who may write a privileged fact (hub/authority.js judgeFor)
  let epoch = opts.epoch || null;
  const master = [], byId = new Map();
  let head = 0;
  const devices = new Map();                                      // tokenHash -> { station, at, by, revoked: null | ms }
  const cursors = new Map();                                      // station -> { cursor, at, refused, refusedLast }
  const alerts = [], alertKeys = new Set(), warnings = [];
  let persistError = null, storeUnreadable = null, quarantinedRows = 0;
  let stranger = null, strangerToldAt = 0;                          // the one 'unknown-device' alert, and when it was last saved and told
  const factMax = opts.factMax > 0 ? opts.factMax : FACT_MAX, pullBytes = opts.pullBytes > 0 ? opts.pullBytes : PULL_BYTES;   /* E63 */
  const sizes = new WeakMap();
  /* @hub @sync — E63: a fact's size as it travels (its JSON, in bytes), counted once per fact and remembered */
  function bytesOf(e) { let n = sizes.get(e); if (n == null) { n = Buffer.byteLength(JSON.stringify(e), 'utf8'); sizes.set(e, n); } return n; }
  const byAgg = new Map(), aggPos = new Map();                    /* each aggregate's facts (the master's own objects) and its newest position — so a conflict check never filters every fact, and a reader can tell whether ITS aggregate moved */
  /* 9/26: a followed conflict check reads only the facts filed since the last. 10/18 (enterprise batch 2): its follower is the read model's
     (hub/projections.js) — ONE follower per aggregate, which the conflict check and every reader's view(agg) share: a stable {size, since}
     over the aggregate's byAgg list, stepped by a follower with one checkpoint (HUB_FOLLOW) */
  const proj = projections.projectionsFor({ log: function (agg) { return { size: function () { const l = byAgg.get(agg); return l ? l.length : 0; }, since: function (n) { const l = byAgg.get(agg); return l ? l.slice(n) : []; } }; },
    follower: function (def, agg) { return incfold.follower(def.inc, agg, HUB_FOLLOW); }, head: function (agg) { return aggPos.get(agg) || 0; }, headAll: function () { return head; }, all: function () { return facts(); }, freeze: function () { freezeAll(); } });
  const readers = opts.sharedViews !== false ? { live: proj.live, view: proj.view, state: proj.state } : null;   /* 10/25 (§970): what the authority may read — the shared follower and views, never a copy (a proof's hub with sharedViews:false is not judged on them) · §1094: and a follower's own state (is a ticket id held — no view worked out) */
  let frozenUpTo = 0, conflictTimer = null, lastCheckMs = 0; const conflictPending = new Set();
  let countedUpTo = 0; const perStation = new Map();   /* §1088 (owner 12/9, "the watch just needs to look for deltas"): how many facts each station sent, counted as far as countedUpTo — each look adds only what came in since */
  const conflictDelayMs = (Number(opts.conflictDelayMs) > 0) ? Number(opts.conflictDelayMs) : 0;   /* 0: checked before the receive answers (every proof); the server passes a delay (audit E56) */

  /* ---- the store: one synchronous snapshot, believed only when save() returned ---- */
  /* @hub @storage — the whole state the hub saves: epoch, head, the facts, devices, cursors, alerts and their keys */
  function snapshot() {
    return { epoch: epoch, head: head, master: master, devices: Array.from(devices.entries()), cursors: Array.from(cursors.entries()), alerts: alerts, alertKeys: Array.from(alertKeys) };
  }
  /* @hub @storage — one save of the hub's whole state; a refusal is kept in persistError (save() below says it out loud); only the
     newest ALERT_KEEP alerts stay in memory (E14) */
  function saveOnce() {
    if (alerts.length > ALERT_KEEP) alerts.splice(0, alerts.length - ALERT_KEEP);   /* E14: the oldest leave memory; the store keeps their rows */
    if (!(persist && typeof persist.save === 'function')) return true;
    if (storeUnreadable) return false;
    try {
      const res = persist.save(snapshot());
      if (res && typeof res.then === 'function') { persistError = 'persist.save returned a Promise — the hub needs a SYNCHRONOUS store; durability before witness cannot wait on a callback'; return false; }
      if (res === false) { persistError = 'persist.save returned false'; return false; }
      persistError = null; return true;
    } catch (err) { persistError = String((err && err.message) || err); return false; }
  }
  let persistSince = null;
  /* @hub @storage @error — E10 (9/25): every save goes through here. The FIRST refused save is said at once — console.error, and
     one alert told straight to notify, because the store cannot keep an alert now (a full disk); the hub's server keeps it in
     its own list and the health answer fails. When the store takes writes again, that is told too. */
  function save() {
    const ok = saveOnce();
    if (!ok && persistError && persistSince == null) { persistSince = hubNow(); try { console.error('  ⛔ the hub store refused a write: ' + persistError); } catch (e) {}
      try { notify({ key: 'store-refusing:' + persistSince, kind: 'store-refusing', ts: persistSince, note: 'The hub could not save (' + persistError + '). The tablets keep their own work and retry, but nothing reaches the other counters and the hub\'s automatic work waits until the store takes writes again. Check the disk.' }); } catch (e) {} }
    else if (ok && persistSince != null) { const was = persistSince; persistSince = null; try { notify({ key: 'store-recovered:' + hubNow(), kind: 'store-recovered', ts: hubNow(), note: 'The hub store takes writes again (it refused them from ' + new Date(was).toISOString() + ').' }); } catch (e) {} }
    return ok;
  }
  /* @hub @storage — E20 (9/25): after a refused save, try the store again with what the hub already holds (nothing new): true
     once it takes the write, which clears persistError — so a job that waits on the store learns it recovered */
  function retrySave() { if (storeUnreadable) return false; if (!persistError) return true; return save(); }
  /* alerts are staged, saved, THEN told — an alert the store refused is not announced (it is raised again next time) */
  /* @hub @error — each alert told out as a copy; a listener that throws never stops the rest */
  function tell(list) { list.forEach(function (a) { try { notify(clone(a)); } catch (e) {} }); }
  /* @hub @error — stages an alert once: a key already raised or already staged is not staged again */
  function stageAlert(stage, a) { if (alertKeys.has(a.key) || stage.some(function (x) { return x.key === a.key; })) return; stage.push(Object.assign({ ts: hubNow() }, a)); }
  /* @hub @error — staged alerts join the kept list, and their keys stop a repeat */
  function applyAlerts(stage) { stage.forEach(function (a) { alertKeys.add(a.key); alerts.push(a); }); }
  /* @hub @error — staged alerts taken back out when the save that should have kept them failed */
  function unapplyAlerts(stage) { stage.forEach(function (a) { alertKeys.delete(a.key); const i = alerts.indexOf(a); if (i >= 0) alerts.splice(i, 1); }); }
  /* @hub @error — one alert staged, saved, then told; if the save fails it is taken back and never announced (it is raised again next time) */
  function raise(a) { const st = []; stageAlert(st, a); if (!st.length) return; applyAlerts(st); if (save()) tell(st); else unapplyAlerts(st); }

  (function load() {
    if (!(persist && typeof persist.load === 'function')) return;
    let st;
    try { st = persist.load(); }
    catch (e) { storeUnreadable = 'the hub store could not be read (' + String((e && e.message) || e) + ')'; alerts.push({ key: 'store-unreadable', kind: 'store-unreadable', ts: hubNow(), note: storeUnreadable + ' — this hub witnesses nothing and overwrites nothing until an operator restores it.' }); alertKeys.add('store-unreadable'); return; }
    if (st == null) return;                                                        // a new store
    if (typeof st !== 'object' || Array.isArray(st)) { storeUnreadable = 'the hub store is not a snapshot'; alerts.push({ key: 'store-unreadable', kind: 'store-unreadable', ts: hubNow(), note: storeUnreadable + ' — witnessing nothing; nothing was overwritten.' }); alertKeys.add('store-unreadable'); return; }
    let consistent = true, maxPos = 0;
    epoch = (typeof st.epoch === 'string' && st.epoch) ? st.epoch : epoch;
    (Array.isArray(st.master) ? st.master : []).forEach(function (e) {
      const pos = e ? Number(e.pos) : NaN;                                         // a DB adapter's BIGINT-as-string is coerced; a mark that is not a position is damage
      if (!e || !ev.verify(e) || byId.has(e.id) || !Number.isInteger(pos) || pos < 1) { quarantinedRows++; consistent = false; return; }
      e.pos = pos; e.epoch = epoch; master.push(e); byId.set(e.id, e); if (pos > maxPos) maxPos = pos;
    });
    master.sort(function (a, b) { return a.pos - b.pos; });
    master.forEach(fileByAgg);
    if ((Number(st.head) || 0) !== maxPos || new Set(master.map(function (e) { return e.pos; })).size !== master.length) consistent = false;
    head = maxPos;
    (Array.isArray(st.devices) ? st.devices : []).forEach(function (p) { if (Array.isArray(p) && typeof p[0] === 'string' && p[1] && goodStationId(p[1].station)) devices.set(p[0], { station: p[1].station, at: Number(p[1].at) || 0, by: p[1].by || null, revoked: p[1].revoked || null, rescue: p[1].rescue ? true : undefined, until: Number(p[1].until) || undefined }); });   /* rescue · until: E38 */
    (Array.isArray(st.alerts) ? st.alerts : []).forEach(function (a) { if (a && typeof a.key === 'string') alerts.push(a); });
    (Array.isArray(st.alertKeys) ? st.alertKeys : []).forEach(function (k) { if (typeof k === 'string') alertKeys.add(k); });
    if (consistent) (Array.isArray(st.cursors) ? st.cursors : []).forEach(function (p) { if (Array.isArray(p) && typeof p[0] === 'string' && p[1]) cursors.set(p[0], p[1]); });   // cursors mean nothing under a new epoch
    if (!consistent) {
      const old = epoch; epoch = newEpoch(); master.forEach(function (e) { e.epoch = epoch; });
      alerts.push({ key: 'store-inconsistent:' + epoch, kind: 'store-inconsistent', ts: hubNow(), note: 'The hub store was damaged or partial (' + quarantinedRows + ' row(s) quarantined). This hub took a new identity (' + epoch + ', was ' + old + ') so every station re-offers what it holds; nothing is lost that any station still has.' }); alertKeys.add('store-inconsistent:' + epoch);
    }
  })();
  stranger = alerts.filter(function (a) { return a.key === 'unknown-device'; })[0] || null;
  if (!epoch && !storeUnreadable) epoch = newEpoch();
  if (!storeUnreadable && !save() && persist) warnings.push('the store refused the first save: ' + persistError);
  tell(alerts.filter(function (a) { return a.key === 'store-unreadable' || String(a.key).indexOf('store-inconsistent:') === 0; }));

  /* ---- devices ---- */
  /* @hub @station @identity — the live devices enrolled as one station: not revoked, and a rescue device only while its window is open */
  function activeDevices(station) { const out = []; devices.forEach(function (d, h) { if (d.station === station && !d.revoked && !rescueOver(d)) out.push(h); }); return out; }
  /* @sync @station @identity — a replaced tablet's hand-in window (E38) is over: it counts as retired */
  function rescueOver(d) { return !!(d && d.until && hubNow() > d.until); }
  /* an OPERATOR enrolls a device as `station`; returns the access token (shown once, kept only as a hash). A second
     enrollment of the same station is a replacement device: the old token is revoked in the same save. */
  /* @hub @station @identity @permission — an operator makes a device this station: a fresh token shown once and kept only as a hash; a second enrolment replaces the old device (a rescue one revokes nobody and ends by itself); nothing if the save fails */
  function enroll(station, meta) {
    if (!goodStationId(station)) throw new Error('enroll: a station id is a non-empty string without "/"');
    if (storeUnreadable) return null;
    const token = crypto.randomBytes(24).toString('hex'), h = tokenHash(token), now = hubNow();
    const rescue = !!(meta && meta.rescue);   /* E38: a RESCUE enrolment lets a replaced tablet hand in its offline work — it revokes nobody, and ends by itself */
    const replaced = rescue ? [] : activeDevices(station);
    replaced.forEach(function (x) { devices.get(x).revoked = now; });
    devices.set(h, rescue ? { station: station, at: now, by: (meta && meta.by) || null, revoked: null, rescue: true, until: now + RESCUE_MS } : { station: station, at: now, by: (meta && meta.by) || null, revoked: null });
    if (!save()) { devices.delete(h); replaced.forEach(function (x) { devices.get(x).revoked = null; }); return null; }
    return token;
  }
  /* an OPERATOR ends a station's access (a sold, lost or retired tablet). Its facts stay served. Idempotent. */
  /* @hub @station @identity @permission — an operator ends a station's access (a sold or lost tablet), its facts still served; nothing changes if the save fails */
  function revoke(station) {
    const live = activeDevices(station); if (!live.length) return 0;
    const now = hubNow(); live.forEach(function (x) { devices.get(x).revoked = now; });
    if (!save()) { live.forEach(function (x) { devices.get(x).revoked = null; }); return 0; }
    return live.length;
  }
  /* @hub @station @identity — whether any live device is enrolled as this station */
  function enrolled(station) { return activeDevices(station).length > 0; }
  /* a tablet's ORDER-NUMBER BAND (v1 stationBand, owner 9/10): its place among the tablets that take orders, by first
     enrolment — 1..9, never shared, kept across a re-enrolment (a revoked device is remembered, never deleted). The
     copy from v1 and the hub's own services take no orders and take no band. 0 = none left: the numbers come from the scan. */
  const NO_BAND = ['v1-shadow', 'hub-services'];
  /* @hub @station @order — a station that takes no order-number band: the hub's own two, and an operator's scripting identity (a name
     starting "scriptdesk"): it records data fixes, never an order */
  const noBand = function (station) { return NO_BAND.indexOf(station) >= 0 || /^scriptdesk/i.test(String(station || '')); };
  /* @hub @station @order — a tablet's order-number band, 1 to 9 by first enrolment and kept across a re-enrolment; 0 when none is left or the station takes no orders */
  function bandOf(station) {
    const first = new Map(); devices.forEach(function (d) { if (noBand(d.station)) return; const t = first.get(d.station); if (t == null || d.at < t) first.set(d.station, d.at); });
    const order = Array.from(first.entries()).sort(function (a, b) { return (a[1] - b[1]) || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0); }).map(function (x) { return x[0]; });
    const i = order.indexOf(station); return i >= 0 && i < 9 ? i + 1 : 0;
  }
  /* @hub @identity @permission — the enrolled device a token belongs to, found by its hash; null for anything else */
  function deviceOf(token) { return (typeof token === 'string' && token) ? (devices.get(tokenHash(token)) || null) : null; }
  /* @hub @identity @permission — THE ONE DEVICE CHECK (10/18, enterprise batch 1 — security): the device a token belongs to when it is
     allowed in — enrolled, not revoked, and (a rescue key) its hand-in window not over; else null. Every door that asks "is this
     device allowed" asks this (hub/server.js, links, mint, setup codes, the address lookup); before, most asked only "enrolled and
     not revoked", so a rescue key past its window still opened them. A door may refuse more (a rescue key mints no numbers).
     §1091 (a security review): and NEVER a rescue key, inside its window or not —
     a rescue key only hands in its replaced station's records (handInDevice, below); before, it opened every door a tablet's own
     key opens (the texts, e-mail, the card actions, a customer hold, the alerts, the card log) for its 24 hours. */
  function allowedDevice(token) { const d = deviceOf(token); return (d && !d.revoked && !rescueOver(d) && !d.rescue) ? d : null; }
  /* @hub @identity @permission @sync — §1091 THE HAND-IN CHECK: a device allowed in (allowedDevice), or a rescue key while its hand-in
     window is open (E38); else null. Only the hand-in's own doors ask it: sending and reading facts (receive and pull, through
     accessRefusal), the body-size door in front of them, the pull's band and store, the status card that says how long it has, and the
     PIN pass a held privileged fact needs (hub/server.js, the doors marked rescue: true). */
  function handInDevice(token) { const d = deviceOf(token); return (d && !d.revoked && !rescueOver(d)) ? d : null; }
  /* @hub @station @identity — §1099 skeptic (12/21): may the hub act, now, on a fact a station handed in at `hubAt` (the hub's clock)? Its
     devices tell: none of that station's keys revoked since (a stolen tablet, revoked, stops its handed-in waiting texts), no rescue key of it
     open at that moment (a hand-in-only key's facts never send — §1091), and a live key of it now. The hub cannot tell which key carried a
     fact, so a rescue window or a revocation after it refuses every fact of that station in it: the safe side, said in red. */
  function stationTrust(station, hubAt) {
    const at = +hubAt || 0; let live = false, revokedSince = false, rescueAt = false;
    devices.forEach(function (d) { if (!d || d.station !== station) return;
      if (d.rescue) { if (at && at >= (+d.at || 0) && at <= (+d.until || 0) && !(d.revoked && d.revoked <= at)) rescueAt = true;   /* fix round 2 (12/21): a rescue key revoked before it (the tablet connected properly) was not open */ if (d.revoked && d.revoked >= at) revokedSince = true; return; }
      if (d.revoked) { if (!at || d.revoked >= at) revokedSince = true; } else live = true; });
    return { live: live, revokedSince: revokedSince, rescueAt: rescueAt };
  }
  const deviceNo = new WeakMap(); let devicesNumbered = 0;   /* each enrolled device a number of its own while this hub runs — never anything made from its key */
  /* @hub @identity @watchdog — WHO IS CALLING, for the tablets' watch only (hub/tabletfaults.js, 10/18 batch 2) and NEVER a door — a door asks
     allowedDevice: the station a key was enrolled as, a number for THIS device (an old tablet replaced but still switched on is another
     device under the same name) and whether its key is allowed in now; null for a key this hub never issued */
  function callerOf(token) { const d = deviceOf(token); if (!d) return null; if (!deviceNo.has(d)) deviceNo.set(d, ++devicesNumbered); return { station: d.station, device: d.station + '#' + deviceNo.get(d), allowed: !d.revoked && !rescueOver(d) }; }
  /* @hub @permission — why this device may not send, or null: the store unreadable, a device never enrolled (one counted stranger alert, E32), a revoked one */
  function accessRefusal(dev, token, claimed) {
    if (storeUnreadable) return 'the hub cannot read its store — nothing is witnessed until an operator restores it';
    if (!dev) { strangerKnocked(claimed, token); return 'this device is not enrolled at the hub (no valid access token) — an operator enrolls it'; }
    if (rescueOver(dev)) return 'this tablet\'s time to hand in its offline work is over — an operator gives it another reconnect code, or retires it';
    if (dev.revoked) { raise({ key: 'revoked-use:' + dev.station, kind: 'revoked-use', station: dev.station, note: 'A device whose access to station "' + dev.station + '" was revoked tried to send. Nothing was admitted.' }); return 'this device\'s access to station "' + dev.station + '" was revoked — an operator enrolls a replacement'; }
    return null;
  }
  /* @hub @permission — a device this hub never enrolled knocked (E32 / E14, 9/25): ONE alert, 'unknown-device', counted — never
     one per station name the caller made up. The first knock is saved and told; later ones only count, and are saved and told
     at most once per STRANGER_EVERY_MS, so a flood of strangers costs the hub a counter, not a write per request. */
  function strangerKnocked(claimed, token) {
    const now = hubNow(), name = goodStationId(claimed) ? claimed.replace(/[\u0000-\u001f\u007f]/g, '?') : '?', first = !stranger;
    if (first) { stranger = { key: 'unknown-device', kind: 'unknown-device', ts: now, station: null, n: 0, firstAt: now }; alertKeys.add(stranger.key); }
    stranger.n++; stranger.lastAt = now; stranger.lastName = name;
    stranger.note = stranger.n + ' call(s) from devices this hub never enrolled (the last called itself "' + name + '" and presented ' + (token ? 'an access token this hub never issued' : 'no access token') + '). Nothing any of them sent was admitted. An operator enrolls a new device.';
    if (!first && now - strangerToldAt < STRANGER_EVERY_MS) return;
    strangerToldAt = now;
    const i = alerts.indexOf(stranger); if (i < 0 || i !== alerts.length - 1) { if (i >= 0) alerts.splice(i, 1); alerts.push(stranger); }   // the newest news
    if (save()) tell([stranger]);
  }
  /* @hub @sync @error — E63: a fact larger than factMax is refused at the door — never stored, never served — and makes ONE
     'too-large' alert per tablet (a tablet can make up type names; the key never carries one). The station holds it and says
     so. Facts already in the store are never judged again (a fact is forever); the pull budget below still serves them. */
  function tooLarge(e, station) {
    const n = Buffer.byteLength(JSON.stringify(e), 'utf8'); if (n <= factMax) return null;
    const what = String(e.type).slice(0, 60), kb = Math.round(factMax / 1024);
    return { reason: 'too large: a fact is at most ' + kb + ' KB and this ' + what + ' is ' + Math.ceil(n / 1024) + ' KB — held on the station, never admitted',
      alert: { key: 'too-large:' + station, kind: 'too-large', station: station, note: 'Station ' + station + ' sent a ' + what + ' of ' + Math.ceil(n / 1024) + ' KB; a fact is at most ' + kb + ' KB. Refused and held on that tablet. A tablet that keeps sending these is broken or not ours: check it, or revoke it.' } };
  }
  /* @hub @sync — E63: the facts one pull answer carries, from master[i]: at most `max`, and no more once PULL_BYTES is reached
     (the first fact always goes, however large, so a station never stalls) */
  function pullSlice(i, max) {
    const out = []; let bytes = 0;
    for (let j = i; j < master.length && out.length < max; j++) { const n = bytesOf(master[j]); if (out.length && bytes + n > pullBytes) break; bytes += n; out.push(clone(master[j])); }
    return out;
  }
  /* @sync @station @admin — a replaced (revoked) tablet that still tries to send: how many facts it holds, kept per station so Admin →
     Devices says so (E38) — its offline work is not lost, it is waiting for a rescue enrolment. Saved only when the number moves. */
  function stranded(dev, b) {
    if (!dev || !(dev.revoked || rescueOver(dev)) || !Array.isArray(b.events)) return;
    const c = cursors.get(dev.station) || { cursor: 0, at: 0, refused: 0, refusedLast: 0 };
    if (c.strandedOwes === b.events.length && !!c.strandedMore === !!b.more) return;
    c.strandedOwes = b.events.length; c.strandedMore = !!b.more; c.strandedAt = hubNow(); cursors.set(dev.station, c); save();
  }
  /* @hub @sync — counts a station's refused facts, the total and the last batch, for Admin → Devices */
  function countRefused(station, n) { const c = cursors.get(station) || { cursor: 0, at: 0, refused: 0, refusedLast: 0 }; c.refused = (c.refused || 0) + n; c.refusedLast = n; cursors.set(station, c); }
  /* ---- THE TABLETS' CLOCKS (E35, batch `sync` 9/25 — v1 stampSanitize / CLOCK_SKEW_MS, for facts that cannot be re-stamped) ---- */
  const clockSkewMs = (opts.clockSkewMs > 0) ? opts.clockSkewMs : CLOCK_SKEW_MS;
  /* @sync @clock — the hub's day an alert is keyed by (a wrong clock is told once a day, not once a sync) */
  function dayOf(ms) { try { return new Date(ms).toISOString().slice(0, 10); } catch (e) { return '?'; } }
  /* @sync @clock — a fact dated more than v1's 5 minutes past the hub's own clock is not admitted: its stamp would outrank every
     real later edit and file its money on a day that has not come. It stays on the tablet, owed and never lost, until that time. */
  function aheadOf(e, now) { const a = Math.max(Number(e.hlc && e.hlc.t) || 0, Number(e.at) || 0) - now; return a > clockSkewMs ? a : 0; }
  /* @sync @clock @station — what a tablet's clock read when it sent (its bundle's or pull's sentAt) against the hub's: kept per
     station for Admin → Devices, and an alert naming the station once a day while it is off by more than 5 minutes either way */
  function noteClock(stage, station, sentAt, now) {
    if (typeof sentAt !== 'number' || !Number.isFinite(sentAt) || sentAt <= 0) return;
    const c = cursors.get(station) || { cursor: 0, at: 0, refused: 0, refusedLast: 0 }; const sk = Math.round(sentAt - now);
    c.clockSkew = sk; c.clockAt = now; cursors.set(station, c);
    if (Math.abs(sk) > clockSkewMs) stageAlert(stage, { key: 'clock-skew:' + station + ':' + dayOf(now), kind: 'clock-skew', station: station, skewMs: sk,
      note: '⏰ Station ' + station + '\'s clock is ' + howFar(sk) + (sk > 0 ? ' FAST' : ' SLOW') + ' (it read ' + new Date(sentAt).toISOString() + ', the hub ' + new Date(now).toISOString() + '). What it records is dated wrong — a slow clock files today\'s money on another day. Set that tablet\'s date and time; its facts are listed under that station.' });
  }

  /* @hub @sync @backup — THE HUB TAKES A NEW IDENTITY (E6, 9/25): a store that went back in time (a restored backup, a server
     image) must never hand a position out a second time under the same epoch — a tablet past it would skip the new fact
     for good. Every fact is re-stamped under a new epoch and the cursors are forgotten, so every station re-pulls from zero
     and re-offers what it holds. Durable before anyone is told; a store that refuses leaves the old identity in place (null). */
  function takeNewEpoch(kind, note, station) {
    if (storeUnreadable) return null;
    const old = epoch, oldCursors = Array.from(cursors.entries()), ne = newEpoch();
    epoch = ne; restamp(ne); cursors.clear();
    const a = [{ key: String(kind || 'new-epoch') + ':' + ne, kind: String(kind || 'new-epoch'), station: station || null, ts: hubNow(), note: String(note || '') + ' This hub took a new identity (' + ne + ', was ' + old + '): every station reads it again from the start and re-offers what it holds, so nothing any station still has is lost.' }];
    applyAlerts(a);
    if (!save()) { unapplyAlerts(a); epoch = old; restamp(old); oldCursors.forEach(function (p) { cursors.set(p[0], p[1]); }); return null; }
    tell(a); return ne;
  }
  /* @hub @sync @backup — every fact stamped with an identity. A fact the hub's own readers were handed is frozen (facts(), audit
     E60) and cannot take a stamp in place — 10/17: a new identity threw on the first frozen fact, its epoch half changed and
     nothing saved, once anyone had typed a PIN. Such a fact is replaced by its own copy, stamped (the frozen payload inside is
     shared, never copied); the aggregates' lists are filed again from the master in the same order, the followers start over
     (none keeps the old objects alive) and the next facts() freezes the copies */
  function restamp(ep) {
    let swapped = 0;
    for (let i = 0; i < master.length; i++) { const e = master[i]; if (!Object.isFrozen(e)) { e.epoch = ep; continue; } const c = Object.assign({}, e); c.epoch = ep; master[i] = c; byId.set(c.id, c); swapped++; }
    if (swapped) { byAgg.clear(); aggPos.clear(); proj.reset(); master.forEach(fileByAgg); frozenUpTo = 0; }   /* 10/18: the read model's followers and views start over (hub/projections.js) */
    return swapped;
  }
  /* @hub @sync — the fact this hub holds at a position (master is in position order), or null */
  function factAt(pos) { let lo = 0, hi = master.length - 1; while (lo <= hi) { const mid = (lo + hi) >> 1, p = master[mid].pos; if (p === pos) return master[mid]; if (p < pos) lo = mid + 1; else hi = mid - 1; } return null; }
  /* @hub @audit — copies of the facts after position `from` up to and including `to`, found by position (the anchor's running hash
     at a position the shop PC recorded, S80) */
  function factsBetween(from, to) { let lo = 0, hi = master.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (master[mid].pos <= from) lo = mid + 1; else hi = mid; } const out = []; for (let i = lo; i < master.length && master[i].pos <= to; i++) out.push(clone(master[i])); return out; }
  /* @hub @sync — a device that read a position past this hub's head, under this hub's identity, saw a record this store no
     longer holds: the store went back in time (E6). So did one that holds a DIFFERENT fact at its cursor than this hub does
     (at: the id it holds there) — a store that went back and then grew past the device's cursor again (skeptic, 9/25) */
  function rewound(knownEpoch, cursor, at) {
    if (storeUnreadable || typeof knownEpoch !== 'string' || knownEpoch !== epoch || !Number.isInteger(cursor)) return false;
    if (cursor > head) return true;
    if (typeof at !== 'string' || cursor < 1) return false;
    const f = factAt(cursor); return !!f && f.id !== at;
  }
  /* §1093 (a security review: one device's word made the hub start every tablet's download over,
     again and again): when each station's claim last started a new identity. One station's claim starts one at most once an hour; another
     station's claim inside that hour still may (a real rewind is seen by every tablet, and the first claim already moved them all to the new
     identity, so a real one never claims twice). In memory: a restart forgets it */
  const REWIND_CLAIM_MS = 3600000, rewindClaims = new Map();
  /* @hub @sync @backup — the first device that shows the rewind makes the hub take a new identity before anything is served or
     admitted; false = the store refused the new identity (answer "retry", serve nothing). §1093: the same station's claim again inside
     its hour is answered as things are — no new identity, nothing restamped — and told once on the list */
  function rewindCheck(knownEpoch, cursor, station, at) {
    if (!rewound(knownEpoch, cursor, at)) return true;
    const t = hubNow(), last = rewindClaims.get(String(station));
    if (last != null && t - last < REWIND_CLAIM_MS) {
      raise({ key: 'store-rewound-ignored:' + String(station).slice(0, 64) + ':' + last, kind: 'store-rewound-ignored', station: station || null, note: 'Station ' + station + ' claimed AGAIN that this hub went back in time, within the hour its last claim started the hub over. The hub did not start over again (one station\'s claim starts it over at most once an hour) and answered as things are. If nobody restored a copy, that tablet may be misused: revoke it.' });
      return true; }
    const why = cursor > head ? 'had read up to position ' + cursor + ', but this hub holds only ' + head : 'holds a different fact at position ' + cursor + ' than this hub does';
    const ne = takeNewEpoch('store-rewound', 'Station ' + station + ' ' + why + ' under the same identity: its store went back in time (restored from an older copy?).', station);
    if (ne) rewindClaims.set(String(station), t);
    return !!ne;
  }

  /* ---- @hub @sync @fact — RECEIVE: a device proposes facts of its own station; a store shown to have gone back in time takes a new identity first (E6) ---- */
  /* @hub @sync @permission — a device's facts, each judged in order (shape, size, hash, station, type, id, who may write it) and admitted durably or refused with its reason */
  function receive(bundle) {
    const b = (bundle && typeof bundle === 'object') ? bundle : {};
    const dev = deviceOf(b.token);
    const no = accessRefusal(dev, b.token, b.station);
    if (no) { stranded(dev, b); return { epoch: storeUnreadable ? null : epoch, refused: no }; }
    if (!Array.isArray(b.events)) return { epoch: epoch, refused: 'malformed bundle: events is not a list' };
    if (b.events.length > MAX_BUNDLE_IN) return { epoch: epoch, refused: 'bundle too large (' + b.events.length + ' facts; send ' + MAX_BUNDLE_IN + ' or fewer at a time)' };
    if (b.known && typeof b.known === 'object' && !rewindCheck(b.known.epoch, b.known.cursor, dev.station, b.known.at)) return { epoch: epoch, eventAcks: b.events.map(function (x) { return { id: (x && typeof x.id === 'string') ? x.id : null, ok: false, reason: 'storage: the hub could not take its new identity after a restore — retry' }; }) };   /* E6: before any position is handed out */
    const acks = [], staged = [], stage = [], stagedById = new Map();
    let refused = 0;
    const tNow = hubNow(); noteClock(stage, dev.station, b.sentAt, tNow);   /* E35: the sender's clock against the hub's */
    function no1(id, reason) { refused++; acks.push({ id: (typeof id === 'string' ? id : null), ok: false, reason: reason }); }
    b.events.forEach(function (raw) {
      let e; try { e = ev.wire(raw); } catch (err) { no1(null, 'not transmissible'); return; }
      if (e && typeof e === 'object' && !Array.isArray(e)) { delete e.pos; delete e.epoch; delete e.adopted; delete e.everPos; delete e.hubAt; }   // the hub assigns these; a sender's marks are not facts
      const shape = ev.shapeError(e);
      if (shape) { no1(e && e.id, 'malformed: ' + shape); return; }
      const big = tooLarge(e, dev.station); if (big) { stageAlert(stage, big.alert); no1(e.id, big.reason); return; }   /* E63: before the hash is even checked */
      if (!ev.verify(e)) { no1(e.id, 'its content does not match its hash (altered on the way)'); return; }
      if (e.station !== dev.station) { stageAlert(stage, { key: 'wrong-station:' + dev.station, kind: 'wrong-station', station: dev.station, note: 'The device enrolled as "' + dev.station + '" sent a fact claiming station "' + e.station + '". A device writes only as itself; refused.' }); no1(e.id, 'a device writes only as its own station ("' + dev.station + '")'); return; }
      const def = registry.typeDef(e.type);
      if (!def || def.aggregate !== e.aggregate) { stageAlert(stage, { key: 'unregistered:' + e.station + ':' + e.type, kind: 'unregistered', station: e.station, note: 'Station ' + e.station + ' sent a fact of a type this hub does not know ("' + e.type + '"): deploy the hub before the stations. Held on the station, never lost.' }); no1(e.id, 'not a registered event of that aggregate — retry after the hub is updated'); return; }
      if (def.validate) { const bad = def.validate(e.payload || {}); if (bad) { stageAlert(stage, { key: 'invalid-payload:' + e.station + ':' + e.type, kind: 'invalid-payload', station: e.station, note: 'Station ' + e.station + ' sent a ' + e.type + ' this hub judges invalid (' + bad + '). Validators must be widened, never tightened, ahead of the stations.' }); no1(e.id, 'invalid payload: ' + bad); return; } }
      const have = byId.get(e.id) || stagedById.get(e.id);
      if (have) {
        if (have.hash === e.hash) { acks.push({ id: e.id, ok: true, hash: e.hash, pos: have.pos, epoch: epoch, replay: true }); return; }
        stageAlert(stage, { key: 'id-collision:' + e.id, kind: 'id-collision', station: e.station, note: 'Two different facts were offered under the id ' + e.id + '. The first stays; the second was refused.' });
        no1(e.id, 'id collision: this hub holds a different fact under that id'); return;
      }
      if (def.admit) { const no = def.admit(e.payload || {}, function (dotted, v) { return registry.heldIn(master, e.type, dotted, v); } /* 10/18: an id the shop's history already holds is a reference (THE ID RULE, core/registry.js) — every fact read, since a fact put back by reseed is not filed by aggregate until a restart; asked only when an id breaks the rule */); if (no) { stageAlert(stage, { key: 'not-admitted:' + e.station + ':' + e.type, kind: 'invalid-payload', station: e.station, note: 'Station ' + e.station + ' sent a NEW ' + e.type + ' the hub does not take (' + no + ') — an out-of-date page; refresh it.' }); no1(e.id, 'invalid payload: ' + no); return; } }   /* 10/1: a rule for NEW facts only — after the replay check, so a fact the hub already holds is never refused by a rule newer than it */
      let why = authority ? authority(e, master, staged, b, readers) : null, told = null;   /* E30: judged by the hub's own fold of the staff facts — and (the PIN double check) the bundle's hub-checked PIN grants */
      /* 10/25 (§970): a verdict that tells a person and admits (money on a voided ticket). Its alert is staged once the fact is ADMITTED,
         after the clock check below (skeptic 11/2 evening: a hand-made fact with an old stamp and a time far ahead was told outranked,
         then refused — told about a fact the hub never took); a refusal that carries one says it with the refusal */
      if (why && typeof why === 'object') { told = why.alert || null; why = why.refuse || null; }
      if (why) { if (told) stageAlert(stage, told); stageAlert(stage, { key: 'not-allowed:' + e.station + ':' + e.type, kind: 'not-allowed', station: e.station, note: 'Station ' + e.station + ' sent a ' + e.type + ' the hub does not allow: ' + why + '. Held on the station, never admitted. If that tablet is lost or stolen, revoke it.' }); no1(e.id, 'not allowed: ' + why); return; }
      const ahead = aheadOf(e, tNow);   /* E35 (v1 stampSanitize): a stamp from the future is never admitted */
      if (ahead) { stageAlert(stage, { key: 'clock-ahead:' + dev.station + ':' + dayOf(tNow), kind: 'clock-ahead', station: dev.station, note: '⏰ Station ' + dev.station + ' sent facts dated ' + howFar(ahead) + ' AHEAD of the hub\'s clock — that tablet\'s clock is wrong. They were not admitted (held on the tablet, never lost). Set its date and time.' }); no1(e.id, 'clock: this fact is dated ' + howFar(ahead) + ' ahead of the hub — this tablet\'s clock is wrong; set its date and time (the fact is kept on this tablet)'); return; }
      if (told) stageAlert(stage, told);   /* admitted: now it is told */
      e.pos = head + staged.length + 1; e.epoch = epoch; e.hubAt = hubNow();
      staged.push(e); stagedById.set(e.id, e);
      acks.push({ id: e.id, ok: true, hash: e.hash, pos: e.pos, epoch: epoch });
    });
    if (b.lost > 0) stageAlert(stage, { key: 'witness-lost:' + epoch, kind: 'witness-lost', station: dev.station, note: 'Station ' + dev.station + ' re-offered ' + b.lost + ' fact(s) this hub had already witnessed under this same identity: the hub store lost its tail (restored from an old backup?). They are admitted again; check the backups.' });
    countRefused(dev.station, refused);
    if (dev.rescue && !b.more && !refused) { const cr = cursors.get(dev.station); if (cr && cr.strandedOwes) { cr.strandedOwes = 0; cr.strandedMore = false; } }   /* E38: the replaced tablet has handed everything in */
    if (!staged.length && !stage.length) return { epoch: epoch, eventAcks: acks, now: tNow };
    staged.forEach(function (e) { master.push(e); byId.set(e.id, e); fileByAgg(e); }); head += staged.length; applyAlerts(stage);
    if (!save()) {                                                                  // undo exactly what this receive did; nothing staged is ever echoed
      staged.forEach(function (e) { master.pop(); byId.delete(e.id); }); head -= staged.length; unapplyAlerts(stage); unfileByAgg(staged);
      const ids = new Set(staged.map(function (e) { return e.id; }));
      return { epoch: epoch, now: tNow, eventAcks: acks.map(function (a) { return (a.ok && ids.has(a.id)) ? { id: a.id, ok: false, reason: 'storage: the hub could not make it durable — retry' } : a; }) };
    }
    tell(stage);
    /* what a person must see: each touched aggregate's own conflict check, after the facts are durable. An alert the store
       refuses stays in memory and is told anyway — better twice than never. */
    const touched = {}; staged.forEach(function (e) { touched[e.aggregate] = 1; });
    if (conflictDelayMs) { conflictsLater(Object.keys(touched)); return { epoch: epoch, eventAcks: acks, now: tNow }; }
    checkConflicts(Object.keys(touched));
    return { epoch: epoch, eventAcks: acks, now: tNow };
  }
  /* @hub @fact @audit — what a person must see: each named aggregate's own conflict check over ITS facts, after they are durable. An
     alert the store refuses stays in memory and is told anyway — better twice than never. Returns how many alerts were new. */
  function checkConflicts(aggs) {
    const found = [];
    aggs.forEach(function (agg) {
      const def = registry.aggregate(agg); if (!def || typeof def.detectConflicts !== 'function') return;
      conflictsOf(agg, def).forEach(function (d) {
        const said = (typeof def.describe === 'function') ? (def.describe(d) || null) : null;   // the aggregate words its own alert (money is not a shift)
        const kind = (said && said.kind) || (d.kind === 'invalid' ? 'invalid-shift' : d.kind === 'orphan' ? 'orphan-punch' : d.kind === 'suspect' ? 'suspect-shift' : 'dispute');
        const key = agg + ':' + (d.shiftId || '') + ':' + (d.eventId || '') + ':' + (d.closes || []).map(function (c) { return c.id; }).sort().join('+') + ':' + kind + (d.why ? ':' + d.why : '');
        const note = (said && said.note) || (kind === 'invalid-shift' ? 'A shift no longer makes sense (' + d.why + '). A person should review.'
          : kind === 'orphan-punch' ? 'A human punch fits no shift (' + (d.type || 'close') + ' for ' + d.empId + ' at ' + new Date(d.at).toISOString() + '). That time is on no shift; a person should review.'
          : kind === 'suspect-shift' ? 'A shift looks wrong (' + d.why + '). A person should review.'
          : 'Two human facts disagree. BOTH are retained and applied in order; the later-applied is the current value. A person should review.');
        stageAlert(found, { key: key, kind: kind, aggregate: agg, detail: d, note: note });
      });
    });
    if (found.length) { applyAlerts(found); save(); tell(found); }
    return found.length;
  }
  /* @hub @fold @audit — one aggregate's conflicts over ITS facts. A check that is exactly its fold's notes, on an aggregate that
     carries inc, is FOLLOWED (core/incfold.js): only the facts filed since the last check are stepped, never all history, and each
     note is handed on as a copy (an alert keeps it; the follower's state moves on). Any other check is called as it always was,
     on a copy of the aggregate's whole list */
  function conflictsOf(agg, def) {
    if (!(def.inc && NOTES_ONLY.test(String(def.detectConflicts)) && proj.follows(agg))) return def.detectConflicts((byAgg.get(agg) || []).slice());
    return (proj.live(agg).notes || []).map(function (d) { return structuredClone(d); });   /* 10/18: the read model's follower (one checkpoint, HUB_FOLLOW), shared with view(agg) */
  }
  /* @hub @fact @audit — a busy floor's receives coalesced into ONE check per aggregate a few seconds later, off the answer's path:
     a scan no longer costs a fold of the aggregate's whole history before the tablet hears back (audit E56, batch `perf`) */
  function conflictsLater(aggs) {
    aggs.forEach(function (a) { conflictPending.add(a); });
    if (conflictTimer) return;
    conflictTimer = setTimeout(function () { conflictTimer = null; try { flushConflicts(); } catch (e) { warnings.push('the conflict check stopped: ' + String((e && e.message) || e)); } }, Math.max(conflictDelayMs, 10 * lastCheckMs));   /* never more than a tenth of the hub's time, however long history grows */
    if (conflictTimer && conflictTimer.unref) conflictTimer.unref();
  }
  /* @hub @audit — run the checks that are waiting, now (the timer; a proof; a hub about to stop) */
  function flushConflicts() { if (conflictTimer) { clearTimeout(conflictTimer); conflictTimer = null; } const aggs = Array.from(conflictPending); conflictPending.clear(); if (!aggs.length) return 0; const t0 = Date.now(), n = checkConflicts(aggs); lastCheckMs = Date.now() - t0; return n; }
  /* @hub @fold — a fact filed under its aggregate (the master's own object), and the aggregate's newest position */
  function fileByAgg(e) { let l = byAgg.get(e.aggregate); if (!l) { l = []; byAgg.set(e.aggregate, l); } l.push(e); if (!(aggPos.get(e.aggregate) >= e.pos)) aggPos.set(e.aggregate, e.pos); }
  /* @hub @fold — a refused save's facts taken back out of their aggregates' lists (newest last, so each is its list's tail); a
     followed conflict check on a shortened list starts over (its next check steps the list from the start) */
  function unfileByAgg(list) { for (let i = list.length - 1; i >= 0; i--) { const e = list[i], l = byAgg.get(e.aggregate); if (l && l[l.length - 1] === e) l.pop(); const last = l && l.length ? l[l.length - 1].pos : 0; if (last) aggPos.set(e.aggregate, last); else aggPos.delete(e.aggregate); }
    if (frozenUpTo > master.length) frozenUpTo = master.length;   /* 10/18 review: a facts() read during the refused save must not leave the next facts admitted unfrozen */
    if (countedUpTo > master.length) { perStation.clear(); countedUpTo = 0; }   /* §1088: a look during the refused save counted facts now taken back — the next look counts again from the start (a full disk only; never the shop's day) */
    proj.cutBack(); }   /* 10/18 review: only what read the taken-back facts starts again (was: the whole aggregate, on every refused retry) (§915) */
  /* @hub @fold — the hub's facts for its OWN read-only readers (its folds, the tracking page, the automatic work, the backups):
     the master's objects themselves, frozen as they are first handed out (a fact never changes once admitted), in a fresh
     list — no copy of every fact per read (audit E60: hub.master cloned all history on every read). A reader that tried to
     change a fact would throw instead of corrupting the record; hub.master still hands out copies. */
  function facts() { freezeAll(); return master.slice(); }
  /* @hub @fact — every fact admitted so far frozen as facts() freezes it, without the list (10/18: the read model calls it before its
     follower steps them, so a shared view holds the facts' own frozen parts instead of copies of them) */
  function freezeAll() { for (; frozenUpTo < master.length; frozenUpTo++) deepFreeze(master[frozenUpTo]); }
  /* @hub — the newest position of each named aggregate's facts: a memo keyed on it refolds only when ITS facts moved */
  function aggHead(aggs) { return [].concat(aggs).map(function (a) { return aggPos.get(a) || 0; }).join(','); }

  /* @hub @sync @fact @backup — RESEED (audit E1, an OPERATOR only): facts of ANY station from a copy somebody still holds — a
     tablet's ⬇ Full backup, after the server was lost — each checked exactly as a device's own (shape, hash, registered type,
     valid payload). One already held is a replay; a different fact under a held id is refused. It widens nothing an operator
     could not already do (the operator enrols devices); every admitted batch is an alert naming who and how many. */
  function reseed(events, meta) {
    if (storeUnreadable) return { refused: 'the hub cannot read its store — nothing is admitted until an operator restores it', admitted: 0, held: 0, rejected: [] };
    const out = { admitted: 0, held: 0, rejected: [] }, staged = [], stagedById = new Map();
    (Array.isArray(events) ? events : []).forEach(function (raw) {
      const no1 = function (id, reason) { if (out.rejected.length < 200) out.rejected.push({ id: (typeof id === 'string' ? id : null), reason: reason }); };
      let e; try { e = ev.wire(raw); } catch (err) { no1(null, 'not transmissible'); return; }
      if (e && typeof e === 'object' && !Array.isArray(e)) { delete e.pos; delete e.epoch; delete e.adopted; delete e.everPos; delete e.hubAt; }
      const shape = ev.shapeError(e); if (shape) { no1(e && e.id, 'malformed: ' + shape); return; }
      if (!ev.verify(e)) { no1(e.id, 'its content does not match its hash (altered)'); return; }
      if (!goodStationId(e.station)) { no1(e.id, 'no station a device could be enrolled as'); return; }
      const def = registry.typeDef(e.type);
      if (!def || def.aggregate !== e.aggregate) { no1(e.id, 'not a registered event of that aggregate'); return; }
      if (def.validate) { const bad = def.validate(e.payload || {}); if (bad) { no1(e.id, 'invalid payload: ' + bad); return; } }
      const have = byId.get(e.id) || stagedById.get(e.id);
      if (have) { if (have.hash === e.hash) out.held++; else no1(e.id, 'id collision: this hub holds a different fact under that id'); return; }
      e.pos = head + staged.length + 1; e.epoch = epoch; e.hubAt = hubNow(); staged.push(e); stagedById.set(e.id, e);
    });
    out.refusedCount = (Array.isArray(events) ? events.length : 0) - out.held - staged.length;
    if (!staged.length) return out;
    const by = String((meta && meta.by) || 'operator').slice(0, 80), stations = {}; staged.forEach(function (e) { stations[e.station] = (stations[e.station] || 0) + 1; });
    const stage = []; stageAlert(stage, { key: 'reseeded:' + epoch + ':' + (head + staged.length), kind: 'reseeded', note: by + ' put back ' + staged.length + ' fact(s) this hub did not hold, from a copy (' + Object.keys(stations).map(function (s) { return s + ' ' + stations[s]; }).join(', ') + '); each was checked by its hash. ' + out.held + ' were already here.' });
    staged.forEach(function (e) { master.push(e); byId.set(e.id, e); fileByAgg(e); }); head += staged.length; applyAlerts(stage);   /* 10/18: filed by aggregate as receive files them — the conflict checks, the followers and aggHead missed a put-back fact until the next restart (load files them) */
    if (!save()) { staged.forEach(function (e) { master.pop(); byId.delete(e.id); }); head -= staged.length; unapplyAlerts(stage); unfileByAgg(staged); return { refused: 'storage: the hub could not make it durable — retry', admitted: 0, held: out.held, rejected: out.rejected }; }
    tell(stage); out.admitted = staged.length; return out;
  }

  /* ---- @hub @sync @fact — PULL: a device learns everything after its cursor; a device naming another epoch starts from zero, and a cursor past a rewound store's head makes the hub take a new identity (E6) ---- */
  /* @hub @sync — what a device has not seen, after its cursor: at most PULL_MAX facts and PULL_BYTES (E63), always at least one, and whether
     more waits. `at` is the id of the fact the tablet holds at its cursor (E6); `info` is what the tablet says of itself (its clock, build,
     store: E35 / S19 / S58). merge 9/25 (batches backup and sync both added a 5th argument): an OBJECT in the 5th place is the tablet's info
     (the sync batch's calls), a string there is `at` (the E6 calls) — `at` is only ever a fact id, so the two never mix. */
  function pull(token, cursor, knownEpoch, limit, at, info) {
    if (info === undefined && at && typeof at === 'object') { info = at; at = undefined; }
    const dev = deviceOf(token);
    const no = accessRefusal(dev, token, null);
    if (no) return { epoch: storeUnreadable ? null : epoch, refused: no };
    if (!rewindCheck(knownEpoch, cursor, dev.station, at)) return { epoch: epoch, refused: 'storage: the hub could not take its new identity after a restore — retry' };   /* E6: a rewound store answers under a new identity, from zero */
    const from = (knownEpoch === epoch && Number.isInteger(cursor) && cursor > 0) ? cursor : 0;
    const max = Math.max(1, Math.min(PULL_MAX, limit || PULL_MAX));
    let i = 0, hi = master.length; while (i < hi) { const mid = (i + hi) >> 1; if (master[mid].pos <= from) i = mid + 1; else hi = mid; }   /* §1088: master is in position order — found by halving, as factsBetween does (was a walk from the first fact on every pull) */
    const events = pullSlice(i, max);   /* E63: a byte budget as well as a count */
    const upTo = events.length ? events[events.length - 1].pos : from;
    note(dev.station, upTo);
    const tNow = hubNow(); pullInfo(dev.station, info, tNow);
    return { epoch: epoch, from: from, events: events, head: head, more: i + events.length < master.length, now: tNow };
  }
  /* @sync @clock @station — what a tablet says about itself when it pulls (its clock now; more below): kept per station, an
     alert raised the way receive raises one (saved, then told) */
  function pullInfo(station, info, now) {
    buildNote(station, info, now);   /* S19: before the early return — a page too old to say anything is judged too */
    if (!info || typeof info !== 'object' || Array.isArray(info)) return;
    scopeNote(station, info.scope);   /* S58 */
    const st = []; noteClock(st, station, info.sentAt, now); st.forEach(raise);
  }
  /* @store @station @hub — S58: the store a PERSON chose on a tablet (v1 stationRemember: 'all', or a store) — the tablet says it on
     its pulls and the hub keeps it per station, so a cleared or replaced tablet under the same name gets it back (scopeOf, on
     every pull answer) and Devices shows it. An adopted guess is never sent, so it never overwrites a person's choice. */
  function scopeNote(station, scope) {
    if (!(scope === 'all' || (Number.isInteger(scope) && scope >= 1 && scope <= 99))) return;
    const c = cursors.get(station) || { cursor: 0, at: 0, refused: 0, refusedLast: 0 };
    if (c.scope !== scope) { c.scope = scope; cursors.set(station, c); save(); }
  }
  /* @store @station @hub — S58: the store the hub remembers for a station (undefined: nobody chose one there yet) */
  function scopeOf(station) { const c = cursors.get(station); return c && c.scope != null ? c.scope : undefined; }
  const BUILDS = require('./buildwatch').kit({ Date: { now: function () { return hubNow(); } } });   /* S19: v1's build verdict on the hub's clock */
  /* @sync @startup @hub — S19: which build a tablet's page runs, since when its page is open and whether its storage is kept (its pull
     says), judged against the build this hub serves by v1's own rule (hub/buildwatch.js: 45 minutes to update itself, then OLD with
     the reason). Kept per station for Devices and the owner's Home alarm; saved with the cursors, never a fact. The copy from v1 and
     the hub's own station are no pages and are not judged; a hub serving no station files judges nobody. */
  function buildNote(station, info, now) {
    const rev = typeof opts.build === 'function' ? String(opts.build() || '') : ''; if (!rev || NO_BAND.indexOf(station) >= 0) return;
    const i = (info && typeof info === 'object' && !Array.isArray(info)) ? info : {}, c = cursors.get(station) || { cursor: 0, at: 0, refused: 0, refusedLast: 0 };
    const d = Object.assign({}, c.page || {}); d.appRev = typeof i.build === 'string' ? i.build.slice(0, 40) : ''; d.lastSeen = now;
    if (Number(i.pageAt) > 0) d.pageAt = Number(i.pageAt); if (typeof i.persist === 'string') d.persist = i.persist.slice(0, 80);
    BUILDS.buildVerdict(d, rev, []); c.page = d; cursors.set(station, c);
  }
  /* @hub @sync — a station's read cursor, moved forward only and stamped with when it last pulled */
  function note(st, c) { const cur = cursors.get(st) || { cursor: 0, at: 0, refused: 0, refusedLast: 0 }; cur.cursor = Math.max(Number(c) || 0, cur.cursor || 0); cur.at = hubNow(); cursors.set(st, cur); }

  /* ---- reads (every read is a copy) ---- */
  /* @hub @sync @fact — every admitted fact after a position, each a copy */
  function changesSince(pos) { return master.filter(function (e) { return e.pos > pos; }).map(clone); }
  /* @hub @fact — the admitted facts with these ids, as copies; an unknown id is skipped */
  function get(ids) { return (ids || []).map(function (id) { return byId.get(id); }).filter(Boolean).map(clone); }
  /* @hub @fact @station — every admitted fact one station wrote, as copies */
  function eventsOf(st) { return master.filter(function (e) { return e.station === st; }).map(clone); }
  /* @hub @station — every station the hub ever enrolled a device for, revoked ones included, sorted */
  function stationsKnown() { const s = new Set(); devices.forEach(function (d) { s.add(d.station); }); return Array.from(s).sort(); }
  /* @hub @sync @fact — where one fact stands: which live stations have read it and which still miss it */
  function status(id) {
    const e = byId.get(id); if (!e) return null;
    const live = stationsKnown().filter(function (s) { return enrolled(s); });
    const seenBy = live.filter(function (s) { return s === e.station || ((cursors.get(s) || {}).cursor || 0) >= e.pos; });
    const missingFrom = live.filter(function (s) { return seenBy.indexOf(s) < 0; });
    return { id: id, station: e.station, hash: e.hash, pos: e.pos, epoch: epoch, seenBy: seenBy, missingFrom: missingFrom, complete: missingFrom.length === 0 };
  }
  /* @hub @sync @station @watchdog — how many facts each station sent: only the facts that arrived since the last look are counted (§1088, owner 12/9:
     "the watch just needs to look for deltas ... it's not a full system scan"). Was a filter of the WHOLE log once per station ever enrolled,
     on every tablet's status ask from Home — on a busy shop's history about a second on a small server, in nearly every minute */
  function stationCounts() { for (; countedUpTo < master.length; countedUpTo++) { const s = master[countedUpTo].station; perStation.set(s, (perStation.get(s) || 0) + 1); } return perStation; }
  /* @hub @sync @station @admin — every station at a glance for Admin → Devices: how far behind, refusing, revoked, its clock, its build, its store, facts still stranded on it */
  function watch() {
    const stations = Object.create(null), sent = stationCounts();   /* §1088: the running count — never a filter of every fact per station */
    stationsKnown().forEach(function (st) {
      const c = cursors.get(st) || { cursor: 0, at: 0, refused: 0, refusedLast: 0 };
      stations[st] = { enrolled: enrolled(st), revoked: !enrolled(st), cursor: c.cursor || 0, behind: Math.max(0, head - (c.cursor || 0)), lastPull: c.at || 0, refused: c.refused || 0, refusedLast: c.refusedLast || 0, facts: sent.get(st) || 0 };
      if (c.clockAt) { stations[st].clockSkew = c.clockSkew || 0; stations[st].clockAt = c.clockAt; stations[st].clockWrong = Math.abs(c.clockSkew || 0) > clockSkewMs; }   /* E35: that tablet's clock, as last seen */
      if (c.page) Object.assign(stations[st], { appRev: c.page.appRev || '', pageAt: c.page.pageAt || 0, lastSeen: c.page.lastSeen || 0, oldBuild: !!c.page.oldBuild, oldBuildWhy: c.page.oldBuildWhy || '', updatingSince: c.page.updatingSince || 0, persist: c.page.persist || '' });   /* S19: its build and v1's verdict */
      if (c.scope != null) stations[st].scope = c.scope;   /* S58: the store a person chose there */
      if (c.strandedOwes) { stations[st].strandedOwes = c.strandedOwes; stations[st].strandedMore = !!c.strandedMore; stations[st].strandedAt = c.strandedAt || 0; }   /* E38: a replaced tablet still holds unsent facts */
      devices.forEach(function (d) { if (d.station === st && d.rescue && !d.revoked && !rescueOver(d)) stations[st].rescueUntil = Math.max(stations[st].rescueUntil || 0, d.until); });
    });
    const live = Object.keys(stations).filter(function (s) { return stations[s].enrolled; });
    return { epoch: storeUnreadable ? null : epoch, head: head, events: master.length, stations: stations,
      laggards: live.filter(function (s) { return stations[s].behind > 0; }),
      refusing: live.filter(function (s) { return stations[s].refusedLast > 0; }),
      revoked: Object.keys(stations).filter(function (s) { return stations[s].revoked; }),
      alerts: alerts.length, persistError: persistError, storeUnreadable: storeUnreadable, quarantinedRows: quarantinedRows, warnings: warnings.slice() };
  }

  const api = { receive: receive, pull: pull, enroll: enroll, revoke: revoke, enrolled: enrolled, deviceOf: deviceOf, allowedDevice: allowedDevice, handInDevice: handInDevice, stationTrust: stationTrust, bandOf: bandOf, note: note, changesSince: changesSince, get: get, eventsOf: eventsOf, status: status, watch: watch, takeNewEpoch: takeNewEpoch, reseed: reseed, factsBetween: factsBetween, retrySave: retrySave };
  api.facts = facts; api.aggHead = aggHead; api.flushConflicts = flushConflicts;   /* batch `perf`: the shared read, the per-aggregate head, the coalesced check */
  api.scopeOf = scopeOf;   /* S58 */
  api.callerOf = callerOf;   /* 10/18 (batch 2): who is calling, for the tablets' watch — never a door */
  /* 10/18 (enterprise batch 2): THE ONE READ MODEL — view(agg) is what that aggregate's fold answers over every fact now, frozen and shared
     by every reader, worked out once per move of its own facts (hub/projections.js). opts.sharedViews === false (a proof's seam, never
     read from the environment) leaves it off, so every reader folds its own as it did before 10/18 — the memory proof's comparison */
  if (opts.sharedViews !== false) { api.view = proj.view; api.viewStats = proj.stats; }
  Object.defineProperties(api, {
    alerts: { get: function () { return clone(alerts); }, enumerable: true },
    warnings: { get: function () { return warnings.slice(); }, enumerable: true },
    master: { get: function () { return master.map(clone); }, enumerable: true },
    head: { get: function () { return head; }, enumerable: true },
    epoch: { get: function () { return storeUnreadable ? null : epoch; }, enumerable: true },
    stations: { get: function () { return stationsKnown(); }, enumerable: true },
    persistError: { get: function () { return persistError; }, enumerable: true },
    persistErrorSince: { get: function () { return persistSince; }, enumerable: true },   /* E10: when the store began refusing (null while it takes writes) */
    storeUnreadable: { get: function () { return storeUnreadable; }, enumerable: true }
  });
  return api;
}

module.exports = { RESCUE_MS: RESCUE_MS, makeHub: makeHub, MAX_BUNDLE_IN: MAX_BUNDLE_IN, PULL_MAX: PULL_MAX, tokenHash: tokenHash, ALERT_KEEP: ALERT_KEEP, STRANGER_EVERY_MS: STRANGER_EVERY_MS, FACT_MAX: FACT_MAX, PULL_BYTES: PULL_BYTES, CLOCK_SKEW_MS: CLOCK_SKEW_MS, howFar: howFar };

});
def("hub/pingrant.js", {"crypto":"=crypto","fs":"=fs","path":"=path"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* ============================================================================
 * THE PIN DOUBLE CHECK — the hub checks the PIN for every privileged fact (E30; owner 9/25: "YES! PIN double check")
 * @permission @hub @employee @owner — a person's PIN, checked by the HUB, grants that person on that tablet a short signed pass;
 * the privileged facts they write travel with it, and without one the hub refuses them
 * ----------------------------------------------------------------------------
 * hub/authority.js already refuses a privileged fact that names someone without the right. What it could not stop is a stolen
 * tablet (or its key) writing those facts NAMING THE OWNER: every tablet holds the staff list. The hub now asks for the PIN
 * itself: a tablet sends the PIN it was just given (over HTTPS, once — it is never written anywhere) and the hub checks it
 * against the person's own PIN record, with the same hash the tablets use (core/staff.js pinHash). A good PIN earns a GRANT:
 *   { emp, station, since, exp, sig } — sig = HMAC-SHA256(the hub's own secret, those fields). It names one person on one
 *   tablet, lasts TTL (30 minutes), and is renewed (without the PIN) while it is still good, up to MAX_SESSION (12 hours)
 *   from the PIN that began it. The secret lives in the hub's data folder (pin-grant.key, 0600) and never leaves the hub.
 * A privileged fact (core/staff.js PIN_CHECKED — people, roles, store credit, payroll edits) is admitted only with a grant for
 * the person it names, from the tablet that sent it, for a fact dated inside the grant (never after it ends) and sent no
 * later than GRACE (2 hours) after it ends — so a tablet that was offline a while still delivers, and a lost tablet's
 * leftover pass dies within hours. A clock-in or clock-out is NOT checked here: nobody is ever kept off the clock by the
 * internet. Wrong PINs: five free per tablet and person, then that pair is locked 15 minutes, and the owner is told once.
 * 11/1 (a skeptic of Custom POS, which shares this file): a pass names the PIN it was earned with (pf: the first 16 hex of that person's
 * PIN hash, signed in with the rest), so changing a PIN, or making the person inactive, ends every pass made before — wherever the caller
 * hands in its record of the person (the hub's three do: hub/authority.js, the /v2/pin-grant renewal, hub/riskdoors.js). And the guesses
 * still being checked count against the five free ones: a burst sent at once used to be hashed whole before the first wrong one counted.
 * 11/2 (round 2): "inactive" alone only paused a pass — switched back on within its life, it worked again. The print now also names how many
 * times the person was switched back on (passPrint), so a switch-off ends every pass made before. A PIN change dated BEFORE a later-dated
 * one does not take (the staff fold's one order); the hub's judge now says so (aggregates/staff.js outranked, hub/authority.js).
 * ⚠️ Still true (round 2, F3 — the owner's call, todo 2026-11-02-pin-pass-round-2): a privileged change waiting on a tablet (offline,
 * or refused) is sent by that person's NEXT pass on that tablet — the shop's offline design — so a change made there with a PIN since
 * changed lands when the real person next enters theirs. A fact does not yet name the PIN that approved it.
 * ⚠️ What this cannot do (said plainly): a PIN is four digits and every tablet holds the PIN records, so someone with a stolen
 * tablet and time can still work a PIN out offline — revoke a lost tablet at once (POST /v2/admin/revoke).
 * ========================================================================== */
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const TTL_MS = 30 * 60000, MAX_SESSION_MS = 12 * 3600000, GRACE_MS = 2 * 3600000, FREE_TRIES = 5, LOCK_MS = 15 * 60000;
const DOOR_MS = 30 * 60000;   /* owner 10/18: a risky door (hub/riskdoors.js) takes a PIN entered within this long — never a renewed pass */
/* @permission @employee — a PIN record's fingerprint in a pass: the first 16 hex of its hash (the hash itself never leaves the hub in one) */
function pinPrint(rec) { return (rec && typeof rec.hash === 'string') ? rec.hash.slice(0, 16) : ''; }
/* @permission @employee — a person's print in a pass: their PIN's print, and (11/2, a Custom POS skeptic, round 2) how many times they were switched
   back on (aggregates/staff.js reactivated) — so switching a person off and on again ends every pass made before, as a changed PIN does */
function passPrint(who) { const p = pinPrint(who && who.pin); return (p && who.reactivated > 0) ? p + '.' + who.reactivated : p; }

/* @permission @hub — the hub's PIN grants. o: {dataDir (the secret's folder), secret (a proof's own, instead of the file), now, alert(a)} */
function grantsFor(o) {
  o = o || {};
  const now = o.now || Date.now, file = o.dataDir ? path.join(o.dataDir, 'pin-grant.key') : null;
  let secret = o.secret ? Buffer.from(String(o.secret)) : null;
  /* @permission @hub @storage — the hub's own secret: read from its file, or made once (32 random bytes, owner-only file). §1097 fix round 1
     (the skeptic): a file that is there but cannot be read (EACCES: another user's file) is never made again over the
     old key — this run signs with a key of its own held in memory only (people enter their PIN again; a change made offline rides their
     next pass, as always), the file is left as it is, and a person is told: give it back to the hub's user and restart, and the old key works */
  function key() {
    if (secret) return secret;
    let unreadable = null;
    if (file) { try { const t = fs.readFileSync(file, 'utf8').trim(); if (/^[0-9a-f]{64}$/.test(t)) { secret = Buffer.from(t, 'hex'); return secret; } } catch (e) { if (!e || e.code !== 'ENOENT') unreadable = String((e && e.code) || 'error'); } }
    const s = crypto.randomBytes(32);
    if (unreadable) {
      if (o.alert) { try { o.alert({ key: 'pin-grant-key-unreadable:' + new Date(now()).toISOString().slice(0, 10), kind: 'hub-step', note: '🔑 The hub cannot read its PIN pass key (pin-grant.key: ' + unreadable + ') — it was NOT made again over the old one. Until it is fixed, PIN passes last only until the hub restarts, so staff may be asked for their PIN again. Fix on the server: give pin-grant.key back to the user the hub runs as, then restart the hub.' }); } catch (e) { /* told or not, the key file is left alone */ } }
      secret = s; return secret;
    }
    if (file) { try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, s.toString('hex') + '\n', { mode: 0o600 }); } catch (e) {} }
    secret = s; return secret;
  }
  /* the pass's format is g2 since 11/1 (it names the PIN): a g1 pass from before reads as unsigned, and that person enters the PIN again */
  const sign = function (g) { return crypto.createHmac('sha256', key()).update(['g2', g.emp, g.station, g.since, g.exp, typeof g.pf === 'string' ? g.pf : ''].join('|')).digest('hex'); };
  const make = function (emp, station, since, pf) { const g = { emp: String(emp), station: String(station), since: since, exp: now() + TTL_MS, pf: String(pf || '') }; g.sig = sign(g); return g; };
  const tries = new Map();   /* station|emp → {n, first, lockedUntil, told, flying} — wrong PINs, and the PINs being checked now, in memory */
  /* @permission @hub — is the person this pass names still the one who earned it: active, with the same PIN? null, or why not. who: the
     caller's current record of that person (null: none); a caller that hands in nothing (a proof of something else) is not asked */
  function current(g, who) {
    if (who === undefined) return null;
    if (!who || who.active === false || !who.pin || passPrint(who) !== g.pf) return 'the PIN this pass was earned with has changed, or that person is no longer active';
    return null;
  }
  /* @permission @hub — is this a grant the hub signed, for this person on this tablet? null, or why not */
  function genuine(g, station, emp) {
    if (!g || typeof g !== 'object' || typeof g.sig !== 'string' || !Number.isInteger(g.exp) || !Number.isInteger(g.since)) return 'no PIN grant from the hub';
    const want = sign(g), sb = Buffer.from(g.sig), wb = Buffer.from(want); if (sb.length !== wb.length || !crypto.timingSafeEqual(sb, wb)) return 'a PIN grant the hub did not sign';   /* 10/18: compared by BYTES — a signature of 64 characters that are not all one byte made timingSafeEqual throw (a hub error, not the plain refusal) */
    if (g.station !== String(station)) return 'a PIN grant from another tablet';
    if (emp != null && g.emp !== String(emp)) return 'a PIN grant for someone else';
    return null;
  }
  /* @permission @hub — may this fact (by emp, from station, dated at) pass on grant g? null, or why not */
  function verify(g, station, emp, at, who) {
    const bad = genuine(g, station, emp) || current(g, who); if (bad) return bad;
    if (Number(at) > g.exp) return 'the PIN grant had ended before this was done';
    if (now() > g.exp + GRACE_MS) return 'the PIN grant ended more than 2 hours ago';
    return null;
  }
  /* @permission @hub @employee — a PIN typed on a tablet, checked by the hub against the person's own record: a grant, or why not.
     staff: the hub's fold of the staff facts; pinHash(pin, salt, iter) → Promise<hex> (core/staff.js) */
  function check(station, empId, pin, staff, pinHash, pinIter) {
    const k = String(station) + '|' + String(empId), t = now(); let x = tries.get(k);
    if (x && x.lockedUntil > t) return Promise.resolve({ ok: false, refused: 'too many wrong PINs for this person on this tablet — try again in ' + Math.ceil((x.lockedUntil - t) / 1000) + ' s', retryMs: x.lockedUntil - t });
    const who = staff && staff.byId ? staff.byId.get(String(empId)) : null;
    if (!who || who.active === false || !who.pin || !who.pin.salt || !who.pin.hash) return Promise.resolve({ ok: false, refused: 'no active employee with a PIN by that id' });
    if (!x || (t - x.first >= LOCK_MS && !x.flying)) { x = { n: 0, first: t, lockedUntil: 0, told: false, flying: 0 }; tries.set(k, x); }
    /* the guesses still being checked count against the five free ones (skeptic 11/1: a burst sent at once was all hashed before the first wrong one counted) */
    if (x.n + (x.flying || 0) >= FREE_TRIES) return Promise.resolve({ ok: false, refused: 'too many PINs for this person on this tablet are being checked at once — wait a moment and try again' });
    x.flying = (x.flying || 0) + 1;
    return Promise.resolve(pinHash(String(pin == null ? '' : pin), who.pin.salt, pinIter ? pinIter(who.pin) : undefined)).then(function (h) {
      x.flying--;
      if (h === who.pin.hash) { x.n = 0; if (!x.flying && tries.get(k) === x) tries.delete(k); return { ok: true, grant: make(who.id, station, now(), passPrint(who)) }; }
      if (now() - x.first >= LOCK_MS && x.lockedUntil <= now()) { x.n = 0; x.first = now(); }
      x.n++;
      if (x.n >= FREE_TRIES) { x.lockedUntil = now() + LOCK_MS; if (!x.told && o.alert) { x.told = true; try { o.alert({ key: 'pin-grant-locked:' + k, kind: 'pin-locked', station: String(station), note: '🔒 ' + x.n + ' wrong PINs for ' + (who.name || empId) + ' on tablet ' + station + ' — the hub refuses that person\'s privileged changes from it for 15 minutes. If this was not a fumble, revoke the tablet (Admin → Devices).' }); } catch (e) {} } }
      tries.set(k, x);
      return { ok: false, refused: 'wrong PIN' };
    }, function (e) { x.flying--; throw e; });
  }
  /* @permission @hub — a RISKY DOOR (owner 10/18: "Server checks PIN on risky actions" — a card refund or void, a group text, a new
     device's setup code, a saved card erased; hub/riskdoors.js): a grant the hub signed, for this tablet, still good NOW, from a PIN
     typed in the last DOOR_MS (30 minutes). A renewal keeps its PIN's time (since), so it never stretches a door the way it may
     stretch a privileged fact's pass — a lost tablet's leftover pass opens none of these. null, or why not */
  function door(g, station, who) {
    const bad = genuine(g, station, null) || current(g, who); if (bad) return bad;
    if (now() > g.exp) return 'the PIN pass has ended';
    if (now() - g.since > DOOR_MS) return 'the PIN was entered more than 30 minutes ago';
    return null;
  }
  /* @permission @hub — a grant still good, renewed without the PIN (the person keeps working), up to 12 hours from the PIN */
  function renew(g, station, who) {
    const bad0 = genuine(g, station, null), bad = bad0 || current(g, who); if (bad) return { ok: false, refused: bad0 ? bad : bad + ' — the PIN again, please' };
    if (now() > g.exp) return { ok: false, refused: 'the PIN grant has ended — the PIN again, please' };
    if (now() - g.since > MAX_SESSION_MS) return { ok: false, refused: 'twelve hours since the PIN — the PIN again, please' };
    return { ok: true, grant: make(g.emp, station, g.since, g.pf) };
  }
  return { check: check, renew: renew, verify: verify, door: door, current: current, DOOR_MS: DOOR_MS, TTL_MS: TTL_MS, GRACE_MS: GRACE_MS, MAX_SESSION_MS: MAX_SESSION_MS, FREE_TRIES: FREE_TRIES, LOCK_MS: LOCK_MS };
}
module.exports = { grantsFor: grantsFor, pinPrint: pinPrint, passPrint: passPrint, TTL_MS: TTL_MS, GRACE_MS: GRACE_MS, DOOR_MS: DOOR_MS };

});
def("hub/projections.js", {"../core/registry":"core/registry.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* ============================================================================
 * PROJECTIONS — ONE READ MODEL ON THE HUB (2026-10-18, enterprise batch 2)
 * @hub @fold — one shared answer per aggregate, keyed by that aggregate's own head, followed one fact at a time and handed out frozen
 * ----------------------------------------------------------------------------
 * The 10/18 hub audit counted 13 memos and followers that each held their own copy of what the hub's facts fold to — the orders
 * up to five times over (the server's ready-text check, the card link, the automatic work, the tracking page, the archive watch,
 * the conflict check's follower), each worked out again from all history on a request or a timer. This is the one place they read
 * instead. A hub makes one (hub/hub.js) and hands its readers view(agg).
 *
 *   view(agg)     what aggregates/<agg>.js fold(hub.facts()) answers NOW — the same answer, canon for canon — worked out once per
 *                 move of that aggregate's own facts (src.head(agg), the hub's aggHead) and shared by every reader. It is READ-ONLY:
 *                 every object and list in it is frozen, and its Maps and Sets refuse set/add/delete/clear (a reader that tried to
 *                 change it throws instead of changing what every other reader sees). A reader may keep it as long as it likes: a
 *                 later fact never changes it — the next fact's view is a new object. Parts it shares with the facts are the facts'
 *                 own, frozen by the hub when it hands them out (hub.facts); nothing else is shared with anything that changes.
 *   live(agg)     the follower's own answer (core/incfold.js view(): the state's own records, changed by the next fact) — for the
 *                 hub's conflict check only, which copies each note it keeps; null for an aggregate this does not follow.
 *   follows(agg)  whether agg is followed one fact at a time: it carries inc, its fold reads only its own aggregate's facts (no
 *                 inc.accepts of its own) and its view hands out no function. Any other aggregate's view is its whole fold over
 *                 hub.facts() — keyed by its own head when it reads only its own facts, else by the hub's. A view that hands out a
 *                 function (the inbox's open(k)) closes over the state it was made from: a follower's state changes with the next
 *                 fact, a whole fold's never does — so such an aggregate is whole-folded, and its function answers as it always did.
 *   reset(agg)    start that aggregate again (a refused save took facts back out of its list); reset() starts every one again (a
 *                 new identity swapped the facts for copies — no follower may keep the old objects alive).
 *   stats()       per aggregate: views built, views handed out again, and whether it is followed (the proofs' count).
 *
 * src (the hub's own, hub/hub.js makeHub): log(agg) — a stable {size, since} over the aggregate's facts in arrival order;
 * follower(def, agg) — a follower with the hub's checkpoint policy (HUB_FOLLOW: one checkpoint); head(agg) — the aggregate's newest
 * position; headAll() — the hub's head; all() — every fact, frozen (hub.facts); freeze() — every fact frozen so far, without the
 * list, called before a follower steps them, so a view shares the facts' own parts instead of copying them.
 * ========================================================================== */
const registry = require('../core/registry');

const MAP_DOORS = ['set', 'delete', 'clear'], SET_DOORS = ['add', 'delete', 'clear'];

/* @hub @fold @error — what a shared read says to a reader that tried to change it: copy it first */
function refuseChange() { throw new TypeError('a shared read of the hub is read-only (hub/projections.js) — copy it before changing it'); }
/* @hub @fold — a Map or Set made read-only: its changing calls refuse (own, not enumerable — Object.keys and JSON never see them), then frozen */
function lockDoors(o, doors) { for (let i = 0; i < doors.length; i++) Object.defineProperty(o, doors[i], { value: refuseChange }); return Object.freeze(o); }
/* @hub @fold — a read-only copy of a fold's answer: every object, list, Map and Set copied once (a record in two lists stays one record;
   a null prototype stays null — incfold's cloneState rules) and frozen as it is made; a part ALREADY frozen — a fact's own payload, frozen
   by hub.facts — is the fact's and never changes, so it is shared, not copied (the copy costs what a whole fold costs, not twice it) */
function frozenCopy(v) {
  const seen = new Map();
  const c = function (x) {
    if (x === null || typeof x !== 'object') return x;
    const had = seen.get(x); if (had !== undefined) return had;
    let out;
    if (Array.isArray(x)) { if (Object.isFrozen(x)) return x; out = new Array(x.length); seen.set(x, out); for (let i = 0; i < x.length; i++) out[i] = c(x[i]); return Object.freeze(out); }
    if (x instanceof Map) { out = new Map(); seen.set(x, out); x.forEach(function (val, key) { out.set(c(key), c(val)); }); return lockDoors(out, MAP_DOORS); }
    if (x instanceof Set) { out = new Set(); seen.set(x, out); x.forEach(function (val) { out.add(c(val)); }); return lockDoors(out, SET_DOORS); }
    if (x instanceof Date) { out = new Date(x.getTime()); seen.set(x, out); return Object.freeze(out); }
    if (Object.isFrozen(x)) return x;
    /* a plain record copied whole by spread, which keeps V8's fast shape (measured 10/18: an order's 35 fields added one by one made every
       copy a slow dictionary — the orders view 7.6 MB; by spread 2.9 MB, less than the whole fold's own 3.6); its parts then copied in place */
    out = Object.getPrototypeOf(x) === null ? Object.assign(Object.create(null), x) : { ...x }; seen.set(x, out);
    const ks = Object.keys(out); for (let i = 0; i < ks.length; i++) { const y = out[ks[i]]; if (y !== null && typeof y === 'object') out[ks[i]] = c(y); }
    return Object.freeze(out);
  };
  return c(v);
}

/* @hub @fold — the hub's one read model: view(agg) frozen and shared, built once per move of that aggregate's facts — followed one fact
   at a time where the aggregate carries inc (the SAME follower the conflict check reads, so its state is held once), whole-folded otherwise */
function projectionsFor(src) {
  const followers = new Map(), memo = new Map(), counts = Object.create(null), handsFns = new Map();
  /* @hub @fold — the aggregate's fold reads only its own facts (inc with no accepts of its own): its own head says when its answer moved */
  function ownFacts(def) { return !!(def && def.inc && typeof def.inc.accepts !== 'function'); }
  /* @hub @fold — whether the aggregate's view hands out a function (asked once, of the view of nothing): a closure over the state it was made from */
  function fnsIn(agg, def) {
    if (handsFns.has(agg)) return handsFns.get(agg);
    let any = false; const seen = new Set();
    (function walk(x) { if (any || !x || typeof x !== 'object' || seen.has(x)) return; seen.add(x); Object.keys(x).forEach(function (k) { if (typeof x[k] === 'function') any = true; else walk(x[k]); }); })(def.inc.view(def.inc.init()));
    handsFns.set(agg, any); return any;
  }
  /* @hub @fold — whether an aggregate is followed one fact at a time: it carries inc, reads only its own facts and its view hands out no function */
  function follows(agg) { const def = registry.aggregate(agg); return ownFacts(def) && !fnsIn(agg, def); }
  /* @hub @fold — one aggregate's count of views built and handed out again */
  function countOf(agg) { return counts[agg] || (counts[agg] = { builds: 0, hits: 0 }); }
  /* @hub @fold — the follower's own answer now, every fact filed so far stepped in (frozen first); the state's own records: read, copied, never kept */
  function live(agg) {
    if (!follows(agg)) return null;
    let f = followers.get(agg);
    if (!f) { f = { log: src.log(agg), fw: src.follower(registry.aggregate(agg), agg) }; followers.set(agg, f); }
    if (typeof src.freeze === 'function') src.freeze();
    const v = f.fw(f.log); f.fed = f.log.size();   /* how far it has read: cutBack keeps it while its list is at least that long */
    return v;
  }
  /* @hub @fold — §1094 (12/12): the follower's own running STATE, every fact filed so far stepped in, with no view worked out — for a question its
     own Maps answer at once (hub/authority.js orderHeld: is this ticket id held); read, never kept or changed. The same follower live() reads
     (its state held once — no copy, nothing new kept: a small server's memory); null for an aggregate this does not follow */
  function state(agg) {
    if (!follows(agg)) return null;
    let f = followers.get(agg);
    if (!f) { f = { log: src.log(agg), fw: src.follower(registry.aggregate(agg), agg) }; followers.set(agg, f); }
    if (typeof f.fw.peek !== 'function') return null;
    if (typeof src.freeze === 'function') src.freeze();
    const st = f.fw.peek(f.log); f.fed = f.log.size();
    return st;
  }
  /* @hub @fold — what the aggregate's fold answers over every fact now, frozen and shared; worked out again only when its facts moved */
  function view(agg) {
    const def = registry.aggregate(agg); if (!def) throw new Error('hub/projections: no aggregate "' + agg + '"');
    const fol = follows(agg), k = ownFacts(def) ? 'a' + src.head(agg) : 'h' + src.headAll(), m = memo.get(agg), n = countOf(agg);
    if (m && m.k === k) { n.hits++; return m.v; }
    const v = frozenCopy(fol ? live(agg) : def.fold(src.all()));
    memo.set(agg, { k: k, v: v }); n.builds++;
    return v;
  }
  /* @hub @fold — start one aggregate again (its list was shortened), or every one (the facts were swapped for copies) */
  function reset(agg) { if (agg == null) { followers.clear(); memo.clear(); return; } followers.delete(agg); memo.delete(agg); }
  /* @hub @fold — facts taken back off the end (a save the store refused): only what READ them starts again — a follower that read past
     its aggregate's list as it now stands, a view built at a head that is gone; what was built before them is still the truth and is
     kept. 10/18 review: starting the aggregate again on every refused retry rebuilt whole folds (a tracker lookup ~300 ms) for as long
     as the disk refused writes, from every tablet retrying (§915) */
  function cutBack() {
    followers.forEach(function (f, agg) { if ((f.fed || 0) > f.log.size()) followers.delete(agg); });
    memo.forEach(function (m, agg) { const def = registry.aggregate(agg); if (m.k !== (ownFacts(def) ? 'a' + src.head(agg) : 'h' + src.headAll())) memo.delete(agg); });
  }
  /* @hub @fold @proof — per aggregate: views built, views handed out again, followed or whole-folded */
  function stats() { const out = Object.create(null); Object.keys(counts).forEach(function (a) { out[a] = { builds: counts[a].builds, hits: counts[a].hits, followed: follows(a), live: followers.has(a) }; }); return out; }
  return { view: view, live: live, state: state, follows: follows, reset: reset, cutBack: cutBack, stats: stats };
}

module.exports = { projectionsFor: projectionsFor, frozenCopy: frozenCopy };

});
def("modules/asks.js", {}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
/* @facts @catalog — WHAT IS ASKED WITH A DISH, AND WHEN IT IS SERVED (facts/modules/asks.js): the questions of an item read into one plain list, for the register, the guests' page and the hub alike.
   This repo's own file.

   A question is written on the item itself, or is a shared list many dishes ask (menu.list: the dressings once, for every salad). An answer may ask something more ("House salad" asks for the dressing) and
   may be served only at certain hours. flat() makes of all that one list in the order it is asked: each question with its options, `if: [question, option]` where it is only asked after that answer, and `from` the shared list it is. What
   somebody picked is then a list beside it, and a question that is not asked has nothing picked. */
'use strict';
const DEEP = 4, MANY = 40;
/* @facts @validate — text up to max long; empty only where allowed */
function text(v, max, mayBeEmpty) { return typeof v === 'string' && (mayBeEmpty || v.trim().length > 0) && v.length <= max; }
/* @facts @validate — an id that can be a key: short, and none of the words an object already has */
function isId(v) { return text(v, 64) && !/^(__proto__|constructor|prototype)$/.test(v); }
/* @facts @validate @money — whole cents from zero up, never a dollar decimal */
function isCents(v) { return Number.isSafeInteger(v) && v >= 0 && v <= 10000000; }
/* @facts @validate — nothing on a fact that nobody declared */
function only(p, names) { const x = Object.keys(p).filter(function (k) { return names.indexOf(k) < 0; }); return x.length ? '"' + x[0] + '" does not belong on this fact' : null; }
/* @facts @validate @catalog — the options of a question: a name and whole cents each, what it asks next (a shared list) and when it is served */
function options(v) {
  if (!Array.isArray(v) || !v.length || v.length > 60) return 'a group has 1 to 60 options';
  for (const o of v) { if (!o || typeof o !== 'object' || !text(o.name, 60) || !isCents(o.cents) || only(o, ['name', 'cents', 'ask', 'time'])) return 'an option is a name and whole cents'; if ((o.ask !== undefined && !isId(o.ask)) || (o.time !== undefined && !isId(o.time))) return 'what an option asks next, and when it is served, are names of a list and of hours'; }
  return null;
}
/* @facts @validate @catalog — how many may be picked */
function many(g) { return !Number.isInteger(g.min) || !Number.isInteger(g.max) || g.min < 0 || g.max < 1 || g.min > g.max || g.min > g.options.length ? 'min and max say how many may be picked' : null; }
/* @facts @validate @catalog — an item's choices: groups like Patty or Extras, each with how many may be picked and its options, or the name of a shared list */
function choices(v) {
  if (!Array.isArray(v) || v.length > 20) return 'choices are up to 20 groups';
  for (const g of v) {
    if (g && typeof g === 'object' && g.list !== undefined) { if (!isId(g.list) || only(g, ['list'])) return 'a shared list is asked by its name alone'; continue; }
    if (!g || typeof g !== 'object' || !text(g.name, 60) || only(g, ['name', 'min', 'max', 'options'])) return 'a group of choices has a name, how many (min, max) and its options'; const why = options(g.options) || many(g); if (why) return why;
  }
  return null;
}
/* @facts @catalog — a name as it is compared: small letters, no space around it */
const same = function (n) { return String(n).trim().toLowerCase(); };
/* @facts @catalog — an item's questions as they are asked now, in order. x: {lists, times, short}: the shared lists and the hours by their ids, and the names that ran out (small letters) */
function flat(raw, x) {
  const out = [];
  const add = function (g, after, path) {
    const from = g.list; if (g.list) { const l = x.lists.get(g.list); if (!l || l.gone || !l.options.length || path.indexOf(g.list) >= 0) return; path = path.concat(g.list); g = l; } if (out.length >= MANY) return;
    const at = out.length, q = { name: g.name, min: g.min, max: g.max, options: g.options.map(function (o) { const y = { name: o.name, cents: o.cents }, t = o.time && x.times.get(o.time); if (x.short.has(same(o.name))) y.out = true; if (t && !t.gone) y.time = t; return y; }) }; if (after) q.if = after; if (from) q.from = from; out.push(q);
    if (path.length < DEEP) g.options.forEach(function (o, i) { if (o.ask) add({ list: o.ask }, [at, i], path); });
  };
  raw.forEach(function (g) { add(g, null, []); }); return out;
}
/* @facts @order @catalog — which of the questions are asked, with what is picked so far: a list of yes and no beside them. picked(question, option) says whether it is */
function asked(list, picked) { const on = []; list.forEach(function (g, k) { on.push(!g.if || (on[g.if[0]] && !!picked(g.if[0], g.if[1]))); }); return on; }
/* @facts @order @catalog — how many must be picked of a question: what ran out cannot be, nor, with a moment given, what is not served then */
function need(g, at) { return Math.min(g.min, g.options.filter(function (o) { return !o.out && (at === undefined || served(o.time, at)); }).length); }
/* @facts @catalog — questions as they are written, read with the menu as it is (menu.js, view) */
function flatBy(raw, view) { const of = function (l, k) { return new Map(l.map(function (x) { return [x[k], x]; })); }; return flat(raw, { lists: of(view.lists, 'list'), times: of(view.times, 'time'), short: new Map(view.short.map(function (x) { return [same(x.name), x]; })) }); }
/* @facts @order @render — what is on a dish, and how it is wanted, in the cook's words. n: 1 no, 2 extra, 3 light, 4 on the side */
function how(w, n) { return n === 4 ? w[0].toUpperCase() + w.slice(1) + ' on the side' : ['', 'No ', 'Extra ', 'Light '][n] + w; }

const clocks = new Map();
/* @clock @validate — what the clock on the wall of a place says at a moment, or null when there is no such place */
function clockOf(tz) { if (!clocks.has(tz)) { let f = null; try { f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', weekday: 'short', hour: 'numeric', minute: 'numeric' }); } catch (e) { /* no such place */ } clocks.set(tz, f); } return clocks.get(tz); }
/* @clock @validate — a minute of the day; the days of the week, 0 for Sunday, each once; a zone there is */
function minute(v) { return Number.isInteger(v) && v >= 0 && v < 1440; }
/* @clock @validate — see above */
function days(v) { return Array.isArray(v) && v.length <= 7 && v.every(function (d, i) { return Number.isInteger(d) && d >= 0 && d <= 6 && v.indexOf(d) === i; }); }
/* @clock @validate — see above */
function zone(v) { return text(v, 60) && !!clockOf(v); }
/* @clock — the day of the week and the minute of the day at a moment, in a zone; without one by this device's own clock */
function wall(tz, at) { const f = tz ? clockOf(tz) : null, t = new Date(at), o = {}; if (!f) return { day: t.getDay(), minute: t.getHours() * 60 + t.getMinutes() }; f.formatToParts(t).forEach(function (x) { o[x.type] = x.value; }); return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday), minute: +o.hour * 60 + +o.minute }; }
/* @clock @catalog — is {days, from, until, tz} on at a moment. Past midnight it still belongs to the evening it began */
function isOn(d, at) { const w = wall(d.tz, at), m = w.minute, night = d.until <= d.from; return m >= d.from && (night || m < d.until) ? d.days.indexOf(w.day) >= 0 : night && m < d.until ? d.days.indexOf((w.day + 6) % 7) >= 0 : false; }
/* @clock @catalog — are these hours on at a moment: one of their spans is. No hours at all: always */
function served(t, at) { return !t || t.gone || !t.spans.length || t.spans.some(function (s) { return isOn({ days: t.days, from: s.from, until: s.until, tz: t.tz }, at); }); }
/* @clock @render — a minute of the day as people say it: 11 am, 5:30 pm */
function oclock(m) { const h = Math.floor(m / 60), r = m % 60; return (h % 12 || 12) + (r ? ':' + String(r).padStart(2, '0') : '') + (h < 12 ? ' am' : ' pm'); }
/* @clock @identity — the last birthday that makes somebody so old on this day: whoever was born then or before is old enough. Born on the 29th of February, one is a year older on the 1st of March */
function born(now, age) { const d = new Date(now.getFullYear() - age, now.getMonth(), now.getDate()); return d.getMonth() === now.getMonth() ? d : new Date(now.getFullYear() - age, now.getMonth() + 1, 0); }
/* @clock @render — hours in words: "11 am to 2 pm and 5 pm to 10 pm", with the days when it is not every day */
function hours(t) { const D = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']; return t.spans.map(function (s) { return oclock(s.from) + ' to ' + oclock(s.until); }).join(' and ') + (t.days.length === 7 ? '' : ', ' + t.days.slice().sort(function (a, b) { return a - b; }).map(function (d) { return D[d]; }).join(', ')); }

/* @facts @validate @tax — taxes of their own on a thing, beside the sales tax: up to six, each once, with its rate in millionths (100000 is 10%) */
function levies(v) { return Array.isArray(v) && v.length && v.length <= 6 && v.every(function (x, i) { return x && typeof x === 'object' && text(x.name, 40) && isPpm(x.ppm) && !only(x, ['name', 'ppm']) && v.findIndex(function (y) { return y.name === x.name; }) === i; }) ? null : 'levies are up to six taxes, each with a name and a rate'; }
/* @facts @validate @tax — a rate above nothing and up to a half */
function isPpm(v) { return Number.isInteger(v) && v > 0 && v <= 500000; }
/* @facts @validate — are two values the same, in whatever order their parts are named: a fact that came over the wire names them in its own */
function alike(a, b) { if (a === b) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false; const k = Object.keys(a); return k.length === Object.keys(b).length && k.every(function (n) { return Object.prototype.hasOwnProperty.call(b, n) && alike(a[n], b[n]); }); }
module.exports = { alike: alike, born: born, levies: levies, isPpm: isPpm, text: text, isId: isId, isCents: isCents, only: only, options: options, many: many, choices: choices, flat: flat, asked: asked, need: need, flatBy: flatBy, how: how, same: same, clockOf: clockOf, minute: minute, days: days, zone: zone, isOn: isOn, served: served, oclock: oclock, hours: hours };

});
def("modules/cards.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js","./checks":"modules/checks.js","./menu":"modules/menu.js","./settings":"modules/settings.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @facts @module @card @money — CARD READERS: a screen asks for a card, and the hub, which alone talks to the reader, writes down every step of what came of it. A screen can be closed, a phone
   can lose its connection and the hub can be started again in the middle: what was asked, what was sent and what the card company said are facts, so nobody has to guess whether a card was charged.

     card.ask      a screen asks: this check, this reader, this much, this tip. Never sent when it is old: a phone that comes back an hour later must not make a reader ask for a card. The hub looks up what became of it
     card.stop     never mind, if no card was charged yet
     card.back     a manager gives money back to a card
     card.settle   nobody, not even the card company, could say how one ended: a manager looked it up and says so
     card.now      the hub's word on one of them: sent, unknown, paid or no. Only the hub writes it
     card.link     somebody working gives a guest a link to one check, to pay it on their own phone. Whoever has the link sees that check and nothing else.
                   With `here` it is the register's own: somebody working types the card in there (packs/restaurant/typed.js), and it is good for an hour
     card.unlink   the link does not work any more
     card.web      a card typed in on a guest's own phone, for a link or with an order (facts/pay.js). Only the hub writes it, and what it got from the card company's field is in no fact
     card.close    a manager: take these cards that are only held, with the tips as they stand now
     card.took     the hub's word on taking one that was held. Only the hub writes it
     card.readers  which readers there are. Only the hub writes it

   An ask with hold only holds the money of the check: "paid" then means that the card is good for it. The guest writes a tip on the slip, somebody types it in, and the hub takes both together, once,
   at closing. Until then nothing was charged, and nothing need be given back.

   No card number is ever here: the last four digits, the brand, and the card company's own number for the payment. The money itself goes on the check as a check.pay the hub writes. */
const { defineModule } = require('./define');
const incfold = require('../core/incfold');
const { hasPay } = require('./checks'), { isId } = require('./menu');
const { partyPart } = require('./settings');
const AGG = 'cards', FRESH = 90000, HELD = 300000, MOST = 1e7, STATES = ['sent', 'unknown', 'paid', 'no'];
/* @facts @validate — the small checks every fact here needs */
const isCents = function (v) { return Number.isSafeInteger(v) && v >= 0 && v <= MOST; }, text = function (v, max, empty) { return typeof v === 'string' && v.length <= max && (empty || v.trim().length > 0); };
/* @facts @validate — refuses a field nobody defined, so nothing slips in unread */
function only(p, names) { const x = Object.keys(p).find(function (k) { return names.indexOf(k) < 0; }); return x ? 'nobody knows what ' + x + ' is' : null; }
/* @facts @validate — a fact with its shape checked, whatever was sent */
const on = function (fn) { return function (p) { return !p || typeof p !== 'object' || Array.isArray(p) ? 'the payload is an object' : fn(p); }; };
/* @facts @validate @card — a card asked for */
function vAsk(p) { return !isId(p.ask) ? 'ask names this one' : !isId(p.check) || !isId(p.pay) ? 'check and pay say what it pays' : !text(p.reader, 40) ? 'reader says which one' : !isCents(p.cents) || !isCents(p.tip) || !p.cents ? 'cents and tip are whole cents' : p.cents + p.tip > MOST ? 'that is too much for one card' : p.seat != null && !(Number.isInteger(p.seat) && p.seat >= 1 && p.seat <= 100) ? 'seat is a number from 1' : p.practice != null && p.practice !== true ? 'practice is true, or left out' : p.hold != null && (p.hold !== true || p.tip) ? 'a card that is held has no tip yet' : p.party !== undefined && !partyPart(p.party) ? 'party is the gratuity the guest was shown' : only(p, ['ask', 'by', 'check', 'pay', 'reader', 'cents', 'tip', 'seat', 'practice', 'hold', 'party']); }
/* @facts @validate @card @refund — money given back to a card */
function vBack(p) { return !isId(p.ask) ? 'ask names this one' : !isId(p.check) || !isId(p.pay) ? 'check and pay say which payment' : !isCents(p.cents) || !isCents(p.tip) || p.cents + p.tip < 1 ? 'cents and tip are whole cents, and not both nothing' : p.forgive != null && !(isCents(p.forgive) && p.forgive <= p.cents) ? 'forgive is whole cents, no more than is given back' : !text(p.reason, 200) ? 'say why' : only(p, ['ask', 'check', 'pay', 'cents', 'tip', 'reason', 'forgive']); }
/* @facts @validate @card — the hub's word. An unknown one keeps what is known: the number it was sent under */
function vNow(p) { return !isId(p.ask) ? 'ask names this one' : STATES.indexOf(p.state) < 0 ? 'state is one of ' + STATES.join(', ') : p.cents != null && !isCents(p.cents) ? 'cents is what the card gave' : ['why', 'brand', 'last4', 'ref', 'order'].some(function (k) { return p[k] != null && !text(p[k], k === 'why' ? 200 : 40, true); }) ? 'words are short' : p.last4 && !/^\d{4}$/.test(p.last4) ? 'last4 is four digits, never more of a card' : ['practice', 'declined', 'lost'].some(function (k) { return p[k] != null && p[k] !== true; }) ? 'practice, declined and lost are true, or left out' : only(p, ['ask', 'state', 'why', 'cents', 'brand', 'last4', 'ref', 'order', 'practice', 'declined', 'lost']); }
/* @facts @validate @card — the hub's word on taking a card that was held */
function vTook(p) { return !isId(p.ask) ? 'ask names this one' : STATES.indexOf(p.state) < 0 ? 'state is one of ' + STATES.join(', ') : (p.cents != null && !isCents(p.cents)) || (p.over != null && !isCents(p.over)) ? 'cents is what was taken' : p.why != null && !text(p.why, 200, true) ? 'words are short' : only(p, ['ask', 'state', 'cents', 'why', 'over']); }
/* @facts @validate @card @settings — the readers */
function vReaders(p) { return !Array.isArray(p.list) || p.list.length > 60 || !p.list.every(function (r) { return r && typeof r === 'object' && text(r.reader, 40) && text(r.name, 60) && (r.practice == null || r.practice === true) && !only(r, ['reader', 'name', 'practice']); }) ? 'list says which readers there are' : p.online != null && ['', 'practice', 'live'].indexOf(p.online) < 0 ? 'online says whether cards are taken online' : only(p, ['list', 'online']); }
/* @facts @validate @card — a link is long enough that nobody guesses one */
const isLink = function (v) { return typeof v === 'string' && /^[\w-]{20,60}$/.test(v); };
/* @facts @validate @card — a card from a guest's own phone: for a link, or for an order */
function vWeb(p) { return !isLink(p.ask) ? 'ask names this one' : !isId(p.check) || !isId(p.pay) || !isId(p.by) ? 'check, pay and by say what it pays' : !isCents(p.cents) || !isCents(p.tip) || !p.cents || p.cents + p.tip > MOST ? 'cents and tip are whole cents' : (p.link == null) === (p.web == null) || !isLink(p.link || p.web) ? 'it is for a link or for an order' : ['hold', 'practice'].some(function (k) { return p[k] != null && p[k] !== true; }) ? 'hold and practice are true, or left out' : p.party !== undefined && !partyPart(p.party) ? 'party is the gratuity the guest was shown' : only(p, ['ask', 'by', 'check', 'pay', 'cents', 'tip', 'link', 'web', 'hold', 'practice', 'party']); }

/* @facts @fold @card — one fact onto the whole: asks (Map ask → what is known), readers. The first ask under an id stands; paid and no are final, also when
   the hub's clock was wrong for a while and an ending comes before its ask (early) */
function step(s, e) {
  const p = e.payload; if (e.type === 'card.readers') { s.readers = p.list; s.online = p.online || ''; s.n++; return; }
  if (e.type === 'card.link') { if (!s.links.has(p.link)) s.links.set(p.link, { link: p.link, check: p.check, by: p.by, at: e.at, off: false, here: p.here === true }); s.n++; return; } if (e.type === 'card.unlink') { const l = s.links.get(p.link); if (l) l.off = true; s.n++; return; }
  if (e.type === 'card.close') { s.asks.forEach(function (x) { if (onHold(x) && x.took !== 'sent' && x.took !== 'unknown' && e.payload.asks.indexOf(x.ask) >= 0) x.close = true; }); s.n++; return; } const a = s.asks.get(p.ask);
  if (e.type === 'card.ask' || e.type === 'card.back' || e.type === 'card.web') { if (!a) s.asks.set(p.ask, { ask: p.ask, kind: e.type === 'card.back' ? 'back' : 'pay', link: p.link || '', web: p.web || '', check: p.check, pay: p.pay, reader: p.reader || null, cents: p.cents, tip: p.tip, seat: p.seat || null, party: p.party, reason: p.reason || '', forgive: p.forgive || 0, by: String(e.actor), at: e.at, hubAt: e.hubAt || 0, state: 'asked', stop: false, settle: null, why: '', got: null, practice: !!p.practice, hold: !!p.hold, took: '', tookAt: 0, tookCents: null, tookWhy: '', over: 0, word: null, close: false, brand: '', last4: '', ref: '', order: '', sentAt: 0, endAt: 0, declined: false, lost: false }); if (!a && s.early.has(p.ask)) step(s, s.early.get(p.ask)); if (!a && s.early.has('took ' + p.ask)) step(s, s.early.get('took ' + p.ask)); }
  else if (!a) { if (e.type === 'card.took') s.early.set('took ' + p.ask, e); if (e.type === 'card.now' && (p.state === 'paid' || p.state === 'no')) s.early.set(p.ask, e); return; }
  else if (e.type === 'card.took') { if (a.took !== 'paid') { a.took = p.state; a.tookAt = e.at; a.tookCents = p.cents == null ? null : p.cents; a.tookWhy = p.why || ''; a.over = p.over || 0; a.close = false; if (p.state !== 'unknown') a.word = null; } }
  else if (e.type === 'card.stop') a.stop = true;
  else if (e.type === 'card.settle') a[onHold(a) && a.took ? 'word' : 'settle'] = { charged: p.charged, cents: p.cents == null ? null : p.cents, note: p.note, by: String(e.actor) };
  else if (e.type === 'card.now' && a.state !== 'paid' && a.state !== 'no') { a.state = p.state; ['why', 'brand', 'last4', 'ref', 'order'].forEach(function (k) { if (p[k] != null) a[k] = p[k]; }); if (p.cents != null) a.got = p.cents; if (p.practice) a.practice = true; if (p.declined) a.declined = true; if (p.lost) a.lost = true; if (p.state === 'sent') a.sentAt = e.at; if (p.state === 'paid' || p.state === 'no') a.endAt = e.at; }
  s.n++;
}
const INC = { init: function () { return { asks: new Map(), readers: [], online: '', links: new Map(), early: new Map(), n: 0 }; }, step: step, view: function (s) { const all = Array.from(s.asks.values()); return { asks: all, byId: s.asks, readers: s.readers, online: s.online, links: s.links, open: all.filter(open), held: all.filter(onHold), n: s.n }; } };
/* @facts @card — whether nobody knows yet how it ended */
function open(a) { return a.state !== 'paid' && a.state !== 'no'; }
/* @facts @card — whether a card is good for its check and its money was not taken yet */
function onHold(a) { return a.kind === 'pay' && a.hold && a.state === 'paid' && a.took !== 'paid'; }
/* @facts @fold @card — every ask from the facts, whatever order they came in */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

/* ---------- what the hub looks at before it takes one ---------- */
const seen = new WeakMap();
/* @facts @hub @card — the hub's own list of what was asked, with this send's earlier facts on top. The list of all facts is read once, then only what is new */
function book(held) {
  let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, s: INC.init() }); for (; b.n < held.master.length; b.n++) if (held.master[b.n].aggregate === AGG) step(b.s, held.master[b.n]);
  const mine = held.staged.filter(function (e) { return e.aggregate === AGG; }); if (!mine.length) return b.s; const s = { asks: new Map(Array.from(b.s.asks, function (kv) { return open(kv[1]) || onHold(kv[1]) || mine.some(function (e) { return e.payload.ask === kv[0]; }) ? [kv[0], Object.assign({}, kv[1])] : kv; })), readers: b.s.readers, online: b.s.online, links: new Map(Array.from(b.s.links, function (kv) { return [kv[0], Object.assign({}, kv[1])]; })), early: new Map(b.s.early), n: 0 }; mine.forEach(function (e) { step(s, e); }); return s;
}
/* @facts @hub @card @money — why this ask cannot be: taken already, a reader that is not there or busy, or a card on this check nobody knows the end of */
function askRule(p, who, staff, e, held) {
  const s = book(held), all = Array.from(s.asks.values()).filter(open); if (s.asks.has(p.ask)) return 'that was asked already'; if (Array.from(s.asks.values()).some(function (a) { return a.kind === 'pay' && a.pay === p.pay && a.state !== 'no'; })) return 'that payment was asked for already';
  if (hasPay(held, p.check, p.pay)) return 'that payment is written down already'; if (e.at - Date.now() > FRESH) return 'the clock of this screen is ahead of the hub\'s. Set it right, then ask again'; if (Date.now() - e.at > FRESH) return null;   /* too late to send: the hub looks up whether it was charged before (facts/cards/desk.js) */
  const r = s.readers.find(function (y) { return y.reader === p.reader; }); if (!r) return 'that card reader is not connected to the hub'; if (!!r.practice !== !!p.practice) return 'that card reader was changed. Load this page again, then ask again';
  if (all.some(function (a) { return a.check === p.check && a.state === 'unknown'; })) return 'nobody knows yet whether the last card on this check was charged. Do not charge another one before that is settled';
  return all.some(function (a) { return a.kind === 'pay' && a.reader === p.reader && a.state !== 'unknown' && Date.now() - (a.sentAt || a.hubAt || a.at) < HELD; }) ? 'that card reader is busy with another check' : null;
}
/* @facts @hub @card — whether a card is being charged for a check at this moment, by the hub's own list (facts/modules/checks.js asks before dishes leave a check) */
function charging(held, check) { return Array.from(book(held).asks.values()).some(function (a) { return a.kind === 'pay' && a.check === check && open(a); }); }
/* @facts @hub @card @refund — how much of a check is on its way back to cards at this moment, or nobody knows yet whether it went */
function goingBack(held, check) { return Array.from(book(held).asks.values()).reduce(function (n, a) { return a.kind === 'back' && a.check === check && open(a) ? n + a.cents : n; }, 0); }
/* @facts @card — a card that was held and is on its way to being taken: nobody knows yet what came of it */
function taking(a) { return onHold(a) && (a.took === 'sent' || a.took === 'unknown'); }
/* @facts @hub @card @refund — why money cannot go back to a card now. How much is left of the payment is checked where the checks are: the hub's card desk (facts/cards/desk.js) */
function backRule(p, who, staff, e, held) { const s = book(held), l = Array.from(s.asks.values()), paid = l.find(function (a) { return a.kind === 'pay' && a.pay === p.pay && a.check === p.check && a.state === 'paid'; }); return s.asks.has(p.ask) ? 'that was asked already' : e.at - Date.now() > FRESH ? 'the clock of this screen is ahead of the hub\'s. Set it right, then ask again' : Date.now() - e.at > FRESH ? null : !paid ? 'that payment did not come in on this reader' : taking(paid) ? 'that card is being taken at this moment. Try again in a minute' : l.some(function (a) { return a.kind === 'back' && a.pay === p.pay && open(a); }) ? 'something is being given back on that payment already. Wait for its end' : require('./checks').onCard(held, p.check, p.cents, p.forgive); }

const own = { authority: 'self', self: 'by' }, hub = { authority: 'hub-only' };
const CARDS = defineModule({
  name: 'cards', version: 1, layer: 'operations', requires: ['staff', 'checks'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'cards asked for at a reader, and what the hub knows came of each' },
  facts: {
    'card.ask': Object.assign({ validate: on(vAsk), rule: askRule, doc: 'A card asked for. payload {ask, by, check, pay, reader, cents, tip, seat?, practice?, hold?, party?}. hold: only hold the money, the tip comes later.' }, own),
    'card.stop': Object.assign({ validate: on(function (p) { return isId(p.ask) ? only(p, ['ask', 'by']) : 'ask names this one'; }), doc: 'Never mind, if no card was charged yet. payload {ask, by}.' }, own),
    'card.back': { authority: 'needs:void', pin: true, validate: on(vBack), rule: backRule, doc: 'Money given back to a card. payload {ask, check, pay, cents, tip, reason, forgive?}.' },
    'card.settle': { authority: 'needs:adjust', pin: true, validate: on(function (p) { return !isId(p.ask) ? 'ask names this one' : typeof p.charged !== 'boolean' ? 'charged is yes or no' : !text(p.note, 200) ? 'say where you looked' : p.cents != null && !(p.charged && isCents(p.cents) && p.cents) ? 'cents is what the card gave' : only(p, ['ask', 'charged', 'cents', 'note']); }), rule: function (p, who, staff, e, held) { const a = book(held).asks.get(p.ask); return !a ? 'there is no such card' : a.took === 'unknown' ? (p.cents > a.tookCents ? 'the card was asked for $' + (a.tookCents / 100).toFixed(2) + ', so it gave no more than that' : null) : a.took === 'no' && onHold(a) && p.charged ? (p.cents > a.cents + a.tip ? 'the card was asked for $' + ((a.cents + a.tip) / 100).toFixed(2) + ', so it gave no more than that' : null) : a.state !== 'unknown' ? 'how that one ended is known' : p.cents > a.cents + a.tip ? 'the card was asked for $' + ((a.cents + a.tip) / 100).toFixed(2) + ', so it gave no more than that' : p.charged && a.kind === 'back' && !hasPay(held, a.check, a.pay) ? 'that payment is not on the check, so nothing can have gone back from it' : null; }, doc: 'A manager looked up how one ended, or took a held card that the hub could not take in the card account. payload {ask, charged, cents?, note}.' },
    'card.close': { authority: 'needs:adjust', pin: true, validate: on(function (p) { return !isId(p.close) ? 'close names this closing' : !Array.isArray(p.asks) || !p.asks.length || p.asks.length > 1000 || !p.asks.every(isId) ? 'asks names the cards, up to 1000' : only(p, ['close', 'asks']); }), rule: function (p, who, staff, e) { return e.at - Date.now() > FRESH ? 'the clock of this screen is ahead of the hub\'s. Set it right, then take them' : Date.now() - e.at > FRESH ? 'this closing came too late. Look at the slips and take the cards again' : null; }, doc: 'Take these held cards, with their tips as they stand. payload {close, asks}.' },
    'card.link': Object.assign({ validate: on(function (p) { return !isLink(p.link) ? 'link is 20 to 60 letters and digits' : !isId(p.check) ? 'check says which one' : p.here !== undefined && p.here !== true ? 'here is true, or left out' : only(p, ['link', 'by', 'check', 'here']); }), rule: function (p, who, staff, e, held) { return book(held).links.has(p.link) ? 'that link is there already' : null; }, doc: 'A link for a guest to pay one check, or (here) the register\'s own number for a card that is typed in there. payload {link, by, check, here?}.' }, own),
    'card.unlink': Object.assign({ validate: on(function (p) { return !isLink(p.link) ? 'link names it' : only(p, ['link', 'by']); }), doc: 'That link does not work any more. payload {link, by}.' }, own),
    'card.web': Object.assign({ validate: on(vWeb), doc: 'A card from a guest\'s own phone. payload {ask, by, check, pay, cents, tip, link or web, hold?, practice?}.' }, hub),
    'card.took': Object.assign({ validate: on(vTook), doc: 'The hub\'s word on taking a card that was held. payload {ask, state, cents?, why?, over?}. over: more was taken than is on the check, so this much is still to go back.' }, hub),
    'card.now': Object.assign({ validate: on(vNow), doc: 'The hub\'s word on one. payload {ask, state, why?, cents?, brand?, last4?, ref?, order?, practice?, declined?, lost?}. declined: the card company itself said no. lost: it had not heard of it, so the hub looks again later.' }, hub),
    'card.readers': Object.assign({ validate: on(vReaders), doc: 'The readers there are. payload {list: [{reader, name, practice?}], online?}. online: cards are taken on guests\' phones, live or for practice.' }, hub)
  }
});
/* @facts @card @order — the held card of an online order that did not give its money when it was asked for, or nobody knows: then nothing may be sent for it. null when there is none */
function owing(held, web) { return Array.from(book(held).asks.values()).find(function (a) { return a.web === web && onHold(a) && (a.took === 'no' || a.took === 'unknown'); }) || null; }
module.exports = { owing: owing, CARDS: CARDS, fold: fold, AGG: AGG, INC: INC, open: open, onHold: onHold, charging: charging, goingBack: goingBack, FRESH: FRESH };

});
def("modules/checks.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js","../core/hlc":"core/hlc.js","./menu":"modules/menu.js","./asks":"modules/asks.js","./settings":"modules/settings.js","./gifts":"modules/gifts.js","./cards":"modules/cards.js","./past":"modules/past.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
/* @facts @module @order @money — A RESTAURANT'S CHECKS: every table, counter and to-go order, what the kitchen has to make, and what was paid, as facts every
   register and kitchen screen shares. This repo's own file. Two people may work on one check at once, on two screens, and both keep what they did.

     check.open     a check begins: dine-in, counter, to-go, drive-thru, phone or delivery. The sales tax rate is copied onto it, so a later rate never changes it.
     check.set      its table, name, guests, server or kind changes, field by field. `gone` puts away a check nothing was ever sold on.
     check.item     one line: the item, its price and choices AS THEY WERE when rung, for which seat, for which kitchen station. `instead`: it takes the place of a line
                    the kitchen does not have yet, in one step.
     check.drop     a line taken off again before the kitchen had it. Anybody may.
     check.return   things of a sale brought back to a store: the sale stays what it was on its day, and what they came to is owed back
     check.send     lines go to the kitchen
     check.bump     the kitchen made them.      check.recall   it was bumped by mistake
     check.void     a line taken off AFTER the kitchen had it. A manager's, with a reason and a PIN the hub checked. The kitchen is told.
     check.comp     a line given away (`off: true` takes that back). A manager's, the same way.
     check.deal     a discount on the whole check: a part of it, or so many cents (`off: true` takes it back). A manager's, the same way. The latest one stands.
     check.party    the gratuity of a large party, as a manager wants it on this check: a part of the food, or none (`off: true`: as the rule says again). The rule itself (from so many
                    guests, so much) is copied onto the check when it is opened, like the tax rate. The first payment says what the guest was shown (`party`), and from then on that stays.
     check.hold     lines the kitchen should not have yet: the next course (`off: true`: it may)
     check.move     lines go to another check, with all that is known of them: whether the kitchen has them, a note, an allergy, that they were given away. Never off a check that
                    somebody paid on. What a screen that has not heard of it yet says of such a line counts where the line is now. `seats` is added to their seats.
     check.pay      money that came in: cash, a card on the shop's own machine, or a card on a reader the hub talks to (only the hub writes that one: facts/cards/desk.js). NEVER refused for being too much: it is in the drawer already.
     check.tip      the tip written on the paper slip afterwards
     check.refund   money given back, out of one payment, never more than it brought. What is given back is no longer paid. `forgive`: that many cents of it are not
                    asked for again either (cold food, eaten and forgiven).

   Nothing is changed or deleted. All money is whole cents, and every screen works out the same totals from the same facts (sums, below). */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');
const hlc = require('../core/hlc');
const { text, isId, isCents, only } = require('./menu'), { levies } = require('./asks'), { partyWhy, partyPart } = require('./settings');

const AGG = 'checks', KINDS = ['dinein', 'counter', 'togo', 'drive', 'phone', 'delivery'], HOWS = ['cash', 'machine', 'reader', 'gift'];
/* @facts @validate — a list of ids: 1 to 200, none twice */
function ids(v) { return Array.isArray(v) && v.length > 0 && v.length <= 200 && v.every(isId) && new Set(v).size === v.length; }
/* what may be said about a check itself */
const FIELDS = {
  kind: function (v) { return KINDS.indexOf(v) >= 0 ? null : 'kind is one of ' + KINDS.join(', '); },
  table: function (v) { return text(v, 20, true) ? null : 'the table is a short name'; },
  name: function (v) { return text(v, 80, true) ? null : 'the name is up to 80 characters'; },
  guests: function (v) { return Number.isInteger(v) && v >= 0 && v <= 500 ? null : 'guests is a whole number'; },
  server: function (v) { return isId(v) ? null : 'server names a person'; },
  gone: function (v) { return typeof v === 'boolean' ? null : 'gone is yes or no'; }
};
/* @facts @validate @order — the parts of a check in s, each well formed, none unknown */
function parts(s) { for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is not part of a check'; const why = FIELDS[k](s[k]); if (why) return why; } return null; }
/* @facts @validate @order @tax — a new check: its number, the tax rate in millionths (82500 is 8.25%), who opened it, and the shop's rule for large parties. party.with: how many they were at the table
   this check was taken off; party.ppm: what a manager had made it there */
function vOpen(p) {
  if (!text(p.no, 12)) return 'no is the number people call out'; if (!Number.isInteger(p.taxPpm) || p.taxPpm < 0 || p.taxPpm > 1000000) return 'taxPpm is the tax rate in millionths';
  if (!p.set || typeof p.set !== 'object' || Array.isArray(p.set) || !p.set.kind) return 'set says what kind of check it is';
  if (p.party !== undefined) { const why = partyWhy(p.party, ['with', 'ppm']), w = p.party && p.party.with; if (why) return why; if (!p.party.steps.length) return 'a rule for large parties has steps'; if (w !== undefined && !(Number.isInteger(w) && w >= 0 && w <= 500)) return 'with is a whole number of guests'; if (p.party.ppm !== undefined && !partyPart(p.party.ppm)) return 'ppm is a gratuity in millionths'; }
  return parts(p.set) || only(p, ['id', 'by', 'no', 'taxPpm', 'set', 'party']);
}
/* @facts @validate @order — a change to a check */
function vSet(p) { return !p.set || typeof p.set !== 'object' || Array.isArray(p.set) || !Object.keys(p.set).length ? 'set lists what changed' : parts(p.set) || only(p, ['id', 'by', 'set']); }
/* @facts @validate @order @money — one line as it was rung */
function vItem(p) {
  if (!isId(p.line)) return 'line names the line'; if (!isId(p.item)) return 'item names what was sold'; if (!text(p.name, 80)) return 'name is what it is called';
  if (!isCents(p.cents)) return 'the price is whole cents'; if (!Number.isInteger(p.qty) || p.qty < 1 || p.qty > 999) return 'qty is a whole number from 1';
  if (p.mods != null && !(Array.isArray(p.mods) && p.mods.length <= 60 && p.mods.every(function (m) { return m && typeof m === 'object' && text(m.name, 60) && isCents(m.cents) && !only(m, ['name', 'cents']); }))) return 'mods are names with whole cents';
  if (p.seat != null && !(Number.isInteger(p.seat) && p.seat >= 1 && p.seat <= 100)) return 'seat is a number from 1';
  if (p.station != null && !text(p.station, 40, true)) return 'station is a short name'; if (p.note != null && !text(p.note, 420, true)) return 'the note is up to 420 characters';
  if (p.instead != null && (!isId(p.instead) || p.instead === p.line)) return 'instead names the line it replaces'; if (p.allergy != null && typeof p.allergy !== 'boolean') return 'allergy is yes or no'; if (p.taxed != null && typeof p.taxed !== 'boolean') return 'taxed is yes or no'; if (p.levies !== undefined) { const why = levies(p.levies); if (why) return why; }
  if (p.gift !== undefined && (p.gift !== true || p.qty !== 1 || p.taxed !== false || p.cents < 100 || p.cents > 200000 || p.levies || p.station || (p.mods && p.mods.length))) return 'a gift card is one, from $1 to $2,000, with no tax and nothing on it';
  return only(p, ['id', 'by', 'line', 'item', 'name', 'cents', 'qty', 'mods', 'seat', 'station', 'note', 'allergy', 'taxed', 'levies', 'gift', 'instead']);
}
/* @facts @validate @order @identity — somebody looked at an ID: for what age. Nothing of what stood on it */
function vAge(p) { return !Number.isInteger(p.age) || p.age < 1 || p.age > 99 ? 'age is how old they must be' : only(p, ['id', 'by', 'age']); }
/* @facts @validate @order — a fact about one line, and nothing more */
function vLine(p) { return isId(p.line) ? only(p, ['id', 'by', 'line']) : 'line names the line'; }
/* @facts @validate @order — a fact about several lines at once */
function vLines(p) { return ids(p.lines) ? only(p, ['id', 'by', 'lines']) : 'lines names up to 200 lines, each once'; }
/* @facts @validate @order — a line taken off or given away: always with a reason */
function vWhy(p) { if (!isId(p.line)) return 'line names the line'; if (!text(p.reason, 200)) return 'say why'; if (p.off != null && p.off !== true) return 'off is true, or left out'; return only(p, ['id', 'line', 'reason', 'off']); }
/* @facts @validate @order @money — a discount on the check: a part in millionths, or whole cents, never both */
function vDeal(p) { if (p.off === true) return only(p, ['id', 'off']); if (p.off != null) return 'off is true, or left out'; const part = p.ppm != null, cents = p.cents != null; if (part === cents) return 'a discount is a part of the check, or whole cents'; if (part ? !(Number.isInteger(p.ppm) && p.ppm > 0 && p.ppm <= 1000000) : !(isCents(p.cents) && p.cents)) return part ? 'the part is in millionths, up to all of it' : 'the discount is whole cents'; return text(p.reason, 200) ? only(p, ['id', 'ppm', 'cents', 'reason']) : 'say why'; }
/* @facts @validate @order @money — a large party's gratuity as a manager wants it: a part of the food in millionths, 0 for none, and why; or off: as the rule says */
function vParty(p) { if (p.off === true) return only(p, ['id', 'off']); if (p.off != null) return 'off is true, or left out'; return !partyPart(p.ppm) ? 'the gratuity is in millionths, up to half of the food' : text(p.reason, 200) ? only(p, ['id', 'ppm', 'reason']) : 'say why'; }
/* @facts @validate @order — lines that wait, or not any more */
function vHold(p) { return !ids(p.lines) ? 'lines names up to 200 lines, each once' : p.off != null && p.off !== true ? 'off is true, or left out' : only(p, ['id', 'by', 'lines', 'off']); }
/* @facts @validate @order — lines that go to another check */
function vMove(p) { return !ids(p.lines) ? 'lines names up to 200 lines, each once' : !isId(p.to) || p.to === p.id ? 'to names another check' : p.seats != null && !(Number.isInteger(p.seats) && p.seats >= 0 && p.seats <= 100) ? 'seats is a whole number' : p.guests != null && !(Number.isInteger(p.guests) && p.guests >= 0 && p.guests <= 500) ? 'guests is a whole number' : only(p, ['id', 'by', 'to', 'lines', 'seats', 'guests']); }
/* @facts @validate @money — money that came in: for the check, the tip beside it, and what was handed over in cash */
function vPay(p) {
  if (!isId(p.pay)) return 'pay names the payment'; if (HOWS.indexOf(p.how) < 0) return 'how is one of ' + HOWS.join(', ');
  if (!isCents(p.cents) || !isCents(p.tip) || p.cents + p.tip < 1) return 'cents and tip are whole cents, and not both nothing';
  if (p.seat != null && !(Number.isInteger(p.seat) && p.seat >= 1 && p.seat <= 100)) return 'seat is a number from 1';
  if (p.given != null && (p.how !== 'cash' || !isCents(p.given) || p.given < p.cents + p.tip)) return 'given is the cash handed over: at least what was paid';
  if (p.practice != null && (p.practice !== true || (p.how !== 'reader' && p.how !== 'gift'))) return 'practice is said of a practice reader only, or of a gift card that was bought with it'; if (p.hold != null && (p.hold !== true || p.how !== 'reader')) return 'hold is said of a card on a reader only'; if (p.party !== undefined && !partyPart(p.party)) return 'party is the gratuity the guest was shown';
  return only(p, ['id', 'by', 'pay', 'how', 'cents', 'tip', 'seat', 'given', 'practice', 'hold', 'party']);
}
/* @facts @validate — the tip on one payment, as it stands now */
function vTip(p) { return !isId(p.pay) ? 'pay names the payment' : !isCents(p.tip) ? 'the tip is whole cents' : only(p, ['id', 'by', 'pay', 'tip']); }
/* @facts @validate @card — the hub is about to take a card that was only held: from here on its tip is final. off: it was not taken after all */
function vTake(p) { return !isId(p.pay) ? 'pay names the payment' : p.off != null && p.off !== true ? 'off is true, or left out' : only(p, ['id', 'pay', 'off']); }
/* @facts @validate @refund — money given back out of one payment */
function vRefund(p) {
  if (!isId(p.pay)) return 'pay names the payment'; if (!isId(p.refund)) return 'refund names the refund'; if (!isCents(p.cents) || !isCents(p.tip) || p.cents + p.tip < 1) return 'cents and tip are whole cents, and not both nothing';
  if (p.forgive != null && !(isCents(p.forgive) && p.forgive <= p.cents)) return 'forgive is whole cents, no more than is given back'; if (p.had != null && !isCents(p.had)) return 'had is whole cents'; return text(p.reason, 200) ? only(p, ['id', 'pay', 'refund', 'cents', 'tip', 'reason', 'forgive', 'had']) : 'say why';
}
/* @facts @validate @refund @inventory — things of a sale that are brought back: which lines, how many of each, and whether they can be sold again. had: how many had come back before, as whoever writes it saw it */
function vReturn(p) { if (!isId(p.ret)) return 'ret names the return'; if (!Array.isArray(p.lines) || !p.lines.length || p.lines.length > 200) return 'lines says what came back'; const at = new Set(); for (const l of p.lines) { if (!l || typeof l !== 'object' || !isId(l.line) || at.has(l.line)) return 'each line is named once'; at.add(l.line); if (!Number.isInteger(l.n) || l.n < 1 || l.n > 999) return 'n is how many came back'; if (typeof l.shelf !== 'boolean') return 'shelf is yes or no: whether it can be sold again'; const no = only(l, ['line', 'n', 'shelf']); if (no) return no; } if (!Number.isInteger(p.had) || p.had < 0) return 'had is how many came back before'; return text(p.reason, 200) ? only(p, ['id', 'ret', 'lines', 'reason', 'had']) : 'say why'; }
/* @facts @validate @order — every fact names its check, and one written by a person at a screen names them too */
function on(shape, byWhom) { return function (p) { return !isId(p.id) ? 'id names the check' : byWhom && !isId(p.by) ? 'by names who did it' : shape(p); }; }

/* ---------- what the hub itself looks up before it takes a fact: which lines the kitchen has, and what each payment brought ---------- */
const seen = new WeakMap(), fresh = function () { return { lines: new Map(), pays: new Map(), backs: new Set(), moved: new Map(), rets: new Set() }; }, NONE = fresh();
/* @facts @order — the check a line is on now: a line that went to another check, and maybe on to a third. get(id) gives a check, or nothing */
function where(get, id, line) { let c = get(id); for (let n = 0; c && c.moved.has(line) && n < 50; n++) c = get(c.moved.get(line)); return c; }
/* @facts @hub @order — one admitted fact into the hub's own short list, kept check by check. get(id) gives a check, or nothing; put(id) one that may be written to */
function note(get, put, e) {
  const p = e.payload, c = put(p.id), at = function (l) { const k = where(put, p.id, l); return k && k.lines.get(l); }, y = c.pays.get(p.pay);
  if (e.type === 'check.item') { if (!c.lines.has(p.line) && !c.moved.has(p.line)) c.lines.set(p.line, { sent: false, off: false, went: null, qty: p.qty, back: 0, gift: p.gift === true, cents: p.cents }); const o = c.lines.get(p.instead); if (o) o.off = true; }
  else if (e.type === 'check.drop' || e.type === 'check.void') { const x = at(p.line); if (x) x.off = true; }
  else if (e.type === 'check.send') p.lines.forEach(function (l) { const x = at(l); if (x) x.sent = true; });
  else if (e.type === 'check.move') p.lines.forEach(function (l) { const t = put(p.to), x = c.lines.get(l); if (!x || x.off || t.lines.has(l)) return; c.lines.delete(l); c.moved.set(l, p.to); t.moved.delete(l); t.lines.set(l, x); x.went = e.hlc; });
  else if (e.type === 'check.pay') { if (!y) c.pays.set(p.pay, { how: p.how, cents: p.cents, tip: p.tip, tipAt: null, by: p.by, backCents: 0, backTip: 0, hold: !!p.hold, taken: false }); }
  else if (e.type === 'check.take') { if (y) y.taken = !p.off; }
  else if (e.type === 'check.tip') { if (y && (!y.tipAt || hlc.compareEvents(y.tipAt, e) < 0)) { y.tip = p.tip; y.tipAt = e; } }
  else if (e.type === 'check.refund') { if (y) { y.backCents += p.cents; y.backTip += p.tip; } c.backs.add(p.refund); }
  else if (e.type === 'check.return') { if (c.rets.has(p.ret)) return; c.rets.add(p.ret); p.lines.forEach(function (l) { const x = c.lines.get(l.line); if (x) x.back += l.n; }); }
}
const stage = new WeakMap();
/* @facts @hub @order — what the hub knows of one check, with this send's earlier facts on top. The list of all facts is read once, then only what is new */
function book(held, id) { return bookOf(held)(id) || NONE; }
/* @facts @hub @order — the same for any check: a function of its id, or nothing when the hub knows no such check */
function bookOf(held) {
  let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, at: new Map() });
  for (; b.n < held.master.length; b.n++) { const e = held.master[b.n]; if (e.type.indexOf('check.') === 0) note(null, function (id) { let c = b.at.get(id); if (!c) b.at.set(id, c = fresh()); return c; }, e); }
  const mine = held.staged.filter(function (e) { return e.type.indexOf('check.') === 0; }), base = function (id) { return b.at.get(id); }; if (!mine.length) return base; let k = stage.get(held.staged); if (k && k.b === b && k.n > held.staged.length) k = null;
  const copy = function (m) { return new Map(Array.from(m, function (kv) { return [kv[0], Object.assign({}, kv[1])]; })); }; if (!k || k.b !== b || k.at !== b.n) stage.set(held.staged, k = { b: b, at: b.n, n: 0, top: new Map() }); const top = k.top;
  const put = function (id) { let c = top.get(id); if (!c) { const h = b.at.get(id) || NONE; top.set(id, c = { lines: copy(h.lines), pays: copy(h.pays), backs: new Set(h.backs), moved: new Map(h.moved), rets: new Set(h.rets) }); } return c; };
  for (; k.n < held.staged.length; k.n++) if (held.staged[k.n].type.indexOf('check.') === 0) note(null, put, held.staged[k.n]); return function (id) { return top.get(id) || base(id); };
}
/* @facts @hub @money — whether the hub has a payment under that number on a check */
function hasPay(held, id, pay) { return book(held, id).pays.has(pay); }
/* @money @refund — how much of a check can be left unpaid for good when money goes back: food and its tax, and no gift card */
function leaves(c) { return Math.max(0, c.sums.total - c.sums.gifts - c.sums.forgiven); }
/* @facts @hub @refund @card — why so much cannot go back to the guest: it would leave less than what is on the gift cards of this check that somebody has in their hand, or a gift card would be given away. null when it can */
function onCard(held, id, cents, forgive) {
  const c = book(held, id), G = require('./gifts'); let some = false, need = 0, left = -cents; c.lines.forEach(function (x, l) { if (x.gift && !x.off) { some = true; if (G.handed(held, l)) need += x.cents; } }); if (!some) return null;
  if (need && cents) { c.pays.forEach(function (y) { left += y.cents - y.backCents; }); if (left - require('./cards').goingBack(held, id) < need) return 'that is the money for a gift card that was handed out. Tap the gift card on the check and undo its sale first'; }
  return forgive && forgive > leaves(G.checkOf(held, id)) ? 'a gift card is not given away. Take it off the check first, and then give its money back' : null;
}
/* what each fact may not do, though its shape is right: null, or why not */
const RULES = {
  move: function (p, who, staff, e, held) { const get = bookOf(held), c = get(p.id), t = get(p.to); return !c || !t ? 'there is no such check' : c.pays.size ? 'somebody paid on that check already: take the rest of the money there' : require('./cards').charging(held, p.id) ? 'a card is being charged for that check at this moment. Wait until that is over' : p.lines.some(function (l) { const x = c.lines.get(l); return !x || x.off || (x.went && hlc.compare(e.hlc, x.went) < 0); }) ? 'somebody took one of those off, or moved it, already' : p.lines.some(function (l) { return t.lines.has(l); }) ? 'one of those is there already' : p.lines.some(function (l) { return c.lines.get(l).gift; }) && Array.from(t.pays.values()).some(function (y) { return y.how === 'gift' && y.backCents < y.cents; }) ? 'a gift card does not pay for a gift card' : null; },
  party: function (p, who, staff, e, held) { return require('./cards').charging(held, p.id) ? 'a card is being charged for that check at this moment. Wait until that is over' : null; },
  item: function (p, who, staff, e, held) { const c = book(held, p.id), l = c.lines, x = l.get(p.instead); return p.gift && Array.from(c.pays.values()).some(function (y) { return y.how === 'gift' && y.backCents < y.cents; }) ? 'a gift card does not pay for a gift card' : l.has(p.line) || c.moved.has(p.line) ? 'that line is on the check already' : p.instead == null ? null : !x ? 'the line it replaces is not on the check' : x.gift ? 'take the gift card off, and ring the other thing by itself' : x.sent ? 'the kitchen has that already: a manager takes it off' : x.off ? 'somebody took that line off already' : null; },
  drop: function (p, who, staff, e, held) { const c = where(bookOf(held), p.id, p.line), x = c && c.lines.get(p.line); return x && x.sent ? 'the kitchen has that already: a manager takes it off' : x && x.gift ? RULES.void(p, who, staff, e, held) : null; },
  /* @order @permission @money — a gift card somebody has in their hand stays on its check until what it put on the card is off again (facts/modules/gifts.js). One is never given away here */
  void: function (p, who, staff, e, held) { const c = where(bookOf(held), p.id, p.line), x = c && c.lines.get(p.line); return x && x.gift && require('./gifts').handed(held, p.line) ? 'that gift card was handed out: take what is on it off first' : null; },
  comp: function (p, who, staff, e, held) { const c = where(bookOf(held), p.id, p.line), x = c && c.lines.get(p.line); return x && x.gift && !p.off ? 'a gift card is not given away on a check: a manager puts something on one under Office, Gift cards' : null; },
  pay: function (p, who, staff, e, held) { return book(held, p.id).pays.has(p.pay) ? 'that payment is written down already' : p.how === 'reader' ? 'only the hub knows what a card reader said' : p.how === 'gift' ? require('./gifts').payNo(held, p) : null; },
  tip: function (p, who, staff, e, held) { const x = book(held, p.id).pays.get(p.pay); return !x ? 'there is no such payment' : x.how === 'gift' ? 'that tip came off the gift card: it cannot be changed here' : x.how === 'reader' && !x.hold ? 'that tip was charged with the card: it cannot be changed here' : x.taken ? 'that card was taken already, so its tip is final' : x.hold && x.backCents >= x.cents ? 'that payment was given back' : p.tip < x.backTip ? 'part of that tip was given back already' : x.by === String(who.id) || staff.isOwner(who) || staff.can(who, 'adjust') ? null : 'only the person who took that payment, or a manager, changes its tip'; },
  refund: function (p, who, staff, e, held) { const b = book(held, p.id), x = b.pays.get(p.pay); return !x ? 'there is no such payment' : x.how === 'reader' ? 'that goes back to the card, through the reader\'s own company' : b.backs.has(p.refund) ? 'that refund is written down already' : p.had != null && p.had !== x.backCents + x.backTip ? 'somebody gave money back on that payment a moment ago. Look at it again' : x.backCents + p.cents > x.cents || x.backTip + p.tip > x.tip ? 'that is more than is left of that payment' : !held.again && onCard(held, p.id, p.cents, p.forgive) || (x.how === 'gift' ? require('./gifts').backNo(held, p) : null); },
  /* @refund @validate — what a person brings back must have been sold on this sale, and not have come back already */
  back: function (p, who, staff, e, held) { const b = book(held, p.id); let had = 0; b.lines.forEach(function (x) { had += x.back; }); if (b.rets.has(p.ret)) return 'that is written down already'; if (require('./cards').charging(held, p.id)) return 'a card is being charged for that check at this moment. Wait until that is over';
    for (const l of p.lines) { const x = b.lines.get(l.line); if (!x || x.off) return 'that is not on this sale'; if (!x.sent) return 'that was never sold: take it off instead'; if (x.gift) return 'a gift card is not brought back like goods: a manager undoes its sale'; } return p.had !== had ? 'somebody wrote down a return on this sale a moment ago. Look at it again' : p.lines.some(function (l) { const x = b.lines.get(l.line); return x.back + l.n > x.qty; }) ? 'that is more than was sold' : null; }
};

/* @facts @fold @order — a check nothing is known of yet */
function blank(id) { return { id: id, no: '', taxPpm: 0, kind: 'counter', table: '', name: '', guests: 0, server: null, gone: false, openedAt: 0, openedBy: null, known: false, openedOn: '', lines: new Map(), pays: new Map(), refunds: new Map(), moved: new Map(), deal: null, party: null, with: 0, said: null, stays: null, came: [], most: 0, n: 0, returns: new Map(), out: null, aged: null }; }
/* what may change what came in of a gratuity: not a word to the kitchen, nor a tip */
const MONEY = new Set(['check.open', 'check.item', 'check.drop', 'check.void', 'check.comp', 'check.deal', 'check.party', 'check.set', 'check.move', 'check.pay', 'check.refund', 'check.return']);
/* @fact @fold @money @payroll — after a fact: what came in of the gratuity so far, by who served the table when the payment came in, and practice apart. Each payment holds as much of it as of the money it still
   holds; what was paid on top of the most it ever came to holds none. Where that is not what is written down, the difference is, at that moment, so nothing that was there before changes */
function came(c, e) {
  if (!c.party || !c.pays.size) return; const pays = Array.from(c.pays.values()), refunds = Array.from(c.refunds.values()), s = sums(Object.assign({}, c, { lines: Array.from(c.lines.values()), pays: pays, refunds: refunds })), now = s.grat ? Math.round(s.grat * Math.min(s.total, Math.max(0, s.paid)) / s.total) : 0, by = new Map();
  const add = function (who, practice, cents) { const k = (practice ? 'p ' : 'r ') + who; if (!by.has(k)) by.set(k, { who: who, practice: practice, cents: 0 }); by.get(k).cents += cents; };
  let room = c.most = Math.max(c.most, s.total); allot(now, pays.map(function (y) { const n = Math.min(room, Math.max(0, refunds.reduce(function (t, r) { return r.pay === y.pay ? t - r.cents : t; }, y.cents))); room -= n; return n; })).forEach(function (n, i) { add(pays[i].server, pays[i].practice, n); }); c.came.forEach(function (x) { add(x.who, x.practice, -x.cents); }); by.forEach(function (x) { if (x.cents) c.came.push({ who: x.who, cents: x.cents, at: e.at, practice: x.practice }); });
}
const INC = {
  init: function () { return { checks: new Map() }; },
  /* @fact @fold @order @money — one fact onto its check. The first line, payment or refund under an id stands */
  step: function (s, e) {
    const p = e.payload, who = e.actor == null ? null : String(e.actor); let c = s.checks.get(p.id); if (!c) s.checks.set(p.id, c = blank(p.id)); c.out = null; c.n++;
    const all = new Set([c]), on = function (l) { const k = where(function (id) { return s.checks.get(id); }, p.id, l), y = k && k.lines.get(l); if (y) { k.out = null; all.add(k); } return y; }, x = p.line != null ? (e.type === 'check.item' ? c.lines.get(p.line) : on(p.line)) : null, each = function (fn) { p.lines.forEach(function (l) { const y = on(l); if (y) fn(y); }); };
    if (e.type === 'check.open') { if (c.known) return; c.known = true; c.no = p.no; c.taxPpm = p.taxPpm; c.openedAt = e.at; c.openedBy = p.by; c.openedOn = String(e.station); c.server = p.by; c.party = p.party || null; c.with = (p.party && p.party.with) || 0; Object.assign(c, p.set); }
    else if (e.type === 'check.set') { const own = c.guests, off = c.party && c.party.with != null && p.set.guests != null; Object.assign(c, p.set); if (off) { c.with = p.set.guests; if (!own) c.guests = 0; } }
    else if (e.type === 'check.item') { if (!x && c.moved.has(p.line)) return; if (!x) c.lines.set(p.line, { line: p.line, item: p.item, name: p.name, cents: p.cents, qty: p.qty, mods: (p.mods || []).map(function (m) { return { name: m.name, cents: m.cents }; }), seat: p.seat || null, station: p.station || '', note: p.note || '', allergy: !!p.allergy, taxed: p.taxed !== false, levies: p.levies ? p.levies.map(function (v) { return { name: v.name, ppm: v.ppm }; }) : [], gift: p.gift === true, by: p.by, at: e.at, n: c.n, sentAt: 0, sent: null, madeAt: 0, off: null, comp: null, held: false }); const o = c.lines.get(p.instead); if (o && !x) c.lines.get(p.line).held = o.held; if (o && !o.off) o.off = { by: who, at: e.at, reason: '' }; }
    else if (e.type === 'check.deal') c.deal = p.off ? null : { ppm: p.ppm || 0, cents: p.cents || 0, reason: p.reason, by: who, at: e.at };
    else if (e.type === 'check.party') c.said = p.off ? null : { ppm: p.ppm, reason: p.reason, by: who, at: e.at };
    else if (e.type === 'check.age') { if (!c.aged || c.aged.age < p.age) c.aged = { by: who, at: e.at, age: p.age }; }
    else if (e.type === 'check.hold') each(function (y) { y.held = !p.off; });
    else if (e.type === 'check.move') { let t = s.checks.get(p.to); if (!t) s.checks.set(p.to, t = blank(p.to)); t.out = null; t.n++; all.add(t); p.lines.forEach(function (l) { const y = c.lines.get(l); if (!y || y.off || t.lines.has(l)) return; c.lines.delete(l); c.moved.set(l, p.to); t.moved.delete(l); y.n = t.n; if (y.seat && p.seats) y.seat = Math.min(100, y.seat + p.seats); t.lines.set(l, y); }); if (p.guests) t.guests = Math.min(500, t.guests + p.guests); }
    else if (e.type === 'check.send') each(function (y) { if (!y.sentAt && !y.off) { y.sentAt = e.at; y.heardAt = e.hubAt || e.at; y.sent = e.id; } });
    else if (e.type === 'check.bump') each(function (y) { y.madeAt = e.at; });
    else if (e.type === 'check.recall') each(function (y) { y.madeAt = 0; });
    else if (e.type === 'check.drop') { if (x && !x.off) x.off = { by: who, at: e.at, reason: '' }; }
    else if (e.type === 'check.void') { if (x && !x.off) x.off = { by: who, at: e.at, reason: p.reason }; }
    else if (e.type === 'check.comp') { if (x) x.comp = p.off ? null : { by: who, at: e.at, reason: p.reason }; }
    else if (e.type === 'check.pay') { if (!c.pays.size) c.stays = p.party == null ? byRule(c) : p.party; if (!c.pays.has(p.pay)) c.pays.set(p.pay, { pay: p.pay, how: p.how, cents: p.cents, tip: p.tip, seat: p.seat || null, given: p.given == null ? null : p.given, practice: !!p.practice, hold: !!p.hold, server: c.server || c.openedBy || p.by, taken: false, tipped: false, by: p.by, at: e.at, on: e.station, h: e.hlc, tips: [{ cents: p.tip, on: e.station, h: e.hlc, at: e.at, by: p.by }] }); }
    else if (e.type === 'check.tip') { const y = c.pays.get(p.pay); if (y) { if (p.tip !== y.tip) y.tips.push({ cents: p.tip - y.tip, on: e.station, h: e.hlc, at: e.at, by: who }); y.tip = p.tip; y.tipped = true; } }
    else if (e.type === 'check.take') { const y = c.pays.get(p.pay); if (y) y.taken = !p.off; }
    else if (e.type === 'check.refund') { if (!c.refunds.has(p.refund)) c.refunds.set(p.refund, { refund: p.refund, pay: p.pay, cents: p.cents, tip: p.tip, reason: p.reason, forgive: p.forgive || 0, by: who, at: e.at, on: e.station, h: e.hlc, n: c.n }); }
    else if (e.type === 'check.return') { if (!c.returns.has(p.ret)) { c.returns.set(p.ret, { ret: p.ret, lines: p.lines.map(function (l) { return { line: l.line, n: l.n, shelf: l.shelf }; }), reason: p.reason, by: who, at: e.at, hubAt: e.hubAt || 0 }); p.lines.forEach(function (l) { const y = c.lines.get(l.line); if (y) c.lines.set(l.line, Object.assign({}, y, { back: (y.back || 0) + l.n })); }); } }
    if (MONEY.has(e.type)) all.forEach(function (k) { came(k, e); });
  },
  /* @facts @fold @order — checks (every one, with its sums), byId, and open (still being worked on). A check nothing happened to is not worked out again */
  view: function (s) {
    const checks = Array.from(s.checks.values()).map(function (c) { if (c.out) return c.out; const lines = Array.from(c.lines.values()), pays = Array.from(c.pays.values()), refunds = Array.from(c.refunds.values()), o = Object.assign({}, c, { lines: lines, pays: pays, refunds: refunds, returns: Array.from(c.returns.values()) }); o.sums = sums(o); o.rung = lines.reduce(function (n, x) { return Math.max(n, x.at); }, o.returns.reduce(function (n, r) { return Math.max(n, r.at); }, 0)); o.cooking = lines.some(function (x) { return x.sentAt && !x.madeAt && x.station; }); return (c.out = o); });
    return { checks: checks, byId: new Map(checks.map(function (c) { return [c.id, c]; })), open: checks.filter(function (c) { return c.sums.state === 'open'; }) };
  }
};
/* @facts @fold @order — the restaurant's checks over a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

/* @money @order — one line's money in whole cents: its price with its choices, times how many */
function lineCents(x) { return (x.cents + x.mods.reduce(function (n, m) { return n + m.cents; }, 0)) * x.qty; }
/* @money @tax — the tax on an amount at a rate in millionths, rounded once, half a cent up */
function taxOn(cents, ppm) { return Math.floor((cents * ppm + 500000) / 1000000); }
/* @money @tax — the taxes of their own on some of these lines, each rounded once: [{name, ppm, on, cents}] by name. They are on what value(line) says, never on each other. A line keeps them as they were when it was rung */
function levied(lines, value) {
  const m = new Map(); lines.forEach(function (x) { (x.levies || []).forEach(function (v) { const k = v.name + ' ' + v.ppm, y = m.get(k); if (y) y.on += value(x); else m.set(k, { name: v.name, ppm: v.ppm, on: value(x), cents: 0 }); }); }); if (!m.size) return [];
  const l = Array.from(m.values()); l.forEach(function (y) { y.cents = taxOn(y.on, y.ppm); }); return l.sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : a.ppm - b.ppm; });
}
/* @money @order — whether a line is something that is sold, and not a gift card */
const food = function (x) { return !x.gift; };
/* @money @order — what the lines that are paid for bring after the discount on the check: Map line → whole cents. The discount is shared out by price, so its cents add up and the tax is on what is
   really paid. A gift card is no food: it costs what goes on it, whatever the discount */
function nets(c) { const every = c.lines.filter(function (x) { return !x.off && !x.comp; }), sold = every.filter(food), full = sold.map(lineCents), all = full.reduce(function (n, x) { return n + x; }, 0), cut = !c.deal ? 0 : c.deal.ppm ? taxOn(all, c.deal.ppm) : Math.min(all, c.deal.cents), less = cut ? allot(cut, full) : null; const m = new Map(sold.map(function (x, i) { return [x.line, full[i] - (less ? less[i] : 0)]; })); if (every.length !== sold.length) every.forEach(function (x) { if (x.gift) m.set(x.line, lineCents(x)); }); return m; }
/* @money @tax @refund — what each return brought back, in whole cents: its part of what those lines came to after the discount, and of the tax. Each is what the sale comes to before it less what it comes to after it, so all of them
   together are never a cent more or less than the whole. A line taken off, or given away, brings nothing */
function returned(c) {
  if (!c.returns || !c.returns.length) return []; const net = nets(c), kept = new Map(), lines = c.lines.filter(function (x) { return net.has(x.line); }), here = function (x) { return Math.round(net.get(x.line) * (x.qty - (kept.get(x.line) || 0)) / x.qty); }, worth = function () { let goods = 0, taxed = 0; lines.forEach(function (x) { const n = here(x); goods += n; if (x.taxed) taxed += n; }); const more = levied(lines, here); return { goods: goods, taxed: taxed, levies: more, tax: more.reduce(function (n, v) { return n + v.cents; }, taxOn(taxed, c.taxPpm)) }; }; let was = worth();
  return c.returns.map(function (r) { r.lines.forEach(function (l) { const x = c.lines.find(function (y) { return y.line === l.line; }); if (x) kept.set(l.line, Math.min(x.qty, (kept.get(l.line) || 0) + l.n)); }); const now = worth(), o = Object.assign({}, r, { goods: was.goods - now.goods, taxed: was.taxed - now.taxed, tax: was.tax - now.tax, levies: was.levies.map(function (v, i) { return { name: v.name, ppm: v.ppm, on: v.on - now.levies[i].on, cents: v.cents - now.levies[i].cents }; }) }); was = now; return o; });
}
/* @money @order — how many they are at the table: the guests of this check. One that dishes were taken off to knows it as `with`, also when somebody puts it right there: its guests stay 0, so the day and a later join count nobody twice */
function partyOf(c) { return Math.max(c.guests || 0, c.with || 0); }
/* @money @order — what the shop's rule for large parties says of a check, in millionths of the food: only at a table. What a manager made it on the check it was taken off goes before */
function byRule(c) { return c.party && c.party.ppm != null ? c.party.ppm : c.party && c.kind === 'dinein' ? c.party.steps.reduce(function (n, x) { return partyOf(c) >= x.guests ? x.ppm : n; }, 0) : 0; }
/* @money @order — the gratuity on a check, in millionths of the food: what a manager said, what it was when the first money came in, or what the rule says now */
function partyPpm(c) { return !c.party ? 0 : c.said ? c.said.ppm : c.stays != null ? c.stays : byRule(c); }
/* @money @order — what a new check gets of the rule when dishes of this one go onto it: they are the same people, so how many they are comes along, and what a manager said. null when there is no rule */
function partyGoes(c) { if (!c.party) return null; const n = partyOf(c), ppm = c.said ? c.said.ppm : c.party.ppm; return Object.assign({ steps: c.party.steps, taxed: c.party.taxed, with: n }, ppm == null ? {} : { ppm: ppm }); }
/* @money @order — what goes with a payment: the gratuity the guest was shown, before what a manager said. Nothing where there is no rule */
function partyStamp(c) { return c.party ? { party: c.stays != null ? c.stays : byRule(c) } : {}; }
/* @money @payroll — what came in of the gratuity: [{who, cents, at, practice}], less than nothing when it went out again */
function partyIn(c) { return c.came; }
/* @money @order @tax — what a check comes to: goods (after the discount), gifts (gift cards bought with it: money for later, in no sum of food), dealt (the discount), grat (the gratuity of a large party, on the goods) and gratPpm (its part), tax (all of it: salesTax, and the levies some lines have), total, paid, due, over (owed back to the guest), tips, refunds, and its state:
   open, settled (paid or given away, everything sent), or gone (nothing was ever sold on it) */
function sums(c) {
  const live = c.lines.filter(function (x) { return !x.off; }), sold = live.filter(function (x) { return !x.comp; }), add = function (l, f) { return l.reduce(function (n, x) { return n + f(x); }, 0); }, net = nets(c), paidFor = function (x) { return net.get(x.line); }, dishes = sold.filter(food), full = add(dishes, lineCents);
  const more = levied(sold, paidFor), cents = function (v) { return v.cents; }, taxOf = function (l, all) { return add(levied(l, paidFor), cents) + taxOn(add(l.filter(function (x) { return x.taxed; }), paidFor) + (all && c.party && c.party.taxed ? gratOf(l) : 0), c.taxPpm); }, ppm = partyPpm(c), gratOf = function (l) { return taxOn(add(l.filter(food), paidFor), ppm); }, worth = function (l) { return add(l, paidFor) + gratOf(l) + taxOf(l, true); }, goods = add(dishes, paidFor), gifts = add(sold, paidFor) - goods, grat = gratOf(sold), tax = taxOf(sold, true), total = goods + gifts + grat + tax;
  /* what was forgiven was forgiven for the food of that moment, by the order of the facts, because two clocks may differ: never more than what is left of it on the check */
  const forgiven = c.refunds.filter(function (r) { return r.forgive; }).sort(function (a, b) { return a.n && b.n ? a.n - b.n : a.at - b.at; }).reduce(function (n, r) { return Math.min(n + r.forgive, worth(dishes.filter(function (x) { return x.n && r.n ? x.n < r.n : x.at <= r.at; }))); }, 0), returns = returned(c), brought = add(returns, function (r) { return r.goods + r.tax; }), owed = Math.max(0, total - forgiven - brought);
  const back = add(c.refunds, function (r) { return r.cents; }), paid = add(c.pays, function (p) { return p.cents; }) - back, due = Math.max(0, owed - paid), extra = Math.max(0, paid - owed);
  const gone = (c.gone || (c.moved && c.moved.size > 0)) && !live.length && !c.pays.length, done = live.length > 0 || c.pays.length > 0;
  return { returns: returns, brought: brought, goods: goods, gifts: gifts, grat: grat, gratPpm: ppm, gratTax: tax - taxOf(sold), dealt: full - goods, comped: add(live, lineCents) - add(sold, lineCents), tax: tax, salesTax: tax - add(more, cents), levies: more, total: total, paid: paid, due: due, over: extra, forgiven: forgiven, tip: add(c.pays, function (p) { return p.tip; }) - add(c.refunds, function (r) { return r.tip; }), refunded: back,
    unsent: live.filter(function (x) { return !x.gift && !x.sentAt; }).length, state: gone ? 'gone' : done && !due && !extra && live.every(function (x) { return x.sentAt || x.gift; }) ? 'settled' : 'open' };
}
/* @money — shares an amount out by weight in whole cents: always adds up to the amount, the odd cents to the largest remainders */
function allot(cents, weights) {
  const all = weights.reduce(function (n, w) { return n + w; }, 0); if (!all) return weights.map(function (w, i) { return i ? 0 : cents; });
  const big = BigInt(cents), sum = BigInt(all), out = weights.map(function (w) { return Number(big * BigInt(w) / sum); }), rest = weights.map(function (w, i) { return { i: i, r: Number(big * BigInt(w) % sum) }; }).sort(function (a, b) { return b.r - a.r || a.i - b.i; });
  let left = cents - out.reduce(function (n, x) { return n + x; }, 0); for (let k = 0; left > 0; k++, left--) out[rest[k].i]++; return out;
}
/* @money @order — the check by seat: what each seat owes. Food for the whole table is shared evenly, and the seats add up to the check's total to the cent */
function bySeat(c) {
  const sold = c.lines.filter(function (x) { return !x.off && !x.comp; }), seats = Array.from(new Set(sold.map(function (x) { return x.seat; }).filter(Boolean))).sort(function (a, b) { return a - b; }), n = seats.length; if (!n) return [];
  const of = function (fits) { const l = sold.filter(fits), shared = l.reduce(function (t, x) { return t + (x.seat ? 0 : lineCents(x)); }, 0); return seats.map(function (s) { return l.reduce(function (t, x) { return t + (x.seat === s ? lineCents(x) * n : 0); }, 0) + shared; }); };
  const goods = allot(c.sums.goods, of(food)), gifts = allot(c.sums.gifts, of(function (x) { return x.gift; })), grat = allot(c.sums.grat, of(food)), gratTax = allot(c.sums.gratTax, of(food)), taxes = [allot(c.sums.salesTax - c.sums.gratTax, of(function (x) { return x.taxed; }))].concat(c.sums.levies.map(function (v) { return allot(v.cents, of(function (x) { return (x.levies || []).some(function (y) { return y.name === v.name && y.ppm === v.ppm; }); })); })), spared = allot(c.sums.forgiven, c.refunds.map(function (r) { return r.forgive; })), back = function (p) { return c.refunds.reduce(function (t, r, i) { return t + (r.pay === p.pay ? r.cents - spared[i] : 0); }, 0); };
  return seats.map(function (s, i) { const paid = c.pays.reduce(function (t, p) { return t + (p.seat === s ? p.cents - back(p) : 0); }, 0), total = goods[i] + gifts[i] + grat[i] + gratTax[i] + taxes.reduce(function (n, t) { return n + t[i]; }, 0); return { seat: s, total: total, gifts: gifts[i], paid: paid, due: Math.min(c.sums.due, Math.max(0, total - paid)) }; });
}
/* @money @order — what a tip on so much money is a part of: a gift card on the check is not served by anybody, so its money does not count. seat: the one seat this money is for */
function tipOn(c, cents, seat) { if (!c.sums.gifts) return cents; const s = seat ? bySeat(c).find(function (x) { return x.seat === seat; }) : c.sums; return s && s.total ? Math.round(cents * (1 - s.gifts / s.total)) : cents; }
/* @order @station — what a kitchen screen shows for one station (none: all of them): one ticket per send, oldest first, with what still has to be made. A line taken
   off after it was sent stays on, marked, until the cook has seen it and bumped it */
function kitchen(view, station) {
  const out = new Map();
  view.checks.forEach(function (c) { if (c.cooking) c.lines.forEach(function (x) {
    if (!x.sentAt || x.madeAt || !x.station || (station && x.station !== station)) return; const k = x.sent + ' ' + c.id; if (!out.has(k)) out.set(k, { send: x.sent, check: c.id, no: c.no, kind: c.kind, table: c.table, name: c.name, server: c.server, at: x.sentAt, lines: [] }); out.get(k).lines.push(x);
  }); });
  return Array.from(out.values()).sort(function (a, b) { return a.at - b.at || (a.send < b.send ? -1 : 1); });
}
/* @inventory @refund — calls fn(item, how many more or fewer, when) for all that a check did to the shelf after a time and before another: what was rung, and what was brought back and can be sold again.
   store: what was taken off a sale lies on the shelf again from that moment, also when somebody counted while it was put aside; a dish that is taken off does not go back into the pan */
function moves(c, after, before, store, fn) {
  const within = function (t) { return t > after && t < before; };
  c.lines.forEach(function (x) { if (x.off && !store) return; if (within(x.at)) fn(x.item, -x.qty, x.at); if (x.off && within(x.off.at)) fn(x.item, x.qty - (x.back || 0), x.off.at); });
  (c.returns || []).forEach(function (r) { if (within(r.at)) r.lines.forEach(function (l) { const x = l.shelf && c.lines.find(function (y) { return y.line === l.line; }); if (x && (store || !x.off)) fn(x.item, l.n, r.at); }); });
}
/* @inventory @order — how many of a menu item are left: what was said last, less what was rung since (null: plenty). cut: the last one (facts/modules/past.js), when what was rung before it is put away. store: see moves */
function left(item, view, cut, store) { if (!item || item.left == null) return null; return Math.max(0, lefts([item], view, cut, store).get(item.item)); }
/* @inventory @order — the same for many at once, read off the checks one time: Map item → number, only those that are counted. Less than nothing when more was sold than there were */
function lefts(items, view, cut, store) {
  const n = new Map(), from = new Map(), P = require('./past'); let first = Infinity; items.forEach(function (x) { if (x.left != null) { const b = P.since(cut, x); n.set(x.item, b.left); from.set(x.item, b.at); first = Math.min(first, b.at); } });
  if (n.size) view.checks.forEach(function (k) { if (store || k.rung > first || (k.returns && k.returns.length)) moves(k, first, Infinity, store, function (i, q, at) { if (n.has(i) && at > from.get(i)) n.set(i, n.get(i) + q); }); }); return n;
}

/* @facts @fold @station — the checks kept up as facts come: a check hangs on its own facts alone, so a new one, a late one or one the hub refused has only its own check read
   again. Checks that lines went between are read together from then on (first: the one that stands for all of them). drop(fact) lets go of a refused one */
function live() {
  const facts = new Map(), done = new Map(), again = new Set(), had = new Set(), up = new Map(), first = function (id) { let n = id; while (up.has(n)) n = up.get(n); if (n !== id) up.set(id, n); return n; }; let v = null;
  /* @facts @fold — two checks that are read together from now on */
  const join = function (a, b) { const x = first(a), y = first(b); if (x === y) return; const m = facts.get(x) || [], n = facts.get(y) || []; facts.delete(y); facts.set(x, m.concat(n)); up.set(y, x); again.delete(y); again.add(x); };
  return {
    feed: function (list) { list.forEach(function (e) { if (e.aggregate !== AGG || had.has(e.id)) return; had.add(e.id); if (e.type === 'check.move') join(e.payload.id, e.payload.to); const id = first(e.payload.id), l = facts.get(id); if (l) l.push(e); else facts.set(id, [e]); again.add(id); }); },
    drop: function (e) { const id = first(e.payload.id), l = facts.get(id); if (!had.has(e.id) || !l) return; [e.payload.id, e.payload.to].forEach(function (k) { if (k) done.delete(k); }); facts.set(id, l.filter(function (x) { return x.id !== e.id; })); again.add(id); },
    view: function () { if (v && !again.size) return v; again.forEach(function (id) { const l = fold(facts.get(id)).checks; if (!l.length) done.delete(id); l.forEach(function (c) { done.set(c.id, c); }); }); again.clear(); const checks = Array.from(done.values()); return (v = { checks: checks, byId: done, open: checks.filter(function (c) { return c.sums.state === 'open'; }) }); }
  };
}

const by = { authority: 'self', self: 'by', late: true }, boss = function (right) { return { authority: 'needs:' + right, pin: true }; };
const CHECKS = defineModule({
  name: 'checks', version: 1, layer: 'operations', requires: ['staff', 'menu'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'a restaurant\'s checks: lines, the kitchen, payments, tips and refunds; nothing changed or deleted' },
  facts: {
    'check.open': Object.assign({ validate: on(vOpen, true), doc: 'A check begins. payload {id, by, no, taxPpm, set: {kind, table?, name?, guests?, server?}, party?: {steps: [{guests, ppm}], taxed, with?}}.' }, by),
    'check.set': Object.assign({ validate: on(vSet, true), doc: 'A check changed. payload {id, by, set: {kind?, table?, name?, guests?, server?, gone?}}.' }, by),
    'check.item': Object.assign({ validate: on(vItem, true), rule: RULES.item, doc: 'A line as it was rung. payload {id, by, line, item, name, cents, qty, mods?, seat?, station?, note?, allergy?, taxed?, levies?: [{name, ppm}], gift?, instead?}. gift: the line is a gift card (facts/modules/gifts.js).' }, by),
    'check.age': Object.assign({ validate: on(vAge, true), doc: 'Somebody looked at the guest\'s ID. payload {id, by, age}. No birth date is kept.' }, by),
    'check.drop': Object.assign({ validate: on(vLine, true), rule: RULES.drop, doc: 'A line taken off before the kitchen had it. payload {id, by, line}.' }, by),
    'check.send': Object.assign({ validate: on(vLines, true), doc: 'Lines sent to the kitchen. payload {id, by, lines}.' }, by),
    'check.bump': Object.assign({ validate: on(vLines, true), doc: 'Lines made. payload {id, by, lines}.' }, by),
    'check.recall': Object.assign({ validate: on(vLines, true), doc: 'Lines bumped by mistake. payload {id, by, lines}.' }, by),
    'check.pay': Object.assign({ validate: on(vPay, true), rule: RULES.pay, doc: 'Money that came in. payload {id, by, pay, how, cents, tip, seat?, given?, hold?, party?}. hold: the card is only held, and taken with its tip later. how gift: only right after the gift.use with the same number.' }, by),
    'check.tip': Object.assign({ validate: on(vTip, true), rule: RULES.tip, doc: 'The tip on one payment. payload {id, by, pay, tip}.' }, by),
    'check.take': { authority: 'hub-only', validate: on(vTake), doc: 'The hub takes a card that was held, so its tip is final. payload {id, pay, off?}.' },
    'check.void': Object.assign({ validate: on(vWhy), rule: RULES.void, doc: 'A line taken off after the kitchen had it. payload {id, line, reason}.' }, boss('void')),
    'check.comp': Object.assign({ validate: on(vWhy), rule: RULES.comp, doc: 'A line given away, or not after all. payload {id, line, reason, off?}.' }, boss('adjust')),
    'check.deal': Object.assign({ validate: on(vDeal), doc: 'A discount on the whole check, or none after all. payload {id, ppm or cents, reason} or {id, off}.' }, boss('adjust')),
    'check.party': Object.assign({ validate: on(vParty), rule: RULES.party, doc: 'The gratuity of a large party as a manager wants it on this check, or as the rule says. payload {id, ppm, reason} or {id, off}.' }, boss('adjust')),
    'check.hold': Object.assign({ validate: on(vHold, true), doc: 'Lines that wait for the next course, or not any more. payload {id, by, lines, off?}.' }, by),
    'check.move': Object.assign({ validate: on(vMove, true), rule: RULES.move, doc: 'Lines that go to another check. payload {id, by, to, lines, seats?, guests?}. seats: added to each seat; guests: that come along.' }, by),
    'check.refund': Object.assign({ validate: on(vRefund), rule: RULES.refund, doc: 'Money given back. payload {id, pay, refund, cents, tip, reason, forgive?, had?}. had: what had gone back before, as whoever gives it saw it, so two registers never hand over the same twice.' }, boss('void')),
    'check.return': Object.assign({ validate: on(vReturn), rule: RULES.back, doc: 'Things of a sale that were brought back. The sale stays what it was; what they came to is owed back. payload {id, ret, lines: [{line, n, shelf}], reason, had}. shelf: they can be sold again. had: how many had come back before.' }, boss('void'))
  },
  views: { checks: fold }
});

module.exports = { CHECKS: CHECKS, levied: levied, hasPay: hasPay, onCard: onCard, leaves: leaves, fold: fold, AGG: AGG, KINDS: KINDS, HOWS: HOWS, lineCents: lineCents, nets: nets, taxOn: taxOn, sums: sums, allot: allot, bySeat: bySeat, tipOn: tipOn, partyOf: partyOf, partyPpm: partyPpm, byRule: byRule, partyGoes: partyGoes, partyStamp: partyStamp, partyIn: partyIn, kitchen: kitchen, left: left, lefts: lefts, moves: moves, live: live };

});
def("modules/define.js", {"../core/registry":"core/registry.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
/* @facts @module — THE MODULE CONTRACT (docs/V2-MODULAR-IMPORT.md, Part 3): defineModule() checks one module's manifest and registers
   its fact types; assemble() puts a set of modules together and hands the hub ONE judge of who may write what.
   This repo's own file.

   A module names, for each fact type it owns:
     validate   the shape, judged on every fact ever written (law 1: it may only widen after a release)
     admit      optional policy, judged on NEW facts only (the place for anything that may change)
     authority  who may write it:
                  'any'             any enrolled device (a fact about no one in particular)
                  'self'            only the person the fact is about (payload[self], default 'staffId')
                  'self-or:<right>' that person, an owner, or someone holding <right>
                  'needs:<right>'   an owner, or someone holding <right>
                  'owner'           an owner only
                  'hub-only'        only the hub's own stations (opts.trusted) — never a tablet
     pin        true: the hub must also hold a PIN check it made itself for that person on that tablet (a grant), not just the tablet's word.
                The grants ride with a send as the origin shop's do: bundle.grants = { personId: grant }, and opts.grantCheck is
                facts/hub/pingrant.js verify(grant, station, person, at) → null | why (imported, the shop's own file)
     late       optional true, only with 'self' or 'self-or' and no pin: a person's fact about their own work is taken from somebody who has been switched off too: a tablet that was out of touch brings what
                they did (an order rung, cash in the drawer). It is work done, not a permission: refusing it only loses it, and the page is what locks them out
     rule       optional (p, who, staff, e) → null | reason: the module's own extra rule, run after the authority passes — it can only refuse more
     tell       optional (e, staff, bundle) → null | {note, key?, kind?, station?}: the fact is ADMITTED and a person is told (the hub's
                alerts, as the origin shop's hub does: {alert}) — run last, only on a fact every rule above admitted, and told only once the
                hub admits it (its clock check comes after). It never refuses; one that throws, or answers with no note, is told as a
                'tell-fault', never a refusal. A missing key is made per fact (tell:<module>:<fact id>)
   A rule's refusal is always words: one that refuses with an Error or an object is turned into words, never read as "admit".
   A type an imported aggregate already registered is ADOPTED ({ adopt: true, authority, pin }): the module gives it authority and
   leaves its validator and fold as imported.

   The judge reads the person from the fact's actor (hashed into the fact, so it cannot be swapped after) and their rights from the
   module that provides `staff` (its staff(master, staged) → { byId: Map, isOwner(who), can(who, right) }, and optionally abilities() → the
   rights a person here can be given, which every module's rights must be among). A hub with no staff yet
   (a brand-new shop) admits, so its first owner can be written; from the first staff fact on, every rule applies.
   Said plainly, as the origin shop says it: the hub cannot tell who is HOLDING a tablet. A person's name on a fact is what that tablet
   put there. The hub-checked PIN (pin: true) and an instant revoke are the defence for the facts that matter, not a guarantee. */
'use strict';
const registry = require('../core/registry');

const NAME = /^[a-z][a-z0-9-]{0,39}$/;
const TYPE = /^[a-z][a-zA-Z0-9]*\.[a-z][a-zA-Z0-9.]*$/;
const RIGHT = /^[a-z][a-z0-9-]{0,39}$/;
const KINDS = ['any', 'self', 'self-or', 'needs', 'owner', 'hub-only'];

/* @facts @module — an authority string, parsed: {kind, right} — or throws, naming the module and type */
function parseAuthority(a, where) {
  const s = String(a || ''), i = s.indexOf(':'), kind = i < 0 ? s : s.slice(0, i), right = i < 0 ? null : s.slice(i + 1);
  if (KINDS.indexOf(kind) < 0) throw new Error(where + ': authority "' + s + '" is not one of ' + KINDS.join(', ') + ' (with :<right> for self-or and needs)');
  if ((kind === 'self-or' || kind === 'needs') !== !!right) throw new Error(where + ': authority "' + s + '" — self-or and needs take a right (self-or:payroll), the others take none');
  if (right && !RIGHT.test(right)) throw new Error(where + ': the right "' + right + '" is not a short lower-case word');
  /* skeptic 11/1: "constructor" fits the word rule, and every person has it (can() reads perms[right] off a plain object) — the same refusal
     core/staff.js addAbility makes */
  if (right && right in {}) throw new Error(where + ': the right "' + right + '" is a name every object already has — everyone would hold it');
  return { kind: kind, right: right };
}

/* @facts @module — one module's manifest, checked; its own fact types registered (adopted ones left as imported). Returns it frozen. */
function defineModule(m) {
  if (!m || typeof m !== 'object') throw new Error('defineModule needs a manifest');
  if (!NAME.test(String(m.name || ''))) throw new Error('a module needs a short lower-case name (got ' + JSON.stringify(m.name) + ')');
  const at = 'module ' + m.name;
  if (!(Number.isSafeInteger(m.version) && m.version > 0)) throw new Error(at + ': version is a whole number from 1');
  const requires = Array.isArray(m.requires) ? m.requires.slice() : [];
  requires.forEach(function (r) { if (!NAME.test(String(r))) throw new Error(at + ': requires names a module by its name (got ' + JSON.stringify(r) + ')'); });
  const facts = m.facts || {}, types = Object.keys(facts);
  if (!types.length && !m.provides) throw new Error(at + ': a module owns at least one fact type or provides something');
  const agg = m.aggregate || null;
  if (types.some(function (t) { return !facts[t].adopt; }) && !(agg && NAME.test(String(agg.name || '')) && typeof agg.fold === 'function')) throw new Error(at + ': its own fact types need an aggregate { name, fold }');
  const prefixes = new Set();
  const rules = {};
  types.forEach(function (t) {
    const f = facts[t], where = at + ' · ' + t;
    if (!TYPE.test(t)) throw new Error(where + ': a fact type is prefix.verb (clock.in)');
    prefixes.add(t.split('.')[0]);
    const a = parseAuthority(f.authority, where);
    if (f.pin && (a.kind === 'any' || a.kind === 'hub-only')) throw new Error(where + ': a hub-checked PIN needs a person to check — not with "' + a.kind + '"');
    if (f.late != null && (f.late !== true || (a.kind !== 'self' && a.kind !== 'self-or') || f.pin)) throw new Error(where + ': late is true, for a fact a person writes about their own work, with no PIN — or absent');
    if (f.rule != null && typeof f.rule !== 'function') throw new Error(where + ': rule is a function (p, who, staff, e, held) → null | reason, or absent');
    if (f.tell != null && typeof f.tell !== 'function') throw new Error(where + ': tell is a function (e, staff, bundle) → null | alert, or absent');
    if (f.tell && (a.kind === 'any' || a.kind === 'hub-only')) throw new Error(where + ': tell reads the person — not with "' + a.kind + '"');
    rules[t] = { kind: a.kind, right: a.right, pin: !!f.pin, late: !!f.late, self: f.self || 'staffId', rule: f.rule || null, tell: f.tell || null, module: m.name };
    if (f.adopt) { if (!registry.knows(t)) throw new Error(where + ': adopt names a type nobody registered'); return; }
    if (typeof f.validate !== 'function') throw new Error(where + ': validate(payload) → null | reason is required (law 7: validate at the door)');
    if (f.admit != null && typeof f.admit !== 'function') throw new Error(where + ': admit is a function or absent');
    if (registry.knows(t)) throw new Error(where + ': already registered — a type has one home');
  });
  /* law 6: one aggregate reads only its own prefixes — every own type shares the aggregate, and no prefix is another module's */
  const needsConfig = {};
  Object.keys(m.needsConfig || {}).forEach(function (k) { const d = m.needsConfig[k]; if (d === undefined) throw new Error(at + ': needsConfig.' + k + ' has no default (every setting a module reads ships with a safe default)'); needsConfig[k] = d; });
  if (agg && !registry.aggregate(agg.name)) registry.registerAggregate(agg.name, { fold: agg.fold, inc: agg.inc, doc: agg.doc || (m.name + ' — ' + types.join(', ')) });
  types.forEach(function (t) {
    const f = facts[t]; if (f.adopt) return;
    registry.registerType(t, { aggregate: agg.name, tier: f.tier || 'immediate', effects: [], validate: f.validate, admit: f.admit || null, creates: f.creates || [], doc: f.doc || (m.name + ': ' + t) });
  });
  return Object.freeze({ name: m.name, version: m.version, layer: m.layer || 'operations', requires: requires, rules: rules, prefixes: Array.from(prefixes),
    aggregate: agg ? agg.name : null, views: m.views || {}, needsConfig: needsConfig, provides: m.provides || {}, hubServices: m.hubServices || [] });
}

/* @facts @module @permission — a module rule's refusal, always as words: the hub reads an object verdict as "admit (and tell)", so a rule
   that refused with an Error or an object would have let the fact in (skeptic 11/2 evening) */
function refusal(why, r, e) {
  if (typeof why === 'string') return why;
  return 'the ' + r.module + ' module\'s rule refused this ' + e.type + (why && typeof why.message === 'string' ? ' (' + said(why) + ')' : '');
}
/* @facts @error — a thrown thing as short text, never throwing itself (a value whose message or text throws is said as such) */
function said(x) { try { return String((x && x.message) || x).slice(0, 160); } catch (y) { return 'an error that cannot be shown'; } }
/* @facts @module @watchdog — a tell's answer as one alert the hub can keep, or null: words to say (note) are required; the key is made per
   fact when the module gives none (the hub keeps one alert per key — a keyless one would have hidden every later keyless one), and the
   kind and station are filled in (skeptic 11/2 evening). An answer with nothing to say is a fault in the module, told as one — never dropped */
function alertOf(t, r, e) {
  if (!t) return null;
  if (typeof t !== 'object' || Array.isArray(t) || typeof t.note !== 'string' || !t.note) return { key: 'tell-fault:' + e.id, kind: 'tell-fault', station: e.station, note: '⚠ The ' + r.module + ' module\'s check on a ' + e.type + ' from ' + e.station + ' answered with nothing to say — the fact was admitted. Tell whoever looks after that module.' };
  return { key: typeof t.key === 'string' && t.key ? t.key : 'tell:' + r.module + ':' + e.id, kind: typeof t.kind === 'string' && t.kind ? t.kind : 'tell', station: typeof t.station === 'string' && t.station ? t.station : e.station, note: t.note };
}

/* @facts @module @permission — a set of modules, put together: requires closed, every type judged once, ONE staff source; → {rules, pinChecked, judge, config} */
function assemble(mods, opts) {
  opts = opts || {};
  const byName = new Map(), rules = {};
  mods.forEach(function (m) { if (byName.has(m.name)) throw new Error('module ' + m.name + ' is listed twice'); byName.set(m.name, m); });
  mods.forEach(function (m) { m.requires.forEach(function (r) { if (!byName.has(r)) throw new Error('module ' + m.name + ' requires ' + r + ', which is not in this build'); }); });
  mods.forEach(function (m) { Object.keys(m.rules).forEach(function (t) { if (rules[t]) throw new Error(t + ' is claimed by both ' + rules[t].module + ' and ' + m.name); rules[t] = m.rules[t]; }); });
  const staffers = mods.filter(function (m) { return typeof m.provides.staff === 'function'; });
  if (staffers.length > 1) throw new Error('two modules provide staff (' + staffers.map(function (m) { return m.name; }).join(', ') + ') — the hub needs one list of people');
  const needPeople = Object.keys(rules).filter(function (t) { return ['self', 'self-or', 'needs', 'owner'].indexOf(rules[t].kind) >= 0; });
  if (needPeople.length && !staffers.length) throw new Error('these facts name a person, but no module provides staff: ' + needPeople.join(', '));
  const staffOf = staffers.length ? staffers[0].provides.staff : null;
  const firstOk = staffers.length && typeof staffers[0].provides.firstOk === 'function' ? staffers[0].provides.firstOk : null;   /* what a brand-new shop's first fact must be */
  /* a right no person can ever be given is a mistake found at start, not a rule only owners pass (skeptic 11/1): when the staff module says
     which abilities this business has (core/abilities.js, and what modules add), every right a module names must be one of them */
  const abilities = staffers.length && typeof staffers[0].provides.abilities === 'function' ? staffers[0].provides.abilities() : null;
  if (abilities) Object.keys(rules).forEach(function (t) { const r = rules[t].right; if (r && abilities.indexOf(r) < 0) throw new Error(t + ' (module ' + rules[t].module + ') names the right "' + r + '", which is not among this business\'s abilities (core/abilities.js, or a module\'s staff.addAbility)'); });
  const trusted = opts.trusted || ['hub-services'];
  const grantCheck = typeof opts.grantCheck === 'function' ? opts.grantCheck : null;
  const pinChecked = Object.keys(rules).filter(function (t) { return rules[t].pin; });
  if (pinChecked.length && !grantCheck && !opts.noPins) throw new Error('these facts need a PIN the hub checks, but no grant check was given: ' + pinChecked.join(', '));
  const config = {}; mods.forEach(function (m) { Object.assign(config, m.needsConfig); });

  /* @facts @permission — the verdict on one fact: null (admit), why it is refused, or {alert} (admit, and a person is told) */
  function judge(e, master, staged, bundle) {
    const r = rules[e.type];
    /* a registered type no module in THIS hub claims is refused: a hub runs the rules it was given, it never fails open (stage-2
       review: a hub built from some modules left the others' privileged types unjudged) */
    if (!r) return 'no module in this hub owns a ' + e.type;
    if (r.kind === 'hub-only') return trusted.indexOf(e.station) >= 0 ? null : 'only the hub writes a ' + e.type;
    if (trusted.indexOf(e.station) >= 0) return null;
    /* a fact any device may write has no person to judge, but its module may still refuse it (so many an hour) */
    const held = { master: master || [], staged: staged || [] };
    if (r.kind === 'any') { if (!r.rule) return null; let no = null; try { no = r.rule(e.payload || {}, null, null, e, held); } catch (x) { no = 'the ' + r.module + ' module\'s rule failed on this ' + e.type; } return no ? refusal(no, r, e) : null; }
    const staff = staffOf(master || [], staged || []);
    /* a brand-new shop: nobody to judge by yet — but its first fact must be what the staff module says a shop starts with (its owner),
       or nobody could ever be made an owner afterwards (stage-2 review) */
    if (!staff.byId.size) return (firstOk && !firstOk(e)) ? 'a new shop starts with its owner (an active owner, written first)' : null;
    const who = e.actor != null ? staff.byId.get(String(e.actor)) : null;
    if (!who) return 'a ' + e.type + ' must name an active person (actor), and ' + (e.actor == null ? 'it names no one' : 'that person is not on staff');
    if (who.active === false && !(r.late && String((e.payload || {})[r.self]) === String(who.id))) return who.name + ' is not active';
    const p = e.payload || {}, owner = staff.isOwner(who);
    let why = null;
    if (r.kind === 'owner' && !owner) why = 'only an owner may write a ' + e.type;
    else if (r.kind === 'needs' && !owner && !staff.can(who, r.right)) why = who.name + ' does not have "' + r.right + '"';
    else if (r.kind === 'self' && String(p[r.self]) !== String(who.id)) why = who.name + ' may write a ' + e.type + ' only about themselves';
    else if (r.kind === 'self-or' && String(p[r.self]) !== String(who.id) && !owner && !staff.can(who, r.right)) why = who.name + ' may write only their own (another person\'s needs "' + r.right + '")';
    if (why) return why;
    /* the module's own extra rule: it may only refuse more — and a rule that throws refuses THIS fact only (closed, never open; never the
       whole send, which would wedge the tablet resending it) */
    const ask = function (h) { try { return r.rule(p, who, staff, e, h); } catch (x) { return 'the ' + r.module + ' module\'s rule failed on this ' + e.type; } }; let late = null;
    if (r.rule) {
      why = ask(held);
      /* again: the station says that a hub had taken this fact before (refused.js, once). So this hub was put back to an older copy, and may hear it after what came later: the rule is asked once more, and does not ask
         what was due just then. Only where that makes the difference, and a person is told each time */
      if (why && bundle && Array.isArray(bundle.again) && bundle.again.indexOf(e.id) >= 0 && !ask(Object.assign({}, held, { again: true }))) { late = { key: 'again:' + e.id, kind: 'again', station: e.station, note: 'Station ' + e.station + ' gave back a ' + e.type + ' which this hub had lost (put back to an older copy?). It was taken, though by now the hub would say: ' + said(refusal(why, r, e)) + '. Compare that day\'s checks.' }; why = null; }
      if (why) return refusal(why, r, e);
    }
    /* the PIN the hub checked: the send's grant for this person, judged as the origin shop's hub judges it (hub/authority.js) — signed by
       this hub, for this tablet and this person, for a fact done before it ended, and sent within its grace; and earned with the PIN this
       person has NOW (who: a changed PIN or an inactive person ends every pass made before — the shop's df9fc814) */
    if (r.pin && grantCheck) {
      const gs = (bundle && bundle.grants && typeof bundle.grants === 'object' && !Array.isArray(bundle.grants)) ? bundle.grants : {}, id = String(who.id);
      const bad = grantCheck(Object.prototype.hasOwnProperty.call(gs, id) ? gs[id] : null, e.station, id, e.at, who);
      if (bad) return 'a ' + e.type + ' needs ' + who.name + '\'s PIN checked by the hub (' + bad + ') — ' + who.name + ' enters it again on this tablet';
    }
    /* the module's own telling, on a fact every rule admitted: it stays admitted, and a person is told (the origin shop's {alert}) — a tell
       that throws is told as well, never turned into a refusal (that would wedge the tablet resending it) */
    if (r.tell) {
      let told = null;
      try { told = r.tell(e, staff, bundle); } catch (x) { told = { key: 'tell-fault:' + e.id, kind: 'tell-fault', note: '⚠ The hub could not run the ' + r.module + ' module\'s check on a ' + e.type + ' from ' + e.station + ' (' + said(x) + ') — it was admitted unchecked.' }; }
      const a = alertOf(told, r, e);
      if (a) return { alert: a };
    }
    return late ? { alert: late } : null;
  }
  return { rules: rules, pinChecked: pinChecked, judge: judge, config: config, modules: mods.map(function (m) { return m.name; }) };
}

module.exports = { defineModule: defineModule, assemble: assemble, parseAuthority: parseAuthority };

});
def("modules/floor.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @facts @module @floor — THE FLOOR: where the tables stand, and who is coming or waiting for one (facts/modules/floor.js). Which table is taken is never written here: a table is taken while a check
   that names it is open, so the map can never disagree with the money.

     table.set   a table as it stands: its name, how many it seats, its shape and its place on the map (a grid of 24 by 14). Gone: not used any more
     guest.set   a party that is waiting or has booked: their name, how many, for when, and what became of them. Anybody working may write one, in their own name */
const { defineModule } = require('./define'), incfold = require('../core/incfold');
const AGG = 'floor', WIDE = 24, HIGH = 14, SHAPES = ['square', 'round', 'long', 'tall', 'bar'], STATES = ['waiting', 'booked', 'seated', 'left'];
/* @facts @validate — the small checks every fact here needs */
const isId = function (v) { return typeof v === 'string' && /^[\w-]{1,64}$/.test(v); }, text = function (v, max, empty) { return typeof v === 'string' && v.length <= max && (empty || v.trim().length > 0); }, whole = function (v, a, b) { return Number.isInteger(v) && v >= a && v <= b; };
/* what a table and a party are made of: null when a part is fine, or what is wrong with it. This may only widen after a release (a fact is kept for good) */
const TABLE = { name: function (v) { return text(v, 20) ? null : 'the name is up to 20 characters'; }, seats: function (v) { return whole(v, 1, 60) ? null : 'a table seats 1 to 60'; }, shape: function (v) { return SHAPES.indexOf(v) >= 0 ? null : 'the shape is one of ' + SHAPES.join(', '); }, x: function (v) { return whole(v, 0, WIDE - 1) ? null : 'x is a place on the map'; }, y: function (v) { return whole(v, 0, HIGH - 1) ? null : 'y is a place on the map'; }, room: function (v) { return text(v, 30, true) ? null : 'the room is a short name'; }, gone: function (v) { return typeof v === 'boolean' ? null : 'gone is yes or no'; } };
const GUEST = { name: function (v) { return text(v, 60) ? null : 'the name is up to 60 characters'; }, guests: function (v) { return whole(v, 1, 500) ? null : 'how many is a number from 1'; }, at: function (v) { return Number.isSafeInteger(v) && v > 0 ? null : 'at is when they come'; }, phone: function (v) { return text(v, 30, true) ? null : 'the phone is short'; }, note: function (v) { return text(v, 120, true) ? null : 'the note is short'; }, state: function (v) { return STATES.indexOf(v) >= 0 ? null : 'state is one of ' + STATES.join(', '); }, table: function (v) { return text(v, 20, true) ? null : 'the table is its name'; } };
/* @facts @validate — {id name, set}, every field known and right, and nothing else */
function vSet(name, parts, more) { return function (p) { if (!p || typeof p !== 'object' || Array.isArray(p)) return 'the payload is an object'; if (!isId(p[name])) return name + ' names it'; const s = p.set; if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed'; for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(parts, k)) return 'nobody knows what ' + k + ' is'; const no = parts[k](s[k]); if (no) return no; } const x = Object.keys(p).find(function (k) { return [name, 'set'].concat(more).indexOf(k) < 0; }); return x ? 'nobody knows what ' + x + ' is' : null; }; }
const INC = {
  init: function () { return { tables: new Map(), guests: new Map(), n: 0 }; },
  /* @facts @fold @floor — one fact onto the floor: the latest word on each part stands */
  step: function (s, e) { const p = e.payload, on = e.type === 'table.set' ? s.tables : s.guests, id = e.type === 'table.set' ? p.table : p.guest; let o = on.get(id); if (!o) on.set(id, o = e.type === 'table.set' ? { table: id, name: '', seats: 4, shape: 'square', x: 0, y: 0, room: '', gone: false } : { guest: id, name: '', guests: 2, at: e.at, since: e.at, phone: '', note: '', state: 'waiting', table: '', by: p.by }); on.set(id, Object.assign({}, o, p.set)); s.n++; },
  /* tables in the order people name them, by room; parties by when they come */
  view: function (s) { const tables = Array.from(s.tables.values()).filter(function (t) { return !t.gone && t.name; }).sort(function (a, b) { return a.room.localeCompare(b.room) || a.name.localeCompare(b.name, 'en', { numeric: true }); }), guests = Array.from(s.guests.values()).filter(function (g) { return g.name; }).sort(function (a, b) { return a.at - b.at || a.since - b.since; }); return { tables: tables, byId: s.tables, guests: guests, waiting: guests.filter(function (g) { return g.state === 'waiting'; }), booked: guests.filter(function (g) { return g.state === 'booked'; }), rooms: Array.from(new Set(tables.map(function (t) { return t.room; }))), n: s.n }; }
};
/* @facts @fold @floor — the floor from its facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @facts @floor @order — what stands on each table now: Map table id → its open checks, the longest first. A name is the same however it is typed; one that is no table's is left to the list */
function taken(view, checks) { const by = new Map(view.tables.map(function (t) { return [t.name.trim().toLowerCase(), t.table]; })), out = new Map(); checks.open.forEach(function (c) { const t = c.kind === 'dinein' && by.get(c.table.trim().toLowerCase()); if (!t) return; if (!out.has(t)) out.set(t, []); out.get(t).push(c); }); out.forEach(function (l) { l.sort(function (a, b) { return a.openedAt - b.openedAt; }); }); return out; }
const seen = new WeakMap();
/* @facts @hub @floor — one party sits at one table: two people who seat them at the same moment are told, the second one */
function seatRule(p, who, staff, e, held) { if (p.set.state !== 'seated') return null; let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, at: new Map() }); const put = function (m, x) { if (x.type === 'guest.set' && x.payload.set.state) m.set(x.payload.guest, x.payload.set); }; for (; b.n < held.master.length; b.n++) put(b.at, held.master[b.n]); const top = new Map(); held.staged.forEach(function (x) { put(top, x); }); const g = top.get(p.guest) || b.at.get(p.guest); return g && g.state === 'seated' && g.table !== p.set.table ? 'that party sits at table ' + (g.table || '?') + ' already. Look at both checks' : null; }
const FLOOR = defineModule({
  name: 'floor', version: 1, layer: 'operations', requires: ['staff'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'where the tables stand, and who waits for one' },
  facts: {
    'table.set': { authority: 'needs:settings', pin: true, validate: vSet('table', TABLE, []), doc: 'A table as it stands. payload {table, set: {name?, seats?, shape?, x?, y?, room?, gone?}}.' },
    'guest.set': { authority: 'self', self: 'by', late: true, validate: vSet('guest', GUEST, ['by']), rule: seatRule, doc: 'A party that waits or has booked. payload {guest, by, set: {name?, guests?, at?, phone?, note?, state?, table?}}.' }
  }
});
module.exports = { FLOOR: FLOOR, fold: fold, AGG: AGG, taken: taken, WIDE: WIDE, HIGH: HIGH, SHAPES: SHAPES };

});
def("modules/gifts.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js","./checks":"modules/checks.js","../core/staff":"core/staff.js","./cards":"modules/cards.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @facts @module @money @card — GIFT CARDS (facts/modules/gifts.js). What is on a gift card is the guest's money, which the restaurant holds until it is spent: selling one is not a sale, has no tax, and counts
   in no sum of food and drink. It is a sale on the day the guest eats.

     gift.load    a card is handed out: a line on a check that was paid, and the number it stands for from now on. Handed out again with the same number, a card gets more on it
     gift.use     so much of a card pays a check. The hub looks at what is on it, so two registers never spend the same dollar. The check's own payment (check.pay, how: gift) is taken only beside it
     gift.back    a payment goes back onto its card. The check's own refund (check.refund) is taken only beside it
     gift.off     a card's sale is undone: what the line put on it comes off, so the line can be taken off the check
     gift.add     a manager puts something on a card, or takes it off: for a guest who was let down, or to set a mistake right
     gift.move    a lost card: all that is on it goes to a new number, and the old one is worth nothing
     gift.bring   the cards of the system there was before, with what is on each

   THE NUMBER OF A CARD IS MONEY: whoever knows it can spend it. So it is never written down here. What is kept is a slow sum of it (idOf), by which it is found again when somebody brings it, and its last four
   places. A card has no end and no fees.
   These facts stay at hand for good: a check is put away after five weeks (facts/past.js), and what is on a card must still be known in ten years. So nothing here is worked out from a check. */
const { defineModule } = require('./define'), incfold = require('../core/incfold'), C = require('./checks'), K = require('../core/staff');
const AGG = 'gifts', MOST = 200000, LEAST = 100, BIG = 1000000, MANY = 1000, SALT = 'c05705b19c8d4f2ea6f0676966746361', ROUNDS = 20000, LONG = 14;   /* LONG: fewer places than this can be worked out from the sum. MOST: at once onto one card, $2,000. BIG: on one that is brought in */
/* @facts @validate — the small checks every fact here needs */
const isId = function (v) { return typeof v === 'string' && /^[\w-]{1,64}$/.test(v); }, isGift = function (v) { return typeof v === 'string' && /^[0-9a-f]{32}$/.test(v); }, isLast = function (v) { return typeof v === 'string' && /^[0-9A-Z]{4}$/.test(v); }, whole = function (v, most) { return Number.isSafeInteger(v) && v >= 0 && v <= most; }, text = function (v) { return typeof v === 'string' && v.length <= 200 && v.trim().length > 0; };
const WHY = { id: 'an id names it', gift: 'gift is the sum of a card\'s number, never the number', last: 'last is the last four places of the number', cents: 'it is whole cents, and something', tip: 'the tip is whole cents', practice: 'practice is true, or left out', why: 'say why', had: 'had is whole cents', more: 'it is whole cents, up to $2,000 more or less' };
const IS = { id: isId, gift: isGift, last: isLast, cents: function (v) { return whole(v, 1e7) && v > 0; }, tip: function (v) { return whole(v, 1e7); }, practice: function (v) { return v === undefined || v === true; }, why: text, had: function (v) { return whole(v, 2e7); }, more: function (v) { return Number.isSafeInteger(v) && v !== 0 && Math.abs(v) <= MOST; } };
/* @facts @validate — a payload with only these fields, each of its kind */
function shape(kinds, also) { return function (p) { if (!p || typeof p !== 'object' || Array.isArray(p)) return 'the payload is an object'; for (const k of Object.keys(kinds)) if (!IS[kinds[k]](p[k])) return k + ': ' + WHY[kinds[k]]; const x = Object.keys(p).find(function (k) { return !kinds[k]; }); return x ? 'nobody knows what ' + x + ' is' : also ? also(p) : null; }; }
/* @facts @validate @import — a list of cards, each once */
function vBring(p) { if (!p || typeof p !== 'object' || Array.isArray(p)) return 'the payload is an object'; if (!isId(p.bring)) return 'bring names this list'; if (Object.keys(p).length !== 2 || !Array.isArray(p.cards) || !p.cards.length || p.cards.length > MANY) return 'cards is a list of up to ' + MANY; const at = new Set(); for (const c of p.cards) { if (!c || typeof c !== 'object' || Object.keys(c).sort().join() !== 'cents,gift,last' || !isGift(c.gift) || !isLast(c.last) || !whole(c.cents, BIG) || !c.cents) return 'each card is its sum, its last four places, and what is on it, up to $10,000'; if (at.has(c.gift)) return 'a card is in the list twice'; at.add(c.gift); } return null; }

const INC = {
  init: function () { return { cards: new Map(), to: new Map(), from: new Map(), lines: new Map(), uses: new Map(), done: new Set(), n: 0 }; },
  /* @facts @fold @money — one fact onto its card. Each counts once by its own name, whatever order they come in */
  step: function (s, e) {
    const p = e.payload, who = e.actor == null ? null : String(e.actor), once = function (k) { if (s.done.has(k)) return false; s.done.add(k); return true; }; s.n++;
    const card = function (id, last) { let c = s.cards.get(id); if (!c) s.cards.set(id, c = { gift: id, last: last || '', practice: false, log: [] }); if (last) c.last = last; return c; }, log = function (c, kind, cents, more) { c.log.push(Object.assign({ kind: kind, cents: cents, at: e.at, by: who, check: p.check || null, why: p.why || '' }, more)); };
    if (e.type === 'gift.load') { if (!once('load ' + p.load)) return; const c = card(p.gift, p.last); if (p.practice) c.practice = true; log(c, 'load', p.cents, { line: p.line }); s.lines.set(p.line, { gift: p.gift, last: p.last, cents: p.cents, load: p.load, practice: !!p.practice }); }
    else if (e.type === 'gift.off') { const l = s.lines.get(p.line); if (!l || l.load !== p.load || !once('off ' + p.load)) return; s.lines.delete(p.line); log(card(l.gift), 'off', -l.cents); }
    else if (e.type === 'gift.use') { if (!once('use ' + p.pay)) return; log(card(p.gift), 'use', -(p.cents + p.tip), { tip: p.tip, pay: p.pay }); s.uses.set(p.pay, { pay: p.pay, gift: p.gift, check: p.check, cents: p.cents, tip: p.tip, practice: !!p.practice, backs: new Map() }); }
    else if (e.type === 'gift.back') { const u = s.uses.get(p.pay); if (!u || !once('back ' + p.refund)) return; u.backs.set(p.refund, { cents: p.cents, tip: p.tip }); log(card(u.gift), 'back', p.cents + p.tip); }
    else if (e.type === 'gift.add') { if (once('add ' + p.add)) log(card(p.gift, p.last), 'add', p.cents); }
    else if (e.type === 'gift.move') { if (s.to.has(p.gift)) return; s.to.set(p.gift, p.to); s.from.set(p.to, (s.from.get(p.to) || []).concat(p.gift)); const c = card(p.to, p.last), o = card(p.gift); if (o.practice) c.practice = true; log(c, 'move', 0, { from: o.last }); }
    else if (e.type === 'gift.bring') { if (once('bring ' + p.bring)) p.cards.forEach(function (x) { log(card(x.gift, x.last), 'bring', x.cents); }); }
  },
  /* @facts @fold @money — cards (each that can be spent, with what is on it and all that happened to it), byId (also by a number that was replaced: then the card it is now, and gone: true), lines (which line of a check is on which card), uses (by payment), owed: what is on all of
     them together, without practice */
  view: function (s) {
    const cards = [], by = new Map(); let owed = 0; s.cards.forEach(function (c, id) { if (s.to.has(id)) return; const o = one(s, id); cards.push(o); by.set(id, o); if (!o.practice) owed += o.cents; });
    s.to.forEach(function (x, id) { by.set(id, one(s, id)); }); return { cards: cards, byId: by, lines: s.lines, uses: s.uses, owed: owed, n: s.n };
  }
};
/* @facts @fold @money — one card with all that came to it, also from the cards it took the place of. A number that was replaced gives the card it is now, and gone: true. Nothing for a number nobody has */
function one(s, id) {
  let top = id; for (let i = 0; s.to.has(top) && i < 1000; i++) top = s.to.get(top); const own = s.cards.get(top); if (!own) return undefined; const all = [top]; for (let i = 0; i < all.length && all.length < 1000; i++) all.push.apply(all, s.from.get(all[i]) || []);
  const log = all.length === 1 ? own.log.slice() : [].concat.apply([], all.map(function (k) { return s.cards.get(k).log; })).sort(function (a, b) { return a.at - b.at; }), o = { gift: top, last: own.last, practice: own.practice, cents: log.reduce(function (n, x) { return n + x.cents; }, 0), at: log.length ? log[0].at : 0, lately: log.length ? log[log.length - 1].at : 0, log: log }; if (top !== id) o.gone = true; return o;
}
/* @facts @fold @money — the cards from their facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

/* ---------- what the hub looks at before it takes one ---------- */
const seen = new WeakMap(), stage = new WeakMap();
/* @facts @hub @money — a copy of what is known, to go on from without touching it */
function copy(s) { const m = function (x, f) { return new Map(Array.from(x, function (kv) { return [kv[0], f(kv[1])]; })); }; return { cards: m(s.cards, function (c) { return Object.assign({}, c, { log: c.log.slice() }); }), to: new Map(s.to), from: new Map(s.from), lines: new Map(s.lines), uses: m(s.uses, function (u) { return Object.assign({}, u, { backs: new Map(u.backs) }); }), done: new Set(s.done), n: s.n }; }
/* @facts @hub @money — the cards as the hub knows them, with this send's own facts on top: {get(id): a card, lines, uses, done}. Every fact is read once: what the hub holds, and then each of this send */
function known(held) {
  const ours = function (e) { return e.aggregate === AGG; }; let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, s: INC.init() }); for (; b.n < held.master.length; b.n++) if (ours(held.master[b.n])) INC.step(b.s, held.master[b.n]); let s = b.s;
  if (held.staged.some(ours)) { let k = stage.get(held.staged); if (!k || k.b !== b || k.at !== b.n || k.n > held.staged.length) stage.set(held.staged, k = { b: b, at: b.n, n: 0, s: copy(b.s) }); for (; k.n < held.staged.length; k.n++) if (ours(held.staged[k.n])) INC.step(k.s, held.staged[k.n]); s = k.s; }
  return { get: function (id) { return one(s, id); }, lines: s.lines, uses: s.uses, done: s.done };
}
/* @facts @hub @order — one check as the hub knows it at this moment, with its sums: read from its own facts, and those of every check lines came from */
function checkOf(held, id) { const all = held.master.concat(held.staged).filter(function (e) { return e.aggregate === C.AGG; }), ids = new Set([id]); for (let n = -1; n !== ids.size;) { n = ids.size; all.forEach(function (e) { if (e.type === 'check.move' && (ids.has(e.payload.id) || ids.has(e.payload.to))) { ids.add(e.payload.id); ids.add(e.payload.to); } }); } return C.fold(all.filter(function (e) { return ids.has(e.payload.id) || ids.has(e.payload.to); })).byId.get(id) || null; }
/* @money — cents as people write them */
const usd = function (n) { return '$' + Math.floor(n / 100) + '.' + String(n % 100).padStart(2, '0'); };
/* @facts @money — whether money of practice is in what was paid on a check, and did not go back */
function toy(c) { return c.pays.some(function (p) { return p.practice && c.refunds.reduce(function (n, r) { return r.pay === p.pay ? n - r.cents - r.tip : n; }, p.cents + p.tip) > 0; }); }
/* @facts @money — why no gift card of a check is handed out now: null when it is paid for. Money that is owed back to the guest may still be there */
function unpaid(c) { return !c.pays.length || c.sums.due || c.sums.paid < c.sums.gifts ? 'the check is not paid' : null; }
/* @facts @money — what of a payment with a gift card did not go back yet: {cents, tip, had} */
function left(u) { const o = { cents: u.cents, tip: u.tip, had: 0 }; u.backs.forEach(function (b) { o.cents -= b.cents; o.tip -= b.tip; o.had += b.cents + b.tip; }); return o; }
const NO = 'there is no gift card with that number', OLD = 'that card was replaced by a new one';
const RULES = {
  load: function (p, who, staff, e, held) { const v = known(held), c = checkOf(held, p.check), x = c && c.lines.find(function (y) { return y.line === p.line; }), g = v.get(p.gift); return !x || !x.gift || x.off ? 'there is no such gift card on that check' : v.lines.has(p.line) ? 'that gift card was handed out already' : x.cents !== p.cents ? 'that is not what was paid for it' : v.done.has('load ' + p.load) ? 'that is written down already' : (held.again ? c.pays.reduce(function (n, y) { return n + y.cents; }, 0) < c.sums.gifts && 'the check is not paid' : unpaid(c) || (c.sums.paid - require('./cards').goingBack(held, p.check) < c.sums.gifts ? 'the money for it is on its way back to a card at this moment. Wait until that is over' : null)) || ( toy(c) !== !!p.practice ? 'practice money and real money do not go together' : g && g.gone ? OLD : g && g.practice !== !!p.practice ? 'that card has ' + (g.practice ? 'practice' : 'real') + ' money on it' : null); },
  use: function (p, who, staff, e, held) { const v = known(held), g = v.get(p.gift), c = checkOf(held, p.check); return !g ? NO : g.gone ? OLD : v.uses.has(p.pay) || C.hasPay(held, p.check, p.pay) ? 'that payment is written down already' : g.practice !== !!p.practice ? 'that card has ' + (g.practice ? 'practice' : 'real') + ' money on it' : g.cents < p.cents + p.tip ? 'only ' + usd(g.cents) + ' is on that card' : !c ? 'there is no such check' : c.lines.some(function (x) { return x.gift && !x.off; }) ? 'a gift card does not pay for a gift card' : !held.again && c.sums.due < p.cents ? 'somebody took a payment a moment ago: ' + usd(c.sums.due) + ' is left to pay' : require('./cards').charging(held, p.check) ? 'a card is being charged for that check at this moment. Wait until that is over' : null; },
  back: function (p, who, staff, e, held) { const u = known(held).uses.get(p.pay), l = u && left(u); return !u || u.check !== p.check || !C.hasPay(held, p.check, p.pay) ? 'there is no such payment' : u.backs.has(p.refund) ? 'that refund is written down already' : p.had !== l.had ? 'somebody gave money back on that payment a moment ago. Look at it again' : p.cents > l.cents || p.tip > l.tip ? 'that is more than is left of that payment' : null; },
  off: function (p, who, staff, e, held) { const v = known(held), l = v.lines.get(p.line), g = l && v.get(l.gift); return !l || l.load !== p.load ? 'that gift card was not handed out' : g.cents < l.cents ? 'some of it was spent: only ' + usd(Math.max(0, g.cents)) + ' is on that card' : null; },
  add: function (p, who, staff, e, held) { const v = known(held), g = v.get(p.gift); return v.done.has('add ' + p.add) ? 'that is written down already' : !g ? (p.cents < 0 ? NO : null) : g.gone ? OLD : g.practice ? 'that card has practice money on it' : g.cents + p.cents < 0 ? 'only ' + usd(g.cents) + ' is on that card' : null; },
  move: function (p, who, staff, e, held) { const v = known(held), g = v.get(p.gift); return !g ? NO : g.gone ? OLD : !!v.get(p.to) ? 'the new number is a gift card already' : null; },
  bring: function (p, who, staff, e, held) { const v = known(held), n = p.cards.filter(function (c) { return !!v.get(c.gift); }).length; return v.done.has('bring ' + p.bring) ? 'that list was brought in already' : n ? n + ' of these cards are here already' : null; }
};
/* @facts @hub @money — why the check's own payment with a gift card cannot be: it goes only with what came off the card, to the cent */
function payNo(held, p) { const u = known(held).uses.get(p.pay); return u && u.check === p.id && u.cents === p.cents && u.tip === p.tip && u.practice === !!p.practice ? null : 'nothing came off a gift card for that payment'; }
/* @facts @hub @refund — the same for a refund on the check: it goes only with what went back onto the card */
function backNo(held, p) { const u = known(held).uses.get(p.pay), b = u && u.check === p.id && u.backs.get(p.refund); return b && b.cents === p.cents && b.tip === p.tip ? null : 'nothing went back onto the gift card for that refund'; }
/* @facts @hub @order — whether a line of a check is a gift card that somebody has in their hand */
function handed(held, line) { return known(held).lines.has(line); }

/* ---------- the number ---------- */
/* @card @parse — a number as it was typed, scanned or swiped: capital letters and digits without spaces or dashes. Empty when it is none: fewer than eight places could be guessed */
function clean(t) { const s = String(t == null ? '' : t).trim(), m = /^%?[^;]*;(\d{8,32})=?[^?]*\?/.exec(s), n = (m ? m[1] : s).replace(/[\s-]/g, '').toUpperCase(); return /^[0-9A-Z]{8,32}$/.test(n) ? n : ''; }
/* @card @validate — the check digit of payment cards, and ours */
function luhn(n) { let sum = 0; for (let i = 0; i < n.length; i++) { let d = +n[n.length - 1 - i]; if (i % 2) { d *= 2; if (d > 9) d -= 9; } sum += d; } return sum % 10 === 0; }
/* @card — whether a number is one of a credit or debit card: those have no place here, and nothing of them is kept */
function bank(n) { return /^(4\d{12}(\d{3}){0,2}|5[1-5]\d{14}|2(22[1-9]|2[3-9]\d|[3-6]\d\d|7[01]\d|720)\d{12}|3[47]\d{13}|3[0689]\d{12}|35\d{14}|6(011|5\d\d|4[4-9]\d)\d{12})$/.test(n) && luhn(n); }
/* @card @identity — a new number nobody can guess: sixteen digits, the first a 9, as no credit card has, the last a check digit */
function make(random) { const r = random || function (b) { return globalThis.crypto.getRandomValues(b); }; let n = '9'; while (n.length < 15) { const b = r(new Uint8Array(24)); for (let i = 0; i < b.length && n.length < 15; i++) if (b[i] < 250) n += b[i] % 10; } return n + '0123456789'.split('').find(function (d) { return luhn(n + d); }); }
/* @card @render — a number in fours, to read out or type */
function shown(n) { return n.replace(/(.{4})(?=.)/g, '$1 '); }
/* @card @identity — the slow sum a card is kept under. Everybody's hub makes the same one, so the card is found by its number alone */
async function idOf(n) { return (await K.pinHash(n, SALT, ROUNDS)).slice(0, 32); }
/* @card @identity — the same at once, where there is no waiting (the practice restaurant's sample days, the proofs) */
function idNow(n) { return K.pinHashSync(n, SALT, ROUNDS).slice(0, 32); }
/* @card @import @parse — cards out of a spreadsheet saved as CSV, or pasted: {cards: [{number, cents}], bad: [words], shop: words when the list itself looks wrong}. The columns are found by their names, or else by what is in them */
function readList(t) {
  const rows = String(t || '').replace(String.fromCharCode(0xFEFF), '').split(/\r?\n/).filter(function (l) { return l.trim(); }).map(function (l) { const out = [], by = l.indexOf('\t') >= 0 ? '\t' : l.indexOf(',') >= 0 || l.indexOf(';') < 0 ? ',' : ';'; let cell = '', q = false; for (let i = 0; i < l.length; i++) { const ch = l[i]; if (ch === '"') { if (q && l[i + 1] === '"') { cell += '"'; i++; } else q = !q; } else if (ch === by && !q) { out.push(cell.trim()); cell = ''; } else cell += ch; } out.push(cell.trim()); return out; }), bad = [], cards = [], at = new Map();
  const num = function (x) { return clean(String(x || '').replace(/^[='"]+|["']+$/g, '')); }, money = function (x) { const m = /^\$?\s*(\d{1,3}(?:,\d{3})+|\d{1,7})(?:\.(\d{1,2}))?$/.exec(String(x || '').trim()); return m ? +m[1].replace(/,/g, '') * 100 + +((m[2] || '') + '00').slice(0, 2) : null; }; if (!rows.length) return { cards: [], bad: [], shop: '' };
  let head = rows[0].map(function (x) { return x.toLowerCase(); }), a = head.findIndex(function (x) { return /^(gift )?(card )?(number|no\.?|#|code)$|card (number|code|#|no)/.test(x); }), b = head.findIndex(function (x) { return /balance|remaining|left/.test(x); }); if (b < 0) b = head.findIndex(function (x) { return /amount|value/.test(x); }); const named = a >= 0 && b >= 0;
  if (!named) { const body = rows.find(function (r) { return r.some(num) && r.some(function (x) { return money(x) !== null; }); }); a = body ? body.findIndex(function (x) { return num(x) && (x.replace(/\D/g, '').length >= 8); }) : -1; b = body ? body.findIndex(function (x, i) { return i !== a && money(x) !== null; }) : -1; }
  if (a < 0 || b < 0) return { cards: [], bad: [], shop: 'No column with card numbers and one with what is on them was found. The first line should name them: Card number, Balance.' };
  rows.forEach(function (r, i) { if (named && !i) return; const n = num(r[a]), m = money(r[b]), w = 'Line ' + (i + 1) + ': '; if (!named && !i && !n && m === null) return; if (/^\d(\.\d+)?E\+?\d+$/i.test(r[a] || '')) { bad.push(w + 'the spreadsheet shortened the number. Make that column text, then save it again.'); return; } if (!n) { bad.push(w + (r[a] ? 'that number has fewer than 8 places, or something else in it.' : 'no number.')); return; } if (m === null) { bad.push(w + 'what is on it is not an amount.'); return; } if (!m) return; if (m > BIG) { bad.push(w + 'more than $10,000 is not taken.'); return; } if (at.has(n)) { bad.push(w + 'the same card as in line ' + at.get(n) + '.'); return; } at.set(n, i + 1); cards.push({ number: n, cents: m }); });
  const long = cards.filter(function (c) { return /^\d{16,}$/.test(c.number); }); return { cards: cards, bad: bad, shop: long.length >= 5 && long.every(function (c) { return /0$/.test(c.number); }) ? 'Every number ends in 0. A spreadsheet does that to long numbers: it forgets the last places. Make that column text when you open the file, or paste the file as it came.' : '' };
}

/* @facts @permission — what needs a manager's right, and their PIN */
const boss = function (right) { return { authority: 'needs:' + right, pin: true }; }, own = { authority: 'self', self: 'by' };
const GIFTS = defineModule({
  name: 'gifts', version: 1, layer: 'operations', requires: ['staff', 'checks', 'cards'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'gift cards: what was put on each and what was spent' },
  facts: {
    'gift.load': Object.assign({ validate: shape({ gift: 'gift', last: 'last', load: 'id', by: 'id', check: 'id', line: 'id', cents: 'cents', practice: 'practice' }), rule: RULES.load, doc: 'A gift card that was paid for is handed out. payload {gift, last, load, by, check, line, cents, practice?}. gift: the sum of its number, never the number.' }, own),
    'gift.use': Object.assign({ validate: shape({ gift: 'gift', pay: 'id', by: 'id', check: 'id', cents: 'cents', tip: 'tip', practice: 'practice' }), rule: RULES.use, doc: 'So much of a card pays a check. payload {gift, pay, by, check, cents, tip, practice?}. The check.pay with the same number goes right after it.' }, own),
    'gift.back': Object.assign({ validate: shape({ pay: 'id', refund: 'id', check: 'id', cents: 'tip', tip: 'tip', had: 'had' }, function (p) { return p.cents + p.tip ? null : 'something goes back'; }), rule: RULES.back, doc: 'A payment goes back onto its card. payload {pay, refund, check, cents, tip, had}. The check.refund with the same number goes right after it.' }, boss('void')),
    'gift.off': Object.assign({ validate: shape({ line: 'id', load: 'id', why: 'why' }), rule: RULES.off, doc: 'The sale of a card is undone. payload {line, load, why}.' }, boss('void')),
    'gift.add': Object.assign({ validate: shape({ gift: 'gift', last: 'last', add: 'id', cents: 'more', why: 'why' }), rule: RULES.add, doc: 'A manager puts something on a card, or takes it off. payload {gift, last, add, cents, why}. cents: less than nothing takes it off.' }, boss('adjust')),
    'gift.move': Object.assign({ validate: shape({ gift: 'gift', to: 'gift', last: 'last', why: 'why' }, function (p) { return p.gift === p.to ? 'the new number is another one' : null; }), rule: RULES.move, doc: 'All that is on a card goes to a new number. payload {gift, to, last, why}.' }, boss('adjust')),
    'gift.bring': Object.assign({ validate: vBring, rule: RULES.bring, doc: 'The cards of the system there was before. payload {bring, cards: [{gift, last, cents}]}.' }, boss('settings'))
  }
});
module.exports = { GIFTS: GIFTS, AGG: AGG, INC: INC, fold: fold, MOST: MOST, LEAST: LEAST, MANY: MANY, LONG: LONG, left: left, toy: toy, unpaid: unpaid, checkOf: checkOf, payNo: payNo, backNo: backNo, handed: handed, clean: clean, bank: bank, make: make, shown: shown, idOf: idOf, idNow: idNow, readList: readList };

});
def("modules/lots.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
/* @facts @module @auction — THE AUCTION LOTS MODULE: the lot list that every workstation shares, as facts. This repo's own file,
   and the first NEW facts module (docs/WHAT-TO-BUILD.md §3). It replaces the catalog's old sync (whole records through /api/db, newest
   wins), under which two clerks editing one lot lost an edit without a word, and a withdrawn lot lingered on the other computers.

   SHAPE — it follows the shop's own v2 staff module (facts/aggregates/staff.js employee.set): one fact changes the fields it names,
   latest wins PER FIELD, and nothing is ever deleted.
     lot.set        a lot added or changed, FIELD BY FIELD. Two clerks who set different fields of one lot BOTH keep their edit.
     lot.withdraw   a lot taken out of the sale. Kept in history, hidden from the active catalog.
     lot.restore    a lot withdrawn by mistake put back. (The two decide `withdrawn` between them, latest wins; a lot.set NEVER changes
                    `withdrawn`, so a late edit can never bring a lot back by accident — only an explicit restore can.)

   IDENTITY IS A MINTED ID, NOT THE LOT NUMBER (the shop's side, docs/WHAT-TO-BUILD.md §6, having run this on the pushed module). Keying
   by lotNo repeated §5's bug: one clerk's lot 101 (an oak dresser) and another's lot 101 (a pedal tractor) would fold into one wrong
   lot with nobody told — a lotNo is how you find a lot, not which lot it is. So each lot has its own `lotId`, made when it is added, and
   `lotNo` is a FIELD. Two active lots that carry the same number are BOTH kept, and the fold flags the clash for a person (view().notes).

   Add and change are one field-level fact (lot.set), not two (lot.added + lot.changed): across stations two clerks may each believe they
   are ADDING the same lot, so the two types would fold identically (the shop's side agreed, §6). MONEY IS WHOLE CENTS in every field
   (the §1 rule); the catalog UI uses dollars and converts at the edge. Authority is 'any' enrolled device: cataloging is not a money or a
   staff act, and the module stays runnable with no staff module (a gate can be added later as requires:['staff'] + authority 'needs:…'). */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');

const AGG = 'lots';
/* the fields a lot carries — the HiBid/Auction Flex lot (packs/auction/hibid.js), lotNo among them (identity is lotId), money as whole cents, plus photos */
const FIELDS = ['lotNo', 'title', 'description', 'category', 'qty', 'startBidCents', 'estLowCents', 'estHighCents', 'reserveCents', 'consignor', 'photos', 'sale', 'seller', 'goods'];   /* the last three: which sale it is in, who sells it and what kind of goods it is for the tax (facts/modules/sale.js) */
const CENTS = ['startBidCents', 'estLowCents', 'estHighCents', 'reserveCents'];

/* @facts @auction — a lot field's text: non-empty allowed only where said, never longer than max */
function isStr(v, max, mayBeEmpty) { return typeof v === 'string' && (mayBeEmpty || v.length > 0) && v.length <= max; }
/* @facts @auction — whole cents, zero or more, never a dollar decimal (the §1 rule: a price that is not an integer of cents is refused at the door) */
function isCents(v) { return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 1e11; }

/* @facts @auction — a lot.set's shape, judged on every such fact ever written (law 1): a lotId, and a set naming only known fields, each well-formed */
function vSet(p) {
  if (!isStr(p.lotId, 64) || p.lotId === '__proto__') return 'lotId names the lot (its own id, not its number)';
  if (p.src != null && !isStr(p.src, 120)) return 'src is a short note';
  const s = p.set;
  if (!s || typeof s !== 'object' || Array.isArray(s)) return 'set lists what changed';
  const ks = Object.keys(s);
  if (!ks.length) return 'set lists what changed';
  for (let i = 0; i < ks.length; i++) if (FIELDS.indexOf(ks[i]) < 0) return 'set: "' + ks[i] + '" is not a lot field';
  if (s.lotNo != null && !isStr(s.lotNo, 64, true)) return 'lotNo is up to 64 characters';
  if (s.title != null && !isStr(String(s.title).trim() ? s.title : '', 200)) return 'title is 1..200 characters';
  if (s.description != null && !isStr(s.description, 5000, true)) return 'description is up to 5000 characters';
  if (s.category != null && !isStr(s.category, 80, true)) return 'category is a short name';
  if (s.qty != null && !(Number.isInteger(s.qty) && s.qty >= 1 && s.qty <= 100000)) return 'qty is a whole count from 1';
  for (let i = 0; i < CENTS.length; i++) if (s[CENTS[i]] != null && !isCents(s[CENTS[i]])) return CENTS[i] + ' is whole cents (an integer, never a dollar decimal)';
  if (s.consignor != null && !isStr(s.consignor, 120, true)) return 'consignor is a short name';
  if (s.sale != null && s.sale !== '' && !/^[\w-]{1,64}$/.test(s.sale)) return 'sale names a sale'; if (s.seller != null && s.seller !== '' && !/^[\w-]{1,64}$/.test(s.seller)) return 'seller names a person'; if (s.goods != null && ['', 'general', 'farm', 'titled', 'other'].indexOf(s.goods) < 0) return 'goods is general, farm, titled or other';
  if (s.photos != null && !(Array.isArray(s.photos) && s.photos.length <= 40 && s.photos.every(function (u) { return isStr(u, 500); }))) return 'photos is up to 40 links';
  return null;
}
/* @facts @auction — a lot.withdraw's shape: the lot, an optional reason, and nothing else */
function vWithdraw(p) {
  if (!isStr(p.lotId, 64) || p.lotId === '__proto__') return 'lotId names the lot';
  if (p.reason != null && !isStr(p.reason, 200, true)) return 'reason is a short note';
  const extra = Object.keys(p).filter(function (k) { return k !== 'lotId' && k !== 'reason' && k !== 'src'; });
  if (extra.length) return 'a withdrawal carries only the lot and a reason';
  if (p.src != null && !isStr(p.src, 120)) return 'src is a short note';
  return null;
}
/* @facts @auction — a lot.restore's shape: just the lot */
function vRestore(p) {
  if (!isStr(p.lotId, 64) || p.lotId === '__proto__') return 'lotId names the lot';
  const extra = Object.keys(p).filter(function (k) { return k !== 'lotId' && k !== 'src'; });
  if (extra.length) return 'a restore carries only the lot';
  if (p.src != null && !isStr(p.src, 120)) return 'src is a short note';
  return null;
}

/* @facts @auction — a fresh value copied in, so a step never keeps a reference into a payload the caller may reuse */
function clone(v) { return v == null ? v : JSON.parse(JSON.stringify(v)); }
/* @facts @auction @fold — one lot's starting shape (no number yet, money zero cents, not withdrawn), before any field is set */
function blank(lotId, at) { return { lotId: lotId, lotNo: '', title: '', description: '', category: '', qty: 1, startBidCents: 0, estLowCents: 0, estHighCents: 0, reserveCents: 0, consignor: '', photos: [], sale: '', seller: '', goods: '', withdrawn: false, withdrawnReason: null, since: at, changedAt: at }; }

/* @facts @auction @fold — the catalog from the facts: lots by their own id (a Map, never prototype-poisonable), in the order first seen.
   The engine feeds the facts in their one order (the hybrid clock), so for each field the latest fact wins; `withdrawn` is decided only by
   lot.withdraw / lot.restore (latest of the two wins), never by a lot.set, so a late edit cannot bring a lot back by accident. */
const INC = {
  init: function () { return { byId: new Map(), order: [] }; },
  /* @fact @fold @auction — one fact onto the lots: set field by field, withdraw, restore; nothing is ever removed */
  step: function (s, e) {
    const p = e.payload || {};
    let x = s.byId.get(p.lotId);
    if (!x) { x = blank(p.lotId, e.at); s.byId.set(p.lotId, x); s.order.push(x); }
    if (e.type === 'lot.set') {
      const set = p.set || {};
      FIELDS.forEach(function (k) { if (k in set && set[k] != null) x[k] = clone(set[k]); });
    } else if (e.type === 'lot.withdraw') {
      x.withdrawn = true; x.withdrawnReason = p.reason != null ? String(p.reason) : null;
    } else if (e.type === 'lot.restore') {
      x.withdrawn = false; x.withdrawnReason = null;
    }
    x.changedAt = e.at;
  },
  /* @facts @auction @fold — byId (every lot, withdrawn ones kept), lots (all), active (in the sale now), notes (two active lots sharing a
     number — both kept, a person shown the clash; nobody is ever silently merged) */
  view: function (s) {
    const lots = s.order.slice(), active = lots.filter(function (x) { return !x.withdrawn; });
    const byNo = new Map();
    active.forEach(function (x) { if (x.lotNo) { const k = x.sale + '\n' + x.lotNo, g = byNo.get(k) || []; g.push(x.lotId); byNo.set(k, g); } });   /* each sale counts its lots from one */
    const notes = [];
    byNo.forEach(function (ids, k) { const no = k.slice(k.indexOf('\n') + 1); if (ids.length > 1) notes.push({ kind: 'dup-lotNo', lotNo: no, ids: ids, why: 'two active lots share number ' + no + ' — give one a different number' }); });
    return { byId: s.byId, lots: lots, active: active, notes: notes };
  }
};
/* @facts @auction @fold — the catalog over a set of facts (the full fold IS init + every step + view; one code path with the incremental one) */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

const LOTS = defineModule({
  name: 'lots', version: 1, layer: 'operations',
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'auction lots by their own id; field by field, latest wins per field; lotNo is a field (a clash is shown, never merged); a withdrawn lot is kept, and can be restored' },
  facts: {
    'lot.set': { authority: 'any', validate: vSet, doc: 'A lot added or changed, field by field. payload {lotId, set: {lotNo?, title?, description?, category?, qty?, startBidCents?, estLowCents?, estHighCents?, reserveCents?, consignor?, photos?, sale?, seller?, goods?}, src?}. Identity is lotId; money is whole cents.' },
    'lot.withdraw': { authority: 'any', validate: vWithdraw, doc: 'A lot taken out of the sale (kept in history, hidden from the active catalog). payload {lotId, reason?, src?}.' },
    'lot.restore': { authority: 'any', validate: vRestore, doc: 'A lot withdrawn by mistake put back in the sale. payload {lotId, src?}.' }
  },
  views: { lots: function (facts) { return fold(facts); } }
});

module.exports = { LOTS: LOTS, fold: fold, FIELDS: FIELDS, CENTS: CENTS, AGG: AGG };

});
def("modules/menu.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js","./asks":"modules/asks.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
/* @facts @module @catalog — THE RESTAURANT'S MENU, AND A STORE'S GOODS: what is sold, for how much, with which choices, and which kitchen station makes it, as facts every register and
   kitchen screen reads. This repo's own file.

     menu.set   an item added or changed, FIELD BY FIELD, latest wins per field. Taken off the menu is `gone: true`, kept in history. It needs the "prices" right and a
                PIN the hub checked: one tablet must not be able to change what every customer pays.
     menu.out   sold out, or so many left (`left`: 0 is sold out, a number counts down as they are ordered, null is plenty again). Anybody working may say it:
                the cook knows first.
     menu.add   more of it came in, or some broke or was brought back (`n`, less than nothing takes away). It counts on from what menu.out said; where nobody counts it changes nothing.
                Two people who add at once both count, which two who each say how many there are would not.

     menu.list  answers many dishes ask for, kept once: the dressings, the sides. A dish asks for one by its id, and an answer may ask for another (facts/modules/asks.js).
     menu.time  hours something is served, like a baked potato from 5: for a dish or for one answer. Guests cannot order it outside of them; somebody working is asked.
     menu.tax   a tax of its own beside the sales tax, like one on mixed drinks: its rate and the parts of the menu it is on. It needs the "settings" right. A line takes it along as it was when it was rung.
     menu.short an answer that ran out, by its name, wherever it is asked. Anybody working may say it.

     menu.deal  a price for certain hours: so much off some parts of the menu, on these days, from and until. It needs the "prices" right too.

   Money is whole cents. An item's price is copied onto each order when it is rung (facts/modules/checks.js), so a new price never changes an old check. */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');

const A = require('./asks'), text = A.text, isId = A.isId, isCents = A.isCents, only = A.only, clockOf = A.clockOf, isOn = A.isOn;

const AGG = 'menu';
/* each part of an item and what it may be: null when it is fine, or what is wrong with it. This may only widen after a release (a fact is kept for good) */
const FIELDS = {
  name: function (v) { return text(v, 80) ? null : 'the name is 1 to 80 characters'; },
  cents: function (v) { return isCents(v) ? null : 'the price is whole cents'; },
  category: function (v) { return text(v, 40, true) ? null : 'the category is a short name'; },
  station: function (v) { return text(v, 40, true) ? null : 'the station is a short name (empty: handed over at the counter)'; },
  choices: A.choices,
  on: function (v) { return Array.isArray(v) && v.length <= 24 && v.every(function (x, i) { return text(x, 40) && v.indexOf(x) === i; }) ? null : 'what is on it is up to 24 short names'; },
  age: function (v) { return Number.isInteger(v) && v >= 0 && v <= 99 ? null : 'age is how old a guest must be, 0 for anybody'; },
  time: function (v) { return v === '' || isId(v) ? null : 'time names the hours it is served'; },
  taxed: function (v) { return typeof v === 'boolean' ? null : 'taxed is yes or no'; },
  sort: function (v) { return Number.isInteger(v) && Math.abs(v) <= 100000 ? null : 'sort is a whole number'; },
  about: function (v) { return text(v, 200, true) ? null : 'what it is, in up to 200 characters'; },
  online: function (v) { return typeof v === 'boolean' ? null : 'online is yes or no: whether guests may order it from their own phone'; },
  /* what a store says of its goods besides: pictures (one the hub keeps, by its own content, or a link), the barcode, the long words, when it is low. A thing in several sizes or colors is an item for each: of names the
     first of them, title what they are together, kind which one this is; name says both, for a check and a report */
  photos: function (v) { return Array.isArray(v) && v.length <= 8 && v.every(isPhoto) ? null : 'photos are up to 8 pictures: kept by the hub, or links that begin with https'; },
  code: function (v) { return text(v, 40, true) ? null : 'the code is up to 40 characters'; }, long: function (v) { return text(v, 4000, true) ? null : 'the long words are up to 4000 characters'; }, low: function (v) { return Number.isInteger(v) && v >= 0 && v <= 100000 ? null : 'low is a whole number'; },
  of: function (v) { return v === '' || isId(v) ? null : 'of names the first of its sizes'; }, title: function (v) { return text(v, 80, true) ? null : 'the title is up to 80 characters'; }, kind: function (v) { return text(v, 40, true) ? null : 'the size or color is up to 40 characters'; },
  send: function (v) { return typeof v === 'boolean' ? null : 'send is yes or no: whether it can go by mail'; }, sendCents: function (v) { return isCents(v) ? null : 'what one of it costs more to send is whole cents'; },
  gone: function (v) { return typeof v === 'boolean' ? null : 'gone is yes or no'; }
};
/* @facts @validate @media — a picture: a file the hub keeps, named by its own content, or a link with a lock and nothing in it that could end the attribute it is written into */
function isPhoto(v) { return typeof v === 'string' && (/^[0-9a-f]{64}\.(jpg|png|webp)$/.test(v) || (v.length <= 500 && /^https:\/\/[^\s"'<>\\`]+$/.test(v))); }
/* @facts @validate @catalog — a menu.set's shape: the item, and known parts only, each well formed */
function vSet(p) {
  if (!isId(p.item)) return 'item names the item'; const s = p.set;
  if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed';
  for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is not part of a menu item'; const why = FIELDS[k](s[k]); if (why) return why; }
  return only(p, ['item', 'set']);
}
/* each part of a price for certain hours. from and until are minutes after midnight where the restaurant is (tz), whatever a screen is set to; until before from: it goes on past midnight */
const DEAL = {
  name: function (v) { return text(v, 60) ? null : 'the name is up to 60 characters'; }, ppm: function (v) { return Number.isInteger(v) && v >= 0 && v <= 1000000 ? null : 'the part off is in millionths'; }, cents: function (v) { return isCents(v) ? null : 'so much off is whole cents'; },
  categories: function (v) { return Array.isArray(v) && v.length <= 60 && v.every(function (x) { return text(x, 40, true); }) ? null : 'the parts of the menu are a list of names'; }, days: function (v) { return A.days(v) ? null : 'days are 0 (Sunday) to 6'; },
  from: function (v) { return A.minute(v) ? null : 'from is a minute of the day'; }, until: function (v) { return A.minute(v) ? null : 'until is a minute of the day'; }, tz: function (v) { return A.zone(v) ? null : 'the time zone is one like America/Chicago'; }, gone: function (v) { return typeof v === 'boolean' ? null : 'gone is yes or no'; }
};
/* @facts @validate @catalog — the shape of a fact that changes a thing of the menu part by part: key names it, and set has known parts only, each well formed */
function parts(key, known, what) { return function (p) { if (!isId(p[key])) return key + ' names it'; const s = p.set; if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed'; for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(known, k)) return '"' + k + '" is not part of ' + what; const why = known[k](s[k]); if (why) return why; } return only(p, [key, 'set']); }; }
const vDeal = parts('deal', DEAL, 'a price for certain hours');
/* each part of a shared list of answers, and of the hours something is served */
const LIST = { name: function (v) { return text(v, 60) ? null : 'the name is up to 60 characters'; }, min: function (v) { return Number.isInteger(v) && v >= 0 && v <= 60 ? null : 'min says how many must be picked'; }, max: function (v) { return Number.isInteger(v) && v >= 1 && v <= 60 ? null : 'max says how many may be picked'; }, options: A.options, gone: DEAL.gone };
const TIME = { name: LIST.name, days: DEAL.days, spans: function (v) { return Array.isArray(v) && v.length <= 6 && v.every(function (x) { return x && typeof x === 'object' && A.minute(x.from) && A.minute(x.until) && x.from !== x.until && !only(x, ['from', 'until']); }) ? null : 'the hours are from and until, in minutes of the day'; }, tz: DEAL.tz, gone: DEAL.gone };
/* @facts @validate @catalog — see parts; a list says how many may be picked and of what together, so that no fact leaves it half */
function vList(p) { const why = parts('list', LIST, 'a shared list')(p); if (why) return why; const s = p.set, n = ['min', 'max', 'options'].filter(function (k) { return s[k] !== undefined; }).length; return n && n < 3 ? 'min, max and options go together' : n ? A.many(s) : null; }
/* each part of a tax of its own: its name, its rate in millionths, and the parts of the menu it is on */
const TAX = { name: function (v) { return text(v, 40) ? null : 'the name is up to 40 characters'; }, ppm: function (v) { return A.isPpm(v) ? null : 'ppm is the rate in millionths'; }, categories: DEAL.categories, gone: DEAL.gone }, vTax = parts('tax', TAX, 'a tax of its own');
const vTime = parts('time', TIME, 'the hours something is served');
/* @facts @validate @inventory — a menu.short's shape: the answer that ran out everywhere, by its name, and who says so; off: it is back */
function vShort(p) { return !text(p.name, 60) ? 'name is the answer that ran out' : !isId(p.by) ? 'by names who says so' : p.off !== undefined && p.off !== true ? 'off is yes, or not there' : only(p, ['name', 'by', 'off']); }
/* @facts @validate @inventory — a menu.out's shape: the item, how many are left, and who says so */
function vOut(p) {
  if (!isId(p.item)) return 'item names the item'; if (!isId(p.by)) return 'by names who says so';
  return p.left === null || (Number.isInteger(p.left) && p.left >= 0 && p.left <= 100000) ? only(p, ['item', 'left', 'by']) : 'left is how many there are, or null for plenty';
}
/* @facts @validate @inventory — a menu.add's shape: the item, how many more or less, who says so, and why */
function vAdd(p) { return !isId(p.item) ? 'item names the item' : !isId(p.by) ? 'by names who says so' : !Number.isInteger(p.n) || !p.n || Math.abs(p.n) > 100000 ? 'n is how many more or less' : p.why !== undefined && !text(p.why, 80, true) ? 'why is up to 80 characters' : only(p, ['item', 'n', 'by', 'why']); }

const INC = {
  init: function () { return { items: new Map(), deals: new Map(), lists: new Map(), times: new Map(), short: new Map(), taxes: new Map() }; },
  /* @fact @fold @catalog — one fact onto the menu */
  step: function (s, e) {
    const p = e.payload, take = function (m, id, blank) { m.set(id, Object.assign(blank, m.get(id), JSON.parse(JSON.stringify(p.set)))); };
    if (e.type === 'menu.list') { take(s.lists, p.list, { list: p.list, name: '', min: 0, max: 1, options: [], gone: false }); return; } if (e.type === 'menu.time') { take(s.times, p.time, { time: p.time, name: '', days: [0, 1, 2, 3, 4, 5, 6], spans: [], tz: '', gone: false }); return; }
    if (e.type === 'menu.tax') { take(s.taxes, p.tax, { tax: p.tax, name: '', ppm: 0, categories: [], gone: false }); return; } if (e.type === 'menu.short') { if (p.off) s.short.delete(A.same(p.name)); else s.short.set(A.same(p.name), { name: p.name.trim(), by: p.by, at: e.at }); return; }
    if (e.type === 'menu.deal') { s.deals.set(p.deal, Object.assign({ deal: p.deal, name: '', ppm: 0, cents: 0, categories: [], days: [], from: 0, until: 0, tz: '', gone: false }, s.deals.get(p.deal), JSON.parse(JSON.stringify(p.set)))); return; } let x = s.items.get(p.item);
    if (!x) s.items.set(p.item, x = { item: p.item, name: '', cents: 0, category: '', station: '', choices: [], on: [], time: '', age: 0, taxed: true, sort: 0, about: '', online: true, gone: false, left: null, leftAt: 0, got: 0, photos: [], code: '', long: '', low: 0, of: '', title: '', kind: '', send: true, sendCents: 0 });   /* got: how many came in since somebody said how many there are; they are in left already */
    if (e.type === 'menu.set') Object.keys(FIELDS).forEach(function (k) { if (p.set[k] !== undefined) x[k] = JSON.parse(JSON.stringify(p.set[k])); });
    else if (e.type === 'menu.out') { x.left = p.left; x.leftAt = e.at; x.got = 0; }
    else if (e.type === 'menu.add' && x.left !== null) { x.left += p.n; x.got += p.n; }
  },
  /* @facts @fold @catalog — byId (every item ever), items (on the menu now, in the order they are shown) and categories; lists, times and short: the shared lists, the hours things are served, and the answers that
     ran out. An item's choices are all of its questions in one plain list (asks.js); raw is how they were written, and served its hours */
  view: function (s) {
    const deep = function (x) { return s.short.size ? x.choices.length : x.choices.some(function (g) { return g.list || g.options.some(function (o) { return o.ask || o.time; }); }); }; let byId = null;
    s.items.forEach(function (x, id) { const t = x.time && s.times.get(x.time), d = deep(x); if (!(t && !t.gone) && !d) return; if (!byId) byId = new Map(s.items); const y = Object.assign({}, x); if (d) { y.raw = x.choices; y.choices = A.flat(x.choices, s); } if (t && !t.gone) y.served = t; byId.set(id, y); }); if (!byId) byId = s.items;
    const items = Array.from(byId.values()).filter(function (x) { return !x.gone && x.name; }).sort(function (a, b) { return a.sort - b.sort || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0); }), cats = [];
    items.forEach(function (x) { if (cats.indexOf(x.category) < 0) cats.push(x.category); });
    const live = function (m) { return Array.from(m.values()).filter(function (x) { return !x.gone && x.name; }).sort(function (a, b) { return a.name < b.name ? -1 : a.name > b.name ? 1 : 0; }); };
    return { byId: byId, items: items, categories: cats, lists: live(s.lists), times: live(s.times), taxes: live(s.taxes).filter(function (t) { return t.ppm; }), short: Array.from(s.short.values()), deals: Array.from(s.deals.values()).filter(function (d) { return !d.gone && d.name; }).sort(function (a, b) { return a.from - b.from || (a.name < b.name ? -1 : 1); }) };
  }
};
/* @money @tax @catalog — the taxes of their own on an item, as a line of a check takes them along: [{name, ppm}] */
function levies(view, item) { const l = []; view.taxes.forEach(function (t) { if (t.categories.indexOf(item.category) >= 0 && l.length < 6 && !l.some(function (x) { return x.name === t.name; })) l.push({ name: t.name, ppm: t.ppm }); }); return l; }
/* @money @catalog — what an item costs at a moment: {cents, deal}. The best price for the guest counts, one at a time, never below nothing */
function priceAt(view, item, at) { let best = { cents: item.cents, deal: null }; view.deals.forEach(function (d) { if (d.categories.indexOf(item.category) < 0 || !isOn(d, at)) return; const off = d.ppm ? Math.floor((item.cents * d.ppm + 500000) / 1000000) : d.cents, n = Math.max(0, item.cents - off); if (n < best.cents) best = { cents: n, deal: d }; }); return best; }
/* @facts @fold @catalog — the menu over a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

const MENU = defineModule({
  name: 'menu', version: 1, layer: 'operations', requires: ['staff'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'the menu, field by field, latest wins per field; sold out or how many are left' },
  facts: {
    'menu.set': { authority: 'needs:prices', pin: true, validate: vSet, doc: 'A menu item added or changed. payload {item, set: {name?, cents?, category?, station?, choices?, on?, time?, age?, taxed?, sort?, about?, online?, photos?, code?, long?, low?, of?, title?, kind?, send?, sendCents?, gone?}}.' },
    'menu.deal': { authority: 'needs:prices', pin: true, validate: vDeal, doc: 'A price for certain hours. payload {deal, set: {name?, ppm?, cents?, categories?, days?, from?, until?, tz?, gone?}}.' },
    'menu.list': { authority: 'needs:prices', pin: true, validate: vList, doc: 'A list of answers many dishes ask for. payload {list, set: {name?, min?, max?, options?, gone?}}; an option is {name, cents, ask?, time?}.' },
    'menu.time': { authority: 'needs:prices', pin: true, validate: vTime, doc: 'Hours something is served. payload {time, set: {name?, days?, spans?: [{from, until}], tz?, gone?}}.' },
    'menu.tax': { authority: 'needs:settings', pin: true, validate: vTax, doc: 'A tax of its own on some parts of the menu, beside the sales tax. payload {tax, set: {name?, ppm?, categories?, gone?}}; ppm in millionths.' },
    'menu.short': { authority: 'self', self: 'by', validate: vShort, doc: 'An answer that ran out, for every dish that asks for it, by its name. payload {name, by, off?}.' },
    'menu.out': { authority: 'self', self: 'by', validate: vOut, doc: 'Sold out, or how many are left. payload {item, left, by}.' },
    'menu.add': { authority: 'self', self: 'by', validate: vAdd, doc: 'More of it came in, or less. payload {item, n, by, why?}.' }
  },
  views: { menu: fold }
});

module.exports = { MENU: MENU, fold: fold, AGG: AGG, INC: INC, clockOf: clockOf, isOn: isOn, priceAt: priceAt, levies: levies, FIELDS: Object.keys(FIELDS), isPhoto: isPhoto, text: text, isId: isId, isCents: isCents, only: only };

});
def("modules/online.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js","./menu":"modules/menu.js","./asks":"modules/asks.js","./ship":"modules/ship.js","./cards":"modules/cards.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @facts @module @order — ORDERS FROM A GUEST'S OWN PHONE: from home for pick-up, or at a table through its code (facts/modules/online.js). The guest has no key to the shop, so the hub checks and
   prices what they send and writes it down itself (facts/online.js). It goes on a check, and to the kitchen, only when somebody working says yes.

     web.set      when orders are taken: on or off, the hours, how long it takes, a few words for the guests. Needs the "settings" right and a PIN the hub checked
     web.pause    no more for now, until a time; anybody working may say it: the kitchen knows first
     web.order    one order, priced by the hub. Only the hub writes it
     web.paid     the card that came with an order is good for it. Until then nobody is asked about that order. Only the hub writes it
     web.answer   yes, with how many minutes and the check it goes on; or no, and why. The first answer stands
     web.out      it was handed over at the counter, once: a store's orders lie there for days
     web.sent     it was given to the mail: with whom, and the number to follow it by. Said again when that number was typed wrong. What sending costs and its tax is ship.js; on the order it is a line of its own (FEE) */
const { defineModule } = require('./define'), incfold = require('../core/incfold'), M = require('./menu'), A = require('./asks'), SHIP = require('./ship');
const AGG = 'online', FEE = 'ship-fee', text = M.text, only = M.only, DAY = 86400000;
/* @facts @validate — an id made of letters, digits and dashes only */
const isId = function (v) { return M.isId(v) && /^[\w-]+$/.test(v); }, minutes = function (v) { return Number.isInteger(v) && v >= 1 && v <= 600; }, minute = function (v) { return Number.isInteger(v) && v >= 0 && v < 1440; };
/* @facts @customer @validate — whether something is an e-mail address: plain letters, one @, and nothing that could mean more than one */
function isMail(v) { return typeof v === 'string' && v.length <= 200 && /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@([A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z][A-Za-z0-9-]{0,61}[A-Za-z0-9]$/.test(v) && v.indexOf('@') <= 64; }
/* @facts @settings @validate — whether customers get e-mails. to: the store's own address, where their answers go; each: it also gets a note about every new order */
function vMail(m) { return !m || typeof m !== 'object' || Array.isArray(m) ? 'mail says who gets e-mails' : typeof m.on !== 'boolean' || typeof m.each !== 'boolean' ? 'on and each are yes or no' : !(isMail(m.to) || (m.to === '' && !m.on && !m.each)) ? 'to is the store\'s own e-mail address' : only(m, ['on', 'to', 'each']); }
/* each part of when orders are taken. hours: Sunday to Saturday, each [from, until] in minutes after midnight where the restaurant is, or null for closed; the same minute twice is the whole day */
const FIELDS = {
  ship: SHIP.vShip, mail: vMail, on: function (v) { return typeof v === 'boolean' ? null : 'on is yes or no'; }, minutes: function (v) { return minutes(v) ? null : 'it takes 1 to 600 minutes'; }, words: function (v) { return text(v, 300, true) ? null : 'the words are up to 300 characters'; },
  pay: function (v) { return ['here', 'may', 'first'].indexOf(v) >= 0 ? null : 'they pay here, may pay online, or pay first'; },
  hours: function (v) { return Array.isArray(v) && v.length === 7 && v.every(function (h) { return h === null || (Array.isArray(h) && h.length === 2 && h.every(minute)); }) ? null : 'hours are seven days, each from and until, or closed'; }, tz: function (v) { return text(v, 60) && M.clockOf(v) ? null : 'the time zone is one like America/Chicago'; },
  days: function (v) { return Number.isInteger(v) && v >= 1 && v <= 7 ? null : 'an order waits for an answer 1 to 7 days'; }
};
/* @facts @validate — when orders are taken: known parts only */
function vSet(p) { const s = p.set; if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed'; for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is not a part of it'; const why = FIELDS[k](s[k]); if (why) return why; } return only(p, ['set']); }
/* @facts @validate — a pause */
function vPause(p) { return !isId(p.by) ? 'by names who says so' : p.until !== null && !(Number.isSafeInteger(p.until) && p.until > 0) ? 'until is a time, or null to go on' : only(p, ['by', 'until']); }
/* @facts @validate @order — an order as the hub wrote it */
function vOrder(p) {
  if (!isId(p.order)) return 'order names it'; if (!text(p.name, 60)) return 'a name is needed'; if (!text(p.phone, 30, true)) return 'the phone number is short'; if (!text(p.table, 20, true)) return 'the table is a short name'; if (!text(p.note, 200, true)) return 'the note is up to 200 characters';
  if (typeof p.allergy !== 'boolean') return 'allergy is yes or no'; if (typeof p.mark !== 'string' || !/^[0-9a-f]{16}$/.test(p.mark)) return 'mark tells two orders apart';
  if (!M.isCents(p.total)) return 'the total is whole cents'; if (p.check != null && !isId(p.check)) return 'check names where it goes'; if (p.taxPpm != null && !(Number.isSafeInteger(p.taxPpm) && p.taxPpm >= 0 && p.taxPpm <= 1000000)) return 'the tax is a rate in millionths'; if (p.tip != null && !(M.isCents(p.tip) && p.check != null)) return 'a tip is whole cents, and goes with a card'; if (!Array.isArray(p.lines) || !p.lines.length || p.lines.filter(function (x) { return !(x && x.item === FEE); }).length > 60 || p.lines.length > 61) return 'an order has 1 to 60 dishes';
  for (const x of p.lines) if (!x || typeof x !== 'object' || !isId(x.line) || !M.isId(x.item) || !text(x.name, 80) || !M.isCents(x.cents) || !Number.isInteger(x.qty) || x.qty < 1 || x.qty > 99 || !text(x.station, 40, true) || !text(x.note, 200, true) || typeof x.allergy !== 'boolean' || typeof x.taxed !== 'boolean' || !Array.isArray(x.mods) || x.mods.length > 60 || !x.mods.every(function (m) { return m && text(m.name, 60) && M.isCents(m.cents) && !only(m, ['name', 'cents']); }) || (x.levies !== undefined && A.levies(x.levies)) || only(x, ['line', 'item', 'name', 'cents', 'qty', 'station', 'note', 'allergy', 'taxed', 'levies', 'mods'])) return 'a dish is not right';
  if (p.text !== undefined && p.text !== true) return 'text says that they want to be texted'; if (p.mail !== undefined && !isMail(p.mail)) return 'mail is an e-mail address'; if (p.ship !== undefined) { const why = SHIP.vTo(p.ship); if (why) return why; } return only(p, ['mail', 'ship', 'order', 'name', 'phone', 'table', 'note', 'allergy', 'mark', 'total', 'lines', 'check', 'tip', 'taxPpm', 'text']);
}
/* @facts @validate @order — yes with minutes and a check, or no with a reason */
function vAnswer(p) { if (!isId(p.order)) return 'order names it'; if (!isId(p.by)) return 'by names who says so'; return p.ok === true ? (!minutes(p.minutes) ? 'say in how many minutes' : !isId(p.check) ? 'check names where it goes' : only(p, ['order', 'by', 'ok', 'minutes', 'check'])) : p.ok === false ? (text(p.why, 200) ? only(p, ['order', 'by', 'ok', 'why']) : 'say why not') : 'ok is yes or no'; }
const INC = {
  init: function () { return { set: { on: false, minutes: 20, words: '', hours: null, tz: '', pay: 'here', days: 1, ship: { on: false, cents: 0, free: null, within: 3, places: [] }, mail: { on: false, to: '', each: false } }, until: 0, orders: new Map(), n: 0 }; },
  /* @facts @fold @order — the latest settings and pause, each order once, and its first answer */
  step: function (s, e) {
    const p = e.payload; s.n++; if (e.type === 'web.set') s.set = Object.assign({}, s.set, JSON.parse(JSON.stringify(p.set))); else if (e.type === 'web.pause') s.until = p.until || 0; else if (e.type === 'web.order') { if (!s.orders.has(p.order)) s.orders.set(p.order, Object.assign({}, p, { at: e.at, answer: null, paid: false, out: null, sent: null })); } else if (e.type === 'web.paid') { const o = s.orders.get(p.order); if (o) o.paid = true; } else if (e.type === 'web.out') { const o = s.orders.get(p.order); if (o && !o.out) o.out = { by: p.by, at: e.at, hubAt: e.hubAt || 0 }; } else if (e.type === 'web.sent') { const o = s.orders.get(p.order); if (o && (o.sent || !o.out)) { o.out = o.out || { by: p.by, at: e.at, hubAt: e.hubAt || 0 }; o.sent = { by: o.out.by, at: o.out.at, said: e.at, how: p.how, track: p.track, nth: !o.sent ? 1 : (o.sent.nth || 1) + (o.sent.how !== p.how || o.sent.track !== p.track ? 1 : 0) }; } }
    else { const o = s.orders.get(p.order); if (o && !o.answer) o.answer = { ok: p.ok, by: p.by, at: e.at, id: e.id, minutes: p.minutes || 0, check: p.check || '', why: p.why || '' }; }
  },
  view: function (s) { const l = Array.from(s.orders.values()); return { set: s.set, until: s.until, byId: s.orders, orders: l, n: s.n }; }
};
/* @facts @fold @order — it all from the facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @facts @clock @order — whether orders are taken at a moment: null, or why not in words for a guest */
function shut(v, at) { const s = v.set; return !s.on ? 'Online orders are switched off.' : v.until > at ? 'The kitchen is very busy. Try again a little later.' : s.hours && !s.hours.some(function (h, d) { return h && M.isOn({ from: h[0], until: h[1], days: [d], tz: s.tz }, at); }) ? 'Orders are not taken at this hour.' : null; }
/* @facts @order — the orders that wait for an answer, the oldest first: those of the last day, or of as many days as the store says. One that is paid with a card waits for the card first */
function waiting(v, at) { return v.orders.filter(function (o) { return !o.answer && (!o.check || o.paid) && o.at > at - (v.set.days || 1) * DAY; }).sort(function (a, b) { return a.at - b.at; }); }
/* @facts @order — orders somebody said yes to whose dishes are not on the check: that screen was switched off between the two. checks: the checks view */
function stranded(v, checks, at) { return v.orders.filter(function (o) { if (!o.answer || !o.answer.ok || o.answer.at < at - DAY) return false; const c = checks.byId.get(o.answer.check); return !c || !o.lines.every(function (x) { return c.moved.has(x.line) || c.lines.some(function (y) { return y.line === x.line; }); }); }); }
/* @facts @order @inventory — what is kept for guests though it is on no check yet: orders that wait, and what a yes did not bring onto its check. [{at, order, lines}] */
function aside(v, checks, at) { return waiting(v, at).map(function (o) { return { at: o.at, order: o, lines: o.lines }; }).concat(stranded(v, checks, at).map(function (o) { const c = checks.byId.get(o.answer.check); return { at: o.at, order: o, lines: o.lines.filter(function (x) { return !c || !(c.moved.has(x.line) || c.lines.some(function (y) { return y.line === x.line; })); }) }; })); }
/* what somebody says yes to when they want a text about a store's order: the words stand on the public page, and go along with the text (texts/texts.js keeps them) */
const ASK = 'Text me when my order is ready. Message and data rates may apply. Reply STOP to stop.';
const seen = new WeakMap();
/* @facts @hub @order — the orders the hub knows, with this send's own facts on top. What was read once is not read again */
function known(held) { const ours = function (e) { return e.aggregate === AGG; }; let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, l: [] }); for (; b.n < held.master.length; b.n++) if (ours(held.master[b.n])) b.l.push(held.master[b.n]); return fold(b.l.concat(held.staged.filter(ours))); }
const ONLINE = defineModule({
  name: 'online', version: 1, layer: 'operations', requires: ['staff', 'menu', 'checks'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'orders from guests\' own phones, and when they are taken' },
  facts: {
    'web.set': { authority: 'needs:settings', pin: true, validate: vSet, doc: 'When online orders are taken. payload {set: {on?, minutes?, words?, hours?, tz?, pay?, days?, ship?, mail?}}. mail: whether customers get e-mails about their order, and the store\'s own address. ship: how orders are sent (ship.js). days: how long an order may wait for an answer. pay: here (at the restaurant), may (online if they like) or first (always online).' },
    'web.pause': { authority: 'self', self: 'by', validate: vPause, doc: 'No more online orders until a time, or null to go on. payload {by, until}.' },
    'web.order': { authority: 'hub-only', validate: vOrder, doc: 'An order a guest sent, priced by the hub. payload {order, name, phone, table, note, allergy, mark, total, lines, check?, tip?, text?, ship?, mail?}. mail: where news of it goes. ship: the address it is sent to. text: they want to be texted when it is ready. check: it is paid with a card, and goes on this check.' },
    'web.paid': { authority: 'hub-only', validate: function (p) { return !isId(p.order) ? 'order names it' : only(p, ['order']); }, doc: 'The card of an order is good for it. payload {order}.' },
    'web.answer': { authority: 'self', self: 'by', validate: vAnswer, rule: function (p, who, staff, e, held) { const o = known(held).byId.get(p.order); return !o ? 'there is no such order' : o.answer ? 'somebody answered that order already' : p.ok && o.check && !o.paid ? 'its card is not approved yet' : p.ok && o.check && p.check !== o.check ? 'that order is paid, so it goes on a check of its own' : null; }, doc: 'Yes or no to an order. payload {order, by, ok: true, minutes, check} or {order, by, ok: false, why}.' },
    'web.out': { authority: 'self', self: 'by', validate: function (p) { return !isId(p.order) ? 'order names it' : !isId(p.by) ? 'by names who says so' : only(p, ['order', 'by']); }, rule: function (p, who, staff, e, held) { const o = known(held).byId.get(p.order); return !o ? 'there is no such order' : !o.answer || !o.answer.ok ? 'nobody said yes to that order' : o.out ? 'that order was handed over already' : o.check && require('./cards').owing(held, o.order) ? 'its card was not charged' : null; }, doc: 'An order was handed over. payload {order, by}.' },
    'web.sent': { authority: 'self', self: 'by', validate: function (p) { return !isId(p.order) ? 'order names it' : !isId(p.by) ? 'by names who says so' : SHIP.vSent(p); }, rule: function (p, who, staff, e, held) { const o = known(held).byId.get(p.order); return !o ? 'there is no such order' : !o.ship ? 'that order has no address: it is picked up' : !o.answer || !o.answer.ok ? 'nobody said yes to that order' : o.out && !o.sent ? 'that order was handed over already' : o.sent && p.again !== true ? 'somebody said already that it is sent. Look at its number again' : !o.sent && o.check && require('./cards').owing(held, o.order) ? 'its card was not charged' : null; }, doc: 'An order is on its way. payload {order, by, how, track, again?}. again: true puts right what was said before.' }
  }
});
module.exports = { ONLINE: ONLINE, fold: fold, INC: INC, AGG: AGG, shut: shut, waiting: waiting, stranded: stranded, aside: aside, ASK: ASK, isMail: isMail, FEE: FEE, SHIP: SHIP };

});
def("modules/paper.js", {"./checks":"modules/checks.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @facts @print @receipt @station — WHAT STANDS ON PAPER (facts/modules/paper.js): the kitchen's tickets, the bill, the slip to sign, and which tickets are still to print. One place, so a slip out of
   the browser (packs/restaurant/paper.js) and one out of the print hub (facts/print/) say the same.

   A page is a list of rows, whatever prints it: ['h', words] · ['mid', words, bold?] · ['hr'] · ['r', left, right, big?] · ['dish', words] · ['in', words, bold?] · ['box', words] · ['p', words]
   x: what the page around it knows: {set, name(id), card(pay), hour(at), now} */
const C = require('./checks'), DAY = 86400000, COOKED = 45 * 60000;
const KIND = { counter: 'COUNTER', dinein: 'TABLE', togo: 'TO GO', drive: 'DRIVE-THRU', phone: 'PHONE', delivery: 'DELIVERY' }, WORD = { counter: 'Counter', dinein: 'Table', togo: 'To go', drive: 'Drive-thru', phone: 'Phone', delivery: 'Delivery' };
/* @facts @order @render — what people call a check, and how it stands on a ticket */
function title(c) { return c.kind === 'dinein' && c.table ? 'Table ' + c.table : c.name || WORD[c.kind] + ' ' + c.no; }
/* @render @order — a check's number with its name */
const label = function (c) { return '#' + c.no + ', ' + title(c); };
/* @facts @money @render — whole cents as people write them */
function money(n) { const a = Math.abs(n); return (n < 0 ? '-' : '') + '$' + String(Math.floor(a / 100)).replace(/\B(?=(\d{3})+$)/g, ',') + '.' + String(a % 100).padStart(2, '0'); }
/* @facts @money @render — a large party's gratuity in words, wherever it stands: Gratuity 20%, party of 8 */
function gratuity(c) { const n = C.partyOf(c); return 'Gratuity ' + c.sums.gratPpm / 10000 + '%' + (c.said || n < 2 ? '' : ', party of ' + n); }
/* @facts @clock @render — a time of day */
function hour(at) { const d = new Date(at), m = d.getMinutes(), h = d.getHours(); return (h % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? ' am' : ' pm'); }
/* @facts @print @order — one ticket: where it goes, what to make, and an allergy nobody can miss. word: STOP, or NOW and its new place. was: how the check stood on the ticket before */
function ticket(c, lines, at, x, word, was, first) {
  const late = Math.round((x.now - at) / 60000), stop = word === 'STOP', l = [['h', word || title(c)], ['mid', '#' + c.no + ' ' + KIND[c.kind] + (word ? ', ' + title(c) : '')]]; if (was && was !== label(c)) l.push(['mid', 'ON THE TICKET ' + was + (first ? ', SENT ' + x.hour(first) : ''), true]); l.push(['mid', x.hour(at) + ', ' + x.name(c.server)]); if (late > 5) l.push(['mid', 'SENT ' + late + ' MINUTES AGO', true]); l.push(['hr']);
  lines.forEach(function (y) { if (stop) l.push(['dish', 'DO NOT MAKE']); l.push(['dish', y.qty + ' ' + y.name]); y.mods.forEach(function (m) { l.push(['in', m.name]); }); if (y.allergy) l.push(['box', 'ALLERGY: ' + y.note]); else if (y.note) l.push(['in', y.note, true]); if (y.seat) l.push(['in', 'seat ' + y.seat]); }); return l;
}
/* @facts @print @station @order — what a printer has not printed yet, oldest first: a ticket for each time something was sent, a slip when the kitchen must stop, and one when a dish that is being made goes
   to another check: not when it was sent so long ago that it is eaten by now, because a kitchen with paper only marks nothing as made. It is remembered dish by dish, so one sent by two screens is on one
   ticket. done: dish → [when, the check in words] (and off: before it for a STOP); when 0: nobody is sure. o: {mine(station): whether it is this printer's, since(dish): whether it is recent enough}. Each: {at, keys, page: null when there is only something to remember} */
function due(checks, done, o, x) {
  const out = new Map(), more = [], went = new Map();
  checks.forEach(function (c) { let now = null; c.lines.forEach(function (y) {
    if (!y.sentAt || !y.station || !o.mine(y.station) || !o.since(y)) return; now = now || label(c); const was = done.get(y.line, y), stop = 'off:' + y.line;
    if (!was) { const k = y.sent + ' ' + c.id; if (!out.has(k)) out.set(k, { at: y.sentAt, c: c, keys: [], lines: [] }); const t = out.get(k); t.keys.push([y.line, now]); if (y.off) t.keys.push([stop, now]); else if (!y.madeAt) t.lines.push(y); }
    else if (y.off) { if (!done.has(stop, y)) more.push({ at: y.off.at, keys: (was[0] ? [] : [[y.line, now]]).concat([[stop, now]]), page: ticket(c, [y], y.off.at, x, 'STOP', was[1]) }); }
    else if (was[1] !== now && !y.madeAt && y.sentAt > x.now - COOKED) { const k = was[1] + ' ' + c.id; if (!went.has(k)) went.set(k, { c: c, was: was[1], keys: [], lines: [] }); const t = went.get(k); t.keys.push([y.line, now]); t.lines.push(y); } }); });
  went.forEach(function (t) { more.push({ at: x.now, keys: t.keys, page: ticket(t.c, t.lines, x.now, x, 'NOW ' + title(t.c), t.was, Math.min.apply(null, t.lines.map(function (y) { return y.sentAt; }))) }); });
  return Array.from(out.values()).map(function (t) { return { at: t.at, keys: t.keys, page: t.lines.length ? ticket(t.c, t.lines, t.at, x) : null }; }).concat(more).sort(function (a, b) { return a.at - b.at; });
}
/* @facts @print @receipt @card — a payment with a gift card in words, with what was left on the card when it was made: that stays true on a copy printed a year later */
function giftWords(v, pay) { const u = v.uses.get(pay), c = u && v.byId.get(u.gift), at = c ? c.log.findIndex(function (y) { return y.kind === 'use' && y.pay === pay; }) : -1; return at < 0 ? 'Gift card' : 'Gift card ' + c.last + ', ' + money(c.log.slice(0, at + 1).reduce(function (n, y) { return n + y.cents; }, 0)) + ' left'; }
/* @facts @print @receipt @money — a check on paper: the bill while something is due, with what a tip comes to, and the receipt afterwards */
function bill(c, x) {
  const s = c.sums, set = x.set, l = [['h', set.bizName || 'Receipt']], r = function (a, b, big) { l.push(['r', a, b, big]); }; if (set.receiptTop) set.receiptTop.split('\n').forEach(function (t) { l.push(['mid', t]); }); l.push(['mid', '#' + c.no + ', ' + title(c)], ['mid', new Date(c.openedAt).toLocaleDateString('en-US') + ' ' + x.hour(c.openedAt) + ', ' + x.name(c.server)], ['hr']);
  c.lines.filter(function (y) { return !y.off; }).forEach(function (y) { r(y.qty + ' ' + y.name, y.comp ? '0.00' : (C.lineCents(y) / 100).toFixed(2)); y.mods.forEach(function (m) { l.push(['in', m.name + (m.cents ? ' ' + money(m.cents) : '')]); }); }); l.push(['hr']);
  if (s.dealt) { r('Before the discount', money(s.goods + s.dealt)); r('Discount', money(-s.dealt)); } r('Subtotal', money(s.goods)); if (s.grat) r(gratuity(c), money(s.grat)); if (s.gifts) r('Gift card, no tax', money(s.gifts)); if (s.levies.length) { r('Sales tax', money(s.salesTax)); s.levies.forEach(function (v) { r(v.name + ', ' + +(v.ppm / 10000).toFixed(4) + '%', money(v.cents)); }); } else r('Tax', money(s.tax)); r('Total', money(s.total), true);
  s.returns.forEach(function (b) { b.lines.forEach(function (y) { const z = c.lines.find(function (w) { return w.line === y.line; }); r('Brought back: ' + y.n + ' ' + (z ? z.name : ''), ''); }); r('  less, with its tax', money(-b.goods - b.tax)); });
  c.pays.forEach(function (p) { r((p.how === 'cash' ? 'Cash' : p.how === 'reader' ? x.card(p.pay) : p.how === 'gift' ? x.gift(p.pay) : 'Card') + (p.practice ? ', NO REAL MONEY' : ''), money(p.cents)); if (p.tip) r('  and a tip', money(p.tip)); }); c.refunds.forEach(function (y) { r('Given back', money(-y.cents - y.tip)); }); if (s.over) r('Owed back to you', money(s.over), true); else if (s.paid || !s.due) r('Left to pay', money(s.due), true);
  if (s.due && s.grat) l.push(['hr'], ['mid', 'The gratuity is in the total.']); else if (C.tipOn(c, s.due) && (set.tipPresets || []).length) { l.push(['hr'], ['mid', 'If you want to leave a tip']); set.tipPresets.slice(0, 4).forEach(function (t) { r(t + '%', money(Math.round(C.tipOn(c, s.due) * t / 100))); }); } l.push(['mid', 'Thank you']); return l;
}
/* @facts @print @receipt @card — the slip to sign after a card was held: a line for the tip and one for the total. guest: the copy that goes with the guest */
function slip(c, p, guest, x) {
  const blank = '$ __________', l = [['h', x.set.bizName || 'Restaurant'], ['mid', label(c)], ['mid', new Date(p.at).toLocaleDateString('en-US') + ' ' + x.hour(p.at) + ', ' + x.name(p.by)], ['mid', x.card(p.pay)]]; if (p.practice) l.push(['mid', 'PRACTICE: NO REAL MONEY', true]); l.push(['hr'], ['r', 'Amount', money(p.cents), true], ['p', ''], ['r', c.sums.grat ? 'More tip' : 'Tip', blank, true], ['p', ''], ['r', 'Total', blank, true]);
  if (c.sums.grat) l.push(['p', ''], ['mid', 'A gratuity of ' + c.sums.gratPpm / 10000 + '% is in the amount.']); else if (C.tipOn(c, p.cents, p.seat)) (x.set.tipPresets || []).slice(0, 4).forEach(function (t, i) { if (!i) l.push(['p', '']); l.push(['mid', t + '% is ' + money(Math.round(C.tipOn(c, p.cents, p.seat) * t / 100))]); }); if (!guest) l.push(['p', ''], ['p', ''], ['p', 'X ____________________________']); l.push(['mid', guest ? 'Your copy. Thank you' : 'Sign this one and leave it here']); return l;
}
/* @facts @print @card — a gift card on paper, to hand out: its number in fours and as a square code, and what is on it */
function gift(number, cents, x) { return [['h', x.set.bizName || 'Gift card'], ['mid', 'GIFT CARD', true], ['p', ''], ['mid', money(cents), true], ['p', ''], ['mid', number], ['qr', number.replace(/ /g, '')], ['mid', 'Bring this with you. Whoever has the number can spend it, so keep it like cash.'], ['mid', 'It has no end date and no fees. ' + new Date(x.now).toLocaleDateString('en-US')]]; }
/* @facts @print — a page that only shows that a printer works */
function test(name, x) { return [['h', 'Test'], ['mid', x.set.bizName || ''], ['mid', name || ''], ['mid', x.hour(x.now)], ['r', 'Left', 'right'], ['dish', '1 Big'], ['mid', 'This printer works.']]; }
module.exports = { giftWords: giftWords, gratuity: gratuity, title: title, label: label, money: money, hour: hour, ticket: ticket, due: due, bill: bill, slip: slip, gift: gift, test: test, DAY: DAY };

});
def("modules/past.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @facts @module @order @money @station — OLD CHECKS (facts/modules/past.js). A restaurant has few checks open at once and thousands that ended long ago. The hub puts the ones that ended more than five
   weeks ago in a file of their own (facts/past.js), so that every screen starts and works as fast in its tenth year as in its first week. They are not gone: a report, a refund or a search brings them back.

     past.cut     the hub: everything that ended before `at` is put away. shelf: how much of each thing there should be in the kitchen at that moment, and what it cost, since the sales it is worked
                  out from are put away. left: how many of a counted dish were left then (less than nothing when more was sold than there were), and what had come in of it since it was counted (got) */
const { defineModule } = require('./define'), incfold = require('../core/incfold');
const AGG = 'past';
/* @facts @validate — an id, as free as the menu's and the kitchen's own; a whole number; a thing with only these fields */
const isId = function (v) { return typeof v === 'string' && v.length >= 1 && v.length <= 64; }, whole = function (v) { return Number.isSafeInteger(v); }, has = function (o, l) { return !!o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).every(function (k) { return l.indexOf(k) >= 0; }); };
/* @facts @validate — one cut */
function vCut(p) {
  if (!has(p, ['cut', 'at', 'shelf', 'left'])) return 'the payload is cut, at, shelf and left'; if (!whole(p.cut) || p.cut < 1) return 'cut is a number from 1 up'; if (!whole(p.at) || p.at <= 0) return 'at is a time';
  if (!Array.isArray(p.shelf) || p.shelf.length > 5000 || !p.shelf.every(function (x) { return has(x, ['thing', 'on', 'counted', 'cents', 'micro']) && isId(x.thing) && (x.on === null || whole(x.on)) && whole(x.counted) && (x.cents == null) === (x.micro == null) && (x.cents == null || (whole(x.cents) && whole(x.micro) && x.micro > 0)); })) return 'shelf says what there should be of each thing';
  return Array.isArray(p.left) && p.left.length <= 100000 && p.left.every(function (x) { return has(x, ['item', 'left', 'got']) && isId(x.item) && whole(x.left) && (x.got === undefined || whole(x.got)); }) ? null : 'left says how many of a dish there were';
}
const INC = {
  init: function () { return { cuts: new Map() }; },
  /* @facts @fold — the latest word on a cut stands: a hub that was put back from a copy counts on from there, and a screen may know a cut that was lost with it */
  step: function (s, e) { const p = e.payload, was = s.cuts.get(p.cut); if (!was || p.at > was.at) s.cuts.set(p.cut, { cut: p.cut, at: p.at, shelf: new Map(p.shelf.map(function (x) { return [x.thing, { on: x.on, counted: x.counted, cost: x.cents == null ? null : { cents: x.cents, micro: x.micro } }]; })), left: new Map(p.left.map(function (x) { return [x.item, x.left]; })), got: new Map(p.left.map(function (x) { return [x.item, x.got || 0]; })) }); },
  view: function (s) { const all = Array.from(s.cuts.values()), l = all.filter(function (x) { return !all.some(function (y) { return y.cut < x.cut && y.at > x.at; }); }).sort(function (a, b) { return a.cut - b.cut; }); return { cuts: l, last: l.length ? l[l.length - 1] : null }; }
};
/* @facts @fold — the cuts from their facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @facts @inventory @catalog — how many of a dish were left and when that was said: by a person, or at the last cut when what was sold since is partly put away. What came in after that cut is added */
function since(cut, item) { return cut && item.leftAt < cut.at && cut.left.has(item.item) ? { left: cut.left.get(item.item) + (item.got || 0) - ((cut.got && cut.got.get(item.item)) || 0), at: cut.at - 1 } : { left: item.left, at: item.leftAt }; }
/* @facts @station @storage — a screen's own record without what the hub has put away. rows: one thing each, {ev}, {ack}, {unack} or {adopt}; ids: a set of them. What was not sent yet is in none of them */
function idOf(row) { const x = row && (row.ev || row.ack || row.unack || row.adopt); return x ? x.id : null; }
const PAST = defineModule({
  name: 'past', version: 1, layer: 'operations', requires: ['staff', 'checks'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'when old checks were put away, and what the kitchen\'s stock was then' },
  facts: { 'past.cut': { authority: 'hub-only', validate: vCut, doc: 'Checks that ended before a time are put away. payload {cut, at, shelf: [{thing, on, counted, cents?, micro?}], left: [{item, left, got?}]}.' } }
});
module.exports = { PAST: PAST, AGG: AGG, INC: INC, fold: fold, since: since, idOf: idOf };

});
def("modules/print.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js","./paper":"modules/paper.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @facts @module @print @station — THE PRINTERS (facts/modules/print.js). All of them hang on one computer, the print hub (facts/print/): it takes in the shop's record like any screen, prints what is
   new, and says what it printed. No screen talks to a printer, so a phone in the dining room prints on the bar as well as the register beside it.

     printer.set   a printer: its name, where it is, and what comes out of it. set.gone takes it away
     print.ask     somebody wants a bill, a slip, a ticket again, a test, or the cash drawer open
     print.done    the print hub: what came out, or why nothing does
     print.seen    somebody went and looked whether a ticket nobody was sure of is there
     print.here    a print hub is there

   What was printed is here and not only on that computer: another one can take its place in the middle of a night and prints nothing twice. */
const { defineModule } = require('./define'), incfold = require('../core/incfold'), W = require('./paper');
const AGG = 'print', KEEP = 2 * 86400000, OLD = 2 * 3600000, WEEK = 7 * 86400000, ASKS = ['bill', 'slip', 'ticket', 'test', 'drawer'];
/* @facts @validate — the small checks every fact here needs */
const isId = function (v) { return typeof v === 'string' && /^[\w-]{1,64}$/.test(v) && !Object.prototype.hasOwnProperty.call(Object.prototype, v); }, text = function (v, max, empty) { return typeof v === 'string' && v.length <= max && (empty || v.trim().length > 0); }, plain = function (v) { return !!v && typeof v === 'object' && !Array.isArray(v); }, yes = function (v) { return typeof v === 'boolean' ? null : 'that is yes or no'; };
/* @facts @validate — a printer's own address in the restaurant's network, and nowhere else: the print hub sends whatever a printer is said to be at */
function inside(v) { const m = typeof v === 'string' && /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(v); if (!m || m.slice(1).some(function (n) { return +n > 255 || String(+n) !== n; })) return false; const a = +m[1], b = +m[2]; return a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254); }
const FIELDS = {
  name: function (v) { return text(v, 40) ? null : 'a printer has a name of up to 40 letters'; },
  hub: function (v) { return text(v, 80) ? null : 'hub is the print hub it hangs on'; },
  host: function (v) { return v === '' || inside(v) ? null : 'the address of a network printer is four numbers, like the ones in your own network'; },
  port: function (v) { return Number.isInteger(v) && v >= 9100 && v <= 9199 ? null : 'a network printer listens on 9100 to 9199'; },
  share: function (v) { return v === '' || (typeof v === 'string' && /^[A-Za-z0-9][\w.-]{0,59}$/.test(v)) ? null : 'the name of a printer on that computer has no spaces: letters, numbers, dots, dashes'; },
  wide: function (v) { return Number.isInteger(v) && v >= 24 && v <= 64 ? null : 'wide is how many letters fit on a line'; },
  tickets: function (v) { return v === null || (Array.isArray(v) && v.length <= 40 && v.every(function (s) { return text(s, 40); })) ? null : 'tickets is a list of kitchen stations, or nothing'; },
  bills: yes, drawer: yes, gone: yes
};
/* @facts @validate @print — a printer changed, field by field */
function vPrinter(p) { if (!plain(p) || !isId(p.id)) return 'id names the printer'; if (!plain(p.set) || !Object.keys(p.set).length) return 'set lists what changed'; if (Object.keys(p).length !== 2) return 'a change is id and set'; for (const k of Object.keys(p.set)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is nothing a printer has'; const why = FIELDS[k](p.set[k]); if (why) return why; } return null; }
/* @facts @validate @print — something asked for */
function vAsk(p) { if (!plain(p) || !isId(p.job)) return 'job names it'; if (!isId(p.printer)) return 'printer says where'; if (ASKS.indexOf(p.kind) < 0) return 'kind is one of ' + ASKS.join(', '); if (p.kind !== 'test' && !isId(p.check)) return 'check says which one'; if ((p.kind === 'slip' || p.kind === 'drawer') !== (p.pay != null) || (p.pay != null && !isId(p.pay))) return 'pay names the payment'; if ((p.kind === 'ticket') !== (p.lines != null) || (p.lines != null && !(Array.isArray(p.lines) && p.lines.length && p.lines.length <= 200 && p.lines.every(isId)))) return 'lines are the dishes'; if (p.again != null && (p.again !== true || p.kind !== 'ticket')) return 'again is true, for a ticket that may be there already'; return Object.keys(p).some(function (k) { return ['job', 'by', 'printer', 'kind', 'check', 'pay', 'lines', 'again'].indexOf(k) < 0; }) ? 'there is nothing more to say' : null; }
/* @facts @validate @print — the print hub's word */
function vDone(p) { if (!plain(p) || !isId(p.printer)) return 'printer says which one'; if (typeof p.ok !== 'boolean') return 'ok is yes or no'; if (p.job != null && !isId(p.job)) return 'job names what was asked'; if (p.why != null && !text(p.why, 200, true)) return 'why is short'; if (p.old != null && p.old !== true) return 'old is true, or left out'; if (p.keys != null && !(Array.isArray(p.keys) && p.keys.length <= 600 && p.keys.every(function (k) { return Array.isArray(k) && k.length === 2 && text(k[0], 80) && text(k[1], 200, true); }))) return 'keys are the dishes that came out'; return Object.keys(p).some(function (k) { return ['printer', 'ok', 'job', 'why', 'keys', 'old'].indexOf(k) < 0; }) ? 'there is nothing more to say' : null; }
/* @facts @print @station — a dish heard while some printer had its station, before a time when none had: it still waits */
function waited(v, y) { return [y.station, ''].some(function (st) { const c = v.covers.get(st); return c && [c.was, c.free !== null && [c.from, c.free]].some(function (r) { return r && y.heardAt >= r[0] && y.heardAt < r[1]; }); }); }
/* @facts @print @station — a dish the hub heard of before this printer had its station: another one may have printed it */
function earlier(p, y) { return !!p.from && y.heardAt < (p.from[y.station] != null ? p.from[y.station] : p.from['']); }
/* @facts @fold @print @station — which stations a printer has from now on, n, after it was o: since when, and from when tickets count */
function stations(s, o, n, t) {
  if (JSON.stringify([o.tickets, o.gone]) === JSON.stringify([n.tickets, n.gone])) return; const was = !o.gone && o.tickets, now = n.gone || !n.tickets ? [] : n.tickets.length ? n.tickets : [''], start = function (st) { const c = s.covers.get(st); return c && (c.free === null || t - c.free <= 1800000) ? c.from : Infinity; }, from = {}, first = {}, take = function (st) { const had = was ? (o.from[st] != null ? st : o.from[''] != null ? '' : null) : null; from[st] = had !== null ? o.from[had] : t; first[st] = had !== null ? o.first[had] : Math.min(t - 120000, start(st), start('')); };
  now.forEach(take); if (now[0] === '') { if (was) o.tickets.forEach(take); s.covers.forEach(function (c, st) { if (from[st] == null) { from[st] = from['']; first[st] = Math.min(first[''], start(st)); } }); } n.from = from; n.first = first;
  now.forEach(function (st) { const c = s.covers.get(st); if (start(st) === Infinity) s.covers.set(st, { from: first[st], free: null, was: c && [c.from, c.free] }); else c.free = null; }); s.covers.forEach(function (c, st) { if (c.free === null && now.indexOf(st) < 0 && !Array.from(s.printers.values()).some(function (p) { return p.id !== n.id && !p.gone && p.tickets && (st ? p.tickets.indexOf(st) >= 0 : !p.tickets.length); })) c.free = t; });
}
const INC = {
  init: function () { return { printers: new Map(), asks: new Map(), had: new Map(), trouble: new Map(), hubs: new Map(), covers: new Map(), lost: new Map(), n: 0 }; },
  /* @facts @fold @print — the printers as they stand, what was asked and what became of it, and what came out of each. from: since when a printer has each station; first: from
     when its tickets count, which is earlier when another printer had that station until half an hour ago (covers: station → {from, free: since when none has it}). All by the hub's clock. lost: tickets that may not be there, until somebody looked */
  step: function (s, e) {
    const p = e.payload; s.n++;
    if (e.type === 'print.here') s.hubs.set(e.station, e.at); else if (e.type === 'print.seen') s.lost.delete(p.seen);
    else if (e.type === 'printer.set') { const o = s.printers.get(p.id) || { id: p.id, name: '', hub: '', host: '', port: 9100, share: '', wide: 42, tickets: null, bills: false, drawer: false, gone: false, from: {}, first: {}, hubs: [] }, n = Object.assign({}, o, p.set), t = e.hubAt || e.at; if (n.hub && o.hubs.indexOf(n.hub) < 0) n.hubs = o.hubs.concat(n.hub); if (p.set.tickets !== undefined || p.set.gone) stations(s, o, n, t); s.printers.set(p.id, n); s.trouble.delete(p.id); }
    else if (e.type === 'print.ask') { if (!s.asks.has(p.job)) s.asks.set(p.job, Object.assign({ at: e.at, heard: e.hubAt || 0, from: e.station, state: 'asked', why: '' }, p)); if (s.asks.size > 400) s.asks.delete(s.asks.keys().next().value); }
    else if (e.type === 'print.done') {
      const a = p.job && s.asks.get(p.job); if (a && a.state === 'asked') { a.state = p.ok ? 'done' : 'no'; a.why = p.why || ''; } if (p.keys && p.ok) { let h = s.had.get(p.printer); if (!h) s.had.set(p.printer, h = new Map()); p.keys.forEach(function (k) { h.set(k[0], [e.at, k[1]]); }); if (h.size > 4000) h.forEach(function (v, k) { if (v[0] < e.at - KEEP) h.delete(k); }); }
      if (p.ok && p.keys && p.why && p.keys.length) { s.lost.set(e.id, { id: e.id, printer: p.printer, lines: p.keys.map(function (k) { return k[0].replace(/^off:/, ''); }).filter(function (k, i, l) { return l.indexOf(k) === i; }), words: Array.from(new Set(p.keys.map(function (k) { return k[1]; }))), stop: p.keys.some(function (k) { return /^off:/.test(k[0]); }), old: !!p.old, why: p.why, at: e.at }); if (s.lost.size > 200) s.lost.delete(s.lost.keys().next().value); }
      if (p.ok) s.trouble.delete(p.printer); else if (!p.job) s.trouble.set(p.printer, { why: p.why || '', at: e.at });
    }
  },
  view: function (s) { const l = Array.from(s.printers.values()).filter(function (p) { return !p.gone; }); return { printers: l, byId: s.printers, asks: s.asks, had: s.had, trouble: s.trouble, hubs: s.hubs, covers: s.covers, lost: Array.from(s.lost.values()), n: s.n }; }
};
/* @facts @fold @print — the same from a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @facts @print @station @order — what one printer still has to print, oldest first (facts/modules/paper.js), each with old: too long ago to be cooked. What was sent before a printer had that station counts
   too when no other printer printed it. maybe: dishes that may have come out (the print hub's own memory): one of those that is taken off gets a STOP.
   A dish sent more than a week ago is none, whenever the hub heard of it: an old check that is brought back (facts/past.js) is not cooked again */
function waits(v, p, checks, x, maybe) {
  if (!p.tickets) return []; const own = v.had.get(p.id) || new Map(), all = Array.from(v.had.values()), at = function (m, y) { return m[y.station] != null ? m[y.station] : m['']; }, before = function (y) { return earlier(p, y); }, any = function (k) { const h = all.find(function (m) { return m.has(k); }); return h && h.get(k); };
  const done = { get: function (k, y) { return own.get(k) || (before(y) && any(k)) || (y.off && maybe && maybe.get(k)) || undefined; }, has: function (k, y) { return own.has(k) || !!(before(y) && any(k)); } };
  return W.due(checks, done, { since: function (y) { return y.heardAt >= x.now - KEEP / 2 && y.sentAt >= x.now - WEEK && (y.heardAt >= at(p.first, y) || waited(v, y)); }, mine: function (s) { return !p.tickets.length || p.tickets.indexOf(s) >= 0; } }, x).map(function (t) { return Object.assign(t, { old: !!t.page && t.at < x.now - OLD }); });
}
const seen = new WeakMap();
/* @facts @hub @print — the printers the hub knows, with this send's own facts on top. What was read once is not read again */
function known(held) { const ours = function (e) { return e.type === 'printer.set'; }; let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, l: [] }); for (; b.n < held.master.length; b.n++) if (ours(held.master[b.n])) b.l.push(held.master[b.n]); return fold(b.l.concat(held.staged.filter(ours))).byId; }
const PRINT = defineModule({
  name: 'print', version: 1, layer: 'operations', requires: ['staff', 'checks'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'the printers, what was asked of them and what came out' },
  facts: {
    'printer.set': { authority: 'needs:settings', pin: true, validate: vPrinter, doc: 'A printer changed. payload {id, set: {name?, hub?, host?, port?, share?, wide?, tickets?, bills?, drawer?, gone?}}.' },
    'print.ask': { authority: 'self', self: 'by', validate: vAsk, doc: 'Something to print. payload {job, by, printer, kind, check?, pay?, lines?, again?}. again: this ticket may be there already, so it says so.' },
    'print.done': { authority: 'any', validate: vDone, rule: function (p, who, staff, e, held) { const x = known(held).get(p.printer); return !x ? 'there is no such printer' : x.hubs.indexOf(e.station) < 0 ? 'only the print hub it hangs on says what came out of a printer' : null; }, doc: 'What came out of a printer, or why nothing does. payload {printer, ok, job?, why?, keys?, old?}. keys with a why: it may not be there.' },
    'print.seen': { authority: 'self', self: 'by', validate: function (p) { return !plain(p) || typeof p.seen !== 'string' || !text(p.seen, 200) ? 'seen names it' : Object.keys(p).some(function (k) { return k !== 'seen' && k !== 'by'; }) ? 'there is nothing more to say' : null; }, doc: 'Somebody looked whether a ticket is there. payload {seen, by}.' },
    'print.here': { authority: 'any', validate: function (p) { return plain(p) && !Object.keys(p).length ? null : 'there is nothing to say but that'; }, doc: 'A print hub is there. payload {}.' }
  }
});
module.exports = { PRINT: PRINT, fold: fold, AGG: AGG, INC: INC, inside: inside, waits: waits, earlier: earlier };

});
def("modules/sale.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @facts @module @auction @money — A SALE DAY AT AN AUCTION (facts/modules/sale.js): who holds which number, what each lot went for and to whom, what every buyer paid, what was carried out, and what the sellers
   got. What it all comes to is worked out from this and never written down: packs/auction/house/books.js, with the fee math of packs/auction/feemath.js. The lots themselves are facts/modules/lots.js.

     sale.set      a sale: its name, its day, the buyer's premium, the tax, open or closed. Once somebody has paid, what a buyer owes cannot change under them
     person.set    somebody the house deals with, a buyer or a seller or both, kept from sale to sale. That an ID was looked at is kept; what is on it never is
     bidder.in     a person gets a number for a sale (or an online name stands for one), with their tax certificate as it is that day (bidder.cert: it came later). bidder.drop: the number was given by mistake
     hammer.fall   a lot went: sold, passed, or bought back by its seller. hammer.fix: it was not so. Free while nobody has paid, a manager's after that
     buyer.pay     a paper check, a wire, or money that came in on the bidding site. Cash and cards go over the counter like in any shop: on a check of their own (checks.js) whose name says whose they are
                   (checkId), so drawers, readers and refunds work as they do everywhere. books.js counts both
     buyer.back / buyer.bounced / buyer.adjust   money handed back, a check the bank returned, and a correction with its reason
     lots.out      what the buyer carried away
     seller.set / seller.cost / seller.paid      what the house takes from a seller, what was spent or paid ahead for them, and the money they got */
const { defineModule } = require('./define'), incfold = require('../core/incfold');
const AGG = 'sale', CHANNELS = ['floor', 'online', 'phone', 'absentee'], MODES = ['each', 'onemoney', 'choice'], CLASSES = ['general', 'farm', 'titled', 'other'], RULE = ['taxable', 'exemptWithCert', 'exempt'], HOWS = ['check', 'wire', 'online'], OUT = ['check', 'cash', 'ach'], FELL = ['sold', 'passed', 'buyback'], MOST = 1e9;
/* @facts @validate — the small checks every fact here needs */
const isId = function (v) { return typeof v === 'string' && /^[\w-]{1,64}$/.test(v) && v !== '__proto__'; }, text = function (v, max, empty) { return typeof v === 'string' && v.length <= max && (empty || v.trim().length > 0); }, whole = function (v, a, b) { return Number.isInteger(v) && v >= a && v <= b; }, cents = function (v) { return whole(v, 0, MOST); }, flag = function (v) { return typeof v === 'boolean'; };
/* @facts @validate @clock — a day as it is written, and one that exists */
const day = function (v) { if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(v)) return false; const d = new Date(v + 'T00:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === v; };
/* @facts @validate — a bidder's number as people say it: digits, or an online name's number with a letter before it */
const isNo = function (v) { return typeof v === 'string' && /^[A-Z]{0,2}[1-9]\d{0,5}$/.test(v); };
/* @facts @validate — one word for a part that is right, or what is wrong with it */
const part = function (ok, why) { return function (v) { return ok(v) ? null : why; }; };
/* @facts @validate @price — steps of a rate as the fee math reads them: [{uptoCents, bp}], rising, the last one open */
const steps = function (v) { return Array.isArray(v) && v.length >= 1 && v.length <= 20 && v.every(function (b, i) { const last = i === v.length - 1; return b && typeof b === 'object' && Object.keys(b).every(function (k) { return k === 'uptoCents' || k === 'bp'; }) && whole(b.bp, 0, 10000) && (last ? b.uptoCents === null : whole(b.uptoCents, 1, MOST) && (!i || b.uptoCents > v[i - 1].uptoCents)); }); };
/* what a sale, a person and a seller's terms are made of. This may only widen after a release (a fact is kept for good) */
const SALE = { name: part(function (v) { return text(v, 80); }, 'the name is up to 80 characters'), date: part(day, 'the day is written 2026-12-31'), place: part(function (v) { return text(v, 120, true); }, 'the place is short'), floor: part(steps, 'the premium in the room is steps of a rate'), online: part(steps, 'the premium online is steps of a rate'), capCents: part(function (v) { return v === null || whole(v, 1, MOST); }, 'the most premium on one lot is whole cents, or none'), taxMilli: part(function (v) { return whole(v, 0, 25000); }, 'the tax is thousandths of a percent, 25 percent at most'), premiumTaxed: part(flag, 'premiumTaxed is yes or no'),
  classes: part(function (v) { return !!v && typeof v === 'object' && Object.keys(v).length === CLASSES.length && CLASSES.every(function (k) { return RULE.indexOf(v[k]) >= 0; }); }, 'classes says for each kind of goods whether it is taxed'), first: part(function (v) { return whole(v, 1, 99999); }, 'the first number is from 1'), state: part(function (v) { return v === 'open' || v === 'closed'; }, 'a sale is open or closed'), words: part(function (v) { return text(v, 1000, true); }, 'the words on the bill are up to 1000 characters') };
const PERSON = { name: part(function (v) { return text(v, 80); }, 'the name is up to 80 characters'), phone: part(function (v) { return text(v, 30, true); }, 'the phone is short'), email: part(function (v) { return text(v, 120, true); }, 'the email is up to 120 characters'), address: part(function (v) { return text(v, 200, true); }, 'the address is up to 200 characters'), idSeen: part(flag, 'idSeen is yes or no'), cert: part(function (v) { return text(v, 60, true); }, 'the certificate is its number'), certState: part(function (v) { return text(v, 30, true); }, 'the state is short'), certUntil: part(function (v) { return v === '' || day(v); }, 'the certificate ends on a day'), note: part(function (v) { return text(v, 300, true); }, 'the note is up to 300 characters') };
const SELLER = { steps: part(steps, 'the commission is steps of a rate'), kind: part(function (v) { return ['flat', 'sliding', 'incremental'].indexOf(v) >= 0; }, 'kind is flat, sliding or incremental'), basis: part(function (v) { return ['item', 'line', 'consignor'].indexOf(v) >= 0; }, 'basis is item, line or consignor'), minCents: part(function (v) { return v === null || cents(v); }, 'the least is whole cents, or none'), lotFee: part(cents, 'the fee for a lot is whole cents'), noSale: part(cents, 'the fee for a lot that did not sell is whole cents'), backBp: part(function (v) { return whole(v, 0, 10000); }, 'the fee for a lot bought back is a rate') };
/* @facts @validate — the ids a fact must have, the set of parts it may have, and nothing else */
function shape(ids, parts, more) {
  return function (p) {
    if (!p || typeof p !== 'object' || Array.isArray(p)) return 'the payload is an object'; for (const k of ids) if (!isId(p[k])) return k + ' names it';
    if (parts) { const s = p.set; if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed'; for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(parts, k)) return 'nobody knows what ' + k + ' is'; const no = parts[k](s[k]); if (no) return no; } }
    const m = more || {}; for (const k of Object.keys(m)) { const no = m[k](p[k]); if (no) return no; } const x = Object.keys(p).find(function (k) { return ids.indexOf(k) < 0 && !(k in m) && !(parts && k === 'set'); }); return x ? 'nobody knows what ' + x + ' is' : null;
  };
}
/* @facts @validate — a part that may be left out */
const may = function (f) { return function (v) { return v === undefined ? null : f(v); }; };
const NO = part(isNo, 'the number is digits, with up to two letters before them'), CENTS1 = part(function (v) { return whole(v, 1, MOST); }, 'the money is whole cents, from one'), WHY = part(function (v) { return text(v, 200); }, 'say why, in up to 200 characters'), REF = may(part(function (v) { return text(v, 40, true); }, 'the number on the check is up to 40 characters')), ID = part(isId, 'it needs an id of its own');
/* @facts @validate @auction — a lot that went: what it was, how, for how much, to whom */
function vFall(p) {
  const no = shape(['sale', 'id', 'by'], null, { lot: may(function (v) { return v === null || isId(v) ? null : 'lot is the id of a lot on the list'; }), lotNo: part(function (v) { return text(v, 20); }, 'the lot number is up to 20 characters'), title: part(function (v) { return text(v, 200, true); }, 'the title is up to 200 characters'), as: part(function (v) { return FELL.indexOf(v) >= 0; }, 'as is one of ' + FELL.join(', ')), unitCents: part(cents, 'the price is whole cents'), qty: part(function (v) { return whole(v, 1, 100000); }, 'how many is a number from 1'), mode: part(function (v) { return MODES.indexOf(v) >= 0; }, 'mode is one of ' + MODES.join(', ')), no: may(function (v) { return v === null || isNo(v) ? null : 'the number is digits, with up to two letters before them'; }), channel: may(part(function (v) { return CHANNELS.indexOf(v) >= 0; }, 'channel is one of ' + CHANNELS.join(', '))), goods: may(part(function (v) { return CLASSES.indexOf(v) >= 0; }, 'goods is one of ' + CLASSES.join(', '))), seller: may(function (v) { return v === null || isId(v) ? null : 'seller is a person'; }) })(p); if (no) return no;
  if (p.as === 'sold' && (!isNo(p.no) || p.unitCents < 1 || CHANNELS.indexOf(p.channel) < 0)) return 'a lot that is sold has a price, a buyer\'s number and a channel'; if (p.as !== 'sold' && p.no != null) return 'only a lot that is sold has a buyer'; if (p.mode === 'choice' && p.qty !== 1) return 'of a choice, each piece is a line of its own'; return p.mode === 'each' && p.unitCents * p.qty > MOST ? 'that is more money than one line may be' : null;
}
/* @facts @fold — a sale nothing is known of yet */
function blank(id) { return { sale: id, name: '', date: '', place: '', floor: [{ uptoCents: null, bp: 0 }], online: [{ uptoCents: null, bp: 0 }], capCents: null, taxMilli: 0, premiumTaxed: true, classes: { general: 'exemptWithCert', farm: 'exemptWithCert', titled: 'exemptWithCert', other: 'exemptWithCert' }, first: 1, state: 'open', words: '', known: false, bidders: new Map(), falls: new Map(), pays: new Map(), backs: new Map(), adjusts: new Map(), sellers: new Map(), costs: new Map(), paid: new Map(), dropped: new Map(), closedAt: 0, n: 0 }; }
const INC = {
  init: function () { return { sales: new Map(), people: new Map(), n: 0 }; },
  /* @facts @fold @auction @money — one fact onto its sale. The first word under an id stands, and what changes one names it */
  step: function (s, e) {
    const p = e.payload, by = e.actor == null ? null : String(e.actor), at = e.at; s.n++;
    if (e.type === 'person.set') { const o = s.people.get(p.person) || { person: p.person, name: '', phone: '', email: '', address: '', idSeen: false, cert: '', certState: '', certUntil: '', note: '', barred: '', since: at }; s.people.set(p.person, Object.assign({}, o, p.set)); return; }
    if (e.type === 'person.bar') { const o = s.people.get(p.person); if (o) s.people.set(p.person, Object.assign({}, o, { barred: p.off ? '' : p.why })); return; }
    let x = s.sales.get(p.sale); if (!x) s.sales.set(p.sale, x = blank(p.sale)); x.n++; const first = function (m, id, v) { if (!m.has(id)) m.set(id, Object.assign({ by: by, at: at }, v)); };
    if (e.type === 'sale.set') { x.known = true; Object.assign(x, p.set); if (p.set.state === 'closed') x.closedAt = at; }
    else if (e.type === 'bidder.in') first(x.bidders, p.no, { no: p.no, person: p.person, channel: p.channel, cert: p.cert || '', certUntil: p.certUntil || '' });
    else if (e.type === 'bidder.cert') { const y = x.bidders.get(p.no); if (y) x.bidders.set(p.no, Object.assign({}, y, { cert: p.cert, certUntil: p.certUntil || '' })); }
    else if (e.type === 'bidder.drop') { x.bidders.delete(p.no); x.dropped.set(p.no, at); }
    else if (e.type === 'hammer.fall') first(x.falls, p.id, { id: p.id, lot: p.lot || null, lotNo: p.lotNo, title: p.title, as: p.as, unitCents: p.unitCents, qty: p.qty, mode: p.mode, no: p.no || null, channel: p.channel || 'floor', goods: p.goods || null, seller: p.seller === undefined ? null : p.seller || '', off: null, held: false, outAt: 0, fixes: 0 });
    else if (e.type === 'hammer.fix' || e.type === 'hammer.mend') { const f = x.falls.get(p.id); if (f) { const n = Object.assign({}, f, p.set, { fixes: f.fixes + 1 }); if (p.set.seller === null) n.seller = ''; if (p.set.off !== undefined) n.off = p.set.off ? { by: by, at: at, why: p.why || '' } : null; x.falls.set(p.id, n); } }
    else if (e.type === 'buyer.pay') first(x.pays, p.pay, { pay: p.pay, no: p.no, how: p.how, cents: p.cents, ref: p.ref || '', on: e.station, bounced: false });
    else if (e.type === 'buyer.bounced') { const y = x.pays.get(p.pay); if (y) x.pays.set(p.pay, Object.assign({}, y, { bounced: !p.off })); }
    else if (e.type === 'buyer.back') first(x.backs, p.id, { id: p.id, no: p.no, pay: p.pay, cents: p.cents, how: p.how, why: p.why, on: e.station });
    else if (e.type === 'buyer.adjust') first(x.adjusts, p.id, { id: p.id, no: p.no, cents: p.cents, why: p.why });
    else if (e.type === 'lots.out') p.ids.forEach(function (id) { const f = x.falls.get(id); if (f) x.falls.set(id, Object.assign({}, f, { outAt: p.off ? 0 : f.outAt || at })); });
    else if (e.type === 'seller.set') x.sellers.set(p.person, Object.assign({ person: p.person, steps: [{ uptoCents: null, bp: 0 }], kind: 'flat', basis: 'line', minCents: null, lotFee: 0, noSale: 0, backBp: 0 }, x.sellers.get(p.person), p.set));
    else if (e.type === 'seller.cost') first(x.costs, p.id, { id: p.id, person: p.person, cents: p.cents, what: p.what, ahead: !!p.ahead });
    else if (e.type === 'seller.paid') first(x.paid, p.id, { id: p.id, person: p.person, cents: p.cents, how: p.how, ref: p.ref || '', on: e.station });
  },
  /* @facts @fold @auction — the sales, the newest day first, and the people by name */
  view: function (s) { const sales = Array.from(s.sales.values()).filter(function (x) { return x.known; }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : a.name.localeCompare(b.name); }); return { byId: s.sales, sales: sales, open: sales.filter(function (x) { return x.state === 'open'; }), people: s.people, n: s.n }; }
};
/* @facts @fold @auction — the sales from their facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
const TYPES = /^(sale|person|bidder|hammer|buyer|lots|seller)\./, seen = new WeakMap();
/* @facts @hub @auction — a sale as this hub has it, with what is in the same delivery. The hub's own list only grows, so it is read once */
function saleOf(held, id) {
  let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, s: INC.init() }); for (; b.n < held.master.length; b.n++) if (held.master[b.n].aggregate === AGG) INC.step(b.s, held.master[b.n]);
  const more = held.staged.filter(function (e) { return e.aggregate === AGG && (e.payload.sale === id || !e.payload.sale); }); if (!more.length) return { x: b.s.sales.get(id) || blank(id), people: b.s.people };
  const x = b.s.sales.get(id), s = { sales: new Map(), people: new Map(b.s.people), n: 0 }; if (x) { const c = Object.assign({}, x); ['bidders', 'dropped', 'falls', 'pays', 'backs', 'adjusts', 'sellers', 'costs', 'paid'].forEach(function (k) { c[k] = new Map(x[k]); }); s.sales.set(id, c); } more.forEach(function (e) { INC.step(s, e); }); return { x: s.sales.get(id) || blank(id), people: s.people };
}
/* @facts @auction @money — whether money of a buyer is in: what they were told they owe is then theirs to rely on */
function hasPaid(x, no) { return Array.from(x.pays.values()).some(function (y) { return (no == null || y.no === no) && !y.bounced; }); }
/* @facts @auction @card @money — the same over the counter: on a check named after the sale and the number (or after the sale alone). Read once, like the sale itself */
const counters = new WeakMap(); function cardPaid(held, sale, no) { let b = counters.get(held.master); if (!b || held.master.length < b.n) counters.set(held.master, b = { n: 0, ids: new Set() }); for (; b.n < held.master.length; b.n++) { const e = held.master[b.n]; if (e.type === 'check.pay' && OURS.test(e.payload.id)) b.ids.add(e.payload.id); } const id = 'sale_' + sale + '_' + (no == null ? '' : no + '_'), is = function (x) { return String(x).indexOf(id) === 0; }; return Array.from(b.ids).some(is) || held.staged.some(function (e) { return e.type === 'check.pay' && is(e.payload.id); }); }
/* @facts @auction @card — the check a buyer's card goes on: its name says whose it is */
const OURS = /^sale_/;
/* @facts @auction @card — such a name, from the sale, the number and a part of its own */
function checkId(sale, no, n) { return 'sale_' + sale + '_' + no + '_' + n; }
/* @facts @auction @clock — whether a sale was closed already when this was written down. A screen without a connection sends what it sold before the closing afterwards, and that counts */
function shut(x, e) { return x.state !== 'open' && !(e.at < x.closedAt); }
/* what each fact may not do, though its shape is right: null, or why not */
const RULES = {
  sale: function (p, who, staff, e, held) { const x = saleOf(held, p.sale).x, money = ['date', 'floor', 'online', 'capCents', 'taxMilli', 'premiumTaxed', 'classes'].filter(function (k) { return k in p.set && JSON.stringify(p.set[k]) !== JSON.stringify(x[k]); }); return money.length && (hasPaid(x) || cardPaid(held, p.sale)) ? 'somebody has paid in this sale already: the day, the premium and the tax stay as they are' : null; },
  in: function (p, who, staff, e, held) { const o = saleOf(held, p.sale), b = o.x.bidders.get(p.no), q = o.people.get(p.person); return !o.x.known ? 'there is no such sale' : shut(o.x, e) ? 'that sale is closed' : !q ? 'nobody knows that person' : q.barred ? q.name + ' may not bid here: ' + q.barred : b ? 'number ' + p.no + ' is taken already. Give another one' : o.x.dropped.get(p.no) >= e.at ? 'number ' + p.no + ' was just taken back from somebody. Give another one, or try again in a few minutes' : null; },
  cert: function (p, who, staff, e, held) { const x = saleOf(held, p.sale).x; return !x.bidders.has(p.no) ? 'nobody has that number' : hasPaid(x, p.no) || cardPaid(held, p.sale, p.no) ? 'number ' + p.no + ' has paid already. Give the tax back as a correction' : null; },
  drop: function (p, who, staff, e, held) { const x = saleOf(held, p.sale).x; return !x.bidders.has(p.no) ? 'nobody has that number' : Array.from(x.falls.values()).some(function (f) { return f.no === p.no && !f.off; }) || hasPaid(x, p.no) || cardPaid(held, p.sale, p.no) ? 'number ' + p.no + ' has bought or paid something: it stays' : null; },
  /* @auction @permission — a lot goes once; pieces of it go until none is left */
  fall: function (p, who, staff, e, held) {
    const x = saleOf(held, p.sale).x; if (!x.known) return 'there is no such sale'; if (shut(x, e)) return 'that sale is closed'; if (x.falls.has(p.id)) return 'that is written down already'; if (p.lot == null) return null;
    const had = Array.from(x.falls.values()).filter(function (f) { return f.lot === p.lot && !f.off; }); if (!had.length) return null; const last = had.find(function (f) { return f.as !== 'sold'; }) || had[0], n = had.reduce(function (t, f) { return t + f.qty; }, 0), lot = lotOf(held, p.lot); /* pieces go one by one; the ones nobody wants may pass, or go back to the seller */ return last.as === 'sold' && p.mode !== 'onemoney' && last.mode !== 'onemoney' && lot && n + p.qty <= lot.qty ? null : 'lot ' + p.lotNo + ' is written down already' + (last.as === 'sold' ? ': number ' + last.no : '') + '. Look at it first';
  },
  fix: function (p, who, staff, e, held) { const x = saleOf(held, p.sale).x, f = x.falls.get(p.id); if (!f) return 'there is no such lot'; if (shut(x, e)) return 'that sale is closed'; const no = after(f, p.set); if (no) return no; const free = e.type === 'hammer.mend'; if (free) return null; if (f.outAt) return 'that lot was handed out already: a manager changes it'; const ns = [f.no, p.set.no].filter(Boolean); return ns.some(function (n) { return hasPaid(x, n) || cardPaid(held, p.sale, n); }) ? 'that buyer has paid already: a manager changes it' : Array.from(x.paid.values()).length && sellerPaid(x, f, held) ? 'the seller has their money already: a manager changes it' : null; },
  pay: function (p, who, staff, e, held) { const x = saleOf(held, p.sale).x; return !x.known ? 'there is no such sale' : x.pays.has(p.pay) ? 'that payment is written down already' : !x.bidders.has(p.no) && !Array.from(x.falls.values()).some(function (f) { return f.no === p.no; }) ? 'nobody has number ' + p.no : null; },
  bounced: function (p, who, staff, e, held) { const x = saleOf(held, p.sale).x, y = x.pays.get(p.pay); return !y ? 'there is no such payment' : y.how !== 'check' ? 'only a check comes back from the bank' : null; },
  back: function (p, who, staff, e, held) { const x = saleOf(held, p.sale).x, y = x.pays.get(p.pay), was = Array.from(x.backs.values()).filter(function (b) { return b.pay === p.pay; }); return !y || y.no !== p.no ? 'there is no such payment' : x.backs.has(p.id) ? 'that is written down already' : y.bounced ? 'the bank returned that check: there is nothing to give back' : p.had != null && p.had !== was.reduce(function (n, b) { return n + b.cents; }, 0) ? 'somebody gave money back on that payment a moment ago. Look at it again' : was.reduce(function (n, b) { return n + b.cents; }, 0) + p.cents > y.cents ? 'that is more than is left of that payment' : null; },
  adjust: function (p, who, staff, e, held) { return saleOf(held, p.sale).x.adjusts.has(p.id) ? 'that is written down already' : null; },
  out: function (p, who, staff, e, held) { const x = saleOf(held, p.sale).x; return p.ids.some(function (id) { const f = x.falls.get(id); return !f || f.off || f.as !== 'sold'; }) ? 'one of those was not sold' : null; },
  cost: function (p, who, staff, e, held) { return saleOf(held, p.sale).x.costs.has(p.id) ? 'that is written down already' : null; },
  paid: function (p, who, staff, e, held) { const x = saleOf(held, p.sale).x; return x.paid.has(p.id) ? 'that is written down already' : p.had != null && p.had !== Array.from(x.paid.values()).reduce(function (n, y) { return y.person === p.person ? n + y.cents : n; }, 0) ? 'somebody paid this seller a moment ago. Look at the statement again' : null; }
};
/* @facts @hub @auction — a lot of the list, by its id */
function lotOf(held, id) { let n = null; held.master.concat(held.staged).forEach(function (e) { if (e.type === 'lot.set' && e.payload.lotId === id) n = Object.assign(n || { qty: 1 }, e.payload.set); }); return n; }
/* @facts @auction @money — whether the seller of a lot that went was paid in this sale */
function sellerPaid(x, f, held) { const lot = f.lot ? lotOf(held, f.lot) : null, who = f.seller != null ? f.seller : lot && lot.seller; return !!who && Array.from(x.paid.values()).some(function (y) { return y.person === who; }); }
/* @facts @auction @validate — what a changed lot would be, judged like a new one */
function after(f, set) { const n = Object.assign({}, f, set); return vFall(Object.assign({ sale: 's', id: 'i', by: 'b', lotNo: n.lotNo, title: n.title, as: n.as, unitCents: n.unitCents, qty: n.qty, mode: n.mode, channel: n.channel, no: n.no }, {})); }
/* what may be changed of a lot that went */
const FIX = { as: part(function (v) { return FELL.indexOf(v) >= 0; }, 'as is one of ' + FELL.join(', ')), unitCents: part(cents, 'the price is whole cents'), qty: part(function (v) { return whole(v, 1, 100000); }, 'how many is a number from 1'), mode: part(function (v) { return MODES.indexOf(v) >= 0; }, 'mode is one of ' + MODES.join(', ')), no: part(function (v) { return v === null || isNo(v); }, 'the number is digits, with up to two letters before them'), channel: part(function (v) { return CHANNELS.indexOf(v) >= 0; }, 'channel is one of ' + CHANNELS.join(', ')), title: part(function (v) { return text(v, 200, true); }, 'the title is up to 200 characters'), goods: part(function (v) { return CLASSES.indexOf(v) >= 0; }, 'goods is one of ' + CLASSES.join(', ')), seller: part(function (v) { return v === null || isId(v); }, 'seller is a person'), off: part(flag, 'off is yes or no'), held: part(flag, 'held is yes or no') };
const by = { authority: 'self', self: 'by', late: true }, boss = function (right) { return { authority: 'needs:' + right, pin: true }; }, yes = may(part(flag, 'off is yes or no'));
/* @facts @validate @money — a buyer's payment */
const vPay = function (p) { const no = shape(['sale', 'pay', 'by'], null, { no: NO, how: part(function (v) { return HOWS.indexOf(v) >= 0; }, 'how is one of ' + HOWS.join(', ')), cents: CENTS1, ref: REF })(p); return no; };
const SALEDAY = defineModule({
  name: 'sale', version: 1, layer: 'operations', requires: ['staff', 'lots'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'an auction\'s sales: bidders, what each lot went for, money in, lots out, money to the sellers; nothing changed or deleted' },
  facts: {
    'sale.set': Object.assign({ validate: shape(['sale'], SALE), rule: RULES.sale, doc: 'A sale. payload {sale, set: {name?, date?, place?, floor?, online?, capCents?, taxMilli?, premiumTaxed?, classes?, first?, state?, words?}}. floor, online: [{uptoCents, bp}], the last one open.' }, boss('settings')),
    'person.set': Object.assign({ validate: shape(['person', 'by'], PERSON), doc: 'A buyer or seller. payload {person, by, set: {name?, phone?, email?, address?, idSeen?, cert?, certState?, certUntil?, note?}}.' }, by),
    'person.bar': Object.assign({ validate: shape(['person'], null, { why: may(WHY), off: yes }), rule: function (p) { return p.off || p.why ? null : 'say why'; }, doc: 'Somebody may not bid here, or may again. payload {person, why} or {person, off}.' }, boss('adjust')),
    'bidder.in': Object.assign({ validate: shape(['sale', 'person', 'by'], null, { no: NO, channel: part(function (v) { return CHANNELS.indexOf(v) >= 0; }, 'channel is one of ' + CHANNELS.join(', ')), cert: may(PERSON.cert), certUntil: may(PERSON.certUntil) }), rule: RULES.in, doc: 'A person gets a number. payload {sale, person, by, no, channel, cert?, certUntil?}. cert: their tax certificate as it was that day; one that comes later changes no old bill.' }, by),
    'bidder.cert': Object.assign({ validate: shape(['sale', 'by'], null, { no: NO, cert: PERSON.cert, certUntil: may(PERSON.certUntil) }), rule: RULES.cert, doc: 'The tax certificate of a number, or none (empty), before they pay. payload {sale, by, no, cert, certUntil?}.' }, by),
    'bidder.drop': Object.assign({ validate: shape(['sale', 'by'], null, { no: NO }), rule: RULES.drop, doc: 'A number nobody used is free again. payload {sale, by, no}.' }, by),
    'hammer.fall': Object.assign({ validate: vFall, rule: RULES.fall, doc: 'A lot went. payload {sale, id, by, lot?, lotNo, title, as, unitCents, qty, mode, no?, channel?, goods?, seller?}.' }, by),
    'hammer.fix': Object.assign({ validate: shape(['sale', 'id', 'by'], FIX, { why: may(WHY) }), rule: RULES.fix, doc: 'It was not so, and nobody has paid yet. payload {sale, id, by, set, why?}.' }, by),
    'hammer.mend': Object.assign({ validate: shape(['sale', 'id'], FIX, { why: WHY }), rule: RULES.fix, doc: 'The same after money went over the counter, or a lot that is in dispute. payload {sale, id, set, why}.' }, boss('adjust')),
    'buyer.pay': Object.assign({ validate: vPay, rule: RULES.pay, doc: 'Money from a buyer. payload {sale, pay, by, no, how, cents, ref?}.' }, by),
    'buyer.bounced': Object.assign({ validate: shape(['sale', 'pay'], null, { off: yes }), rule: RULES.bounced, doc: 'The bank returned a check. payload {sale, pay, off?}.' }, boss('adjust')),
    'buyer.back': Object.assign({ validate: shape(['sale', 'id', 'pay'], null, { no: NO, cents: CENTS1, how: part(function (v) { return ['check', 'wire'].indexOf(v) >= 0; }, 'how is check or wire'), why: WHY, had: may(part(cents, 'had is whole cents')) }), rule: RULES.back, doc: 'Money handed back. payload {sale, id, pay, no, cents, how, why, had?}. had: what had gone back of it before.' }, boss('adjust')),
    'buyer.adjust': Object.assign({ validate: shape(['sale', 'id'], null, { no: NO, cents: part(function (v) { return whole(v, -MOST, MOST) && v !== 0; }, 'the money is whole cents, more or less'), why: WHY }), rule: RULES.adjust, doc: 'A correction of what a buyer owes. payload {sale, id, no, cents, why}.' }, boss('adjust')),
    'lots.out': Object.assign({ validate: shape(['sale', 'by'], null, { ids: part(function (v) { return Array.isArray(v) && v.length >= 1 && v.length <= 500 && v.every(isId) && new Set(v).size === v.length; }, 'ids names what went'), off: yes }), rule: RULES.out, doc: 'What the buyer carried away, or did not after all. payload {sale, by, ids, off?}.' }, by),
    'seller.set': Object.assign({ validate: shape(['sale', 'person'], SELLER), doc: 'What the house takes from a seller. payload {sale, person, set: {steps?, kind?, basis?, minCents?, lotFee?, noSale?, backBp?}}.' }, boss('settings')),
    'seller.cost': Object.assign({ validate: shape(['sale', 'id', 'person'], null, { cents: CENTS1, what: part(function (v) { return text(v, 80); }, 'say what it was for'), ahead: may(part(flag, 'ahead is yes or no')) }), rule: RULES.cost, doc: 'Spent for a seller, or paid to them ahead. payload {sale, id, person, cents, what, ahead?}.' }, boss('adjust')),
    'seller.paid': Object.assign({ validate: shape(['sale', 'id', 'person'], null, { cents: CENTS1, how: part(function (v) { return OUT.indexOf(v) >= 0; }, 'how is one of ' + OUT.join(', ')), ref: REF, had: may(part(cents, 'had is whole cents')) }), rule: RULES.paid, doc: 'Money a seller got. payload {sale, id, person, cents, how, ref?, had?}. had: what they had got before, as whoever paid saw it, so two desks never pay the same twice.' }, boss('adjust'))
  },
  views: { sale: fold }
});
module.exports = { SALE: SALEDAY, fold: fold, AGG: AGG, checkId: checkId, OURS: OURS, isNo: isNo, CHANNELS: CHANNELS, MODES: MODES, CLASSES: CLASSES, HOWS: HOWS, day: day };

});
def("modules/schedule.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js","../core/hlc":"core/hlc.js","../core/staff":"core/staff.js","./menu":"modules/menu.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
/* @facts @module @schedule @employee — WHO WORKS WHEN: the schedule, shifts nobody has yet, shifts given away and picked up, days off and the times a person can work, as facts
   every screen reads. This repo's own file. Hours really worked are the time clock's (facts/modules/timeclock.js), never this.

     shift.set      a shift planned or changed, field by field: who (null: open, anybody may ask for it), start, end, job, note. `gone` takes it off. Only the plan:
     shift.publish  nobody but the planner sees a change before it is published. The shifts named are shown to everybody as they are planned now.
     shift.offer    a person gives a shift of theirs away: to anybody, or to one person.      shift.keep   they keep it after all
     shift.take     a person asks for an open shift, or for one on offer.                     shift.leave  not after all
     shift.answer   yes or no to that. Yes moves the shift. The one who asks never answers.
     time.off       a person asks for time off.     time.cancel  takes that back.             time.answer  yes or no
     time.can       the times a person can work, by day of the week; null: any time

   Two people work on one schedule, and a phone may be out of touch for an hour. So whatever changes a shift says which version of it the person was looking at (`seen`), and the hub
   refuses what was meant for an older one, in words. A late tap can never undo what a manager answered meanwhile, and every screen reads the same schedule.

   Planning and answering need the "schedule" right (a manager has it) and a PIN the hub checked. Asking is a person's own. Times are moments in milliseconds; the times a person
   can work are minutes from midnight on the shop's own clock. */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');
const hlc = require('../core/hlc');
const S = require('../core/staff');
const { text, isId, only } = require('./menu');

const AGG = 'schedule', HOUR = 3600000, DAY = 24 * HOUR, WEEK_FULL = 40 * 60, REST = 8 * HOUR, DAWN = 4 * HOUR, MOST = 200;
S.addAbility('schedule', 'Make the schedule', ['manager']);

/* @facts @validate @clock — a real moment in whole milliseconds */
function isAt(v) { return Number.isSafeInteger(v) && v > 1e12 && v < 1e14; }
const FIELDS = {
  who: function (v) { return v === null || isId(v) ? null : 'who names a person, or null for an open shift'; },
  start: function (v) { return isAt(v) ? null : 'start is a real time'; }, end: function (v) { return isAt(v) ? null : 'end is a real time'; },
  job: function (v) { return text(v, 40, true) ? null : 'the job is a short name'; }, note: function (v) { return text(v, 200, true) ? null : 'the note is up to 200 characters'; },
  gone: function (v) { return typeof v === 'boolean' ? null : 'gone is yes or no'; }
};
/* @facts @validate — the version somebody was looking at: the id of the fact that made it */
function isSeen(v) { return text(v, 200); }
/* @facts @validate @schedule — a shift planned or changed. Start and end always come together, so no two planners can make a shift that ends before it begins */
function vSet(p) {
  if (!isId(p.shift)) return 'shift names the shift'; const s = p.set; if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed';
  for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is not part of a shift'; const why = FIELDS[k](s[k]); if (why) return why; }
  if ((s.start == null) !== (s.end == null)) return 'start and end come together'; if (s.start != null && !(s.end > s.start && s.end - s.start <= DAY)) return 'a shift ends after it starts, within a day'; return p.seen === null || isSeen(p.seen) ? only(p, ['shift', 'set', 'seen']) : 'seen names the version it changes, or null for a new shift';
}
/* @facts @validate — a fact that names one thing under key k, and who writes it, with the more it may carry */
function names(k, more) { return function (p) { return !isId(p[k]) ? k + ' is missing' : !isId(p.by) ? 'by names who' : (more ? more.check(p) : null) || only(p, [k, 'by'].concat(more ? more.keys : [])); }; }
/* @facts @validate — a yes or no to what is under key k */
function answer(k, more, fine) { return function (p) { return !isId(p[k]) ? k + ' is missing' : typeof p.ok !== 'boolean' ? 'ok is yes or no' : p.note != null && !text(p.note, 200, true) ? 'the note is up to 200 characters' : !fine(p[more]) ? more + ' says what the answer was given to' : only(p, [k, 'ok', 'note', more]); }; }
/* @facts @validate @schedule — the shifts published together: 1 to 200, none twice, each with the version that is shown; and the time zone they were planned in */
function vPublish(p) { return !Array.isArray(p.shifts) || !p.shifts.length || p.shifts.length > MOST || !p.shifts.every(function (x) { return x && isId(x.shift) && isSeen(x.seen) && !only(x, ['shift', 'seen']); }) || new Set(p.shifts.map(function (x) { return x.shift; })).size !== p.shifts.length ? 'shifts names 1 to ' + MOST + ' shifts, each once, with the version shown' : p.tz != null && !text(p.tz, 64) ? 'tz names a time zone' : only(p, ['shifts', 'tz']); }
/* @facts @validate @schedule — seven days from Sunday, each a list of [from, to] in minutes from midnight; an empty day is a day they cannot work */
function vCan(p) {
  if (!isId(p.by)) return 'by names who'; if (p.week === null) return only(p, ['by', 'week']); if (!Array.isArray(p.week) || p.week.length !== 7) return 'week is seven days, or null for any time';
  for (const d of p.week) if (!Array.isArray(d) || d.length > 4 || !d.every(function (x) { return Array.isArray(x) && x.length === 2 && x.every(function (n) { return Number.isInteger(n) && n >= 0 && n <= 1440; }) && x[0] < x[1]; })) return 'a day is a list of [from, to] in minutes'; return only(p, ['by', 'week']);
}
const SEEN = { keys: ['seen'], check: function (p) { return isSeen(p.seen) ? null : 'seen names the version it was meant for'; } };
const OFFER = { keys: ['offer', 'to', 'seen'], check: function (p) { return SEEN.check(p) ? SEEN.check(p) : !isId(p.offer) ? 'offer names the offer' : p.to != null && (!isId(p.to) || p.to === p.by) ? 'to names somebody else' : null; } };
const TAKE = { keys: ['take', 'seen'], check: function (p) { return isId(p.take) ? SEEN.check(p) : 'take names the asking'; } };
const OFF = { keys: ['from', 'to', 'note'], check: function (p) { return !isAt(p.from) || !isAt(p.to) || p.to <= p.from || p.to - p.from > 366 * DAY ? 'from and to are real times, in order' : p.note != null && !text(p.note, 200, true) ? 'the note is up to 200 characters' : null; } };

/* @schedule — a shift that is on, for everybody to see */
function on(x) { return x && x.live && !x.live.gone ? x.live : null; }
/* @schedule — whether an asking still waits: nothing about the shift that people see has changed since it was asked for */
function waits(t, x) { return t.ok === null && !!x && x.shown === t.seen && !mayTake(x, t.by); }
/* @schedule — why this person may not ask for this shift, or null. giver: the offer it would come from */
function mayTake(x, who) { const l = on(x); return !l ? 'that shift is not on the schedule' : l.who === who ? 'that shift is theirs already' : l.who === null ? null : !x.offer ? 'nobody is giving that shift away' : x.offer.to && x.offer.to !== who ? 'that shift is offered to somebody else' : null; }

const INC = {
  init: function () { return { shifts: new Map(), takes: new Map(), off: new Map(), can: new Map(), tz: null }; },
  /* @fact @fold @schedule — one fact onto the schedule. What no longer fits when it is read (a shift given away twice, an answer to something taken back) changes nothing */
  step: function (s, e) {
    const p = e.payload, by = e.actor == null ? null : String(e.actor); let x = p.shift != null ? s.shifts.get(p.shift) : null;
    if (e.type === 'shift.set') { if (!x) s.shifts.set(p.shift, x = { shift: p.shift, plan: { who: null, start: 0, end: 0, job: '', note: '', gone: false }, live: null, offer: null, last: null, shown: null }); else if (p.seen !== x.last) return; Object.assign(x.plan, p.set); x.last = e.id; }
    else if (e.type === 'shift.publish') { p.shifts.forEach(function (n) { const y = s.shifts.get(n.shift); if (!y || !y.plan.start || n.seen !== y.last) return; if (JSON.stringify(y.live) !== JSON.stringify(y.plan)) { y.live = Object.assign({}, y.plan); y.offer = null; y.shown = e.id; } y.last = e.id; }); if (p.tz) s.tz = p.tz; }
    else if (e.type === 'shift.offer') { const l = on(x); if (l && l.who === p.by && p.seen === x.shown) { x.offer = { offer: p.offer, by: p.by, to: p.to || null, at: e.at }; x.last = x.shown = e.id; } }
    else if (e.type === 'shift.keep') { if (x && x.offer && x.offer.by === p.by && p.seen === x.shown) { x.offer = null; x.last = x.shown = e.id; } }
    else if (e.type === 'shift.take') { if (x && !mayTake(x, p.by) && p.seen === x.shown && !s.takes.has(p.take)) s.takes.set(p.take, { take: p.take, shift: p.shift, by: p.by, from: x.live.who, start: x.live.start, seen: p.seen, at: e.at, ok: null, answeredBy: null, note: '' }); }
    else if (e.type === 'shift.leave') { const t = s.takes.get(p.take); if (t && t.by === p.by && t.ok === null) s.takes.delete(p.take); }
    else if (e.type === 'shift.answer') { const t = s.takes.get(p.take), y = t && s.shifts.get(t.shift); if (!t || t.ok !== null || (p.ok && (!waits(t, y) || p.seen !== y.last))) return; t.ok = p.ok; t.answeredBy = by; t.note = p.note || ''; if (p.ok) { y.plan.who = y.live.who = t.by; y.offer = null; y.last = y.shown = e.id; } }
    else if (e.type === 'time.off') { if (!s.off.has(p.off)) s.off.set(p.off, { off: p.off, by: p.by, from: p.from, to: p.to, note: p.note || '', at: e.at, ok: null, answeredBy: null, why: '', gone: false }); }
    else if (e.type === 'time.cancel') { const o = s.off.get(p.off); if (o && o.by === p.by) o.gone = true; }
    else if (e.type === 'time.answer') { const o = s.off.get(p.off); if (o && !o.gone && o.ok === p.was) { o.ok = p.ok; o.answeredBy = by; o.why = p.note || ''; } }
    else if (e.type === 'time.can') s.can.set(p.by, p.week);
  },
  /* @fact @fold @schedule — shifts (byId and a list by start; `changed`: planned differently from what everybody sees), takes still waiting for an answer, time off, who can work when, and the time zone of the planner.
     A shift's `last` is its version now, `shown` the version people see: what `seen` must be */
  view: function (s) {
    const list = Array.from(s.shifts.values()).filter(function (x) { return x.plan.start; }).map(function (x) { return Object.assign({}, x, { changed: x.live ? JSON.stringify(x.live) !== JSON.stringify(x.plan) : !x.plan.gone }); }).sort(function (a, b) { return a.plan.start - b.plan.start || (a.shift < b.shift ? -1 : 1); });
    const takes = Array.from(s.takes.values()), off = Array.from(s.off.values()).filter(function (o) { return !o.gone; }), byId = new Map(list.map(function (x) { return [x.shift, x]; }));
    return { shifts: list, byId: byId, takes: takes, waiting: takes.filter(function (t) { return waits(t, byId.get(t.shift)); }), off: off, asked: off.filter(function (o) { return o.ok === null; }), can: s.can, tz: s.tz };
  }
};
/* @facts @fold @schedule — the schedule over a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

/* ---------- the hub's own look at the schedule before it takes a fact ---------- */
const seen = new WeakMap();
/* @facts @hub @schedule — what a fact is about: its shifts, its asking, or its time off */
function about(p) { return Array.isArray(p.shifts) ? p.shifts.map(function (x) { return 's' + x.shift; }) : (p.shift != null ? ['s' + p.shift] : []).concat(p.take != null ? ['t' + p.take] : [], p.off != null ? ['o' + p.off] : []); }
/* @facts @hub @schedule — the facts the hub holds, filed by what they are about, so one fact is judged by the few that matter and never by the whole schedule */
function file(held) { let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, by: new Map(), of: new Map() }); for (; b.n < held.master.length; b.n++) put(b.by, held.master[b.n], b.of); return b; }
/* @facts @hub @schedule — one fact filed under each thing it is about; an answer to an asking under its shift too. of: which shift an asking is for */
function put(by, e, of, more) { if (!/^(shift|time)\./.test(e.type) || !e.payload) return; const p = e.payload, keys = about(p); if (e.type === 'shift.take' && !of.has(p.take)) of.set(p.take, p.shift); else if (p.take != null) { const s = of.get(p.take) || (more && more.get(p.take)); if (s != null) keys.push('s' + s); } keys.forEach(function (k) { if (!by.has(k)) by.set(k, []); by.get(k).push(e); }); }
/* @facts @hub @schedule — the part of the schedule one fact is about, as the hub has it now, with this send's earlier facts on top */
function book(p, held) {
  const f = file(held), mine = new Map(), of = new Map(); held.staged.forEach(function (e) { put(mine, e, of, f.of); }); const facts = new Map(), shift = p.take != null && p.shift == null ? f.of.get(p.take) || of.get(p.take) : null;
  about(p).concat(shift != null ? ['s' + shift] : []).forEach(function (k) { [f.by, mine].forEach(function (m) { (m.get(k) || []).forEach(function (e) { facts.set(e.id, e); }); }); });
  const s = INC.init(); Array.from(facts.values()).sort(hlc.compareEvents).forEach(function (e) { INC.step(s, e); }); return s;
}
const OLD = 'that shift was changed after you looked at it. Look again', GONE = 'nobody is asking for that any more';
/* @facts @clock — the moment a fact was written, by the later of its two stamps: a screen's clock turned back does not make a shift that has begun one still to come */
function when(e) { return Math.max(e.at || 0, (e.hlc && e.hlc.t) || 0); }
const RULES = {
  set: function (p, who, staff, e, held) { const x = book(p, held).shifts.get(p.shift); return !x ? (p.seen === null && p.set.start != null ? null : 'there is no such shift') : p.seen === x.last ? null : p.seen === null ? 'that shift is on the schedule already' : OLD; },
  publish: function (p, who, staff, e, held) { const s = book(p, held).shifts, n = p.shifts.filter(function (y) { return !s.has(y.shift) || s.get(y.shift).last !== y.seen; }).length; return n ? (n === 1 ? 'one of those shifts was' : n + ' of those shifts were') + ' changed after you looked. Look again, then show everybody' : null; },
  offer: function (p, who, staff, e, held) { const x = book(p, held).shifts.get(p.shift), l = on(x); return !l || l.who !== String(who.id) ? 'that shift is not ' + who.name + '\'s to give away' : p.seen !== x.shown ? OLD : l.start <= when(e) ? 'that shift has begun' : null; },
  keep: function (p, who, staff, e, held) { const x = book(p, held).shifts.get(p.shift); return x && x.offer && x.offer.by === String(who.id) && p.seen === x.shown ? null : 'a manager had answered already, or that shift was changed. Look again'; },
  take: function (p, who, staff, e, held) { const s = book(p, held), x = s.shifts.get(p.shift), me = String(who.id); return s.takes.has(p.take) || Array.from(s.takes.values()).some(function (t) { return t.by === me && waits(t, x); }) ? 'you asked for that shift already' : mayTake(x, me) || (p.seen !== x.shown ? OLD : x.live.start <= when(e) ? 'that shift has begun' : null); },
  leave: function (p, who, staff, e, held) { const t = book(p, held).takes.get(p.take); return t && t.by === String(who.id) && t.ok === null ? null : 'a manager had answered that already'; },
  answer: function (p, who, staff, e, held) { const s = book(p, held), t = s.takes.get(p.take), x = t && s.shifts.get(t.shift), asks = t && staff.byId.get(t.by); return !t ? GONE : t.ok !== null ? 'that was answered already' : t.by === String(who.id) && !staff.isOwner(who) ? 'somebody else answers what you ask for' : !p.ok ? null : !asks || asks.active === false ? 'that person does not work here any more' : !waits(t, x) ? 'that shift is not free any more' : p.seen !== x.last ? OLD : null; },
  off: function (p, who, staff, e, held) { return book(p, held).off.has(p.off) ? 'that is written down already' : null; },
  cancel: function (p, who, staff, e, held) { const o = book(p, held).off.get(p.off); return o && o.by === String(who.id) ? null : 'there is no such time off of ' + who.name + '\'s'; },
  timeAnswer: function (p, who, staff, e, held) { const o = book(p, held).off.get(p.off); return !o || o.gone ? GONE : o.by === String(who.id) && !staff.isOwner(who) ? 'somebody else answers what you ask for' : o.ok !== p.was ? 'somebody answered that meanwhile. Look again' : null; }
};

/* ---------- sums and warnings: nothing here is a fact ---------- */
/* @schedule — the shifts of a time, as planned or as everybody sees them: {shift, who, start, end, job, note} */
function between(view, from, to, live) { return view.shifts.map(function (x) { const s = live ? x.live : x.plan; return s && !s.gone && s.start >= from && s.start < to ? Object.assign({ shift: x.shift }, s) : null; }).filter(Boolean); }
/* @schedule @clock — whether somebody can work from start to end by the times they gave, day by day on this device's clock */
function free(week, start, end) {
  if (!week) return true; let at = start;
  while (at < end) { const d = new Date(at), m = d.getHours() * 60 + d.getMinutes(), next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime(), to = Math.min(end, next), z = new Date(to), till = to === next ? 1440 : z.getHours() * 60 + z.getMinutes(); if (!week[d.getDay()].some(function (x) { return x[0] <= m && till <= x[1]; })) return false; at = to; }
  return true;
}
/* @schedule — whether time off takes a shift away: one that begins in it, or runs on past four in the morning of its first day. Friday's close is not Saturday off */
function away(o, s) { return s.start < o.to && s.end > o.from + (s.start < o.from ? DAWN : 0); }
/* @schedule — what is wrong with a shift for somebody, in words: at another shift, off, cannot work then, too little rest, or over forty hours. all: every shift near it, the days
   before and after the week too; from and to: the week the forty hours are counted in */
function warn(view, s, who, all, from, to) {
  if (!who) return []; const out = [], own = all.filter(function (x) { return x.who === who && x.shift !== s.shift; });
  if (own.some(function (x) { return x.start < s.end && s.start < x.end; })) out.push('at another shift then');
  if (view.off.some(function (o) { return o.by === who && o.ok && away(o, s); })) out.push('has that time off'); else if (view.off.some(function (o) { return o.by === who && o.ok === null && away(o, s); })) out.push('asked for that time off');
  if (!free(view.can.get(who), s.start, s.end)) out.push('cannot work then'); if (own.some(function (x) { return (x.end < s.start && s.start - x.end < REST) || (s.end < x.start && x.start - s.end < REST); }) && !own.some(function (x) { return x.end === s.start || x.start === s.end; })) out.push('less than 8 hours to rest');
  if (minutes(own.filter(function (x) { return (from == null || x.start >= from) && (to == null || x.start < to); }).concat([s])) > WEEK_FULL) out.push('over 40 hours'); return out;
}
/* @schedule — the minutes of some shifts */
function minutes(list) { return list.reduce(function (n, x) { return n + Math.round((x.end - x.start) / 60000); }, 0); }
/* @schedule @payroll @money — what a week of shifts costs in whole cents at each person's hourly rate, everything over forty hours at time and a half. unknown: the people with no rate */
function cost(list, team) {
  const by = new Map(); list.forEach(function (x) { if (x.who) by.set(x.who, (by.get(x.who) || 0) + Math.round((x.end - x.start) / 60000)); }); let cents = 0; const unknown = [];
  by.forEach(function (min, id) { const p = team.find(function (t) { return t.id === id; }), rate = p && Number(p.rate) > 0 ? Math.round(p.rate * 100) : 0; if (!rate) { unknown.push(id); return; } const over = Math.max(0, min - WEEK_FULL); cents += Math.round((min * 2 + over) * rate / 120); }); return { cents: cents, unknown: unknown };
}
/* @schedule — a first draft for the open shifts of a week: only people who do that job (their own, or one they had a shift for), only when nothing is wrong with it, the fewest hours first. The
   shifts with the fewest people who could take them go first. What has begun is left alone. A person looks at it before it is published. Answers [{shift, who, seen}] */
function fill(view, team, from, to, now) {
  const all = between(view, from - DAY, to + DAY), inIt = function (s) { return s.start >= from && s.start < to; }, does = new Set(); view.shifts.forEach(function (x) { if (x.plan.who && !x.plan.gone) does.add(x.plan.who + '|' + x.plan.job); }); team.forEach(function (p) { if (p.dept) does.add(p.id + '|' + p.dept); }); const out = [];
  for (;;) {
    let best = null; all.filter(function (s) { return s.who === null && !s.skip && inIt(s) && s.start > (now || 0); }).forEach(function (s) { const c = team.filter(function (p) { return p.active !== false && does.has(p.id + '|' + s.job) && !warn(view, s, p.id, all, from, to).length; }); if (!c.length) s.skip = true; else if (!best || c.length < best.c.length) best = { s: s, c: c }; });
    if (!best) return out; const h = function (p) { return minutes(all.filter(function (x) { return x.who === p.id && inIt(x); })); }; best.c.sort(function (a, b) { return h(a) - h(b) || (a.id < b.id ? -1 : 1); }); best.s.who = best.c[0].id; out.push({ shift: best.s.shift, who: best.s.who, seen: view.byId.get(best.s.shift).last });
  }
}

const mine = { authority: 'self', self: 'by' }, boss = { authority: 'needs:schedule', pin: true };
const SCHEDULE = defineModule({
  name: 'schedule', version: 1, layer: 'operations', requires: ['staff'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'who works when: planned and published shifts, shifts given away and picked up, time off, and the times people can work' },
  facts: {
    'shift.set': Object.assign({ validate: vSet, rule: RULES.set, doc: 'A shift planned or changed. payload {shift, seen, set: {who?, start?, end?, job?, note?, gone?}}.' }, boss),
    'shift.publish': Object.assign({ validate: vPublish, rule: RULES.publish, doc: 'Shifts shown to everybody as planned now. payload {shifts: [{shift, seen}], tz?}.' }, boss),
    'shift.answer': Object.assign({ validate: answer('take', 'seen', function (v) { return v == null || isSeen(v); }), rule: RULES.answer, doc: 'Yes or no to somebody asking for a shift. payload {take, ok, seen, note?}.' }, boss),
    'time.answer': Object.assign({ validate: answer('off', 'was', function (v) { return v === null || typeof v === 'boolean'; }), rule: RULES.timeAnswer, doc: 'Yes or no to time off. payload {off, ok, was, note?}.' }, boss),
    'shift.offer': Object.assign({ validate: names('shift', OFFER), rule: RULES.offer, doc: 'A shift given away. payload {shift, by, seen, offer, to?}.' }, mine),
    'shift.keep': Object.assign({ validate: names('shift', SEEN), rule: RULES.keep, doc: 'Kept after all. payload {shift, by, seen}.' }, mine),
    'shift.take': Object.assign({ validate: names('shift', TAKE), rule: RULES.take, doc: 'Somebody asks for a shift. payload {shift, by, seen, take}.' }, mine),
    'shift.leave': Object.assign({ validate: names('take'), rule: RULES.leave, doc: 'Not after all. payload {take, by}.' }, mine),
    'time.off': Object.assign({ validate: names('off', OFF), rule: RULES.off, doc: 'Somebody asks for time off. payload {off, by, from, to, note?}.' }, mine),
    'time.cancel': Object.assign({ validate: names('off'), rule: RULES.cancel, doc: 'They take that back. payload {off, by}.' }, mine),
    'time.can': Object.assign({ validate: vCan, doc: 'The times somebody can work. payload {by, week}.' }, mine)
  },
  views: { schedule: fold }
});

module.exports = { SCHEDULE: SCHEDULE, MOST: MOST, away: away, fold: fold, AGG: AGG, between: between, free: free, mayTake: mayTake, warn: warn, minutes: minutes, cost: cost, fill: fill };

});
def("modules/settings.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
/* @facts @module @settings @tax — THE SHOP'S SETTINGS: its name, colour and logo, the sales tax, tips, the labor target, and which day a sale counts, as facts every
   computer in the shop reads. This repo's own file. Before it, a setting stayed on the computer it was typed on: a new tax rate set in the Office never reached
   the counter, which went on charging the old one.

     settings.set   what changed, FIELD BY FIELD, latest wins per field, nothing deleted. Two people who change different settings both keep their change.
                    It needs the "settings" right and a PIN the hub checked: one tablet must not be able to change what every customer is charged.

   WHEN A SALE COUNTS is a list, not one value: a change starts with the day it is made (`from`) and the days before keep theirs, so a report of a month that is over
   never changes. A change that reaches back is refused here (changeNow), whatever a screen says. */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');

const AGG = 'settings', DAY_AND_A_BIT = 26 * 3600000;   /* the longest day of the year has 25 hours */
const TAX_MAX = 0.25;                                   /* a new rate above this is a slip of the finger (825 for 8.25) */
const LOGO_MAX = 200000;                                /* a fact is at most 256 KB as it travels, and every device keeps every one */
const PARTY_MAX = 500000;                               /* half, in millionths */
/* @facts @validate — a gratuity as a part in millionths: 0 for none */
function partyPart(n) { return Number.isInteger(n) && n >= 0 && n <= PARTY_MAX; }
/* @facts @settings @validate — a large party's gratuity: {steps: up to 3 of {guests, ppm}, from fewer to more guests, taxed}. more: names a check's own copy may add (checks.js) */
function partyWhy(v, more) {
  const near = function (n, max) { return Number.isInteger(n) && n >= 1 && n <= max; };
  return v && typeof v.taxed === 'boolean' && Array.isArray(v.steps) && v.steps.length <= 3 && Object.keys(v).every(function (k) { return ['steps', 'taxed'].concat(more || []).indexOf(k) >= 0; })
    && v.steps.every(function (x, i) { return x && Object.keys(x).sort().join() === 'guests,ppm' && near(x.guests, 500) && near(x.ppm, PARTY_MAX) && (!i || v.steps[i - 1].guests < x.guests); }) ? null : 'the gratuity for large parties is { steps: [{ guests, ppm }], taxed }, up to half';
}
/* each setting and what it may be: null when it is fine, or what is wrong with it. This may only widen after a release (a fact is kept for good) */
const FIELDS = {
  bizName: function (v) { return typeof v === 'string' && v.trim() && v.length <= 120 ? null : 'the name is 1 to 120 characters'; },
  receiptTop: function (v) { return typeof v === 'string' && v.length <= 300 ? null : 'what stands on the receipt is at most 300 characters'; },
  brandColor: function (v) { return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? null : 'the colour is six hex digits'; },
  logo: function (v) { return v === null || (typeof v === 'string' && /^data:image\/[a-z.+-]{1,20};base64,[A-Za-z0-9+/=]+$/.test(v) && v.length <= LOGO_MAX) ? null : 'the logo is a small picture, or none'; },
  taxRate: function (v) { return typeof v === 'number' && v >= 0 && v <= 1 ? null : 'the tax rate is between 0 and 1 (0.0825 is 8.25%)'; },
  taxIncluded: function (v) { return typeof v === 'boolean' ? null : 'tax included is yes or no'; },
  slipTips: function (v) { return v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).sort().join() === 'at,on,tz' && typeof v.on === 'boolean' && Number.isInteger(v.at) && v.at >= 0 && v.at < 1440 && typeof v.tz === 'string' && /^[A-Za-z0-9_+\/-]{1,60}$/.test(v.tz) ? null : 'tips on the slip are { on, at: the minute of the day the cards are taken, tz: the time zone }'; },
  tipPresets: function (v) { return Array.isArray(v) && v.length <= 10 && v.every(function (n) { return typeof n === 'number' && n > 0 && n <= 100; }) ? null : 'tips are up to 10 percentages'; },
  partyTips: function (v) { return partyWhy(v); },
  targetLaborPct: function (v) { return typeof v === 'number' && v >= 0 && v <= 100 ? null : 'the labor target is a percentage'; },
  openDays: function (v) { return Array.isArray(v) && v.length >= 1 && v.length <= 7 && v.every(function (n, i) { return Number.isInteger(n) && n >= 0 && n <= 6 && (!i || v[i - 1] < n); }) ? null : 'open days are numbers from 0 (Sunday) to 6, in order'; },
  closedDates: function (v) { return Array.isArray(v) && v.length <= 200 && v.every(function (d) { return typeof d === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d); }) ? null : 'closed dates are like 2026-12-25, up to 200'; },
  askCustomer: function (v) { return typeof v === 'boolean' ? null : 'asking for a customer is yes or no'; },
  saleRule: function (v) { return v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).sort().join() === 'from,rule' && (v.rule === 'cash' || v.rule === 'completed') && Number.isSafeInteger(v.from) && v.from > 0 ? null : 'when a sale counts is { rule: cash or completed, from: the start of a day }'; }
};

/* @facts @settings @validate — a settings.set's shape, judged on every one ever written: known settings only, each well formed, and nothing beside them */
function vSet(p) {
  const s = p.set;
  if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed';
  if (Object.keys(p).length !== 1) return 'a settings change carries only what changed';
  for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is not a setting'; const why = FIELDS[k](s[k]); if (why) return why; }
  return null;
}
/* @facts @settings @report @tax @validate — what a new change may not do, though one already on file stands: a tax rate nobody charges, or a rule for when a sale counts that starts on any day but the one it is made */
function changeNow(p, who, staff, e) {
  if (p.set.taxRate > TAX_MAX) return 'a sales tax rate over 25 percent is not taken: type 8.25 for 8.25%';
  if (p.set.slipTips) { try { new Intl.DateTimeFormat('en-US', { timeZone: p.set.slipTips.tz }); } catch (e2) { return 'the hub does not know the time zone ' + p.set.slipTips.tz + '. Set the time zone of this device, then save again'; } }
  const r = p.set.saleRule; if (!r) return null;
  return r.from <= e.at && e.at - r.from <= DAY_AND_A_BIT ? null : 'a change to when a sale counts starts today: days that are over stay as they are';
}

const INC = {
  init: function () { return { set: {}, rules: [], n: 0, last: null }; },
  /* @fact @fold @settings — one change onto the shop's settings; the rules for when a sale counts are kept in order of the day they start */
  step: function (s, e) {
    const c = e.payload.set;
    Object.keys(FIELDS).forEach(function (k) { if (k !== 'saleRule' && c[k] !== undefined) s.set[k] = JSON.parse(JSON.stringify(c[k])); });
    if (c.saleRule) s.rules = s.rules.filter(function (x) { return x.from !== c.saleRule.from; }).concat({ from: c.saleRule.from, rule: c.saleRule.rule }).sort(function (a, b) { return a.from - b.from; });
    s.n++; s.last = { at: e.at, by: e.actor == null ? null : String(e.actor), station: e.station, what: Object.keys(c) };
  },
  /* @facts @fold @settings — set (field → value now), rules (when a sale counts, oldest first), n (how many changes), last (who, where, when, what) */
  view: function (s) { return { set: Object.assign({}, s.set), rules: s.rules.slice(), n: s.n, last: s.last }; }
};
/* @facts @fold @settings — the shop's settings over a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }

const SETTINGS = defineModule({
  name: 'settings', version: 1, layer: 'core', requires: ['staff'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'the shop\'s settings, field by field, latest wins per field; when a sale counts is a dated list' },
  facts: { 'settings.set': { authority: 'needs:settings', pin: true, validate: vSet, rule: changeNow, doc: 'Settings changed. payload {set: {bizName?, receiptTop?, brandColor?, logo?, taxRate?, taxIncluded?, tipPresets?, slipTips?, partyTips?, targetLaborPct?, openDays?, closedDates?, askCustomer?, saleRule?}}.' } },
  views: { settings: fold }
});

module.exports = { SETTINGS: SETTINGS, fold: fold, AGG: AGG, INC: INC, FIELDS: Object.keys(FIELDS), LOGO_MAX: LOGO_MAX, TAX_MAX: TAX_MAX, PARTY_MAX: PARTY_MAX, partyWhy: partyWhy, partyPart: partyPart };

});
def("modules/ship.js", {"./menu":"modules/menu.js","./checks":"modules/checks.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @facts @order @tax @money @customer — ORDERS THAT ARE SENT (facts/modules/ship.js): where a store sends to, what that costs, and the sales tax of the place it goes to. The store says all of it itself: this program
   knows no tax rates and no carrier's prices. No facts of its own: they are online.js's. The public page works the sums out too, to show them (packs/store/address.js), but the hub's count */
const { text, isCents, only } = require('./menu'), C = require('./checks');
/* every place in the United States the mail goes to: its name, and the first three numbers of its ZIP codes. Without them somebody could pick a neighbor state that has no tax, and the parcel would still arrive by its
   ZIP code. ODD: the few that stand under the numbers of another state, and islands of the Pacific that are not Guam */
const STATES = {}, ODD = { '06390': 'NY', '20588': 'MD', '20598': 'VA', '73960': 'TX', '83414': 'WY', 96799: 'AS', 96939: 'PW', 96940: 'PW', 96941: 'FM', 96942: 'FM', 96943: 'FM', 96944: 'FM', 96950: 'MP', 96951: 'MP', 96952: 'MP', 96960: 'MH', 96970: 'MH' };
('AL Alabama 350-369|AK Alaska 995-999|AZ Arizona 850-865|AR Arkansas 716-729|CA California 900-961|CO Colorado 800-816|CT Connecticut 060-069|DE Delaware 197-199|DC Washington, D.C. 200,202-205,569|FL Florida 320-339,341-349|GA Georgia 300-319,398-399|HI Hawaii 967-968|ID Idaho 832-838|IL Illinois 600-629|IN Indiana 460-479|IA Iowa 500-528|KS Kansas 660-679|KY Kentucky 400-427|LA Louisiana 700-714|ME Maine 039-049|MD Maryland 206-219|MA Massachusetts 010-027,055|MI Michigan 480-499|MN Minnesota 550-567|MS Mississippi 386-397|MO Missouri 630-658|MT Montana 590-599|NE Nebraska 680-693|NV Nevada 889-898|NH New Hampshire 030-038|NJ New Jersey 070-089|NM New Mexico 870-884|NY New York 005,100-149|NC North Carolina 270-289|ND North Dakota 580-588|OH Ohio 430-459|OK Oklahoma 730-732,734-749|OR Oregon 970-979|PA Pennsylvania 150-196|RI Rhode Island 028-029|SC South Carolina 290-299|SD South Dakota 570-577|TN Tennessee 370-385|TX Texas 733,750-799,885|UT Utah 840-847|VT Vermont 050-054,056-059|VA Virginia 201,220-246|WA Washington 980-994|WV West Virginia 247-268|WI Wisconsin 530-549|WY Wyoming 820-831|PR Puerto Rico 006-007,009|VI U.S. Virgin Islands 008|GU Guam 969|AA Armed Forces Americas 340|AE Armed Forces Europe 090-098|AP Armed Forces Pacific 962-966').split('|').forEach(function (s) { const m = /^(\S+) (.+) (\S+)$/.exec(s); STATES[m[1]] = { name: m[2], zips: m[3].split(',').map(function (r) { return r.split('-').map(Number); }) }; });
/* @facts @validate — whether two letters are a place the mail goes to */
const isState = function (v) { return typeof v === 'string' && Object.prototype.hasOwnProperty.call(STATES, v); };
/* what a carrier is called, and what the customer is asked when they want a text about an order that is sent */
const HOWS = ['USPS', 'UPS', 'FedEx', 'DHL'], ASK = 'Text me when my order is on its way. Message and data rates may apply. Reply STOP to stop.', PARTS = ['on', 'cents', 'free', 'within', 'places'];
/* @facts @validate — whether a ZIP code is one, and lies in that state */
function fits(state, zip) { if (!isState(state) || !/^\d{5}(-\d{4})?$/.test(zip)) return false; const n = +zip.slice(0, 3), odd = ODD[zip.slice(0, 5)]; return odd ? odd === state : STATES[state].zips.some(function (r) { return n >= r[0] && n <= (r[1] || r[0]); }); }
/* @facts @validate — the state a ZIP code lies in, or '' */
function stateOf(zip) { return Object.keys(STATES).find(function (s) { return fits(s, zip); }) || ''; }
/* @facts @validate @settings @tax — how a store sends. cents: for one order; free: from so much in goods on, or null for never; within: so many working days until it goes out; places: the states it sends to, each with its
   tax in millionths and whether that state taxes the shipping too (fee), and ZIP codes in them that have a tax of their own */
function vShip(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return 'shipping says how orders are sent'; if (typeof s.on !== 'boolean') return 'on is yes or no'; if (!isCents(s.cents)) return 'the price is whole cents'; if (s.free !== null && !isCents(s.free)) return 'free from is whole cents, or null for never'; if (!Number.isInteger(s.within) || s.within < 1 || s.within > 30) return 'it goes out within 1 to 30 working days';
  if (!Array.isArray(s.places) || s.places.length > 3000) return 'places are a list of up to 3000'; const seen = new Set();
  for (const p of s.places) { if (!p || typeof p !== 'object' || !(isState(p.at) || /^\d{5}$/.test(p.at)) || typeof p.at !== 'string') return 'a place is a state, like AR, or a ZIP code'; if (seen.has(p.at)) return p.at + ' is there twice'; seen.add(p.at); if (!Number.isInteger(p.taxPpm) || p.taxPpm < 0 || p.taxPpm > 250000) return 'the tax of ' + p.at + ' is a rate in millionths, up to a quarter'; if (isState(p.at) ? typeof p.fee !== 'boolean' : p.fee !== undefined) return isState(p.at) ? 'fee says whether ' + p.at + ' taxes the shipping' : 'a ZIP code has only a tax'; const x = only(p, ['at', 'taxPpm', 'fee']); if (x) return x; }
  return s.on && !s.places.some(function (p) { return isState(p.at); }) ? 'say which states you send to' : only(s, PARTS);
}
const WHERE = { to: 60, street: 100, more: 60, city: 60 };
/* @facts @validate @customer — an address as the hub wrote it down. at: the place whose tax counted */
function vTo(t) { if (!t || typeof t !== 'object' || Array.isArray(t)) return 'ship is an address'; for (const k of Object.keys(WHERE)) if (!text(t[k], WHERE[k], k === 'more')) return 'the address is not whole'; if (!fits(t.state, t.zip)) return 'the ZIP code and the state do not fit'; return !(t.at === t.state || t.at === t.zip.slice(0, 5)) ? 'at is its state or its ZIP code' : only(t, ['to', 'street', 'more', 'city', 'state', 'zip', 'at']); }
/* @facts @customer @parse — an address as somebody typed it: {ship} without at, or {why} in words for them. name: who ordered, for a parcel that says no other name */
function typed(a, name) {
  if (!a || typeof a !== 'object' || Array.isArray(a)) return { why: 'The address is missing.' }; const s = function (v) { return typeof v === 'string' ? v.replace(/[\s\p{Cc}\p{Cf}]+/gu, ' ').trim() : ''; }, t = { to: s(a.to) || name, street: s(a.street), more: s(a.more), city: s(a.city), state: s(a.state).toUpperCase(), zip: s(a.zip) };
  if (!t.street) return { why: 'The street and the house number, please.' }; if (!t.city) return { why: 'The city, please.' }; if (Object.keys(WHERE).some(function (k) { return t[k].length > WHERE[k]; })) return { why: 'The address is too long for a label.' }; if (!isState(t.state)) return { why: 'Pick the state.' }; if (!/^\d{5}(-\d{4})?$/.test(t.zip)) return { why: 'The ZIP code has five numbers.' }; return fits(t.state, t.zip) ? { ship: t } : { why: 'That ZIP code is not in ' + STATES[t.state].name + '. Look at both again.' };
}
/* @facts @tax — what counts for an address: {at, taxPpm, fee}, or null when the store does not send there. A ZIP code with a tax of its own goes before its state */
function place(s, state, zip) { const st = fits(state, zip) && s.places.find(function (p) { return p.at === state; }), z = st && s.places.find(function (p) { return p.at === zip.slice(0, 5); }); return !st ? null : { at: z ? z.at : st.at, taxPpm: (z || st).taxPpm, fee: st.fee }; }
/* @facts @money @order — what sending costs. lines: [{cents, qty, more}], each at the price it is sold at; more: what one of it costs besides, because it is large or heavy: that is paid even when sending is free */
function price(s, lines) { let goods = 0, more = 0; lines.forEach(function (x) { goods += x.cents * x.qty; more += (x.more || 0) * x.qty; }); return (s.free !== null && goods >= s.free ? 0 : s.cents) + more; }
/* @facts @validate @order — that it is on its way: with whom, and the number to follow it by */
function vSent(p) { return !text(p.how, 30) ? 'how names who carries it' : typeof p.track !== 'string' || !/^[A-Za-z0-9 -]{0,60}$/.test(p.track) ? 'the tracking number is up to 60 letters and numbers' : p.again !== undefined && p.again !== true ? 'again is true or left out' : only(p, ['order', 'by', 'how', 'track', 'again']); }
/* @report @tax @money — what was sold in a time, by the place whose tax counted, for the forms a state wants: [{at, taxPpm, n, goods, ship, taxed, tax, back: {goods, taxed, tax}}], what was sold in the store (at: '') first. here: it was to be sent there and was fetched in the store after all, so its tax is to be looked at. at '?': a parcel whose order is not known here.
   A sale counts when it was opened, and what came back when it came back, as in the day's report. checks: those of the time; orders: the store's online orders; fee: the item that is the shipping */
function byPlace(checks, orders, fee, from, to) {
  const of = new Map(), rows = new Map(); orders.forEach(function (o) { const c = o.answer && o.answer.ok ? o.answer.check : null; if (o.ship && c) of.set(c, o); }); const row = function (c) { const o = of.get(c.id), at = o ? o.ship.at : c.lines.some(function (x) { return x.item === fee; }) ? '?' : '', here = !!(o && o.out && !o.sent), k = at + ' ' + c.taxPpm + here; if (!rows.has(k)) rows.set(k, { at: at, here: here, taxPpm: c.taxPpm, n: 0, goods: 0, ship: 0, taxed: 0, tax: 0, back: { goods: 0, taxed: 0, tax: 0 } }); return rows.get(k); };
  checks.forEach(function (c) { if (c.openedAt >= from && c.openedAt < to && c.sums.state !== 'gone' && c.lines.some(function (x) { return !x.off; })) { const r = row(c), net = C.nets(c); r.n++; r.tax += c.sums.tax; c.lines.forEach(function (x) { const n = net.get(x.line); if (n === undefined) return; r[x.item === fee ? 'ship' : 'goods'] += n; if (x.taxed) r.taxed += n; }); } c.sums.returns.forEach(function (b) { if (b.at < from || b.at >= to) return; const r = row(c); ['goods', 'taxed', 'tax'].forEach(function (k) { r.back[k] += b[k]; }); }); });
  return Array.from(rows.values()).sort(function (a, b) { return (a.at < b.at ? -1 : a.at > b.at ? 1 : 0) || a.here - b.here || a.taxPpm - b.taxPpm; });
}
module.exports = { byPlace: byPlace, stateOf: stateOf, STATES: STATES, HOWS: HOWS, ASK: ASK, isState: isState, fits: fits, vShip: vShip, vTo: vTo, vSent: vSent, typed: typed, place: place, price: price };

});
def("modules/staff.js", {"./define":"modules/define.js","../core/staff":"core/staff.js","../aggregates/staff":"aggregates/staff.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
/* @facts @module @permission — THE STAFF MODULE: who works here, what each may do and the PIN that proves it is them — the origin shop's
   own staff files (imported, unedited) given this repo's module shape, so the hub judges every person-naming fact by ONE list of people.
   This repo's own file, and a thin one (docs/V2-MODULAR-IMPORT.md Part 3b, rollout step 4). What is the shop's, imported:
     facts/aggregates/staff.js   the facts and their fold: employee.set (field by field, latest wins, never deleted; a PIN only as a salted
                                 hash), staff.roles (what each role may do, set whole), staff.refused, staff.signedIn
     facts/core/staff.js         the rules: roles, can() (the owner always, then the person's own override, then the role's list), PINs
                                 (PBKDF2-SHA256, the same bytes in a browser and in Node), PIN_CHECKED (the facts the hub PIN-checks)
     facts/core/abilities.js     THE BUSINESS'S OWN FILE (yours): the abilities a person may be given and each role's defaults — the first
                                 import brings the origin shop's list as a working start; edit it, no later import writes over it
     facts/hub/pingrant.js       the PIN the hub checks: a signed 30-minute pass for one person on one tablet
   What this file adds is the shop's hub rules in this repo's module shape (the shop keeps them in its own hub/authority.js):
     employee.set   that person (their own PIN, time slip and language only), an owner, or someone holding "employees" — and only an
                    owner makes or changes an owner; the shop always keeps an active owner
     staff.roles    an owner, or someone holding "employees"
     both           with a PIN the hub checked (core/staff.js PIN_CHECKED), as at the shop; and one that a change dated later already
                    decides is admitted and TOLD (staff-outranked, the shop's own words), never silent
     staff.refused, staff.signedIn   any enrolled tablet (the shop's hub admits them from any tablet: they record a gate, never a change)
   A brand-new shop with nobody on staff admits its first fact only if it is its owner (define.js asks firstOk). */
'use strict';
const { defineModule } = require('./define');
const S = require('../core/staff');
const AGG = require('../aggregates/staff');   /* registers employee.set, staff.roles, staff.refused, staff.signedIn */

const SELF_FIELDS = ['pin', 'printSlip', 'lang'];   /* the shop's own list (hub/authority.js): what a person may change about themselves */

/* @facts @permission @employee @owner — employee.set, after self-or:employees passed: owners, a person's own few fields, and never the last active owner */
function employeeRule(p, who, staff) {
  const s = (p.set && typeof p.set === 'object') ? p.set : {}, ks = Object.keys(s), target = staff.byId.get(p.empId) || null;
  if ((s.role === 'owner' || (target && target.role === 'owner')) && !S.isOwner(who)) return 'only an owner makes or changes an owner';
  if (String(p.empId) === String(who.id) && !staff.can(who, 'employees') && ks.some(function (k) { return SELF_FIELDS.indexOf(k) < 0; })) return who.name + ' may change only their own PIN, time slip and language';
  /* the shop always keeps an active owner: its tablets refuse it (core/staff.js employeeSaveCheck) and its fold says so after the fact; here
     the hub refuses it too (stage-2 review: without this nobody could ever make an owner again). A null role or active leaves the field
     as it was (the shop's fold), so only a real other role, or active false, counts */
  if (target && target.role === 'owner' && target.active !== false && ((s.role != null && s.role !== 'owner') || s.active === false)) {
    const others = staff.employees.filter(function (x) { return x.id !== target.id && x.role === 'owner' && x.active !== false; }).length;
    if (!others) return 'the shop must keep an active owner — make someone else an owner first';
  }
  return null;
}
/* @facts @employee — what a brand-new shop's first fact must be: its owner, active (define.js asks before anyone is on staff) */
function firstOk(e) { const s = e && e.type === 'employee.set' && e.payload && e.payload.set; return !!(s && s.role === 'owner' && s.active !== false); }

/* the hub reads the list often (every person-naming fact): the staff facts already read are kept, and only new ones are added. Only the two
   types that change what the judge reads (people and the role lists) are kept: staff.refused and staff.signedIn change neither, and any
   tablet may write them. Skeptic 11/1: with them kept and laid on top, one tablet flooded staff.refused, then sent one staff.signedIn and
   999 facts, and the hub folded every staff fact again for each of them — about 20 s with every tablet waiting. A send's own staff changes
   are folded once per change it adds (the `top` memo), never once per fact judged. */
const CHANGES = { 'employee.set': 1, 'staff.roles': 1 };
const memo = { seen: 0, facts: [], first: null, view: null, n: -1, top: null };
/* @facts @fold @permission — the staff list as the hub judges by it: the shop's fold of its facts so far, with this send's own laid on top */
function staffNow(master, staged) {
  if (master.length < memo.seen || (master.length && memo.first !== master[0])) { memo.seen = 0; memo.facts = []; memo.n = -1; memo.first = master[0] || null; memo.top = null; }
  for (; memo.seen < master.length; memo.seen++) { const m = master[memo.seen]; if (CHANGES[m.type]) memo.facts.push(m); }
  const mine = (staged || []).filter(function (x) { return CHANGES[x.type]; });
  let view;
  if (mine.length) {
    const key = memo.facts.length + '|' + mine.length + '|' + mine[mine.length - 1].id;
    if (!memo.top || memo.top.key !== key) memo.top = { key: key, view: AGG.fold(memo.facts.concat(mine)) };
    view = memo.top.view;
  } else { if (memo.n !== memo.facts.length) { memo.view = AGG.fold(memo.facts); memo.n = memo.facts.length; } view = memo.view; }
  return { byId: view.byId, employees: view.employees, rolePerms: view.rolePerms, isOwner: S.isOwner, can: function (who, right) { return S.can(who, right, view.rolePerms); } };
}

/* @facts @permission @employee @watchdog — a change to a person's PIN, on/off, role or permissions (or the role lists) that a change dated
   later already decides: admitted, and said (the shop's 56c2967f, its words: aggregates/staff.js outrankedAlert, imported). A tablet with its
   clock set ahead could otherwise keep an old PIN in force, or undo a switch-off, with nobody the wiser. The staff facts so far are the ones
   staffNow just read (define.js asks for the staff before it tells); a send re-offering what a restored hub lost (lost > 0) comes back in
   the tablet's order, not the order made, so it is never told as outranked — as at the shop */
function outrankedTell(e, staff, bundle) { return (bundle && bundle.lost > 0) ? null : AGG.outrankedAlert(memo.facts, e, staff); }

/* @fact @permission — the shop's list of facts its hub PIN-checks decides which of these need a pass, so the two can never disagree */
const pinned = function (t) { return S.PIN_CHECKED.indexOf(t) >= 0; };
const STAFF = defineModule({
  name: 'staff', version: 3, layer: 'core',
  facts: {
    'employee.set': { adopt: true, authority: 'self-or:employees', self: 'empId', pin: pinned('employee.set'), rule: employeeRule, tell: outrankedTell },
    'staff.roles': { adopt: true, authority: 'needs:employees', pin: pinned('staff.roles'), tell: outrankedTell },
    'staff.refused': { adopt: true, authority: 'any' },
    'staff.signedIn': { adopt: true, authority: 'any' }
  },
  views: { list: function (facts) { return AGG.fold(facts); } },
  provides: { staff: staffNow, firstOk: firstOk, abilities: function () { return S.ABILITY_KEYS.slice(); } }
});

/* @facts @permission — may this person do this, by a staff fold's role lists (the owner always, then their own override, then the role) */
function can(who, right, view) { return S.can(who, right, view && view.rolePerms); }

module.exports = { STAFF: STAFF, fold: AGG.fold, can: can, isOwner: S.isOwner, rules: S, employeeRule: employeeRule,
  pinRecord: S.pinRecord, pinRecordSync: S.pinRecordSync, empByPin: S.empByPin, pinValid: S.pinValid, pinText: S.pinText, ABILITIES: S.ABILITIES };

});
def("modules/stock.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js","../core/staff":"core/staff.js","./menu":"modules/menu.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
/* @facts @module @inventory — THE KITCHEN'S STOCK: what is on the shelf, what each dish uses, deliveries, counts and waste, as facts every screen reads. This repo's own file. What was
   sold is not written here again: it is read from the checks (facts/modules/checks.js), so a sale and the stock can never tell two stories.

     stock.set     a thing on the shelf, field by field: name, the unit it is counted in, the pack it is bought in, order below (low) and up to (par), who sells it, where it stands
     stock.recipe  what one of a menu item uses; or what a choice on it uses besides (less than nothing: a choice that leaves something out)
     stock.got     a delivery: what came and what it cost. The last price is what a thing costs from then on
     stock.count   somebody counted. From then on that is what there is
     stock.waste   thrown away, dropped, burnt
     stock.undo    a delivery, a count or a waste written down wrong, taken back

   Amounts are whole millionths of a thing's unit, money is whole cents. Food is used when the kitchen gets the order: a line taken off after that, or given away, was still cooked.
   What a thing SHOULD be is the last count, and what came, less what was used and thrown away. What is missing shows at the next count. Setting up and taking back need the "stock" right (a
   manager has it) and a PIN the hub checked; counting, receiving and waste anybody working may write. */
'use strict';
const { defineModule } = require('./define');
const incfold = require('../core/incfold');
const S = require('../core/staff');
const { text, isId, isCents, only } = require('./menu');

const AGG = 'stock', MOST = 1000000000000, DAY = 86400000;
S.addAbility('stock', 'Stock, recipes and deliveries', ['manager']);

/* @facts @validate — a whole number of millionths, from zero up */
function isAmount(v) { return Number.isSafeInteger(v) && v >= 0 && v <= MOST; }
/* @facts @validate — an amount, or null for none given */
function maybe(name) { return function (v) { return v === null || isAmount(v) ? null : name + ' is an amount, or null'; }; }
const FIELDS = {
  name: function (v) { return text(v, 80) ? null : 'the name is 1 to 80 characters'; }, unit: function (v) { return text(v, 20) ? null : 'the unit is a short word, like lb'; },
  pack: function (v) { return v === null || (v && typeof v === 'object' && text(v.name, 30) && isAmount(v.micro) && v.micro > 0 && !only(v, ['name', 'micro'])) ? null : 'a pack is a name and how much is in it'; },
  low: maybe('low'), par: maybe('par'), vendor: function (v) { return text(v, 80, true) ? null : 'the seller is a short name'; }, place: function (v) { return text(v, 40, true) ? null : 'the place is a short name'; },
  gone: function (v) { return typeof v === 'boolean' ? null : 'gone is yes or no'; }
};
/* @facts @validate @inventory — a thing's known parts only, each well formed */
function vSet(p) {
  if (!isId(p.thing)) return 'thing names it'; const s = p.set; if (!s || typeof s !== 'object' || Array.isArray(s) || !Object.keys(s).length) return 'set lists what changed';
  for (const k of Object.keys(s)) { if (!Object.prototype.hasOwnProperty.call(FIELDS, k)) return '"' + k + '" is not part of a thing on the shelf'; const why = FIELDS[k](s[k]); if (why) return why; } return only(p, ['thing', 'set']);
}
/* @facts @validate — a list of 1 (or none) to 300 lines, each naming a thing once, with an amount and what else `more` allows */
function lines(l, least, more, keys) {
  if (!Array.isArray(l) || l.length < least || l.length > 300) return 'the list has ' + least + ' to 300 lines'; const seen = new Set();
  for (const x of l) { if (!x || typeof x !== 'object' || !isId(x.thing) || seen.has(x.thing)) return 'each line names a different thing'; seen.add(x.thing); const why = more(x) || only(x, ['thing', 'micro'].concat(keys)); if (why) return why; } return null;
}
/* @facts @validate @inventory — a recipe: what one uses. Only a choice (mod) may leave something out */
function vRecipe(p) { return !isId(p.item) ? 'item names the dish' : p.mod != null && !text(p.mod, 60) ? 'mod names the choice' : lines(p.uses, 0, function (x) { return isAmount(p.mod ? Math.abs(x.micro) : x.micro) && x.micro !== 0 ? null : 'how much is used'; }, []) || only(p, ['item', 'mod', 'uses']); }
/* @facts @validate @inventory @money — a delivery. `at` is when it came, when that was before a count that had it in it already */
function vGot(p) { return !isId(p.got) ? 'got names the delivery' : !isId(p.by) ? 'by names who' : p.vendor != null && !text(p.vendor, 80, true) ? 'the seller is a short name' : p.bill != null && !text(p.bill, 40, true) ? 'the bill number is short' : p.at != null && !Number.isSafeInteger(p.at) ? 'at is when it came' : lines(p.lines, 1, function (x) { return isAmount(x.micro) && x.micro > 0 && isCents(x.cents) ? null : 'how much came and what it cost'; }, ['cents']) || only(p, ['got', 'by', 'vendor', 'bill', 'at', 'lines']); }
/* @facts @validate @inventory — a count. `at` is when each thing was counted: a count of the whole walk-in is sent when it is done, and the kitchen kept cooking */
function vCount(p) { return !isId(p.count) ? 'count names the count' : !isId(p.by) ? 'by names who' : lines(p.lines, 1, function (x) { return isAmount(x.micro) && (x.at == null || Number.isSafeInteger(x.at)) ? null : 'how much there is'; }, ['at']) || only(p, ['count', 'by', 'lines']); }
/* @facts @validate @inventory — thrown away */
function vWaste(p) { return !isId(p.waste) ? 'waste names it' : !isId(p.by) ? 'by names who' : !text(p.why, 200) ? 'why is a few words' : p.dish != null && !text(p.dish, 100) ? 'dish says which' : lines(p.lines, 1, function (x) { return isAmount(x.micro) && x.micro ? null : 'how much was thrown away'; }, []) || only(p, ['waste', 'by', 'lines', 'why', 'dish']); }

/* @inventory @clock — a time somebody gave for what they write down now: at most a day back (a bill: two weeks), and never still to come */
function back(e, at, far) { return at == null ? e.at : Math.min(e.at, Math.max(e.at - (far || DAY), at)); }
const INC = {
  init: function () { return { things: new Map(), recipes: new Map(), slips: new Map(), undone: new Set(), n: 0 }; },
  /* @fact @fold @inventory — one fact onto the shelf. A delivery, count or waste is a slip; the first under an id stands, and one taken back never counted */
  step: function (s, e) {
    const p = e.payload, slip = function (id, what, more) { if (!s.slips.has(id)) s.slips.set(id, Object.assign({ id: id, what: what, at: e.at, by: p.by }, more)); };
    if (e.type === 'stock.set') { let x = s.things.get(p.thing); if (!x) s.things.set(p.thing, x = { thing: p.thing, name: '', unit: '', pack: null, low: null, par: null, vendor: '', place: '', gone: false }); Object.assign(x, p.set); }
    else if (e.type === 'stock.recipe') { const k = key(p.item, p.mod); if (!s.recipes.has(k)) s.recipes.set(k, []); s.recipes.get(k).push({ at: e.at, uses: p.uses }); s.n++; }
    else if (e.type === 'stock.got') slip(p.got, 'got', { vendor: p.vendor || '', bill: p.bill || '', lines: p.lines.map(function (l) { return { thing: l.thing, micro: l.micro, cents: l.cents, at: back(e, p.at, 14 * DAY) }; }) });
    else if (e.type === 'stock.count') slip(p.count, 'count', { lines: p.lines.map(function (l) { return { thing: l.thing, micro: l.micro, at: back(e, l.at) }; }) });
    else if (e.type === 'stock.waste') slip(p.waste, 'waste', { why: p.why, dish: p.dish || '', lines: p.lines });
    else if (e.type === 'stock.undo') s.undone.add(p.what);
  },
  /* @facts @fold @inventory — byId and things (on the shelf now, by place and name), the slips that stand (oldest first), and the recipes */
  view: function (s) {
    const things = Array.from(s.things.values()).filter(function (x) { return !x.gone && x.name; }).sort(function (a, b) { const x = a.place + '\u0000' + a.name, y = b.place + '\u0000' + b.name; return x < y ? -1 : x > y ? 1 : 0; });
    return { byId: s.things, things: things, slips: Array.from(s.slips.values()).filter(function (x) { return !s.undone.has(x.id); }).sort(function (a, b) { return a.at - b.at || (a.id < b.id ? -1 : 1); }), all: s.slips, recipes: s.recipes, edition: s.n };
  }
};
/* @facts @fold @inventory — the stock over a set of facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @inventory — the name a recipe is kept under: a dish, or a choice on it */
function key(item, mod) { return JSON.stringify([item, mod || '']); }

/* ---------- the hub's own look before it takes a fact ---------- */
const seen = new WeakMap();
/* @facts @hub @inventory — the ids of slips the hub holds, read once and then only what is new, with this send's earlier ones */
function slips(held) { let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, ids: new Set() }); const id = function (e) { return e.type === 'stock.got' ? e.payload.got : e.type === 'stock.count' ? e.payload.count : e.type === 'stock.waste' ? e.payload.waste : null; }; for (; b.n < held.master.length; b.n++) { const x = id(held.master[b.n]); if (x) b.ids.add(x); } return { has: function (x) { return b.ids.has(x) || held.staged.some(function (e) { return id(e) === x; }); } }; }
/* @facts @hub @inventory — a slip's id is new */
function fresh(k) { return function (p, who, staff, e, held) { return slips(held).has(p[k]) ? 'that is written down already' : null; }; }

/* ---------- sums: nothing here is a fact ---------- */
/* @inventory @catalog — what one of a dish uses with these choices, by the recipes in force then: Map thing → millionths, never less than none */
function uses(view, item, mods, at) {
  const out = new Map(), put = function (k) { const l = view.recipes.get(k); if (!l) return; let r = l[0]; if (at != null) for (let i = 1; i < l.length && l[i].at <= at; i++) r = l[i]; else r = l[l.length - 1]; r.uses.forEach(function (u) { out.set(u.thing, (out.get(u.thing) || 0) + u.micro); }); };
  put(key(item)); (mods || []).forEach(function (m) { put(key(item, m)); }); out.forEach(function (n, k) { if (n <= 0) out.delete(k); }); return out;
}
const kept = new WeakMap();
/* @inventory @order — what a check used and when: every line the kitchen got. Worked out once for a check as it stands and the recipes as they are */
function used(view, c) {
  const k = kept.get(c); if (k && k.n === view.edition && k.r === view.recipes) return k.l; const l = [];
  c.lines.forEach(function (x) { if (!x.sentAt) return; uses(view, x.item, x.mods.map(function (m) { return m.name; }), x.sentAt).forEach(function (n, thing) { l.push({ thing: thing, at: x.sentAt, micro: n * x.qty }); }); }); kept.set(c, { n: view.edition, r: view.recipes, l: l }); return l;
}
/* @inventory @report @money — every thing's story, move by move. Map thing → {on: what there should be (null: not known), counted, cost: {cents, micro} or null, and for the time asked:
   got, gotCents, used, usedCents, waste, wasteCents, off (found at counts less what there should have been: below none is missing), offCents}. Cents here are not rounded: round a sum once.
   o1.cut: a cut (facts/modules/past.js) to begin from, for the sales before it are put away; o1.end: nothing from then on */
function story(view, checks, from, to, o1) {
  const cut = o1 && o1.cut || null, end = o1 && o1.end || Infinity, moves = new Map(), price = new Map(), add = function (thing, m) { if (m.k === 'got' && m.cents) { const p = price.get(thing); if (!p || m.at < p.at) price.set(thing, m); } if (m.at >= end || (cut && m.at < cut.at)) return; if (!moves.has(thing)) moves.set(thing, []); moves.get(thing).push(m); };
  view.slips.forEach(function (s) { s.lines.forEach(function (l) { add(l.thing, { at: l.at || s.at, k: s.what, micro: l.micro, cents: l.cents }); }); }); checks.forEach(function (c) { used(view, c).forEach(function (u) { add(u.thing, { at: u.at, k: 'use', micro: u.micro }); }); });
  const rank = { got: 0, use: 1, waste: 2, count: 3 }, out = new Map(); view.things.concat(cut ? Array.from(cut.shelf.keys(), function (k) { return { thing: k }; }) : []).forEach(function (t) { if (!moves.has(t.thing)) moves.set(t.thing, []); });
  moves.forEach(function (l, thing) {
    const o = { on: null, counted: 0, cost: null, got: 0, gotCents: 0, used: 0, usedCents: 0, waste: 0, wasteCents: 0, off: 0, offCents: 0 }; l.sort(function (a, b) { return a.at - b.at || rank[a.k] - rank[b.k]; });
    const first = price.get(thing); if (first) o.cost = { cents: first.cents, micro: first.micro }; const b = cut && cut.shelf.get(thing); if (b) { o.on = b.on; o.counted = b.counted; if (b.cost) o.cost = b.cost; }
    l.forEach(function (m) {
      const now = m.at >= (from == null ? -Infinity : from) && m.at < (to == null ? Infinity : to); if (m.k === 'got' && m.cents) o.cost = { cents: m.cents, micro: m.micro }; const worth = function (n) { return o.cost ? n * o.cost.cents / o.cost.micro : 0; };
      if (m.k === 'count') { if (now && o.counted) { o.off += m.micro - o.on; o.offCents += worth(m.micro - o.on); } o.on = m.micro; o.counted = m.at; return; }
      if (m.k === 'got') { o.on = (o.on || 0) + m.micro; if (now) { o.got += m.micro; o.gotCents += m.cents; } return; } if (o.on !== null) o.on -= m.micro; if (now) { const k = m.k === 'use' ? 'used' : 'waste'; o[k] += m.micro; o[k + 'Cents'] += worth(m.micro); }
    }); out.set(thing, o);
  }); return out;
}
/* @inventory @supplies — what to order: everything at or under its low mark, up to par, in whole packs when it is bought in packs. need 0: nobody said up to how much. [{thing, on, need, packs}] */
function order(view, st) { return view.things.filter(function (t) { const s = st.get(t.thing); return t.low !== null && s.on !== null && s.on <= t.low; }).map(function (t) { const s = st.get(t.thing), need = Math.max(0, (t.par === null ? t.low : t.par) - Math.max(0, s.on)); return { thing: t, on: s.on, need: need, packs: t.pack ? Math.max(1, Math.ceil(need / t.pack.micro)) : null }; }); }
/* @inventory @catalog @money — what one of a dish costs to make, in whole cents; unknown: the things in it nobody has a price for yet; none: there is no recipe */
function dish(view, st, item, mods) { const u = uses(view, item, mods); let cents = 0; const unknown = []; u.forEach(function (n, thing) { const s = st.get(thing); if (s && s.cost) cents += n * s.cost.cents / s.cost.micro; else unknown.push(thing); }); return { cents: Math.round(cents), unknown: unknown, none: !u.size }; }
/* @inventory @catalog — how many of a dish what is on the shelf should be enough for, or null when it is not known */
function enough(view, st, item) { const u = uses(view, item), l = []; u.forEach(function (n, thing) { const s = st.get(thing), t = view.byId.get(thing); if (s && s.on !== null && t && !t.gone) l.push(Math.max(0, Math.floor(s.on / n))); }); return l.length ? Math.min.apply(null, l) : null; }

const boss = { authority: 'needs:stock', pin: true }, by = { authority: 'self', self: 'by', late: true };   /* late: counted with no connection, and marked as left meanwhile: it was counted all the same */
const STOCK = defineModule({
  name: 'stock', version: 1, layer: 'operations', requires: ['staff'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'the kitchen\'s stock: things, recipes, deliveries, counts and waste' },
  facts: {
    'stock.set': Object.assign({ validate: vSet, doc: 'A thing on the shelf added or changed. payload {thing, set: {name?, unit?, pack?, low?, par?, vendor?, place?, gone?}}.' }, boss),
    'stock.recipe': Object.assign({ validate: vRecipe, doc: 'What a dish, or a choice on it, uses. payload {item, mod?, uses: [{thing, micro}]}.' }, boss),
    'stock.undo': Object.assign({ validate: function (p) { return isId(p.what) ? only(p, ['what']) : 'what names the slip'; }, rule: function (p, who, staff, e, held) { return slips(held).has(p.what) ? null : 'there is no such slip'; }, doc: 'A delivery, count or waste taken back. payload {what}.' }, boss),
    'stock.got': Object.assign({ validate: vGot, rule: fresh('got'), doc: 'A delivery. payload {got, by, vendor?, bill?, at?, lines: [{thing, micro, cents}]}.' }, by),
    'stock.count': Object.assign({ validate: vCount, rule: fresh('count'), doc: 'A count. payload {count, by, lines: [{thing, micro, at?}]}.' }, by),
    'stock.waste': Object.assign({ validate: vWaste, rule: fresh('waste'), doc: 'Thrown away. payload {waste, by, lines: [{thing, micro}], why, dish?}.' }, by)
  },
  views: { stock: fold }
});

module.exports = { STOCK: STOCK, fold: fold, AGG: AGG, key: key, uses: uses, used: used, story: story, order: order, dish: dish, enough: enough };

});
def("modules/till.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js","../core/hlc":"core/hlc.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @facts @module @money — THE CASH DRAWERS: what was put in at the start, what went in or out for another reason, and what was counted at the end (facts/modules/till.js). The cash guests paid is
   never written here: it is on the checks, by the register that took it, so what should be in a drawer is worked out and cannot be typed wrong.

     till.open    a drawer begins: which register it stands at, and the money put in it
     till.move    money in or out that no guest paid: change from the bank, a supplier paid in cash
     till.close   it was counted. Whoever counts is not shown what it should be before they have written what it is

   What belongs to a drawer goes by the order things were written in (hlc), which only ever goes forward, and never by the clock on the wall: turning a clock back hides nothing. */
const { defineModule } = require('./define'), incfold = require('../core/incfold'), hlc = require('../core/hlc');
const AGG = 'till';
/* @facts @validate — the small checks every fact here needs */
const isId = function (v) { return typeof v === 'string' && /^[\w-]{1,64}$/.test(v); }, isCents = function (v) { return Number.isSafeInteger(v) && v >= 0 && v <= 1e9; }, text = function (v, max, empty) { return typeof v === 'string' && v.length <= max && (empty || v.trim().length > 0); };
/* @facts @validate — a payload with only these fields, each right */
function shape(checks) { return function (p) { if (!p || typeof p !== 'object' || Array.isArray(p)) return 'the payload is an object'; for (const k of Object.keys(checks)) { const no = checks[k](p[k]); if (no) return no; } const x = Object.keys(p).find(function (k) { return !checks[k]; }); return x ? 'nobody knows what ' + x + ' is' : null; }; }
/* @facts @validate — an id, and whole cents, as words when they are not */
const id = function (v) { return isId(v) ? null : 'an id names it'; }, cents = function (v) { return isCents(v) ? null : 'it is whole cents'; };
const INC = {
  init: function () { return { tills: new Map(), n: 0 }; },
  /* @facts @fold @money — one fact onto its drawer. The first opening and the first count stand */
  step: function (s, e) { const p = e.payload, t = s.tills.get(p.till); if (e.type === 'till.open') { if (!t) s.tills.set(p.till, { till: p.till, at: p.at, cents: p.cents, by: p.by, from: e.at, h: e.hlc, moves: [], to: 0, end: null, counted: null, closedBy: null, note: '' }); } else if (t && !t.end && e.type === 'till.move') { if (!t.moves.some(function (m) { return m.move === p.move; })) t.moves.push({ move: p.move, cents: p.cents, out: p.out, why: p.why, by: String(e.actor), at: e.at }); } else if (t && !t.end) { t.to = e.at; t.end = e.hlc; t.counted = p.counted; t.closedBy = p.by; t.note = p.note || ''; } s.n++; },
  view: function (s) { const l = Array.from(s.tills.values()); return { tills: l, byId: s.tills, open: l.filter(function (t) { return !t.end; }), n: s.n }; }
};
/* @facts @fold @money — the drawers from their facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @facts @money — whether something written then, at that register, belongs to a drawer */
function inside(t, x) { return x.on === t.at && hlc.compare(x.h, t.h) >= 0 && (!t.end || hlc.compare(x.h, t.end) < 0); }
/* @facts @money — every time cash went in or out of a drawer for a check: {kind, cents, on, h, at, by}. A tip written in later counts when and where it was written */
function cash(c) { const out = []; c.pays.forEach(function (p) { if (p.how !== 'cash') return; out.push({ kind: 'sales', cents: p.cents, on: p.on, h: p.h, at: p.at, by: p.by }); p.tips.forEach(function (x) { if (x.cents) out.push(Object.assign({ kind: 'tips' }, x)); }); c.refunds.forEach(function (r) { if (r.pay === p.pay) out.push({ kind: 'back', cents: -(r.cents + r.tip), on: r.on, h: r.h, at: r.at, by: r.by }); }); }); return out; }
/* @facts @money @report — what should be in a drawer: {start, sales, tips, back, moved, should, off}. off: what was counted less what should be there, null before it was counted. checks: the
   checks view */
function sums(t, checks) {
  const o = { start: t.cents, sales: 0, tips: 0, back: 0, moved: 0, should: 0, off: null }; checks.checks.forEach(function (c) { if (c.pays.length) cash(c).forEach(function (x) { if (inside(t, x)) o[x.kind] += x.kind === 'back' ? -x.cents : x.cents; }); });
  t.moves.forEach(function (m) { o.moved += m.out ? -m.cents : m.cents; }); o.should = o.start + o.sales + o.tips - o.back + o.moved; if (t.counted !== null) o.off = t.counted - o.should; return o;
}
/* @facts @money @report — the cash of a time that went in or out where no drawer was begun, by register: [{at, cents, by: [ids]}]. With the drawers it adds up to all the cash there was */
function loose(view, checks, from, to) {
  const by = new Map(), out = new Map(); view.tills.forEach(function (t) { by.set(t.at, (by.get(t.at) || []).concat(t)); });
  checks.checks.forEach(function (c) { if (c.pays.length) cash(c).forEach(function (x) { if (x.h.t < from || x.h.t >= to || (by.get(x.on) || []).some(function (t) { return inside(t, x); })) return; const o = out.get(x.on) || { at: x.on, cents: 0, by: [] }; o.cents += x.cents; if (o.by.indexOf(x.by) < 0) o.by.push(x.by); out.set(x.on, o); }); }); return Array.from(out.values()).filter(function (o) { return o.cents; });
}
const seen = new WeakMap();
/* @facts @hub @money — the drawers the hub knows, with this send's own facts on top. What was read once is not read again. A refused fact is sent again by its register, so a rule here must refuse
   it for good: an opening made while another drawer stood open stays refused after that one was counted */
function known(held) { const ours = function (e) { return e.aggregate === AGG; }; let b = seen.get(held.master); if (!b || held.master.length < b.n) seen.set(held.master, b = { n: 0, l: [] }); for (; b.n < held.master.length; b.n++) if (ours(held.master[b.n])) b.l.push(held.master[b.n]); return fold(b.l.concat(held.staged.filter(ours))); }
const own = { authority: 'self', self: 'by', late: true };
const TILL = defineModule({
  name: 'till', version: 1, layer: 'operations', requires: ['staff', 'checks'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'cash drawers: what was put in, moved and counted' },
  facts: {
    'till.open': Object.assign({ validate: shape({ till: id, by: id, at: function (v) { return text(v, 80) ? null : 'at is the register it stands at'; }, cents: cents }), rule: function (p, who, staff, e, held) { const v = known(held); return v.byId.has(p.till) ? 'that drawer was begun already' : p.at !== e.station ? 'a drawer is begun at its own register' : v.tills.some(function (t) { return t.at === p.at && (!t.end || hlc.compare(t.end, e.hlc) > 0); }) ? 'this register had a drawer that was not counted yet. Count it first' : null; }, doc: 'A drawer begins. payload {till, by, at, cents}.' }, own),
    'till.move': { authority: 'needs:drawer', pin: true, validate: shape({ till: id, move: id, cents: function (v) { return isCents(v) && v ? null : 'how much is whole cents'; }, out: function (v) { return typeof v === 'boolean' ? null : 'out is yes or no'; }, why: function (v) { return text(v, 200) ? null : 'say why'; } }), rule: function (p, who, staff, e, held) { const t = known(held).byId.get(p.till); return !t ? 'there is no such drawer' : t.end && hlc.compare(e.hlc, t.end) > 0 ? 'that drawer was counted already' : null; }, doc: 'Money in or out that no guest paid. payload {till, move, cents, out, why}. Who: the person whose PIN it was.' },
    'till.close': Object.assign({ validate: shape({ till: id, by: id, counted: cents, note: function (v) { return v == null || text(v, 200, true) ? null : 'the note is short'; } }), rule: function (p, who, staff, e, held) { const t = known(held).byId.get(p.till); return !t ? 'there is no such drawer' : t.end ? 'that drawer was counted already' : t.at !== e.station && !staff.isOwner(who) && !staff.can(who, 'drawer') ? 'that drawer stands at another register: a manager counts it' : null; }, doc: 'A drawer was counted. payload {till, by, counted, note?}.' }, own)
  }
});
module.exports = { TILL: TILL, fold: fold, AGG: AGG, sums: sums, loose: loose };

});
def("modules/timeclock.js", {"./define":"modules/define.js","../aggregates/timeclock":"aggregates/timeclock.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
/* @facts @module @timeclock — THE TIME CLOCK MODULE: clock-ins and clock-outs every station shares, breaks, and the corrections a
   manager makes, as facts (docs/V2-MODULAR-IMPORT.md, Part 3's worked example). This repo's own file.
   What comes from the engine: the clock.* types and their fold (facts/aggregates/timeclock.js, imported) — which clock-out closes which
   shift, orphans kept visible, a real punch always outranking an automatic close, both sides of a genuine dispute kept. This module
   ADOPTS those types and gives each its authority:
     clock.in, clock.out            the person themselves, an owner, or someone with "payroll" — and NO PIN check by the hub: nobody is
                                    ever kept off the clock because the internet is down
     clock.edit, clock.void, clock.manual   "payroll" (or an owner) AND a PIN the hub checked (facts/modules/pingrant.js)
     clock.autoclose                the hub only
   What Custom POS adds: unpaid breaks (break.start / break.end, the same authority as a punch), the wage a clock-in already written
   carries (no tablet writes one since 11/1 — wageRule; a shift with none reads null, so the person's wage applies), and a COMPAT PROJECTION: punches(facts, staff) rebuilds DB.punches' exact shape from the facts, so the
   existing tip-pool, labor-cost and report code reads shared punches without being rewritten first. */
'use strict';
const { defineModule } = require('./define');
const TC = require('../aggregates/timeclock');

/* @fact @validate — a real moment in milliseconds */
const isMs = function (v) { return typeof v === 'number' && Number.isFinite(v) && v > 0; };
/* @facts @timeclock — why a break fact is malformed, or null */
function vBreak(p) { if (typeof p.empId !== 'string' || !p.empId) return 'empId names the person'; if (typeof p.shiftId !== 'string' || !p.shiftId) return 'a break names its shift'; return isMs(p.at) ? null : 'at is a real time'; }
/* @facts @fold @timeclock — breaks by shift: { byShift: { shiftId: [{start, end|null}] } }; an end closes that shift's open break; a fix
   puts what somebody with the payroll right says in the place of all of them. said: the end was only told later, and when */
function foldBreaks(evs) {
  /* stage-2 review: a plain {} let a fact naming shift "constructor" break every device's fold for good (facts are forever); a map with no
     prototype cannot be poisoned. The facts go in the order they were made (their hybrid clock), not by the time a tablet wrote in them,
     and an end written a moment before its start (a skewed tablet) closes the break at its start instead of leaving it open forever. */
  const byShift = Object.create(null), at = function (e) { return e.hlc ? [e.hlc.t || 0, e.hlc.c || 0] : [e.payload.at, 0]; };
  evs.slice().sort(function (a, b) { const x = at(a), y = at(b); return (x[0] - y[0]) || (x[1] - y[1]) || String(a.id).localeCompare(String(b.id)); }).forEach(function (e) {
    if (e.type !== 'break.start' && e.type !== 'break.end' && e.type !== 'break.fix') return;
    const p = e.payload, list = byShift[p.shiftId] = byShift[p.shiftId] || [];
    if (e.type === 'break.fix') byShift[p.shiftId] = p.breaks.map(function (b) { return { start: b.start, end: b.end }; });
    else if (e.type === 'break.start') { if (!list.some(function (b) { return b.end == null; })) list.push({ start: p.at, end: null }); }
    else if (e.type === 'break.end') { const open = list.filter(function (b) { return b.end == null; })[0]; if (open) { open.end = Math.max(p.at, open.start); if (e.at - p.at > 600000) open.said = e.at; } }
  });
  return { byShift: byShift };
}
/* a shift id a break may name: an event id (station/…), as every clock-in's is — judged on NEW facts only (law 1). The station part is the
   hub's own rule for a station name (any text but "/", 1 to 64 characters): skeptic 11/1 found a device the hub enrolled as "Front Counter"
   could clock in and out but never start a break, because this allowed no space */
const SHIFT_ID = /^[^/]{1,64}\/[A-Za-z0-9_.:-]{1,128}$/;
/* @facts @timeclock — a new break must name a real-looking shift id */
function admitBreak(p) { return SHIFT_ID.test(String(p.shiftId)) ? null : 'a break names its shift by the clock-in\'s id'; }
/* @facts @timeclock @payroll — a wage on a clock-in is a pay figure, and a clock-in is never PIN-checked (nobody is kept off the clock), so
   no tablet writes one: the person's wage from setup applies, as the app has sent none since the stage-2 review. Skeptic 11/1: a lost
   tablet's key could put any wage on a punch by naming the owner, while the same figure as a rate (employee.set) needs "employees" and
   the owner's PIN checked by the hub. A punch the hub writes itself is not judged here. */
function wageRule(p) { return p.wage != null ? 'a clock-in carries no wage from a tablet — a pay rate is set on the person (employee.set), with a PIN the hub checked' : null; }

/* @facts @timeclock — local HH:MM, as the clock station shows the wall clock */
function hm(ms) { return new Date(ms).toTimeString().slice(0, 5); }
/* @facts @timeclock @payroll — DB.punches' exact shape from the facts: [{staffId, name, in, inTs, out, outTs, breaks:[{start,startTs,end,endTs}], wage}].
   staff: { byId } (the staff module's list) for names; a voided shift never pays, so it is left out, as DB.punches never held one.
   ids (optional, rollout step 5): a Map this fills with each punch → its shift's id (the clock-in fact's), for the clock kit's adapter
   (pos.html clockKitFor), which names the shift a clock-out or a break belongs to; the punch itself keeps DB.punches' exact shape. */
function punches(facts, staff, ids) {
  const clock = facts.filter(function (e) { return /^clock\./.test(e.type); });
  const view = TC.fold(clock), src = new Map(); clock.forEach(function (e) { if (e.type === 'clock.in' || e.type === 'clock.manual') src.set(e.id, e); });
  /* a break names the clock-in its tablet saw open; a second clock-in from a tablet that had not yet seen the first is an extra tap of the
     same shift (the engine's fold, extraIns), so each break is folded under the shift its clock-in belongs to — skeptic 11/1: a break named
     after the extra tap vanished from the punches and was paid as worked time (a start and its end may name different taps) */
  const shiftOf = new Map(); (view.shifts || []).forEach(function (s) { shiftOf.set(s.id, s.id); (s.extraIns || []).forEach(function (t) { if (t && t.id) shiftOf.set(t.id, s.id); }); });
  const brk = foldBreaks(facts.filter(function (e) { return /^break\./.test(e.type); }).map(function (e) {
    const to = shiftOf.get(e.payload.shiftId); return (to && to !== e.payload.shiftId) ? Object.assign({}, e, { payload: Object.assign({}, e.payload, { shiftId: to }) }) : e; }));
  const byId = (staff && staff.byId) || new Map();
  /* a very long shift: what the person said about when they left goes with their clock-out; a change made for them says who, why and what it was before, and whether they signed it (a change without a reason is from before this, and reads as it always did) */
  const said = new Map(), edits = new Map(), signed = new Map(), owner = new Map(), outs = new Map(); (view.shifts || []).forEach(function (s) { owner.set(s.id, String(s.empId)); });
  facts.forEach(function (e) { const p = e.payload, sid = p.shiftId && (shiftOf.get(p.shiftId) || p.shiftId); if (e.type === 'clock.out') outs.set(e.id, e); if (sid && owner.get(sid) !== String(p.empId)) return;   /* a fact that names somebody else than whose shift it is says nothing about it */
    if (e.type === 'clock.out' && p.said && sid) said.set(sid, p.said); else if (e.type === 'clock.edit' && typeof p.why === 'string') edits.set(sid, e); else if (e.type === 'hours.signed') signed.set(p.edit + '|' + p.empId, p); });
  return (view.shifts || []).filter(function (s) { return s.status !== 'void' && !s.voided; }).map(function (s) {
    /* the wage written at punch time; none written is null (not 0), so pos.html falls back to the person's wage as DB.punches always did — a 0 would cost the shift nothing (10/31: the history fixture caught a manual shift costed at $0) */
    const who = byId.get(String(s.empId)), from = src.get(s.id), wage = from && typeof from.payload.wage === 'number' ? from.payload.wage : null;
    const out = s.out != null ? s.out : null;
    /* a break ends no later than its shift: a closed shift with a break never ended would count as on break until NOW, and pos.html's
       paid time (clocked minus breaks, floored at 0) would fall to nothing (stage-2 review) */
    const cap = function (t) { return out != null ? Math.min(t, out) : t; };
    const row = { staffId: s.empId, name: who ? who.name : String(s.empId), in: hm(s.in), inTs: s.in, out: out != null ? hm(out) : null, outTs: out,
      breaks: (brk.byShift[s.id] || []).map(function (b) { const st = cap(b.start), en = b.end != null ? cap(b.end) : (out != null ? out : null); return { start: hm(st), startTs: st, end: en != null ? hm(en) : null, endTs: en }; }), wage: wage };
    if (said.has(s.id)) row.said = said.get(s.id);
    /* any clock-out that says, or was written, more than fourteen hours after they came keeps the shift on the list, whichever one counts now */
    if (s.closes.some(function (c) { const o = outs.get(c.id), end = o ? Math.max(o.payload.at, o.at || 0) : 0; return o && (s.in >= HOURS_FROM || o.payload.at >= HOURS_FROM) && end - s.in > LONG_SHIFT; })) row.long = true;
    const fx = edits.get(s.id); if (fx) { const by = byId.get(String(fx.actor)), sg = signed.get(fx.id + '|' + s.empId), own = s.closes.filter(function (c) { return c.kind !== 'edit'; }).pop();
      row.fix = { id: fx.id, by: by ? by.name : String(fx.actor), why: String(fx.payload.why || ''), ts: fx.at, in: from ? (from.payload.at != null ? from.payload.at : from.payload.in) : s.in, out: own ? own.at : null }; if (sg) { row.fix.ok = !!sg.ok; if (sg.note) row.fix.note = sg.note; } }
    if (ids) ids.set(row, s.id);
    return row;
  }).sort(function (a, b) { return a.inTs - b.inTs; });
}
/* the rule for very long shifts starts with the version that brought it: a shift that had ended before then keeps its hours and its pay. The page has the same two numbers */
const LONG_SHIFT = 14 * 3600000, HOURS_FROM = Date.UTC(2026, 11, 20);
/* @facts @timeclock — the open shift of a person (its id is the clock.in fact's), or null */
function openShift(facts, empId) { return TC.openShiftId(TC.fold(facts.filter(function (e) { return /^clock\./.test(e.type); })), empId); }

/* @facts @timeclock @payroll @permission — nobody puts right their own hours: somebody else with the payroll right does. Only an owner, who has nobody above them, may */
function notOwn(p, who) { return who && String(who.id) === String(p.empId) && who.role !== 'owner' ? who.name + ' cannot change their own hours: somebody else who does payroll has to' : null; }
/* @facts @timeclock @payroll @validate — the worker's answer to a change of their hours: which change, right or not, and their words */
function vSigned(p) { if (typeof p.empId !== 'string' || !p.empId) return 'empId names the person'; if (typeof p.edit !== 'string' || !p.edit || p.edit.length > 200) return 'edit names the change'; if (typeof p.ok !== 'boolean') return 'ok is yes or no'; return p.note == null || (typeof p.note === 'string' && p.note.length <= 300) ? null : 'the note is up to 300 characters'; }
/* @facts @timeclock @payroll @permission — a change of somebody's hours: never one's own, and it says why, because the worker is shown it */
function changeRule(p, who) { return notOwn(p, who) || (typeof p.why === 'string' && p.why.trim() && p.why.length <= 300 ? null : 'a change of hours says why, in up to 300 characters'); }
/* @facts @timeclock @payroll @validate — the breaks of one shift as they were: up to 20, one after the other, and why they are changed */
function vFix(p) {
  if (typeof p.empId !== 'string' || !p.empId) return 'empId names the person'; if (typeof p.shiftId !== 'string' || !p.shiftId) return 'a break names its shift'; if (typeof p.why !== 'string' || !p.why.trim() || p.why.length > 300) return 'a change of hours says why, in up to 300 characters';
  if (!Array.isArray(p.breaks) || p.breaks.length > 20) return 'breaks lists up to 20'; let till = 0; return p.breaks.every(function (b) { const ok = b && isMs(b.start) && isMs(b.end) && b.start >= till && b.end > b.start; till = b && b.end; return ok; }) ? null : 'each break has a start and an end after it, and they do not overlap';
}
/* @facts @timeclock — whose shift a break or a change is for, as the hub knows it: a person's id, or null while it has not heard of that clock-in */
function shiftOwner(id, held) { const s = held.staged.concat(held.master).find(function (x) { return x.id === id && (x.type === 'clock.in' || x.type === 'clock.manual'); }); return s ? String(s.payload.empId) : null; }
/* @facts @timeclock @permission — a break is on one's own shift. One the hub has not heard of yet blocks nobody */
function breakRule(p, who, staff, e, held) { const o = shiftOwner(p.shiftId, held); return o !== null && o !== String(p.empId) ? 'that is not a shift of theirs' : timeRule(p, who, staff, e, held); }
/* @facts @payroll @validate — what somebody earns an hour from a moment on, in whole cents */
function vRate(p) { return typeof p.empId !== 'string' || !p.empId ? 'empId names the person' : !Number.isInteger(p.cents) || p.cents < 0 || p.cents > 100000 ? 'cents is whole cents an hour, up to 1000 dollars' : isMs(p.from) ? null : 'from is a real time'; }
/* @facts @payroll @permission — not one's own, and not from a day still to come: until then the old one would be gone already */
function rateRule(p, who, staff, e) { return notOwn(p, who) || (p.from > Math.max(e.at || 0, (e.hlc && e.hlc.t) || 0) + AHEAD ? 'a rate counts from today or from a day before' : null); }
/* @facts @payroll @fold — everybody's rate over time: Map person → [{from, cents}], in order. Each new word on it, a person's own record (employee.set) or a rate with its day (pay.rate), counts from its
   moment on, in the place of all that was said for after it. The first one holds for all before it too. So a raise changes nothing that was worked already, and a slip is put right by saying from which day */
function rates(facts) {
  const m = new Map(); facts.filter(function (e) { return e.type === 'pay.rate' || (e.type === 'employee.set' && e.payload.set && 'rate' in e.payload.set); }).sort(function (a, b) { return a.hlc.t - b.hlc.t || a.hlc.c - b.hlc.c || (a.id < b.id ? -1 : 1); }).forEach(function (e) {
    const p = e.payload, set = e.type === 'employee.set', from = set ? e.at : p.from, cents = set ? Math.round((+p.set.rate || 0) * 100) : p.cents; const l = m.get(p.empId); m.set(p.empId, l ? l.filter(function (x) { return x.from < from; }).concat([{ from: from, cents: cents }]) : [{ from: 0, cents: cents }]); }); return m;
}
/* @facts @payroll — the rate that held at a moment, in cents; 0 when none was ever set */
function rateAt(list, at) { let r = null; (list || []).forEach(function (x) { if (x.from <= at) r = x; }); return r ? r.cents : 0; }
/* @facts @timeclock @payroll @permission — never on one's own shift, whoever the fact says it is about: the hub looks up whose shift that is */
function fixRule(p, who, staff, e, held) { const own = notOwn(p, who); if (own) return own; return shiftOwner(p.shiftId, held) === String(p.empId) ? null : 'that is not a shift of theirs'; }
const AHEAD = 5 * 60000;
/* @facts @timeclock @payroll @permission — the time on a punch: never later than the moment it was written, and somebody who has left punches only for work before that */
function timeRule(p, who, staff, e, held) {
  const at = p.at != null ? p.at : e.type === 'clock.in' ? p.in : p.out, wrote = Math.max(e.at || 0, (e.hlc && e.hlc.t) || 0); if (typeof at !== 'number') return null; if (at > wrote + AHEAD) return 'a punch is never for a time still to come'; if (!who || who.active !== false) return null;
  let left = 0; held.master.concat(held.staged).forEach(function (x) { if (x.type === 'employee.set' && x.payload.empId === who.id && x.payload.set && x.payload.set.active != null) left = x.payload.set.active ? Infinity : x.at; }); return at <= left ? null : who.name + ' does not work here any more';
}
const PUNCH = { authority: 'self-or:payroll', self: 'empId', late: true };   /* late: hours worked with no connection still count when the person was marked as left in between */
const FIX = { authority: 'needs:payroll', self: 'empId', pin: true, rule: notOwn };
const TIMECLOCK = defineModule({
  name: 'timeclock', version: 1, layer: 'operations', requires: ['staff'],
  aggregate: { name: 'breaks', fold: foldBreaks, doc: 'unpaid breaks inside a shift (Custom POS\'s; the engine\'s clock has none)' },
  facts: {
    'clock.in': Object.assign({ adopt: true, rule: function (p, who, staff, e, held) { return wageRule(p) || timeRule(p, who, staff, e, held); } }, PUNCH), 'clock.out': Object.assign({ adopt: true, rule: timeRule }, PUNCH),
    'clock.edit': Object.assign({ adopt: true }, FIX, { rule: changeRule }), 'clock.void': Object.assign({ adopt: true }, FIX), 'clock.manual': Object.assign({ adopt: true }, FIX),
    'clock.autoclose': { adopt: true, authority: 'hub-only' },
    'hours.signed': { authority: 'self', self: 'empId', validate: vSigned, doc: 'A worker signs a change of their hours, or says it is wrong. payload {empId, edit, ok, note?}' },
    'break.fix': { authority: 'needs:payroll', self: 'empId', pin: true, validate: vFix, admit: admitBreak, rule: fixRule, doc: 'The breaks of a shift put right, in the place of all that were tapped. payload {empId, shiftId, breaks: [{start, end}], why}' },
    'pay.rate': { authority: 'needs:employees', pin: true, validate: vRate, rule: rateRule, doc: 'What somebody earns an hour from a moment on. payload {empId, cents, from}' },
    'break.start': Object.assign({ validate: vBreak, admit: admitBreak, rule: breakRule, doc: 'A break starts inside a shift. payload {empId, shiftId, at}' }, PUNCH),
    'break.end': Object.assign({ validate: vBreak, admit: admitBreak, rule: breakRule, doc: 'The open break of a shift ends. payload {empId, shiftId, at}' }, PUNCH)
  },
  views: { shifts: function (facts) { return TC.fold(facts.filter(function (e) { return /^clock\./.test(e.type); })); }, breaks: foldBreaks, punches: punches },
  needsConfig: { 'labor.mealAfterHrs': 5, 'labor.mealMins': 30, 'labor.restEveryHrs': 4, 'labor.restMins': 10, 'timeclock.autoCloseAfterHrs': 0 }
});

module.exports = { TIMECLOCK: TIMECLOCK, LONG_SHIFT: LONG_SHIFT, HOURS_FROM: HOURS_FROM, punches: punches, openShift: openShift, foldBreaks: foldBreaks, rates: rates, rateAt: rateAt };

});
def("modules/tips.js", {"./define":"modules/define.js","../core/incfold":"core/incfold.js","./checks":"modules/checks.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @facts @module @money @payroll — SHARING TIPS: which part of the tips a restaurant puts together, who gets how much of it, and each day's split once somebody closed it (facts/modules/tips.js).
   The tips themselves are never written here: they are on the checks.

     tips.rule    how it is shared: `give`, the percent of their tips that those who take them put in, and `points`, what an hour in each job counts. All the tips together is 100; a cook who gets
                  half of what a server gets has 1 point and the server 2. `give: 0` means everybody keeps their own
     tips.day     a day that is closed: each person's own tips, what they gave, what they got. The latest one stands, so a day can be closed again when something changed. `grat`: the same for
                  the gratuities added to the bills of large parties. They are shared by the same rule and kept apart, because in the US the tax office counts them as wages and not as tips

   Managers and owners put nothing in and get nothing out: in the US the law keeps them out of the others' tips. A day whose sums do not come out even is refused. */
const { defineModule } = require('./define'), incfold = require('../core/incfold'), { allot } = require('./checks');
const AGG = 'tips', MOST = 1e8;
/* @facts @validate — the small checks every fact here needs */
const isId = function (v) { return typeof v === 'string' && /^[\w-]{1,64}$/.test(v) && !Object.prototype.hasOwnProperty.call(Object.prototype, v); }, isCents = function (v) { return Number.isSafeInteger(v) && Math.abs(v) <= MOST; }, plain = function (v) { return !!v && typeof v === 'object' && !Array.isArray(v); };
/* @facts @validate — how tips are shared */
function vRule(p) {
  if (!plain(p)) return 'the payload is an object'; if (!(Number.isInteger(p.give) && p.give >= 0 && p.give <= 100)) return 'give is a whole percent'; if (!Array.isArray(p.points) || p.points.length > 40) return 'points is a list of jobs';
  if (!p.points.every(function (x) { return plain(x) && typeof x.job === 'string' && x.job.trim() && x.job.length <= 40 && Number.isInteger(x.n) && x.n >= 1 && x.n <= 100 && Object.keys(x).length === 2; })) return 'each job has 1 to 100 points'; if (new Set(p.points.map(function (x) { return x.job; })).size !== p.points.length) return 'each job once';
  return p.give && !p.points.length ? 'say which jobs get a share' : Object.keys(p).some(function (k) { return k !== 'give' && k !== 'points'; }) ? 'a rule is give and points' : null;
}
/* @facts @validate @money — one list of a closed day: what is given is what is got, to the cent */
function vLines(l) {
  if (!Array.isArray(l) || l.length > 300) return 'lines is a list of people';
  if (!l.every(function (x) { return plain(x) && isId(x.emp) && isCents(x.own) && isCents(x.gave) && isCents(x.got) && x.gave >= 0 && x.got >= 0 && x.gave <= Math.max(0, x.own) && Object.keys(x).length === 4; })) return 'each line is a person with whole cents'; if (new Set(l.map(function (x) { return x.emp; })).size !== l.length) return 'each person once';
  const sum = function (k) { return l.reduce(function (n, x) { return n + x[k]; }, 0); }; return sum('gave') !== sum('got') ? 'what was given is not what was got' : null;
}
/* @facts @validate @money — a closed day: its tips, and the gratuities of its large parties beside them */
function vDay(p) { if (!plain(p)) return 'the payload is an object'; if (typeof p.day !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(p.day)) return 'day is like 2026-12-29'; return vLines(p.lines) || (p.grat !== undefined ? vLines(p.grat) : null) || (Object.keys(p).some(function (k) { return ['day', 'lines', 'grat'].indexOf(k) < 0; }) ? 'a day is its date and its lines' : null); }
const INC = {
  init: function () { return { rule: { give: 0, points: [] }, days: new Map(), n: 0 }; },
  /* @facts @fold @money — the latest rule, and the latest closing of each day */
  step: function (s, e) { const p = e.payload; s.n++; if (e.type === 'tips.rule') s.rule = { give: p.give, points: p.points }; else if (e.type === 'tips.day') s.days.set(p.day, { day: p.day, lines: p.lines, grat: p.grat || [], by: String(e.actor), at: e.at }); },
  view: function (s) { return { rule: s.rule, days: s.days, n: s.n }; }
};
/* @facts @fold @money — the rule and the closed days from the facts */
function fold(events) { return incfold.foldVia(INC, events, AGG); }
/* @facts @money @payroll — one day's split. people: [{emp, job, minutes, tips, boss}], tips in whole cents (less than nothing when more was given back). Gives [{emp, own, gave, got}] for everybody with
   tips or a share. Shared by points times minutes, to the cent. When nobody there gets a share, nobody gives */
function share(rule, people) {
  const n = new Map(rule.points.map(function (x) { return [x.job, x.n]; })), weight = people.map(function (p) { return p.boss ? 0 : (n.get(p.job || '') || 0) * Math.max(0, Math.floor(p.minutes || 0)); }), any = weight.some(function (w) { return w > 0; });
  const gave = people.map(function (p) { return p.boss || !any || p.tips <= 0 ? 0 : Math.round(p.tips * rule.give / 100); }), all = gave.reduce(function (t, x) { return t + x; }, 0), got = all ? allot(all, weight) : weight.map(function () { return 0; });
  return people.map(function (p, i) { return { emp: p.emp, own: p.tips, gave: gave[i], got: got[i] }; }).filter(function (x) { return x.own || x.gave || x.got; });
}
/* @facts @money @payroll — what a person has in the end */
function has(x) { return x.own - x.gave + x.got; }
/* @facts @hub @payroll — nobody who runs the place takes from the others' tips */
function dayRule(p, who, staff) { const all = p.lines.concat(p.grat || []), x = all.find(function (l) { const e = staff.byId.get(l.emp); return l.got && e && (e.role === 'owner' || e.role === 'manager'); }); return all.some(function (l) { return !staff.byId.has(l.emp); }) ? 'one of these people does not work here' : x ? 'managers and owners get nothing out of the others\' tips' : null; }

const boss = { authority: 'needs:payroll', pin: true };
const TIPS = defineModule({
  name: 'tips', version: 1, layer: 'operations', requires: ['staff', 'checks'],
  aggregate: { name: AGG, fold: fold, inc: INC, doc: 'how tips are shared, and each closed day' },
  facts: {
    'tips.rule': Object.assign({ validate: vRule, doc: 'How tips are shared from now on. payload {give, points: [{job, n}]}.' }, boss),
    'tips.day': Object.assign({ validate: vDay, rule: dayRule, doc: 'A day\'s tips as they were shared. payload {day, lines: [{emp, own, gave, got}], grat?: the same}.' }, boss)
  }
});
module.exports = { TIPS: TIPS, fold: fold, AGG: AGG, vRule: vRule, vDay: vDay, share: share, has: has };

});
def("news.js", {}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @hub @order @customer — WHAT A STORE'S E-MAILS SAY, AND WHEN (facts/news.js). The hub writes them from what it knows, whichever screen said it, and mails/mails.js sends each once:
     got     we have your order
     ready   it lies ready to be picked up
     sent    it is on its way, with the number; once more when that number is put right
     no      it cannot be filled, and why
     new     to the store itself: an order came in
   Anybody can type anybody's address into the website. So a letter holds nothing that a customer typed: not the name, not the note, not the town. A stranger who gets one learns no more than what was ordered, and nobody can
   use the store to send words of their own. What is a day old is not news any more. */
const DAY = 86400000, HOLDS = { off: 600000, late: 3600000 };
/* @money — cents as people write them; and text that cannot become markup */
const usd = function (n) { return '$' + (n / 100).toFixed(2); }, esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };

/* @hub @order — which letter an order is due: {kind, key, hold?}, or null. s: its state as its customer may see it (facts/online.js news). hold: how long it must have been so before anybody is told: a "no" because nobody answered comes from the clock,
   and that can be wrong for a moment; what was taken off is often put on again */
function due(o) {
  const s = o.s, ship = !!s.ship; if (s.state === 'sent') return s.bare ? null : { kind: 'sent', key: 'sent:' + o.id + ':' + s.nth };
  if (s.state === 'no') return { kind: 'no', key: 'no:' + o.id, hold: o.off ? 'off' : o.late ? 'late' : '' };
  return s.state === 'ready' && !ship ? { kind: 'ready', key: 'ready:' + o.id } : s.state === 'waiting' || s.state === 'taken' || s.state === 'ready' ? { kind: 'got', key: 'got:' + o.id } : null;
}
/* @render @order @customer — the letter itself: {subject, text, html}. n: what the store says of itself; link: the order's own page, or ''; more: {fixed: its number was put right, off: somebody had said yes to it, and it was taken off again} */
function letter(kind, s, n, link, more) {
  const fixed = more && more.fixed, off = more && more.off, ship = !!s.ship, less = s.less ? 'Something in it could not be had after all. Please ask us.' : '', days = n.within === 1 ? 'the next working day' : n.within + ' working days', card = s.card ? ' with ' + s.card : '';
  const pay = kind === 'no' ? (!s.card && !s.carded ? '' : off ? 'If your card paid for it, the money goes back to it. That can take some days.' : 'Your card was not charged. If your bank shows the amount, it goes away by itself.') : s.paid ? (s.state === 'waiting' ? 'Your card is good for ' + usd(s.paid) + '. It is charged when we have ' + (ship ? 'packed your order.' : 'put your order aside.') : s.held ? 'Your card is good for ' + usd(s.paid) + '. It is not charged yet.' : 'Paid ' + usd(s.paid) + card + '.') : s.card || s.carded ? 'About your card: please ask us.' : ship ? '' : 'You pay when you pick it up.';
  const T = { got: ['We have your order', ship ? 'We pack it, and write again when it is on its way. It goes out within ' + days + '.' : 'We put it aside for you, and write again when it is ready to pick up.' + (n.days > 1 ? ' When we are closed, that is after we open again.' : '')],
    ready: ['Your order is ready to pick up', 'Give your name' + (s.no ? ' or the number ' + s.no : '') + ' in the store.'], sent: [fixed ? 'The new number of your parcel' : 'Your order is on its way', 'It is with ' + s.how + '.' + (s.track ? ' Tracking number: ' + s.track : '')], no: off ? ['Your order was taken off', 'We do not keep it for you any more. Is that not right? Please call us.'] : ['Sorry, we cannot fill your order', String(s.why || '')] }[kind];
  const store = [n.name].concat(String(n.top).split('\n')).map(function (x) { return x.trim(); }).filter(Boolean), foot = 'You get this because somebody ordered at ' + n.name + ' with this e-mail address. Was it not you? Answer this e-mail and tell us.', say = [T[1], less, kind === 'ready' ? n.words : '', pay].filter(Boolean), rows = s.lines.map(function (x) { return [x.name === 'Shipping' && ship ? x.name : x.qty + ' ' + x.name, usd(x.cents)]; }).concat([['Total, with tax', usd(s.total)]]);
  return { subject: T[0] + ' · ' + n.name, text: T[0] + '\n\n' + say.join('\n\n') + '\n\n' + rows.map(function (r) { return r[0] + '  ' + r[1]; }).join('\n') + (link ? '\n\nSee your order: ' + link : '') + '\n\n' + store.join('\n') + '\n\n' + foot + '\n', html: page(T[0], say, rows, link && ['See your order', link], store, foot) };
}
/* @render — a letter as a page: no picture and nothing from elsewhere, so it tells nobody that it was opened */
function page(head, say, rows, go, store, foot) {
  const td = 'padding:7px 0;border-top:1px solid #e3e3e8;'; return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' + esc(head) + '</title></head><body style="margin:0;padding:24px 12px;background:#f4f4f6;color:#1d1d24;font:16px/1.5 -apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border-radius:12px"><tr><td style="padding:26px 24px">' +
    '<p style="margin:0 0 14px;color:#5c5c68">' + esc(store[0]) + '</p><h1 style="margin:0 0 12px;font-size:24px;line-height:1.25">' + esc(head) + '</h1>' + say.map(function (p) { return '<p style="margin:0 0 12px">' + esc(p) + '</p>'; }).join('') + (go ? '<p style="margin:20px 0"><a href="' + esc(go[1]) + '" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#5b3a8c;color:#ffffff;text-decoration:none;font-weight:600">' + esc(go[0]) + '</a></p>' : '') +
    (rows.length ? '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:18px 0">' + rows.map(function (r, k) { const b = k === rows.length - 1 ? 'font-weight:700;' : ''; return '<tr><td style="' + td + b + '">' + esc(r[0]) + '</td><td align="right" style="' + td + b + 'padding-left:14px;white-space:nowrap">' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>' : '') +
    '<p style="margin:18px 0 0">' + store.map(esc).join('<br>') + '</p></td></tr></table><p style="max-width:480px;margin:14px auto 0;color:#5c5c68;font-size:13px">' + esc(foot) + '</p></td></tr></table></body></html>';
}
/* @clock @order — whether it is still worth saying days later: that it lies there, or was taken off. A parcel that left last week is no news */
const lasts = function (d) { return d.kind === 'ready' || d.hold === 'off'; };
/* @hub @order @customer — looks for news and hands each letter over, once. opts: {door (facts/online.js), mails (mails/mails.js), url: the store's public address, wait: a test's shorter waits, copy: the shop was just put back from a copy, so its record of letters is an old one} */
function newsDesk(opts) {
  const mails = opts.mails, url = String(opts.url || '').replace(/\/+$/, ''), since = new Map(), hold = function (d) { return d.hold ? (opts.wait == null ? HOLDS[d.hold] : opts.wait * 20) : 0; }; let soon = null, anew = !!opts.copy;
  /* @clock @order — whether what must hold for a while has held: by a clock that nobody can put forward or back */
  function ripe(d) { if (!d.hold) return true; const t = performance.now(); if (!since.has(d.key)) since.set(d.key, t); return t - since.get(d.key) >= hold(d); }
  /* @hub @order — one look: every order that is due a letter gets it. With no record of what was sent before, what is there now is not said again */
  function look() {
    soon = null; try {
      const n = opts.door.news('', mails.has); const blank = anew || mails.fresh(); anew = false; if (!n) { if (blank) mails.begin([]); return; } const now = Date.now(), l = [], held = new Set(); let again = 0;
      n.orders.forEach(function (o) { if (n.each && o.s.state === 'waiting' && o.came > now - DAY && !mails.has('new:' + o.id)) l.push([{ kind: 'new', key: 'new:' + o.id }, o, n.to, o.came]); if (o.soon) { again = 1500; return; } const d = o.mail && n.on ? due(o) : null; if (!d || mails.has(d.key) || (d.kind === 'got' && mails.told(o.id))) return; if (d.hold) held.add(d.key); if (!blank && !ripe(d)) { if (opts.wait != null) again = again || opts.wait * 20; return; } if (o.said > now - DAY || (lasts(d) && mails.knows(o.id))) l.push([d, o, o.mail, d.hold === 'off' ? now : o.said]); });
      since.forEach(function (t, k) { if (!held.has(k)) since.delete(k); }); const as = function (x) { return { key: x[0].key, order: x[1].id, kind: x[0].kind, to: x[2], low: !x[1].s.paid }; }; if (blank) { mails.begin(l.map(as)); return; } const from = mails.from();
      l.forEach(function (x) { if (x[3] < from) mails.lost(as(x)); else mails.send(as(x)); }); if (again && !soon) { soon = setTimeout(look, opts.wait == null ? again : opts.wait * 5); if (soon.unref) soon.unref(); }
    } catch (e) { console.error('[e-mails] ' + (e && e.stack || e)); }
  }
  /* @hub @order — the words of one letter, when its turn has come: as things are now. Null: it is not true any more, and nobody gets it */
  function words(m) {
    const n = opts.door.news(m.order), o = n && n.orders[0]; if (!o) return null; if (m.kind === 'new') return n.each && o.s.state === 'waiting' ? Object.assign({ name: n.name }, fresh(o, n)) : null; if (!n.on || !o.mail) return null; if (o.soon) return 'wait'; const d = due(o); if (!d || d.key !== m.key || (!lasts(d) && o.said < Date.now() - 2 * DAY)) return null;
    return Object.assign({ name: n.name, reply: n.to }, letter(d.kind, o.s, n, url ? url + '/shop#order=' + encodeURIComponent(o.id) : '', { fixed: d.kind === 'sent' && mails.told(o.id, 'sent'), off: o.off }));
  }
  /* @render @order — the store's note to itself. Who ordered it stands on the screen, not in an e-mail */
  function fresh(o, n) { const s = o.s, head = 'New order: ' + usd(s.total) + (s.ship ? ', to send' : ', to pick up'), rows = s.lines.map(function (x) { return [x.qty + ' ' + x.name, usd(x.cents)]; }).concat([['Total, with tax', usd(s.total)]]), say = [s.paid ? 'The card is good for it, and is charged when you say that it is ' + (s.ship ? 'packed.' : 'ready.') : 'It is not paid yet.', 'Open Online orders on your screen. Who it is for stands there.'], foot = 'You can switch these notes off: Office, Website.'; return { subject: head, text: head + '\n\n' + say.join('\n\n') + '\n\n' + rows.map(function (r) { return r[0] + '  ' + r[1]; }).join('\n') + '\n\n' + foot + '\n', html: page(head, say, rows, null, [n.name], foot) }; }
  /* @hub — looks in a moment: several things said at once are one look */
  function tick() { if (!soon) { soon = setTimeout(look, opts.wait == null ? 300 : opts.wait); if (soon.unref) soon.unref(); } }
  const timer = setInterval(tick, 20000); if (timer.unref) timer.unref(); look(); mails.truth(words);
  return { tick: tick, look: look, close: function () { clearInterval(timer); clearTimeout(soon); mails.close(); },
    /* @hub @settings — an e-mail to the store's own address, so that somebody sees that it works; at most ten in a day */
    test: function () { const n = opts.door.news('-') || {}; if (!n.to) return Promise.resolve({ status: 'failed', why: 'Save the store\'s own e-mail address first' }); const head = 'Your e-mails work', say = ['This is a test from ' + n.name + '. Customers\' answers come to this address.'], at = Date.now(), k = 'test:' + new Date(at).toISOString().slice(0, 10) + ':'; let i = 1; while (mails.has(k + i)) i++; if (i > 10) return Promise.resolve({ status: 'failed', why: 'That were ten tests today' }); return mails.now({ key: k + i, kind: 'test', to: n.to, name: n.name, subject: head + ' · ' + n.name, text: head + '\n\n' + say[0] + '\n', html: page(head, say, [], null, [n.name], '') }); } };
}
module.exports = { newsDesk: newsDesk, letter: letter, due: due };

});
def("online.js", {"./modules/online":"modules/online.js","./modules/menu":"modules/menu.js","./modules/asks":"modules/asks.js","./modules/checks":"modules/checks.js","./modules/settings":"modules/settings.js","./modules/past":"modules/past.js","./core/incfold":"core/incfold.js","crypto":"=crypto"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @hub @order — THE DOOR FOR GUESTS (facts/online.js): what a phone with no key may ask the hub. It may read the menu, send an order, and ask what became of its own. The hub believes nothing it is
   told but which dishes and which choices: names, prices, tax and what is sold out are the hub's own.

     menu()              what is sold right now and whether orders are taken, as a guest may see it
     good(id)            one thing a store sells, with its long words; null when it is not on the website
     order(j, from)      one order. Sent twice under one id it is one. The total the guest saw goes along: when it is not the hub's, nothing is ordered and the guest sees the new prices
     state(id)           card (it is being checked), card-no (and why), waiting, no (and why), taken (how many minutes), ready, done (handed over). The id is the guest's own secret, so nobody can look at another's */
const O = require('./modules/online'), M = require('./modules/menu'), A = require('./modules/asks'), C = require('./modules/checks'), S = require('./modules/settings'), OLD = require('./modules/past'), { makeInc } = require('./core/incfold'), SHIP = O.SHIP, hash = require('crypto').createHash;
const NOCARD = 'Orders are paid online here, and that does not work right now. Please call.', DAY = 86400000, MOST = 40, EACH = 20, TRIES = 80, SPAN = 600000, LATE = 1800000, HOLD = { things: 60, phone: 3, from: 5 };   /* at most so many waiting at once, and so many from one address in ten minutes (and so many tries): a dining room shares one address. LATE: how long after it a second try of an order is still that order */
/* @hub @order — opts: hub, write (the hub's own voice, facts/server.js), pay (the door for cards, facts/pay.js, when this hub has one), home (whether an address is the restaurant's own: all its guests share it), texts and mails (whether this shop sends texts, and e-mails), store (it is a store: there is no kitchen, and what is kept for a guest
   lies on the shelf until somebody puts it aside) */
function guestDoor(opts) {
  const hub = opts.hub, store = !!opts.store, sent = new Map(), tried = new Map(), came = new Map();   /* came: which address an order in a store came from, until somebody has answered it */
  let at = 0, list = null, menu, web, shop, checks, old, text = null, textAt = 0, had = null;
  /* @hub — everything new since the last time. What a register wrote with no connection comes late and is put in its place, as on every other screen */
  function read() {
    const all = hub.facts(); if (!list || (all !== list && all.length < at)) { at = 0; menu = makeInc(M.INC, M.AGG); web = makeInc(O.INC, O.AGG); shop = makeInc(S.INC, S.AGG); old = makeInc(OLD.INC, OLD.AGG); checks = C.live(); } list = all; if (all.length === at) return; const l = all.slice(at); at = all.length; text = null; checks.feed(l); menu.feed(l); web.feed(l); shop.feed(l); old.feed(l);
  }
  /* @hub @inventory — how many are left of every dish that is counted, read off all checks once and kept until something changes: Map item → number */
  function left() {
    const v = menu.view(), c = checks.view(); if (had && had.v === v && had.c === c) return had.n; const n = C.lefts(v.items, c, old.view().last, store); had = { v: v, c: c, n: n }; return n;
  }
  /* @hub @inventory @order — how many of a dish are kept for guests though they are on no check yet: Map item → number. A cook who counts knows of the orders that wait; in a store they still lie on the shelf, and were counted with the rest */
  function kept(w, now) { const v = menu.view(), n = new Map(); coming(w, now).forEach(function (o) { o.lines.forEach(function (x) { const i = v.byId.get(x.item); if (i && i.left !== null && (store || o.at > i.leftAt)) n.set(x.item, (n.get(x.item) || 0) + x.qty); }); }); return n; }
  /* @hub @tax @error — the tax rate as a check keeps it; and a no with its words */
  const ppm = function () { return Math.round((shop.view().set.taxRate || 0) * 1000000); }, no = function (why, more) { return Object.assign({ refused: why }, more); };
  /* @hub @catalog — what a guest may see of the menu */
  function show() {
    read(); const now = Date.now(); if (text && now - textAt < 5000) return text; const v = menu.view(), w = web.view(), set = shop.view().set, n = left(), k = kept(w, now), card = w.set.pay !== 'here' && opts.pay ? opts.pay.offer() : null, why = shut(w, now) || (w.set.pay === 'first' && !card ? NOCARD : null); textAt = now;
    return (text = { name: set.bizName || (store ? 'Store' : 'Restaurant'), top: set.receiptTop || '', open: !why, why: why || '', minutes: w.set.minutes, words: w.set.words, card: card ? Object.assign({ first: w.set.pay === 'first' }, card) : null, taxPpm: ppm(), text: store && opts.texts ? O.ASK : undefined, mail: mailing(w) || undefined, ship: store ? sends(w) && offer(w.set.ship) : undefined, items: w.set.on ? v.items.filter(function (x) { return x.online !== false; }).map(function (x) { return Object.assign({ item: x.item, name: x.name, about: x.about || '', category: x.category, cents: M.priceAt(v, x, now).cents, was: x.cents, taxed: x.taxed !== false, choices: x.choices.map(function (q) { return asks(q, now); }), on: x.on.length && !store ? x.on : undefined, age: x.age || undefined, levies: M.levies(v, x).length ? M.levies(v, x) : undefined, when: A.served(x.served, now) ? undefined : A.hours(x.served), left: n.has(x.item) ? Math.max(0, n.get(x.item) - (k.get(x.item) || 0)) : null }, store ? { photos: x.photos, title: x.title || x.name, kind: x.kind, of: x.of, send: x.send, more: x.sendCents } : {}); }) : [] });
  }
  /* @hub @catalog — one question of a dish as a guest may see it: what ran out, and when an answer is served that is not served now */
  function asks(q, now) { return { name: q.name, min: A.need(q, now), max: q.max, if: q.if, options: q.options.map(function (o) { return { name: o.name, cents: o.cents, out: o.out, when: A.served(o.time, now) ? undefined : A.hours(o.time) }; }) }; }
  /* @hub @customer — whether customers get e-mails about their orders here: the hub can send them, and the store wants it */
  const mailing = function (w) { return store && !!opts.mails && w.set.mail.on; };
  /* @hub @order @card — how this store sends its orders, or null: what is sent is paid by card first, so without cards online nothing is */
  const sends = function (w) { return store && w.set.ship.on && w.set.pay !== 'here' && opts.pay && opts.pay.offer() ? w.set.ship : null; }, offer = function (s) { return { cents: s.cents, free: s.free, within: s.within, text: opts.texts ? SHIP.ASK : undefined, places: s.places.map(function (p) { return SHIP.isState(p.at) ? Object.assign({ name: SHIP.STATES[p.at].name }, p) : p; }) }; };
  /* @hub @order @tax @money — the address of an order that is sent, with its tax and what sending costs: {ship, at, cents}, or why not */
  function parcel(j, name, lines, w, v) {
    const s = sends(w); if (!s) return no('We do not send orders right now. Pick it up in the store, or try again later.', { again: true }); const t = SHIP.typed(j.ship, name); if (t.why) return no(t.why); const at = SHIP.place(s, t.ship.state, t.ship.zip); if (!at) return no('We do not send to ' + SHIP.STATES[t.ship.state].name + '.', { again: true });
    const heavy = lines.find(function (x) { return v.byId.get(x.item).send === false; }); if (heavy) return no(heavy.name + ' is not sent: it can only be picked up in the store.', { again: true }); return { ship: Object.assign(t.ship, { at: at.at }), at: at, cents: SHIP.price(s, lines.map(function (x) { return { cents: x.cents, qty: x.qty, more: v.byId.get(x.item).sendCents }; })) };
  }
  /* @hub @order @text — why no order is taken now, in the words of a store or a restaurant */
  const shut = function (w, now) { const why = O.shut(w, now); return why && store && w.until > now && w.set.on ? 'We take no orders for a moment. Try again a little later.' : why; };
  /* @hub @catalog — see above. The hub's own page for one thing (facts/server.js) says it to a search engine too */
  function good(id) { read(); const w = web.view(), v = menu.view(), x = typeof id === 'string' ? v.byId.get(id) : null; if (!w.set.on || !x || x.gone || !x.name || x.online === false) return null; const m = show(), s = m.items.filter(function (y) { return (y.of || y.item) === (x.of || x.item); }); return { item: x.item, title: x.title || x.name, about: x.about, long: x.long || (s.map(function (y) { return v.byId.get(y.item).long; }).find(Boolean) || ''), photos: x.photos, shop: m.name, cents: s.map(function (y) { return y.cents; }), some: s.some(function (y) { return y.left !== 0; }) }; }
  /* @hub @order @validate — one dish as the guest picked it, priced by the hub: the line, or why not */
  function dish(x, k, id, v, much, had, now) {
    if (!x || typeof x !== 'object' || !Number.isInteger(x.qty) || x.qty < 1 || x.qty > 99) return no('It needs how many.'); const i = typeof x.item === 'string' ? v.byId.get(x.item) : null; if (!i || i.gone || !i.name || i.online === false) return no('Something in the order is not sold any more.', { again: true });
    const left = much.has(i.item) ? much.get(i.item) : null, n = (had.get(i.item) || 0) + x.qty; had.set(i.item, n); if (left !== null && left < n) return no(left - n + x.qty > 0 ? 'Only ' + (left - n + x.qty) + ' left of: ' + i.name : 'Sold out: ' + i.name, { again: true });
    if (!A.served(i.served, now)) return no(i.name + ' is served ' + A.hours(i.served) + '.', { again: true }); const anew = function () { return no((store ? 'That changed.' : 'The menu changed.') + ' Pick ' + i.name + ' again.', { again: true }); };
    const picks = Array.isArray(x.picks) ? x.picks : [], mods = []; if (picks.length !== i.choices.length) return anew(); const on = A.asked(i.choices, function (g, o) { return Array.isArray(picks[g]) && picks[g].indexOf(o) >= 0; });
    for (let g = 0; g < picks.length; g++) { const p = picks[g], q = i.choices[g]; if (!Array.isArray(p) || p.length < (on[g] ? A.need(q, now) : 0) || p.length > (on[g] ? q.max : 0) || new Set(p).size !== p.length || !p.every(function (o) { return Number.isInteger(o) && o >= 0 && o < q.options.length; })) return no('Pick ' + i.name + ' again: ' + q.name, { again: true }); const gone = p.map(function (o) { return q.options[o]; }).find(function (o) { return o.out || !A.served(o.time, now); }); if (gone) return no(gone.out ? 'Sold out: ' + gone.name : gone.name + ' is served ' + A.hours(gone.time) + '.', { again: true }); p.slice().sort(function (a, b) { return a - b; }).forEach(function (o) { mods.push({ name: q.options[o].name, cents: q.options[o].cents }); }); }
    if (x.names !== undefined && JSON.stringify(x.names) !== JSON.stringify(mods.map(function (m) { return m.name; }))) return anew();   /* the places in a list moved while the guest was reading: a number must not become another answer */
    const off = x.off == null ? [] : x.off; if (!Array.isArray(off) || off.some(function (w, k) { return typeof w !== 'string' || i.on.indexOf(w) < 0 || off.indexOf(w) !== k; })) return anew(); off.forEach(function (w) { mods.push({ name: A.how(w, 1), cents: 0 }); });
    if (mods.length > 60) return no('That is too many choices on one dish.'); const note = x.note == null ? '' : x.note; if (!M.text(note, 200, true)) return no('A note is up to 200 characters.');
    return Object.assign({ line: 'w' + hash('sha256').update(id).digest('hex').slice(0, 20) + '-' + k, item: i.item, name: i.name, cents: M.priceAt(v, i, now).cents, qty: x.qty, station: i.station, note: note.trim(), allergy: x.allergy === true && note.trim() !== '', taxed: i.taxed !== false, mods: mods }, M.levies(v, i).length ? { levies: M.levies(v, i) } : {});
  }
  /* @hub @permission — whether an address has done something too often in the last ten minutes; and that it did it once more */
  const recent = function (m, from, now) { return (m.get(from) || []).filter(function (t) { return t > now - SPAN && t <= now; }); }, count = function (m, from, l, now) { l.push(now); m.set(from, l); if (m.size > 5000) m.forEach(function (x, k) { if (!x.some(function (t) { return t > now - SPAN; })) m.delete(k); }); };
  /* @hub @order — what tells two orders apart: everything the guest picked and wrote */
  function markOf(j) { const s = function (v) { return typeof v === 'string' ? v.trim() : ''; }; return hash('sha256').update(JSON.stringify([s(j.name), s(j.phone), s(j.table), s(j.note), j.allergy === true, (Array.isArray(j.lines) ? j.lines : []).map(function (x) { return x && [x.item, x.qty, x.picks, s(x.note), x.allergy === true].concat(Array.isArray(x.off) && x.off.length ? [x.off] : []); })].concat(j.ship == null ? [] : [j.ship], j.mail ? ['mail ' + s(j.mail)] : []))).digest('hex').slice(0, 16); }
  /* @hub @order @inventory — orders whose dishes are not on a check yet but may still be: they wait for an answer, or their card is being checked, or somebody just said yes. {at, lines} each */
  function coming(w, now) { const v = checks.view(), cards = w.orders.filter(function (o) { const k = !o.answer && o.check && !o.paid && o.at > now - LATE && opts.pay ? opts.pay.ask(o.order) : null; return k && k.state !== 'paid' && k.state !== 'no'; }); return O.aside(w, v, now).concat(cards); }
  /* @hub @order @inventory @permission — an order nobody paid for keeps things off the shelf for days, and the name on it may be made up: so there is an end to what one of them, one phone and one address may keep before somebody here has looked at it. The words, or '' */
  function unpaid(w, now, lines, phone, from, more) {
    if (lines.reduce(function (n, x) { return n + x.qty; }, 0) > HOLD.things) return 'That is a big order. Please call us about it.'; const last = function (t) { return t.replace(/\D/g, '').slice(-10); }, l = O.waiting(w, now).filter(function (o) { return !o.check; }), or = w.set.pay !== 'here' && opts.pay && opts.pay.offer() ? ' or pay by card now.' : ' or try again tomorrow.'; came.forEach(function (a, id) { if (!l.some(function (o) { return o.order === id; })) came.delete(id); });
    return l.filter(function (o) { return o.at > now - DAY && last(o.phone) === last(phone); }).length >= HOLD.phone ? HOLD.phone + ' orders with this phone number wait already. Please call us,' + or : l.filter(function (o) { return came.get(o.order) === from; }).length >= HOLD.from * more ? 'Several orders from there wait already. Please call us,' + or : '';
  }
  /* @hub @order — one order in. from: the address it came from */
  function order(j, from) {
    const now = Date.now(), id = j.id, tries = recent(tried, from, now), busy = 'Too many orders at once. Please call, or try again in a few minutes.'; const more4 = opts.home && opts.home(from) ? 4 : 1; if (tries.length >= TRIES * more4) return no(busy); count(tried, from, tries, now); read(); const w = web.view(); if (typeof id !== 'string' || !/^[\w-]{20,60}$/.test(id)) return no('the order needs its own number'); const old = w.byId.get(id), mark = old || Array.isArray(j.lines) && j.lines.length <= 60 ? markOf(j) : ''; if (old) return old.at < now - LATE ? no('You sent us an order a while ago, and this one was not sent. Press Send again to order it now.', { done: true }) : Object.assign({ ok: true }, old.mark === mark ? {} : { old: true }); const why = shut(w, now); if (why) return no(why, { again: true });
    const name = typeof j.name === 'string' ? j.name.trim() : '', phone = typeof j.phone === 'string' ? j.phone.trim() : '', table = typeof j.table === 'string' && !store ? j.table.trim() : '', note = typeof j.note === 'string' ? j.note.trim() : ''; if (!name || name.length > 60) return no('Your name, please.'); if (table.length > 20 || note.length > 200) return no('That is too long.');
    if (!table && !(phone.length <= 30 && /^[-+().\d\s]+$/.test(phone) && phone.replace(/\D/g, '').length >= 7)) return no('A phone number, please, in case something is not right.'); if (!Array.isArray(j.lines) || !j.lines.length) return no('Nothing is in the order.'); if (j.lines.length > 60) return no('That is a big order. Please call.');
    const mine = recent(sent, from, now); if (mine.length >= EACH * more4 || (!(store && j.card != null) && O.waiting(w, now).filter(function (o) { return o.at > now - 3600000 && !(store && o.check); }).length >= MOST)) return no(busy);
    const mail = mailing(w) && typeof j.mail === 'string' ? j.mail.trim() : ''; if (mail && !O.isMail(mail)) return no('That e-mail address is not right. Look at it once more, or leave it empty.');
    const v = menu.view(), much = left(), had = kept(w, now), lines = []; for (let k = 0; k < j.lines.length; k++) { const x = dish(j.lines[k], k, id, v, much, had, now); if (x.refused) return x; lines.push(x); }
    const by = store && j.ship != null ? parcel(j, name, lines, w, v) : null, rate = by && !by.refused ? by.at.taxPpm : ppm(); if (by && by.refused) return by; if (by && by.cents) lines.push({ line: lines[0].line.slice(0, -1) + 'fee', item: O.FEE, name: 'Shipping', cents: by.cents, qty: 1, station: '', note: '', allergy: false, taxed: by.at.fee, mods: [] });
    const total = C.sums({ lines: lines.map(function (x) { return Object.assign({ off: null, comp: null, sentAt: 0 }, x); }), pays: [], refunds: [], deal: null, taxPpm: rate, gone: false, moved: new Map() }).total; if (j.total !== total) return no('The prices changed. Look at the order again.', { again: true }); if (!M.isCents(total)) return no('That is a big order. Please call.'); if (by && total > 0 && j.card == null) return no('What we send is paid by card when you order it.', { again: true });
    const fact = { type: 'web.order', key: id, payload: { order: id, name: name, phone: table ? '' : phone, table: table, note: note, allergy: note !== '' && (j.allergy === true || /allerg/i.test(note)), mark: mark, total: total, taxPpm: rate, lines: lines } }; if (by) fact.payload.ship = by.ship; if (j.text === true && !table) fact.payload.text = true; if (mail) fact.payload.mail = mail;
    if (j.card != null && total > 0) {   /* the card first, only held; the restaurant hears of the order when it is good for it */
      if (w.set.pay === 'here' || !opts.pay || !opts.pay.offer()) return no('Cards are not taken online right now. Send it without one and pay ' + (table ? 'your server.' : 'when you pick it up.'), { again: true }); const tip = j.tip == null ? 0 : j.tip, card = opts.pay.card(j.card); if (!M.isCents(tip) || total + tip > 1e7) return no('That tip is not right.'); if (card.refused) return card;
      const check = 'w' + hash('sha256').update('check ' + id).digest('hex').slice(0, 24); Object.assign(fact.payload, { check: check, tip: tip }); const bad = opts.pay.begin({ ask: id, by: 'guest', check: check, pay: 'p' + check, cents: total, tip: tip, web: id, hold: true }, card, from, [fact], j.again); if (bad) return bad;
    } else { const big = store && unpaid(w, now, lines, phone, from, more4); if (big) return no(big); if (w.set.pay === 'first' && total > 0) return no(opts.pay && opts.pay.offer() ? 'A card is needed to order here.' : NOCARD, { again: true }); if (!opts.write([fact])) return no('The order could not be saved. Please call.'); if (store) came.set(id, from); }
    count(sent, from, mine, now); return { ok: true };
  }
  /* @hub @order — what became of an order */
  function state(id, inner) {
    read(); const w = web.view(), o = typeof id === 'string' ? w.byId.get(id) : null; if (!o) return { state: 'none' }; const a = o.answer, out = { state: 'waiting', at: o.at, age: Math.max(0, Date.now() - o.at), total: o.total, table: o.table, lines: o.lines.map(function (x) { return { qty: x.qty, name: x.name, cents: C.lineCents(x), more: x.mods.map(function (m) { return m.name; }).join(', '), note: store ? undefined : x.note, allergy: x.allergy }; }), note: store ? undefined : o.note, ship: o.ship ? { city: o.ship.city, state: o.ship.state } : undefined }, k = o.check && opts.pay ? opts.pay.ask(o.order) : null;
    if (o.check) { const got = k && k.state === 'paid' ? (k.got == null ? k.cents + k.tip : k.got) : 0, good = got >= o.total + o.tip; Object.assign(out, { tip: o.tip, card: k && k.last4 ? (k.brand || 'Card') + ' ' + k.last4 : '' }, good && !(a && !a.ok) && !(k.took === 'no' || (store && k.took === 'unknown')) ? { paid: k.took === 'paid' && k.tookCents != null ? k.tookCents : got } : {}); if (!a && !o.paid) return Object.assign(out, k && k.state === 'paid' && !good ? { state: 'card-no', why: 'The card had only $' + (got / 100).toFixed(2) + ' on it. Nothing was charged.' } : k && k.state === 'no' ? { state: 'card-no', why: String(opts.pay.said(k).why).replace(/\.$/, '') + '.' } : { state: 'card' }); }
    if (!a) return O.waiting(w, Date.now()).indexOf(o) >= 0 || !store ? out : Object.assign(out, { state: 'no', why: 'Nobody could answer in time. Please call us.' }); if (!a.ok) return Object.assign(out, { state: 'no', why: a.why });
    const v = checks.view(), find = function (id) { let c = v.byId.get(a.check); for (let k = 0; c && k < 20; k++) { const x = c.lines.find(function (y) { return y.line === id; }); if (x) return x; c = v.byId.get(c.moved.get(id)); } return null; }, all = o.lines.filter(function (x) { return x.item !== O.FEE; }), l = all.map(function (x) { return find(x.line); }).filter(Boolean), c = v.byId.get(a.check), went = c && o.out ? c.returns.filter(function (r) { return r.hubAt > o.out.hubAt; }) : [], after = function (x) { return went.reduce(function (n, r) { return r.lines.reduce(function (m, y) { return m + (y.line === x.line ? y.n : 0); }, n); }, 0); }, on = l.filter(function (x) { return !x.off && !((x.back || 0) - after(x) >= x.qty); }); /* what lies on its sale in the place of what was taken off */ const own = new Set(all.map(function (x) { return x.line; })), other = store && c && !on.length ? c.lines.filter(function (x) { return !x.off && !own.has(x.line) && x.item !== O.FEE && (x.back || 0) - after(x) < x.qty; }) : [], have = on.length ? on : other;   /* what they brought back later was in it */
    return Object.assign(out, { state: o.sent ? 'sent' : o.out ? 'done' : l.length === all.length && !have.length ? 'no' : have.length && have.every(function (x) { return x.madeAt || (x.sentAt && !x.station); }) ? 'ready' : 'taken', why: l.length && !have.length ? 'It was taken off again. Please call.' : '', by: a.at + a.minutes * 60000, no: c ? c.no : '', less: have.length > 0 && l.some(function (x) { return x.off || (x.back || 0) > after(x); }) }, o.sent ? { how: o.sent.how, track: o.sent.track } : {}, inner ? { nth: o.sent && o.sent.nth || 1, bare: l.length === all.length && !have.length } : {});
  }
  /* @hub @card @order — whether its card is being asked or charged right now: how that ends is known in a moment, and no letter says "paid" before */
  function taking(o, now) { const k = o.check && opts.pay ? opts.pay.ask(o.order) : null; return !!k && (o.answer ? o.answer.ok && k.state === 'paid' && (!k.took || k.took === 'sent') && now - o.answer.at < 600000 : !o.paid && k.state !== 'no' && now - o.at < 600000); }
  /* @hub @card @order — whether its card is still only held, though somebody said yes: then nobody writes "paid" */
  function owed(o) { const k = o.check && opts.pay ? opts.pay.ask(o.order) : null; return { carded: !!o.check, held: !!k && !!k.hold && k.state === 'paid' && k.took !== 'paid' }; }
  /* @hub @order @customer — what e-mails are written from (facts/news.js): how the store wants them, and every order that still has news, each with what its customer may see. said: when the newest of it was said. only: of this one alone. told(key): whether that letter is written already: then nobody works out such an order again */
  function news(only, told) {
    read(); const w = web.view(), now = Date.now(), set = shop.view().set, m = w.set.mail; if (!store || !(m.on || m.each)) return null;
    return { on: m.on, each: m.each, to: m.to, name: set.bizName || 'Store', top: set.receiptTop || '', words: w.set.words, within: w.set.ship.within, days: w.set.days || 1, orders: (only ? [w.byId.get(only)].filter(Boolean) : w.orders).filter(function (o) { return o.at > now - 35 * DAY && (o.mail || (m.each && !o.answer && o.at > now - DAY)) && !(o.out && !o.sent) && !(told && !only && (o.sent ? told('sent:' + o.order + ':' + (o.sent.nth || 1)) : o.answer && !o.answer.ok && told('no:' + o.order))); }).map(function (o) { return { id: o.order, mail: o.mail || '', said: o.sent ? o.sent.said : o.answer ? o.answer.at : O.waiting(w, now).indexOf(o) >= 0 ? o.at : o.at + (w.set.days || 1) * DAY, off: !!(o.answer && o.answer.ok), late: !o.answer, came: o.at, soon: taking(o, now), s: Object.assign(state(o.order, true), owed(o)) }; }) };
  }
  return { menu: show, good: good, order: order, state: state, news: news };
}
/* @hub @permission — the address a request came from: what a proxy on this same machine says of it, and else the other end of the line. Of a long (v6) address the first 56 bits: one home may have all of the rest */
function addressOf(req) { const plain = function (a) { return String(a || '').trim().replace(/^::ffff:/, ''); }, near = plain(req.socket && req.socket.remoteAddress), said = /^(127\.|::1$)/.test(near) ? plain(String(req.headers['x-forwarded-for'] || '').split(',').pop()) : '', a = said || near; if (a.indexOf(':') < 0) return a.slice(0, 60); const h = a.split('::'), l = h[0] ? h[0].split(':') : [], r = h[1] ? h[1].split(':') : []; while (h.length > 1 && l.length + r.length < 8) l.push('0'); return l.concat(r).slice(0, 4).map(function (x, i) { const n = parseInt(x, 16) || 0; return (i === 3 ? n & 0xff00 : n).toString(16); }).join(':'); }
module.exports = { guestDoor: guestDoor, addressOf: addressOf };

});
def("pay.js", {"./modules/checks":"modules/checks.js","./modules/cards":"modules/cards.js","./modules/paper":"modules/paper.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @hub @card @money — THE DOOR FOR A GUEST WHO PAYS (facts/pay.js): a link to one check, or a card with an order. The card number is typed into the card company's own field, on the guest's own phone, and
   never comes to this hub: what comes is a token, which this hub hands to the card company and writes down nowhere. The hub believes nothing it is told but the token and the tip.

     offer()                    what a page needs to take a card: null when this shop takes none online
     card(j)                    a card as a page sent it, checked: {token, expiry, postal} or {refused}
     begin(ask, card, from)     one card, on its way through the card desk (facts/cards/desk.js); null, or why not
     pay(j, from)               pays a check by its link. Sent twice under one try it is one
     state(j)                   the check behind a link as its guest may see it, and what became of a try, also when the link was taken back meanwhile. The link is the secret: nobody can guess another's */
const C = require('./modules/checks'), K = require('./modules/cards'), P = require('./modules/paper');
const TRIES = 40, SPAN = 600000, BAD = 6, EACH_BAD = 5, ALL_BAD = 15, MOST_BAD = 40, WIDE_BAD = 10, OUT = 5, EACH_OUT = 3, HOME = 4, KEEP = 30 * 86400000, HOUR = 3600000;
/* Somebody who tries out stolen cards needs many. So: so many tries from one address in ten minutes (TRIES); so many cards the card company declined on one link in an hour (BAD). With an order anybody can
   come, so there it is stricter: so many declined from one address in an hour (EACH_BAD), and so many on their way at one moment, in all (OUT) and from one address (EACH_OUT). So many
   from everywhere in ten minutes (ALL_BAD): for half an hour one card at a time, and one declined card for each address; so an honest guest can still pay. So many in an hour (MOST_BAD): no more until it
   is over. One line may have a whole block of long (v6) addresses, so declined cards are also counted for the first 48 bits (WIDE_BAD). All guests on the restaurant's own Wi-Fi share one address, that of its registers: it may do HOME times as much. A link was made by somebody who works here, so what strangers do never stops one */
/* @hub @card — opts: desk, set (the shop's settings as they are now), place (where a guest can pay a person instead), tipless (nobody is asked for a tip here), tell, home (whether an address is the restaurant's own) */
function payDoor(opts) {
  const place = opts.place || 'at the restaurant', desk = opts.desk, tried = new Map(), cameFrom = new Map(); let rest = 0; const COPY = 300000, begun = performance.now(), wide = function (a) { a = String(a); return a.indexOf(':') < 0 ? '' : a.split(':').slice(0, 3).join(':'); };   /* cameFrom: the address behind each card of an order, for an hour, in memory only */
  /* @hub @error — a no with its words */
  const no = function (why, more) { return Object.assign({ refused: why }, more); }, isTry = function (v) { return typeof v === 'string' && /^[\w-]{20,60}$/.test(v); }, cents = function (v) { return Number.isSafeInteger(v) && v >= 0 && v <= 1e7; };
  /* @hub @card — what a page needs for a card */
  function offer() { return desk && desk.online ? { field: desk.online.field, practice: !!desk.online.practice, tips: opts.tipless ? null : (opts.set().tipPresets || []).filter(function (x) { return x > 0 && x <= 100; }).slice(0, 4) } : null; }
  /* @hub @card @validate — a token begins with a 9, which no card does: a card number that ever came here by mistake is not looked at, kept or sent */
  function card(j) {
    const c = j && typeof j === 'object' ? j : {}, words = function (v) { return typeof v === 'string' ? v : ''; }, m = /^20(\d\d)(0[1-9]|1[0-2])$/.exec(words(c.expiry)), now = new Date(), zip = words(c.postal).trim(); if (typeof c.token !== 'string' || !/^9\d{14,18}$/.test(c.token)) return no('Type the card in again, please.'); if (!m || +m[1] * 12 + +m[2] < (now.getUTCFullYear() % 100) * 12 + now.getUTCMonth()) return no('Look at the date on the card again.'); if ((c.postal != null && typeof c.postal !== 'string') || zip && !/^[A-Za-z0-9][A-Za-z0-9 -]{2,9}$/.test(zip)) return no('Look at the ZIP code again.');
    return { token: c.token, expiry: m[2] + m[1], postal: zip, phone: c.phone === true };
  }
  /* @hub @permission — the cards strangers sent with an order that the card company declined, since a time */
  const bad = function (from) { return desk.view().asks.filter(function (a) { return a.web && a.declined && a.endAt > from; }); };
  /* @hub @permission — the cards somebody working typed in that the card company declined in the last hour, all of them or those for one check: each box has a number of its own, so the number alone counts for nothing */
  const typedBad = function (check) { const v = desk.view(), from = Date.now() - HOUR; return v.asks.filter(function (a) { return a.link && a.declined && a.endAt > from && (!check || a.check === check) && (v.links.get(a.link) || {}).here; }).length; };
  /* @hub @permission @audit — a card of an order was declined: when it is one of many, strangers' cards go one at a time for half an hour, and the owner hears of it at that moment */
  function heard(a) { const now = Date.now(); if (a.link && (desk.view().links.get(a.link) || {}).here && typedBad() === ALL_BAD) opts.tell({ kind: 'many-declined-typed', key: 'many-declined-typed', note: 'Fifteen cards that were typed in at the registers were declined within an hour, as when somebody tries out stolen cards. Look at who typed them in: each is on its check.' }); if (a.web && bad(now - HOUR).length === MOST_BAD) opts.tell({ kind: 'many-declined-shut', key: 'many-declined-shut', note: 'So many cards were declined with online orders in the last hour that no more are taken until it is over. The links you send work as always.' }); if (!a.web || now < rest || bad(now - SPAN).length < ALL_BAD) return; rest = now + 3 * SPAN; opts.tell({ kind: 'many-declined', key: 'many-declined', note: 'Many cards were declined online in ten minutes, as when somebody tries out stolen cards. For half an hour only one card at a time is taken with online orders. The links you send work as always.' }); }
  /* @hub @permission — whether cards are being tried out: on this link, or, with no link, by strangers */
  function abuse(link, from) {
    const now = Date.now(), many = 'Too many tries. Please pay ' + place + '.', home = opts.home && opts.home(from) ? HOME : 1, l = (tried.get(from) || []).filter(function (t) { return t > now - SPAN && t <= now; }); if (l.length >= TRIES * home) return no(many);
    const own = link && desk.view().links.get(link); if (own && own.here) { if (typedBad(own.check) >= BAD || typedBad() >= MOST_BAD) return no('Too many cards were declined. Take this payment another way.'); }
    else if (link) { if (desk.view().asks.filter(function (a) { return a.link === link && a.declined && a.endAt > now - HOUR; }).length >= BAD) return no(many); }
    else {
      const slow = now < rest || bad(now - SPAN).length >= ALL_BAD; if (bad(now - HOUR).length >= MOST_BAD) return no('Cards cannot be taken here right now. Please pay ' + place + '.'); cameFrom.forEach(function (x, k) { if (x.at < now - HOUR) cameFrom.delete(k); }); const his = function (a) { return (cameFrom.get(a.ask) || {}).from === from; }, out = desk.view().open.filter(function (a) { return a.web && !(slow && a.state === 'unknown'); });   /* slow: a card whose answer was lost does not hold the only place */
      if (home === 1 && wide(from) && bad(now - HOUR).filter(function (a) { return wide((cameFrom.get(a.ask) || {}).from || '') === wide(from); }).length >= WIDE_BAD) return no(many);
      if (bad(now - HOUR).filter(his).length >= (home > 1 ? EACH_BAD * home : slow ? 1 : EACH_BAD)) return no(many); if (out.length >= (slow ? 1 : OUT) || out.filter(his).length >= EACH_OUT * home) return no('Many cards are being checked at this moment. Try again in a minute.');
    }
    l.push(now); tried.set(from, l); if (tried.size > 5000) tried.forEach(function (x, k) { if (!x.some(function (t) { return t > now - SPAN; })) tried.delete(k); }); return null;
  }
  if (desk) desk.declined(heard);
  /* @hub @card — begin: a card on its way. ask: what the desk writes down; more: facts that belong to it, all or none; again: the phone sent this number before and heard nothing. young: a hub that was just put back from an
     older copy may have forgotten that card, and the card company may not show it yet, so it says to wait: { refused, wait: true }, and the phone keeps the number */
  function young(ask, again) { if (opts.ready && !opts.ready()) return no('Our computer cannot save at this moment, so no card is taken. Press again in a minute, or ask us.', { wait: true }); const left = opts.fromCopy && again === true && !desk.view().byId.get(ask) ? COPY - (performance.now() - begun) : 0; return left > 0 ? no('The restaurant\'s computer was just started again and may not know yet whether this card was charged. Press again in ' + Math.max(2, Math.ceil(left / 60000)) + ' minutes, or ask us.', { wait: true }) : null; }
  /* @hub @card — see above */
  function begin(ask, c, from, more, again) { const why = young(ask.ask, again) || abuse(ask.link, from) || desk.begin(ask, c, more); if (!why && ask.web) cameFrom.set(ask.ask, { from: from, at: Date.now() }); return why; }
  /* @hub @card @money — the check behind a link: {link, c}, or why there is none */
  function find(id) { const l = isTry(id) ? desk.view().links.get(id) : null, c = l && desk.checks().byId.get(l.check); return !l || !c || !c.known ? { state: 'none' } : l.off || c.gone || l.at < Date.now() - (l.here ? HOUR : KEEP) ? { state: 'over' } : { link: l, c: c }; }
  /* @hub @card @money — see above */
  function pay(j, from) { const r = judged(j, from); if (r.refused && !r.wait && j.again === true && typeof j.epoch === 'string' && j.epoch && j.epoch !== opts.epoch() && isTry(j.try) && !desk.view().byId.get(j.try)) { r.refused += ' A card that was sent before may have been charged already: ask us before you pay.'; r.wait = true; } r.epoch = opts.epoch(); return r; }
  /* @hub @card @money — the same, without a word on how certain a no is */
  function judged(j, from) {
    if (!isTry(j.try)) return no('That did not work. Load this page again.'); const old = desk.view().byId.get(j.try); if (old) return old.link && old.link === j.id ? { ok: true } : no('That did not work. Load this page again.');
    const wait = young(j.try, j.again); if (wait) return wait;   /* before a word about the link, which the copy may not know either. Any other no from here on is certain: this card was not charged; unless the first press went to this hub before it was put back from a copy (pay, epoch) */
    const f = find(j.id); if (!f.c) return no('This link does not work any more. Please ask us.'); if (!offer()) return no('Cards cannot be taken here right now. Please pay ' + place + '.');
    const s = f.c.sums; if (s.due <= 0) return no('Nothing is left to pay.', { again: true }); if (desk.view().open.some(function (a) { return a.check === f.c.id; })) return no('It is being paid at this moment. Look again in a minute.', { again: true });
    if (!cents(j.due) || !cents(j.tip) || j.due + j.tip > 1e7) return no('That sum is not right.'); if (j.due !== s.due) return no('The bill changed. Look at it again.', { again: true }); const c = card(j.card); if (c.refused) return c;
    return begin(Object.assign({ ask: j.try, by: f.link.by, check: f.c.id, pay: 'w' + j.try, cents: s.due, tip: j.tip, link: f.link.link }, C.partyStamp(f.c)), c, from, null, j.again) || { ok: true };
  }
  /* @hub @card — what became of a card, in a guest's words: asked, paid, no (and why), unknown. What a manager wrote about it is not for the guest */
  function said(a) { return a.state === 'paid' ? { state: 'paid', cents: a.got == null ? a.cents + a.tip : a.got, last4: a.last4, brand: a.brand } : a.state === 'no' ? { state: 'no', why: a.settle && !a.declined ? 'We looked it up: your card was not charged' : (a.why || 'Declined').slice(0, 200) } : { state: a.state === 'unknown' ? 'unknown' : 'asked' }; }
  /* @hub @card @money — see above */
  function state(j) {
    const f = find(j.id), set = opts.set(), a = isTry(j.try) ? desk.view().byId.get(j.try) : null; const mine = a && a.link === j.id ? { try: said(a) } : {}; if (!f.c) return Object.assign({ epoch: opts.epoch(), state: f.state }, f.state === 'over' ? mine : {}); const c = f.c, o = offer(), paid = c.pays.reduce(function (n, p) { return n + p.cents + p.tip; }, 0) - c.refunds.reduce(function (n, r) { return n + r.cents + r.tip; }, 0);
    return Object.assign({ epoch: opts.epoch(), state: !c.pays.length && c.lines.every(function (x) { return x.off; }) ? 'empty' : c.sums.due <= 0 ? 'paid' : o ? 'open' : 'off', name: set.bizName || 'Your bill', place: place, top: set.receiptTop || '', no: c.no, table: c.table || '', due: Math.max(0, c.sums.due), tipOn: c.sums.gifts ? C.tipOn(c, Math.max(0, c.sums.due)) : undefined, total: c.sums.total, tax: c.sums.tax, taxes: c.sums.levies.length ? [{ name: 'Sales tax', cents: c.sums.salesTax }].concat(c.sums.levies.map(function (v) { return { name: v.name, cents: v.cents }; })) : undefined, grat: c.sums.grat || undefined, gratWords: c.sums.grat ? P.gratuity(c) : undefined, off: c.sums.dealt, paid: paid, lines: c.lines.filter(function (x) { return !x.off; }).map(function (x) { return { qty: x.qty, name: x.name, cents: x.comp ? 0 : C.lineCents(x), more: x.mods.map(function (m) { return m.name; }).join(', ') }; }) }, mine, o || {}, o && /^sale_/.test(c.id) ? { tips: null } : o && c.sums.grat && o.tips ? { tips: [] } : {});   /* nobody tips an auction's cashier */
  }
  return { offer: offer, card: card, begin: begin, pay: pay, state: state, said: said, ask: function (id) { return desk ? desk.view().byId.get(id) || null : null; } };
}
module.exports = { payDoor: payDoor };

});
def("practice/auction.js", {"./open":"practice/open.js","./keep":"practice/keep.js","./sale":"practice/sale.js","../modules/staff":"modules/staff.js","../modules/timeclock":"modules/timeclock.js","../modules/settings":"modules/settings.js","../modules/lots":"modules/lots.js","../modules/menu":"modules/menu.js","../modules/checks":"modules/checks.js","../modules/cards":"modules/cards.js","../modules/schedule":"modules/schedule.js","../modules/stock":"modules/stock.js","../modules/floor":"modules/floor.js","../modules/till":"modules/till.js","../modules/tips":"modules/tips.js","../modules/online":"modules/online.js","../modules/print":"modules/print.js","../modules/past":"modules/past.js","../modules/sale":"modules/sale.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @demo @hub @auction — THE PRACTICE AUCTION'S HUB: the modules an auction house's hub runs, with a sample sale on it (facts/practice/open.js, sale.js). It keeps to a place of its own on the device */
const { practiceShop } = require('./open'); require('./keep').as('custompos-practice-auction', 'custompos_practice_auction');
module.exports = practiceShop({ shop: require('./sale'), online: false, modules: [require('../modules/staff').STAFF, require('../modules/timeclock').TIMECLOCK, require('../modules/settings').SETTINGS, require('../modules/lots').LOTS, require('../modules/menu').MENU, require('../modules/checks').CHECKS, require('../modules/cards').CARDS, require('../modules/schedule').SCHEDULE, require('../modules/stock').STOCK, require('../modules/floor').FLOOR, require('../modules/till').TILL, require('../modules/tips').TIPS, require('../modules/online').ONLINE, require('../modules/print').PRINT, require('../modules/past').PAST, require('../modules/sale').SALE] });

});
def("practice/keep.js", {}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @demo @storage @permission — A PRACTICE SHOP ON THIS DEVICE, only after somebody said yes: its record in the browser's own database, and one small mark that says it is there. Before a yes nothing
   is written at all, and `clear` leaves nothing. One window at a time writes: whoever opens it last. A window that was open before finds a name on the record that is not its own, and stops */
let NAME = 'custompos-practice', MARK = 'custompos_practice';
/* @storage — other names than the restaurant's, for another practice shop: said once, before anything else */
function as(name, mark) { NAME = name; MARK = mark; }
let db = null, mine = '', written = null, next = null, busy = null, extra = null, lost = null;
/* @storage — whether a yes was given here before */
function has() { try { return localStorage.getItem(MARK) === 'yes'; } catch (e) { return false; } }
/* @storage — one request of the database as a promise */
function wait(r) { return new Promise(function (ok, no) { r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; }); }
/* @storage — a whole transaction: it is on the disk when this ends, or it says why not */
function done(tx) { return new Promise(function (ok, no) { tx.oncomplete = function () { ok(); }; tx.onabort = tx.onerror = function () { no(tx.error || new Error('it was not kept')); }; }); }
/* @storage — the database, made the first time */
async function base() {
  if (db) return db; const r = indexedDB.open(NAME, 1); r.onupgradeneeded = function () { r.result.createObjectStore('facts'); r.result.createObjectStore('meta'); };
  let late = false; const slow = new Promise(function (ok, no) { setTimeout(function () { late = true; no(new Error('this browser does not answer')); }, 6000); }), got = wait(r).then(function (d) { if (late) d.close(); return d; });
  db = await Promise.race([got, slow]); db.onversionchange = function () { db.close(); db = null; }; db.onclose = function () { db = null; }; return db;
}
/* @storage @startup — takes the record for this window and reads it: {shop, from, more}, or null when there is none. One that is damaged, or of a kind this page does not know, is not opened */
async function load() {
  mine = Array.from(crypto.getRandomValues(new Uint8Array(8)), function (b) { return b.toString(16).padStart(2, '0'); }).join(''); written = null; lost = null;
  const tx = (await base()).transaction(['facts', 'meta'], 'readwrite'), end = done(tx), meta = tx.objectStore('meta'), m = await wait(meta.get('shop')), facts = m ? await wait(tx.objectStore('facts').getAll()) : []; meta.put(mine, 'window'); await end;
  if (!m) return null; if (m.v !== 1 || !m.shop || !facts.length || facts.length !== m.n) throw new Error('what was kept is damaged'); if (!m.more || typeof m.more !== 'object') m.more = {}; written = { epoch: m.shop.epoch, n: m.n }; extra = m.more; return { shop: Object.assign({}, m.shop, { master: facts }), from: m.from, more: m.more };
}
/* @storage — writes what is new since the last time, all of it or nothing. Where another window cleared it, nothing is made again */
async function write(s) {
  if (!has()) throw lost = lost || new Error('taken');
  const tx = (await base()).transaction(['facts', 'meta'], 'readwrite'), end = done(tx), meta = tx.objectStore('meta'), facts = tx.objectStore('facts'); end.catch(function () { return null; });
  if (await wait(meta.get('window')) !== mine) { lost = lost || new Error('taken'); tx.abort(); if (!has()) gone(); throw lost; }
  try {
    let at = written && written.epoch === s.shop.epoch && written.n <= s.n ? written.n : 0; if (!at) facts.clear(); for (let i = at; i < s.n; i++) facts.put(s.shop.master[i], i);
    const rest = Object.assign({}, s.shop); delete rest.master; meta.put({ v: 1, n: s.n, shop: rest, from: s.from, more: extra }, 'shop'); } catch (e) { tx.abort(); throw e; } await end; written = { epoch: s.shop.epoch, n: s.n };
}
/* @storage — keeps this state. A promise that ends when it is on the disk; states that come while one is written go together */
function save(shop, from) { next = { shop: shop, n: shop.master.length, from: from }; if (!busy) busy = (async function () { try { while (next) { const s = next; next = null; await write(s); } } finally { busy = null; } })(); return busy; }
/* @storage @station — the small things the screens remember, kept with the next state */
function more(v) { extra = v; }
/* @storage — takes the whole database away */
function gone() { if (db) db.close(); db = null; indexedDB.deleteDatabase(NAME); }
/* @storage @permission — a yes: from here on it is kept. Kept whole, or not a bit of it is left. What was kept before is written over (ask first: has), and stays when that does not work */
async function start(shop, from) {
  const more = extra, was = has(); mine = ''; try { localStorage.setItem(MARK, 'yes'); await load().catch(function (e) { if (!db) throw e; }); written = null; extra = more; await save(shop, from); } catch (e) { if (!was) { try { localStorage.removeItem(MARK); } catch (x) { /* it is not there */ } try { gone(); } catch (x) { /* there is none */ } } throw e; }
}
/* @storage @permission — takes all of it off this device, the mark first */
async function clear() {
  try { localStorage.removeItem(MARK); } catch (e) { /* there is none */ } next = null; if (busy) await busy.catch(function () { return null; });
  const tx = (await base()).transaction(['facts', 'meta'], 'readwrite'), end = done(tx); tx.objectStore('facts').clear(); tx.objectStore('meta').clear(); await end; written = null; extra = null; gone();
}
/* @storage — whether another window has it now */
async function taken() { if (!mine || !has()) return !has(); const tx = (await base()).transaction('meta', 'readonly'); return await wait(tx.objectStore('meta').get('window')) !== mine; }
module.exports = { as: as, has: has, load: load, save: save, more: more, start: start, clear: clear, taken: taken };

});
def("practice/node.js", {"../station/crypto-shim":"station/crypto-shim.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @demo @hub — what Node gives the hub's server, for a server that runs inside a web page (facts/practice/build.js): bytes, hashes, a web server that is only a function, and a disk that is not there.
   The practice restaurant runs the real facts/server.js on these, so it keeps the same rules as a real shop's hub. Nothing here is used by a real hub */
const S = require('../station/crypto-shim');
/* @demo — bytes that can say themselves as text, as Node's Buffer does. Only what the server uses */
class Bytes extends Uint8Array {
  toString(enc) { if (enc === 'hex') return Array.from(this, function (b) { return b.toString(16).padStart(2, '0'); }).join(''); return new TextDecoder().decode(this); }
}
/* @demo — text (utf8 or hex), a list or other bytes, as Bytes */
function from(v, enc) { if (typeof v !== 'string') return new Bytes(v); if (enc === 'hex') return new Bytes((v.match(/../g) || []).map(function (h) { return parseInt(h, 16); })); return new Bytes(new TextEncoder().encode(v)); }
/* @demo — several pieces as one */
function concat(list) { const out = new Bytes(list.reduce(function (n, b) { return n + b.length; }, 0)); let at = 0; list.forEach(function (b) { out.set(b, at); at += b.length; }); return out; }
const Buf = { from: from, concat: concat, byteLength: function (t) { return typeof t === 'string' ? new TextEncoder().encode(t).length : t.length; } };
/* @demo — what one hash gives: words in hex, or the bytes */
function out(bytes, enc) { const hex = S.sha256hex(bytes); return enc === 'hex' ? hex : from(hex, 'hex'); }
/* @demo — SHA-256 of what it was given, as Node's createHash */
function createHash(alg) { if (String(alg).toLowerCase() !== 'sha256') throw new Error('only sha256 here'); const parts = [], h = { update: function (v) { parts.push(typeof v === 'string' ? from(v) : v); return h; }, digest: function (enc) { return out(parts.length === 1 ? parts[0] : concat(parts), enc); } }; return h; }
/* @demo @permission — HMAC-SHA-256, as Node's createHmac: what signs a PIN pass */
function createHmac(alg, key) {
  let k = typeof key === 'string' ? from(key) : from(key); if (k.length > 64) k = createHash(alg).update(k).digest(); const pad = function (x) { const b = new Bytes(64).fill(x); k.forEach(function (v, i) { b[i] ^= v; }); return b; }, inner = createHash(alg).update(pad(0x36)), h = { update: function (v) { inner.update(v); return h; }, digest: function (enc) { return createHash(alg).update(pad(0x5c)).update(inner.digest()).digest(enc); } }; return h;
}
/* @demo @permission — whether two of the same length are the same */
function timingSafeEqual(a, b) { if (a.length !== b.length) throw new Error('two lengths'); let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; }
/* @demo — bytes nobody can guess */
function randomBytes(n) { return globalThis.crypto.getRandomValues(new Bytes(n)); }
/* @demo — what there is nothing to do for, and what cannot be done */
const nothing = function () { return undefined; }, noDisk = function () { throw new Error('there is no disk in a web page'); };
/* @demo @hub — a web server that listens to nobody: `answer` hands it one request and gives back what it said */
function createServer(handler) {
  return { once: nothing, on: nothing, address: function () { return { port: 0 }; }, listen: function (port, host, ready) { setTimeout(ready, 0); }, close: function (done) { if (done) setTimeout(done, 0); }, closeAllConnections: nothing,
    /* @demo @hub — one request {method, url, headers, body, from}: a promise of {status, headers, text} */
    answer: function (q) { return new Promise(function (ok) {
      const heads = {}, on = {}, res = { headersSent: false, on: nothing, setHeader: function (k, v) { heads[k.toLowerCase()] = String(v); }, writeHead: function (code, h) { res.headersSent = true; res.code = code; Object.keys(h || {}).forEach(function (k) { heads[k.toLowerCase()] = String(h[k]); }); }, end: function (t) { res.headersSent = true; ok({ status: res.code || 200, headers: heads, text: t == null ? '' : String(t) }); } };
      const socket = { remoteAddress: q.from || 'here', end: nothing, destroy: nothing }, headers = {}; Object.keys(q.headers || {}).forEach(function (k) { headers[k.toLowerCase()] = String(q.headers[k]); });
      const req = { method: q.method, url: q.url, headers: headers, socket: socket, setTimeout: nothing, destroy: nothing, on: function (n, f) { on[n] = f; return req; } }; handler(req, res);
      setTimeout(function () { if (q.body && on.data) on.data(from(q.body)); if (on.end) on.end(); }, 0);
    }); } };
}
const path = { sep: '/', join: function () { return Array.from(arguments).join('/'); }, resolve: function () { return Array.from(arguments).join('/'); }, dirname: function (p) { return String(p).replace(/\/[^/]*$/, ''); }, basename: function (p) { return String(p).split('/').pop(); }, relative: noDisk, isAbsolute: function (p) { return p[0] === '/'; } };
const fs = { existsSync: function () { return false; }, mkdirSync: noDisk, readFileSync: noDisk, writeFileSync: noDisk };
module.exports = { Buffer: Buf, crypto: { createHash: createHash, createHmac: createHmac, timingSafeEqual: timingSafeEqual, randomBytes: randomBytes }, http: { createServer: createServer }, path: path, fs: fs, process: { env: {} }, later: function (f) { return setTimeout(f, 0); } };

});
def("practice/open.js", {"../server":"server.js","../hub/hub":"hub/hub.js","./node":"practice/node.js","../cards/practice":"cards/practice.js","./keep":"practice/keep.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @demo @hub — THE HUB OF A PRACTICE SHOP: facts/server.js as every shop runs it, inside the page (facts/practice/build.js). Its record is in this page's memory, and on this device only when whoever tries it
   said yes (facts/practice/keep.js). Cards are the practice reader's, texts go to the pretend phone: nothing here leaves the browser. Which shop it is: hub.js (a restaurant) and auction.js */
const { startHubServer } = require('../server'), { makeHub } = require('../hub/hub'), { crypto } = require('./node'), { practice } = require('../cards/practice'), keep = require('./keep');
/* @demo — letters nobody can guess */
const secret = function () { return crypto.randomBytes(24).toString('hex'); };
/* @demo @sms — texts that go nowhere: each is handed to `got`, which shows it on the pretend phone */
function pretendTexts(got) {
  const all = {}, off = function () { return { status: 'off', why: 'this is only for practice' }; };
  return { on: true, status: function (keys) { const o = {}; (keys || []).forEach(function (k) { if (all[k]) o[k] = all[k]; }); return { on: true, texts: o }; }, replies: function () { return []; }, callback: function () { return 403; }, stopNumbers: off, allow: off, cancel: off, close: function () { return undefined; },
    send: function (j) { if (!all[j.key]) { all[j.key] = { status: 'sent', at: Date.now() }; got({ body: String(j.body || '') }); } return Promise.resolve({ status: 'sent' }); } };
}
/* @demo @customer — e-mails that go nowhere: each is handed to `got`, which shows it on the pretend phone (the real ones: mails/mails.js) */
function pretendMails(got) {
  const all = new Map(); let first = true, ask = null; const some = function (order, kind) { return Array.from(all.values()).some(function (m) { return m.order === order && (!kind || m.kind === kind) && m.status === 'sent'; }); };
  /* @demo @customer — one letter, with its words as they are true now */
  const send = function (l) { const m = all.get(l.key); if (m && m.status !== 'waiting') return m; const w = l.text ? l : ask ? ask(l) : 'wait', now = { kind: l.kind, order: l.order, status: w === 'wait' ? 'waiting' : w ? 'sent' : 'dropped', at: Date.now() }; all.set(l.key, now); if (w === 'wait') setTimeout(function () { send(l); }, 700); else if (w) got({ to: l.to, subject: w.subject, html: w.html }); return now; };
  return { on: true, fresh: function () { return first; }, from: function () { return 0; }, begin: function (l) { first = false; l.forEach(this.lost); }, lost: function (l) { all.set(l.key, { kind: l.kind, order: l.order, status: 'dropped', at: Date.now() }); }, truth: function (fn) { ask = fn; }, has: function (k) { return all.has(k); }, told: some, knows: function (o) { return some(o); }, send: send, now: function (l) { return Promise.resolve(send(l)); }, close: function () { return undefined; },
    status: function (orders) { const o = {}; (orders || []).forEach(function (k) { const l = Array.from(all.values()).filter(function (m) { return m.order === k && m.kind !== 'new'; }); if (l.length) o[k] = l; }); return { on: true, from: 'orders@example.com', trouble: '', mails: o }; } };
}
/* @demo @hub @startup — the hub of one practice shop. kind: {kind: store or nothing, modules, shop: {fill, PEOPLE, NAME}, online: whether cards are taken on a guest's phone}. Gives what its page needs: {open, keep, people, name} */
function practiceShop(kind) {
/* @demo @hub @startup — opens it. saved: what keep.load gave, or null for a new one with its sample days. o: {save(snapshot), text(one), mail(one)}. Gives {ask, facts, tokens, from, close} */
async function open(saved, o) {
  let last = null; const store = { load: function () { return saved ? saved.shop : last && JSON.parse(JSON.stringify(last)); }, save: function (s) { last = s; o.save(s); return true; } };
  /* the sample days are written before anybody is asked who they are: they lie in the past, and no PIN of today is good for then. After this every entry is judged as in a real one */
  let from = saved ? saved.from : 0; if (!saved) { const first = makeHub({ persist: store, authority: null, notify: function () { return undefined; } }); await kind.shop.fill(first, Date.now()); from = first.head; }
  const door = secret(), s = await startHubServer({ kind: kind.kind, store: store, modules: kind.modules, adminKey: door, grantSecret: secret(), texts: pretendTexts(o.text), mails: o.mail && kind.kind === 'store' ? pretendMails(o.mail) : null, notify: function (a) { console.warn('[practice] ' + (a && a.kind)); },
    cards: { readers: [{ reader: 'practice', name: 'Practice reader', practice: true }], driver: practice({ kind: true }), online: kind.online ? { field: 'practice-card.html', practice: true } : null } });
  /* @demo @hub — one request of one screen */
  const ask = function (screen, method, url, headers, body) { return s.server.answer({ method: method, url: url, headers: headers, body: body, from: screen }); };
  return { ask: ask, facts: function () { return s.hub.facts(); }, from: from, close: s.close, last: function () { return last; },
    /* @demo @station — a key for one of the screens. The one it had before stops working, as with a tablet that is replaced */
    key: async function (screen) { const r = JSON.parse((await ask('office', 'POST', '/v2/admin/enroll', { 'x-custompos-admin': door }, JSON.stringify({ station: screen, by: 'practice' }))).text); if (!r.token) throw new Error(r.refused || 'no key'); return r.token; } };
}
return { open: open, keep: keep, people: kind.shop.PEOPLE, name: kind.shop.NAME };
}
module.exports = { practiceShop: practiceShop };

});
def("practice/sale.js", {"./write":"practice/write.js","../modules/sale":"modules/sale.js","../modules/lots":"modules/lots.js","../modules/checks":"modules/checks.js","../../packs/auction/house/books.js":"../packs/auction/house/books.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @demo @auction @catalog — THE SAMPLE AUCTION HOUSE: a made-up house, last week's sale that is all settled, and today's, half of it sold: some buyers have paid, some have not, and the rest of the lots wait for whoever
   tries it. No name, lot or price here is a real one's. It is written as facts, like everything else (facts/practice/auction.js), and what people paid is worked out by the same books as in a real house */
const { write, dice, team, lock } = require('./write'), SALE = require('../modules/sale'), LOTS = require('../modules/lots'), CH = require('../modules/checks'), B = require('../../packs/auction/house/books.js');
const NAME = 'Sample Barn Auctions', MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR, flat = function (bp) { return [{ uptoCents: null, bp: bp }]; };
const PEOPLE = team([['june', 'June', 'owner', '1111', '', 0], ['walt', 'Walt', 'manager', '2222', 'cashier', 22], ['tess', 'Tess', 'staff', '3333', 'clerk', 16], ['cal', 'Cal', 'staff', '4444', 'pick-up', 15]]);
/* who sells: name, phone, commission, a fee for each lot */
const SELLERS = [['Hollis family', '555-0141', 2000, 0], ['Dana Whitlow', '555-0142', 2500, 0], ['Prairie Feed Co.', '555-0143', 1500, 500]];
/* who bids: name, phone, a tax certificate, and how */
const BIDDERS = [['Ruth Ames', '555-0101'], ['Gil Bright', '555-0102'], ['Otto Crane', '555-0103', 'FARM-2207'], ['Ivy Dalton', '555-0104'], ['Marcus Eads', '555-0105'], ['Nell Fry', '555-0106', '', 'online'], ['Hank Goss', '555-0107'], ['Lena Hale', '555-0108', 'RESALE-118'], ['Arlo Ives', '555-0109'], ['June-Marie Kerr', '555-0110', '', 'phone']];
/* the lots of today: title, how many, whose (0 is the house), what kind of goods, what one brings in dollars, who gets it (0: it passed, or its seller bought it back when there is a price), and how it is sold. Without a price it has not come up yet */
const TODAY = [['Oak dresser with mirror', 1, 1, 'general', 145, 1], ['Cast iron skillets', 3, 1, 'general', 22, 4, 'each'], ['Box of kitchen towels and linens', 1, 1, 'general', 10, 1], ['Quilt, wedding ring pattern', 1, 1, 'general', 210, 6], ['Milk crates', 6, 3, 'general', 4, 9, 'each'], ['Wood stove', 1, 2, 'general', 380, 2], ['Set of 6 dining chairs', 6, 1, 'general', 90, 8, 'onemoney'], ['Banjo, needs strings', 1, 2, 'general', 125, 5], ['Hand planes, choice', 4, 2, 'general', 35, 7, 'choice'],
  ['Galvanized tubs', 2, 3, 'general', 18, 1, 'each'], ['Hay rake', 1, 3, 'farm', 650, 3], ['Post hole digger, for a tractor', 1, 3, 'farm', 425, 3], ['Feed troughs', 5, 3, 'farm', 30, 9, 'each'], ['Mantel clock', 1, 1, 'general', 0, 0], ['Fishing rods and reels', 1, 2, 'general', 55, 5], ['Riding mower, runs', 1, 2, 'general', 540, 10], ['Pressure canner', 1, 1, 'general', 40, 4], ['Box of fruit jars', 1, 1, 'general', 12, 4],
  ['Cedar chest', 1, 1, 'general'], ['Rocking chair', 1, 1, 'general'], ['Workbench with vise', 1, 2, 'general'], ['Chain saw, 18 inch', 1, 2, 'general'], ['Log chains', 4, 3, 'farm'], ['Flatbed trailer, 16 ft, with title', 1, 3, 'titled'], ['Stock tank, 300 gallon', 1, 3, 'farm'], ['Porch swing', 1, 1, 'general'], ['Pocket watch', 1, 1, 'general'], ['Box of old postcards', 1, 1, 'general'], ['Table saw', 1, 2, 'general'], ['Garden cultivator', 1, 3, 'farm'], ['Leather saddle', 1, 2, 'general'], ['Egg baskets', 3, 3, 'general'], ['Upright freezer', 1, 0, 'general'], ['Folding tables', 8, 0, 'general']];
const BEFORE = [['Pie safe', 1, 1, 'general', 260, 1], ['Anvil, 120 lb', 1, 2, 'general', 410, 7], ['Milk cans', 4, 3, 'farm', 28, 9, 'each'], ['Treadle sewing machine', 1, 1, 'general', 75, 4], ['Hand tools', 1, 2, 'general', 60, 5], ['Rolls of barbed wire', 6, 3, 'farm', 35, 3, 'each'], ['Butter churn', 1, 1, 'general', 95, 2], ['Oil lamps', 2, 1, 'general', 32, 8, 'each'], ['Hay hooks', 1, 3, 'farm', 15, 7], ['Church pew', 1, 2, 'general', 150, 0]];
/* @demo @hub @fact — writes the sample house onto an empty hub, as it stands at `now` */
async function fill(hub, now) {
  const list = [], roll = dice(4099); let n = 0; const add = function (at, type, p, who) { list.push({ at: Math.round(at), type: type, p: p, who: who || 'june', station: 'Desk', id: null }); }, id = function (k) { return 'sample-' + k + '-' + (++n); }, dayOf = function (t) { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const first = now - 9 * DAY; for (const p of PEOPLE) add(first, 'employee.set', { empId: p.id, set: { name: p.name, role: p.role, dept: p.dept, pin: await lock(p) } }); PEOPLE.forEach(function (p) { if (p.rate) add(first, 'pay.rate', { empId: p.id, cents: p.rate * 100, from: first }); });
  add(first, 'settings.set', { set: { bizName: NAME, receiptTop: 'A practice auction house', taxRate: 0.08 } }); SELLERS.forEach(function (s, i) { add(first, 'person.set', { person: 's' + (i + 1), by: 'walt', set: { name: s[0], phone: s[1] } }, 'walt'); }); BIDDERS.forEach(function (b, i) { add(first + MIN, 'person.set', { person: 'b' + (i + 1), by: 'walt', set: Object.assign({ name: b[0], phone: b[1], idSeen: b[3] !== 'online' }, b[2] ? { cert: b[2] } : {}) }, 'walt'); });
  /* @demo @auction — one sale from its first word on: o {id, name, at: when it begins, lots, pays: which numbers pay, out: which take their lots, all: it is over} */
  const sale = function (o) {
    const mine = [], put = function (at, type, p, who) { mine.push({ type: type, payload: p, at: at, actor: who || 'june' }); add(at, type, p, who); }, by = function (at, type, p, who) { put(at, type, Object.assign({ sale: o.id, by: who }, p), who); }; let t = o.at - 3 * HOUR;
    put(t, 'sale.set', { sale: o.id, set: { name: o.name, date: dayOf(o.at), place: '', floor: flat(1000), online: flat(1500), taxMilli: 8000, premiumTaxed: true, classes: { general: 'exemptWithCert', farm: 'exemptWithCert', titled: 'exempt', other: 'exemptWithCert' }, first: 101, words: 'Everything goes home by Friday at 5. This is a practice bill.', state: 'open' } }); SELLERS.forEach(function (s, i) { put(t + MIN, 'seller.set', { sale: o.id, person: 's' + (i + 1), set: { steps: flat(s[2]), kind: 'flat', basis: 'line', lotFee: s[3] } }); });
    o.lots.forEach(function (l, i) { put(t + 2 * MIN + i, 'lot.set', { lotId: o.id + '-' + (i + 1), set: Object.assign({ sale: o.id, lotNo: String(i + 1), title: l[0], qty: l[1], goods: l[3] }, l[2] ? { seller: 's' + l[2] } : {}) }, 'tess'); }); if (!o.all) put(t + 5 * MIN, 'seller.cost', { sale: o.id, id: id('cost'), person: 's3', cents: 7500, what: 'Hauling' });
    BIDDERS.forEach(function (b, i) { by(o.at - 40 * MIN + i * 3 * MIN, 'bidder.in', Object.assign({ person: 'b' + (i + 1), no: String(101 + i), channel: b[3] || 'floor' }, b[2] ? { cert: b[2] } : {}), 'walt'); }); t = o.at;
    o.lots.forEach(function (l, i) { if (l.length < 6) return; t += (60 + roll(50)) * 1000; const q = l[6] === 'choice' ? 1 : l[1]; by(t, 'hammer.fall', Object.assign({ id: id('fall'), lot: o.id + '-' + (i + 1), lotNo: String(i + 1), title: l[0], as: l[5] ? 'sold' : l[4] ? 'buyback' : 'passed', unitCents: l[4] * 100, qty: q, mode: l[6] || 'each', goods: l[3] }, l[5] ? { no: String(100 + l[5]), channel: BIDDERS[l[5] - 1][3] || 'floor' } : {}, l[2] ? { seller: 's' + l[2] } : {}), 'tess'); });
    /* what is known now, for the books: a bill, a statement */
    const known = function () { const of = function (m) { return m.fold(mine.map(function (x, i) { return Object.assign({ id: 'x/' + i, aggregate: m.AGG, station: 'Desk', hlc: { t: x.at, c: i, id: 'Desk' } }, x); }).filter(function (x) { return m === CH ? /^check\./.test(x.type) : m === LOTS ? /^lot\./.test(x.type) : !/^(check|lot)\./.test(x.type); })); }; return { sale: of(SALE), lots: of(LOTS), checks: of(CH) }; };
    o.pays.forEach(function (b, i) { const no = String(100 + b), due = B.bill(known(), o.id, no).balanceCents; if (!(due > 0)) return; t += 2 * MIN; if (i % 3 === 2) { by(t, 'buyer.pay', { pay: id('pay'), no: no, how: 'check', cents: due, ref: String(2100 + 7 * i) }, 'walt'); return; } const c = SALE.checkId(o.id, no, 's' + (++n)), w = function (type, p) { put(t, type, Object.assign({ id: c, by: 'walt' }, p), 'walt'); }; w('check.open', { no: no, taxPpm: 0, set: { kind: 'counter', name: BIDDERS[b - 1][0] } }); w('check.item', { line: 'l1', item: 'auction-bill', name: o.name + ', number ' + no, cents: due, qty: 1 }); w('check.pay', Object.assign({ pay: id('pay'), cents: due, tip: 0 }, i % 3 ? { how: 'machine' } : { how: 'cash', given: Math.ceil(due / 2000) * 2000 })); });
    o.out.forEach(function (b) { const l = B.bill(known(), o.id, String(100 + b)).falls.map(function (f) { return f.id; }); if (l.length) { t += MIN; by(t, 'lots.out', { ids: l }, 'cal'); } });
    if (o.all) { SELLERS.forEach(function (s, i) { const due = B.statement(known(), o.id, 's' + (i + 1)).netCents; if (due > 0) put(t + DAY + i * MIN, 'seller.paid', { sale: o.id, id: id('paid'), person: 's' + (i + 1), cents: due, how: 'check', ref: String(880 + i) }); }); put(t + DAY + HOUR, 'sale.set', { sale: o.id, set: { state: 'closed' } }); }
  };
  add(first + 2 * MIN, 'till.open', { till: id('till'), by: 'walt', at: 'Desk', cents: 30000 }, 'walt'); const all = BIDDERS.map(function (b, i) { return i + 1; }); sale({ id: 'before', name: 'Barn and kitchen sale', at: now - 7 * DAY, lots: BEFORE, pays: all, out: all, all: true }); sale({ id: 'today', name: 'Hollis farm estate', at: now - 55 * MIN, lots: TODAY, pays: [4, 9, 2], out: [4] });
  write(hub, list, now);
}
module.exports = { fill: fill, PEOPLE: PEOPLE, NAME: NAME };

});
def("practice/write.js", {"../core/event":"core/event.js","../core/hlc":"core/hlc.js","../core/registry":"core/registry.js","../core/staff":"core/staff.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @demo @hub @fact — what the sample shops share: a team with PINs, numbers that look like chance, and the way their days get onto an empty hub (facts/practice/shop.js, sale.js) */
const ev = require('../core/event'), { makeClock } = require('../core/hlc'), registry = require('../core/registry'), S = require('../core/staff');
/* @demo @employee — people from [id, name, role, PIN, job, rate]. Their PINs stand on the sign-in page of the practice shop, and are for nothing else */
function team(l) { return l.map(function (p, i) { return { id: p[0], name: p[1], role: p[2], pin: p[3], dept: p[4], rate: p[5], salt: ('0' + (i + 1)).repeat(16) }; }); }
/* @demo @employee — the PIN of one of them as it is kept */
async function lock(p) { return { salt: p.salt, hash: await S.pinHash(p.pin, p.salt) }; }
/* @demo — numbers that look like chance and are the same every time, so the sample always adds up the same */
function dice(seed) { let s = seed; return function (n) { s = (s * 48271) % (2 ** 31 - 1); return s % n; }; }
/* @demo @hub @fact — writes what happened, [{at, type, p, who, station}], in the order it happened, each by its own screen's clock. p may be a function, asked when it is its turn; id is there after */
function write(hub, list, now) {
  const keys = {}, clocks = {}, by = {}, late = now - 1000; list.forEach(function (x, i) { x.i = i; if (x.at > late) x.at = late; }); list.sort(function (a, b) { return a.at - b.at || a.i - b.i; });
  list.forEach(function (x) { const st = x.station, def = registry.typeDef(x.type), p = typeof x.p === 'function' ? x.p() : x.p, bad = def.validate(p); if (bad) throw new Error('the sample ' + x.type + ': ' + bad); clocks[st] = clocks[st] || { at: 0, c: null }; clocks[st].at = x.at; clocks[st].c = clocks[st].c || makeClock(st, { now: function () { return clocks[st].at; } });
    const e = ev.makeEvent({ type: x.type, aggregate: def.aggregate, key: p.id || p.item || p.empId || 'shop', payload: p, hlc: clocks[st].c.now(), station: st, actor: x.who, at: x.at }); x.id = e.id; (by[st] = by[st] || []).push(e); });
  Object.keys(by).forEach(function (st) { keys[st] = hub.enroll(st, { by: 'the sample' }); const r = hub.receive({ token: keys[st], station: st, events: by[st] }), no = (r.eventAcks || []).find(function (a) { return !a.ok; }); if (r.refused || no) throw new Error('the sample was not taken: ' + (r.refused || no.reason)); });
}
module.exports = { write: write, dice: dice, team: team, lock: lock };

});
def("server.js", {"http":"=http","crypto":"=crypto","./hub/hub":"hub/hub.js","./hub/sqlite-store":"-hub/sqlite-store.js","path":"=path","fs":"=fs","./modules/define":"modules/define.js","../texts/texts":"-../texts/texts.js","../mails/mails":"-../mails/mails.js","./hub/pingrant":"hub/pingrant.js","./core/staff":"core/staff.js","./aggregates/timeclock":"aggregates/timeclock.js","./core/registry":"core/registry.js","../tools/check-shop":"-../tools/check-shop.js","./past":"-past.js","./cards/desk":"cards/desk.js","./online":"online.js","./pay":"pay.js","./news":"news.js","./store":"store.js","../tools/copy-shop":"-../tools/copy-shop.js","./core/event":"core/event.js","./core/hlc":"core/hlc.js","../hub.js":"-../hub.js","./modules/merchants":"-modules/merchants.js","./modules/staff":"modules/staff.js","./modules/timeclock":"modules/timeclock.js","./modules/settings":"modules/settings.js","./modules/lots":"modules/lots.js","./modules/board":"-modules/board.js","./modules/menu":"modules/menu.js","./modules/checks":"modules/checks.js","./modules/cards":"modules/cards.js","./modules/schedule":"modules/schedule.js","./modules/stock":"modules/stock.js","./modules/floor":"modules/floor.js","./modules/till":"modules/till.js","./modules/tips":"modules/tips.js","./modules/online":"modules/online.js","./modules/print":"modules/print.js","./modules/past":"modules/past.js","./modules/gifts":"modules/gifts.js","./modules/sale":"modules/sale.js","./cards/cardpointe":"-cards/cardpointe.js"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {

/* @facts @hub — THE FACTS HUB ON THE WIRE: enrol a device, take its facts, hand out what is new, say it is alive. Nothing else.
   This repo's own file (not imported). The origin shop's hub server is ~134 KB with its cards, texts and e-mail behind it; that is
   shop code and is not brought here (docs/V2-MODULAR-IMPORT.md, Stage 1). Everything that makes the engine safe lives in
   facts/hub/hub.js, which this only puts on HTTP:
     · a device writes only as itself: its token (shown once at enrolment, only its SHA-256 kept) must be enrolled as that station;
     · each fact is admitted once, checked against its hash, its registered type and its validator, then ordered;
     · the hub answers only after its SQLite store has the write (durable before it speaks), and a second hub on the same database
       will not start (the store holds an exclusive lock).
   Routes:
     GET  /v2/health          alive, epoch, head, the modules it runs — no secrets
     POST /v2/receive         a device proposes its own facts          body { station, token, events }
     POST /v2/pull            a device learns what came after its cursor  body { token, cursor, epoch, limit }
     POST /v2/pin-grant       a person's PIN, checked by the hub → a 30-minute pass  body { token, empId, pin }, or { token, grant } to renew
                              one still good (up to 12 hours from the PIN) → { ok, grant } | { ok: false, refused }   (only with a staff module;
                              the origin shop's own door and pass, facts/hub/pingrant.js)
     POST /v2/admin/enroll    the OPERATOR enrols a device             header x-custompos-admin; body { station, by }
     POST /v2/admin/revoke    the OPERATOR ends a device's access      header x-custompos-admin; body { station }
     POST /v2/admin/copy      a checked copy of the shop's data, beside it  header x-custompos-admin (tools/copy-shop.js)
     GET  /v2/admin/watch     who is behind, refusing or revoked       header x-custompos-admin
     POST /v2/text            a device asks for one text               header x-custompos-token; body { key, kind, to, body } or { cancel: key } or { stop: number }
     POST /v2/admin/stop      numbers never to text (an old system's list)  header x-custompos-admin; body { numbers } (tools/stop-list.js)
     POST /v2/mail            a store: what became of the e-mails about its orders; { test: true } sends one to the store itself   header x-custompos-token
     POST /v2/text-status     what became of its texts, and whether texting is on, and what customers wrote back   header x-custompos-token
     POST /v2/twilio/…        Twilio's own two calls back, believed only with its signature (texts/texts.js)
   THE SHARED RECORDS NEED A DEVICE KEY TOO: with --with-blob, everything under /api/ (orders, customers) answers only an enrolled device
   (header x-custompos-token). The one exception is a stored picture, asked for by its own 64-character hash, because an <img> sends no header.
     POST /v2/photo           a picture of something a store sells, as it is  header x-custompos-token (facts/store.js, which also answers /shop and /shop/<item>)
     GET  /app/<code>         the shop's own app (--app <file>), at an address that cannot be guessed; its first customer list is taken out
   Tokens ride in the body, never the URL. Every refusal is a JSON answer that says why: malformed 400, a sender with no key and a
   body over 64 KB 401, no or wrong operator key 403, no such route 404, too large 413.
   It listens on 127.0.0.1 by default; put a TLS proxy in front for anything beyond this machine (docs/HUB-SYNC.md).
   usage:  CUSTOMPOS_ADMIN_KEY=<long random> node facts/server.js --db ../custompos-hub-data/facts.db [--port 8790] [--host 127.0.0.1] [--with-blob] [--app <the shop's downloaded .html>]
           (--with-blob: the repo's hub.js also answers here — /api/db for records and the app's files — so a shop runs ONE hub)
           (--office: the OFFICE hub instead — the merchant book only, and the three office screens served from here. A hub hands every
            fact to every enrolled device, so the book has its own hub: a shop hub refuses merchant facts, this one refuses all others)
   Needs Node 22 or newer (node:sqlite). */
'use strict';
const http = require('http');
const crypto = require('crypto');
const { makeHub } = require('./hub/hub');
const { openSqliteStore } = require('./hub/sqlite-store');
const path = require('path');
const fs = require('fs');
const { assemble } = require('./modules/define');
const { openTexts, settingsFrom } = require('../texts/texts');
const MAILS = require('../mails/mails');
const { grantsFor } = require('./hub/pingrant');   /* the origin shop's own PIN pass (imported, unedited) */
const staffRules = require('./core/staff');
require('./aggregates/timeclock');   /* the fact types this hub knows; in Stage 2 each module registers its own */

const MAX_BODY = 8 * 1024 * 1024;   /* a whole receive of 1000 facts fits many times over */
const PREAUTH_MAX = 64 * 1024;      /* what a sender the hub cannot name may send before it is cut off */
const PREAUTH_MS = 15000;           /* and how long it has to send it */
const MAX_CONN = 256;               /* connections at once (a small shop has a handful of tablets) */
const registry = require('./core/registry');
const SERVED_ROOT = path.resolve(__dirname, '..');   /* the folder the repo's hub.js serves when mounted (--with-blob) */
/* what the mounted hub.js may answer here: its shared records and the app's own files — nothing else under the folder (stage-2 review) */
const FALLBACK_OK = /^\/(?:api\/[A-Za-z0-9_\/-]*|api\/blob\/[0-9a-f]{64}\.[a-z0-9]{1,8}|pos\.html|builder\.html|index\.html|facts\.bundle\.js|packs\/restaurant\/(?:(?:index|order|bill|practice-card)\.html|(?:engine|shop|register|pay|kitchen|me|office|week|reader|floor|day|deals|lists|bring|taxes|gifts|giftlist|paper|move|party|tips|hours|online|qr|order|offline|sw|amounts|shelf|intake|recipes|slips|printers|bill|cardform|link|typed|past|typing)\.js)|packs\/auction\/(?:feemath|hibid)\.js|packs\/auction\/house\/(?:index\.html|(?:engine|kind|ground|books|checkin|clerk|cashier|door|sheets|sellers|lots|office|sw)\.js)|packs\/store\/(?:(?:index|shop)\.html|(?:engine|kind|counter|orders|ship|mail|goods|import|back|office|shop|address|sw)\.js)|favicon\.ico)?$/;   /* api/blob/<sha256>.<ext>: a record's image, exactly as hub.js names it */
/* @facts @hub @crm — the office screens and what they load, by the exact address each answers at: the only files an --office hub serves */
const OFFICE_FILES = ['packs/auction/crm.html', 'packs/auction/pipeline.html', 'packs/auction/reconcile.html', 'packs/shared/book.js', 'packs/shared/crm.js',
  'packs/shared/pipeline.js', 'packs/shared/reconcile.js', 'packs/shared/office.js', 'facts.bundle.js'];
/* station names this hub's own services use, or that the judge trusts: never handed to a device over the operator door */
const RESERVED = /^(?:hub-services|v1-shadow|scriptdesk.*)$/i;

/* @facts @hub — the operator key check: SHA-256 both sides, compared in constant time */
function sameKey(given, key) { const a = crypto.createHash('sha256').update(String(given || '')).digest(), b = crypto.createHash('sha256').update(String(key)).digest(); return crypto.timingSafeEqual(a, b); }
/* @facts @hub — one JSON answer, never cached */
function send(res, code, body) { const s = JSON.stringify(body); res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Length': Buffer.byteLength(s) }); res.end(s); }
/* @facts @hub — a refusal that also ENDS the connection: a refused sender is cut off, never left streaming a body for a minute
   (pre-push review: after a 401 the old answer kept reading — gigabytes in seconds from one client) */
function refuse(req, res, code, body) {
  if (res.headersSent) { req.socket.destroy(); return; }
  res.setHeader('Connection', 'close'); send(res, code, body);
  res.on('finish', function () { try { req.socket.end(); } catch (e) {} setTimeout(function () { try { req.socket.destroy(); } catch (e) {} }, 1000).unref(); });
}

/* @facts @hub @crm — an --office hub's own page answers: the office screens (no merchant is in them — the book needs a device key), and / opens
   the CRM pointed at this hub. Anything else is a 404 */
function serveOffice(req, res, url) {
  const rel = url.slice(1);
  if (req.method !== 'GET') { refuse(req, res, 404, { refused: 'no such route' }); return; }
  if (url === '/') { res.writeHead(302, { Location: '/packs/auction/crm.html?hub=self', 'Content-Length': '0' }); res.end(); return; }
  if (url === '/favicon.ico') { res.writeHead(204); res.end(); return; }
  if (OFFICE_FILES.indexOf(rel) < 0) { refuse(req, res, 404, { refused: 'no such file here' }); return; }
  const body = fs.readFileSync(path.join(SERVED_ROOT, rel));
  res.writeHead(200, { 'Content-Type': (/\.js$/.test(rel) ? 'text/javascript' : 'text/html') + '; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Content-Length': body.length }); res.end(body);
}

/* @facts @hub @permission — the code in the shop app's address: made from the operator key, so it stays the same and nobody can work it out */
function appCode(adminKey) { return crypto.createHmac('sha256', String(adminKey)).update('custompos app address').digest('hex').slice(0, 32); }
/* @facts @hub @customer — the shop's own downloaded app, ready to hand out: the customer list a build can carry is taken out (devices get customers
   from the hub, with their key). Refuses a file that is not a "several computers" build, or that still holds the list or a PIN */
function readApp(file) {
  const html = fs.readFileSync(file, 'utf8').replace(/<script>window\.CUSTOMPOS_SEED = [^\n]*?<\/script>\n?/g, '');
  const m = /window\.CUSTOMPOS_FLOW = (.*?); window\.CUSTOMPOS_BUILD = /.exec(html); let flow = null; try { flow = JSON.parse(m[1]); } catch (e) {}
  if (!flow || flow.storage !== 'facts') throw new Error('--app needs the file the builder made for "Several computers"');
  if (/window\.CUSTOMPOS_SEED = /.test(html)) throw new Error('--app: that file still holds a customer list, so it was not put online');
  if ((flow.staff || []).some(function (s) { return s && s.pin != null; })) throw new Error('--app: that file holds staff PINs, so it was not put online');
  const seen = require('../tools/check-shop').checkShop(html), stop = seen.problems.filter(function (p) { return p.stop; }); if (seen.broken) throw new Error('--app: the program in that file cannot run, so it was not put online: ' + seen.broken); if (stop.length) throw new Error('--app: the settings in that file are wrong, so it was not put online: ' + stop.map(function (p) { return p.words; }).join(' '));
  seen.problems.forEach(function (p) { console.error('[shop file] ' + p.words); });
  const hash = crypto.createHash('sha256').update(html).digest('hex').slice(0, 12), page = html.replace('<script>', function () { return '<script>window.CUSTOMPOS_SERVED = "' + hash + '";</script>\n<script>'; });
  return { hash: hash, version: (/CUSTOMPOS_VERSION = "([^"]+)"/.exec(html) || [])[1] || '', page: Buffer.from(page, 'utf8'), policy: { known: true, loyalty: (flow.endpoints || {}).loyalty, approvals: (flow.endpoints || {}).approvals, discounts: (flow.endpoints || {}).discounts, alert: [(flow.safety || {}).alertPhone], staff: (flow.staff || []).map(function (s) { return s && s.phone; }) } };
}

/* @facts @hub — start a hub on a database file: resolves {url, port, hub, store, server, close}; rejects when another hub holds the file */
function startHubServer(opts) {
  opts = opts || {};
  const adminKey = opts.adminKey || process.env.CUSTOMPOS_ADMIN_KEY || '';
  if (String(adminKey).length < 16) return Promise.reject(new Error('the hub needs an operator key of 16+ characters (CUSTOMPOS_ADMIN_KEY) — without one, nobody could enrol a device'));
  /* stage-2 review: a hub that also serves files (opts.fallback, --with-blob) must keep its data OUTSIDE the folder it serves — its
     database and its PIN-pass signing key would otherwise be one GET away (that was found, and a forged pass made an owner) */
  if (opts.fallback && opts.db && !opts.store) {
    const rel = path.relative(SERVED_ROOT, path.resolve(opts.db));   /* outside means a real parent step: a folder NAMED '..x' is inside (skeptic pass) */
    if (!(rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel))) return Promise.reject(new Error('with --with-blob the hub serves the app\'s folder, so its data must live outside it — for example --db ../custompos-hub-data/facts.db'));
  }
  let store = null, old = null, gap = null;   /* old: the checks that were put away (facts/past.js), on a hub that runs that part */
  try {
    if (opts.db && !opts.store && (opts.modules || []).some(function (m) { return m.name === 'past'; })) { old = require('./past').openPast(opts.db); try { gap = old.finish(); } catch (e) { if (!/locked|busy/i.test(e.message)) console.error('[old checks] ' + (e && e.stack || e)); } }   /* another hub has it open: said below. Anything else: the checks stay at hand, and it is tried again at the next start */
    if (opts.db && !opts.store) fs.mkdirSync(path.dirname(path.resolve(opts.db)), { recursive: true });   /* a fresh checkout has no data folder yet */
    store = opts.store || (opts.db ? openSqliteStore(opts.db) : null);
  } catch (e) { if (old) old.close(); return Promise.reject(e); }
  /* Stage 2: the modules this hub runs (opts.modules, each from defineModule). With them, ONE judge decides who may write what, and the
     hub checks PINs itself for the facts that need it (facts/modules/define.js, facts/hub/pingrant.js — the origin shop's). Without them, it
     admits any registered type. */
  const mods = opts.modules || [];
  /* @facts @hub — what the hub tells its operator (five wrong PINs for one person on one tablet, among others) */
  const said = opts.notify || function (a) { console.error('[hub alert] ' + (a && (a.kind || a.type) || '') + ' ' + JSON.stringify(a).slice(0, 300)); }, hubAlert = function (a) { if (a && ((a.kind === 'reseeded' && /^the old checks /.test(a.note)) || (opts.fromCopy && a.kind === 'store-rewound' && a.station === 'hub-services'))) return; said(a); };   /* nothing to tell: an old check that is wanted again, and that it renews itself on a copy (renewed), for who started it is told that once already, in words with a date (hub.js) */
  let grants = null, A = null;
  try {
    if (mods.length) { grants = grantsFor({ secret: opts.grantSecret, dataDir: opts.dataDir || (opts.db ? path.dirname(path.resolve(opts.db)) : null), now: opts.now, alert: function (a) { hubAlert(a); } }); A = assemble(mods, { grantCheck: grants.verify }); }
  } catch (e) { if (store && !opts.store) store.close(); if (old) old.close(); return Promise.reject(e); }
  const staffSource = mods.filter(function (m) { return typeof m.provides.staff === 'function'; })[0] || null;
  const hub = makeHub({ persist: store, authority: A ? A.judge : null, notify: hubAlert, now: opts.now, build: opts.build ? function () { return opts.build.hash; } : undefined });
  /* @hub @storage @error — tells whoever looks after the server that the old checks are gone or damaged: at the start, when it is noticed, and every day until it is put right (runHub) */
  let told = 0; const tellOld = function () { const t = old ? old.trouble() : ''; if (!t) { told = 0; return; } if (Date.now() - told < 86400000) return; told = Date.now(); hubAlert({ kind: 'old-checks-' + t, key: 'old-checks-' + t, note: 'the file with the old checks (past.db) ' + (t === 'missing' ? 'is not there, or it is an older one' : 'cannot be read or written') + '. Everything from the last five weeks is here, and work goes on. Until it is put right no more checks are put away. Put past.db back from the newest copy (docs/RESTAURANT-SERVER.md, Old checks)' }); }; tellOld();
  const texts = opts.texts || null, app = opts.app || null, code = appCode(adminKey);
  /* @facts @hub @permission — the enrolled device behind a request's x-custompos-token header, or null */
  const voice = voiceOf(hub), help = helpDesk(hub, voice);
  /* @hub @card — the shop's card readers, when it has any (facts/cards/desk.js) */
  const cards = opts.cards || (hub.facts().some(function (e) { return e.aggregate === 'cards'; }) ? NOREADER : null);   /* none in the settings any more: what is open is still settled, and none is offered */
  /* @hub @backup @card — put back from a copy: it takes a new identity at once, as when a screen finds that it went back in time, and not only when one does. Whoever waits for a word from the hub that was
     knows that this is another. A disk that cannot save it yet is asked again, and until then no card is taken */
  const old1 = opts.fromCopy ? hub.epoch : null, renewed = function () { if (!old1 || hub.epoch !== old1) return true; try { const t = hub.enroll('hub-services', { by: 'the server' }); if (t) hub.pull(t, hub.head + 1, hub.epoch, 1); } catch (e) { console.error('[restored] ' + e.message); } return hub.epoch !== old1; }, renewing = renewed() ? null : setInterval(function () { if (renewed()) clearInterval(renewing); }, 2000); if (renewing) renewing.unref();
  const desk = cards ? require('./cards/desk').cardDesk(Object.assign({ hub: hub, write: function (l) { const r = voice(l); if (!r.ok) console.error('[cards] not written: ' + r.why); return r.ok; }, tell: hubAlert, store: opts.kind === 'store' }, cards)) : null;
  /* @hub @station — the addresses the restaurant's own screens came from in the last day: its guests on the same Wi-Fi share them. This machine itself is not one */
  const homes = new Map(), home = function (from) { return homes.get(from) > Date.now() - 86400000; }, near = function (req) { const a = require('./online').addressOf(req); if (/^(127\.|0:0:0:0$)/.test(a) || homes.get(a) > Date.now() - 600000) return; if (homes.size > 200) homes.clear(); homes.set(a, Date.now()); };
  /* @hub @order — guests' own orders, on a hub that runs that part (facts/online.js) */
  const isStore = opts.kind === 'store', place = { store: 'at the counter', auction: 'at the cashier' }[opts.kind] || 'at the restaurant';
  const paying = desk ? require('./pay').payDoor({ place: place, tipless: isStore, desk: desk, set: desk.set, tell: hubAlert, home: home, fromCopy: opts.fromCopy, epoch: function () { return hub.epoch; }, ready: renewed }) : null;
  const guests = mods.some(function (m) { return m.name === 'online'; }) ? require('./online') : null, door = guests ? guests.guestDoor({ store: isStore, texts: texts && texts.on, mails: opts.mails && opts.mails.on, hub: hub, pay: paying, home: home, write: function (l) { const r = voice(l); if (!r.ok) console.error('[online] not written: ' + r.why); return r.ok; } }) : null;
  /* @hub @customer — a store's e-mails about its orders, when the hub has a mail account (mails/mails.js) */
  const letters = door && isStore && opts.mails && opts.mails.on ? require('./news').newsDesk({ door: door, mails: opts.mails, url: opts.publicUrl, wait: opts.mailWait, copy: opts.fromCopy }) : null;
  /* @hub @catalog — a store's pictures and its public pages, on a hub of that kind (facts/store.js) */
  const S = isStore ? require('./store') : null, photos = S && opts.photos ? S.photoDoor(opts.photos) : null, front = S && door && opts.fallback ? S.front({ page: fs.readFileSync(path.join(SERVED_ROOT, 'packs/store/shop.html'), 'utf8'), good: door.good, menu: door.menu, url: opts.publicUrl }) : null;
  const deviceIn = function (req) { return hub.allowedDevice(String(req.headers['x-custompos-token'] || '')); };
  const operator = function (req) { return sameKey(req.headers['x-custompos-admin'], adminKey); };

  const policy = opts.policy || {}, rules = policy.approvals, coupons = Array.isArray(policy.discounts) ? policy.discounts : [];
  const PASS_OPEN_MS = +process.env.CUSTOMPOS_PASS_OPEN_MS || 120000;
  /* @hub @permission — one yes is for what it was given for: a pass opens the orders and customers it came with in its first two minutes (a long customer list comes in parts), and after that only those again */
  const passes = new Map(); function onlyFor(g, station, key) { const sig = [g.emp, station, g.since].join('|'); let p = passes.get(sig); if (!p) { passes.set(sig, p = { at: +g.since || 0, keys: new Set() });   /* by the PIN it came from: renewing a pass makes no new yes */ if (passes.size > 500) passes.delete(passes.keys().next().value); } if (p.keys.has(key)) return true; if (Date.now() - p.at > PASS_OPEN_MS) return false; p.keys.add(key); return true; }
  /* @facts @hub @permission — what the orders' guard (hub-guard.js) asks about one push: which device sent it, whether the shop has a manager to ask, what it lets a counter do by itself, and whose yes came with each order */
  function shopNow(dev, yes) {
    const staff = grants && staffSource ? staffSource.provides.staff(hub.facts(), []) : null, boss = function (p) { return !!p && p.active !== false && !!p.pin && (p.role === 'owner' || p.role === 'manager'); };
    return { device: dev && dev.station || '', team: !!staff && (staff.employees || []).some(boss), freePct: rules && rules.freePct || 0, earn: policy.loyalty ? policy.loyalty.earnPerDollar || 1 : policy.known ? 0 : null, pointWorth: policy.loyalty ? (policy.loyalty.redeemPoints > 0 ? policy.loyalty.redeemValue / policy.loyalty.redeemPoints : null) : policy.known ? 0 : null,
      need: function (a) { return rules !== false && !(rules && rules[a] === false); },
      coupon: function (code, goods) { const c = coupons.filter(function (x) { return x && String(x.code).toUpperCase() === String(code).toUpperCase(); })[0]; return !c ? 0 : c.pct ? Math.round(goods * c.pct / 100) + 1 : Math.round((c.amount || 0) * 100); },
      yes: function (key) { const g = yes && typeof yes === 'object' && Object.prototype.hasOwnProperty.call(yes, key) ? yes[key] : null; if (!g || typeof g !== 'object' || !staff || !dev) return null; const who = staff.byId.get(String(g.emp)) || null; return boss(who) && !grants.verify(g, dev.station, String(g.emp), g.since, who) && onlyFor(g, dev.station, key) ? { name: who.name || String(g.emp) } : null; },
      ok: function (e) { console.log('[yes] ' + e.by + ' said yes to ' + e.what.join(', ') + ' on ' + (e.number != null ? '#' + e.number : e.key) + ' from ' + (dev && dev.station || '')); },
      tell: function (a) { hubAlert(a); } };
  }

  /* @facts @hub — the body as JSON, with the front door's limits: a sender with no known key (device token or operator key) gets 64 KB */
  function readJson(req, res, then) {
    const known = operator(req) || !!hub.allowedDevice(String(req.headers['x-custompos-token'] || ''));
    const cap = known ? MAX_BODY : PREAUTH_MAX;
    if (!known) req.setTimeout(PREAUTH_MS, function () { req.destroy(); });   /* a sender the hub cannot name gets 15 s for its whole body */
    let size = 0, over = false; const parts = [];
    req.on('data', function (c) { if (over) return; size += c.length; if (size > cap) { over = true; refuse(req, res, known ? 413 : 401, { refused: known ? 'the body is too large' : 'too large from a sender with no key' }); return; } parts.push(c); });
    req.on('end', function () {
      if (over) return;
      let j; try { j = JSON.parse(Buffer.concat(parts).toString('utf8') || 'null'); } catch (e) { send(res, 400, { refused: 'malformed JSON' }); return; }
      if (!j || typeof j !== 'object' || Array.isArray(j)) { send(res, 400, { refused: 'a request is one JSON object' }); return; }
      then(j);
    });
  }

  /* @facts @hub @report @station — answers one question about the checks that were put away */
  function pastDoor(req, res, j) {
    const n = function (v) { return Number.isSafeInteger(v) && v >= 0; }; let a = null; if (old && old.trouble()) { tellOld(); send(res, 503, { refused: 'the old checks cannot be read now' }); return; }   /* never 'there is nothing': a screen that was away would take a check for open that was paid */
    if (typeof j.find === 'string') a = { found: old && j.find.trim() ? old.find(j.find.trim().slice(0, 40)) : [] }; else if (typeof j.back === 'string') a = !old || old.meet(hub, j.back) ? { ok: true } : { refused: 'that did not work. Try again' };
    else if (j.newest === true) a = { epoch: hub.epoch, cut: old ? old.done() : 0 }; else if (n(j.gone)) a = Object.assign({ epoch: hub.epoch }, old ? old.gone(j.epoch === hub.epoch ? j.gone : 0, function (id) { return hub.get([id]).length > 0; }) : { cut: 0, last: 0, ids: [] }); else if (n(j.from) && n(j.to)) a = old ? old.between(j.from, j.to, n(j.after) ? j.after : 0) : { facts: [], next: 0 };
    if (!a) { send(res, 400, { refused: 'nobody knows what that asks for' }); return; }
    sendLong(req, res, a);
  }
  /* @hub — an answer that may be long, made small for whoever can read it that way. The last one is kept: a thousand goods are asked for again and again */
  let zipped = { of: null, z: null }; function sendLong(req, res, a) {
    if (!/\bgzip\b/.test(String(req.headers['accept-encoding'] || ''))) { send(res, 200, a); return; } let z = zipped.of === a ? zipped.z : null; if (!z) { const s = Buffer.from(JSON.stringify(a)); if (s.length < 20000) { send(res, 200, a); return; } z = require('./past').zip(s); zipped = { of: a, z: z }; }
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Encoding': 'gzip', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Length': z.length }); res.end(z);
  }
  /* @hub @media — a picture as it is: only from a device of the shop, and never more than a picture may be */
  function photoIn(req, res) {
    if (!deviceIn(req)) { refuse(req, res, 401, { refused: 'this device is not connected to the shop' }); return; } if (!photos) { refuse(req, res, 404, { refused: 'this server keeps no pictures' }); return; } let n = 0, over = false; const parts = [];
    req.on('data', function (c) { if (over) return; n += c.length; if (n > photos.max) { over = true; refuse(req, res, 413, { refused: 'that picture is too large' }); return; } parts.push(c); }); req.on('end', function () { if (over) return; try { send(res, 200, photos.save(Buffer.concat(parts))); } catch (e) { console.error('[pictures] ' + (e && e.stack || e)); send(res, 500, { refused: 'the server could not save that picture' }); } });
  }
  /* @hub @catalog — one of the store's public pages. No other site puts it inside its own */
  function shopPage(res, a) { if (a.to) { res.writeHead(302, { Location: a.to, 'Content-Length': '0' }); res.end(); return; } const b = Buffer.from(a.body, 'utf8'); res.writeHead(a.code, { 'Content-Type': a.type, 'Cache-Control': 'no-cache', 'Content-Security-Policy': 'frame-ancestors \'none\'', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Content-Length': b.length }); res.end(b); }

  /* @facts @hub @sms — a small web form (how Twilio calls back), as plain names and values */
  function readForm(req, res, then) {
    req.setTimeout(PREAUTH_MS, function () { req.destroy(); }); let t = '', over = false;
    req.on('data', function (c) { if (over) return; t += c; if (t.length > PREAUTH_MAX) { over = true; refuse(req, res, 413, { refused: 'too large' }); } });
    req.on('end', function () { if (over) return; const p = {}; new URLSearchParams(t).forEach(function (v, k) { p[k] = v; }); try { then(p); } catch (e) { if (!res.headersSent) send(res, 500, { refused: 'the hub could not answer' }); } });
  }

  const server = http.createServer(function (req, res) {
    const url = String(req.url || '').split('?')[0];
    /* CORS (Unit 2.4): a downloaded POS page is opened from a file or another host and talks to this hub across origins. Any origin may
       ask, because no door here trusts the browser's ambient credentials: there are no cookies, and every door needs a device token
       or the operator key in the request itself. A browser's pre-check (OPTIONS) is answered here and says which headers may come. */
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'content-type, accept, x-custompos-token, x-custompos-admin', 'Access-Control-Max-Age': '600', 'Content-Length': '0' }); res.end(); return; }
    /* ONE HUB FOR BOTH (Stage 2, docs/V2-MODULAR-IMPORT.md): while a shop's records still sync as blobs and its punches are facts, one
       process answers both, so a shop has one hub address. opts.fallback gets every request that is not a /v2/ door (the CLI's
       --with-blob mounts the repo's own hub.js: /api/db and the app's files, exactly as that hub serves them on its own). */
    /* stage-2 review: only an allow-list reaches it (its records and the app's files — never the folder's other files, which held the
       database and the PIN-pass key), and a request that throws inside it is a 400, never a dead hub (a bad % escape killed the process) */
    if (opts.office && url.indexOf('/v2/') !== 0) { try { serveOffice(req, res, url); } catch (e) { if (!res.headersSent) send(res, 500, { refused: 'the hub could not read that file' }); else req.socket.destroy(); } return; }
    if (app && req.method === 'GET' && url === '/app/' + code) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff', 'Content-Length': app.length }); res.end(app); return; }
    if (front && req.method === 'GET') { let a = null; try { a = front.answer(url); } catch (e) { console.error('[shop page] ' + (e && e.stack || e)); } if (a) { shopPage(res, a); return; } }
    if (door && opts.fallback && req.method === 'GET' && /^\/order(\/[^/]{1,180})?\/?$/.test(url)) { res.writeHead(302, { Location: '/packs/restaurant/order.html' + (url.split('/')[2] ? '?t=' + url.split('/')[2] : ''), 'Content-Length': '0' }); res.end(); return; }
    if (paying && opts.fallback && req.method === 'GET' && /^\/pay\/[\w-]{20,60}\/?$/.test(url)) { res.writeHead(302, { Location: '/packs/restaurant/bill.html#' + url.split('/')[2], 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex, nofollow', 'Content-Length': '0' }); res.end(); return; }
    if (opts.fallback && url.indexOf('/v2/') !== 0) {
      if (/^\/packs\/(restaurant\/(order|bill)|store\/shop)\.html$/.test(url)) { res.setHeader('Content-Security-Policy', 'frame-ancestors \'none\''); res.setHeader('X-Frame-Options', 'DENY'); }   /* where a guest pays: no other site puts it inside its own page */
      /* the shop's orders and customers are for its own devices: this hub is meant to be reachable from the internet */
      if (/^\/api\//.test(url) && !(req.method === 'GET' && /^\/api\/blob\//.test(url)) && !deviceIn(req)) { refuse(req, res, 401, { refused: 'this device is not connected to the shop' }); return; }
      if (!FALLBACK_OK.test(url)) { refuse(req, res, 404, { refused: 'no such file here' }); return; }
      if (url === '/api/db' || url === '/api/log' || url === '/api/crash' || url === '/api/attention') { const dev = deviceIn(req); req.shop = function (yes) { return shopNow(dev, yes); }; if (opts.build) req.served = opts.build.hash; }
      try { opts.fallback(req, res); } catch (e) { if (!res.headersSent) refuse(req, res, 400, { refused: 'malformed request' }); else req.socket.destroy(); }
      return;
    }
    try {
      if (req.method === 'GET' && url === '/v2/health') {
        /* a store that refuses writes is NOT healthy: one retry, then 503, so a monitor or a proxy's health check sees a full disk
           (pre-push review). The error's own words (they may name a path) stay on the operator's watch. */
        let bad = !!(hub.persistError || hub.storeUnreadable);
        if (bad && typeof hub.retrySave === 'function') { try { hub.retrySave(); } catch (e) {} bad = !!(hub.persistError || hub.storeUnreadable); }
        const o = opts.wellbeing ? opts.wellbeing() : null, ill = bad || !!(o && !o.ok);   /* the shop's orders are half of it: a server that cannot save them is not well */
        send(res, ill ? 503 : 200, { ok: !ill, epoch: hub.epoch, head: hub.head, store: bad ? 'refusing writes' : 'ok', orders: o ? (o.ok ? 'ok' : o.why) : undefined, app: opts.build ? opts.build.hash : undefined, version: opts.build ? opts.build.version : undefined, past: old ? old.trouble() || undefined : undefined, modules: mods.map(function (m) { return m.name; }) }); return;
      }
      /* @hub @card — a guest pays a check by its link: the link is the only key, and tells nothing but that check */
      if (req.method === 'POST' && (url === '/v2/pay' || url === '/v2/pay-state')) { readJson(req, res, function (j) { try { send(res, 200, !paying ? (url === '/v2/pay' ? { refused: 'Cards cannot be taken here right now. Please pay ' + place + '.' } : { state: 'none' }) : url === '/v2/pay' ? paying.pay(j, require('./online').addressOf(req)) : paying.state(j)); } catch (e) { console.error('[pay] ' + String(e && e.stack || e).slice(0, 600)); send(res, 500, { refused: 'That did not work. Please pay ' + place + '.' }); } }); return; }
      if (door && req.method === 'GET' && url === '/v2/menu') { sendLong(req, res, door.menu()); return; }
      if (door && isStore && req.method === 'GET' && url.indexOf('/v2/good/') === 0) { let id = ''; try { id = decodeURIComponent(url.slice(9)); } catch (e) { /* no such thing */ } const g = door.good(id); if (g) send(res, 200, g); else refuse(req, res, 404, { refused: 'That is not here any more.' }); return; }
      if (req.method === 'POST' && url === '/v2/photo') { photoIn(req, res); return; }
      if (door && req.method === 'POST' && (url === '/v2/order' || url === '/v2/order-state')) { readJson(req, res, function (j) { try { const was = hub.head; send(res, 200, url === '/v2/order' ? door.order(j, guests.addressOf(req)) : door.state(j.id)); if (letters && hub.head !== was) letters.tick(); } catch (e) { console.error('[online] ' + String(e && e.stack || e).slice(0, 600)); send(res, 500, { refused: 'That did not work. Please call.' }); } }); return; }
      if (req.method === 'GET' && url === '/v2/admin/watch') { if (!operator(req)) { refuse(req, res, 403, { refused: 'the operator key is needed' }); return; } send(res, 200, hub.watch()); return; }
      if (texts && req.method === 'POST' && (url === '/v2/twilio/status' || url === '/v2/twilio/reply')) { readForm(req, res, function (p) {
        const n = texts.callback(url, p, req.headers['x-twilio-signature']);
        if (n >= 400) { refuse(req, res, n, { refused: n === 403 ? 'not signed by Twilio' : 'not now' }); return; }
        if (n === 200) { const x = '<?xml version="1.0" encoding="UTF-8"?><Response></Response>'; res.writeHead(200, { 'Content-Type': 'text/xml', 'Content-Length': x.length }); res.end(x); } else { res.writeHead(204); res.end(); }
      }); return; }
      if (req.method === 'POST' && (url === '/v2/text' || url === '/v2/text-status')) {
        if (!deviceIn(req)) { refuse(req, res, 401, { refused: 'this device is not connected to the shop' }); return; }
        readJson(req, res, function (j) {
          if (url === '/v2/text-status') { send(res, 200, texts ? Object.assign(texts.status(j.keys), { replies: texts.replies().slice(0, 50) }) : { on: false, texts: {}, replies: [] }); return; }
          if (!texts) { send(res, 200, { status: 'off', why: 'texting is not switched on' }); return; }
          if (j.stop) { try { send(res, 200, texts.stopNumbers([j.stop])); } catch (e) { send(res, 500, { refused: e.message }); } return; }
          if (j.allow) { const dev = deviceIn(req), st = grants && staffSource ? staffSource.provides.staff(hub.facts(), []) : null, g = j.allow, who = st && g && typeof g === 'object' ? st.byId.get(String(g.emp)) || null : null;
            if (!who || !(who.role === 'owner' || who.role === 'manager') || grants.door(g, dev.station, who)) { send(res, 200, { ok: false, refused: 'that needs an owner\'s or manager\'s PIN' }); return; } send(res, 200, texts.allow(dev.station, who.name || String(g.emp))); return; }
          if (j.cancel) { send(res, 200, texts.cancel(j.cancel)); return; }
          texts.send(j, deviceIn(req).station).then(function (r) { send(res, 200, r); }, function (e) { console.error('[texts] ' + (e && e.stack || e)); send(res, 500, { status: 'unknown', why: 'the server had a problem, so it may or may not have gone out' }); });
        });
        return;
      }
      /* what became of the e-mails about these orders, and one to the store itself, to see that it works */
      if (req.method === 'POST' && url === '/v2/mail') {
        if (!deviceIn(req)) { refuse(req, res, 401, { refused: 'this device is not connected to the store' }); return; }
        readJson(req, res, function (j) { if (!letters) { send(res, 200, { on: false, mails: {}, trouble: opts.mailWrong || '' }); return; } if (j.test !== true) { send(res, 200, opts.mails.status(j.orders)); return; } letters.test().then(function (r) { send(res, 200, r); }, function (e) { console.error('[e-mails] ' + (e && e.stack || e)); send(res, 500, { status: 'unknown', why: 'The server had a problem' }); }); }); return;
      }
      /* the checks that were put away: those of a time, one that is looked for, one that is wanted back, and what a screen may let go of */
      if (req.method === 'POST' && url === '/v2/past') {
        if (!deviceIn(req)) { refuse(req, res, 401, { refused: 'this device is not connected to the restaurant' }); return; }
        readJson(req, res, function (j) { try { pastDoor(req, res, j); } catch (e) { console.error('[old checks] ' + (e && e.stack || e)); if (!res.headersSent) send(res, 500, { refused: 'the hub could not read the old checks' }); } }); return;
      }
      /* a call for help is written by the server under its own clock: a phone whose clock is wrong is still heard. Sent twice it is one (the first under an id stands) */
      if (req.method === 'POST' && url === '/v2/help') {
        const dev = deviceIn(req); if (!dev) { refuse(req, res, 401, { refused: 'this device is not connected to the shop' }); return; }
        readJson(req, res, function (j) { send(res, 200, help(j && j.report, dev.station, j && j.now)); });
        return;
      }
      if (req.method !== 'POST' || ['/v2/receive', '/v2/pull', '/v2/pin-grant', '/v2/admin/enroll', '/v2/admin/revoke', '/v2/admin/copy', '/v2/admin/stop'].indexOf(url) < 0) { refuse(req, res, 404, { refused: 'no such route' }); return; }
      if (url.indexOf('/v2/admin/') === 0 && !operator(req)) { refuse(req, res, 403, { refused: 'the operator key is needed' }); return; }
      readJson(req, res, function (j) {
        try {
          if (url === '/v2/receive') {
            const was = hub.head;
            /* the name a device gives must be the one its token was enrolled as (stage-2 review: the engine reads the station from the token
               alone, so a device set up under a mistyped name sent nothing it could see was wrong until each fact came back refused). The
               whole bundle is refused, and an empty send is how a tablet checks its name and token at Connect (pos.html factsConnect) */
            const dev = hub.allowedDevice(String((j && j.token) || ''));
            if (dev && j && typeof j.station === 'string' && j.station !== dev.station) { send(res, 200, { refused: 'this setup token belongs to a different device name — check the name the hub gave this device' }); return; }
            let wait = null; if (old && dev && Array.isArray(j.events) && j.events.length <= 1000) { let met = true; try { met = old.meet(hub, j.events); } catch (e) { console.error('[old checks] ' + e.message); wait = old.waits(hub, j.events); tellOld(); } if (met && !wait && old.trouble()) wait = old.waits(hub, j.events); if (!met) { send(res, 200, { refused: 'storage: an old check could not be brought back. Retry' }); return; } }   /* a word about a check that was put away is judged with the whole check at hand */
            if (wait && wait.size) { const r = hub.receive(Object.assign({}, j, { events: j.events.filter(function (e) { return !(e && wait.has(e.id)); }) })); if (r.eventAcks) wait.forEach(function (id) { r.eventAcks.push({ id: id, ok: false, reason: 'storage: the old checks cannot be read now, and this is about one of them. Retry' }); }); send(res, 200, r); if (desk) setImmediate(desk.tick); if (letters && hub.head !== was) letters.tick(); return; }   /* today goes on, whatever became of the old checks */
            send(res, 200, hub.receive(j)); if (desk) setImmediate(desk.tick); if (letters && hub.head !== was) letters.tick(); return;
          }
          /* the pull carries `at` (the fact the tablet holds at its cursor — how a hub restored from an older copy is caught and takes a
             new identity) and `info` (the tablet's clock, build and scope, for the watch); both go to the hub (pre-push review: dropped) */
          if (url === '/v2/pull') { if (paying && hub.allowedDevice(String(j.token || ''))) near(req); send(res, 200, hub.pull(j.token, j.cursor, j.epoch, j.limit, typeof j.at === 'string' ? j.at : undefined, (j.info && typeof j.info === 'object' && !Array.isArray(j.info)) ? j.info : undefined)); return; }
          /* the origin shop's door (its hub/server.js /v2/pin-grant): an enrolled tablet asks for a pass with the PIN just typed ({token, empId,
             pin} — checked against the hub's own staff facts, never kept, never logged), or renews one still good ({token, grant}); the answer
             is {ok, grant} or {ok: false, refused} (facts/hub/pingrant.js) */
          if (url === '/v2/pin-grant') {
            const dev = hub.allowedDevice(String(j.token || ''));
            if (!dev) { refuse(req, res, 401, { refused: 'not enrolled' }); return; }
            if (!grants || !staffSource) { send(res, 200, { ok: false, refused: 'this hub checks no PINs (it runs no staff module)' }); return; }
            /* a renewal hands in the hub's record of the person, so a pass earned with a PIN since changed is not renewed (the shop's renew route) */
            if (j.grant) { const st0 = staffSource.provides.staff(hub.facts(), []); send(res, 200, grants.renew(j.grant, dev.station, (st0.byId && j.grant && typeof j.grant === 'object') ? (st0.byId.get(String(j.grant.emp)) || null) : null)); return; }
            grants.check(dev.station, String(j.empId || '').slice(0, 64), String(j.pin || '').slice(0, 32), staffSource.provides.staff(hub.facts(), []), staffRules.pinHash, staffRules.pinIter)
              .then(function (r) { send(res, 200, r); }, function () { send(res, 500, { ok: false, refused: 'the PIN could not be checked' }); });
            return;
          }
          if (url === '/v2/admin/stop') { if (!texts) { send(res, 503, { refused: 'this hub does not keep texts' }); return; } send(res, 200, texts.stopNumbers(Array.isArray(j.numbers) ? j.numbers : [])); return; }
          if (url === '/v2/admin/copy') {   /* only this program can copy its database: it holds the file locked */
            if (!store || !opts.db) { send(res, 503, { refused: 'there is no database to copy' }); return; }
            try { if (old) old.done(); const c = require('../tools/copy-shop').copyShop(store, path.dirname(path.resolve(opts.db)), 14, null, j.anyway === true, opts.orders ? opts.orders() : null); if (opts.copied) opts.copied(c); send(res, 200, { ok: true, dir: c.dir, records: c.records }); } catch (e) { hubAlert({ key: 'copy-failed', kind: e.kind || 'copy-failed', note: String(e.message) }); send(res, 500, { refused: String(e.message) }); }
            return;
          }
          if (url === '/v2/admin/enroll') {
            /* a name the judge trusts (or a service's own) is never a device's: enrolled as one, a device would pass every rule (stage-2 review) */
            if (RESERVED.test(String(j.station || ''))) { send(res, 400, { refused: 'that station name is reserved for the hub\'s own services' }); return; }
            let t = null; try { t = hub.enroll(j.station, { by: String(j.by || 'operator').slice(0, 120) }); } catch (e) { send(res, 400, { refused: String(e.message) }); return; }
            if (!t) { send(res, 503, { refused: 'the hub could not make the enrolment durable — retry' }); return; }
            send(res, 200, { ok: true, station: j.station, token: t }); return;
          }
          /* a revoke the store could not keep is said plainly: the lost tablet still has access (pre-push review: it answered ok) */
          const n = hub.revoke(j.station);
          if (!n && hub.enrolled(j.station)) { send(res, 503, { refused: 'the hub could not make the revoke durable — retry; that device still has access' }); return; }
          send(res, 200, { ok: true, revoked: n });
        } catch (e) { console.error('[hub] a request failed: ' + String(e && e.stack || e).slice(0, 600)); send(res, 500, { refused: 'the hub could not answer this request' }); }   /* the cause stays in the hub's own log, never echoed to a device (stage-2 review) */
      });
    } catch (e) { send(res, 500, { refused: 'the hub could not answer' }); }
  });
  /* the doors' limits (pre-push review: 3,000 half-sent requests held ~245 MB): at most MAX_CONN connections, 10 s for the headers */
  server.maxConnections = opts.maxConnections || MAX_CONN;
  server.headersTimeout = 10000;
  server.requestTimeout = 60000;
  return new Promise(function (resolve, reject) {
    server.once('error', function (e) { if (store && !opts.store) store.close(); if (old) old.close(); reject(e); });
    server.listen(opts.port || 0, opts.host || '127.0.0.1', function () {
      const host = opts.host || '127.0.0.1', port = server.address().port;
      resolve({ url: 'http://' + host + ':' + port, port: port, appPath: app ? '/app/' + code : null, hub: hub, store: store, server: server, old: old,
        /* @hub @clock — when it is time, says that everything that ended before a day is put away. True: it is written down, and the move is done when this hub is closed and opened again (runHub) */
        putAway: function (o) { tellOld(); const c = old && !old.trouble() && !hub.persistError ? require('./past').due(hub.facts(), Date.now(), Object.assign({ store: isStore }, o)) : null; if (!c) return false; if (!old.ready()) { tellOld(); return false; } const r = voice([{ type: 'past.cut', key: 'past', payload: c }]); if (!r.ok) hubAlert({ kind: 'old-checks-kept', key: 'old-checks-kept', note: 'the old checks are not put away, so the screens get slower: ' + r.why }); return r.ok; },
        /* @hub @shell — stop answering, and close the database only if this server opened it */
        close: function () { if (renewing) clearInterval(renewing); return new Promise(function (ok) { server.close(function () { if (store && !opts.store) store.close(); if (old) old.close(); ok(); }); if (texts) texts.close(); if (letters) letters.close(); if (desk) desk.close(); if (typeof server.closeAllConnections === 'function') server.closeAllConnections(); }); } });
    });
  });
}

/* @facts @hub @clock @storage — a hub that puts its old checks away by itself: once a week, at a quiet moment, it closes, the checks are moved, and it opens again on the same address, a second or two later. What a
   screen sends in between waits on that screen, as with any lost connection. make(first): the options for startHubServer. o: {look: how often to see whether it is time, in ms, and what facts/past.js due() takes}.
   Gives {now: the server that runs, close} */
async function runHub(make, o) {
  const x = Object.assign({ look: 300000 }, o); let s = await startHubServer(make(true)), busy = null, closed = false;
  /* @hub — closes and opens. An address that is still taken for a moment is asked for again; when it stays so, this program ends, and whatever watches it starts it afresh */
  const again = async function () { const port = s.port; await s.close(); for (let i = 0; ; i++) { try { s = await startHubServer(Object.assign(make(false), { port: port })); return; } catch (e) { console.error('[old checks] the hub is not open again yet: ' + e.message); if (i > 20) { (x.stop || function () { process.exit(1); })(); return; } await new Promise(function (r) { setTimeout(r, 500); }); } } };
  const see = function () { if (busy || closed) return; let go = false; try { go = s.putAway(x); } catch (e) { console.error('[old checks] ' + (e && e.stack || e)); } if (go) busy = again().then(function () { busy = null; console.log('old checks are put away · head ' + s.hub.head); }); };
  const timer = setInterval(see, x.look); if (timer.unref) timer.unref(); return { now: function () { return s; }, see: function () { see(); return busy || Promise.resolve(); }, close: async function () { closed = true; clearInterval(timer); if (busy) await busy; await s.close(); } };
}

/* what a server without a card reader says of the cards it once asked for */
const NOREADER = { readers: [], driver: { online: function () { return Promise.resolve({ state: 'no', why: 'no card is taken here' }); }, charge: function () { return Promise.resolve({ state: 'no', why: 'no card reader is connected to the hub' }); }, stop: function () { return Promise.resolve(); }, look: function () { return Promise.resolve({ state: 'unknown', why: 'no card reader is connected to the hub' }); }, taken: function () { return Promise.resolve({ state: 'unknown', why: 'no card reader is connected to the hub any more. Look in your card account' }); }, take: function () { return Promise.resolve({ state: 'no', why: 'no card reader is connected to the hub any more' }); }, back: function () { return Promise.resolve({ state: 'no', why: 'no card reader is connected to the hub' }); } } };
/* @facts @hub @identity — the server's own voice: facts it writes itself, all of them or none that matter: true when the hub took every one. list: [{type, key, payload, actor?}] */
function voiceOf(hub) {
  const ev = require('./core/event'), make = require('./core/hlc').makeClock; let clock = make('hub-services'), token = null, seen = 0;
  return function (list) {
    token = token || hub.enroll('hub-services', { by: 'the server' }); if (!token) return { ok: false, why: 'the server cannot save right now' }; const f = hub.facts(); if (f.length < seen) seen = 0; if (clock.peek().t > Date.now() + 300000) { clock = make('hub-services'); seen = 0; }   /* this server's own clock ran ahead and was set right */ for (; seen < f.length; seen++) if (f[seen].hlc.t < Date.now() + 300000) clock.adopt(f[seen].hlc);   /* later than anything here, also when a register's clock is a little ahead. Never by hours: the hub would refuse its own words until then */ let events; try { events = list.map(function (x) { const def = registry.typeDef(x.type), bad = def ? def.validate(x.payload) : 'this server does not keep them'; if (bad) throw new Error(bad); return ev.makeEvent({ type: x.type, aggregate: def.aggregate, key: x.key, payload: x.payload, actor: x.actor == null ? null : x.actor, hlc: clock.now(), station: 'hub-services', at: Date.now() }); }); } catch (e) { return { ok: false, why: e.message, never: true }; }
    const r = hub.receive({ token: token, station: 'hub-services', events: events }), acks = r.eventAcks || [], bad = acks.find(function (a) { return !a || !a.ok; }); return bad || acks.length !== events.length ? { ok: false, why: String((bad && bad.reason) || r.refused || 'not saved') } : { ok: true };
  };
}
/* @facts @employee @clock — writes calls for help down as the server's own facts. A device may send so many an hour; its name goes along, and a time that is off by more than ten minutes becomes the server's */
function helpDesk(hub, voice) {
  const sent = new Map();
  return function (report, from, theirNow) {   /* how long ago it was is told by the device's own clock, right or wrong */
    if (!registry.typeDef('safety.report')) return { ok: false, refused: 'this server does not keep them' };
    const now = Date.now(), n = (sent.get(from) || []).filter(function (t) { return t > now - 3600000; }), p = Object.assign({}, report && typeof report === 'object' && !Array.isArray(report) ? report : {});
    if (hub.facts().some(function (e) { return e.type === 'safety.report' && e.payload.id === p.id; })) return { ok: true };
    if (n.length >= 60) return { ok: false, refused: 'too many from this device in an hour' };
    const ago = +theirNow - p.ts; if (ago >= 0 && ago < 30 * 86400000) p.ts = Math.round(now - ago); else if (!(Math.abs(p.ts - now) < 600000)) p.ts = now;
    const r = voice([{ type: 'safety.report', key: p.id, payload: p }]); if (!r.ok) return Object.assign({ ok: false, refused: r.why }, r.never ? { never: true } : {});
    n.push(now); sent.set(from, n); return { ok: true };
  };
}
/* @startup @backup @card — whether this hub was started from a copy a moment ago: the mark in the copy (hub.js takes it away), or, when it was started once more within five minutes, the one left here */
function freshCopy(dir) { const mark = path.join(dir, 'copy-started'); if (fs.existsSync(path.join(dir, 'copy-made.json'))) { fs.writeFileSync(mark, ''); return true; } if (!fs.existsSync(mark)) return false; if (Math.abs(Date.now() - fs.statSync(mark).mtimeMs) < 300000) return true; fs.rmSync(mark); return false; }
module.exports = { runHub: runHub, startHubServer: startHubServer, freshCopy: freshCopy, readApp: readApp, appCode: appCode, MAX_BODY: MAX_BODY, PREAUTH_MAX: PREAUTH_MAX };

if (require.main === module) {
  const a = process.argv.slice(2), opt = function (n, d) { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : d; };
  const db = opt('--db', null), port = opt('--port', '8790'), host = opt('--host', '127.0.0.1');
  const usage = function (why) { console.error((why ? why + '\n' : '') + 'usage: CUSTOMPOS_ADMIN_KEY=<long random> node facts/server.js --db <file> [--port 8790] [--host 127.0.0.1] [--with-blob [--app <file>] | --office]'); process.exit(2); };
  if (!db || db[0] === '-') usage('--db needs a file');
  if (!/^\d{1,5}$/.test(String(port)) || +port < 1 || +port > 65535) usage('--port needs a number from 1 to 65535');   /* never a random port a proxy cannot find */
  if (!host || host[0] === '-') usage('--host needs an address');
  /* --office and --with-blob are two different hubs: the shop's orders have no place beside the book */
  const office = a.indexOf('--office') >= 0;
  if (office && a.indexOf('--with-blob') >= 0) usage('--office is its own hub — run it without --with-blob');
  const stop = function (why) { console.error('the hub did not start: ' + why); process.exit(1); };
  /* --with-blob: the repo's hub.js answers everything outside /v2/ (records as blobs, and the app's files) — one hub for both */
  const fromCopy = freshCopy(path.dirname(path.resolve(db)));   /* looked at first: hub.js takes the mark away */
  const fallback = a.indexOf('--with-blob') >= 0 ? (function () {
    /* the orders sit beside the database, outside the served folder, unless a shop already keeps them in the old place */
    if (!process.env.DATA && !fs.existsSync(path.join(SERVED_ROOT, 'hub-data', 'db.json'))) process.env.DATA = path.join(path.dirname(path.resolve(db)), 'orders.json');
    try { return require('../hub.js'); } catch (e) { stop(e.message); } })() : null;
  if ((!fs.existsSync(db) || !fs.statSync(db).size) && ['copies', 'texts.json', 'mails.json'].some(function (f) { return fs.existsSync(path.join(path.dirname(path.resolve(db)), f)); })) stop('the facts database is missing or empty (' + path.resolve(db) + '), but this shop had one: its copies, texts or e-mails are still there. Nothing was changed. Put the newest copy back (docs/SETUP.md).');   /* staff, PINs, hours and settings are in it: an empty one would look like a new shop */
  let app = null, build = null, policy = null, texts = null, textsTell = function (a) { console.error('[hub alert] ' + JSON.stringify(a)); };
  if (a.indexOf('--app') >= 0) { if (!fallback) usage('--app goes with --with-blob'); try { const a1 = readApp(String(opt('--app', ''))); app = a1.page; fallback.knows(app.toString('utf8')); build = { hash: a1.hash, version: a1.version }; policy = a1.policy; } catch (e) { stop(e.message); } }
  if (!office) { try { const st = settingsFrom(process.env); const ph = String(process.env.CUSTOMPOS_ALERT_PHONES || '').split(',').filter(Boolean); texts = openTexts({ file: path.join(path.dirname(path.resolve(db)), 'texts.json'), settings: st, own: { alert: (policy && policy.alert || []).concat(ph), staff: policy && policy.staff || [] }, tell: function (a) { textsTell(a); } }); console.log('texts: ' + (st.on ? 'on' : 'off')); } catch (e) { stop(e.message); } }
  let mails = null, mailWrong = ''; if (!office && process.env.CUSTOMPOS_KIND === 'store') { try { const st = MAILS.settingsFrom(process.env); if (st.on) mails = MAILS.openMails({ file: path.join(path.dirname(path.resolve(db)), 'mails.json'), settings: st, tell: function (a) { textsTell(a); } }); console.log('e-mails: ' + (st.on ? 'on, from ' + st.from : 'off')); } catch (e) { mailWrong = e.message; console.error('no e-mails go out: ' + e.message + '. The store goes on without them'); } }
  /* the modules this hub runs — the staff (with the PIN the hub checks), the time clock, the shop's settings, and the auction lots (the one hub judges all
     three). Without them a hub would judge nobody (stage-2 review: the documented command ran with no rules at all, because only the
     tests passed modules) */
  const modules = office ? [require('./modules/merchants').MERCHANTS]
    : [require('./modules/staff').STAFF, require('./modules/timeclock').TIMECLOCK, require('./modules/settings').SETTINGS, require('./modules/lots').LOTS, require('./modules/board').BOARD, require('./modules/menu').MENU, require('./modules/checks').CHECKS, require('./modules/cards').CARDS, require('./modules/schedule').SCHEDULE, require('./modules/stock').STOCK, require('./modules/floor').FLOOR, require('./modules/till').TILL, require('./modules/tips').TIPS, require('./modules/online').ONLINE, require('./modules/print').PRINT, require('./modules/past').PAST, require('./modules/gifts').GIFTS, require('./modules/sale').SALE];
  const notify = function (a) { console.error('[hub alert] ' + (a && a.kind || '') + ' ' + JSON.stringify(a).slice(0, 300)); if (!fallback || !a) return; if (a.kind === 'store-recovered') return; fallback.notices.add(a); }; textsTell = notify;
  let cards = null; if (!office) try { cards = require('./cards/cardpointe').cardsFrom(process.env); if (cards) { console.log('card readers: ' + (cards.readers.map(function (r) { return r.name + (r.practice ? ' (practice: no card is charged)' : ''); }).join(', ') || 'none')); if (cards.online) console.log('cards on guests\' phones: on' + (cards.online.practice ? ' (practice: no card is charged)' : '')); } } catch (e) { stop(e.message); }
  runHub(function (first) { return { fromCopy: first && fromCopy, cards: cards, build: build, db: db, port: +port, host: host, notify: notify, kind: process.env.CUSTOMPOS_KIND || '', photos: fallback ? fallback.BLOB_DIR : null, publicUrl: process.env.CUSTOMPOS_PUBLIC_URL || '', copied: fallback ? fallback.nightly : null, orders: fallback ? fallback.holds : null, wellbeing: fallback ? fallback.wellbeing : null, fallback: fallback ? fallback.handle : null, office: office, modules: modules, app: app, policy: policy, mailWrong: mailWrong, mails: mails && Object.assign({}, mails, { close: function () { return undefined; } }), texts: texts && Object.assign({}, texts, { close: function () { return undefined; } }) }; })   /* the texts and e-mails go on while the hub closes and opens again (runHub) */
    .then(function (h) { const s = h.now(); if (fallback) setInterval(fallback.wellbeing, 600000).unref(); if (fallback && build) setInterval(function () { const w = h.now().hub.watch().stations; Object.keys(w).forEach(function (n) { const x = w[n], key = 'old-build:' + n; if (x.enrolled && x.oldBuild && Date.now() - x.lastSeen < 600000) fallback.notices.add({ key: key, kind: 'old-build', station: n }); else fallback.notices.done(key); }); }, 600000).unref();   /* a register that did not take the new version in 45 minutes is named to the owner */
      console.log((office ? 'office ' : '') + 'facts hub on ' + s.url + ' · epoch ' + s.hub.epoch + ' · head ' + s.hub.head); if (s.appPath) console.log('the shop\'s app: ' + (process.env.CUSTOMPOS_PUBLIC_URL || s.url).replace(/\/+$/, '') + s.appPath); })
    .catch(function (e) { console.error('the hub did not start: ' + e.message); process.exit(1); });
}

});
def("station/crypto-shim.js", {}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* ============================================================================
 * The two things v2's core asks of Node's `crypto`, for a browser (2026-09-23):
 *   createHash('sha256').update(text, 'utf8').digest('hex')   — MUST equal Node's byte for byte: the hub verifies every
 *                                                                fact's hash, so a different hash is a refused fact
 *   randomBytes(n).toString('hex')                            — from crypto.getRandomValues
 * A plain synchronous SHA-256 (FIPS 180-4), because the station's record() is synchronous. Proven equal to Node's in
 * the suite (§31) over ASCII, accents, emoji and long text.
 * ========================================================================== */
const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
const TE = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;   /* one encoder, kept: it holds no state (batch perf) */
function utf8(str) {
  if (TE) return TE.encode(str);
  const out = []; for (let i = 0; i < str.length; i++) {
    let c = str.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) { const d = str.charCodeAt(i + 1); if (d >= 0xdc00 && d <= 0xdfff) { c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00); i++; } }
    if (c < 0x80) out.push(c); else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
  }
  return Uint8Array.from(out);
}
/* FIPS 180-4 on 32-bit integer arrays (batch `perf`, 9/25, audit E59): the same digest byte for byte (proof 465 holds it to
   Node's own over every length to 1,100 bytes and a year of facts), about 3.5 times faster than the first shim — every fact a
   tablet loads at boot, takes in or makes is hashed here. */
const K32 = Int32Array.from(K), W32 = new Int32Array(64), HEX2 = [];
for (let i = 0; i < 256; i++) HEX2.push((i < 16 ? '0' : '') + i.toString(16));
function sha256hex(bytes) {
  const l = bytes.length, bitLenHi = Math.floor(l / 0x20000000), bitLenLo = (l * 8) >>> 0;
  const n = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(n); m.set(bytes); m[l] = 0x80;
  m[n - 8] = (bitLenHi >>> 24) & 255; m[n - 7] = (bitLenHi >>> 16) & 255; m[n - 6] = (bitLenHi >>> 8) & 255; m[n - 5] = bitLenHi & 255;
  m[n - 4] = (bitLenLo >>> 24) & 255; m[n - 3] = (bitLenLo >>> 16) & 255; m[n - 2] = (bitLenLo >>> 8) & 255; m[n - 1] = bitLenLo & 255;
  const W = W32;
  let h0 = 0x6a09e667 | 0, h1 = 0xbb67ae85 | 0, h2 = 0x3c6ef372 | 0, h3 = 0xa54ff53a | 0, h4 = 0x510e527f | 0, h5 = 0x9b05688c | 0, h6 = 0x1f83d9ab | 0, h7 = 0x5be0cd19 | 0;
  for (let off = 0; off < n; off += 64) {
    for (let t = 0; t < 16; t++) { const j = off + (t << 2); W[t] = (m[j] << 24) | (m[j + 1] << 16) | (m[j + 2] << 8) | m[j + 3]; }
    for (let t = 16; t < 64; t++) {
      const x = W[t - 15], y = W[t - 2];
      const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3), s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10);
      W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let t = 0; t < 64; t++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7)), ch = (e & f) ^ (~e & g), t1 = (h + S1 + ch + K32[t] + W[t]) | 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10)), mj = (a & b) ^ (a & c) ^ (b & c), t2 = (S0 + mj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0; h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0;
  }
  let s = ''; const H = [h0, h1, h2, h3, h4, h5, h6, h7];
  for (let i = 0; i < 8; i++) { const x = H[i]; s += HEX2[(x >>> 24) & 255] + HEX2[(x >>> 16) & 255] + HEX2[(x >>> 8) & 255] + HEX2[x & 255]; }
  return s;
}
function createHash(alg) {
  if (String(alg).toLowerCase() !== 'sha256') throw new Error('crypto-shim: only sha256');
  let text = '';
  const h = { update: function (s) { text += String(s); return h; }, digest: function (enc) { if (enc !== 'hex') throw new Error('crypto-shim: hex only'); return sha256hex(utf8(text)); } };
  return h;
}
function randomBytes(n) {
  const b = new Uint8Array(n);
  const g = (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.getRandomValues) ? globalThis.crypto : null;
  if (!g) throw new Error('crypto-shim: no crypto.getRandomValues in this browser');
  g.getRandomValues(b);
  return { toString: function (enc) { if (enc !== 'hex') throw new Error('crypto-shim: hex only'); return Array.from(b).map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); } };
}
module.exports = { createHash: createHash, randomBytes: randomBytes, sha256hex: sha256hex, utf8: utf8 };

});
def("store.js", {"fs":"=fs","path":"=path","crypto":"=crypto"}, function (module, exports, require, process, Buffer, setImmediate, __dirname) {
'use strict';
/* @facts @hub @catalog @media — WHAT A STORE'S HUB HAS MORE THAN ANOTHER: it keeps the pictures of the goods, and it hands out the public shop's pages with the words a search engine and a shared link need already in
   them (packs/store/shop.html; the page itself then reads GET /v2/menu like the restaurant's).
     photoDoor(dir)       save(bytes) → {photo: '<sha256>.jpg'} | {refused}. A picture is named by its own content, so the same one twice is one file and a name never means another picture
     front({page, good, menu, url})   answer(path) → {code, type, body} | {code, to} | null, for /, /shop, /shop/<item>, /order, /sitemap.xml and /robots.txt */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const MAX = 3000000, ROOM = 500000000;   /* the largest picture (a register makes it small first: packs/store/goods.js), and what stays free on the disk for the shop's own books */
/* @media @validate — what the bytes are: jpg, png or webp by how they begin, else empty. Never a drawing (svg), which can hold a script */
function kindOf(b) { const s = function (i, t) { return b.length > i + t.length && b.slice(i, i + t.length).toString('latin1') === t; }; return s(0, '\xff\xd8\xff') ? 'jpg' : s(0, '\x89PNG\r\n\x1a\n') ? 'png' : s(0, 'RIFF') && s(8, 'WEBP') ? 'webp' : ''; }
/* @media @hub @storage — keeps pictures in one folder: written beside and then named, so that half a picture is never one */
function photoDoor(dir) {
  return { max: MAX, save: function (b) {
    if (b.length > MAX) return { refused: 'that picture is too large' }; const k = kindOf(b); if (!k) return { refused: 'that is no picture this can keep: a photo (JPG, PNG or WebP)' }; const name = crypto.createHash('sha256').update(b).digest('hex') + '.' + k, f = path.join(dir, name); if (fs.existsSync(f)) return { photo: name };
    fs.mkdirSync(dir, { recursive: true }); const d = fs.statfsSync(dir); if (d.bavail * d.bsize < ROOM) return { refused: 'the server has too little room left for more pictures' }; const part = f + '.' + process.pid + '.part'; fs.writeFileSync(part, b); fs.renameSync(part, f); return { photo: name };
  } };
}
/* @render — text that cannot become markup, and data that cannot end the script it stands in */
const esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }, data = function (o) { return JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' '); }, usd = function (c) { return (c / 100).toFixed(2); };
/* @catalog @hub — the public addresses. opts: page (the text of shop.html), good(id) and menu() (facts/online.js), url (the shop's own address, or empty: then nothing is said that needs it) */
function front(opts) {
  const url = String(opts.url || '').replace(/\/+$/, ''), photo = function (p) { return /^https:/.test(p) ? p : '/api/blob/' + p; }, far = function (p) { return /^https:/.test(p) ? p : url ? url + p : ''; }, at = function (id) { return '/shop/' + encodeURIComponent(id); };
  /* @render — the page with a title, what goes in the head, and what stands there until the program runs */
  const fill = function (title, head, main) { return opts.page.replace(/<title>[^<]*<\/title>/, function () { return '<base href="/packs/store/">\n<title>' + esc(title) + '</title>\n' + head; }).replace(/(<main[^>]*>)[\s\S]*?(<\/main>)/, function (a, b, c) { return b + main + c; }); };
  const html = function (code, s) { return { code: code, type: 'text/html; charset=utf-8', body: s }; };
  /* @render @catalog — one line of the plain list: the thing, its words and its price */
  const lines = function (m) { const seen = new Set(); return m.items.filter(function (x) { const k = x.of || x.item; return !seen.has(k) && seen.add(k); }).slice(0, 1000).map(function (x) { return '<li><a href="' + esc(at(x.item)) + '">' + esc(x.title) + '</a> $' + usd(x.cents) + '</li>'; }).join(''); };
  /* @render @catalog — the page of one thing */
  function one(id) {
    const g = opts.good(id), m = opts.menu(); if (!g) return html(404, fill('Not here any more', '<meta name="robots" content="noindex">', '<h1>That is not here any more</h1><p><a href="/shop">See what we have</a></p>')); const say = (g.about || g.long || g.title).replace(/\s+/g, ' ').slice(0, 160), pic = g.photos[0] ? far(photo(g.photos[0])) : '', low = Math.min.apply(null, g.cents), high = Math.max.apply(null, g.cents), offer = low === high ? { '@type': 'Offer', price: usd(low) } : { '@type': 'AggregateOffer', lowPrice: usd(low), highPrice: usd(high), offerCount: g.cents.length };
    const ld = { '@context': 'https://schema.org', '@type': 'Product', name: g.title, description: (g.long || g.about || g.title).slice(0, 4000), offers: Object.assign(offer, { priceCurrency: 'USD', availability: 'https://schema.org/' + (g.some ? 'InStock' : 'OutOfStock') }) }; if (pic) ld.image = [pic]; if (url) ld.offers.url = url + at(g.item);
    return html(200, fill(g.title + ' · ' + g.shop, '<meta name="description" content="' + esc(say) + '">\n<meta property="og:type" content="product">\n<meta property="og:title" content="' + esc(g.title) + '">\n<meta property="og:description" content="' + esc(say) + '">\n' + (pic ? '<meta property="og:image" content="' + esc(pic) + '">\n' : '') + (url ? '<link rel="canonical" href="' + esc(url + at(g.item)) + '">\n' : '') + '<script type="application/ld+json">' + data(ld) + '</script>',
      '<p><a href="/shop">' + esc(m.name) + '</a></p><h1>' + esc(g.title) + '</h1><p>$' + usd(low) + (high > low ? ' to $' + usd(high) : '') + '</p><p>' + esc(g.about) + '</p><p>' + esc(g.long).replace(/\n/g, '<br>') + '</p>'));
  }
  return { answer: function (p) {
    if (p === '/' || /^\/order(\/|$)/.test(p)) return { code: 302, to: '/shop' }; if (p === '/shop' || p === '/shop/') { const m = opts.menu(); return html(200, fill(m.name, '<meta name="description" content="' + esc((m.words || m.top || (m.ship ? 'See what we have, order it here, and pick it up or have it sent.' : 'See what we have, order it here, and pick it up in the store.')).replace(/\s+/g, ' ').slice(0, 160)) + '">' + (url ? '\n<link rel="canonical" href="' + esc(url) + '/shop">' : ''), '<h1>' + esc(m.name) + '</h1><p>' + esc(m.words) + '</p><ul>' + lines(m) + '</ul>')); }
    if (p.indexOf('/shop/') === 0) { let id; try { id = decodeURIComponent(p.slice(6).replace(/\/$/, '')); } catch (e) { id = ''; } return one(id); }
    if (p === '/robots.txt') return { code: 200, type: 'text/plain; charset=utf-8', body: 'User-agent: *\nDisallow: /pay/\nAllow: /\n' + (url ? 'Sitemap: ' + url + '/sitemap.xml\n' : '') };
    if (p === '/sitemap.xml' && url) { const seen = new Set(); return { code: 200, type: 'application/xml; charset=utf-8', body: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>' + esc(url) + '/shop</loc></url>\n' + opts.menu().items.filter(function (x) { const k = x.of || x.item; return !seen.has(k) && seen.add(k); }).slice(0, 40000).map(function (x) { return '<url><loc>' + esc(url + at(x.item)) + '</loc></url>\n'; }).join('') + '</urlset>\n' }; }
    return null;
  } };
}
module.exports = { kindOf: kindOf, photoDoor: photoDoor, front: front };

});
node = load('practice/node.js');
G.PracticeServer = load("practice/auction.js");
})(window);
