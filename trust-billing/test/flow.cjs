// The same clicks a staff member makes. Used for both the demo and the desktop app.
const assert = require('node:assert/strict');

module.exports = async function flow(page, shot) {
  const nav = (name) => page.getByRole('navigation').getByRole('button', { name, exact: false }).first().click();
  const main = page.getByRole('main');
  const paper = page.locator('dialog .paper');

  await nav('New receipt');
  await page.getByRole('button', { name: 'Save receipt' }).click();
  await page.getByRole('alert').filter({ hasText: 'Enter the donor name' }).waitFor();
  await page.getByLabel('Name *').fill('Test Donor');
  await page.getByLabel('Phone').fill('9111111111');
  await page.getByLabel('Address').fill('12, Big Street, Perambalur');
  await page.getByLabel('Amount ₹ *').fill('12,500');
  await page.getByText('Cash above ₹2,000').waitFor();
  assert.match(await page.locator('.preview').innerText(), /Twelve Thousand Five Hundred/);
  await shot('new');
  await page.getByLabel('Paid by').selectOption('UPI');
  await page.getByLabel('Reference number').fill('UPI123');
  await page.getByRole('button', { name: 'Save receipt' }).dblclick();
  await paper.waitFor();
  assert.match(await paper.innerText(), /Rupees Twelve Thousand Five Hundred Only/);
  const number = (await paper.locator('.r-bar b').first().innerText()).trim();
  await shot('receipt');
  await page.getByRole('button', { name: 'Close' }).click();

  // A returning donor is found by phone and reused; goods need no amount.
  await page.getByLabel('Phone').fill('9111');
  await page.locator('.suggest button').first().click();
  await page.getByText('Saved donor', { exact: true }).waitFor();
  await page.getByRole('button', { name: /^Goods/ }).click();
  await page.getByLabel('Items received *').fill('25 kg rice');
  await page.getByRole('button', { name: 'Save receipt' }).click();
  await paper.getByText('25 kg rice').waitFor();
  await page.getByRole('button', { name: 'Close' }).click();

  await nav('Donors');
  await page.getByRole('button', { name: 'Test Donor' }).first().waitFor();
  assert.equal(await page.getByRole('button', { name: 'Test Donor' }).count(), 1);
  await page.getByRole('button', { name: 'Test Donor' }).click();
  await page.getByRole('dialog').getByRole('button', { name: number }).waitFor();
  assert.equal(await page.getByRole('dialog').locator('tbody tr').count(), 2, 'double click saved once');
  await page.getByRole('button', { name: 'Close' }).click();
  await shot('donors');

  await nav('Expenses');
  await page.getByLabel('Paid to *').fill('Test Shop');
  await page.getByLabel('Amount ₹ *').fill('450.50');
  await page.getByRole('button', { name: 'Save expense' }).click();
  await main.getByRole('cell', { name: '₹450.50' }).waitFor();
  await shot('expenses');

  await nav('Reports');
  await main.getByText('Donations less expenses').waitFor();
  await shot('reports');

  await page.getByRole('button', { name: 'Cash & bank' }).click();
  await page.getByLabel('Amount ₹ *').fill('750');
  await page.getByLabel('Slip / reference number').fill('SLIP9');
  await page.getByRole('button', { name: 'Save entry' }).click();
  await main.getByRole('cell', { name: 'SLIP9' }).waitFor();
  await shot('bank');
  await page.getByRole('button', { name: 'Audit report' }).click();
  await main.getByRole('heading', { name: 'Receipts and payments account' }).waitFor();
  const totals = await main.locator('.account .sum b').allInnerTexts();
  assert.equal(totals[0], totals[1], 'both sides agree');
  await shot('audit');

  await nav('Receipts');
  await page.getByRole('button', { name: number }).click();
  await page.getByRole('button', { name: 'Cancel receipt' }).click();
  await page.getByLabel('Reason').fill('Wrong amount');
  await page.getByRole('button', { name: 'Cancel this entry' }).click();
  await main.locator('tr.off', { hasText: number }).waitFor();
  await shot('receipts');
  await nav('Settings');
  await page.getByLabel('Trust name').waitFor();
  await shot('settings');
  await page.getByRole('button', { name: 'About' }).click();
  await page.getByRole('dialog').getByText('Version').waitFor();
  await shot('about');
  await page.getByRole('button', { name: 'Close' }).click();
  await nav('Home');
  await main.getByText('Donations today').waitFor();
  const bars = page.locator('.month').filter({ hasNotText: '₹0' }); // empty in the desktop run: its only money receipt was cancelled
  if (await bars.count()) await bars.last().hover();
  await shot('home');
};
