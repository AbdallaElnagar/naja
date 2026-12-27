'use client';

import * as React from 'react';
import { Check, Pause, Play } from 'lucide-react';
import { MUJAWWAD_SURAH_RECITERS, surahAudioUrl } from '@/lib/quran-audio';
import { cn } from '@/lib/utils';

export type MujawwadSurah = { id: number; name_ar: string; name_en: string; ayah_count: number };

/** المصحف المجود: whole-surah slow melodic recitation, one surah at a time. */
export function MujawwadPlayer({ surahs, locale }: { surahs: MujawwadSurah[]; locale: 'ar' | 'en' }) {
  const ar = locale === 'ar';
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const [reciterId, setReciterId] = React.useState(MUJAWWAD_SURAH_RECITERS[0].id);
  const [current, setCurrent] = React.useState<number | null>(null);
  const [playing, setPlaying] = React.useState(false);
  const reciter = MUJAWWAD_SURAH_RECITERS.find((item) => item.id === reciterId) ?? MUJAWWAD_SURAH_RECITERS[0];
  const src = current ? surahAudioUrl(reciter, current) : undefined;

  React.useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !current) return;
    if (playing) audio.play().catch(() => setPlaying(false));
    else audio.pause();
  }, [playing, current, src]);

  const toggleSurah = (id: number) => {
    if (current === id) setPlaying((value) => !value);
    else {
      setCurrent(id);
      setPlaying(true);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={ar ? 'القارئ' : 'Reciter'}>
        {MUJAWWAD_SURAH_RECITERS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={item.id === reciterId}
            onClick={() => setReciterId(item.id)}
            className={cn(
              'flex items-center gap-1.5 rounded-full border px-3 py-2 text-sm',
              item.id === reciterId ? 'border-primary/50 bg-primary/12 font-medium text-primary' : 'border-border bg-card',
            )}
          >
            {item.id === reciterId ? <Check className="size-3.5" aria-hidden /> : null}
            {ar ? item.name_ar : item.name_en}
          </button>
        ))}
      </div>

      <p className="text-caption text-muted-foreground">
        {ar
          ? `التلاوة: ${reciter.name_ar} — عبر AlQuran Cloud (islamic.network). التلاوة المجودة بالسورة كاملة؛ وللاستماع آية آية اختر المنشاوي (مجود) من مشغّل المصحف.`
          : `Recitation: ${reciter.name_en} — via AlQuran Cloud (islamic.network), whole surah at a time.`}
      </p>

      <ul className="grid gap-2 sm:grid-cols-2">
        {surahs.map((surah) => {
          const active = current === surah.id;
          return (
            <li key={surah.id}>
              <button
                type="button"
                onClick={() => toggleSurah(surah.id)}
                aria-label={`${ar ? 'تشغيل' : 'Play'} ${ar ? surah.name_ar : surah.name_en}`}
                className={cn(
                  'flex w-full items-center gap-3 rounded-lg p-3 text-start shadow-soft transition-colors',
                  active ? 'bg-primary/12 ring-1 ring-primary/40' : 'bg-card hover:bg-muted',
                )}
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                  {active && playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4 rtl:-scale-x-100" aria-hidden />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{ar ? surah.name_ar : surah.name_en}</span>
                  <span className="numerals-ltr block text-xs text-muted-foreground">
                    {surah.id} · {surah.ayah_count} {ar ? 'آية' : 'ayahs'}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <audio
        ref={audioRef}
        src={src}
        preload="none"
        onEnded={() => {
          if (current && current < 114) setCurrent(current + 1);
          else setPlaying(false);
        }}
      />
    </div>
  );
}
