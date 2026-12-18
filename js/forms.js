// Ready-made templates with fields (toolbox, "Modèles" tab): printable papers for the
// elf season (arrival ticket, adoption certificate, wanted poster, signs, coupons,
// diploma), for Christmas (letters, menu, place cards), games (treasure hunt), lists
// (the plan and the shopping list) and everyday use (prescription, labels, get-well
// card), games (treasure hunt, secret message, colouring page), party (banner of letters)
// and the album of the nights (poster, memory cards). Fields -> text blocks for the
// layout engine, like the invitations. The fields may hold a child's first name, so they
// are never saved (memory only); an untouched field shows its example.
import { FORM_EXAMPLES, REBUS_WORDS } from './content.js';
import { fillText, locale, t } from './i18n.js';
import { renderTemplate } from './templates.js';
import { keepNumbersTogether } from './invitation.js';
import { planIdea } from './plan.js';
import { dayDate, nightCount, nightNumber, seasonDays, seasonOf } from './season.js';
import { getDecorSet } from './decor.js';
import { formatNames } from './signature.js';
import { CODE_MODES, drawsLetters, encode, hasKey, keyPairs } from './cipher.js';
import { albumKey, albumNights } from './album.js';
import { MAZE_LEVELS, MAZE_ROOM, WORD_LEVELS, maze, mazeSize, wordSearch } from './puzzles.js';
import { inlineDrawing } from './layout.js';
import { mulberry32 } from './color.js';
import { cutGrid, noteSizePx, stoneCount } from './formats.js';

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
//  picture is (share of the height, width / height), or true when the template's own
//  design frames the elf's photo (the photo is then offered under its fields) · set: a sheet of different cards,
//  one per line of a field (coupons, place cards, treasure hunt clues); its cards(values,
//  { state, prepare }) may also use the app (the album) · dynamic: fields whose example is
//  computed from the app (the plan, the shopping list) · choices: fields picked from a
//  list instead of typed (a list, or a function of the state) · "~art" a big line
//  drawing to colour in (art: { field, share }) · "~grid" the photos of the nights
//  (grid: { share }) · mirror: the whole card drawn as in a mirror.
// The big drawing in the middle of a scene poster: the drawings of the look in use first, then these
// (every preset poster names its own: a poop for the poop museum, a volcano for the floor of lava).
export const POSTER_DRAWINGS = ['poop', 'toilet-paper', 'volcano', 'flame', 'star', 'heart', 'gift', 'tree-pine', 'santa-hat', 'snowflake', 'snowman', 'candy-cane', 'cookie', 'cake', 'soup', 'lollipop', 'popcorn', 'hamburger', 'chef-hat', 'carrot', 'egg', 'crown', 'castle', 'wand-sparkles', 'rainbow', 'moon-star', 'sparkles', 'lotus', 'pillow', 'teddy-bear', 'baby-bottle', 'backpack', 'bandage', 'hair-dryer', 'bath', 'vacuum', 'camera', 'mic-vocal', 'disco-ball', 'venetian-mask', 'balloon-bunch', 'carousel', 'circus-tent', 'tent', 'life-buoy', 'trophy', 'flag-checkered', 'biplane', 'suitcase', 'rocket', 'cowboy-hat', 'pirate-flag', 'sword', 'dinosaur', 'sea-shell', 'rubber-duck', 'paw-print', 'spider', 'ghost', 'monster', 'spy-hat', 'handcuffs', 'siren', 'vault', 'zap', 'biohazard', 'tornado', 'angry'];
export const TAPE_COLORS = ['jaune', 'rouge', 'orange', 'vert', 'bleu', 'theme'];
export const TAPE_DRAWINGS = ['triangle-alert', 'fingerprint', 'siren', 'biohazard', 'radiation', 'skull', 'construction', 'ban', 'hand', 'zap', 'thermometer', 'rubber-duck', 'laser-grid', 'flame', 'volcano', 'wind', 'poop', 'tornado', 'monster', 'vacuum'];
// The covers of the mini books: the theme's colours, classic book colours, or none (to colour in).
export const BOOK_COLORS = ['theme', 'melange', 'rouge', 'vert', 'bleu', 'marron', 'violet', 'noir', 'trait'];
export const FORM_GROUPS = ['lutin', 'courrier', 'scene', 'noel', 'jeux', 'plans'];

const MAX_CARDS = 48;
const clean = (text) => keepNumbersTogether(String(text).trim());
const lines = (text) => String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, MAX_CARDS);
/** The name of each label, in order: every name as many times as asked (a blank one without names). */
export const labelNames = (v) => {
  const names = lines(v.names);
  return (names.length ? names : ['']).flatMap((name) => Array(Number(v.copies) || 1).fill(name)).slice(0, MAX_CARDS);
};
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
// A joke card: the question up to its "?", the answer after it.
const splitJoke = (line) => {
  const m = String(line).match(/^(.+?\?)\s+(.+)$/u);
  return m ? [m[1], m[2]] : [line, ''];
};
const SOLUTION = ['no', 'yes'];
// A part of a page that can be left out.
const SHOW = ['yes', 'no'];
// The games made by the app use a seed ("Nouvelle grille" picks another one); 1 until then.
const seedOf = (state, id) => Number(state.forms?.[id]?.seed) || 1;
// A grid or a maze is computed once for the same inputs (the preview redraws often).
const made = new Map();
const once = (key, make) => {
  if (!made.has(key)) {
    if (made.size > 60) made.clear();
    made.set(key, make());
  }
  return made.get(key);
};
const shuffled = (list, rng) => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const preferred = (icons, wanted) => wanted.find((w) => icons.includes(w)) || icons[0];
const MAZE_GOALS = ['gift', 'treasure-chest', 'star', 'crown', 'gem', 'heart', 'cake'];
// Bingo: the drawings of the theme first, then Christmas ones, so a card never repeats a drawing.
const BINGO_MORE = ['christmas-tree', 'gift', 'star', 'snowflake', 'candy-cane', 'bell', 'santa-hat', 'christmas-stocking', 'sack', 'cookie', 'teddy-bear', 'moon-star', 'heart', 'lollipop', 'candy', 'mail', 'music', 'balloon', 'crown', 'rocket', 'fish', 'owl', 'sun', 'cloud'];
export const bingoPool = (decorSet, side) => [...new Set([...getDecorSet(decorSet).icons, ...BINGO_MORE])].slice(0, side === 4 ? 20 : 12);

// A rebus: the words that have a drawing become the drawing ("le cadeau" -> "le" + a gift).
// Plurals in -s / -x find their singular; "l'étoile" keeps its "l'".
const fold = (w) => w.replace(/œ/giu, 'oe').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const REBUS = new Map(REBUS_WORDS.map(([word, icon]) => [fold(word), icon]));
const rebusIcon = (word) => {
  const w = fold(word);
  return REBUS.get(w) || (/[sx]$/.test(w) ? REBUS.get(w.slice(0, -1)) : null) || (/es$/.test(w) ? REBUS.get(w.slice(0, -2)) : null);
};
export const rebusText = (text) => String(text).replace(/\p{L}+(?:-\p{L}+)*/gu, (w) => {
  const icon = rebusIcon(w);
  return icon ? inlineDrawing(icon) : w;
});
/** The words a rebus knows, for the hint under its fields. */
export const rebusWords = () => [...new Set(REBUS_WORDS.map(([word]) => word))];

// The title of the album papers: the elves' names when there are some.
const albumTitle = (state) => (state.signers.length ? t('tools.form.album.title.names', { names: formatNames(state.signers, t('signature.and')), nights: nightCount(state) }) : '');
const nightLabel = (state, day) => t('plan.night.date', { n: nightNumber(state, day), date: dayDate(state, day).toLocaleDateString(locale, { day: 'numeric', month: 'long' }) });
/** Columns and rows of a grid of `n` nights: 4 x 6 upright and 6 x 4 across for 24, one more column past 24. */
const nightsGrid = (n, landscape) => {
  const cols = landscape ? (n > 24 ? 7 : 6) : n > 24 ? 5 : 4;
  return { cols, rows: Math.ceil(n / cols) };
};

export const FORMS = {
  adoption: {
    group: 'lutin',
    design: 'certificate',
    photo: true,
    fields: ['title', 'office', 'number', 'elf', 'family', 'date', 'promises', 'sign1', 'sign2'],
    multiline: ['promises'],
    elves: false,
    kids: true,
    suggest: 'perenoel',
    start: { format: 'a4', orientation: 'landscape', fillSheet: false },
    dynamic: { elf: (state) => state.signers?.[0] || '' },
    style: {},
    centered: [],
  },
  recherche: {
    group: 'scene',
    design: 'wanted',
    photo: true,
    fields: ['title', 'subtitle', 'elf', 'seen', 'traits', 'reward', 'warning', 'stamp', 'paper'],
    choices: { paper: ['vieux', 'sans'] },
    multiline: ['traits', 'warning'],
    elves: false,
    kids: false,
    suggest: 'police',
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    dynamic: { elf: (state) => state.signers?.[0] || '' },
    style: {},
    centered: [],
  },
  panneau: {
    group: 'scene',
    design: 'doorSign',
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
    design: 'coupon',
    fields: ['title', 'lead', 'items', 'closing', 'fine', 'number'],
    multiline: ['items'],
    elves: false,
    kids: false,
    start: { format: 'etiquette', orientation: 'landscape', fillSheet: false },
    style: {},
    centered: [],
    set: { field: 'items', cards: (v) => lines(v.items).map(() => []) },
  },
  diplome: {
    group: 'lutin',
    design: 'diploma',
    fields: ['title', 'subtitle', 'to', 'text', 'date', 'sign1', 'sign2'],
    multiline: ['text'],
    elves: false,
    kids: true,
    suggest: 'perenoel',
    start: { format: 'a4', orientation: 'landscape', fillSheet: false },
    style: {},
    centered: [],
  },
  // A real prescription (design: see designs.js): letterhead, date, patient, the treatment line
  // by line ("Remedy : how to take it"), refills, stamp and signature, with an elf touch.
  ordonnance: {
    group: 'lutin',
    design: 'prescription',
    fields: ['doctor', 'specialty', 'address', 'date', 'patient', 'age', 'treatment', 'renewal', 'stamp', 'footer'],
    multiline: ['address', 'treatment', 'footer'],
    elves: false,
    kids: true,
    suggest: 'medecin',
    start: { format: 'a5', orientation: 'portrait', fillSheet: false },
    dynamic: {
      doctor: (state) => t('design.rx.doctor', { name: state.signers?.[0] || t('design.rx.doctorDefault') }),
      date: () => t('design.rx.date', { date: new Date().toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) }),
    },
    style: {},
    centered: [],
  },
  // Kindness challenges: one card per challenge, to leave in the morning.
  defis: {
    group: 'lutin',
    design: 'challengeCard',
    fields: ['title', 'challenges', 'done'],
    multiline: ['challenges'],
    elves: false,
    kids: false,
    start: { format: 'a6', orientation: 'portrait', fillSheet: false },
    style: {},
    centered: [],
    set: { field: 'challenges', cards: (v) => lines(v.challenges).map(() => []) },
  },
  // The front page of the North Pole Gazette.
  gazette: {
    group: 'scene',
    design: 'newspaper',
    photo: true,
    fields: ['name', 'price', 'headline', 'caption', 'article', 'weather', 'ads'],
    multiline: ['article', 'ads'],
    elves: false,
    kids: false,
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    style: {},
    centered: [],
  },
  // Elf-sized things to cut out: a door, mini book covers, little signs, footprints. Each kind
  // offers only its own fields. The mini books may have their inside printed on the back of the
  // sheet: two cards, the covers and the insides, each repeated over a sheet of its own when
  // printed (so the printer's double-sided flip puts each inside behind a cover whatever the format).
  accessoires: {
    group: 'scene',
    design: 'miniatures',
    fields: ['kind', 'name', 'books', 'bookColor', 'inside', 'author', 'signs'],
    choices: { kind: ['door', 'books', 'signs', 'footprints'], bookColor: BOOK_COLORS, inside: SHOW },
    onlyIf: { name: ['kind', 'door'], books: ['kind', 'books'], bookColor: ['kind', 'books'], inside: ['kind', 'books'], author: 'inside', signs: ['kind', 'signs'] },
    set: {
      hint: (v) => (v('kind') === 'books' ? (v('inside') === 'no' ? 'minibooks' : 'minibooksInside') : null),
      cards: (v) => (v.kind === 'books' && v.inside !== 'no' ? [[], []] : [[]]),
      ownSheets: (v) => v('kind') === 'books' && v('inside') !== 'no',
    },
    multiline: ['books', 'signs'],
    elves: false,
    kids: false,
    start: { format: 'a5', orientation: 'portrait', fillSheet: false },
    dynamic: { name: (state) => state.signers?.[0] || '' },
    style: {},
    centered: [],
  },
  // Elf scenes (poop museum, floor is lava, spa…): the poster of the scene, and its little
  // cards (museum labels, tickets, North Pole bills). The ideas of the idea box link to them.
  // A real ticket (design: see designs.js): band, film, date, show, room, row, seat, price,
  // number, a tear-off stub with a barcode. One per ticket asked: the seat and the number go up.
  ticket: {
    group: 'scene',
    design: 'ticket',
    fields: ['count', 'cinema', 'film', 'date', 'time', 'room', 'row', 'seat', 'price', 'number', 'validity'],
    choices: { count: ['1', '2', '4', '6', '8', '10'] },
    multiline: ['validity'],
    elves: false,
    kids: false,
    start: { format: 'etiquette', orientation: 'landscape', fillSheet: false },
    style: {},
    centered: [],
    set: { hint: 'tickets', cards: (v) => Array.from({ length: Number(v.count) || 1 }, () => []) },
  },
  // A fairground ticket as torn off a roll: what it is good for in big letters, the ride, a
  // number at both ends that goes up with each ticket.
  ticketmanege: {
    group: 'scene',
    design: 'rideTicket',
    fields: ['count', 'fair', 'ride', 'offer', 'price', 'number', 'note'],
    choices: { count: ['1', '2', '4', '6', '8', '10', '20'] },
    multiline: [],
    elves: false,
    kids: false,
    suggest: 'manege',
    start: { format: 'etiquette', orientation: 'landscape', fillSheet: false },
    style: {},
    centered: [],
    set: { hint: 'rideTickets', cards: (v) => Array.from({ length: Number(v.count) || 1 }, () => []) },
  },
  // The boarding pass: the elf's arrival ticket (the passenger is the first elf), or any flight.
  billet: {
    group: 'scene',
    design: 'boarding',
    fields: ['airline', 'from', 'fromCity', 'to', 'toCity', 'passenger', 'flight', 'date', 'boarding', 'gate', 'seat', 'travelClass', 'mission'],
    multiline: ['mission'],
    elves: false,
    kids: true,
    suggest: 'perenoel',
    start: { format: 'a5', orientation: 'landscape', fillSheet: false },
    dynamic: { passenger: (state) => state.signers?.[0] || '' },
    style: {},
    centered: [],
  },
  // A train ticket as wide as the page (two per sheet): the railway, the route, platform, car and
  // seat, a stub to punch. One per ticket asked: the seat and the number go up.
  billettrain: {
    group: 'scene',
    design: 'trainTicket',
    fields: ['count', 'company', 'from', 'to', 'date', 'time', 'platform', 'coach', 'seat', 'travelClass', 'price', 'number', 'note'],
    choices: { count: ['1', '2', '4', '6', '8', '10'] },
    multiline: ['note'],
    elves: false,
    kids: false,
    suggest: 'cowboy',
    start: { format: 'a5', orientation: 'landscape', fillSheet: false },
    style: {},
    centered: [],
    set: { hint: 'trainTickets', cards: (v) => Array.from({ length: Number(v.count) || 1 }, () => []) },
  },
  // A show ticket (concert, circus, race), long like a concert ticket, four per sheet: the stub
  // on the left with zone, row and seat. One per ticket asked: the seat and the number go up.
  spectacle: {
    group: 'scene',
    design: 'showTicket',
    fields: ['count', 'venue', 'show', 'tagline', 'date', 'time', 'zone', 'row', 'seat', 'price', 'number', 'note'],
    choices: { count: ['1', '2', '4', '6', '8', '10'] },
    multiline: ['note'],
    elves: false,
    kids: false,
    suggest: 'cirque',
    start: { format: 'a6', orientation: 'landscape', fillSheet: false },
    style: {},
    centered: [],
    set: { hint: 'showTickets', cards: (v) => Array.from({ length: Number(v.count) || 1 }, () => []) },
  },
  affiche: {
    group: 'scene',
    design: 'eventPoster',
    fields: ['title', 'sub', 'drawing', 'details', 'bottom', 'by'],
    choices: { drawing: (state) => [...new Set([...getDecorSet(state.decorSet).icons, ...POSTER_DRAWINGS])] },
    multiline: ['details'],
    elves: true,
    kids: false,
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    // The line at the very bottom: "Hosted by" the elves who sign, to rewrite as wanted; empty, it is left out.
    dynamic: { by: (state) => (state.signers?.length ? t('design.poster.by', { names: formatNames(state.signers, t('signature.and')) }) : '') },
    style: { title: [1.5, 0], sub: [0.7, 0.1], details: [0.62, 0.6], bottom: [0.55, 0.6] },
    centered: ['title', 'sub', 'details', 'bottom'],
  },
  // Each kind of little card looks like the real thing (see smallCard in designs.js).
  cartons: {
    group: 'scene',
    design: 'smallCard',
    fields: ['kind', 'top', 'items', 'bottom'],
    choices: { kind: ['musee', 'ticket', 'billet', 'commande', 'dossard', 'bocal', 'bulle', 'scelle', 'simple'] },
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
  // The fine slip of the elf police, to leave under the wiper of a toy car or on a badly parked cuddly
  // toy: the offence ticked among other boxes, the fine, the agent's signature and a stamp. One per
  // copy asked: the number goes up.
  contravention: {
    group: 'scene',
    design: 'fineNotice',
    fields: ['count', 'authority', 'title', 'offender', 'place', 'date', 'time', 'reason', 'others', 'fine', 'agent', 'number', 'note'],
    choices: { count: ['1', '2', '4'] },
    multiline: ['reason', 'others', 'note'],
    elves: false,
    kids: false,
    suggest: 'police',
    start: { format: 'a6', orientation: 'portrait', fillSheet: false },
    dynamic: { agent: (state) => state.signers?.[0] || '' },
    style: {},
    centered: [],
    set: { hint: 'fines', cards: (v) => Array.from({ length: Number(v.count) || 1 }, () => []) },
  },
  seau: {
    group: 'scene',
    design: 'popcornBucket',
    fields: ['size', 'text', 'look'],
    choices: { size: ['geant', 'grand', 'petit'], look: ['plein', 'trait'] },
    multiline: [],
    elves: false,
    kids: false,
    suggest: 'cinema',
    start: { format: 'a4', orientation: 'landscape', fillSheet: false },
    style: {},
    centered: [],
    set: { hint: 'bucket', cards: (v) => (v.size === 'geant' ? [[], []] : [[]]) },
  },
  lettrepn: {
    group: 'courrier',
    design: 'santaLetter',
    fields: ['title', 'address', 'hello', 'bye'],
    multiline: ['address'],
    elves: false,
    kids: false,
    suggest: 'perenoel',
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    style: {},
    centered: [],
  },
  listenoel: {
    group: 'plans',
    design: 'wishList',
    // The words printed on the list can be changed; the name, the age and the wishes may be typed or left for the child's hand.
    // The name, the age, the "I was" boxes and the drawing frame can also be left out entirely.
    fields: ['title', 'subtitle', 'nameShow', 'nameLabel', 'name', 'ageShow', 'ageLabel', 'age', 'wasShow', 'wasLabel', 'sage', 'want', 'wantLines', 'wantItems', 'give', 'giveLines', 'giveItems', 'drawingShow', 'drawing'],
    choices: { nameShow: SHOW, ageShow: SHOW, wasShow: SHOW, drawingShow: SHOW, wantLines: ['4', '6', '8', '10', '12', '14', '16'], giveLines: ['0', '2', '3', '4', '5'] },
    onlyIf: { nameLabel: 'nameShow', name: 'nameShow', ageLabel: 'ageShow', age: 'ageShow', wasLabel: 'wasShow', sage: 'wasShow', give: 'giveLines', giveItems: 'giveLines', drawing: 'drawingShow' },
    multiline: ['wantItems', 'giveItems'],
    elves: false,
    kids: false,
    suggest: 'perenoel',
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    style: {},
    centered: [],
  },
  reponsepn: {
    group: 'courrier',
    design: 'santaReply',
    fields: ['header', 'date', 'hello', 'body', 'closing', 'signer', 'ps'],
    multiline: ['body'],
    elves: false,
    kids: true,
    suggest: 'perenoel',
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    dynamic: { date: () => t('design.rx.date', { date: new Date().toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) }) },
    style: {},
    centered: [],
  },
  // The envelopes, two models. Classic: to post, cut out of one sheet and folded (about C6: a sheet
  // folded in four goes in), the outside on the first page, the lining on a second one printed on
  // the back of the sheet. Large: two whole sheets, the front and the back, taped back to back
  // with the elf (or a present) inside.
  enveloppe: {
    group: 'courrier',
    design: (v) => (v('model') === 'grand' ? 'bigEnvelope' : 'envelope'),
    fields: ['model', 'to', 'from', 'mention', 'fragile', 'border', 'inside', 'note'],
    choices: { model: ['classique', 'grand'], border: SHOW, inside: SHOW },
    onlyIf: { fragile: ['model', 'grand'], inside: ['model', 'classique'], note: 'inside' },
    multiline: ['to', 'from'],
    elves: false,
    kids: false,
    suggest: 'perenoel',
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    style: {},
    centered: [],
    set: { hint: 'envelope', cards: (v) => (v.model !== 'grand' && v.inside === 'no' ? [[]] : [[], []]) },
  },
  menu: {
    group: 'noel',
    design: 'menuCard',
    fields: ['title', 'subtitle', 'starter', 'main', 'dessert', 'drinks', 'chef'],
    multiline: [],
    elves: false,
    kids: false,
    suggest: 'perenoel',
    start: { format: 'a5', orientation: 'portrait', fillSheet: false },
    style: {},
    centered: [],
  },
  marqueplace: {
    group: 'noel',
    design: 'placeCard',
    fields: ['top', 'names'],
    multiline: ['names'],
    elves: false,
    kids: false,
    suggest: 'perenoel',
    start: { format: 'etiquette', orientation: 'landscape', fillSheet: false },
    style: {},
    centered: [],
    set: { field: 'names', cards: (v) => lines(v.names).map(() => []) },
  },
  chasse: {
    group: 'jeux',
    design: 'clueCard',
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
        // The pirate code is drawn letter by letter: drawings a little narrower than a letter, taller lines.
        const drawn = drawsLetters(v.mode) ? { drawEm: 0.9, lineScale: 1.2 } : {};
        const cards = [[para(v.title, 0.7), para(encode(v.message, v.mode), 1, { gapBefore: 0.5, ...drawn }), para(v.hint, 0.5, { gapBefore: 0.7 })].filter(filled)];
        const how = ['numbers', 'morse', 'pigpen'].includes(v.mode) ? `tools.form.code.key.how.${v.mode}` : 'tools.form.code.key.how';
        if (hasKey(v.mode)) cards.push([para(prepare(t('tools.form.code.key.title')), 0.8), para(keyPairs(v.mode).join(' '), 0.85, { gapBefore: 0.5, ...drawn }), para(prepare(t(how)), 0.5, { gapBefore: 0.6 })]);
        return cards;
      },
    },
  },
  motsmeles: {
    group: 'jeux',
    fields: ['level', 'solution', 'title', 'words', 'hint'],
    choices: { level: WORD_LEVELS, solution: SOLUTION },
    multiline: ['words', 'hint'],
    elves: false,
    kids: false,
    reroll: true,
    start: { format: 'a4', orientation: 'portrait', fillSheet: false, decor: false },
    style: {},
    centered: ['title', 'words', 'hint'],
    dynamic: { hint: (state) => t(`tools.form.motsmeles.hint.${formValue(state, 'motsmeles', 'level')}`) },
    set: {
      hint: 'puzzle',
      cards: (v, { state, prepare }) => {
        const seed = seedOf(state, 'motsmeles');
        const ws = once(`ws|${v.level}|${seed}|${v.words}`, () => wordSearch(lines(v.words), { level: v.level, seed }));
        const grid = (solution) => ({ photo: { share: 0.6, ratio: 1, puzzle: { kind: 'wordsearch', size: ws.size, grid: ws.grid, placed: solution ? ws.placed : null } }, gapBefore: 0.45 });
        const cards = [[para(v.title, 1), grid(false), para(ws.placed.map((p) => p.word).join('   '), 0.5, { gapBefore: 0.5 }), para(v.hint, 0.42, { gapBefore: 0.4 })].filter((b) => !b.paragraphs || filled(b))];
        if (v.solution === 'yes') cards.push([para(prepare(t('tools.puzzle.solution')), 0.9), grid(true)]);
        return cards;
      },
    },
  },
  labyrinthe: {
    group: 'jeux',
    fields: ['level', 'drawing', 'solution', 'title', 'hint'],
    choices: { level: MAZE_LEVELS, drawing: (state) => getDecorSet(state.decorSet).icons, solution: SOLUTION },
    multiline: ['hint'],
    elves: false,
    kids: false,
    reroll: true,
    start: { format: 'a4', orientation: 'portrait', fillSheet: false, decor: false },
    style: {},
    centered: ['title', 'hint'],
    dynamic: { drawing: (state) => preferred(getDecorSet(state.decorSet).icons, MAZE_GOALS) },
    set: {
      hint: 'puzzle',
      cards: (v, { state, prepare }) => {
        const seed = seedOf(state, 'labyrinthe');
        const [cols, rows] = mazeSize(v.level, state.orientation);
        const m = once(`mz|${cols}|${rows}|${seed}`, () => maze(cols, rows, seed));
        const block = (solution) => ({ photo: { share: 0.72, ratio: cols / (rows + MAZE_ROOM), puzzle: { kind: 'maze', cols, rows, walls: m.walls, path: solution ? m.path : null, startIcon: 'footprints', endIcon: v.drawing } }, gapBefore: 0.4 });
        const cards = [[para(v.title, 1), block(false), para(v.hint, 0.5, { gapBefore: 0.4 })].filter((b) => !b.paragraphs || filled(b))];
        if (v.solution === 'yes') cards.push([para(prepare(t('tools.puzzle.solution')), 0.9), block(true)]);
        return cards;
      },
    },
  },
  calendrier: {
    group: 'jeux',
    fields: ['title', '~calendar', 'hint'],
    multiline: ['hint'],
    elves: false,
    kids: false,
    start: { format: 'a4', orientation: 'portrait', fillSheet: false, outline: true, decor: false },
    calendar: { share: 0.8 },
    style: { title: [1.1, 0], '~calendar': [0, 0.45], hint: [0.55, 0.5] },
    centered: ['title', 'hint'],
  },
  rebus: {
    group: 'jeux',
    fields: ['title', 'message', 'hint'],
    multiline: ['message', 'hint'],
    elves: true,
    kids: true,
    rebus: ['message'],
    fieldsHint: () => t('tools.form.rebus.words', { words: rebusWords().join(', ') }),
    start: { format: 'a5', orientation: 'landscape', fillSheet: false },
    style: { title: [0.85, 0], message: [1, 0.6], hint: [0.5, 0.7] },
    centered: ['title', 'message', 'hint'],
  },
  bingo: {
    group: 'jeux',
    fields: ['size', 'title', 'players', 'hint'],
    choices: { size: ['3', '4'] },
    multiline: ['players', 'hint'],
    elves: false,
    kids: false,
    reroll: true,
    start: { format: 'a5', orientation: 'portrait', fillSheet: false },
    style: {},
    centered: ['title', 'players', 'hint'],
    set: {
      hint: 'bingo',
      cards: (v, { state, prepare }) => {
        const side = Number(v.size) === 4 ? 4 : 3;
        const pool = bingoPool(state.decorSet, side);
        const seed = seedOf(state, 'bingo');
        const grid = (icons, cols, share) => ({ photo: { share, ratio: cols / Math.ceil(icons.length / cols), grid: { cols, rows: Math.ceil(icons.length / cols), cell: 1, items: icons.map((art) => ({ art })), style: 'color' } }, gapBefore: 0.4 });
        const players = lines(v.players);
        const cards = (players.length ? players : ['']).map((name, k) => {
          const icons = shuffled(pool, mulberry32(seed * 7919 + k * 104729 + 3)).slice(0, side * side);
          return [para(v.title, 0.9), para(name, 0.7, { gapBefore: 0.2 }), grid(icons, side, 0.6), para(v.hint, 0.4, { gapBefore: 0.4 })].filter((b) => !b.paragraphs || filled(b));
        });
        // The drawings to pull out of a hat: every drawing of the game, to cut out.
        cards.push([para(prepare(t('tools.form.bingo.calls')), 0.8), grid(pool, side === 4 ? 4 : 3, 0.78)]);
        return cards;
      },
    },
  },
  tupreferes: {
    group: 'jeux',
    fields: ['title', 'questions'],
    multiline: ['questions'],
    elves: false,
    kids: false,
    start: { format: 'a6', orientation: 'portrait', fillSheet: false },
    style: {},
    centered: ['title', 'questions'],
    set: { field: 'questions', cards: (v) => lines(v.questions).map((q) => [para(v.title, 0.6), para(q, 0.85, { gapBefore: 0.4 })].filter(filled)) },
  },
  blagues: {
    group: 'jeux',
    fields: ['title', 'jokes'],
    multiline: ['jokes'],
    elves: false,
    kids: false,
    start: { format: 'a6', orientation: 'portrait', fillSheet: false },
    style: {},
    centered: ['title', 'jokes'],
    set: {
      field: 'jokes',
      hint: 'jokes',
      cards: (v) =>
        lines(v.jokes).map((joke) => {
          const [question, answer] = splitJoke(joke);
          return [para(v.title, 0.5), para(question, 0.85, { gapBefore: 0.35 }), para(answer, 0.6, { gapBefore: 0.7 })].filter(filled);
        }),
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
    group: 'noel',
    design: 'pennant',
    fields: ['text'],
    multiline: [],
    elves: false,
    kids: false,
    start: { format: 'a6', orientation: 'portrait', fillSheet: false },
    style: {},
    centered: ['text'],
    set: { hint: 'letters', cards: (v) => letters(v.text).map((c) => [para(c, 3.4)]) },
  },
  // Caution tape (crime scene, danger, toxic…): strips across the sheet, to cut out and tape end to end.
  bandeau: {
    group: 'scene',
    design: 'tape',
    fields: ['text', 'text2', 'colors', 'pattern', 'drawing', 'strips', 'paper'],
    choices: { colors: TAPE_COLORS, pattern: ['simple', 'bords', 'blocs'], drawing: (state) => [...new Set([...TAPE_DRAWINGS, ...getDecorSet(state.decorSet).icons])], strips: ['3', '4', '5'], paper: ['plein', 'clair'] },
    multiline: [],
    elves: false,
    kids: false,
    start: { format: 'a4', orientation: 'landscape', fillSheet: false },
    fieldsHint: () => t('tools.form.bandeau.hint'),
    style: {},
    centered: [],
  },
  // Stones for the floor-is-lava game: rocks, puddles of lava or cushions to cut out and lay flat on the floor.
  dalles: {
    group: 'jeux',
    design: 'stones',
    fields: ['kind', 'size', 'count', 'paper', 'mark', 'text'],
    choices: { kind: ['rochers', 'lave', 'coussins'], size: ['geant', 'grand', 'moyen', 'petit'], count: ['feuille', '10', '15', '20', '30', '40', '50'], paper: ['plein', 'clair'], mark: ['numero', 'rien', 'pas'] },
    multiline: [],
    elves: false,
    kids: false,
    suggest: 'lave',
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    fieldsHint: () => t('tools.form.dalles.hint'),
    style: {},
    centered: [],
    // One card per sheet of stones (as many as the count asks), numbered on from sheet to sheet.
    set: {
      hint: (v) => (v('count') === 'feuille' ? null : v('mark') === 'numero' && !v('text').trim() ? 'stones' : 'stonesPlain'),
      pages: true,
      cards: (v, { state }) => {
        const g = cutGrid(noteSizePx(state.format, state.orientation), v.size);
        const perSheet = g.cols * g.rows;
        return Array.from({ length: Math.ceil(stoneCount(v.count, perSheet) / perSheet) }, () => []);
      },
    },
  },
  // Stains and little poops to cut out and stick on walls, doors and the bathroom mirror.
  taches: {
    group: 'jeux',
    design: 'stains',
    fields: ['kind', 'color', 'faces', 'size', 'paper'],
    choices: { kind: ['melange', 'taches', 'crottes'], color: ['marron', 'vert', 'rouge', 'theme'], faces: ['oui', 'non'], size: ['grand', 'moyen', 'petit'], paper: ['plein', 'clair'] },
    multiline: [],
    elves: false,
    kids: false,
    suggest: 'caca',
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    fieldsHint: () => t('tools.form.taches.hint'),
    style: {},
    centered: [],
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
    dynamic: { title: albumTitle, subtitle: (state) => t('tools.form.album.subtitle.year', { year: seasonOf(state) }) },
  },
  souvenirs: {
    group: 'plans',
    design: 'polaroid',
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
        const nights = albumNights(state);
        if (!nights.length) return [[para(v.title, 0.6), { photo: { share: 0.5, ratio: 1 }, gapBefore: 0.4 }, para(prepare(t('album.cards.empty')), 0.6, { gapBefore: 0.4 })]];
        return nights.map((n) => {
          const caption = (state.albumNotes?.[n] || planIdea(state, n)?.title || '').trim();
          return [
            para(v.title, 0.45),
            { photo: { share: 0.56, ratio: 1, key: albumKey(n) }, gapBefore: 0.3 },
            para(prepare(nightLabel(state, n)), 0.8, { gapBefore: 0.35 }),
            caption ? para(prepare(clean(caption)), 0.6, { gapBefore: 0.2 }) : null,
          ].filter((b) => b && (!b.paragraphs || filled(b)));
        });
      },
    },
  },
  // The elf's mission report to Santa, filled from the app (designs.js).
  rapport: {
    group: 'plans',
    design: 'missionReport',
    fields: ['title', 'to', 'verdict', 'note'],
    multiline: ['note'],
    elves: false,
    kids: true,
    suggest: 'lutins',
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    style: {},
    centered: [],
  },
  // A little book of 8 pages folded from one sheet: cover, six photos of the album, back.
  livret: {
    group: 'plans',
    design: 'zine',
    fields: ['title', 'back'],
    multiline: [],
    elves: false,
    kids: false,
    suggest: 'lutins',
    start: { format: 'a4', orientation: 'landscape', fillSheet: false },
    dynamic: { title: albumTitle },
    style: {},
    centered: [],
  },
  plan: {
    group: 'plans',
    design: 'planner',
    fields: ['title'],
    multiline: [],
    elves: false,
    kids: false,
    suggest: 'lutins',
    start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    style: {},
    centered: [],
  },
  courses: {
    group: 'plans',
    design: 'shopping',
    fields: ['title'],
    multiline: [],
    elves: false,
    kids: false,
    suggest: 'lutins',
    start: { format: 'a5', orientation: 'portrait', fillSheet: false },
    style: {},
    centered: [],
  },
  // One label per name and per copy asked (a whole sheet of the same name, or a few for each
  // gift of the family); without a name, blank labels to fill in by hand. Two looks: the theme's
  // (its letters, its frame, its drawings: the text written like a note) or a gift tag drawn on its own.
  etiquette: {
    group: 'noel',
    design: (v) => (v('model') === 'cadeau' ? 'giftTag' : null),
    fields: ['model', 'top', 'names', 'copies', 'bottom'],
    choices: { model: ['theme', 'cadeau'], copies: ['1', '2', '3', '4', '5', '10'] },
    multiline: ['names'],
    elves: false,
    kids: false,
    start: { format: 'etiquette', orientation: 'landscape', fillSheet: false },
    style: {},
    centered: [],
    set: {
      hint: 'labels',
      cards: (v) =>
        labelNames(v).map((name) =>
          [para(v.top, 0.6), name ? para(name, 1.5, { gapBefore: 0.1 }) : { rules: 1, scale: 1.2, gapBefore: 0.3 }, para(v.bottom, 0.55, { gapBefore: 0.25 })].filter((b) => b.rules || filled(b)),
        ),
    },
  },
  retablissement: {
    group: 'courrier',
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
  // A list to fill in by hand (it may stay blank): a title, lines with a box, a star, a heart, a number or a dot.
  liste: { group: 'plans', design: 'notepad', fields: ['title', 'sub', 'items', 'lines', 'bullet'],
    choices: { lines: ['6', '8', '10', '12', '15'], bullet: ['case', 'etoile', 'coeur', 'numero', 'puce'] },
    multiline: ['items'], elves: false, kids: false, start: { format: 'a5', orientation: 'portrait', fillSheet: false }, style: {}, centered: [] },
  // A scoreboard: a column per player (names typed or left blank), a row per round, the total and the winner.
  scores: { group: 'jeux', design: 'scoreboard', fields: ['title', 'game', 'players', 'count', 'rounds', 'round', 'winner'],
    choices: { count: ['2', '3', '4', '5', '6'], rounds: ['5', '8', '10', '12'] },
    multiline: ['players'], elves: false, kids: false, start: { format: 'a4', orientation: 'landscape', fillSheet: false }, style: {}, centered: [] },
  // A restaurant menu written entirely: the name, the title, sections ("Desserts :") and dishes ("Dish : price").
  carte: { group: 'noel', design: 'restaurantMenu', fields: ['name', 'title', 'sub', 'items', 'bottom'], multiline: ['items'],
    elves: false, kids: false, start: { format: 'a5', orientation: 'portrait', fillSheet: false },
    fieldsHint: () => t('tools.form.carte.hint'), style: {}, centered: [] },
  // The child's letter to the elf, written by hand: "Dear elf", prompts with writing lines, a drawing, "Signed:".
  lettrelutin: { group: 'courrier', design: 'elfLetter', fields: ['title', 'hello', 'prompts', 'drawing', 'bye', 'tip'], multiline: ['prompts'],
    elves: false, kids: true, start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    dynamic: { hello: (state) => (state.signers?.length > 1 ? t('design.elfletter.hello.many', { names: formatNames(state.signers, t('signature.and')) }) : state.signers?.length ? t('design.elfletter.hello', { name: state.signers[0] }) : '') },
    fieldsHint: () => t('tools.form.lettrelutin.hint'), style: {}, centered: [] },
  // An elf-sized letter to fold in four and its envelope to cut out, fold and glue, on one sheet.
  minilettre: { group: 'courrier', design: 'miniLetter', fields: ['message', 'to', 'from'], multiline: ['message'],
    elves: true, kids: true, start: { format: 'a4', orientation: 'portrait', fillSheet: false },
    dynamic: { from: (state) => formatNames(state.signers || [], t('signature.and')) }, style: {}, centered: [] },
};
export const FORM_IDS = Object.keys(FORMS);

// Families: templates that look alike share one tile of the catalog (the letters, the puzzles…),
// and a row of chips above their fields goes from one to the other. Each keeps its own fields,
// look and links; the members of a family sit in the same group.
export const FORM_FAMILIES = {
  certificats: ['adoption', 'diplome'],
  lettres: ['lettrepn', 'reponsepn', 'lettrelutin', 'minilettre'],
  affiches: ['affiche', 'recherche', 'panneau', 'bandeau'],
  tickets: ['ticket', 'billettrain', 'billet', 'spectacle', 'ticketmanege', 'contravention', 'cartons'],
  menus: ['menu', 'carte'],
  enigmes: ['code', 'rebus', 'motsmeles', 'labyrinthe'],
  cartesjeu: ['tupreferes', 'blagues'],
  coloriages: ['coloriage', 'calendrier'],
  souvenirs: ['album', 'souvenirs', 'livret'],
  listes: ['liste', 'listenoel', 'courses'],
  decoupages: ['dalles', 'taches'],
};

/** The family of a template, or null. */
export const familyOf = (id) => Object.keys(FORM_FAMILIES).find((f) => FORM_FAMILIES[f].includes(id)) || null;

export const getForm = (id) => FORMS[id] || FORMS.ordonnance;

/** The fields the parent can change (the photo and the writing lines are not fields). */
export const editableFields = (form) => form.fields.filter((key) => !key.startsWith('~'));

/**
 * Whether a field is offered: not when the part of the page it belongs to was left out. form.onlyIf
 * names the choice that decides ("no" or "0" leaves it out), or [choice, value]: only with that
 * value (a field of one model); the choice itself must be offered too.
 */
export const fieldShown = (state, id, key) => {
  const by = FORMS[id].onlyIf?.[key];
  if (!by) return true;
  const [choice, wanted] = Array.isArray(by) ? by : [by, null];
  const value = formValue(state, id, choice);
  return (wanted ? value === wanted : !['no', '0'].includes(value)) && fieldShown(state, id, choice);
};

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
    value = computed || fillText(renderTemplate(FORM_EXAMPLES[id]?.[key] || '', { signers: Math.max(1, state.signers.length), recipients: state.recipients }), { nights: nightCount(state) });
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

/** Does each card of the set fill a sheet of its own when printed (a front and its back side)? */
export function formOwnSheets(state) {
  const id = formId(state);
  return !!FORMS[id].set?.ownSheets?.((key) => formValue(state, id, key));
}

/** Is the whole card drawn as in a mirror (a secret message written in mirror writing)? */
export function formMirror(state) {
  const id = formId(state);
  return !!FORMS[id].mirror?.(state);
}

/** The design that draws the template (designs.js), or null when it is made of text blocks; a template may offer both (the label). */
export function formDesign(state, id = formId(state)) {
  const design = FORMS[id]?.design;
  return typeof design === 'function' ? design((key) => formValue(state, id, key)) : design || null;
}

/** Text blocks of the current template (and of the card `state.card` for a set). */
export function formBlocks(state, { prepare = (s) => s, signature = [], align = 'center' } = {}) {
  const id = formId(state);
  const form = FORMS[id];
  if (formDesign(state, id)) return []; // drawn by its own design (designs.js), not as text blocks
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
      // The photos of the nights as a grid of cells a little wider than tall: 4 x 6 on a portrait sheet, 6 x 4 on a landscape one (for 24 nights).
      const days = seasonDays(state);
      const { cols, rows } = nightsGrid(days.length, state.orientation === 'landscape');
      const cell = 1.2; // width / height of a cell
      const items = days.map((day) => ({ night: nightNumber(state, day), key: albumKey(day) }));
      blocks.push({ photo: { share: form.grid.share, ratio: (cols * cell) / rows, grid: { cols, rows, cell, items } }, gapBefore: form.style['~grid']?.[1] ?? 0.5 });
      continue;
    }
    if (key === '~calendar') {
      // The calendar of the mornings: one numbered box per night of the elf, each with a drawing of the theme to colour in (4 x 6, or 6 x 4 in landscape, for 24).
      const icons = getDecorSet(state.decorSet).icons;
      const count = nightCount(state);
      const { cols, rows } = nightsGrid(count, state.orientation === 'landscape');
      const items = Array.from({ length: count }, (_, i) => ({ art: icons[(i + Math.floor(i / cols)) % icons.length], label: String(i + 1) }));
      blocks.push({ photo: { share: form.calendar.share, ratio: cols / rows, grid: { cols, rows, cell: 1, items, style: 'outline' } }, gapBefore: form.style['~calendar']?.[1] ?? 0.45 });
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
    const rebus = (form.rebus || []).includes(key);
    const paragraphs = prepare(text).split(/\r?\n/).map((p) => glueLastWord(p.trim())).map((p) => (rebus ? rebusText(p) : p));
    const fixed = (form.centered || []).includes(key) ? 'center' : (form.right || []).includes(key) ? 'right' : (form.left || []).includes(key) ? 'left' : null;
    // A rebus: big drawings in the text, so taller lines.
    blocks.push({ paragraphs, scale, gapBefore, align: fixed || align, icon: form.icons?.[key], ...(rebus ? { drawEm: 1.5, lineScale: 1.4 } : {}) });
  }
  if (form.elves && signature.length) blocks.push({ units: signature, scale: 0.65, align: 'right', gapBefore: 0.5, signature: true });
  return blocks;
}
