import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale } from '@/lib/i18n';
import { formatNumber } from '@/lib/numbers';
import { seerahBook, seerahChapter } from '@/lib/seerah';
import { SeerahPosition } from '@/components/seerah/seerah-position';
import { ReadingProgress } from '@/components/seerah/reading-progress';
import { BookmarkButton, RestoreScroll } from '@/components/reading/bookmark-button';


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
  const LIMIT = 420;
  const out: string[] = [];
  let current = '';

  // A sentence longer than the limit is cut at a comma, else at a space: the
  // printed page breaks are not in the digital text, and a twelve-line wall is
  // not something anyone reads on a phone.
  const push = (piece: string) => {
    let rest = piece.trim();
    while (rest.length > LIMIT) {
      const comma = rest.lastIndexOf('، ', LIMIT);
      const space = rest.lastIndexOf(' ', LIMIT);
      const cut = comma > LIMIT * 0.5 ? comma + 1 : space > LIMIT * 0.5 ? space : LIMIT;
      out.push(rest.slice(0, cut).trim());
      rest = rest.slice(cut).trim();
    }
    if (!rest) return;
    if (current && current.length + rest.length > LIMIT) {
      out.push(current.trim());
      current = rest;
    } else {
      current += ` ${rest}`;
    }
  };

  for (const sentence of text.split(/(?<=[.؟!])\s+/)) push(sentence);
  if (current.trim()) out.push(current.trim());
  return out;
}

export const dynamicParams = false;
export function generateStaticParams() { return seerahBook().chapters.map(c=>({id:String(c.id)})); }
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
    <div className="flex flex-col gap-6 pb-44 md:pb-16">
      <SeerahPosition id={chapter.id} title={chapter.title} />
      <RestoreScroll />
      <ReadingProgress title={chapter.title} />

      <header className="flex flex-col gap-2">
        <Link href="/seerah" className="text-caption text-muted-foreground hover:text-foreground">
          {ar ? 'السيرة النبوية' : 'Seerah'}
        </Link>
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

      <nav className="sticky bottom-20 z-20 -mx-4 flex items-center justify-between gap-3 border-t border-border bg-background/95 px-4 py-3 text-caption shadow-[0_-8px_16px_-12px_rgba(0,0,0,0.35)] backdrop-blur md:bottom-0">
        {previous ? (
          <Link href={`/seerah/${previous.id}`} className="rounded-full border border-border px-3 py-1.5">
            {ar ? 'الفصل السابق' : 'Previous'}
          </Link>
        ) : (
          <span />
        )}
        <span className="numerals-ltr text-muted-foreground">
          {formatNumber(chapter.id)} / {formatNumber(chapters.length)}
        </span>
        {next ? (
          <Link href={`/seerah/${next.id}`} className="rounded-full border border-border px-3 py-1.5">
            {ar ? 'الفصل التالي' : 'Next'}
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}
