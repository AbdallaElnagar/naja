import { readFileSync } from 'node:fs';
import path from 'node:path';
import { dataSource, serviceClient } from '@/lib/supabase-server';

/**
 * Azkar data access, same two sources as lib/quran.ts.
 * Every item carries the publisher's grade wording and its reference; nothing is
 * generated or edited here.
 */
export type AzkarItem = {
  id: string;
  repeat_count?: number;
  text_ar: string;
  reference: string;
  grade: string;
  grade_enum: string | null;
  attribution: string;
  explanation: string;
  source_url: string;
};

export type AzkarCategory = { id: string; slug: string; title: string; items: AzkarItem[] };

export type AzkarSnapshot = {
  generated_at: string;
  source: {
    key: string;
    name: string;
    publisher: string;
    url: string;
    attribution_text: string;
    version: string;
    publisher_is_reviewer: boolean;
  };
  counts: { categories: number; items: number; skipped: number };
  categories: AzkarCategory[];
};

const SNAPSHOT_PATH = path.join(process.cwd(), 'data', 'generated', 'azkar.snapshot.json');

/**
 * One dhikr appears once. The publisher's list can carry the same wording twice
 * (same text, same repeat count); that is a duplicate, not a second dhikr.
 * A repeat with a different count is kept: the count is the dhikr's own rule.
 */
function textKey(text: string): string {
  return text
    .replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[^\w\u0600-\u06FF ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function dedupe<T extends { text_ar: string; repeat_count?: number }>(items: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    const key = `${textKey(item.text_ar)}|${item.repeat_count ?? 1}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}
let cached: AzkarSnapshot | null = null;

function snapshot(): AzkarSnapshot {
  if (!cached) cached = JSON.parse(readFileSync(SNAPSHOT_PATH, 'utf8')) as AzkarSnapshot;
  return cached;
}

export async function getAzkar(): Promise<AzkarSnapshot> {
  if (dataSource() !== 'postgres') {
    const local = snapshot();
    return {
      ...local,
      categories: local.categories.map((category) => ({
        ...category,
        slug: category.slug ?? category.id,
        items: dedupe(category.items),
      })),
    };
  }

  const client = serviceClient();
  const [categoriesResult, itemsResult] = await Promise.all([
    client
      .from('azkar_categories')
      .select('id,slug,name_ar,sort_order')
      .eq('is_published', true)
      .order('sort_order'),
    client
      .from('azkar_items')
      .select('id,category_id,text_ar,reference,sort_order,repeat_count,hadith_id,hadiths(external_url)')
      .eq('status', 'published')
      .order('sort_order'),
  ]);
  if (categoriesResult.error) throw new Error(`azkar categories: ${categoriesResult.error.message}`);
  if (itemsResult.error) throw new Error(`azkar items: ${itemsResult.error.message}`);

  const hadithIds = [...new Set((itemsResult.data ?? []).map((row) => row.hadith_id).filter(Boolean))];
  const gradesResult = await client
    .from('hadith_grades')
    .select('hadith_id,grade,grade_text,grade_reference,grader')
    .in('hadith_id', hadithIds.length ? hadithIds : ['00000000-0000-0000-0000-000000000000']);
  if (gradesResult.error) throw new Error(`hadith grades: ${gradesResult.error.message}`);
  const grades = new Map((gradesResult.data ?? []).map((row) => [row.hadith_id, row]));

  const categories: AzkarCategory[] = (categoriesResult.data ?? []).map((category) => ({
    id: String(category.id),
    slug: String(category.slug ?? category.id),
    title: category.name_ar,
    items: dedupe(
      (itemsResult.data ?? [])
      .filter((item) => item.category_id === category.id)
      .map((item) => {
        const grade = grades.get(item.hadith_id);
        return {
          id: String(item.id),
          text_ar: item.text_ar,
          reference: item.reference,
          grade: grade?.grade_text ?? grade?.grade ?? '',
          grade_enum: (grade?.grade as string | null) ?? null,
          attribution: grade?.grade_reference ?? '',
          explanation: '',
          repeat_count: Number(item.repeat_count ?? 1),
          source_url: (item.hadiths as { external_url?: string } | null)?.external_url ?? '',
        };
      }),
    ),
  }));

  const { data: sourceRow } = await client
    .from('content_sources')
    .select('key,name,publisher,url,attribution_text,version,publisher_is_reviewer')
    .eq('key', 'hadeethenc')
    .maybeSingle();

  return {
    generated_at: new Date().toISOString(),
    source: {
      key: 'hadeethenc',
      name: sourceRow?.name ?? 'HadeethEnc',
      publisher: sourceRow?.publisher ?? 'HadeethEnc.com',
      url: sourceRow?.url ?? 'https://hadeethenc.com',
      attribution_text: sourceRow?.attribution_text ?? '',
      version: sourceRow?.version ?? '',
      publisher_is_reviewer: Boolean(sourceRow?.publisher_is_reviewer),
    },
    counts: {
      categories: categories.length,
      items: categories.reduce((sum, category) => sum + category.items.length, 0),
      skipped: 0,
    },
    categories,
  };
}

export type FlatAzkarItem = { item: AzkarItem; category: AzkarCategory };

export async function azkarAt(index: number): Promise<FlatAzkarItem | null> {
  const azkar = await getAzkar();
  const all = azkar.categories.flatMap((category) => category.items.map((item) => ({ item, category })));
  if (all.length === 0) return null;
  return all[((index % all.length) + all.length) % all.length];
}
