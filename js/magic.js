// The magic note: a QR code printed on the elves' note. A phone that scans it opens the site
// with the message in the address (after "#", compressed: nothing goes through a server)
// and the message appears letter by letter, under falling snow, with the elves' signature.
import { decodeSnapshot, encodeSnapshot } from './share.js';
import { qrMatrix } from './qr.js';
import { t } from './i18n.js';
import { h } from './dom.js';
import { formatNames } from './signature.js';

// Where the code leads: the site itself when it is online (https), else its public address,
// so a code printed from a computer at home still opens on any phone.
const PUBLIC_URL = 'https://halfcrisp-studio.github.io/lutin/';
export const magicBase = () => (location.protocol === 'https:' ? `${location.origin}${location.pathname}` : PUBLIC_URL);

const MAX_TEXT = 600;
const payloadOf = (state) => ({ v: 1, text: String(state.text || '').slice(0, MAX_TEXT), signers: state.showSignature ? (state.signers || []).slice(0, 6) : [] });

let cache = { key: '', modules: null };
let pending = '';
let onReady = () => {};
/** Called when a new code is ready (the preview draws again). */
export function onMagicReady(fn) {
  onReady = fn;
}

/** The QR code of the note (a square of booleans), or the last one while the new one is made. */
export function magicModules(state) {
  const payload = payloadOf(state);
  const key = JSON.stringify(payload);
  if (cache.key !== key && pending !== key) {
    pending = key;
    encodeSnapshot(payload).then((code) => {
      if (pending !== key) return;
      cache = { key, modules: qrMatrix(`${magicBase()}#m=${code}`) };
      pending = '';
      onReady();
    });
  }
  return cache.modules;
}

/** Is the code of this note ready (printing waits for it)? */
export const magicReady = (state) => cache.key === JSON.stringify(payloadOf(state));

/** If the page was opened from a magic code: show the message. True when it did. */
export async function handleMagicLink() {
  if (!location.hash.startsWith('#m=')) return false;
  const payload = await decodeSnapshot(location.hash.slice(3));
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  if (!payload || payload.v !== 1 || typeof payload.text !== 'string') return false;
  const signers = Array.isArray(payload.signers) ? payload.signers.filter((n) => typeof n === 'string').map((n) => n.slice(0, 40)).slice(0, 6) : [];
  reveal(payload.text.slice(0, MAX_TEXT), signers);
  return true;
}

/** The message appears letter by letter on a night sky with snow; the signature comes last. */
function reveal(text, signers) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const message = h('p', { class: 'magic-text' });
  const signature = h('p', { class: 'magic-signature' }, signers.length ? `${t('signature.prefix')} ${formatNames(signers, t('signature.and'))}` : '');
  const snow = h('div', { class: 'magic-snow', 'aria-hidden': 'true' });
  for (let i = 0; i < 40; i++) {
    const flake = h('span', { class: 'magic-flake' }, '❄');
    flake.style.left = `${(i * 37) % 100}%`;
    flake.style.animationDelay = `${(i * 0.37) % 6}s`;
    flake.style.animationDuration = `${6 + (i % 5)}s`;
    flake.style.fontSize = `${10 + (i % 4) * 6}px`;
    snow.append(flake);
  }
  let timer = 0;
  const play = () => {
    clearInterval(timer);
    message.textContent = '';
    signature.classList.remove('on');
    const chars = Array.from(text);
    if (calm) {
      message.textContent = text;
      signature.classList.add('on');
      return;
    }
    let i = 0;
    timer = setInterval(() => {
      message.textContent += chars[i++] || '';
      if (i >= chars.length) {
        clearInterval(timer);
        signature.classList.add('on');
      }
    }, 55);
  };
  const close = () => {
    clearInterval(timer);
    overlay.remove();
  };
  const overlay = h(
    'div',
    { class: 'magic', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('magic.title') },
    snow,
    h(
      'div',
      { class: 'magic-card' },
      h('p', { class: 'magic-title' }, t('magic.title')),
      message,
      signature,
      h('div', { class: 'magic-actions' }, h('button', { type: 'button', class: 'btn', onclick: play }, t('magic.again')), h('button', { type: 'button', class: 'btn btn-strong', onclick: close }, t('magic.close'))),
    ),
  );
  document.body.append(overlay);
  setTimeout(play, calm ? 0 : 900);
}
