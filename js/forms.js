// Ready-made templates with fields (toolbox, "Modèles" tab): printable papers for the
// elf season (arrival ticket, adoption certificate, wanted poster, signs, coupons,
// diploma), for Christmas (letters, menu, place cards), games (treasure hunt), lists
// (the plan and the shopping list) and everyday use (prescription, labels, get-well
// card), games (treasure hunt, secret message, colouring page), party (banner of letters)
// and the album of the nights (poster, memory cards). Fields -> text blocks for the
// layout engine, like the invitations. The fields may hold a child's first name, so they
// are never saved (memory only); an untouched field shows its example.
import { FORM_EXAMPLES } from './content.js';
import { locale, t } from './i18n.js';
import { renderTemplate } from './templates.js';
import { keepNumbersTogether } from './invitation.js';
import { nightDate, planIdea, planText, seasonYear, shoppingText, tonight } from './plan.js';
import { getDecorSet } from './decor.js';
import { formatNames } from './signature.js';
import { CODE_MODES, encode, hasKey, keyPairs } from './cipher.js';
import { NIGHT_COUNT, albumKey, albumNights } from './album.js';

// Each template (see the entries below):
//  group: where it sits in the catalog · fields: what the parent fills, in the order of
//  the sheet; "~photo" is room for the elf's photo and "~rules:N" N writing lines to fill
//  in by hand (not fields) · multiline: fields with several lines · elves: signed by the
//  elves, with the forms "one elf / several" · kids: forms "one child / several" ·
//  start: format, orientation and "fill the sheet" (and any other look setting, such as
//  outline letters) the first time it is opened (every format stays available; a template
//  then keeps its own look, see looks.js) · suggest:
//  the universe that suits it, offered in one tap, never forced (without one, a template
//  takes the look in use, so every universe works) · style: size ratio and space before
//  each field (in lines of the base size) · centered / left / right: fields that ignore
//  the chosen alignment · icons: a small drawing in front of a field · photo: how big the
//  picture is (share of the height, width / height) · set: a sheet of different cards,
//  one per line of a field (coupons, place cards, treasure hunt clues); its cards(values,
//  { state, prepare }) may also use the app (the album) · dynamic: fields whose example is
//  computed from the app (the plan, the shopping list) · choices: fields picked from a
//  list instead of typed (a list, or a function of the state) · "~art" a big line
//  drawing to colour in (art: { field, share }) · "~grid" the photos of the 24 nights
//  (grid: { share }) · mirror: the whole card drawn as in a mirror.
export const FORM_GROUPS = ['lutin', 'scene', 'noel', 'fete', 'jeux', 'plans', 'pratique'];

const MAX_CARDS = 48;
const clean = (text) => keepNumbersTogether(String(text).trim());
const lines = (text) => String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, MAX_CARDS);
// A short last word ("appartient à") stays with the word before it, never alone on a line.
const glueLastWord = (p) => p.replace(/[ \t]+(\S{1,2})$/u, ' $1');
const para = (text, scale, extra = {}) => ({ paragraphs: String(text).split(/\r?\n/).map((l) => glueLastWord(l.trim())), scale, align: 'center', ...extra });
const filled = (block) => block.paragraphs.some(Boolean);
// One card per visible character of a banner ("JOYEUX NOËL": ten cards, the space makes none).
const letters = (text) => Array.from(String(text).normalize('NFC')).filter((c) => !/\s/.test(c)).slice(0, MAX_CARDS);
// A little card's line "Name : detail" (or "Name: detail"): the name big, the detail small under it.
const splitLabel = (line) => {
  const m = String(line).match(/^(.+?)\s*:\s+(.+)$/u);
  return m ? [m[1], m[2]] : [line, ''];
};
// The title of the album papers: the elves' names when there are some.
const albumTitle = (state) => (state.signers.length ? t('tools.form.album.title.names', { names: formatNames(state.signers, t('signature.and')) }) : '');
const nightLabel = (n) => t('plan.night.date', { n, date: nightDate(n).toLocaleDateString(locale, { day: 'numeric', month: 'long' }) });

export const FORMS = {
  billet: {
    group: 'lutin',
    fields: ['title', '~photo', 'route', 'passenger', 'date', 'mission', 'baggage'],
    multiline: ['mission'],
    elves: true,
    kids: true,
    suggest: 'perenoel',
    start: { format: 'a5', orientation: 'portrait', fillSheet: false },
    photo: { share: 0.26, ratio: 0.8 },
    style: { title: [1.2, 0], '~photo': [0, 0.35], route: [0.7, 0.3], passenger: [0.85, 0.55], date: [0.85, 0.2], mission: [0.7, 0.55], baggage: [0.6, 0.45] },
    centered: ['title', 'route', 'passenger', 'date', 'mission', 'baggage'],
  },
  adoption: {
    group: 'lutin',
    fields: ['title', 'office', '~photo', 'text', 'elf', 'promises', 'closing'],
    multiline: ['text', 'promises'],
    elves: true,
    kids: true,
    suggest: 'perenoel',
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    photo: { share: 0.26, ratio: 0.8 },
    style: { title: [1.15, 0], office: [0.55, 0.05], '~photo': [0, 0.4], text: [0.7, 0.5], elf: [0.9, 0.5], promises: [0.65, 0.5], closing: [0.55, 0.5] },
    centered: ['title', 'office', 'text', 'elf', 'closing'],
  },
  recherche: {
    group: 'lutin',
    fields: ['title', 'subtitle', '~photo', 'elf', 'seen', 'traits', 'reward', 'warning'],
    multiline: ['traits', 'warning'],
    elves: false,
    kids: false,
    suggest: 'police',
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    photo: { share: 0.34, ratio: 0.8 },
    style: { title: [1.5, 0], subtitle: [0.7, 0.05], '~photo': [0, 0.35], elf: [0.95, 0.4], seen: [0.6, 0.4], traits: [0.6, 0.25], reward: [0.7, 0.45], warning: [0.55, 0.5] },
    centered: ['title', 'subtitle', 'elf', 'seen', 'traits', 'reward', 'warning'],
  },
  panneau: {
    group: 'lutin',
    fields: ['text', 'sub'],
    multiline: [],
    elves: false,
    kids: false,
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    style: { text: [1.5, 0], sub: [0.55, 0.3] },
    centered: ['text', 'sub'],
  },
  bons: {
    group: 'lutin',
    fields: ['title', 'lead', 'items', 'closing'],
    multiline: ['items'],
    elves: true,
    kids: false,
    start: { format: 'etiquette', orientation: 'landscape', fillSheet: false },
    style: {},
    centered: ['title', 'lead', 'items', 'closing'],
    set: {
      field: 'items',
      sigScale: 0.4,
      cards: (v) => lines(v.items).map((item) => [para(v.title, 0.5), para(v.lead, 0.5, { gapBefore: 0.2 }), para(item, 1, { gapBefore: 0.15 }), para(v.closing, 0.4, { gapBefore: 0.3 })].filter(filled)),
    },
  },
  diplome: {
    group: 'lutin',
    fields: ['title', 'subtitle', 'to', 'text', 'date'],
    multiline: ['text'],
    elves: true,
    kids: true,
    suggest: 'perenoel',
    start: { format: 'a4', orientation: 'landscape', fillSheet: false },
    style: { title: [1.6, 0], subtitle: [0.7, 0.05], to: [0.85, 0.7], text: [0.65, 0.5], date: [0.55, 0.6] },
    centered: ['title', 'subtitle', 'to', 'text', 'date'],
  },
  ordonnance: {
    group: 'lutin',
    fields: ['title', 'office', 'patient', 'diagnosis', 'treatment', 'closing'],
    multiline: ['diagnosis', 'treatment'],
    elves: true,
    kids: true,
    suggest: 'medecin',
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    style: { title: [1.15, 0], office: [0.6, 0.05], patient: [0.75, 0.6], diagnosis: [0.75, 0.45], treatment: [0.75, 0.45], closing: [0.65, 0.45] },
    centered: ['title', 'office'],
  },
  // Elf scenes (poop museum, floor is lava, spa…): the poster of the scene, and its little
  // cards (museum labels, tickets, North Pole bills). The ideas of the idea box link to them.
  affiche: {
    group: 'scene',
    fields: ['title', 'sub', 'details', 'bottom'],
    multiline: ['details'],
    elves: true,
    kids: false,
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    style: { title: [1.5, 0], sub: [0.7, 0.1], details: [0.62, 0.6], bottom: [0.55, 0.6] },
    centered: ['title', 'sub', 'details', 'bottom'],
  },
  cartons: {
    group: 'scene',
    fields: ['top', 'items', 'bottom'],
    multiline: ['items'],
    elves: false,
    kids: false,
    start: { format: 'etiquette', orientation: 'landscape', fillSheet: false },
    style: {},
    centered: ['top', 'items', 'bottom'],
    set: {
      field: 'items',
      hint: 'cartons',
      cards: (v) =>
        lines(v.items).map((item) => {
          const [name, detail] = splitLabel(item);
          return [para(v.top, 0.45), para(name, 0.95, { gapBefore: 0.15 }), para(detail, 0.5, { gapBefore: 0.15 }), para(v.bottom, 0.4, { gapBefore: 0.25 })].filter(filled);
        }),
    },
  },
  lettrepn: {
    group: 'noel',
    fields: ['title', 'hello', '~rules:9', 'bye', '~rules:2'],
    multiline: [],
    elves: false,
    kids: false,
    suggest: 'perenoel',
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    style: { title: [1.2, 0], hello: [0.8, 0.5], '~rules': [0.85, 0.15], bye: [0.8, 0.5] },
    centered: ['title'],
    left: ['hello', 'bye'],
  },
  listenoel: {
    group: 'noel',
    fields: ['title', 'subtitle', 'want', '~rules:6', 'give', '~rules:3'],
    multiline: [],
    elves: false,
    kids: false,
    suggest: 'perenoel',
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    style: { title: [1.2, 0], subtitle: [0.6, 0.05], want: [0.8, 0.6], '~rules': [0.85, 0.1], give: [0.8, 0.6] },
    centered: ['title', 'subtitle'],
    left: ['want', 'give'],
  },
  reponsepn: {
    group: 'noel',
    fields: ['header', 'hello', 'body', 'closing', 'signer', 'ps'],
    multiline: ['body'],
    elves: false,
    kids: true,
    suggest: 'perenoel',
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    style: { header: [0.6, 0], hello: [0.9, 0.8], body: [0.8, 0.5], closing: [0.8, 0.8], signer: [1, 0.2], ps: [0.6, 0.9] },
    centered: ['header'],
    left: ['hello', 'body', 'closing', 'ps'],
    right: ['signer'],
  },
  menu: {
    group: 'noel',
    fields: ['title', 'subtitle', 'starter', 'main', 'dessert', 'drinks'],
    multiline: [],
    elves: false,
    kids: false,
    suggest: 'perenoel',
    start: { format: 'a5', orientation: 'portrait', fillSheet: false },
    style: { title: [1.3, 0], subtitle: [0.6, 0.1], starter: [0.8, 0.9], main: [0.8, 0.45], dessert: [0.8, 0.45], drinks: [0.7, 0.8] },
    centered: ['title', 'subtitle', 'starter', 'main', 'dessert', 'drinks'],
  },
  marqueplace: {
    group: 'noel',
    fields: ['top', 'names'],
    multiline: ['names'],
    elves: false,
    kids: false,
    suggest: 'perenoel',
    start: { format: 'etiquette', orientation: 'landscape', fillSheet: false },
    style: {},
    centered: ['top', 'names'],
    set: { field: 'names', cards: (v) => lines(v.names).map((name) => [para(v.top, 0.5), para(name, 1.4, { gapBefore: 0.15 })].filter(filled)) },
  },
  chasse: {
    group: 'jeux',
    fields: ['title', 'step', 'clues', 'final'],
    multiline: ['clues', 'final'],
    elves: false,
    kids: false,
    start: { format: 'a6', orientation: 'portrait', fillSheet: false },
    style: {},
    centered: ['title', 'step', 'clues', 'final'],
    set: {
      field: 'clues',
      cards: (v) => {
        const cards = lines(v.clues).map((clue, i) => [para(v.title, 0.5), para(`${v.step}${i + 1}`, 0.9, { gapBefore: 0.25 }), para(clue, 0.75, { gapBefore: 0.45 })].filter(filled));
        if (v.final.trim()) cards.push([para(v.title, 0.5), para(v.final, 0.95, { gapBefore: 0.6 })].filter(filled));
        return cards;
      },
    },
  },
  code: {
    group: 'jeux',
    fields: ['mode', 'title', 'message', 'hint'],
    choices: { mode: CODE_MODES },
    multiline: ['message', 'hint'],
    elves: true,
    kids: true,
    start: { format: 'a5', orientation: 'portrait', fillSheet: false },
    style: {},
    centered: ['title', 'message', 'hint'],
    dynamic: { hint: (state) => t(`tools.form.code.hint.${formValue(state, 'code', 'mode')}`) },
    mirror: (state) => formValue(state, 'code', 'mode') === 'mirror',
    set: {
      hint: 'code',
      sigScale: 0.5,
      cards: (v, { prepare }) => {
        const cards = [[para(v.title, 0.7), para(encode(v.message, v.mode), 1, { gapBefore: 0.5 }), para(v.hint, 0.5, { gapBefore: 0.7 })].filter(filled)];
        if (hasKey(v.mode)) cards.push([para(prepare(t('tools.form.code.key.title')), 0.8), para(keyPairs(v.mode).join(' '), 0.85, { gapBefore: 0.5 }), para(prepare(t('tools.form.code.key.how')), 0.5, { gapBefore: 0.6 })]);
        return cards;
      },
    },
  },
  coloriage: {
    group: 'jeux',
    fields: ['drawing', 'title', '~art', 'hint'],
    choices: { drawing: (state) => getDecorSet(state.decorSet).icons },
    multiline: ['hint'],
    elves: true,
    kids: false,
    start: { format: 'a4', orientation: 'portrait', fillSheet: false, outline: true, decor: false },
    art: { field: 'drawing', share: 0.66 },
    style: { title: [1.1, 0], '~art': [0, 0.5], hint: [0.6, 0.6] },
    centered: ['title', 'hint'],
  },
  banderole: {
    group: 'fete',
    fields: ['text'],
    multiline: [],
    elves: false,
    kids: false,
    start: { format: 'a6', orientation: 'portrait', fillSheet: false },
    style: {},
    centered: ['text'],
    set: { hint: 'letters', cards: (v) => letters(v.text).map((c) => [para(c, 3.4)]) },
  },
  album: {
    group: 'plans',
    fields: ['title', 'subtitle', '~grid'],
    multiline: [],
    elves: false,
    kids: false,
    suggest: 'lutins',
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    grid: { share: 0.8 },
    style: { title: [1.15, 0], subtitle: [0.6, 0.1], '~grid': [0, 0.6] },
    centered: ['title', 'subtitle'],
    dynamic: { title: albumTitle, subtitle: () => t('tools.form.album.subtitle.year', { year: seasonYear() }) },
  },
  souvenirs: {
    group: 'plans',
    fields: ['title'],
    multiline: [],
    elves: false,
    kids: false,
    suggest: 'lutins',
    start: { format: 'a6', orientation: 'portrait', fillSheet: false },
    style: {},
    centered: ['title'],
    dynamic: { title: albumTitle },
    set: {
      hint: 'album',
      cards: (v, { state, prepare }) => {
        const nights = albumNights();
        if (!nights.length) return [[para(v.title, 0.6), { photo: { share: 0.5, ratio: 1 }, gapBefore: 0.4 }, para(prepare(t('album.cards.empty')), 0.6, { gapBefore: 0.4 })]];
        return nights.map((n) => {
          const caption = (state.albumNotes?.[n] || planIdea(state, n)?.title || '').trim();
          return [
            para(v.title, 0.45),
            { photo: { share: 0.56, ratio: 1, key: albumKey(n) }, gapBefore: 0.3 },
            para(prepare(nightLabel(n)), 0.8, { gapBefore: 0.35 }),
            caption ? para(prepare(clean(caption)), 0.6, { gapBefore: 0.2 }) : null,
          ].filter((b) => b && (!b.paragraphs || filled(b)));
        });
      },
    },
  },
  plan: {
    group: 'plans',
    fields: ['title', 'list'],
    multiline: ['list'],
    elves: false,
    kids: false,
    suggest: 'lutins',
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    style: { title: [1.2, 0], list: [0.7, 0.5] },
    centered: ['title'],
    left: ['list'],
    dynamic: { list: (state) => (Object.keys(state.plan || {}).length ? planText(state) : '') },
  },
  courses: {
    group: 'plans',
    fields: ['title', 'list'],
    multiline: ['list'],
    elves: false,
    kids: false,
    suggest: 'lutins',
    start: { format: 'a5', orientation: 'portrait', fillSheet: false },
    style: { title: [1.2, 0], list: [0.75, 0.5] },
    centered: ['title'],
    left: ['list'],
    dynamic: { list: (state) => shoppingText(state, tonight()) },
  },
  etiquette: {
    group: 'pratique',
    fields: ['top', 'name', 'bottom'],
    multiline: [],
    elves: false,
    kids: false,
    start: { format: 'etiquette', orientation: 'landscape', fillSheet: true },
    style: { top: [0.6, 0], name: [1.5, 0.1], bottom: [0.55, 0.25] },
    centered: ['top', 'name', 'bottom'],
  },
  retablissement: {
    group: 'pratique',
    fields: ['title', 'to', 'message', 'from'],
    multiline: ['message'],
    elves: false,
    kids: false,
    suggest: 'retablissement',
    start: { format: 'a5', orientation: 'portrait', fillSheet: false },
    style: { title: [1.25, 0], to: [0.8, 0.45], message: [0.8, 0.45], from: [0.7, 0.55] },
    centered: ['title', 'to'],
    right: ['from'],
  },
};
export const FORM_IDS = Object.keys(FORMS);

export const getForm = (id) => FORMS[id] || FORMS.ordonnance;

/** The fields the parent can change (the photo and the writing lines are not fields). */
export const editableFields = (form) => form.fields.filter((key) => !key.startsWith('~'));

/** The options of a field picked from a list (a fixed list, or one that depends on the state), or null. */
export function choiceList(id, key, state) {
  const source = FORMS[id]?.choices?.[key];
  return typeof source === 'function' ? source(state) : source || null;
}

/** Value shown for a field: what the parent typed, the computed one (plan…), or the example with the right forms. */
export function formValue(state, id, key) {
  const typed = state.forms?.[id]?.[key];
  let value;
  if (typeof typed === 'string') value = typed;
  else {
    const computed = FORMS[id]?.dynamic?.[key]?.(state);
    value = computed || renderTemplate(FORM_EXAMPLES[id]?.[key] || '', { signers: Math.max(1, state.signers.length), recipients: state.recipients });
  }
  // A choice is always one of the options (a link or an old value may bring anything).
  const options = choiceList(id, key, state);
  return options ? (options.includes(value) ? value : options[0]) : value;
}

function formId(state) {
  return FORMS[state.formId] ? state.formId : 'ordonnance';
}

/** The cards of a set (one block list each); `prepare`: uppercase, font substitutions. */
function setCards(state, form, id, prepare, signature) {
  const values = {};
  for (const key of editableFields(form)) values[key] = form.choices?.[key] ? formValue(state, id, key) : prepare(clean(formValue(state, id, key)));
  const cards = form.set.cards(values, { state, prepare });
  if (form.elves && signature.length) for (const card of cards) card.push({ units: signature, scale: form.set.sigScale ?? 0.6, align: 'right', gapBefore: 0.3, signature: true });
  return cards;
}

/** How many cards the template makes: 1, or one per line of a set. */
export function formCount(state) {
  const id = formId(state);
  const form = FORMS[id];
  return form.set ? Math.max(1, setCards(state, form, id, (s) => s, []).length) : 1;
}

export const isSet = (id) => !!FORMS[id]?.set;

/** Is the whole card drawn as in a mirror (a secret message written in mirror writing)? */
export function formMirror(state) {
  const id = formId(state);
  return !!FORMS[id].mirror?.(state);
}

/** Text blocks of the current template (and of the card `state.card` for a set). */
export function formBlocks(state, { prepare = (s) => s, signature = [], align = 'center' } = {}) {
  const id = formId(state);
  const form = FORMS[id];
  if (form.set) {
    const cards = setCards(state, form, id, prepare, signature);
    const index = Math.min(Math.max(0, state.card || 0), Math.max(0, cards.length - 1));
    return cards[index] || [];
  }
  const blocks = [];
  for (const key of form.fields) {
    if (form.choices?.[key]) continue; // a choice changes how the card is made, it is not written on it
    if (key === '~photo') {
      blocks.push({ photo: form.photo, gapBefore: form.style['~photo']?.[1] ?? 0.3 });
      continue;
    }
    if (key === '~art') {
      blocks.push({ photo: { share: form.art.share, ratio: 1, art: formValue(state, id, form.art.field) }, gapBefore: form.style['~art']?.[1] ?? 0.4 });
      continue;
    }
    if (key === '~grid') {
      // The photos of the 24 nights as a grid of cells a little wider than tall: 4 x 6 on a portrait sheet, 6 x 4 on a landscape one.
      const cols = state.orientation === 'landscape' ? 6 : 4;
      const rows = NIGHT_COUNT / cols;
      const cell = 1.2; // width / height of a cell
      const items = Array.from({ length: NIGHT_COUNT }, (_, i) => ({ night: i + 1, key: albumKey(i + 1) }));
      blocks.push({ photo: { share: form.grid.share, ratio: (cols * cell) / rows, grid: { cols, rows, cell, items } }, gapBefore: form.style['~grid']?.[1] ?? 0.5 });
      continue;
    }
    if (key.startsWith('~rules')) {
      const [scale, gapBefore] = form.style['~rules'] || [0.85, 0.15];
      blocks.push({ rules: Number(key.split(':')[1]) || 1, scale, gapBefore });
      continue;
    }
    const text = clean(formValue(state, id, key));
    if (!text) continue;
    const [scale, gapBefore] = form.style[key];
    const paragraphs = prepare(text).split(/\r?\n/).map((p) => glueLastWord(p.trim()));
    const fixed = (form.centered || []).includes(key) ? 'center' : (form.right || []).includes(key) ? 'right' : (form.left || []).includes(key) ? 'left' : null;
    blocks.push({ paragraphs, scale, gapBefore, align: fixed || align, icon: form.icons?.[key] });
  }
  if (form.elves && signature.length) blocks.push({ units: signature, scale: 0.65, align: 'right', gapBefore: 0.5, signature: true });
  return blocks;
}
