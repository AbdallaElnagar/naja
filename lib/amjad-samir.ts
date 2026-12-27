import { dayIndex } from './daily';

/**
 * Sheikh Amjad Samir lessons — official channel only.
 *
 * Verified 2026-12-27 against the official channel
 * (https://www.youtube.com/@amgad_samir) and his site (amgadsamir.com):
 * every `videoId` / `playlistId` below was found in a search result or a
 * description that points back to the official channel, then opened on
 * YouTube to confirm the title. Nothing here is guessed: a lesson without a
 * verified `videoId` plays through its series playlist embed, and a series
 * without a verified playlist (منظومة الآداب) links out to the channel's
 * playlists page instead of embedding anything.
 *
 * To extend: add a lesson with its real 11-character `videoId` (from the
 * official channel's watch URL) or append it to a playlist series. Keep the
 * `id` stable — watched progress in localStorage is keyed by it.
 *
 * Note: some playlist titles display in English on YouTube (auto-translated);
 * the Arabic labels here are the same lessons' Arabic titles.
 */

export const AMJAD_CHANNEL_URL = 'https://www.youtube.com/@amgad_samir';
export const AMJAD_CHANNEL_PLAYLISTS_URL = 'https://www.youtube.com/@amgad_samir/playlists';
export const AMJAD_SITE_URL = 'https://www.amgadsamir.com/';

export type LessonCategory = 'tadabbur' | 'tazkiya' | 'adab' | 'fiqh';

export const LESSON_CATEGORIES: { key: LessonCategory | 'all'; ar: string; en: string }[] = [
  { key: 'all', ar: 'الكل', en: 'All' },
  { key: 'tadabbur', ar: 'تدبّر', en: 'Reflection' },
  { key: 'tazkiya', ar: 'تزكية', en: 'Purification' },
  { key: 'adab', ar: 'آداب', en: 'Manners' },
  { key: 'fiqh', ar: 'فقه', en: 'Fiqh' },
];

export type AmjadLesson = {
  /** Stable local id; watched progress is keyed by this. */
  id: string;
  titleAr: string;
  /** Verified official-channel video id, when one was confirmed. */
  videoId?: string;
};

export type AmjadSeries = {
  id: string;
  category: LessonCategory;
  titleAr: string;
  titleEn: string;
  blurbAr: string;
  /** Verified YouTube playlist id for the whole series, when confirmed. */
  playlistId?: string;
  /** External page for the series when there is no verified playlist. */
  externalUrl?: string;
  lessons: AmjadLesson[];
};

const muhlikatTitles = [
  '١ - المقدمة',
  '٢ - تابع المقدمة',
  '٣ - كتاب رياضة النفس',
  '٤ - تابع كتاب رياضة النفس',
  '٥ - تابع كتاب رياضة النفس',
  '٦ - تابع كتاب رياضة النفس',
  '٧ - تابع كتاب رياضة النفس',
  '٨ - تابع كتاب رياضة النفس',
  '٩ - كتاب كسر الشهوتين: شهوة البطن، وشهوة الفرج',
  '١٠ - كتاب آفات اللسان',
  '١١ - تابع كتاب آفات اللسان',
  '١٢ - تابع كتاب آفات اللسان',
  '١٣ - تابع كتاب آفات اللسان',
  '١٤ - تابع كتاب آفات اللسان',
  '١٥ - كتاب ذم الغضب',
  '١٦ - تابع كتاب ذم الغضب',
  '١٧ - تابع كتاب ذم الغضب',
  '١٨ - تتمة كتاب ذم الغضب',
  '١٩ - كتاب ذم الحقد والحسد',
];

export const AMJAD_SERIES: AmjadSeries[] = [
  {
    id: 'ihdina',
    category: 'tadabbur',
    titleAr: 'اهدنا | تأملات في سورة الفاتحة',
    titleEn: 'Ihdina — reflections on Al-Fatiha',
    blurbAr: 'تدبّر السورة التي تقرأها في كل ركعة، آيةً آية.',
    lessons: [
      { id: 'ihdina-fatiha-1-3', titleAr: 'تدبر الفاتحة (الآيات من ١ إلى ٣)', videoId: 'c-ATANwS30A' },
      { id: 'ihdina-istikhara', titleAr: 'أستخيرك | تأملات في دعاء الاستخارة', videoId: 'sLy8yMk2qcE' },
    ],
  },
  {
    id: 'muhlikat',
    category: 'tazkiya',
    titleAr: 'ربع المهلكات | مختصر منهاج القاصدين',
    titleEn: 'Quarter of the Destructive Matters',
    blurbAr: 'شرح ربع المهلكات: رياضة النفس، وكسر الشهوتين، وآفات اللسان، وذم الغضب والحقد والحسد.',
    // Playlist as published on YouTube (newest مجلس first); lessons below are
    // listed in study order ١ ← ١٩.
    playlistId: 'PLjCaO4tQeFkEe768ylZGHqO00XvIWdlr9',
    lessons: muhlikatTitles.map((titleAr, index) => ({
      id: `muhlikat-${index + 1}`,
      titleAr: `${titleAr} | ربع المهلكات`,
    })),
  },
  {
    id: 'manazil',
    category: 'tazkiya',
    titleAr: 'شرح منازل السائرين',
    titleEn: 'Stations of the Seekers',
    blurbAr: 'منازل اليقظة والتوبة والمحاسبة والإنابة في سيرك إلى الله.',
    playlistId: 'PLIi5nfiD0RbPpNON_IjQfyHzlB8UBbZUi',
    lessons: [
      { id: 'manazil-yaqaza', titleAr: 'منزلة اليقظة', videoId: 'nzQzzYdNI_g' },
      { id: 'manazil-tawba-1', titleAr: 'منزلة التوبة (١)' },
      { id: 'manazil-tawba-2', titleAr: 'منزلة التوبة (٢)' },
      { id: 'manazil-muhasaba-1', titleAr: 'منزلة المحاسبة (الدرس الأول)' },
      { id: 'manazil-muhasaba-2', titleAr: 'منزلة المحاسبة (الدرس الثاني)' },
      { id: 'manazil-inaba', titleAr: 'منزلة الإنابة' },
    ],
  },
  {
    id: 'ramadan-prep',
    category: 'tazkiya',
    titleAr: 'الاستعداد لرمضان',
    titleEn: 'Preparing for Ramadan',
    blurbAr: 'رمضان موسم، والموسم لا يُدرك بالدخول المفاجئ: افتقار وتوبة، وافعل، واترك.',
    externalUrl: 'https://www.amgadsamir.com/course/prepare-for-ramadan-1448',
    lessons: [
      { id: 'ramadan-prep-1', titleAr: 'الاستعداد لرمضان', videoId: 'EvnGxEeOc5o' },
    ],
  },
  {
    id: 'adab',
    category: 'adab',
    titleAr: 'شرح منظومة الآداب للحجاوي',
    titleEn: 'Manzumat al-Adab',
    blurbAr: 'آداب السلام واللقاء والاستئذان من منظومة الآداب. تُفتح المجالس من قوائم القناة الرسمية.',
    // No playlist id could be verified for this series, so it links to the
    // official channel's playlists page rather than embedding a guess.
    externalUrl: AMJAD_CHANNEL_PLAYLISTS_URL,
    lessons: [
      '١٧ - تابع باب آداب السلام واللقاء والاستئذان',
      '١٨ - تابع باب آداب السلام واللقاء والاستئذان',
      '١٩ - تابع باب آداب السلام واللقاء والاستئذان',
      '٢٠ - تابع باب آداب السلام واللقاء والاستئذان',
      '٢١ - تابع باب آداب السلام واللقاء والاستئذان',
    ].map((titleAr, index) => ({ id: `adab-${index + 17}`, titleAr: `${titleAr} | منظومة الآداب` })),
  },
  {
    id: 'fiqh-siyam',
    category: 'fiqh',
    titleAr: 'هداية الراغب | فقه الصيام (للمبتدئين)',
    titleEn: 'Fiqh of fasting for beginners',
    blurbAr: 'شرح كتاب الصيام من «هداية الراغب شرح عمدة الطالب» في ستة دروس.',
    playlistId: 'PLIi5nfiD0RbM-EWzQQy02fvu5n9WQ7LGf',
    lessons: [
      'الدرس الأول | هداية الراغب | فقه الصيام (للمبتدئين)',
      'الدرس الثاني | هداية الراغب | فقه الصيام (للمبتدئين)',
      'الدرس الثالث | هداية الراغب | فقه الصيام (للمبتدئين)',
      'الدرس الرابع | هداية الراغب | فقه الصيام (للمبتدئين)',
      'الدرس الخامس | هداية الراغب | فقه الصيام (للمبتدئين)',
      'الدرس السادس | هداية الراغب | فقه الصيام (للمبتدئين)',
    ].map((titleAr, index) => ({ id: `fiqh-siyam-${index + 1}`, titleAr })),
  },
];

export type FlatLesson = { series: AmjadSeries; lesson: AmjadLesson; planDay: number };

/** The whole plan in order: one lesson per day, series after series. */
export const AMJAD_PLAN: FlatLesson[] = AMJAD_SERIES.flatMap((series) =>
  series.lessons.map((lesson) => ({ series, lesson, planDay: 0 })),
).map((entry, index) => ({ ...entry, planDay: index + 1 }));

/** Lessons that can play inside the app (own video, or series playlist). */
const PLAYABLE = AMJAD_PLAN.filter((entry) => entry.lesson.videoId || entry.series.playlistId);

/** Deterministic lesson of the day: same pick all day, rotates by date. */
export function lessonOfTheDay(date = new Date()): FlatLesson {
  return PLAYABLE[dayIndex(PLAYABLE.length, date)];
}

/**
 * Privacy-enhanced embed. A lesson with its own verified video embeds that
 * video; otherwise the series playlist embeds (YouTube's plain iframe cannot
 * reliably start mid-playlist, so the exact مجلس is one tap away in the
 * playlist itself — the UI says so instead of pretending otherwise).
 */
export function lessonEmbedUrl(entry: FlatLesson): string | null {
  const base = 'https://www.youtube-nocookie.com/embed';
  if (entry.lesson.videoId) return `${base}/${entry.lesson.videoId}?rel=0`;
  if (entry.series.playlistId) return `${base}/videoseries?list=${entry.series.playlistId}&rel=0`;
  return null;
}

export function lessonWatchUrl(entry: FlatLesson): string {
  if (entry.lesson.videoId) return `https://www.youtube.com/watch?v=${entry.lesson.videoId}`;
  if (entry.series.playlistId) return `https://www.youtube.com/playlist?list=${entry.series.playlistId}`;
  return entry.series.externalUrl ?? AMJAD_CHANNEL_URL;
}

export function lessonThumbnailUrl(entry: FlatLesson): string | null {
  return entry.lesson.videoId ? `https://i.ytimg.com/vi/${entry.lesson.videoId}/hqdefault.jpg` : null;
}
