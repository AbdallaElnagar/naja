'use client';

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
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-between px-2">
        {TABS.map((tab) => {
          const active = tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <li key={tab.href} className="flex-1">
              <a
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center gap-1 py-2 text-[10px] transition-colors duration-150',
                  active ? 'text-primary' : 'text-muted-foreground',
                )}
              >
                <Icon className="size-5" strokeWidth={active ? 2.4 : 1.8} />
                {locale === 'ar' ? tab.ar : tab.en}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
