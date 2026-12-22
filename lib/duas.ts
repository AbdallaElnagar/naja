import { readFileSync } from 'node:fs';
import path from 'node:path';
import { dataSource, serviceClient } from '@/lib/supabase-server';

/**
 * Duas (supplications) data access, same two sources as lib/azkar.ts.
 * Every text and every reference is copied from حصن المسلم through
 * hisnalmuslem.com; nothing here is generated or edited.
 */
export type Dua = {
  id: string;
  text_ar: string;
  context: string;
  reference: string;
  source_url: string;
};

export type DuaCategory = { id: string; slug: string; title: string; items: Dua[] };

export type DuaSnapshot = {
  source: { name: string; publisher: string; url: string; attribution_text: string };
  counts: { categories: number; items: number };
  categories: DuaCategory[];
};

type VerifiedRow = {
  category_slug: string;
  category_name: string;
  chapter: number;
  order: number;
  text: string;
  takhrij: string;
  source_url: string;
};

const VERIFIED_PATH = path.join(process.cwd(), 'content', 'duas.verified.json');
let cachedLocal: DuaSnapshot | null = null;

function localSnapshot(): DuaSnapshot {
  if (cachedLocal) return cachedLocal;
  const rows = JSON.parse(readFileSync(VERIFIED_PATH, 'utf8')) as VerifiedRow[];
  const categories: DuaCategory[] = [];
  for (const row of rows) {
    let category = categories.find((c) => c.slug === row.category_slug);
    if (!category) {
      category = { id: row.category_slug, slug: row.category_slug, title: row.category_name, items: [] };
      categories.push(category);
    }
    category.items.push({
      id: `${row.category_slug}-${row.order}`,
      text_ar: row.text,
      context: `${row.category_name} — الباب ${row.chapter}`,
      reference: row.takhrij,
      source_url: row.source_url,
    });
  }
  cachedLocal = {
    source: {
      name: 'حصن المسلم',
      publisher: 'سعيد بن علي بن وهف القحطاني',
      url: 'https://hisnalmuslem.com/',
      attribution_text: 'حصن المسلم — سعيد بن علي بن وهف القحطاني. النص والتخريج منقولان كما هما.',
    },
    counts: { categories: categories.length, items: rows.length },
    categories,
  };
  return cachedLocal;
}

export async function getDuas(): Promise<DuaSnapshot> {
  if (dataSource() !== 'postgres') return localSnapshot();

  const client = serviceClient();
  const [categoriesResult, duasResult] = await Promise.all([
    client.from('dua_categories').select('id,slug,name_ar,sort_order').eq('is_published', true).order('sort_order'),
    client.from('duas').select('id,category_id,text_ar,context,reference,hadiths(external_url)').eq('status', 'published'),
  ]);
  if (categoriesResult.error) throw new Error(`dua categories: ${categoriesResult.error.message}`);
  if (duasResult.error) throw new Error(`duas: ${duasResult.error.message}`);

  const categories: DuaCategory[] = (categoriesResult.data ?? []).map((category) => ({
    id: String(category.id),
    slug: String(category.slug),
    title: category.name_ar,
    items: (duasResult.data ?? [])
      .filter((row) => row.category_id === category.id)
      .map((row) => ({
        id: String(row.id),
        text_ar: row.text_ar,
        context: row.context ?? '',
        reference: row.reference,
        source_url: (row.hadiths as { external_url?: string } | null)?.external_url ?? 'https://hisnalmuslem.com/',
      })),
  }));

  const { data: sourceRow } = await client
    .from('content_sources')
    .select('name,publisher,url,attribution_text')
    .eq('key', 'hisn-al-muslim')
    .maybeSingle();

  return {
    source: {
      name: sourceRow?.name ?? 'حصن المسلم',
      publisher: sourceRow?.publisher ?? 'سعيد بن علي بن وهف القحطاني',
      url: sourceRow?.url ?? 'https://hisnalmuslem.com/',
      attribution_text: sourceRow?.attribution_text ?? '',
    },
    counts: {
      categories: categories.length,
      items: categories.reduce((sum, category) => sum + category.items.length, 0),
    },
    categories,
  };
}

export type FlatDua = { dua: Dua; category: DuaCategory };

export async function duaAt(index: number): Promise<FlatDua | null> {
  const snapshot = await getDuas();
  const all = snapshot.categories.flatMap((category) => category.items.map((dua) => ({ dua, category })));
  if (all.length === 0) return null;
  return all[((index % all.length) + all.length) % all.length];
}
