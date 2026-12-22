'use client';

import * as React from 'react';
import { Check, ChevronLeft, ChevronRight, ExternalLink, Info } from 'lucide-react';
import { useAzkarStore } from '@/components/azkar/azkar-store';
import { cn } from '@/lib/utils';

export type ReaderItem = {
  id: string;
  text_ar: string;
  reference: string;
  grade: string;
  attribution: string;
  source_url: string;
  repeat_count?: number;
};

export type ReaderLabels = {
  progressTemplate: string;
  done: string;
  source: string;
  next: string;
  prev: string;
  accountSaved: string;
  deviceSaved: string;
  reset: string;
};

/**
 * One dhikr at a time, the first one already open. Marking it done stores it and
 * moves on; the source line stays collapsed until it is asked for.
 */
export function AzkarReader({ items, labels }: { items: ReaderItem[]; labels: ReaderLabels }) {
  const { mode, done, setDone, reset } = useAzkarStore();
  const [index, setIndex] = React.useState(0);
  const [showSource, setShowSource] = React.useState(false);
  const [count, setCount] = React.useState(0);

  const total = items.length;
  const current = items[Math.min(index, Math.max(0, total - 1))];
  const target = Math.max(1, current?.repeat_count ?? 1);
  const doneCount = items.filter((item) => done.has(item.id)).length;

  const go = React.useCallback(
    (delta: number) => {
      setIndex((previous) => Math.min(Math.max(previous + delta, 0), Math.max(0, total - 1)));
      setCount(0);
      setShowSource(false);
    },
    [total],
  );

  const mark = React.useCallback(() => {
    if (!current) return;
    if (count + 1 < target) {
      setCount(count + 1);
      return;
    }
    setCount(0);
    setDone(current.id, true);
    go(1);
  }, [count, current, go, setDone, target]);

  if (!current) return null;
  const isDone = done.has(current.id);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <span className="numerals-ltr text-xs tabular-nums text-accent-ink">
          {labels.progressTemplate.replace('{done}', String(doneCount)).replace('{total}', String(total))}
        </span>
        <span className="text-[11px] text-muted-foreground">
          {mode === 'account' ? labels.accountSaved : mode === 'device' ? labels.deviceSaved : '…'}
        </span>
      </div>

      <div className="flex flex-wrap gap-1" aria-hidden>
        {items.map((item) => (
          <span
            key={item.id}
            className={cn(
              'h-1.5 flex-1 rounded-full transition-colors duration-150',
              done.has(item.id) ? 'bg-accent' : item.id === current.id ? 'bg-accent/40' : 'bg-muted',
            )}
          />
        ))}
      </div>

      <div className="rounded-2xl bg-card px-5 py-8">
        <p className="quran-text text-center !text-[24px] !leading-[46px]">{current.text_ar}</p>
      </div>

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => go(-1)}
          disabled={index === 0}
          aria-label={labels.prev}
          className="grid size-12 place-items-center rounded-full bg-card text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
        >
          <ChevronRight className="size-5" aria-hidden />
        </button>

        <button
          type="button"
          onClick={mark}
          className={cn(
            'flex size-28 flex-col items-center justify-center gap-1 rounded-full border-4 text-sm font-semibold transition-colors duration-150',
            isDone ? 'border-accent bg-accent text-accent-foreground' : 'border-accent text-accent-ink hover:bg-accent/10',
          )}
          aria-label={labels.done}
        >
          <Check className="size-7" aria-hidden />
          {isDone ? labels.done : target > 1 ? `${count + 1}/${target}` : labels.done}
        </button>

        <button
          type="button"
          onClick={() => go(1)}
          disabled={index >= total - 1}
          aria-label={labels.next}
          className="grid size-12 place-items-center rounded-full bg-card text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
        >
          <ChevronLeft className="size-5" aria-hidden />
        </button>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="numerals-ltr tabular-nums">
          {index + 1} / {total}
        </span>
        {doneCount > 0 ? (
          <button
            type="button"
            onClick={() => reset(items.map((item) => item.id))}
            className="hover:text-foreground"
          >
            {labels.reset}
          </button>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setShowSource((previous) => !previous)}
          className="inline-flex items-center gap-1.5 self-start text-xs text-muted-foreground hover:text-foreground"
          aria-expanded={showSource}
        >
          <Info className="size-3.5" aria-hidden />
          {labels.source}
        </button>
        {showSource ? (
          <div className="flex flex-col gap-1.5 rounded-2xl bg-card p-3 text-xs leading-6 text-muted-foreground">
            <span className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-foreground">{current.grade}</span>
              {current.attribution ? <span>{current.attribution}</span> : null}
            </span>
            <span>{current.reference}</span>
            <a
              href={current.source_url}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1 text-accent-ink underline decoration-accent/50 underline-offset-4"
            >
              {labels.source}
              <ExternalLink className="size-3" aria-hidden />
            </a>
          </div>
        ) : null}
      </div>
    </div>
  );
}
