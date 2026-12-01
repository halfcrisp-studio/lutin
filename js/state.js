// App state, kept in the browser between visits (never sent anywhere).
import { loadJSON, saveJSON } from './storage.js';
import { t } from './i18n.js';
import { PALETTES } from './palettes.js';
import { DECOR_SETS, FRAME_STYLES, PLACEMENTS } from './decor.js';
import { FORMATS_BY_MODE } from './formats.js';
import { OCCASIONS, exampleInvitation } from './invitation.js';
import { UNIVERSES, getUniverse, universePatch } from './universes.js';
import { FORM_IDS, getForm } from './forms.js';

export const SIZE_MIN_PT = 8;
export const SIZE_MAX_PT = 300;
export const MAX_COLLECTION = 40;

export const DEFAULTS = {
  ...universePatch('lutins'),
  mode: 'note', // 'note' (message from the elves), 'invite' (party invitation) or 'tools' (elf toolbox)
  occasion: 'anniversaire', // kind of party for invitations
  // Elf toolbox
  toolsTab: 'idea',
  ideaId: null,
  ideaFilters: { time: 'all', mess: 'all', mat: 'all' },
  hideDone: false,
  doneIdeas: [],
  sosId: null,
  letterId: 'arrivee',
  formId: 'ordonnance', // template of the "Modèles" tab (its fields are never saved)
  recipients: 2, // 1 child or several (forms of the ready-made messages)
  reminderHour: 21,
  // The family's elves; the ones in `signers` sign today's note, in that order.
  collection: ['Lutin Farceur', 'Biscotte'],
  signers: ['Lutin Farceur'],
  showSignature: true,
  text: null, // null = example message
  singleColor: '#C62828',
  customColors: ['#C62828', '#1B5E20', '#1565C0'],
  colorMode: 'letter',
  seed: 7,
  outline: false,
  uppercase: false,
  handmade: true,
  format: 'a4',
  orientation: 'portrait',
  fillSheet: false, // A5 / A6: one copy in every cell of the A4 sheet
  autoSize: true,
  sizePt: 48,
  lineHeight: 1.2,
  align: 'center',
};

const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const num = (v, min, max, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d);
const names = (v) => (Array.isArray(v) ? [...new Set(v.filter((n) => typeof n === 'string' && n.trim()))] : null);
const isColor = (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);

/** Older saves had `names` (signers) and starred favorites: they become the collection. */
function migrate(s) {
  if (!Array.isArray(s.collection) && Array.isArray(s.names)) {
    const favs = loadJSON('favorites', []);
    s.collection = [...s.names, ...(Array.isArray(favs) ? favs : [])];
    s.signers = s.names;
  }
  return s;
}

function sanitize(s) {
  const d = DEFAULTS;
  const mode = oneOf(s.mode, ['note', 'invite', 'tools'], d.mode);
  const toolsTab = oneOf(s.toolsTab, ['idea', 'sos', 'letters', 'models', 'reminders'], d.toolsTab);
  const formId = oneOf(s.formId, FORM_IDS, d.formId);
  const formats = FORMATS_BY_MODE[formatKind({ mode, toolsTab, formId })];
  const f = s.ideaFilters && typeof s.ideaFilters === 'object' ? s.ideaFilters : {};
  const collection = (names(s.collection) || d.collection).slice(0, MAX_COLLECTION);
  const signers = (names(s.signers) || d.signers).filter((n) => collection.includes(n));
  return {
    mode,
    occasion: oneOf(s.occasion, OCCASIONS, d.occasion),
    toolsTab,
    formId,
    ideaId: typeof s.ideaId === 'string' ? s.ideaId : null,
    ideaFilters: {
      time: oneOf(f.time, ['all', '2', '10', '30'], 'all'),
      mess: oneOf(f.mess, ['all', '0', '1'], 'all'),
      mat: typeof f.mat === 'string' ? f.mat : 'all',
    },
    hideDone: !!s.hideDone,
    doneIdeas: Array.isArray(s.doneIdeas) ? s.doneIdeas.filter((x) => typeof x === 'string').slice(0, 200) : [],
    sosId: typeof s.sosId === 'string' ? s.sosId : null,
    letterId: typeof s.letterId === 'string' ? s.letterId : d.letterId,
    recipients: s.recipients === 1 ? 1 : 2,
    reminderHour: oneOf(s.reminderHour, [20, 21, 22], d.reminderHour),
    universe: oneOf(s.universe, UNIVERSES.map((u) => u.id), d.universe),
    paletteId: oneOf(s.paletteId, PALETTES.map((p) => p.id), d.paletteId),
    fontId: typeof s.fontId === 'string' ? s.fontId : d.fontId,
    weight: typeof s.weight === 'number' ? s.weight : null,
    decor: s.decor !== false,
    decorSet: oneOf(s.decorSet, DECOR_SETS.map((x) => x.id), d.decorSet),
    decorPlacement: oneOf(s.decorPlacement, PLACEMENTS, d.decorPlacement),
    frame: !!s.frame,
    frameStyle: oneOf(s.frameStyle, FRAME_STYLES, d.frameStyle),
    frameColor: s.frameColor === 'auto' || isColor(s.frameColor) ? s.frameColor : d.frameColor,
    collection,
    signers,
    showSignature: s.showSignature !== false,
    text: typeof s.text === 'string' ? s.text : null,
    singleColor: isColor(s.singleColor) ? s.singleColor : d.singleColor,
    customColors: Array.isArray(s.customColors) && s.customColors.some(isColor) ? s.customColors.filter(isColor).slice(0, 5) : d.customColors,
    colorMode: oneOf(s.colorMode, ['letter', 'word'], d.colorMode),
    seed: num(s.seed, 0, 1e9, d.seed),
    outline: !!s.outline,
    uppercase: !!s.uppercase,
    handmade: s.handmade !== false,
    format: oneOf(s.format, formats, formats[0]),
    orientation: oneOf(s.orientation, ['portrait', 'landscape'], d.orientation),
    fillSheet: typeof s.fillSheet === 'boolean' ? s.fillSheet : s.copies === 2,
    autoSize: s.autoSize !== false,
    sizePt: num(s.sizePt, SIZE_MIN_PT, SIZE_MAX_PT, d.sizePt),
    lineHeight: num(s.lineHeight, 0.9, 2.2, d.lineHeight),
    align: oneOf(s.align, ['center', 'left'], d.align),
  };
}

const saved = loadJSON('state', null);
const usable = saved && typeof saved === 'object' && !Array.isArray(saved);
export const state = sanitize(usable ? migrate({ ...DEFAULTS, ...saved }) : DEFAULTS);
// Invitation and template fields (first name, age, date, address…) are never
// saved: memory only.
state.invitation = exampleInvitation(state.occasion);
state.forms = {};

/** The message actually shown: the example until the user types their own. */
export function messageText() {
  return state.text === null ? t('message.example') : state.text;
}

const listeners = new Set();
let saveTimer = 0;

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function update(patch) {
  const kindBefore = formatKind(state);
  Object.assign(state, patch);
  const kind = formatKind(state);
  if (kind !== kindBefore) {
    const sheet = sheetDefaults(kindBefore, kind);
    Object.assign(state, sheet);
    patch = { ...patch, ...sheet };
  }
  for (const fn of listeners) fn(state, patch);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => saveJSON('state', { ...state, invitation: undefined, forms: undefined }), 300);
}

/** Which list of formats applies: notes, invitations, toolbox, or labels (a toolbox template). */
export function formatKind(s = state) {
  if (s.mode === 'tools' && s.toolsTab === 'models' && getForm(s.formId).sheet) return getForm(s.formId).sheet;
  return s.mode;
}

/** Does the sheet carry the elves' signature (names section, "one child / several")? */
export function usesElves(s = state) {
  if (s.mode === 'invite') return false;
  return !(s.mode === 'tools' && s.toolsTab === 'models' && !getForm(s.formId).elves);
}

/** Format, orientation and "fill the sheet" when moving to another kind of sheet. */
function sheetDefaults(from, to) {
  const out = {};
  if (to === 'invite') Object.assign(out, { format: 'a6', fillSheet: true });
  else if (to === 'label') Object.assign(out, { format: 'etiquette', fillSheet: true, orientation: 'landscape' });
  else if (to === 'card') Object.assign(out, { format: 'a5', fillSheet: false });
  else {
    // The invitation's A6 card and the labels do not follow into the notes.
    const fromCard = from === 'label' || (from === 'invite' && state.format === 'a6');
    if (fromCard || !FORMATS_BY_MODE[to].includes(state.format)) out.format = 'a4';
    out.fillSheet = false;
  }
  if (from === 'label') out.orientation = 'portrait';
  return out;
}

/** Switch between the elves' note, the invitation and the toolbox, with sensible defaults. */
export function setMode(mode) {
  if (mode === state.mode) return;
  const patch = { mode };
  if (mode === 'invite') {
    if (getUniverse(state.universe).group === 'noel') Object.assign(patch, universePatch(state.occasion));
  } else if (OCCASIONS.includes(state.universe)) {
    Object.assign(patch, universePatch('lutins'));
  }
  update(patch);
}

/** A field of a toolbox template ("Modèles"); kept in memory only. */
export function setFormField(id, key, value) {
  update({ forms: { ...state.forms, [id]: { ...(state.forms[id] || {}), [key]: value } } });
}

/** Back to the examples of a template. */
export function resetForm(id) {
  update({ forms: { ...state.forms, [id]: {} } });
}

/**
 * Pick the kind of party: its style is applied, and the example title and
 * message follow unless the parent already wrote their own.
 */
export function setOccasion(occasion) {
  if (occasion === state.occasion || !OCCASIONS.includes(occasion)) return;
  const before = exampleInvitation(state.occasion);
  const after = exampleInvitation(occasion);
  const invitation = { ...state.invitation };
  for (const k of ['title', 'message']) if (invitation[k] === before[k]) invitation[k] = after[k];
  update({ occasion, invitation, ...universePatch(occasion) });
}

export function setInvitationField(key, value) {
  update({ invitation: { ...state.invitation, [key]: value } });
}

// ---- Collection of elves ----

export function addElf(name) {
  const n = String(name).replace(/\s+/g, ' ').trim();
  if (!n) return;
  const collection = state.collection.includes(n) ? state.collection : [...state.collection, n].slice(0, MAX_COLLECTION);
  // A newly added elf signs right away (one more tap removes it).
  const signers = state.signers.includes(n) || !collection.includes(n) ? state.signers : [...state.signers, n];
  update({ collection, signers });
}

/** Tap on an elf: signs or stops signing (signature order = order of taps). */
export function toggleSigner(name) {
  const signers = state.signers.includes(name) ? state.signers.filter((n) => n !== name) : [...state.signers, name];
  update({ signers });
}

export function removeElf(name) {
  update({ collection: state.collection.filter((n) => n !== name), signers: state.signers.filter((n) => n !== name) });
}
