import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { getLocale } from '@/lib/i18n';
import { formatNumber } from '@/lib/numbers';
import { hadithCategory, hadithChildren, hadithRows } from '@/lib/hadiths';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const category = hadithCategory(Number(id));
  return { title: category ? category.title : 'الأحاديث' };
}

export default async function HadithCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const category = hadithCategory(Number(id));
  if (!category) notFound();

  const locale = await getLocale();
  const ar = locale === 'ar';
  const rows = hadithRows(category.id);
  const children = hadithChildren(category.id);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={category.title} />

      {children.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {children.map((child) => (
            <a
              key={child.id}
              href={`/hadiths/${child.id}`}
              className="rounded-full border border-border bg-card px-3 py-1.5 text-xs hover:border-primary/40"
            >
              {child.title}
              <span className="numerals-ltr ms-1.5 text-muted-foreground">{formatNumber(child.branch)}</span>
            </a>
          ))}
        </div>
      ) : null}

      {rows.length === 0 ? (
        <EmptyState title={ar ? 'مفيش أحاديث في القسم ده' : 'No hadith in this category'} />
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((hadith) => (
            <li key={hadith.id} className="rounded-2xl border border-border bg-card p-4 shadow-card">
              {hadith.title ? <h2 className="mb-2 text-sm font-semibold text-accent-ink">{hadith.title}</h2> : null}
              <p className="text-[16px] leading-9" dir="auto">
                {hadith.text}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
                {hadith.grade ? <span className="rounded-full bg-muted px-2 py-0.5">{hadith.grade}</span> : null}
                {hadith.attribution ? <span dir="auto">{hadith.attribution}</span> : null}
              </div>
              {hadith.reference ? (
                <details className="mt-2 rounded-xl bg-muted/40 px-3 py-2">
                  <summary className="cursor-pointer text-xs text-accent-ink">{ar ? 'التخريج والمراجع' : 'References'}</summary>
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
      )}
    </div>
  );
}
