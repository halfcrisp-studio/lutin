// Installable and usable without a network: the service worker (sw.js) keeps the app on
// the device, and a block of "Où trouver quoi ?" offers to put it on the home screen.
import { t } from './i18n.js';
import { h, icon } from './dom.js';

let installPrompt = null; // the browser's own install question (Chrome, Edge, Android)
let offlineReady = false;
const changes = new Set();
const notify = () => changes.forEach((fn) => fn());

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
  notify();
});
window.addEventListener('appinstalled', () => {
  installPrompt = null;
  notify();
});

const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const apple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** Keep the app files for offline use. Quiet when the browser cannot (or refuses). */
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const register = () => navigator.serviceWorker.register('sw.js').catch(() => {});
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register);
  navigator.serviceWorker.ready.then(() => {
    offlineReady = true;
    notify();
  });
}

/** "Sur ton téléphone": install (one tap, or how to), and whether it works offline. */
export function installBlock() {
  const install = h('button', { type: 'button', class: 'btn', onclick: () => installPrompt && installPrompt.prompt() }, icon('download'), t('pwa.install'));
  const how = h('p', { class: 'hint' });
  const status = h('p', { class: 'hint', role: 'status' });
  const el = h('section', { class: 'block' }, h('h3', { class: 'field-label small' }, t('map.phone')), install, how, status);
  const refresh = () => {
    const installed = standalone();
    install.hidden = !installPrompt || installed;
    how.hidden = installed || !!installPrompt;
    how.textContent = t(apple() ? 'pwa.apple' : 'pwa.menu');
    status.textContent = installed ? t('pwa.installed') : offlineReady ? t('pwa.offline') : '';
  };
  changes.add(refresh);
  refresh();
  return el;
}
