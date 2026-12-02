// Sixth round: the English version and the US Letter sheet.
//  - the app opens in English for an English browser, in French for a French one
//  - the language button remembers its choice, and formats follow (Letter <-> A4)
//  - printing: a real PDF of the print layout has the right paper size, no blank page
//  - a share link crosses the languages; the text pages follow the language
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

// Size and count of the pages of a PDF made by Chromium (MediaBox in points).
const pdfInfo = (buffer) => {
  const text = buffer.toString('latin1');
  const boxes = [...text.matchAll(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/g)].map((m) => [Number(m[3]) - Number(m[1]), Number(m[4]) - Number(m[2])]);
  const pages = (text.match(/\/Type\s*\/Page[^s]/g) || []).length;
  return { pages, boxes };
};

(async () => {
  const browser = await chromium.launch();
  const open = async (locale, viewport = { width: 1280, height: 900 }) => {
    const ctx = await browser.newContext({ locale, viewport, acceptDownloads: true });
    const page = await ctx.newPage();
    page.errors = [];
    page.on('pageerror', (e) => page.errors.push('PAGEERROR ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') page.errors.push('CONSOLE ' + m.text()); });
    await page.addInitScript(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1; }; });
    return { ctx, page };
  };
  const stateOf = async (page) => { await page.waitForTimeout(450); return page.evaluate(() => JSON.parse(localStorage.getItem('lutin.v1.state'))); };

  // 1. English browser: English app, Letter sheet
  const en = await open('en-US');
  const page = en.page;
  await page.goto(ORIGIN);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(800);
  const head = await page.evaluate(() => ({ lang: document.documentElement.lang, title: document.title, btn: document.getElementById('lang-btn').textContent, label: document.getElementById('lang-btn').getAttribute('aria-label'), manifest: document.querySelector('link[rel=manifest]').getAttribute('href'), tagline: document.querySelector('.app-tagline').textContent, modes: [...document.querySelectorAll('.mode-btn')].map((b) => b.innerText.trim()), controls: document.getElementById('controls').getAttribute('aria-label'), sheet: getComputedStyle(document.documentElement).getPropertyValue('--sheet-w') + ' x ' + getComputedStyle(document.documentElement).getPropertyValue('--sheet-h'), pageRule: [...document.querySelectorAll('style')].map((s) => s.textContent).join(' ') }));
  check('English browser: the page is English', head.lang === 'en' && head.title.startsWith('Elf Notes') && head.tagline === 'Little magical notes to print', JSON.stringify(head));
  check('the language button offers French', head.btn === 'FR' && /French/.test(head.label), JSON.stringify([head.btn, head.label]));
  check('the install name is English too', head.manifest === 'manifest-en.webmanifest');
  check('the four modes are in English', head.modes.length === 4 && /invitation/i.test(head.modes.join('|')) && /idea/i.test(head.modes.join('|')) && /tool/i.test(head.modes.join('|')) && !/lutin|idée|outil/i.test(head.modes.join('|')), head.modes.join('|'));
  check('the print sheet is Letter, a hair smaller than the paper', head.sheet.trim() === '215.5mm x 278.9mm' && /size:\s*letter portrait/.test(head.pageRule), head.sheet + ' / ' + head.pageRule.slice(0, 120));
  check('the controls are named in English', head.controls === 'Settings');
  check('status chips say Letter', (await page.locator('.status-chip .status-text').allInnerTexts()).join('|').includes('Letter'), (await page.locator('.status-chip .status-text').allInnerTexts()).join('|'));
  await page.locator('.tab', { hasText: 'Content' }).click();
  await page.locator('textarea.textarea').first().fill('Hello');
  let st = await stateOf(page);
  check('starts on a Letter sheet', st.format === 'letter', st.format);
  check('starts with the English elf names', st.signers.join() === 'Jolly Elf' && st.collection.join() === 'Jolly Elf,Cookie', JSON.stringify([st.signers, st.collection]));

  // 2. print: a Letter PDF of the print layout, one page, then labels, then a set
  async function printPdf(label, pages, size) {
    await page.waitForTimeout(450);
    await page.locator('#btn-print').click();
    await page.waitForTimeout(500);
    const dims = await page.evaluate(() => [...document.querySelectorAll('#print-root .print-page')].map((c) => [c.width, c.height]));
    await page.emulateMedia({ media: 'print' });
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    await page.emulateMedia({ media: 'screen' });
    const info = pdfInfo(pdf);
    check(`${label}: ${pages} Letter page(s) of 2550 x 3300 px`, dims.length === pages && dims.every((d) => d[0] === Math.round(2550 * size) && d[1] === Math.round(3300 * size)), JSON.stringify(dims));
    check(`${label}: the PDF is ${pages} page(s) of 612 x 792 pt (US Letter)`, info.pages === pages && info.boxes.length >= 1 && info.boxes.every((b) => Math.abs(b[0] - 612) < 1 && Math.abs(b[1] - 792) < 1), JSON.stringify(info));
    fs.writeFileSync(path.join(out, `l-${label.replace(/\W+/g, '-')}.pdf`), pdf);
    await page.evaluate(() => document.getElementById('print-root').replaceChildren());
  }
  await printPdf('note', 1, 1);
  await page.locator('.mode-btn.mode-tools').click();
  await page.locator('.sub-nav:visible .chip', { hasText: 'Templates' }).click();
  await page.getByRole('button', { name: 'Change template' }).click();
  check('the template picker is in English', (await page.locator('dialog[aria-labelledby="pick-title"] h2').innerText()) === 'All templates');
  await page.locator('dialog[aria-labelledby="pick-title"] .tile-btn', { hasText: 'Label' }).first().click();
  await printPdf('labels', 1, 1);
  await page.getByRole('button', { name: 'Change template' }).click();
  await page.locator('dialog[aria-labelledby="pick-title"] .tile-btn', { hasText: 'Treasure hunt' }).click();
  await page.waitForTimeout(300);
  check('the hunt cards read "Clue #1" (preview pager says 1 of 7)', /1 of 7/.test(await page.locator('.preview-col .pager-label').first().innerText()), await page.locator('.preview-col .pager-label').first().innerText());
  await page.locator('.mode-btn.mode-note').click();

  // 3. the idea box and the plan in English
  await page.locator('.mode-btn.mode-ideas').click();
  await page.locator('.sub-nav:visible .chip', { hasText: '24-night plan' }).click();
  await page.getByRole('button', { name: 'Fill the empty nights' }).click();
  check('the plan fills in English', (await page.locator('.plan-night[data-state="planned"]').count()) > 10);
  const shopText = await page.locator('.shop-list').innerText().catch(() => '');
  check('the shopping list has English items', /Marshmallows|Flour|Toilet paper|Cereal|Candy|Masking tape/.test(shopText || (await page.locator('body').innerText())), shopText.slice(0, 200));
  await page.screenshot({ path: path.join(out, 'l-en-plan.png') });

  // 4. language button: French and back, formats follow
  await page.locator('.mode-btn.mode-note').click();
  await page.locator('#lang-btn').click();
  await page.waitForLoadState('load');
  await page.waitForTimeout(900);
  let h2 = await page.evaluate(() => ({ lang: document.documentElement.lang, btn: document.getElementById('lang-btn').textContent, saved: localStorage.getItem('lutin.v1.locale'), sheet: getComputedStyle(document.documentElement).getPropertyValue('--sheet-w') }));
  check('the button switches to French and remembers it', h2.lang === 'fr' && h2.btn === 'EN' && h2.saved === '"fr"', JSON.stringify(h2));
  check('the print sheet becomes A4', h2.sheet.trim() === '209.6mm');
  check('the status chip now says A4', (await page.locator('.status-chip .status-text').allInnerTexts()).join('|').includes('A4'), (await page.locator('.status-chip .status-text').allInnerTexts()).join('|'));
  await page.locator('.tab', { hasText: 'Contenu' }).click();
  await page.locator('textarea.textarea').first().fill('Salut');
  st = await stateOf(page);
  check('the saved format follows (Letter becomes A4)', st.format === 'a4' && st.mode === 'note' && st.universe === 'lutins', JSON.stringify([st.format, st.mode, st.universe]));
  await page.reload();
  await page.waitForTimeout(700);
  check('the choice survives a reload', (await page.evaluate(() => document.documentElement.lang)) === 'fr');
  await page.locator('#lang-btn').click();
  await page.waitForLoadState('load');
  await page.waitForTimeout(800);
  await page.locator('.tab', { hasText: 'Content' }).click();
  await page.locator('textarea.textarea').first().fill('Hi again');
  st = await stateOf(page);
  check('and back to English: Letter again', (await page.evaluate(() => document.documentElement.lang)) === 'en' && st.format === 'letter', st.format);

  // 5. a share link crosses the languages
  await page.locator('.tab', { hasText: 'Content' }).click();
  await page.locator('textarea.textarea').first().fill('Hello from the elf');
  await page.locator('.tab', { hasText: 'Theme' }).click();
  await page.locator('.theme-tile', { hasText: 'Pirates' }).click();
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await page.waitForTimeout(500);
  const link = await page.locator('dialog[aria-labelledby="share-title"] input[type="text"]').inputValue();
  check('the English share link is a normal link', link.startsWith(ORIGIN + '#p=z.'), link.slice(0, 60));
  await page.keyboard.press('Escape');
  const fr = await open('fr-FR');
  await fr.page.goto(link);
  await fr.page.waitForTimeout(900);
  const incoming = fr.page.locator('dialog[aria-labelledby="incoming-title"]');
  check('opened in French: the question is French', (await incoming.innerText()).includes('Pirates') && /Ouvrir/.test(await incoming.innerText()), (await incoming.innerText()).slice(0, 200));
  await fr.page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await fr.page.waitForTimeout(500);
  check('the text and the theme come across', (await fr.page.locator('textarea.textarea').first().inputValue()) === 'Hello from the elf' && (await fr.page.locator('.status-chip .status-text').first().innerText()) === 'Pirates');
  const fst = await stateOf(fr.page);
  check('the Letter format became A4 in the French app', fst.format === 'a4', fst.format);
  // and the reverse: a French link in an English app
  await fr.page.getByRole('button', { name: 'Partager', exact: true }).click();
  await fr.page.waitForTimeout(500);
  const frLink = await fr.page.locator('dialog[aria-labelledby="share-title"] input[type="text"]').inputValue();
  const en2 = await open('en-US');
  await en2.page.goto(frLink);
  await en2.page.waitForTimeout(900);
  check('a French link in an English app asks in English', /Open/.test(await en2.page.locator('dialog[aria-labelledby="incoming-title"]').innerText()), await en2.page.locator('dialog[aria-labelledby="incoming-title"]').innerText());
  await en2.page.getByRole('button', { name: 'Open', exact: true }).click();
  await en2.page.waitForTimeout(500);
  const est = await stateOf(en2.page);
  check('and A4 becomes Letter there', est.format === 'letter', est.format);

  // 6. text pages follow the language
  const text = await open('en-US');
  await text.page.goto(ORIGIN + 'confidentialite.html');
  const priv = await text.page.evaluate(() => ({ lang: document.documentElement.lang, title: document.title, h1: [...document.querySelectorAll('h1')].filter((e) => e.offsetParent).map((e) => e.innerText), visible: document.querySelector('main').innerText }));
  check('privacy page in English: title, heading, no French left', priv.lang === 'en' && priv.title === 'Privacy · Elf Notes' && priv.h1.join() === 'Privacy' && !/Confidentialité|En bref|Retour/.test(priv.visible), JSON.stringify([priv.lang, priv.title, priv.h1]));
  await text.page.goto(ORIGIN + 'confidentialite.html?lang=fr');
  const privFr = await text.page.evaluate(() => ({ lang: document.documentElement.lang, title: document.title, visible: document.querySelector('main').innerText }));
  check('privacy page in French with ?lang=fr', privFr.lang === 'fr' && privFr.title === 'Confidentialité · Lutin' && /En bref/.test(privFr.visible) && !/In short/.test(privFr.visible));
  await text.page.goto(ORIGIN + 'credits.html');
  const cred = await text.page.evaluate(() => ({ title: document.title, visible: document.querySelector('main').innerText }));
  check('credits page in English', cred.title === 'Credits · Elf Notes' && /Fonts/.test(cred.visible) && /Drawings/.test(cred.visible) && !/Polices|Dessins|Retour/.test(cred.visible), cred.visible.slice(0, 160));
  await text.page.goto(ORIGIN + 'mentions-legales.html');
  const legal = await text.page.innerText('main');
  check('the legal notice stays French and says so in English', /Mentions légales/.test(legal) && /published in French/.test(legal));
  await text.page.goto(ORIGIN + 'credits.html?lang=fr');
  await text.page.evaluate(() => localStorage.setItem('lutin.v1.locale', '"en"'));
  await text.page.goto(ORIGIN + 'credits.html');
  check('a saved choice wins over the browser', (await text.page.evaluate(() => document.documentElement.lang)) === 'en');
  await text.page.evaluate(() => localStorage.setItem('lutin.v1.locale', '"fr"'));
  await text.page.goto(ORIGIN + 'credits.html');
  check('the saved French choice shows French pages in an English browser', (await text.page.evaluate(() => document.documentElement.lang)) === 'fr' && (await text.page.title()) === 'Crédits · Lutin');

  // 7. French browser: French, A4 (and a German browser reads English)
  const frb = await open('fr-FR');
  await frb.page.goto(ORIGIN);
  await frb.page.waitForTimeout(700);
  check('French browser: French app, A4', (await frb.page.evaluate(() => document.documentElement.lang)) === 'fr' && (await frb.page.locator('#lang-btn').innerText()) === 'EN' && (await frb.page.locator('.status-chip .status-text').allInnerTexts()).join('|').includes('A4'));
  const de = await open('de-DE');
  await de.page.goto(ORIGIN);
  await de.page.waitForTimeout(700);
  check('other browsers get English', (await de.page.evaluate(() => document.documentElement.lang)) === 'en');
  const forced = await open('en-US');
  await forced.page.goto(ORIGIN + '?lang=fr');
  await forced.page.waitForTimeout(700);
  check('?lang=fr forces French', (await forced.page.evaluate(() => document.documentElement.lang)) === 'fr');

  // 8. offline copy includes the English pieces
  const swText = await (await fetch(ORIGIN + 'sw.js')).text();
  check('the offline list has the English manifest, the page script and the English content', ["'manifest-en.webmanifest'", "'js/page-lang.js'", "'js/toolbox-en.js'", "'js/strings-en.js'"].every((f) => swText.includes(f)));

  for (const [name, p] of [['en', page], ['fr', fr.page], ['en2', en2.page], ['text', text.page], ['frb', frb.page], ['de', de.page], ['forced', forced.page]]) check(`no console or page errors (${name})`, p.errors.length === 0, p.errors.join(' | '));
  console.log(failed ? `\n${failed} FAILED` : '\nALL FLOWS 6 OK');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
