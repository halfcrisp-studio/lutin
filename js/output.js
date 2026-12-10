// Printing and saving what is drawn: one note, the cards of a set, or a batch of notes.
// Everything up to the print dialog / share sheet is synchronous on purpose: phones only
// allow them straight from the tap, without waiting in between.
import { buildScene } from './render.js';
import { getFont, isLoaded, loadFont } from './fonts.js';
import { canShareFile, composePrintSheets, download, notePngBlob, pageScaleFor, prefersShare, printSheets, renderNoteCanvas, shareFiles } from './sheet.js';
import { designFontsReady } from './designs.js';
import { SHEET_CELLS } from './formats.js';

const today = () => new Date().toISOString().slice(0, 10);

/** Full-resolution notes for these renderer states. */
const renderNotes = (states) => states.map((s) => renderNoteCanvas(buildScene(s)));

/** Print: one note (copied into every cell with `fill`), or one note per cell, page after page. */
export function printStates(states, format, fill = false) {
  const notes = renderNotes(states);
  const pages = composePrintSheets(notes, format, fill);
  for (const note of notes) note.width = 1;
  printSheets(pages);
}

/**
 * Print a batch of notes (the next seven nights, the four letters), one per cell. False
 * while their fonts are still being fetched: the tap must be repeated, since phones only
 * print straight from a tap.
 */
export function printBatch(states, format) {
  const missing = [...new Set(states.map((s) => s.fontId))].map(getFont).filter((f) => !isLoaded(f));
  if (missing.length) {
    missing.forEach(loadFont);
    return false;
  }
  printStates(states, format, false);
  return true;
}

/**
 * Several documents in one print (the papers of a kit), each on its own sheets in its own format:
 * `docs` = [{ states, format, fill }]. False while fonts are still being fetched (tap again).
 */
export function printDocs(docs) {
  const missing = [...new Set(docs.flatMap((d) => d.states.map((s) => s.fontId)))].map(getFont).filter((f) => !isLoaded(f));
  if (missing.length || !designFontsReady()) {
    missing.forEach(loadFont);
    return false;
  }
  const cellsOf = (format) => (SHEET_CELLS[format] || [1, 1]).reduce((a, b) => a * b);
  const count = docs.reduce((n, d) => n + (d.fill === 'each' ? d.states.length : d.fill ? 1 : Math.ceil(d.states.length / cellsOf(d.format))), 0);
  const k = pageScaleFor(count);
  const pages = docs.flatMap((d) => {
    const notes = renderNotes(d.states);
    const out = composePrintSheets(notes, d.format, d.fill, k);
    for (const note of notes) note.width = 1;
    return out;
  });
  printSheets(pages);
  return true;
}

// Fallback when the phone refused to share straight away: a fresh tap shares,
// and a long press on a picture saves it on every phone.
let dialogUrls = [];
function showImageDialog(items) {
  const dialog = document.getElementById('image-dialog');
  for (const url of dialogUrls) URL.revokeObjectURL(url);
  dialogUrls = items.map(({ blob }) => URL.createObjectURL(blob));
  document.getElementById('image-dialog-imgs').replaceChildren(
    ...dialogUrls.map((src) => Object.assign(document.createElement('img'), { src, alt: '' })),
  );
  const share = document.getElementById('image-share');
  share.hidden = !items.every(({ blob, name }) => canShareFile(blob, name));
  share.onclick = () => shareFiles(items);
  document.getElementById('image-download').onclick = () => items.forEach(({ blob, name }, i) => setTimeout(() => download(blob, name), i * 350));
  if (dialog.showModal) dialog.showModal();
  else items.forEach(({ blob, name }) => download(blob, name));
}

/**
 * Save as pictures. One note is saved as itself (to send by message); a set or a batch
 * as the printed sheets (`sheets`), one picture per sheet.
 */
export async function saveStates(states, { format, kind, sheets = false, fill = false }) {
  const notes = renderNotes(states);
  let canvases = notes;
  if (sheets || notes.length > 1) canvases = composePrintSheets(notes, format, fill === 'each' ? 'each' : false, 1);
  const items = [];
  for (let i = 0; i < canvases.length; i++) {
    const suffix = canvases.length > 1 ? `-${i + 1}` : '';
    items.push({ blob: await notePngBlob(canvases[i]), name: `${kind}-${today()}${suffix}.png` });
  }
  for (const c of [...notes, ...canvases]) c.width = 1;
  if (!prefersShare()) {
    items.forEach(({ blob, name }, i) => setTimeout(() => download(blob, name), i * 350));
    return;
  }
  if ((await shareFiles(items)) === 'blocked') showImageDialog(items);
}
