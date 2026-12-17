// Monte Carlo engine for the "Reality calculators".
// Pure functions only: no React, no network. Deterministic (seeded) so the same inputs always give the same answer.

export const LTCG_EXEMPTION = 125000; // ₹ per year (illustrative; verify current law)
export const LTCG_RATE = 0.125;

/** Small fast seeded PRNG (mulberry32). */
export function mulberry32(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Monthly growth factors for `paths` possible futures.
 * Log-normal with median growth equal to `annualReturn` (so the "typical" path matches the assumption)
 * and yearly volatility `annualVol`. With annualVol = 0 every path is the fixed-return path.
 */
export function makeGrowth(paths: number, months: number, annualReturn: number, annualVol: number, seed = 7): Float64Array[] {
  const rand = mulberry32(seed);
  const mu = Math.log(1 + annualReturn) / 12;
  const s = annualVol / Math.sqrt(12);
  const out: Float64Array[] = [];
  for (let p = 0; p < paths; p++) {
    const arr = new Float64Array(months);
    for (let t = 0; t < months; t++) {
      let z = 0;
      if (s > 0) {
        const u1 = rand() || 1e-12;
        const u2 = rand();
        z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      }
      arr[t] = Math.exp(mu + s * z);
    }
    out.push(arr);
  }
  return out;
}

export const fixedGrowth = (months: number, annualReturn: number) => makeGrowth(1, months, annualReturn, 0)[0];

export function percentile(sorted: number[], q: number) {
  if (!sorted.length) return 0;
  const i = Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))));
  return sorted[i];
}

export const ltcgTax = (gain: number) => Math.max(0, gain - LTCG_EXEMPTION) * LTCG_RATE;

/* ---------------- SIP ---------------- */

export type SipInput = {
  monthly: number;
  years: number;
  stepUpPct: number; // yearly increase of the SIP amount
  lumpsum: number; // invested at the start
  expensePct: number; // fund expense ratio, % per year
  inflationPct: number;
  panic?: boolean; // stop SIP for 12 months when the market is 20% below its peak; paused money stays in savings
};

export type SipPath = { invested: number; investedReal: number; final: number; tax: number; afterTax: number; real: number; yearlyReal: number[] };

const PANIC_DRAWDOWN = -0.2;
const PANIC_PAUSE_MONTHS = 12;
const CASH_RATE = 0.04;

export function runSipPath(g: Float64Array, inp: SipInput, applyTax = true): SipPath {
  const months = inp.years * 12;
  const fee = 1 - inp.expensePct / 100 / 12;
  const cashGrowth = Math.pow(1 + CASH_RATE, 1 / 12);
  const infl = 1 + inp.inflationPct / 100;
  let value = inp.lumpsum;
  let invested = inp.lumpsum;
  let investedReal = inp.lumpsum; // each contribution valued in today's money
  let level = 1;
  let peak = 1;
  let pausedFor = 0;
  let cash = 0;
  const yearlyReal: number[] = [inp.lumpsum];
  for (let t = 0; t < months; t++) {
    const contribution = inp.monthly * Math.pow(1 + inp.stepUpPct / 100, Math.floor(t / 12));
    invested += contribution;
    investedReal += contribution / Math.pow(infl, t / 12);
    if (pausedFor > 0) {
      cash += contribution; // money sits in a savings account while the SIP is stopped (as most people do)
      pausedFor--;
    } else {
      value += contribution;
    }
    value *= g[t] * fee;
    cash *= cashGrowth;
    level *= g[t];
    peak = Math.max(peak, level);
    if (inp.panic && pausedFor === 0 && level / peak - 1 <= PANIC_DRAWDOWN) pausedFor = PANIC_PAUSE_MONTHS;
    if ((t + 1) % 12 === 0) {
      // Value if withdrawn at this year-end: after tax (when taxed), in today's money.
      const v = value + cash;
      yearlyReal.push((v - (applyTax ? ltcgTax(v - invested) : 0)) / Math.pow(infl, (t + 1) / 12));
    }
  }
  const final = value + cash;
  const tax = applyTax ? ltcgTax(final - invested) : 0;
  const afterTax = final - tax;
  const real = afterTax / Math.pow(infl, inp.years);
  return { invested, investedReal, final, tax, afterTax, real, yearlyReal };
}

export type Band = { p10: number[]; p50: number[]; p90: number[] };

function bands(series: number[][]): Band {
  const len = series[0].length;
  const b: Band = { p10: [], p50: [], p90: [] };
  for (let i = 0; i < len; i++) {
    const col = series.map((s) => s[i]).sort((a, c) => a - c);
    b.p10.push(percentile(col, 0.1));
    b.p50.push(percentile(col, 0.5));
    b.p90.push(percentile(col, 0.9));
  }
  return b;
}

export type Market = { returnPct: number; volPct: number };

export function sipReality(inp: SipInput, m: Market, paths = 1000) {
  const months = inp.years * 12;
  const r = m.returnPct / 100;
  const fixed = fixedGrowth(months, r);
  // Headline = what a normal calculator says: fixed return, no fees, no tax, no inflation.
  const headline = runSipPath(fixed, { ...inp, expensePct: 0 }, false).final;
  const afterTaxP = runSipPath(fixed, inp, true); // used for the amounts invested
  const growth = makeGrowth(paths, months, r, m.volPct / 100);
  const calm = growth.map((g) => runSipPath(g, inp));
  const panicked = growth.map((g) => runSipPath(g, { ...inp, panic: true }));
  const reals = calm.map((p) => p.real).sort((a, b) => a - b);
  const median = (xs: number[]) => percentile([...xs].sort((a, b) => a - b), 0.5);
  // Each later waterfall step is the typical (median) future, so the waterfall, the range and the chart agree.
  const panicReals = panicked.map((p) => p.real).sort((a, b) => a - b);
  return {
    invested: afterTaxP.invested,
    investedReal: afterTaxP.investedReal,
    headline,
    afterFees: median(calm.map((p) => p.final)),
    afterTax: median(calm.map((p) => p.afterTax)),
    real: percentile(reals, 0.5),
    p10: percentile(reals, 0.1),
    p50: percentile(reals, 0.5),
    p90: percentile(reals, 0.9),
    // Chance of ending with less buying power than you put in (both sides in today's money).
    chanceBelowInvested: reals.filter((v) => v < afterTaxP.investedReal).length / reals.length,
    panicP50: percentile(panicReals, 0.5),
    band: bands(calm.map((p) => p.yearlyReal)),
  };
}

/* ---------------- Goal ---------------- */

export type GoalInput = {
  costToday: number;
  years: number;
  goalInflationPct: number;
  saved: number;
  monthly: number;
  stepUpPct: number;
  expensePct: number;
};

export function goalTarget(inp: GoalInput) {
  return inp.costToday * Math.pow(1 + inp.goalInflationPct / 100, inp.years);
}

function successRate(growth: Float64Array[], inp: GoalInput, monthly: number, target: number) {
  let ok = 0;
  for (const g of growth) {
    const p = runSipPath(g, { monthly, years: inp.years, stepUpPct: inp.stepUpPct, lumpsum: inp.saved, expensePct: inp.expensePct, inflationPct: 0 }, true);
    if (p.afterTax >= target) ok++;
  }
  return ok / growth.length;
}

/** Smallest starting SIP that reaches the goal in at least `prob` of futures (binary search). */
function requiredSip(growth: Float64Array[], inp: GoalInput, target: number, prob: number) {
  let lo = 0;
  let hi = Math.max(1000, target / (inp.years * 12));
  for (let i = 0; i < 40 && successRate(growth, inp, hi, target) < prob; i++) hi *= 2;
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) / 2;
    if (successRate(growth, inp, mid, target) >= prob) hi = mid;
    else lo = mid;
  }
  return Math.ceil(hi / 100) * 100;
}

export function goalPlan(inp: GoalInput, m: Market, paths = 500) {
  const target = goalTarget(inp);
  const growth = makeGrowth(paths, inp.years * 12, m.returnPct / 100, m.volPct / 100, 11);
  return {
    target,
    chance: successRate(growth, inp, inp.monthly, target),
    sipFor50: requiredSip(growth, inp, target, 0.5),
    sipFor90: requiredSip(growth, inp, target, 0.9),
  };
}

/* ---------------- Retirement ---------------- */

export type RetireInput = {
  age: number;
  corpus: number;
  monthlyExpense: number; // in today's money
  inflationPct: number;
  equityPct: number;
  expensePct: number;
};

const EQUITY = { r: 0.12, v: 0.17 };
const DEBT = { r: 0.07, v: 0.03 };
export const END_AGE = 100;

export function blendedMarket(equityPct: number): Market {
  const w = equityPct / 100;
  return {
    returnPct: (w * EQUITY.r + (1 - w) * DEBT.r) * 100,
    volPct: Math.sqrt(w * w * EQUITY.v ** 2 + (1 - w) ** 2 * DEBT.v ** 2) * 100,
  };
}

export function retirementPlan(inp: RetireInput, paths = 1000) {
  const months = Math.max(12, (END_AGE - inp.age) * 12);
  const m = blendedMarket(inp.equityPct);
  const growth = makeGrowth(paths, months, m.returnPct / 100, m.volPct / 100, 23);
  const fee = 1 - inp.expensePct / 100 / 12;
  const infl = 1 + inp.inflationPct / 100;
  const ruinAges: number[] = [];
  const series: number[][] = [];
  for (const g of growth) {
    let v = inp.corpus;
    let ruin = Infinity;
    const yearly: number[] = [v];
    for (let t = 0; t < months; t++) {
      v -= inp.monthlyExpense * Math.pow(infl, t / 12);
      if (v <= 0) { v = 0; if (ruin === Infinity) ruin = inp.age + t / 12; }
      v *= g[t] * fee;
      if ((t + 1) % 12 === 0) yearly.push(v / Math.pow(infl, (t + 1) / 12));
    }
    ruinAges.push(ruin);
    series.push(yearly);
  }
  const lastsTo = (age: number) => ruinAges.filter((a) => a >= age).length / ruinAges.length;
  const sorted = [...ruinAges].sort((a, b) => a - b);
  return {
    market: m,
    lastsTo85: lastsTo(85),
    lastsTo95: lastsTo(95),
    medianRunOutAge: percentile(sorted, 0.5),
    badCaseRunOutAge: percentile(sorted, 0.1),
    band: bands(series),
  };
}
