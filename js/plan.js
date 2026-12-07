// The plan of the nights (one idea per night, from the elf's arrival to 24 December) and the
// shopping list it brings. Pure logic: the screens and the printable sheets are elsewhere.
// Nights are kept by their day (see season.js).
import { allIdeas } from './toolbox.js';
import { locale } from './i18n.js';
import { arrivalOf, dayDate, lastNight, nightNumber, seasonDays, tonightDay } from './season.js';

export const isWeekend = (date) => date.getDay() === 0 || date.getDay() === 6;

export function planIdea(state, day) {
  const id = state.plan[day];
  return id ? allIdeas(state).find((i) => i.id === id) || null : null;
}

export const plannedCount = (state) => seasonDays(state).filter((day) => planIdea(state, day)).length;
export const doneCount = (state) => seasonDays(state).filter((day) => { const idea = planIdea(state, day); return idea && state.doneIdeas.includes(idea.id); }).length;

/**
 * The plan with its empty nights filled (from tonight on during the season), each idea
 * once. With `smart`, week nights get the quick, tidy ideas and weekends anything.
 */
export function fillPlan(state, { smart = true, rng = Math.random, now = new Date() } = {}) {
  const plan = { ...state.plan };
  const used = new Set(Object.values(plan));
  const pool = allIdeas(state).filter((i) => !used.has(i.id) && !state.doneIdeas.includes(i.id));
  for (let day = tonightDay(state, now); day <= lastNight(state); day++) {
    if (plan[day]) continue;
    let candidates = smart && !isWeekend(dayDate(state, day, now)) ? pool.filter((i) => i.time <= 10 && i.mess <= 1) : pool;
    if (!candidates.length) candidates = pool;
    if (!candidates.length) break;
    const idea = candidates[Math.floor(rng() * candidates.length)];
    pool.splice(pool.indexOf(idea), 1);
    plan[day] = idea.id;
  }
  return plan;
}

/** Another idea for a night, never one already in the plan. */
export function otherIdeaFor(state, day, rng = Math.random) {
  const used = new Set(Object.entries(state.plan).filter(([d]) => Number(d) !== day).map(([, id]) => id));
  const current = state.plan[day];
  const pool = allIdeas(state).filter((i) => !used.has(i.id) && i.id !== current);
  return pool.length ? pool[Math.floor(rng() * pool.length)].id : null;
}

/** What to buy for the nights still to come (from the day `from`): each item once, with the numbers of the nights that need it. */
export function shoppingList(state, { from = arrivalOf(state) } = {}) {
  const map = new Map();
  for (let day = Math.max(from, arrivalOf(state)); day <= lastNight(state); day++) {
    const idea = planIdea(state, day);
    if (!idea || state.doneIdeas.includes(idea.id)) continue;
    for (const item of idea.needs || []) {
      if (!map.has(item)) map.set(item, []);
      map.get(item).push(nightNumber(state, day));
    }
  }
  return [...map].map(([item, nights]) => ({ item, count: nights.length, nights })).sort((a, b) => a.item.localeCompare(b.item, locale));
}

/** The printable plan: one line per night ("1. Pêche dans l'évier"). */
export function planText(state) {
  return seasonDays(state).map((day) => `${nightNumber(state, day)}. ${planIdea(state, day)?.title || '...'}`).join('\n');
}

/** The printable shopping list ("- Guimauves (×3)"), empty when nothing is planned. */
export function shoppingText(state, from) {
  return shoppingList(state, { from })
    .map(({ item, count }) => `- ${item}${count > 1 ? ` (×${count})` : ''}`)
    .join('\n');
}
