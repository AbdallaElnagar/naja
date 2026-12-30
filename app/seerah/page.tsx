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
      {/* The Prophet ﷺ himself opens the page: his full name and lineage,
          before the book that tells his story. */}
      <section className="relative overflow-hidden rounded-[2rem] border border-[hsl(42_62%_60%/0.45)] bg-[linear-gradient(165deg,hsl(162_58%_18%),hsl(168_60%_10%)_70%)] px-5 py-8 text-center shadow-soft">
        <div aria-hidden className="pattern-islamic absolute inset-0 opacity-70" />
        <div
          aria-hidden
          className="absolute inset-x-10 top-0 h-px bg-[linear-gradient(90deg,transparent,hsl(42_62%_60%/0.8),transparent)]"
        />
        <div className="relative flex flex-col items-center">
          <span aria-hidden className="flex items-center gap-2">
            <span className="h-px w-10 bg-[hsl(42_62%_60%/0.6)]" />
            <span className="size-2 rotate-45 bg-[hsl(42_62%_60%)]" />
            <span className="h-px w-10 bg-[hsl(42_62%_60%/0.6)]" />
          </span>
          <p className="mt-4 text-xs font-semibold tracking-wide text-[hsl(42_62%_72%)]">
            {ar ? 'السيرة النبوية' : 'The Prophetic Seerah'}
          </p>
          <h1 className="mt-3 text-center font-quran text-[34px] font-normal leading-[58px] text-[hsl(45_60%_97%)]">
            محمد بن عبد الله بن عبد المطلب بن هاشم{' '}
            <span className="text-[hsl(42_62%_65%)]">ﷺ</span>
          </h1>
          <p className="mt-2 max-w-md text-sm leading-7 text-[hsl(45_40%_88%)]">
            {ar
              ? 'خاتم الأنبياء والمرسلين، أرسله الله رحمةً للعالمين. وُلد بمكة المكرمة، وبُعث على رأس أربعين سنة، وهاجر إلى المدينة المنورة.'
              : 'The Seal of the Prophets and Messengers, sent as a mercy to the worlds. Born in Makkah, called to prophethood at forty, and migrated to Madinah.'}
          </p>
          <div
            className="mt-5 flex flex-wrap items-center justify-center gap-x-2 gap-y-2"
            aria-label={ar ? 'نسبه الشريف' : 'His noble lineage'}
          >
            {['محمد', 'عبد الله', 'عبد المطلب', 'هاشم'].map((name, index) => (
              <span key={name} className="flex items-center gap-2">
                {index > 0 ? <span className="text-xs text-[hsl(42_62%_72%)]">بن</span> : null}
                <span className="rounded-full border border-[hsl(42_62%_60%/0.5)] bg-[hsl(45_60%_97%/0.06)] px-3.5 py-1.5 text-sm font-semibold text-[hsl(45_60%_97%)]">
                  {name}
                </span>
              </span>
            ))}
          </div>
        </div>
        <div
          aria-hidden
          className="absolute inset-x-10 bottom-0 h-px bg-[linear-gradient(90deg,transparent,hsl(42_62%_60%/0.8),transparent)]"
        />
      </section>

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
