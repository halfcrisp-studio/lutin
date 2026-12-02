// Seventh round: secret message, colouring page, letter banner, album of the nights,
// the candy-cane frame of the Christmas Elves, and the English words of all of them.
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
  const open = async (locale, viewport = { width: 1280, height: 900 }) => {
    const ctx = await browser.newContext({ locale, viewport, acceptDownloads: true });
    const page = await ctx.newPage();
    page.errors = [];
    page.on('pageerror', (e) => page.errors.push('PAGEERROR ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') page.errors.push('CONSOLE ' + m.text()); });
    await page.addInitScript(() => { window.print = () => {}; });
    await page.goto(ORIGIN);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForTimeout(800);
    return page;
  };
  const stateOf = async (page) => { await page.waitForTimeout(450); return page.evaluate(() => JSON.parse(localStorage.getItem('lutin.v1.state'))); };
  const preview = (page) => page.evaluate(() => document.getElementById('preview').toDataURL());
  const pagesPrinted = async (page) => {
    await page.waitForTimeout(500);
    await page.locator('#btn-print').click();
    await page.waitForTimeout(500);
    const n = await page.evaluate(() => document.querySelectorAll('#print-root .print-page').length);
    await page.evaluate(() => document.getElementById('print-root').replaceChildren());
    return n;
  };
  // small pictures made on the fly
  const picture = async (page, color, w = 600, h = 450) => {
    const url = await page.evaluate(([c, ww, hh]) => { const cv = document.createElement('canvas'); cv.width = ww; cv.height = hh; const g = cv.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, ww, hh); g.fillStyle = '#fff'; g.fillRect(ww / 4, hh / 4, ww / 2, hh / 2); return cv.toDataURL('image/png'); }, [color, w, h]);
    return { name: 'p.png', mimeType: 'image/png', buffer: Buffer.from(url.split(',')[1], 'base64') };
  };

  // ---------- French ----------
  const page = await open('fr-FR');
  const mode = (m) => page.locator(`.mode-btn.mode-${m}`).click();
  const models = async () => { await mode('tools'); await page.locator('.sub-nav:visible .chip').nth(1).click(); };
  const pick = async (name) => {
    await page.getByRole('button', { name: 'Changer de modèle' }).click();
    await page.locator('dialog[aria-labelledby="pick-title"] .tile-btn', { hasText: name }).click();
    await page.waitForTimeout(400);
  };
  const info = () => page.locator('.tool-panel > p.hint').filter({ hasText: /carte/ }).last().innerText();

  // 1. the Christmas Elves have the candy-cane frame
  await page.locator('.tab').nth(0).click();
  await page.locator('textarea.textarea').first().fill('Coucou');
  let st = await stateOf(page);
  check('Christmas Elves: the candy-cane frame is on', st.universe === 'lutins' && st.frame === true && st.frameStyle === 'candy', JSON.stringify([st.universe, st.frame, st.frameStyle]));

  // 2. secret message
  await models();
  await pick('Mot codé');
  check('secret message: five codes to choose', (await page.locator('.chips:visible .chip').count()) === 5);
  check('secret message: an alphabet makes the message and its key card', /Carte 1 sur 2/.test(await page.locator('.preview-col .pager-label').first().innerText()));
  check('secret message: the key card is the second', (await page.locator('.preview-col .pager .icon-btn').nth(1).click(), /Carte 2 sur 2/.test(await page.locator('.preview-col .pager-label').first().innerText())));
  const shiftCard = await preview(page);
  check('secret message: one sheet for both cards', (await pagesPrinted(page)) === 1);
  await page.locator('.chips:visible .chip').nth(4).click(); // mirror
  await page.waitForTimeout(500);
  check('secret message: mirror writing needs no key card (one card, no pager)', (await page.locator('.preview-col .pager').count()) === 0 || !(await page.locator('.preview-col .pager').first().isVisible()));
  const mirrorCard = await preview(page);
  await page.locator('.chips:visible .chip').nth(2).click(); // reverse words
  await page.waitForTimeout(500);
  const reverseCard = await preview(page);
  await page.locator('.chips:visible .chip').nth(3).click(); // scramble
  await page.waitForTimeout(500);
  const scrambleCard = await preview(page);
  check('secret message: each code draws something different', new Set([shiftCard, mirrorCard, reverseCard, scrambleCard]).size === 4);
  const before = scrambleCard;
  await page.locator('#form-code-message').fill('Un autre message pour les enfants');
  await page.waitForTimeout(400);
  check('secret message: the card follows what is written', (await preview(page)) !== before);
  check('secret message: the message and the clue are fields, the code is not a text box', (await page.locator('#form-code-message').count()) === 1 && (await page.locator('#form-code-mode').count()) === 0);

  // 3. colouring page
  await pick('Coloriage');
  st = await stateOf(page);
  check('colouring page: starts with outline letters and no corner drawings', st.outline === true && st.decor === false, JSON.stringify([st.outline, st.decor]));
  check('colouring page: the drawings of the theme (Christmas Elves: four)', (await page.locator('.chip-draw').count()) === 4);
  const first = await preview(page);
  await page.locator('.chip-draw').nth(2).click();
  await page.waitForTimeout(300);
  check('colouring page: another drawing changes the page', (await preview(page)) !== first && (await page.locator('.chip-draw').nth(2).getAttribute('aria-pressed')) === 'true');
  await page.locator('.tab').nth(1).click();
  await page.locator('.theme-tile', { hasText: 'Pirates' }).click();
  await page.locator('.tab').nth(0).click();
  check('colouring page: the drawings follow the theme (Pirates: seven), the first is picked', (await page.locator('.chip-draw').count()) === 7 && (await page.locator('.chip-draw').nth(0).getAttribute('aria-pressed')) === 'true');
  check('colouring page: one page to print', (await pagesPrinted(page)) === 1);
  await page.screenshot({ path: path.join(out, 'm-coloriage.png') });

  // 4. letter banner
  await pick('Banderole');
  check('letter banner: four ideas to start from', (await page.locator('.chips:visible .chip').count()) === 4);
  check('letter banner: JOYEUX NOËL is ten cards on three sheets', /10 cartes · 3 feuilles/.test(await info()), await info());
  await page.locator('.chips:visible .chip', { hasText: 'Bravo' }).click();
  await page.waitForTimeout(300);
  check('letter banner: Bravo is five cards on two sheets', /5 cartes · 2 feuilles/.test(await info()), await info());
  await page.locator('#form-banderole-text').fill('A B');
  await page.waitForTimeout(300);
  check('letter banner: spaces make no card', /2 cartes · 1 feuille/.test(await info()), await info());
  await page.locator('#form-banderole-text').fill('MERCI LES AMIS');
  await page.waitForTimeout(300);
  check('letter banner: it prints on as many sheets as needed', (await pagesPrinted(page)) === 3);

  // 5. the album of the nights
  await mode('ideas');
  await page.locator('.tab').nth(0).click();
  await page.locator('.sub-nav:visible .chip').nth(3).click();
  check('album: 24 nights, none with a photo, "0 photos sur 24"', (await page.locator('.album-night').count()) === 24 && (await page.locator('.album-night[data-photo]').count()) === 0 && /0 photos sur 24/.test(await page.locator('.tool-panel:has(.album-preview) p[role="status"]').innerText()));
  const emptyPoster = await preview(page);
  const album = page.locator('.tool-panel:has(.album-preview) input[type=file]');
  for (const [n, color] of [[2, '#c62828'], [5, '#1b5e20'], [9, '#1565c0']]) {
    await page.locator('.album-night').nth(n - 1).click();
    await album.setInputFiles(await picture(page, color, n === 5 ? 450 : 600, n === 5 ? 600 : 450));
    await page.waitForTimeout(500);
  }
  check('album: three photos, shown in their nights', (await page.locator('.album-night[data-photo]').count()) === 3 && /3 photos sur 24/.test(await page.locator('.tool-panel:has(.album-preview) p[role="status"]').innerText()));
  check('album: the poster of the nights now holds them', (await preview(page)) !== emptyPoster);
  await page.locator('.tool-panel:has(.album-preview) input.text-input').fill('Il était dans le frigo !');
  st = await stateOf(page);
  check('album: a caption is kept for its night', st.albumNotes && st.albumNotes['9'] === 'Il était dans le frigo !' && st.albumNight === 9, JSON.stringify([st.albumNotes, st.albumNight]));
  check('album: the poster has its own look (its own slot)', !!st.looks && Object.keys(st.looks).includes('note'));
  await page.screenshot({ path: path.join(out, 'm-album.png') });
  check('album: the poster prints on one page', (await pagesPrinted(page)) === 1);

  await page.reload();
  await page.waitForTimeout(2200);
  await mode('ideas');
  await page.locator('.sub-nav:visible .chip').nth(3).click();
  check('album: the photos are still there after a reload (kept on the device)', (await page.locator('.album-night[data-photo]').count()) === 3);

  await page.getByRole('button', { name: 'Cartes souvenirs' }).click();
  await page.waitForTimeout(600);
  check('memory cards: one per photo, in order', /Carte 1 sur 3/.test(await page.locator('.preview-col .pager-label').first().innerText()));
  check('memory cards: three cards fit on one A6 sheet', (await pagesPrinted(page)) === 1);

  // the photos never travel in a link
  await mode('ideas');
  await page.locator('.sub-nav:visible .chip').nth(3).click();
  await page.getByRole('button', { name: 'Partager', exact: true }).click();
  await page.waitForTimeout(500);
  const link = await page.locator('dialog[aria-labelledby="share-title"] input[type="text"]').inputValue();
  check('album: a share link is short, no photo in it', link.startsWith(ORIGIN + '#p=') && link.length < 1500, String(link.length));
  await page.keyboard.press('Escape');
  const guest = await open('fr-FR');
  await guest.goto(link);
  await guest.reload(); // a link is read when the page starts
  await guest.waitForTimeout(900);
  await guest.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await guest.waitForTimeout(600);
  check('album: opened by someone else, the album is empty', (await guest.locator('.album-night[data-photo]').count()) === 0);

  // remove a photo
  await page.locator('.album-night').nth(4).click();
  await page.getByRole('button', { name: 'Retirer la photo' }).click();
  await page.waitForTimeout(400);
  check('album: a photo can be removed', (await page.locator('.album-night[data-photo]').count()) === 2);

  // the album is not in the history
  check('album: no console or page errors (fr)', page.errors.length === 0, page.errors.join(' | '));

  // ---------- English ----------
  const en = await open('en-US');
  await en.locator('.mode-btn.mode-tools').click();
  await en.locator('.sub-nav:visible .chip').nth(1).click();
  const enPick = async (name) => {
    await en.getByRole('button', { name: 'Change template' }).click();
    await en.locator('dialog[aria-labelledby="pick-title"] .tile-btn', { hasText: name }).click();
    await en.waitForTimeout(400);
  };
  await enPick('Secret message');
  check('English: the five codes', (await en.locator('.chips:visible .chip').allInnerTexts()).join('|') === 'Shifted alphabet|Backwards alphabet|Backwards words|Scrambled letters|Mirror writing', (await en.locator('.chips:visible .chip').allInnerTexts()).join('|'));
  check('English: the key card, in English', (await en.locator('.preview-col .pager .icon-btn').nth(1).click(), /Card 2 of 2/.test(await en.locator('.preview-col .pager-label').first().innerText())));
  await enPick('Coloring page');
  check('English: coloring page drawings', (await en.locator('.chip-draw').count()) === 4);
  await enPick('Letter banner');
  check('English: banner ideas and count', (await en.locator('.chips:visible .chip').allInnerTexts()).join('|') === 'Merry Christmas|Happy birthday|Welcome Elf|Hooray' && /14 cards · 4 sheets/.test(await en.locator('.tool-panel > p.hint').filter({ hasText: /card/ }).last().innerText()), await en.locator('.tool-panel > p.hint').filter({ hasText: /card/ }).last().innerText());
  await en.locator('.mode-btn.mode-ideas').click();
  await en.locator('.sub-nav:visible .chip').nth(3).click();
  check('English: the album tab', (await en.locator('.sub-nav:visible .chip').nth(3).innerText()) === 'Album' && /0 photos out of 24/.test(await en.locator('.tool-panel:has(.album-preview) p[role="status"]').innerText()));
  await enPick2(en);
  async function enPick2(p) {
    await p.locator('.mode-btn.mode-tools').click();
    await p.locator('.sub-nav:visible .chip').nth(1).click();
    await p.getByRole('button', { name: 'Change template' }).click();
    check('English: poster and memory cards are in the catalog', (await p.locator('dialog[aria-labelledby="pick-title"] .tile-btn strong').allInnerTexts()).filter((x) => x === 'Poster of the 24 nights' || x === 'Memory cards').length === 2);
    await p.keyboard.press('Escape');
  }
  check('no console or page errors (en, guest)', en.errors.length === 0 && guest.errors.length === 0, [...en.errors, ...guest.errors].join(' | '));

  console.log(failed ? `\n${failed} FAILED` : '\nALL FLOWS 7 OK');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
