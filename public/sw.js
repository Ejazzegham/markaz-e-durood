// Markaz e Durood service worker.
// Network-first for pages (so content is always fresh), with an offline
// fallback page. Static assets (icons, fonts, images) are cached after
// first use. API, admin and non-GET requests are never touched.
const VERSION = 'v3'; // bumped: new logo assets (Dec 2026)
const STATIC_CACHE = `med-static-${VERSION}`;
const OFFLINE_URL = '/offline.html';
const PRECACHE = [OFFLINE_URL, '/icons/icon-192.png', '/icons/icon-512.png', '/logo.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('med-static-') && k !== STATIC_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Built-in books: saved copy first, then network.
  if (url.origin === self.location.origin && url.pathname.startsWith('/books/')) {
    event.respondWith(
      caches.open('books-v1').then((c) => c.match(url.pathname, { ignoreVary: true })).then((hit) => hit || fetch(req))
    );
    return;
  }

  // Tajwid Quran pages (served from R2): saved copy first, then network.
  if (url.pathname.includes('/tajweed-16/')) {
    event.respondWith(
      caches.open('tajweed-pages-v1')
        .then((c) => c.match(req.url, { ignoreVary: true }))
        .then((hit) => hit || fetch(req))
    );
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin')) return;

  // Tajwid reader screen: network first, saved copy when offline.
  if (req.mode === 'navigate' && ['/quran/tajweed', '/resources/durood', '/resources/books'].includes(url.pathname)) {
    event.respondWith(
      fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open('tajweed-shell-v1').then((c) => c.put(url.pathname, copy));
        }
        return res;
      }).catch(() => caches.match(url.pathname, { ignoreVary: true }).then((hit) => hit || caches.match(OFFLINE_URL)))
    );
    return;
  }

  // Page navigations: network first, offline page if the network fails.
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE_URL)));
    return;
  }

  // Static assets: cache first, then network (and remember it).
  if (/\.(?:png|jpg|jpeg|webp|svg|ico|woff2?|ttf|mp3)$/i.test(url.pathname) || url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(STATIC_CACHE).then((c) => c.put(req, copy));
          }
          return res;
        });
      })
    );
  }
});
