'use client';
import Link from 'next/link';
import { readPlace, writePlace, subscribePlace } from '@/lib/place-store';

import * as React from 'react';
import { Compass, Loader2, MapPin, Navigation } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

type Place = { lat: number; lon: number; label: string };

const DEFAULT_PLACE: Place = { lat: 30.0444, lon: 31.2357, label: 'القاهرة' };

export type QiblaLabels = {
  useLocation: string; changeCity: string; start: string; bearingLabel: string; hint: string;
  running: string; unavailable: string; note: string;
};

export function QiblaClient({ labels }: { labels: QiblaLabels }) {
  const [place, setPlace] = React.useState<Place>(DEFAULT_PLACE);
  const [bearing, setBearing] = React.useState<number | null>(null);
  const [heading, setHeading] = React.useState<number | null>(null);
  const [sensorState, setSensorState] = React.useState<'idle' | 'on' | 'unavailable'>('idle');
  const [error, setError] = React.useState<string | null>(null);
  const [locating, setLocating] = React.useState(false);

  React.useEffect(() => {
    const saved = readPlace();
    if (saved) setPlace({ lat: saved.lat, lon: saved.lon, label: saved.label ?? '' });
    // Follow a change made on another screen instead of keeping a stale copy.
    return subscribePlace(() => {
      const next = readPlace();
      if (next) setPlace({ lat: next.lat, lon: next.lon, label: next.label ?? '' });
    });
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      const { Qibla, Coordinates } = await import('adhan');
      if (cancelled) return;
      setBearing(Qibla(new Coordinates(place.lat, place.lon)));
    })();
    return () => {
      cancelled = true;
    };
  }, [place]);

  function startCompass() {
    const handler = (event: DeviceOrientationEvent & { webkitCompassHeading?: number }) => {
      const value =
        typeof event.webkitCompassHeading === 'number'
          ? event.webkitCompassHeading
          : event.alpha !== null && event.alpha !== undefined
            ? 360 - event.alpha
            : null;
      if (value !== null) {
        setHeading(value);
        setSensorState('on');
      }
    };

    const requestPermission = (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> })
      .requestPermission;

    if (typeof requestPermission === 'function') {
      requestPermission()
        .then((result) => {
          if (result === 'granted') {
            window.addEventListener('deviceorientationabsolute', handler as EventListener, true);
            window.addEventListener('deviceorientation', handler as EventListener, true);
          } else {
            setSensorState('unavailable');
          }
        })
        .catch(() => setSensorState('unavailable'));
      return;
    }

    if ('DeviceOrientationEvent' in window) {
      window.addEventListener('deviceorientationabsolute', handler as EventListener, true);
      window.addEventListener('deviceorientation', handler as EventListener, true);
      window.setTimeout(() => {
        setSensorState((current) => (current === 'on' ? current : 'unavailable'));
      }, 2500);
    } else {
      setSensorState('unavailable');
    }
  }

  function useMyLocation() {
    if (!('geolocation' in navigator)) {
      setError('المتصفح لا يدعم تحديد الموقع.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        const next = {
          lat: Number(position.coords.latitude.toFixed(5)),
          lon: Number(position.coords.longitude.toFixed(5)),
          label: 'موقعي الحالي',
          source: 'gps' as const,
        };
        setPlace(next);
        writePlace(next);
      },
      () => {
        setLocating(false);
        setError('تعذّر تحديد الموقع. القبلة معروضة لإحداثيات المدينة المحفوظة.');
      },
      { timeout: 10000, maximumAge: 600000 },
    );
  }

  const rotation = bearing === null ? 0 : bearing;
  const needleRotation = bearing === null ? 0 : bearing - (heading ?? 0);

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent className="flex flex-col gap-4 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <MapPin className="size-4 text-muted-foreground" />
              <span className="font-medium">{place.label}</span>
              <span className="text-xs text-muted-foreground numerals-ltr">
                {place.lat.toFixed(3)}, {place.lon.toFixed(3)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/prayer-times"
                className="text-xs text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground"
              >
                {labels.changeCity}
              </Link>
              <Button variant="outline" size="sm" onClick={useMyLocation} disabled={locating}>
                {locating ? <Loader2 className="animate-spin" /> : <Navigation />}
                {labels.useLocation}
              </Button>
            </div>
          </div>

          <div className="relative mx-auto mt-2 grid size-72 place-items-center rounded-full border border-border bg-card">
            <div className="absolute inset-0 grid place-items-center">
              <div className="size-64 rounded-full border border-dashed border-border/70" />
            </div>
            {/* physical compass: the dial rotates with the device, never mirrored for RTL */}
            <div
              className="absolute inset-0 transition-transform duration-200 ease-calm"
              style={{ transform: `rotate(${heading === null ? 0 : -heading}deg)` }}
            >
              {['ش', 'ق', 'ج', 'غ'].map((label, index) => {
                const angle = index * 90;
                return (
                  <span
                    key={label}
                    className="absolute left-1/2 top-1/2 text-xs text-muted-foreground"
                    style={{
                      transform: `translate(-50%, -50%) rotate(${angle}deg) translateY(-6.2rem) rotate(${-angle}deg)`,
                    }}
                  >
                    {label}
                  </span>
                );
              })}
            </div>
            <div
              className="absolute inset-0 grid place-items-center transition-transform duration-200 ease-calm"
              style={{ transform: `rotate(${needleRotation}deg)` }}
            >
              <div className="flex flex-col items-center" style={{ transform: 'translateY(-4.5rem)' }}>
                <span className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground">
                  <Compass className="size-5" />
                </span>
              </div>
            </div>
            <div className="z-10 text-center">
              <p className="text-3xl font-semibold numerals-ltr">
                {bearing === null ? '—' : `${bearing.toFixed(0)}°`}
              </p>
              <p className="text-xs text-muted-foreground">{labels.bearingLabel}</p>
            </div>
          </div>

          {sensorState !== 'on' ? (
            <div className="flex flex-col items-center gap-2">
              <Button variant="secondary" size="sm" onClick={startCompass}>
                <Compass />
                {labels.start}
              </Button>
              <p className="max-w-md text-center text-xs text-muted-foreground">{labels.hint}</p>
            </div>
          ) : (
            <p className="text-center text-xs text-muted-foreground">{labels.running}</p>
          )}
          {sensorState === 'unavailable' ? (
            <p className="text-center text-xs text-destructive">{labels.unavailable}</p>
          ) : null}
          {error ? <p className="text-center text-xs text-destructive">{error}</p> : null}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">{labels.note}</p>
    </div>
  );
}
