import { cookies } from 'next/headers';
import type { Locale } from './i18n-shared';

export * from './i18n-shared';

export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  return store.get('naja-locale')?.value === 'en' ? 'en' : 'ar';
}

export function direction(locale: Locale): 'rtl' | 'ltr' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

/** Locale-aware number formatting; times stay Latin per the design tokens. */
export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-US').format(value);
}
