import { ArrowLeft, AudioLines, BellPlus, Bookmark, BookOpen, CalendarDays, GraduationCap, CircleDot, Clock, Compass, HandHeart, Heart, LayoutGrid, Radio, Search, ShieldCheck, Sparkles, User, BookMarked, ScrollText, Quote, Repeat, Shield, Video } from 'lucide-react';
import { PrayerHero } from '@/components/home/prayer-hero';
import { AppUpdateBar } from '@/components/app-update-bar';
import { HomeDate } from '@/components/home/home-date';
import { OccasionsBanner } from '@/components/home/occasions-banner';
import { DailyHabits } from '@/components/home/daily-habits';
import { TilawaCard } from '@/components/home/tilawa-card';
import { DuaShare } from '@/components/home/dua-share';
import { ayahAt, getSource, listSurahs } from '@/lib/quran';
import { azkarAt, getAzkar } from '@/lib/azkar';
import { duaAt, getDuas } from '@/lib/duas';
import { dayIndex } from '@/lib/daily';
import { getLocale } from '@/lib/i18n';

// The locale comes from a cookie and the "of the day" picks change daily, so the
// page is rendered per request; the data itself is read from memory snapshots.
export const dynamic = 'force-dynamic';

const SECTIONS = [
  { href: '/quran', ar: 'المصحف', en: 'Quran', icon: BookOpen },
  { href: '/mujawwad', ar: 'المصحف المجود', en: 'Mujawwad', icon: AudioLines },
  { href: '/tajweed', ar: 'تعليم التجويد', en: 'Tajweed', icon: GraduationCap },
  { href: '/lessons', ar: 'دروس أمجد سمير', en: 'Amjad Samir', icon: Video },
  { href: '/azkar', ar: 'الأذكار', en: 'Azkar', icon: Sparkles },
  { href: '/tasbih', ar: 'المسبحة', en: 'Tasbih', icon: CircleDot },
  { href: '/qibla', ar: 'اتجاه القبلة', en: 'Qibla', icon: Compass },
  { href: '/duas', ar: 'الأدعية', en: 'Duas', icon: HandHeart },
  { href: '/hadiths', ar: 'الأحاديث', en: 'Hadith', icon: BookMarked },
  { href: '/calendar', ar: 'التقويم الهجري', en: 'Hijri calendar', icon: CalendarDays },
  { href: '/prayer-times', ar: 'الأذان والمواقيت', en: 'Adhan & times', icon: Clock },
  { href: '/ruqyah', ar: 'الرقية الشرعية', en: 'Ruqyah', icon: Shield },
  { href: '/bookmarks', ar: 'المفضلة', en: 'Favorites', icon: Heart },
  { href: '/bookmarks', ar: 'العلامات', en: 'Bookmarks', icon: Bookmark },
  { href: '/khatma', ar: 'الختمة', en: 'Khatma', icon: Repeat },
  { href: '/widget', ar: 'الويدجت', en: 'Widget', icon: LayoutGrid },
  { href: '/reminders', ar: 'إضافة تذكير', en: 'Add reminder', icon: BellPlus },
  { href: '/radio', ar: 'راديو القرآن', en: 'Quran radio', icon: Radio },
];

const TONES = [
  'bg-primary/12 text-primary',
  'bg-accent/16 text-accent-ink',
  'bg-teal-600/12 text-teal-700 dark:text-teal-300',
  'bg-lime-700/12 text-lime-800 dark:text-lime-300',
];

const MORE = [
  { href: '/quran/search', ar: 'بحث في القرآن', en: 'Search', icon: Search },
  { href: '/seerah', ar: 'السيرة', en: 'Seerah', icon: ScrollText },
  { href: '/quotes', ar: 'اقتباسات', en: 'Quotes', icon: Quote },
  { href: '/account', ar: 'حسابي', en: 'Account', icon: User },
  { href: '/licenses', ar: 'المصادر', en: 'Sources', icon: ShieldCheck },
];

export default async function HomePage() {
  const locale = await getLocale();
  const ar = locale === 'ar';

  const surahs = await listSurahs();
  const azkar = await getAzkar();
  const duas = await getDuas();
  const source = await getSource();

  const verse = await ayahAt(dayIndex(6236));
  const hadith = await azkarAt(dayIndex(azkar.counts.items) * 2);
  const dhikr = await azkarAt(dayIndex(azkar.counts.items) * 2 + 1);
  const dua = await duaAt(dayIndex(duas.counts.items) * 3);

  const surahAyahCounts: Record<string, number> = {};
  for (const surah of surahs) surahAyahCounts[String(surah.id)] = surah.ayah_count;

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 pb-2">
      <header className="flex items-start justify-between gap-3 pt-1">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-quran text-2xl font-semibold leading-[1.6]">{ar ? 'يومك مع نَجا' : 'Your day with Naja'}</h1>
        </div>
        <a
          href="/quran/search"
          aria-label={ar ? 'بحث في القرآن' : 'Search the Quran'}
          className="grid size-10 shrink-0 place-items-center rounded-2xl border border-border bg-card text-muted-foreground"
        >
          <Search className="size-4" />
        </a>
      </header>

      <AppUpdateBar
        labels={{
          update: ar ? 'فيه تحديث جديد جاهز' : 'A new version is ready',
          reload: ar ? 'إعادة تحميل' : 'Reload',
          open: ar ? 'تحديث' : 'Update',
        }}
      />

      <HomeDate locale={locale} />

      <OccasionsBanner locale={locale} />

      <PrayerHero locale={locale} />

      {verse ? (
        <section className="pattern-islamic rounded-3xl border border-border bg-card p-4 shadow-card">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs font-medium">
              <Sparkles className="size-3.5 text-accent-ink" />
              {ar ? 'آية اليوم' : 'Verse of the day'}
            </span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              {ar ? `سورة ${verse.surah.name_ar}` : (verse.surah.name_en ?? verse.surah.name_ar)}
            </span>
          </div>
          <p className="quran-text mt-3 !text-[22px] !leading-[40px]">{verse.ayah.text_uthmani}</p>
          <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
            <a
              href={`/quran/page/${verse.ayah.page}#ayah-${verse.ayah.ayah_number}`}
              className="inline-flex items-center gap-1 text-accent-ink underline decoration-accent/40 underline-offset-4"
            >
              {ar ? 'اقرأ في المصحف' : 'Read in the Quran'}
              <ArrowLeft className="size-3 rtl:rotate-180" />
            </a>
            <span className="numerals-ltr tabular-nums">
              {ar ? `الآية ${verse.ayah.ayah_number}` : `Ayah ${verse.ayah.ayah_number}`}
            </span>
          </div>
        </section>
      ) : null}

      <DailyHabits locale={locale} />

      <TilawaCard surahAyahCounts={surahAyahCounts} locale={locale} />

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-sm font-semibold">{ar ? 'الأقسام' : 'Sections'}</h2>
        <div className="grid grid-cols-4 gap-2">
          {SECTIONS.map(({ href, ar: labelAr, en, icon: Icon }, index) => (
            <a
              key={`${href}-${labelAr}`}
              href={href}
              className="flex flex-col items-center gap-2 rounded-3xl border border-border bg-card px-1 py-3.5 text-center shadow-soft transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/35 active:scale-95"
            >
              <span className={`grid size-11 place-items-center rounded-2xl ${TONES[index % TONES.length]}`}>
                <Icon className="size-5" />
              </span>
              <span className="text-xs font-medium leading-tight">{ar ? labelAr : en}</span>
            </a>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-sm font-semibold">{ar ? 'المزيد' : 'More'}</h2>
        <div className="grid grid-cols-4 gap-2">
          {MORE.map(({ href, ar: labelAr, en, icon: Icon }, index) => (
            <a
              key={`${href}-${labelAr}`}
              href={href}
              className="flex flex-col items-center gap-2 rounded-3xl border border-border bg-card px-1 py-3.5 text-center shadow-soft transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/35 active:scale-95"
            >
              <span className={`grid size-11 place-items-center rounded-2xl ${TONES[index % TONES.length]}`}>
                <Icon className="size-5" />
              </span>
              <span className="text-xs font-medium leading-tight">{ar ? labelAr : en}</span>
            </a>
          ))}
        </div>
      </section>

      {hadith ? (
        <section className="rounded-3xl border border-border bg-card p-4 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">{ar ? 'حديث اليوم' : 'Hadith of the day'}</span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{hadith.item.grade}</span>
          </div>
          <p className="mt-2 line-clamp-4 text-[15px] leading-8">{hadith.item.text_ar}</p>
          <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="line-clamp-1">{hadith.item.reference}</span>
          </div>
        </section>
      ) : null}

      {dhikr ? (
        <section className="rounded-3xl border border-border bg-card p-4 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">{ar ? 'ذكر اليوم' : 'Dhikr of the day'}</span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{dhikr.category.title}</span>
          </div>
          <p className="mt-2 line-clamp-4 text-[15px] leading-8">{dhikr.item.text_ar}</p>
          <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="line-clamp-1">{dhikr.item.reference}</span>
            <a
              href={`/azkar/${dhikr.category.slug}`}
              className="inline-flex shrink-0 items-center gap-1 text-accent-ink underline decoration-accent/40 underline-offset-4"
            >
              {ar ? 'المزيد' : 'More'}
              <ArrowLeft className="size-3 rtl:rotate-180" />
            </a>
          </div>
        </section>
      ) : null}


      {dua ? (
        <section className="rounded-3xl border border-border bg-card p-4 shadow-card">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs font-medium">
              <HandHeart className="size-3.5 text-accent-ink" />
              {ar ? 'دعاء اليوم' : 'Dua of the day'}
            </span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{dua.category.title}</span>
          </div>
          <p className="mt-2 line-clamp-4 text-[15px] leading-8">{dua.dua.text_ar}</p>
          <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="line-clamp-1">{dua.dua.reference}</span>
            <span className="flex shrink-0 items-center gap-2">
              <DuaShare text={`${dua.dua.text_ar}\n${dua.dua.reference}`} locale={locale} />
              <a
                href="/duas"
                className="inline-flex items-center gap-1 text-accent-ink underline decoration-accent/40 underline-offset-4"
              >
                {ar ? 'المزيد' : 'More'}
                <ArrowLeft className="size-3 rtl:rotate-180" />
              </a>
            </span>
          </div>
        </section>
      ) : null}

      <p className="flex items-center justify-center gap-2 px-1 pt-1 text-center text-xs leading-5 text-muted-foreground">
        <a href="/licenses" className="underline underline-offset-4">
          {ar ? 'المصادر والتراخيص' : 'Sources and licences'}
        </a>
      </p>
    </div>
  );
}
