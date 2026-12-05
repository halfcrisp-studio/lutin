// Navigation: the bar at the top (make something, or find an idea), the theme and format shortcuts
// under the preview, and the "Où trouver quoi ?" map that lists everything.
import { locale, t } from './i18n.js';
import { h, icon, onSync } from './dom.js';
import { MODES, PANELS, setMode, state, update } from './state.js';
import { SHEET_CELLS } from './formats.js';
import { IDEAS_TABS } from './toolbox.js';
import { cardCount, fillsSheet } from './document.js';
import { IDEAS_ICONS, MODE_ICONS, TOOLS_ICONS } from './nav-icons.js';
import { openHistory, openShare, openZoom } from './dialogs.js';
import { installBlock } from './pwa.js';

export { IDEAS_ICONS, MODE_ICONS, TOOLS_ICONS };

const phoneLayout = () => window.matchMedia('(max-width: 899px)').matches;

/**
 * Go somewhere: a kind of document, a tab of a box, a panel under the preview.
 * With `scroll`, a phone brings the panels into view (the preview is above them).
 */
export function goTo(patch, { scroll = false } = {}) {
  update(patch);
  const target = document.getElementById('inspector');
  if (scroll && target && phoneLayout()) {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }
}

/** Title, icon and one line saying what a kind of document / box is for. */
export function modeHeader(mode) {
  return h(
    'header',
    { class: 'mode-head' },
    h('span', { class: 'mode-head-icon' }, icon(MODE_ICONS[mode], 'ico ico-lg')),
    h('div', { class: 'mode-head-text' }, h('h2', { class: 'mode-head-title' }, t(`mode.${mode}`)), h('p', { class: 'hint' }, t(`mode.${mode}.intro`))),
  );
}

/**
 * The two big choices, always visible at the top: make something (the note, the invitation,
 * a template: picked inside), or find an idea. "Créer" comes back to the last document made.
 */
function modeBar() {
  const nav = h('nav', { class: 'mode-bar', 'aria-label': t('nav.label') });
  let lastMade = state.mode === 'ideas' ? 'note' : state.mode;
  const entries = [
    ['create', () => state.mode === 'ideas' && update({ mode: lastMade }), () => state.mode !== 'ideas'],
    ['ideas', () => setMode('ideas'), () => state.mode === 'ideas'],
  ];
  const buttons = entries.map(([name, go, current]) => {
    const b = h(
      'button',
      { type: 'button', class: `mode-btn mode-${name}`, onclick: go },
      icon(MODE_ICONS[name], 'ico ico-lg'),
      h('span', { class: 'mode-name' }, h('span', { class: 'long' }, t(`mode.${name}`)), h('span', { class: 'short' }, t(`mode.${name}.short`))),
    );
    nav.append(b);
    return [current, b];
  });
  onSync(() => {
    if (state.mode !== 'ideas') lastMade = state.mode;
    for (const [current, b] of buttons) {
      if (current()) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    }
  });
  return nav;
}

/** A set (coupons, place cards, treasure hunt) is shown card by card: ‹ 2 / 6 ›. */
function pager() {
  const label = h('span', { class: 'pager-label', 'aria-live': 'polite' });
  const step = (d) => () => {
    const n = cardCount(state);
    update({ card: (Math.min(state.card || 0, n - 1) + d + n) % n });
  };
  const arrow = (name, key, d) => h('button', { type: 'button', class: 'icon-btn', title: t(key), 'aria-label': t(key), onclick: step(d) }, icon(name, 'ico ico-lg'));
  const el = h('div', { class: 'pager' }, arrow('chevron-left', 'pager.prev', -1), label, arrow('chevron-right', 'pager.next', 1));
  onSync(() => {
    const n = cardCount(state);
    el.hidden = n < 2;
    label.textContent = t('pager.label', { i: Math.min(state.card || 0, n - 1) + 1, n });
  });
  return el;
}

/** Under the preview: the theme and the format in use, one tap to change them. */
function statusBar() {
  const chip = (iconName, panel, labelKey) => {
    const text = h('span', { class: 'status-text' });
    const b = h('button', { type: 'button', class: 'status-chip', onclick: () => goTo({ panel }, { scroll: true }) }, icon(iconName), text);
    return { b, text, labelKey };
  };
  const theme = chip('palette', 'theme', 'status.theme.change');
  const format = chip('ruler', 'format', 'status.format.change');
  onSync(() => {
    const name = t(`universe.${state.universe}`);
    theme.text.textContent = name;
    theme.b.title = `${t(theme.labelKey)} (${name})`;
    const [cols, rows] = SHEET_CELLS[state.format] || [1, 1];
    const copies = fillsSheet(state) && cols * rows > 1 ? t('status.copies', { count: cols * rows }) : '';
    const size = t('status.format', {
      format: t(`layout.format.short.${state.format}`),
      orientation: t(`layout.orientation.${state.orientation}`).toLocaleLowerCase(locale),
    });
    format.text.textContent = size + copies;
    format.b.title = `${t(format.labelKey)} (${size + copies})`;
  });
  // Bigger preview, a link to share, the history: quiet buttons below the chips.
  const tool = (iconName, key, open) => h('button', { type: 'button', class: 'status-tool', onclick: open }, icon(iconName), t(key));
  const tools = h('div', { class: 'status-tools' }, tool('maximize-2', 'zoom.short', openZoom), tool('share-2', 'share.open', openShare), tool('history', 'history.open', openHistory));
  return h('div', { class: 'status' }, pager(), h('div', { class: 'status-chips' }, theme.b, format.b), tools);
}

/** "Où trouver quoi ?": every place of the app, each one a shortcut. */
function mapDialog() {
  const dialog = h('dialog', { class: 'map-dialog', 'aria-labelledby': 'map-title' });
  const go = (patch) => () => {
    dialog.close();
    goTo(patch, { scroll: true });
  };
  const chips = (items) => h('div', { class: 'chips' }, ...items.map(([label, patch, name]) => h('button', { type: 'button', class: 'chip chip-icon', onclick: go(patch) }, icon(name), label)));
  const place = (name, patch, ...extra) =>
    h(
      'li',
      { class: 'map-place' },
      h(
        'button',
        { type: 'button', class: 'map-head', onclick: go(patch) },
        h('span', { class: 'mode-head-icon' }, icon(MODE_ICONS[name], 'ico ico-lg')),
        h('span', { class: 'map-text' }, h('strong', {}, t(`mode.${name}`)), h('span', { class: 'hint' }, t(`map.${name}`))),
      ),
      ...extra,
    );
  const panelRows = PANELS.map((panel) =>
    h('li', {}, h('button', { type: 'button', class: 'map-row', onclick: go({ panel }) }, h('strong', {}, t(`panel.${panel}`)), h('span', { class: 'hint' }, t(`map.${panel}`)))),
  );
  dialog.append(
    h('h2', { id: 'map-title', class: 'map-title' }, t('map.title')),
    h('p', { class: 'hint' }, t('map.intro')),
    h(
      'ul',
      { class: 'map-list' },
      place(
        'create',
        { mode: 'note' },
        chips([
          [t('mode.note'), { mode: 'note' }, MODE_ICONS.note],
          [t('mode.invite'), { mode: 'invite' }, MODE_ICONS.invite],
          [t('map.models'), { mode: 'tools', toolsTab: 'models' }, 'clipboard-pen-line'],
        ]),
      ),
      place('ideas', { mode: 'ideas' }, chips(IDEAS_TABS.map((tab) => [t(`ideas.tab.${tab}`), { mode: 'ideas', ideasTab: tab }, IDEAS_ICONS[tab]]))),
    ),
    h('h3', { class: 'field-label small' }, t('map.tabs')),
    h('ul', { class: 'map-list map-rows' }, ...panelRows),
    installBlock(),
    h('div', { class: 'row end' }, h('button', { type: 'button', class: 'btn', onclick: () => dialog.close() }, t('map.close'))),
  );
  // A tap outside the card closes it.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  return dialog;
}

export function initNav() {
  document.getElementById('mode-bar').replaceChildren(modeBar());
  document.getElementById('status-bar').replaceChildren(statusBar());
  const dialog = mapDialog();
  document.body.append(dialog);
  const button = document.getElementById('map-btn');
  button.append(icon('circle-help', 'ico ico-lg'));
  button.title = t('map.open');
  button.setAttribute('aria-label', t('map.open'));
  button.addEventListener('click', () => (dialog.showModal ? dialog.showModal() : dialog.setAttribute('open', '')));
}
