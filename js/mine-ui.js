// "Mes idées": the family's own ideas (they join the draw, the plan and the search),
// and the favorites. Everything stays on this device.
import { t } from './i18n.js';
import { field, h, icon, onSync, segmented, showIf, toggle } from './dom.js';
import { MAX_MY_IDEAS, state, update } from './state.js';
import { MATERIALS, allIdeas } from './toolbox.js';
import { badges, heartButton, ideaRows } from './idea-parts.js';
import { goTo } from './nav.js';

const newId = () => `my-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const blank = () => ({ id: null, title: '', how: '', msg: '', time: 10, mess: 0, mat: 'rien', sos: false, needs: '' });

/** The form to write or change an idea (kept in memory until saved). */
function ideaForm(onDone) {
  let draft = blank();
  const text = (key, label, multiline, rows = 3) => {
    const id = `mine-${key}`;
    const input = multiline ? h('textarea', { id, class: 'textarea textarea-small', rows }) : h('input', { id, type: 'text', class: 'text-input', autocomplete: 'off', maxlength: 80 });
    input.addEventListener('input', () => {
      draft = { ...draft, [key]: input.value };
      sync();
    });
    return { input, el: h('label', { class: 'field', for: id }, h('span', { class: 'field-label' }, t(label)), input) };
  };
  const title = text('title', 'mine.title', false);
  const how = text('how', 'mine.how', true);
  const msg = text('msg', 'mine.msg', true, 4);
  const needs = text('needs', 'mine.needs', true, 3);
  const mat = h('select', { class: 'text-input', 'aria-label': t('mine.mat'), onchange: (e) => (draft = { ...draft, mat: e.target.value }) }, ...MATERIALS.map((m) => h('option', { value: m }, t(`ideas.mat.${m}`))));
  const save = h('button', { type: 'button', class: 'btn btn-strong' }, t('mine.save'));
  const sync = () => {
    save.disabled = !draft.title.trim();
  };
  const fieldsSync = () => {
    for (const [key, input] of [['title', title.input], ['how', how.input], ['msg', msg.input], ['needs', needs.input]]) if (document.activeElement !== input) input.value = draft[key] || '';
    mat.value = draft.mat;
  };
  const el = h(
    'div',
    { class: 'block idea-form' },
    title.el,
    how.el,
    msg.el,
    field('mine.time', segmented([2, 10, 30].map((v) => ({ value: v, label: t(`ideas.time.${v}`) })), () => draft.time, (v) => ((draft = { ...draft, time: v }), update({})))),
    field('mine.mess', segmented([0, 1, 2].map((v) => ({ value: v, label: t(`ideas.mess.${v}`) })), () => draft.mess, (v) => ((draft = { ...draft, mess: v }), update({})))),
    field('mine.mat', mat),
    needs.el,
    toggle('mine.sos', () => draft.sos, (v) => ((draft = { ...draft, sos: v }), update({}))),
    h('div', { class: 'row wrap' }, save, h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => onDone(null) }, t('mine.cancel'))),
  );
  save.addEventListener('click', () => {
    const idea = {
      id: draft.id || newId(),
      title: draft.title.trim().slice(0, 80),
      how: draft.how.trim().slice(0, 400),
      msg: draft.msg.trim().slice(0, 500),
      time: draft.time,
      mess: draft.mess,
      mat: draft.mat,
      sos: !!draft.sos,
      needs: draft.needs.split(/\r?\n/).map((n) => n.trim()).filter(Boolean).slice(0, 12),
      mine: true,
    };
    const exists = state.myIdeas.some((i) => i.id === idea.id);
    update({ myIdeas: exists ? state.myIdeas.map((i) => (i.id === idea.id ? idea : i)) : [...state.myIdeas, idea], ideaId: idea.id });
    onDone(idea);
  });
  onSync(() => {
    sync();
    fieldsSync();
  });
  return {
    el,
    open(idea) {
      draft = idea ? { ...blank(), ...idea, needs: (idea.needs || []).join('\n') } : blank();
      fieldsSync();
      sync();
    },
  };
}

export function minePanel() {
  const form = ideaForm(() => setEditing(false));
  const formWrap = h('div', {}, form.el);
  const list = h('div', { class: 'mine-list' });
  const empty = h('p', { class: 'hint' }, t('mine.empty'));
  const full = h('p', { class: 'hint' }, t('mine.max', { n: MAX_MY_IDEAS }));
  const add = h('button', { type: 'button', class: 'btn btn-strong', onclick: () => (form.open(null), setEditing(true)) }, icon('plus'), t('mine.add'));
  let editing = false;
  const setEditing = (on) => {
    editing = on;
    update({});
  };
  const edit = (idea) => {
    form.open(idea);
    setEditing(true);
  };
  const remove = (idea) =>
    update({
      myIdeas: state.myIdeas.filter((i) => i.id !== idea.id),
      favIdeas: state.favIdeas.filter((id) => id !== idea.id),
      doneIdeas: state.doneIdeas.filter((id) => id !== idea.id),
      plan: Object.fromEntries(Object.entries(state.plan).filter(([, id]) => id !== idea.id)),
      ideaId: state.ideaId === idea.id ? null : state.ideaId,
    });
  let lastKey = '';
  onSync(() => {
    formWrap.hidden = !editing;
    add.hidden = editing || state.myIdeas.length >= MAX_MY_IDEAS;
    full.hidden = state.myIdeas.length < MAX_MY_IDEAS;
    empty.hidden = state.myIdeas.length > 0 || editing;
    const key = state.myIdeas.map((i) => `${i.id}${i.title}${i.how}${i.msg}${i.time}${i.mess}${i.mat}${i.sos}`).join('|') + state.favIdeas.join(',');
    if (key === lastKey) return;
    lastKey = key;
    list.replaceChildren(
      ...state.myIdeas.map((idea) =>
        h(
          'div',
          { class: 'idea-card' },
          h('div', { class: 'idea-head' }, h('h3', { class: 'idea-title' }, idea.title), heartButton(() => idea.id)),
          badges(idea),
          idea.how ? h('p', { class: 'idea-how' }, idea.how) : null,
          h(
            'div',
            { class: 'row wrap' },
            h('button', { type: 'button', class: 'btn', onclick: () => (update({ ideaId: idea.id }), goTo({ ideasTab: 'tonight' }, { scroll: true })) }, t('mine.use')),
            h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => edit(idea) }, icon('pencil-line'), t('mine.edit')),
            h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => remove(idea) }, icon('trash-2'), t('mine.delete')),
          ),
        ),
      ),
    );
  });

  // Favorites: the hearts, built-in ideas and own ones together.
  const favSummary = h('summary', {});
  const favEmpty = h('p', { class: 'hint' }, t('mine.favs.empty'));
  const favRows = ideaRows(
    () => allIdeas(state).filter((i) => state.favIdeas.includes(i.id)),
    () => state.ideaId,
    (id) => goTo({ ideaId: id, ideasTab: 'tonight' }, { scroll: true }),
  );
  onSync(() => {
    const n = allIdeas(state).filter((i) => state.favIdeas.includes(i.id)).length;
    favSummary.textContent = t('mine.favs', { n });
    favEmpty.hidden = n > 0;
    favRows.hidden = n === 0;
  });

  return h(
    'div',
    { class: 'tool-panel' },
    h('p', { class: 'hint' }, t('mine.intro')),
    h('div', { class: 'row wrap' }, add),
    full,
    empty,
    formWrap,
    list,
    h('details', { class: 'sub-panel', open: true }, favSummary, favEmpty, favRows),
  );
}
