// Idea box: the idea of the night (with its filters) and SOS "j'ai oublié".
// Each idea comes with the little note that goes with it, shown in the preview.
import { t } from './i18n.js';
import { field, h, icon, onSync, segmented, showIf, toggle } from './dom.js';
import { state, update } from './state.js';
import { EXCUSES, IDEAS_TABS, MATERIALS, SOS_IDEAS, activeFilters, currentIdea, filteredIdeas, randomIdeaId, seasonInfo, toolItem } from './toolbox.js';
import { editButton, pickList, subNav } from './box-ui.js';
import { IDEAS_ICONS, modeHeader } from './nav.js';

function badges(idea) {
  return h(
    'div',
    { class: 'idea-badges' },
    h('span', { class: 'badge' }, t('ideas.badge.time', { min: idea.time })),
    h('span', { class: 'badge' }, t(`ideas.mess.${idea.mess}`)),
    h('span', { class: 'badge' }, t(`ideas.mat.${idea.mat}`)),
  );
}

/** In December: which day of the elf season it is, and the letter that fits the day. */
function seasonLine() {
  const info = seasonInfo();
  if (!info) return null;
  const text =
    info.phase === 'arrival'
      ? t('season.arrival')
      : info.phase === 'departure'
        ? t('season.departure')
        : info.left === 1
          ? t('season.last', { day: info.day })
          : t('season.during', { day: info.day, left: info.left });
  const letter = { arrival: 'arrivee', departure: 'depart' }[info.phase];
  return h(
    'div',
    { class: 'season' },
    icon('calendar-days'),
    h('span', { class: 'season-text' }, text),
    letter ? h('button', { type: 'button', class: 'btn', onclick: () => update({ mode: 'tools', toolsTab: 'letters', letterId: letter }) }, t(`season.${info.phase}.open`)) : null,
  );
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
  let lastId = null;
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
    if (idea.id === lastId) return;
    lastId = idea.id;
    card.replaceChildren(h('h3', { class: 'idea-title' }, idea.title), badges(idea), h('p', { class: 'idea-how' }, idea.how));
  });

  return showIf(
    h(
      'div',
      { class: 'tool-panel' },
      card,
      empty,
      actions,
      filtersPanel(),
      h('details', { class: 'sub-panel' }, allSummary, pickList(() => filteredIdeas(state), () => currentIdea(state)?.id, (id) => update({ ideaId: id }))),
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
      field('ideas.sos.quick', pickList(() => SOS_IDEAS, () => state.sosId, (id) => update({ sosId: id }))),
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
      IDEAS_TABS.map((v) => ({ value: v, icon: IDEAS_ICONS[v], label: t(`ideas.tab.${v}`) })),
      () => state.ideasTab,
      (v) => update({ ideasTab: v }),
    ),
    tonightPanel(),
    sosPanel(),
  );
}
