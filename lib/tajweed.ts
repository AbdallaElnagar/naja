import { readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Tajweed annotations for the Uthmani text, from Quran.ws (quran-ws/quran-tajweed):
 * data under CC BY 4.0 with a standing waiver of attribution inside a product.
 * Each ayah carries character spans over its own edition text, so the text and
 * the spans are always used together — never mixed with another edition.
 */
export type TajweedCategory =
  | 'madd'
  | 'ghunnah'
  | 'ikhfa'
  | 'idgham'
  | 'iqlab'
  | 'qalqalah'
  | 'tafkheem'
  | 'silent'
  | 'other';

type Annotations = { ruleIds: string[]; spans: Record<string, number[][]> };
type Edition = { ayahs: Record<string, string> };

const DIR = path.join(process.cwd(), 'public', 'data', 'tajweed');
let cachedAnnotations: Annotations | null = null;
let cachedEdition: Edition | null = null;

function annotations(): Annotations {
  if (!cachedAnnotations) cachedAnnotations = JSON.parse(readFileSync(path.join(DIR, 'annotations.json'), 'utf8')) as Annotations;
  return cachedAnnotations;
}

function edition(): Edition {
  if (!cachedEdition) cachedEdition = JSON.parse(readFileSync(path.join(DIR, 'uthmani.json'), 'utf8')) as Edition;
  return cachedEdition;
}

/** Groups the source's 149 rule ids into the handful of colours a reader can hold. */
export function categoryOf(ruleId: string): TajweedCategory {
  if (ruleId.startsWith('madd')) return 'madd';
  if (ruleId.includes('ghunnah') || ruleId.includes('mushaddadah')) return 'ghunnah';
  if (ruleId.startsWith('ikhfa')) return 'ikhfa';
  if (ruleId.startsWith('idgham')) return 'idgham';
  if (ruleId.startsWith('iqlab')) return 'iqlab';
  if (ruleId.startsWith('qalqalah')) return 'qalqalah';
  if (ruleId.includes('tafkheem')) return 'tafkheem';
  if (ruleId.startsWith('silent') || ruleId.startsWith('suqut')) return 'silent';
  return 'other';
}

export type TajweedRun = { text: string; category: TajweedCategory | null };

/**
 * Splits one ayah into words, each with the rule that covers most of its
 * letters. Colouring per letter would cut the Arabic joining between letters
 * and break the word shape, so the word stays one piece of text and carries the
 * colour of the rule that dominates it (at least 60% of its letters).
 */
export function tajweedWords(surahId: number, ayahNumber: number): TajweedRun[] {
  const key = `${surahId}:${ayahNumber}`;
  const text = edition().ayahs[key];
  if (!text) return [];
  const data = annotations();
  const marks = new Array<TajweedCategory | null>(text.length).fill(null);

  for (const span of data.spans[key] ?? []) {
    for (let index = 0; index + 2 < span.length + 1; index += 3) {
      const start = span[index];
      const end = span[index + 1];
      const rule = data.ruleIds[span[index + 2]];
      if (start === undefined || end === undefined || !rule) break;
      const category = categoryOf(rule);
      for (let position = start; position < Math.min(end, text.length); position += 1) marks[position] = category;
    }
  }

  const words: TajweedRun[] = [];
  let cursor = 0;
  for (const piece of text.split(/(\s+)/)) {
    const start = cursor;
    cursor += piece.length;
    if (!piece.trim()) {
      words.push({ text: piece, category: null });
      continue;
    }
    const counts = new Map<TajweedCategory, number>();
    for (let position = start; position < start + piece.length; position += 1) {
      const category = marks[position];
      if (category) counts.set(category, (counts.get(category) ?? 0) + 1);
    }
    let best: TajweedCategory | null = null;
    let bestCount = 0;
    for (const [category, count] of counts) {
      if (count > bestCount) {
        best = category;
        bestCount = count;
      }
    }
    const letters = piece.replace(/[\u064B-\u0652\u0670\u0640]/g, '').length || 1;
    words.push({ text: piece, category: bestCount / letters >= 0.6 ? best : null });
  }
  return words;
}
