// Toolbox: key letters, templates with fields (prescription, labels, get-well card)
// and calendar reminders.
import { t } from './i18n.js';
import { field, h, icon, onSync, segmented, showIf } from './dom.js';
import { resetForm, setFormField, state, update } from './state.js';
import { FORM_IDS, formValue, getForm } from './forms.js';
import { LABEL_PRESETS } from './toolbox-fr.js';
import { LETTERS, TOOLS_TABS, remindersIcs } from './toolbox.js';
import { download } from './sheet.js';
import { universePatch } from './universes.js';
import { editButton, pickList, subNav } from './box-ui.js';
import { TOOLS_ICONS, modeHeader } from './nav.js';

const MODEL_ICONS = { ordonnance: 'stethoscope', etiquette: 'tag', retablissement: 'heart-handshake' };
const tab = (name) => () => state.mode === 'tools' && state.toolsTab === name;

function lettersPanel() {
  return showIf(
    h(
      'div',
      { class: 'tool-panel' },
      h('p', { class: 'hint' }, t('tools.letters.intro')),
      pickList(() => LETTERS, () => state.letterId, (id) => update({ letterId: id })),
      h('div', { class: 'row wrap' }, editButton()),
    ),
    tab('letters'),
  );
}

/** The templates to pick from, as tiles (the catalog will grow). */
function modelTiles() {
  const grid = h('div', { class: 'tile-grid' });
  const buttons = FORM_IDS.map((id) => {
    const b = h(
      'button',
      { type: 'button', class: 'tile-btn', onclick: () => update({ formId: id }) },
      h('span', { class: 'tile-icon' }, icon(MODEL_ICONS[id] || 'clipboard-pen-line', 'ico ico-lg')),
      h('span', { class: 'tile-text' }, h('strong', {}, t(`tools.form.${id}`)), h('span', { class: 'hint' }, t(`tools.form.${id}.desc`))),
    );
    grid.append(b);
    return [id, b];
  });
  onSync(() => {
    for (const [id, b] of buttons) b.setAttribute('aria-pressed', String(id === state.formId));
  });
  return grid;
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

function modelsPanel() {
  const inputs = [];
  const fieldInput = (id, key) => {
    const inputId = `form-${id}-${key}`;
    const input = getForm(id).multiline.includes(key)
      ? h('textarea', { id: inputId, class: 'textarea textarea-small', rows: key === 'treatment' ? 5 : 3 })
      : h('input', { id: inputId, type: 'text', class: 'text-input', autocomplete: 'off', maxlength: 120 });
    input.addEventListener('input', () => setFormField(id, key, input.value));
    inputs.push([id, key, input]);
    return h('label', { class: 'field', for: inputId }, h('span', { class: 'field-label' }, t(`tools.form.${id}.${key}`)), input);
  };
  const presetButtons = LABEL_PRESETS.map((p) => [
    p,
    h('button', { type: 'button', class: 'chip', onclick: () => setFormField('etiquette', 'top', p.top) }, t(`tools.label.${p.id}`)),
  ]);
  onSync(() => {
    for (const [id, key, input] of inputs) if (document.activeElement !== input) input.value = formValue(state, id, key);
    const top = formValue(state, 'etiquette', 'top');
    for (const [p, b] of presetButtons) b.setAttribute('aria-pressed', String(p.top === top));
  });
  const fieldsOf = (id) =>
    showIf(
      h(
        'div',
        { class: 'tool-panel' },
        ...(id === 'etiquette' ? [field('tools.label.for', h('div', { class: 'chips' }, ...presetButtons.map(([, b]) => b)))] : []),
        ...getForm(id).fields.map((key) => fieldInput(id, key)),
      ),
      () => state.formId === id,
    );
  return showIf(
    h(
      'div',
      { class: 'tool-panel' },
      h('p', { class: 'hint' }, t('tools.models.intro')),
      modelTiles(),
      suggestion(),
      ...FORM_IDS.map(fieldsOf),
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
    download(new Blob([ics.text], { type: 'text/calendar' }), 'rappels-lutin.ics');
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
