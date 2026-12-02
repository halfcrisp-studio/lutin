// The elf's photo: choose, change or remove it. It stays on this device.
import { t } from './i18n.js';
import { block, h, icon, onSync, showIf, toggle } from './dom.js';
import { state, update } from './state.js';
import { getForm } from './forms.js';
import { getPhoto, hasPhoto, removePhoto, setPhotoFile } from './photos.js';

/** Notes (free, idea box, letters) can carry the photo if the parent wants it. */
export const photoOnNotes = (s) => s.mode === 'note' || s.mode === 'ideas' || (s.mode === 'tools' && (s.toolsTab === 'letters' || s.toolsTab === 'reminders'));
/** Some templates have room for it (passport, certificate, wanted poster). */
export const photoOnForm = (s) => s.mode === 'tools' && s.toolsTab === 'models' && !!getForm(s.formId).photo;
export const usesPhoto = (s) => photoOnNotes(s) || photoOnForm(s);

export function photoBlock() {
  const input = h('input', { type: 'file', accept: 'image/*', class: 'visually-hidden', tabindex: '-1' });
  const message = h('p', { class: 'hint error', hidden: true }, t('photo.error'));
  input.addEventListener('change', async () => {
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    message.hidden = true;
    try {
      await setPhotoFile(file);
    } catch {
      message.hidden = false;
    }
  });

  const thumb = h('canvas', { class: 'photo-thumb', width: 144, height: 144, 'aria-hidden': 'true' });
  const choose = h('button', { type: 'button', class: 'btn', onclick: () => input.click() });
  const remove = h('button', { type: 'button', class: 'btn btn-quiet', onclick: removePhoto }, icon('trash-2'), t('photo.remove'));
  let drawn = null;
  const drawThumb = () => {
    const ctx = thumb.getContext('2d');
    ctx.clearRect(0, 0, thumb.width, thumb.height);
    const image = getPhoto();
    if (!image) return;
    const k = Math.max(thumb.width / image.width, thumb.height / image.height);
    ctx.drawImage(image, (thumb.width - image.width * k) / 2, (thumb.height - image.height * k) / 2, image.width * k, image.height * k);
  };
  onSync(() => {
    const image = getPhoto();
    choose.replaceChildren(icon('camera'), t(hasPhoto() ? 'photo.change' : 'photo.choose'));
    remove.hidden = !hasPhoto();
    thumb.hidden = !hasPhoto();
    if (image !== drawn) {
      drawn = image;
      drawThumb();
    }
  });

  return showIf(
    block(
      'photo.title',
      h('div', { class: 'photo-row' }, thumb, h('div', { class: 'photo-actions' }, choose, remove)),
      message,
      showIf(toggle('photo.onNotes', () => state.notePhoto, (v) => update({ notePhoto: v })), () => photoOnNotes(state)),
      h('p', { class: 'hint' }, t('photo.hint')),
      input,
    ),
    () => usesPhoto(state),
  );
}
