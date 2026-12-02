// Keeping the memories in a file, and getting them back on another phone: the saved settings,
// the plan, the ideas, the history and the photos (album and elf). The file stays with the
// parent: nothing is sent anywhere.
import { idbGetAll, idbPut, loadJSON, saveJSON } from './storage.js';
import { stopSaving } from './state.js';

const blobToDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

/** The backup file: settings and photos, as JSON. */
export async function backupBlob() {
  const photos = [];
  try {
    for (const row of await idbGetAll('photos')) {
      if (row && typeof row.id === 'string' && row.blob) photos.push({ id: row.id, data: await blobToDataUrl(row.blob) });
    }
  } catch {
    // No photos kept on this device (or the browser refuses): the settings are still saved.
  }
  const data = { app: 'lutin', v: 1, at: new Date().toISOString(), state: loadJSON('state', {}), photos };
  return new Blob([JSON.stringify(data)], { type: 'application/json' });
}

export const backupName = (now = new Date()) => `lutin-souvenirs-${now.toISOString().slice(0, 10)}.json`;

/**
 * Put a backup back: its settings replace those of this device (checked again when the page
 * reloads), its photos are stored again. Rejects when the file is not a backup of the app.
 */
export async function restoreBackup(file) {
  const data = JSON.parse(await file.text());
  if (!data || data.app !== 'lutin' || data.v !== 1 || !data.state || typeof data.state !== 'object') throw new Error('not-a-backup');
  let photos = 0;
  for (const p of Array.isArray(data.photos) ? data.photos : []) {
    if (!p || typeof p.id !== 'string' || !/^(elf|night-\d{1,2})$/.test(p.id) || typeof p.data !== 'string' || !p.data.startsWith('data:image/')) continue;
    const blob = await (await fetch(p.data)).blob();
    await idbPut('photos', { id: p.id, blob });
    photos++;
  }
  // The page reloads right after: what is in memory must not overwrite what was just restored.
  stopSaving();
  saveJSON('state', data.state);
  return photos;
}
