import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { getLocale } from '@/lib/i18n';
import { formatNumber } from '@/lib/numbers';
import { hadithBranchRows, hadithCategory, hadithChildren } from '@/lib/hadiths';
import { BookmarkButton } from '@/components/reading/bookmark-button';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 40;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const category = hadithCategory(Number(id));
  return { title: category ? category.title : 'الأحاديث' };
}

export default async function HadithCategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { id } = await params;
  const category = hadithCategory(Number(id));
  if (!category) notFound();

  const { page } = await searchParams;
  const locale = await getLocale();
  const ar = locale === 'ar';
  // The branch, not just this category's own links: a heading category shows
  // everything under it, so it is never empty while its children hold hadith.
  const rows = hadithBranchRows(category.id);
  const children = hadithChildren(category.id);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(pages, Math.max(1, Number.parseInt(page ?? '1', 10) || 1));
  const from = (current - 1) * PAGE_SIZE;
  const shown = rows.slice(from, from + PAGE_SIZE);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <PageHeader title={category.title} />
        <BookmarkButton
          book="hadith"
          href={`/hadiths/${category.id}`}
          title={category.title}
          labels={{ add: ar ? 'علامة' : 'Bookmark', added: ar ? 'مضافة' : 'Bookmarked', saved: ar ? 'اتحفظت' : 'Saved' }}
        />
      </div>

      <p className="text-xs leading-6 text-muted-foreground">
        {rows.length === 0
          ? ar
            ? 'مفيش أحاديث في القسم ده'
            : 'No hadith in this category'
          : ar
            ? `${formatNumber(rows.length)} حديث — القسم ده وكل أقسامه الفرعية، والحديث المكرر بيتحسب مرة واحدة.`
            : `${formatNumber(rows.length)} hadith in this category and its sub-categories, counted once.`}
      </p>

      {children.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {children.map((child) => (
            <Link
              key={child.id}
              href={`/hadiths/${child.id}`}
              className="rounded-full border border-border bg-card px-3 py-1.5 text-xs hover:border-primary/40"
            >
              {child.title}
              <span className="numerals-ltr ms-2 text-muted-foreground">({formatNumber(child.branch)})</span>
            </Link>
          ))}
        </div>
      ) : null}

      {rows.length === 0 ? (
        <EmptyState title={ar ? 'مفيش أحاديث في القسم ده' : 'No hadith in this category'} />
      ) : (
        <>
          <ul className="flex flex-col gap-3" data-hadith-list>
            {shown.map((hadith) => (
              <li key={hadith.id} data-hadith className="rounded-2xl border border-border bg-card p-4 shadow-card">
                {hadith.title ? <h2 className="mb-2 text-sm font-semibold text-accent-ink">{hadith.title}</h2> : null}
                <p className="text-[16px] leading-9" dir="auto">
                  {hadith.text}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/70 pt-2 text-xs text-muted-foreground">
                  {hadith.grade ? <span className="rounded-full bg-muted px-2 py-0.5">{hadith.grade}</span> : null}
                  {hadith.attribution ? <span dir="auto">{hadith.attribution}</span> : null}
                </div>
                {hadith.reference ? (
                  <details className="mt-2 rounded-xl bg-muted/40 px-3 py-2">
                    <summary className="cursor-pointer text-xs text-accent-ink">
                      {ar ? 'التخريج والمراجع' : 'References'}
                    </summary>
                    <p className="mt-2 text-[12px] leading-7 text-muted-foreground" dir="auto">
                      {hadith.reference}
                    </p>
                  </details>
                ) : null}
                {hadith.explanation ? (
                  <details className="mt-2 rounded-xl bg-muted/40 px-3 py-2 text-sm leading-8">
                    <summary className="cursor-pointer text-xs text-accent-ink">{ar ? 'الشرح' : 'Explanation'}</summary>
                    <p className="mt-2" dir="auto">
                      {hadith.explanation}
                    </p>
                  </details>
                ) : null}
              </li>
            ))}
          </ul>

          {pages > 1 ? (
            <nav className="flex items-center justify-between gap-3 text-xs" aria-label={ar ? 'التنقل بين الصفحات' : 'Pages'}>
              {current > 1 ? (
                <Link
                  href={`/hadiths/${category.id}?page=${current - 1}`}
                  className="rounded-full border border-border bg-card px-3 py-1.5"
                >
                  {ar ? 'السابق' : 'Previous'}
                </Link>
              ) : (
                <span />
              )}
              <span className="numerals-ltr text-muted-foreground">
                {formatNumber(from + 1)}–{formatNumber(from + shown.length)} / {formatNumber(rows.length)}
              </span>
              {current < pages ? (
                <Link
                  href={`/hadiths/${category.id}?page=${current + 1}`}
                  className="rounded-full border border-border bg-card px-3 py-1.5"
                >
                  {ar ? 'التالي' : 'Next'}
                </Link>
              ) : (
                <span />
              )}
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
