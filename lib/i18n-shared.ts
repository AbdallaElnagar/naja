export type Locale = 'ar' | 'en';

export const LOCALE_COOKIE = 'naja-locale';

/** UI copy only. Religious text is never translated here: it always comes from the source. */
const ar = {
  'nav.home': 'الرئيسية',
  'nav.quran': 'القرآن',
  'nav.azkar': 'الأذكار',
  'nav.prayer': 'المواقيت',
  'nav.qibla': 'القبلة',
  'nav.sources': 'المصادر',
  'nav.toggleTheme': 'تبديل الوضع الليلي',
  'nav.switchLanguage': 'English',
  'brand.tagline': 'مشروع مجاني غير ربحي. لا إعلانات، ولا دفع، ولا تتبّع.',

  'home.title': 'القرآن الكريم، من مصدره، بلا زيادة ولا نقصان',
  'home.subtitle':
    'النص القرآني مستورد بالكامل من ملف مرخّص، ومحفوظ ببصمة تحقق، ولا يمكن تعديله بعد الاستيراد.',
  'home.startReading': 'ابدأ القراءة',
  'home.continueReading': 'كمّل من حيث توقفت',
  'home.verseOfDay': 'آية اليوم',
  'home.hadithOfDay': 'حديث اليوم',
  'home.dhikrOfDay': 'ذكر اليوم',
  'home.quickAccess': 'الوصول السريع',
  'home.prayerSummary': 'مواقيت اليوم',
  'home.setLocation': 'حدّد موقعك لعرض المواقيت',
  'home.openPrayer': 'افتح المواقيت',
  'home.openAzkar': 'افتح الأذكار',
  'home.openQuran': 'فهرس السور',
  'home.openQibla': 'اتجاه القبلة',
  'home.readVerse': 'اقرأ في السورة',
  'home.count.surahs': 'سورة مستوردة',
  'home.count.ayahs': 'آية بالترقيم الرسمي',
  'home.count.azkar': 'ذكرًا موثّقًا',
  'home.provenance': 'سلسلة النص',

  'quran.title': 'فهرس السور',
  'quran.subtitle': 'سورة، مرتّبة بترتيب المصحف.',
  'quran.surahOf': 'سورة',
  'quran.ayahs': 'آية',
  'quran.makkan': 'مكية',
  'quran.madinah': 'مدنية',
  'quran.revelationOrder': 'ترتيب النزول',
  'quran.juz': 'الجزء',
  'quran.page': 'الصفحة',
  'quran.sajda': 'سجدة',
  'quran.prev': 'السابقة',
  'quran.next': 'التالية',
  'quran.backToIndex': 'رجوع للفهرس',
  'quran.fontSize': 'حجم خط المصحف',
  'quran.increase': 'تكبير الخط',
  'quran.decrease': 'تصغير الخط',
  'quran.notFound': 'السورة غير موجودة',

  'azkar.title': 'الأذكار',
  'azkar.source': 'المصدر',
  'azkar.reference': 'المرجع',

  'prayer.title': 'مواقيت الصلاة',
  'prayer.next': 'الصلاة الجاية',
  'prayer.loading': 'جاري الحساب…',

  'qibla.title': 'اتجاه القبلة',

  'sources.title': 'المصادر والتراخيص',
  'sources.subtitle': 'كل نص ديني في نَجا يأتي من مصدر مرخّص ومُوثّق. هذه الصفحة هي سجل المصادر.',

  'common.loading': 'جاري التحميل…',
  'common.empty': 'لا يوجد شيء هنا بعد.',
  'common.error': 'حدث خطأ.',
  'common.backHome': 'رجوع للرئيسية',
  'notFound.title': 'الصفحة غير موجودة',
  'notFound.body': 'الرابط اللي فتحته مش موجود، أو اتغيّر.',
} as const;

const en: Record<keyof typeof ar, string> = {
  'nav.home': 'Home',
  'nav.quran': 'Quran',
  'nav.azkar': 'Azkar',
  'nav.prayer': 'Prayer times',
  'nav.qibla': 'Qibla',
  'nav.sources': 'Sources',
  'nav.toggleTheme': 'Toggle dark mode',
  'nav.switchLanguage': 'العربية',
  'brand.tagline': 'A free, non-profit project. No ads, no payments, no tracking.',

  'home.title': 'The Quran, from its source, without addition or omission',
  'home.subtitle':
    'The Quranic text is imported in full from a licensed file, sealed with a checksum, and immutable once imported.',
  'home.startReading': 'Start reading',
  'home.continueReading': 'Continue where you left off',
  'home.verseOfDay': 'Verse of the day',
  'home.hadithOfDay': 'Hadith of the day',
  'home.dhikrOfDay': 'Dhikr of the day',
  'home.quickAccess': 'Quick access',
  'home.prayerSummary': "Today's prayer times",
  'home.setLocation': 'Set your location to see prayer times',
  'home.openPrayer': 'Open prayer times',
  'home.openAzkar': 'Open azkar',
  'home.openQuran': 'Surah index',
  'home.openQibla': 'Qibla direction',
  'home.readVerse': 'Read in the surah',
  'home.count.surahs': 'imported surahs',
  'home.count.ayahs': 'verses, official numbering',
  'home.count.azkar': 'sourced azkar',
  'home.provenance': 'Provenance',

  'quran.title': 'Surah index',
  'quran.subtitle': 'surahs, in mushaf order.',
  'quran.surahOf': 'Surah',
  'quran.ayahs': 'verses',
  'quran.makkan': 'Makkan',
  'quran.madinah': 'Madinan',
  'quran.revelationOrder': 'Revelation order',
  'quran.juz': 'Juz',
  'quran.page': 'Page',
  'quran.sajda': 'Sajda',
  'quran.prev': 'Previous',
  'quran.next': 'Next',
  'quran.backToIndex': 'Back to index',
  'quran.fontSize': 'Quran font size',
  'quran.increase': 'Increase font size',
  'quran.decrease': 'Decrease font size',
  'quran.notFound': 'Surah not found',

  'azkar.title': 'Azkar',
  'azkar.source': 'Source',
  'azkar.reference': 'Reference',

  'prayer.title': 'Prayer times',
  'prayer.next': 'Next prayer',
  'prayer.loading': 'Calculating…',

  'qibla.title': 'Qibla direction',

  'sources.title': 'Sources and licences',
  'sources.subtitle': 'Every religious text in NAJA comes from a licensed, verified source. This page is the registry.',

  'common.loading': 'Loading…',
  'common.empty': 'Nothing here yet.',
  'common.error': 'Something went wrong.',
  'common.backHome': 'Back home',
  'notFound.title': 'Page not found',
  'notFound.body': 'The link you opened does not exist, or it moved.',
};

export const dictionaries = { ar, en };

export type Dict = Record<keyof typeof ar, string>;

export function dict(locale: Locale): Dict {
  return dictionaries[locale];
}

