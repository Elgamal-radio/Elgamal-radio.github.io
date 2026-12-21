// RASED service worker - installability only.
// HTML is ALWAYS fetched fresh from the network (no-store) and never cached,
// so a new published version can never be hidden by a stale cache.
// Only the manifest and icons are cached, as an offline fallback.
const CACHE = 'rased-icons-v2';
const ASSETS = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('rased-icons-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const path = url.pathname;
  const isAppPage = path === '/' || path === '/index.html' || path === '/RASED-3.html';
  const isAsset = ASSETS.some((a) => path === '/' + a);
  if (!isAppPage && !isAsset) return; // everything else (incl. other apps): browser default
  if (isAppPage) {
    // Network-first, no-store: always the newest published HTML.
    e.respondWith(fetch(e.request, { cache: 'no-store' }));
    return;
  }
  // Manifest/icons: network-first, cache only as offline fallback.
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
