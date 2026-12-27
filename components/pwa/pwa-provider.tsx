'use client';

import * as React from 'react';
import { CloudOff } from 'lucide-react';

const READY_KEY = 'naja-offline-ready:v2';

/**
 * Registers the service worker and keeps the whole library on the device by
 * itself: no button, no bar, no progress. The precache starts quietly on the
 * first visit and is retried whenever the connection comes back, so the reader
 * keeps working offline without the user doing anything.
 */
export function PwaProvider({ labels }: { labels: { offline: string } }) {
  const [online, setOnline] = React.useState(true);
  const started = React.useRef(false);

  React.useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  React.useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    // Bundled native app: assets are local already; a SW would only trap stale UI.
    const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
    if (cap?.isNativePlatform?.()) return;

    const storeReady = () => {
      try {
        window.localStorage.setItem(READY_KEY, '1');
      } catch {
        /* ignore */
      }
    };
    const isReady = () => {
      try {
        return window.localStorage.getItem(READY_KEY) === '1';
      } catch {
        return false;
      }
    };
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string };
      if (data?.type === 'PRECACHE_DONE') storeReady();
    };
    navigator.serviceWorker.addEventListener('message', onMessage);

    const precache = async (registration: ServiceWorkerRegistration) => {
      if (started.current || isReady()) return;
      started.current = true;
      const worker = registration.active ?? registration.waiting ?? registration.installing;
      worker?.postMessage({ type: 'PRECACHE_ALL' });
    };

    let registration: ServiceWorkerRegistration | null = null;

    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((registered) => {
        registration = registered;
        // Ask for a fresh worker on every launch, bypassing the HTTP cache:
        // a WebView can otherwise keep serving the previous deploy for days.
        void registered.update().catch(() => {});
        return navigator.serviceWorker.ready;
      })
      .then(async (ready) => {
        if (!isReady() && typeof caches !== 'undefined') {
          const stored = await caches.match('/__offline-ready').catch(() => undefined);
          if (stored) storeReady();
        }
        // The first visit may reach here before the worker controls the page;
        // registration.active is enough to receive the message either way.
        window.setTimeout(() => {
          if (navigator.onLine && ready.active) void precache(ready);
        }, 1500);
      })
      .catch(() => {
        /* offline support is optional; the site keeps working */
      });

    const onOnline = () => {
      started.current = false;
      if (registration?.active) void precache(registration);
    };
    window.addEventListener('online', onOnline);

    return () => {
      navigator.serviceWorker.removeEventListener('message', onMessage);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  if (online) return null;

  return (
    <div className="mx-auto w-full max-w-5xl px-4">
      <div className="mb-2 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs" role="status">
        <CloudOff className="size-3.5 text-accent-ink" aria-hidden />
        <span className="font-medium text-foreground">{labels.offline}</span>
      </div>
    </div>
  );
}
