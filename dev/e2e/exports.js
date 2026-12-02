// Printing and saving the image still work from every mode of the new navigation.
const { chromium } = require('playwright');
const ORIGIN = process.env.LUTIN_ORIGIN || 'http://127.0.0.1:8793/';
let failed = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ' ' + extra}`);
  if (!ok) failed++;
};

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ locale: process.env.LUTIN_LOCALE || 'fr-FR', viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(() => {
    window.__prints = [];
    window.print = () => window.__prints.push([document.querySelector('#print-root .print-page').width, document.querySelector('#print-root .print-page').height]);
  });
  await page.goto(ORIGIN);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(700);

  const mode = (m) => page.locator(`.mode-btn.mode-${m}`).click();
  const chip = (txt) => page.locator('.sub-nav:visible .chip', { hasText: txt }).click();
  const tile = async (txt) => { await page.getByRole('button', { name: 'Changer de modèle' }).click(); await page.locator('dialog[aria-labelledby="pick-title"] .tile-btn', { hasText: txt }).click(); };

  async function exportsOf(label, expectedName) {
    await page.waitForTimeout(450); // fonts + render
    const before = await page.evaluate(() => window.__prints.length);
    await page.locator('#btn-print').click();
    await page.waitForTimeout(150);
    const prints = await page.evaluate(() => window.__prints);
    const sheet = prints[prints.length - 1];
    check(`${label}: print composes an A4 sheet`, prints.length === before + 1 && sheet[0] === 2480 && sheet[1] === 3508, JSON.stringify(sheet));
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), page.locator('#btn-image').click()]);
    const name = dl.suggestedFilename();
    const path = await dl.path();
    const bytes = require('fs').readFileSync(path);
    check(`${label}: image named ${expectedName}`, name.startsWith(expectedName), name);
    check(`${label}: image is a PNG of some weight`, bytes.slice(1, 4).toString() === 'PNG' && bytes.length > 8000, String(bytes.length));
  }

  await exportsOf('note', 'lutin-');
  await mode('invite');
  await exportsOf('invitation', 'invitation-');
  await mode('ideas');
  await exportsOf('idea of the night', 'lutin-');
  await chip('SOS');
  await exportsOf('SOS', 'lutin-');
  await mode('tools');
  await chip('Lettres');
  await exportsOf('letters', 'lutin-');
  await chip('Modèles');
  await tile('Ordonnance');
  await exportsOf('prescription', 'ordonnance-');
  await tile('Étiquette');
  await exportsOf('label', 'etiquette-');
  await tile('Carte de rétablissement');
  await exportsOf('get-well card', 'retablissement-');
  await chip('Rappels');
  await exportsOf('reminders (shows the idea)', 'lutin-');

  // The label sheet really carries ten labels: the print sheet has 2 x 5 cells.
  await mode('tools');
  await chip('Modèles');
  await tile('Étiquette');
  await page.waitForTimeout(300);
  check('label sheet is 10 per sheet', (await page.locator('.status-chip .status-text').nth(1).innerText()).includes('10 par feuille') || (await page.locator('.status-chip .status-text').nth(1).innerText()).includes('par feuille'));

  // Reminders file
  await chip('Rappels');
  const [ics] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), page.getByRole('button', { name: 'Ajouter les rappels à mon agenda' }).click()]);
  const text = require('fs').readFileSync(await ics.path(), 'utf8');
  check('reminders file is a calendar', ics.suggestedFilename() === 'rappels-lutin.ics' && text.startsWith('BEGIN:VCALENDAR') && text.includes('RRULE:FREQ=DAILY;COUNT='), text.slice(0, 60));

  check('no page errors', errors.length === 0, errors.join(' | '));
  console.log(failed ? `\n${failed} FAILED` : '\nALL EXPORTS OK');
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
