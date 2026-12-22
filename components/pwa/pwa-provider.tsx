'use client';

import * as React from 'react';
import { CloudOff, Download, Loader2, RefreshCw } from 'lucide-react';

type Status = { online: boolean; progress: number | null; total: number; ready: boolean };

const READY_KEY = 'naja-offline-ready:v2';

/**
 * Registers the service worker, keeps the whole library on the device, reports
 * when the connection drops, and offers the reload when a new version is ready.
 * Everything here is local: no account, no tracking.
 */
export function PwaProvider({
  labels,
}: {
  labels: { offline: string; download: string; downloading: string; ready: string; note: string; update: string; reload: string };
}) {
  const [status, setStatus] = React.useState<Status>({ online: true, progress: null, total: 0, ready: false });
  const [waiting, setWaiting] = React.useState<ServiceWorker | null>(null);
  const started = React.useRef(false);

  React.useEffect(() => {
    const update = () => setStatus((previous) => ({ ...previous, online: navigator.onLine }));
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

    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; done?: number; total?: number };
      if (data?.type === 'PRECACHE_PROGRESS') {
        setStatus((previous) => ({ ...previous, progress: data.done ?? 0, total: data.total ?? 0 }));
      }
      if (data?.type === 'PRECACHE_DONE') {
        setStatus((previous) => ({ ...previous, progress: null, ready: true }));
        try {
          window.localStorage.setItem(READY_KEY, '1');
        } catch {
          /* ignore */
        }
      }
    };
    navigator.serviceWorker.addEventListener('message', onMessage);

    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        if (registration.waiting) setWaiting(registration.waiting);
        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          installing?.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) setWaiting(registration.waiting);
          });
        });
        return navigator.serviceWorker.ready;
      })
      .then(async () => {
        let ready = false;
        try {
          ready = window.localStorage.getItem(READY_KEY) === '1';
        } catch {
          /* ignore */
        }
        if (!ready && typeof caches !== 'undefined') {
          ready = Boolean(await caches.match('/__offline-ready').catch(() => undefined));
          if (ready) {
            try {
              window.localStorage.setItem(READY_KEY, '1');
            } catch {
              /* ignore */
            }
          }
        }
        setStatus((previous) => ({ ...previous, ready }));
        // Store the whole library once, quietly, on the first visit.
        if (!ready && navigator.onLine && !started.current) {
          started.current = true;
          window.setTimeout(() => {
            navigator.serviceWorker.controller?.postMessage({ type: 'PRECACHE_ALL' });
          }, 1500);
        }
      })
      .catch(() => {
        /* offline support is optional; the site keeps working */
      });

    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, []);

  React.useEffect(() => {
    if (!waiting) return;
    const reload = () => window.location.reload();
    navigator.serviceWorker.addEventListener('controllerchange', reload);
    return () => navigator.serviceWorker.removeEventListener('controllerchange', reload);
  }, [waiting]);

  const download = () => {
    const sw = navigator.serviceWorker?.controller;
    if (!sw) return;
    setStatus((previous) => ({ ...previous, progress: 0 }));
    sw.postMessage({ type: 'PRECACHE_ALL' });
  };

  const applyUpdate = () => {
    waiting?.postMessage({ type: 'SKIP_WAITING' });
  };

  const busy = status.progress !== null;
  const showOffline = !status.online;
  const showProgress = status.online && busy;
  const showReady = status.online && !busy && status.ready && !waiting;

  if (!showOffline && !showProgress && !showReady && !waiting) return null;

  return (
    <div className="mx-auto w-full max-w-5xl px-4">
      {waiting ? (
        <div className="mb-2 flex flex-wrap items-center gap-2 rounded-md border border-primary/40 bg-primary/10 px-3 py-2 text-xs" role="status">
          <RefreshCw className="size-3.5 text-primary" aria-hidden />
          <span className="font-medium text-foreground">{labels.update}</span>
          <button type="button" onClick={applyUpdate} className="ms-auto rounded-md bg-primary px-2 py-1 text-primary-foreground">
            {labels.reload}
          </button>
        </div>
      ) : null}

      {showOffline || showProgress || showReady ? (
        <div className="mb-2 flex flex-wrap items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-xs text-muted-foreground" role="status">
          {showOffline ? (
            <>
              <CloudOff className="size-3.5 text-accent-ink" aria-hidden />
              <span className="font-medium text-foreground">{labels.offline}</span>
              <span>{labels.note}</span>
            </>
          ) : showProgress ? (
            <>
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
              <span>{labels.downloading}</span>
              <span className="numerals-ltr tabular-nums">
                {status.progress}/{status.total}
              </span>
            </>
          ) : (
            <>
              <Download className="size-3.5" aria-hidden />
              <span>{labels.ready}</span>
              <button type="button" onClick={download} className="ms-auto underline underline-offset-4 hover:text-foreground">
                {labels.download}
              </button>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
