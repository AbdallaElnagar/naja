import Link from 'next/link';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { getLocale } from '@/lib/i18n';
import { formatNumber } from '@/lib/numbers';
import { hadithIndex, hadithLeaves, hadithRoots } from '@/lib/hadiths';
import { HadithSearch } from '@/components/hadiths/hadith-search';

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

      <HadithSearch
        labels={{
          placeholder: ar ? 'ابحث في نص الأحاديث' : 'Search the hadith text',
          empty: ar ? 'مفيش نتايج.' : 'No results.',
          loading: ar ? 'بيحمّل' : 'loading',
          hint: ar ? 'اكتب حرفين على الأقل.' : 'Type at least two letters.',
          showing: ar ? 'بيظهر {shown} من {total} نتيجة' : 'Showing {shown} of {total} results',
        }}
      />

      <Link
        href="/seerah"
        className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm"
      >
        <span className="text-muted-foreground">{ar ? 'السيرة النبوية كاملة' : 'The full Seerah'}</span>
        <span className="font-medium">الفصول في سيرة الرسول — ابن كثير</span>
      </Link>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {roots.map((category, index) => (
          <Link
            key={category.id}
            href={`/hadiths/${category.id}`}
            className={`block ${roots.length % 2 === 1 && index === roots.length - 1 ? 'col-span-2' : ''}`}
          >
            <Card className="h-full min-h-[92px] transition-colors duration-150 hover:border-primary/40">
              <CardContent className="flex h-full flex-col justify-between gap-1 pt-5">
                <span className="text-body font-medium leading-7">{category.title}</span>
                <span className="numerals-ltr text-caption text-muted-foreground">{formatNumber(category.branch)}</span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {hadithLeaves()
          .slice()
          .sort((a, b) => b.branch - a.branch)
          .slice(0, 12)
          .map((leaf) => (
            <Link
              key={leaf.id}
              href={`/hadiths/${leaf.id}`}
              className="rounded-full border border-border bg-card px-3 py-1.5 text-xs hover:border-primary/40"
            >
              {leaf.title}
              <span className="numerals-ltr ms-2 text-muted-foreground">({formatNumber(leaf.branch)})</span>
            </Link>
          ))}
      </div>
    </div>
  );
}
