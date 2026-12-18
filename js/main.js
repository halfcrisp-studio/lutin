import { locale, switchLocale, t } from './i18n.js';
import { state, subscribe, update } from './state.js';
import { DEFAULT_FONT_ID, getFont, isLoaded, loadFont, restoreCustomFonts } from './fonts.js';
import { DESIGN_FONTS, designFontsReady } from './designs.js';
import { buildScene, drawScene } from './render.js';
import { printStates, saveStates } from './output.js';
import { printFill, sceneState, sceneStates } from './document.js';
import { handleMagicLink, magicReady, onMagicReady } from './magic.js';
import { handlePlanLink } from './planlink.js';
import { initUI, refreshFonts, syncAll } from './ui.js';
import { icon } from './dom.js';
import { DPI, SHEET_FORMAT, SHEET_MM } from './formats.js';
import { initThemeToggle } from './theme.js';
import { onPhotoChange, restorePhoto } from './photos.js';
import { albumLoaded, onAlbumChange, restoreAlbum } from './album.js';
import { handleSharedLink, offerNewSeason, openZoom } from './dialogs.js';
import { registerServiceWorker } from './pwa.js';
import { recordHistory, sharedCode } from './share.js';

const preview = document.getElementById('preview');
const previewCtx = preview.getContext('2d');
const wrap = document.getElementById('paper-wrap');
const overflowEl = document.getElementById('overflow');
const btnPrint = document.getElementById('btn-print');
const btnImage = document.getElementById('btn-image');
let scene = null;
let renderedFontId = null;
let renderPending = false;
let frameId = 0;
let timerId = 0;

function currentSizePt() {
  return scene ? (scene.size * 72) / DPI : null;
}

function sizeCanvas(page) {
  const ratio = page.h / page.w;
  const wide = window.innerWidth >= 900;
  // Room left by the bar at the top, the chips under the preview and the action bar;
  // on a phone the preview leaves the tabs in sight below it.
  const maxH = Math.max(300, wide ? window.innerHeight - 290 : window.innerHeight * 0.46);
  const cssW = Math.max(120, Math.min(wrap.clientWidth, maxH / ratio));
  const cssH = cssW * ratio;
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const pxW = Math.round(cssW * dpr);
  const pxH = Math.round(cssH * dpr);
  if (preview.width !== pxW || preview.height !== pxH) {
    preview.width = pxW;
    preview.height = pxH;
  }
  preview.style.width = `${cssW}px`;
  preview.style.height = `${cssH}px`;
  return pxW / page.w;
}

const FONT_WAIT_MS = 400;

async function render() {
  try {
    const fontId = state.fontId;
    const font = getFont(fontId);
    let settled = isLoaded(font);
    if (!settled) {
      // Wait a little for the font; on a slow connection, draw with the fallback
      // now and draw again as soon as the font arrives (resolves false on failure).
      const loading = loadFont(font).then(() => {
        settled = true;
        if (state.fontId === fontId) requestRender();
      });
      await Promise.race([loading, new Promise((r) => setTimeout(r, FONT_WAIT_MS))]);
    }
    scene = buildScene(sceneState(state));
    renderedFontId = settled ? fontId : null;
    drawScene(previewCtx, scene, sizeCanvas(scene.page));
    overflowEl.hidden = !scene.overflow;
    // A paper with its own design has no size setting: its text can only be shortened.
    if (scene.overflow) overflowEl.textContent = t(scene.design ? 'layout.overflow.paper' : 'layout.overflow');
  } finally {
    syncAll(); // the size slider follows the automatic size
  }
}

/**
 * Draw on the next frame. Some browsers suspend animation frames (app webviews,
 * background tabs, headless tests), so a short timer takes over if no frame comes.
 */
function requestRender() {
  if (renderPending) return;
  renderPending = true;
  const run = () => {
    if (!renderPending) return;
    renderPending = false;
    cancelAnimationFrame(frameId);
    clearTimeout(timerId);
    render();
  };
  frameId = requestAnimationFrame(run);
  timerId = setTimeout(run, 120);
}

/** Exports wait for the chosen font, so the output matches the preview. */
function readyToExport() {
  if (!albumLoaded()) return false; // the photos kept on the device are still being read
  if (!designFontsReady()) return false; // the fonts of the prescription, the ticket… are still coming
  const drawn = sceneState(state);
  if (drawn.mode === 'note' && state.noteQr && !magicReady(drawn)) return false; // the magic code is still being made
  if (renderedFontId === state.fontId) return true;
  requestRender();
  return false;
}

/**
 * A tap that came too early (a font, a photo or the magic code still coming): the button says
 * it is getting ready, then that it is ready. Phones print and share only straight from a tap,
 * so the parent taps again.
 */
const EXPORT_WAIT_MS = 10000;
function waitForExport(button, iconName, labelKey) {
  if (button.dataset.waiting) return;
  button.dataset.waiting = '1';
  button.disabled = true;
  setLabel(button, iconName, t('action.preparing'));
  const started = Date.now();
  const check = () => {
    const ready = readyToExport();
    if (!ready && Date.now() - started < EXPORT_WAIT_MS) {
      setTimeout(check, 150);
      return;
    }
    delete button.dataset.waiting;
    button.disabled = false;
    setLabel(button, iconName, t(ready ? 'action.ready' : labelKey));
    if (ready) setTimeout(() => !button.dataset.waiting && setLabel(button, iconName, t(labelKey)), 5000);
  };
  setTimeout(check, 150);
}

function onPrint() {
  if (!readyToExport()) {
    waitForExport(btnPrint, 'printer', 'action.print');
    return;
  }
  setLabel(btnPrint, 'printer', t('action.print'));
  printStates(sceneStates(state), state.format, printFill(state));
  recordHistory();
}

/** Name of the saved pictures: what is being made. */
const kindOf = () => (state.mode === 'invite' ? 'invitation' : state.mode === 'tools' && state.toolsTab === 'models' ? state.formId : 'lutin');

let busy = false;
async function onImage() {
  if (busy) return;
  if (!readyToExport()) {
    waitForExport(btnImage, 'image-down', 'action.image');
    return;
  }
  busy = true;
  btnImage.disabled = true;
  setLabel(btnImage, 'image-down', t('action.preparing'));
  try {
    await saveStates(sceneStates(state), { format: state.format, kind: kindOf(), fill: printFill(state) });
    recordHistory();
  } finally {
    busy = false;
    btnImage.disabled = false;
    setLabel(btnImage, 'image-down', t('action.image'));
  }
}

const setLabel = (button, iconName, text) => button.replaceChildren(icon(iconName), text);

/** The bar at the top sticks to the screen: panels below it use its height. */
function trackNavHeight() {
  const bar = document.querySelector('.mode-sticky');
  const sync = () => document.documentElement.style.setProperty('--nav-h', `${bar.offsetHeight}px`);
  new ResizeObserver(sync).observe(bar);
  sync();
}

/**
 * The sheet that goes to the printer is A4 in French and US Letter in English: its size
 * is set for the page (a hair smaller than the paper, so no blank page follows).
 */
function setSheetSize() {
  const [w, h] = SHEET_MM;
  const root = document.documentElement.style;
  root.setProperty('--sheet-w', `${(w - 0.4).toFixed(1)}mm`);
  root.setProperty('--sheet-h', `${(h - 0.5).toFixed(1)}mm`);
  const style = document.createElement('style');
  style.textContent = `@page { size: ${SHEET_FORMAT === 'letter' ? 'letter' : 'A4'} portrait; margin: 0; }`;
  document.head.append(style);
}

/** Language of the page itself: document language and title, description, install name, the language button. */
function localizePage() {
  document.documentElement.lang = locale;
  document.title = t('app.documentTitle');
  document.querySelector('meta[name="description"]').setAttribute('content', t('app.description'));
  document.querySelector('meta[name="apple-mobile-web-app-title"]').setAttribute('content', t('app.title'));
  if (locale === 'en') document.querySelector('link[rel="manifest"]').setAttribute('href', 'manifest-en.webmanifest');
  document.getElementById('controls').setAttribute('aria-label', t('controls.label'));
  const button = document.getElementById('lang-btn');
  button.textContent = t('language.code');
  button.title = t('language.label');
  button.setAttribute('aria-label', t('language.label'));
  button.addEventListener('click', switchLocale);
}

function init() {
  localizePage();
  setSheetSize();
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  preview.setAttribute('aria-label', t('zoom.open'));
  overflowEl.textContent = t('layout.overflow');
  setLabel(btnPrint, 'printer', t('action.print'));
  setLabel(btnImage, 'image-down', t('action.image'));

  initThemeToggle(document.getElementById('theme-toggle'));
  initUI(document.getElementById('controls'), { currentSizePt });
  trackNavHeight();
  subscribe(() => {
    syncAll();
    requestRender();
  });
  // The preview opens big (a real button for the keyboard too).
  preview.setAttribute('role', 'button');
  preview.tabIndex = 0;
  preview.addEventListener('click', openZoom);
  preview.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openZoom();
    }
  });
  btnPrint.addEventListener('click', onPrint);
  btnImage.addEventListener('click', onImage);
  document.getElementById('image-close').addEventListener('click', () => document.getElementById('image-dialog').close());
  new ResizeObserver(requestRender).observe(wrap);
  requestRender();

  onPhotoChange(requestRender);
  restorePhoto();
  onAlbumChange(requestRender);
  restoreAlbum();

  // A magic code shows its message; otherwise a shared link may ask to open a document.
  onMagicReady(requestRender);
  // Opened without a link: a new December may bring a new season.
  handleMagicLink()
    .then((shown) => shown || handlePlanLink())
    .then((shown) => {
      if (shown) return;
      if (sharedCode()) handleSharedLink();
      else offerNewSeason();
    });
  registerServiceWorker();

  // The fonts of the templates with their own design, in the background: drawn again once here.
  Promise.all(DESIGN_FONTS.map((id) => loadFont(getFont(id)))).then(requestRender);
  restoreCustomFonts().then((fonts) => {
    if (fonts.length) refreshFonts();
    // A saved imported font that is gone (site data cleared…): back to the default.
    if (getFont(state.fontId).id !== state.fontId) update({ fontId: DEFAULT_FONT_ID, weight: null });
    else if (fonts.length) requestRender();
  });
}

init();
