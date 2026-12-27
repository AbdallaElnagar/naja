'use client';
import * as React from 'react';
import type { Ayah, Surah } from '@/lib/quran';
import { AyahSheet } from '@/components/quran/ayah-sheet';

export type MushafWord = [number, number, string]; // surah, ayah, text ('' = ayah end marker)

/** True Madinah 15-line page: exact printed line breaks (Quran.com line data),
 *  each line stretched edge-to-edge like the printed mushaf. */
export function MushafLines({ lines, ayahs, surahs, locale, basmala }: {
  lines: MushafWord[][]; ayahs: Ayah[]; surahs: Surah[]; locale: 'ar' | 'en'; basmala?: string | null;
}) {
  const ar = locale === 'ar';
  const byKey = new Map(ayahs.map((a) => [`${a.surah_id}:${a.ayah_number}`, a]));
  const surahById = new Map(surahs.map((s) => [s.id, s]));
  const [picked, setPicked] = React.useState<Ayah | null>(null);
  const seenSurahStart = new Set<number>();

  return (
    <div className="mushaf-lines" dir="rtl">
      {lines.map((line, li) => {
        const first = line[0];
        const startsSurah = first && first[1] === 1 && line.some((w) => w[2]) &&
          ayahs.some((a) => a.surah_id === first[0] && a.ayah_number === 1) && !seenSurahStart.has(first[0]);
        if (startsSurah) seenSurahStart.add(first[0]);
        const surah = first ? surahById.get(first[0]) : undefined;
        return (
          <React.Fragment key={li}>
            {startsSurah && surah ? (
              <div className="mushaf-surah-band"><span className="mushaf-surah-band__name">{ar ? `سورة ${surah.name_ar}` : surah.name_en}</span></div>
            ) : null}
            {startsSurah && basmala && first[0] !== 1 && first[0] !== 9 ? <div className="mushaf-basmala">{basmala}</div> : null}
            <div className="mushaf-line">
              {line.map((w, wi) => {
                const ayah = byKey.get(`${w[0]}:${w[1]}`);
                if (!w[2]) return <span key={wi} className="ayah-mark mushaf-line-mark" aria-label={String(w[1])}>{'\u06DD'}{w[1]}</span>;
                return (
                  <span key={wi} role="button" tabIndex={0} className="mushaf-line-word"
                    aria-label={ar ? `أدوات الآية ${w[1]}` : `Ayah ${w[1]} tools`}
                    onClick={() => ayah && setPicked(ayah)}
                    onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && ayah) { e.preventDefault(); setPicked(ayah); } }}>{w[2]}</span>
                );
              })}
            </div>
          </React.Fragment>
        );
      })}
      <AyahSheet surahId={picked?.surah_id ?? null} ayahNumber={picked?.ayah_number ?? null}
        ayahId={picked?.id ?? null} page={picked?.page}
        surahName={picked ? (ar ? `سورة ${surahById.get(picked.surah_id)?.name_ar ?? ''}` : surahById.get(picked.surah_id)?.name_en ?? '') : undefined}
        text={picked?.text_uthmani} locale={locale} onClose={() => setPicked(null)} />
    </div>
  );
}
