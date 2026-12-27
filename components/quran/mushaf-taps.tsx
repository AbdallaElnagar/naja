'use client';

import * as React from 'react';
import { apiUrl } from '@/lib/api-url';

type Saved = Record<number, boolean>;

/**
 * Favorite ayat get an underline so the state is visible without chrome, and
 * tapping a rosette plays from that ayah. Tapping the words themselves opens
 * the ayah tools sheet (MushafFlow), where favorites are toggled — this
 * component only reflects the result, from the account and the device alike.
 */
export function MushafTaps({ children, labels }: { children: React.ReactNode; labels: { saved: string; removed: string; signIn: string } }) {
  const [saved, setSaved] = React.useState<Saved>({});

  React.useEffect(() => {
    let cancelled = false;
    const load = () => {
      const next: Saved = {};
      try {
        const local = JSON.parse(window.localStorage.getItem('naja-favorite-ayahs') ?? '[]') as number[];
        if (Array.isArray(local)) for (const id of local) if (Number.isInteger(id)) next[id] = true;
      } catch {
        /* no local favorites */
      }
      fetch(apiUrl('/api/me/bookmarks'), { cache: 'no-store' })
        .then((response) => (response.ok ? response.json() : null))
        .then((data: { bookmarks?: { entityType: string; entityId: string }[] } | null) => {
          if (cancelled) return;
          for (const item of data?.bookmarks ?? []) {
            if (item.entityType === 'ayah') next[Number(item.entityId)] = true;
          }
          setSaved(next);
        })
        .catch(() => {
          if (!cancelled) setSaved(next);
        });
    };
    load();
    window.addEventListener('naja:favorites-changed', load);
    return () => {
      cancelled = true;
      window.removeEventListener('naja:favorites-changed', load);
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
      // words themselves open the tools sheet in MushafFlow.
      if ((event.target as HTMLElement | null)?.closest('.ayah-mark')) {
        window.dispatchEvent(
          new CustomEvent('naja:play-ayah', {
            detail: { surahId: Number(target.dataset.surahId), ayah: Number(target.dataset.ayah) },
          }),
        );
        return;
      }

    };

    root.addEventListener('click', onClick);
    return () => root.removeEventListener('click', onClick);
  }, [saved, labels]);


  void labels;
  return (
    <div id="mushaf-root" className="relative">
      {children}
    </div>
  );
}
