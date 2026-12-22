/**
 * Tasbih presets.
 *
 * Every text below is copied verbatim from حصن المسلم (hisnalmuslem.com) — nothing
 * here is authored. Counts come from the same pages except where the preset says
 * otherwise in `countNote`.
 */
export type TasbihPreset = {
  id: string;
  text: string;
  count: number;
  /** Where the text and the count were read from. */
  source: string;
  takhrij: string;
  url: string;
  countNote?: string;
};

const SLEEP_URL = 'https://hisnalmuslem.com/%D8%A3%D8%B0%D9%83%D8%A7%D8%B1-%D8%A7%D9%84%D9%86%D9%88%D9%85/';
const EVENING_URL = 'https://hisnalmuslem.com/%D8%A3%D8%B0%D9%83%D8%A7%D8%B1-%D8%A7%D9%84%D9%85%D8%B3%D8%A7%D8%A1/';

const SLEEP_TAKHRIJ = 'من قال ذلك عندما يأوي إلى فراشه كان خيراً له من خادم — البخاري مع الفتح 7/71 ومسلم 4/2091';

export const TASBIH_PRESETS: TasbihPreset[] = [
  {
    id: 'subhanallah',
    text: 'سبحان الله',
    count: 33,
    source: 'حصن المسلم — الباب 30: أذكار النوم',
    takhrij: SLEEP_TAKHRIJ,
    url: SLEEP_URL,
  },
  {
    id: 'alhamdulillah',
    text: 'الحمد لله',
    count: 33,
    source: 'حصن المسلم — الباب 30: أذكار النوم',
    takhrij: SLEEP_TAKHRIJ,
    url: SLEEP_URL,
  },
  {
    id: 'allahuakbar',
    text: 'الله أكبر',
    count: 34,
    source: 'حصن المسلم — الباب 30: أذكار النوم',
    takhrij: SLEEP_TAKHRIJ,
    url: SLEEP_URL,
  },
  {
    id: 'tahlil',
    text: 'لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير',
    count: 100,
    source: 'حصن المسلم — الباب 29: أذكار المساء',
    takhrij: 'النسائي في عمل اليوم والليلة برقم 24 وانظر صحيح الترغيب والترهيب 1/272',
    url: EVENING_URL,
    countNote: 'حصن المسلم يذكرها عشر مرات في أذكار الصباح والمساء؛ العدد 100 هو المطلوب هنا.',
  },
  {
    id: 'istighfar',
    text: 'أستغفر الله وأتوب إليه',
    count: 100,
    source: 'حصن المسلم — الباب 29: أذكار المساء',
    takhrij: 'البخاري مع الفتح 11/101، ومسلم 4/2075',
    url: EVENING_URL,
  },
  {
    id: 'subhanallah-bihamdih',
    text: 'سبحان الله وبحمده',
    count: 100,
    source: 'حصن المسلم — الباب 29: أذكار المساء',
    takhrij: 'من قالها مائة مرة حين يصبح وحين يمسي لم يأت أحد يوم القيامة بأفضل مما جاء به — رواه مسلم 4/2071',
    url: EVENING_URL,
  },
];
