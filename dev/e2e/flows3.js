// Third round: the idea box (plan, shopping list, favorites, own ideas, search, batches).
const { chromium } = require('playwright');
const ORIGIN = process.env.LUTIN_ORIGIN || 'http://127.0.0.1:8793/';
const path = require('path');

let failed = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ' ' + extra}`);
  if (!ok) failed++;
};
const out = process.argv[2] || '.';

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ locale: process.env.LUTIN_LOCALE || 'fr-FR', viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });
  await page.addInitScript(() => {
    window.__prints = [];
    window.print = () => window.__prints.push([...document.querySelectorAll('#print-root .print-page')].length);
  });
  await page.goto(ORIGIN);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(700);

  const state = async () => { await page.waitForTimeout(450); return page.evaluate(() => JSON.parse(localStorage.getItem('lutin.v1.state'))); };
  const mode = (m) => page.locator(`.mode-btn.mode-${m}`).click();
  const chip = (txt) => page.locator('.sub-nav:visible .chip', { hasText: txt }).click();

  await mode('ideas');
  check('five tabs in the idea box (idea, SOS, plan, album, mine)', (await page.locator('.sub-nav:visible .chip').count()) === 5);
  check('season banner today', await page.locator('.season').isVisible());

  // 1. favorites and search on the idea of the night
  await page.locator('.idea-card .heart').first().click();
  let s = await state();
  check('heart marks a favorite', s.favIdeas.length === 1, JSON.stringify(s.favIdeas));
  await page.locator('summary', { hasText: 'Toutes les idées' }).click();
  await page.locator('details[open] input[type="search"]').fill('farine');
  await page.waitForTimeout(200);
  const rows = await page.locator('.idea-row').allInnerTexts();
  check('search finds ideas by their text (accent-blind)', rows.length >= 2 && rows.some((r) => r.includes('Ange de neige')) && rows.some((r) => r.includes('traces')), rows.join('|'));
  const before = await page.locator('.idea-card .idea-title').first().innerText();
  await page.locator('.idea-row').first().click();
  const after = await page.locator('.idea-card .idea-title').first().innerText();
  check('picking a row shows that idea', after !== '' && /neige|traces/i.test(after), `${before} -> ${after}`);
  await page.locator('details[open] input[type="search"]').fill('pate');
  await page.waitForTimeout(200);
  check('search "pate" finds Pâtes', (await page.locator('.idea-row').allInnerTexts()).some((r) => /pâtes/i.test(r)));
  await page.locator('details[open] input[type="search"]').fill('');
  await page.locator('summary', { hasText: 'Filtrer' }).click();
  await page.getByText('Seulement mes favoris').click();
  await page.waitForTimeout(200);
  check('favorites filter leaves one idea', /\(1\)/.test(await page.locator('summary', { hasText: 'Toutes les idées' }).innerText()), await page.locator('summary', { hasText: 'Toutes les idées' }).innerText());
  await page.getByText('Seulement mes favoris').click();

  // 2. the plan
  await chip('Plan');
  check('plan grid has 24 nights', (await page.locator('.plan-night:not(.album-night)').count()) === 24);
  check('empty plan message', (await page.locator('.tool-panel:visible > p.hint').first().innerText()).includes('Rien de prévu'));
  await page.getByRole('button', { name: 'Remplir les soirs vides' }).click();
  s = await state();
  const planned = Object.keys(s.plan).length;
  check('fill plans tonight to the 24th (23 nights on Dec 2)', planned === 23 || planned === 24, String(planned));
  check('no idea twice in the plan', new Set(Object.values(s.plan)).size === planned);
  const today = new Date();
  if (today.getMonth() === 11 && today.getDate() <= 24) check('tonight is marked', await page.locator('.plan-night:not(.album-night)[data-today]').count() === 1);
  await page.locator('.plan-night:not(.album-night)').nth(9).click(); // night 10
  check('night 10 selected with its date', (await page.locator('.panel:visible .block-title', { hasText: 'Soir' }).first().innerText()).startsWith('Soir 10'), await page.locator('.panel:visible .block-title', { hasText: 'Soir' }).first().innerText());
  const planIdeaTitle = await page.locator('.tool-panel:visible .idea-card .idea-title').first().innerText();
  check('the preview follows the selected night', (await page.locator('#preview').count()) === 1 && planIdeaTitle.length > 0);
  await page.getByRole('button', { name: 'Une autre idée' }).click();
  const changed = await page.locator('.tool-panel:visible .idea-card .idea-title').first().innerText();
  check('another idea for the night', changed !== planIdeaTitle, `${planIdeaTitle} / ${changed}`);
  await page.getByRole('button', { name: 'Choisir…' }).click();
  check('the picker opens with every idea (filters ignored)', (await page.locator('dialog[open] .idea-row').count()) === 53);
  await page.locator('dialog[open] input[type="search"]').fill('cabane');
  await page.locator('dialog[open] .idea-row').first().click();
  check('a chosen idea goes into the night', (await page.locator('.tool-panel:visible .idea-card .idea-title').first().innerText()).includes('cabane'));
  await page.getByRole('button', { name: 'Marquer comme faite' }).first().click();
  s = await state();
  check('marking a night done ticks the idea', s.doneIdeas.includes(s.plan[10]));
  check('the night shows as done', (await page.locator('.plan-night:not(.album-night)').nth(9).getAttribute('data-state')) === 'done');
  await page.screenshot({ path: path.join(out, 'h-plan.png') });

  // 3. shopping list
  const shopSummary = await page.locator('summary', { hasText: 'Liste de courses' }).innerText();
  check('shopping list counts items', /\((\d+)\)/.test(shopSummary), shopSummary);
  const items = await page.locator('.shop-item').count();
  check('shopping list has items', items > 0, String(items));
  await page.locator('.shop-item input').first().check();
  s = await state();
  check('ticking an item is remembered', s.shopDone.length === 1);
  await page.getByRole('button', { name: 'Voir la liste à imprimer' }).click();
  check('the printable list opens', (await page.locator('.model-current strong').innerText()) === 'Liste de courses');
  const listText = await page.locator('#form-courses-list').inputValue();
  check('the printable list matches the plan', listText.startsWith('- ') && listText.split('\n').length >= 3, listText.slice(0, 60));
  await mode('ideas');
  await page.getByRole('button', { name: 'Voir le plan à imprimer' }).click();
  const planTextValue = await page.locator('#form-plan-list').inputValue();
  check('the printable plan lists the 24 nights', planTextValue.split('\n').length === 24 && planTextValue.startsWith('1. '), planTextValue.slice(0, 50));

  // 4. print the next seven nights (A6 cards: 7 cards -> 2 sheets)
  await mode('ideas');
  await chip('Plan');
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Imprimer les 7 prochains soirs' }).click();
  await page.waitForTimeout(400);
  const prints = await page.evaluate(() => window.__prints);
  check('the week prints on 2 sheets', prints.length === 1 && prints[0] === 2, JSON.stringify(prints));

  // 5. own ideas
  await chip('Mes idées');
  await page.getByRole('button', { name: 'Ajouter une idée' }).click();
  check('the form opens, save disabled while empty', await page.locator('#mine-title').isVisible() && await page.getByRole('button', { name: 'Enregistrer', exact: true }).isDisabled());
  await page.locator('#mine-title').fill('Le lutin fait du camping');
  await page.locator('#mine-how').fill('Une tente en drap dans le salon.');
  await page.locator('#mine-msg').fill('Nous avons campé dans le salon cette nuit !');
  await page.locator('#mine-needs').fill('Lampe de poche\nGuimauves');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  s = await state();
  check('own idea saved', s.myIdeas.length === 1 && s.myIdeas[0].title === 'Le lutin fait du camping' && s.myIdeas[0].needs.length === 2, JSON.stringify(s.myIdeas));
  check('own idea listed with its badge', (await page.locator('.mine-list .badge-mine').count()) === 1);
  await page.getByRole('button', { name: 'La montrer' }).click();
  check('"La montrer" shows it as the idea of the night', (await page.locator('.sub-nav:visible .chip[aria-pressed="true"]').innerText()).includes('Idée du soir') && (await page.locator('.idea-card .idea-title').first().innerText()) === 'Le lutin fait du camping');
  await page.locator('summary', { hasText: 'Toutes les idées' }).click();
  check('own idea is in the 54 ideas', /\(54\)/.test(await page.locator('summary', { hasText: 'Toutes les idées' }).innerText()));
  await chip('Mes idées');
  await page.locator('.mine-list .heart').first().click();
  s = await state();
  check('own idea can be a favorite', s.favIdeas.some((id) => id.startsWith('my-')));
  await page.getByRole('button', { name: 'Modifier' }).first().click();
  check('editing opens the form filled', (await page.locator('#mine-title').inputValue()) === 'Le lutin fait du camping');
  await page.locator('#mine-title').fill('Camping au salon');
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  s = await state();
  check('edit saved', s.myIdeas.length === 1 && s.myIdeas[0].title === 'Camping au salon');
  await page.getByRole('button', { name: 'Supprimer' }).first().click();
  s = await state();
  check('deleting removes it and its traces', s.myIdeas.length === 0 && !s.favIdeas.some((id) => id.startsWith('my-')));

  // 6. letters batch
  await mode('tools');
  await chip('Lettres');
  await page.getByRole('button', { name: 'Imprimer les 4 lettres' }).click();
  await page.waitForTimeout(400);
  const prints2 = await page.evaluate(() => window.__prints);
  check('the four letters print on one A4 sheet', prints2.length === 2 && prints2[1] === 1, JSON.stringify(prints2));

  // 7. everything survives a reload
  await page.reload();
  await page.waitForTimeout(800);
  await mode('ideas');
  await chip('Plan');
  check('plan survives a reload', (await page.locator('.plan-night:not(.album-night)[data-state="planned"], .plan-night:not(.album-night)[data-state="done"]').count()) >= 20);

  check('no console or page errors', errors.length === 0, errors.join(' | '));
  console.log(failed ? `\n${failed} FAILED` : '\nALL FLOWS 3 OK');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
