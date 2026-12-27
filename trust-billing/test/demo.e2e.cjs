const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const flow = require('./flow.cjs');

(async () => {
  const out = process.env.SHOTS;
  const browser = await chromium.launch();
  for (const [name, viewport] of [['desk', { width: 1280, height: 820 }], ['phone', { width: 390, height: 844 }]]) {
    const page = await browser.newPage({ viewport });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => { if (/^https?:/.test(r.url())) errors.push(`network: ${r.url()}`); });
    await page.goto(pathToFileURL(path.join(__dirname, '../release/demo/index.html')).href);
    await flow(page, async (s) => { if (out) await page.screenshot({ path: `${out}/${name}-${s}.png` }); });
    await page.getByRole('navigation').getByRole('button', { name: /^Reports/ }).click();
    await page.getByRole('button', { name: 'Audit report' }).click();
    const [excel] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save Excel for auditor' }).click()]);
    assert.match(excel.suggestedFilename(), /^DEMO Audit report .*\.xlsx$/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
    assert.deepEqual(errors, []);
    console.log(`${name}: ok`);
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
