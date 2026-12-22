'use client';

import * as React from 'react';
import { CalendarDays } from 'lucide-react';

/** Hijri + Gregorian for today, formatted by the device's own calendar data. */
export function HomeDate({ locale }: { locale: 'ar' | 'en' }) {
  const [hijri, setHijri] = React.useState<string | null>(null);
  const [gregorian, setGregorian] = React.useState<string | null>(null);

  React.useEffect(() => {
    const now = new Date();
    try {
      setHijri(
        new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG-u-ca-islamic-umalqura-nu-latn' : 'en-US-u-ca-islamic-umalqura', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }).format(now),
      );
    } catch {
      setHijri(null);
    }
    setGregorian(
      new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }).format(now),
    );
  }, [locale]);

  return (
    <div className="flex items-center justify-between rounded-2xl border border-border/70 bg-card/60 px-4 py-2.5 text-xs">
      <span className="flex items-center gap-2 text-muted-foreground">
        <CalendarDays className="size-3.5 text-accent-ink" />
        <span className="tabular-nums">{hijri ?? '…'}</span>
      </span>
      <span className="text-muted-foreground">{gregorian ?? ''}</span>
    </div>
  );
}
