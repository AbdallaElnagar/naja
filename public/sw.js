/* NAJA service worker — offline first for the reader. */
const VERSION = 'naja-v5';
const SHELL_CACHE = `${VERSION}-shell`;
const PAGE_CACHE = `${VERSION}-pages`;
const ASSET_CACHE = `${VERSION}-assets`;

const SHELL = ['/', '/quran', '/azkar', '/tasbih',
  '/duas', '/offline', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

async function networkFirst(request, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    const hit = await cache.match(request);
    if (hit) return hit;
    if (fallbackUrl) {
      const fallback = await cache.match(fallbackUrl);
      if (fallback) return fallback;
    }
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Build assets and fonts never change under the same URL: serve them from cache.
  if (url.pathname.startsWith('/_next/static') || url.pathname.startsWith('/icons/') || url.pathname.endsWith('.ttf')) {
    event.respondWith(cacheFirst(request, ASSET_CACHE));
    return;
  }

  // Pages and data: fresh when online, cached when not.
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, PAGE_CACHE, '/offline'));
    return;
  }

  if (url.pathname.startsWith('/api/')) {
    event.respondWith(networkFirst(request, PAGE_CACHE));
    return;
  }
});

/** The reader asks for the whole mushaf to be stored for offline use. */
self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type !== 'PRECACHE_QURAN') return;

  const client = event.source;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(PAGE_CACHE);
      const urls = ['/quran', '/azkar', ...Array.from({ length: 114 }, (_, index) => `/quran/${index + 1}`)];
      let done = 0;
      for (const url of urls) {
        try {
          if (!(await cache.match(url))) {
            const response = await fetch(url, { cache: 'no-store' });
            if (response.ok) await cache.put(url, response);
          }
        } catch {
          /* a failed page is retried on the next attempt */
        }
        done += 1;
        client?.postMessage({ type: 'PRECACHE_PROGRESS', done, total: urls.length });
      }
      client?.postMessage({ type: 'PRECACHE_DONE', done, total: urls.length });
    })(),
  );
});

/* ---- Web Push: real notifications from the server ---- */
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: 'نَجا', body: event.data ? event.data.text() : '' };
  }
  const title = data.title || 'نَجا';
  event.waitUntil(
    (async () => {
      // Tell any open tab what arrived, so the app can refresh without a reload.
      const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of open) client.postMessage({ type: 'naja-push', payload: data });
      await self.registration.showNotification(title, {
        body: data.body || '',
        tag: data.tag || 'naja',
        icon: '/icons/icon-192.png',
        badge: '/icons/icon-192.png',
        dir: 'rtl',
        lang: 'ar',
        data: { url: data.url || '/' },
      });
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of open) {
        if (client.url.indexOf(target) !== -1 && 'focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(target);
    })(),
  );
});
