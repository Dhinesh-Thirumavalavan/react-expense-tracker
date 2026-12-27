export type Settings = {
  setupDone: boolean; name: string; nameTamil: string; address: string; phone: string; email: string; regNo: string; pan: string;
  approvalNo: string; approvalFrom: string; approvalTo: string; receiptPrefix: string; logo: string; lastBackup: string;
  purposes: string[]; expenseCategories: string[];
};
export type Entry = { id: number; number: string; fy: string; date: string; amount: number; mode: string; reference: string; note: string; cancelled_at: string | null; cancel_reason: string | null };
export type Receipt = Entry & {
  donor_id: number; name: string; phone: string; email: string; address: string; id_type: string; id_number: string;
  kind: 'money' | 'goods'; items: string; purpose: string; donation_type: string;
};
export type Expense = Entry & { paid_to: string; category: string };
export type Donor = { id: number; name: string; phone: string; email: string; address: string; id_type: string; id_number: string; receipts: number; total: number; last_date: string | null };
export type Group = { label: string; total: number; count: number };
export type Sum = { total: number; count: number };
export type Summary = { donations: Sum; goods: Sum; expenses: Sum; byPurpose: Group[]; byMode: Group[]; byCategory: Group[] };
export type CashbookEntry = Entry & { kind: string; account: 'cash' | 'bank' };
export type Cell = string | number | null;
export type AuditTable = { key: string; title: string; note?: string; columns: [string, 'text' | 'date' | 'money' | 'int'][]; rows: Cell[][]; total?: Cell[] };
export type Audit = {
  fy: string; from: string; to: string; complete: boolean; receipts: [string, number][]; payments: [string, number][]; total: number;
  checks: { ok: boolean; title: string; detail: string }[]; tables: AuditTable[];
};
type Range = { from: string; to: string };

type Api = {
  getSettings(): Settings; saveSettings(s: Settings): Settings;
  addReceipt(r: object): Receipt; addExpense(e: object): Expense;
  cancel(c: { table: 'receipts' | 'expenses' | 'cashbook'; id: number; reason: string }): boolean;
  listReceipts(f: Partial<Range> & { q?: string; donorId?: number }): Receipt[];
  listExpenses(f: Partial<Range> & { q?: string }): Expense[];
  listDonors(f: { q?: string; limit?: number }): Donor[];
  summary(f: Range): Summary; monthly(fy: string): { month: string; total: number; count: number }[];
  addCashbook(c: object): string; listCashbook(fy: string): CashbookEntry[];
  openingOf(fy: string): { cash: number; bank: number; known: boolean; typed: boolean }; saveOpening(o: { fy: string; cash: string; bank: string }): boolean;
  audit(fy: string): Audit; saveExcel(f: { name: string; bytes: Uint8Array }): string | null;
  print(): boolean; pdf(name: string): string | null;
  exportCsv(f: { type: string; from?: string; to?: string; fy?: string }): string | null;
  backup(): string | null; restore(): boolean; openBackups(): string;
};
type Result<T> = { ok: T } | { error: string };
declare global {
  interface Window { api: { [K in keyof Api]: (...a: Parameters<Api[K]>) => Promise<Result<ReturnType<Api[K]>>> } }
}

export async function call<K extends keyof Api>(name: K, ...args: Parameters<Api[K]>): Promise<ReturnType<Api[K]>> {
  const r = await window.api[name](...args);
  if ('error' in r) throw new Error(r.error);
  return r.ok;
}

export const MODES = ['Cash', 'UPI', 'Bank transfer', 'Cheque', 'DD', 'Card'];
export const DONATION_TYPES = ['Voluntary contribution', 'Corpus donation', 'Specific grant', 'CSR contribution'];
export const ID_TYPES = ['', 'PAN', 'Aadhaar', 'Passport', 'Voter ID', 'Driving licence'];

export const money = (paise: number) => (paise < 0 ? '-₹' : '₹') + Math.abs(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2 });
export const showDate = (iso: string) => iso.split('-').reverse().join('-');
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => iso(new Date());
export const monthStart = () => today().slice(0, 8) + '01';
export const fyStartYear = (date = today()) => { const [y, m] = date.split('-').map(Number); return m >= 4 ? y : y - 1; };
export const fyName = (y: number) => `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
export const fyRange = (y: number) => ({ from: `${y}-04-01`, to: `${y + 1}-03-31` });

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
function words(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}`.trim();
  for (const [size, name] of [[10000000, 'Crore'], [100000, 'Lakh'], [1000, 'Thousand'], [100, 'Hundred']] as const) {
    if (n >= size) return `${words(Math.floor(n / size))} ${name} ${words(n % size)}`.trim();
  }
  return '';
}
export function amountInWords(paise: number) {
  const r = Math.floor(paise / 100), p = paise % 100;
  return `Rupees ${r ? words(r) : 'Zero'}${p ? ` and ${words(p)} Paise` : ''} Only`;
}

/** What a receipt may say about tax. Empty when the trust or this gift does not qualify. */
export function taxNote(s: Settings, r: Receipt) {
  if (!s.approvalNo || r.kind !== 'money' || r.date < s.approvalFrom || r.date > s.approvalTo) return '';
  if (r.mode === 'Cash' && r.amount > 200000) return '';
  const newAct = r.date >= '2026-04-01';
  return `Approval No. ${s.approvalNo}, valid ${showDate(s.approvalFrom)} to ${showDate(s.approvalTo)}. Donor may claim deduction under section ${newAct ? '133 of the Income-tax Act, 2025' : '80G of the Income-tax Act, 1961'}, subject to its conditions, on the basis of the ${newAct ? 'Form 114' : 'Form 10BE'} certificate issued by the trust.`;
}
