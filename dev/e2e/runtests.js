// Run dev/tests.html once per language (the page reads ?lang=). Exit code 1 if either fails.
const { chromium } = require('playwright');
const ORIGIN = process.env.LUTIN_ORIGIN || 'http://127.0.0.1:8793/';
(async () => {
  const browser = await chromium.launch();
  let bad = 0;
  for (const lang of (process.env.TEST_LANGS || 'fr,en').split(',')) {
    const page = await browser.newPage({ locale: lang === 'en' ? 'en-US' : 'fr-FR' });
    const errors = [];
    page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });
    const t0 = Date.now();
    await page.goto(`${ORIGIN}dev/tests.html?lang=${lang}`);
    try {
      await page.waitForFunction(() => document.getElementById('out').textContent !== '…', null, { timeout: Number(process.env.TEST_TIMEOUT || 120000) });
    } catch (e) {
      console.log(`[${lang}] TIMEOUT waiting for the result; errors so far:`, errors);
      bad++;
      await page.close();
      continue;
    }
    const out = (await page.locator('#out').innerText()).slice(0, 3000);
    console.log(`[${lang}] ${out}`);
    console.log(`[${lang}] (${Date.now() - t0} ms)`, errors.length ? errors : 'no console errors');
    if (out.trim() !== 'ALL OK' || errors.length) bad++;
    await page.close();
  }
  await browser.close();
  process.exit(bad ? 1 : 0);
})();
