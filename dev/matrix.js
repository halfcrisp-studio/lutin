// Every universe on every kind of document, side by side (same code as the app).
// Optional: ?format=a5&orientation=landscape forces one format everywhere,
// ?slots=billet,adoption and ?themes=perenoel,lutins pick rows and columns,
// ?card=2 shows that card of the sets.
import { buildScene, drawScene } from '../js/render.js';
import { UNIVERSES } from '../js/universes.js';
import { SLOTS } from '../js/looks.js';
import { loadAllFonts } from '../js/fonts.js';
import { t } from '../js/i18n.js';
import { slotState } from './slots.js';

const params = new URLSearchParams(location.search);
const overrides = {};
if (params.get('format')) overrides.format = params.get('format');
if (params.get('orientation')) overrides.orientation = params.get('orientation');
if (params.get('card')) overrides.card = Number(params.get('card'));
const slots = params.get('slots') ? params.get('slots').split(',') : SLOTS;
const themes = params.get('themes') ? UNIVERSES.filter((u) => params.get('themes').split(',').includes(u.id)) : UNIVERSES;

const slotName = (slot) => (slot === 'note' ? 'Mot' : slot === 'invite' ? 'Invitation' : t(`tools.form.${slot}`));

async function main() {
  await loadAllFonts();
  const grid = document.getElementById('matrix');
  grid.style.gridTemplateColumns = `110px repeat(${slots.length}, minmax(0, 1fr))`;
  grid.append(document.createElement('div'));
  for (const slot of slots) {
    const head = document.createElement('div');
    head.className = 'head';
    head.textContent = slotName(slot);
    grid.append(head);
  }
  for (const u of themes) {
    const name = document.createElement('div');
    name.className = 'row-name';
    name.textContent = t(`universe.${u.id}`);
    grid.append(name);
    for (const slot of slots) {
      const scene = buildScene(slotState(slot, u.id, overrides));
      const c = document.createElement('canvas');
      const w = 260;
      c.width = w;
      c.height = Math.round((w * scene.page.h) / scene.page.w);
      drawScene(c.getContext('2d'), scene, w / scene.page.w);
      const fig = document.createElement('figure');
      const cap = document.createElement('figcaption');
      cap.textContent = scene.overflow ? 'DÉPASSE' : '';
      fig.append(c, cap);
      grid.append(fig);
    }
  }
  document.body.dataset.ready = '1';
}

main();
