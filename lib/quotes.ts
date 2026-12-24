import { readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Short quotable hadiths, taken from the HadeethEnc export we already ship.
 * Nothing is written or shortened here: a quote is a hadith whose own text is
 * already short, with the grade and the reference it was published with.
 */
export type Quote = { id: number; text: string; grade: string | null; reference: string | null };

const DIR = path.join(process.cwd(), 'public', 'data', 'hadiths', 'store');
let cached: Quote[] | null = null;

export function quotes(): Quote[] {
  if (cached) return cached;
  const all: Quote[] = [];
  const shards = JSON.parse(readFileSync(path.join(process.cwd(), 'public', 'data', 'hadiths', 'index.json'), 'utf8')) as { shards: number };
  for (let index = 0; index < shards.shards; index += 1) {
    const rows = JSON.parse(readFileSync(path.join(DIR, `${index}.json`), 'utf8')) as Quote[];
    for (const row of rows) {
      if (!row.text || !row.grade) continue;
      if (row.text.length > 170) continue;
      all.push({ id: row.id, text: row.text, grade: row.grade, reference: row.reference });
    }
  }
  all.sort((a, b) => a.id - b.id);
  cached = all;
  return all;
}
