// Pieces shared by the idea box screens: badges, the heart, the list of ideas, the
// dialog to choose one.
import { t } from './i18n.js';
import { h, icon, onSync } from './dom.js';
import { state, update } from './state.js';
import { IDEA_THEMES, KIT_THEME, fold, searchIdeas } from './toolbox.js';
import { FORM_PRESETS } from './content.js';
import { MODEL_ICONS } from './tools-ui.js';
import { goTo } from './nav.js';
import { universePatch } from './universes.js';
import { pickLook, slotOf, startLook } from './looks.js';
import { fillsSheet, sceneStates } from './document.js';
import { printDocs } from './output.js';

/**
 * Open a template (toolbox > Modèles) filled with one of its presets: the poster of a scene, its
 * cards… in the theme of the idea (applied; offered again if the look is changed afterwards).
 */
export function openPrintable(form, presetId, universe = null) {
  Object.assign(KIT_THEME, { form, universe });
  const preset = FORM_PRESETS[form]?.find((p) => p.id === presetId);
  const forms = preset ? { ...state.forms, [form]: { ...(state.forms[form] || {}), ...preset.values } } : state.forms;
  goTo({ mode: 'tools', toolsTab: 'models', formId: form, forms, card: 0, ...(universe ? universePatch(universe) : {}) }, { scroll: true });
}

/** The papers of a kit as documents to print: each template with its preset, its own look in the theme of the idea, all its cards. */
function kitDocs(idea) {
  const theme = IDEA_THEMES[idea.id];
  const notesLook = slotOf(state) === 'note' ? pickLook(state) : state.looks?.note || pickLook(state);
  return idea.print.map(([form, presetId]) => {
    const preset = FORM_PRESETS[form]?.find((p) => p.id === presetId);
    const look = slotOf(state) === form ? pickLook(state) : state.looks?.[form] || startLook(form, { ...state, ...notesLook });
    const forms = { ...state.forms, [form]: { ...(state.forms[form] || {}), ...(preset?.values || {}) } };
    const s = { ...state, ...look, ...(theme ? universePatch(theme) : {}), mode: 'tools', toolsTab: 'models', formId: form, forms, card: 0 };
    const states = sceneStates(s);
    return { states, format: s.format, fill: fillsSheet(s) && states.length === 1 };
  });
}

/**
 * The papers that go with an idea (the poster of its scene, its little cards…), one tap each.
 * An empty string when there are none: the cards use replaceChildren, which would write "null".
 */
export function printLinks(idea) {
  if (!idea?.print?.length) return '';
  const message = h('p', { class: 'hint', role: 'status' });
  return h(
    'div',
    { class: 'idea-print' },
    h('span', { class: 'field-label small' }, t('ideas.print')),
    h(
      'div',
      { class: 'row wrap' },
      ...idea.print.map(([form, preset]) => {
        // The same template twice (the stones: rocks and puddles): each button tells its preset.
        const twice = preset && idea.print.filter(([f]) => f === form).length > 1 && FORM_PRESETS[form]?.some((p) => p.id === preset);
        const label = twice ? `${t(`tools.form.${form}`)} · ${t(`tools.preset.${form}.${preset}`)}` : t(`tools.form.${form}`);
        return h('button', { type: 'button', class: 'btn', onclick: () => openPrintable(form, preset, IDEA_THEMES[idea.id]) }, icon(MODEL_ICONS[form] || 'printer'), label);
      }),
    ),
    // The whole kit in one print, each paper on its own sheets.
    idea.print.length > 1 ? h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn btn-strong', onclick: () => (message.textContent = printDocs(kitDocs(idea)) ? '' : t('batch.wait')) }, icon('printer'), t('ideas.print.all', { n: idea.print.length }))) : null,
    message,
  );
}

export function badges(idea) {
  return h(
    'div',
    { class: 'idea-badges' },
    h('span', { class: 'badge' }, t('ideas.badge.time', { min: idea.time })),
    h('span', { class: 'badge' }, t(`ideas.mess.${idea.mess}`)),
    h('span', { class: 'badge' }, t(`ideas.mat.${idea.mat}`)),
    idea.mine ? h('span', { class: 'badge badge-mine' }, t('ideas.mine.badge')) : null,
  );
}

/** The heart that marks an idea as a favorite. */
export function heartButton(getId) {
  const b = h('button', { type: 'button', class: 'icon-btn heart', onclick: () => toggleFavorite(getId()) }, icon('heart', 'ico ico-lg'));
  onSync(() => {
    const on = state.favIdeas.includes(getId());
    b.setAttribute('aria-pressed', String(on));
    const label = t(on ? 'ideas.fav.remove' : 'ideas.fav.add');
    b.title = label;
    b.setAttribute('aria-label', label);
  });
  return b;
}

export function toggleFavorite(id) {
  if (!id) return;
  update({ favIdeas: state.favIdeas.includes(id) ? state.favIdeas.filter((x) => x !== id) : [...state.favIdeas, id] });
}

/** Rows of ideas (title, time, a heart if favorite, a tick if done); `getItems` gives the list. */
export function ideaRows(getItems, getSelected, onPick) {
  const list = h('div', { class: 'idea-rows' });
  let lastKey = '';
  onSync(() => {
    const items = getItems();
    const selected = getSelected();
    const key = `${items.map((i) => i.id).join(',')}|${selected}|${state.doneIdeas.join(',')}|${state.favIdeas.join(',')}`;
    if (key === lastKey) return;
    lastKey = key;
    list.replaceChildren(
      ...(items.length
        ? items.map((i) =>
            h(
              'button',
              { type: 'button', class: 'idea-row', 'aria-pressed': String(i.id === selected), onclick: () => onPick(i.id) },
              h('span', { class: 'idea-row-title' }, i.title),
              h('span', { class: 'idea-row-meta' }, state.favIdeas.includes(i.id) ? icon('heart', 'ico ico-fill') : null, state.doneIdeas.includes(i.id) ? icon('check') : null, t('ideas.badge.time', { min: i.time })),
            ),
          )
        : [h('p', { class: 'hint' }, t('ideas.noMatch'))]),
    );
  });
  return list;
}

/** The search box of the lists (the idea shown does not change while typing). */
export function searchBox() {
  const input = h('input', { type: 'search', class: 'text-input', placeholder: t('ideas.search'), 'aria-label': t('ideas.search'), autocomplete: 'off', oninput: (e) => update({ ideaQuery: e.target.value }) });
  onSync(() => {
    if (document.activeElement !== input) input.value = state.ideaQuery || '';
  });
  return input;
}

/** "Choisir l'idée du soir N": every idea with a search; `open(title, onPick)` shows it. */
export function ideaPickerDialog() {
  const dialog = h('dialog', { class: 'map-dialog pick-dialog', 'aria-labelledby': 'idea-pick-title' });
  const title = h('h2', { id: 'idea-pick-title', class: 'map-title' });
  let onPick = () => {};
  const list = ideaRows(() => searchIdeas(state), () => state.ideaId, (id) => {
    dialog.close();
    onPick(id);
  });
  dialog.append(title, searchBox(), list, h('div', { class: 'row end' }, h('button', { type: 'button', class: 'btn', onclick: () => dialog.close() }, t('tools.pick.close'))));
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => update({ ideaQuery: '' }));
  document.body.append(dialog);
  return {
    open(heading, pick) {
      title.textContent = heading;
      onPick = pick;
      if (dialog.showModal) dialog.showModal();
      else dialog.setAttribute('open', '');
    },
  };
}

export { fold };
