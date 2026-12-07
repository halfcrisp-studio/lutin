// App state, kept in the browser between visits (never sent anywhere).
import { loadJSON, saveJSON } from './storage.js';
import { setTextValues, t } from './i18n.js';
import { PALETTES } from './palettes.js';
import { DECOR_SETS, FRAME_STYLES, PLACEMENTS } from './decor.js';
import { ALL_FORMATS, localFormat } from './formats.js';
import { OCCASIONS, OCCASION_THEME, exampleInvitation } from './invitation.js';
import { UNIVERSES, universePatch } from './universes.js';
import { FORM_IDS, getForm } from './forms.js';
import { IDEAS_TABS, MATERIALS, TOOLS_TABS } from './toolbox.js';
import { DEFAULT_ARRIVAL, DEPARTURES, FIRST_ARRIVAL, LAST_ARRIVAL, LAST_NIGHT, LATEST_NIGHT, isDayKey, nightCount } from './season.js';
import { SLOTS, pickLook, slotOf, splitLook, startLook } from './looks.js';

export { slotOf };
export const SIZE_MIN_PT = 8;
export const SIZE_MAX_PT = 300;
export const MAX_COLLECTION = 40;
export const MAX_MY_IDEAS = 60;

// Not saved: first names and addresses (invitation, template fields), what is open,
// which card of a set is shown, the idea search.
const MEMORY_ONLY = ['invitation', 'forms', 'panel', 'card', 'ideaQuery'];
export const MAX_HISTORY = 100; // a whole season of notes and templates

export const MODES = ['note', 'invite', 'ideas', 'tools'];
export const PANELS = ['content', 'theme', 'style', 'decor', 'format'];

export const DEFAULTS = {
  ...startLook('note'), // the look of the document in use (theme, text style, sheet layout)
  mode: 'note', // 'note' (message from the elves), 'invite' (party invitation), 'ideas' (idea box) or 'tools' (toolbox)
  panel: 'content', // tab under the preview: content, theme, style, decor or format (not saved)
  occasion: 'petitdej', // what the elves invite the children to (invitations)
  looks: {}, // looks of the other documents (see looks.js): { invite: {...}, etiquette: {...} }
  card: 0, // which card of a set (coupons, place cards, treasure hunt) the preview shows (not saved)
  notePhoto: false, // the elf's photo on the notes
  noteQr: false, // the magic QR code on the notes (the message opens on a phone)
  // Idea box
  ideasTab: 'tonight',
  ideaId: null,
  ideaQuery: '', // search in the ideas (not saved)
  ideaFilters: { time: 'all', mess: 'all', mat: 'all' },
  hideDone: false,
  favOnly: false,
  doneIdeas: [],
  favIdeas: [], // ideas marked with a heart
  myIdeas: [], // ideas written by the family
  sosId: null,
  albumNight: null, // the night shown in the album tab, by its day (null: last night)
  albumNotes: {}, // a short legend per night, by its day (see season.js): { 12: 'He was in the fridge!' }
  plan: {}, // day of the night (see season.js) -> idea
  planNight: null, // the night shown in the plan, by its day
  arrival: DEFAULT_ARRIVAL, // the day the elf arrives (1 = 1 December, 0 or less = end of November)
  departure: LAST_NIGHT, // the elf leaves on the night of the 24th, or on the morning of the 25th (25)
  season: new Date().getFullYear(), // the year of the December the plan and the album belong to
  seasons: {}, // past seasons put aside: { 2025: { arrival, plan, albumNotes, doneIdeas, shopDone } }
  seasonAsked: null, // the year the new season was last offered (asked once a year)
  smartPlan: true, // week nights get quick ideas
  shopDone: [], // items ticked in the shopping list
  keepHistory: true, // remember the texts that are printed or saved, to find them again (can be turned off)
  history: [], // [{ id, at, title, payload }] newest first (see share.js)
  // Toolbox
  toolsTab: 'letters',
  letterId: 'arrivee',
  formId: 'ordonnance', // template of the "Modèles" tab (its fields are never saved)
  recipients: 2, // 1 child or several (forms of the ready-made messages)
  reminderHour: 21,
  // The family's elves; the ones in `signers` sign today's note, in that order.
  collection: [t('default.elf1'), t('default.elf2')],
  signers: [t('default.elf1')],
  showSignature: true,
  text: null, // null = example message
  noteTitle: '', // a title above the message (empty: none)
};

const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const num = (v, min, max, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d);
const names = (v) => (Array.isArray(v) ? [...new Set(v.filter((n) => typeof n === 'string' && n.trim()))] : null);
const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const strings = (v, max) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === 'string' && x))].slice(0, max) : []);

/** The family's own ideas: only well-formed ones are kept. */
export function sanitizeMyIdeas(v) {
  if (!Array.isArray(v)) return [];
  return v
    .filter((i) => i && typeof i === 'object' && typeof i.id === 'string' && i.id.startsWith('my-') && text(i.title, 80).trim())
    .slice(0, MAX_MY_IDEAS)
    .map((i) => ({
      id: i.id.slice(0, 40),
      title: text(i.title, 80),
      how: text(i.how, 400),
      msg: text(i.msg, 500),
      time: oneOf(i.time, [2, 10, 30], 10),
      mess: oneOf(i.mess, [0, 1, 2], 0),
      mat: oneOf(i.mat, MATERIALS, 'rien'),
      sos: !!i.sos,
      needs: strings(i.needs, 12).map((n) => n.slice(0, 60)),
      mine: true,
    }));
}

/** The plan: day of the night -> idea id, only for the days a night can have (see season.js). */
export function sanitizePlan(v) {
  const plan = {};
  if (v && typeof v === 'object') for (let d = FIRST_ARRIVAL; d <= LATEST_NIGHT; d++) if (typeof v[d] === 'string' && v[d]) plan[d] = v[d].slice(0, 40);
  return plan;
}
/** A short legend per night of the album, by the day of the night. */
function sanitizeAlbumNotes(v) {
  const notes = {};
  if (v && typeof v === 'object') for (let d = FIRST_ARRIVAL; d <= LATEST_NIGHT; d++) if (typeof v[d] === 'string' && v[d].trim()) notes[d] = v[d].replace(/\s+/g, ' ').trim().slice(0, 80);
  return notes;
}
const isArrival = (v) => Number.isInteger(v) && v >= FIRST_ARRIVAL && v <= LAST_ARRIVAL;
const isYear = (v) => Number.isInteger(v) && v >= 2000 && v <= 2200;
const dayOrNull = (v) => (isDayKey(v) ? v : null);

/** What belongs to one season (kept aside when the next one starts), each part checked. */
export function sanitizeSeasonData(v) {
  const d = v && typeof v === 'object' ? v : {};
  return {
    arrival: isArrival(d.arrival) ? d.arrival : DEFAULT_ARRIVAL,
    plan: sanitizePlan(d.plan),
    albumNotes: sanitizeAlbumNotes(d.albumNotes),
    doneIdeas: Array.isArray(d.doneIdeas) ? d.doneIdeas.filter((x) => typeof x === 'string').slice(0, 200) : [],
    shopDone: strings(d.shopDone, 300),
  };
}
/** Past seasons by year, at most 30 of them. */
function sanitizeSeasons(v) {
  const out = {};
  if (v && typeof v === 'object') {
    for (const key of Object.keys(v).sort().slice(-30)) if (isYear(Number(key)) && String(Number(key)) === key) out[key] = sanitizeSeasonData(v[key]);
  }
  return out;
}
const isColor = (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);

/** Older saves had `names` (signers) and starred favorites: they become the collection. */
// The seasons came in December 2026, the app's first December: a save made before them belongs to it.
const FIRST_SEASON = 2026;

function migrate(s, saved) {
  if (!('season' in saved)) s.season = Math.min(FIRST_SEASON, new Date().getFullYear());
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
export function sanitizeLook(s) {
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
    format: oneOf(localFormat(s.format), ALL_FORMATS, d.format),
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
    favOnly: !!s.favOnly,
    doneIdeas: Array.isArray(s.doneIdeas) ? s.doneIdeas.filter((x) => typeof x === 'string').slice(0, 200) : [],
    favIdeas: strings(s.favIdeas, 200),
    myIdeas: sanitizeMyIdeas(s.myIdeas),
    ideaQuery: '',
    card: 0,
    notePhoto: !!s.notePhoto,
    noteQr: !!s.noteQr,
    plan: sanitizePlan(s.plan),
    planNight: dayOrNull(s.planNight),
    arrival: isArrival(s.arrival) ? s.arrival : DEFAULT_ARRIVAL,
    departure: DEPARTURES.includes(s.departure) ? s.departure : LAST_NIGHT,
    season: isYear(s.season) ? s.season : d.season,
    seasons: sanitizeSeasons(s.seasons),
    seasonAsked: isYear(s.seasonAsked) ? s.seasonAsked : null,
    smartPlan: s.smartPlan !== false,
    shopDone: strings(s.shopDone, 300),
    keepHistory: s.keepHistory !== false,
    history: Array.isArray(s.history)
      ? s.history
          .filter((e) => e && typeof e === 'object' && typeof e.id === 'string' && typeof e.at === 'string' && e.payload && typeof e.payload === 'object')
          .slice(0, MAX_HISTORY)
          .map((e) => ({ id: e.id.slice(0, 40), at: e.at.slice(0, 40), title: text(e.title, 80), payload: e.payload }))
      : [],
    albumNight: dayOrNull(s.albumNight),
    albumNotes: sanitizeAlbumNotes(s.albumNotes),
    sosId: typeof s.sosId === 'string' ? s.sosId : null,
    letterId: typeof s.letterId === 'string' ? s.letterId : d.letterId,
    recipients: s.recipients === 1 ? 1 : 2,
    reminderHour: oneOf(s.reminderHour, [20, 21, 22], d.reminderHour),
    collection,
    signers,
    showSignature: s.showSignature !== false,
    text: typeof s.text === 'string' ? s.text : null,
    noteTitle: text(s.noteTitle, 80),
  };
}

const saved = loadJSON('state', null);
const usable = saved && typeof saved === 'object' && !Array.isArray(saved);
export const state = sanitize(usable ? migrate({ ...DEFAULTS, ...saved }, saved) : DEFAULTS);
// Invitation and template fields (first name, age, date, address…) are never
// saved: memory only.
state.invitation = exampleInvitation(state.occasion, inviteCounts());
state.forms = {};
// The texts may say how many nights the elf stays ("Plan des {nights} soirs").
const textValues = () => setTextValues({ nights: nightCount(state) });
textValues();

/** The message actually shown: the example until the user types their own. */
export function messageText() {
  return state.text === null ? t('message.example') : state.text;
}

const listeners = new Set();
let saveTimer = 0;

let frozen = false;
/** No more saving (the page is about to reload with a restored backup). */
export function stopSaving() {
  frozen = true;
  clearTimeout(saveTimer);
  saveTimer = 0;
}

/** Save right away (also used when a whole season was just put aside). */
export function saveNow() {
  clearTimeout(saveTimer);
  saveTimer = 0;
  if (frozen) return;
  saveJSON('state', Object.fromEntries(Object.entries(state).filter(([k]) => !MEMORY_ONLY.includes(k))));
}

// The save waits a moment (typing); a change made just before the page goes away
// (a tap on the language button, a closed tab, an app sent to the background) is kept too.
addEventListener('pagehide', () => saveTimer && saveNow());
document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && saveTimer && saveNow());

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
    // A document opened for the first time starts from its usual look; one with none of its own
    // (labels, signs) borrows the look of the elves' notes, not of the document just left.
    const next = looks[slot] || startLook(slot, { ...state, ...(before === 'note' ? lookBefore : looks.note || lookBefore) });
    delete looks[slot];
    state.looks = looks;
    Object.assign(state, next);
  }
  Object.assign(state, lookPatch);
  if ('arrival' in patch || 'departure' in patch) textValues();
  for (const fn of listeners) fn(state, patch);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 300);
}

/** Does the sheet carry the elves' signature (names section)? */
export function usesElves(s = state) {
  if (s.mode === 'ideas' && s.ideasTab === 'album') return false;
  if (s.mode === 'tools') {
    if (s.toolsTab === 'reminders') return false;
    if (s.toolsTab === 'models') return !!getForm(s.formId).elves;
  }
  return true;
}

/** Does the text have forms "one child / several children" ("Le mot s'adresse à")? */
export function usesRecipients(s = state) {
  if (s.mode === 'invite') return true;
  if (s.mode === 'ideas') return s.ideasTab !== 'album';
  if (s.mode !== 'tools') return false;
  if (s.toolsTab === 'letters') return true;
  return s.toolsTab === 'models' && !!getForm(s.formId).kids;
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

/** Several fields of a template at once (a preset). */
export function setFormFields(id, values) {
  update({ forms: { ...state.forms, [id]: { ...(state.forms[id] || {}), ...values } } });
}

/** Back to the examples of a template. */
export function resetForm(id) {
  update({ forms: { ...state.forms, [id]: {} } });
}

/** How many elves sign and children are invited (for the examples of the invitations). */
function inviteCounts(s = state) {
  return { signers: Math.max(1, s.signers.length), recipients: s.recipients };
}

/**
 * Pick what the elves invite the children to: its theme is applied, and every example
 * field follows unless the parent already wrote their own.
 */
export function setOccasion(occasion) {
  if (occasion === state.occasion || !OCCASIONS.includes(occasion)) return;
  const before = exampleInvitation(state.occasion, inviteCounts());
  const after = exampleInvitation(occasion, inviteCounts());
  const invitation = { ...state.invitation };
  for (const k of Object.keys(after)) if (invitation[k] === before[k]) invitation[k] = after[k];
  update({ occasion, invitation, ...universePatch(OCCASION_THEME[occasion]) });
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
