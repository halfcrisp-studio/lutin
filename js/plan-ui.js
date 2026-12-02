// "Plan des 24 soirs": a grid of the nights, the idea of the selected night, the
// shopping list it brings, and the prints (the next seven nights, the plan, the list).
import { t, locale } from './i18n.js';
import { h, icon, onSync, toggle } from './dom.js';
import { state, update } from './state.js';
import { seasonInfo } from './toolbox.js';
import { editButton } from './box-ui.js';
import { badges, heartButton, ideaPickerDialog, printLinks } from './idea-parts.js';
import { NIGHTS, doneCount, fillPlan, nightDate, otherIdeaFor, planIdea, plannedCount, shoppingList, tonight } from './plan.js';
import { batchStates } from './document.js';
import { printBatch } from './output.js';
import { goTo } from './nav.js';
import { localFormat } from './formats.js';
import { planLink } from './planlink.js';

const night = () => state.planNight || tonight();
const dateLabel = (n) => nightDate(n).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });

function setPlan(n, id) {
  const plan = { ...state.plan };
  if (id) plan[n] = id;
  else delete plan[n];
  update({ plan });
}

function toggleDone(idea) {
  update({ doneIdeas: state.doneIdeas.includes(idea.id) ? state.doneIdeas.filter((x) => x !== idea.id) : [...state.doneIdeas, idea.id] });
}

/** The 24 nights as buttons: planned, done, and tonight marked. */
function nightsGrid() {
  const grid = h('div', { class: 'plan-grid', role: 'group', 'aria-label': t('ideas.tab.plan') });
  const cells = Array.from({ length: NIGHTS }, (_, i) => {
    const n = i + 1;
    const b = h('button', { type: 'button', class: 'plan-night', onclick: () => update({ planNight: n }) }, h('span', { class: 'plan-n' }, String(n)), h('span', { class: 'plan-mark', 'aria-hidden': 'true' }));
    grid.append(b);
    return [n, b];
  });
  onSync(() => {
    const today = seasonInfo()?.day ?? 0; // tonight is marked during the season only
    for (const [n, b] of cells) {
      const idea = planIdea(state, n);
      const done = !!idea && state.doneIdeas.includes(idea.id);
      b.dataset.state = done ? 'done' : idea ? 'planned' : 'empty';
      b.toggleAttribute('data-today', n === today);
      b.setAttribute('aria-pressed', String(n === night()));
      b.setAttribute('aria-label', `${t('plan.night', { n })}${idea ? `, ${idea.title}` : ''}${done ? `, ${t('ideas.done')}` : ''}`);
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
  const choose = h('button', { type: 'button', class: 'btn', onclick: () => picker.open(t('plan.pick.title', { n: night() }), (id) => setPlan(night(), id)) }, icon('search'), t('plan.choose'));
  const remove = h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => setPlan(night(), null) }, icon('trash-2'), t('plan.remove'));
  const edit = editButton();
  const actions = h('div', { class: 'row wrap' }, another, choose, doneBtn, remove, edit);
  let lastId = null;
  onSync(() => {
    const n = night();
    const idea = planIdea(state, n);
    title.textContent = t('plan.night.date', { n, date: dateLabel(n) });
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
    const items = shoppingList(state, { from: tonight() });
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
    const from = tonight();
    const ideas = [];
    for (let n = from; n < from + 7 && n <= NIGHTS; n++) {
      const idea = planIdea(state, n);
      if (idea) ideas.push(idea);
    }
    weekMessage.textContent = !ideas.length ? t('plan.week.none') : printBatch(batchStates(state, ideas), localFormat('a6')) ? '' : t('batch.wait');
  };
  onSync(() => {
    const planned = plannedCount(state);
    summary.textContent = planned ? t('plan.summary', { planned, done: doneCount(state) }) : t('plan.summary.empty');
  });
  return h(
    'div',
    { class: 'tool-panel' },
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
