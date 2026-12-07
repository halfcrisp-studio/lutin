// "Thème" tab: every universe as a small picture of its real look (font, colors,
// frame, drawings). Every theme works for every kind of document and every format.
import { t } from './i18n.js';
import { h, icon, onSync } from './dom.js';
import { DEFAULTS, applyThemeEverywhere, resetTheme, slotOf, state, update } from './state.js';
import { UNIVERSES, UNIVERSE_GROUPS, universePatch } from './universes.js';
import { getFont, loadFont } from './fonts.js';
import { buildScene, drawScene } from './render.js';
import { fold } from './toolbox.js';

const THUMB_W = 210; // CSS pixels of the A6 portrait picture are about half of this
const THUMB_H = Math.round((THUMB_W * 148) / 105);

/** A short note in the look of a universe, always the same, so the themes compare at a glance. */
const sampleState = (id) => ({
  ...DEFAULTS,
  ...universePatch(id),
  mode: 'note',
  text: t('theme.sample'),
  showSignature: false,
  signers: [],
  format: 'a6', // only the shape of the little picture
  orientation: 'portrait',
  fillSheet: false,
  autoSize: true,
  align: 'center',
  outline: false,
  uppercase: false,
  handmade: true,
  colorMode: 'letter',
});

const canvases = new Map();
let requested = false;

/** Draw the pictures once the fonts of the universes are there (on first view). */
function ensureThumbs() {
  if (requested) return;
  requested = true;
  Promise.all(UNIVERSES.map((u) => loadFont(getFont(u.font)))).then(() => {
    for (const [id, canvas] of canvases) {
      const scene = buildScene(sampleState(id));
      drawScene(canvas.getContext('2d'), scene, canvas.width / scene.page.w);
      canvas.classList.add('is-drawn');
    }
  });
}

function tile(u) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = h('canvas', { class: 'theme-thumb', width: Math.round(THUMB_W * dpr), height: Math.round(THUMB_H * dpr), 'aria-hidden': 'true' });
  canvases.set(u.id, canvas);
  const button = h('button', { type: 'button', class: 'theme-tile', onclick: () => update(universePatch(u.id)) }, canvas, h('span', { class: 'theme-name' }, t(`universe.${u.id}`)));
  return [u.id, button];
}

export function themePanel() {
  const buttons = [];
  const found = []; // [group block, [tile, words to search]]
  const groups = UNIVERSE_GROUPS.map((group) => {
    const grid = h('div', { class: 'theme-grid' });
    const tiles = [];
    for (const u of UNIVERSES.filter((x) => x.group === group)) {
      const [id, b] = tile(u);
      buttons.push([id, b]);
      grid.append(b);
      tiles.push([b, fold([`universe.${id}`, `universe.group.${group}`, `decor.set.${u.decorSet}`, `palette.${u.palette}`].map((k) => t(k)).join(' '))]);
    }
    const div = h('div', { class: 'font-group' }, h('div', { class: 'field-label small' }, t(`universe.group.${group}`)), grid);
    found.push([div, tiles]);
    return div;
  });

  // The search keeps the themes whose name, family, drawings or colors hold every word typed.
  const search = h('input', { type: 'search', class: 'text-input', placeholder: t('theme.search'), 'aria-label': t('theme.search'), autocomplete: 'off' });
  const none = h('p', { class: 'hint' }, t('theme.none'));
  none.hidden = true;
  search.addEventListener('input', () => {
    const words = fold(search.value).split(/\s+/).filter(Boolean);
    let any = false;
    for (const [div, tiles] of found) {
      let shown = 0;
      for (const [b, text] of tiles) {
        b.hidden = !words.every((w) => text.includes(w));
        if (!b.hidden) shown++;
      }
      div.hidden = !shown;
      any ||= shown > 0;
    }
    none.hidden = any;
  });

  const scope = h('p', { class: 'theme-scope' });
  const done = h('p', { class: 'hint', role: 'status' });
  let doneTimer = 0;
  const applyAll = () => {
    applyThemeEverywhere();
    done.textContent = t('theme.applied');
    clearTimeout(doneTimer);
    doneTimer = setTimeout(() => (done.textContent = ''), 3500);
  };

  onSync(() => {
    for (const [id, b] of buttons) b.setAttribute('aria-pressed', String(state.universe === id));
    scope.textContent = t('theme.scope', { doc: t(`doc.${slotOf(state)}`) });
    if (state.panel === 'theme') ensureThumbs();
  });

  return h(
    'div',
    { class: 'box' },
    h('div', { class: 'block' }, h('h3', { class: 'block-title' }, t('theme.title')), scope, search),
    ...groups,
    none,
    h(
      'div',
      { class: 'row wrap' },
      h('button', { type: 'button', class: 'btn', onclick: resetTheme }, icon('rotate-ccw'), t('theme.reset')),
      h('button', { type: 'button', class: 'btn', onclick: applyAll }, icon('sparkles'), t('theme.applyAll')),
    ),
    done,
    h('p', { class: 'hint' }, t('theme.hint')),
  );
}
