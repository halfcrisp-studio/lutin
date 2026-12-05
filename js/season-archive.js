// From one season to the next. When a new December comes, the plan, the album photos, their
// captions, the ideas done and the shopping ticked of the past season are put aside on this
// device (never deleted), and can be put back from the album. Nothing is sent anywhere.
import { idbKeys, idbRenameKeys } from './storage.js';
import { saveNow, sanitizeSeasonData, state, update } from './state.js';
import { albumSeasonChanging, reloadAlbum } from './album.js';
import { archivedPhoto, dayOfPhotoKey, hasSeasonData, newSeasonDue, seasonData, seasonOf, swapPhotoKey } from './season.js';

/** The keys of the photos kept on this device ([] when the browser keeps none). */
async function photoKeys() {
  try {
    return (await idbKeys('photos')).map(String);
  } catch {
    return [];
  }
}

/** The past seasons kept on this device, newest first: their year, photos and planned nights. */
export async function pastSeasons() {
  const current = seasonOf(state);
  const photos = new Map();
  for (const key of await photoKeys()) {
    const past = archivedPhoto(key);
    if (past) photos.set(past.year, (photos.get(past.year) || 0) + 1);
  }
  const years = new Set([...Object.keys(state.seasons).map(Number), ...photos.keys()]);
  years.delete(current);
  return [...years]
    .sort((a, b) => b - a)
    .map((year) => ({ year, photos: photos.get(year) || 0, planned: Object.keys(state.seasons[year]?.plan || {}).length }));
}

/** Does the season in use hold anything worth keeping (plan, captions, ideas done, ticks or photos)? */
export async function seasonHasMemories() {
  if (hasSeasonData(seasonData(state))) return true;
  return (await photoKeys()).some((key) => dayOfPhotoKey(key) !== null);
}

/**
 * Put the season in use aside and open the season `year`: the one kept on this device, or a fresh
 * one with the same arrival day (families keep their tradition). The photos are renamed first, in
 * one go: if the browser refuses, it throws and nothing changes. One change at a time: a second
 * tap while one is under way gets the same one.
 */
let switching = null;
export function switchSeason(year) {
  if (!switching) switching = moveSeason(year).finally(() => (switching = null));
  return switching;
}

async function moveSeason(year) {
  const from = seasonOf(state);
  if (year === from) return;
  albumSeasonChanging();
  try {
    await idbRenameKeys('photos', (key) => swapPhotoKey(key, from, year));
  } catch (error) {
    if (error?.message !== 'no-indexeddb') throw error; // no photo can be kept at all: only the plan moves
  }
  const seasons = { ...state.seasons };
  const current = seasonData(state);
  if (hasSeasonData(current)) seasons[from] = sanitizeSeasonData(current);
  else delete seasons[from];
  const next = seasons[year] ? sanitizeSeasonData(seasons[year]) : { ...sanitizeSeasonData({}), arrival: state.arrival };
  delete seasons[year];
  update({ ...next, season: year, seasons, planNight: null, albumNight: null });
  saveNow();
  await reloadAlbum();
}

/**
 * At launch, when a new December has come: with nothing to keep, the new season simply starts;
 * otherwise true when it should be offered (once a year; the album keeps offering it).
 */
export async function newSeasonToOffer(now = new Date()) {
  if (!newSeasonDue(state, now)) return false;
  const year = now.getFullYear();
  if (!(await seasonHasMemories())) {
    try {
      await switchSeason(year);
    } catch {
      // the browser refused: the album keeps offering the new season
    }
    return false;
  }
  return state.seasonAsked !== year;
}
