import { notFound } from 'next/navigation';
import { ChevronLeft, ChevronRight, ListTree } from 'lucide-react';
import { basmalaText, getPage } from '@/lib/quran';
import { MushafFlow } from '@/components/quran/mushaf-flow';
import { MushafTaps } from '@/components/quran/mushaf-taps';
import { MushafTools } from '@/components/quran/mushaf-tools';
import { QuranAudio } from '@/components/quran/quran-audio';
import { LastReadTracker } from '@/components/quran/last-read-tracker';
import { BookmarkButton } from '@/components/reading/bookmark-button';
import { formatNumber, getLocale } from '@/lib/i18n';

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
  const ar = locale === 'ar';
  const basmala = basmalaText();
  const first = page.ayahs[0];
  const firstSurah = page.surahs.find((surah) => surah.id === first.surah_id) ?? page.surahs[0];
  const surahNames = page.surahs.map((surah) => surah.name_ar).join(' • ');

  return (
    <article className="-mt-5 flex flex-col pb-32 md:mt-0 md:pb-24">
      <LastReadTracker surahId={first.surah_id} surahName={firstSurah?.name_ar ?? ''} page={page.page} />

      <header className="sticky top-0 z-20 flex items-center justify-between gap-1 bg-background/90 py-1.5 text-[12px] backdrop-blur">
        <span className="sr-only">{ar ? 'علامة على الصفحة' : 'Bookmark this page'}</span>
        <a
          href={page.page > 1 ? `/quran/page/${page.page - 1}` : '/quran'}
          aria-label={ar ? 'الصفحة السابقة' : 'Previous page'}
          className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground"
        >
          <ChevronRight className="size-5 rtl:hidden" aria-hidden />
          <ChevronLeft className="hidden size-5 rtl:block" aria-hidden />
        </a>
        <p className="min-w-0 truncate text-center leading-tight">
          <span className="font-quran text-[15px] font-semibold">{surahNames}</span>
          <span className="text-muted-foreground">
            {' • '}
            {ar ? 'الصفحة' : 'Page'} <span className="numerals-ltr">{formatNumber(page.page, locale)}</span>
            {' • '}
            {ar ? 'جزء' : 'Juz'} <span className="numerals-ltr">{formatNumber(page.juz, locale)}</span>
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

      <MushafTools
            page={page.page}
            totalPages={page.totalPages}
            surahId={firstSurah?.id ?? first.surah_id}
            labels={{
              tools: ar ? 'أدوات القراءة' : 'Reading tools',
              smaller: ar ? 'تصغير الخط' : 'Smaller text',
              bigger: ar ? 'تكبير الخط' : 'Bigger text',
              startOfSurah: ar ? 'ابدأ من أول السورة' : 'Start of the surah',
              index: ar ? 'فهرس السور' : 'Surah index',
              previous: ar ? 'الصفحة السابقة' : 'Previous page',
              next: ar ? 'الصفحة التالية' : 'Next page',
              close: ar ? 'إغلاق' : 'Close',
            }}
          />
          <a
            href="/quran"
            aria-label={ar ? 'فهرس السور' : 'Surah index'}
            className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground"
          >
            <ListTree className="size-5" aria-hidden />
          </a>
        </div>
      </header>

      <MushafTaps
        labels={{
          saved: ar ? 'تم حفظ الآية' : 'Ayah saved',
          removed: ar ? 'تم شيل الحفظ' : 'Bookmark removed',
          signIn: ar ? 'سجّل دخولك عشان تحفظ' : 'Sign in to save',
        }}
      >
        <section className="px-3 pb-2 pt-1 sm:px-4">
          <MushafFlow ayahs={page.ayahs} surahs={page.surahs} locale={locale} basmala={basmala} />
        </section>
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
