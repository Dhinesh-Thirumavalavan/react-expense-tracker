const { _electron } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const flow = require('./flow.cjs');

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nanmai-app-'));
  const out = process.env.SHOTS;
  const start = () => _electron.launch({ executablePath: require('electron'), args: [path.join(__dirname, '..'), '--no-sandbox'], env: { ...process.env, NANMAI_DATA_DIR: dir } });
  const files = { pdf: path.join(out ?? dir, 'receipt.pdf'), report: path.join(out ?? dir, 'report.pdf'), audit: path.join(out ?? dir, 'audit.pdf'), excel: path.join(out ?? dir, 'audit.xlsx'), csv: path.join(dir, 'r.csv'), backup: path.join(dir, 'b.db') };
  const saveTo = (app, file) => app.evaluate(({ dialog }, f) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: f }); }, file);

  let app = await start();
  let page = await app.firstWindow();
  page.setDefaultTimeout(8000);
  await page.getByRole('button', { name: 'Save and start' }).click();
  await flow(page, async (s) => { if (out) await page.screenshot({ path: `${out}/app-${s}.png` }); });

  await page.getByRole('navigation').getByRole('button', { name: /^Receipts/ }).click();
  await page.locator('tbody tr:not(.off) button').first().click();
  await saveTo(app, files.pdf);
  await page.getByRole('button', { name: 'Save PDF' }).click();
  await page.getByText('Saved to').waitFor();
  await page.getByRole('button', { name: 'Close' }).click();
  await page.getByRole('navigation').getByRole('button', { name: /^Reports/ }).click();
  await saveTo(app, files.report);
  await page.getByRole('button', { name: 'Summary PDF' }).click();
  await page.getByText('report.pdf').waitFor();
  await page.getByRole('button', { name: 'Audit report' }).click();
  await saveTo(app, files.audit);
  await page.getByRole('button', { name: 'Save PDF for auditor' }).click();
  await page.getByText('audit.pdf').waitFor();
  await saveTo(app, files.excel);
  await page.getByRole('button', { name: 'Save Excel for auditor' }).click();
  await page.getByText('audit.xlsx').waitFor();
  assert.equal(fs.readFileSync(files.excel).subarray(0, 2).toString(), 'PK');
  await page.getByRole('button', { name: 'Summary', exact: true }).click();
  await saveTo(app, files.csv);
  await page.getByRole('button', { name: 'Receipts to Excel' }).click();
  await page.getByText('r.csv').waitFor();
  assert.match(fs.readFileSync(files.csv, 'utf8'), /Test Donor.*CANCELLED/);
  await page.getByRole('navigation').getByRole('button', { name: /^Settings/ }).click();
  await saveTo(app, files.backup);
  await page.getByRole('button', { name: 'Save backup' }).click();
  await page.getByText('Backup saved to').waitFor();

  // Add an entry, restore the backup, and the entry must be gone.
  await page.getByRole('navigation').getByRole('button', { name: /^Expenses/ }).click();
  await page.getByLabel('Paid to *').fill('After Backup');
  await page.getByLabel('Amount ₹ *').fill('1');
  await page.getByRole('button', { name: 'Save expense' }).click();
  await page.getByText('After Backup').waitFor();
  await page.getByRole('navigation').getByRole('button', { name: /^Settings/ }).click();
  await app.evaluate(({ dialog }, f) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [f] });
    dialog.showMessageBox = async () => ({ response: 1 });
  }, files.backup);
  await page.getByRole('button', { name: 'Restore a backup' }).click();
  await page.getByText('Donations today').waitFor();
  await app.close();

  app = await start();
  page = await app.firstWindow();
  await page.getByRole('navigation').getByRole('button', { name: /^Expenses/ }).click();
  await page.getByText('Test Shop').waitFor();
  assert.equal(await page.getByText('After Backup').count(), 0);
  await app.close();
  fs.rmSync(dir, { recursive: true });
  console.log('desktop app: ok');
})().catch((e) => { console.error(e); process.exit(1); });
