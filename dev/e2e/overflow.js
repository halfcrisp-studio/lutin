// No horizontal overflow, and nothing sticking out of its card, from 320 px to 1280 px:
// every mode, tab and sub-tab, then each of the newer templates (their choices, drawings,
// presets) and the album, with a few photos in it.
const { chromium } = require('playwright');
const ORIGIN = process.env.LUTIN_ORIGIN || 'http://127.0.0.1:8793/';
const LOCALE = process.env.LUTIN_LOCALE || 'fr-FR';
const ENGLISH = LOCALE.startsWith('en');
const WIDTHS = [[320, 568], [390, 844], [768, 1024], [1280, 900]];
const MODES = ['note', 'invite', 'ideas', 'tools'];
const PANELS = [0, 1, 2, 3, 4]; // tabs by position, so it runs in any language
const NEW_TEMPLATES = ENGLISH
  ? ['Secret message', 'Coloring page', 'Letter banner', 'Poster of the 24 nights', 'Memory cards']
  : ['Mot codé', 'Coloriage', 'Banderole', 'Affiche des 24 nuits', 'Cartes souvenirs'];
const CHANGE = ENGLISH ? 'Change template' : 'Changer de modèle';
let bad = 0;

// What sticks out of the page or of its card right now.
const measure = (page) =>
  page.evaluate(() => {
    const doc = document.documentElement;
    const out = { page: doc.scrollWidth > window.innerWidth + 1 ? `${doc.scrollWidth}>${window.innerWidth}` : '' };
    const ins = document.getElementById('inspector').getBoundingClientRect();
    const sticking = [];
    for (const el of document.querySelectorAll('#inspector *, .mode-bar *, .status-chips *')) {
      if (el.closest('[hidden]') || el.closest('.tabs')) continue;
      const b = el.getBoundingClientRect();
      if (b.width === 0 || b.height === 0) continue;
      if (b.right > window.innerWidth + 1 || b.left < -1) sticking.push(`${el.tagName.toLowerCase()}.${(el.className && el.className.baseVal === undefined ? el.className : '').toString().split(' ')[0]}`);
      else if (b.right > ins.right + 1 && !el.closest('.pick-list')) sticking.push(`out:${el.tagName.toLowerCase()}.${(typeof el.className === 'string' ? el.className : '').split(' ')[0]}`);
    }
    out.sticking = [...new Set(sticking)].slice(0, 4);
    return out;
  });

(async () => {
  const browser = await chromium.launch();
  for (const [w, h] of WIDTHS) {
    const ctx = await browser.newContext({ locale: LOCALE, viewport: { width: w, height: h }, isMobile: w < 800, hasTouch: w < 800 });
    const page = await ctx.newPage();
    await page.goto(ORIGIN);
    await page.waitForTimeout(500);
    const issues = [];
    const look = async (where) => {
      const r = await measure(page);
      if (r.page || r.sticking.length) issues.push(`${where}: ${r.page} ${r.sticking.join(',')}`);
    };
    for (const mode of MODES) {
      await page.locator(`.mode-btn.mode-${mode}`).click();
      await page.locator('.tab').nth(0).click();
      const subs = mode === 'ideas' ? [0, 1, 2, 3, 4] : mode === 'tools' ? [0, 1, 2] : [null];
      for (const sub of subs) {
        await page.locator('.tab').nth(0).click();
        if (sub !== null) await page.locator('.sub-nav:visible .chip').nth(sub).click();
        for (const panel of PANELS) {
          await page.locator('.tab').nth(panel).click();
          await page.waitForTimeout(panel === 1 ? 250 : 60);
          await look(`${mode}${sub !== null ? '/' + sub : ''}/${panel}`);
        }
      }
    }
    // The album with a few photos in it (made on the fly).
    await page.locator('.mode-btn.mode-ideas').click();
    await page.locator('.tab').nth(0).click();
    await page.locator('.sub-nav:visible .chip').nth(3).click();
    const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 400; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#c62828'; g.fillRect(0, 0, 400, 300); return c.toDataURL('image/png'); });
    for (const n of [1, 2, 7]) {
      await page.locator('.album-night').nth(n - 1).click();
      await page.locator('.tool-panel:has(.album-preview) input[type=file]').setInputFiles({ name: 'p.png', mimeType: 'image/png', buffer: Buffer.from(png.split(',')[1], 'base64') });
      await page.waitForTimeout(400);
    }
    await page.locator('.tool-panel:has(.album-preview) input.text-input').fill('Une légende un peu longue pour voir si elle déborde de la carte');
    for (const panel of PANELS) {
      await page.locator('.tab').nth(panel).click();
      await page.waitForTimeout(panel === 1 ? 250 : 60);
      await look(`album/${panel}`);
    }
    // The newer templates, one after the other.
    await page.locator('.mode-btn.mode-tools').click();
    await page.locator('.tab').nth(0).click();
    await page.locator('.sub-nav:visible .chip').nth(1).click();
    for (const name of NEW_TEMPLATES) {
      await page.getByRole('button', { name: CHANGE }).click();
      await page.locator('dialog[aria-labelledby="pick-title"] .tile-btn', { hasText: name }).click();
      await page.waitForTimeout(150);
      for (const panel of PANELS) {
        await page.locator('.tab').nth(panel).click();
        await page.waitForTimeout(panel === 1 ? 250 : 60);
        await look(`${name}/${panel}`);
      }
      await page.locator('.tab').nth(0).click();
    }
    console.log(`${w}x${h}: ${issues.length ? issues.slice(0, 6).join(' | ') : 'ok'}`);
    bad += issues.length;
    await ctx.close();
  }
  await browser.close();
  console.log(bad ? `\n${bad} issue(s)` : '\nNO OVERFLOW');
})();
