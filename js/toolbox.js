// Logic of the two boxes.
//  - Idea box: idea of the night (filters, search, favorites, own ideas, random pick,
//    done ideas), SOS (zero-prep ideas + excuses) and the plan of the nights
//    (see plan.js, and season.js for the days of the season).
//  - Toolbox: key letters, templates with fields (see forms.js) and calendar reminders.
import { EXCUSES, IDEAS, LETTERS, MATERIALS } from './content.js';
import { renderTemplate } from './templates.js';
import { arrivalOf, dayKeyOf, lastNight, planDay } from './season.js';

export { EXCUSES, IDEAS, LETTERS, MATERIALS };
// The theme that suits each idea's kit: its papers open in it (and offer it again if the look is changed).
export const IDEA_THEMES = {
  lave: 'lave', 'alerte-toxique': 'toxique', 'salle-de-bain-contaminee': 'toxique', 'crottes-invasion': 'caca', 'musee-caca': 'caca',
  'invasion-canards': 'canards', 'lasers-espion': 'espion', 'ballons-partout': 'ballons', 'bebes-lutins': 'bebes',
  cinema: 'cinema', camping: 'camping', spa: 'spa', coiffeur: 'coiffure', fastfood: 'fastfood', 'grande-course': 'course',
  'atelier-cuisine': 'cuisine', 'cache-cache': 'cachecache', 'pirates-tresor': 'pirates', 'dino-fossiles': 'dino',
  'mission-espace': 'espace', 'sirenes-lagon': 'sirenes', 'chevaliers-tournoi': 'chevaliers', 'ecole-magie': 'magie',
  'bal-princesse': 'princesse', 'licorne-arc-en-ciel': 'licorne', 'ecole-super-heros': 'superheros', 'toile-araignee': 'araignee',
  'ecole-chiots': 'chiots', 'cambriolage-lutin': 'voleurs', 'commissariat-lutin': 'police', 'hopital-doudous': 'medecin',
  concert: 'idoles', 'maison-hantee': 'halloween', 'chasse-oeufs': 'paques', 'galette-lutin': 'galette',
  'saint-valentin-lutin': 'amour', 'ecole-lutin': 'rentree', 'cirque-lutin': 'cirque', 'confiserie-lutin': 'gourmandises',
  'petite-souris-lutin': 'souris', 'potager-lutin': 'jardin', 'jour-grognon': 'grognon', 'tempete-neige': 'neige',
  'atelier-pere-noel': 'perenoel', 'courrier-pere-noel': 'bureaupn', 'paquets-mystere': 'cadeaux', 'porte-emballee': 'cadeaux', 'boulangerie-pain-epices': 'painepices', 'anniversaire-lutin': 'anniversaire',
  'soiree-pyjama-lutin': 'pyjama', 'journee-deguisements': 'deguisee', 'grosse-boum': 'boum', 'kit-bon-retablissement': 'retablissement',
  'bataille-boules-neige': 'boulesneige', 'saut-parachute': 'aviateur', 'depart-voyage': 'voyage', 'avion-papier': 'aviateur',
  'fete-foraine': 'manege', 'attaque-train': 'cowboy', 'catastrophe-salon': 'catastrophe', 'casse-chambreforte': 'chambreforte', 'bogies-maison': 'bogies', 'grand-menage': 'menage',
};
// The theme offered for the template opened from an idea (set when a paper of a kit is opened).
export const KIT_THEME = { form: null, universe: null };
export const IDEAS_TABS = ['tonight', 'sos', 'plan', 'album', 'mine', 'reminders'];
// Since 02/12 everything is made in "Créer": the letters are ready-made texts of the note, the
// reminders are in the idea box; only the templates are left here (internal mode 'tools').
export const TOOLS_TABS = ['models'];

/** The built-in ideas and the ones the family wrote. */
export function allIdeas(state) {
  return state.myIdeas && state.myIdeas.length ? [...IDEAS, ...state.myIdeas] : IDEAS;
}

/** Zero-prep ideas (30 seconds, nothing needed), the family's own included. */
export const sosIdeas = (state) => allIdeas(state).filter((i) => i.sos);

/** Lower case without accents, to search "pate" and find "Pâtes". */
export const fold = (s) => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Ideas matching the filters ("up to N minutes", "up to this much mess", material, favorites) and, for lists, the search. */
export function filteredIdeas(state, { search = true } = {}) {
  const f = state.ideaFilters;
  const q = search ? fold(state.ideaQuery || '').trim() : '';
  return allIdeas(state).filter(
    (i) =>
      (f.time === 'all' || i.time <= Number(f.time)) &&
      (f.mess === 'all' || i.mess <= Number(f.mess)) &&
      (f.mat === 'all' || i.mat === f.mat) &&
      (!state.hideDone || !state.doneIdeas.includes(i.id)) &&
      (!state.favOnly || state.favIdeas.includes(i.id)) &&
      (!q || fold(`${i.title} ${i.how} ${(i.needs || []).join(' ')}`).includes(q)),
  );
}

/** How many filters are on (shown on the "Filtrer" button). */
export function activeFilters(state) {
  const f = state.ideaFilters;
  return (f.time !== 'all') + (f.mess !== 'all') + (f.mat !== 'all') + (state.hideDone ? 1 : 0) + (state.favOnly ? 1 : 0);
}

/** Every idea whose text contains the search (filters ignored), to choose one for a night. */
export function searchIdeas(state) {
  const q = fold(state.ideaQuery || '').trim();
  return allIdeas(state).filter((i) => !q || fold(`${i.title} ${i.how} ${(i.needs || []).join(' ')}`).includes(q));
}

export function currentIdea(state) {
  // The plan shows the idea of its selected night, "Mes idées" the idea picked there:
  // whatever the filters say.
  if (state.ideasTab === 'plan') {
    const planned = state.plan[planDay(state)];
    const idea = planned && allIdeas(state).find((i) => i.id === planned);
    if (idea) return idea;
  }
  if (state.ideasTab === 'plan' || state.ideasTab === 'mine') {
    const chosen = allIdeas(state).find((i) => i.id === state.ideaId);
    if (chosen) return chosen;
  }
  const list = filteredIdeas(state, { search: false });
  return list.find((i) => i.id === state.ideaId) || list[0] || null;
}

/** Another idea among the filtered ones, never the same as the current one. */
export function randomIdeaId(state, rng = Math.random) {
  const list = filteredIdeas(state, { search: false });
  const others = list.filter((i) => i.id !== state.ideaId);
  const pool = others.length ? others : list;
  return pool.length ? pool[Math.floor(rng() * pool.length)].id : null;
}

export function sosItem(state) {
  return [...sosIdeas(state), ...EXCUSES].find((i) => i.id === state.sosId) || EXCUSES[0];
}

export function letterItem(state) {
  return LETTERS.find((l) => l.id === state.letterId) || LETTERS[0];
}

/** The item whose note is shown in the preview (idea box, or the toolbox letters). */
export function toolItem(state) {
  if (state.mode === 'ideas') return state.ideasTab === 'sos' ? sosItem(state) : currentIdea(state) || letterItem(state);
  // Reminders point to the idea of the night, so that is the note shown with them.
  if (state.toolsTab === 'reminders') return currentIdea(state) || letterItem(state);
  return letterItem(state);
}

/** The note text, with the right forms for the number of elves and children. */
export function toolMessage(state, item = toolItem(state)) {
  if (!item) return '';
  return renderTemplate(item.msg || item.how || item.title, { signers: Math.max(1, state.signers.length), recipients: state.recipients });
}

// ---- Calendar reminders (.ics, opened by the phone's calendar; nothing is sent) ----

const pad = (n) => String(n).padStart(2, '0');
const escapeText = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

/** One daily reminder from the elf's arrival (or today) to its departure (24 or 25 December), at `hour`. */
export function remindersIcs({ hour = 21, now = new Date(), arrival, departure, title, description, url }) {
  const last = lastNight({ departure });
  const year = now.getMonth() === 11 && now.getDate() > last ? now.getFullYear() + 1 : now.getFullYear();
  const first = year === now.getFullYear() ? Math.max(arrivalOf({ arrival }), dayKeyOf(now) ?? -Infinity) : arrivalOf({ arrival });
  const start = new Date(year, 11, first);
  const count = last - first + 1;
  const day = `${start.getFullYear()}${pad(start.getMonth() + 1)}${pad(start.getDate())}`;
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}00Z`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Lutin//Rappels//FR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:lutin-rappel-${year}-${Math.random().toString(36).slice(2, 10)}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${day}T${pad(hour)}0000`,
    'DURATION:PT10M',
    `RRULE:FREQ=DAILY;COUNT=${count}`,
    `SUMMARY:${escapeText(title)}`,
    `DESCRIPTION:${escapeText(`${description}${url ? `\n${url}` : ''}`)}`,
    'BEGIN:VALARM',
    'TRIGGER:PT0M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return { text: `${lines.join('\r\n')}\r\n`, count, start };
}
