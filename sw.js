// Lutin works without a network once it has been opened: the app files are kept on the
// device. The network answers first when it is there (so a new version is never hidden
// behind an old copy), the kept copy answers when it is not.
// The list below and the version are written by tools/build_sw.py: run it after changing
// a file of the app (dev/tests.html checks that nothing is missing).
// <generated>
const VERSION = 'lutin-7f1efd0af8';
const FILES = [
  './',
  'confidentialite.html',
  'credits.html',
  'css/app.css',
  'css/page.css',
  'fonts/almendra-700.woff2',
  'fonts/andika-400.woff2',
  'fonts/bangers-400.woff2',
  'fonts/bungee-400.woff2',
  'fonts/charm-700.woff2',
  'fonts/chewy-400.woff2',
  'fonts/cinzel-decorative-700.woff2',
  'fonts/dancing-script-vf.woff2',
  'fonts/freckle-face-400.woff2',
  'fonts/fredoka-vf.woff2',
  'fonts/henny-penny-400.woff2',
  'fonts/lobster-400.woff2',
  'fonts/mountains-of-christmas-700.woff2',
  'fonts/orbitron-700.woff2',
  'fonts/pacifico-400.woff2',
  'fonts/patrick-hand-400.woff2',
  'fonts/pirata-one-400.woff2',
  'fonts/playfair-display-vf.woff2',
  'fonts/righteous-400.woff2',
  'fonts/rye-400.woff2',
  'fonts/shadows-into-light-400.woff2',
  'fonts/sniglet-800.woff2',
  'fonts/special-elite-400.woff2',
  'fonts/titan-one-400.woff2',
  'fonts/yeseva-one-400.woff2',
  'icon.svg',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'index.html',
  'js/album-ui.js',
  'js/album.js',
  'js/backup.js',
  'js/box-ui.js',
  'js/cipher.js',
  'js/color.js',
  'js/content.js',
  'js/decor-icons.js',
  'js/decor.js',
  'js/designs.js',
  'js/dialogs.js',
  'js/document.js',
  'js/dom.js',
  'js/fonts.js',
  'js/formats.js',
  'js/forms.js',
  'js/glyphs.js',
  'js/i18n.js',
  'js/idea-parts.js',
  'js/ideas-ui.js',
  'js/invitation.js',
  'js/layout.js',
  'js/looks.js',
  'js/magic.js',
  'js/main.js',
  'js/mine-ui.js',
  'js/nav-icons.js',
  'js/nav.js',
  'js/output.js',
  'js/page-lang.js',
  'js/palettes.js',
  'js/photo-ui.js',
  'js/photos.js',
  'js/plan-ui.js',
  'js/plan.js',
  'js/planlink.js',
  'js/puzzles.js',
  'js/pwa.js',
  'js/qr.js',
  'js/render.js',
  'js/season-archive.js',
  'js/season.js',
  'js/share.js',
  'js/sheet.js',
  'js/signature.js',
  'js/state.js',
  'js/storage.js',
  'js/strings-en.js',
  'js/strings-fr.js',
  'js/templates.js',
  'js/theme-ui.js',
  'js/theme.js',
  'js/toolbox-en.js',
  'js/toolbox-fr.js',
  'js/toolbox.js',
  'js/tools-ui.js',
  'js/ui-icons.js',
  'js/ui.js',
  'js/universes.js',
  'manifest-en.webmanifest',
  'manifest.webmanifest',
  'mentions-legales.html',
];
// </generated>

const NETWORK_WAIT_MS = 4000; // on a very slow connection, the kept copy is used
// Fonts and icons never change within a version (a new file means a new version, so a new
// copy): the kept copy answers first, without waiting for the network.
const KEPT_FIRST = /\/(fonts|icons)\//;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('lutin-') && key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(VERSION);
      if (KEPT_FIRST.test(new URL(request.url).pathname)) {
        const kept = await cache.match(request);
        if (kept) return kept;
      }
      try {
        const response = await Promise.race([fetch(request), new Promise((_, reject) => setTimeout(() => reject(new Error('slow')), NETWORK_WAIT_MS))]);
        if (response.ok) cache.put(request, response.clone());
        return response;
      } catch {
        const kept = (await cache.match(request, { ignoreSearch: true })) || (request.mode === 'navigate' ? await cache.match('index.html') : undefined);
        return kept || new Response('', { status: 504, statusText: 'Offline' });
      }
    })(),
  );
});
