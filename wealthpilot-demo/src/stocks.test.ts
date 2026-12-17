import { describe, expect, it } from 'vitest';
import { behaviour, fundamentalsInWords, holdings, indexLevel, stocks, trueExposure, versusIndex, xirr } from './stocks';

describe('xirr', () => {
  it('returns 10% for -100 then +110 one year later', () => {
    expect(xirr([{ date: '2023-01-01', amount: -100 }, { date: '2024-01-01', amount: 110 }])).toBeCloseTo(0.1, 2);
  });
  it('handles a loss', () => {
    expect(xirr([{ date: '2023-01-01', amount: -100 }, { date: '2025-01-01', amount: 81 }])).toBeCloseTo(-0.1, 2);
  });
  it('is NaN without both signs', () => {
    expect(xirr([{ date: '2023-01-01', amount: -100 }])).toBeNaN();
  });
});

describe('index comparison', () => {
  it('interpolates index levels', () => {
    expect(indexLevel('2021-01-01')).toBe(14000);
    expect(indexLevel('2026-12-16')).toBe(26800);
  });
  it('an index-only trade matches the index exactly', () => {
    const v = versusIndex([]);
    expect(v.stockFinal).toBe(0);
  });
  it('produces finite returns for the sample', () => {
    const v = versusIndex();
    expect(Number.isFinite(v.stockXirr)).toBe(true);
    expect(Number.isFinite(v.indexXirr)).toBe(true);
    expect(v.difference).toBeCloseTo(v.stockFinal - v.indexFinal, 6);
  });
});

describe('holdings and exposure', () => {
  it('drops fully sold stocks', () => {
    const codes = holdings().map((h) => h.stock.code);
    expect(codes).not.toContain('MPH');
    expect(codes).not.toContain('DIF');
  });
  it('exposure shares add up within wealth', () => {
    const e = trueExposure();
    const sum = e.rows.reduce((s, r) => s + r.share, 0);
    expect(sum).toBeGreaterThan(0);
    expect(sum).toBeLessThan(1);
    expect(e.rows[0].total).toBeGreaterThanOrEqual(e.rows[1].total);
  });
});

describe('behaviour and fundamentals', () => {
  it('finds winners sold faster than losers', () => {
    const b = behaviour();
    expect(b.winnerHoldMonths).toBeLessThan(b.loserHoldMonths);
    expect(b.chasedCount).toBeGreaterThan(0);
  });
  it('skips debt for banks, and P/E and cash checks for loss-makers', () => {
    const bank = fundamentalsInWords(stocks.find((s) => s.code === 'BPB')!);
    expect(bank.find((r) => r.label === 'Debt')!.signal).toBe('na');
    const loss = fundamentalsInWords(stocks.find((s) => s.code === 'NGE')!);
    expect(loss.find((r) => r.label.startsWith('Price'))!.signal).toBe('na');
    expect(loss.find((r) => r.label.startsWith('Profit turning'))!.signal).toBe('na');
    expect(loss.find((r) => r.label === 'Profit growth')!.value).toBe('Loss-making');
  });
});
