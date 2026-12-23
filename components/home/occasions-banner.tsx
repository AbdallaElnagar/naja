'use client';

import * as React from 'react';
import { CalendarDays, ChevronDown, Sparkles } from 'lucide-react';
import { daysLabel, gregorianLabel, hijriLabel, nextOccasion, type NextOccasion } from '@/lib/occasions';

/** The banner only appears in the last stretch before the occasion. */
const SHOW_WITHIN_DAYS = 10;

/**
 * The nearest Hijri occasion and how many days are left. Computed on the device
 * with Umm al-Qura, so it works offline and matches the date row above it.
 */
export function OccasionsBanner({ locale }: { locale: 'ar' | 'en' }) {
  const ar = locale === 'ar';
  const [next, setNext] = React.useState<NextOccasion | null>(null);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    setNext(nextOccasion(new Date()));
  }, []);

  // Nothing on the server: the calendar depends on the device clock.
  // And only the last ten days before the occasion: the rest of the year the
  // home page stays as it is.
  if (!next || next.daysLeft > SHOW_WITHIN_DAYS) return null;

  const note = ar ? next.occasion.noteAr : next.occasion.noteEn;

  return (
    <div className="rounded-2xl border border-border/70 bg-card/60">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-xs"
      >
        <span className="flex min-w-0 items-center gap-2">
          <Sparkles className="size-4 shrink-0 text-accent-ink" />
          <span className="truncate font-semibold">{ar ? next.occasion.ar : next.occasion.en}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <span className="numerals-ltr text-accent-ink">{daysLabel(next.daysLeft, ar)}</span>
          <CalendarDays className="size-4 text-muted-foreground" />
          <ChevronDown className={`size-3.5 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>

      {open ? (
        <div className="space-y-1.5 border-t border-border/70 px-4 py-3 text-xs text-muted-foreground">
          <p className="numerals-ltr">{ar ? 'هجري: ' : 'Hijri: '}{hijriLabel(next.hijri, ar)}</p>
          <p className="numerals-ltr">{ar ? 'ميلادي: ' : 'Gregorian: '}{gregorianLabel(next.gregorian, ar)}</p>
          {note ? <p>{note}</p> : null}
          <p>{ar ? 'التاريخ تقديري، وبيختلف يوم حسب رؤية الهلال.' : 'The date is an estimate and can shift by a day with the sighting.'}</p>
        </div>
      ) : null}
    </div>
  );
}
