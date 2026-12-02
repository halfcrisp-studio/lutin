// The elf's photo: chosen by the parent, kept on the device only (IndexedDB), drawn
// on the note, the wanted poster, the certificate… It is never sent anywhere.
import { idbDelete, idbGetAll, idbPut } from './storage.js';

const MAX_SIDE = 1100; // enough for a quarter of an A4 sheet at 300 dpi
let image = null; // a canvas or ImageBitmap, ready to draw
const listeners = new Set();

export const getPhoto = () => image;
export const hasPhoto = () => !!image;

export function onPhotoChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
const emit = () => {
  for (const fn of listeners) fn();
};

/** The picture, turned upright and no bigger than MAX_SIDE. */
async function shrink(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => createImageBitmap(file));
  const k = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * k));
  canvas.height = Math.max(1, Math.round(bitmap.height * k));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  if (bitmap.close) bitmap.close();
  return canvas;
}

/** Use a picked file as the elf's photo (throws if the browser cannot read it). */
export async function setPhotoFile(file) {
  const canvas = await shrink(file);
  image = canvas;
  emit();
  try {
    const blob = await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/jpeg', 0.88));
    await idbPut('photos', { id: 'elf', blob });
  } catch {
    // Not kept (private mode…): the photo still works for this visit.
  }
}

export async function restorePhoto() {
  try {
    const row = (await idbGetAll('photos')).find((r) => r.id === 'elf');
    if (row) {
      image = await createImageBitmap(row.blob);
      emit();
    }
  } catch {
    // No stored photo, or IndexedDB unavailable.
  }
}

export async function removePhoto() {
  image = null;
  emit();
  try {
    await idbDelete('photos', 'elf');
  } catch {
    // ignore
  }
}
