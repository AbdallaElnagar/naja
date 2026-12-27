'use client';

import * as React from 'react';
import { apiUrl } from '@/lib/api-url';

export const LAST_READ_KEY = 'naja-last-read';

export type LastRead = { surahId: number; surahName: string; ayahNumber: number; page?: number; updatedAt: string };

/**
 * Records the first verse in view.
 *
 * Signed out: localStorage only, exactly as before.
 * Signed in: the same value is also written to `public.reading_progress`, so the
 * position follows the reader to another device.
 */
export function LastReadTracker({ surahId, surahName, page }: { surahId: number; surahName: string; page?: number }) {
  React.useEffect(() => {
    const verses = Array.from(document.querySelectorAll<HTMLElement>('[data-ayah]'));
    if (verses.length === 0) return;

    let current = verses[0];
    let signedIn = false;
    let cancelled = false;
    let lastSentAyahId: number | null = null;

    const mountedAt = Date.now();
    function save() {
      // A stop mark the reader set during this visit wins over the tracker
      // until the next visit: "continue" must land on the marked ayah, not
      // wherever the scroll happened to rest afterwards.
      try {
        const mark = JSON.parse(window.localStorage.getItem('naja-stop-mark') ?? 'null') as { at?: number } | null;
        if (mark?.at && mark.at > mountedAt) return;
      } catch {
        /* no mark */
      }
      const ayahNumber = Number(current.dataset.ayah);
      if (!Number.isFinite(ayahNumber)) return;
      const value: LastRead = { surahId, surahName, ayahNumber, page, updatedAt: new Date().toISOString() };
      try {
        window.localStorage.setItem(LAST_READ_KEY, JSON.stringify(value));
      } catch {
        /* storage can be unavailable; the server copy still works */
      }

      const ayahId = Number(current.dataset.ayahId);
      if (!signedIn || !Number.isInteger(ayahId) || ayahId < 1 || lastSentAyahId === ayahId) return;
      lastSentAyahId = ayahId;
      fetch(apiUrl('/api/me/last-read'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ surahId, ayahId, page }),
        keepalive: true,
      }).catch(() => {
        lastSentAyahId = null;
      });
    }

    fetch(apiUrl('/api/me/state'), { cache: 'no-store' })
      .then((response) => response.json())
      .then((data: { signedIn?: boolean }) => {
        if (cancelled) return;
        signedIn = Boolean(data?.signedIn);
        if (signedIn) save();
      })
      .catch(() => {
        /* stay local-only */
      });

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) current = visible.target as HTMLElement;
      },
      { rootMargin: '-20% 0px -60% 0px', threshold: 0 },
    );
    verses.forEach((verse) => observer.observe(verse));

    save();
    const timer = window.setInterval(save, 10000);
    window.addEventListener('pagehide', save);

    return () => {
      cancelled = true;
      observer.disconnect();
      window.clearInterval(timer);
      window.removeEventListener('pagehide', save);
      save();
    };
  }, [surahId, surahName, page]);

  return null;
}
