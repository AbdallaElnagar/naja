'use client';

import * as React from 'react';
import { apiUrl } from '@/lib/api-url';
import { Check, ChevronLeft, ChevronRight, ExternalLink, Info } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

type Item = {
  id: string;
  text_ar: string;
  reference: string;
  grade: string;
  attribution: string;
  source_url: string;
  repeat_count?: number;
};

export type AzkarCategoryView = { id: string; title: string; items: Item[] };

export type AzkarLabels = {
  wird: string;
  progressTemplate: string;
  done: string;
  tap: string;
  accountSaved: string;
  deviceSaved: string;
  source: string;
  reset: string;
  next: string;
  prev: string;
  complete: string;
};

type Entry = { item: Item; category: string };

const STORAGE_PREFIX = 'naja-azkar-';

function localDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/**
 * The daily wird, one dhikr at a time.
 *
 * Signed in, completion is stored per item and per day in `public.azkar_progress`
 * (RLS: the reader's own rows). Signed out, the same set lives on the device under
 * a date-keyed key. The text, grade and reference are the imported ones and are
 * shown as they are; the source line is collapsed until it is asked for.
 */
export function AzkarList({ categories, labels }: { categories: AzkarCategoryView[]; labels: AzkarLabels }) {
  const [date] = React.useState(localDate);
  const [mode, setMode] = React.useState<'loading' | 'account' | 'device'>('loading');
  const [done, setDone] = React.useState<Set<string>>(new Set());
  const [index, setIndex] = React.useState(0);
  const [showSource, setShowSource] = React.useState(false);
  const [count, setCount] = React.useState(0);

  const entries = React.useMemo<Entry[]>(
    () => categories.flatMap((category) => category.items.map((item) => ({ item, category: category.title }))),
    [categories],
  );
  const total = entries.length;
  const current = entries[Math.min(index, Math.max(0, total - 1))];
  const target = Math.max(1, current?.item.repeat_count ?? 1);

  const readLocal = React.useCallback((): string[] => {
    try {
      const raw = window.localStorage.getItem(STORAGE_PREFIX + date);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  }, [date]);

  React.useEffect(() => {
    let cancelled = false;
    fetch(apiUrl('/api/me/azkar'), { cache: 'no-store' })
      .then((response) => response.json())
      .then((data: { ok?: boolean; supported?: boolean; done?: string[] }) => {
        if (cancelled) return;
        if (data?.ok && data.supported) {
          setMode('account');
          setDone(new Set(data.done ?? []));
        } else {
          setMode('device');
          setDone(new Set(readLocal()));
        }
      })
      .catch(() => {
        if (cancelled) return;
        setMode('device');
        setDone(new Set(readLocal()));
      });
    return () => {
      cancelled = true;
    };
  }, [readLocal]);

  const persist = React.useCallback(
    (next: Set<string>, itemId: string, isDone: boolean) => {
      if (mode === 'account') {
        fetch(apiUrl('/api/me/azkar'), {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ itemId, done: isDone }),
        }).catch(() => {
          /* the visible state stays; the next tap retries */
        });
        return;
      }
      try {
        window.localStorage.setItem(STORAGE_PREFIX + date, JSON.stringify([...next]));
      } catch {
        /* storage can be unavailable */
      }
    },
    [date, mode],
  );

  const markDone = React.useCallback(() => {
    if (!current) return;
    if (count + 1 < target) {
      setCount(count + 1);
      return;
    }
    setCount(0);
    setDone((previous) => {
      const next = new Set(previous);
      next.add(current.item.id);
      persist(next, current.item.id, true);
      return next;
    });
    setIndex((previous) => Math.min(previous + 1, total - 1));
    setShowSource(false);
  }, [count, current, persist, target, total]);

  const go = React.useCallback(
    (delta: number) => {
      setIndex((previous) => Math.min(Math.max(previous + delta, 0), Math.max(0, total - 1)));
      setCount(0);
      setShowSource(false);
    },
    [total],
  );

  const reset = React.useCallback(() => {
    // Only the category on screen starts over; other categories finished
    // today stay finished, locally and on the account.
    if (!current) return;
    const categoryIds = entries
      .filter((entry) => entry.category === current.category)
      .map((entry) => entry.item.id);
    const clearing = new Set(categoryIds);
    setDone((previous) => {
      const next = new Set([...previous].filter((id) => !clearing.has(id)));
      if (mode === 'account') {
        for (const id of categoryIds) {
          if (previous.has(id)) persist(next, id, false);
        }
      } else {
        try {
          if (next.size) window.localStorage.setItem(STORAGE_PREFIX + date, JSON.stringify([...next]));
          else window.localStorage.removeItem(STORAGE_PREFIX + date);
        } catch {
          /* ignore */
        }
      }
      return next;
    });
    setIndex(entries.findIndex((entry) => entry.category === current.category));
    setCount(0);
  }, [current, date, entries, mode, persist]);

  if (!current) return null;

  const isDone = done.has(current.item.id);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium">{current.category}</span>
        <span className="numerals-ltr text-xs tabular-nums text-accent-ink">
          {labels.progressTemplate.replace('{done}', String(done.size)).replace('{total}', String(total))}
        </span>
      </div>

      <div className="flex flex-wrap gap-1" aria-hidden>
        {entries
          .filter((entry) => entry.category === current.category)
          .map((entry) => (
            <span
              key={entry.item.id}
              className={cn(
                'h-1.5 flex-1 rounded-full transition-colors duration-150',
                done.has(entry.item.id) ? 'bg-accent' : entry.item.id === current.item.id ? 'bg-accent/40' : 'bg-muted',
              )}
            />
          ))}
      </div>

      <Card>
        <CardContent className="flex min-h-[240px] flex-col justify-center gap-4 px-5 py-8">
          <p className="quran-text text-center !text-[24px] !leading-[46px]">{current.item.text_ar}</p>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => go(-1)}
          disabled={index === 0}
          aria-label={labels.prev}
          className="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
        >
          <ChevronRight className="size-5" aria-hidden />
        </button>

        <button
          type="button"
          onClick={markDone}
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
          className="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
        >
          <ChevronLeft className="size-5" aria-hidden />
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="numerals-ltr tabular-nums">
          {index + 1} / {total}
        </span>
        <span>{mode === 'account' ? labels.accountSaved : mode === 'device' ? labels.deviceSaved : '…'}</span>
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
          <div className="flex flex-col gap-1.5 rounded-xl bg-muted/60 p-3 text-xs leading-6 text-muted-foreground">
            <span className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-card px-2 py-0.5 text-xs text-foreground">{current.item.grade}</span>
              {current.item.attribution ? <span>{current.item.attribution}</span> : null}
            </span>
            <span>{current.item.reference}</span>
            <a
              href={current.item.source_url}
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

      {entries.some((entry) => entry.category === current.category && done.has(entry.item.id)) ? (
        <button type="button" onClick={reset} className="self-start text-xs text-muted-foreground hover:text-foreground">
          {labels.reset}
        </button>
      ) : null}
    </div>
  );
}
