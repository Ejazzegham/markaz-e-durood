// Markaz e Durood service worker.
// Network-first for pages (so content is always fresh), with an offline
// fallback page. Static assets (icons, fonts, images) are cached after
// first use. API, admin and non-GET requests are never touched.
const VERSION = 'v6'; // bumped: new logo assets (Dec 2026)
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

const match = (name, key) => caches.open(name).then((c) => c.match(key, { ignoreVary: true }));
const keep = (name, key, res) => {
  if (res.status === 200) {
    const copy = res.clone();
    caches.open(name).then((c) => c.put(key, copy));
  }
  return res;
};
const networkFirst = (name, req, key) =>
  fetch(req).then((res) => keep(name, key, res))
    .catch(() => match(name, key).then((hit) => hit || (req.mode === 'navigate' ? caches.match(OFFLINE_URL) : Response.error())));
const cacheFirst = (name, req, key) =>
  match(name, key).then((hit) => hit || caches.match(req, { ignoreVary: true })).then((hit) => hit || fetch(req).then((res) => keep(name, key, res)));

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const path = url.pathname;
  const own = url.origin === self.location.origin;
  let reply;

  if (path.includes('/tajweed-16/')) reply = cacheFirst('tajweed-pages-v1', req, req.url);
  else if (url.hostname === 'api.alquran.cloud' || path.includes('/spa5k/tafsir_api')) reply = cacheFirst('med-data', req, req.url);
  else if (!own || path.startsWith('/admin') || path.startsWith('/account') || path.startsWith('/dashboard')) return;
  else if (/^\/(books|duroods)\//.test(path)) reply = networkFirst('books-v4', req, path);
  else if (/^\/api\/(content\/|durood\/(stats|categories|recent))/.test(path)) reply = networkFirst('med-data', req, req.url);
  else if (path.startsWith('/api/')) return;
  else if (/^\/(quran-data|hadith|data)\//.test(path)) reply = cacheFirst('med-data', req, path);
  else if (req.mode === 'navigate') reply = networkFirst('tajweed-shell-v1', req, path);
  else if (path.startsWith('/_next/static/') || /\.(png|jpe?g|webp|svg|ico|woff2?|ttf|mp3)$/i.test(path)) reply = cacheFirst(STATIC_CACHE, req, req);
  else return;

  event.respondWith(reply);
});
