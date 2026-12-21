import type { Metadata } from 'next';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { dict, formatNumber, getLocale } from '@/lib/i18n';
import { searchQuran, MIN_TERM_LENGTH } from '@/lib/quran-search';

export const metadata: Metadata = { title: 'بحث في القرآن' };
export const dynamic = 'force-dynamic';

export default async function QuranSearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const locale = await getLocale();
  const t = dict(locale);
  const term = (q ?? '').trim();
  const tooShort = term.length > 0 && term.length < MIN_TERM_LENGTH;
  const { total, hits } = term.length >= MIN_TERM_LENGTH ? await searchQuran(term) : { total: 0, hits: [] };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <a href="/quran" className="text-xs text-muted-foreground hover:text-foreground">
          {t['quran.backToIndex']}
        </a>
        <h1 className="text-2xl font-semibold">{t['search.title']}</h1>
        <p className="text-sm text-muted-foreground">{t['search.subtitle']}</p>
      </div>

      <form action="/quran/search" method="get" className="flex flex-wrap items-end gap-2" role="search">
        <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm">
          <span className="sr-only">{t['search.title']}</span>
          <input
            type="search"
            name="q"
            defaultValue={term}
            placeholder={t['search.placeholder']}
            autoComplete="off"
            className="h-11 w-full rounded-md border border-border bg-card px-3 text-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
        </label>
        <Button type="submit" size="lg">
          <Search className="size-4" aria-hidden />
          {t['search.submit']}
        </Button>
      </form>

      {tooShort && <p className="rounded-md border border-border bg-muted px-3 py-2 text-sm">{t['search.tooShort']}</p>}

      {term.length >= MIN_TERM_LENGTH && (
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="muted">
            <span className="numerals-ltr">{formatNumber(total, locale)}</span> {t['search.results']}
          </Badge>
          <span className="text-xs text-muted-foreground">
            «<span className="font-medium text-foreground">{term}</span>»
          </span>
          {total > hits.length ? (
            <span className="text-xs text-muted-foreground">
              {t['search.showing']} <span className="numerals-ltr">{formatNumber(hits.length, locale)}</span>
            </span>
          ) : null}
        </div>
      )}

      {term.length >= MIN_TERM_LENGTH && hits.length === 0 && (
        <Card>
          <CardContent className="pt-6 text-sm text-muted-foreground">{t['search.empty']}</CardContent>
        </Card>
      )}

      {hits.length > 0 && (
        <ul className="flex flex-col gap-3">
          {hits.map((hit) => (
            <li key={hit.ayahId}>
              <Card>
                <CardContent className="flex flex-col gap-3 py-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="muted">
                      {t['quran.surahOf']} {hit.surahName}
                    </Badge>
                    <span>
                      {t['quran.ayahs']} <span className="numerals-ltr">{formatNumber(hit.ayahNumber, locale)}</span>
                    </span>
                  </div>
                  <p className="quran-text !text-[22px] !leading-[42px]">{hit.textUthmani}</p>
                  <a
                    href={`/quran/${hit.surahId}#ayah-${hit.ayahNumber}`}
                    className="self-start text-sm text-accent-ink underline decoration-accent/50 underline-offset-4"
                  >
                    {t['search.open']}
                  </a>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs text-muted-foreground">{t['search.note']}</p>
    </div>
  );
}
