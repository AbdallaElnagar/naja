'use client';

import * as React from 'react';
import { apiUrl } from '@/lib/api-url';

type Mode = 'loading' | 'account' | 'device';
type Store = {
  mode: Mode;
  done: Set<string>;
  setDone: (itemId: string, value: boolean) => void;
  reset: (ids: string[]) => void;
};

const Ctx = React.createContext<Store>({ mode: 'loading', done: new Set(), setDone: () => {}, reset: () => {} });
const PREFIX = 'naja-azkar-';

export function localDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/**
 * One source of truth for "what did I finish today", shared by the category list
 * and the reader. Signed in it is `public.azkar_progress` (RLS: own rows); signed
 * out it is the device, keyed by the local date so it resets at midnight.
 */
export function AzkarStoreProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = React.useState<Mode>('loading');
  const [done, setDoneState] = React.useState<Set<string>>(new Set());
  const date = React.useMemo(localDate, []);

  React.useEffect(() => {
    let cancelled = false;
    const readLocal = () => {
      try {
        const raw = window.localStorage.getItem(PREFIX + date);
        return new Set<string>(raw ? (JSON.parse(raw) as string[]) : []);
      } catch {
        return new Set<string>();
      }
    };
    fetch(apiUrl('/api/me/azkar'), { cache: 'no-store' })
      .then((response) => response.json())
      .then((data: { ok?: boolean; supported?: boolean; done?: string[] }) => {
        if (cancelled) return;
        if (data?.ok && data.supported) {
          setMode('account');
          setDoneState(new Set(data.done ?? []));
        } else {
          setMode('device');
          setDoneState(readLocal());
        }
      })
      .catch(() => {
        if (cancelled) return;
        setMode('device');
        setDoneState(readLocal());
      });
    return () => {
      cancelled = true;
    };
  }, [date]);

  const setDone = React.useCallback(
    (itemId: string, value: boolean) => {
      setDoneState((previous) => {
        const next = new Set(previous);
        if (value) next.add(itemId);
        else next.delete(itemId);
        if (mode === 'account') {
          fetch(apiUrl('/api/me/azkar'), {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ itemId, done: value }),
          }).catch(() => {});
        } else {
          try {
            window.localStorage.setItem(PREFIX + date, JSON.stringify([...next]));
          } catch {
            /* ignore */
          }
        }
        return next;
      });
    },
    [date, mode],
  );

  const reset = React.useCallback(
    (ids: string[]) => {
      // Only this category starts over: other categories finished today stay
      // finished, on the device exactly as on the account. Clearing the
      // whole day locally wiped every category's progress.
      const clearing = new Set(ids);
      setDoneState((previous) => {
        const next = new Set([...previous].filter((id) => !clearing.has(id)));
        if (mode !== 'account') {
          try {
            if (next.size) window.localStorage.setItem(PREFIX + date, JSON.stringify([...next]));
            else window.localStorage.removeItem(PREFIX + date);
          } catch {
            /* ignore */
          }
        }
        return next;
      });
      if (mode === 'account') {
        for (const id of ids) {
          fetch(apiUrl('/api/me/azkar'), {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ itemId: id, done: false }),
          }).catch(() => {});
        }
      }
    },
    [date, mode],
  );

  const value = React.useMemo(() => ({ mode, done, setDone, reset }), [mode, done, setDone, reset]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAzkarStore(): Store {
  return React.useContext(Ctx);
}
