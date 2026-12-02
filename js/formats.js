// Sheet sizes. Everything is laid out at 300 dpi, the print and PNG resolution.
export const DPI = 300;
export const MM = DPI / 25.4;

const SIZES_MM = { a4: [210, 297], a5: [148, 210], a6: [105, 148], etiquette: [59.4, 105] };

// Every kind of document (note, invitation, prescription, label, get-well card…)
// can use every format: a label can be a big door sign on A4, a note can be a
// tag of 10 per sheet. Each document starts from its own usual format (looks.js).
export const FORMATS = Object.keys(SIZES_MM);

// The printed sheet that is cut into cells (A4 here; Letter for the English version).
export const SHEET_FORMAT = 'a4';

// How the A4 print sheet is divided for each format (columns x rows).
export const SHEET_CELLS = { a4: [1, 1], a5: [1, 2], a6: [2, 2], etiquette: [2, 5] };

export function noteSizePx(format, orientation) {
  let [w, h] = SIZES_MM[format] || SIZES_MM.a4;
  if (orientation === 'landscape') [w, h] = [h, w];
  return { w: Math.round(w * MM), h: Math.round(h * MM), wMm: w, hMm: h };
}

export const ptToPx = (pt) => (pt * DPI) / 72;
