import { readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * The hadith library, exported from HadeethEnc.com's own offline download by
 * scripts/import-hadiths.mjs. Every text, grade, attribution and reference is
 * exactly as published there; nothing is written or edited here. Their terms
 * require the credit, so the sources page carries it.
 *
 * A page reads only the files it shows: the category's id list plus the shards
 * those ids live in. Nothing loads the whole library.
 */
export type Hadith = {
  id: number;
  title: string | null;
  text: string;
  grade: string | null;
  attribution: string | null;
  reference: string | null;
  explanation: string | null;
};

export type HadithCategory = { id: number; title: string; parent: number; branch: number; count: number };

export type HadithIndex = {
  source: string;
  source_url: string;
  terms_url: string;
  shards: number;
  totals: { hadiths: number; categories: number };
  categories: HadithCategory[];
};

const DIR = path.join(process.cwd(), 'public', 'data', 'hadiths');
let cachedIndex: HadithIndex | null = null;
const shardCache = new Map<number, Map<number, Hadith>>();
const categoryCache = new Map<number, Hadith[]>();
const branchIdCache = new Map<number, number[]>();
const branchRowCache = new Map<number, Hadith[]>();

export function hadithIndex(): HadithIndex {
  if (cachedIndex) return cachedIndex;
  cachedIndex = JSON.parse(readFileSync(path.join(DIR, 'index.json'), 'utf8')) as HadithIndex;
  return cachedIndex;
}

export function hadithCategory(id: number): HadithCategory | null {
  return hadithIndex().categories.find((category) => category.id === id) ?? null;
}

export function hadithChildren(id: number): HadithCategory[] {
  return hadithIndex()
    .categories.filter((category) => category.parent === id)
    .sort((a, b) => b.branch - a.branch);
}

/** Only branches that actually carry hadiths are offered, so no page is empty. */
export function hadithRoots(): HadithCategory[] {
  return hadithIndex()
    .categories.filter((category) => category.parent === 0 && category.branch > 0)
    .sort((a, b) => b.branch - a.branch);
}

/** Categories that hold hadiths directly — the ones a reader can actually open. */
export function hadithLeaves(): HadithCategory[] {
  return hadithIndex().categories.filter((category) => category.count > 0);
}

function shard(index: number): Map<number, Hadith> {
  const cached = shardCache.get(index);
  if (cached) return cached;
  const rows = JSON.parse(readFileSync(path.join(DIR, 'store', `${index}.json`), 'utf8')) as Hadith[];
  const map = new Map(rows.map((row) => [row.id, row]));
  shardCache.set(index, map);
  return map;
}

/** Every hadith under a category, its own and every sub-category's, counted once. */
export function hadithBranchIds(categoryId: number): number[] {
  const cached = branchIdCache.get(categoryId);
  if (cached) return cached;
  const seen = new Set<number>(categoryIds(categoryId));
  for (const child of hadithChildren(categoryId)) for (const id of hadithBranchIds(child.id)) seen.add(id);
  const ids = [...seen].sort((a, b) => a - b);
  branchIdCache.set(categoryId, ids);
  return ids;
}

function categoryIds(categoryId: number): number[] {
  try {
    return (JSON.parse(readFileSync(path.join(DIR, `${categoryId}.json`), 'utf8')) as { ids: number[] }).ids;
  } catch {
    return [];
  }
}

function rowsFor(ids: number[]): Hadith[] {
  const shards = hadithIndex().shards;
  return ids.map((id) => shard(id % shards).get(id)).filter((row): row is Hadith => Boolean(row));
}

/** The rows a category page shows: the whole branch, so no branch page is empty. */
export function hadithBranchRows(categoryId: number): Hadith[] {
  const cached = branchRowCache.get(categoryId);
  if (cached) return cached;
  const rows = rowsFor(hadithBranchIds(categoryId));
  branchRowCache.set(categoryId, rows);
  return rows;
}

export function hadithRows(categoryId: number): Hadith[] {
  const cached = categoryCache.get(categoryId);
  if (cached) return cached;
  let ids: number[] = [];
  try {
    ids = (JSON.parse(readFileSync(path.join(DIR, `${categoryId}.json`), 'utf8')) as { ids: number[] }).ids;
  } catch {
    return [];
  }
  const shards = hadithIndex().shards;
  const rows = ids
    .map((id) => shard(id % shards).get(id))
    .filter((row): row is Hadith => Boolean(row));
  categoryCache.set(categoryId, rows);
  return rows;
}
