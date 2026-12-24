'use client';

import * as React from 'react';

/**
 * One place for "where am I" and "how do I calculate".
 *
 * Every screen used to read localStorage on its own and keep the answer in its
 * own state, so the home screen and the prayer-times screen could show two
 * different cities at the same moment, and two different times by a minute.
 *
 * Rules:
 *  - A place the user picked by hand wins and stays until they change it.
 *  - The GPS position is only used when nothing was picked, and it is written
 *    to the same key, so every screen follows it.
 *  - Writes broadcast an event, so open screens update together.
 */

export type Place = {
  lat: number;
  lon: number;
  label?: string;
  timezone?: string;
  /** How this place was chosen. A city the user picked outranks a GPS fix. */
  source?: 'city' | 'gps';
};

export type Madhab = 'shafi' | 'hanafi';

const PLACE_KEY = 'naja-place';
const METHOD_KEY = 'naja-method';
const MADHAB_KEY = 'naja-madhab';
const EVENT = 'naja:place';

/** Saved UI strings from older builds must never be printed as a city name. */
const LEGACY_LABELS = new Set(['موقفي الحالي', 'موقعي الحالي', 'My location', 'Current location']);

function clean(place: Place): Place {
  const label = place.label && !LEGACY_LABELS.has(place.label) ? place.label : undefined;
  return { ...place, label };
}

export function readPlace(): Place | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PLACE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Place>;
    if (typeof parsed.lat !== 'number' || typeof parsed.lon !== 'number') return null;
    return clean({
      lat: parsed.lat,
      lon: parsed.lon,
      label: parsed.label,
      timezone: parsed.timezone,
      source: parsed.source,
    });
  } catch {
    return null;
  }
}

export function writePlace(place: Place | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (place) window.localStorage.setItem(PLACE_KEY, JSON.stringify(clean(place)));
    else window.localStorage.removeItem(PLACE_KEY);
  } catch {
    /* storage can be unavailable */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function readMethod(): string {
  if (typeof window === 'undefined') return 'Egyptian';
  try {
    return window.localStorage.getItem(METHOD_KEY) ?? 'Egyptian';
  } catch {
    return 'Egyptian';
  }
}

export function writeMethod(method: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(METHOD_KEY, method);
  } catch {
    /* storage can be unavailable */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function readMadhab(): Madhab {
  if (typeof window === 'undefined') return 'shafi';
  try {
    return window.localStorage.getItem(MADHAB_KEY) === 'hanafi' ? 'hanafi' : 'shafi';
  } catch {
    return 'shafi';
  }
}

export function writeMadhab(madhab: Madhab): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MADHAB_KEY, madhab);
  } catch {
    /* storage can be unavailable */
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Fires on any place or calculation change, from this tab or another one. */
export function subscribePlace(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === PLACE_KEY || event.key === METHOD_KEY || event.key === MADHAB_KEY) listener();
  };
  window.addEventListener(EVENT, listener);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener('storage', onStorage);
  };
}

/** The place every screen should be showing right now. */
export function usePlace(): Place | null {
  const [place, setPlace] = React.useState<Place | null>(null);
  React.useEffect(() => {
    const sync = () => setPlace(readPlace());
    sync();
    return subscribePlace(sync);
  }, []);
  return place;
}

/** The calculation settings every screen should be using right now. */
export function usePrayerSettings(): { method: string; madhab: Madhab } {
  const [settings, setSettings] = React.useState<{ method: string; madhab: Madhab }>({ method: 'Egyptian', madhab: 'shafi' });
  React.useEffect(() => {
    const sync = () => setSettings({ method: readMethod(), madhab: readMadhab() });
    sync();
    return subscribePlace(sync);
  }, []);
  return settings;
}
