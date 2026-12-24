import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale } from '@/lib/i18n';
import { formatNumber } from '@/lib/numbers';
import { seerahBook, seerahChapter } from '@/lib/seerah';
import { SeerahPosition } from '@/components/seerah/seerah-position';
import { ReadingProgress } from '@/components/seerah/reading-progress';
import { BookmarkButton, RestoreScroll } from '@/components/reading/bookmark-button';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const chapter = seerahChapter(Number(id));
  return { title: chapter ? chapter.title : 'السيرة النبوية' };
}

/**
 * Breaks a chapter into paragraphs at sentence ends, roughly every 400
 * characters, so a wall of text becomes something a reader can hold. No word is
 * added, removed or reordered — only the line breaks change.
 */
function paragraphs(text: string): string[] {
  const sentences = text.split(/(?<=[.؟!])\s+/);
  const out: string[] = [];
  let current = '';
  for (const sentence of sentences) {
    if (current && current.length + sentence.length > 420) {
      out.push(current.trim());
      current = '';
    }
    current += `${sentence} `;
  }
  if (current.trim()) out.push(current.trim());
  return out;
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
  const body = paragraphs(chapter.text);

  return (
    <div className="flex flex-col gap-6">
      <SeerahPosition id={chapter.id} title={chapter.title} />
      <RestoreScroll />
      <ReadingProgress title={chapter.title} />

      <header className="flex flex-col gap-2">
        <a href="/seerah" className="text-caption text-muted-foreground hover:text-foreground">
          {ar ? 'السيرة النبوية' : 'Seerah'}
        </a>
        <h1 className="text-title font-semibold leading-[1.5]">{chapter.title}</h1>
        <div className="flex items-center justify-between gap-3">
          <span className="numerals-ltr text-caption text-muted-foreground">
            {formatNumber(chapter.id)} / {formatNumber(chapters.length)}
          </span>
          <BookmarkButton
            book="seerah"
            href={`/seerah/${chapter.id}`}
            title={chapter.title}
            labels={{
              add: ar ? 'علامة' : 'Bookmark',
              added: ar ? 'مضافة' : 'Bookmarked',
              saved: ar ? 'اتحفظت' : 'Saved',
            }}
          />
        </div>
      </header>

      <article className="mx-auto flex w-full max-w-[34ch] flex-col gap-5 text-lead leading-[2] sm:max-w-[38ch]" dir="auto">
        {body.map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </article>

      <nav className="sticky bottom-16 z-20 -mx-4 flex items-center justify-between gap-3 border-t border-border bg-background/95 px-4 py-3 text-caption backdrop-blur md:bottom-0">
        {previous ? (
          <a href={`/seerah/${previous.id}`} className="rounded-full border border-border px-3 py-1.5">
            {ar ? 'الفصل السابق' : 'Previous'}
          </a>
        ) : (
          <span />
        )}
        <span className="numerals-ltr text-muted-foreground">
          {formatNumber(chapter.id)} / {formatNumber(chapters.length)}
        </span>
        {next ? (
          <a href={`/seerah/${next.id}`} className="rounded-full border border-border px-3 py-1.5">
            {ar ? 'الفصل التالي' : 'Next'}
          </a>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}
