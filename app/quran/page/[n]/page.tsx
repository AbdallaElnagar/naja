import { notFound } from 'next/navigation';
import { ChevronLeft, ChevronRight, ListTree } from 'lucide-react';
import { getPage, getSource } from '@/lib/quran';
import { MushafFlow } from '@/components/quran/mushaf-flow';
import { MushafTaps } from '@/components/quran/mushaf-taps';
import { LastReadTracker } from '@/components/quran/last-read-tracker';
import { ReaderControls } from '@/components/quran/reader-controls';
import { AttributionNote } from '@/components/shared/attribution-note';
import { dict, formatNumber, getLocale } from '@/lib/i18n';

type Params = { n: string };

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const { n } = await params;
  const pageNumber = Number(n);
  // Reject an out-of-range page before anything streams, so the response is a real 404
  // rather than a 200 that only contains the not-found page.
  if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > 604) notFound();
  return { title: `المصحف — صفحة ${pageNumber}` };
}

export default async function MushafPageRoute({ params }: { params: Promise<Params> }) {
  const { n } = await params;
  const pageNumber = Number(n);
  const page = await getPage(pageNumber);
  if (!page) notFound();

  const locale = await getLocale();
  const t = dict(locale);
  const ar = locale === 'ar';
  const source = await getSource();
  const first = page.ayahs[0];
  const firstSurah = page.surahs.find((surah) => surah.id === first.surah_id) ?? page.surahs[0];
  const surahNames = page.surahs.map((surah) => surah.name_ar).join(' • ');

  return (
    <article className="flex flex-col gap-3 pb-[calc(env(safe-area-inset-bottom)+8rem)] md:pb-10">
      <LastReadTracker surahId={first.surah_id} surahName={firstSurah?.name_ar ?? ''} page={page.page} />

      <header className="sticky top-2 z-20 flex items-center justify-between gap-2 rounded-2xl border border-border bg-card/95 px-3 py-2 text-xs shadow-card backdrop-blur">
        <a
          href={page.page > 1 ? `/quran/page/${page.page - 1}` : '/quran'}
          aria-label={ar ? 'الصفحة السابقة' : 'Previous page'}
          className="grid size-8 shrink-0 place-items-center rounded-xl border border-border text-muted-foreground"
        >
          <ChevronRight className="size-4 rtl:hidden" aria-hidden />
          <ChevronLeft className="hidden size-4 rtl:block" aria-hidden />
        </a>
        <div className="flex min-w-0 flex-col items-center leading-tight">
          <span className="truncate font-quran text-[15px] font-semibold">{surahNames}</span>
          <span className="text-[11px] text-muted-foreground">
            {ar ? 'الصفحة' : 'Page'} <span className="numerals-ltr">{formatNumber(page.page, locale)}</span>
            {' • '}
            {ar ? 'جزء' : 'Juz'} <span className="numerals-ltr">{formatNumber(page.juz, locale)}</span>
          </span>
        </div>
        <a
          href="/quran"
          aria-label={ar ? 'فهرس السور' : 'Surah index'}
          className="grid size-8 shrink-0 place-items-center rounded-xl border border-border text-muted-foreground"
        >
          <ListTree className="size-4" aria-hidden />
        </a>
      </header>

      <MushafTaps
        labels={{
          saved: ar ? 'تم حفظ الآية' : 'Ayah saved',
          removed: ar ? 'تم شيل الحفظ' : 'Bookmark removed',
          signIn: ar ? 'سجّل دخولك عشان تحفظ' : 'Sign in to save',
        }}
      >
        <section className="rounded-3xl border border-border bg-card px-4 py-6 shadow-card sm:px-6">
          <MushafFlow ayahs={page.ayahs} surahs={page.surahs} locale={locale} />
        </section>
      </MushafTaps>

      <div className="flex items-center gap-2 px-1 text-[11px] text-muted-foreground">
        <span className="h-px flex-1 bg-border" aria-hidden />
        {ar ? 'آخر الصفحة' : 'End of page'}{' '}
        <span className="numerals-ltr">{formatNumber(page.page, locale)}</span>
        <span className="h-px flex-1 bg-border" aria-hidden />
      </div>

      <div className="flex items-center justify-between gap-2">
        <ReaderControls
          labels={{ group: t['quran.fontSize'], increase: t['quran.increase'], decrease: t['quran.decrease'] }}
        />
        <span className="text-[11px] text-muted-foreground">
          <span className="numerals-ltr">{formatNumber(page.page, locale)}</span>
          {' / '}
          <span className="numerals-ltr">{formatNumber(page.totalPages, locale)}</span>
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <a
          href={`/quran/${firstSurah?.id ?? first.surah_id}`}
          className="rounded-xl border border-border bg-card px-3 py-2 text-muted-foreground"
        >
          {ar ? 'ابدأ من أول السورة' : 'Start of the surah'}
        </a>
        <a href="/quran" className="rounded-xl border border-border bg-card px-3 py-2 text-muted-foreground">
          {ar ? 'فهرس السور' : 'Surah index'}
        </a>
      </div>

      <nav className="flex items-center justify-between gap-2">
        {page.page > 1 ? (
          <a
            href={`/quran/page/${page.page - 1}`}
            className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <ChevronRight className="size-4 rtl:hidden" aria-hidden />
            <ChevronLeft className="hidden size-4 rtl:block" aria-hidden />
            {ar ? 'السابقة' : 'Previous'}
          </a>
        ) : (
          <span />
        )}
        {page.page < page.totalPages ? (
          <a
            href={`/quran/page/${page.page + 1}`}
            className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            {ar ? 'التالية' : 'Next'}
            <ChevronLeft className="size-4 rtl:hidden" aria-hidden />
            <ChevronRight className="hidden size-4 rtl:block" aria-hidden />
          </a>
        ) : (
          <span />
        )}
      </nav>

      <AttributionNote source={source} />
    </article>
  );
}
