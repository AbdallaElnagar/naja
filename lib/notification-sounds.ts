/**
 * Every sound a reminder can use, in one catalog shared by the settings UI,
 * the prayer-times adhan player, and the native channel ids.
 *
 * `raw` is the Android res/raw resource baked into the app (the notification
 * channel points at it); `preview` is the same recording served by the site
 * so the user can hear it before choosing. Android freezes a channel's sound
 * at creation, so each (category, sound) pair gets its own channel id —
 * switching sound means scheduling onto a different channel, never editing
 * the old one.
 */
export type SoundOption = {
  id: string;
  nameAr: string;
  nameEn: string;
  /** Android res/raw name, or null for silent / the system default. */
  raw: string | null;
  /** Site path for preview playback, or null when there is nothing to play. */
  preview: string | null;
};

export const ADHAN_SOUNDS: SoundOption[] = [
  { id: 'adam', nameAr: 'أذان هادئ (الحالي)', nameEn: 'Calm adhan (current)', raw: 'adhan', preview: '/audio/adhan-adam-synagda.mp3' },
  { id: 'makkah', nameAr: 'أذان الحرم المكي', nameEn: 'Makkah Haram adhan', raw: 'adhan_makkah', preview: '/audio/adhan-makkah.mp3' },
  { id: 'madinah', nameAr: 'أذان المسجد النبوي', nameEn: "Prophet's Mosque adhan", raw: 'adhan_madinah', preview: '/audio/adhan-madinah.mp3' },
  { id: 'tobar', nameAr: 'أذان الشيخ نصر الدين طوبار', nameEn: 'Nasr El-Din Tobar adhan', raw: 'adhan_tobar', preview: '/audio/adhan-tobar.mp3' },
  { id: 'jazi', nameAr: 'أذان الشيخ محمد جازي عبدالله', nameEn: 'Mohamed Jazi Abdullah adhan', raw: 'adhan_jazi', preview: '/audio/adhan-jazi.mp3' },
  { id: 'aaqib', nameAr: 'أذان عاقب عزيز', nameEn: 'Aaqib Azeez adhan', raw: 'adhan_aaqib', preview: '/audio/adhan-aaqib.mp3' },
  { id: 'bell', nameAr: 'نغمة قصيرة بس', nameEn: 'Short tone only', raw: 'azkar', preview: '/audio/tone-bell.mp3' },
  { id: 'device', nameAr: 'اختر صوت من الجهاز', nameEn: 'Choose a sound from device', raw: null, preview: null },
  { id: 'silent', nameAr: 'صامت (اهتزاز بس)', nameEn: 'Silent (vibration only)', raw: null, preview: null },
];

export const TONE_SOUNDS: SoundOption[] = [
  { id: 'bell', nameAr: 'جرس قصير', nameEn: 'Short bell', raw: 'azkar', preview: '/audio/tone-bell.mp3' },
  { id: 'tone-subhanallah', nameAr: 'سبحان الله', nameEn: 'Subhan Allah', raw: 'tone_subhanallah', preview: '/audio/tone-subhanallah.mp3' },
  { id: 'tone-takbir', nameAr: 'تكبير (الله أكبر)', nameEn: 'Takbir (Allahu Akbar)', raw: 'tone_takbir', preview: '/audio/tone-takbir.mp3' },
  { id: 'system', nameAr: 'نغمة الجهاز الافتراضية', nameEn: 'Device default tone', raw: null, preview: null },
  { id: 'device', nameAr: 'اختر صوت من الجهاز', nameEn: 'Choose a sound from device', raw: null, preview: null },
  { id: 'silent', nameAr: 'صامت (اهتزاز بس)', nameEn: 'Silent (vibration only)', raw: null, preview: null },
];

export function soundOptionsFor(key: string): SoundOption[] {
  return key === 'adhan' ? ADHAN_SOUNDS : TONE_SOUNDS;
}

const LEGACY_SPOKEN: Record<string, string> = {
  subhanallah: 'tone-subhanallah', 'melody-subhanallah': 'tone-subhanallah', alhamdulillah: 'bell',
  allahuakbar: 'tone-takbir', astaghfirullah: 'bell', salawat: 'bell',
  gong: 'bell', koshi: 'bell', tuning: 'bell', 'melody-dawn': 'bell', 'melody-hijaz': 'bell', 'melody-oud': 'bell', 'melody-piano': 'bell', 'melody-evening': 'bell', 'melody-breeze': 'bell',
};
export function findSound(key: string, id: string | undefined): SoundOption {
  const options = soundOptionsFor(key);
  const wanted = id ? (LEGACY_SPOKEN[id] ?? id) : id;
  return options.find((option) => option.id === wanted) ?? options[0];
}

/** The catalog id a stored choice really means (legacy ids canonicalised). */
export function canonicalSoundId(key: string, id: string | undefined): string {
  return findSound(key, id).id;
}

/** One immutable Android channel per category+sound pair. */
export function channelIdFor(key: string, soundId: string): string {
  // v2: Android resurrects a deleted channel with its old settings when the
  // same id is recreated, and some v1 ids were never created at all (newer
  // sound ids missing from the native catalog). Fresh ids are born with the
  // right sound/importance; keep in sync with NotificationChannels.java.
  return `${key}-${canonicalSoundId(key, soundId)}-v2`;
}
