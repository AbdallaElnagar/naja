'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Languages } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LOCALE_COOKIE, type Locale } from '@/lib/i18n-shared';

export function LocaleToggle({ locale, label }: { locale: Locale; label: string }) {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);

  function toggle() {
    const next: Locale = locale === 'ar' ? 'en' : 'ar';
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    setPending(true);
    router.refresh();
    window.setTimeout(() => setPending(false), 600);
  }

  return (
    <Button variant="ghost" size="sm" className="min-w-11" onClick={toggle} disabled={pending} aria-label={label}>
      <Languages />
      <span className="hidden sm:inline">{label}</span>
    </Button>
  );
}
