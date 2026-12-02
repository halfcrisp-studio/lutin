// "Album" tab of the idea box: one photo per night of the elf season, taken the next
// morning, kept on this device only. The preview shows the poster of the 24 nights;
// the memory cards (one per photo) are a template of the toolbox.
import { t, locale } from './i18n.js';
import { h, icon, onSync } from './dom.js';
import { state, update } from './state.js';
import { NIGHTS, nightDate, planIdea, tonight } from './plan.js';
import { albumImage, albumKey, albumNights, onAlbumChange, removeAlbumPhoto, setAlbumPhoto } from './album.js';
import { goTo } from './nav.js';
import { backupBlob, backupName, restoreBackup } from './backup.js';
import { download } from './sheet.js';

/** The night shown: the one picked, else last night (the photo is taken the morning after). */
const night = () => state.albumNight || Math.max(1, tonight() - 1);
const dateLabel = (n) => nightDate(n).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
const plural = (n, key) => t(`${key}.${n === 1 ? 'one' : 'many'}`, { n });

/** A picture drawn to fill a canvas (cropped) or to fit inside it (whole). */
function paint(canvas, image, { cover = true } = {}) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!image) return;
  const k = (cover ? Math.max : Math.min)(canvas.width / image.width, canvas.height / image.height);
  ctx.drawImage(image, (canvas.width - image.width * k) / 2, (canvas.height - image.height * k) / 2, image.width * k, image.height * k);
}

/** The 24 nights as buttons: a small picture when the night has a photo, tonight marked. */
function nightsGrid() {
  const grid = h('div', { class: 'plan-grid', role: 'group', 'aria-label': t('ideas.tab.album') });
  const drawn = new Map();
  const cells = Array.from({ length: NIGHTS }, (_, i) => {
    const n = i + 1;
    const thumb = h('canvas', { class: 'album-thumb', width: 96, height: 96, 'aria-hidden': 'true' });
    const b = h('button', { type: 'button', class: 'plan-night album-night', onclick: () => update({ albumNight: n }) }, thumb, h('span', { class: 'plan-n' }, String(n)));
    grid.append(b);
    return [n, b, thumb];
  });
  const sync = () => {
    for (const [n, b, thumb] of cells) {
      const image = albumImage(albumKey(n));
      if (drawn.get(n) !== image) {
        drawn.set(n, image);
        paint(thumb, image);
      }
      b.toggleAttribute('data-photo', !!image);
      b.setAttribute('aria-pressed', String(n === night()));
      b.setAttribute('aria-label', `${t('plan.night', { n })}${image ? `, ${t('album.withPhoto')}` : ''}`);
    }
  };
  onSync(sync);
  onAlbumChange(sync);
  return grid;
}

/** The night picked: its picture, the way to add or change it, and a short caption. */
function nightDetail() {
  const input = h('input', { type: 'file', accept: 'image/*', class: 'visually-hidden', tabindex: '-1' });
  const error = h('p', { class: 'hint error', hidden: true }, t('photo.error'));
  input.addEventListener('change', async () => {
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    error.hidden = true;
    try {
      await setAlbumPhoto(night(), file);
    } catch {
      error.hidden = false;
    }
  });

  const title = h('h3', { class: 'block-title' });
  const preview = h('canvas', { class: 'album-preview', width: 640, height: 480, role: 'img' });
  const choose = h('button', { type: 'button', class: 'btn btn-strong', onclick: () => input.click() });
  const remove = h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => removeAlbumPhoto(night()) }, icon('trash-2'), t('album.remove'));
  const caption = h('input', { type: 'text', class: 'text-input', maxlength: 80, autocomplete: 'off', 'aria-label': t('album.legend'), placeholder: t('album.legend.ph') });
  caption.addEventListener('input', () => {
    const notes = { ...state.albumNotes };
    const value = caption.value.trim();
    if (value) notes[night()] = caption.value;
    else delete notes[night()];
    update({ albumNotes: notes });
  });
  const planned = h('p', { class: 'hint' });
  let drawn;
  const sync = () => {
    const n = night();
    const image = albumImage(albumKey(n));
    title.textContent = t('plan.night.date', { n, date: dateLabel(n) });
    choose.replaceChildren(icon('camera'), t(image ? 'album.change' : 'album.add'));
    remove.hidden = !image;
    preview.setAttribute('aria-label', `${t('plan.night', { n })}${image ? `, ${t('album.withPhoto')}` : ''}`);
    if (drawn !== image) {
      drawn = image;
      paint(preview, image, { cover: false });
    }
    if (document.activeElement !== caption) caption.value = state.albumNotes[n] || '';
    const idea = planIdea(state, n);
    planned.hidden = !idea;
    if (idea) planned.textContent = t('album.planned', { title: idea.title });
  };
  onSync(sync);
  onAlbumChange(() => {
    drawn = undefined;
    sync();
  });
  return h('div', { class: 'block' }, title, preview, h('div', { class: 'row wrap' }, choose, remove), error, h('label', { class: 'field' }, h('span', { class: 'field-label' }, t('album.legend')), caption), planned, input);
}

export function albumPanel() {
  const count = h('p', { class: 'hint', role: 'status' });
  onSync(() => {
    count.textContent = plural(albumNights().length, 'album.count');
  });
  onAlbumChange(() => {
    count.textContent = plural(albumNights().length, 'album.count');
  });
  return h(
    'div',
    { class: 'tool-panel' },
    h('p', { class: 'hint' }, t('album.intro')),
    count,
    nightsGrid(),
    nightDetail(),
    h(
      'div',
      { class: 'block' },
      h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn', onclick: () => goTo({ mode: 'tools', toolsTab: 'models', formId: 'souvenirs' }, { scroll: true }) }, icon('book-image'), t('album.cards'))),
      h('p', { class: 'hint' }, t('album.cards.hint')),
    ),
    backupBlock(),
  );
}

/** "Garder mes souvenirs": everything in a file, and back from a file (on another phone). */
function backupBlock() {
  const status = h('p', { class: 'hint', role: 'status' });
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true });
  file.addEventListener('change', async () => {
    const chosen = file.files?.[0];
    file.value = '';
    if (!chosen || !window.confirm(t('backup.confirm'))) return;
    try {
      await restoreBackup(chosen);
      window.location.reload();
    } catch {
      status.textContent = t('backup.invalid');
    }
  });
  const save = async () => {
    download(await backupBlob(), backupName());
    status.textContent = t('backup.saved');
  };
  return h(
    'div',
    { class: 'block' },
    h('h3', { class: 'block-title' }, t('backup.title')),
    h('p', { class: 'hint' }, t('backup.hint')),
    h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn', onclick: save }, icon('download'), t('backup.save')), h('button', { type: 'button', class: 'btn btn-quiet', onclick: () => file.click() }, t('backup.restore'))),
    file,
    status,
  );
}

