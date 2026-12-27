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
  { id: 'aaqib', nameAr: 'أذان عاقب عزيز', nameEn: 'Aaqib Azeez adhan', raw: 'adhan_aaqib', preview: '/audio/adhan-aaqib.mp3' },
  { id: 'bell', nameAr: 'نغمة قصيرة بس', nameEn: 'Short tone only', raw: 'azkar', preview: '/audio/tone-bell.mp3' },
  { id: 'silent', nameAr: 'صامت (اهتزاز بس)', nameEn: 'Silent (vibration only)', raw: null, preview: null },
];

export const TONE_SOUNDS: SoundOption[] = [
  { id: 'subhanallah', nameAr: 'ذكر: سبحان الله', nameEn: 'Dhikr: Subhan Allah', raw: 'dhikr_subhanallah', preview: '/audio/dhikr-subhanallah.mp3' },
  { id: 'alhamdulillah', nameAr: 'ذكر: الحمد لله', nameEn: 'Dhikr: Alhamdulillah', raw: 'dhikr_alhamdulillah', preview: '/audio/dhikr-alhamdulillah.mp3' },
  { id: 'allahuakbar', nameAr: 'ذكر: الله أكبر', nameEn: 'Dhikr: Allahu Akbar', raw: 'dhikr_allahuakbar', preview: '/audio/dhikr-allahuakbar.mp3' },
  { id: 'astaghfirullah', nameAr: 'ذكر: أستغفر الله', nameEn: 'Dhikr: Astaghfirullah', raw: 'dhikr_astaghfirullah', preview: '/audio/dhikr-astaghfirullah.mp3' },
  { id: 'salawat', nameAr: 'ذكر: اللهم صل على محمد', nameEn: 'Dhikr: Salawat', raw: 'dhikr_salawat', preview: '/audio/dhikr-salawat.mp3' },
  { id: 'bell', nameAr: 'جرس', nameEn: 'Bell', raw: 'azkar', preview: '/audio/tone-bell.mp3' },
  { id: 'gong', nameAr: 'جونج', nameEn: 'Gong', raw: 'wird', preview: '/audio/tone-gong.mp3' },
  { id: 'koshi', nameAr: 'ناقوس هوائي هادئ', nameEn: 'Calm wind chime', raw: 'sleep', preview: '/audio/tone-koshi.mp3' },
  { id: 'tuning', nameAr: 'دياپازون', nameEn: 'Tuning fork', raw: 'general', preview: '/audio/tone-tuning.mp3' },
  { id: 'system', nameAr: 'نغمة الجهاز الافتراضية', nameEn: 'Device default tone', raw: null, preview: null },
  { id: 'silent', nameAr: 'صامت (اهتزاز بس)', nameEn: 'Silent (vibration only)', raw: null, preview: null },
];

export function soundOptionsFor(key: string): SoundOption[] {
  return key === 'adhan' ? ADHAN_SOUNDS : TONE_SOUNDS;
}

export function findSound(key: string, id: string | undefined): SoundOption {
  const options = soundOptionsFor(key);
  return options.find((option) => option.id === id) ?? options[0];
}

/** One immutable Android channel per category+sound pair. */
export function channelIdFor(key: string, soundId: string): string {
  return `${key}-${soundId}-v1`;
}
