import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft, ChevronRight, ListTree } from 'lucide-react';
import { basmalaText, getPage, surahIndex } from '@/lib/quran';
import { MushafLines, type MushafWord } from '@/components/quran/mushaf-lines';
import mushafLinesData from '@/data/mushaf-lines.json';
import { MushafTaps } from '@/components/quran/mushaf-taps';
import { ReadingDrawer } from '@/components/quran/reading-drawer';
import { PageTurn } from '@/components/quran/page-turn';
import { QuranAudio } from '@/components/quran/quran-audio';
import { LastReadTracker } from '@/components/quran/last-read-tracker';
import { BookmarkButton } from '@/components/reading/bookmark-button';
import { formatNumber, getLocale } from '@/lib/i18n';

type Params = { n: string };


export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const { n } = await params;
  const pageNumber = Number(n);
  // Reject an out-of-range page before anything streams, so the response is a real 404
  // rather than a 200 that only contains the not-found page.
  if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > 604) notFound();
  return { title: `المصحف — صفحة ${pageNumber}` };
}

export const dynamicParams = false;
export function generateStaticParams() { return Array.from({length:604},(_,i)=>({n:String(i+1)})); }
export default async function MushafPageRoute({ params }: { params: Promise<Params> }) {
  const { n } = await params;
  const pageNumber = Number(n);
  const page = await getPage(pageNumber);
  if (!page) notFound();

  const locale = await getLocale();
  const ar = locale === 'ar';
  const basmala = basmalaText();
  const surahs = await surahIndex();
  const first = page.ayahs[0];
  const firstSurah = page.surahs.find((surah) => surah.id === first.surah_id) ?? page.surahs[0];
  const surahNames = page.surahs.map((surah) => surah.name_ar).join(' • ');

  return (
    <article className="-mt-5 flex flex-col pb-32 md:mt-0 md:pb-24">
      <LastReadTracker surahId={first.surah_id} surahName={firstSurah?.name_ar ?? ''} page={page.page} />

      <header className="sticky top-0 z-20 flex items-center justify-between gap-1 bg-background/90 py-1.5 text-[12px] backdrop-blur">
        <span className="sr-only">{ar ? 'علامة على الصفحة' : 'Bookmark this page'}</span>
        <Link
          href={page.page > 1 ? `/quran/page/${page.page - 1}` : '/quran'}
          aria-label={ar ? 'الصفحة السابقة' : 'Previous page'}
          className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground"
        >
          <ChevronRight className="size-5 rtl:hidden" aria-hidden />
          <ChevronLeft className="hidden size-5 rtl:block" aria-hidden />
        </Link>
        <p className="min-w-0 truncate text-center leading-tight">
          <span className="font-quran text-[19px] font-bold text-primary dark:text-primary">{surahNames}</span>
          <span className="text-[13px] text-muted-foreground">
            {' • '}{ar ? 'الصفحة' : 'Page'} <span className="numerals-ltr">{formatNumber(page.page, locale)}</span>
            {' • '}{ar ? 'جزء' : 'Juz'} <span className="numerals-ltr">{formatNumber(page.juz, locale)}</span>
          </span>
        </p>
        <div className="flex shrink-0 items-center">
          <div className="flex justify-end px-1 pt-1">
        <BookmarkButton
          book="quran"
          href={`/quran/page/${page.page}`}
          title={ar ? `المصحف — صفحة ${page.page}` : `Quran — page ${page.page}`}
          labels={{ add: ar ? 'علامة' : 'Bookmark', added: ar ? 'مضافة' : 'Bookmarked', saved: ar ? 'اتحفظت' : 'Saved' }}
        />
      </div>

      <ReadingDrawer surahs={surahs} page={page.page} totalPages={page.totalPages} locale={locale} />
          <Link
            href={`/quran/${first.surah_id}?view=scroll`}
            aria-label={ar ? 'عرض السورة بالتمرير' : 'Scroll view'}
            title={ar ? 'تمرير' : 'Scroll'}
            className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground"
          >
            <ListTree className="size-5" aria-hidden />
          </Link>
        </div>
      </header>

      <MushafTaps
        labels={{
          saved: ar ? 'تم حفظ الآية' : 'Ayah saved',
          removed: ar ? 'تم شيل الحفظ' : 'Bookmark removed',
          signIn: ar ? 'سجّل دخولك عشان تحفظ' : 'Sign in to save',
        }}
      >
        <PageTurn
          page={page.page}
          totalPages={page.totalPages}
          labels={{ next: ar ? 'الصفحة التالية' : 'Next page', previous: ar ? 'الصفحة السابقة' : 'Previous page' }}
        >
          <section className="mushaf-page-surface mx-0 flex h-[calc(100dvh-17.5rem)] min-h-[480px] w-full max-w-full flex-col justify-start overflow-hidden rounded-xl px-4 py-3 sm:mx-2 sm:w-auto sm:px-6 sm:py-4">
            <MushafLines lines={(mushafLinesData as MushafWord[][][])[page.page - 1]} ayahs={page.ayahs} surahs={page.surahs} locale={locale} basmala={basmala} />
          </section>
        </PageTurn>
      </MushafTaps>

      <QuranAudio
        tracks={page.ayahs.map((ayah) => ({ surahId: ayah.surah_id, ayah: ayah.ayah_number }))}
        locale={locale}
        labels={{
          play: ar ? 'تشغيل التلاوة' : 'Play recitation',
          pause: ar ? 'إيقاف' : 'Pause',
          reciter: ar ? 'القارئ' : 'Reciter',
          speed: ar ? 'السرعة' : 'Speed',
          ayah: ar ? 'الآية' : 'Ayah',
          of: ar ? 'من' : 'of',
          credit: ar ? 'التلاوة عبر AlQuran Cloud (islamic.network)' : 'Recitation via AlQuran Cloud (islamic.network)',
          close: ar ? 'إغلاق' : 'Close',
          download: ar ? 'تحميل السورة للاستخدام أوفلاين' : 'Download this surah for offline',
          downloading: ar ? 'بيتحمّل' : 'Downloading',
          downloaded: ar ? 'السورة محفوظة على جهازك' : 'Stored on this device',
          remove: ar ? 'امسح التحميل' : 'Remove the download',
          sizeHint: ar ? 'ميجا' : 'MB',
        }}
      />
    </article>
  );
}
