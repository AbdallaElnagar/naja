'use client';
import Link from 'next/link';

import * as React from 'react';
import { BookOpen, Check, RotateCcw } from 'lucide-react';

type Khatma = { days: number; start: string; donePages: number; lastDoneDay: string | null };
const KEY = 'naja-khatma';
const TOTAL_PAGES = 604;

function todayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

/**
 * A khatma plan: pick the number of days, get a daily page count, mark each
 * day's wird done and watch the progress. Kept on the device.
 */
export function KhatmaClient({ locale }: { locale: 'ar' | 'en' }) {
  const ar = locale === 'ar';
  const [plan, setPlan] = React.useState<Khatma | null>(null);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) setPlan(JSON.parse(raw) as Khatma);
    } catch {
      /* no plan yet */
    }
    setReady(true);
  }, []);

  const save = (next: Khatma | null) => {
    setPlan(next);
    try {
      if (next) window.localStorage.setItem(KEY, JSON.stringify(next));
      else window.localStorage.removeItem(KEY);
    } catch {
      /* storage unavailable */
    }
  };

  if (!ready) return <div className="h-40 animate-pulse rounded-3xl bg-muted" aria-hidden />;

  if (!plan) {
    return (
      <section className="rounded-3xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold">{ar ? 'اختر مدة الختمة' : 'Choose your khatma length'}</h2>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">
          {ar
            ? 'هنقسم الـ604 صفحة على الأيام، وكل يوم تعلّم على وردك لما تخلصه.'
            : 'The 604 pages are split across the days; mark each day done as you read.'}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {[7, 15, 30, 60].map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => save({ days, start: todayKey(), donePages: 0, lastDoneDay: null })}
              className="rounded-2xl border border-border px-3 py-3 text-start hover:bg-muted/60"
            >
              <span className="numerals-ltr block text-base font-semibold">{days}</span>
              <span className="text-xs text-muted-foreground">
                {ar ? `يوم — ${Math.ceil(TOTAL_PAGES / days)} صفحة في اليوم` : `days — ${Math.ceil(TOTAL_PAGES / days)} pages a day`}
              </span>
            </button>
          ))}
        </div>
      </section>
    );
  }

  const perDay = Math.ceil(TOTAL_PAGES / plan.days);
  const percent = Math.min(100, Math.round((plan.donePages / TOTAL_PAGES) * 100));
  const fromPage = Math.min(TOTAL_PAGES, plan.donePages + 1);
  const toPage = Math.min(TOTAL_PAGES, plan.donePages + perDay);
  const doneToday = plan.lastDoneDay === todayKey();
  const finished = plan.donePages >= TOTAL_PAGES;

  return (
    <div className="flex flex-col gap-3">
      <section className="rounded-3xl border border-border bg-card p-4">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {ar ? `ختمة ${plan.days} يوم` : `${plan.days}-day khatma`} · {ar ? 'بدأت' : 'started'}{' '}
            <span className="numerals-ltr">{plan.start}</span>
          </span>
          <span className="numerals-ltr font-semibold text-foreground">{percent}%</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${percent}%` }} />
        </div>
        <p className="numerals-ltr mt-2 text-xs text-muted-foreground">
          {plan.donePages} / {TOTAL_PAGES} {ar ? 'صفحة' : 'pages'}
        </p>

        {finished ? (
          <p className="mt-4 rounded-2xl bg-primary/10 px-4 py-3 text-center text-sm font-semibold text-primary dark:text-primary">
            {ar ? 'تقبل الله — خلصت الختمة 🎉' : 'Khatma complete — may Allah accept it'}
          </p>
        ) : (
          <>
            <p className="mt-4 text-sm">
              {ar ? 'ورد النهاردة: من صفحة' : "Today's wird: page"}{' '}
              <span className="numerals-ltr font-semibold">{fromPage}</span> {ar ? 'لصفحة' : 'to'}{' '}
              <span className="numerals-ltr font-semibold">{toPage}</span>
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                href={`/quran/page/${fromPage}`}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
              >
                <BookOpen className="size-4" aria-hidden />
                {ar ? 'افتح ورد النهاردة' : "Open today's wird"}
              </Link>
              <button
                type="button"
                disabled={doneToday}
                onClick={() =>
                  save({ ...plan, donePages: Math.min(TOTAL_PAGES, plan.donePages + perDay), lastDoneDay: todayKey() })
                }
                className={`inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold ${doneToday ? 'bg-primary/15 text-primary dark:text-primary' : 'border border-border'}`}
              >
                <Check className="size-4" aria-hidden />
                {doneToday ? (ar ? 'ورد النهاردة تمام' : 'Done for today') : ar ? 'خلصت ورد النهاردة' : 'Mark today done'}
              </button>
            </div>
          </>
        )}
      </section>
      <button
        type="button"
        onClick={() => save(null)}
        className="inline-flex items-center gap-1.5 self-start rounded-xl border border-border px-3 py-2 text-xs text-muted-foreground"
      >
        <RotateCcw className="size-3.5" aria-hidden />
        {ar ? 'ابدأ ختمة جديدة' : 'Start a new khatma'}
      </button>
    </div>
  );
}
