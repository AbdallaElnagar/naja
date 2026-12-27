'use client';
import Link from 'next/link';
import { apiUrl } from '@/lib/api-url';

import * as React from 'react';
import { ArrowLeft, BookOpen, ListTree } from 'lucide-react';

type LastRead = { surahId: number; surahName: string; ayahNumber: number; page?: number | null };
const LAST_READ_KEY = 'naja-last-read';

/** Continue-reading card: the position comes from the account, else the device. */
export function TilawaCard({ surahAyahCounts, locale }: { surahAyahCounts: Record<string, number>; locale: 'ar' | 'en' }) {
  const ar = locale === 'ar';
  const [last, setLast] = React.useState<LastRead | null>(null);
  const [seerah, setSeerah] = React.useState<{ id: number; title: string; at: number } | null>(null);
  const [marks, setMarks] = React.useState(0);
  const [ready, setReady] = React.useState(false);

  // The card covers both books: whichever was read last wins, and the bookmark
  // chip counts what is stored on the device.
  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem('naja-seerah-position:v1');
      if (raw) {
        const parsed = JSON.parse(raw) as { id?: number; title?: string; at?: number };
        if (parsed?.id && parsed.title) setSeerah({ id: parsed.id, title: parsed.title, at: parsed.at ?? 0 });
      }
      const stored = JSON.parse(window.localStorage.getItem('naja-bookmarks:v1') ?? '[]') as unknown[];
      setMarks(Array.isArray(stored) ? stored.length : 0);
    } catch {
      /* private mode */
    }
  }, []);

  React.useEffect(() => {
    let cancelled = false;

    const local = (): LastRead | null => {
      try {
        const raw = window.localStorage.getItem(LAST_READ_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as Partial<LastRead>;
        if (!parsed?.surahId || !parsed?.ayahNumber || !parsed?.surahName) return null;
        return { surahId: parsed.surahId, surahName: parsed.surahName, ayahNumber: parsed.ayahNumber, page: parsed.page };
      } catch {
        return null;
      }
    };

    fetch(apiUrl('/api/me/state'), { cache: 'no-store' })
      .then((response) => response.json())
      .then((data: { signedIn?: boolean; lastRead?: LastRead | null }) => {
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

  if (!ready) return <div className="h-32 animate-pulse rounded-3xl bg-muted" aria-hidden />;

  const total = last ? surahAyahCounts[String(last.surahId)] ?? null : null;

  const marksChip = marks > 0 ? (
    <Link
      href="/bookmarks"
      className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-eyebrow text-muted-foreground hover:text-foreground"
    >
      {ar ? 'علاماتك' : 'Bookmarks'}
      <span className="numerals-ltr">({marks})</span>
    </Link>
  ) : null;

  const seerahNewer = seerah && (!last || seerah.at > 0);
  if (seerah && seerahNewer) {
    return (
      <section className="flex flex-col gap-2 rounded-3xl border border-border bg-card p-4 shadow-card">
        <div className="flex items-start justify-between gap-3">
          <Link href={`/seerah/${seerah.id}`} className="flex min-w-0 flex-col gap-1">
            <span className="text-body font-semibold">{ar ? 'كمّل قراءة' : 'Continue reading'}</span>
            <span className="truncate text-caption text-muted-foreground">{seerah.title}</span>
          </Link>
          <Link
            href={`/seerah/${seerah.id}`}
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-2xl bg-primary px-3 text-caption font-medium text-primary-foreground"
          >
            <BookOpen className="size-4" />
            {ar ? 'السيرة' : 'Seerah'}
          </Link>
        </div>
        {marksChip}
      </section>
    );
  }

  if (!last || !total) {
    return (
      <section className="flex items-center justify-between gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
        <div className="flex flex-col gap-1">
          <span className="text-body font-semibold">{ar ? 'ابدأ القراءة' : 'Start reading'}</span>
          <span className="text-caption text-muted-foreground">
            {ar ? 'السيرة أو المصحف — موضعك بيتحفظ لوحده' : 'Seerah or Quran — your place is saved'}
          </span>
          {marksChip}
        </div>
        <Link href="/seerah" className="inline-flex h-10 items-center gap-2 rounded-2xl bg-primary px-4 text-sm font-medium text-primary-foreground">
          <BookOpen className="size-4" />
          {ar ? 'السيرة' : 'Seerah'}
        </Link>
      </section>
    );
  }

  const percent = Math.min(100, Math.round((last.ayahNumber / total) * 100));

  return (
    <section className="rounded-3xl border border-border bg-card p-4 shadow-card">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{ar ? 'متابعة التلاوة' : 'Continue reading'}</span>
        <span className="tabular-nums">{percent}%</span>
      </div>

      <div className="mt-1 flex items-baseline justify-between">
        <h2 className="font-quran text-xl font-semibold leading-[1.5]">سورة {last.surahName}</h2>
        <span className="flex items-center gap-2">
          {last.page ? (
            <span className="numerals-ltr rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              {ar ? `صفحة ${last.page}` : `page ${last.page}`}
            </span>
          ) : null}
          <span className="numerals-ltr tabular-nums text-xs text-muted-foreground">
            {ar ? `آية ${last.ayahNumber} من ${total}` : `Ayah ${last.ayahNumber} of ${total}`}
          </span>
        </span>
      </div>

      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <Link href="/quran" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
          <ListTree className="size-3.5" />
          {ar ? 'فهرس السور' : 'Surah index'}
        </Link>
        <Link
          href={last.page ? `/quran/page/${last.page}#ayah-${last.ayahNumber}` : `/quran/${last.surahId}#ayah-${last.ayahNumber}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-2xl bg-primary px-4 text-xs font-medium text-primary-foreground"
        >
          {ar ? 'أكمل' : 'Resume'}
          <ArrowLeft className="size-3.5 rtl:rotate-180" />
        </Link>
      </div>
    </section>
  );
}
