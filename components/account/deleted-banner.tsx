'use client';

import * as React from 'react';
import { CheckCircle2 } from 'lucide-react';

/** Shown after a successful in-app deletion redirects here with ?deleted=1. */
export function DeletedBanner({ text }: { text: string }) {
  const [show, setShow] = React.useState(false);
  React.useEffect(() => {
    setShow(new URLSearchParams(window.location.search).get('deleted') === '1');
  }, []);
  if (!show) return null;
  return (
    <p role="status" className="flex items-start gap-2 rounded-2xl border border-primary/40 bg-primary/10 px-4 py-3 text-sm leading-7">
      <CheckCircle2 className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
      <span>{text}</span>
    </p>
  );
}
