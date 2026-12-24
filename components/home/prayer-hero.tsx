'use client';

import * as React from 'react';
import { MapPin, MoonStar } from 'lucide-react';
import { usePlace, usePrayerSettings } from '@/lib/place-store';

type Place = { lat: number; lon: number; label: string; timezone?: string };
type Row = { key: string; label: string; time: Date };

const PRAYER_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

const EN_NAMES: Record<string, string> = {
  fajr: 'Fajr',
  sunrise: 'Sunrise',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

/** Older builds saved a UI string as the place name; never print that in English. */
const LEGACY_PLACE_LABELS = new Set(['موقفي الحالي', 'موقعي الحالي', 'My location', 'Current location']);

function pad(value: number) {
  return value.toString().padStart(2, '0');
}

/** Countdown to the next prayer, computed on the device with adhan-js. */
export function PrayerHero({ locale }: { locale: 'ar' | 'en' }) {
  const [place, setPlace] = React.useState<Place | null>(null);
  const [rows, setRows] = React.useState<Row[] | null>(null);
  const [tomorrowFajr, setTomorrowFajr] = React.useState<Date | null>(null);
  const [now, setNow] = React.useState<Date | null>(null);
  const [ready, setReady] = React.useState(false);

  const storedPlace = usePlace();
  const { method, madhab } = usePrayerSettings();

  // One source for the place and the calculation, shared with every other
  // screen: whichever of them changes the city, this card follows.
  React.useEffect(() => {
    setReady(true);
    setNow(new Date());
    if (!storedPlace) {
      setPlace(null);
      setRows(null);
      setTomorrowFajr(null);
      return;
    }
    setPlace({ lat: storedPlace.lat, lon: storedPlace.lon, label: storedPlace.label ?? '', timezone: storedPlace.timezone });
    let cancelled = false;
    (async () => {
      const { computePrayerTimes } = await import('@/lib/prayer');
      const today = computePrayerTimes({
        latitude: storedPlace.lat,
        longitude: storedPlace.lon,
        method,
        madhab,
        date: new Date(),
      });
      const tomorrow = computePrayerTimes({
        latitude: storedPlace.lat,
        longitude: storedPlace.lon,
        method,
        madhab,
        date: new Date(Date.now() + 86400000),
      });
      if (cancelled) return;
      setRows(today.list as Row[]);
      setTomorrowFajr(tomorrow.list[0].time);
    })();
    return () => {
      cancelled = true;
    };
  }, [storedPlace, method, madhab]);

  React.useEffect(() => {
    if (!rows) return;
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [rows]);

  const formatter = React.useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: place?.timezone,
      }),
    [place?.timezone],
  );

  if (!ready) return <div className="h-56 animate-pulse rounded-3xl bg-muted" aria-hidden />;

  if (!place) {
    return (
      <a
        href="/prayer-times"
        className="pattern-islamic flex flex-col items-start gap-3 rounded-3xl border border-border bg-card p-5 text-start shadow-card"
      >
        <span className="flex items-center gap-2 text-sm font-medium">
          <MapPin className="size-4 text-accent-ink" />
          {locale === 'ar' ? 'حدّد مدينتك تعرف مواقيت الصلاة' : 'Set your city to see prayer times'}
        </span>
        <span className="text-xs text-muted-foreground">
          {locale === 'ar' ? 'المواقيت بتتحسب على جهازك بدون إنترنت' : 'Times are computed on your device, offline'}
        </span>
      </a>
    );
  }

  const prayers = (rows ?? []).filter((row) => row.key !== 'sunrise');
  const current = now ? [...prayers].reverse().find((row) => row.time.getTime() <= now.getTime()) : undefined;
  const upcoming = now ? prayers.find((row) => row.time.getTime() > now.getTime()) : undefined;
  const target = upcoming?.time ?? tomorrowFajr;
  // After Isha the next prayer is tomorrow's Fajr: say so instead of a bare name.
  const targetLabel = upcoming
    ? locale === 'ar'
      ? upcoming.label
      : (EN_NAMES[upcoming.key] ?? upcoming.label)
    : locale === 'ar'
      ? 'فجر بكرة'
      : 'Fajr tomorrow';
  const placeLabel = place && LEGACY_PLACE_LABELS.has(place.label)
    ? locale === 'ar'
      ? 'موقعك الحالي'
      : 'Your location'
    : place?.label ?? '';

  let countdown = '--:--:--';
  if (now && target) {
    const diff = Math.max(0, target.getTime() - now.getTime());
    const totalSeconds = Math.floor(diff / 1000);
    countdown = `${pad(Math.floor(totalSeconds / 3600))}:${pad(Math.floor((totalSeconds % 3600) / 60))}:${pad(totalSeconds % 60)}`;
  }

  return (
    <section className="pattern-islamic overflow-hidden rounded-3xl border border-border bg-card shadow-card">
      <div className="flex items-center justify-between px-5 pt-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <MapPin className="size-3.5" />
          {placeLabel}
        </span>
        <a href="/prayer-times" className="text-accent-ink underline decoration-accent/40 underline-offset-4">
          {locale === 'ar' ? 'المواقيت' : 'Times'}
        </a>
      </div>

      <div className="flex flex-col items-center gap-1 px-5 pb-4 pt-2">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <MoonStar className="size-3.5 text-accent-ink" />
          {locale === 'ar' ? 'الصلاة القادمة' : 'Next prayer'}
        </span>
        <h2 className="font-quran text-3xl font-semibold leading-[1.4] text-primary">{targetLabel}</h2>
        <p className="numerals-ltr tabular-nums text-4xl font-semibold tracking-tight">{countdown}</p>
      </div>

      <div className="grid grid-cols-6 gap-1 border-t border-border/70 bg-muted/40 px-2 py-3">
        {(rows ?? []).map((row) => {
          const active = current?.key === row.key;
          return (
            <div
              key={row.key}
              className={
                active
                  ? 'flex flex-col items-center gap-1 rounded-2xl bg-primary/15 px-1 py-1.5 text-primary ring-1 ring-primary/40'
                  : 'flex flex-col items-center gap-1 rounded-2xl px-1 py-1.5 text-muted-foreground'
              }
            >
              <span className="text-[11px] font-medium">{locale === 'ar' ? row.label : (EN_NAMES[row.key] ?? row.label)}</span>
              <span className="numerals-ltr tabular-nums text-[11px]">{formatter.format(row.time)}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
