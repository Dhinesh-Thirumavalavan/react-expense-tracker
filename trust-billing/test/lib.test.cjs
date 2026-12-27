const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { transformWithEsbuild } = require('vite');
const fs = require('node:fs');

const load = async () => {
  const file = path.join(__dirname, '../src/lib.ts');
  const { code } = await transformWithEsbuild(fs.readFileSync(file, 'utf8'), file);
  return import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
};

test('amount in words uses lakh and crore', async () => {
  const { amountInWords: w } = await load();
  assert.equal(w(150000), 'Rupees One Thousand Five Hundred Only');
  assert.equal(w(12345678950), 'Rupees Twelve Crore Thirty Four Lakh Fifty Six Thousand Seven Hundred Eighty Nine and Fifty Paise Only');
  assert.equal(w(10000000), 'Rupees One Lakh Only');
  assert.equal(w(50), 'Rupees Zero and Fifty Paise Only');
});

test('tax note appears only when the gift can qualify', async () => {
  const { taxNote } = await load();
  const s = { approvalNo: 'AB12', approvalFrom: '2025-04-01', approvalTo: '2028-03-31' };
  const r = { kind: 'money', mode: 'UPI', amount: 500000, date: '2026-04-01' };
  assert.match(taxNote(s, r), /section 133 .*Form 114/);
  assert.match(taxNote(s, { ...r, date: '2026-03-31' }), /80G .*Form 10BE/);
  assert.ok(taxNote(s, { ...r, mode: 'Cash', amount: 200000 }));
  assert.equal(taxNote(s, { ...r, mode: 'Cash', amount: 200001 }), '');
  assert.equal(taxNote(s, { ...r, kind: 'goods' }), '');
  assert.equal(taxNote(s, { ...r, date: '2028-04-01' }), '');
  assert.equal(taxNote({ ...s, approvalNo: '' }, r), '');
});
