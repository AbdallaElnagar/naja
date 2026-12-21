import { notFound } from 'next/navigation';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { getSource, getSurah, listSurahs } from '@/lib/quran';
import { Badge } from '@/components/ui/badge';
import { ReaderControls } from '@/components/quran/reader-controls';
import { LastReadTracker } from '@/components/quran/last-read-tracker';
import { BookmarksProvider } from '@/components/quran/bookmarks-provider';
import { BookmarkButton } from '@/components/quran/bookmark-button';
import { AttributionNote } from '@/components/shared/attribution-note';
import { dict, formatNumber, getLocale } from '@/lib/i18n';

type Params = { surah: string };

// Only the 114 prerendered surahs exist; anything else must be a real 404.
export const dynamicParams = false;

export async function generateStaticParams() {
  const surahs = await listSurahs();
  return surahs.map((surah) => ({ surah: String(surah.id) }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const { surah } = await params;
  const found = await getSurah(Number(surah));
  if (!found) return { title: 'سورة غير موجودة' };
  return { title: `سورة ${found.name_ar}` };
}

const arabicNumber = new Intl.NumberFormat('ar-EG');

export default async function SurahPage({ params }: { params: Promise<Params> }) {
  const { surah: raw } = await params;
  const locale = await getLocale();
  const t = dict(locale);
  const id = Number(raw);
  if (!Number.isInteger(id)) notFound();
  const surah = await getSurah(id);
  if (!surah) notFound();

  const source = await getSource();
  const all = await listSurahs();
  const prev = all.find((s) => s.id === id - 1);
  const next = all.find((s) => s.id === id + 1);
  const first = surah.ayahs[0];

  return (
    <article className="flex flex-col gap-6">
      <LastReadTracker surahId={surah.id} surahName={surah.name_ar} />

      <nav className="flex items-center gap-2 text-sm text-muted-foreground">
        <a href="/quran" className="hover:text-foreground">
          {t['quran.backToIndex']}
        </a>
        <ChevronLeft className="size-3.5 rtl:hidden" aria-hidden />
        <ChevronRight className="hidden size-3.5 rtl:block" aria-hidden />
        <span className="text-foreground">
          {t['quran.surahOf']} {surah.name_ar}
        </span>
      </nav>

      <header className="flex flex-col gap-4 rounded-xl bg-card p-6 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-3xl font-semibold leading-tight">
              {t['quran.surahOf']} {surah.name_ar}
            </h1>
            <p className="text-sm text-muted-foreground" dir="ltr">
              {surah.name_transliteration} — {surah.name_en}
            </p>
          </div>
          <ReaderControls
            labels={{ group: t['quran.fontSize'], increase: t['quran.increase'], decrease: t['quran.decrease'] }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="muted">
            <span className="numerals-ltr">{surah.ayah_count}</span> {t['quran.ayahs']}
          </Badge>
          <Badge variant="muted">{surah.revelation_place === 'makkah' ? t['quran.makkan'] : t['quran.madinah']}</Badge>
          <Badge variant="muted">
            {t['quran.revelationOrder']}: <span className="numerals-ltr">{surah.revelation_order}</span>
          </Badge>
          <Badge variant="outline">
            {t['quran.juz']} <span className="numerals-ltr">{first.juz}</span>
          </Badge>
          <Badge variant="outline">
            {t['quran.page']} <span className="numerals-ltr">{first.page}</span>
          </Badge>
        </div>
      </header>

      <BookmarksProvider>
      <section aria-label={`${t['quran.surahOf']} ${surah.name_ar}`} className="rounded-xl bg-card px-6 py-8 shadow-soft sm:px-8">
        <div className="flex flex-col gap-6">
          {surah.ayahs.map((ayah) => (
            <p
              key={ayah.id}
              id={`ayah-${ayah.ayah_number}`}
              data-ayah={ayah.ayah_number}
              data-ayah-id={ayah.id}
              className="quran-text scroll-mt-24"
            >
              {ayah.text_uthmani}{' '}
              <span
                className="mx-1 inline-grid size-7 translate-y-1 place-items-center rounded-full border border-accent/60 align-middle text-[11px] leading-none text-accent-ink"
                aria-label={`${formatNumber(ayah.ayah_number, locale)}`}
              >
                {arabicNumber.format(ayah.ayah_number)}
              </span>
              <BookmarkButton ayahId={ayah.id} label={t['quran.bookmark']} signInLabel={t['quran.bookmarkSignIn']} />
              {ayah.sajda ? (
                <Badge variant="accent" className="mx-1 translate-y-1 align-middle text-[11px]">
                  {t['quran.sajda']}
                </Badge>
              ) : null}
            </p>
          ))}
        </div>
      </section>
      </BookmarksProvider>

      <nav className="flex items-center justify-between gap-3">
        {prev ? (
          <a
            href={`/quran/${prev.id}`}
            className="inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <ChevronRight className="size-4 rtl:hidden" aria-hidden />
            <ChevronLeft className="hidden size-4 rtl:block" aria-hidden />
            {prev.name_ar}
          </a>
        ) : (
          <span />
        )}
        {next ? (
          <a
            href={`/quran/${next.id}`}
            className="inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            {next.name_ar}
            <ChevronLeft className="size-4 rtl:hidden" aria-hidden />
            <ChevronRight className="hidden size-4 rtl:block" aria-hidden />
          </a>
        ) : (
          <span />
        )}
      </nav>

      <AttributionNote source={source} />

      <a href="/quran" className="inline-flex items-center gap-1 self-start text-sm text-muted-foreground hover:text-foreground">
        <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
        {t['quran.backToIndex']}
      </a>
    </article>
  );
}
