'use client';

import * as React from 'react';
import { CloudOff, Download, Loader2 } from 'lucide-react';

type Status = { online: boolean; progress: number | null; total: number; ready: boolean };

/**
 * Registers the service worker, reports whether the device is online, and offers
 * the one-time download that stores the mushaf and the azkar on the device.
 * Everything here is local: no account, no tracking.
 */
export function PwaProvider({ labels }: { labels: { offline: string; download: string; downloading: string; ready: string; note: string } }) {
  const [status, setStatus] = React.useState<Status>({ online: true, progress: null, total: 0, ready: false });
  const [registration, setRegistration] = React.useState<ServiceWorkerRegistration | null>(null);

  React.useEffect(() => {
    const update = () => setStatus((previous) => ({ ...previous, online: navigator.onLine }));
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .then((reg) => {
          setRegistration(reg);
          return navigator.serviceWorker.ready;
        })
        .then(() => {
          const sw = navigator.serviceWorker.controller;
          if (!sw) return;
          const onMessage = (event: MessageEvent) => {
            const data = event.data as { type?: string; done?: number; total?: number };
            if (data?.type === 'PRECACHE_PROGRESS') {
              setStatus((previous) => ({ ...previous, progress: data.done ?? 0, total: data.total ?? 0 }));
            }
            if (data?.type === 'PRECACHE_DONE') {
              setStatus((previous) => ({ ...previous, progress: null, ready: true }));
              try {
                window.localStorage.setItem('naja-offline-ready', '1');
              } catch {
                /* ignore */
              }
            }
          };
          navigator.serviceWorker.addEventListener('message', onMessage);
          try {
            if (window.localStorage.getItem('naja-offline-ready') === '1') {
              setStatus((previous) => ({ ...previous, ready: true }));
            }
          } catch {
            /* ignore */
          }
        })
        .catch(() => {
          /* offline support is optional; the site keeps working */
        });
    }

    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  const download = React.useCallback(() => {
    const sw = registration?.active ?? navigator.serviceWorker?.controller;
    if (!sw) return;
    setStatus((previous) => ({ ...previous, progress: 0 }));
    sw.postMessage({ type: 'PRECACHE_QURAN' });
  }, [registration]);

  if (status.online && status.progress === null && !status.ready) return null;

  return (
    <div className="mx-auto w-full max-w-5xl px-4">
      <div
        className="mb-2 flex flex-wrap items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-xs text-muted-foreground"
        role="status"
      >
        {!status.online ? (
          <>
            <CloudOff className="size-3.5 text-accent-ink" aria-hidden />
            <span className="font-medium text-foreground">{labels.offline}</span>
            <span>{labels.note}</span>
          </>
        ) : status.progress !== null ? (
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
    </div>
  );
}
