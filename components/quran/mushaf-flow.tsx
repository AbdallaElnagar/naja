import type { Ayah, Surah } from '@/lib/quran';
import { formatNumber } from '@/lib/i18n';

const ayahNumber = new Intl.NumberFormat('en-US');

/**
 * Continuous mushaf flow: the ayat of one page run together as one justified
 * paragraph, each closed by a small rosette carrying its number, exactly like a
 * printed page. A surah band is drawn only where a surah actually begins.
 */
export function MushafFlow({
  ayahs,
  surahs,
  locale,
  showSurahBand = true,
}: {
  ayahs: Ayah[];
  surahs: Surah[];
  locale: 'ar' | 'en';
  showSurahBand?: boolean;
}) {
  const ar = locale === 'ar';
  const byId = new Map(surahs.map((surah) => [surah.id, surah]));
  const bands = new Set<number>();

  return (
    <div className="quran-text mushaf-flow" dir="rtl">
      {ayahs.map((ayah) => {
        const startsSurah = showSurahBand && ayah.ayah_number === 1 && !bands.has(ayah.surah_id);
        if (startsSurah) bands.add(ayah.surah_id);
        const surah = byId.get(ayah.surah_id);
        return (
          <span key={ayah.id}>
            {startsSurah && surah ? (
              <span className="mushaf-surah-band">
                <span className="mushaf-surah-band__name">
                  {ar ? `سورة ${surah.name_ar}` : surah.name_en}
                </span>
              </span>
            ) : null}
            <span
              id={`ayah-${ayah.ayah_number}`}
              data-ayah={ayah.ayah_number}
              data-ayah-id={ayah.id}
              data-surah-id={ayah.surah_id}
              className="mushaf-ayah scroll-mt-24"
            >
              {ayah.text_uthmani}
            </span>
            <span className="ayah-mark" aria-label={formatNumber(ayah.ayah_number, locale)}>
              {'\u06DD'}
              {ayahNumber.format(ayah.ayah_number)}
            </span>
            {ayah.sajda ? <span className="mushaf-sajda">{ar ? '۩ سجدة' : '۩ sajda'}</span> : null}{' '}
          </span>
        );
      })}
    </div>
  );
}
