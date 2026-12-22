'use client';

import * as React from 'react';
import { Check, ExternalLink, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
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
  undo: string;
  tap: string;
  accountSaved: string;
  deviceSaved: string;
  source: string;
  reset: string;
};

const STORAGE_PREFIX = 'naja-azkar-';

function localDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/**
 * The daily wird.
 *
 * Signed in, completion is stored per item and per day in `public.azkar_progress`
 * (RLS: the reader's own rows). Signed out, the same set is kept on the device
 * under a date-keyed key, so the wird still resets at local midnight. If the
 * server table is not there yet, the component falls back to the device copy
 * instead of failing.
 */
export function AzkarList({
  categories,
  labels,
}: {
  categories: AzkarCategoryView[];
  labels: AzkarLabels;
}) {
  const [date] = React.useState(localDate);
  const [mode, setMode] = React.useState<'loading' | 'account' | 'device'>('loading');
  const [done, setDone] = React.useState<Set<string>>(new Set());
  const [counts, setCounts] = React.useState<Record<string, number>>({});
  const total = categories.reduce((sum, category) => sum + category.items.length, 0);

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
    fetch('/api/me/azkar', { cache: 'no-store' })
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
        fetch('/api/me/azkar', {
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

  const toggle = React.useCallback(
    (itemId: string) => {
      setDone((previous) => {
        const next = new Set(previous);
        const isDone = !next.has(itemId);
        if (isDone) next.add(itemId);
        else next.delete(itemId);
        persist(next, itemId, isDone);
        return next;
      });
      setCounts((previous) => ({ ...previous, [itemId]: 0 }));
    },
    [persist],
  );

  const bump = React.useCallback(
    (item: Item) => {
      const target = Math.max(1, item.repeat_count ?? 1);
      setCounts((previous) => {
        const current = (previous[item.id] ?? 0) + 1;
        if (current >= target) {
          toggle(item.id);
          return { ...previous, [item.id]: 0 };
        }
        return { ...previous, [item.id]: current };
      });
    },
    [toggle],
  );

  const reset = React.useCallback(() => {
    setDone((previous) => {
      for (const id of previous) persist(new Set(), id, false);
      try {
        window.localStorage.removeItem(STORAGE_PREFIX + date);
      } catch {
        /* ignore */
      }
      return new Set();
    });
    setCounts({});
  }, [date, persist]);

  const percent = total === 0 ? 0 : Math.round((done.size / total) * 100);

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardContent className="flex flex-col gap-3 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-sm font-medium">
              {labels.wird}
              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-normal text-muted-foreground">
                {mode === 'account' ? labels.accountSaved : mode === 'device' ? labels.deviceSaved : '…'}
              </span>
            </span>
            <span className="numerals-ltr text-sm tabular-nums text-muted-foreground">
              {labels.progressTemplate.replace('{done}', String(done.size)).replace('{total}', String(total))}
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 w-full overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${percent}%` }} />
          </div>
          {done.size > 0 ? (
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1 self-start text-xs text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="size-3" aria-hidden />
              {labels.reset}
            </button>
          ) : null}
        </CardContent>
      </Card>

      {categories.map((category) => {
        const categoryDone = category.items.filter((item) => done.has(item.id)).length;
        return (
          <section key={category.id} id={`cat-${category.id}`} className="flex flex-col gap-3 scroll-mt-24">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold">{category.title}</h2>
              <span className="numerals-ltr text-xs text-muted-foreground">
                {categoryDone}/{category.items.length}
              </span>
            </div>
            <div className="flex flex-col gap-3">
              {category.items.map((item) => {
                const isDone = done.has(item.id);
                const target = Math.max(1, item.repeat_count ?? 1);
                const count = counts[item.id] ?? 0;
                return (
                  <Card key={item.id} className={cn(isDone && 'border-accent/40 bg-accent/[0.04]')}>
                    <CardContent className="flex flex-col gap-3 pt-6">
                      <p className="text-[1.0625rem] leading-9">{item.text_ar}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <Badge variant="outline">{item.grade}</Badge>
                        {item.attribution ? <span>{item.attribution}</span> : null}
                        <span className="text-border">|</span>
                        <span>{item.reference}</span>
                        <a
                          href={item.source_url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex items-center gap-1 text-accent-ink underline decoration-accent/50 underline-offset-4"
                        >
                          {labels.source}
                          <ExternalLink className="size-3" />
                        </a>
                        <span className="ms-auto flex items-center gap-2">
                          {isDone ? (
                            <button
                              type="button"
                              onClick={() => toggle(item.id)}
                              className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-[11px] font-medium text-accent-foreground"
                            >
                              <Check className="size-3" aria-hidden />
                              {labels.done}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => bump(item)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[11px] hover:bg-muted"
                              aria-label={labels.tap}
                            >
                              {target > 1 ? (
                                <span className="numerals-ltr tabular-nums">
                                  {count}/{target}
                                </span>
                              ) : (
                                <Check className="size-3" aria-hidden />
                              )}
                            </button>
                          )}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
