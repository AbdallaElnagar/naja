import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { getLocale } from '@/lib/i18n';
import { formatNumber } from '@/lib/numbers';
import { hadithRoots } from '@/lib/hadiths';

export const metadata: Metadata = { title: 'الأحاديث' };
export const dynamic = 'force-dynamic';

export default async function HadithsPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';
  const roots = hadithRoots();

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={ar ? 'الأحاديث' : 'Hadith'} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {roots.map((category) => (
          <a key={category.id} href={`/hadiths/${category.id}`} className="block">
            <Card className="h-full transition-colors duration-150 hover:border-primary/40">
              <CardContent className="flex h-full flex-col justify-between gap-2 pt-5">
                <span className="text-sm font-medium leading-6">{category.title}</span>
                <span className="numerals-ltr text-[11px] text-muted-foreground">
                  {formatNumber(category.count)}
                </span>
              </CardContent>
            </Card>
          </a>
        ))}
      </div>
    </div>
  );
}
