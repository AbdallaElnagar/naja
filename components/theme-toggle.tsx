'use client';

import * as React from 'react';
import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ThemeToggle({ label }: { label?: string }) {
  const [theme, setTheme] = React.useState<'light' | 'dark'>('light');

  React.useEffect(() => {
    const stored = window.localStorage.getItem('naja-theme');
    // Same rule as the init script in the layout: light when chosen, otherwise dark,
    // and 'auto' follows the system.
    const isDark =
      stored === 'light'
        ? false
        : stored === 'auto'
          ? window.matchMedia('(prefers-color-scheme: dark)').matches
          : true;
    setTheme(isDark ? 'dark' : 'light');
  }, []);

  function toggle() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.classList.toggle('dark', next === 'dark');
    window.localStorage.setItem('naja-theme', next);
    document.cookie = `naja-theme=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.style.colorScheme = next;
  }

  return (
    <Button variant="ghost" size="icon" onClick={toggle} aria-label={label ?? 'Toggle dark mode'}>
      {theme === 'dark' ? <Sun /> : <Moon />}
    </Button>
  );
}
