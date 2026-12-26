import { AYAH_OFFSETS } from './quran-audio-offsets';

/**
 * Recitations come from AlQuran Cloud (islamic.network). Their terms (13 Nov
 * 2026) say the API and audio CDN are free with no key, and that streaming,
 * embedding and downloading recitations is allowed for personal and educational
 * use; the recitations stay the copyright of the reciters, so every surface that
 * plays one names the reciter.
 */
export type Reciter = {
  id: string;
  /** Edition identifier on the CDN. */
  edition: string;
  bitrate: 64 | 128 | 192;
  name_ar: string;
  name_en: string;
  style: 'murattal' | 'mujawwad';
};

export const RECITERS: Reciter[] = [
  { id: 'alafasy', edition: 'ar.alafasy', bitrate: 128, name_ar: 'مشاري راشد العفاسي', name_en: 'Mishary Rashid Alafasy', style: 'murattal' },
  { id: 'husary', edition: 'ar.husary', bitrate: 128, name_ar: 'محمود خليل الحصري', name_en: 'Mahmoud Khalil Al-Husary', style: 'murattal' },
  { id: 'minshawi', edition: 'ar.minshawi', bitrate: 128, name_ar: 'محمد صديق المنشاوي', name_en: 'Muhammad Siddiq al-Minshawi', style: 'murattal' },
  { id: 'abdulbasit', edition: 'ar.abdulbasitmurattal', bitrate: 192, name_ar: 'عبد الباسط عبد الصمد (مرتل)', name_en: 'Abdul Basit Abdus-Samad (murattal)', style: 'murattal' },
  // Mujawwad (slow, melodic) per-ayah. Husary mujawwad is deliberately absent:
  // its CDN edition contains another reciter's voice in Al-Baqarah 243-286.
  { id: 'minshawi-mujawwad', edition: 'ar.minshawimujawwad', bitrate: 64, name_ar: 'محمد صديق المنشاوي (مجود)', name_en: 'Muhammad Siddiq al-Minshawi (mujawwad)', style: 'mujawwad' },
  { id: 'muaiqly', edition: 'ar.mahermuaiqly', bitrate: 128, name_ar: 'ماهر المعيقلي', name_en: 'Maher al-Muaiqly', style: 'murattal' },
];

export const DEFAULT_RECITER = RECITERS[0];

/** How many ayahs a surah has, from the same offsets table. */
export function ayahCount(surahId: number): number {
  const start = AYAH_OFFSETS[surahId - 1];
  const end = AYAH_OFFSETS[surahId] ?? 6236;
  return start === undefined ? 0 : end - start;
}

/** 1-6236, the number the CDN files are named by. */
export function globalAyahNumber(surahId: number, ayahNumber: number): number {
  const offset = AYAH_OFFSETS[surahId - 1];
  if (offset === undefined) return 0;
  return offset + ayahNumber;
}

export function audioUrl(reciter: Reciter, surahId: number, ayahNumber: number, lowData = false): string {
  const bitrate = lowData && reciter.bitrate === 128 ? 64 : reciter.bitrate;
  return `https://cdn.islamic.network/quran/audio/${bitrate}/${reciter.edition}/${globalAyahNumber(surahId, ayahNumber)}.mp3`;
}

/** The credit line the terms ask for. */
export function reciterCredit(reciter: Reciter, locale: 'ar' | 'en'): string {
  return locale === 'ar'
    ? `التلاوة: ${reciter.name_ar} — عبر AlQuran Cloud (islamic.network)`
    : `Recitation: ${reciter.name_en} — via AlQuran Cloud (islamic.network)`;
}

/** Whole-surah mujawwad recitations (no per-ayah files on the CDN). */
export type SurahReciter = {
  id: string;
  edition: string;
  bitrate: 64 | 128 | 192;
  name_ar: string;
  name_en: string;
};

export const MUJAWWAD_SURAH_RECITERS: SurahReciter[] = [
  { id: 'abdulbasit-mujawwad', edition: 'ar.abdulbasitmujawwad', bitrate: 128, name_ar: 'عبد الباسط عبد الصمد (مجود)', name_en: 'Abdul Basit Abdus-Samad (mujawwad)' },
  { id: 'minshawi-mujawwad-surah', edition: 'ar.muhammadsiddiqalminshawimujawwad', bitrate: 128, name_ar: 'محمد صديق المنشاوي (مجود)', name_en: 'Muhammad Siddiq al-Minshawi (mujawwad)' },
];

export function surahAudioUrl(reciter: SurahReciter, surahId: number): string {
  return `https://cdn.islamic.network/quran/audio-surah/${reciter.bitrate}/${reciter.edition}/${surahId}.mp3`;
}
