'use client';
import Link from 'next/link';

import * as React from 'react';
import { MapPin, MoonStar } from 'lucide-react';
import { usePlace, usePrayerSettings } from '@/lib/place-store';

type Place = { lat: number; lon: number; label: string; timezone?: string };
type Row = { key: string; label: string; time: Date };

const PRAYER_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

/**
 * The home screen never shows an empty prayer card. With no saved city it asks
 * the phone for a fix; if the permission is refused, the fix fails or nothing
 * comes back in time, it falls back to Cairo and says so, so the times on screen
 * are always real times with a place attached to them.
 */
const CAIRO: Place = { lat: 30.0444, lon: 31.2357, label: 'القاهرة', timezone: 'Africa/Cairo' };
const FIX_TIMEOUT_MS = 8000;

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
  const [autoPlace, setAutoPlace] = React.useState<Place | null>(null);
  const [isFallback, setIsFallback] = React.useState(false);

  // No saved city: one attempt at the phone's own fix, then Cairo as the default.
  React.useEffect(() => {
    if (storedPlace || autoPlace) return;
    let cancelled = false;
    const useCairo = () => {
      if (cancelled) return;
      setAutoPlace(CAIRO);
      setIsFallback(true);
    };
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      useCairo();
      return () => {
        cancelled = true;
      };
    }
    const timer = window.setTimeout(useCairo, FIX_TIMEOUT_MS);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        window.clearTimeout(timer);
        if (cancelled) return;
        setAutoPlace({
          lat: position.coords.latitude,
          lon: position.coords.longitude,
          label: 'موقعي الحالي',
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        });
        setIsFallback(false);
      },
      () => {
        window.clearTimeout(timer);
        useCairo();
      },
      { timeout: FIX_TIMEOUT_MS, maximumAge: 600000 },
    );
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [storedPlace, autoPlace]);

  const source = storedPlace ?? autoPlace;

  // One source for the place and the calculation, shared with every other
  // screen: whichever of them changes the city, this card follows.
  React.useEffect(() => {
    setReady(true);
    setNow(new Date());
    if (!source) {
      setPlace(null);
      setRows(null);
      setTomorrowFajr(null);
      return;
    }
    setPlace({ lat: source.lat, lon: source.lon, label: source.label ?? '', timezone: source.timezone });
    let cancelled = false;
    (async () => {
      const { computePrayerTimes } = await import('@/lib/prayer');
      const today = computePrayerTimes({
        latitude: source.lat,
        longitude: source.lon,
        method,
        madhab,
        date: new Date(),
      });
      const tomorrow = computePrayerTimes({
        latitude: source.lat,
        longitude: source.lon,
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
  }, [source, method, madhab]);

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
        hour12: true,
        timeZone: place?.timezone,
      }),
    [place?.timezone],
  );

  if (!ready) return <div className="h-56 animate-pulse rounded-3xl bg-muted" aria-hidden />;

  if (!place) return <div className="h-56 animate-pulse rounded-3xl bg-muted" aria-hidden />;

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
    <section className="pattern-islamic overflow-hidden rounded-[2rem] border border-accent/35 bg-[linear-gradient(160deg,hsl(164_58%_16%),hsl(168_45%_9%)_58%,hsl(170_40%_7%))] text-[#f7f1df] shadow-card">
      <div className="flex items-center justify-between px-5 pt-4 text-xs text-[#f7f1df]/70">
        <span className="flex items-center gap-1.5">
          <MapPin className="size-3.5" />
          {placeLabel}
        </span>
        <Link href="/prayer-times" className="font-semibold text-[#e8c877] underline decoration-[#e8c877]/40 underline-offset-4">
          {locale === 'ar' ? 'المواقيت' : 'Times'}
        </Link>
      </div>

      {isFallback && !storedPlace ? (
        <p className="px-5 pt-1 text-xs text-[#f7f1df]/65">
          {locale === 'ar' ? 'المواقيت على القاهرة — ' : 'Times are for Cairo — '}
          <Link href="/prayer-times" className="font-semibold text-[#e8c877] underline decoration-[#e8c877]/40 underline-offset-4">
            {locale === 'ar' ? 'غيّرها' : 'change it'}
          </Link>
        </p>
      ) : null}

      <div className="flex flex-col items-center gap-1 px-5 pb-4 pt-2">
        <span className="flex items-center gap-1.5 text-xs text-[#f7f1df]/70">
          <MoonStar className="size-3.5 text-[#e8c877]" />
          {locale === 'ar' ? 'الصلاة القادمة' : 'Next prayer'}
        </span>
        <h2 className="font-quran text-3xl font-semibold leading-[1.4] text-[#f7f1df]">{targetLabel}</h2>
        <p className="numerals-ltr tabular-nums text-4xl font-semibold tracking-tight">{countdown}</p>
      </div>

      <div className="grid grid-cols-6 gap-1 border-t border-white/10 bg-white/[0.04] px-2 py-3">
        {(rows ?? []).map((row) => {
          const active = current?.key === row.key;
          return (
            <div
              key={row.key}
              className={
                active
                  ? 'flex flex-col items-center gap-1 rounded-2xl bg-[#e8c877]/18 px-1 py-1.5 text-[#f3d894] ring-1 ring-[#e8c877]/45'
                  : 'flex flex-col items-center gap-1 rounded-2xl px-1 py-1.5 text-[#f7f1df]/65'
              }
            >
              <span className="text-xs font-medium">{locale === 'ar' ? row.label : (EN_NAMES[row.key] ?? row.label)}</span>
              <span className="numerals-ltr tabular-nums text-xs">{formatter.format(row.time).replace('AM','ص').replace('PM','م')}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
