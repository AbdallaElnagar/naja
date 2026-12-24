#!/usr/bin/env node
/**
 * Exports the Arabic hadith encyclopedia to static JSON, one file per category.
 *
 * Source: HadeethEnc.com, using their own published offline download
 * (https://hadeethenc.com/ar/browse/download/ar/sqlite). Their terms allow
 * downloading and storing the content offline inside an application as long as
 * the text is unmodified, HadeethEnc.com is credited, and no inappropriate ads
 * run next to it — so the export keeps the text exactly as published and the UI
 * prints the credit and links to the hadith page.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const root = process.cwd();
const out = path.join(root, 'public', 'data', 'hadiths');
const cache = '/tmp/hadeethenc-ar.sqlite';
const zip = '/tmp/hadeethenc-ar.zip';

if (!existsSync(cache)) {
  execFileSync('curl', ['-sL', '-m', '180', '-o', zip, 'https://hadeethenc.com/ar/browse/download/ar/sqlite']);
  execFileSync('unzip', ['-o', '-q', zip, '-d', '/tmp/hadeethenc-ar']);
  writeFileSync(cache, readFileSync('/tmp/hadeethenc-ar/ar.sqlite'));
}

const db = new DatabaseSync(cache);
const categories = db.prepare('SELECT id, title, num, parent_id FROM categories ORDER BY id').all();
const hadiths = db.prepare(
  'SELECT id, title, hadeeth, explanation, hints, words_meanings, grade, attribution, reference FROM hadeeths WHERE current = 1',
).all();
const links = db.prepare('SELECT category_id, hadeeth_id FROM category_hadeeth').all();

const byId = new Map(hadiths.map((row) => [row.id, row]));
const byCategory = new Map();
for (const link of links) {
  if (!byCategory.has(link.category_id)) byCategory.set(link.category_id, []);
  byCategory.get(link.category_id).push(link.hadeeth_id);
}

mkdirSync(out, { recursive: true });
let bytes = 0;
for (const category of categories) {
  const ids = byCategory.get(category.id) ?? [];
  const rows = ids
    .map((id) => byId.get(id))
    .filter(Boolean)
    .map((row) => ({
      id: row.id,
      title: row.title,
      text: row.hadeeth,
      grade: row.grade,
      attribution: row.attribution,
      reference: row.reference,
      explanation: row.explanation,
      hints: row.hints ? JSON.parse(row.hints) : [],
      words: row.words_meanings,
    }));
  const body = JSON.stringify({ category: category.id, rows });
  bytes += Buffer.byteLength(body);
  writeFileSync(path.join(out, `${category.id}.json`), body);
}

writeFileSync(
  path.join(out, 'index.json'),
  JSON.stringify(
    {
      source: 'HadeethEnc.com',
      source_url: 'https://hadeethenc.com/ar/browse/all',
      terms_url: 'https://hadeethenc.com/ar/api-docs',
      note: 'النص منقول كما هو من HadeethEnc.com بلا تعديل. النسبة مطلوبة في الواجهة.',
      categories: categories.map((category) => ({
        id: category.id,
        title: category.title,
        parent: category.parent_id,
        // count: hadiths linked to this category itself; total: the number the
        // source publishes for the whole branch, which is what a root shows.
        count: (byCategory.get(category.id) ?? []).length,
        total: category.num ?? 0,
      })),
    },
    null,
    2,
  ),
);

console.log(`hadiths: ${hadiths.length} in ${categories.length} categories — ${(bytes / 1048576).toFixed(2)} MB`);
