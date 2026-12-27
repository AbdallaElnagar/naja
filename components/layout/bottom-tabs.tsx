'use client';
import Link from 'next/link';

import { BookOpen, Bookmark, Home, Settings, Sparkles } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const TABS = [
  { href: '/', ar: 'الرئيسية', en: 'Home', icon: Home },
  { href: '/quran', ar: 'القرآن', en: 'Quran', icon: BookOpen },
  { href: '/azkar', ar: 'الأذكار', en: 'Azkar', icon: Sparkles },
  { href: '/bookmarks', ar: 'المحفوظات', en: 'Saved', icon: Bookmark },
  { href: '/settings', ar: 'الإعدادات', en: 'Settings', icon: Settings },
] as const;

export function BottomTabs({ locale }: { locale: 'ar' | 'en' }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label={locale === 'ar' ? 'التنقل السفلي' : 'Primary'}
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 rounded-[1.75rem] border border-border/80 bg-card/92 shadow-card backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-between gap-1 p-1.5">
        {TABS.map((tab) => {
          const active = tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center gap-0.5 rounded-3xl px-1 py-2 text-[11px] font-medium transition-all duration-150 active:scale-95',
                  active ? 'bg-primary/14 text-primary' : 'text-muted-foreground',
                )}
              >
                <Icon className="size-5" strokeWidth={active ? 2.4 : 1.8} />
                {locale === 'ar' ? tab.ar : tab.en}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
