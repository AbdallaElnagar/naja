'use client';

import * as React from 'react';
import { Minus, Plus } from 'lucide-react';
import { QURAN_SCALE, applyQuranScale, storedQuranScale } from '@/lib/quran-scale';

/**
 * The same reading sizes the mushaf sheet offers, in a compact pill for the pages
 * that have no sheet: the surah reader and the surah index.
 */
export function FontScale({ labels }: { labels: { smaller: string; bigger: string; text: string } }) {
  const [step, setStep] = React.useState(3);

  React.useEffect(() => {
    const stored = storedQuranScale();
    setStep(stored);
    applyQuranScale(stored);
  }, []);

  const move = (next: number) => {
    if (!QURAN_SCALE[next]) return;
    setStep(next);
    applyQuranScale(next);
  };

  return (
    <div className="flex shrink-0 items-center gap-0.5 rounded-full bg-muted/60 px-1 py-0.5 text-muted-foreground">
      <button
        type="button"
        onClick={() => move(step - 1)}
        disabled={step === 1}
        aria-label={labels.smaller}
        className="grid size-7 place-items-center rounded-full disabled:opacity-40"
      >
        <Minus className="size-3.5" aria-hidden />
      </button>
      <span className="px-0.5 text-[11px] font-medium" aria-hidden>
        {labels.text}
      </span>
      <button
        type="button"
        onClick={() => move(step + 1)}
        disabled={step === 6}
        aria-label={labels.bigger}
        className="grid size-7 place-items-center rounded-full disabled:opacity-40"
      >
        <Plus className="size-3.5" aria-hidden />
      </button>
    </div>
  );
}
