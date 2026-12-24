import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/ui/page-header';
import { getLocale } from '@/lib/i18n';
import { formatNumber } from '@/lib/numbers';
import { seerahBook, seerahChapter } from '@/lib/seerah';
import { SeerahPosition } from '@/components/seerah/seerah-position';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const chapter = seerahChapter(Number(id));
  return { title: chapter ? chapter.title : 'السيرة النبوية' };
}

export default async function SeerahChapterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const chapter = seerahChapter(Number(id));
  if (!chapter) notFound();

  const locale = await getLocale();
  const ar = locale === 'ar';
  const chapters = seerahBook().chapters;
  const position = chapters.findIndex((item) => item.id === chapter.id);
  const previous = position > 0 ? chapters[position - 1] : null;
  const next = position < chapters.length - 1 ? chapters[position + 1] : null;

  return (
    <div className="flex flex-col gap-5">
      <SeerahPosition id={chapter.id} title={chapter.title} />
      <PageHeader title={chapter.title} />

      <article className="whitespace-pre-line text-[17px] leading-[2.1]" dir="auto">
        {chapter.text}
      </article>

      <nav className="flex items-center justify-between gap-3 border-t border-border pt-4 text-xs">
        {previous ? (
          <a href={`/seerah/${previous.id}`} className="rounded-full border border-border bg-card px-3 py-1.5">
            {ar ? 'السابق' : 'Previous'}
          </a>
        ) : (
          <span />
        )}
        <span className="numerals-ltr text-muted-foreground">
          {formatNumber(chapter.id)} / {formatNumber(chapters.length)}
        </span>
        {next ? (
          <a href={`/seerah/${next.id}`} className="rounded-full border border-border bg-card px-3 py-1.5">
            {ar ? 'التالي' : 'Next'}
          </a>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}
