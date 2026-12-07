// Idea box: the idea of the night (with its filters, search, favorites), SOS "j'ai
// oublié", the plan of the nights and the family's own ideas. Each idea comes with the
// little note that goes with it, shown in the preview.
import { t } from './i18n.js';
import { field, h, icon, onSync, segmented, showIf, toggle } from './dom.js';
import { state, update } from './state.js';
import { EXCUSES, IDEAS_TABS, LETTERS, MATERIALS, activeFilters, currentIdea, filteredIdeas, randomIdeaId, sosIdeas, toolItem, toolMessage } from './toolbox.js';
import { seasonInfo } from './season.js';
import { remindersPanel } from './tools-ui.js';
import { editButton, pickList, subNav } from './box-ui.js';
import { badges, heartButton, ideaRows, printLinks, searchBox } from './idea-parts.js';
import { planPanel } from './plan-ui.js';
import { minePanel } from './mine-ui.js';
import { albumPanel } from './album-ui.js';
import { IDEAS_ICONS, modeHeader } from './nav.js';

/** During the elf season: which night it is, and the letter that fits the day (arrival, departure). */
function seasonLine() {
  const text = h('span', { class: 'season-text' });
  const open = h('button', { type: 'button', class: 'btn' });
  let letter = null;
  open.addEventListener('click', () => letter && update({ mode: 'note', letterId: letter, text: toolMessage(state, LETTERS.find((l) => l.id === letter)) }));
  const line = h('div', { class: 'season' }, icon('calendar-days'), text, open);
  onSync(() => {
    const info = seasonInfo(state);
    line.hidden = !info;
    if (!info) return;
    text.textContent =
      info.phase === 'arrival'
        ? t('season.arrival')
        : info.phase === 'departure'
          ? t(info.day > 24 ? 'season.departure.morning' : 'season.departure')
          : info.left === 0
            ? t('season.eve', { day: info.n })
            : info.left === 1
            ? t('season.last', { day: info.n })
            : t('season.during', { day: info.n, left: info.left });
    letter = { arrival: 'arrivee', departure: 'depart' }[info.phase] || null;
    open.hidden = !letter;
    if (letter) open.textContent = t(`season.${info.phase}.open`);
  });
  return line;
}

function filtersPanel() {
  const summary = h('summary', {});
  onSync(() => {
    const n = activeFilters(state);
    summary.textContent = n ? t('ideas.filter.on', { n }) : t('ideas.filter');
  });
  const setFilter = (key) => (v) => update({ ideaFilters: { ...state.ideaFilters, [key]: v } });
  return h(
    'details',
    { class: 'sub-panel' },
    summary,
    h(
      'div',
      { class: 'idea-filters' },
      field('ideas.filter.time', segmented(['all', '2', '10', '30'].map((v) => ({ value: v, label: t(`ideas.time.${v}`) })), () => state.ideaFilters.time, setFilter('time'))),
      field('ideas.filter.mess', segmented(['all', '0', '1'].map((v) => ({ value: v, label: t(`ideas.messFilter.${v}`) })), () => state.ideaFilters.mess, setFilter('mess'))),
      field(
        'ideas.filter.mat',
        segmented(['all', ...MATERIALS].map((v) => ({ value: v, label: t(`ideas.mat.${v}`) })), () => state.ideaFilters.mat, setFilter('mat')),
      ),
      toggle('ideas.hideDone', () => state.hideDone, (v) => update({ hideDone: v })),
      toggle('ideas.favOnly', () => state.favOnly, (v) => update({ favOnly: v })),
    ),
  );
}

function tonightPanel() {
  const card = h('div', { class: 'idea-card', 'aria-live': 'polite' });
  const empty = h('p', { class: 'hint' }, t('ideas.none'));
  const toggleDone = () => {
    const idea = currentIdea(state);
    if (!idea) return;
    update({ doneIdeas: state.doneIdeas.includes(idea.id) ? state.doneIdeas.filter((x) => x !== idea.id) : [...state.doneIdeas, idea.id] });
  };
  const doneBtn = h('button', { type: 'button', class: 'btn btn-quiet', onclick: toggleDone });
  const actions = h(
    'div',
    { class: 'row wrap' },
    h('button', { type: 'button', class: 'btn btn-strong', onclick: () => update({ ideaId: randomIdeaId(state) }) }, icon('dices'), t('ideas.another')),
    doneBtn,
    editButton(),
  );
  const allSummary = h('summary', {});
  let lastKey = null;
  onSync(() => {
    const idea = currentIdea(state);
    empty.hidden = !!idea;
    card.hidden = !idea;
    actions.hidden = !idea;
    allSummary.textContent = t('ideas.all', { n: filteredIdeas(state).length });
    if (!idea) return;
    const done = state.doneIdeas.includes(idea.id);
    doneBtn.replaceChildren(...(done ? [icon('check'), t('ideas.done')] : [t('ideas.markDone')]));
    doneBtn.setAttribute('aria-pressed', String(done));
    const key = `${idea.id}|${state.mode}`;
    if (key === lastKey) return;
    lastKey = key;
    card.replaceChildren(
      h('div', { class: 'idea-head' }, h('h3', { class: 'idea-title' }, idea.title), heartButton(() => currentIdea(state)?.id)),
      badges(idea),
      h('p', { class: 'idea-how' }, idea.how),
      printLinks(idea),
    );
  });

  return showIf(
    h(
      'div',
      { class: 'tool-panel' },
      card,
      empty,
      actions,
      filtersPanel(),
      h('details', { class: 'sub-panel' }, allSummary, searchBox(), ideaRows(() => filteredIdeas(state), () => currentIdea(state)?.id, (id) => update({ ideaId: id }))),
    ),
    () => state.ideasTab === 'tonight',
  );
}

function sosPanel() {
  const how = h('p', { class: 'idea-how' });
  onSync(() => {
    const item = toolItem(state);
    how.hidden = !(state.mode === 'ideas' && state.ideasTab === 'sos' && item.how);
    how.textContent = item.how || '';
  });
  return showIf(
    h(
      'div',
      { class: 'tool-panel' },
      h('p', { class: 'hint' }, t('ideas.sos.intro')),
      field('ideas.sos.quick', pickList(() => sosIdeas(state), () => state.sosId, (id) => update({ sosId: id }))),
      how,
      field('ideas.sos.excuses', pickList(() => EXCUSES, () => state.sosId, (id) => update({ sosId: id }))),
      h('div', { class: 'row wrap' }, editButton()),
    ),
    () => state.ideasTab === 'sos',
  );
}

export function ideasContent() {
  return h(
    'div',
    { class: 'box' },
    modeHeader('ideas'),
    seasonLine(),
    subNav(
      IDEAS_TABS.map((v) => ({ value: v, icon: IDEAS_ICONS[v], label: () => t(`ideas.tab.${v}`) })),
      () => state.ideasTab,
      (v) => update({ ideasTab: v }),
    ),
    tonightPanel(),
    sosPanel(),
    showIf(planPanel(), () => state.ideasTab === 'plan'),
    showIf(albumPanel(), () => state.ideasTab === 'album'),
    showIf(minePanel(), () => state.ideasTab === 'mine'),
    remindersPanel(),
  );
}
