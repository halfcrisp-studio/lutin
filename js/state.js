// App state, kept in the browser between visits (never sent anywhere).
import { loadJSON, saveJSON } from './storage.js';
import { t } from './i18n.js';
import { PALETTES } from './palettes.js';
import { DECOR_SETS, FRAME_STYLES, PLACEMENTS } from './decor.js';
import { FORMATS } from './formats.js';
import { OCCASIONS, exampleInvitation } from './invitation.js';
import { UNIVERSES, universePatch } from './universes.js';
import { FORM_IDS, getForm } from './forms.js';
import { IDEAS_TABS, TOOLS_TABS } from './toolbox.js';
import { SLOTS, pickLook, slotOf, splitLook, startLook } from './looks.js';

export { slotOf };
export const SIZE_MIN_PT = 8;
export const SIZE_MAX_PT = 300;
export const MAX_COLLECTION = 40;

export const MODES = ['note', 'invite', 'ideas', 'tools'];
export const PANELS = ['content', 'theme', 'style', 'decor', 'format'];

export const DEFAULTS = {
  ...startLook('note'), // the look of the document in use (theme, text style, sheet layout)
  mode: 'note', // 'note' (message from the elves), 'invite' (party invitation), 'ideas' (idea box) or 'tools' (toolbox)
  panel: 'content', // tab under the preview: content, theme, style, decor or format (not saved)
  occasion: 'anniversaire', // kind of party for invitations
  looks: {}, // looks of the other documents (see looks.js): { invite: {...}, etiquette: {...} }
  // Idea box
  ideasTab: 'tonight',
  ideaId: null,
  ideaFilters: { time: 'all', mess: 'all', mat: 'all' },
  hideDone: false,
  doneIdeas: [],
  sosId: null,
  // Toolbox
  toolsTab: 'letters',
  letterId: 'arrivee',
  formId: 'ordonnance', // template of the "Modèles" tab (its fields are never saved)
  recipients: 2, // 1 child or several (forms of the ready-made messages)
  reminderHour: 21,
  // The family's elves; the ones in `signers` sign today's note, in that order.
  collection: ['Lutin Farceur', 'Biscotte'],
  signers: ['Lutin Farceur'],
  showSignature: true,
  text: null, // null = example message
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
  // The idea of the night and SOS moved from the toolbox to the idea box.
  if (s.toolsTab === 'idea' || s.toolsTab === 'sos') {
    s.ideasTab = s.toolsTab === 'sos' ? 'sos' : 'tonight';
    if (s.mode === 'tools') s.mode = 'ideas';
    s.toolsTab = 'letters';
  }
  return s;
}

/** The look settings (theme, text style, sheet layout), each checked. */
function sanitizeLook(s) {
  const d = DEFAULTS;
  return {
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
    singleColor: isColor(s.singleColor) ? s.singleColor : d.singleColor,
    customColors: Array.isArray(s.customColors) && s.customColors.some(isColor) ? s.customColors.filter(isColor).slice(0, 5) : [...d.customColors],
    colorMode: oneOf(s.colorMode, ['letter', 'word'], d.colorMode),
    seed: num(s.seed, 0, 1e9, d.seed),
    outline: !!s.outline,
    uppercase: !!s.uppercase,
    handmade: s.handmade !== false,
    format: oneOf(s.format, FORMATS, d.format),
    orientation: oneOf(s.orientation, ['portrait', 'landscape'], d.orientation),
    fillSheet: typeof s.fillSheet === 'boolean' ? s.fillSheet : s.copies === 2,
    autoSize: s.autoSize !== false,
    sizePt: num(s.sizePt, SIZE_MIN_PT, SIZE_MAX_PT, d.sizePt),
    lineHeight: num(s.lineHeight, 0.9, 2.2, d.lineHeight),
    align: oneOf(s.align, ['center', 'left'], d.align),
  };
}

function sanitize(s) {
  const d = DEFAULTS;
  const f = s.ideaFilters && typeof s.ideaFilters === 'object' ? s.ideaFilters : {};
  const collection = (names(s.collection) || d.collection).slice(0, MAX_COLLECTION);
  const signers = (names(s.signers) || d.signers).filter((n) => collection.includes(n));
  const looks = {};
  if (s.looks && typeof s.looks === 'object') {
    for (const slot of SLOTS) {
      if (s.looks[slot] && typeof s.looks[slot] === 'object') looks[slot] = sanitizeLook({ ...startLook(slot, d), ...s.looks[slot] });
    }
  }
  return {
    ...sanitizeLook(s),
    looks,
    mode: oneOf(s.mode, MODES, d.mode),
    panel: oneOf(s.panel, PANELS, d.panel),
    occasion: oneOf(s.occasion, OCCASIONS, d.occasion),
    ideasTab: oneOf(s.ideasTab, IDEAS_TABS, d.ideasTab),
    toolsTab: oneOf(s.toolsTab, TOOLS_TABS, d.toolsTab),
    formId: oneOf(s.formId, FORM_IDS, d.formId),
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
    collection,
    signers,
    showSignature: s.showSignature !== false,
    text: typeof s.text === 'string' ? s.text : null,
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

/**
 * Apply a patch. When it moves to another kind of document (a note, an invitation,
 * a template), the look of the one we leave is kept and the look of the new one is
 * restored, or started the first time. Look settings in the patch apply last, to
 * the document we end up on.
 */
export function update(patch) {
  const before = slotOf(state);
  const lookBefore = pickLook(state);
  const [lookPatch, rest] = splitLook(patch);
  Object.assign(state, rest);
  const slot = slotOf(state);
  if (slot !== before) {
    const looks = { ...state.looks, [before]: lookBefore };
    const next = looks[slot] || startLook(slot, state);
    delete looks[slot];
    state.looks = looks;
    Object.assign(state, next);
  }
  Object.assign(state, lookPatch);
  for (const fn of listeners) fn(state, patch);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => saveJSON('state', { ...state, invitation: undefined, forms: undefined, panel: undefined }), 300);
}

/** Does the sheet carry the elves' signature (names section, "one child / several")? */
export function usesElves(s = state) {
  if (s.mode === 'invite') return false;
  if (s.mode === 'tools') {
    if (s.toolsTab === 'reminders') return false;
    if (s.toolsTab === 'models') return !!getForm(s.formId).elves;
  }
  return true;
}

/** Switch between the elves' note, the invitation and the two boxes. */
export function setMode(mode) {
  if (mode !== state.mode && MODES.includes(mode)) update({ mode });
}

/** Back to the settings of the universe in use (font, colors, frame, decorations). */
export function resetTheme() {
  update(universePatch(state.universe));
}

/** The universe in use becomes the theme of every kind of document. */
export function applyThemeEverywhere() {
  const patch = universePatch(state.universe);
  const here = slotOf(state);
  const looks = { ...state.looks };
  for (const slot of SLOTS) if (slot !== here) looks[slot] = { ...(looks[slot] || startLook(slot, state)), ...patch };
  update({ looks, ...patch });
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
