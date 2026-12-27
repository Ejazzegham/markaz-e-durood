// Markaz e Durood service worker.
// Network-first for pages (so content is always fresh), with an offline
// fallback page. Static assets (icons, fonts, images) are cached after
// first use. API, admin and non-GET requests are never touched.
const VERSION = 'v8'; // bumped: clears stale development files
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

// Background sync: send saved Durood when the internet returns.
async function sendSavedDurood() {
  const cache = await caches.open('durood-queue');
  const saved = await cache.match('/__durood-queue');
  if (!saved) return;
  const items = (await saved.json()).filter((i) => !i.error);
  for (const [n, item] of items.entries()) {
    if (n) await new Promise((r) => setTimeout(r, 3500));
    const res = await fetch('/api/durood/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item),
    });
    // Refused ones stay on the page's list; busy or server trouble: retry later.
    if (!res.ok && res.status !== 400) throw new Error('retry');
  }
}

self.addEventListener('sync', (event) => {
  if (event.tag === 'send-durood') event.waitUntil(sendSavedDurood());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // In local development file names never change, so a cached copy goes stale and breaks the page.
  if (['localhost', '127.0.0.1'].includes(url.hostname) && url.pathname.startsWith('/_next/')) return;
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
