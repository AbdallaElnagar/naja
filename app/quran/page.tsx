import { listSurahs } from '@/lib/quran';
import { PageHeader } from '@/components/ui/page-header';
import { Badge } from '@/components/ui/badge';
import { ContinueReading } from '@/components/quran/continue-reading';
import { Search } from 'lucide-react';
import { FontScale } from '@/components/quran/font-scale';
import { dict, formatNumber, getLocale } from '@/lib/i18n';

export const metadata = { title: 'فهرس السور' };

export default async function QuranIndexPage() {
  const locale = await getLocale();
  const t = dict(locale);
  const surahs = await listSurahs();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <PageHeader title={t['quran.title']} />
        <p className="text-sm text-muted-foreground">
          <span className="numerals-ltr">{formatNumber(surahs.length, locale)}</span> {locale === 'ar' ? 'سورة' : 'surahs'}
        </p>
      </div>
      <ContinueReading labels={{ continue: locale === 'ar' ? 'أكمل من حيث وقفت' : 'Continue where you stopped', start: locale === 'ar' ? 'ابدأ من الفاتحة' : 'Start from Al-Fatiha' }} />
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <a href="/quran/page/1" className="rounded-xl border border-border bg-card px-3 py-2 text-accent-ink">
          {locale === 'ar' ? 'المصحف بالصفحات — 604 صفحة' : 'Mushaf pages — 604'}
        </a>
        <a href="/mujawwad" className="rounded-xl border border-border bg-card px-3 py-2 text-accent-ink">
          {locale === 'ar' ? 'المصحف المجود' : 'Mujawwad recitation'}
        </a>
        <a href="/tajweed" className="rounded-xl border border-border bg-card px-3 py-2 text-accent-ink">
          {locale === 'ar' ? 'تعليم التجويد والمصحف الملون' : 'Learn tajweed'}
        </a>
        <a href="/ajza" className="rounded-xl border border-border bg-card px-3 py-2 text-accent-ink">
          {locale === 'ar' ? 'الأجزاء والأحزاب والأرباع' : 'Juz, hizb and rub'}
        </a>
        <FontScale
          labels={{
            smaller: locale === 'ar' ? 'تصغير الخط' : 'Smaller text',
            bigger: locale === 'ar' ? 'تكبير الخط' : 'Bigger text',
            text: 'Aa',
          }}
        />
      </div>
      <form action="/quran/search" method="get" role="search" className="flex flex-wrap items-center gap-2">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-md border border-border bg-card px-3">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <input
            type="search"
            name="q"
            placeholder={t['search.placeholder']}
            aria-label={t['search.title']}
            autoComplete="off"
            className="h-11 w-full min-w-0 bg-transparent text-sm outline-none"
          />
        </label>
        <button
          type="submit"
          className="inline-flex h-11 items-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors duration-150 hover:bg-primary/90"
        >
          {t['search.submit']}
        </button>
      </form>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {surahs.map((surah) => (
          <li key={surah.id}>
            <a
              href={`/quran/${surah.id}`}
              className="flex items-center gap-3 rounded-lg bg-card p-3 shadow-soft transition-colors duration-150 ease-calm hover:bg-muted"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-md bg-muted text-sm text-muted-foreground numerals-ltr">
                {surah.id}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{surah.name_ar}</span>
                <span className="truncate text-xs text-muted-foreground" dir="ltr">
                  {surah.name_transliteration} · {surah.name_en}
                </span>
              </span>
              <Badge variant="outline" className="shrink-0 numerals-ltr">
                {surah.ayah_count}
              </Badge>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
