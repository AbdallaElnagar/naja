import { listSurahs } from '@/lib/quran';
import { getLocale } from '@/lib/i18n';
import { PageHeader } from '@/components/ui/page-header';
import { MujawwadPlayer } from '@/components/quran/mujawwad-player';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'المصحف المجود' };

export default async function MujawwadPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';
  const surahs = await listSurahs();
  return (
    <div className="flex flex-col gap-4 pb-24">
      <PageHeader title={ar ? 'المصحف المجود' : 'Mujawwad recitation'} />
      <p className="text-sm leading-7 text-muted-foreground">
        {ar
          ? 'تلاوة مجودة بطيئة بإتقان أحكام التجويد، سورة كاملة بصوت عبد الباسط عبد الصمد أو محمد صديق المنشاوي. مناسبة للسماع والتعلّم ومحاكاة الأداء.'
          : 'Slow mujawwad recitation, a whole surah at a time.'}
      </p>
      <MujawwadPlayer
        locale={locale}
        surahs={surahs.map((surah) => ({ id: surah.id, name_ar: surah.name_ar, name_en: surah.name_en, ayah_count: surah.ayah_count }))}
      />
    </div>
  );
}
