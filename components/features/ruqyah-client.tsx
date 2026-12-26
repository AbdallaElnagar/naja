'use client';

import * as React from 'react';
import { Check, RotateCcw } from 'lucide-react';

export type RuqyahItem = { title: string; text: string; repeat: number; reference: string };

/** Ruqyah reading with a tap counter per item, so the repeats are tracked. */
export function RuqyahClient({ items, locale }: { items: RuqyahItem[]; locale: 'ar' | 'en' }) {
  const ar = locale === 'ar';
  const [counts, setCounts] = React.useState<Record<number, number>>({});
  const done = items.filter((item, index) => (counts[index] ?? 0) >= item.repeat).length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3">
        <span className="text-sm font-medium">
          {ar ? `خلصت ${done} من ${items.length}` : `${done} of ${items.length} done`}
        </span>
        <button
          type="button"
          onClick={() => setCounts({})}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-1.5 text-xs"
        >
          <RotateCcw className="size-3.5" aria-hidden />
          {ar ? 'من الأول' : 'Restart'}
        </button>
      </div>
      {items.map((item, index) => {
        const count = counts[index] ?? 0;
        const complete = count >= item.repeat;
        return (
          <section
            key={index}
            className={`rounded-3xl border p-4 ${complete ? 'border-emerald-600/50 bg-emerald-600/5' : 'border-border bg-card'}`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">{item.title}</h2>
              <span className="text-[11px] text-muted-foreground">{item.reference}</span>
            </div>
            <p className="quran-text mt-2 !text-[19px] !leading-[38px]" dir="rtl">
              {item.text}
            </p>
            <button
              type="button"
              disabled={complete}
              onClick={() => setCounts((current) => ({ ...current, [index]: Math.min(item.repeat, count + 1) }))}
              className={`mt-3 inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold ${complete ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-400' : 'bg-primary text-primary-foreground'}`}
            >
              {complete ? <Check className="size-4" aria-hidden /> : null}
              {complete
                ? ar
                  ? 'تمت'
                  : 'Done'
                : ar
                  ? `اقرأ واضغط (${count} / ${item.repeat})`
                  : `Read and tap (${count} / ${item.repeat})`}
            </button>
          </section>
        );
      })}
      <p className="px-1 text-[11px] leading-5 text-muted-foreground">
        {ar
          ? 'الرقية الشرعية من القرآن والسنة الصحيحة، وهي سبب من الأسباب مع الأخذ بالأسباب الطبية.'
          : 'Ruqyah from the Quran and authentic Sunnah, alongside taking medical means.'}
      </p>
    </div>
  );
}
