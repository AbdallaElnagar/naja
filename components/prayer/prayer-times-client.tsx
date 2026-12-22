'use client';

import * as React from 'react';
import { Compass, Loader2, MapPin, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PRAYER_METHODS, DEFAULT_METHOD_KEY } from '@/lib/prayer-methods.generated';

type City = { id: number; name: string; name_ar?: string; country: string; lat: number; lon: number; timezone: string };
type Place = { lat: number; lon: number; label: string; timezone?: string };

const DEFAULT_PLACE: Place = { lat: 30.0444, lon: 31.2357, label: 'القاهرة', timezone: 'Africa/Cairo' };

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
  const parts = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: timezone,
  }).formatToParts(date);
  const hour = parts.find((p) => p.type === 'hour')?.value ?? '';
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '';
  const period = parts.find((p) => p.type === 'dayPeriod')?.value === 'PM' ? 'م' : 'ص';
  return { time: `${hour}:${minute}`, period };
}

export type PrayerLabels = {
  useLocation: string; chooseCity: string; cityPlaceholder: string; method: string; madhab: string;
  shafi: string; hanafi: string; loading: string; note: string; next: string; localNote: string;
  accountSaved: string; deviceSaved: string;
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
    if (account) return;
    const saved = window.localStorage.getItem('naja-place');
    if (saved) {
      try {
        setPlace(JSON.parse(saved) as Place);
      } catch {
        /* ignore a corrupt value */
      }
    }
    const savedMethod = window.localStorage.getItem('naja-method');
    if (savedMethod && PRAYER_METHODS.some((m) => m.key === savedMethod)) setMethod(savedMethod);
  }, [account]);

  // Always send the complete state: the row is one record, and a partial write
  // would be a chance to lose the other fields.
  const persist = React.useCallback(
    (next: { method: string; madhab: 'shafi' | 'hanafi'; place: Place }) => {
      if (!account) return;
      fetch('/api/me/prayer-preferences', {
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
      setTimes(map);
      setNow(new Date());
      setError(null);
    })().catch((e) => setError(String(e?.message ?? e)));
    return () => {
      cancelled = true;
    };
  }, [place, method, madhab]);

  React.useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  React.useEffect(() => {
    if (query.trim().length < 2) {
      setResults(null);
      return;
    }
    const controller = new AbortController();
    const handle = setTimeout(async () => {
      try {
        const response = await fetch(`/api/cities?q=${encodeURIComponent(query)}`, { signal: controller.signal });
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
    setPlace(next);
    window.localStorage.setItem('naja-place', JSON.stringify(next));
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
      if (time && time.getTime() > now.getTime()) return { ...prayer, time };
    }
    return null;
  }, [times, now]);

  const remaining = nextPrayer && now ? nextPrayer.time.getTime() - now.getTime() : 0;
  const remainingText =
    remaining > 0
      ? `${Math.floor(remaining / 3600000)}:${String(Math.floor((remaining % 3600000) / 60000)).padStart(2, '0')}`
      : null;

  const hijri = new Intl.DateTimeFormat('ar-EG-u-ca-islamic-umalqura', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent className="flex flex-col gap-4 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <MapPin className="size-4 text-muted-foreground" />
              <span className="font-medium">{place.label}</span>
              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                {account ? labels.accountSaved : labels.deviceSaved}
              </span>
              <span className="text-xs text-muted-foreground numerals-ltr">
                {place.lat.toFixed(3)}, {place.lon.toFixed(3)}
              </span>
            </div>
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
                className="h-10 w-full rounded-md border border-border bg-background pe-9 ps-3 text-sm outline-none focus-visible:border-ring"
              />
            </div>
            {results && results.length > 0 ? (
              <ul className="max-h-56 overflow-auto rounded-md border border-border bg-card text-sm">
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
              <p className="text-xs text-muted-foreground">مفيش نتائج. جرّب اسم تاني.</p>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-muted-foreground">{labels.method}</span>
              <select
                value={method}
                onChange={(event) => {
                  setMethod(event.target.value);
                  window.localStorage.setItem('naja-method', event.target.value);
                  persist({ method: event.target.value, madhab, place });
                }}
                className="h-10 rounded-md border border-border bg-background px-3 text-sm outline-none focus-visible:border-ring"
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
                  persist({ method, madhab: next, place });
                }}
                className="h-10 rounded-md border border-border bg-background px-3 text-sm outline-none focus-visible:border-ring"
              >
                <option value="shafi">{labels.shafi}</option>
                <option value="hanafi">{labels.hanafi}</option>
              </select>
            </label>
          </div>
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm text-muted-foreground">{hijri}</p>
              <p className="text-xs text-muted-foreground">{labels.localNote}</p>
            </div>
            {nextPrayer && remainingText ? (
              <Badge variant="accent">
                {nextPrayer.label} · <span className="numerals-ltr">{remainingText}</span>
              </Badge>
            ) : null}
          </div>
          {times ? (
            <ul className="divide-y divide-border">
              {PRAYERS.map((prayer) => {
                const time = times[prayer.key];
                const isNext = nextPrayer?.key === prayer.key;
                return (
                  <li
                    key={prayer.key}
                    className={`flex items-center justify-between py-3 ${isNext ? 'text-foreground' : 'text-muted-foreground'}`}
                  >
                    <span className={isNext ? 'font-semibold' : ''}>{prayer.label}</span>
                    <span className={`flex items-baseline gap-1 ${isNext ? 'font-semibold' : ''}`}>
                      <span className="numerals-ltr tabular-nums">
                        {time ? formatTime(time, place.timezone).time : '—'}
                      </span>
                      <span className="text-xs">{time ? formatTime(time, place.timezone).period : ''}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">{labels.loading}</p>
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">{labels.note}</p>
    </div>
  );
}
