// Ready-made templates with fields (toolbox, "Modèles" tab): the Doctor Elf's
// prescription and labels (bag, notebook, gift…). Fields -> text blocks for the
// layout engine, like the invitations. The fields may hold a child's first name,
// so they are never saved (memory only); an untouched field shows its example.
import { FORM_EXAMPLES } from './toolbox-fr.js';
import { renderTemplate } from './templates.js';
import { keepNumbersTogether } from './invitation.js';

// elves: signed by the elves and speaking to the children (names, signature and
// "one child / several children" apply). start: format, orientation and "fill the
// sheet" the first time the template is opened (every format stays available;
// a template then keeps its own look, see looks.js). suggest: the universe that
// suits the template, offered as a one-tap suggestion, never forced (a template
// without one takes the look in use, so every universe works). style: size ratio
// and space before each field (in lines of the base size). centered / right:
// fields that ignore the chosen alignment.
export const FORMS = {
  ordonnance: {
    fields: ['title', 'office', 'patient', 'diagnosis', 'treatment', 'closing'],
    multiline: ['diagnosis', 'treatment'],
    elves: true,
    suggest: 'medecin',
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    style: { title: [1.15, 0], office: [0.6, 0.05], patient: [0.75, 0.6], diagnosis: [0.75, 0.45], treatment: [0.75, 0.45], closing: [0.65, 0.45] },
    centered: ['title', 'office'],
  },
  etiquette: {
    fields: ['top', 'name', 'bottom'],
    multiline: [],
    elves: false,
    start: { format: 'etiquette', orientation: 'landscape', fillSheet: true },
    style: { top: [0.6, 0], name: [1.5, 0.1], bottom: [0.55, 0.25] },
    centered: ['top', 'name', 'bottom'],
  },
  retablissement: {
    fields: ['title', 'to', 'message', 'from'],
    multiline: ['message'],
    elves: false,
    suggest: 'retablissement',
    start: { format: 'a5', orientation: 'portrait', fillSheet: false },
    style: { title: [1.25, 0], to: [0.8, 0.45], message: [0.8, 0.45], from: [0.7, 0.55] },
    centered: ['title', 'to'],
    right: ['from'],
  },
};
export const FORM_IDS = Object.keys(FORMS);

export const getForm = (id) => FORMS[id] || FORMS.ordonnance;

/** Value shown for a field: what the parent typed, or the example with the right forms. */
export function formValue(state, id, key) {
  const typed = state.forms?.[id]?.[key];
  if (typeof typed === 'string') return typed;
  return renderTemplate(FORM_EXAMPLES[id]?.[key] || '', { signers: Math.max(1, state.signers.length), recipients: state.recipients });
}

// A short last word ("appartient à") stays with the word before it, never alone on a line.
const glueLastWord = (p) => p.replace(/[ \t]+(\S{1,2})$/u, ' $1');

/** Text blocks of the current template (`prepare`: uppercase, font substitutions). */
export function formBlocks(state, { prepare = (s) => s, signature = [], align = 'center' } = {}) {
  const id = FORMS[state.formId] ? state.formId : 'ordonnance';
  const form = FORMS[id];
  const blocks = [];
  for (const key of form.fields) {
    const text = keepNumbersTogether(formValue(state, id, key).trim());
    if (!text) continue;
    const [scale, gapBefore] = form.style[key];
    const paragraphs = prepare(text).split(/\r?\n/).map((p) => glueLastWord(p.trim()));
    const fixed = form.centered.includes(key) ? 'center' : (form.right || []).includes(key) ? 'right' : null;
    blocks.push({ paragraphs, scale, gapBefore, align: fixed || align });
  }
  if (form.elves && signature.length) blocks.push({ units: signature, scale: 0.65, align: 'right', gapBefore: 0.5, signature: true });
  return blocks;
}
