// "Créer": the document picker (the note, the invitation, every template), the templates'
// fields, the ready-made texts of the note (letters) and the calendar reminders (idea box).
import { t } from './i18n.js';
import { block, decorIcon, field, h, icon, onSync, segmented, showIf } from './dom.js';
import { resetForm, setFormField, setFormFields, state, update } from './state.js';
import { FORMS, FORM_FAMILIES, FORM_GROUPS, FORM_IDS, choiceList, editableFields, familyOf, fieldShown, formCount, formValue, getForm, isSet } from './forms.js';
import { FORM_PRESETS } from './content.js';
import { KIT_THEME, LETTERS, fold, remindersIcs, toolMessage } from './toolbox.js';
import { batchStates, printFill } from './document.js';
import { SHEET_CELLS, localFormat } from './formats.js';
import { download } from './sheet.js';
import { printBatch } from './output.js';
import { universePatch } from './universes.js';
import { goTo } from './nav.js';

export const MODEL_ICONS = {
  billet: 'plane',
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
  bandeau: 'construction',
  dalles: 'footprints',
  taches: 'droplets',
  album: 'images',
  souvenirs: 'book-image',
  affiche: 'presentation',
  cartons: 'tickets',
  ticket: 'film',
  billettrain: 'train-front',
  ticketmanege: 'ferris-wheel',
  spectacle: 'drama',
  contravention: 'siren',
  rapport: 'clipboard-pen-line',
  livret: 'book-image',
  defis: 'heart',
  gazette: 'newspaper',
  accessoires: 'door-open',
  motsmeles: 'text-search',
  labyrinthe: 'route',
  calendrier: 'calendar-heart',
  rebus: 'puzzle',
  bingo: 'grid-3x3',
  tupreferes: 'scale',
  blagues: 'laugh',
  liste: 'list-checks',
  scores: 'trophy',
  carte: 'utensils-crossed',
  lettrelutin: 'pencil-line',
  minilettre: 'mail',
  enveloppe: 'send',
  seau: 'popcorn',
};
const FAMILY_ICONS = {
  certificats: 'award',
  lettres: 'mail-open',
  affiches: 'presentation',
  tickets: 'tickets',
  menus: 'utensils',
  enigmes: 'puzzle',
  cartesjeu: 'laugh',
  coloriages: 'palette',
  souvenirs: 'images',
  listes: 'list-checks',
  decoupages: 'scissors',
};
const tab = (name) => () => state.mode === 'tools' && state.toolsTab === name;
const plural = (n, key) => t(`${key}.${n === 1 ? 'one' : 'many'}`, { n });

/** "Partir d'un texte tout prêt": a letter of the big moments fills the note in one tap (it can be changed after). */
export function readyTexts() {
  const message = h('p', { class: 'hint', role: 'status' });
  const printAll = () => {
    // The letters of the month (the reply to a child's letter is for any day).
    message.textContent = printBatch(batchStates(state, LETTERS.filter((l) => !l.reply)), localFormat('a6')) ? '' : t('batch.wait');
  };
  const chips = h('div', { class: 'chips' }, ...LETTERS.map((l) => h('button', { type: 'button', class: 'chip', onclick: () => update({ letterId: l.id, text: toolMessage(state, l) }) }, l.title)));
  return block(
    'note.ready',
    h('p', { class: 'hint' }, t('note.ready.hint')),
    chips,
    h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn btn-quiet', onclick: printAll }, icon('printer'), t('tools.letters.printAll'))),
    message,
  );
}

// The documents made in "Créer": the elves' note, their invitation, and every template; in the
// catalog, a family of templates is one tile ("family:lettres"), described by its members' names.
const DOC_ICONS = { note: 'feather', invite: 'party-popper' };
const isWriting = (kind) => kind === 'note' || kind === 'invite';
const familyKind = (kind) => (kind.startsWith('family:') ? kind.slice(7) : null);
const docName = (kind) => (familyKind(kind) ? t(`tools.family.${familyKind(kind)}`) : isWriting(kind) ? t(`mode.${kind}`) : t(`tools.form.${kind}`));
const docDesc = (kind) =>
  familyKind(kind) ? FORM_FAMILIES[familyKind(kind)].map((id) => t(`tools.form.${id}`)).join(' · ') : isWriting(kind) ? t(`doc.${kind}.desc`) : t(`tools.form.${kind}.desc`);
const docIcon = (kind) => DOC_ICONS[kind] || MODEL_ICONS[kind] || FAMILY_ICONS[familyKind(kind)] || 'clipboard-pen-line';
/** The document being made: 'note', 'invite' or a template id. */
export const currentDoc = (s = state) => (s.mode === 'tools' ? s.formId : s.mode === 'invite' ? 'invite' : 'note');
/** Open a document in "Créer". */
export function openDoc(kind) {
  goTo(isWriting(kind) ? { mode: kind } : { mode: 'tools', toolsTab: 'models', formId: kind }, { scroll: true });
}

/** A tile of the catalog: icon, name, one line. */
function docTile(kind, onPick) {
  const b = h(
    'button',
    { type: 'button', class: 'tile-btn', onclick: () => onPick(kind) },
    h('span', { class: 'tile-icon' }, icon(docIcon(kind), 'ico ico-lg')),
    h('span', { class: 'tile-text' }, h('strong', {}, docName(kind)), h('span', { class: 'hint' }, docDesc(kind))),
  );
  onSync(() => b.setAttribute('aria-pressed', String(currentDoc() === kind || familyOf(currentDoc()) === familyKind(kind))));
  return b;
}

/** "Que veux-tu fabriquer ?": every document by family (the note and the invitation first), with a search. */
function pickerDialog() {
  const dialog = h('dialog', { class: 'map-dialog pick-dialog', 'aria-labelledby': 'pick-title' });
  const search = h('input', { type: 'search', class: 'text-input', placeholder: t('tools.pick.search'), 'aria-label': t('tools.pick.search'), autocomplete: 'off' });
  const list = h('div', { class: 'pick-groups' });
  // A family opens on the member in use, or on its first one.
  const pick = (kind) => {
    dialog.close();
    const family = familyKind(kind);
    openDoc(family ? (familyOf(currentDoc()) === family ? currentDoc() : FORM_FAMILIES[family][0]) : kind);
  };
  const entries = (ids) => [...new Set(ids.map((id) => (familyOf(id) ? `family:${familyOf(id)}` : id)))];
  const searchText = (kind) => [kind, ...(FORM_FAMILIES[familyKind(kind)] || [])].map((k) => `${docName(k)} ${docDesc(k)}`).join(' ');
  const families = [['write', ['note', 'invite'], 'doc.group.write'], ...FORM_GROUPS.map((group) => [group, entries(FORM_IDS.filter((id) => FORMS[id].group === group)), `tools.group.${group}`])];
  const render = () => {
    const q = fold(search.value).trim();
    const groups = families.map(([, all, label]) => {
      const kinds = all.filter((kind) => !q || fold(searchText(kind)).includes(q));
      return kinds.length ? h('section', { class: 'block' }, h('h3', { class: 'field-label small' }, t(label)), h('div', { class: 'tile-grid' }, ...kinds.map((kind) => docTile(kind, pick)))) : null;
    }).filter(Boolean);
    list.replaceChildren(...(groups.length ? groups : [h('p', { class: 'hint' }, t('tools.pick.none'))]));
  };
  search.addEventListener('input', render);
  dialog.append(
    h('h2', { id: 'pick-title', class: 'map-title' }, t('doc.pick.title')),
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

/** At the top of "Créer": the document being made, and the way to pick another one. */
export function docCard() {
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
    h('button', { type: 'button', class: 'btn', onclick: picker.open }, icon('layout-grid'), t('doc.change')),
  );
  onSync(() => {
    const kind = currentDoc();
    iconBox.replaceChildren(icon(docIcon(kind), 'ico ico-lg'));
    name.textContent = docName(kind);
    desc.textContent = docDesc(kind);
  });
  return el;
}

/** The templates of the same family (the letters, the puzzles…): one tap goes from one to the other. */
function familyChips() {
  const label = h('span', { class: 'field-label' });
  const row = h('div', { class: 'chips', role: 'group' });
  const el = h('div', { class: 'field' }, label, row);
  let shown = null;
  let buttons = [];
  onSync(() => {
    const family = familyOf(state.formId);
    el.hidden = !family;
    if (!family) return;
    if (family !== shown) {
      shown = family;
      label.textContent = t(`tools.family.${family}`);
      row.setAttribute('aria-label', label.textContent);
      buttons = FORM_FAMILIES[family].map((id) => [id, h('button', { type: 'button', class: 'chip', onclick: () => goTo({ mode: 'tools', toolsTab: 'models', formId: id }) }, t(`tools.form.${id}`))]);
      row.replaceChildren(...buttons.map(([, b]) => b));
    }
    for (const [id, b] of buttons) b.setAttribute('aria-pressed', String(id === state.formId));
  });
  return el;
}

/** A template may suggest the theme that suits it: one tap to apply, never forced. */
const wantedTheme = () => (KIT_THEME.form === state.formId && KIT_THEME.universe) || getForm(state.formId).suggest;
function suggestion() {
  const text = h('span', { class: 'nudge-text' });
  const apply = h('button', { type: 'button', class: 'btn', onclick: () => update(universePatch(wantedTheme())) }, t('tools.models.suggest.apply'));
  const el = h('div', { class: 'nudge' }, icon('sparkles'), text, apply);
  onSync(() => {
    const wanted = wantedTheme();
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
    // A hint may depend on the fields (null: this choice makes no set, nothing to say).
    const given = isSet(state.formId) && FORMS[state.formId].set.hint;
    const hint = typeof given === 'function' ? given((key) => formValue(state, state.formId, key)) : given;
    el.hidden = !isSet(state.formId) || hint === null;
    if (el.hidden) return;
    const [cols, rows] = SHEET_CELLS[state.format] || [1, 1];
    const cards = formCount(state);
    const tip = t(hint ? `tools.set.hint.${hint}` : 'tools.set.hint');
    // Cards that each fill a sheet (a front and its back side), sheets of cut-outs (the stones): only the sheets are counted.
    const sheets = plural(Math.ceil(cards / (cols * rows)), 'tools.set.sheets');
    if (printFill(state) === 'each') el.textContent = `${plural(cards, 'tools.set.sheets')}. ${tip}`;
    else el.textContent = FORMS[state.formId].set.pages ? `${sheets}. ${tip}` : `${plural(cards, 'tools.set.cards')} · ${sheets}. ${tip}`;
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
      // A long list of drawings (the scene poster) scrolls instead of taking the whole panel.
      row.classList.toggle('chips-scroll', drawings && list.length > 24);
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
        ...editableFields(getForm(id)).map((key) => {
          const input = getForm(id).choices?.[key] ? choiceInput(id, key) : fieldInput(id, key);
          return getForm(id).onlyIf?.[key] ? showIf(input, () => fieldShown(state, id, key)) : input;
        }),
        getForm(id).fieldsHint ? h('p', { class: 'hint' }, getForm(id).fieldsHint()) : null,
        reroll(id),
      ),
      () => state.formId === id,
    );
  return showIf(
    h(
      'div',
      { class: 'tool-panel' },
      familyChips(),
      suggestion(),
      ...FORM_IDS.map(fieldsOf),
      setInfo(),
      h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => resetForm(state.formId) }, icon('rotate-ccw'), t('tools.models.reset'))),
      h('p', { class: 'hint' }, t('invite.privacy')),
    ),
    tab('models'),
  );
}

/** Calendar reminders (in the idea box since 02/12): each evening, the idea of the night. */
export function remindersPanel() {
  const result = h('p', { class: 'hint' });
  const add = () => {
    const url = `${location.origin}${location.pathname}`;
    const ics = remindersIcs({ hour: state.reminderHour, arrival: state.arrival, departure: state.departure, title: t('tools.reminders.title'), description: t('tools.reminders.description'), url });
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
    () => state.mode === 'ideas' && state.ideasTab === 'reminders',
  );
}

/** The templates' fields (the document picker is above, see docCard). */
export function toolsContent() {
  return h('div', { class: 'box' }, modelsPanel());
}
