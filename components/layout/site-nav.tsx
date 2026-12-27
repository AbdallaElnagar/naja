'use client';
import Link from 'next/link';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import type { Locale } from '@/lib/i18n-shared';

type Item = { href: string; label: string };

export function SiteNav({ items, locale }: { items: Item[]; locale: Locale }) {
  const pathname = usePathname();

  return (
    <nav className="flex items-center gap-0.5 text-sm" aria-label={locale === 'ar' ? 'التنقل' : 'Navigation'}>
      {items.map((item) => {
        const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'rounded-xl px-2.5 py-2 transition-colors duration-150',
              active
                ? 'bg-muted font-medium text-foreground'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
