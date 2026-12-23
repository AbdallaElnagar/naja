/**
 * Hijri occasions and the countdown to the next one.
 *
 * Dates are Umm al-Qura, the same calendar the device shows in the date row
 * (Intl `islamic-umalqura`), so the banner and the header never disagree.
 * These are known commemorative dates, not obligations; the UI says the day can
 * move by one with the sighting.
 */
export type Occasion = {
  id: string;
  ar: string;
  en: string;
  month: number;
  day: number;
  noteAr?: string;
  noteEn?: string;
};

export const OCCASIONS: Occasion[] = [
  { id: 'isra', ar: 'الإسراء والمعراج', en: 'Isra and Mi’raj', month: 7, day: 27 },
  { id: 'ramadan', ar: 'رمضان', en: 'Ramadan', month: 9, day: 1 },
  {
    id: 'qadr',
    ar: 'ليلة القدر',
    en: 'Laylat al-Qadr',
    month: 9,
    day: 27,
    noteAr: 'تُلتمس في العشر الأواخر من رمضان.',
    noteEn: 'Sought in the last ten nights of Ramadan.',
  },
  { id: 'eid-fitr', ar: 'عيد الفطر', en: 'Eid al-Fitr', month: 10, day: 1 },
  { id: 'arafah', ar: 'يوم عرفة', en: 'Day of Arafah', month: 12, day: 9 },
  { id: 'eid-adha', ar: 'عيد الأضحى', en: 'Eid al-Adha', month: 12, day: 10 },
  { id: 'ashura', ar: 'عاشوراء', en: 'Ashura', month: 1, day: 10 },
  { id: 'mawlid', ar: 'المولد النبوي', en: 'Mawlid', month: 3, day: 12 },
  { id: 'new-year', ar: 'رأس السنة الهجرية', en: 'Hijri new year', month: 1, day: 1 },
];

export const HIJRI_MONTHS_AR = [
  'محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
  'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة',
];

export type HijriDate = { year: number; month: number; day: number };

const TZ = 'Africa/Cairo';

/** The civil day the given instant falls on in Cairo, as UTC noon of that day. */
function dayStart(date: Date, timeZone = TZ): Date {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone,
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? '0');
  return new Date(Date.UTC(get('year'), get('month') - 1, get('day'), 12, 0, 0));
}

const hijriFormatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
  timeZone: TZ,
});

export function hijriOf(date: Date): HijriDate {
  const parts = hijriFormatter.formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? '0');
  return { year: get('year'), month: get('month'), day: get('day') };
}

export type NextOccasion = {
  occasion: Occasion;
  hijri: HijriDate;
  gregorian: Date;
  daysLeft: number;
};

/**
 * The nearest upcoming occasion, today included. Day by day over a bit more than
 * a lunar year, so a leap month or a skipped day cannot make it miss.
 */
export function nextOccasion(from: Date = new Date()): NextOccasion | null {
  const start = dayStart(from);
  for (let offset = 0; offset <= 400; offset += 1) {
    const day = new Date(start.getTime() + offset * 86_400_000);
    const hijri = hijriOf(day);
    const occasion = OCCASIONS.find((item) => item.month === hijri.month && item.day === hijri.day);
    if (occasion) return { occasion, hijri, gregorian: day, daysLeft: offset };
  }
  return null;
}

export function hijriLabel(hijri: HijriDate, ar: boolean): string {
  const month = HIJRI_MONTHS_AR[hijri.month - 1] ?? '';
  return ar ? `${hijri.day} ${month} ${hijri.year} هـ` : `${hijri.day} ${month} ${hijri.year} AH`;
}

export function gregorianLabel(date: Date, ar: boolean): string {
  return new Intl.DateTimeFormat(ar ? 'ar-EG-u-nu-latn' : 'en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: TZ,
  }).format(date);
}

export function daysLabel(days: number, ar: boolean): string {
  if (!ar) return days === 0 ? 'Today' : days === 1 ? '1 day left' : `${days} days left`;
  if (days === 0) return 'النهاردة';
  if (days === 1) return 'باقي يوم';
  if (days === 2) return 'باقي يومين';
  if (days <= 10) return `باقي ${days} أيام`;
  return `باقي ${days} يوم`;
}
