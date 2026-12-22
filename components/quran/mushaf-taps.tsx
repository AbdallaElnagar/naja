'use client';

import * as React from 'react';

type Saved = Record<number, boolean>;

/**
 * Tap an ayah to bookmark it; tap again to remove. No per-ayah button in the
 * layout. Saved ayat get an underline so the state is visible without chrome.
 */
export function MushafTaps({ children, labels }: { children: React.ReactNode; labels: { saved: string; removed: string; signIn: string } }) {
  const [saved, setSaved] = React.useState<Saved>({});
  const [toast, setToast] = React.useState<string | null>(null);
  const [signedIn, setSignedIn] = React.useState(true);
  const timer = React.useRef<number | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    fetch('/api/me/bookmarks', { cache: 'no-store' })
      .then((response) => {
        if (response.status === 401) {
          if (!cancelled) setSignedIn(false);
          return null;
        }
        return response.json();
      })
      .then((data: { bookmarks?: { entityType: string; entityId: string }[] } | null) => {
        if (cancelled || !data?.bookmarks) return;
        const next: Saved = {};
        for (const item of data.bookmarks) {
          if (item.entityType === 'ayah') next[Number(item.entityId)] = true;
        }
        setSaved(next);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    const root = document.getElementById('mushaf-root');
    if (!root) return;

    const mark = (id: number, on: boolean) => {
      root.querySelectorAll<HTMLElement>(`[data-ayah-id="${id}"]`).forEach((element) => {
        element.classList.toggle('is-saved', on);
      });
    };

    for (const [id, on] of Object.entries(saved)) mark(Number(id), on);

    const onClick = (event: MouseEvent) => {
      const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-ayah-id]');
      if (!target) return;
      const ayahId = Number(target.dataset.ayahId);
      if (!Number.isInteger(ayahId)) return;

      // Tapping the ayah's rosette starts the recitation from that ayah; the
      // bookmark toggle stays on the words themselves.
      if ((event.target as HTMLElement | null)?.closest('.ayah-mark')) {
        window.dispatchEvent(
          new CustomEvent('naja:play-ayah', {
            detail: { surahId: Number(target.dataset.surahId), ayah: Number(target.dataset.ayah) },
          }),
        );
        return;
      }

      if (!signedIn) {
        setToast(labels.signIn);
        return;
      }

      const nextOn = !saved[ayahId];
      setSaved((current) => ({ ...current, [ayahId]: nextOn }));
      mark(ayahId, nextOn);
      setToast(nextOn ? labels.saved : labels.removed);
      fetch('/api/me/bookmarks', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ entityType: 'ayah', entityId: String(ayahId), action: nextOn ? 'add' : 'remove' }),
      }).catch(() => {
        setSaved((current) => ({ ...current, [ayahId]: !nextOn }));
        mark(ayahId, !nextOn);
      });
    };

    root.addEventListener('click', onClick);
    return () => root.removeEventListener('click', onClick);
  }, [saved, signedIn, labels]);

  React.useEffect(() => {
    if (!toast) return;
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 1600);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [toast]);

  return (
    <div id="mushaf-root" className="relative">
      {children}
      {toast ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-30 flex justify-center px-4">
          <span className="rounded-full bg-foreground/90 px-4 py-2 text-xs text-background shadow-lg">{toast}</span>
        </div>
      ) : null}
    </div>
  );
}
