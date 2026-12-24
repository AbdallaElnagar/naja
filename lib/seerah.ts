import { readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * «الفصول في سيرة الرسول» لابن كثير — the author's text only.
 *
 * The text comes from the Shamela digital library's copy of the printed edition
 * (تحقيق الخطراوي ومستو), and was checked against a scan of that same edition on
 * archive.org. The editors' footnotes are not part of the text and are not
 * shipped; the bracketed chapter titles are the printed edition's headings.
 */
export type SeerahChapter = { id: number; title: string; text: string };

export type SeerahBook = {
  book: string;
  author: string;
  rights: string;
  text_source: string;
  text_source_url: string;
  compared_with: string;
  compared_with_url: string;
  edition: string;
  verification: string;
  chapters: SeerahChapter[];
};

const FILE = path.join(process.cwd(), 'public', 'data', 'seerah', 'seerah.json');
let cached: SeerahBook | null = null;

export function seerahBook(): SeerahBook {
  if (cached) return cached;
  cached = JSON.parse(readFileSync(FILE, 'utf8')) as SeerahBook;
  return cached;
}

export function seerahChapter(id: number): SeerahChapter | null {
  return seerahBook().chapters.find((chapter) => chapter.id === id) ?? null;
}
