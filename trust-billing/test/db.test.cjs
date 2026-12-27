const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { openDb, checkBackup, toCsv, fyOf, toPaise } = require('../electron/db.cjs');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nanmai-'));
test.after(() => fs.rmSync(dir, { recursive: true }));
const receipt = (over = {}) => ({ date: '2026-05-10', name: 'Kumar', phone: '98400 12345', address: 'Perambalur', idType: '', idNumber: '', kind: 'money', amount: '1,500', mode: 'UPI', purpose: 'Medical help', donationType: 'Voluntary contribution', ...over });
const expense = (over = {}) => ({ date: '2026-05-11', paidTo: 'Shop', category: 'Medical', amount: '200.50', mode: 'Cash', ...over });
const all = { from: '2000-01-01', to: '2099-01-01' };

test('financial year changes on 1 April', () => {
  assert.equal(fyOf('2026-03-31'), '2025-26');
  assert.equal(fyOf('2026-04-01'), '2026-27');
  assert.equal(fyOf('2099-12-01'), '2099-00');
});

test('amounts are exact paise', () => {
  assert.equal(toPaise('1,00,000.10'), 10000010);
  assert.equal(toPaise('0.29'), 29);
  for (const bad of ['', '0', '-5', '1.234', 'abc', '1e5']) assert.throws(() => toPaise(bad));
});

test('receipt numbers have no gaps, restart each year, and survive cancel and failure', () => {
  const db = openDb(':memory:');
  const a = db.addReceipt(receipt());
  assert.equal(a.number, 'TNS/2026-27/0001');
  assert.equal(a.amount, 150000);
  assert.throws(() => db.addReceipt(receipt({ amount: '0' })));
  db.cancel({ table: 'receipts', id: a.id, reason: 'Wrong amount' });
  assert.throws(() => db.cancel({ table: 'receipts', id: a.id, reason: 'again' }), /already/);
  assert.equal(db.addReceipt(receipt()).number, 'TNS/2026-27/0002');
  assert.equal(db.addReceipt(receipt({ date: '2026-03-31' })).number, 'TNS/2025-26/0001');
});

test('bad input is refused', () => {
  const db = openDb(':memory:');
  for (const bad of [{ name: ' ' }, { date: '2026-02-30' }, { date: '2999-01-01' }, { idType: 'PAN', idNumber: 'ABC' }, { idType: '', idNumber: '123' },
    { mode: 'Cheque' }, { mode: 'Bitcoin' }, { kind: 'goods' }, { phone: 'abc' }, { purpose: '' }]) {
    assert.throws(() => db.addReceipt(receipt(bad)), undefined, JSON.stringify(bad));
  }
  assert.equal(db.listReceipts().length, 0);
  assert.equal(db.listDonors().length, 0);
});

test('editing a donor later does not change an old receipt', () => {
  const db = openDb(':memory:');
  const a = db.addReceipt(receipt());
  db.addReceipt(receipt({ donorId: a.donor_id, address: 'Trichy', idType: 'PAN', idNumber: 'abcde1234f' }));
  assert.equal(db.getReceipt(a.id).address, 'Perambalur');
  const donors = db.listDonors();
  assert.equal(donors.length, 1);
  assert.equal(donors[0].address, 'Trichy');
  assert.equal(donors[0].id_number, 'ABCDE1234F');
  assert.equal(donors[0].total, 300000);
});

test('totals leave out cancelled entries and do not count goods as money', () => {
  const db = openDb(':memory:');
  db.addReceipt(receipt());
  db.addReceipt(receipt({ kind: 'goods', items: '25 kg rice', amount: '1200' }));
  assert.equal(db.addReceipt(receipt({ kind: 'goods', items: 'Clothes', amount: '' })).amount, 0);
  db.cancel({ table: 'receipts', id: db.addReceipt(receipt({ amount: '999' })).id, reason: 'x' });
  db.addExpense(expense());
  const s = db.summary(all);
  assert.deepEqual([s.donations.total, s.donations.count, s.goods.count, s.expenses.total], [150000, 1, 2, 20050]);
  assert.equal(s.byPurpose[0].total, 150000);
});

test('donor statement groups by donor and flags large cash gifts', () => {
  const db = openDb(':memory:');
  const a = db.addReceipt(receipt({ mode: 'Cash', amount: '2000' }));
  db.addReceipt(receipt({ donorId: a.donor_id, mode: 'Cash', amount: '2000.01' }));
  db.addReceipt(receipt({ donorId: a.donor_id }));
  db.addReceipt(receipt({ donorId: a.donor_id, date: '2026-03-01' }));
  const rows = db.donorStatement('2026-27');
  assert.equal(rows.length, 2);
  const cash = rows.find((r) => r.mode === 'Cash');
  assert.equal(cash.total, 400001);
  assert.equal(cash.large_cash, 200001);
});

test('search treats % and _ as plain text', () => {
  const db = openDb(':memory:');
  db.addReceipt(receipt());
  assert.equal(db.listReceipts({ q: '%' }).length, 0);
  assert.equal(db.listReceipts({ q: 'kum' }).length, 1);
});

test('data survives closing; backup is valid; other files are refused', () => {
  const file = path.join(dir, 'a.db');
  let db = openDb(file);
  db.addReceipt(receipt());
  db.close();
  db = openDb(file);
  const copy = path.join(dir, "it's backup.db");
  db.backupTo(copy);
  db.close();
  checkBackup(copy);
  const restored = openDb(copy);
  assert.equal(restored.listReceipts().length, 1);
  restored.close();

  const junk = path.join(dir, 'junk.db');
  fs.writeFileSync(junk, 'hello world, not a database');
  assert.throws(() => checkBackup(junk), /not a valid backup/);
  const other = path.join(dir, 'other.db');
  const o = new DatabaseSync(other); o.exec('CREATE TABLE x (a)'); o.close();
  assert.throws(() => checkBackup(other), /not a valid backup/);
});

test('settings are checked and saved', () => {
  const db = openDb(':memory:');
  const s = db.getSettings();
  assert.equal(s.setupDone, false);
  assert.throws(() => db.saveSettings({ ...s, approvalNo: 'X' }), /dates/);
  assert.throws(() => db.saveSettings({ ...s, logo: 'javascript:alert(1)' }), /logo/);
  assert.equal(db.saveSettings({ ...s, receiptPrefix: 'abc' }).setupDone, true);
  assert.equal(db.addReceipt(receipt()).number, 'ABC/2026-27/0001');
});

test('CSV keeps Tamil, quotes and blocks formulas', () => {
  assert.equal(toCsv([['குமார்', 'a,"b"', '=1+1']]), '\ufeffகுமார்,"a,""b""",\'=1+1\r\n');
});

test('monthly totals count only money that was kept', () => {
  const db = openDb(':memory:');
  db.addReceipt(receipt());
  db.addReceipt(receipt({ date: '2026-05-20' }));
  db.addReceipt(receipt({ kind: 'goods', items: 'Rice', amount: '900' }));
  db.addReceipt(receipt({ date: '2026-03-31' }));
  db.cancel({ table: 'receipts', id: db.addReceipt(receipt({ date: '2026-06-01' })).id, reason: 'x' });
  assert.deepEqual(db.monthly('2026-27'), [{ month: '2026-05', total: 300000, count: 2 }]);
});

test('backup date is kept when settings are saved', () => {
  const db = openDb(':memory:');
  db.noteBackup();
  const { lastBackup } = db.getSettings();
  assert.match(lastBackup, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(db.saveSettings({ ...db.getSettings(), lastBackup: 'x' }).lastBackup, lastBackup);
});
