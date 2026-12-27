// @ts-nocheck
import rules from '../electron/db.cjs';

const db = rules.openDb(':memory:');
db.saveSettings(db.getSettings());
db.noteBackup();

// Made-up people and amounts, spread over the last few months.
const daysAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const gift = (ago, name, phone, address, amount, mode, purpose, more = {}) => db.addReceipt({ date: daysAgo(ago), name, phone, address, amount, mode, purpose, kind: 'money', donationType: 'Voluntary contribution', idType: '', ...more });
const spend = (ago, paidTo, category, amount, mode = 'Cash') => db.addExpense({ date: daysAgo(ago), paidTo, category, amount, mode });
gift(230, 'Sample Donor Ravi', '9000000007', 'Perambalur', '8000', 'UPI', 'General donation');
gift(198, 'Sample Donor Meena', '9000000008', 'Kunnam', '12000', 'Bank transfer', 'Destitute home');
gift(166, 'Sample Donor Ravi', '9000000007', 'Perambalur', '6500', 'UPI', 'Blood donation camp', { donorId: 1 });
gift(135, 'Sample Donor Meena', '9000000008', 'Kunnam', '22000', 'Bank transfer', 'Tree planting', { donorId: 2 });
gift(104, 'Sample Donor Anbu', '9000000009', 'Ariyalur', '15000', 'UPI', 'Education');
gift(73, 'Sample Donor Anbu', '9000000009', 'Ariyalur', '28000', 'Bank transfer', 'Food (Annadhanam)', { donorId: 3 });
gift(40, 'Sample Donor Murugan', '9000000001', 'Perambalur', '5000', 'UPI', 'Destitute home', { reference: 'UPI-SAMPLE-1' });
const lakshmi = gift(31, 'Sample Donor Lakshmi', '9000000002', 'Ariyalur', '2000', 'Cash', 'Food (Annadhanam)');
gift(22, 'Sample Company Pvt Ltd', '9000000003', 'Tiruchirappalli', '50000', 'Bank transfer', 'Medical help', { reference: 'NEFT-SAMPLE-2', donationType: 'CSR contribution' });
gift(12, 'Sample Donor Selvam', '9000000004', 'Kunnam', '1500', 'UPI', 'Tree planting', { reference: 'UPI-SAMPLE-3' });
gift(6, 'Sample Donor Fathima', '9000000005', 'Perambalur', '', '', 'Destitute home', { kind: 'goods', items: '25 kg rice, 10 blankets' });
gift(2, lakshmi.name, lakshmi.phone, lakshmi.address, '1000', 'Cash', 'Food (Annadhanam)', { donorId: lakshmi.donor_id });
gift(0, 'Sample Donor Joseph', '9000000006', 'Ariyalur', '3000', 'UPI', 'Education', { reference: 'UPI-SAMPLE-4' });
spend(28, 'Sample Grocery Store', 'Food & groceries', '8450');
spend(15, 'Sample Medicals', 'Medical', '2310.50', 'UPI');
spend(4, 'Sample Electricity Bill', 'Electricity & water', '1875', 'UPI');

const later = () => { throw new rules.UserError('This works in the installed software. The demo keeps no data.'); };
const print = () => { window.print(); return true; };
const api = {
  ...Object.fromEntries(['getSettings', 'saveSettings', 'addReceipt', 'addExpense', 'cancel', 'listReceipts', 'listExpenses', 'listDonors', 'summary', 'monthly'].map((n) => [n, db[n]])),
  print,
  pdf: () => { print(); return null; },
  exportCsv: ({ type, ...f }) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([rules.exportCsv(db, type, f)], { type: 'text/csv' }));
    a.download = `demo-${type}.csv`;
    a.click();
    return a.download;
  },
  backup: later, restore: later, openBackups: later,
};
window.api = Object.fromEntries(Object.entries(api).map(([n, fn]) => [n, async (arg) => {
  try { return { ok: fn(arg) }; } catch (e) { return { error: e.message }; }
}]));

