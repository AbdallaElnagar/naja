import Link from 'next/link';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { getLocale } from '@/lib/i18n';
import { formatNumber } from '@/lib/numbers';
import { divisions } from '@/lib/quran-divisions';

export const metadata: Metadata = { title: 'أجزاء المصحف' };
export const dynamic = 'force-dynamic';

export default async function DivisionsPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';
  const { juz, hizb, rub } = divisions();

  const section = (title: string, items: typeof juz, unit: string) => (
    <section className="flex flex-col gap-2">
      <h2 className="text-body font-medium">{title}</h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {items.map((item) => (
          <Link key={item.number} href={`/quran/page/${item.page}`} className="block">
            <Card className="h-full min-h-[76px] transition-colors duration-150 hover:border-primary/40">
              <CardContent className="flex h-full flex-col justify-between gap-1 pt-4">
                <span className="text-body font-medium">
                  {unit} {formatNumber(item.number)}
                </span>
                <span className="truncate text-caption text-muted-foreground">
                  {item.surahName} · {formatNumber(item.ayahNumber)}
                </span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </section>
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={ar ? 'أجزاء وأحزاب' : 'Juz and hizb'} />
      {section(ar ? 'الأجزاء' : 'Juz', juz, ar ? 'الجزء' : 'Juz')}
      {section(ar ? 'الأحزاب' : 'Hizb', hizb, ar ? 'الحزب' : 'Hizb')}
      {section(ar ? 'الأرباع' : 'Rub', rub, ar ? 'الربع' : 'Rub')}
    </div>
  );
}
