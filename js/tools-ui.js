// Toolbox: key letters, templates with fields (the catalog of printable papers) and
// calendar reminders.
import { t } from './i18n.js';
import { decorIcon, field, h, icon, onSync, segmented, showIf } from './dom.js';
import { resetForm, setFormField, setFormFields, state, update } from './state.js';
import { FORMS, FORM_GROUPS, FORM_IDS, choiceList, editableFields, formCount, formValue, getForm, isSet } from './forms.js';
import { FORM_PRESETS } from './content.js';
import { LETTERS, TOOLS_TABS, fold, remindersIcs } from './toolbox.js';
import { batchStates } from './document.js';
import { SHEET_CELLS, localFormat } from './formats.js';
import { download } from './sheet.js';
import { printBatch } from './output.js';
import { universePatch } from './universes.js';
import { editButton, pickList, subNav } from './box-ui.js';
import { TOOLS_ICONS, goTo, modeHeader } from './nav.js';

export const MODEL_ICONS = {
  billet: 'ticket',
  adoption: 'award',
  recherche: 'search',
  panneau: 'signpost',
  bons: 'ticket-check',
  diplome: 'graduation-cap',
  ordonnance: 'stethoscope',
  lettrepn: 'mail-open',
  listenoel: 'gift',
  reponsepn: 'mailbox',
  menu: 'utensils',
  marqueplace: 'armchair',
  chasse: 'compass',
  plan: 'calendar-days',
  courses: 'shopping-basket',
  etiquette: 'tag',
  retablissement: 'heart-handshake',
  code: 'lock-keyhole',
  coloriage: 'palette',
  banderole: 'flag-triangle-right',
  album: 'images',
  souvenirs: 'book-image',
  affiche: 'presentation',
  cartons: 'tickets',
  motsmeles: 'text-search',
  labyrinthe: 'route',
  calendrier: 'calendar-heart',
  rebus: 'puzzle',
  bingo: 'grid-3x3',
  tupreferes: 'scale',
  blagues: 'laugh',
};
const tab = (name) => () => state.mode === 'tools' && state.toolsTab === name;
const plural = (n, key) => t(`${key}.${n === 1 ? 'one' : 'many'}`, { n });

function lettersPanel() {
  const message = h('p', { class: 'hint', role: 'status' });
  const printAll = () => {
    message.textContent = printBatch(batchStates(state, LETTERS), localFormat('a6')) ? '' : t('batch.wait');
  };
  return showIf(
    h(
      'div',
      { class: 'tool-panel' },
      h('p', { class: 'hint' }, t('tools.letters.intro')),
      pickList(() => LETTERS, () => state.letterId, (id) => update({ letterId: id })),
      h('div', { class: 'row wrap' }, editButton(), h('button', { type: 'button', class: 'btn', onclick: printAll }, icon('printer'), t('tools.letters.printAll'))),
      message,
    ),
    tab('letters'),
  );
}

/** A tile of the catalog: icon, name, one line. */
function modelTile(id, onPick, pressed = () => state.formId === id) {
  const b = h(
    'button',
    { type: 'button', class: 'tile-btn', onclick: () => onPick(id) },
    h('span', { class: 'tile-icon' }, icon(MODEL_ICONS[id] || 'clipboard-pen-line', 'ico ico-lg')),
    h('span', { class: 'tile-text' }, h('strong', {}, t(`tools.form.${id}`)), h('span', { class: 'hint' }, t(`tools.form.${id}.desc`))),
  );
  onSync(() => b.setAttribute('aria-pressed', String(pressed())));
  return b;
}

/** "Tous les modèles": every template by family, with a search. Built the first time it opens. */
function pickerDialog() {
  const dialog = h('dialog', { class: 'map-dialog pick-dialog', 'aria-labelledby': 'pick-title' });
  const search = h('input', { type: 'search', class: 'text-input', placeholder: t('tools.pick.search'), 'aria-label': t('tools.pick.search'), autocomplete: 'off' });
  const list = h('div', { class: 'pick-groups' });
  const pick = (id) => {
    dialog.close();
    goTo({ formId: id }, { scroll: true });
  };
  const render = () => {
    const q = fold(search.value).trim();
    const groups = FORM_GROUPS.map((group) => {
      const ids = FORM_IDS.filter((id) => FORMS[id].group === group && (!q || fold(`${t(`tools.form.${id}`)} ${t(`tools.form.${id}.desc`)}`).includes(q)));
      return ids.length ? h('section', { class: 'block' }, h('h3', { class: 'field-label small' }, t(`tools.group.${group}`)), h('div', { class: 'tile-grid' }, ...ids.map((id) => modelTile(id, pick)))) : null;
    }).filter(Boolean);
    list.replaceChildren(...(groups.length ? groups : [h('p', { class: 'hint' }, t('tools.pick.none'))]));
  };
  search.addEventListener('input', render);
  dialog.append(
    h('h2', { id: 'pick-title', class: 'map-title' }, t('tools.pick.title')),
    search,
    list,
    h('div', { class: 'row end' }, h('button', { type: 'button', class: 'btn', onclick: () => dialog.close() }, t('tools.pick.close'))),
  );
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    search.value = '';
  });
  return { dialog, open: () => (render(), dialog.showModal ? dialog.showModal() : dialog.setAttribute('open', '')) };
}

/** The chosen template: its name and one line, and the way to change it. */
function currentModel() {
  const picker = pickerDialog();
  document.body.append(picker.dialog);
  const iconBox = h('span', { class: 'tile-icon' });
  const name = h('strong', {});
  const desc = h('span', { class: 'hint' });
  const el = h(
    'div',
    { class: 'model-current' },
    iconBox,
    h('span', { class: 'tile-text' }, name, desc),
    h('button', { type: 'button', class: 'btn', onclick: picker.open }, icon('layout-grid'), t('tools.pick.open')),
  );
  onSync(() => {
    iconBox.replaceChildren(icon(MODEL_ICONS[state.formId] || 'clipboard-pen-line', 'ico ico-lg'));
    name.textContent = t(`tools.form.${state.formId}`);
    desc.textContent = t(`tools.form.${state.formId}.desc`);
  });
  return el;
}

/** A template may suggest the theme that suits it: one tap to apply, never forced. */
function suggestion() {
  const text = h('span', { class: 'nudge-text' });
  const apply = h('button', { type: 'button', class: 'btn', onclick: () => update(universePatch(getForm(state.formId).suggest)) }, t('tools.models.suggest.apply'));
  const el = h('div', { class: 'nudge' }, icon('sparkles'), text, apply);
  onSync(() => {
    const wanted = getForm(state.formId).suggest;
    el.hidden = !wanted || state.universe === wanted;
    if (wanted) text.textContent = t('tools.models.suggest', { theme: t(`universe.${wanted}`) });
  });
  return el;
}

/** One tap fills fields: a label's top line, a sign, a whole treasure hunt. */
function presetsOf(id) {
  const presets = FORM_PRESETS[id];
  if (!presets) return null;
  const same = (preset) => Object.entries(preset.values).every(([k, v]) => formValue(state, id, k).trim() === v.trim());
  const buttons = presets.map((p) => [p, h('button', { type: 'button', class: 'chip', onclick: () => setFormFields(id, p.values) }, t(`tools.preset.${id}.${p.id}`))]);
  onSync(() => {
    if (state.formId !== id) return;
    for (const [p, b] of buttons) b.setAttribute('aria-pressed', String(same(p)));
  });
  return field(`tools.preset.label.${id}`, h('div', { class: 'chips' }, ...buttons.map(([, b]) => b)));
}

/** How many cards and sheets a set makes. */
function setInfo() {
  const el = h('p', { class: 'hint' });
  onSync(() => {
    el.hidden = !isSet(state.formId);
    if (el.hidden) return;
    const [cols, rows] = SHEET_CELLS[state.format] || [1, 1];
    const cards = formCount(state);
    const hint = FORMS[state.formId].set.hint;
    el.textContent = `${plural(cards, 'tools.set.cards')} · ${plural(Math.ceil(cards / (cols * rows)), 'tools.set.sheets')}. ${t(hint ? `tools.set.hint.${hint}` : 'tools.set.hint')}`;
  });
  return el;
}

/** A field picked from a list: chips with words (the code of a secret message) or little drawings (a colouring page). */
function choiceInput(id, key) {
  const row = h('div', { class: 'chips', role: 'group', 'aria-label': t(`tools.form.${id}.${key}`) });
  const drawings = key === 'drawing';
  const buttons = new Map();
  let shown = '';
  onSync(() => {
    if (state.formId !== id) return;
    const list = choiceList(id, key, state);
    if (list.join('|') !== shown) {
      shown = list.join('|');
      buttons.clear();
      row.replaceChildren(
        ...list.map((value, i) => {
          const b = h(
            'button',
            { type: 'button', class: drawings ? 'chip chip-draw' : 'chip', 'aria-label': drawings ? `${t(`tools.form.${id}.${key}`)} ${i + 1}` : null, onclick: () => setFormField(id, key, value) },
            drawings ? decorIcon(value) : t(`tools.form.${id}.${key}.${value}`),
          );
          buttons.set(value, b);
          return b;
        }),
      );
    }
    const current = formValue(state, id, key);
    for (const [value, b] of buttons) b.setAttribute('aria-pressed', String(value === current));
  });
  return field(`tools.form.${id}.${key}`, row);
}

function modelsPanel() {
  const inputs = [];
  const fieldInput = (id, key) => {
    const inputId = `form-${id}-${key}`;
    const rows = ['items', 'clues', 'names', 'list', 'promises', 'words', 'questions', 'jokes'].includes(key) ? 6 : key === 'treatment' ? 5 : 3;
    const input = getForm(id).multiline.includes(key)
      ? h('textarea', { id: inputId, class: 'textarea textarea-small', rows })
      : h('input', { id: inputId, type: 'text', class: 'text-input', autocomplete: 'off', maxlength: 120 });
    input.addEventListener('input', () => setFormField(id, key, input.value));
    inputs.push([id, key, input]);
    return h('label', { class: 'field', for: inputId }, h('span', { class: 'field-label' }, t(`tools.form.${id}.${key}`)), input);
  };
  onSync(() => {
    for (const [id, key, input] of inputs) if (id === state.formId && document.activeElement !== input) input.value = formValue(state, id, key);
  });
  // A game made by the app (word search, maze, bingo) can be drawn again with another seed.
  const reroll = (id) =>
    getForm(id).reroll ? h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn', onclick: () => setFormField(id, 'seed', String(1 + Math.floor(Math.random() * 1e9))) }, icon('dices'), t('tools.models.reroll'))) : null;
  const fieldsOf = (id) =>
    showIf(
      h(
        'div',
        { class: 'tool-panel' },
        presetsOf(id),
        ...editableFields(getForm(id)).map((key) => (getForm(id).choices?.[key] ? choiceInput(id, key) : fieldInput(id, key))),
        getForm(id).fieldsHint ? h('p', { class: 'hint' }, getForm(id).fieldsHint()) : null,
        reroll(id),
      ),
      () => state.formId === id,
    );
  return showIf(
    h(
      'div',
      { class: 'tool-panel' },
      h('p', { class: 'hint' }, t('tools.models.intro')),
      currentModel(),
      suggestion(),
      ...FORM_IDS.map(fieldsOf),
      setInfo(),
      h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => resetForm(state.formId) }, icon('rotate-ccw'), t('tools.models.reset'))),
      h('p', { class: 'hint' }, t('invite.privacy')),
    ),
    tab('models'),
  );
}

function remindersPanel() {
  const result = h('p', { class: 'hint' });
  const add = () => {
    const url = `${location.origin}${location.pathname}`;
    const ics = remindersIcs({ hour: state.reminderHour, title: t('tools.reminders.title'), description: t('tools.reminders.description'), url });
    download(new Blob([ics.text], { type: 'text/calendar' }), t('tools.reminders.file'));
    result.textContent = t('tools.reminders.done', { count: ics.count });
  };
  return showIf(
    h(
      'div',
      { class: 'tool-panel' },
      h('p', {}, t('tools.reminders.intro')),
      field(
        'tools.reminders.hour',
        segmented(
          [20, 21, 22].map((v) => ({ value: v, label: `${v} h` })),
          () => state.reminderHour,
          (v) => update({ reminderHour: v }),
        ),
      ),
      h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn btn-strong', onclick: add }, icon('bell-ring'), t('tools.reminders.add'))),
      result,
      h('p', { class: 'hint' }, t('tools.reminders.hint')),
    ),
    tab('reminders'),
  );
}

export function toolsContent() {
  return h(
    'div',
    { class: 'box' },
    modeHeader('tools'),
    subNav(
      TOOLS_TABS.map((v) => ({ value: v, icon: TOOLS_ICONS[v], label: t(`tools.tab.${v}`) })),
      () => state.toolsTab,
      (v) => update({ toolsTab: v }),
    ),
    lettersPanel(),
    modelsPanel(),
    remindersPanel(),
  );
}
