const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDb } = require('../electron/db.cjs');

const gift = (db, o = {}) => db.addReceipt({ date: '2025-05-10', name: 'Kumar', phone: '', address: 'Perambalur', idType: 'PAN', idNumber: 'ABCDE1234F', kind: 'money', amount: '1000', mode: 'Cash', purpose: 'Medical help', donationType: 'Voluntary contribution', ...o });
const spend = (db, o = {}) => db.addExpense({ date: '2025-06-01', paidTo: 'Shop', category: 'Medical', amount: '300', mode: 'Cash', reference: 'B1', ...o });
const row = (list, label) => list.find((r) => r[0] === label)?.[1];
const bad = (a) => a.checks.filter((c) => !c.ok).map((c) => c.title);

test('receipts and payments balance, worked by hand', () => {
  const db = openDb(':memory:');
  db.saveOpening({ fy: '2025-26', cash: '500', bank: '10,000' });
  gift(db);
  gift(db, { mode: 'UPI', amount: '5000', donationType: 'Corpus donation' });
  gift(db, { kind: 'goods', items: 'Rice', amount: '900' });
  spend(db);
  spend(db, { mode: 'UPI', amount: '2000', category: 'Travel & fuel', reference: 'B2' });
  db.addCashbook({ date: '2025-06-02', kind: 'Cash deposited in bank', amount: '700' });
  db.addCashbook({ date: '2025-06-03', kind: 'Cash withdrawn from bank', amount: '200' });
  db.addCashbook({ date: '2025-06-30', kind: 'Bank interest', amount: '50' });
  db.addCashbook({ date: '2025-06-30', kind: 'Other income', account: 'cash', amount: '20' });
  const wrong = gift(db, { amount: '9999' });
  db.cancel({ table: 'receipts', id: wrong.id, reason: 'Mistake' });

  const a = db.audit('2025-26');
  assert.equal(row(a.payments, 'Closing cash in hand'), 72000); // 500 + 1000 - 300 - 700 + 200 + 20
  assert.equal(row(a.payments, 'Closing bank balance'), 1355000); // 10000 + 5000 - 2000 + 700 - 200 + 50
  assert.equal(a.total, 1657000); // 10500 opening + 6000 + 70
  assert.equal(row(a.receipts, 'Corpus donation'), 500000);
  assert.deepEqual(bad(a), []);
  assert.equal(a.complete, true);
  const cancelled = a.tables.find((t) => t.key === 'cancelled').rows;
  assert.equal(cancelled.length, 1);
  assert.equal(a.tables.find((t) => t.key === 'donations').rows.length, 3, 'cancelled receipt still listed');
  assert.equal(a.tables.find((t) => t.key === 'months').rows.length, 12);

  // Next year starts where this one ended, until someone types a balance.
  assert.deepEqual(db.openingOf('2026-27'), { cash: 72000, bank: 1355000, known: true, typed: false });
  db.saveOpening({ fy: '2026-27', cash: '0', bank: '1' });
  assert.deepEqual(db.openingOf('2026-27'), { cash: 0, bank: 100, known: true, typed: true });
});

test('problems an auditor would raise are listed', () => {
  const db = openDb(':memory:');
  gift(db, { amount: '2500', address: '', idType: '', idNumber: '' });
  spend(db, { amount: '6000' });
  spend(db, { amount: '6000', paidTo: 'shop' });
  spend(db, { reference: '', date: '2025-07-01' });
  assert.deepEqual(bad(db.audit('2025-26')), ['Opening balances', 'Cash balance', 'Donor address', 'Donor PAN or other ID', 'Cash donations above ₹2,000', 'Cash paid above ₹10,000 to one person in a day', 'Bill numbers on expenses', 'Same bill entered twice']);
});

test('Aadhaar numbers are masked', () => {
  const db = openDb(':memory:');
  gift(db, { idType: 'Aadhaar', idNumber: '123456789012' });
  const text = JSON.stringify(db.audit('2025-26'));
  assert.ok(!text.includes('123456789012') && text.includes('XXXX XXXX 9012'));
});

test('an empty year still works', () => {
  assert.equal(openDb(':memory:').audit('2024-25').total, 0);
});

test('data from version 1 opens and is kept', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nanmai-v1-'));
  const file = path.join(dir, 'a.db');
  let db = openDb(file);
  gift(db);
  db.close();
  const { DatabaseSync } = require('node:sqlite');
  const raw = new DatabaseSync(file);
  raw.exec('DROP VIEW ledger; DROP TABLE cashbook; DROP TABLE openings; PRAGMA user_version = 1;');
  raw.close();
  db = openDb(file);
  assert.equal(row(db.audit('2025-26').receipts, 'Voluntary contribution'), 100000);
  db.close();
  fs.rmSync(dir, { recursive: true });
});
