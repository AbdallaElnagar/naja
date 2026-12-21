'use client';

import * as React from 'react';

export const LAST_READ_KEY = 'naja-last-read';

export type LastRead = { surahId: number; surahName: string; ayahNumber: number; updatedAt: string };

/** Records the first verse currently in view, so "continue reading" works without an account. */
export function LastReadTracker({ surahId, surahName }: { surahId: number; surahName: string }) {
  React.useEffect(() => {
    const verses = Array.from(document.querySelectorAll<HTMLElement>('[data-ayah]'));
    if (verses.length === 0) return;

    let current = verses[0];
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

    const save = () => {
      const ayahNumber = Number(current.dataset.ayah);
      if (!Number.isFinite(ayahNumber)) return;
      const value: LastRead = { surahId, surahName, ayahNumber, updatedAt: new Date().toISOString() };
      window.localStorage.setItem(LAST_READ_KEY, JSON.stringify(value));
    };
    save();
    const timer = window.setInterval(save, 10000);
    window.addEventListener('pagehide', save);

    return () => {
      observer.disconnect();
      window.clearInterval(timer);
      window.removeEventListener('pagehide', save);
      save();
    };
  }, [surahId, surahName]);

  return null;
}
