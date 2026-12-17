// Stocks: sample data + pure calculations (XIRR, index comparison, true exposure, behaviour, fundamentals).
// SAMPLE DATA ONLY — fictional companies, fictional prices and fictional index values.

import { funds } from './data';

export const TODAY = '2026-12-16';

export type Trade = { code: string; side: 'BUY' | 'SELL'; date: string; qty: number; price: number; priceMonthBefore?: number };

export type Fundamentals = {
  sector: string;
  isFinancial?: boolean; // banks/NBFCs: debt and cash-flow rules do not apply
  salesGrowth5y: number; // % per year
  profitGrowth5y: number | null; // % per year; null = company is loss-making
  roe: number; // %
  debtToEquity: number | null; // null for banks
  cashConversion: number | null; // operating cash flow / profit, % over 5y; null for banks
  pe: number | null; // null when loss-making
  sectorPe: number;
  promoterHolding: number; // %
  pledged: number; // % of promoter shares pledged
};

export type Stock = { code: string; name: string; price: number; f: Fundamentals };

export const stocks: Stock[] = [
  { code: 'BPB', name: 'Bharat Private Bank', price: 1720, f: { sector: 'Bank', isFinancial: true, salesGrowth5y: 14, profitGrowth5y: 19, roe: 16, debtToEquity: null, cashConversion: null, pe: 19, sectorPe: 16, promoterHolding: 26, pledged: 0 } },
  { code: 'SIT', name: 'Sunrise IT Services', price: 3450, f: { sector: 'IT services', salesGrowth5y: 11, profitGrowth5y: 12, roe: 28, debtToEquity: 0.05, cashConversion: 95, pe: 27, sectorPe: 25, promoterHolding: 62, pledged: 0 } },
  { code: 'ZPT', name: 'Zenith Paints', price: 2480, f: { sector: 'Paints', salesGrowth5y: 9, profitGrowth5y: 6, roe: 21, debtToEquity: 0.1, cashConversion: 88, pe: 62, sectorPe: 45, promoterHolding: 53, pledged: 0 } },
  { code: 'OAP', name: 'Orbit Auto Parts', price: 410, f: { sector: 'Auto parts', salesGrowth5y: 7, profitGrowth5y: -4, roe: 8, debtToEquity: 1.6, cashConversion: 38, pe: 34, sectorPe: 22, promoterHolding: 48, pledged: 22 } },
  { code: 'NGE', name: 'Nova Green Energy', price: 96, f: { sector: 'Renewable energy', salesGrowth5y: 32, profitGrowth5y: null, roe: -5, debtToEquity: 2.4, cashConversion: 20, pe: null, sectorPe: 40, promoterHolding: 55, pledged: 35 } },
  { code: 'CCL', name: 'Coastal Cement', price: 820, f: { sector: 'Cement', salesGrowth5y: 10, profitGrowth5y: 14, roe: 13, debtToEquity: 0.4, cashConversion: 85, pe: 24, sectorPe: 26, promoterHolding: 58, pledged: 0 } },
  // Sold earlier — kept for behaviour analysis.
  { code: 'MPH', name: 'Metro Pharma', price: 1180, f: { sector: 'Pharma', salesGrowth5y: 12, profitGrowth5y: 15, roe: 18, debtToEquity: 0.2, cashConversion: 80, pe: 30, sectorPe: 32, promoterHolding: 60, pledged: 0 } },
  { code: 'DIF', name: 'Delta Infra', price: 180, f: { sector: 'Infrastructure', salesGrowth5y: 3, profitGrowth5y: -10, roe: 4, debtToEquity: 2.1, cashConversion: 30, pe: 45, sectorPe: 28, promoterHolding: 41, pledged: 18 } },
];

export const trades: Trade[] = [
  { code: 'BPB', side: 'BUY', date: '2021-03-10', qty: 80, price: 1450, priceMonthBefore: 1420 },
  { code: 'SIT', side: 'BUY', date: '2021-11-15', qty: 30, price: 3600, priceMonthBefore: 3050 },
  { code: 'ZPT', side: 'BUY', date: '2022-01-20', qty: 40, price: 3100, priceMonthBefore: 2620 },
  { code: 'DIF', side: 'BUY', date: '2022-03-15', qty: 200, price: 310, priceMonthBefore: 300 },
  { code: 'MPH', side: 'BUY', date: '2023-02-10', qty: 100, price: 540, priceMonthBefore: 530 },
  { code: 'MPH', side: 'SELL', date: '2023-05-20', qty: 100, price: 640 },
  { code: 'BPB', side: 'BUY', date: '2023-06-12', qty: 30, price: 1600, priceMonthBefore: 1590 },
  { code: 'OAP', side: 'BUY', date: '2024-02-05', qty: 300, price: 520, priceMonthBefore: 410 },
  { code: 'DIF', side: 'SELL', date: '2024-06-10', qty: 200, price: 205 },
  { code: 'NGE', side: 'BUY', date: '2024-08-14', qty: 1000, price: 150, priceMonthBefore: 118 },
  { code: 'CCL', side: 'BUY', date: '2025-02-10', qty: 100, price: 700, priceMonthBefore: 690 },
];

/** Sample Nifty 50-style index values (fictional), linearly interpolated between points. */
export const indexPoints: [string, number][] = [
  ['2021-01-01', 14000], ['2021-07-01', 15700], ['2022-01-01', 17300], ['2022-07-01', 15800],
  ['2023-01-01', 18100], ['2023-07-01', 19300], ['2024-01-01', 21700], ['2024-07-01', 24000],
  ['2025-01-01', 23500], ['2025-07-01', 25300], ['2026-01-01', 26100], ['2026-03-31', 23200],
  ['2026-07-01', 25600], ['2026-12-16', 26800],
];

/** How much of each fund (sample) is invested in each sample company. */
export const fundWeights: Record<string, Record<string, number>> = {
  BPB: { 'Flexi Cap Fund': 0.06, 'Large Cap Fund': 0.09, 'Bluechip Fund': 0.085, 'Nifty 50 Index Fund': 0.08, 'Focused Fund': 0.07, 'Multi Cap Fund': 0.04 },
  SIT: { 'Flexi Cap Fund': 0.04, 'Large Cap Fund': 0.06, 'Bluechip Fund': 0.055, 'Nifty 50 Index Fund': 0.05, 'Focused Fund': 0.05 },
  ZPT: { 'Large Cap Fund': 0.02, 'Bluechip Fund': 0.025, 'Nifty 50 Index Fund': 0.015 },
  CCL: { 'Mid Cap Fund': 0.03, 'Multi Cap Fund': 0.02 },
  OAP: { 'Small Cap Fund': 0.025 },
};

/* ---------------- generic helpers ---------------- */

const DAY = 86400000;
export const days = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / DAY;

export type Flow = { date: string; amount: number }; // investor view: money paid in is negative

/** Annualised return of dated cash flows (XIRR). Newton's method with a bisection fallback. */
export function xirr(flows: Flow[]): number {
  if (!flows.some((f) => f.amount < 0) || !flows.some((f) => f.amount > 0)) return NaN;
  const t0 = flows[0].date;
  const npv = (r: number) => flows.reduce((s, f) => s + f.amount / Math.pow(1 + r, days(t0, f.date) / 365), 0);
  const dnpv = (r: number) => flows.reduce((s, f) => { const t = days(t0, f.date) / 365; return s - (t * f.amount) / Math.pow(1 + r, t + 1); }, 0);
  let r = 0.1;
  for (let i = 0; i < 50; i++) {
    const v = npv(r);
    const d = dnpv(r);
    if (!isFinite(v) || !isFinite(d) || d === 0) break;
    const next = r - v / d;
    if (next <= -0.999 || !isFinite(next)) break;
    if (Math.abs(next - r) < 1e-10) return next;
    r = next;
  }
  let lo = -0.99, hi = 10;
  if (npv(lo) * npv(hi) > 0) return NaN;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (npv(lo) * npv(mid) <= 0) hi = mid; else lo = mid;
  }
  return (lo + hi) / 2;
}

export function indexLevel(date: string, points = indexPoints): number {
  const t = Date.parse(date);
  if (t <= Date.parse(points[0][0])) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [d1, v1] = points[i];
    if (t <= Date.parse(d1)) {
      const [d0, v0] = points[i - 1];
      const f = (t - Date.parse(d0)) / (Date.parse(d1) - Date.parse(d0));
      return v0 + f * (v1 - v0);
    }
  }
  return points[points.length - 1][1];
}

const byCode = (code: string) => stocks.find((s) => s.code === code)!;
const sorted = (ts: Trade[]) => [...ts].sort((a, b) => Date.parse(a.date) - Date.parse(b.date));

/* ---------------- holdings ---------------- */

export type Holding = { stock: Stock; qty: number; invested: number; value: number; firstBuy: string };

/** Current holdings, cost by average-cost method. */
export function holdings(ts: Trade[] = trades): Holding[] {
  const map = new Map<string, Holding>();
  for (const t of sorted(ts)) {
    const h = map.get(t.code) ?? { stock: byCode(t.code), qty: 0, invested: 0, value: 0, firstBuy: t.date };
    if (t.side === 'BUY') { h.qty += t.qty; h.invested += t.qty * t.price; }
    else { const avg = h.qty ? h.invested / h.qty : 0; h.qty -= t.qty; h.invested -= avg * t.qty; }
    map.set(t.code, h);
  }
  return [...map.values()].filter((h) => h.qty > 0).map((h) => ({ ...h, value: h.qty * h.stock.price }));
}

/* ---------------- 1. stocks vs index ---------------- */

export function versusIndex(ts: Trade[] = trades, today = TODAY) {
  const flows: Flow[] = [];
  let indexUnits = 0;
  for (const t of sorted(ts)) {
    const amt = t.qty * t.price;
    const lvl = indexLevel(t.date);
    if (t.side === 'BUY') { flows.push({ date: t.date, amount: -amt }); indexUnits += amt / lvl; }
    else { flows.push({ date: t.date, amount: amt }); indexUnits -= amt / lvl; }
  }
  const stockFinal = holdings(ts).reduce((s, h) => s + h.value, 0);
  const indexFinal = indexUnits * indexLevel(today);
  const totalPaidIn = ts.filter((t) => t.side === 'BUY').reduce((s, t) => s + t.qty * t.price, 0);
  return {
    totalPaidIn,
    stockFinal,
    indexFinal,
    stockXirr: xirr([...flows, { date: today, amount: stockFinal }]),
    indexXirr: xirr([...flows, { date: today, amount: indexFinal }]),
    difference: stockFinal - indexFinal, // negative = picks lagged the index
  };
}

/* ---------------- 2. true exposure (direct + through funds) ---------------- */

export function trueExposure(ts: Trade[] = trades) {
  const hs = holdings(ts);
  const stockTotal = hs.reduce((s, h) => s + h.value, 0);
  const fundTotal = funds.reduce((s, f) => s + f.value, 0);
  const wealth = stockTotal + fundTotal;
  const codes = new Set([...hs.map((h) => h.stock.code), ...Object.keys(fundWeights)]);
  const rows = [...codes].map((code) => {
    const direct = hs.find((h) => h.stock.code === code)?.value ?? 0;
    const w = fundWeights[code] ?? {};
    const viaFunds = funds.reduce((s, f) => s + f.value * (w[f.name] ?? 0), 0);
    const fundCount = funds.filter((f) => (w[f.name] ?? 0) > 0).length;
    return { code, name: byCode(code).name, direct, viaFunds, fundCount, total: direct + viaFunds, share: (direct + viaFunds) / wealth };
  });
  rows.sort((a, b) => b.total - a.total);
  return { wealth, stockTotal, fundTotal, rows };
}

/* ---------------- 3. behaviour mirror ---------------- */

export function behaviour(ts: Trade[] = trades, today = TODAY) {
  const list = sorted(ts);
  const sells = list.filter((t) => t.side === 'SELL');
  const closed = sells.map((s) => {
    const buys = list.filter((t) => t.code === s.code && t.side === 'BUY' && Date.parse(t.date) <= Date.parse(s.date));
    const qty = buys.reduce((a, b) => a + b.qty, 0);
    const avg = buys.reduce((a, b) => a + b.qty * b.price, 0) / qty;
    const heldDays = days(buys[0].date, s.date);
    const stock = byCode(s.code);
    return { code: s.code, name: stock.name, heldDays, win: s.price > avg, sellPrice: s.price, qty: s.qty, missed: (stock.price - s.price) * s.qty };
  });
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
  const openLosers = holdings(ts).filter((h) => h.value < h.invested);
  const buys = list.filter((t) => t.side === 'BUY');
  const chased = buys.filter((b) => b.priceMonthBefore && b.price / b.priceMonthBefore - 1 >= 0.15);
  const bestMissed = closed.filter((c) => c.win && c.missed > 0).sort((a, b) => b.missed - a.missed)[0];
  return {
    winnerHoldMonths: avg(closed.filter((c) => c.win).map((c) => c.heldDays)) / 30.44,
    loserHoldMonths: avg([...closed.filter((c) => !c.win).map((c) => c.heldDays), ...openLosers.map((h) => days(h.firstBuy, today))]) / 30.44,
    openLosers: openLosers.length,
    chasedCount: chased.length,
    buyCount: buys.length,
    chasedNames: chased.map((c) => byCode(c.code).name),
    bestMissed,
  };
}

/* ---------------- 4. fundamentals in simple words ---------------- */

export type Signal = 'good' | 'watch' | 'weak' | 'na';
export type FundaRow = { label: string; value: string; plain: string; signal: Signal; rule: string };

const band = (v: number, good: number, ok: number): Signal => (v >= good ? 'good' : v >= ok ? 'watch' : 'weak');

export function fundamentalsInWords(s: Stock): FundaRow[] {
  const f = s.f;
  const rows: FundaRow[] = [];
  rows.push({
    label: 'Sales growth', value: `${f.salesGrowth5y}% a year`, signal: band(f.salesGrowth5y, 10, 5), rule: 'Strong if 10%+ a year for 5 years',
    plain: f.salesGrowth5y >= 10 ? 'The business is selling more every year — growing well.' : f.salesGrowth5y >= 5 ? 'Sales are growing, but slowly.' : 'Sales are hardly growing.',
  });
  rows.push(f.profitGrowth5y === null
    ? { label: 'Profit growth', value: 'Loss-making', signal: 'weak', rule: 'Strong if 12%+ a year for 5 years', plain: 'The company is losing money right now, so there is no profit to grow yet.' }
    : {
        label: 'Profit growth', value: `${f.profitGrowth5y}% a year`, signal: band(f.profitGrowth5y, 12, 5), rule: 'Strong if 12%+ a year for 5 years',
        plain: f.profitGrowth5y >= 12 ? 'Profits are growing faster than most companies.' : f.profitGrowth5y >= 5 ? 'Profits are growing slowly.' : f.profitGrowth5y >= 0 ? 'Profits are flat.' : 'Profits are falling.',
      });
  rows.push({
    label: 'Return on equity (ROE)', value: `${f.roe}%`, signal: band(f.roe, 15, 10), rule: 'Strong if 15%+',
    plain: f.roe >= 0 ? `For every ₹100 of the owners’ money, the company earns ₹${f.roe} a year.` : `For every ₹100 of the owners’ money, the company lost ₹${Math.abs(f.roe)} this year.`,
  });
  rows.push(f.isFinancial || f.debtToEquity === null
    ? { label: 'Debt', value: 'Not used for banks', signal: 'na', rule: 'Banks borrow as their business', plain: 'Banks borrow money to lend it — so this check is skipped for banks.' }
    : {
        label: 'Debt', value: `${f.debtToEquity.toFixed(2)}× equity`, signal: f.debtToEquity <= 0.5 ? 'good' : f.debtToEquity <= 1 ? 'watch' : 'weak', rule: 'Comfortable if below 0.5×',
        plain: `It has borrowed ₹${f.debtToEquity.toFixed(2)} for every ₹1 of its own money.${f.debtToEquity > 1 ? ' That is a lot of loans to repay.' : f.debtToEquity <= 0.1 ? ' Almost debt-free.' : ''}`,
      });
  rows.push(f.isFinancial || f.cashConversion === null
    ? { label: 'Profit turning into cash', value: 'Not used for banks', signal: 'na', rule: 'Not meaningful for banks', plain: 'For banks, cash flow works differently — this check is skipped.' }
    : f.pe === null
    ? { label: 'Profit turning into cash', value: 'No profit', signal: 'na', rule: 'Needs a profit to compare with', plain: 'The company is not making a profit, so there is no profit to turn into cash. This check is skipped.' }
    : {
        label: 'Profit turning into cash', value: `${f.cashConversion}%`, signal: band(f.cashConversion, 80, 50), rule: 'Healthy if 80%+ of profit arrives as cash',
        plain: `Of every ₹100 of profit shown, about ₹${f.cashConversion} actually came in as cash.${f.cashConversion < 50 ? ' Profits on paper are not becoming real cash.' : ''}`,
      });
  rows.push(f.pe === null
    ? { label: 'Price vs profit (P/E)', value: 'Not meaningful', signal: 'na', rule: 'Compared with similar companies', plain: 'There is no profit, so we cannot say how many years of profit you are paying for.' }
    : {
        label: 'Price vs profit (P/E)', value: `${f.pe}× (similar: ${f.sectorPe}×)`, signal: f.pe <= f.sectorPe ? 'good' : f.pe <= f.sectorPe * 1.3 ? 'watch' : 'weak', rule: 'Compared with similar companies',
        plain: `You pay ₹${f.pe} for every ₹1 of yearly profit. Similar companies cost ₹${f.sectorPe}.${f.pe > f.sectorPe * 1.3 ? ' Expensive compared with them.' : f.pe <= f.sectorPe ? ' Not expensive compared with them.' : ''}`,
      });
  rows.push({
    label: 'Owners pledging shares', value: `${f.pledged}% pledged`, signal: f.pledged === 0 ? 'good' : f.pledged < 10 ? 'watch' : 'weak', rule: 'Safest at 0%',
    plain: f.pledged === 0 ? `The founders own ${f.promoterHolding}% and have not used their shares as loan security.` : `The founders have put ${f.pledged}% of their shares as security for loans. If the price falls, lenders may sell them.`,
  });
  return rows;
}

export function signalSummary(rows: FundaRow[]) {
  return { good: rows.filter((r) => r.signal === 'good').length, watch: rows.filter((r) => r.signal === 'watch').length, weak: rows.filter((r) => r.signal === 'weak').length };
}
