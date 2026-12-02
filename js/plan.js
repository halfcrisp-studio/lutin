// The plan of the 24 nights (one idea per night, 1 to 24 December) and the shopping
// list it brings. Pure logic: the screens and the printable sheets are elsewhere.
import { allIdeas, seasonInfo } from './toolbox.js';
import { locale } from './i18n.js';

export const NIGHTS = 24;

/** The December of the season: this year, or next year once Christmas is over. */
export function seasonYear(now = new Date()) {
  return now.getMonth() === 11 && now.getDate() > 24 ? now.getFullYear() + 1 : now.getFullYear();
}

export const nightDate = (night, now = new Date()) => new Date(seasonYear(now), 11, night);
export const isWeekend = (date) => date.getDay() === 0 || date.getDay() === 6;

/** Tonight's number during the season, the first night otherwise. */
export function tonight(now = new Date()) {
  const info = seasonInfo(now);
  return info ? info.day : 1;
}

export function planIdea(state, night) {
  const id = state.plan[night];
  return id ? allIdeas(state).find((i) => i.id === id) || null : null;
}

export const plannedCount = (state) => Array.from({ length: NIGHTS }, (_, i) => planIdea(state, i + 1)).filter(Boolean).length;
export const doneCount = (state) => Array.from({ length: NIGHTS }, (_, i) => planIdea(state, i + 1)).filter((idea) => idea && state.doneIdeas.includes(idea.id)).length;

/**
 * The plan with its empty nights filled (from tonight on during the season), each idea
 * once. With `smart`, week nights get the quick, tidy ideas and weekends anything.
 */
export function fillPlan(state, { smart = true, rng = Math.random, now = new Date() } = {}) {
  const plan = { ...state.plan };
  const used = new Set(Object.values(plan));
  const pool = allIdeas(state).filter((i) => !used.has(i.id) && !state.doneIdeas.includes(i.id));
  for (let night = tonight(now); night <= NIGHTS; night++) {
    if (plan[night]) continue;
    let candidates = smart && !isWeekend(nightDate(night, now)) ? pool.filter((i) => i.time <= 10 && i.mess <= 1) : pool;
    if (!candidates.length) candidates = pool;
    if (!candidates.length) break;
    const idea = candidates[Math.floor(rng() * candidates.length)];
    pool.splice(pool.indexOf(idea), 1);
    plan[night] = idea.id;
  }
  return plan;
}

/** Another idea for a night, never one already in the plan. */
export function otherIdeaFor(state, night, rng = Math.random) {
  const used = new Set(Object.entries(state.plan).filter(([n]) => Number(n) !== night).map(([, id]) => id));
  const current = state.plan[night];
  const pool = allIdeas(state).filter((i) => !used.has(i.id) && i.id !== current);
  return pool.length ? pool[Math.floor(rng() * pool.length)].id : null;
}

/** What to buy for the nights still to come: each item once, with the nights that need it. */
export function shoppingList(state, { from = 1 } = {}) {
  const map = new Map();
  for (let night = from; night <= NIGHTS; night++) {
    const idea = planIdea(state, night);
    if (!idea || state.doneIdeas.includes(idea.id)) continue;
    for (const item of idea.needs || []) {
      if (!map.has(item)) map.set(item, []);
      map.get(item).push(night);
    }
  }
  return [...map].map(([item, nights]) => ({ item, count: nights.length, nights })).sort((a, b) => a.item.localeCompare(b.item, locale));
}

/** The printable plan: one line per night ("1. Pêche dans l'évier"). */
export function planText(state) {
  return Array.from({ length: NIGHTS }, (_, i) => `${i + 1}. ${planIdea(state, i + 1)?.title || '...'}`).join('\n');
}

/** The printable shopping list ("- Guimauves (×3)"), empty when nothing is planned. */
export function shoppingText(state, from = 1) {
  return shoppingList(state, { from })
    .map(({ item, count }) => `- ${item}${count > 1 ? ` (×${count})` : ''}`)
    .join('\n');
}
