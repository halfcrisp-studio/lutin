// No horizontal overflow, and nothing sticking out of its card, from 320 px to 1440 px.
const { chromium } = require('playwright');
const ORIGIN = process.env.LUTIN_ORIGIN || 'http://127.0.0.1:8793/';
const WIDTHS = [[320, 568], [390, 844], [768, 1024], [1280, 900]];
const MODES = ['note', 'invite', 'ideas', 'tools'];
const PANELS = [0, 1, 2, 3, 4]; // tabs by position, so it runs in any language
let bad = 0;

(async () => {
  const browser = await chromium.launch();
  for (const [w, h] of WIDTHS) {
    const ctx = await browser.newContext({ locale: process.env.LUTIN_LOCALE || 'fr-FR', viewport: { width: w, height: h }, isMobile: w < 800, hasTouch: w < 800 });
    const page = await ctx.newPage();
    await page.goto(ORIGIN);
    await page.waitForTimeout(500);
    const issues = [];
    for (const mode of MODES) {
      await page.locator(`.mode-btn.mode-${mode}`).click();
      await page.locator('.tab').nth(0).click();
      const subs = mode === 'ideas' ? [0, 1, 2, 3] : mode === 'tools' ? [0, 1, 2] : [null];
      for (const sub of subs) {
        await page.locator('.tab').nth(0).click();
        if (sub !== null) await page.locator('.sub-nav:visible .chip').nth(sub).click();
        for (const panel of PANELS) {
          await page.locator('.tab').nth(panel).click();
          await page.waitForTimeout(panel === 1 ? 250 : 60);
          const r = await page.evaluate(() => {
            const doc = document.documentElement;
            const out = { page: doc.scrollWidth > window.innerWidth + 1 ? `${doc.scrollWidth}>${window.innerWidth}` : '' };
            // elements wider than the inspector or sticking out of the viewport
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
          if (r.page || r.sticking.length) issues.push(`${mode}${sub !== null ? '/' + sub : ''}/${panel}: ${r.page} ${r.sticking.join(',')}`);
        }
      }
    }
    console.log(`${w}x${h}: ${issues.length ? issues.slice(0, 6).join(' | ') : 'ok'}`);
    bad += issues.length;
    await ctx.close();
  }
  await browser.close();
  console.log(bad ? `\n${bad} issue(s)` : '\nNO OVERFLOW');
})();
