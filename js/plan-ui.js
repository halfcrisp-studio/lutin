// "Plan des soirs": the day the elf arrives, a grid of its nights, the idea of the selected
// night, the shopping list it brings, and the prints (the next seven nights, the plan, the list).
// Nights are kept by their day (see season.js); the family sees their number.
import { t, locale } from './i18n.js';
import { h, icon, onSync, segmented, toggle } from './dom.js';
import { state, update } from './state.js';
import { editButton } from './box-ui.js';
import { badges, heartButton, ideaPickerDialog, printLinks } from './idea-parts.js';
import { doneCount, fillPlan, otherIdeaFor, planIdea, plannedCount, shoppingList } from './plan.js';
import { ARRIVAL_DAYS, DEPARTURES, FIRST_ARRIVAL, MAX_NIGHTS, arrivalOf, dayDate, inSeason, nightNumber, planDay, seasonDays, seasonInfo, tonightDay } from './season.js';
import { batchStates } from './document.js';
import { printBatch } from './output.js';
import { goTo } from './nav.js';
import { localFormat } from './formats.js';
import { planLink } from './planlink.js';

/** The night shown (its day): the one picked if it is in the season, else tonight. */
const night = () => planDay(state);
const dateLabel = (day) => dayDate(state, day).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });

function setPlan(n, id) {
  const plan = { ...state.plan };
  if (id) plan[n] = id;
  else delete plan[n];
  update({ plan });
}

function toggleDone(idea) {
  update({ doneIdeas: state.doneIdeas.includes(idea.id) ? state.doneIdeas.filter((x) => x !== idea.id) : [...state.doneIdeas, idea.id] });
}

/** The day the elf arrives: the plan, the album and the reminders start that night. */
function arrivalField() {
  const select = h('select', { class: 'text-input', 'aria-label': t('plan.arrival'), onchange: (e) => update({ arrival: Number(e.target.value), planNight: null }) });
  let year = null;
  onSync(() => {
    if (year !== state.season) {
      year = state.season;
      select.replaceChildren(...ARRIVAL_DAYS.map((day) => h('option', { value: day }, dayDate(state, day).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }))));
    }
    select.value = String(arrivalOf(state));
  });
  return h('label', { class: 'field' }, h('span', { class: 'field-label' }, t('plan.arrival')), select, h('span', { class: 'hint' }, t('plan.arrival.hint')));
}

/** When the elf leaves: on the night of the 24th, or on the morning of the 25th (one more night). */
function departureField() {
  return h(
    'div',
    { class: 'field' },
    h('span', { class: 'field-label' }, t('plan.departure')),
    segmented(
      DEPARTURES.map((day) => ({ value: day, label: t(`plan.departure.${day}`) })),
      () => state.departure,
      (day) => update({ departure: day, planNight: null }),
    ),
  );
}

/** The nights as buttons, numbered from the arrival: planned, done, and tonight marked. */
function nightsGrid() {
  const grid = h('div', { class: 'plan-grid', role: 'group' });
  // A button for every night the elf may stay; those before the arrival are hidden.
  const cells = Array.from({ length: MAX_NIGHTS }, (_, i) => {
    const day = FIRST_ARRIVAL + i;
    const number = h('span', { class: 'plan-n' });
    const b = h('button', { type: 'button', class: 'plan-night', onclick: () => update({ planNight: day }) }, number, h('span', { class: 'plan-mark', 'aria-hidden': 'true' }));
    grid.append(b);
    return [day, b, number];
  });
  onSync(() => {
    grid.setAttribute('aria-label', t('ideas.tab.plan'));
    const today = seasonInfo(state)?.day; // tonight is marked during the season only
    for (const [day, b, number] of cells) {
      b.hidden = !inSeason(state, day);
      if (b.hidden) continue;
      const n = nightNumber(state, day);
      const idea = planIdea(state, day);
      const done = !!idea && state.doneIdeas.includes(idea.id);
      number.textContent = String(n);
      b.dataset.state = done ? 'done' : idea ? 'planned' : 'empty';
      b.toggleAttribute('data-today', day === today);
      b.setAttribute('aria-pressed', String(day === night()));
      b.setAttribute('aria-label', `${t('plan.night.date', { n, date: dateLabel(day) })}${idea ? `, ${idea.title}` : ''}${done ? `, ${t('ideas.done')}` : ''}`);
      b.querySelector('.plan-mark').textContent = done ? '✓' : '';
    }
  });
  return grid;
}

/** The selected night: its idea (or nothing), and what can be done with it. */
function nightDetail(picker) {
  const title = h('h3', { class: 'block-title' });
  const card = h('div', { class: 'idea-card', 'aria-live': 'polite' });
  const empty = h('p', { class: 'hint' }, t('plan.empty'));
  const doneBtn = h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => planIdea(state, night()) && toggleDone(planIdea(state, night())) });
  const another = h('button', { type: 'button', class: 'btn', onclick: () => setPlan(night(), otherIdeaFor(state, night()) || state.plan[night()]) }, icon('dices'), t('plan.another'));
  const choose = h('button', { type: 'button', class: 'btn', onclick: () => picker.open(t('plan.pick.title', { n: nightNumber(state, night()) }), (id) => setPlan(night(), id)) }, icon('search'), t('plan.choose'));
  const remove = h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => setPlan(night(), null) }, icon('trash-2'), t('plan.remove'));
  const edit = editButton();
  const actions = h('div', { class: 'row wrap' }, another, choose, doneBtn, remove, edit);
  let lastId = null;
  onSync(() => {
    const day = night();
    const idea = planIdea(state, day);
    title.textContent = t('plan.night.date', { n: nightNumber(state, day), date: dateLabel(day) });
    empty.hidden = !!idea;
    card.hidden = !idea;
    remove.hidden = !idea;
    doneBtn.hidden = !idea;
    edit.hidden = !idea;
    if (!idea) {
      lastId = null;
      return;
    }
    const done = state.doneIdeas.includes(idea.id);
    doneBtn.replaceChildren(...(done ? [icon('check'), t('ideas.done')] : [t('ideas.markDone')]));
    doneBtn.setAttribute('aria-pressed', String(done));
    const key = `${idea.id}|${state.favIdeas.includes(idea.id)}`;
    if (key === lastId) return;
    lastId = key;
    card.replaceChildren(
      h('div', { class: 'idea-head' }, h('h3', { class: 'idea-title' }, idea.title), heartButton(() => planIdea(state, night())?.id)),
      badges(idea),
      h('p', { class: 'idea-how' }, idea.how),
      printLinks(idea),
    );
  });
  return h('div', { class: 'block' }, title, card, empty, actions);
}

/** What to buy for the nights to come, to tick off in the shop. */
function shoppingBlock() {
  const summary = h('summary', {});
  const list = h('ul', { class: 'shop-list' });
  const empty = h('p', { class: 'hint' }, t('plan.shop.empty'));
  let lastKey = '';
  onSync(() => {
    const items = shoppingList(state, { from: tonightDay(state) });
    summary.textContent = t('plan.shop.count', { n: items.length });
    empty.hidden = items.length > 0;
    const key = `${items.map((i) => `${i.item}${i.count}`).join('|')}#${state.shopDone.join('|')}`;
    if (key === lastKey) return;
    lastKey = key;
    list.replaceChildren(
      ...items.map(({ item, count }) => {
        const box = h('input', { type: 'checkbox', checked: state.shopDone.includes(item) || null, onchange: (e) => update({ shopDone: e.target.checked ? [...state.shopDone, item] : state.shopDone.filter((x) => x !== item) }) });
        return h('li', {}, h('label', { class: 'shop-item' }, box, h('span', {}, item), count > 1 ? h('span', { class: 'badge' }, `×${count}`) : null));
      }),
    );
  });
  return h(
    'details',
    { class: 'sub-panel', open: true },
    summary,
    list,
    empty,
    h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn', onclick: () => goTo({ mode: 'tools', toolsTab: 'models', formId: 'courses' }, { scroll: true }) }, icon('printer'), t('plan.shop.print')), h('button', { type: 'button', class: 'btn', onclick: () => goTo({ mode: 'tools', toolsTab: 'models', formId: 'plan' }, { scroll: true }) }, icon('printer'), t('plan.print'))),
    sendPlan(),
  );
}

export function planPanel() {
  const picker = ideaPickerDialog();
  const summary = h('p', { class: 'hint' });
  let armed = 0;
  const clear = h('button', {
    type: 'button',
    class: 'btn btn-quiet',
    onclick: () => {
      if (!armed) {
        armed = setTimeout(() => {
          armed = 0;
          clear.replaceChildren(icon('trash-2'), t('plan.clear'));
        }, 3500);
        clear.replaceChildren(t('plan.clear.confirm'));
        return;
      }
      clearTimeout(armed);
      armed = 0;
      clear.replaceChildren(icon('trash-2'), t('plan.clear'));
      update({ plan: {}, planNight: null });
    },
  });
  clear.replaceChildren(icon('trash-2'), t('plan.clear'));
  const weekMessage = h('p', { class: 'hint', role: 'status' });
  const printWeek = () => {
    const from = tonightDay(state);
    const ideas = seasonDays(state).filter((day) => day >= from && day < from + 7).map((day) => planIdea(state, day)).filter(Boolean);
    weekMessage.textContent = !ideas.length ? t('plan.week.none') : printBatch(batchStates(state, ideas), localFormat('a6')) ? '' : t('batch.wait');
  };
  onSync(() => {
    const planned = plannedCount(state);
    summary.textContent = planned ? t('plan.summary', { planned, done: doneCount(state) }) : t('plan.summary.empty');
  });
  return h(
    'div',
    { class: 'tool-panel' },
    arrivalField(),
    departureField(),
    summary,
    nightsGrid(),
    h(
      'div',
      { class: 'row wrap' },
      h('button', { type: 'button', class: 'btn btn-strong', onclick: () => update({ plan: fillPlan(state, { smart: state.smartPlan }) }) }, icon('sparkles'), t('plan.fill')),
      clear,
    ),
    toggle('plan.smart', () => state.smartPlan, (v) => update({ smartPlan: v })),
    nightDetail(picker),
    shoppingBlock(),
    h('div', { class: 'block' }, h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn', onclick: printWeek }, icon('printer'), t('plan.week'))), h('p', { class: 'hint' }, t('plan.week.hint')), weekMessage),
  );
}

/** "Envoyer le plan à l'autre parent": a link (share sheet of the phone, or copied). */
function sendPlan() {
  const status = h('p', { class: 'hint', role: 'status' });
  const send = async () => {
    const url = await planLink(state);
    if (navigator.share) {
      try {
        await navigator.share({ title: t('planlink.title'), url });
        return;
      } catch {
        // cancelled, or refused: copy instead
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = t('planlink.copied');
    } catch {
      status.textContent = url;
    }
  };
  return h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn', onclick: send }, icon('share-2'), t('planlink.send')), status);
}
