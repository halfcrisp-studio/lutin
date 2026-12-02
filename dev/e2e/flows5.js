// Fifth round: installable and offline.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

let failed = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ' ' + extra}`);
  if (!ok) failed++;
};
const out = process.argv[2] || '.';
const ORIGIN = process.env.LUTIN_ORIGIN || 'http://127.0.0.1:8793/';

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ locale: process.env.LUTIN_LOCALE || 'fr-FR', viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });

  // 1. manifest and icons
  const manifest = await (await fetch(ORIGIN + 'manifest.webmanifest')).json();
  check('manifest: name, standalone, start url', manifest.short_name === 'Lutin' && manifest.display === 'standalone' && manifest.start_url === './');
  const sizes = [];
  for (const icon of manifest.icons) {
    const buf = Buffer.from(await (await fetch(ORIGIN + icon.src)).arrayBuffer());
    sizes.push(`${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}`);
    check(`icon ${icon.src} is a real PNG of ${icon.sizes}`, buf.slice(1, 4).toString() === 'PNG' && `${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}` === icon.sizes, sizes.at(-1));
  }
  check('maskable icon declared', manifest.icons.some((i) => i.purpose === 'maskable'));

  // 2. first visit: the service worker installs and keeps the files
  await page.goto(ORIGIN);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(800);
  const ready = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    return !!reg.active;
  });
  check('service worker is active', ready);
  await page.waitForTimeout(1500);
  const cached = await page.evaluate(async () => {
    const keys = await caches.keys();
    const cache = await caches.open(keys.find((k) => k.startsWith('lutin-')));
    return { keys, count: (await cache.keys()).length };
  });
  check('files are kept (one cache, many files)', cached.keys.length === 1 && cached.count > 70, JSON.stringify(cached));

  // 3. the install block in "Où trouver quoi ?"
  await page.locator('#map-btn').click();
  const info = await page.locator('dialog[aria-labelledby="map-title"]').innerText();
  check('the map says it works without network', info.includes('sans réseau'), info.slice(-300));
  check('the map tells how to install', /écran d’accueil|Installer l’application/.test(info));
  await page.screenshot({ path: path.join(out, 'k-install.png') });
  await page.keyboard.press('Escape');

  // 4. offline: the app still starts, draws, and opens other pages
  await ctx.setOffline(true);
  await page.reload();
  await page.waitForTimeout(1500);
  check('offline: the app starts', (await page.locator('.mode-btn').count()) === 4);
  const pixels = await page.evaluate(() => {
    const c = document.getElementById('preview');
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let colored = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0 && (d[i] < 200 || d[i + 1] < 200 || d[i + 2] < 200)) colored++;
    return colored;
  });
  check('offline: the preview is drawn (text, drawings)', pixels > 5000, String(pixels));
  const fontsOk = await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].some((f) => f.family.startsWith('lutin-') && f.status === 'loaded'); });
  check('offline: the fonts are there', fontsOk);
  await page.locator('.tab', { hasText: 'Thème' }).click();
  await page.waitForTimeout(1500);
  check('offline: the theme pictures draw (every font loads)', (await page.locator('.theme-thumb.is-drawn').count()) > 30, String(await page.locator('.theme-thumb.is-drawn').count()));
  await page.goto(ORIGIN + 'credits.html');
  check('offline: another page opens', (await page.locator('h1').innerText()) === 'Crédits');
  await page.goto(ORIGIN);
  await page.waitForTimeout(800);
  await page.locator('.mode-btn.mode-ideas').click();
  await page.locator('.sub-nav:visible .chip', { hasText: 'Plan' }).click();
  await page.getByRole('button', { name: 'Remplir les soirs vides' }).click();
  check('offline: the plan works', (await page.locator('.plan-night[data-state="planned"]').count()) > 10);
  // a print still composes
  await page.addInitScript(() => {});
  const printed = await page.evaluate(() => new Promise((resolve) => { window.print = () => resolve(document.querySelectorAll('#print-root .print-page').length); document.getElementById('btn-print').click(); }));
  check('offline: printing works', printed === 1, String(printed));
  await ctx.setOffline(false);

  // 5. the version changes with the files (a new copy replaces the old one)
  const sw = await (await fetch(ORIGIN + 'sw.js')).text();
  check('sw.js lists the app and has a version', /const VERSION = 'lutin-[0-9a-f]{10}'/.test(sw) && sw.includes("'js/main.js'") && sw.includes("'icons/icon-512.png'") && sw.includes("'fonts/titan-one-400.woff2'"));

  check('no console or page errors', errors.length === 0, errors.join(' | '));
  console.log(failed ? `\n${failed} FAILED` : '\nALL FLOWS 5 OK');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
