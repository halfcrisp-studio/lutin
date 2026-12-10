// Full-resolution outputs: the note as PNG, and the sheet (A4 or US Letter) sent to the printer.
// Everything here is synchronous on purpose: phones only allow printing and
// sharing straight from the tap, without waiting in between.
import { drawScene } from './render.js';
import { MM, SHEET_CELLS, SHEET_FORMAT, noteSizePx } from './formats.js';

function makeCanvas(w, h, target) {
  const c = target || document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** The note at 300 dpi, in its own orientation. */
export function renderNoteCanvas(scene) {
  const c = makeCanvas(scene.page.w, scene.page.h);
  drawScene(c.getContext('2d'), scene, 1);
  c.turn = !!scene.turn; // a back side, put upside down on the printed sheet
  return c;
}

/** One printed page: the cells of the sheet filled with `items` (canvases), cut marks between cells. */
function composePage(items, cols, rows, scale) {
  const a4 = noteSizePx(SHEET_FORMAT, 'portrait');
  const sheet = makeCanvas(Math.round(a4.w * scale), Math.round(a4.h * scale));
  const ctx = sheet.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  ctx.scale(scale, scale);
  const cw = a4.w / cols;
  const ch = a4.h / rows;
  items.forEach((note, i) => {
    // The note is turned a quarter when its orientation differs from the cell's.
    const rotate = cw > ch !== note.width > note.height;
    ctx.save();
    ctx.translate((i % cols) * cw + cw / 2, Math.floor(i / cols) * ch + ch / 2);
    if (rotate) ctx.rotate(-Math.PI / 2);
    if (note.turn) ctx.rotate(Math.PI);
    ctx.drawImage(note, -note.width / 2, -note.height / 2);
    ctx.restore();
  });

  if (cols * rows > 1) {
    ctx.strokeStyle = '#a8a8a8';
    ctx.lineWidth = 0.25 * MM;
    const mark = 7 * MM;
    ctx.beginPath();
    for (let c = 1; c < cols; c++) {
      const x = c * cw;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, mark);
      ctx.moveTo(x, a4.h - mark);
      ctx.lineTo(x, a4.h);
    }
    for (let r = 1; r < rows; r++) {
      const y = r * ch;
      ctx.moveTo(0, y);
      ctx.lineTo(mark, y);
      ctx.moveTo(a4.w - mark, y);
      ctx.lineTo(a4.w, y);
    }
    ctx.stroke();
  }
  return sheet;
}

/** Fewer pixels per page when there are many pages (phones run out of memory). */
export const pageScaleFor = (pages) => (pages <= 2 ? 1 : pages <= 4 ? 0.75 : pages <= 8 ? 0.55 : 0.45);

/**
 * The printed pages are portrait sheets (A4, or US Letter in English) divided into cells:
 * one for a whole sheet, two halves, four quarters, ten labels. One note with `fill` is copied into every
 * cell; several notes (a set, a batch) go one per cell, as many pages as needed. With fill
 * 'each', every note fills a page of its own (a front, then its back side).
 */
export function composePrintSheets(notes, format, fill, scale) {
  const [cols, rows] = SHEET_CELLS[format] || SHEET_CELLS[SHEET_FORMAT];
  const cells = cols * rows;
  const items = fill === 'each' ? notes.flatMap((note) => Array(cells).fill(note)) : notes.length === 1 && fill ? Array.from({ length: cells }, () => notes[0]) : notes;
  const count = Math.max(1, Math.ceil(items.length / cells));
  const k = scale ?? pageScaleFor(count);
  return Array.from({ length: count }, (_, i) => composePage(items.slice(i * cells, (i + 1) * cells), cols, rows, k));
}

/** Put the pages in the print-only area and open the print dialog. */
export function printSheets(pages) {
  const root = document.getElementById('print-root');
  for (const page of pages) page.className = 'print-page';
  root.replaceChildren(...pages);
  const release = () => {
    root.replaceChildren();
    window.removeEventListener('afterprint', release);
  };
  window.addEventListener('afterprint', release);
  window.print();
}

// ---- PNG with a 300 dpi tag, so photo apps print it at the right size ----

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Insert a pHYs chunk (pixels per meter) right after the IHDR chunk. */
export function withDpi(src, dpi) {
  const ppm = Math.round(dpi / 0.0254);
  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // "pHYs"
  view.setUint32(8, ppm);
  view.setUint32(12, ppm);
  chunk[16] = 1; // unit: meter
  view.setUint32(17, crc32(chunk.subarray(4, 17)));
  const ihdrEnd = 8 + 25; // PNG signature + IHDR chunk
  const out = new Uint8Array(src.length + chunk.length);
  out.set(src.subarray(0, ihdrEnd), 0);
  out.set(chunk, ihdrEnd);
  out.set(src.subarray(ihdrEnd), ihdrEnd + chunk.length);
  return out;
}

export async function notePngBlob(note) {
  const blob = await new Promise((resolve, reject) => {
    note.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
  });
  try {
    return new Blob([withDpi(new Uint8Array(await blob.arrayBuffer()), 300)], { type: 'image/png' });
  } catch {
    return blob;
  }
}

/** Phones and tablets: share sheet (photos, AirPrint…). Touch laptops keep the download. */
export function prefersShare() {
  return !!(window.matchMedia && window.matchMedia('(pointer: coarse) and (hover: none)').matches);
}

export function canShareFile(blob, filename) {
  try {
    const file = new File([blob], filename, { type: 'image/png' });
    return !!(navigator.canShare && navigator.canShare({ files: [file] }));
  } catch {
    return false;
  }
}

/** Resolves 'shared', 'aborted' (user closed the sheet) or 'blocked' (no gesture / not supported). */
export async function shareFile(blob, filename) {
  return shareFiles([{ blob, name: filename }]);
}

/** Several pictures at once (the pages of a set): one share sheet, or one download each. */
export async function shareFiles(items) {
  try {
    const files = items.map(({ blob, name }) => new File([blob], name, { type: 'image/png' }));
    if (!(navigator.canShare && navigator.canShare({ files }))) return 'blocked';
    await navigator.share({ files });
    return 'shared';
  } catch (err) {
    return err && err.name === 'AbortError' ? 'aborted' : 'blocked';
  }
}

export function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
