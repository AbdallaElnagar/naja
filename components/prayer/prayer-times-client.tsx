'use client';
import { Skeleton } from '@/components/ui/skeleton';
import { apiUrl } from '@/lib/api-url';
import { readPlace, writePlace, readMethod, writeMethod, readMadhab, writeMadhab } from '@/lib/place-store';

import * as React from 'react';
import { Compass, Loader2, MapPin, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { PRAYER_METHODS, DEFAULT_METHOD_KEY } from '@/lib/prayer-methods.generated';

type City = { id: number; name: string; name_ar?: string; country: string; lat: number; lon: number; timezone: string };
type Place = { lat: number; lon: number; label: string; timezone?: string };

const DEFAULT_PLACE: Place = { lat: 30.0444, lon: 31.2357, label: 'القاهرة', timezone: 'Africa/Cairo' };

/** Older builds saved a UI string as the place name; never print that in English. */
const LEGACY_PLACE_LABELS = new Set(['موقفي الحالي', 'موقعي الحالي', 'My location', 'Current location']);

const PRAYERS_AR = [
  { key: 'fajr', label: 'الفجر' },
  { key: 'sunrise', label: 'الشروق' },
  { key: 'dhuhr', label: 'الظهر' },
  { key: 'asr', label: 'العصر' },
  { key: 'maghrib', label: 'المغرب' },
  { key: 'isha', label: 'العشاء' },
] as const;

const PRAYERS_EN = [
  { key: 'fajr', label: 'Fajr' },
  { key: 'sunrise', label: 'Sunrise' },
  { key: 'dhuhr', label: 'Dhuhr' },
  { key: 'asr', label: 'Asr' },
  { key: 'maghrib', label: 'Maghrib' },
  { key: 'isha', label: 'Isha' },
] as const;

/**
 * Times are rendered in Latin digits with tabular-nums, per the design tokens
 * (section 5.4: keep times in Latin digits by default for legibility).
 * Arabic-Indic digits make ٥ look like ٠ at body size, which reads as a wrong
 * time - unacceptable for a prayer schedule.
 */
function formatTime(date: Date, timezone?: string) {
  // 24-hour, Latin digits, no AM/PM suffix: the schedule reads the same in both
  // languages and nothing can be mistaken for a different half of the day.
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: timezone,
  }).format(date);
}

export type PrayerLabels = {
  useLocation: string; chooseCity: string; cityPlaceholder: string; method: string; madhab: string;
  shafi: string; hanafi: string; loading: string; next: string;
  accountSaved: string; deviceSaved: string; tomorrow: string;
  night: string; midnight: string; lastThird: string; nightLength: string; noCity: string;
};

/** Settings read from the signed-in account; null for a signed-out visitor. */
export type AccountPrayerPrefs = {
  method: string;
  madhab: 'shafi' | 'hanafi';
  place: Place | null;
};

export function PrayerTimesClient({
  locale,
  labels,
  account,
}: {
  locale: 'ar' | 'en';
  labels: PrayerLabels;
  account: AccountPrayerPrefs | null;
}) {
  const [place, setPlace] = React.useState<Place>(account?.place ?? DEFAULT_PLACE);
  const [tomorrowFajr, setTomorrowFajr] = React.useState<Date | null>(null);
  const [method, setMethod] = React.useState(account?.method ?? DEFAULT_METHOD_KEY);
  const [madhab, setMadhab] = React.useState<'shafi' | 'hanafi'>(account?.madhab ?? 'shafi');
  const [times, setTimes] = React.useState<Record<string, Date> | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [locating, setLocating] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [results, setResults] = React.useState<City[] | null>(null);
  const [now, setNow] = React.useState<Date | null>(null);
  const PRAYERS = locale === 'ar' ? PRAYERS_AR : PRAYERS_EN;

  // The account wins when there is one; a signed-out visitor keeps the local copy.
  React.useEffect(() => {
    if (account) {
      // Mirror the account settings into the local store every other screen
      // (and, through it, the home-screen widgets) reads, or they keep
      // showing whatever city was picked on this device before sign-in.
      writeMethod(account.method);
      writeMadhab(account.madhab);
      if (account.place) writePlace({ ...account.place, source: 'city' });
      return;
    }
    const saved = readPlace();
    if (saved) setPlace({ lat: saved.lat, lon: saved.lon, label: saved.label ?? '', timezone: saved.timezone });
    const savedMethod = readMethod();
    if (savedMethod && PRAYER_METHODS.some((m) => m.key === savedMethod)) setMethod(savedMethod);
    setMadhab(readMadhab());
  }, [account]);

  // Always send the complete state: the row is one record, and a partial write
  // would be a chance to lose the other fields.
  const persist = React.useCallback(
    (next: { method: string; madhab: 'shafi' | 'hanafi'; place: Place }) => {
      if (!account) return;
      fetch(apiUrl('/api/me/prayer-preferences'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          methodKey: next.method,
          madhab: next.madhab,
          latitude: next.place.lat,
          longitude: next.place.lon,
          placeLabel: next.place.label,
          timezone: next.place.timezone ?? null,
          useDeviceLocation: next.place.label === 'موقعي الحالي',
        }),
      }).catch(() => {
        /* the local copy still holds the choice */
      });
    },
    [account],
  );

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      const { computePrayerTimes } = await import('@/lib/prayer');
      if (cancelled) return;
      const result = computePrayerTimes({
        latitude: place.lat,
        longitude: place.lon,
        method,
        madhab,
        date: new Date(),
      });
      const map: Record<string, Date> = {};
      for (const item of result.list) map[item.key] = item.time;
      const nextDay = computePrayerTimes({
        latitude: place.lat,
        longitude: place.lon,
        method,
        madhab,
        date: new Date(Date.now() + 24 * 3600 * 1000),
      });
      const nextFajr = nextDay.list.find((item) => item.key === 'fajr');
      setTomorrowFajr(nextFajr ? nextFajr.time : null);
      setTimes(map);
      setNow(new Date());
      setError(null);
    })().catch((e) => setError(String(e?.message ?? e)));
    return () => {
      cancelled = true;
    };
  }, [place, method, madhab]);

  React.useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  /**
   * The night runs from Maghrib to the next Fajr. Its middle and its last third
   * are what the reader needs for qiyam, so both are computed here from the same
   * adhan parameters — tomorrow's Fajr is asked for explicitly rather than
   * approximated.
   */
  const night = React.useMemo(() => {
    if (!times?.maghrib || !times?.fajr) return null;
    const start = times.maghrib.getTime();
    const todayFajr = times.fajr.getTime();
    const tomorrowFajr = todayFajr > start ? todayFajr : todayFajr + 24 * 3600 * 1000;
    const length = tomorrowFajr - start;
    if (length <= 0) return null;
    return {
      start: new Date(start),
      middle: new Date(start + length / 2),
      lastThird: new Date(start + (length * 2) / 3),
      end: new Date(tomorrowFajr),
      hours: Math.floor(length / 3600000),
      minutes: Math.round((length % 3600000) / 60000),
    };
  }, [times]);

  React.useEffect(() => {
    if (query.trim().length < 2) {
      setResults(null);
      return;
    }
    const controller = new AbortController();
    const handle = setTimeout(async () => {
      try {
        const response = await fetch(apiUrl(`/api/cities?q=${encodeURIComponent(query)}`), { signal: controller.signal });
        const data = (await response.json()) as { cities: City[] };
        setResults(data.cities);
      } catch {
        /* aborted */
      }
    }, 250);
    return () => {
      clearTimeout(handle);
      controller.abort();
    };
  }, [query]);

  function choosePlace(next: Place) {
    const chosen = { ...next, source: 'city' as const };
    setPlace(chosen);
    writePlace(chosen);
    setResults(null);
    setQuery('');
    persist({ method, madhab, place: next });
  }

  function useMyLocation() {
    if (!('geolocation' in navigator)) {
      setError('المتصفح لا يدعم تحديد الموقع. اختَر مدينتك يدويًا.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        choosePlace({
          lat: Number(position.coords.latitude.toFixed(5)),
          lon: Number(position.coords.longitude.toFixed(5)),
          label: 'موقعي الحالي',
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        });
      },
      (geoError) => {
        setLocating(false);
        setError(
          geoError.code === geoError.PERMISSION_DENIED
            ? 'رفضت إذن الموقع. اختَر مدينتك من البحث.'
            : 'تعذّر تحديد الموقع. اختَر مدينتك من البحث.',
        );
      },
      { timeout: 10000, maximumAge: 600000 },
    );
  }

  const nextPrayer = React.useMemo(() => {
    if (!times || !now) return null;
    const order = PRAYERS.filter((p) => p.key !== 'sunrise');
    for (const prayer of order) {
      const time = times[prayer.key];
      if (time && time.getTime() > now.getTime()) return { ...prayer, time, tomorrow: false };
    }
    // After Isha the next prayer is tomorrow's Fajr: name it and count to it.
    if (tomorrowFajr) {
      const fajr = PRAYERS.find((p) => p.key === 'fajr') ?? PRAYERS[0];
      return { ...fajr, time: tomorrowFajr, tomorrow: true };
    }
    return null;
  }, [times, now, tomorrowFajr]);

  const remaining = nextPrayer && now ? Math.max(0, nextPrayer.time.getTime() - now.getTime()) : 0;
  const countdown =
    remaining > 0
      ? [
          String(Math.floor(remaining / 3600000)).padStart(2, '0'),
          String(Math.floor((remaining % 3600000) / 60000)).padStart(2, '0'),
          String(Math.floor((remaining % 60000) / 1000)).padStart(2, '0'),
        ].join(':')
      : null;

  const hijri = new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG-u-ca-islamic-umalqura-nu-latn' : 'en-GB-u-ca-islamic-umalqura-nu-latn', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1.5 text-xs font-medium text-accent-ink">
          <MapPin className="size-3.5" aria-hidden />
          {LEGACY_PLACE_LABELS.has(place.label) ? (locale === 'ar' ? 'موقعك الحالي' : 'Your location') : place.label}
        </span>
        <span className="rounded-full bg-card px-3 py-1.5 text-xs text-muted-foreground">{hijri}</span>
      </div>

      <Card>
        <CardContent className="flex flex-col items-center gap-1 px-3 pb-4 pt-6">
          <span className="text-xs text-muted-foreground">{labels.next}</span>
          <span className="text-2xl font-semibold text-accent-ink">
            {nextPrayer ? (
              `${nextPrayer.label}${nextPrayer.tomorrow ? ` · ${labels.tomorrow}` : ''}`
            ) : times === null ? (
              <Skeleton className="inline-block h-7 w-24 align-middle" />
            ) : (
              '—'
            )}
          </span>
          <span className="numerals-ltr text-[44px] font-bold leading-tight tabular-nums tracking-tight sm:text-5xl">
            {countdown ?? <span className="inline-block h-10 w-40 animate-pulse rounded-lg bg-muted align-middle" />}
          </span>

          <ul className="mt-4 grid w-full grid-cols-6 gap-1">
            {PRAYERS.map((prayer) => {
              const time = times?.[prayer.key];
              const isNext = nextPrayer?.key === prayer.key;
              return (
                <li key={prayer.key} className="min-w-0">
                  <div
                    className={cn(
                      'flex h-full flex-col items-center gap-1 rounded-xl px-1 py-2 text-center',
                      isNext ? 'bg-accent text-accent-foreground' : 'bg-muted/60 text-muted-foreground',
                    )}
                  >
                    <span className="truncate text-[10px] leading-none sm:text-xs">{prayer.label}</span>
                    {time ? (
                      <span className={cn('numerals-ltr text-xs tabular-nums sm:text-xs', isNext ? 'font-semibold' : '')}>
                        {formatTime(time, place.timezone)}
                      </span>
                    ) : (
                      <Skeleton className="h-3 w-8" />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>

      {night ? (
        <Card>
          <CardContent className="flex flex-col gap-3 pt-5">
            <span className="text-sm font-medium">{labels.night}</span>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-0.5 rounded-xl bg-muted/60 p-3">
                <span className="text-xs text-muted-foreground">{labels.midnight}</span>
                <span className="numerals-ltr text-lg font-semibold tabular-nums">
                  {formatTime(night.middle, place.timezone)}
                </span>
              </div>
              <div className="flex flex-col gap-0.5 rounded-xl bg-accent/12 p-3">
                <span className="text-xs text-accent-ink">{labels.lastThird}</span>
                <span className="numerals-ltr text-lg font-semibold tabular-nums text-accent-ink">
                  {formatTime(night.lastThird, place.timezone)}
                </span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {labels.nightLength}:{' '}
              <span className="numerals-ltr tabular-nums">
                {night.hours}:{String(night.minutes).padStart(2, '0')}
              </span>
            </p>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardContent className="flex flex-col gap-4 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="size-4" aria-hidden />
              <span className="numerals-ltr">
                {place.lat.toFixed(3)}, {place.lon.toFixed(3)}
              </span>
            </span>
            <Button variant="outline" size="sm" onClick={useMyLocation} disabled={locating}>
              {locating ? <Loader2 className="animate-spin" /> : <Compass />}
              {labels.useLocation}
            </Button>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="city" className="text-sm text-muted-foreground">
              {labels.chooseCity}
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute inset-y-0 end-3 my-auto size-4 text-muted-foreground" />
              <input
                id="city"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={labels.cityPlaceholder}
                className="h-10 w-full rounded-xl border border-border bg-background pe-9 ps-3 text-sm outline-none focus-visible:border-ring"
              />
            </div>
            {results && results.length > 0 ? (
              <ul className="max-h-56 overflow-auto rounded-xl border border-border bg-card text-sm">
                {results.map((city) => (
                  <li key={city.id}>
                    <button
                      type="button"
                      onClick={() =>
                        choosePlace({
                          lat: city.lat,
                          lon: city.lon,
                          label: locale === 'ar' && city.name_ar ? city.name_ar : city.name,
                          timezone: city.timezone,
                        })
                      }
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-start hover:bg-muted"
                    >
                      <span>{locale === 'ar' && city.name_ar ? city.name_ar : city.name}</span>
                      <span className="text-xs text-muted-foreground numerals-ltr">
                        {city.country} · {city.timezone}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {results && results.length === 0 ? (
              <p className="text-xs text-muted-foreground">{labels.noCity}</p>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{labels.method}</span>
              <select
                value={method}
                onChange={(event) => {
                  setMethod(event.target.value);
                  writeMethod(event.target.value);
                  persist({ method: event.target.value, madhab, place });
                }}
                className="h-10 rounded-xl border border-border bg-background px-3 text-sm outline-none focus-visible:border-ring"
              >
                {PRAYER_METHODS.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.nameAr}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{labels.madhab}</span>
              <select
                value={madhab}
                onChange={(event) => {
                  const next = event.target.value as 'shafi' | 'hanafi';
                  setMadhab(next);
                  writeMadhab(next);
                  persist({ method, madhab: next, place });
                }}
                className="h-10 rounded-xl border border-border bg-background px-3 text-sm outline-none focus-visible:border-ring"
              >
                <option value="shafi">{labels.shafi}</option>
                <option value="hanafi">{labels.hanafi}</option>
              </select>
            </label>
          </div>
          <p className="text-xs text-muted-foreground">
            {account ? labels.accountSaved : labels.deviceSaved}
          </p>
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
        </CardContent>
      </Card>

    </div>
  );
}
