import { readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * The hadith library, exported from HadeethEnc.com's own offline download by
 * scripts/import-hadiths.mjs. Every text, grade, attribution and reference is
 * exactly as published there; nothing is written or edited here. Their terms
 * require the credit, so the sources page carries it.
 */
export type Hadith = {
  id: number;
  title: string | null;
  text: string;
  grade: string | null;
  attribution: string | null;
  reference: string | null;
  explanation: string | null;
  hints: string[];
  words: string | null;
};

export type HadithCategory = { id: number; title: string; parent: number; count: number; total: number };

export type HadithIndex = {
  source: string;
  source_url: string;
  terms_url: string;
  categories: HadithCategory[];
};

const DIR = path.join(process.cwd(), 'public', 'data', 'hadiths');
let cachedIndex: HadithIndex | null = null;
const cachedRows = new Map<number, Hadith[]>();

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
    .sort((a, b) => b.count - a.count);
}

/** Only categories that actually carry hadiths are offered, so no page is empty. */
export function hadithRoots(): HadithCategory[] {
  return hadithIndex()
    .categories.filter((category) => category.parent === 0 && category.total > 0)
    .sort((a, b) => b.total - a.total);
}

export function hadithRows(categoryId: number): Hadith[] {
  const cached = cachedRows.get(categoryId);
  if (cached) return cached;
  try {
    const file = JSON.parse(readFileSync(path.join(DIR, `${categoryId}.json`), 'utf8')) as { rows: Hadith[] };
    cachedRows.set(categoryId, file.rows);
    return file.rows;
  } catch {
    return [];
  }
}
