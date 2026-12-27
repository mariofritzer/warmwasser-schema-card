const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

(async () => {
  const root = path.resolve(__dirname, '..');
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 900 } });
    await page.route('**/warmwasser-schema-card.js', route =>
      route.fulfill({ path: path.join(root, 'dist/warmwasser-schema-card.js'), contentType: 'text/javascript' }));
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(path.join(root, 'tests/helpers/layout-beta.html')).href + '?selftest=1');
    await page.waitForFunction(() => document.getElementById('result').textContent.startsWith('RESULT '), null, { timeout: 180000 });
    const result = await page.locator('#result').textContent();
    if (errors.length || /\b(?:FAIL|ERROR)\b/.test(result) || !result.includes('PASS ')) {
      throw new Error([...errors, result].join('\n'));
    }
    console.log(`Browser self-test: ${(result.match(/\bPASS\b/g) || []).length} checks passed`);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
