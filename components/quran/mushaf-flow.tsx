'use client';

import * as React from 'react';
import type { Ayah, Surah } from '@/lib/quran';
import { formatNumber } from '@/lib/numbers';
import { AyahSheet } from '@/components/quran/ayah-sheet';

const ayahNumber = new Intl.NumberFormat('en-US');

/**
 * Continuous mushaf flow: the ayat of one page run together as one justified
 * paragraph, each closed by the printed end-of-ayah rosette (U+06DD) with its
 * number inside. The mark sits in the same text run as its verse, so nothing
 * separates it from the last word.
 */
export function MushafFlow({
  ayahs,
  surahs,
  locale,
  showSurahBand = true,
  basmala,
}: {
  ayahs: Ayah[];
  surahs: Surah[];
  locale: 'ar' | 'en';
  showSurahBand?: boolean;
  /** The basmala line drawn above a surah that opens on this page (not an ayah). */
  basmala?: string | null;
}) {
  const ar = locale === 'ar';
  const byId = new Map(surahs.map((surah) => [surah.id, surah]));
  // Tapping a verse opens its tools sheet (play, tafsir, stop mark, favorite, share); the whole verse is the hit
  // area, because a word on its own has no separate entry in the source.
  const [picked, setPicked] = React.useState<{ surahId: number; ayahNumber: number; ayahId: number; page: number; text: string } | null>(null);
  // A short page has little text, so justify stretches the words and the marks crowd
  // the line below; give those pages more air between the lines.
  const airy = ayahs.length <= 8;
  const bands = new Set<number>();

  return (
    <div className={airy ? 'quran-text mushaf-flow is-airy' : 'quran-text mushaf-flow'} dir="rtl">
      {ayahs.map((ayah) => {
        const startsSurah = showSurahBand && ayah.ayah_number === 1 && !bands.has(ayah.surah_id);
        if (startsSurah) bands.add(ayah.surah_id);
        const surah = byId.get(ayah.surah_id);
        const opensSurah = ayah.ayah_number === 1 && ayah.surah_id !== 1 && ayah.surah_id !== 9;
        return (
          <span key={ayah.id}>
            {startsSurah && surah ? (
              <span className="mushaf-surah-band">
                <span className="mushaf-surah-band__name">{ar ? `سورة ${surah.name_ar}` : surah.name_en}</span>
              </span>
            ) : null}
            {opensSurah && basmala ? <span className="mushaf-basmala">{basmala}</span> : null}
            <span
              id={`ayah-${ayah.ayah_number}`}
              data-ayah={ayah.ayah_number}
              data-ayah-id={ayah.id}
              data-surah-id={ayah.surah_id}
              role="button"
              tabIndex={0}
              aria-label={ar ? `أدوات الآية ${ayah.ayah_number}` : `Ayah ${ayah.ayah_number} tools`}
              onClick={() => setPicked({ surahId: ayah.surah_id, ayahNumber: ayah.ayah_number, ayahId: ayah.id, page: ayah.page, text: ayah.text_uthmani })}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  setPicked({ surahId: ayah.surah_id, ayahNumber: ayah.ayah_number, ayahId: ayah.id, page: ayah.page, text: ayah.text_uthmani });
                }
              }}
              className="mushaf-ayah scroll-mt-24 cursor-pointer"
            >
              {ayah.text_uthmani}
              {/* U+06DD encloses the digits that follow it, so the mark and its
                  number must stay in one text run - splitting them draws the
                  number outside the rosette. */}
              <span className="ayah-mark" aria-label={formatNumber(ayah.ayah_number)}>
                {'\u06DD'}
                {ayahNumber.format(ayah.ayah_number)}
              </span>
            </span>
            {ayah.sajda ? <span className="mushaf-sajda">{ar ? '۩ سجدة' : '۩ sajda'}</span> : null}{' '}
          </span>
        );
      })}
      <AyahSheet
        surahId={picked?.surahId ?? null}
        ayahNumber={picked?.ayahNumber ?? null}
        ayahId={picked?.ayahId ?? null}
        page={picked?.page}
        surahName={picked ? (ar ? `سورة ${byId.get(picked.surahId)?.name_ar ?? ''}` : byId.get(picked.surahId)?.name_en ?? '') : undefined}
        text={picked?.text}
        locale={locale}
        onClose={() => setPicked(null)}
      />
    </div>
  );
}
