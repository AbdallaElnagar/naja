'use client';

import * as React from 'react';
import { MapPin } from 'lucide-react';

type Place = { lat: number; lon: number; label: string; timezone?: string };

const PRAYERS = [
  { key: 'fajr', ar: 'الفجر', en: 'Fajr' },
  { key: 'dhuhr', ar: 'الظهر', en: 'Dhuhr' },
  { key: 'asr', ar: 'العصر', en: 'Asr' },
  { key: 'maghrib', ar: 'المغرب', en: 'Maghrib' },
  { key: 'isha', ar: 'العشاء', en: 'Isha' },
] as const;

export function HomePrayerSummary({ locale, labels }: { locale: 'ar' | 'en'; labels: { setLocation: string; open: string } }) {
  const [place, setPlace] = React.useState<Place | null>(null);
  const [times, setTimes] = React.useState<Record<string, Date> | null>(null);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    let stored: Place | null = null;
    try {
      const raw = window.localStorage.getItem('naja-place');
      if (raw) stored = JSON.parse(raw) as Place;
    } catch {
      /* ignore */
    }
    setPlace(stored);
    setReady(true);
    if (!stored) return;

    (async () => {
      const { computePrayerTimes } = await import('@/lib/prayer');
      const method = window.localStorage.getItem('naja-method') ?? 'Egyptian';
      const result = computePrayerTimes({
        latitude: stored!.lat,
        longitude: stored!.lon,
        method,
        madhab: 'shafi',
        date: new Date(),
      });
      const map: Record<string, Date> = {};
      for (const item of result.list) map[item.key] = item.time;
      setTimes(map);
    })();
  }, []);

  if (!ready) return <div className="h-24 animate-pulse rounded-lg bg-muted" aria-hidden />;

  if (!place) {
    return (
      <a
        href="/prayer-times"
        className="flex items-center gap-2 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground hover:bg-muted"
      >
        <MapPin className="size-4" />
        {labels.setLocation}
      </a>
    );
  }

  const formatter = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: place.timezone,
  });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <MapPin className="size-3.5" />
          {place.label}
        </span>
        <a href="/prayer-times" className="text-accent-ink underline underline-offset-4">
          {labels.open}
        </a>
      </div>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {PRAYERS.map((prayer) => (
          <li key={prayer.key} className="rounded-lg bg-muted/60 px-3 py-2 text-center">
            <p className="text-xs text-muted-foreground">{locale === 'ar' ? prayer.ar : prayer.en}</p>
            <p className="numerals-ltr tabular-nums text-sm font-medium">
              {times?.[prayer.key] ? formatter.format(times[prayer.key]) : '—'}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
