import { notFound } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { basmalaText, getPage, surahIndex } from '@/lib/quran';
import { MushafLines, type MushafWord } from '@/components/quran/mushaf-lines';
import mushafLinesData from '@/data/mushaf-lines.json';
import { quranFoundationPageLines } from '@/lib/quran-foundation';
import { MushafTaps } from '@/components/quran/mushaf-taps';
import { ReadingDrawer } from '@/components/quran/reading-drawer';
import { PageTurn } from '@/components/quran/page-turn';
import { QuranAudio } from '@/components/quran/quran-audio';
import { LastReadTracker } from '@/components/quran/last-read-tracker';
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
  // Official Quran Foundation API lines when credentials are configured;
  // bundled offline Madinah line data otherwise (identical layout).
  const lines = (await quranFoundationPageLines(page.page)) ?? (mushafLinesData as MushafWord[][][])[page.page - 1];

  return (
    <article data-immersive className="mushaf-screen flex h-dvh flex-col">
      <LastReadTracker surahId={first.surah_id} surahName={firstSurah?.name_ar ?? ''} page={page.page} />
      <header className="mushaf-screen__header">
        <ReadingDrawer surahs={surahs} page={page.page} totalPages={page.totalPages} locale={locale} />
        <p className="mushaf-screen__title">
          <span className="mushaf-screen__surah">{surahNames}</span>
          <span className="mushaf-screen__meta">
            {' • '}{ar ? 'الصفحة' : 'Page'} {formatNumber(page.page, locale)}
            {' • '}{ar ? 'جزء' : 'Juz'} {formatNumber(page.juz, locale)}
          </span>
        </p>
        {/* Plain anchor, not client routing: in the bundled app a soft
            navigation out of the mushaf could silently do nothing, so the
            exit is a full navigation to the Quran index. */}
        <a href="/quran/" aria-label={ar ? 'رجوع لفهرس القرآن' : 'Back to Quran index'} className="mushaf-screen__back relative z-20">
          <ChevronLeft className="size-6" aria-hidden />
        </a>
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
          <section className="mushaf-page-surface">
            <MushafLines lines={lines} ayahs={page.ayahs} surahs={page.surahs} locale={locale} basmala={basmala} />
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
