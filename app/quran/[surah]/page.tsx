import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ChevronLeft, ChevronRight, ListTree } from 'lucide-react';
import { basmalaText, getSurah, listSurahs } from '@/lib/quran';
import { LastReadTracker } from '@/components/quran/last-read-tracker';
import { MushafFlow } from '@/components/quran/mushaf-flow';
import { MushafTaps } from '@/components/quran/mushaf-taps';
import { FontScale } from '@/components/quran/font-scale';
import { QuranAudio } from '@/components/quran/quran-audio';
import { formatNumber, getLocale } from '@/lib/i18n';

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

/**
 * One surah, drawn exactly like a mushaf page: same font, same rosettes, same
 * thin header, no card around the text.
 */
export default async function SurahPage({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<{ view?: string }> }) {
  const { surah: raw } = await params;
  const locale = await getLocale();
  const ar = locale === 'ar';
  const basmala = basmalaText();
  const id = Number(raw);
  if (!Number.isInteger(id)) notFound();
  const surah = await getSurah(id);
  if (!surah) notFound();

  const all = await listSurahs();
  const prev = all.find((s) => s.id === id - 1);
  const next = all.find((s) => s.id === id + 1);
  const first = surah.ayahs[0];
  const { view } = await searchParams;
  if (view !== 'scroll') redirect(`/quran/page/${first.page}#ayah-${first.ayah_number}`);

  return (
    <article className="-mt-5 flex flex-col pb-32 md:mt-0 md:pb-24">
      <h1 className="sr-only">{ar ? `سورة ${surah.name_ar}` : surah.name_en}</h1>
      <LastReadTracker surahId={surah.id} surahName={surah.name_ar} page={first.page} />

      <header className="sticky top-0 z-20 flex items-center justify-between gap-1 bg-background/90 py-1.5 text-[12px] backdrop-blur">
        <Link
          href={prev ? `/quran/${prev.id}?view=scroll` : '/quran/page/1'}
          aria-label={prev ? (ar ? prev.name_ar : prev.name_en) : ar ? 'فهرس السور' : 'Surah index'}
          className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground"
        >
          <ChevronRight className="size-5 rtl:hidden" aria-hidden />
          <ChevronLeft className="hidden size-5 rtl:block" aria-hidden />
        </Link>
        <p className="min-w-0 truncate text-center leading-tight">
          <span className="font-quran text-[15px] font-semibold">{ar ? surah.name_ar : surah.name_en}</span>
          <span className="text-muted-foreground">
            {' • '}
            <span className="numerals-ltr">{formatNumber(surah.ayah_count, locale)}</span>{' '}
            {ar ? (surah.ayah_count === 1 ? 'آية' : 'آيات') : 'ayat'}
            {' • '}
            {ar ? 'جزء' : 'Juz'} <span className="numerals-ltr">{formatNumber(first.juz, locale)}</span>
          </span>
        </p>
        <div className="flex shrink-0 items-center gap-1">
          <FontScale
            labels={{
              smaller: ar ? 'تصغير الخط' : 'Smaller text',
              bigger: ar ? 'تكبير الخط' : 'Bigger text',
              text: 'Aa',
            }}
          />
          <Link
            href={`/quran/page/${first.page}`}
            aria-label={ar ? 'عرض الصفحة' : 'Surah index'}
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
        <section className="flex min-h-[calc(100dvh-15rem)] flex-col justify-center px-3 pb-2 pt-1 sm:px-4">
          <MushafFlow ayahs={surah.ayahs} surahs={[surah]} locale={locale} showSurahBand={false} basmala={basmala} />
        </section>
      </MushafTaps>

      <QuranAudio
        tracks={surah.ayahs.map((ayah) => ({ surahId: ayah.surah_id, ayah: ayah.ayah_number }))}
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

      <nav className="flex items-center justify-between gap-2 px-3 py-4 pb-24 text-xs text-muted-foreground md:pb-4">
        {prev ? (
          <Link href={`/quran/${prev.id}?view=scroll`} className="inline-flex items-center gap-1 rounded-xl px-2 py-1">
            <ChevronRight className="size-4 rtl:hidden" aria-hidden />
            <ChevronLeft className="hidden size-4 rtl:block" aria-hidden />
            {ar ? prev.name_ar : prev.name_en}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={`/quran/${next.id}?view=scroll`} className="inline-flex items-center gap-1 rounded-xl px-2 py-1">
            {ar ? next.name_ar : next.name_en}
            <ChevronLeft className="size-4 rtl:hidden" aria-hidden />
            <ChevronRight className="hidden size-4 rtl:block" aria-hidden />
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </article>
  );
}
