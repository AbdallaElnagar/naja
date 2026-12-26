'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';

/**
 * Keeps the chosen theme on every route. The class is server-rendered from the
 * cookie and set before paint by the init script, but a client navigation can
 * reconcile <html> attributes and drop it — the prayer-times tab was reported
 * flipping to light. Re-applying on each pathname change makes the selected
 * theme survive every tab.
 */
export function applyStoredTheme() {
  try {
    const stored = window.localStorage.getItem('naja-theme');
    const dark =
      stored === 'light'
        ? false
        : stored === 'auto'
          ? window.matchMedia('(prefers-color-scheme: dark)').matches
          : true;
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    // Mirror to a cookie so the server renders the same theme next navigation.
    document.cookie = `naja-theme=${stored === 'light' || stored === 'auto' ? stored : 'dark'}; path=/; max-age=31536000; samesite=lax`;
  } catch {
    /* storage unavailable: keep whatever the server rendered */
  }
}

export function ThemeKeeper() {
  const pathname = usePathname();
  React.useEffect(() => {
    applyStoredTheme();
  }, [pathname]);
  return null;
}
