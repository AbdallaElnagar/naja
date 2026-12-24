import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { getLocale } from '@/lib/i18n';
import { formatNumber } from '@/lib/numbers';
import { seerahBook } from '@/lib/seerah';
import { SeerahResume } from '@/components/seerah/seerah-position';
import { TextSearch } from '@/components/shared/text-search';

export const metadata: Metadata = { title: 'السيرة النبوية' };
export const dynamic = 'force-dynamic';

export default async function SeerahPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';
  const book = seerahBook();

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={book.book} />

      <p className="text-xs leading-6 text-muted-foreground">
        {book.author} — {formatNumber(book.chapters.length)} {ar ? 'فصلاً' : 'chapters'}
      </p>

      <SeerahResume label={ar ? 'كمّل من حيث وقفت' : 'Continue reading'} />

      <TextSearch
        indexUrl="/data/seerah/search.json"
        hrefFor={(id) => `/seerah/${id}`}
        labels={{
          placeholder: ar ? 'ابحث في السيرة' : 'Search the Seerah',
          empty: ar ? 'مفيش نتايج.' : 'No results.',
          loading: ar ? 'بيحمّل' : 'loading',
          hint: ar ? 'اكتب حرفين على الأقل.' : 'Type at least two letters.',
          showing: ar ? 'بيظهر {shown} من {total} نتيجة' : 'Showing {shown} of {total} results',
        }}
      />

      <Card>
        <CardContent className="pt-5">
          <ol className="flex flex-col divide-y divide-border/70">
            {book.chapters.map((chapter) => (
              <li key={chapter.id}>
                <a href={`/seerah/${chapter.id}`} className="flex items-center gap-3 py-2.5 text-sm hover:text-accent-ink">
                  <span className="numerals-ltr w-8 shrink-0 text-[11px] text-muted-foreground">{formatNumber(chapter.id)}</span>
                  <span className="min-w-0 flex-1">{chapter.title}</span>
                </a>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
