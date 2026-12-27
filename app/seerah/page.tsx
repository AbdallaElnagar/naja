import Link from 'next/link';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { getLocale } from '@/lib/i18n';
import { formatNumber } from '@/lib/numbers';
import { seerahBook } from '@/lib/seerah';
import { SeerahResume } from '@/components/seerah/seerah-position';
import { TextSearch } from '@/components/shared/text-search';
import { SeerahAudio } from '@/components/seerah/seerah-audio';

export const metadata: Metadata = { title: 'السيرة النبوية' };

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

      <SeerahAudio />

      <SeerahResume label={ar ? 'كمّل من حيث وقفت' : 'Continue reading'} />

      <TextSearch
        indexUrl="/data/seerah/search.json"
        hrefPrefix="/seerah/"
        labels={{
          placeholder: ar ? 'ابحث في السيرة' : 'Search the Seerah',
          empty: ar ? 'مفيش نتايج.' : 'No results.',
          loading: ar ? 'بيحمّل' : 'loading',
          hint: ar ? 'اكتب حرفين على الأقل.' : 'Type at least two letters.',
          showing: ar ? 'بيظهر {shown} من {total} نتيجة' : 'Showing {shown} of {total} results',
        }}
      />

      <div className="grid grid-cols-2 gap-3">
        {book.chapters.map((chapter) => (
          <Link key={chapter.id} href={`/seerah/${chapter.id}`} className="block">
            <Card className="h-full min-h-[88px] transition-colors duration-150 hover:border-primary/40">
              <CardContent className="flex h-full flex-col justify-between gap-1 pt-5">
                <span className="line-clamp-2 text-body font-medium leading-7">{chapter.title}</span>
                <span className="numerals-ltr text-caption text-muted-foreground">{formatNumber(chapter.id)}</span>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
