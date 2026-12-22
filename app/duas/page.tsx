import { ExternalLink } from 'lucide-react';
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
        <h1 className="text-2xl font-semibold">{ar ? 'الأدعية' : 'Duas'}</h1>
        <p className="text-sm text-muted-foreground">
          <span className="numerals-ltr">{formatNumber(duas.counts.items, locale)}</span>{' '}
          {ar ? 'دعاءً في' : 'duas in'}{' '}
          <span className="numerals-ltr">{formatNumber(duas.counts.categories, locale)}</span>{' '}
          {ar ? 'بابًا، والنص والتخريج منقولان من' : 'chapters, texts and references from'}{' '}
          <a href="/licenses" className="text-accent-ink underline underline-offset-4">
            {ar ? 'صفحة المصادر' : 'the sources page'}
          </a>
          .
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
              <div className="mt-3 flex items-start justify-between gap-3 border-t border-border/70 pt-2 text-[11px] text-muted-foreground">
                <span className="leading-5">{dua.reference}</span>
                <a
                  href={dua.source_url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex shrink-0 items-center gap-1 text-accent-ink underline decoration-accent/40 underline-offset-4"
                >
                  {ar ? 'المصدر' : 'Source'}
                  <ExternalLink className="size-3" aria-hidden />
                </a>
              </div>
            </article>
          ))}
        </section>
      ))}

      <footer className="rounded-2xl bg-card p-4 text-xs leading-6 text-muted-foreground" dir="auto">
        {duas.source.attribution_text}
        <a
          href={duas.source.url}
          target="_blank"
          rel="noreferrer noopener"
          className="ms-2 inline-flex items-center gap-1 text-accent-ink underline decoration-accent/50 underline-offset-4"
        >
          {duas.source.name}
          <ExternalLink className="size-3" aria-hidden />
        </a>
      </footer>
    </div>
  );
}
