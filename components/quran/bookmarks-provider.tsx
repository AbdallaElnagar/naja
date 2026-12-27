'use client';

import * as React from 'react';
import { apiUrl } from '@/lib/api-url';

type BookmarkState = {
  signedIn: boolean | null;
  saved: Set<string>;
  ready: boolean;
  toggle: (entityType: string, entityId: string) => Promise<void>;
};

const BookmarksContext = React.createContext<BookmarkState>({
  signedIn: null,
  saved: new Set(),
  ready: false,
  toggle: async () => {},
});

/**
 * One fetch of the visitor's bookmark state per page, shared with every verse
 * button. The surah pages are prerendered, so this is the only place that talks
 * to the account — and only after hydration.
 */
export function BookmarksProvider({ children }: { children: React.ReactNode }) {
  const [signedIn, setSignedIn] = React.useState<boolean | null>(null);
  const [saved, setSaved] = React.useState<Set<string>>(new Set());
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    fetch(apiUrl('/api/me/state'), { cache: 'no-store' })
      .then((response) => response.json())
      .then((data: { signedIn?: boolean; bookmarks?: { entityType: string; entityId: string }[] }) => {
        if (cancelled) return;
        setSignedIn(Boolean(data?.signedIn));
        setSaved(new Set((data?.bookmarks ?? []).filter((b) => b.entityType === 'ayah').map((b) => b.entityId)));
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          setSignedIn(false);
          setReady(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const toggle = React.useCallback(
    async (entityType: string, entityId: string) => {
      if (!signedIn) return;
      const has = saved.has(entityId);
      setSaved((previous) => {
        const next = new Set(previous);
        if (has) next.delete(entityId);
        else next.add(entityId);
        return next;
      });
      try {
        const response = await fetch(apiUrl('/api/me/bookmarks'), {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ entityType, entityId, action: has ? 'remove' : 'add' }),
        });
        if (!response.ok) throw new Error('request failed');
      } catch {
        setSaved((previous) => {
          const next = new Set(previous);
          if (has) next.add(entityId);
          else next.delete(entityId);
          return next;
        });
      }
    },
    [saved, signedIn],
  );

  const value = React.useMemo<BookmarkState>(
    () => ({ signedIn, saved, ready, toggle }),
    [signedIn, saved, ready, toggle],
  );

  return <BookmarksContext.Provider value={value}>{children}</BookmarksContext.Provider>;
}

export function useBookmarks(): BookmarkState {
  return React.useContext(BookmarksContext);
}
