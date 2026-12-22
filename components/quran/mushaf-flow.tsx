import type { Ayah, Surah } from '@/lib/quran';
import { formatNumber } from '@/lib/i18n';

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
              className="mushaf-ayah scroll-mt-24"
            >
              {ayah.text_uthmani}
              {/* U+06DD encloses the digits that follow it, so the mark and its
                  number must stay in one text run - splitting them draws the
                  number outside the rosette. */}
              <span className="ayah-mark" aria-label={formatNumber(ayah.ayah_number, locale)}>
                {'\u06DD'}
                {ayahNumber.format(ayah.ayah_number)}
              </span>
            </span>
            {ayah.sajda ? <span className="mushaf-sajda">{ar ? '۩ سجدة' : '۩ sajda'}</span> : null}{' '}
          </span>
        );
      })}
    </div>
  );
}
