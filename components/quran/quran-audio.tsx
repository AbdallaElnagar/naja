'use client';

import * as React from 'react';
import { Check, ChevronDown, ChevronUp, Download, ListMusic, Pause, Play, Trash2, X } from 'lucide-react';
import { DEFAULT_RECITER, RECITERS, audioUrl, ayahCount, type Reciter } from '@/lib/quran-audio';
import { apiUrl } from '@/lib/api-url';
import { cn } from '@/lib/utils';

export type AudioTrack = { surahId: number; ayah: number };

const SPEEDS = [0.75, 1, 1.25, 1.5];
const STORE_KEY = 'naja-audio:v1';

/**
 * The recitation bar. It lives on the page, so closing the page stops the sound;
 * the next ayah is the only thing it fetches ahead of time.
 */
export function QuranAudio({
  tracks,
  locale,
  labels,
}: {
  tracks: AudioTrack[];
  locale: 'ar' | 'en';
  labels: {
    play: string;
    pause: string;
    reciter: string;
    speed: string;
    ayah: string;
    of: string;
    credit: string;
    close: string;
    download: string;
    downloading: string;
    downloaded: string;
    remove: string;
    sizeHint: string;
  };
}) {
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const [index, setIndex] = React.useState(0);
  const [playing, setPlaying] = React.useState(false);
  const [reciter, setReciter] = React.useState<Reciter>(DEFAULT_RECITER);
  const [speed, setSpeed] = React.useState(1);
  const [picking, setPicking] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(false);
  const [started, setStarted] = React.useState(false);
  const [pack, setPack] = React.useState<{ state: 'idle' | 'busy' | 'done'; done: number; total: number; bytes: number }>({
    state: 'idle',
    done: 0,
    total: 0,
    bytes: 0,
  });

  const current = tracks[index];
  // Direct CDN: the bundled app has no /api server, so a same-origin proxy
  // path 404s inside the APK. The CDN file plays cross-origin as media.
  const src = started && current ? audioUrl(reciter, current.surahId, current.ayah) : undefined;

  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as { reciterId?: string; speed?: number };
      const found = RECITERS.find((item) => item.id === saved.reciterId);
      if (found) setReciter(found);
      if (saved.speed && SPEEDS.includes(saved.speed)) setSpeed(saved.speed);
    } catch {
      /* ignore a broken entry */
    }
  }, []);

  React.useEffect(() => {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify({ reciterId: reciter.id, speed }));
    } catch {
      /* ignore */
    }
  }, [reciter, speed]);

  React.useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.playbackRate = speed;
  }, [speed, index]);

  // Any ayah can ask to be the starting point.
  React.useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<AudioTrack>).detail;
      const found = tracks.findIndex((track) => track.surahId === detail.surahId && track.ayah === detail.ayah);
      if (found >= 0) {
        setIndex(found);
        setPlaying(true);
        setStarted(true);
      }
    };
    window.addEventListener('naja:play-ayah', handler);
    return () => window.removeEventListener('naja:play-ayah', handler);
  }, [tracks]);

  // Playback is driven from state, not from the element's own events: changing
  // the source for the next ayah fires pause, which would cancel the autoplay.
  React.useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!playing) {
      audio.pause();
      return;
    }
    audio.play().catch(() => setPlaying(false));
    const node = document.getElementById(`ayah-${current?.ayah}`);
    node?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [playing, index, src, current?.ayah]);

  const packKey = current ? `/api/audio/__pack/${reciter.id}/${current.surahId}` : '';

  React.useEffect(() => {
    if (!packKey || typeof caches === 'undefined') return;
    let cancelled = false;
    caches
      .match(packKey)
      .then((hit) => {
        if (!cancelled) setPack((previous) => ({ ...previous, state: hit ? 'done' : 'idle' }));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [packKey]);

  const downloadSurah = async () => {
    if (!current || typeof caches === 'undefined') return;
    const total = ayahCount(current.surahId);
    if (!total) return;
    setPack({ state: 'busy', done: 0, total, bytes: 0 });
    const cache = await caches.open('naja-media');
    let bytes = 0;
    for (let number = 1; number <= total; number += 1) {
      const url = apiUrl(`/api/audio/${reciter.id}/${current.surahId}/${number}`);
      try {
        if (!(await cache.match(url))) {
          const response = await fetch(url);
          if (response.ok) {
            const blob = await response.blob();
            bytes += blob.size;
            await cache.put(url, new Response(blob, { headers: { 'content-type': 'audio/mpeg' } }));
          }
        }
      } catch {
        /* a single failed ayah is skipped; the pack still finishes */
      }
      setPack({ state: 'busy', done: number, total, bytes });
    }
    await cache.put(packKey, new Response('ok'));
    setPack({ state: 'done', done: total, total, bytes });
  };

  const removePack = async () => {
    if (!current || typeof caches === 'undefined') return;
    const cache = await caches.open('naja-media');
    const total = ayahCount(current.surahId);
    for (let number = 1; number <= total; number += 1) {
      await cache.delete(apiUrl(`/api/audio/${reciter.id}/${current.surahId}/${number}`)).catch(() => undefined);
    }
    await cache.delete(packKey).catch(() => undefined);
    setPack({ state: 'idle', done: 0, total: 0, bytes: 0 });
  };

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }
    setStarted(true);
    setPlaying(true);
  };

  const onEnded = () => {
    if (index + 1 < tracks.length) setIndex(index + 1);
    else setPlaying(false);
  };


  return (
    <>
      {/* In-flow footer below the mushaf page — never fixed/absolute, so it
          can never cover Quran lines; the page above it shrinks to fit. */}
      <div className="mushaf-audio-footer">
        <div className="flex items-center gap-2 rounded-2xl border border-border bg-card/95 px-2.5 py-1.5 shadow-card backdrop-blur">
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? labels.pause : labels.play}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"
          >
            {playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4 rtl:-scale-x-100" aria-hidden />}
          </button>
          <div className="min-w-0 flex-1 leading-tight">
            {!collapsed ? <p className="truncate text-[12px] font-medium">{locale === 'ar' ? reciter.name_ar : reciter.name_en}</p> : null}
            <p className="numerals-ltr text-xs text-muted-foreground">
              {labels.ayah} {current?.ayah ?? 0} {labels.of} {tracks.length}
            </p>
          </div>
          {!collapsed ? (<>
          <button
            type="button"
            onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])}
            aria-label={labels.speed}
            className="numerals-ltr shrink-0 rounded-full bg-muted px-2 py-1 text-xs tabular-nums text-muted-foreground"
          >
            {speed}×
          </button>
          <button
            type="button"
            onClick={() => (pack.state === 'done' ? removePack() : downloadSurah())}
            aria-label={pack.state === 'done' ? labels.remove : labels.download}
            disabled={pack.state === 'busy'}
            className={cn(
              'numerals-ltr grid h-9 shrink-0 place-items-center rounded-full px-2 text-xs tabular-nums',
              pack.state === 'done' ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground',
            )}
          >
            {pack.state === 'busy' ? (
              `${pack.done}/${pack.total}`
            ) : pack.state === 'done' ? (
              <Check className="size-4" aria-hidden />
            ) : (
              <Download className="size-4" aria-hidden />
            )}
          </button>
          <button
            type="button"
            onClick={() => setPicking(true)}
            aria-label={labels.reciter}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"
          >
            <ListMusic className="size-4" aria-hidden />
          </button>
          </>) : null}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? (locale === 'ar' ? 'توسيع مشغّل الصوت' : 'Expand audio player') : (locale === 'ar' ? 'تصغير مشغّل الصوت' : 'Collapse audio player')}
            className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"
          >
            {collapsed ? <ChevronUp className="size-4" aria-hidden /> : <ChevronDown className="size-4" aria-hidden />}
          </button>
        </div>
        {!collapsed ? <p className="mt-1 px-1 text-center text-[10px] leading-tight text-muted-foreground">
          {pack.state === 'done'
            ? `${labels.downloaded} · ${(pack.bytes / 1048576).toFixed(1)} ${labels.sizeHint}`
            : pack.state === 'busy'
              ? `${labels.downloading} ${pack.done}/${pack.total}`
              : labels.credit}
        </p> : null}
        <audio ref={audioRef} src={src} preload="none" onEnded={onEnded} />
      </div>

      {picking ? (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/55" role="dialog" aria-modal="true">
          <button type="button" aria-label={labels.close} className="flex-1" onClick={() => setPicking(false)} />
          <div className="rounded-t-3xl border-t border-border bg-card p-4 pb-[max(18px,env(safe-area-inset-bottom))]">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-semibold">{labels.reciter}</p>
              <button type="button" onClick={() => setPicking(false)} aria-label={labels.close} className="text-muted-foreground">
                <X className="size-4" aria-hidden />
              </button>
            </div>
            <ul className="flex flex-col gap-1.5">
              {RECITERS.map((item) => {
                const active = item.id === reciter.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setReciter(item);
                        setPicking(false);
                        if (playing) setPlaying(true);
                      }}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-start text-sm',
                        active ? 'bg-primary/12 text-primary ring-1 ring-primary/40' : 'bg-muted/50',
                      )}
                    >
                      <span className="grid size-4 place-items-center">{active ? <Check className="size-3.5" aria-hidden /> : null}</span>
                      <span className="flex-1">{locale === 'ar' ? item.name_ar : item.name_en}</span>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                        {item.style === 'mujawwad' ? (locale === 'ar' ? 'مجود' : 'Mujawwad') : locale === 'ar' ? 'مرتل' : 'Murattal'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      ) : null}
    </>
  );
}
