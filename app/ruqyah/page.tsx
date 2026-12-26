import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { RuqyahClient, type RuqyahItem } from '@/components/features/ruqyah-client';
import { getSurah } from '@/lib/quran';
import { getLocale } from '@/lib/i18n';

export const metadata: Metadata = { title: 'الرقية الشرعية' };
export const dynamic = 'force-dynamic';

/**
 * The ruqyah verses come from the same checked Quran snapshot as the mushaf;
 * the duas are the well-known authentic ones, with their references.
 */
export default async function RuqyahPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';

  const verse = async (surahId: number, from: number, to = from) => {
    const surah = await getSurah(surahId);
    if (!surah) return '';
    return surah.ayahs
      .filter((ayah) => ayah.ayah_number >= from && ayah.ayah_number <= to)
      .map((ayah) => ayah.text_uthmani)
      .join(' ');
  };

  const items: RuqyahItem[] = [
    { title: ar ? 'سورة الفاتحة' : 'Al-Fatiha', text: await verse(1, 1, 7), repeat: 7, reference: ar ? 'الفاتحة 1-7' : 'Al-Fatiha 1-7' },
    { title: ar ? 'آية الكرسي' : 'Ayat al-Kursi', text: await verse(2, 255), repeat: 1, reference: ar ? 'البقرة 255' : 'Al-Baqarah 255' },
    { title: ar ? 'خواتيم سورة البقرة' : 'End of Al-Baqarah', text: await verse(2, 285, 286), repeat: 1, reference: ar ? 'البقرة 285-286' : 'Al-Baqarah 285-286' },
    { title: ar ? 'سورة الإخلاص' : 'Al-Ikhlas', text: await verse(112, 1, 4), repeat: 3, reference: ar ? 'الإخلاص' : 'Al-Ikhlas' },
    { title: ar ? 'سورة الفلق' : 'Al-Falaq', text: await verse(113, 1, 5), repeat: 3, reference: ar ? 'الفلق' : 'Al-Falaq' },
    { title: ar ? 'سورة الناس' : 'An-Nas', text: await verse(114, 1, 6), repeat: 3, reference: ar ? 'الناس' : 'An-Nas' },
    {
      title: ar ? 'دعاء الشفاء' : 'Dua for healing',
      text: 'اللَّهُمَّ رَبَّ النَّاسِ، أَذْهِبِ الْبَأْسَ، اشْفِ أَنْتَ الشَّافِي، لَا شِفَاءَ إِلَّا شِفَاؤُكَ، شِفَاءً لَا يُغَادِرُ سَقَمًا',
      repeat: 3,
      reference: ar ? 'متفق عليه' : 'Bukhari & Muslim',
    },
    {
      title: ar ? 'بسم الله أرقيك' : 'Bismillah arqik',
      text: 'بِسْمِ اللَّهِ أَرْقِيكَ، مِنْ كُلِّ شَيْءٍ يُؤْذِيكَ، مِنْ شَرِّ كُلِّ نَفْسٍ أَوْ عَيْنِ حَاسِدٍ، اللَّهُ يَشْفِيكَ، بِسْمِ اللَّهِ أَرْقِيكَ',
      repeat: 3,
      reference: ar ? 'مسلم' : 'Muslim',
    },
    {
      title: ar ? 'أعوذ بكلمات الله التامات' : 'A’udhu bi kalimatillah',
      text: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
      repeat: 3,
      reference: ar ? 'مسلم' : 'Muslim',
    },
    {
      title: ar ? 'أسأل الله العظيم' : 'As’alullah al-Azim',
      text: 'أَسْأَلُ اللَّهَ الْعَظِيمَ رَبَّ الْعَرْشِ الْعَظِيمِ أَنْ يَشْفِيَكَ',
      repeat: 7,
      reference: ar ? 'أبو داود والترمذي' : 'Abu Dawud & Tirmidhi',
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
      <PageHeader title={ar ? 'الرقية الشرعية' : 'Ruqyah'} />
      <RuqyahClient items={items.filter((item) => item.text)} locale={locale} />
    </div>
  );
}
