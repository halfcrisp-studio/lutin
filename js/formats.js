// Sheet sizes. Everything is laid out at 300 dpi, the print and PNG resolution.
import { locale } from './i18n.js';

export const DPI = 300;
export const MM = DPI / 25.4;

const SIZES_MM = {
  a4: [210, 297],
  a5: [148, 210],
  a6: [105, 148],
  etiquette: [59.4, 105],
  letter: [215.9, 279.4], // 8.5 x 11 in
  half: [139.7, 215.9], // 5.5 x 8.5 in
  quarter: [107.95, 139.7], // 4.25 x 5.5 in
  label: [50.8, 101.6], // 2 x 4 in, 10 per Letter sheet
};

/** Every size the app knows (a save or a shared link may come from the other language). */
export const ALL_FORMATS = Object.keys(SIZES_MM);

// The same kind of sheet in the paper of the other language.
const TO_US = { a4: 'letter', a5: 'half', a6: 'quarter', etiquette: 'label' };
const TO_METRIC = Object.fromEntries(Object.entries(TO_US).map(([metric, us]) => [us, metric]));

/** A size in the paper of the language: A4 becomes Letter in English, Letter becomes A4 in French… */
export const localFormat = (id) => (locale === 'en' ? TO_US[id] : TO_METRIC[id]) || id;

// Every kind of document (note, invitation, prescription, label, get-well card…)
// can use every format of the language: a label can be a big door sign on a full
// sheet, a note can be a tag of 10 per sheet. Each document starts from its own
// usual format (looks.js).
export const FORMATS = locale === 'en' ? ['letter', 'half', 'quarter', 'label'] : ['a4', 'a5', 'a6', 'etiquette'];

// The printed sheet that is cut into cells: A4 in French, Letter in English.
export const SHEET_FORMAT = locale === 'en' ? 'letter' : 'a4';
export const SHEET_MM = SIZES_MM[SHEET_FORMAT];

// How the print sheet is divided for each format (columns x rows).
export const SHEET_CELLS = { a4: [1, 1], a5: [1, 2], a6: [2, 2], etiquette: [2, 5], letter: [1, 1], half: [1, 2], quarter: [2, 2], label: [2, 5] };

/** Is a card of this format and orientation turned a quarter in its cell of the print sheet? */
export function turnedInSheet(format, orientation) {
  const [cols, rows] = SHEET_CELLS[format] || [1, 1];
  const [w, h] = SHEET_MM;
  return w / cols > h / rows !== (orientation === 'landscape');
}

export function noteSizePx(format, orientation) {
  let [w, h] = SIZES_MM[format] || SIZES_MM[SHEET_FORMAT];
  if (orientation === 'landscape') [w, h] = [h, w];
  return { w: Math.round(w * MM), h: Math.round(h * MM), wMm: w, hMm: h };
}

export const ptToPx = (pt) => (pt * DPI) / 72;

/** The smallest width (mm) of a cell of cut-outs for each size: A4 upright holds 1, 2, 6 or 24 of them. */
const CUT_MM = { geant: 200, grand: 130, moyen: 85, petit: 46 };

/** The grid of cells of a sheet of cut-outs (stones, stains), in units of a sheet 1000 wide (and as high as the page `{ w, h }` in px). */
export function cutGrid(page, size) {
  const u = (1000 * MM) / page.w; // units in a millimetre
  const refH = (1000 * page.h) / page.w;
  const M = Math.min(7 * u, 50);
  const w = 1000 - 2 * M;
  const h = refH - 2 * M;
  const target = (CUT_MM[size] || CUT_MM.moyen) * u;
  const cols = Math.max(1, Math.floor(w / target + 1e-6));
  const rows = Math.max(1, Math.floor(h / target + 1e-6));
  return { refH, M, u, cols, rows, cw: w / cols, ch: h / rows, gap: 4 * u };
}

/** How many stones of the floor-is-lava game are asked: a number (50 at most), or one full sheet. */
export const MAX_STONES = 50;
export const stoneCount = (count, perSheet) => (count === 'feuille' || !Number(count) ? perSheet : Math.min(MAX_STONES, Number(count)));
