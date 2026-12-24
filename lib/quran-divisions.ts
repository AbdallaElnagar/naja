import { readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * The printed divisions of the Madinah mushaf — juz, hizb and rub — read from
 * the ayah metadata we already ship with the Tanzil text (juz, hizb, rub, page
 * on every ayah). Nothing is computed by hand and no extra source is needed:
 * the first page of each division is the page of its first ayah.
 */
type SnapshotAyah = { surah_id: number; ayah_number: number; juz: number; hizb: number; rub: number | null; page: number };
type SnapshotSurah = { id: number; name_ar: string; ayahs: SnapshotAyah[] };

export type Division = { number: number; page: number; surahId: number; surahName: string; ayahNumber: number };

const FILE = path.join(process.cwd(), 'data', 'generated', 'quran.snapshot.json');
let cached: { juz: Division[]; hizb: Division[]; rub: Division[] } | null = null;

export function divisions() {
  if (cached) return cached;
  const snapshot = JSON.parse(readFileSync(FILE, 'utf8')) as { surahs: SnapshotSurah[] };
  const names = new Map(snapshot.surahs.map((surah) => [surah.id, surah.name_ar]));
  const juz = new Map<number, Division>();
  const hizb = new Map<number, Division>();
  const rub = new Map<number, Division>();

  for (const surah of snapshot.surahs) {
    for (const ayah of surah.ayahs) {
      const entry = (number: number): Division => ({
        number,
        page: ayah.page,
        surahId: surah.id,
        surahName: names.get(surah.id) ?? '',
        ayahNumber: ayah.ayah_number,
      });
      if (ayah.juz && !juz.has(ayah.juz)) juz.set(ayah.juz, entry(ayah.juz));
      if (ayah.hizb && !hizb.has(ayah.hizb)) hizb.set(ayah.hizb, entry(ayah.hizb));
      if (ayah.rub && !rub.has(ayah.rub)) rub.set(ayah.rub, entry(ayah.rub));
    }
  }

  const order = (map: Map<number, Division>) => [...map.values()].sort((a, b) => a.number - b.number);
  cached = { juz: order(juz), hizb: order(hizb), rub: order(rub) };
  return cached;
}
