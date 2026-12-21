import { ExternalLink } from 'lucide-react';
import { getAzkar } from '@/lib/azkar';
import { dict, formatNumber, getLocale } from '@/lib/i18n';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export const metadata = { title: 'الأذكار' };

export default async function AzkarPage() {
  const locale = await getLocale();
  const t = dict(locale);
  const azkar = await getAzkar();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t['azkar.title']}</h1>
        <p className="text-sm text-muted-foreground">
          {locale === 'ar' ? (
            <>
              <span className="numerals-ltr">{formatNumber(azkar.counts.items, locale)}</span> ذكرًا في{' '}
              <span className="numerals-ltr">{formatNumber(azkar.counts.categories, locale)}</span> أبواب، منقولة حرفيًا من{' '}
              {azkar.source.name} مع درجة الحديث ومرجعه في كل ذكر.
            </>
          ) : (
            <>
              <span className="numerals-ltr">{formatNumber(azkar.counts.items, locale)}</span> azkar in{' '}
              <span className="numerals-ltr">{formatNumber(azkar.counts.categories, locale)}</span> categories, reproduced
              verbatim from {azkar.source.name} with each item&apos;s grade and reference.
            </>
          )}
        </p>
      </div>

      <nav className="flex flex-wrap gap-2">
        {azkar.categories.map((category) => (
          <a
            key={category.id}
            href={`#cat-${category.id}`}
            className="rounded-full bg-muted px-3 py-1.5 text-xs text-muted-foreground transition-colors duration-150 hover:bg-accent/30 hover:text-foreground"
          >
            {category.title}
            <span className="ms-1.5 numerals-ltr text-[10px]">{category.items.length}</span>
          </a>
        ))}
      </nav>

      {azkar.categories.map((category) => (
        <section key={category.id} id={`cat-${category.id}`} className="flex flex-col gap-3 scroll-mt-24">
          <h2 className="text-lg font-semibold">{category.title}</h2>
          <div className="flex flex-col gap-3">
            {category.items.map((item) => (
              <Card key={item.id}>
                <CardContent className="flex flex-col gap-3 pt-6">
                  <p className="text-[1.0625rem] leading-9">{item.text_ar}</p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="outline">{item.grade}</Badge>
                    {item.attribution ? <span>{item.attribution}</span> : null}
                    <span className="text-border">|</span>
                    <span>{item.reference}</span>
                    <a
                      href={item.source_url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="ms-auto inline-flex items-center gap-1 text-accent-ink underline decoration-accent/50 underline-offset-4"
                    >
                      {t['azkar.source']}
                      <ExternalLink className="size-3" />
                    </a>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ))}

      <footer className="rounded-lg bg-muted/60 p-4 text-xs leading-6 text-muted-foreground" dir="auto">
        {azkar.source.attribution_text}
      </footer>
    </div>
  );
}
