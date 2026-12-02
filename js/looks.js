// A look = theme + text style + sheet layout. Each kind of document ("slot": a
// note, an invitation, a prescription, labels, a get-well card…) keeps its own
// look. Moving from one to another restores the look it had, so tuning the elves'
// notes is never lost by making an invitation; the first time, a document starts
// from its usual look. Every universe and every format works for every slot.
import { OCCASION_THEME } from './invitation.js';
import { FORMS, FORM_IDS } from './forms.js';
import { universePatch } from './universes.js';
import { localFormat } from './formats.js';

export const SLOTS = ['note', 'invite', ...FORM_IDS];

export const THEME_KEYS = ['universe', 'paletteId', 'fontId', 'weight', 'decor', 'decorSet', 'decorPlacement', 'frame', 'frameStyle', 'frameColor'];
export const STYLE_KEYS = ['singleColor', 'customColors', 'colorMode', 'seed', 'outline', 'uppercase', 'handmade'];
export const LAYOUT_KEYS = ['format', 'orientation', 'fillSheet', 'autoSize', 'sizePt', 'lineHeight', 'align'];
export const LOOK_KEYS = [...THEME_KEYS, ...STYLE_KEYS, ...LAYOUT_KEYS];
const LOOK_SET = new Set(LOOK_KEYS);

export const STYLE_DEFAULTS = {
  singleColor: '#C62828',
  customColors: ['#C62828', '#1B5E20', '#1565C0'],
  colorMode: 'letter',
  seed: 7,
  outline: false,
  uppercase: false,
  handmade: true,
};
export const LAYOUT_DEFAULTS = { format: localFormat('a4'), orientation: 'portrait', fillSheet: false, autoSize: true, sizePt: 48, lineHeight: 1.2, align: 'center' };

/** The look settings of a state (arrays are copied). */
export function pickLook(s) {
  const out = {};
  for (const k of LOOK_KEYS) out[k] = Array.isArray(s[k]) ? [...s[k]] : s[k];
  return out;
}

/** Split a patch into its look settings and the rest. */
export function splitLook(patch) {
  const look = {};
  const rest = {};
  for (const [k, v] of Object.entries(patch)) (LOOK_SET.has(k) ? look : rest)[k] = v;
  return [look, rest];
}

/** Which document is being made: it owns the look. Ideas and letters are notes too. */
export function slotOf(s) {
  if (s.mode === 'invite') return 'invite';
  if (s.mode === 'ideas' && s.ideasTab === 'album') return 'album'; // the poster of the nights
  if (s.mode === 'tools' && s.toolsTab === 'models') return FORMS[s.formId] ? s.formId : 'ordonnance';
  return 'note';
}

/**
 * The look a document starts from the first time it is opened. `s` is the state in
 * use, with the look settings of the elves' notes: the party's kind gives the
 * invitation its universe, and a template without a suggested universe (labels,
 * signs) takes that look of the notes.
 */
export function startLook(slot, s = {}) {
  const base = { ...STYLE_DEFAULTS, customColors: [...STYLE_DEFAULTS.customColors], ...LAYOUT_DEFAULTS };
  if (slot === 'invite') return { ...base, ...universePatch(OCCASION_THEME[s.occasion] || 'lutins'), format: localFormat('a5'), fillSheet: false };
  const form = FORMS[slot];
  if (!form) return { ...base, ...universePatch('lutins') };
  const theme = form.suggest ? { ...base, ...universePatch(form.suggest) } : pickLook({ ...base, ...s });
  return { ...theme, ...LAYOUT_DEFAULTS, ...form.start, format: localFormat(form.start.format) };
}
