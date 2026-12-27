import { dataSource, serviceClient } from '@/lib/supabase-server';
import { normalizeArabic } from '@/lib/arabic';
import { getSurah, listSurahs, stripBasmala } from '@/lib/quran';

/**
 * Search over the imported Quran text.
 *
 * Matching runs on the normalised simple text, the same normalisation the
 * database applies (`public.normalize_arabic`, mirrored in lib/arabic.ts), so a
 * reader who types ابراهيم finds إِبْرَاهِيمُ. The canonical Uthmani text is
 * never modified or displayed from here — the result links to the reader.
 */
export type SearchHit = {
  ayahId: number;
  surahId: number;
  surahName: string;
  ayahNumber: number;
  page: number;
  textUthmani: string;
};

type IndexRow = SearchHit & { normalized: string };

let cache: { rows: IndexRow[]; builtAt: number } | null = null;

async function buildIndex(): Promise<IndexRow[]> {
  const rows: IndexRow[] = [];

  if (dataSource() === 'postgres') {
    const client = serviceClient();
    const pageSize = 1000;
    for (let from = 0; ; from += pageSize) {
      const { data, error } = await client
        .from('ayahs')
        .select('id, surah_id, ayah_number, page, text_uthmani, text_uthmani_simple, surahs(name_ar)')
        .order('id')
        .range(from, from + pageSize - 1);
      if (error) throw new Error(`search index: ${error.message}`);
      const batch = (data ?? []) as unknown as {
        id: number;
        surah_id: number;
        ayah_number: number;
        page: number;
        text_uthmani: string;
        text_uthmani_simple: string | null;
        surahs: { name_ar: string } | { name_ar: string }[];
      }[];
      for (const row of batch) {
        const surah = Array.isArray(row.surahs) ? row.surahs[0] : row.surahs;
        const text = stripBasmala(row.surah_id, row.ayah_number, row.text_uthmani);
        const simple = row.text_uthmani_simple
          ? stripBasmala(row.surah_id, row.ayah_number, row.text_uthmani_simple)
          : null;
        rows.push({
          ayahId: row.id,
          surahId: row.surah_id,
          surahName: surah?.name_ar ?? '',
          ayahNumber: row.ayah_number,
          page: row.page,
          textUthmani: text,
          normalized: normalizeArabic(simple ?? text),
        });
      }
      if (batch.length < pageSize) break;
    }
    return rows;
  }

  // No database configured: build the same index from the bundled snapshot.
  for (const surah of await listSurahs()) {
    const full = await getSurah(surah.id);
    for (const ayah of full?.ayahs ?? []) {
      rows.push({
        ayahId: ayah.id,
        surahId: surah.id,
        surahName: surah.name_ar,
        ayahNumber: ayah.ayah_number,
        page: ayah.page,
        textUthmani: ayah.text_uthmani,
        normalized: normalizeArabic(ayah.text_uthmani_simple ?? ayah.text_uthmani),
      });
    }
  }
  return rows;
}

async function index(): Promise<IndexRow[]> {
  if (!cache) cache = { rows: await buildIndex(), builtAt: Date.now() };
  return cache.rows;
}

export const MIN_TERM_LENGTH = 2;

export async function searchQuran(term: string, limit = 50): Promise<{ total: number; hits: SearchHit[] }> {
  const normalized = normalizeArabic(term.trim());
  if (normalized.length < MIN_TERM_LENGTH) return { total: 0, hits: [] };

  const rows = await index();
  const matches = rows.filter((row) => row.normalized.includes(normalized));
  return {
    total: matches.length,
    hits: matches.slice(0, limit).map(({ normalized: _normalized, ...hit }) => hit),
  };
}
