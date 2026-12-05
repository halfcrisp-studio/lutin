// Windows opened from under the preview: the preview in big, the link to share, the
// history, the question asked when someone opens a shared link, and the new season.
import { t, locale } from './i18n.js';
import { h, icon, onSync, toggle } from './dom.js';
import { state, subscribe, update } from './state.js';
import { buildScene, drawScene } from './render.js';
import { cardCount, sceneState } from './document.js';
import { applySnapshot, decodeSnapshot, encodeSnapshot, linkFor, patchFromSnapshot, sharedCode, snapshot, titleOf } from './share.js';
import { MODE_ICONS } from './nav-icons.js';
import { newSeasonToOffer, switchSeason } from './season-archive.js';

/** A white window with a title, closed by a tap outside it. */
function shell(titleId, title, ...content) {
  const dialog = h('dialog', { class: 'map-dialog', 'aria-labelledby': titleId }, h('h2', { id: titleId, class: 'map-title' }, title), ...content);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  document.body.append(dialog);
  return dialog;
}
const show = (dialog) => (dialog.showModal ? dialog.showModal() : dialog.setAttribute('open', ''));
const closeRow = (dialog, key) => h('div', { class: 'row end' }, h('button', { type: 'button', class: 'btn', onclick: () => dialog.close() }, t(key)));

// ---- The preview in big ----

let zoom = null;
export function openZoom() {
  if (!zoom) {
    const dialog = h('dialog', { class: 'zoom-dialog', 'aria-label': t('zoom.title') });
    const canvas = h('canvas', { class: 'zoom-canvas' });
    const label = h('span', { class: 'pager-label', 'aria-live': 'polite' });
    const step = (d) => () => {
      const n = cardCount(state);
      update({ card: (Math.min(state.card || 0, n - 1) + d + n) % n });
    };
    const pager = h(
      'div',
      { class: 'pager' },
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('pager.prev'), onclick: step(-1) }, icon('chevron-left', 'ico ico-lg')),
      label,
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('pager.next'), onclick: step(1) }, icon('chevron-right', 'ico ico-lg')),
    );
    const bar = h('div', { class: 'zoom-bar' }, pager, h('button', { type: 'button', class: 'btn', onclick: () => dialog.close() }, icon('x'), t('zoom.close')));
    dialog.append(canvas, bar);
    const draw = () => {
      if (!dialog.open) return;
      const scene = buildScene(sceneState(state));
      const k = Math.min((window.innerWidth * 0.94) / scene.page.w, (window.innerHeight * 0.78) / scene.page.h);
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.round(scene.page.w * k * dpr);
      canvas.height = Math.round(scene.page.h * k * dpr);
      canvas.style.width = `${Math.round(scene.page.w * k)}px`;
      canvas.style.height = `${Math.round(scene.page.h * k)}px`;
      drawScene(canvas.getContext('2d'), scene, canvas.width / scene.page.w);
      const n = cardCount(state);
      pager.hidden = n < 2;
      label.textContent = t('pager.label', { i: Math.min(state.card || 0, n - 1) + 1, n });
    };
    subscribe(draw);
    window.addEventListener('resize', draw);
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog || e.target === canvas) dialog.close();
    });
    document.body.append(dialog);
    zoom = { dialog, draw };
  }
  show(zoom.dialog);
  zoom.draw();
}

// ---- The link ----

let share = null;
export function openShare() {
  if (!share) {
    let withTexts = true;
    const link = h('input', { type: 'text', class: 'text-input', readonly: true, 'aria-label': t('share.link'), onfocus: (e) => e.target.select() });
    const status = h('p', { class: 'hint', role: 'status' });
    const long = h('p', { class: 'hint error', hidden: true }, t('share.long'));
    const copy = h('button', { type: 'button', class: 'btn btn-strong' }, icon('copy'), t('share.copy'));
    const send = h('button', { type: 'button', class: 'btn' }, icon('share-2'), t('share.send'));
    send.hidden = !navigator.share;
    const refresh = async () => {
      status.textContent = '';
      const url = linkFor(await encodeSnapshot(snapshot(state, { texts: withTexts })));
      link.value = url;
      long.hidden = url.length < 6000;
    };
    // The clipboard may never answer (a webview without permission): then select the text.
    copy.addEventListener('click', async () => {
      let ok = false;
      try {
        await Promise.race([navigator.clipboard.writeText(link.value), new Promise((_, reject) => setTimeout(reject, 800))]);
        ok = true;
      } catch {
        link.select();
        try {
          ok = document.execCommand('copy');
        } catch {
          ok = false;
        }
      }
      status.textContent = t(ok ? 'share.copied' : 'share.copyFail');
    });
    send.addEventListener('click', () => navigator.share({ title: t('app.title'), text: titleOf(state), url: link.value }).catch(() => {}));
    const dialog = shell(
      'share-title',
      t('share.title'),
      h('p', { class: 'hint' }, t('share.intro')),
      toggle('share.texts', () => withTexts, (v) => {
        withTexts = v;
        refresh();
      }),
      h('div', { class: 'field' }, h('div', { class: 'field-label' }, t('share.link')), link),
      h('div', { class: 'row wrap' }, copy, send),
      status,
      long,
      closeRow({ close: () => share.dialog.close() }, 'share.close'),
    );
    share = { dialog, refresh };
  }
  show(share.dialog);
  share.refresh();
}

// ---- The history ----

let history = null;
const when = (iso) => new Date(iso).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function openHistory() {
  if (!history) {
    const list = h('div', { class: 'history-list' });
    const empty = h('p', { class: 'hint' });
    const clear = h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => update({ history: [] }) }, icon('trash-2'), t('history.clear'));
    let last = '';
    const render = () => {
      empty.textContent = t(state.keepHistory ? 'history.empty' : 'history.empty.off');
      empty.hidden = state.history.length > 0;
      clear.hidden = state.history.length === 0;
      const key = state.history.map((e) => e.id).join(',');
      if (key === last) return;
      last = key;
      list.replaceChildren(
        ...state.history.map((e) =>
          h(
            'div',
            { class: 'history-item' },
            h('span', { class: 'mode-head-icon' }, icon(MODE_ICONS[e.payload.mode] || 'feather', 'ico ico-lg')),
            h('span', { class: 'history-text' }, h('strong', {}, e.title || t('mode.note')), h('span', { class: 'hint' }, when(e.at))),
            h('button', { type: 'button', class: 'btn', onclick: () => (applySnapshot(e.payload), history.dialog.close()) }, t('history.reopen')),
            h('button', { type: 'button', class: 'icon-btn', title: t('history.delete'), 'aria-label': t('history.delete'), onclick: () => update({ history: state.history.filter((x) => x.id !== e.id) }) }, icon('trash-2')),
          ),
        ),
      );
    };
    const dialog = shell(
      'history-title',
      t('history.title'),
      h('p', { class: 'hint' }, t('history.intro')),
      toggle('history.keep', () => state.keepHistory, (v) => update({ keepHistory: v })),
      empty,
      list,
      h('div', { class: 'row wrap' }, clear),
      closeRow({ close: () => history.dialog.close() }, 'share.close'),
    );
    onSync(render);
    history = { dialog };
  }
  show(history.dialog);
}

// ---- Someone opened a shared link ----

/** Ask before opening what a link brings (never applied silently); then the address is cleaned. */
export async function handleSharedLink() {
  const code = sharedCode();
  if (!code) return;
  const payload = await decodeSnapshot(code);
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  const patch = payload && patchFromSnapshot(payload);
  const dialog = shell('incoming-title', t('incoming.title'));
  if (!patch) {
    dialog.append(h('p', { class: 'hint' }, t('incoming.invalid')), closeRow(dialog, 'share.close'));
  } else {
    const doc = patch.mode === 'tools' && patch.toolsTab === 'models' ? t(`tools.form.${patch.formId}`) : t(`mode.${patch.mode}`);
    const excerpt = [payload.text, payload.invitation?.title, payload.invitation?.name, ...Object.values(payload.form || {})].find((v) => typeof v === 'string' && v.trim());
    dialog.append(
      h('p', {}, t('incoming.what', { doc, theme: t(`universe.${patch.universe}`) })),
      excerpt ? h('blockquote', { class: 'incoming-quote' }, excerpt.trim().slice(0, 140)) : null,
      h('p', { class: 'hint' }, t('incoming.warn')),
      h(
        'div',
        { class: 'row wrap end' },
        h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => dialog.close() }, t('incoming.ignore')),
        h('button', { type: 'button', class: 'btn btn-strong', onclick: () => (update(patch), dialog.close()) }, t('incoming.open')),
      ),
    );
  }
  show(dialog);
}

// ---- A new season ----

/**
 * At launch, once a year, when a new December has come and the past season holds memories: put
 * them aside and start afresh, or later (the album keeps offering it).
 */
export async function offerNewSeason() {
  if (!(await newSeasonToOffer())) return;
  const year = new Date().getFullYear();
  const dialog = shell('season-title', t('season.new.title'));
  const error = h('p', { class: 'hint error', role: 'status', hidden: true }, t('season.error'));
  const start = async (e) => {
    const button = e.currentTarget;
    button.disabled = true;
    try {
      await switchSeason(year);
      dialog.close();
    } catch {
      error.hidden = false;
    }
    button.disabled = false;
  };
  dialog.append(
    h('p', {}, t('season.new.text', { past: state.season, year })),
    error,
    h(
      'div',
      { class: 'row wrap end' },
      h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => dialog.close() }, t('season.new.later')),
      h('button', { type: 'button', class: 'btn btn-strong', onclick: start }, t('season.new.start', { year })),
    ),
  );
  // Asked once a year, however the window is closed.
  dialog.addEventListener('close', () => state.seasonAsked !== year && update({ seasonAsked: year }));
  show(dialog);
}
