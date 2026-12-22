'use client';

import * as React from 'react';
import { ChevronLeft, ChevronRight, ListTree, Minus, Plus, Type } from 'lucide-react';

const SCALE: Record<number, { size: string; lineHeight: string }> = {
  1: { size: '24px', lineHeight: '40px' },
  2: { size: '28px', lineHeight: '46px' },
  3: { size: '32px', lineHeight: '54px' },
  4: { size: '38px', lineHeight: '64px' },
  5: { size: '44px', lineHeight: '74px' },
  6: { size: '52px', lineHeight: '88px' },
};

/**
 * Reading tools live off the page, not between the verses: a single floating
 * button opens font size, page position and page navigation on demand.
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
  labels: { tools: string; smaller: string; bigger: string; startOfSurah: string; index: string; previous: string; next: string };
}) {
  const [open, setOpen] = React.useState(false);
  const [scale, setScale] = React.useState(3);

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
    <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+4.75rem)] end-2 z-30 md:bottom-8">
      {open ? (
        <div className="mb-2 w-60 rounded-2xl border border-border bg-card p-3 shadow-lg">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-muted-foreground">{labels.tools}</span>
            <div className="flex items-center gap-1 rounded-full bg-muted p-1">
              <button
                type="button"
                onClick={() => apply(Math.max(1, scale - 1))}
                disabled={scale === 1}
                aria-label={labels.smaller}
                className="grid size-7 place-items-center rounded-full text-muted-foreground disabled:opacity-40"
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
                className="grid size-7 place-items-center rounded-full text-muted-foreground disabled:opacity-40"
              >
                <Plus className="size-4" aria-hidden />
              </button>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <span>
              <span className="numerals-ltr">{page}</span>
              {' / '}
              <span className="numerals-ltr">{totalPages}</span>
            </span>
            <div className="flex items-center gap-1">
              {page > 1 ? (
                <a
                  href={`/quran/page/${page - 1}`}
                  aria-label={labels.previous}
                  className="grid size-7 place-items-center rounded-full border border-border"
                >
                  <ChevronRight className="size-4 rtl:hidden" aria-hidden />
                  <ChevronLeft className="hidden size-4 rtl:block" aria-hidden />
                </a>
              ) : null}
              {page < totalPages ? (
                <a
                  href={`/quran/page/${page + 1}`}
                  aria-label={labels.next}
                  className="grid size-7 place-items-center rounded-full border border-border"
                >
                  <ChevronLeft className="size-4 rtl:hidden" aria-hidden />
                  <ChevronRight className="hidden size-4 rtl:block" aria-hidden />
                </a>
              ) : null}
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-1 text-[11px]">
            <a href={`/quran/${surahId}`} className="rounded-lg px-1 py-1 text-accent-ink">
              {labels.startOfSurah}
            </a>
            <a href="/quran" className="inline-flex items-center gap-1 rounded-lg px-1 py-1 text-muted-foreground">
              <ListTree className="size-3.5" aria-hidden />
              {labels.index}
            </a>
          </div>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-label={labels.tools}
        className="grid size-9 place-items-center rounded-full border border-border/70 bg-card/70 text-muted-foreground/80 shadow-md backdrop-blur transition-opacity hover:opacity-100 md:size-11"
      >
        <Type className="size-4 md:size-5" aria-hidden />
      </button>
    </div>
  );
}
