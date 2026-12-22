'use client';

import * as React from 'react';
import { Info, RotateCcw } from 'lucide-react';
import type { TasbihPreset } from '@/lib/tasbih';
import { cn } from '@/lib/utils';

const STORE_KEY = 'naja-tasbih:v1';
const HABITS_PREFIX = 'naja-habits:';

type Stored = { presetId: string; count: number; rounds: number };

function todayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/** Marks «تسبيح» in the home checklist for today, once a round is finished. */
function markHabit() {
  try {
    const key = HABITS_PREFIX + todayKey();
    const raw = window.localStorage.getItem(key);
    const done = raw ? (JSON.parse(raw) as string[]) : [];
    if (!done.includes('tasbih')) {
      window.localStorage.setItem(key, JSON.stringify([...done, 'tasbih']));
    }
  } catch {
    /* storage can be unavailable in private mode */
  }
}

function buzz(pattern: number | number[]) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
  } catch {
    /* unsupported: stay silent */
  }
}

export function TasbihClient({ presets, labels }: { presets: TasbihPreset[]; labels: Record<string, string> }) {
  const [presetId, setPresetId] = React.useState(presets[0]?.id ?? '');
  const [count, setCount] = React.useState(0);
  const [rounds, setRounds] = React.useState(0);
  const [ready, setReady] = React.useState(false);
  const [flash, setFlash] = React.useState(false);

  const preset = presets.find((item) => item.id === presetId) ?? presets[0];
  const target = preset?.count ?? 33;

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Stored;
        if (presets.some((item) => item.id === saved.presetId)) setPresetId(saved.presetId);
        setCount(Number(saved.count) || 0);
        setRounds(Number(saved.rounds) || 0);
      }
    } catch {
      /* ignore a broken entry */
    }
    setReady(true);
  }, [presets]);

  React.useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify({ presetId, count, rounds } satisfies Stored));
    } catch {
      /* ignore */
    }
  }, [ready, presetId, count, rounds]);

  const tap = () => {
    const next = count + 1;
    if (next >= target) {
      setCount(0);
      setRounds((value) => value + 1);
      buzz([0, 60, 50, 80]);
      markHabit();
      setFlash(true);
      window.setTimeout(() => setFlash(false), 700);
    } else {
      setCount(next);
      buzz(12);
    }
  };

  const reset = () => {
    setCount(0);
    setRounds(0);
    buzz(20);
  };

  const choose = (id: string) => {
    if (id === presetId) return;
    setPresetId(id);
    setCount(0);
    setRounds(0);
  };

  const percent = Math.round((count / target) * 100);

  return (
    <div className="flex flex-col gap-4">
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {presets.map((item) => {
          const active = item.id === presetId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => choose(item.id)}
              aria-pressed={active}
              className={cn(
                'flex shrink-0 flex-col items-start gap-0.5 rounded-2xl border px-3 py-2 text-start transition-colors duration-150',
                active ? 'border-primary bg-primary/15 text-foreground' : 'border-border bg-card text-muted-foreground',
              )}
            >
              <span className="max-w-[9.5rem] truncate text-xs font-medium">{item.text}</span>
              <span className="numerals-ltr text-[11px] tabular-nums">{item.count}</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={tap}
        aria-label={labels.tap}
        className={cn(
          'relative flex min-h-[58vh] w-full flex-col items-center justify-center gap-2 rounded-3xl border border-border bg-card px-4 py-8 shadow-card transition-transform duration-100 active:scale-[0.99]',
          flash && 'border-primary',
        )}
        style={{
          backgroundImage: `radial-gradient(circle at 50% 42%, color-mix(in oklab, var(--color-primary) ${percent * 0.35}%, transparent) 0%, transparent 68%)`,
        }}
      >
        <span className="numerals-ltr text-[68px] font-bold leading-none tabular-nums tracking-tight text-foreground">
          {count}
        </span>
        <span className="numerals-ltr text-sm text-muted-foreground tabular-nums">
          {labels.of} {target}
        </span>
        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
          {labels.rounds}
          <span className="numerals-ltr font-semibold text-foreground tabular-nums">{rounds}</span>
        </span>
        <span className={cn('mt-4 text-xs transition-opacity duration-200', flash ? 'text-accent-ink opacity-100' : 'text-muted-foreground/60 opacity-0')}>
          {labels.roundDone}
        </span>
      </button>

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-11 items-center gap-2 rounded-2xl border border-border bg-card px-4 text-sm text-muted-foreground"
        >
          <RotateCcw className="size-4" aria-hidden />
          {labels.reset}
        </button>
        <span className="text-xs text-muted-foreground">{labels.hint}</span>
      </div>

      <details className="rounded-2xl border border-border bg-card p-3 text-xs text-muted-foreground">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 text-foreground">
          <Info className="size-3.5" aria-hidden />
          {labels.source}
        </summary>
        <p className="mt-2 leading-6" dir="auto">
          {preset?.source}
          {' · '}
          <a href={preset?.url} target="_blank" rel="noreferrer noopener" className="text-accent-ink underline underline-offset-4">
            hisnalmuslem.com
          </a>
        </p>
        <p className="mt-1 leading-6" dir="auto">
          {preset?.takhrij}
        </p>
        {preset?.countNote ? (
          <p className="mt-1 leading-6" dir="auto">
            {preset.countNote}
          </p>
        ) : null}
      </details>
    </div>
  );
}
