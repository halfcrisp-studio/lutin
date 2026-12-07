// "Envoyer le plan à l'autre parent": the plan of the nights (with the elf's arrival day, the
// ideas done, the shopping ticked and the family's own ideas it uses) as a link. Everything is in the address
// after "#" (compressed): nothing goes through a server. Opening it asks before replacing.
import { decodeSnapshot, encodeSnapshot } from './share.js';
import { sanitizeMyIdeas, sanitizePlan, state, update } from './state.js';
import { DEPARTURES, FIRST_ARRIVAL, LAST_ARRIVAL } from './season.js';
import { t } from './i18n.js';

/** The link that carries the plan. */
export async function planLink(s = state) {
  const used = new Set(Object.values(s.plan || {}));
  const payload = {
    v: 1,
    arrival: s.arrival,
    departure: s.departure,
    plan: s.plan || {},
    done: (s.doneIdeas || []).filter((id) => used.has(id)),
    shop: s.shopDone || [],
    mine: (s.myIdeas || []).filter((idea) => used.has(idea.id)),
  };
  return `${location.origin}${location.pathname}#plan=${await encodeSnapshot(payload)}`;
}

/** What a received plan changes, checked field by field (a link comes from anywhere); null if unreadable. */
export function planPatch(p, s = state) {
  if (!p || p.v !== 1 || !p.plan || typeof p.plan !== 'object') return null;
  const plan = sanitizePlan(p.plan);
  const mine = sanitizeMyIdeas(Array.isArray(p.mine) ? p.mine : []);
  const strings = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').map((x) => x.slice(0, 80)).slice(0, 300) : []);
  const myIdeas = [...(s.myIdeas || []).filter((idea) => !mine.some((m) => m.id === idea.id)), ...mine].slice(0, 60);
  const patch = { plan, doneIdeas: [...new Set([...(s.doneIdeas || []), ...strings(p.done)])], shopDone: strings(p.shop), myIdeas };
  // The same arrival day as the parent who sent it (older links have none).
  if (Number.isInteger(p.arrival) && p.arrival >= FIRST_ARRIVAL && p.arrival <= LAST_ARRIVAL) patch.arrival = p.arrival;
  if (DEPARTURES.includes(p.departure)) patch.departure = p.departure;
  return patch;
}

/** If the page was opened from a plan link: ask, then replace the plan. True when it was one. */
export async function handlePlanLink() {
  if (!location.hash.startsWith('#plan=')) return false;
  const payload = await decodeSnapshot(location.hash.slice(6));
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  const patch = planPatch(payload);
  if (!patch) {
    window.alert(t('planlink.invalid'));
    return true;
  }
  if (window.confirm(t('planlink.confirm', { n: Object.keys(patch.plan).length }))) update({ ...patch, mode: 'ideas', ideasTab: 'plan' });
  return true;
}
