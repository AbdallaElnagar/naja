'use client';
import { apiUrl } from '@/lib/api-url';

import * as React from 'react';
import { RefreshCw } from 'lucide-react';
import { APP_VERSION } from '@/lib/version';

/**
 * Says there is a newer build only when there really is one: the version of the
 * installed app (read from the Android build) is compared with the newest APK on
 * the server. It renders nothing in the browser, where the page is already the
 * latest build, and nothing while the answer is unknown or the device is offline.
 */
function rank(version: string) {
  return version.split('.').map((part) => Number.parseInt(part, 10) || 0);
}

function isNewer(latest: string, current: string) {
  const [a, b] = [rank(latest), rank(current)];
  for (let i = 0; i < 3; i += 1) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return false;
}

export function AppUpdateBar({ labels }: { labels: { update: string; reload: string; open: string } }) {
  const [latest, setLatest] = React.useState<string | null>(null);
  const [current, setCurrent] = React.useState<string>(APP_VERSION);
  const [inApp, setInApp] = React.useState(false);

  React.useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const native = await import('@/lib/native-notifications');
        const installed = await native.installedVersion();
        if (alive && installed) {
          setCurrent(installed);
          setInApp(true);
        }
      } catch {
        /* the browser: nothing to compare against */
      }
      try {
        const response = await fetch(apiUrl('/api/version'), { cache: 'no-store' });
        if (!response.ok) return;
        const data = (await response.json()) as { latest?: string | null };
        if (alive && typeof data.latest === 'string') setLatest(data.latest);
      } catch {
        /* offline: stay quiet rather than guess */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (!latest || !isNewer(latest, current)) return null;

  return (
    <div
      className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-primary/40 bg-primary/10 px-3 py-2 text-xs"
      role="status"
    >
      <RefreshCw className="size-3.5 text-primary" aria-hidden />
      <span className="font-medium text-foreground">{labels.update}</span>
      {inApp ? (
        // The static Android bundle has no /download route (build-static
        // swaps it out); the update lives on the site, so link there.
        <a href={apiUrl('/download')} className="ms-auto rounded-xl bg-primary px-2.5 py-1 font-medium text-primary-foreground">
          {labels.open}
        </a>
      ) : (
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="ms-auto rounded-xl bg-primary px-2.5 py-1 font-medium text-primary-foreground"
        >
          {labels.reload}
        </button>
      )}
    </div>
  );
}
