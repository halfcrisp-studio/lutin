// Pieces shared by the two boxes (idea box, toolbox).
import { t } from './i18n.js';
import { h, icon, onSync } from './dom.js';
import { state, update } from './state.js';
import { toolMessage } from './toolbox.js';

/** Where we are inside a box: a row of chips with a small icon. A label may be a function (read again on each change). */
export function subNav(options, get, set) {
  const wrap = h('div', { class: 'sub-nav', role: 'group' });
  const buttons = options.map((o) => {
    const label = h('span', {}, typeof o.label === 'function' ? o.label() : o.label);
    const b = h('button', { type: 'button', class: 'chip chip-icon', onclick: () => set(o.value) }, icon(o.icon), label);
    wrap.append(b);
    return [o.value, b, label, o.label];
  });
  onSync(() => {
    const v = get();
    for (const [val, b, label, text] of buttons) {
      b.setAttribute('aria-pressed', String(val === v));
      if (typeof text === 'function' && label.textContent !== text()) label.textContent = text();
    }
  });
  return wrap;
}

/** A list of items (ideas, excuses, letters) as buttons; the selected one is pressed. */
export function pickList(getItems, getSelected, select) {
  const list = h('div', { class: 'pick-list' });
  let lastKey = '';
  onSync(() => {
    const items = getItems();
    const selected = getSelected();
    const key = `${items.map((i) => i.id).join(',')}|${selected}|${state.doneIdeas.join(',')}`;
    if (key === lastKey) return;
    lastKey = key;
    list.replaceChildren(
      ...items.map((i) =>
        h(
          'button',
          { type: 'button', class: 'pick-item', 'aria-pressed': String(i.id === selected), onclick: () => select(i.id) },
          state.doneIdeas.includes(i.id) ? `✓ ${i.title}` : i.title,
        ),
      ),
    );
  });
  return list;
}

/** Switch to the note editor with the current message, to change a word or two. */
export function editButton() {
  return h('button', { type: 'button', class: 'btn', onclick: () => update({ mode: 'note', text: toolMessage(state) }) }, icon('pencil-line'), t('box.edit'));
}
