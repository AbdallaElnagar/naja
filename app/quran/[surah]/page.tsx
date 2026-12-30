import { notFound } from 'next/navigation';
import { getSurah, listSurahs } from '@/lib/quran';
import { SurahViewRedirect } from '@/components/quran/surah-view-redirect';

type Params = { surah: string };
export const dynamicParams = false;
export async function generateStaticParams() {
  const surahs = await listSurahs();
  return surahs.map((surah) => ({ surah: String(surah.id) }));
}
export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const { surah } = await params;
  const found = await getSurah(Number(surah));
  if (!found) return { title: 'سورة غير موجودة' };
  return { title: `سورة ${found.name_ar}` };
}
/** The only Quran reader is the printed 15-line mushaf page. A surah link
 *  (or an #ayah-N link) lands on the mushaf page that holds it. */
export default async function SurahPage({ params }: { params: Promise<Params> }) {
  const { surah: raw } = await params;
  const id = Number(raw);
  if (!Number.isInteger(id)) notFound();
  const surah = await getSurah(id);
  if (!surah) notFound();
  const first = surah.ayahs[0];
  return (
    <article data-immersive className="mushaf-screen grid h-dvh place-items-center">
      <SurahViewRedirect page={first.page} ayah={first.ayah_number} pages={surah.ayahs.map((a) => a.page)} />
      <p className="font-quran text-2xl">سورة {surah.name_ar}</p>
    </article>
  );
}
