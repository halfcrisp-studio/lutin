// Key logic checks, run in a browser: open dev/tests.html (the page prints ALL OK or the failures).
import { layoutText, tokenize } from '../js/layout.js';
import { formatNames, signatureUnits } from '../js/signature.js';
import { PALETTES, linesOf } from '../js/palettes.js';
import { colorSequence, contrastWithWhite, ensureContrast } from '../js/color.js';
import { renderTemplate } from '../js/templates.js';
import { EXCUSES, FORM_EXAMPLES, FORM_PRESETS, IDEAS, LETTERS } from '../js/content.js';
import * as TOOLBOX_FR from '../js/toolbox-fr.js';
import * as TOOLBOX_EN from '../js/toolbox-en.js';
import { IDEAS_TABS, IDEA_THEMES, MATERIALS, TOOLS_TABS, filteredIdeas, fold, remindersIcs, searchIdeas } from '../js/toolbox.js';
import { fillPlan, otherIdeaFor, planText, shoppingList, shoppingText } from '../js/plan.js';
import { dayDate, dayKeyOf, hasSeasonData, newSeasonDue, nightCount, nightNumber, seasonDays, planDay, seasonInfo, swapPhotoKey, tonightDay } from '../js/season.js';
import { fillText } from '../js/i18n.js';
import { LOOK_KEYS, SLOTS, pickLook, slotOf, splitLook, startLook } from '../js/looks.js';
import { UNIVERSES, UNIVERSE_GROUPS, universePatch } from '../js/universes.js';
import { ALL_FORMATS, FORMATS, SHEET_CELLS, SHEET_FORMAT, SHEET_MM, localFormat, noteSizePx } from '../js/formats.js';
import { DECOR_GROUPS, DECOR_SETS } from '../js/decor.js';
import { FONTS, loadAllFonts } from '../js/fonts.js';
import { FORMS, FORM_FAMILIES, FORM_GROUPS, FORM_IDS, choiceList, editableFields, familyOf, fieldShown, formBlocks, formCount, formValue, isSet } from '../js/forms.js';
import { CODE_MODES, MORSE, atbashText, encode, hasKey, keyPairs, morseText, numberText, pigpenText, reverseWords, scrambleWord, scrambleWords, shiftText, vowelsEaten } from '../js/cipher.js';
import { E, N, S, W, gridWord, maze, mazeSize, wordSearch } from '../js/puzzles.js';
import { GLYPHS, pigpenId } from '../js/glyphs.js';
import { ICONS } from '../js/decor-icons.js';
import { inlineDrawing, wordParts } from '../js/layout.js';
import { bingoPool, rebusText } from '../js/forms.js';
import { ticketNumber, ticketSeat } from '../js/designs.js';
import { dataCodewords, formatBits, gfMul, qrMatrix, rsEncode, versionBits } from '../js/qr.js';
import { magicBase, magicModules, magicReady, onMagicReady } from '../js/magic.js';
import { planPatch } from '../js/planlink.js';
import { sanitizePlan, state as appState, update as appUpdate } from '../js/state.js';
import { pastSeasons, switchSeason } from '../js/season-archive.js';
import { idbKeys } from '../js/storage.js';
import { backupName } from '../js/backup.js';
import { albumImage, albumKey, albumNights, removeAlbumPhoto, setAlbumPhoto } from '../js/album.js';
import { fillsSheet, printFill, sceneState } from '../js/document.js';
import { getDecorSet } from '../js/decor.js';
import { OCCASIONS, OCCASION_THEME, exampleInvitation } from '../js/invitation.js';
import { DEFAULTS, MODES, PANELS, sanitizeLook, usesElves, usesRecipients } from '../js/state.js';
import { buildScene, drawScene } from '../js/render.js';
import fr from '../js/strings-fr.js';
import en from '../js/strings-en.js';
import { locale } from '../js/i18n.js';
import { slotState } from './slots.js';

const failures = [];
const check = (name, ok) => {
  if (!ok) failures.push(name);
};
// Everything below runs in the language of the page (dev/tests.html?lang=en for English).
const idea = (id) => IDEAS.find((i) => i.id === id);
const need = (id, k = 0) => idea(id).needs[k];

// Fake font: every character is 0.6 em wide.
const measure = (s) => [...s].length * 600;
const metrics = { ascent: 0.8, descent: 0.2 };
const base = { signature: [], measure, metrics, lineHeight: 1.2, align: 'center', fixedSize: null, minSize: 10, maxSize: 400 };

// Words are never split: every placed token is a whole input token.
const text = 'Coucou les enfants ! Cette nuit, nous avons préparé une petite surprise… Saurez-vous la trouver ?';
const tokens = tokenize(text);
check('punctuation glued to its word', tokens.includes('enfants !') && tokens.includes('trouver ?'));
for (const w of [300, 600, 1200, 2400]) {
  const r = layoutText({ ...base, paragraphs: [text], box: { x: 0, y: 0, w, h: 3000 } });
  const placed = r.lines.flatMap((l) => l.tokens.map((t) => t.text));
  check(`no split word (width ${w})`, placed.join('|') === tokens.join('|'));
  check(`fits the box (width ${w})`, r.fits && r.height <= 3000 + 0.01);
  check(`lines inside the box (width ${w})`, r.lines.every((l) => l.width <= w + 0.01));
}

// A word longer than the line makes the text smaller instead of being cut.
const long = layoutText({ ...base, paragraphs: ['Abracadabrantesque'], box: { x: 0, y: 0, w: 500, h: 3000 } });
check('long word shrinks the size', long.fits && long.lines.length === 1 && long.lines[0].width <= 500.01);

// Signature.
check('one name', formatNames(['Biscotte']) === 'Biscotte');
check('two names', formatNames(['Farceur', 'Biscotte']) === 'Farceur et Biscotte');
check('three names', formatNames(['A', 'B', 'C']) === 'A, B et C');
check('signature units', signatureUnits(['Lutin Farceur', 'Biscotte']).join('|') === 'Signé Lutin Farceur|et Biscotte');

// Colors.
// Pastel fills are light on purpose: their border (pastelLine) must reach the contrast.
for (const p of PALETTES) if (p.colors) (p.pastel ? linesOf(p) : p.colors).forEach((c, i) => check(`contrast ${p.id} ${p.colors[i]}`, contrastWithWhite(c) >= 3));
check('light color darkened', contrastWithWhite(ensureContrast('#ffee58')) >= 3);
const next = colorSequence(['#a00000', '#00a000', '#0000a0'], 42);
let prev = '';
let repeat = false;
for (let i = 0; i < 500; i++) {
  const c = next();
  if (c === prev) repeat = true;
  prev = c;
}
check('no color twice in a row', !repeat);

// Templates (future message bank).
check('template plural', renderTemplate("{s:j'ai|nous avons} un cadeau pour {d:toi|vous}", { signers: 2, recipients: 1 }) === 'nous avons un cadeau pour toi');

// Toolbox texts: every form (1 or several elves x 1 or several children) renders cleanly.
const formItems = Object.entries(FORM_EXAMPLES).flatMap(([id, f]) => Object.entries(f).map(([k, msg]) => ({ id: `${id}.${k}`, msg })));
for (const item of [...IDEAS, ...EXCUSES, ...LETTERS, ...formItems]) {
  for (const signers of [1, 2]) for (const recipients of [1, 2]) {
    const text = fillText(renderTemplate(item.msg, { signers, recipients }), { nights: 24 });
    if (/[{}|]/.test(text)) failures.push(`template ${item.id} s${signers} d${recipients}: ${text}`);
  }
}
const ics = remindersIcs({ hour: 21, now: new Date(2026, 10, 27), title: 'T', description: 'D' });
check('reminders from 1 December, 24 days', ics.count === 24 && ics.text.includes('DTSTART:20261201T210000') && ics.text.includes('COUNT=24'));
check('reminders from today in December', remindersIcs({ hour: 20, now: new Date(2026, 11, 10), title: 'T', description: 'D' }).count === 15);
const early = remindersIcs({ hour: 21, now: new Date(2026, 10, 20), arrival: -3, title: 'T', description: 'D' });
check('reminders from an arrival on 27 November (28 evenings), or from today once it has come', early.count === 28 && early.text.includes('DTSTART:20261127T210000') && remindersIcs({ hour: 21, now: new Date(2026, 10, 29), arrival: -3, title: 'T', description: 'D' }).count === 26);

// ---- One look per document (looks.js) ----
check('slots: note, invitation and every template', SLOTS.join() === ['note', 'invite', ...FORM_IDS].join());
check('slot of a note, idea box, letters, reminders', ['note', 'ideas'].every((m) => slotOf({ mode: m }) === 'note') && slotOf({ mode: 'tools', toolsTab: 'letters' }) === 'note' && slotOf({ mode: 'tools', toolsTab: 'reminders' }) === 'note');
check('slot of an invitation', slotOf({ mode: 'invite' }) === 'invite');
check('slot of each template', FORM_IDS.every((id) => slotOf({ mode: 'tools', toolsTab: 'models', formId: id }) === id));
for (const slot of SLOTS) check(`start look of ${slot} has every look setting`, LOOK_KEYS.every((k) => k in startLook(slot, { occasion: 'pyjama', universe: 'grognon' })));
check('invitation starts with the theme of what the elves invite to, one A5 card', (() => { const l = startLook('invite', { occasion: 'illuminations' }); return l.universe === 'neige' && l.format === localFormat('a5') && !l.fillSheet; })());
check('a template suggests only a theme that exists', FORM_IDS.every((id) => !FORMS[id].suggest || UNIVERSES.some((u) => u.id === FORMS[id].suggest)) && startLook('billet').universe === 'perenoel');
check('label adopts the look in use, as a landscape sheet of ten', (() => { const l = startLook('etiquette', { ...startLook('note'), ...universePatch('grognon') }); return l.universe === 'grognon' && l.format === localFormat('etiquette') && l.orientation === 'landscape'; })());
check('a look copy does not share its color list', (() => { const a = startLook('note'); const b = pickLook(a); b.customColors.push('#000000'); return a.customColors.length === 3; })());
check('patch split: look settings apart', (() => { const [look, rest] = splitLook({ mode: 'invite', fontId: 'chewy', format: 'a5' }); return look.fontId === 'chewy' && look.format === 'a5' && rest.mode === 'invite' && !('mode' in look); })());

// ---- Ideas, search, plan, shopping list ----
check('fold: accents and case do not matter', fold('Pâtes ÉTÉ') === 'pates ete');
check('every theme of a kit exists and belongs to an idea', Object.entries(IDEA_THEMES).every(([id, u]) => IDEAS.some((i) => i.id === id) && UNIVERSES.some((x) => x.id === u)));
check('every idea has its time, mess, material and needs', IDEAS.every((i) => [2, 10, 30].includes(i.time) && [0, 1, 2].includes(i.mess) && MATERIALS.includes(i.mat) && Array.isArray(i.needs)));
const ideaState = (extra = {}) => ({ plan: {}, doneIdeas: [], myIdeas: [], favIdeas: [], favOnly: false, hideDone: false, ideaQuery: '', ideaFilters: { time: 'all', mess: 'all', mat: 'all' }, signers: ['A'], recipients: 2, ...extra });
const WORDS = locale === 'en' ? { pasta: 'pasta', flour: 'flour' } : { pasta: 'pate', flour: 'farine' };
check('search finds by text without accents', searchIdeas(ideaState({ ideaQuery: WORDS.pasta })).some((i) => i.id === 'message-pates') && searchIdeas(ideaState({ ideaQuery: WORDS.flour })).length >= 2);
check('search narrows the list but not the filters', filteredIdeas(ideaState({ ideaQuery: 'zzzz' })).length === 0 && filteredIdeas(ideaState({ ideaQuery: 'zzzz' }), { search: false }).length === IDEAS.length);
check('favorites filter', filteredIdeas(ideaState({ favOnly: true, favIdeas: ['frigo'] })).map((i) => i.id).join() === 'frigo');
const mine = { id: 'my-1', title: 'Igloo de coussins au salon', how: 'Une tente', msg: 'Coucou', time: 10, mess: 0, mat: 'rien', needs: ['Lampe'], mine: true };
check('own ideas join the lists', filteredIdeas(ideaState({ myIdeas: [mine] })).length === IDEAS.length + 1 && searchIdeas(ideaState({ myIdeas: [mine], ideaQuery: 'coussins au salon' })).length === 1);

const seeded = (seed) => { let x = seed; return () => ((x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296); };
const filled = fillPlan(ideaState({ season: 2026 }), { rng: seeded(7), now: new Date(2026, 10, 30) });
check('plan: every night filled, each idea once', Object.keys(filled).length === 24 && new Set(Object.values(filled)).size === 24);
check('plan: week nights get quick tidy ideas when smart', Object.entries(filled).every(([n, id]) => { const d = dayDate({ season: 2026 }, Number(n)).getDay(); const idea = IDEAS.find((i) => i.id === id); return d === 0 || d === 6 || (idea.time <= 10 && idea.mess <= 1); }));
const partial = fillPlan(ideaState({ plan: { 15: 'frigo' }, doneIdeas: ['cereales'] }), { rng: seeded(3), now: new Date(2026, 11, 12) });
check('plan: starts tonight, keeps what is there, skips done ideas', !partial[11] && partial[12] && partial[15] === 'frigo' && !Object.values(partial).includes('cereales') && Object.keys(partial).length === 13, JSON.stringify(Object.keys(partial)));
check('plan: another idea is never one already planned', (() => { const st = ideaState({ plan: filled }); const id = otherIdeaFor(st, 5, seeded(1)); return id === null || (!Object.values(filled).includes(id)); })());
check('plan: the dates are those of the season\'s December, also after Christmas', dayDate({ season: 2026 }, 5).getDay() === 6 && dayDate({ season: 2026 }, 0).getDate() === 30 && dayDate({ season: 2026 }, 0).getMonth() === 10);
const planned = ideaState({ plan: { 3: 'bain-guimauves', 4: 'bataille-peluches', 5: 'ange-farine', 6: 'bonhomme-pq' }, doneIdeas: ['bain-guimauves'] });
const shop = shoppingList(planned, { from: 1 });
check('shopping: items of the nights to come, done nights left out', shop.some((x) => x.item === need('bain-guimauves') && x.count === 1) && shop.some((x) => x.item === need('ange-farine')) && !shop.some((x) => x.item === need('bain-guimauves') && x.count === 2));
check('shopping: nights already past are left out', !shoppingList(planned, { from: 6 }).some((x) => x.item === need('ange-farine')) && shoppingList(planned, { from: 6 }).length === 1);
check('shopping: the same item adds up', shoppingList(ideaState({ plan: { 1: 'bataille-peluches', 2: 'chocolat-chaud' } })).find((x) => x.item === need('bataille-peluches')).count === 2);
check('shopping text and plan text', shoppingText(ideaState({ plan: { 1: 'bataille-peluches', 2: 'chocolat-chaud' } })) === `- ${need('bataille-peluches')} (×2)` && planText(ideaState({ plan: { 2: 'frigo' } })).split('\n').length === 24 && planText(ideaState({ plan: { 2: 'frigo' } })).split('\n')[1] === `2. ${idea('frigo').title}`);


// ---- Writing lines, room for a photo, sets ----
const box = { x: 0, y: 0, w: 3000, h: 3000 };
const ruled = layoutText({ ...base, blocks: [{ paragraphs: ['Cher Père Noël,'], scale: 1 }, { rules: 5, scale: 0.8, gapBefore: 0.2 }], box });
const rules = ruled.lines.filter((l) => l.rule);
check('writing lines: five rules, below the text, inside the box', rules.length === 5 && rules.every((r) => r.x === 0 && r.width === 3000 && r.baseline > ruled.lines[0].baseline && r.baseline <= 3000) && ruled.fits);
check('writing lines are spaced evenly', rules.slice(1).every((r, i) => Math.abs(r.baseline - rules[i].baseline - (rules[1].baseline - rules[0].baseline)) < 0.01));
const withPhoto = layoutText({ ...base, blocks: [{ photo: { share: 0.3, ratio: 0.8 } }, { paragraphs: ['Le lutin'], scale: 1, gapBefore: 0.3 }], box });
const photoLine = withPhoto.lines.find((l) => l.photo);
check('photo room: a third of the box, text below it', photoLine && Math.abs(photoLine.photo.h - 900) < 0.01 && withPhoto.lines.find((l) => l.tokens.length).baseline > photoLine.top + photoLine.photo.h && withPhoto.fits);
const setState = (id, forms = {}) => ({ formId: id, forms, signers: ['A'], recipients: 2, plan: {}, card: 0, doneIdeas: [] });
check('sets: coupons, place cards, treasure hunt', isSet('bons') && isSet('marqueplace') && isSet('chasse') && !isSet('ordonnance') && formCount(setState('bons')) === 10 && formCount(setState('marqueplace')) === 4 && formCount(setState('chasse')) === 7);
check('sets: one card per line, a final card for the hunt', formCount(setState('chasse', { chasse: { clues: 'a\nb\nc', final: '' } })) === 3 && formCount(setState('chasse', { chasse: { clues: 'a\nb\nc', final: 'Bravo' } })) === 4 && formCount(setState('bons', { bons: { items: '' } })) === 1);
check('sets: each clue card has its own text and the right number, the last one is the treasure', (() => { const texts = (card) => buildScene(slotState('chasse', 'lutins', { card })).design.filter((it) => it.t === 'text').map((it) => it.text); const clues = FORM_EXAMPLES.chasse.clues.split('\n'); return texts(0).includes(`${FORM_EXAMPLES.chasse.step}1`) && texts(2).includes(`${FORM_EXAMPLES.chasse.step}3`) && texts(clues.length).join(' ').includes(FORM_EXAMPLES.chasse.final.split(' ')[0]); })());
check('sets: the treasure hunt carries no signature', !formBlocks(setState('chasse'), { signature: ['Signé A'] }).some((b) => b.signature));
check('popcorn bucket: one big net, two small ones or a giant one in two halves, the words on each front', (() => {
  const words = (forms, card = 0) => buildScene(slotState('seau', 'cinema', { forms, card })).design.filter((it) => it.t === 'text' && it.text === FORM_EXAMPLES.seau.text).length;
  const giant = { seau: { size: 'geant' } };
  return words({}) === 1 && words({ seau: { size: 'petit' } }) === 2 && formCount(setState('seau', giant)) === 2 && formCount(setState('seau')) === 1 && words(giant) === 1 && words(giant, 1) === 0;
})());
check('tickets: one template per kind of ticket, each drawn by its own design; the cinema ticket keeps cinema presets only', (() => {
  const ids = ['ticket', 'billettrain', 'billet', 'spectacle', 'ticketmanege', 'contravention'];
  return new Set(ids.map((id) => FORMS[id].design)).size === ids.length && ids.every((id) => buildScene(slotState(id, 'lutins')).design?.length > 10) && FORM_PRESETS.ticket.map((p) => p.id).join() === 'cinema,doudous,noel';
})());
check('templates that frame the elf photo offer to choose it', ['adoption', 'recherche', 'gazette'].every((id) => FORMS[id].photo));
check('templates: lines and photo are not fields', FORM_IDS.every((id) => editableFields(FORMS[id]).every((k) => !k.startsWith('~'))));
check('envelope: the outside (address, stamp box) and, with the decorated inside, a 2nd page with the word under the flap printed twice', (() => {
  const texts = (card) => buildScene(slotState('enveloppe', 'lutins', { card })).design.filter((it) => it.t === 'text').map((it) => it.text);
  return formCount(setState('enveloppe')) === 2 && formCount(setState('enveloppe', { enveloppe: { inside: 'no' } })) === 1 &&
    texts(0).includes(FORM_EXAMPLES.enveloppe.to.split('\n')[0]) && texts(0).includes((locale === 'en' ? en : fr)['design.envelope.stamp']) &&
    texts(1).filter((x) => x === FORM_EXAMPLES.enveloppe.note).length === 2;
})());
check('large envelope: always front and back, the FRAGILE stamp and the address on the front, the sender on the back; no lining choice', (() => {
  const forms = { enveloppe: { model: 'grand', inside: 'no' } };
  const texts = (card) => buildScene(slotState('enveloppe', 'lutins', { card, forms })).design.filter((it) => it.t === 'text').map((it) => it.text);
  const st = setState('enveloppe', forms);
  return formCount(st) === 2 && texts(0).includes('FRAGILE') && texts(0).includes(FORM_EXAMPLES.enveloppe.to.split('\n')[0]) && texts(1).includes((locale === 'en' ? en : fr)['design.envelope.from']) &&
    fieldShown(st, 'enveloppe', 'fragile') && !fieldShown(st, 'enveloppe', 'inside') && !fieldShown(st, 'enveloppe', 'note') && !fieldShown(setState('enveloppe'), 'enveloppe', 'fragile') && fieldShown(setState('enveloppe'), 'enveloppe', 'note');
})());
check('designs: the planner shows the idea of each night, the notepad what to buy, the banner one letter per pennant', (() => { const texts = (slot, extra) => buildScene(slotState(slot, 'lutins', extra)).design.filter((it) => it.t === 'text').map((it) => it.text).join(' '); const plan = { [tonightDay({})]: 'peche-evier' }; return texts('plan', { plan: { 1: 'frigo' } }).includes(idea('frigo').title.split(' ')[0]) && texts('courses', { plan }).includes(need('peche-evier')) && texts('banderole', { forms: { banderole: { text: 'AB C' } }, card: 2 }).includes('C') && formCount(setState('banderole', { banderole: { text: 'AB C' } })) === 3; })());

// ---- Secret messages, colouring page, letter banner, album of the nights ----
check('code: shift and atbash by the alphabet, with their keys that decode', (() => {
  const message = 'Rendez-vous à minuit près du sapin, j’ai une surprise !';
  return ['shift', 'atbash'].every((mode) => {
    const key = Object.fromEntries(keyPairs(mode).map((pair) => pair.split('=')));
    const back = [...encode(message, mode)].map((c) => key[c] || c).join('');
    return back === 'RENDEZ-VOUS A MINUIT PRES DU SAPIN, J’AI UNE SURPRISE !' && keyPairs(mode).length === 26;
  });
})());
check('code: accents are dropped, digits and marks stay', shiftText('Œuf 12 déjà !') === 'RHXI 12 GHMD !' && atbashText('Abc') === 'ZYX');
check('code: reverse writes each word backwards, marks stay', reverseWords('Coucou, toi ! j’ai 12') === 'uocuoC, iot ! j’ia 12');
check('code: scramble keeps the first and last letters and the letters, the same way every time', (() => {
  const w = scrambleWord('lutin');
  return w[0] === 'l' && w.at(-1) === 'n' && [...w].sort().join('') === [...'lutin'].sort().join('') && w !== 'lutin' && w === scrambleWord('lutin') && scrambleWord('abc') === 'abc' && scrambleWord('book') === 'book' && scrambleWords('un lutin !') === scrambleWords('un lutin !');
})());
check('code: the alphabets, numbers, Morse and the pirate code have a key card', CODE_MODES.every((m) => hasKey(m) === ['shift', 'atbash', 'numbers', 'morse', 'pigpen'].includes(m)) && CODE_MODES.length === 9);
const withForms = (id, forms, extra = {}) => ({ ...setState(id), forms, decorSet: 'cadeaux', ...extra });
check('code: the message and, for a code with a key, a key card; one card for the other codes', formCount(setState('code')) === 2 && ['atbash', 'numbers', 'morse', 'pigpen'].every((mode) => formCount(withForms('code', { code: { mode } })) === 2) && ['reverse', 'scramble', 'vowels', 'mirror'].every((mode) => formCount(withForms('code', { code: { mode } })) === 1));
check('code: a choice is always one of the options', formValue(withForms('code', { code: { mode: 'nope' } }), 'code', 'mode') === 'shift' && formValue(withForms('code', { code: { mode: 'mirror' } }), 'code', 'mode') === 'mirror' && choiceList('code', 'mode', setState('code')).join() === CODE_MODES.join());
{
  // The new codes: numbers, Morse and the pirate code read back with their key card; the elf eats the vowels.
  const message = 'Rendez-vous à minuit !';
  const plain = 'RENDEZVOUSAMINUIT';
  const keyOf = (mode) => Object.fromEntries(keyPairs(mode).map((pair) => [pair.slice(0, pair.lastIndexOf('=')), pair.slice(pair.lastIndexOf('=') + 1)]));
  const numbers = keyOf('numbers');
  const morse = keyOf('morse');
  const pirate = keyOf('pigpen');
  const readNumbers = numberText(message).split(/[^0-9]+/).filter(Boolean).map((n) => numbers[n]).join('');
  const readMorse = morseText(message).split(/[ /]+/).filter((x) => x && x !== '!').map((c) => morse[c]).join('');
  const readPirate = [...pigpenText(message).matchAll(/[^]*/gu)].map((m) => pirate[m[0]]).join('');
  check('code: numbers, Morse and the pirate code decode with their key cards', readNumbers === plain && readMorse === plain && readPirate === plain && numberText('Lutin') === '12-21-20-9-14' && morseText('SOS !') === '••• ––– ••• !' && Object.keys(MORSE).length === 36);
  check('code: the pirate code has 26 different drawings, one per letter', new Set(Object.values(GLYPHS).map((d) => d.join('|'))).size === 26 && [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].every((c) => GLYPHS[pigpenId(c)]) && pigpenText('A b!') === `${inlineDrawing('pig-a')} ${inlineDrawing('pig-b')}!`);
  check('code: the elf eats the vowels (accented ones too), the rest stays', vowelsEaten('Le lutin a mangé les voyelles, œuf !') === 'L_ l_t_n _ m_ng_ l_s v_y_ll_s, ___f !');
}
{
  // Word search: every word is really in the grid, read the way the level allows; the same seed gives the same grid.
  const words = ['Lutin', 'Sapin', 'Cadeau', 'Étoile', 'Renne', 'Traîneau', 'Neige', 'Bonnet', 'Chaussette', 'Père Noël'];
  const readable = (ws) => ws.placed.every(({ word, x, y, dx, dy }) => [...word].every((c, i) => ws.grid[y + dy * i][x + dx * i] === c));
  const levels = ['easy', 'medium', 'hard', 'expert'].map((level) => wordSearch(words, { level, seed: 7 }));
  const easyDirs = levels[0].placed.every((p) => (p.dx === 1 && p.dy === 0) || (p.dx === 0 && p.dy === 1));
  const mediumDirs = levels[1].placed.every((p) => p.dx >= 0 && p.dy >= 0);
  const same = JSON.stringify(wordSearch(words, { seed: 3 })) === JSON.stringify(wordSearch(words, { seed: 3 }));
  const other = JSON.stringify(wordSearch(words, { seed: 3 }).grid) !== JSON.stringify(wordSearch(words, { seed: 4 }).grid);
  check('word search: every word fits and reads in the grid, easy and medium never backwards, same seed same grid', levels.every((ws) => ws.placed.length === words.length && readable(ws) && ws.grid.every((row) => /^[A-Z]+$/.test(row) && row.length === ws.size)) && easyDirs && mediumDirs && same && other);
  check('word search: words without accents or spaces, in the order written, too long ones left out', gridWord('Père Noël') === 'PERENOEL' && levels[1].placed.map((p) => p.word).join() === words.map(gridWord).join() && wordSearch(['abcdefghijklmnopqrstu', 'lutin'], {}).placed.map((p) => p.word).join() === 'LUTIN');
  const many = ['Lutin', 'Sapin', 'Cadeau', 'Etoile', 'Renne', 'Traineau', 'Neige', 'Bonnet', 'Chaussette', 'Noel', 'Biscuit', 'Bougie', 'Guirlande', 'Hotte', 'Lettre', 'Luge', 'Moufle', 'Ruban', 'Sucre', 'Chocolat', 'Flocon', 'Givre', 'Cloche', 'Boule', 'Paquet', 'Jouet', 'Ourson', 'Etable', 'Houx', 'Gui', 'Trop'];
  // Very hard: a bigger grid, and each word can be read only once (the false starts never complete a word).
  const times = (ws, word) => { let n = 0; for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]]) for (let y = 0; y < ws.size; y++) for (let x = 0; x < ws.size; x++) if ([...word].every((c, i) => ws.grid[y + dy * i]?.[x + dx * i] === c)) n++; return n; };
  check('word search: very hard is bigger and each word reads only once', [1, 2, 3].every((seed) => { const ws = wordSearch(words, { level: 'expert', seed }); return ws.size >= 14 && ws.placed.every((p) => times(ws, p.word) === 1); }));
  check('word search: up to 30 words, the grid grows with them (20 x 20 at most)', ['easy', 'medium', 'hard', 'expert'].every((level) => { const ws = wordSearch(many, { level, seed: 5 }); return ws.placed.length === 30 && readable(ws) && ws.size > 15 && ws.size <= 20; }));
  const st = withForms('motsmeles', {});
  check('word search: the grid on the sheet, the answer key on a second card when asked', formCount(st) === 1 && formBlocks(st, {}).some((b) => b.photo?.puzzle?.kind === 'wordsearch' && !b.photo.puzzle.placed) && formCount(withForms('motsmeles', { motsmeles: { solution: 'yes' } })) === 2 && formBlocks({ ...withForms('motsmeles', { motsmeles: { solution: 'yes' } }), card: 1 }, {}).some((b) => b.photo?.puzzle?.placed?.length) && JSON.stringify(formBlocks(st, {})) !== JSON.stringify(formBlocks(withForms('motsmeles', { motsmeles: { seed: '42' } }), {})));
}
{
  // Maze: one way between any two cells (a tree: cells - 1 openings, every cell reached), and the answer goes through no wall.
  const ok = [[6, 8, 1], [9, 12, 5], [13, 17, 9]].every(([cols, rows, seed]) => {
    const m = maze(cols, rows, seed);
    let openings = 0;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      if (x < cols - 1 && !(m.walls[y][x] & E)) openings++;
      if (y < rows - 1 && !(m.walls[y][x] & S)) openings++;
      if (!(m.walls[y][x] & E) !== (x < cols - 1 && !(m.walls[y][x + 1] & W))) return false;
      if (!(m.walls[y][x] & S) !== (y < rows - 1 && !(m.walls[y + 1][x] & N))) return false;
    }
    const steps = m.path.slice(1).every(([x, y], i) => {
      const [px, py] = m.path[i];
      const wall = x > px ? E : x < px ? W : y > py ? S : N;
      return Math.abs(x - px) + Math.abs(y - py) === 1 && !(m.walls[py][px] & wall);
    });
    return openings === cols * rows - 1 && steps && m.path[0].join() === '0,0' && m.path.at(-1).join() === `${cols - 1},${rows - 1}` && JSON.stringify(maze(cols, rows, seed)) === JSON.stringify(m);
  });
  check('maze: a perfect maze, its way through crosses no wall, the same seed gives the same maze', ok && mazeSize('easy').join() === '6,8' && mazeSize('easy', 'landscape').join() === '8,6');
  const st = withForms('labyrinthe', {});
  const block = formBlocks(st, {}).find((b) => b.photo?.puzzle);
  check('maze: the goal is a drawing of the theme (a gift), the answer key on a second card when asked', block && block.photo.puzzle.endIcon === 'gift' && !block.photo.puzzle.path && formCount(withForms('labyrinthe', { labyrinthe: { solution: 'yes' } })) === 2);
}
{
  // Rebus: known words become drawings (plurals, elisions), the others stay.
  const en1 = locale === 'en';
  const r = rebusText(en1 ? 'A gift under the trees, by the stars' : 'Un cadeau sous les sapins, près de l’étoile');
  const enWords = TOOLBOX_EN.REBUS_WORDS;
  check('rebus: words become drawings, plurals and elisions too, other words stay', r.includes(inlineDrawing('gift')) && r.includes(inlineDrawing('christmas-tree')) && r.includes(en1 ? inlineDrawing('star') : `l’${inlineDrawing('star')}`) && r.startsWith(en1 ? 'A ' : 'Un ') && r.includes(en1 ? ' under the ' : ' sous les ') && rebusText('rien ici') === 'rien ici');
  check('rebus: every word of both languages has a drawing that exists', [...TOOLBOX_FR.REBUS_WORDS, ...enWords].every(([word, icon]) => word && ICONS[icon]));
  const parts = wordParts(`l’${inlineDrawing('star')}!`);
  check('text: a word with a drawing is split into text and drawing', parts.length === 3 && parts[0].text === 'l’' && parts[1].draw === 'star' && parts[2].text === '!' && wordParts('plain')[0].text === 'plain');
  const blocks = formBlocks(withForms('rebus', {}), {});
  check('rebus: the message block has room for big drawings', blocks.some((b) => b.drawEm > 1 && b.lineScale > 1 && b.paragraphs.some((p) => p.includes(''))));
}
{
  // Bingo: one card per player (no drawing twice on a card), then the sheet of drawings to pull from a hat.
  const st = withForms('bingo', { bingo: { players: 'A\nB\nC', size: '4' } });
  const cards = Array.from({ length: formCount(st) }, (_, card) => formBlocks({ ...st, card }, {}).find((b) => b.photo?.grid).photo.grid.items.map((it) => it.art));
  const pool = bingoPool('cadeaux', 4);
  check('bingo: a card per player with different drawings, all of them on the sheet to draw from', cards.length === 4 && cards.slice(0, 3).every((c) => c.length === 16 && new Set(c).size === 16 && c.every((a) => pool.includes(a))) && cards[3].length === 20 && cards[0].join() !== cards[1].join() && pool.every((a) => ICONS[a]));
  const cal = formBlocks(withForms('calendrier', {}), {}).find((b) => b.photo?.grid).photo.grid;
  check('calendar: 24 numbered boxes with drawings of the theme', cal.items.length === 24 && cal.items.map((it) => it.label).join() === Array.from({ length: 24 }, (_, i) => i + 1).join() && cal.items.every((it) => getDecorSet('cadeaux').icons.includes(it.art)));
}
{
  // Templates with their own design: drawn by it (no text blocks); one ticket per seat, the seat and the number go up.
  const rx = buildScene(slotState('ordonnance', 'lutins'));
  const tk = buildScene(slotState('ticket', 'lutins', { card: 2 }));
  const texts = (scene) => scene.design.filter((it) => it.t === 'text').map((it) => it.text);
  check('designs: the prescription and the ticket are drawn by their design; the doctor is the first elf; the third ticket has the third seat', rx.design && !rx.overflow && rx.runs.length === 0 && texts(rx).some((x) => x.includes('Lutin Farceur')) &&
    tk.design && texts(tk).includes(ticketSeat(FORM_EXAMPLES.ticket.seat, 2)) && texts(tk).some((x) => x.includes(ticketNumber(FORM_EXAMPLES.ticket.number, 2))) && formBlocks(withForms('ordonnance', {}), {}).length === 0);
  // Batch A: each draws its own document; the coupon of card 3 shows the third offer and number; the passenger and the elf come from the first elf.
  const texts2 = (slot, extra = {}) => buildScene(slotState(slot, 'lutins', extra)).design.filter((it) => it.t === 'text').map((it) => it.text);
  check('labels: a sheet of ten of the same name, or each name as many times as asked, blank ones without a name; the sheet is not filled again', formCount(setState('etiquette')) === 10 &&
    formCount(setState('etiquette', { etiquette: { names: 'Léo\nMia\nNoé', copies: '2' } })) === 6 && formCount(setState('etiquette', { etiquette: { names: '', copies: '3' } })) === 3 &&
    texts2('etiquette', { card: 3, forms: { etiquette: { model: 'cadeau', names: 'Léo\nMia\nNoé', copies: '2' } } }).includes('Mia') &&
    !buildScene(slotState('etiquette', 'lutins')).design && formBlocks(withForms('etiquette', { etiquette: { names: 'Léo\nMia\nNoé', copies: '2' } }, { card: 3 })).some((b) => b.paragraphs?.includes('Mia')) && formBlocks(withForms('etiquette', { etiquette: { names: '' } })).some((b) => b.rules) && !fillsSheet({ ...setState('etiquette'), mode: 'tools', toolsTab: 'models', fillSheet: true }));
  const offers = String(FORM_EXAMPLES.bons.items).split('\n');
  check('designs: boarding pass, certificate, diploma, wanted poster and coupons are real documents', ['billet', 'adoption', 'diplome', 'recherche', 'bons'].every((id) => FORMS[id].design && buildScene(slotState(id, 'lutins')).design?.length > 10) &&
    texts2('billet').includes('Lutin Farceur') && texts2('recherche').some((x) => x.includes('LUTIN FARCEUR')) && texts2('bons', { card: 2 }).join(' ').includes(offers[2]) && texts2('bons', { card: 2 }).some((x) => x.includes('003')));
  // Batch B: the Christmas papers draw their own document; a place card shows its name twice (upright and upside down).
  const place = buildScene(slotState('marqueplace', 'lutins', { card: 1 })).design.filter((it) => it.t === 'text' && it.text === String(FORM_EXAMPLES.marqueplace.names).split('\n')[1]);
  check('designs: letter and list to Santa, his reply, the menu and place cards are real documents', ['lettrepn', 'listenoel', 'reponsepn', 'menu', 'marqueplace'].every((id) => FORMS[id].design && buildScene(slotState(id, 'lutins')).design?.length > 6) &&
    place.length === 2 && place.some((it) => Math.abs(it.rot - Math.PI) < 0.01) && place.some((it) => !it.rot));
  // The reply from Santa: a long letter gets smaller to hold above the closing; an endless one stops there and says so.
  const reply = (n) => buildScene(slotState('reponsepn', 'lutins', { forms: { reponsepn: { body: Array(n).fill('Mes lutins ont bien ri.').join('\n'), closing: 'Affection', ps: '' } } }));
  const letterLines = (scene) => scene.design.filter((it) => it.t === 'text' && it.text === 'Mes lutins ont bien ri.');
  const aboveClosing = (scene) => letterLines(scene).every((it) => it.y < scene.design.find((c) => c.t === 'text' && c.text === 'Affection').y - it.size);
  const sealSize = (scene) => scene.design.find((it) => it.t === 'seal').r;
  check('reply from Santa: a long letter gets smaller and holds above the closing, the seal with it; an endless one stops there and says so', !reply(20).overflow && letterLines(reply(20)).length === 20 && aboveClosing(reply(20)) && sealSize(reply(3)) > sealSize(reply(20)) &&
    reply(60).overflow && letterLines(reply(60)).length > 20 && letterLines(reply(60)).length < 60 && aboveClosing(reply(60)));
  // Stains and poops are cut out: each one is a single piece, with nothing loose around it (no drops, flies or stink lines).
  const stainItems = (paper, kind) => buildScene(slotState('taches', 'lutins', { forms: { taches: { kind, faces: 'non', paper } } })).design;
  check('stains and poops: one piece each, nothing loose around (no round drops, no flies, no stink lines)', ['melange', 'taches', 'crottes'].every((kind) => stainItems('clair', kind).length > 3 && stainItems('clair', kind).every((it) => it.t === 'shape') &&
    stainItems('plein', kind).every((it) => it.t === 'shape' || (it.t === 'poly' && it.color === '#ffffff'))));
  // The scene poster: the line at the very bottom says who hosts until it is rewritten; emptied, it goes; the alert posters start without it.
  const posterTexts = (values, extra = {}) => buildScene(slotState('affiche', 'lutins', { signers: ['Lutin Farceur'], forms: { affiche: values }, ...extra })).design.filter((it) => it.t === 'text').map((it) => it.text);
  const hosts = (list) => list.some((x) => x.includes('Lutin Farceur'));
  check('scene poster: the bottom line names the hosts until rewritten or emptied; the alert posters start without it', hosts(posterTexts({})) && !hosts(posterTexts({}, { signers: [] })) && posterTexts({ by: 'Par le lutin de garde' }).includes('Par le lutin de garde') && !hosts(posterTexts({ by: '' })) &&
    ['toxique', 'catastrophe', 'bogies', 'crottes'].every((id) => !hosts(posterTexts(FORM_PRESETS.affiche.find((p) => p.id === id).values))));
  const bare = buildScene(slotState('listenoel', 'lutins', { forms: { listenoel: { nameShow: 'no', ageShow: 'no', wasShow: 'no', drawingShow: 'no' } } })).design;
  const ex = FORM_EXAMPLES.listenoel;
  check('christmas list: the name, the age, the "I was" boxes and the drawing frame can be left out, and their fields with them', !bare.some((it) => it.t === 'text' && [ex.nameLabel, ex.ageLabel, ex.wasLabel, ex.drawing].includes(it.text)) && !bare.some((it) => it.dash) &&
    !fieldShown(withForms('listenoel', { listenoel: { nameShow: 'no' } }), 'listenoel', 'name') && fieldShown(setState('listenoel'), 'listenoel', 'name'));
  check('designs: kindness challenges (one card each), the gazette and every kind of elf-sized prop draw', formCount(withForms('defis', {})) === String(FORM_EXAMPLES.defis.challenges).split('\n').length &&
    buildScene(slotState('gazette', 'lutins')).design.length > 20 && ['door', 'books', 'signs', 'footprints'].every((kind) => buildScene(slotState('accessoires', 'lutins', { forms: { accessoires: { kind } } })).design.length > 6));
  const books = (extra) => slotState('accessoires', 'lutins', { forms: { accessoires: { kind: 'books' } }, orientation: 'portrait', ...extra });
  const prop = (kind, more = {}) => withForms('accessoires', { accessoires: { kind, ...more } });
  const models = (s) => ({ ...s, mode: 'tools', toolsTab: 'models' });
  const inside = (extra) => buildScene(books({ card: 1, ...extra })).design.filter((it) => it.t === 'text').map((it) => it.text);
  check('mini books: the covers and their inside, each on a sheet of its own, the inside turned when the card lies across its cell; the author is chosen; each prop offers only its own fields',
    formCount(books({ format: 'a5' })) === 2 && formCount(prop('books', { inside: 'no' })) === 1 && formCount(prop('door')) === 1 &&
    printFill(models(books({ format: 'a5' }))) === 'each' && printFill(models(prop('books', { inside: 'no' }))) !== 'each' &&
    !buildScene(books({ format: 'a4', card: 1 })).turn && buildScene(books({ format: 'a5', card: 1 })).turn && !buildScene(books({ format: 'a5', card: 0 })).turn &&
    !inside({ forms: { accessoires: { kind: 'books', author: '' } } }).some((x) => x.includes('Lutin Farceur')) && inside({ forms: { accessoires: { kind: 'books', author: 'Mamie' } } }).some((x) => x.includes('Mamie')) &&
    !fieldShown(prop('door'), 'accessoires', 'books') && !fieldShown(prop('books'), 'accessoires', 'name') && fieldShown(prop('books'), 'accessoires', 'author') && !fieldShown(prop('books', { inside: 'no' }), 'accessoires', 'author') && !fieldShown(prop('signs'), 'accessoires', 'inside'));
  check('ticket: as many as asked, the seat number and the ticket number go up', formCount(withForms('ticket', { ticket: { count: '6' } })) === 6 && ticketSeat('12', 3) === '15' && ticketSeat('B12', 1) === 'B13' && ticketSeat('A', 2) === 'A' && ticketNumber('000247', 2) === '000249' && ticketNumber('N° 99', 1) === '100');
}
check('code: the clue follows the code, unless typed', formValue(setState('code'), 'code', 'hint') !== formValue(withForms('code', { code: { mode: 'mirror' } }), 'code', 'hint') && formValue(withForms('code', { code: { hint: 'à moi' } }), 'code', 'hint') === 'à moi');
{
  // Little cards of a scene: "Name : detail" (French) or "Name: detail" (English) puts the detail small under the name.
  const card = (items) => buildScene(slotState('cartons', 'lutins', { forms: { cartons: { top: 'Musée', items, bottom: '' } } })).design.filter((it) => it.t === 'text').map((it) => [it.text, it.size]);
  const fr2 = card('Crotte de renne : petite mais précieuse');
  const en2 = card('Santa poop: dark chocolate');
  const plain = card('Place pour un doudou');
  const size = (list, text) => (list.find(([x]) => x === text) || [])[1];
  check('scene cards: every kind draws its own card, with the name', FORMS.cartons.choices.kind.every((kind) => buildScene(slotState('cartons', 'lutins', { forms: { cartons: { kind, items: 'Crotte de renne : petite' } } })).design.some((it) => it.t === 'text' && it.text.toLowerCase().includes('renne'))));
  check('scene cards: one per line, the detail after the colon is small', formCount(withForms('cartons', { cartons: { items: 'a\nb : c\nd' } })) === 3 &&
    size(fr2, 'petite mais précieuse') < size(fr2, 'Crotte de renne') && size(en2, 'dark chocolate') < size(en2, 'Santa poop') && plain.some(([x]) => x === 'Place pour un doudou') && !plain.some(([x]) => x === ''));
}
check('banner: one card per visible character, spaces make none', formCount(withForms('banderole', { banderole: { text: 'AB CD !' } })) === 5 && formCount(withForms('banderole', { banderole: { text: '' } })) === 1 && formCount(withForms('banderole', { banderole: { text: 'x'.repeat(100) } })) === 48);
check('banner: each pennant holds one big letter', (() => {
  const letter = (card) => buildScene(slotState('banderole', 'lutins', { forms: { banderole: { text: 'JOY' } }, card })).design.filter((it) => it.t === 'text');
  return letter(1).length === 1 && letter(1)[0].text === 'O' && letter(2)[0].text === 'Y' && letter(2)[0].size > 200;
})());
check('colouring page: the drawings are those of the theme, and a big drawing is in the page', (() => {
  const st = withForms('coloriage', {});
  const icons = getDecorSet('cadeaux').icons;
  const art = formBlocks(st, {}).find((b) => b.photo?.art);
  return choiceList('coloriage', 'drawing', st).join() === icons.join() && art && art.photo.art === icons[0] && formValue(withForms('coloriage', { coloriage: { drawing: icons[2] } }), 'coloriage', 'drawing') === icons[2] && formValue(withForms('coloriage', { coloriage: { drawing: 'zzz' } }), 'coloriage', 'drawing') === icons[0];
})());
check('colouring page: the choice does not write itself on the page', !formBlocks(withForms('coloriage', {}), {}).some((b) => (b.paragraphs || []).some((p) => p === 'gift' || p === 'bell')));
check('poster of the nights: a grid of 24, 4 x 6 upright and 6 x 4 across, wider cells', (() => {
  const grid = (orientation) => formBlocks({ ...withForms('album', {}), orientation }, {}).find((b) => b.photo?.grid).photo;
  const up = grid('portrait');
  const across = grid('landscape');
  return up.grid.items.length === 24 && up.grid.cols === 4 && up.grid.rows === 6 && across.grid.cols === 6 && across.grid.rows === 4 && Math.abs(up.ratio - (4 * up.grid.cell) / 6) < 1e-9 && up.grid.items[11].night === 12 && up.grid.items[11].key === albumKey(12);
})());
check('poster of the nights: the title names the elves, an example without any', formValue({ ...withForms('album', {}), signers: ['Lutin Farceur', 'Biscotte'] }, 'album', 'title').includes('Biscotte') && formValue({ ...withForms('album', {}), signers: [] }, 'album', 'title') === fillText(FORM_EXAMPLES.album.title, { nights: 24 }));
check('families: two templates or more, each in one family only and in the same group, a name in both languages', Object.entries(FORM_FAMILIES).every(([f, ids]) => ids.length > 1 && ids.every((id) => FORMS[id] && FORMS[id].group === FORMS[ids[0]].group && familyOf(id) === f) && fr[`tools.family.${f}`] && en[`tools.family.${f}`]));
// Every hint a set can show: a hint that depends on the fields is tried with every mix of their fixed choices.
const setHints = (id) => {
  const hint = FORMS[id].set?.hint;
  if (typeof hint !== 'function') return [hint];
  const lists = Object.entries(FORMS[id].choices || {}).filter(([, list]) => Array.isArray(list));
  const mixes = lists.reduce((all, [key, list]) => all.flatMap((mix) => list.map((value) => ({ ...mix, [key]: value }))), [{}]);
  return mixes.map((mix) => hint((key) => mix[key] ?? ''));
};
check('album: new templates sit in a group with a name, every set has its hint, every choice its labels (both languages)', FORM_GROUPS.every((g) => fr[`tools.group.${g}`] && en[`tools.group.${g}`] && FORM_IDS.some((id) => FORMS[id].group === g)) &&
  FORM_IDS.every((id) => setHints(id).every((hint) => !hint || (fr[`tools.set.hint.${hint}`] && en[`tools.set.hint.${hint}`]))) &&
  FORM_IDS.every((id) => Object.entries(FORMS[id].choices || {}).every(([key, list]) => typeof list === 'function' || list.every((v) => fr[`tools.form.${id}.${key}.${v}`] && en[`tools.form.${id}.${key}.${v}`]))));
check('album: its tab has its own look and poster; no elves or children there', slotOf({ mode: 'ideas', ideasTab: 'album' }) === 'album' && slotOf({ mode: 'ideas', ideasTab: 'plan' }) === 'note' && sceneState({ ...setState('album'), mode: 'ideas', ideasTab: 'album' }).mode === 'form' && sceneState({ ...setState('album'), mode: 'ideas', ideasTab: 'album' }).formId === 'album' && !usesElves({ mode: 'ideas', ideasTab: 'album' }) && !usesRecipients({ mode: 'ideas', ideasTab: 'album' }) && usesElves({ mode: 'ideas', ideasTab: 'plan' }));
check('mirror writing flips the whole card, and only that code does', (() => {
  const mirrored = buildScene(slotState('code', 'lutins', { forms: { code: { mode: 'mirror' } } }));
  const plain = { ...mirrored, mirror: false };
  const k = Math.round(mirrored.page.w * 0.1) / mirrored.page.w; // the canvas is a whole number of pixels wide, so the flip is exact
  const draw = (scene) => {
    const c = document.createElement('canvas');
    c.width = Math.round(scene.page.w * k);
    c.height = Math.round(scene.page.h * k);
    drawScene(c.getContext('2d'), scene, k);
    return c.getContext('2d').getImageData(0, 0, c.width, c.height);
  };
  const a = draw(mirrored);
  const b = draw(plain);
  let off = 0;
  for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) for (let i = 0; i < 3; i++) if (Math.abs(a.data[(y * a.width + x) * 4 + i] - b.data[(y * a.width + (a.width - 1 - x)) * 4 + i]) > 40) off++;
  return mirrored.mirror === true && off / (a.width * a.height) < 0.01 && !buildScene(slotState('code', 'lutins', { forms: { code: { mode: 'reverse' } } })).mirror && !buildScene(slotState('note', 'lutins')).mirror;
})());
{
  // The photos of the album: kept as small pictures, in order, one card each.
  const picture = (w, h, color) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    return new Promise((resolve) => c.toBlob((blob) => resolve(new File([blob], 'p.jpg', { type: 'image/jpeg' })), 'image/jpeg', 0.9));
  };
  await setAlbumPhoto(7, await picture(3000, 2000, '#c62828'));
  await setAlbumPhoto(3, await picture(800, 1200, '#1b5e20'));
  const big = albumImage(albumKey(7));
  check('album: photos are kept in order, small enough to draw with', albumNights().join() === '3,7' && big && Math.max(big.width, big.height) <= 700 && big.width > big.height);
  const withPhotos = { ...withForms('souvenirs', {}), albumNotes: { 7: 'Au frigo !' }, plan: { 3: 'frigo' } };
  const memory = (card) => buildScene(slotState('souvenirs', 'lutins', { albumNotes: withPhotos.albumNotes, plan: withPhotos.plan, card })).design;
  const photoOf = (card) => memory(card).find((it) => it.t === 'photo')?.key;
  const wordsOf = (card) => memory(card).filter((it) => it.t === 'text').map((it) => it.text).join(' ').replace(/\s/gu, ' ');
  check('memory cards: one per night with a photo, in order, with the date and a caption', formCount(withPhotos) === 2 && photoOf(0) === albumKey(3) && photoOf(1) === albumKey(7) && wordsOf(1).includes('Au frigo !') && wordsOf(0).includes(idea('frigo').title.split(' ')[0]));
  const poster = buildScene(slotState('album', 'lutins'));
  const items = poster.photos.find((p) => p.grid).grid.items;
  check('poster of the nights: the photos are in their cells, the others are empty', items[6].image && items[2].image && !items[0].image && items.length === 24);
  await removeAlbumPhoto(7);
  await removeAlbumPhoto(3);
  check('album: a photo can be removed', albumNights().length === 0 && formCount(withForms('souvenirs', {})) === 1);
}

{
  // QR codes: the capacities, format and version bits of the standard; the error correction leaves zero syndromes; the fixed patterns.
  const capM = [16, 28, 44, 64, 86, 108, 124, 154, 182, 216, 254, 290, 334, 365, 415];
  const capL = [19, 34, 55, 80, 108, 136, 156, 194, 232, 274, 324, 370, 428, 461, 523];
  check('qr: data capacities of versions 1 to 15 (levels M and L) match the standard', capM.every((c, i) => dataCodewords(i + 1, 'M') === c) && capL.every((c, i) => dataCodewords(i + 1, 'L') === c));
  check('qr: format bits (M mask 0, L mask 0) and version bits (7) match the standard', formatBits('M', 0) === 0b101010000010010 && formatBits('L', 0) === 0b111011111000100 && versionBits(7) === 0x07c94);
  const block = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17];
  const ecc = rsEncode(block, 10);
  const all = block.concat(ecc);
  const syndrome = (k) => { let alpha = 1; for (let i = 0; i < k; i++) alpha = gfMul(alpha, 2); return all.reduce((acc, c) => gfMul(acc, alpha) ^ c, 0); };
  check('qr: Reed-Solomon codewords give zero syndromes (and the HELLO WORLD example of the standard)', Array.from({ length: 10 }, (_, k) => syndrome(k)).every((s) => s === 0) && ecc.join() === '196,35,39,119,235,215,231,226,93,23');
  const small = qrMatrix('HELLO');
  const big = qrMatrix(`${magicBase()}#m=${'x'.repeat(300)}`);
  const finderOk = (m) => [[0, 0], [m.length - 7, 0], [0, m.length - 7]].every(([x, y]) => m[y][x] && m[y][x + 6] && m[y + 6][x] && m[y + 6][x + 6] && !m[y + 1][x + 1] && m[y + 3][x + 3]);
  const timingOk = (m) => Array.from({ length: m.length - 16 }, (_, i) => i + 8).every((i) => m[6][i] === (i % 2 === 0) && m[i][6] === (i % 2 === 0));
  check('qr: the smallest version that fits, finder and timing patterns in place, the dark module', small.length === 21 && finderOk(small) && timingOk(small) && small[small.length - 8][8] && big.length > 41 && finderOk(big) && timingOk(big) && qrMatrix('x'.repeat(4000)) === null);
  // The magic note: the code of the message is made in the background, then drawn at the bottom of the note.
  const st = { ...slotState('note', 'lutins'), noteQr: true, text: 'Coucou les enfants !' };
  const ready = new Promise((resolve) => { onMagicReady(resolve); setTimeout(resolve, 3000); });
  magicModules(st);
  await ready;
  const scene = buildScene(st);
  check('magic note: the QR code of the message is drawn at the bottom of the note, with "scan me"', magicReady(st) && scene.photos.some((ph) => ph.puzzle?.kind === 'qr' && ph.puzzle.modules.length >= 21) && !buildScene({ ...st, noteQr: false }).photos.some((ph) => ph.puzzle?.kind === 'qr'));
}

{
  // Memories: the mission report counts what was done, the little book has its 8 pages; a received plan is checked; the backup file is dated.
  const texts = (slot, extra) => buildScene(slotState(slot, 'lutins', extra)).design.filter((it) => it.t === 'text').map((it) => it.text);
  const report = texts('rapport', { doneIdeas: ['frigo', 'lave'], plan: { 1: 'frigo', 2: 'lave' } });
  check('mission report: the mischief done is listed and counted, the agent is the first elf', report.includes(idea('frigo').title) && report.includes(idea('lave').title) && report.includes('2') && report.includes('Lutin Farceur'));
  const book = texts('livret', {});
  check('folded book: eight numbered pages', ['1', '2', '3', '4', '5', '6', '7', '8'].every((n) => book.includes(n)));
  const patch = planPatch({ v: 1, arrival: -3, plan: { 1: 'frigo', 40: 'x', 3: 7 }, done: ['frigo', 5], shop: ['Bonbons'], mine: [{ id: 'my-1', title: 'Igloo', time: 10, mess: 0, mat: 'rien', needs: [] }, { id: 'bad' }] }, { plan: {}, doneIdeas: ['lave'], shopDone: [], myIdeas: [] });
  check('plan link: only the nights a season can have, done ideas added, own ideas checked, the arrival day of the sender', JSON.stringify(patch.plan) === '{"1":"frigo"}' && patch.doneIdeas.join() === 'lave,frigo' && patch.shopDone.join() === 'Bonbons' && patch.myIdeas.length === 1 && patch.arrival === -3 && !('arrival' in planPatch({ v: 1, plan: {}, arrival: 99 }, { plan: {}, doneIdeas: [], shopDone: [], myIdeas: [] })) && planPatch({ v: 2 }) === null);
  check('backup: a dated file name', backupName(new Date(2026, 11, 2, 12)) === 'lutin-souvenirs-2026-12-02.json');
}

// ---- Universes, formats, names ----
check('every universe has its palette, font, drawings and names', UNIVERSES.every((u) => {
  const p = universePatch(u.id);
  return PALETTES.some((x) => x.id === p.paletteId) && FONTS.some((f) => f.id === p.fontId) && DECOR_SETS.some((d) => d.id === p.decorSet) && fr[`universe.${u.id}`] && en[`universe.${u.id}`] && UNIVERSE_GROUPS.includes(u.group);
}));
check('every set of drawings has a family, every family a name and members', DECOR_SETS.every((d) => DECOR_GROUPS.includes(d.group)) && DECOR_GROUPS.every((g) => fr[`decor.group.${g}`] && en[`decor.group.${g}`] && DECOR_SETS.some((d) => d.group === g)));
check('every universe group has a name and members', UNIVERSE_GROUPS.every((g) => fr[`universe.group.${g}`] && en[`universe.group.${g}`] && UNIVERSES.some((u) => u.group === g)));
check('universe ids are unique', new Set(UNIVERSES.map((u) => u.id)).size === UNIVERSES.length);
check('each invitation has an elves theme', OCCASIONS.every((o) => UNIVERSES.some((u) => u.id === OCCASION_THEME[o])));
check('invitations: the elves invite; every example reads well for one or several elves and children', OCCASIONS.every((o) => [1, 2].every((signers) => [1, 2].every((recipients) => Object.values(exampleInvitation(o, { signers, recipients })).every((v) => v && !/[{}|]/.test(v))))) &&
  (locale === 'en' ? exampleInvitation('petitdej', { signers: 2 }).title === 'The elves invite you…' : exampleInvitation('petitdej', { signers: 1, recipients: 1 }).title === 'Le lutin t’invite…' && exampleInvitation('petitdej', { signers: 2, recipients: 2 }).title === 'Les lutins vous invitent…'));
check('four formats in the language, each with a name in both languages and a sheet layout', FORMATS.length === 4 && FORMATS.every((f) => SHEET_CELLS[f]) && ALL_FORMATS.every((f) => fr[`layout.format.${f}`] && fr[`layout.format.short.${f}`] && en[`layout.format.${f}`] && en[`layout.format.short.${f}`] && SHEET_CELLS[f]));
check('formats: the sheet is A4 or US Letter, the four formats are the language\'s own', FORMATS[0] === SHEET_FORMAT && FORMATS.every((f) => localFormat(f) === f) && SHEET_FORMAT === localFormat('a4') && Math.abs(noteSizePx(SHEET_FORMAT, 'portrait').wMm - SHEET_MM[0]) < 0.01 && (locale === 'en' ? SHEET_MM.join() === '215.9,279.4' : SHEET_MM.join() === '210,297'));
check('formats: a format of the other language becomes its twin (saves, shared links)', (() => { const look = { ...DEFAULTS, format: 'a4' }; const other = { ...DEFAULTS, format: 'letter' }; return sanitizeLook(look).format === localFormat('a4') && sanitizeLook(other).format === localFormat('letter') && FORMATS.includes(sanitizeLook(look).format); })());

// ---- Elf season ----
const day = (m, d) => seasonInfo({}, new Date(2026, m, d));
check('season: none before December', day(10, 30) === null);
check('season: arrival on 1 December', day(11, 1)?.phase === 'arrival' && day(11, 1).left === 23);
check('season: during', day(11, 12)?.phase === 'during' && day(11, 12).left === 12);
check('season: last night', day(11, 23)?.left === 1);
check('season: departure on 24 December', day(11, 24)?.phase === 'departure' && day(11, 24).left === 0);
check('season: none after Christmas', day(11, 25) === null);
check('season: leaving on Christmas morning adds the night of the 24th (Christmas Eve) and the departure on the 25th', (() => { const s = { departure: 25 }; const eve = seasonInfo(s, new Date(2026, 11, 24)); const xmas = seasonInfo(s, new Date(2026, 11, 25)); return nightCount(s) === 25 && eve.phase === 'during' && eve.left === 0 && xmas.phase === 'departure' && xmas.n === 25 && remindersIcs({ hour: 21, now: new Date(2026, 11, 20), departure: 25, title: 'T', description: 'D' }).count === 6; })());


// ---- The arrival day: nights kept by their day, numbered from the arrival ----
{
  const nov27 = ideaState({ arrival: -3, season: 2026, plan: { '-3': 'frigo', 1: 'lave', '-12': 'x' } });
  check('arrival: on 27 November the elf stays 28 nights, the first one is night 1, 1 December is night 5', nightCount(nov27) === 28 && seasonDays(nov27)[0] === -3 && nightNumber(nov27, -3) === 1 && nightNumber(nov27, 1) === 5 && nightCount({}) === 24);
  check('arrival: days of the end of November', dayKeyOf(new Date(2026, 10, 27)) === -3 && dayKeyOf(new Date(2026, 10, 30)) === 0 && dayKeyOf(new Date(2026, 10, 10)) === null && dayKeyOf(new Date(2026, 11, 25)) === 25 && dayKeyOf(new Date(2026, 11, 26)) === null);
  const plan = planText(nov27).split('\n');
  check('arrival: the printable plan starts on the night of the arrival', plan.length === 28 && plan[0] === `1. ${idea('frigo').title}` && plan[4] === `5. ${idea('lave').title}`);
  check('arrival: a later arrival hides the nights before it without losing them', planText(ideaState({ arrival: 5, plan: { 1: 'frigo', 6: 'lave' } })).split('\n')[1] === `2. ${idea('lave').title}` && sanitizePlan({ '-3': 'frigo', '-12': 'x', 26: 'y', 1: 'lave' })['-3'] === 'frigo' && !('-12' in sanitizePlan({ '-12': 'x' })) && !('26' in sanitizePlan({ 26: 'y' })));
  const filledEarly = fillPlan(ideaState({ arrival: -3, season: 2026 }), { rng: seeded(5), now: new Date(2026, 10, 20) });
  check('arrival: filling the plan before the season fills every night from the arrival', Object.keys(filledEarly).length === 28 && filledEarly[-3] && filledEarly[24]);
  check('arrival: the shopping list names the nights by their number', shoppingList(ideaState({ arrival: -3, plan: { 1: 'bataille-peluches' } })).find((x) => x.item === need('bataille-peluches')).nights.join() === '5');
  check('arrival: the season line counts from the arrival', seasonInfo({ arrival: -3 }, new Date(2026, 10, 27))?.phase === 'arrival' && seasonInfo({ arrival: -3 }, new Date(2026, 11, 1))?.n === 5 && seasonInfo({ arrival: -3 }, new Date(2026, 11, 1))?.total === 28 && seasonInfo({ arrival: 5 }, new Date(2026, 11, 3)) === null && tonightDay({ arrival: 5 }, new Date(2026, 11, 3)) === 5 && planDay({ arrival: 10, planNight: 3 }, new Date(2026, 11, 12)) === 12 && planDay({ arrival: 1, planNight: 3 }, new Date(2026, 11, 12)) === 3);
  check('arrival: the poster has a cell per night, one more column past 24', (() => {
    const grid = formBlocks({ ...withForms('album', {}), arrival: -3 }, {}).find((b) => b.photo?.grid).photo.grid;
    return grid.items.length === 28 && grid.cols === 5 && grid.rows === 6 && grid.items[0].night === 1 && grid.items[0].key === albumKey(-3);
  })());
  check('arrival: the texts say how many nights', fillText('{nights} soirs', { nights: nightCount(nov27) }) === '28 soirs' && formValue({ ...withForms('plan', {}), arrival: -3 }, 'plan', 'title').includes('28'));
}

// ---- From one season to the next ----
check('new season: from 1 November of a later year, or once a year is skipped', !newSeasonDue({ season: 2026 }, new Date(2026, 11, 26)) && !newSeasonDue({ season: 2026 }, new Date(2027, 0, 5)) && !newSeasonDue({ season: 2026 }, new Date(2027, 9, 31)) && newSeasonDue({ season: 2026 }, new Date(2027, 10, 1)) && newSeasonDue({ season: 2026 }, new Date(2028, 2, 1)));
check('new season: only a season with something in it is worth keeping', !hasSeasonData({ plan: {}, albumNotes: {}, doneIdeas: [], shopDone: [] }) && hasSeasonData({ plan: { 3: 'frigo' } }) && hasSeasonData({ albumNotes: { 3: 'Au frigo' } }));
check('new season: the photos in use are put aside under their year, those of the season reopened come back, the others stay', swapPhotoKey('night-5', 2026, 2027) === 's2026-night-5' && swapPhotoKey('night--3', 2026, 2025) === 's2026-night--3' && swapPhotoKey('s2025-night-7', 2026, 2025) === 'night-7' && swapPhotoKey('s2024-night-7', 2026, 2025) === null && swapPhotoKey('elf', 2026, 2027) === null);

if (locale === 'fr') {
  // A real season change and back: the plan, the caption and the photo go aside under their year, a fresh season keeps the arrival day, then everything comes back.
  // French page only: both pages share the photos of the browser, and the English one may be adding its own (nights 3 and 7) meanwhile.
  const before = { plan: appState.plan, albumNotes: appState.albumNotes, arrival: appState.arrival, seasons: appState.seasons, season: appState.season };
  const c = document.createElement('canvas');
  c.width = 40;
  c.height = 30;
  const file = await new Promise((resolve) => c.toBlob((blob) => resolve(new File([blob], 'p.png', { type: 'image/png' }))));
  appUpdate({ plan: { 11: 'frigo' }, albumNotes: { 11: 'Au frigo' }, arrival: -2, seasons: {} });
  await setAlbumPhoto(11, file);
  const from = appState.season;
  await Promise.all([switchSeason(from + 1), switchSeason(from + 1)]); // a double tap changes the season once
  const keysAside = (await idbKeys('photos')).map(String);
  const past = await pastSeasons();
  check('season change: the new season starts empty with the same arrival day, the old one is kept with its photo', appState.season === from + 1 && Object.keys(appState.plan).length === 0 && Object.keys(appState.albumNotes).length === 0 && appState.arrival === -2 && appState.seasons[from]?.plan[11] === 'frigo' && !albumNights().includes(11) && keysAside.includes(`s${from}-night-11`) && !keysAside.includes('night-11') && past[0]?.year === from && past[0].photos >= 1 && past[0].planned === 1);
  await switchSeason(from);
  check('season change: reopening a past season brings back its plan, caption and photo', appState.season === from && appState.plan[11] === 'frigo' && appState.albumNotes[11] === 'Au frigo' && albumNights().includes(11) && !appState.seasons[from] && !appState.seasons[from + 1]);
  await removeAlbumPhoto(11);
  appUpdate(before);
}

// ---- Interface strings: no missing key ----
const dynamicKeys = [
  ...MODES.flatMap((m) => [`mode.${m}`, `mode.${m}.short`, `mode.${m}.intro`, `map.${m}`]),
  ...PANELS.flatMap((p) => [`panel.${p}`, `map.${p}`]),
  ...IDEAS_TABS.map((x) => `ideas.tab.${x}`),
  ...TOOLS_TABS.map((x) => `tools.tab.${x}`),
  ...OCCASIONS.map((o) => `invite.occasion.${o}`),
  ...DECOR_SETS.map((d) => `decor.set.${d.id}`),
  ...PALETTES.map((p) => `palette.${p.id}`),
  ...FORM_IDS.flatMap((id) => [`tools.form.${id}`, `tools.form.${id}.desc`, ...editableFields(FORMS[id]).map((f) => `tools.form.${id}.${f}`), `doc.${id}`]),
  'doc.note',
  'doc.invite',
];
const sources = await Promise.all(
  ['main', 'ui', 'nav', 'dom', 'theme-ui', 'box-ui', 'ideas-ui', 'tools-ui', 'state', 'invitation', 'theme', 'fonts'].map((f) => fetch(`../js/${f}.js`).then((r) => r.text())),
);
const literalKeys = sources.flatMap((src) => [...src.matchAll(/\bt\('([a-zA-Z0-9.]+)'/g)].map((m) => m[1]));
for (const key of new Set([...literalKeys, ...dynamicKeys])) for (const [name, dict] of [['fr', fr], ['en', en]]) if (!(key in dict)) failures.push(`missing string (${name}): ${key}`);
for (const [name, dict] of [['fr', fr], ['en', en]]) for (const key of Object.keys(dict)) if (/\{\w+\}/.test(dict[key]) === false && dict[key].includes('{')) failures.push(`bad placeholder in ${name} ${key}`);

// French and English hold exactly the same keys with the same {placeholders}; an English text
// identical to the French one (a long one) is a forgotten translation.
{
  const holes = (text) => (String(text).match(/\{\w+\}/g) || []).sort().join();
  for (const key of Object.keys(fr)) {
    if (!(key in en)) failures.push(`English misses ${key}`);
    else {
      if (holes(fr[key]) !== holes(en[key])) failures.push(`placeholders differ in ${key}: ${holes(fr[key])} / ${holes(en[key])}`);
      if (!String(en[key]).trim()) failures.push(`empty English text: ${key}`);
      if (fr[key].length > 25 && fr[key] === en[key]) failures.push(`English text still French: ${key}`);
    }
  }
  for (const key of Object.keys(en)) if (!(key in fr)) failures.push(`French misses ${key}`);
}

// The toolbox content of both languages: same ideas, ids, numbers and shapes; every message renders cleanly
// for one or several elves and children; English reads in the first person.
{
  const FR = TOOLBOX_FR;
  const EN = TOOLBOX_EN;
  const same = (a, b, what) => { if (JSON.stringify(a) !== JSON.stringify(b)) failures.push(`toolbox ${what} differs between French and English`); };
  same(FR.MATERIALS, EN.MATERIALS, 'materials');
  same(FR.IDEAS.map((i) => i.id), EN.IDEAS.map((i) => i.id), 'idea ids');
  EN.IDEAS.forEach((e, k) => {
    const f = FR.IDEAS[k];
    same([f.time, f.mess, f.mat, !!f.sos, f.needs.length], [e.time, e.mess, e.mat, !!e.sos, e.needs.length], `idea ${e.id} numbers`);
    for (const key of ['title', 'how', 'msg']) if (!String(e[key]).trim()) failures.push(`English idea ${e.id} has no ${key}`);
  });
  same(FR.EXCUSES.map((x) => x.id), EN.EXCUSES.map((x) => x.id), 'excuse ids');
  same(FR.LETTERS.map((x) => x.id), EN.LETTERS.map((x) => x.id), 'letter ids');
  same(Object.keys(FR.FORM_EXAMPLES), Object.keys(EN.FORM_EXAMPLES), 'template ids');
  for (const id of Object.keys(FR.FORM_EXAMPLES)) {
    same(Object.keys(FR.FORM_EXAMPLES[id]), Object.keys(EN.FORM_EXAMPLES[id]), `template ${id} fields`);
    for (const [key, text] of Object.entries(FR.FORM_EXAMPLES[id])) {
      if (typeof text === 'string' && text.split('\n').length !== EN.FORM_EXAMPLES[id][key].split('\n').length) failures.push(`template ${id}.${key}: not the same number of lines in English`);
    }
  }
  same(Object.keys(FR.FORM_PRESETS), Object.keys(EN.FORM_PRESETS), 'preset groups');
  // The papers of an idea (its scene poster, its cards) open a template that exists, with a preset that exists, in both languages;
  // a preset only fills fields of its template, and a field picked from a list (the drawing of a poster) gets one of the options.
  same(FR.IDEAS.map((i) => i.print || null), EN.IDEAS.map((i) => i.print || null), 'printables of the ideas');
  for (const [name, content] of [['fr', FR], ['en', EN]]) {
    for (const idea of content.IDEAS) for (const [form, preset] of idea.print || []) if (!FORMS[form] || (preset && !content.FORM_PRESETS[form]?.some((p) => p.id === preset))) failures.push(`idea ${idea.id} (${name}) prints ${form} / ${preset}: not found`);
    for (const [form, list] of Object.entries(content.FORM_PRESETS)) for (const p of list) if (!FORMS[form] || Object.keys(p.values).some((k) => !editableFields(FORMS[form]).includes(k) || (choiceList(form, k, setState(form)) && !choiceList(form, k, setState(form)).includes(p.values[k]))) || !fr[`tools.preset.${form}.${p.id}`] || !en[`tools.preset.${form}.${p.id}`]) failures.push(`preset ${form}.${p.id} (${name}): unknown template, field or label`);
  }
  for (const group of Object.keys(FR.FORM_PRESETS)) if (!fr[`tools.preset.label.${group}`] || !en[`tools.preset.label.${group}`]) failures.push(`presets of ${group}: no label above them`);
  for (const group of Object.keys(FR.FORM_PRESETS)) same(FR.FORM_PRESETS[group].map((x) => [x.id, Object.keys(x.values)]), EN.FORM_PRESETS[group].map((x) => [x.id, Object.keys(x.values)]), `presets of ${group}`);
  const everyText = (value, where, fn) => (typeof value === 'string' ? fn(value, where) : Array.isArray(value) ? value.forEach((x, i) => everyText(x, `${where}[${i}]`, fn)) : value && typeof value === 'object' ? Object.entries(value).forEach(([k, v]) => everyText(v, `${where}.${k}`, fn)) : null);
  for (const [name, content] of [['fr', FR], ['en', EN]]) {
    for (const part of ['IDEAS', 'EXCUSES', 'LETTERS', 'FORM_EXAMPLES', 'FORM_PRESETS']) {
      everyText(content[part], `${name}.${part}`, (text, where) => {
        for (const signers of [1, 2]) for (const recipients of [1, 2]) if (/[{}|]/.test(fillText(renderTemplate(text, { signers, recipients }), { nights: 24 }))) failures.push(`template ${where} s${signers} d${recipients}`);
      });
    }
  }
  // the elf speaks in the first person, in the second language too: no "he" or "she" about the elf
  for (const item of [...EN.IDEAS, ...EN.EXCUSES, ...EN.LETTERS]) if (/\b(he|she|his|hers?|him)\b/i.test(renderTemplate(item.msg, { signers: 1, recipients: 1 }))) failures.push(`English message ${item.id} speaks of the elf in the third person`);
}

// ---- Offline copy: sw.js lists every file the app needs ----
{
  const sw = await fetch('../sw.js').then((r) => r.text());
  const listed = new Set([...sw.matchAll(/^\s*'([^']+)',?$/gm)].map((m) => m[1]));
  const modules = new Set();
  const queue = ['js/main.js'];
  while (queue.length) {
    const file = queue.pop();
    if (modules.has(file)) continue;
    modules.add(file);
    const source = await fetch(`../${file}`).then((r) => r.text());
    for (const m of source.matchAll(/from '\.\/([\w-]+\.js)'/g)) queue.push(`js/${m[1]}`);
  }
  const needed = [...modules, 'index.html', 'css/app.css', 'icon.svg', 'manifest.webmanifest', 'manifest-en.webmanifest', 'js/page-lang.js', 'confidentialite.html', 'credits.html', 'mentions-legales.html', 'css/page.css', 'icons/icon-512.png', 'icons/icon-192.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'fonts/fredoka-vf.woff2', 'fonts/mountains-of-christmas-700.woff2', ...FONTS.map((f) => `fonts/${f.file}`)];
  for (const file of needed) if (!listed.has(file)) failures.push(`offline copy misses ${file} (run: python tools/build_sw.py)`);
  check('offline copy: a version and the start page', /const VERSION = 'lutin-[0-9a-f]{10}'/.test(sw) && listed.has('./'));
}

// ---- Every universe on every kind of document and every format ----
// With the real fonts: a document in its own usual format must fit (no text running
// out of the sheet); in every other format it must at least draw.
await loadAllFonts();
let drawn = 0;
for (const u of UNIVERSES) {
  for (const slot of SLOTS) {
    const usual = slotState(slot, u.id);
    try {
      const scene = buildScene(usual);
      drawn++;
      if (scene.overflow) failures.push(`overflow: ${u.id} / ${slot} in its usual format`);
    } catch (e) {
      failures.push(`error: ${u.id} / ${slot}: ${e.message}`);
    }
    for (const format of FORMATS) {
      for (const orientation of ['portrait', 'landscape']) {
        try {
          buildScene(slotState(slot, u.id, { format, orientation }));
          drawn++;
        } catch (e) {
          failures.push(`error: ${u.id} / ${slot} / ${format} ${orientation}: ${e.message}`);
        }
      }
    }
  }
}
check('matrix drawn: every universe x document x format x orientation', drawn === UNIVERSES.length * SLOTS.length * (1 + FORMATS.length * 2), String(drawn));

const out = document.getElementById('out');
out.textContent = failures.length ? `FAIL\n${failures.join('\n')}` : 'ALL OK';
if (failures.length) out.className = 'fail';
