const CACHE_NAME = 'smart-guard-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/css/style.css',
  '/js/state.js',
  '/js/ui.js',
  '/js/location.js',
  '/js/ble.js',
  '/js/app.js',
  '/manifest.json',
  '/assets/icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  // Network first for map tiles and CDN
  if (event.request.url.includes('tile.openstreetmap') ||
      event.request.url.includes('unpkg.com')) {
    event.respondWith(
      fetch(event.request).catch(() => caches.match(event.request))
    );
    return;
  }
  // Cache first for local assets
  event.respondWith(
    caches.match(event.request)
      .then(cached => cached || fetch(event.request))
  );
});
