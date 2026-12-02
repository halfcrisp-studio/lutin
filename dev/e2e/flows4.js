// Fourth round: big preview, share link (send and receive), history.
const { chromium } = require('playwright');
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
  const newPage = async () => {
    const ctx = await browser.newContext({ locale: process.env.LUTIN_LOCALE || 'fr-FR', viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    page.errors = [];
    page.on('pageerror', (e) => page.errors.push('PAGEERROR ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') page.errors.push('CONSOLE ' + m.text()); });
    await page.addInitScript(() => { window.print = () => {}; });
    return page;
  };
  const page = await newPage();
  await page.goto(ORIGIN);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(700);
  const mode = (m) => page.locator(`.mode-btn.mode-${m}`).click();
  const tab = (label) => page.locator('.tab', { hasText: label }).click();
  const state = async (p = page) => { await p.waitForTimeout(450); return p.evaluate(() => JSON.parse(localStorage.getItem('lutin.v1.state'))); };

  // 1. big preview
  const before = await page.locator('#preview').boundingBox();
  await page.locator('#preview').click();
  check('the preview opens big', await page.locator('.zoom-dialog').isVisible());
  const big = await page.locator('.zoom-canvas').boundingBox();
  check('the big preview is bigger', big.height > before.height * 1.1, `${before.height} -> ${big.height}`);
  await page.screenshot({ path: path.join(out, 'i-zoom.png') });
  await page.keyboard.press('Escape');
  check('Escape closes it', !(await page.locator('.zoom-dialog').isVisible()));
  await page.getByRole('button', { name: 'Agrandir' }).first().click();
  check('the button opens it too', await page.locator('.zoom-dialog').isVisible());
  await page.locator('.zoom-canvas').click();
  check('a tap on the picture closes it', !(await page.locator('.zoom-dialog').isVisible()));

  // 2. a set in the big preview has its pager
  await mode('tools');
  await page.locator('.sub-nav:visible .chip', { hasText: 'Modèles' }).click();
  await page.getByRole('button', { name: 'Changer de modèle' }).click();
  await page.locator('dialog[aria-labelledby="pick-title"] .tile-btn', { hasText: 'Chasse au trésor' }).click();
  await page.locator('#preview').click();
  check('big preview of a set shows its pager', await page.locator('.zoom-bar .pager').isVisible());
  await page.locator('.zoom-bar .pager .icon-btn').nth(1).click();
  check('and changes card', /2 sur 7/.test(await page.locator('.zoom-bar .pager-label').innerText()));
  await page.keyboard.press('Escape');

  // 3. share: send
  await mode('note');
  await tab('Contenu');
  await page.locator('textarea.textarea').first().fill('Message très secret du lutin');
  await tab('Thème');
  await page.locator('.theme-tile', { hasText: 'Pirates' }).click();
  await page.getByRole('button', { name: 'Partager', exact: true }).click();
  await page.waitForTimeout(500);
  const link = await page.locator('dialog[aria-labelledby="share-title"] input[type="text"]').inputValue();
  check('the link is in the address after #', link.startsWith(ORIGIN + '#p=') && link.length > 60, link.slice(0, 80));
  check('the link is compressed and reasonably short', link.includes('#p=z.') && link.length < 1500, String(link.length));
  check('the link does not show the text in clear', !link.includes('secret'));
  await page.locator('dialog[aria-labelledby="share-title"] .switch').click();
  await page.waitForTimeout(500);
  const bare = await page.locator('dialog[aria-labelledby="share-title"] input[type="text"]').inputValue();
  check('without the texts the link is shorter', bare.length < link.length, `${bare.length} vs ${link.length}`);
  await page.locator('dialog[aria-labelledby="share-title"] .switch').click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'Copier le lien' }).click();
  await page.waitForTimeout(1300);
  check('copy gives feedback (copied, or the link is selected)', /copié|sélectionné/.test(await page.locator('dialog[aria-labelledby="share-title"] [role="status"]').innerText()), await page.locator('dialog[aria-labelledby="share-title"] [role="status"]').innerText());
  await page.keyboard.press('Escape');

  // 4. share: receive, on a clean browser
  const guest = await newPage();
  await guest.goto(link);
  await guest.waitForTimeout(900);
  check('a link asks before opening anything', await guest.locator('dialog[aria-labelledby="incoming-title"]').isVisible());
  check('it says what it is and its theme', (await guest.locator('dialog[aria-labelledby="incoming-title"] p').first().innerText()).includes('Pirates'));
  check('it quotes the text', (await guest.locator('.incoming-quote').innerText()).includes('très secret'));
  check('the address is cleaned', !guest.url().includes('#p='), guest.url());
  const untouched = await guest.locator('textarea.textarea').first().inputValue();
  check('nothing changed before the answer', !untouched.includes('secret'));
  await guest.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  check('opening brings the text', (await guest.locator('textarea.textarea').first().inputValue()) === 'Message très secret du lutin');
  check('and the theme', (await guest.locator('.status-chip .status-text').first().innerText()) === 'Pirates');
  // link without texts
  const guest2 = await newPage();
  await guest2.goto(bare);
  await guest2.waitForTimeout(900);
  check('a link without texts quotes nothing', (await guest2.locator('.incoming-quote').count()) === 0);
  await guest2.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  check('and keeps the example text', !(await guest2.locator('textarea.textarea').first().inputValue()).includes('secret'));
  check('but brings the look', (await guest2.locator('.status-chip .status-text').first().innerText()) === 'Pirates');

  // 5. hostile or broken links
  const bad = await newPage();
  await bad.goto(ORIGIN + '#p=z.n0t-a-real-link');
  await bad.waitForTimeout(700);
  check('a broken link says so, politely', (await bad.locator('dialog[aria-labelledby="incoming-title"]').innerText()).includes('pas lisible'));
  const hostile = await bad.evaluate(async () => {
    const payload = { v: 1, mode: 'tools', toolsTab: 'models', formId: '__proto__', look: { universe: '<img src=x onerror=alert(1)>', fontId: { a: 1 }, format: 'a99', customColors: 'x' }, text: '<script>alert(1)</script>'.repeat(500), signers: ['<b>x</b>'.repeat(30)], invitation: { name: 'x'.repeat(5000), __proto__: { polluted: true } }, form: { title: 7, list: 'ok' }, ideaId: '../../etc', letterId: {} };
    const bytes = new TextEncoder().encode(JSON.stringify(payload));
    const cs = new CompressionStream('deflate-raw');
    const w = cs.writable.getWriter(); w.write(bytes); w.close();
    const z = new Uint8Array(await new Response(cs.readable).arrayBuffer());
    let bin = ''; for (const b of z) bin += String.fromCharCode(b);
    return 'z.' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  });
  const evil = await newPage();
  await evil.goto(ORIGIN + '#p=' + hostile);
  await evil.waitForTimeout(900);
  check('a hostile link still opens a clean question', await evil.locator('dialog[aria-labelledby="incoming-title"]').isVisible());
  await evil.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await evil.waitForTimeout(500);
  check('opening it leaves the app working', (await evil.locator('.mode-btn').count()) === 4 && evil.errors.length === 0, evil.errors.join('|'));
  const es = await state(evil);
  check('values are sanitised (theme, font, format)', typeof es.universe === 'string' && !es.universe.includes('<') && typeof es.fontId === 'string' && ['a4', 'a5', 'a6', 'etiquette'].includes(es.format), JSON.stringify([es.universe, es.fontId, es.format]));
  check('no injected markup in the page', (await evil.locator('dialog img[src="x"], .panel script').count()) === 0);
  check('nothing leaked on the prototype', await evil.evaluate(() => ({}).polluted === undefined));

  // 6. history
  await page.reload();
  await page.waitForTimeout(700);
  await mode('note');
  await page.getByRole('button', { name: 'Historique' }).click();
  check('history is on from the start', !(await page.locator('dialog[aria-labelledby="history-title"] .hint').allInnerTexts()).some((t) => t.includes('éteint')) && (await page.locator('dialog[aria-labelledby="history-title"] .history-item').count()) === 0);
  await page.keyboard.press('Escape');
  await page.locator('#btn-print').click();
  await page.waitForTimeout(500);
  check('a printed note is kept without asking', (await state()).history.length === 1 && (await state()).keepHistory === true);
  await page.getByRole('button', { name: 'Historique' }).click();
  await page.locator('dialog[aria-labelledby="history-title"] .switch').click();
  await page.getByRole('button', { name: 'Tout effacer' }).click();
  await page.keyboard.press('Escape');
  await tab('Contenu');
  await page.locator('textarea.textarea').first().fill('Pas gardé');
  await page.locator('#btn-print').click();
  await page.waitForTimeout(500);
  check('nothing is kept while it is turned off', (await state()).history.length === 0 && (await state()).keepHistory === false);
  await page.getByRole('button', { name: 'Historique' }).click();
  await page.locator('dialog[aria-labelledby="history-title"] .switch').click();
  await page.keyboard.press('Escape');
  await page.locator('textarea.textarea').first().fill('Premier mot gardé\nsuite');
  await page.locator('#btn-print').click();
  await page.waitForTimeout(500);
  await page.locator('textarea.textarea').first().fill('Deuxième mot');
  await page.locator('#btn-print').click();
  await page.waitForTimeout(500);
  let s = await state();
  check('printing keeps the texts, newest first', s.history.length === 2 && s.history[0].title === 'Deuxième mot' && s.history[1].title === 'Premier mot gardé', JSON.stringify(s.history.map((h) => h.title)));
  await page.locator('#btn-print').click();
  await page.waitForTimeout(400);
  check('the same document twice in a row is kept once', (await state()).history.length === 2);
  await page.getByRole('button', { name: 'Historique' }).click();
  check('the list shows both', (await page.locator('.history-item').count()) === 2);
  await page.locator('.history-item').nth(1).getByRole('button', { name: 'Rouvrir' }).click();
  check('reopening brings the old text back', (await page.locator('textarea.textarea').first().inputValue()) === 'Premier mot gardé\nsuite');
  await page.getByRole('button', { name: 'Historique' }).click();
  await page.locator('.history-item').first().getByRole('button', { name: 'Supprimer' }).click();
  check('an entry can be deleted', (await page.locator('.history-item').count()) === 1);
  await page.getByRole('button', { name: 'Tout effacer' }).click();
  check('and all cleared', (await page.locator('.history-item').count()) === 0 && (await state()).history.length === 0);
  check('the switch is remembered', (await state()).keepHistory === true);
  check('a season fits: 100 entries are kept', await page.evaluate(() => import('./js/state.js').then((m) => m.MAX_HISTORY === 100)));
  await page.keyboard.press('Escape');

  for (const [name, p] of [['main', page], ['guest', guest], ['guest2', guest2]]) check(`no console or page errors (${name})`, p.errors.length === 0, p.errors.join(' | '));
  console.log(failed ? `\n${failed} FAILED` : '\nALL FLOWS 4 OK');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
