/**
 * Data access for the reader and azkar, written against a minimal query
 * interface so the same SQL runs on the real Postgres (pg / Supabase) and on
 * the local harness (PGlite) used by `scripts/test-repos.mjs`.
 *
 * Only read paths live here. Writes stay in the import pipeline, which is the
 * single writer of canonical text (architecture ADR-003).
 */
export type Queryable = {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
};

export type SurahRow = {
  id: number;
  name_ar: string;
  name_en: string;
  name_transliteration: string;
  ayah_count: number;
  revelation_place: 'makkah' | 'madinah';
  revelation_order: number;
};

export type AyahRow = {
  id: number;
  surah_id: number;
  ayah_number: number;
  text_uthmani: string;
  text_uthmani_simple: string | null;
  juz: number;
  hizb: number;
  rub: number | null;
  page: number;
  sajda: boolean;
};

export async function listSurahsFromDb(db: Queryable): Promise<SurahRow[]> {
  const { rows } = await db.query<SurahRow>(
    `select id, name_ar, name_en, name_transliteration, ayah_count, revelation_place, revelation_order
       from public.surahs order by id`,
  );
  return rows;
}

export async function getSurahFromDb(db: Queryable, id: number): Promise<{ surah: SurahRow; ayahs: AyahRow[] } | null> {
  const surahResult = await db.query<SurahRow>(
    `select id, name_ar, name_en, name_transliteration, ayah_count, revelation_place, revelation_order
       from public.surahs where id = $1`,
    [id],
  );
  const surah = surahResult.rows[0];
  if (!surah) return null;

  const ayahResult = await db.query<AyahRow>(
    `select id, surah_id, ayah_number, text_uthmani, text_uthmani_simple, juz, hizb, rub, page, sajda
       from public.ayahs where surah_id = $1 order by ayah_number`,
    [id],
  );
  return { surah, ayahs: ayahResult.rows };
}

export async function getContentSourceFromDb(db: Queryable, key: string) {
  const { rows } = await db.query<{
    key: string;
    name: string;
    publisher: string;
    url: string;
    license_name: string;
    license_url: string | null;
    noncommercial_ok: boolean;
    commercial_ok: boolean;
    offline_allowed: boolean;
    attribution_text: string;
    attribution_url: string | null;
    version: string | null;
    checksum_sha256: string | null;
    verified_at: string | null;
  }>(
    `select key, name, publisher, url, license_name, license_url, noncommercial_ok, commercial_ok,
            offline_allowed, attribution_text, attribution_url, version, checksum_sha256, verified_at
       from public.content_sources where key = $1`,
    [key],
  );
  return rows[0] ?? null;
}

export type AzkarRow = {
  id: string;
  category_slug: string;
  category_title: string;
  text_ar: string;
  reference: string;
  grade_text: string | null;
  grade: string | null;
  grade_reference: string | null;
  source_url: string | null;
};

/** Published azkar with the publisher's grade wording and its reference, joined once. */
export async function listAzkarFromDb(db: Queryable): Promise<AzkarRow[]> {
  const { rows } = await db.query<AzkarRow>(
    `select i.id,
            c.slug as category_slug,
            c.name_ar as category_title,
            i.text_ar,
            i.reference,
            g.grade_text,
            g.grade::text as grade,
            g.grade_reference,
            h.external_url as source_url
       from public.azkar_items i
       join public.azkar_categories c on c.id = i.category_id
       left join public.hadith_grades g on g.hadith_id = i.hadith_id
       left join public.hadiths h on h.id = i.hadith_id
      where i.status = 'published' and c.is_published
      order by c.sort_order, i.sort_order`,
  );
  return rows;
}

/** Search over the imported simple-script column, never over the canonical text. */
export async function searchAyahsFromDb(db: Queryable, term: string, limit = 20) {
  const normalized = term.trim();
  if (normalized.length < 2) return [];
  const { rows } = await db.query<{
    id: number;
    surah_id: number;
    ayah_number: number;
    text_uthmani: string;
    name_ar: string;
  }>(
    `select a.id, a.surah_id, a.ayah_number, a.text_uthmani, s.name_ar
       from public.ayahs a
       join public.surahs s on s.id = a.surah_id
      where public.normalize_arabic(a.text_uthmani_simple) like '%' || public.normalize_arabic($1) || '%'
      order by a.id
      limit $2`,
    [normalized, limit],
  );
  return rows;
}
