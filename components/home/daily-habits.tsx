'use client';
import Link from 'next/link';

import * as React from 'react';
import { BookOpen, Check, Circle, Hand, RotateCcw, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

const HABITS = [
  { key: 'quran', ar: 'قرآن اليوم', en: 'Quran', icon: BookOpen },
  { key: 'azkar', ar: 'الأذكار', en: 'Azkar', icon: Sparkles },
  { key: 'tasbih', ar: 'التسبيح', en: 'Tasbih', icon: Circle },
  { key: 'dua', ar: 'الدعاء', en: 'Dua', icon: Hand },
  { key: 'istighfar', ar: 'الاستغفار', en: 'Istighfar', icon: RotateCcw },
] as const;

const PREFIX = 'naja-habits:';

function todayKey() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

/** A daily checklist kept on the device, one entry per day. */
export function DailyHabits({ locale }: { locale: 'ar' | 'en' }) {
  const [done, setDone] = React.useState<string[]>([]);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(PREFIX + todayKey());
      if (raw) setDone(JSON.parse(raw) as string[]);
    } catch {
      /* ignore */
    }
    setReady(true);
    const sync = () => {
      try {
        const raw = window.localStorage.getItem(PREFIX + todayKey());
        setDone(raw ? (JSON.parse(raw) as string[]) : []);
      } catch {
        /* ignore */
      }
    };
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  const toggle = (key: string) => {
    setDone((previous) => {
      const next = previous.includes(key) ? previous.filter((item) => item !== key) : [...previous, key];
      try {
        window.localStorage.setItem(PREFIX + todayKey(), JSON.stringify(next));
      } catch {
        /* storage may be unavailable in private mode */
      }
      return next;
    });
  };

  const count = done.length;
  const percent = Math.round((count / HABITS.length) * 100);

  return (
    <section className="rounded-3xl border border-border bg-card p-4 shadow-card">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">{locale === 'ar' ? 'تتبّع يومك' : 'Your day'}</h2>
        <span className="text-xs text-muted-foreground tabular-nums">
          {locale === 'ar' ? `${count} من ${HABITS.length}` : `${count} of ${HABITS.length}`}
        </span>
      </div>

      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary transition-[width] duration-300 ease-calm" style={{ width: `${percent}%` }} />
      </div>

      <div className="mt-3 grid grid-cols-5 gap-1">
        {HABITS.map((habit) => {
          const isDone = done.includes(habit.key);
          const Icon = habit.icon;
          const className = 'flex flex-col items-center gap-1.5 rounded-2xl px-1 py-2 transition-colors duration-150 hover:bg-muted/60';
          const body = (
            <>
              <span
                className={cn(
                  'relative grid size-10 place-items-center rounded-full border transition-colors duration-150',
                  isDone ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-muted/50 text-muted-foreground',
                )}
              >
                <Icon className="size-4" />
                {isDone ? (
                  <span className="absolute -end-1 -top-1 grid size-4 place-items-center rounded-full bg-success text-background">
                    <Check className="size-2.5" strokeWidth={3} />
                  </span>
                ) : null}
              </span>
              <span className={cn('text-xs leading-tight', isDone ? 'text-foreground' : 'text-muted-foreground')}>
                {locale === 'ar' ? habit.ar : habit.en}
              </span>
            </>
          );
          if (habit.key === 'tasbih') {
            return (
              <Link key={habit.key} href="/tasbih" className={className} aria-label={locale === 'ar' ? 'افتح المسبحة' : 'Open tasbih'}>
                {body}
              </Link>
            );
          }
          return (
            <button
              key={habit.key}
              type="button"
              onClick={() => toggle(habit.key)}
              aria-pressed={isDone}
              disabled={!ready}
              className={className}
            >
              {body}
            </button>
          );
        })}
      </div>
    </section>
  );
}
