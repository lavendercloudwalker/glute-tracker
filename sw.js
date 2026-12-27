// Bump this number whenever you upload a new version of the app
const VERSION = 'v28';
const CACHE = 'glute-tracker-' + VERSION;
const CORE = ['./', './index.html', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith('glute-tracker-') && k !== CACHE).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // Leave the Cycle Compass app in /cycle/ to its own service worker. Keep this line when updating sw.js.
  if (new URL(req.url).pathname.includes('/cycle/')) return;
  // Leave the 12 Week Year app in /12-week/ to its own service worker. Keep this line too.
  if (new URL(req.url).pathname.includes('/12-week/')) return;
  // Food database lookups always go to the network (never cached)
  if (new URL(req.url).hostname.endsWith('openfoodfacts.org')) return;
  // The app page: try the network first so updates arrive, fall back to the saved copy offline
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); return res;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  // Everything else (icons, fonts): saved copy first, then network
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
