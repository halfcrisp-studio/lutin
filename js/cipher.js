// Secret messages for the "Mot codé" template: the elf writes in code and the children
// work it out. Plain functions on text, so they are easy to check; nothing here draws.
//
//   shift    each letter becomes the one 3 places further (A is D): the key card shows it
//   atbash   the alphabet read backwards (A is Z, B is Y…): the key card shows it
//   reverse  every word written backwards
//   scramble the letters inside each word shuffled (first and last stay): children put them back
//   mirror   the card is drawn as in a mirror (done by the renderer, the text is untouched)
import { mulberry32 } from './color.js';

export const CODE_MODES = ['shift', 'atbash', 'reverse', 'scramble', 'mirror'];
/** The modes that need a key card next to the message. */
export const hasKey = (mode) => mode === 'shift' || mode === 'atbash';

export const SHIFT = 3;
const A = 65; // "A"

/** Letters without accents, in capitals: "Élève" -> "ELEVE", "œuf" -> "OEUF". */
function plainLetters(text) {
  return String(text)
    .replace(/œ/gi, 'oe')
    .replace(/æ/gi, 'ae')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toUpperCase();
}

const mapLetters = (text, fn) => plainLetters(text).replace(/[A-Z]/g, (c) => String.fromCharCode(A + fn(c.charCodeAt(0) - A)));

/** Every letter moved `by` places along the alphabet (no accents: they are dropped first). */
export const shiftText = (text, by = SHIFT) => mapLetters(text, (i) => (i + by + 26) % 26);
/** A is Z, B is Y… (the same table reads both ways). */
export const atbashText = (text) => mapLetters(text, (i) => 25 - i);

/** Each run of letters written backwards ("Coucou, toi !" -> "uocuoC, iot !"). */
export const reverseWords = (text) => String(text).replace(/\p{L}+/gu, (w) => Array.from(w).reverse().join(''));

function hashOf(word) {
  let h = 2166136261;
  for (const ch of word.toLowerCase()) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return h >>> 0;
}

/** The inside of a word shuffled, always the same way for the same word (preview and print agree). */
export function scrambleWord(word) {
  const letters = Array.from(word);
  if (letters.length < 4) return word;
  const inner = letters.slice(1, -1);
  if (new Set(inner.map((c) => c.toLowerCase())).size < 2) return word; // nothing to shuffle ("book")
  for (let attempt = 0; attempt < 6; attempt++) {
    const rng = mulberry32(hashOf(word) + attempt * 977);
    const mixed = inner.slice();
    for (let i = mixed.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
    }
    if (mixed.join('') !== inner.join('')) return letters[0] + mixed.join('') + letters[letters.length - 1];
  }
  return letters[0] + inner.reverse().join('') + letters[letters.length - 1];
}

export const scrambleWords = (text) => String(text).replace(/\p{L}+/gu, scrambleWord);

/** The message as the children see it. `mirror` leaves the text alone (the whole card is flipped). */
export function encode(text, mode) {
  if (mode === 'shift') return shiftText(text);
  if (mode === 'atbash') return atbashText(text);
  if (mode === 'reverse') return reverseWords(text);
  if (mode === 'scramble') return scrambleWords(text);
  return String(text);
}

/** The key of a letter code, to decode: the letter seen "=" the real letter, in alphabetical order of what is seen. */
export function keyPairs(mode) {
  const back = mode === 'atbash' ? (i) => 25 - i : (i) => (i - SHIFT + 26) % 26;
  return Array.from({ length: 26 }, (_, i) => `${String.fromCharCode(A + i)}=${String.fromCharCode(A + back(i))}`);
}
