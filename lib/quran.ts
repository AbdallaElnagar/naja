import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { dataSource, serviceClient } from '@/lib/supabase-server';

/**
 * Data access for the reader.
 *
 * Two sources behind one API:
 *  - 'snapshot' (default): the checksummed snapshot produced by `npm run import:quran`,
 *    so the app builds and runs with no database;
 *  - 'postgres': the real Supabase tables, read server-side with the service role
 *    key. Set when SUPABASE_SERVICE_ROLE_KEY and the project URL are present.
 *
 * Both return the same shapes, so pages never branch on the source.
 */

export type Ayah = {
  id: number;
  surah_id: number;
  ayah_number: number;
  text_uthmani: string;
  text_uthmani_simple?: string | null;
  juz: number;
  hizb: number;
  rub: number | null;
  page: number;
  sajda: boolean;
};

export type Surah = {
  id: number;
  name_ar: string;
  name_en: string;
  name_transliteration: string;
  ayah_count: number;
  revelation_place: 'makkah' | 'madinah';
  revelation_order: number;
};

export type ContentSource = {
  key: string;
  name: string;
  publisher: string;
  url: string;
  license_name: string;
  license_url: string;
  noncommercial_ok: boolean;
  commercial_ok: boolean;
  offline_allowed: boolean;
  attribution_text: string;
  attribution_url: string;
  version: string;
  checksum_sha256: string;
  verified_at: string;
};

export type QuranSnapshot = {
  generated_at: string;
  source: ContentSource;
  counts: { surahs: number; ayahs: number };
  surahs: (Surah & { ayahs: Ayah[] })[];
};

const SNAPSHOT_PATH = path.join(process.cwd(), 'data', 'generated', 'quran.snapshot.json');
const SOURCE_KEY = 'tanzil-quran-text';
let cachedSnapshot: QuranSnapshot | null = null;

function snapshot(): QuranSnapshot {
  if (!cachedSnapshot) {
    cachedSnapshot = JSON.parse(readFileSync(SNAPSHOT_PATH, 'utf8')) as QuranSnapshot;
    if (cachedSnapshot.counts.surahs !== cachedSnapshot.surahs.length) {
      throw new Error('quran snapshot is inconsistent');
    }
  }
  return cachedSnapshot;
}

export async function listSurahs(): Promise<Surah[]> {
  if (dataSource() === 'postgres') {
    const { data, error } = await serviceClient()
      .from('surahs')
      .select('id,name_ar,name_en,name_transliteration,ayah_count,revelation_place,revelation_order')
      .order('id');
    if (error) throw new Error(`surahs: ${error.message}`);
    return data as Surah[];
  }
  return snapshot().surahs.map(({ ayahs, ...surah }) => surah);
}

export async function getSurah(id: number): Promise<(Surah & { ayahs: Ayah[] }) | null> {
  if (dataSource() === 'postgres') {
    const client = serviceClient();
    const { data: surah, error } = await client
      .from('surahs')
      .select('id,name_ar,name_en,name_transliteration,ayah_count,revelation_place,revelation_order')
      .eq('id', id)
      .maybeSingle();
    if (error) throw new Error(`surah ${id}: ${error.message}`);
    if (!surah) return null;
    const { data: ayahs, error: ayahError } = await client
      .from('ayahs')
      .select('id,surah_id,ayah_number,text_uthmani,juz,hizb,rub,page,sajda')
      .eq('surah_id', id)
      .order('ayah_number');
    if (ayahError) throw new Error(`ayahs ${id}: ${ayahError.message}`);
    return { ...(surah as Surah), ayahs: (ayahs as Ayah[]).map(cleanAyah) };
  }
  const found = snapshot().surahs.find((s) => s.id === id) ?? null;
  return found ? { ...found, ayahs: found.ayahs.map(cleanAyah) } : null;
}

export async function getSource(): Promise<ContentSource> {
  if (dataSource() === 'postgres') {
    const { data, error } = await serviceClient()
      .from('content_sources')
      .select('key,name,publisher,url,license_name,license_url,noncommercial_ok,commercial_ok,offline_allowed,attribution_text,attribution_url,version,checksum_sha256,verified_at')
      .eq('key', SOURCE_KEY)
      .maybeSingle();
    if (error) throw new Error(`content source: ${error.message}`);
    if (!data) throw new Error('the Quran content source row is missing');
    return data as ContentSource;
  }
  return snapshot().source;
}


/**
 * The basmala as the imported text carries it: ayah 1 of Al-Fatiha. Nothing here
 * is authored — it is read from the same snapshot the reader uses.
 */
export function basmalaText(): string {
  const fatiha = snapshot().surahs.find((surah) => surah.id === 1);
  return fatiha?.ayahs[0]?.text_uthmani ?? '';
}

const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

function bare(text: string): string {
  return text
    .replace(DIACRITICS, '')
    // alef forms differ between the Uthmani text (ٱ) and the simple text (ا)
    .replace(/[\u0671\u0623\u0625\u0622]/g, '\u0627')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Tanzil carries the basmala as a prefix of the first ayah of every surah except
 * Al-Fatiha (where it is ayah 1) and At-Tawbah (which has none). A printed mushaf
 * puts it on its own line, so the reader drops the prefix here — display only,
 * the stored text is untouched and the ayah numbering does not move.
 */
export function stripBasmala(surahId: number, ayahNumber: number, text: string): string {
  if (ayahNumber !== 1 || surahId === 1 || surahId === 9) return text;
  const target = bare(basmalaText());
  if (!target || !bare(text).startsWith(target)) return text;
  let prefix = '';
  let index = 0;
  while (index < text.length && bare(prefix).length < target.length) {
    prefix += text[index];
    index += 1;
  }
  // the cut can land between a letter and its vowel, so drop any leading marks too
  return text.slice(index).replace(/^[\s\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]+/, '').trim();
}

function cleanAyah(ayah: Ayah): Ayah {
  const text = stripBasmala(ayah.surah_id, ayah.ayah_number, ayah.text_uthmani);
  return text === ayah.text_uthmani ? ayah : { ...ayah, text_uthmani: text };
}

export type FlatAyah = { ayah: Ayah; surah: Surah };

/** The verse shown on the home page: picked by date, read from whichever source is active. */
export async function ayahAt(index: number): Promise<FlatAyah | null> {
  if (dataSource() === 'postgres') {
    const client = serviceClient();
    const { count } = await client.from('ayahs').select('id', { count: 'exact', head: true });
    const total = count ?? 6236;
    const id = (index % total) + 1;
    const { data, error } = await client
      .from('ayahs')
      .select('id,surah_id,ayah_number,text_uthmani,juz,hizb,rub,page,sajda,surahs(id,name_ar,name_en,name_transliteration,ayah_count,revelation_place,revelation_order)')
      .eq('id', id)
      .maybeSingle();
    if (error) throw new Error(`ayah of the day: ${error.message}`);
    if (!data) return null;
    const row = data as unknown as Ayah & { surahs: Surah | Surah[] };
    const { surahs, ...ayah } = row;
    const surah = Array.isArray(surahs) ? surahs[0] : surahs;
    return { ayah: cleanAyah(ayah as Ayah), surah };
  }
  const all = snapshot().surahs.flatMap((surah) => surah.ayahs.map((ayah) => ({ ayah, surah })));
  const picked = all[((index % all.length) + all.length) % all.length];
  return picked ? { ayah: cleanAyah(picked.ayah), surah: picked.surah } : null;
}

/** Integrity helper: the checksum the reader displays for the imported text. */
export function snapshotDigest(): string {
  return createHash('sha256').update(JSON.stringify(snapshot().surahs)).digest('hex');
}

export type QuranPage = {
  page: number;
  juz: number;
  ayahs: Ayah[];
  surahs: Surah[];
  totalPages: number;
};

/** Ayat of one mushaf page (1..604), with the surahs that appear on it. */
export async function getPage(page: number): Promise<QuranPage | null> {
  if (!Number.isInteger(page) || page < 1 || page > 604) return null;

  if (dataSource() === 'postgres') {
    const client = serviceClient();
    const { data: ayahs, error } = await client
      .from('ayahs')
      .select('id,surah_id,ayah_number,text_uthmani,juz,hizb,rub,page,sajda')
      .eq('page', page)
      .order('id');
    if (error) throw new Error(`page ${page}: ${error.message}`);
    if (!ayahs || ayahs.length === 0) return null;
    const ids = [...new Set((ayahs as Ayah[]).map((a) => a.surah_id))];
    const { data: surahs, error: surahError } = await client
      .from('surahs')
      .select('id,name_ar,name_en,name_transliteration,ayah_count,revelation_place,revelation_order')
      .in('id', ids)
      .order('id');
    if (surahError) throw new Error(`page surahs ${page}: ${surahError.message}`);
    return {
      page,
      juz: (ayahs as Ayah[])[0].juz,
      ayahs: (ayahs as Ayah[]).map(cleanAyah),
      surahs: (surahs ?? []) as Surah[],
      totalPages: 604,
    };
  }

  const all = snapshot();
  const ayahs = all.surahs.flatMap((surah) => surah.ayahs).filter((ayah) => ayah.page === page);
  if (ayahs.length === 0) return null;
  const ids = [...new Set(ayahs.map((a) => a.surah_id))];
  return {
    page,
    juz: ayahs[0].juz,
    ayahs: ayahs.map(cleanAyah),
    surahs: all.surahs.filter((surah) => ids.includes(surah.id)).map(({ ayahs: _a, ...surah }) => surah),
    totalPages: 604,
  };
}

/** Every surah with the mushaf page it starts on, for the reader's index drawer. */
export async function surahIndex(): Promise<{ id: number; name_ar: string; name_en: string; ayah_count: number; page: number }[]> {
  if (dataSource() === 'postgres') {
    const client = serviceClient();
    const [{ data: surahs }, { data: firsts }] = await Promise.all([
      client.from('surahs').select('id,name_ar,name_en,ayah_count').order('id'),
      client.from('ayahs').select('surah_id,page').eq('ayah_number', 1).order('surah_id'),
    ]);
    const pages = new Map((firsts ?? []).map((row: { surah_id: number; page: number }) => [row.surah_id, row.page]));
    return (surahs ?? []).map((surah: { id: number; name_ar: string; name_en: string; ayah_count: number }) => ({
      ...surah,
      page: pages.get(surah.id) ?? 1,
    }));
  }
  return snapshot().surahs.map((surah) => ({
    id: surah.id,
    name_ar: surah.name_ar,
    name_en: surah.name_en,
    ayah_count: surah.ayah_count,
    page: surah.ayahs[0]?.page ?? 1,
  }));
}

/** The page an ayah sits on, used to keep the reader on the same page. */
export async function pageOfAyah(ayahId: number): Promise<number | null> {
  if (dataSource() === 'postgres') {
    const { data } = await serviceClient().from('ayahs').select('page').eq('id', ayahId).maybeSingle();
    return data ? Number((data as { page: number }).page) : null;
  }
  for (const surah of snapshot().surahs) {
    const found = surah.ayahs.find((ayah) => ayah.id === ayahId);
    if (found) return found.page;
  }
  return null;
}
