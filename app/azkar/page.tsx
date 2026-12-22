import type { Metadata } from 'next';
import { ExternalLink } from 'lucide-react';
import { getAzkar } from '@/lib/azkar';
import { dict, formatNumber, getLocale } from '@/lib/i18n';
import { AzkarStoreProvider } from '@/components/azkar/azkar-store';
import {
  AzkarFeatureCards,
  AzkarSavedNote,
  AzkarStats,
  AzkarTiles,
  type CategoryCard,
} from '@/components/azkar/azkar-overview';

export const metadata = { title: 'الأذكار' };

/** The two categories that carry the daily wird, then the rest grouped. */
const FEATURED = ['azkar-morning', 'hadeethenc-301', 'hadeethenc-465'];
const DAILY = ['hadeethenc-303', 'hadeethenc-305', 'hadeethenc-306'];
const VARIED = ['hadeethenc-302', 'hadeethenc-307', 'hadeethenc-308'];

export default async function AzkarPage() {
  const locale = await getLocale();
  const t = dict(locale);
  const azkar = await getAzkar();
  const ar = locale === 'ar';

  const cards: CategoryCard[] = azkar.categories.map((category) => ({
    slug: category.slug,
    title: category.title,
    ids: category.items.map((item) => item.id),
  }));
  const bySlug = (slug: string) => cards.find((card) => card.slug === slug);
  const featured = FEATURED.map(bySlug).filter(Boolean) as CategoryCard[];
  const daily = DAILY.map(bySlug).filter(Boolean) as CategoryCard[];
  const varied = VARIED.map(bySlug).filter(Boolean) as CategoryCard[];
  const grouped = new Set([...featured, ...daily, ...varied].map((card) => card.slug));
  const rest = cards.filter((card) => !grouped.has(card.slug));

  const labels = {
    totalDone: ar ? 'ذكر اليوم' : 'Done today',
    categoriesDone: ar ? 'قسم مكتمل' : 'categories complete',
    percent: ar ? 'الإنجاز' : 'completed',
    complete: ar ? 'مكتمل' : 'Complete',
    dhikrCount: ar ? 'ذكر' : 'items',
    open: ar ? 'افتح' : 'Open',
    accountSaved: ar ? 'محفوظ في حسابك' : 'Saved to your account',
    deviceSaved: ar ? 'محفوظ على جهازك' : 'Saved on this device',
  };

  return (
    <AzkarStoreProvider>
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t['azkar.title']}</h1>
          <p className="text-sm text-muted-foreground">
            <span className="numerals-ltr">{formatNumber(azkar.counts.items, locale)}</span>{' '}
            {ar ? 'ذكرًا في' : 'items in'}{' '}
            <span className="numerals-ltr">{formatNumber(azkar.counts.categories, locale)}</span>{' '}
            {ar ? 'بابًا، والنصوص والتخريج من المصادر المذكورة في' : 'categories, texts and references from the sources listed in'}{' '}
            <a href="/licenses" className="text-accent-ink underline underline-offset-4">
              {ar ? 'صفحة التراخيص' : 'the licences page'}
            </a>
            .
          </p>
        </div>

        <AzkarStats categories={cards} labels={labels} />

        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-muted-foreground">{ar ? 'الأذكار الأساسية' : 'Main categories'}</h2>
          <AzkarFeatureCards categories={featured} labels={labels} />
        </section>

        {daily.length > 0 ? (
          <section className="flex flex-col gap-2">
            <h2 className="text-sm font-medium text-muted-foreground">{ar ? 'أذكار يومية' : 'Daily azkar'}</h2>
            <AzkarTiles categories={daily} labels={labels} />
          </section>
        ) : null}

        {(varied.length > 0 || rest.length > 0) && (
          <section className="flex flex-col gap-2">
            <h2 className="text-sm font-medium text-muted-foreground">{ar ? 'أذكار متنوعة' : 'Other azkar'}</h2>
            <AzkarTiles categories={[...varied, ...rest]} labels={labels} />
          </section>
        )}

        <AzkarSavedNote labels={labels} />

        <footer className="rounded-2xl bg-card p-4 text-xs leading-6 text-muted-foreground" dir="auto">
          {azkar.source.attribution_text}
          <a
            href={azkar.source.url}
            target="_blank"
            rel="noreferrer noopener"
            className="ms-2 inline-flex items-center gap-1 text-accent-ink underline decoration-accent/50 underline-offset-4"
          >
            {t['azkar.source']}
            <ExternalLink className="size-3" aria-hidden />
          </a>
        </footer>
      </div>
    </AzkarStoreProvider>
  );
}
