// New in the second round: catalog of templates, sets (cards, pager, several sheets), photo.
const { chromium } = require('playwright');
const ORIGIN = process.env.LUTIN_ORIGIN || 'http://127.0.0.1:8793/';
const fs = require('fs');
const path = require('path');

let failed = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ' ' + extra}`);
  if (!ok) failed++;
};
const out = process.argv[2] || '.';

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ locale: process.env.LUTIN_LOCALE || 'fr-FR', viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });
  await page.addInitScript(() => {
    window.__prints = [];
    window.print = () => window.__prints.push([...document.querySelectorAll('#print-root .print-page')].map((c) => [c.width, c.height]));
  });
  await page.goto(ORIGIN);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(700);

  const theme = () => page.locator('.status-chip .status-text').nth(0).innerText();
  const format = () => page.locator('.status-chip .status-text').nth(1).innerText();
  const mode = (m) => page.locator(`.mode-btn.mode-${m}`).click();
  const tab = (label) => page.locator('.tab', { hasText: label }).click();
  const chip = (txt) => page.locator('.sub-nav:visible .chip', { hasText: txt }).click();

  await mode('tools');
  await chip('Modèles');
  // 1. the catalog dialog
  await page.getByRole('button', { name: 'Changer de modèle' }).click();
  check('catalog opens', await page.locator('dialog[aria-labelledby="pick-title"]').isVisible());
  const tiles = await page.locator('dialog[aria-labelledby="pick-title"] .tile-btn').count();
  check('catalog lists all 22 templates', tiles === 22, String(tiles));
  const groups = await page.locator('dialog[aria-labelledby="pick-title"] .field-label.small').allInnerTexts();
  check('six families', groups.length === 6 && groups.includes('FÊTES'), groups.join('|'));
  await page.locator('dialog[aria-labelledby="pick-title"] input[type="search"]').fill('tresor');
  check('search is accent-blind and narrows', (await page.locator('dialog[aria-labelledby="pick-title"] .tile-btn').count()) === 1, String(await page.locator('dialog[aria-labelledby="pick-title"] .tile-btn').count()));
  await page.locator('dialog[aria-labelledby="pick-title"] .tile-btn').click();
  check('catalog closes after a pick', !(await page.locator('dialog[aria-labelledby="pick-title"]').isVisible()));
  check('current template shown', (await page.locator('.model-current strong').innerText()) === 'Chasse au trésor');

  // 2. a set: cards, pager, sheets
  check('treasure hunt starts on A6', (await format()).startsWith('A6'), await format());
  check('pager appears for a set', await page.locator('.pager').isVisible());
  const label = await page.locator('.pager-label').innerText();
  check('pager counts 7 cards (6 clues + final)', /1 sur 7/.test(label), label);
  await page.locator('.pager .icon-btn').nth(1).click();
  check('next card', /2 sur 7/.test(await page.locator('.pager-label').innerText()));
  await page.locator('.pager .icon-btn').nth(0).click();
  await page.locator('.pager .icon-btn').nth(0).click();
  check('pager wraps to the last card', /7 sur 7/.test(await page.locator('.pager-label').innerText()));
  check('set info says cards and sheets', (await page.locator('.tool-panel:visible > p.hint').filter({ hasText: 'cartes' }).first().innerText()).includes('7 cartes · 2 feuilles'));
  await page.screenshot({ path: path.join(out, 'g-hunt.png') });
  // print: 7 A6 cards -> 2 pages of 4 cells
  await page.waitForTimeout(400);
  await page.locator('#btn-print').click();
  await page.waitForTimeout(300);
  const prints = await page.evaluate(() => window.__prints);
  check('printing a set makes 2 A4 pages', prints.length === 1 && prints[0].length === 2 && prints[0].every(([w, h]) => w === 2480 && h === 3508), JSON.stringify(prints));
  // image: one picture per sheet
  const downloads = [];
  page.on('download', (d) => downloads.push(d));
  await page.locator('#btn-image').click();
  await page.waitForTimeout(1500);
  check('saving a set gives one picture per sheet', downloads.length === 2 && downloads[0].suggestedFilename().startsWith('chasse-') && downloads[1].suggestedFilename().endsWith('-2.png'), downloads.map((d) => d.suggestedFilename()).join(','));

  // 3. editing the clues changes the number of cards
  await page.locator('#form-chasse-clues').fill('Premier\nDeuxième\nTroisième');
  await page.locator('#form-chasse-final').fill('');
  await page.waitForTimeout(300);
  check('3 clues, no final card -> 3 cards', /sur 3/.test(await page.locator('.pager-label').innerText()), await page.locator('.pager-label').innerText());
  await page.locator('#form-chasse-clues').fill('Un seul');
  await page.waitForTimeout(300);
  check('a single card hides the pager', !(await page.locator('.pager').isVisible()));

  // 4. presets
  await page.getByRole('button', { name: 'Pirates', exact: true }).first().click();
  await page.waitForTimeout(300);
  check('preset fills the whole hunt', (await page.locator('#form-chasse-title').inputValue()).includes('pirates'));
  check('preset card count', /sur 6/.test(await page.locator('.pager-label').innerText()), await page.locator('.pager-label').innerText());

  // 5. coupons: a set signed by the elves, 10 per sheet
  await page.getByRole('button', { name: 'Changer de modèle' }).click();
  await page.locator('dialog[aria-labelledby="pick-title"] .tile-btn', { hasText: 'Bons du lutin' }).click();
  check('coupons: 10 per sheet', (await format()).startsWith('Étiquette'), await format());
  check('coupons: ten cards', /sur 10/.test(await page.locator('.pager-label').innerText()), await page.locator('.pager-label').innerText());
  await tab('Format');
  check('"fill the sheet" is hidden for a set', (await page.locator('.panel:visible .switch-label', { hasText: 'Remplir la feuille' }).count()) === 0 || !(await page.locator('.panel:visible .switch-label', { hasText: 'Remplir la feuille' }).first().isVisible()));
  await tab('Contenu');

  // 6. writing lines: the letter to Santa has no pager and prints on A4
  await page.getByRole('button', { name: 'Changer de modèle' }).click();
  await page.locator('dialog[aria-labelledby="pick-title"] .tile-btn', { hasText: 'Lettre au Père Noël' }).click();
  check('letter to Santa: A4, no pager', (await format()).startsWith('A4') && !(await page.locator('.pager').isVisible()), await format());

  // 7. photo: placeholder, then a chosen picture, kept after a reload
  await page.getByRole('button', { name: 'Changer de modèle' }).click();
  await page.locator('dialog[aria-labelledby="pick-title"] .tile-btn', { hasText: 'Avis de recherche' }).click();
  check('photo block shown on the wanted poster', await page.locator('.block-title', { hasText: 'Photo du lutin' }).isVisible());
  // a small PNG made on the fly
  const pngPath = path.join(out, 'elf.png');
  const dataUrl = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 300; c.height = 400; const g = c.getContext('2d'); g.fillStyle = '#2e7d32'; g.fillRect(0, 0, 300, 400); g.fillStyle = '#c62828'; g.beginPath(); g.moveTo(150, 40); g.lineTo(60, 220); g.lineTo(240, 220); g.fill(); return c.toDataURL('image/png'); });
  fs.writeFileSync(pngPath, Buffer.from(dataUrl.split(',')[1], 'base64'));
  await page.locator('input[type="file"][accept="image/*"]:visible').setInputFiles(pngPath);
  await page.waitForTimeout(800);
  check('thumbnail shown after choosing a photo', await page.locator('.photo-thumb').isVisible());
  check('button now offers to change it', (await page.locator('.photo-actions .btn').first().innerText()).includes('Changer'));
  await page.screenshot({ path: path.join(out, 'g-wanted.png') });
  await page.reload();
  await page.waitForTimeout(900);
  await mode('tools');
  check('after a reload we are still on the wanted poster', (await page.locator('.model-current strong').innerText()) === 'Avis de recherche', await page.locator('.model-current strong').innerText().catch(() => '?'));
  check('the photo is kept on the device', await page.locator('.photo-thumb').isVisible());
  await page.getByRole('button', { name: 'Retirer' }).click();
  await page.waitForTimeout(400);
  check('photo removed', !(await page.locator('.photo-thumb').isVisible()));

  // 8. the photo on notes
  await mode('note');
  await tab('Contenu');
  check('note offers the photo block', await page.locator('.block-title', { hasText: 'Photo du lutin' }).isVisible());

  check('no console or page errors', errors.length === 0, errors.join(' | '));
  console.log(failed ? `\n${failed} FAILED` : '\nALL FLOWS 2 OK');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
