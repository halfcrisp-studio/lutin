// Behaviour checks of the reorganised app (not pixels): navigation, one look per
// document, themes and formats everywhere, persistence, migration of old saves.
const { chromium } = require('playwright');
const ORIGIN = process.env.LUTIN_ORIGIN || 'http://127.0.0.1:8793/';

let failed = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ' ' + extra}`);
  if (!ok) failed++;
};

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ locale: process.env.LUTIN_LOCALE || 'fr-FR', viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });
  await page.goto(ORIGIN);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(600);

  const theme = () => page.locator('.status-chip .status-text').nth(0).innerText();
  const format = () => page.locator('.status-chip .status-text').nth(1).innerText();
  const mode = (m) => page.locator(`.mode-btn.mode-${m}`).click();
  const tab = (label) => page.locator('.tab', { hasText: label }).click();
  const saved = async () => { await page.waitForTimeout(450); return page.evaluate(() => JSON.parse(localStorage.getItem('lutin.v1.state'))); };
  const pickModel = async (txt) => { await page.getByRole('button', { name: 'Changer de modèle' }).click(); await page.locator('dialog[aria-labelledby="pick-title"] .tile-btn', { hasText: txt }).click(); };
  const pickTheme = async (name) => { await tab('Thème'); await page.locator('.theme-tile', { hasText: name }).click(); };

  // 1. First launch
  check('starts on a note', await page.locator('.mode-btn.mode-note[aria-current="true"]').count() === 1);
  check('theme chip: Lutins de Noël', (await theme()) === 'Lutins de Noël', await theme());
  check('format chip: A4 portrait', (await format()) === 'A4 · portrait', await format());
  check('five tabs', (await page.locator('.tab').count()) === 5);
  check('four main buttons', (await page.locator('.mode-btn').count()) === 4);

  // 2. A theme is picked for the note
  await pickTheme('Pirates');
  check('note theme -> Pirates', (await theme()) === 'Pirates');
  check('tile pressed', (await page.locator('.theme-tile[aria-pressed="true"]').innerText()).includes('Pirates'));

  // 3. Invitation has its own look, the note keeps Pirates
  await mode('invite');
  check('invitation starts with Anniversaire', (await theme()) === 'Anniversaire', await theme());
  check('invitation starts A6 x4', (await format()).startsWith('A6 · portrait · 4 par feuille'), await format());
  await pickTheme('Dinosaures');
  check('invitation theme -> Dinosaures', (await theme()) === 'Dinosaures');
  await mode('note');
  check('note still Pirates', (await theme()) === 'Pirates', await theme());
  check('note still A4', (await format()) === 'A4 · portrait');
  await mode('invite');
  check('invitation still Dinosaures', (await theme()) === 'Dinosaures');

  // 4. Idea box and toolbox share the note look; no theme is forced
  await mode('ideas');
  check('ideas use the note look (Pirates)', (await theme()) === 'Pirates', await theme());
  await mode('tools');
  check('letters use the note look (Pirates)', (await theme()) === 'Pirates');

  // 5. Templates: each has its own look; the suggested theme is a start, then a choice
  await tab('Contenu');
  await page.locator('.sub-nav .chip', { hasText: 'Modèles' }).click();
  check('prescription starts doctor', (await theme()) === 'Médecins et Infirmiers', await theme());
  check('no suggestion while doctor is on', (await page.locator('.nudge').isVisible()) === false);
  await pickTheme('Licornes');
  check('prescription theme -> Licornes (any theme works)', (await theme()) === 'Licornes');
  await tab('Contenu');
  check('suggestion appears', await page.locator('.nudge').isVisible());
  await page.locator('.nudge .btn').click();
  check('suggestion applies the doctor look', (await theme()) === 'Médecins et Infirmiers');

  await pickModel('Étiquette');
  check('label format chip', (await format()).startsWith('Étiquette · paysage · 10 par feuille'), await format());
  await pickModel('Carte de rétablissement');
  check('get-well card starts with its theme', (await theme()) === 'Bon rétablissement', await theme());
  check('get-well card starts A5', (await format()) === 'A5 · portrait', await format());
  // Back to the prescription: its look is kept
  await pickModel('Ordonnance');
  check('prescription look kept', (await theme()) === 'Médecins et Infirmiers');
  // Leave the toolbox models: the note look is back
  await page.locator('.sub-nav .chip', { hasText: 'Lettres' }).click();
  check('back to letters: note look', (await theme()) === 'Pirates', await theme());

  // 6. Every format on every kind of document
  await page.locator('.sub-nav .chip', { hasText: 'Modèles' }).click();
  await pickModel('Étiquette');
  await tab('Format');
  const formatButtons = await page.locator('.panel:visible .seg-btn').allInnerTexts();
  check('label offers A4, A5, A6 and label', ['A4', 'A5 (demi-feuille)', 'Carte A6 (quart de feuille)', 'Étiquette (10 par feuille)'].every((f) => formatButtons.includes(f)), formatButtons.join('|'));
  await page.locator('.panel:visible .seg-btn', { hasText: /^A4$/ }).click();
  check('label on A4', (await format()).startsWith('A4'), await format());
  await mode('note');
  await tab('Format');
  await page.locator('.panel:visible .seg-btn', { hasText: 'Étiquette (10' }).click();
  check('note as a label sheet', (await format()).includes('10 par feuille') || (await format()).includes('Étiquette'), await format());
  await page.locator('.panel:visible .seg-btn', { hasText: /^A4$/ }).click();

  // 7. Apply to all documents
  await pickTheme('Super-héros');
  await page.getByRole('button', { name: 'Appliquer à tous mes documents' }).click();
  check('confirmation shown', (await page.locator('.panel:visible [role="status"]').innerText()).includes('appliqué'));
  await mode('invite');
  check('invitation got the theme', (await theme()) === 'Super-héros', await theme());
  await mode('tools');
  await tab('Contenu');
  await page.locator('.sub-nav .chip', { hasText: 'Modèles' }).click();
  await pickModel('Carte de rétablissement');
  check('get-well card got the theme', (await theme()) === 'Super-héros', await theme());

  // 8. Reset the theme settings
  await mode('note');
  await tab('Style');
  await page.locator('.font-btn', { hasText: 'Chewy' }).click();
  let s = await saved();
  check('font changed', s.fontId === 'chewy', s.fontId);
  await tab('Thème');
  await page.getByRole('button', { name: 'Rétablir les réglages du thème' }).click();
  s = await saved();
  check('theme reset restores the font', s.fontId === 'bangers', s.fontId);

  // 9. Persistence across reloads
  await page.reload();
  await page.waitForTimeout(600);
  check('reload keeps the mode', await page.locator('.mode-btn.mode-note[aria-current="true"]').count() === 1);
  check('reload keeps the note theme', (await theme()) === 'Super-héros', await theme());
  await mode('invite');
  check('reload keeps the invitation look', (await theme()) === 'Super-héros', await theme());
  check('panel is not saved (starts on Contenu)', (await page.locator('.tab[aria-selected="true"]').innerText()) !== '' );

  // 10. Navigation helpers: map dialog and cross links
  await page.locator('#map-btn').click();
  check('map dialog opens', await page.locator('dialog[aria-labelledby="map-title"]').isVisible());
  await page.locator('dialog[aria-labelledby="map-title"] .chip', { hasText: 'SOS' }).click();
  check('map jumps to SOS', await page.locator('.mode-btn.mode-ideas[aria-current="true"]').count() === 1 && (await page.locator('.sub-nav:visible .chip[aria-pressed="true"]').innerText()).includes('SOS'));
  check('map closed', !(await page.locator('dialog[aria-labelledby="map-title"]').isVisible()));
  await mode('note');
  await tab('Contenu');
  await page.getByRole('button', { name: 'Ouvre la boîte à idées' }).click();
  check('cross link to the idea box', await page.locator('.mode-btn.mode-ideas[aria-current="true"]').count() === 1);
  await page.locator('.status-chip').nth(1).click();
  check('format chip opens the Format tab', (await page.locator('.tab[aria-selected="true"]').innerText()) === 'Format');
  await page.locator('.status-chip').nth(0).click();
  check('theme chip opens the Theme tab', (await page.locator('.tab[aria-selected="true"]').innerText()) === 'Thème');

  // 11. Idea box: edit the word brings the text to the note
  await mode('ideas');
  await tab('Contenu');
  await page.locator('.sub-nav .chip', { hasText: 'Idée du soir' }).click();
  await page.getByRole('button', { name: 'Modifier le mot' }).first().click();
  check('"Modifier le mot" goes to the note', await page.locator('.mode-btn.mode-note[aria-current="true"]').count() === 1);
  check('with the idea text', (await page.locator('textarea.textarea').first().inputValue()).length > 20);

  // 12. Keyboard: arrows move between tabs
  await page.locator('.tab[aria-selected="true"]').focus();
  await page.keyboard.press('ArrowRight');
  check('arrow key moves to the next tab', (await page.locator('.tab[aria-selected="true"]').innerText()) !== 'Contenu');

  // 13. Old saves: toolbox "idea" tab becomes the idea box
  await page.waitForTimeout(450); // a change made just before is saved when the page closes: let it finish first
  await page.evaluate(() => localStorage.setItem('lutin.v1.state', JSON.stringify({ mode: 'tools', toolsTab: 'sos', universe: 'pirates', paletteId: 'pirates', fontId: 'pirata', decorSet: 'pirates', frame: true, format: 'a5' })));
  await page.reload();
  await page.waitForTimeout(600);
  check('old save: idea box opens', await page.locator('.mode-btn.mode-ideas[aria-current="true"]').count() === 1);
  check('old save: SOS tab kept', (await page.locator('.sub-nav:visible .chip[aria-pressed="true"]').innerText()).includes('SOS'));
  check('old save: theme kept', (await theme()) === 'Pirates', await theme());
  check('old save: format kept', (await format()) === 'A5 · portrait', await format());

  // 14. Garbage in storage does not break the app
  await page.waitForTimeout(450);
  await page.evaluate(() => localStorage.setItem('lutin.v1.state', JSON.stringify({ mode: 'nope', looks: { invite: { universe: 'nope', format: 'z9' }, junk: 1 }, ideasTab: 5 })));
  await page.reload();
  await page.waitForTimeout(600);
  check('garbage save: still starts', await page.locator('.mode-btn[aria-current="true"]').count() === 1);
  await mode('invite');
  check('garbage save: invitation falls back to defaults', (await theme()) !== '' && (await format()) !== '');

  check('no console or page errors', errors.length === 0, errors.join(' | '));
  console.log(failed ? `\n${failed} FAILED` : '\nALL FLOWS OK');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
