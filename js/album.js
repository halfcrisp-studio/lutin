// The album of the elf's nights: one photo per night, chosen by the parent and kept on this
// device only (IndexedDB), drawn on the poster of the 24 nights and on the memory cards.
// Nothing here is ever sent anywhere.
import { idbDelete, idbGetAll, idbPut } from './storage.js';

export const NIGHT_COUNT = 24;
const STORE_SIDE = 1000; // the kept picture: longest side in pixels (a JPEG of about 150 kB)
const DRAW_SIDE = 700; // the picture in memory, used to draw (enough for a poster cell or a quarter-sheet card)

const images = new Map(); // key -> canvas, ready to draw
const listeners = new Set();
let loaded = false;

export const albumKey = (n) => `night-${n}`;
const nightOfKey = (key) => Number(String(key).slice(6));

/** The decoded picture of a night, or null. */
export const albumImage = (key) => images.get(key) || null;
export const hasAlbumPhoto = (n) => images.has(albumKey(n));
/** The nights that have a photo, in order. */
export const albumNights = () => [...images.keys()].map(nightOfKey).sort((a, b) => a - b);
/** False until the pictures kept on the device have been read (a few seconds at most). */
export const albumLoaded = () => loaded;

export function onAlbumChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
const emit = () => {
  for (const fn of listeners) fn();
};

function scaled(source, side) {
  const k = Math.min(1, side / Math.max(source.width, source.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(source.width * k));
  canvas.height = Math.max(1, Math.round(source.height * k));
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** A picked file, turned upright: the one to keep, and the smaller one to draw with. */
async function prepare(source) {
  const bitmap = source instanceof Blob ? await createImageBitmap(source, { imageOrientation: 'from-image' }).catch(() => createImageBitmap(source)) : source;
  const keep = scaled(bitmap, STORE_SIDE);
  const draw = keep.width > DRAW_SIDE || keep.height > DRAW_SIDE ? scaled(keep, DRAW_SIDE) : keep;
  if (bitmap.close) bitmap.close();
  return { keep, draw };
}

/** Use a picked file as the photo of night `n` (throws if the browser cannot read it). */
export async function setAlbumPhoto(n, file) {
  const { keep, draw } = await prepare(file);
  images.set(albumKey(n), draw);
  emit();
  try {
    const blob = await new Promise((resolve, reject) => keep.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/jpeg', 0.86));
    await idbPut('photos', { id: albumKey(n), blob });
  } catch {
    // Not kept (private mode…): the photo still works for this visit.
  }
}

export async function removeAlbumPhoto(n) {
  images.delete(albumKey(n));
  emit();
  try {
    await idbDelete('photos', albumKey(n));
  } catch {
    // ignore
  }
}

/** Read the pictures kept on the device (one at a time, so a phone never holds two big ones). */
export async function restoreAlbum() {
  const timer = setTimeout(() => {
    loaded = true; // never block printing for a slow or broken storage
  }, 4000);
  try {
    const rows = (await idbGetAll('photos')).filter((r) => /^night-\d+$/.test(r.id) && nightOfKey(r.id) >= 1 && nightOfKey(r.id) <= NIGHT_COUNT);
    for (const row of rows) {
      try {
        const { draw } = await prepare(row.blob);
        if (!images.has(row.id)) images.set(row.id, draw);
      } catch {
        // an unreadable row is skipped
      }
    }
  } catch {
    // No stored photos, or IndexedDB unavailable.
  }
  clearTimeout(timer);
  loaded = true;
  emit();
}
