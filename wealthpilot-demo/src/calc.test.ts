import { describe, expect, it } from 'vitest';
import { funds } from './data';
import { formatShort, projection, totalCommission, totalValue, weightedGap } from './calc';

describe('portfolio calculations', () => {
  it('totals the sample portfolio', () => {
    expect(totalValue(funds)).toBe(1900000);
    expect(totalCommission(funds)).toBe(14795);
  });

  it('computes the weighted cost gap', () => {
    expect(weightedGap(funds)).toBeCloseTo(0.007787, 5);
  });

  it('projects a larger direct-plan value and a positive loss', () => {
    const p = projection(funds, 0.12, 20);
    expect(p.direct).toBeCloseTo(1900000 * Math.pow(1.12, 20), 0);
    expect(p.regular).toBeLessThan(p.direct);
    expect(p.lost).toBeGreaterThan(2000000);
  });

  it('has zero loss over zero years', () => {
    expect(projection(funds, 0.12, 0).lost).toBe(0);
  });

  it('formats in lakh and crore', () => {
    expect(formatShort(420000)).toBe('₹4.2 L');
    expect(formatShort(18328000)).toBe('₹1.83 Cr');
  });
});
