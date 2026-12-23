import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { Settings } from 'lucide-react';
import { APP_VERSION } from '@/lib/version';
import { ThemeToggle } from '@/components/theme-toggle';
import { SiteNav } from '@/components/layout/site-nav';
import { BottomTabs } from '@/components/layout/bottom-tabs';
import { LocaleToggle } from '@/components/layout/locale-toggle';
import { PwaProvider } from '@/components/pwa/pwa-provider';
import { Logo } from '@/components/layout/logo';
import { dict, direction, getLocale } from '@/lib/i18n';

const plexArabic = localFont({
  src: [
    { path: './fonts/IBMPlexSansArabic-Regular.ttf', weight: '400', style: 'normal' },
    { path: './fonts/IBMPlexSansArabic-SemiBold.ttf', weight: '600', style: 'normal' },
  ],
  variable: '--font-plex-arabic',
  display: 'swap',
});

const amiriQuran = localFont({
  src: [{ path: './fonts/AmiriQuran-Regular.ttf', weight: '400', style: 'normal' }],
  variable: '--font-amiri-quran',
  display: 'swap',
  preload: true,
});

export const metadata: Metadata = {
  title: { default: 'نَجا', template: '%s | نَجا' },
  description: 'منصة إسلامية مجانية: القرآن الكريم والترجمات والأذكار ومواقيت الصلاة.',
  manifest: '/manifest.webmanifest',
  applicationName: 'نَجا',
  appleWebApp: { capable: true, title: 'نَجا', statusBarStyle: 'black-translucent' },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: ['/icons/favicon.png'],
  },
};

// The installed app and the splash screen take these two colours.
export const viewport: Viewport = {
  themeColor: '#0c1a15',
  colorScheme: 'dark light',
  width: 'device-width',
  initialScale: 1,
};

// Dark is the default look; the switch keeps light one tap away and the choice
// is remembered per device. Both themes come from the same tokens, so no page
// has a light and a dark copy.
const scaleInit = `
try {
  var step = localStorage.getItem('naja-text-scale');
  if (step && step !== '100') document.documentElement.style.fontSize = step + '%';
} catch (e) {}
`;

const themeInit = `
try {
  var stored = localStorage.getItem('naja-theme');
  var dark = stored === 'light' ? false : stored === 'auto' ? window.matchMedia('(prefers-color-scheme: dark)').matches : true;
  if (dark) document.documentElement.classList.add('dark');
} catch (e) {}
`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const t = dict(locale);

  const items = [
    { href: '/', label: t['nav.home'] },
    { href: '/quran', label: t['nav.quran'] },
    { href: '/azkar', label: t['nav.azkar'] },
    { href: '/prayer-times', label: t['nav.prayer'] },
    { href: '/qibla', label: t['nav.qibla'] },
    { href: '/licenses', label: t['nav.sources'] },
    { href: '/bookmarks', label: t['nav.bookmarks'] },
    { href: '/account', label: t['nav.account'] },
  ];

  return (
    <html
      lang={locale}
      dir={direction(locale)}
      className={`${plexArabic.variable} ${amiriQuran.variable}`}
      suppressHydrationWarning
      style={{ colorScheme: 'dark light' }}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
        <script dangerouslySetInnerHTML={{ __html: scaleInit }} />
      </head>
      <body className="min-h-dvh antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          {locale === 'ar' ? 'تخطَّ إلى المحتوى' : 'Skip to content'}
        </a>
        <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur">
          <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-2 px-4">
            <a href="/" className="flex shrink-0 items-center gap-2.5">
              <Logo size={36} className="text-accent-ink" />
              <span className="text-lg font-semibold tracking-tight">نَجا</span>
            </a>
            <div className="flex min-w-0 items-center gap-1">
              <div className="hidden md:block">
                <SiteNav items={items} locale={locale} />
              </div>
              <LocaleToggle locale={locale} label={t['nav.switchLanguage']} />
              <ThemeToggle label={t['nav.toggleTheme']} />
              <a
                href="/settings"
                aria-label={locale === 'ar' ? 'الإعدادات' : 'Settings'}
                className="grid size-9 shrink-0 place-items-center rounded-xl text-muted-foreground hover:text-foreground"
              >
                <Settings className="size-4" />
              </a>
            </div>
          </div>
        </header>
        <PwaProvider
          labels={{
            offline: locale === 'ar' ? 'أنت بدون إنترنت' : 'You are offline',
            download: locale === 'ar' ? 'نزّل القرآن والأذكار للجهاز' : 'Download the Quran and azkar',
            downloading: locale === 'ar' ? 'بينزّل للاستخدام بدون إنترنت' : 'Storing for offline use',
            ready: locale === 'ar' ? 'القرآن والأذكار محفوظين على جهازك' : 'The Quran and azkar are stored on this device',
            note:
              locale === 'ar'
                ? 'كل حاجة محفوظة على جهازك — التنقّل والنص شغالين.'
                : 'Everything is stored on your device — navigation and text keep working.',
            update: locale === 'ar' ? 'فيه تحديث جديد جاهز' : 'A new version is ready',
            reload: locale === 'ar' ? 'إعادة تحميل' : 'Reload',
          }}
        />
        <main id="main" className="mx-auto w-full max-w-5xl overflow-x-clip px-4 pb-28 pt-5 md:pb-10 md:pt-8">
          {children}
        </main>
        <footer className="mx-auto flex w-full max-w-5xl items-center justify-center gap-2 px-4 pb-24 pt-4 text-xs text-muted-foreground md:pb-10">
          <span>نَجا</span>
          <span aria-hidden>·</span>
          <span className="numerals-ltr">© {new Date().getFullYear()}</span>
          <span aria-hidden>·</span>
          <span className="numerals-ltr">{APP_VERSION}</span>
        </footer>
        <BottomTabs locale={locale} />
      </body>
    </html>
  );
}
