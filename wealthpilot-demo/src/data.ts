// SAMPLE DATA ONLY — fictional investor and generic fund names for the demo.

export type Fund = {
  name: string;
  amc: string;
  plan: 'Regular' | 'Direct';
  value: number; // current value in ₹
  extraCostPct: number; // regular-vs-direct expense ratio gap, % per year
  nominee: boolean;
};

export const funds: Fund[] = [
  { name: 'Flexi Cap Fund', amc: 'AMC A', plan: 'Regular', value: 420000, extraCostPct: 0.85, nominee: true },
  { name: 'Large Cap Fund', amc: 'AMC B', plan: 'Regular', value: 310000, extraCostPct: 0.8, nominee: true },
  { name: 'Bluechip Fund', amc: 'AMC C', plan: 'Regular', value: 260000, extraCostPct: 0.75, nominee: true },
  { name: 'Mid Cap Fund', amc: 'AMC E', plan: 'Regular', value: 240000, extraCostPct: 0.95, nominee: false },
  { name: 'Nifty 50 Index Fund', amc: 'AMC D', plan: 'Direct', value: 180000, extraCostPct: 0, nominee: true },
  { name: 'Small Cap Fund', amc: 'AMC F', plan: 'Regular', value: 150000, extraCostPct: 1.0, nominee: false },
  { name: 'Focused Fund', amc: 'AMC G', plan: 'Regular', value: 130000, extraCostPct: 0.9, nominee: false },
  { name: 'Multi Cap Fund', amc: 'AMC A', plan: 'Regular', value: 120000, extraCostPct: 0.9, nominee: true },
  { name: 'ELSS Tax Saver', amc: 'AMC H', plan: 'Regular', value: 90000, extraCostPct: 0.85, nominee: true },
];

export const overlaps = [
  { a: 'Large Cap Fund (B)', b: 'Bluechip Fund (C)', pct: 72 },
  { a: 'Large Cap Fund (B)', b: 'Nifty 50 Index Fund (D)', pct: 68 },
  { a: 'Flexi Cap Fund (A)', b: 'Large Cap Fund (B)', pct: 58 },
  { a: 'Flexi Cap Fund (A)', b: 'Focused Fund (G)', pct: 51 },
  { a: 'Mid Cap Fund (E)', b: 'Small Cap Fund (F)', pct: 14 },
];

export const tax = {
  exemptionLimit: 125000,
  usedThisFy: 17000,
  ltcgRatePct: 12.5,
  qualifying: [
    { fund: 'Flexi Cap Fund (A)', units: 612, gain: 71400 },
    { fund: 'Mid Cap Fund (E)', units: 188, gain: 36600 },
  ],
};

export const ASSUMED_RETURN = 0.12;
export const HEALTH_SCORE = 54;
