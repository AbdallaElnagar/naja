'use client';

import * as React from 'react';
import { Check, Copy } from 'lucide-react';

/** One quote with a copy button; the text itself is never edited here. */
export function QuoteCard({ text, grade, reference, copyLabel, copiedLabel }: {
  text: string;
  grade: string | null;
  reference: string | null;
  copyLabel: string;
  copiedLabel: string;
}) {
  const [copied, setCopied] = React.useState(false);
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-card">
      <p className="text-lead leading-[2]" dir="auto">{text}</p>
      <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2 text-caption text-muted-foreground">
        <span className="flex items-center gap-2">
          {grade ? <span className="rounded-full bg-muted px-2 py-0.5">{grade}</span> : null}
          {reference ? <span className="line-clamp-1" dir="auto">{reference}</span> : null}
        </span>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1500);
            } catch {
              /* clipboard blocked */
            }
          }}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border px-2.5 py-1 hover:text-foreground"
        >
          {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
          {copied ? copiedLabel : copyLabel}
        </button>
      </div>
    </article>
  );
}
