'use client';

import * as React from 'react';
import { Loader2, Pause, Play } from 'lucide-react';

/**
 * One adhan recording, played on demand. Nothing is fetched until the button is
 * pressed: the file is 1.2 MB and most visits never ask for it.
 */
export function AdhanPlayer({ locale }: { locale: 'ar' | 'en' }) {
  const ar = locale === 'ar';
  const audio = React.useRef<HTMLAudioElement | null>(null);
  const [state, setState] = React.useState<'idle' | 'loading' | 'playing' | 'blocked' | 'failed'>('idle');

  const toggle = async () => {
    if (state === 'playing') {
      audio.current?.pause();
      setState('idle');
      return;
    }
    if (!audio.current) {
      audio.current = new Audio('/audio/adhan-adam-synagda.mp3');
      audio.current.preload = 'none';
      audio.current.addEventListener('ended', () => setState('idle'));
      audio.current.addEventListener('error', () => setState('failed'));
    }
    try {
      setState('loading');
      await audio.current.play();
      setState('playing');
    } catch (error) {
      // Autoplay policy or a decode failure: say which, never fail silently.
      const name = error instanceof Error ? error.name : '';
      setState(name === 'NotAllowedError' ? 'blocked' : 'failed');
    }
  };

  const label =
    state === 'playing'
      ? ar ? 'إيقاف' : 'Stop'
      : state === 'loading'
        ? ar ? 'بيشتغل…' : 'Starting…'
        : ar ? 'اسمع الأذان' : 'Play the adhan';

  return (
    <section className="rounded-2xl border border-border/70 bg-card/60 p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="min-w-0 text-sm font-semibold">{ar ? 'الأذان' : 'The adhan'}</h2>
        <button
          type="button"
          onClick={toggle}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
        >
          {state === 'loading' ? <Loader2 className="size-4 animate-spin" /> : state === 'playing' ? <Pause className="size-4" /> : <Play className="size-4" />}
          {label}
        </button>
      </div>

      {state === 'blocked' ? (
        <p className="mt-2 text-xs text-destructive">
          {ar
            ? 'المتصفح منع التشغيل التلقائي. اضغط الزر تاني — لازم يكون التشغيل بلمسة منك.'
            : 'The browser blocked playback. Press again — it has to start from your tap.'}
        </p>
      ) : null}
      {state === 'failed' ? (
        <p className="mt-2 text-xs text-destructive">
          {ar ? 'مش قادر أشغّل الملف. اتأكد من الاتصال وجرّب تاني.' : 'The file would not play. Check the connection and try again.'}
        </p>
      ) : null}
    </section>
  );
}
