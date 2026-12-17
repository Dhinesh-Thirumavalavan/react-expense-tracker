import type { Fund } from './data';

export const totalValue = (fs: Fund[]) => fs.reduce((s, f) => s + f.value, 0);

export const yearlyCommission = (f: Fund) => Math.round((f.value * f.extraCostPct) / 100);

export const totalCommission = (fs: Fund[]) => fs.reduce((s, f) => s + yearlyCommission(f), 0);

/** Value-weighted extra cost as a fraction (e.g. 0.0078 = 0.78%). */
export const weightedGap = (fs: Fund[]) => totalCommission(fs) / totalValue(fs);

export const futureValue = (principal: number, rate: number, years: number) =>
  principal * Math.pow(1 + rate, years);

export function projection(fs: Fund[], rate: number, years: number) {
  const p = totalValue(fs);
  const direct = futureValue(p, rate, years);
  const regular = futureValue(p, rate - weightedGap(fs), years);
  return { direct, regular, lost: direct - regular };
}

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
export const formatINR = (n: number) => inr.format(Math.round(n));

/** Indian short form: ₹4.2 L, ₹1.83 Cr. */
export function formatShort(n: number) {
  if (Math.abs(n) >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
  if (Math.abs(n) >= 1e5) return `₹${(n / 1e5).toFixed(1)} L`;
  return formatINR(n);
}
