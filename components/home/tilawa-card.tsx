'use client';

import * as React from 'react';
import { ArrowLeft, BookOpen, ListTree } from 'lucide-react';

type LastRead = { surahId: number; surahName: string; ayahNumber: number; page?: number | null };
const LAST_READ_KEY = 'naja-last-read';

/** Continue-reading card: the position comes from the account, else the device. */
export function TilawaCard({ surahAyahCounts, locale }: { surahAyahCounts: Record<string, number>; locale: 'ar' | 'en' }) {
  const ar = locale === 'ar';
  const [last, setLast] = React.useState<LastRead | null>(null);
  const [ready, setReady] = React.useState(false);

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

    fetch('/api/me/state', { cache: 'no-store' })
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

  if (!last || !total) {
    return (
      <section className="flex items-center justify-between gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
        <div className="flex flex-col gap-1">
          <span className="text-sm font-semibold">{ar ? 'ابدأ تلاوتك' : 'Start reading'}</span>
          <span className="text-xs text-muted-foreground">{ar ? 'موضعك بيتحفظ أول ما تقرأ' : 'Your place is saved as you read'}</span>
        </div>
        <a href="/quran" className="inline-flex h-10 items-center gap-2 rounded-2xl bg-primary px-4 text-sm font-medium text-primary-foreground">
          <BookOpen className="size-4" />
          {ar ? 'المصحف' : 'Quran'}
        </a>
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
            <span className="numerals-ltr rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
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
        <a href="/quran" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
          <ListTree className="size-3.5" />
          {ar ? 'فهرس السور' : 'Surah index'}
        </a>
        <a
          href={last.page ? `/quran/page/${last.page}#ayah-${last.ayahNumber}` : `/quran/${last.surahId}#ayah-${last.ayahNumber}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-2xl bg-primary px-4 text-xs font-medium text-primary-foreground"
        >
          {ar ? 'أكمل' : 'Resume'}
          <ArrowLeft className="size-3.5 rtl:rotate-180" />
        </a>
      </div>
    </section>
  );
}
