// Ready-made templates with fields (toolbox, "Modèles" tab): printable papers for the
// elf season (arrival ticket, adoption certificate, wanted poster, signs, coupons,
// diploma), for Christmas (letters, menu, place cards), games (treasure hunt), lists
// (the plan and the shopping list) and everyday use (prescription, labels, get-well
// card). Fields -> text blocks for the layout engine, like the invitations. The fields
// may hold a child's first name, so they are never saved (memory only); an untouched
// field shows its example.
import { FORM_EXAMPLES } from './content.js';
import { renderTemplate } from './templates.js';
import { keepNumbersTogether } from './invitation.js';
import { planText, shoppingText, tonight } from './plan.js';

// Each template (see the entries below):
//  group: where it sits in the catalog · fields: what the parent fills, in the order of
//  the sheet; "~photo" is room for the elf's photo and "~rules:N" N writing lines to fill
//  in by hand (not fields) · multiline: fields with several lines · elves: signed by the
//  elves, with the forms "one elf / several" · kids: forms "one child / several" ·
//  start: format, orientation and "fill the sheet" the first time it is opened (every
//  format stays available; a template then keeps its own look, see looks.js) · suggest:
//  the universe that suits it, offered in one tap, never forced (without one, a template
//  takes the look in use, so every universe works) · style: size ratio and space before
//  each field (in lines of the base size) · centered / left / right: fields that ignore
//  the chosen alignment · icons: a small drawing in front of a field · photo: how big the
//  picture is (share of the height, width / height) · set: a sheet of different cards,
//  one per line of a field (coupons, place cards, treasure hunt clues) · dynamic: fields
//  whose example is computed from the app (the plan, the shopping list).
export const FORM_GROUPS = ['lutin', 'noel', 'jeux', 'plans', 'pratique'];

const MAX_CARDS = 48;
const clean = (text) => keepNumbersTogether(String(text).trim());
const lines = (text) => String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, MAX_CARDS);
// A short last word ("appartient à") stays with the word before it, never alone on a line.
const glueLastWord = (p) => p.replace(/[ \t]+(\S{1,2})$/u, ' $1');
const para = (text, scale, extra = {}) => ({ paragraphs: String(text).split(/\r?\n/).map((l) => glueLastWord(l.trim())), scale, align: 'center', ...extra });
const filled = (block) => block.paragraphs.some(Boolean);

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

/** Value shown for a field: what the parent typed, the computed one (plan…), or the example with the right forms. */
export function formValue(state, id, key) {
  const typed = state.forms?.[id]?.[key];
  if (typeof typed === 'string') return typed;
  const computed = FORMS[id]?.dynamic?.[key]?.(state);
  if (computed) return computed;
  return renderTemplate(FORM_EXAMPLES[id]?.[key] || '', { signers: Math.max(1, state.signers.length), recipients: state.recipients });
}

function formId(state) {
  return FORMS[state.formId] ? state.formId : 'ordonnance';
}

/** The cards of a set (one block list each); `prepare`: uppercase, font substitutions. */
function setCards(state, form, id, prepare, signature) {
  const values = {};
  for (const key of editableFields(form)) values[key] = prepare(clean(formValue(state, id, key)));
  const cards = form.set.cards(values);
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
    if (key === '~photo') {
      blocks.push({ photo: form.photo, gapBefore: form.style['~photo']?.[1] ?? 0.3 });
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
