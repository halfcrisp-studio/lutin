// The elf season: the December it belongs to, the day the elf arrives and its nights, up to the
// night of 24 December when it flies home (or the morning of the 25th, one more night, if the
// family chooses so). Pure logic on a state-like object `s` (its `season`
// and `arrival`), so the screens, the papers and the tests share it.
//
// A night is kept by its DAY ("day key"): the day of December (1 to 25), and 0 or less for the
// end of November (0 = 30 November, -9 = 21 November). The plan, the album and their captions are
// stored by day, so a plan made for 1 to 24 December keeps its meaning whatever the arrival day,
// and moving the arrival later only hides the nights before it (nothing is deleted). The number
// the family sees ("night 3") counts from the arrival.

export const LAST_NIGHT = 24; // the elf flies home on the night of 24 December…
export const LATEST_NIGHT = 25; // …or on the morning of the 25th
export const DEPARTURES = [LAST_NIGHT, LATEST_NIGHT];
export const FIRST_ARRIVAL = -10; // 20 November: the earliest arrival offered
export const LAST_ARRIVAL = 20; // 20 December: the latest one (five nights at least)
export const DEFAULT_ARRIVAL = 1;
export const MAX_NIGHTS = LATEST_NIGHT - FIRST_ARRIVAL + 1;

/** A day that a night can be kept under (whatever the arrival chosen today). */
export const isDayKey = (day) => Number.isInteger(day) && day >= FIRST_ARRIVAL && day <= LATEST_NIGHT;

/** The day the elf arrives. */
export const arrivalOf = (s) => (Number.isInteger(s?.arrival) && s.arrival >= FIRST_ARRIVAL && s.arrival <= LAST_ARRIVAL ? s.arrival : DEFAULT_ARRIVAL);

/** The last night of the season: the 24th, or the 25th when the elf leaves on Christmas morning. */
export const lastNight = (s) => (s?.departure === LATEST_NIGHT ? LATEST_NIGHT : LAST_NIGHT);

/** How many nights the elf stays (24 when it arrives on 1 December). */
export const nightCount = (s) => lastNight(s) - arrivalOf(s) + 1;

/** The days of the nights of the season, in order. */
export const seasonDays = (s) => Array.from({ length: nightCount(s) }, (_, i) => arrivalOf(s) + i);

/** Is this day one of the nights of the season (with the arrival chosen)? */
export const inSeason = (s, day) => Number.isInteger(day) && day >= arrivalOf(s) && day <= lastNight(s);

/** The number of a night as the family sees it: 1 on the night the elf arrives. */
export const nightNumber = (s, day) => day - arrivalOf(s) + 1;

/** The year of the December the plan and the album belong to. */
export const seasonOf = (s, now = new Date()) => (Number.isInteger(s?.season) ? s.season : now.getFullYear());

/** The date of a night of the season. */
export const dayDate = (s, day, now = new Date()) => new Date(seasonOf(s, now), 11, day);

/** The day key of a date (null outside 20 November – 25 December). */
export function dayKeyOf(date) {
  const d = date.getDate();
  if (date.getMonth() === 11) return d <= LATEST_NIGHT ? d : null;
  if (date.getMonth() === 10 && d - 30 >= FIRST_ARRIVAL) return d - 30;
  return null;
}

/**
 * Where we are in the elf season today: from the arrival (the elf arrives) to 24 December (the
 * elf goes home). `day` is the day key, `n` the number of the night out of `total`. Null the rest
 * of the year.
 */
export function seasonInfo(s, now = new Date()) {
  const day = dayKeyOf(now);
  if (day === null || !inSeason(s, day)) return null;
  const phase = day === arrivalOf(s) ? 'arrival' : day === lastNight(s) ? 'departure' : 'during';
  // left: the nights before Christmas (0 on Christmas Eve).
  return { day, n: nightNumber(s, day), total: nightCount(s), left: Math.max(0, LAST_NIGHT - day), phase };
}

/** Tonight's day during the season, the night of the arrival otherwise. */
export const tonightDay = (s, now = new Date()) => seasonInfo(s, now)?.day ?? arrivalOf(s);

/** The night shown by the plan: the one picked if the elf is there that night, tonight's otherwise. */
export const planDay = (s, now = new Date()) => (inSeason(s, s.planNight) ? s.planNight : tonightDay(s, now));

/** The arrival days offered, in order (20 November to 20 December). */
export const ARRIVAL_DAYS = Array.from({ length: LAST_ARRIVAL - FIRST_ARRIVAL + 1 }, (_, i) => FIRST_ARRIVAL + i);

// ---- From one season to the next ----

/** What belongs to a season: kept aside when the next one starts, put back when it is reopened. */
export const SEASON_KEYS = ['arrival', 'plan', 'albumNotes', 'doneIdeas', 'shopDone'];

/** The season's own data of a state. */
export const seasonData = (s) => Object.fromEntries(SEASON_KEYS.map((k) => [k, s[k]]));

/** Does a season hold anything worth keeping (photos are counted by the caller)? */
export const hasSeasonData = (d) => Object.keys(d.plan || {}).length > 0 || Object.keys(d.albumNotes || {}).length > 0 || (d.doneIdeas || []).length > 0 || (d.shopDone || []).length > 0;

/**
 * Is it time for a new season? From 1 November of a later year (the plan of the past December
 * stays as it is through the Christmas holidays and the year after), or as soon as a whole year
 * has been skipped.
 */
export function newSeasonDue(s, now = new Date()) {
  const year = now.getFullYear();
  const season = seasonOf(s, now);
  return season < year && (now.getMonth() >= 10 || year > season + 1);
}

/** Album photos of the season in use are kept as "night-<day>", those of a past season as "s<year>-night-<day>". */
export const currentPhotoKey = (day) => `night-${day}`;
export const archivedPhotoKey = (year, day) => `s${year}-night-${day}`;
const CURRENT_PHOTO = /^night-(-?\d{1,2})$/;
const ARCHIVED_PHOTO = /^s(\d{4})-night-(-?\d{1,2})$/;

/** The day of a photo key of the season in use, or null. */
export function dayOfPhotoKey(key) {
  const m = CURRENT_PHOTO.exec(String(key));
  const day = m ? Number(m[1]) : NaN;
  return isDayKey(day) ? day : null;
}

/** The year and day of a photo key of a past season, or null. */
export function archivedPhoto(key) {
  const m = ARCHIVED_PHOTO.exec(String(key));
  if (!m) return null;
  const day = Number(m[2]);
  return isDayKey(day) ? { year: Number(m[1]), day } : null;
}

/** The new name of a photo when the season `from` is put aside and `to` comes back (null: it stays). */
export function swapPhotoKey(key, from, to) {
  const day = dayOfPhotoKey(key);
  if (day !== null) return archivedPhotoKey(from, day);
  const past = archivedPhoto(key);
  if (past && past.year === to) return currentPhotoKey(past.day);
  return null;
}
