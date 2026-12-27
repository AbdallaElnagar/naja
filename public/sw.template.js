/* NAJA service worker — offline first.
 *
 * The app shell is precached on install; the whole mushaf (604 pages of text),
 * the 114 surah pages, the azkar and the duas are stored by PRECACHE_ALL, which
 * the app starts once and reports progress for. Downloaded recitations live in
 * their own cache and survive version changes.
 */
const BUILD = '__BUILD__';
const VERSION = `naja-${BUILD}`;
// Small, changes with every deploy: the shell documents.
const SHELL_CACHE = `naja-shell-${BUILD}`;
// Pages read at runtime; rebuilt per deploy and cheap to throw away.
const PAGE_CACHE = `naja-pages-${BUILD}`;
// Hashed filenames never change, so one cache serves every build: an unchanged
// file is never downloaded twice.
const ASSET_CACHE = 'naja-assets-1';
const MEDIA_CACHE = 'naja-media'; // kept across versions: a download is user data

/**
 * The library (604 mushaf pages, 114 surahs, the azkar text) is keyed to the
 * content, not to the deploy: a release that does not touch the text keeps the
 * same cache name and downloads nothing. Only a text change makes a new one.
 */
let LIBRARY_CACHE = null;
async function libraryCache() {
  if (LIBRARY_CACHE) return LIBRARY_CACHE;
  try {
    const response = await fetch('/library-version.json', { cache: 'no-store' });
    const data = await response.json();
    LIBRARY_CACHE = `naja-library-${String(data.hash).slice(0, 12)}`;
  } catch {
    // Offline, or the version file did not load: reuse whatever library this
    // device already stored instead of falling back to an empty name.
    const existing = (await caches.keys()).find((name) => name.startsWith('naja-library-'));
    LIBRARY_CACHE = existing ?? 'naja-library-unknown';
  }
  return LIBRARY_CACHE;
}

const SHELL = [
  '/',
  '/quran',
  '/azkar',
  '/duas',
  '/tasbih',
  '/prayer-times',
  '/mujawwad',
  '/tajweed',
  '/qibla',
  '/offline',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  // A new worker takes over at once: a fix deployed today must reach a phone
  // that already has the app open, without anyone clearing anything.
  self.skipWaiting();
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      // One miss must not fail the whole install, and a miss is retried once:
      // a slow first load used to leave most of the shell unstored.
      const fill = async (url) => {
        try {
          if (await cache.match(url, { ignoreVary: true })) return;
          const response = await fetch(url, { cache: 'reload' });
          if (response.ok) await cache.put(url, response);
        } catch {
          /* retried below */
        }
      };
      await Promise.all(SHELL.map(fill));
      const missing = [];
      for (const url of SHELL) {
        if (!(await cache.match(url, { ignoreVary: true }))) missing.push(url);
      }
      await Promise.all(missing.map(fill));
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      const keep = new Set([SHELL_CACHE, PAGE_CACHE, ASSET_CACHE, MEDIA_CACHE, await libraryCache()]);
      await Promise.all(keys.filter((key) => !keep.has(key)).map((key) => caches.delete(key)));
      await self.clients.claim();
      const clients = await self.clients.matchAll({ type: 'window' });
      for (const client of clients) client.postMessage({ type: 'SW_ACTIVE', version: VERSION });
      // An already-open page keeps running the previous deploy's HTML/JS until
      // it navigates again; on a phone that can look like the update never
      // shipped. Reload each window once onto this build. This runs only on
      // activate, i.e. once per deploy, so it cannot loop.
      for (const client of clients) {
        try { await client.navigate(client.url); } catch { /* tab closed */ }
      }
    })(),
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

/**
 * Serve the stored page at once, then refresh it in the background so the next
 * visit already carries the newest deploy. Falls back to the network when the
 * page was never stored, and to /offline when both are missing.
 */
async function staleWhileRevalidate(request, cacheName, fallbackUrl, preloaded) {
  const cache = await caches.open(cacheName);
  const hit = preloaded ?? (await cache.match(request));
  const network = fetch(request)
    .then((response) => {
      // A navigation that was redirected (sign-in gate, trailing slash) must be
      // handed back as a redirect: Chrome refuses a followed redirect here.
      if (response.redirected) return Response.redirect(response.url, 302);
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => null);
  if (hit) return hit;
  const fresh = await network;
  if (fresh) return fresh;
  if (fallbackUrl) {
    const fallback = (await cache.match(fallbackUrl)) || (await caches.match(fallbackUrl));
    if (fallback) return fallback;
  }
  throw new Error('offline and not cached');
}

/** Fresh when the network answers within three seconds, cached when it does not. */
async function networkFirst(request, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const response = await Promise.race([
      fetch(request),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000)),
    ]);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    const hit = await cache.match(request);
    if (hit) return hit;
    if (fallbackUrl) {
      const fallback = (await cache.match(fallbackUrl)) || (await caches.match(fallbackUrl));
      if (fallback) return fallback;
    }
    throw new Error('offline and not cached');
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Recitations come through our own proxy so they can be stored and replayed.
  if (url.origin === self.location.origin && url.pathname.startsWith('/api/audio/')) {
    event.respondWith(cacheFirst(request, MEDIA_CACHE));
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith('/_next/static') || url.pathname.startsWith('/icons/') || url.pathname.startsWith('/data/') || url.pathname.endsWith('.ttf') || url.pathname === '/manifest.webmanifest') {
    event.respondWith(cacheFirst(request, ASSET_CACHE));
    return;
  }

  // The download page shows the version and size of the file on the server, and
  // the file itself is a new build every time. A stored copy is a wrong answer,
  // so both are fetched live and never cached.
  if (url.pathname === '/download' || url.pathname.startsWith('/download/')) return;

  // Signed-in areas redirect to the sign-in page; a service worker cannot hand a
  // followed redirect back to the browser, so these go straight to the network.
  // /notifications shows one account's prefs and devices, so it is never stored
  // either: a cached copy would outlive sign-out on a shared device.
  if (
    url.pathname === '/notifications' || url.pathname.startsWith('/notifications/') ||
    url.pathname === '/bookmarks' || url.pathname.startsWith('/bookmarks/') ||
    url.pathname === '/account' || url.pathname.startsWith('/account/') ||
    url.pathname === '/admin' || url.pathname.startsWith('/admin/') ||
    url.pathname.startsWith('/auth/')
  ) {
    return;
  }

  // Personal data is never stored: it belongs to a signed-in account.
  if (url.pathname.startsWith('/api/me/') || url.pathname.startsWith('/api/push/') || url.pathname.startsWith('/api/notifications/')) return;

  if (request.mode === 'navigate') {
    // Network first. A stale page is how a fix that shipped hours ago never
    // reaches the phone, so the stored copy is only the fallback when the
    // network does not answer in time.
    event.respondWith((async () => {
      try {
        const fresh = await Promise.race([
          fetch(request, { cache: 'no-store' }),
          new Promise((_, reject) => setTimeout(() => reject(new Error('slow')), 8000)),
        ]);
        if (fresh && fresh.ok) {
          const cache = await caches.open(PAGE_CACHE);
          cache.put(request, fresh.clone());
          return fresh;
        }
        throw new Error('bad response');
      } catch {
        const stored = await caches.open(PAGE_CACHE);
        const hit = await stored.match(request, { ignoreVary: true });
        if (hit) return hit;
        const library = await caches.open(await libraryCache());
        const libraryHit = await library.match(request, { ignoreVary: true });
        if (libraryHit) return libraryHit;
        const shell = await caches.open(SHELL_CACHE);
        const shellHit = await shell.match(request, { ignoreVary: true });
        if (shellHit) return shellHit;
        return (await caches.match('/offline')) ?? Response.error();
      }
    })());
    return;
  }

  // RSC payloads and other same-origin GETs: keep the last good copy.
  if (url.origin === self.location.origin) {
    event.respondWith(networkFirst(request, PAGE_CACHE));
  }
});

/** The app asks for the whole library to be stored once. */
self.addEventListener('message', (event) => {
  const data = event.data || {};

  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  if (data.type !== 'PRECACHE_ALL') return;

  const client = event.source;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(await libraryCache());
      const urls = [
        ...SHELL,
        ...Array.from({ length: 604 }, (_, index) => `/quran/page/${index + 1}`),
        ...Array.from({ length: 114 }, (_, index) => `/quran/${index + 1}`),
        '/quran/search',
        '/hadiths',
        '/seerah',
        ...Array.from({ length: 93 }, (_, index) => `/seerah/${index + 1}`),
      ];
      let done = 0;
      let cursor = 0;
      // Four at a time: the pages render on demand, so a sequential walk takes
      // minutes on a phone.
      const worker = async () => {
        while (cursor < urls.length) {
          const url = urls[cursor];
          cursor += 1;
          try {
            if (!(await cache.match(url, { ignoreVary: true }))) {
              const response = await fetch(url, { cache: 'no-store' });
              if (response.ok) await cache.put(url, response);
            }
          } catch {
            /* a failed page is retried next time */
          }
          done += 1;
          if (done % 10 === 0 || done === urls.length) {
            client?.postMessage({ type: 'PRECACHE_PROGRESS', done, total: urls.length });
          }
        }
      };
      await Promise.all([worker(), worker(), worker(), worker()]);
      // A cache entry, not just a message: the flag has to survive a closed tab.
      await cache.put('/__offline-ready', new Response(String(Date.now())));
      client?.postMessage({ type: 'PRECACHE_DONE', done, total: urls.length });
    })(),
  );
});

/* ---- Web Push ---- */
/** Push payloads are server-sent, but never let one navigate off-origin. */
function safePushUrl(raw) {
  try {
    const url = new URL(typeof raw === 'string' && raw.length <= 2048 ? raw : '/', self.location.origin);
    if (url.origin !== self.location.origin) return '/';
    return url.pathname + url.search + url.hash;
  } catch {
    return '/';
  }
}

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
      const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      data = { ...data, url: safePushUrl(data.url) };
      for (const client of open) client.postMessage({ type: 'naja-push', payload: data });
      await self.registration.showNotification(title, {
        body: data.body || '',
        tag: data.tag || 'naja',
        icon: '/icons/icon-192.png',
        badge: '/icons/icon-192.png',
        dir: 'rtl',
        lang: 'ar',
        data: { url: data.url },
      });
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = safePushUrl(event.notification.data && event.notification.data.url);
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
