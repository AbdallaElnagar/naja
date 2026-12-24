import { PageHeader } from '@/components/ui/page-header';
import { getDuas } from '@/lib/duas';
import { formatNumber, getLocale } from '@/lib/i18n';

export const metadata = { title: 'الأدعية' };

export default async function DuasPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';
  const duas = await getDuas();

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <PageHeader title={ar ? 'الأدعية' : 'Duas'} />
        <p className="text-sm text-muted-foreground">
          <span className="numerals-ltr">{formatNumber(duas.counts.items, locale)}</span>{' '}
          {ar ? 'دعاءً في' : 'duas in'}{' '}
          <span className="numerals-ltr">{formatNumber(duas.counts.categories, locale)}</span>{' '}
          {ar ? 'بابًا' : 'chapters'}
        </p>
      </div>

      {duas.categories.map((category) => (
        <section key={category.slug} className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-semibold">{category.title}</h2>
            <span className="numerals-ltr rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
              {formatNumber(category.items.length, locale)}
            </span>
          </div>
          {category.items.map((dua) => (
            <article key={dua.id} className="rounded-2xl border border-border bg-card p-4 shadow-card">
              <p className="text-[16px] leading-9" dir="auto">
                {dua.text_ar}
              </p>
              <div className="mt-3 border-t border-border/70 pt-2 text-[11px] leading-5 text-muted-foreground">
                {dua.reference}
              </div>
            </article>
          ))}
        </section>
      ))}

    </div>
  );
}
