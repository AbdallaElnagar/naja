'use client';

import * as React from 'react';
import { Check, Share2 } from 'lucide-react';

/** Share the dua of the day; falls back to copying it. */
export function DuaShare({ text, locale }: { text: string; locale: 'ar' | 'en' }) {
  const ar = locale === 'ar';
  const [copied, setCopied] = React.useState(false);
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: ar ? 'دعاء اليوم — نَجا' : 'Dua of the day — Naja', text });
        return;
      } catch {
        return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };
  return (
    <button
      type="button"
      onClick={() => void share()}
      className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium"
    >
      {copied ? <Check className="size-3.5" aria-hidden /> : <Share2 className="size-3.5" aria-hidden />}
      {copied ? (ar ? 'اتنسخ' : 'Copied') : ar ? 'شارك الدعاء' : 'Share'}
    </button>
  );
}
