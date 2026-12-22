'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, ListTree, Minus, Plus, Type, X } from 'lucide-react';

const SCALE: Record<number, { size: string; lineHeight: string }> = {
  1: { size: '24px', lineHeight: '40px' },
  2: { size: '28px', lineHeight: '46px' },
  3: { size: '32px', lineHeight: '54px' },
  4: { size: '38px', lineHeight: '64px' },
  5: { size: '44px', lineHeight: '74px' },
  6: { size: '52px', lineHeight: '88px' },
};

/**
 * Reading tools never sit over the mushaf: the header button opens a bottom
 * sheet, so the page text is only covered while the sheet is deliberately open.
 */
export function MushafTools({
  page,
  totalPages,
  surahId,
  labels,
}: {
  page: number;
  totalPages: number;
  surahId: number;
  labels: {
    tools: string;
    smaller: string;
    bigger: string;
    startOfSurah: string;
    index: string;
    previous: string;
    next: string;
    close: string;
  };
}) {
  const [open, setOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const [scale, setScale] = React.useState(3);

  React.useEffect(() => setMounted(true), []);

  React.useEffect(() => {
    const stored = Number(window.localStorage.getItem('naja-quran-scale') ?? '3');
    if (stored >= 1 && stored <= 6) {
      setScale(stored);
      document.documentElement.style.setProperty('--quran-font-size', SCALE[stored].size);
      document.documentElement.style.setProperty('--quran-line-height', SCALE[stored].lineHeight);
    }
  }, []);

  function apply(next: number) {
    setScale(next);
    document.documentElement.style.setProperty('--quran-font-size', SCALE[next].size);
    document.documentElement.style.setProperty('--quran-line-height', SCALE[next].lineHeight);
    window.localStorage.setItem('naja-quran-scale', String(next));
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-label={labels.tools}
        className="grid size-9 place-items-center rounded-full text-muted-foreground"
      >
        <Type className="size-5" aria-hidden />
      </button>

      {open && mounted ? createPortal(
        <>
          <button
            type="button"
            aria-label={labels.close}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 bg-black/45"
          />
          <div className="fixed inset-x-0 bottom-0 z-50 rounded-t-3xl border-t border-border bg-card px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-3 shadow-2xl">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" aria-hidden />
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">{labels.tools}</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={labels.close}
                className="grid size-8 place-items-center rounded-full text-muted-foreground"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">{labels.smaller} / {labels.bigger}</span>
              <div className="flex items-center gap-1 rounded-full bg-muted p-1">
                <button
                  type="button"
                  onClick={() => apply(Math.max(1, scale - 1))}
                  disabled={scale === 1}
                  aria-label={labels.smaller}
                  className="grid size-8 place-items-center rounded-full text-muted-foreground disabled:opacity-40"
                >
                  <Minus className="size-4" aria-hidden />
                </button>
                <span className="px-1 text-[13px] font-semibold leading-none text-muted-foreground" aria-hidden>
                  Aa
                </span>
                <button
                  type="button"
                  onClick={() => apply(Math.min(6, scale + 1))}
                  disabled={scale === 6}
                  aria-label={labels.bigger}
                  className="grid size-8 place-items-center rounded-full text-muted-foreground disabled:opacity-40"
                >
                  <Plus className="size-4" aria-hidden />
                </button>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="numerals-ltr text-xs text-muted-foreground">
                {page} / {totalPages}
              </span>
              <div className="flex items-center gap-2">
                {page > 1 ? (
                  <a
                    href={`/quran/page/${page - 1}`}
                    aria-label={labels.previous}
                    className="inline-flex h-9 items-center gap-1 rounded-full border border-border px-3 text-xs"
                  >
                    <ChevronRight className="size-4 rtl:hidden" aria-hidden />
                    <ChevronLeft className="hidden size-4 rtl:block" aria-hidden />
                    {labels.previous}
                  </a>
                ) : null}
                {page < totalPages ? (
                  <a
                    href={`/quran/page/${page + 1}`}
                    aria-label={labels.next}
                    className="inline-flex h-9 items-center gap-1 rounded-full border border-border px-3 text-xs"
                  >
                    {labels.next}
                    <ChevronLeft className="size-4 rtl:hidden" aria-hidden />
                    <ChevronRight className="hidden size-4 rtl:block" aria-hidden />
                  </a>
                ) : null}
              </div>
            </div>

            <div className="mt-3 flex items-center gap-4 border-t border-border/70 pt-3 text-xs">
              <a href={`/quran/${surahId}`} className="text-accent-ink">
                {labels.startOfSurah}
              </a>
              <a href="/quran" className="inline-flex items-center gap-1 text-muted-foreground">
                <ListTree className="size-3.5" aria-hidden />
                {labels.index}
              </a>
            </div>
          </div>
        </>,
        document.body,
      ) : null}
    </>
  );
}
