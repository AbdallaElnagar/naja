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
    return { ...(surah as Surah), ayahs: ayahs as Ayah[] };
  }
  return snapshot().surahs.find((s) => s.id === id) ?? null;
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
    return { ayah: ayah as Ayah, surah };
  }
  const all = snapshot().surahs.flatMap((surah) => surah.ayahs.map((ayah) => ({ ayah, surah })));
  return all[((index % all.length) + all.length) % all.length] ?? null;
}

/** Integrity helper: the checksum the reader displays for the imported text. */
export function snapshotDigest(): string {
  return createHash('sha256').update(JSON.stringify(snapshot().surahs)).digest('hex');
}
