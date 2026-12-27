'use client';
import Link from 'next/link';

import * as React from 'react';
import { applyStoredTheme } from '@/components/theme-keeper';

/** Themed error screen: a failure must never flip the app to a white page. */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  React.useEffect(() => {
    applyStoredTheme();
  }, []);
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <h1 className="text-title font-semibold">حدث خطأ</h1>
      <p className="max-w-sm text-sm leading-7 text-muted-foreground">
        تعذّر تحميل هذه الصفحة. بياناتك محفوظة، جرّب مرة أخرى.
      </p>
      <button
        type="button"
        onClick={reset}
        className="rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground"
      >
        حاول مرة أخرى
      </button>
      <Link href="/" className="text-sm text-accent-ink underline">
        العودة للرئيسية
      </Link>
    </div>
  );
}
