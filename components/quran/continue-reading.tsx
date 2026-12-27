'use client';
import Link from 'next/link';
import { apiUrl } from '@/lib/api-url';

import * as React from 'react';
import { BookOpen } from 'lucide-react';
import { LAST_READ_KEY, type LastRead } from '@/components/quran/last-read-tracker';

type ServerLastRead = { surahId: number; surahName: string; ayahNumber: number; page?: number | null };

export function ContinueReading({ labels }: { labels: { continue: string; start: string } }) {
  const [last, setLast] = React.useState<ServerLastRead | null>(null);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;

    const local = (): ServerLastRead | null => {
      try {
        const raw = window.localStorage.getItem(LAST_READ_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as LastRead;
        if (!parsed?.surahId || !parsed?.ayahNumber) return null;
        return { surahId: parsed.surahId, surahName: parsed.surahName, ayahNumber: parsed.ayahNumber, page: parsed.page };
      } catch {
        return null;
      }
    };

    // The account copy wins when there is one; otherwise the local copy, as before.
    fetch(apiUrl('/api/me/state'), { cache: 'no-store' })
      .then((response) => response.json())
      .then((data: { signedIn?: boolean; lastRead?: ServerLastRead | null }) => {
        if (cancelled) return;
        setLast(data?.signedIn && data.lastRead ? data.lastRead : local());
        setReady(true);
      })
      .catch(() => {
        if (cancelled) return;
        setLast(local());
        setReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready) {
    return <span className="inline-block h-11 w-48 animate-pulse rounded-xl bg-muted" aria-hidden />;
  }

  if (!last) {
    return (
      <Link
        href="/quran"
        className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/90"
      >
        <BookOpen className="size-4" />
        {labels.start}
      </Link>
    );
  }

  return (
    <Link
      href={last.page ? `/quran/page/${last.page}#ayah-${last.ayahNumber}` : `/quran/${last.surahId}#ayah-${last.ayahNumber}`}
      className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/90"
    >
      <BookOpen className="size-4" />
      {labels.continue}
      <span className="rounded-full bg-primary-foreground/15 px-2 py-0.5 text-xs">
        {last.surahName} · <span className="numerals-ltr">{last.ayahNumber}</span>
      </span>
    </Link>
  );
}
