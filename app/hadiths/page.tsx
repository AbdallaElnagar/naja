import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { getLocale } from '@/lib/i18n';
import { formatNumber } from '@/lib/numbers';
import { hadithIndex, hadithLeaves, hadithRoots } from '@/lib/hadiths';

export const metadata: Metadata = { title: 'الأحاديث' };
export const dynamic = 'force-dynamic';

export default async function HadithsPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';
  const roots = hadithRoots();
  const index = hadithIndex();
  const leaves = hadithLeaves();

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={ar ? 'الأحاديث' : 'Hadith'} />

      <p className="text-xs leading-6 text-muted-foreground">
        {ar
          ? `${formatNumber(index.totals.hadiths)} حديث في ${formatNumber(leaves.length)} قسم — الحديث الواحد ممكن يظهر في أكتر من قسم، فالعدد الكلي بيتحسب مرة واحدة.`
          : `${formatNumber(index.totals.hadiths)} hadith in ${formatNumber(leaves.length)} categories. A hadith can sit in more than one category, so the total counts it once.`}
      </p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {roots.map((category) => (
          <a key={category.id} href={`/hadiths/${category.id}`} className="block">
            <Card className="h-full transition-colors duration-150 hover:border-primary/40">
              <CardContent className="flex h-full flex-col justify-between gap-2 pt-5">
                <span className="text-sm font-medium leading-6">{category.title}</span>
                <span className="numerals-ltr text-[11px] text-muted-foreground">
                  {formatNumber(category.branch)}
                </span>
              </CardContent>
            </Card>
          </a>
        ))}
      </div>
    </div>
  );
}
