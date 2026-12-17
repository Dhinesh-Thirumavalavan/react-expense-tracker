import { describe, expect, it } from 'vitest';
import { blendedMarket, fixedGrowth, goalPlan, ltcgTax, makeGrowth, retirementPlan, runSipPath, sipReality } from './sim';

const base = { monthly: 10000, years: 20, stepUpPct: 0, lumpsum: 0, expensePct: 0, inflationPct: 0 };

describe('SIP engine', () => {
  it('matches the closed-form SIP formula when there is no volatility, fee or tax', () => {
    const r = Math.pow(1.12, 1 / 12) - 1; // monthly rate equivalent to 12% a year
    const n = 240;
    const expected = 10000 * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
    const p = runSipPath(fixedGrowth(n, 0.12), base, false);
    expect(p.final).toBeCloseTo(expected, 2);
    expect(p.invested).toBe(2400000);
  });

  it('fees, tax and inflation each reduce the result', () => {
    const s = sipReality({ ...base, expensePct: 1, inflationPct: 6 }, { returnPct: 12, volPct: 17 }, 300);
    expect(s.afterFees).toBeLessThan(s.headline);
    expect(s.afterTax).toBeLessThan(s.afterFees);
    expect(s.real).toBeLessThan(s.afterTax);
    expect(s.p10).toBeLessThan(s.p50);
    expect(s.p50).toBeLessThan(s.p90);
  });

  it('values contributions in today\'s money', () => {
    const p = runSipPath(fixedGrowth(240, 0.12), { ...base, inflationPct: 6 }, false);
    expect(p.investedReal).toBeLessThan(p.invested);
    expect(runSipPath(fixedGrowth(240, 0.12), base, false).investedReal).toBeCloseTo(2400000, 6);
  });

  it('chart ends at the same after-tax real value as the summary', () => {
    const p = runSipPath(fixedGrowth(240, 0.12), { ...base, expensePct: 1, inflationPct: 6 }, true);
    expect(p.yearlyReal[p.yearlyReal.length - 1]).toBeCloseTo(p.real, 6);
  });

  it('panic-stopping the SIP never helps the typical outcome', () => {
    const s = sipReality({ ...base, expensePct: 1, inflationPct: 6 }, { returnPct: 12, volPct: 17 }, 300);
    expect(s.panicP50).toBeLessThan(s.p50);
  });

  it('is deterministic for the same inputs', () => {
    const a = makeGrowth(5, 12, 0.12, 0.17);
    const b = makeGrowth(5, 12, 0.12, 0.17);
    expect(Array.from(a[3])).toEqual(Array.from(b[3]));
  });

  it('applies the LTCG exemption', () => {
    expect(ltcgTax(100000)).toBe(0);
    expect(ltcgTax(225000)).toBeCloseTo(12500, 6);
  });
});

describe('goal planner', () => {
  it('needs a bigger SIP for a 90% chance than for 50%', () => {
    const g = goalPlan({ costToday: 2500000, years: 12, goalInflationPct: 10, saved: 200000, monthly: 15000, stepUpPct: 10, expensePct: 0.5 }, { returnPct: 12, volPct: 17 }, 200);
    expect(g.sipFor90).toBeGreaterThan(g.sipFor50);
    expect(g.chance).toBeGreaterThanOrEqual(0);
    expect(g.chance).toBeLessThanOrEqual(1);
  });
});

describe('retirement', () => {
  it('a bigger corpus lasts at least as long', () => {
    const inp = { age: 60, corpus: 20000000, monthlyExpense: 80000, inflationPct: 6, equityPct: 40, expensePct: 0.5 };
    const small = retirementPlan(inp, 300);
    const big = retirementPlan({ ...inp, corpus: 40000000 }, 300);
    expect(big.lastsTo85).toBeGreaterThanOrEqual(small.lastsTo85);
  });

  it('blends equity and debt', () => {
    expect(blendedMarket(100).returnPct).toBeCloseTo(12, 6);
    expect(blendedMarket(0).returnPct).toBeCloseTo(7, 6);
  });
});
