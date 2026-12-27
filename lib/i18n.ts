import { cookies } from 'next/headers';
import type { Locale } from './i18n-shared';

export * from './i18n-shared';

export async function getLocale(): Promise<Locale> {
  if (process.env.NEXT_PUBLIC_NAJA_STATIC === '1') return 'ar';
  const store = await cookies();
  return store.get('naja-locale')?.value === 'en' ? 'en' : 'ar';
}

export function direction(locale: Locale): 'rtl' | 'ltr' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

/** Numbers are always Latin digits in both locales (Arabic-Indic 5 reads as 0 at body size). */
export function formatNumber(value: number, _locale?: Locale): string {
  return new Intl.NumberFormat('en-US').format(value);
}
