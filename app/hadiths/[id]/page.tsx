import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { getLocale } from '@/lib/i18n';
import { formatNumber } from '@/lib/numbers';
import { hadithBranchRows, hadithCategory, hadithChildren, hadithIndex } from '@/lib/hadiths';
import { BookmarkButton } from '@/components/reading/bookmark-button';
import { HadithListClient } from '@/components/hadiths/hadith-list-client';


export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const category = hadithCategory(Number(id));
  return { title: category ? category.title : 'الأحاديث' };
}

export const dynamicParams = false;
export function generateStaticParams() { return hadithIndex().categories.map(c=>({id:String(c.id)})); }
export default async function HadithCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const category = hadithCategory(Number(id));
  if (!category) notFound();

  const locale = await getLocale();
  const ar = locale === 'ar';
  // The branch, not just this category's own links: a heading category shows
  // everything under it, so it is never empty while its children hold hadith.
  const rows = hadithBranchRows(category.id);
  const children = hadithChildren(category.id);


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
        <HadithListClient categoryId={category.id} ar={ar} />
      )}
    </div>
  );
}
