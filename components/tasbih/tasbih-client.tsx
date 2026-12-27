'use client';
import Link from 'next/link';

import * as React from 'react';
import { Check, Fingerprint, RefreshCw, RotateCcw } from 'lucide-react';
import type { TasbihPreset } from '@/lib/tasbih';
import { cn } from '@/lib/utils';

const STORE_KEY = 'naja-tasbih:v2';
const LEGACY_KEY = 'naja-tasbih:v1';
const HABITS_PREFIX = 'naja-habits:';

type Entry = { count: number; rounds: number };
type Stored = { presetId: string; entries: Record<string, Entry>; day: string; today: number };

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
    if (!done.includes('tasbih')) window.localStorage.setItem(key, JSON.stringify([...done, 'tasbih']));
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

function readStore(): Stored | null {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Stored;
      const day = saved.day === todayKey() ? saved.day : todayKey();
      return {
        presetId: saved.presetId ?? '',
        entries: saved.entries ?? {},
        day,
        today: saved.day === day ? Number(saved.today) || 0 : 0,
      };
    }
    const legacy = window.localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const old = JSON.parse(legacy) as { presetId?: string; count?: number; rounds?: number };
      if (old?.presetId) {
        return {
          presetId: old.presetId,
          entries: { [old.presetId]: { count: Number(old.count) || 0, rounds: Number(old.rounds) || 0 } },
          day: todayKey(),
          today: Number(old.count) || 0,
        };
      }
    }
  } catch {
    /* ignore a broken entry */
  }
  return null;
}

export function TasbihClient({ presets, labels }: { presets: TasbihPreset[]; labels: Record<string, string> }) {
  const [presetId, setPresetId] = React.useState(presets[0]?.id ?? '');
  const [entries, setEntries] = React.useState<Record<string, Entry>>({});
  const [today, setToday] = React.useState(0);
  const [ready, setReady] = React.useState(false);
  const [picking, setPicking] = React.useState(false);
  const [beat, setBeat] = React.useState(0);

  const preset = presets.find((item) => item.id === presetId) ?? presets[0];
  const target = preset?.count ?? 33;
  const entry = entries[presetId] ?? { count: 0, rounds: 0 };
  const total = entry.rounds * target + entry.count;

  React.useEffect(() => {
    const saved = readStore();
    if (saved) {
      if (presets.some((item) => item.id === saved.presetId)) setPresetId(saved.presetId);
      setEntries(saved.entries);
      setToday(saved.today);
    }
    setReady(true);
  }, [presets]);

  React.useEffect(() => {
    if (!ready) return;
    try {
      const payload: Stored = { presetId, entries, day: todayKey(), today };
      window.localStorage.setItem(STORE_KEY, JSON.stringify(payload));
    } catch {
      /* ignore */
    }
  }, [ready, presetId, entries, today]);

  const tap = () => {
    setBeat((value) => value + 1);
    setToday((value) => value + 1);
    setEntries((all) => {
      const current = all[presetId] ?? { count: 0, rounds: 0 };
      if (current.count + 1 >= target) {
        buzz([0, 60, 50, 80]);
        markHabit();
        return { ...all, [presetId]: { count: 0, rounds: current.rounds + 1 } };
      }
      buzz(12);
      return { ...all, [presetId]: { count: current.count + 1, rounds: current.rounds } };
    });
  };

  // «تصفير» clears the current round only; the completed rounds stay.
  const resetRound = () => {
    setEntries((all) => ({ ...all, [presetId]: { count: 0, rounds: all[presetId]?.rounds ?? 0 } }));
    buzz(20);
  };

  const choose = (id: string) => {
    setPresetId(id);
    setPicking(false);
  };

  // --- the string: a path measured in pixels so the bead rides it exactly ---
  const wrapRef = React.useRef<HTMLDivElement | null>(null);
  const pathRef = React.useRef<SVGPathElement | null>(null);
  const [box, setBox] = React.useState({ w: 0, h: 0 });
  const [bead, setBead] = React.useState({ x: 0, y: 0 });

  React.useEffect(() => {
    const node = wrapRef.current;
    if (!node) return;
    const measure = () => setBox({ w: node.clientWidth, h: node.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const pathD = React.useMemo(() => {
    const { w, h } = box;
    if (!w || !h) return '';
    const pad = 16;
    const amp = Math.min(w * 0.11, 30);
    const top = pad;
    const bottom = h - pad;
    const steps = 64;
    let d = '';
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const y = top + (bottom - top) * t;
      const x = w / 2 + amp * Math.sin(t * Math.PI * 3);
      d += `${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)} `;
    }
    return d.trim();
  }, [box]);

  const progress = target > 0 ? Math.min(1, Math.max(0, entry.count / target)) : 0;

  React.useEffect(() => {
    const path = pathRef.current;
    if (!path || !pathD) return;
    const length = path.getTotalLength();
    const point = path.getPointAtLength(progress * length);
    setBead({ x: point.x, y: point.y });
  }, [pathD, progress]);

  return (
    <div className="tasbih-screen">
      <div className="flex items-center gap-2">
        <Link
          href="/"
          aria-label={labels.back}
          className="grid size-11 place-items-center rounded-full bg-[var(--ts-control)] text-[var(--ts-ink)] ring-1 ring-[var(--ts-control-ring)] transition-colors hover:bg-[var(--ts-control)]"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="m9 6 6 6-6 6" />
          </svg>
        </Link>
        <p className="min-w-0 flex-1 truncate text-center text-[15px] font-semibold leading-6">{preset?.text}</p>
        <button
          type="button"
          onClick={resetRound}
          aria-label={labels.reset}
          className="grid size-11 place-items-center rounded-full bg-[var(--ts-control)] text-[var(--ts-ink)] ring-1 ring-[var(--ts-control-ring)] transition-colors hover:bg-[var(--ts-control)]"
        >
          <RotateCcw className="size-5" aria-hidden />
        </button>
      </div>

      <div className="mx-auto mt-4 w-full max-w-[15rem] rounded-[30px] bg-[var(--ts-card)] px-6 py-5 text-center ring-1 ring-[var(--ts-card-border)] shadow-[0_20px_45px_-28px_rgba(0,0,0,0.9)]">
        <div
          aria-live="polite"
          className="numerals-ltr text-[clamp(52px,15vw,72px)] font-bold leading-none tabular-nums tracking-tight"
        >
          {total}
        </div>
        <div dir="ltr" className="mt-2.5 flex items-center justify-center gap-1.5 text-[13px] font-medium text-[var(--ts-mint)]">
          <span className="tabular-nums">{entry.rounds}</span>
          <span>{labels.roundUnit}</span>
          <span aria-hidden>•</span>
          <span className="tabular-nums">
            {entry.count} / {target}
          </span>
        </div>
      </div>

      <div ref={wrapRef} className="relative mt-3 min-h-[8rem] flex-1">
        <svg className="absolute inset-0 size-full" aria-hidden>
          <path
            ref={pathRef}
            d={pathD}
            fill="none"
            stroke="var(--ts-string)"
            strokeOpacity="0.55"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeDasharray="0.5 6"
          />
        </svg>
        <div
          className={cn('tasbih-bead', beat > 0 && 'is-live')}
          style={{ transform: `translate3d(${bead.x}px, ${bead.y}px, 0) translate(-50%, -50%)` }}
          aria-hidden
        />
      </div>

      <div className="mt-2 flex items-center justify-center gap-12">
        <div className="text-center">
          <div className="numerals-ltr text-xl font-bold tabular-nums">{entry.rounds}</div>
          <div className="mt-0.5 text-[12px] text-[var(--ts-ink-dim)]">{labels.rounds}</div>
        </div>
        <div className="text-center">
          <div className="numerals-ltr text-xl font-bold tabular-nums">{today}</div>
          <div className="mt-0.5 text-[12px] text-[var(--ts-ink-dim)]">{labels.today}</div>
        </div>
      </div>

      <button
        type="button"
        onClick={tap}
        aria-label={labels.tap}
        className="tasbih-tap mx-auto mt-5 grid size-[clamp(140px,38vw,168px)] place-items-center rounded-full text-white [text-shadow:0_1px_10px_rgba(6,60,35,0.45)]"
      >
        <span className="flex flex-col items-center gap-1">
          <Fingerprint className="size-9" strokeWidth={1.7} aria-hidden />
          <span className="text-[17px] font-bold">{labels.tap}</span>
        </span>
      </button>

      <div className="mt-5 flex gap-3">
        <button
          type="button"
          onClick={() => setPicking(true)}
          className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-[var(--ts-control)] px-4 text-[14px] text-[var(--ts-ink)] ring-1 ring-[var(--ts-control-ring)]"
        >
          <RefreshCw className="size-4" aria-hidden />
          {labels.change}
        </button>
        <button
          type="button"
          onClick={resetRound}
          className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-[var(--ts-control)] px-4 text-[14px] text-[var(--ts-ink)] ring-1 ring-[var(--ts-control-ring)]"
        >
          <RotateCcw className="size-4" aria-hidden />
          {labels.reset}
        </button>
      </div>

      {picking ? (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/55" role="dialog" aria-modal="true">
          <button type="button" aria-label={labels.close} className="flex-1" onClick={() => setPicking(false)} />
          <div className="max-h-[82dvh] overflow-y-auto rounded-t-3xl border-t border-[var(--ts-sheet-border)] bg-[var(--ts-card)] px-4 pt-3 pb-[max(18px,env(safe-area-inset-bottom))] text-[var(--ts-ink)]">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20" />
            <p className="mb-2 px-1 text-sm font-semibold">{labels.pickTitle}</p>
            <ul className="flex flex-col gap-1.5">
              {presets.map((item) => {
                const active = item.id === presetId;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => choose(item.id)}
                      className={cn(
                        'flex w-full items-start gap-2.5 rounded-2xl px-3 py-2 text-start ring-1 transition-colors',
                        active ? 'bg-[color-mix(in_oklab,var(--ts-mint)_12%,transparent)] ring-[color-mix(in_oklab,var(--ts-mint)_45%,transparent)]' : 'bg-[var(--ts-control)] ring-[var(--ts-control-ring)]',
                      )}
                    >
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center">
                        {active ? <Check className="size-4 text-[var(--ts-mint)]" aria-hidden /> : null}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13.5px] leading-6">{item.text}</span>
                        <span className="numerals-ltr mt-1 block text-xs tabular-nums text-[var(--ts-ink-dim)]">
                          {item.count} · {item.source}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  );
}
