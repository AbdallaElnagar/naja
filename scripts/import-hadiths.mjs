#!/usr/bin/env node
/**
 * Exports the Arabic hadith encyclopedia to static JSON for the app.
 *
 * Source: HadeethEnc.com's own published offline download
 * (https://hadeethenc.com/ar/browse/download/ar/sqlite). Their terms allow
 * storing the content offline inside an application as long as the text is
 * unmodified, HadeethEnc.com is credited, and no inappropriate ads run beside
 * it — so every text, grade, attribution and reference ships exactly as
 * published, and the sources page carries the credit.
 *
 * Layout, so a page loads only what it shows:
 *   index.json            categories, their hadith ids, and the unique count of
 *                         each branch (a hadith sits in more than one category)
 *   <categoryId>.json     the ids in that category, nothing else
 *   store/<id % SHARDS>.json  every hadith once, sharded by id
 *
 * Fields nobody renders (hints, word meanings) are not exported.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const root = process.cwd();
const out = path.join(root, 'public', 'data', 'hadiths');
const cache = '/tmp/hadeethenc-ar.sqlite';
const zip = '/tmp/hadeethenc-ar.zip';
const SHARDS = 16;

if (!existsSync(cache)) {
  execFileSync('curl', ['-sL', '-m', '180', '-o', zip, 'https://hadeethenc.com/ar/browse/download/ar/sqlite']);
  execFileSync('unzip', ['-o', '-q', zip, '-d', '/tmp/hadeethenc-ar']);
  writeFileSync(cache, readFileSync('/tmp/hadeethenc-ar/ar.sqlite'));
}

const db = new DatabaseSync(cache);
const categories = db.prepare('SELECT id, title, num, parent_id FROM categories ORDER BY id').all();
const hadiths = db.prepare(
  'SELECT id, title, hadeeth, explanation, grade, attribution, reference FROM hadeeths WHERE current = 1',
).all();
const links = db.prepare('SELECT category_id, hadeeth_id FROM category_hadeeth').all();

const byCategory = new Map();
for (const link of links) {
  if (!byCategory.has(link.category_id)) byCategory.set(link.category_id, []);
  byCategory.get(link.category_id).push(link.hadeeth_id);
}

const parentOf = new Map(categories.map((category) => [category.id, category.parent_id]));
const childrenOf = new Map();
for (const category of categories) {
  if (!childrenOf.has(category.parent_id)) childrenOf.set(category.parent_id, []);
  childrenOf.get(category.parent_id).push(category.id);
}

/** Every hadith in a category and in all of its sub-categories, counted once. */
const branchCache = new Map();
function branchIds(categoryId) {
  const cached = branchCache.get(categoryId);
  if (cached) return cached;
  const seen = new Set(byCategory.get(categoryId) ?? []);
  for (const child of childrenOf.get(categoryId) ?? []) for (const id of branchIds(child)) seen.add(id);
  branchCache.set(categoryId, seen);
  return seen;
}

rmSync(out, { recursive: true, force: true });
mkdirSync(path.join(out, 'store'), { recursive: true });

const shards = new Map();
for (const row of hadiths) {
  const key = row.id % SHARDS;
  if (!shards.has(key)) shards.set(key, []);
  shards.get(key).push({
    id: row.id,
    title: row.title || null,
    text: row.hadeeth,
    grade: row.grade || null,
    attribution: row.attribution || null,
    reference: row.reference || null,
    explanation: row.explanation || null,
  });
}
let bytes = 0;
for (const [key, rows] of shards) {
  const body = JSON.stringify(rows);
  bytes += Buffer.byteLength(body);
  writeFileSync(path.join(out, 'store', `${key}.json`), body);
}

let indexBytes = 0;
for (const category of categories) {
  const ids = (byCategory.get(category.id) ?? []).slice().sort((a, b) => a - b);
  const body = JSON.stringify({ category: category.id, ids });
  indexBytes += Buffer.byteLength(body);
  writeFileSync(path.join(out, `${category.id}.json`), body);
}

// A flat search file the app can load on its own: the hadith text and the
// categories it sits in. Normalisation happens in the app (lib/arabic.ts), so the
// file stores the text once, unmodified.
const titleOf = new Map(categories.map((c) => [c.id, c.title]));
const search = hadiths.map((row) => {
  const inCategories = categories.map((c) => c.id).filter((cid) => (byCategory.get(cid) ?? []).includes(row.id));
  return {
    i: row.id,
    // A line to head the result with: the hadith's own title, else its category.
    ti: row.title || titleOf.get(inCategories[0]) || '',
    t: row.hadeeth,
    c: inCategories,
  };
});
const searchBody = JSON.stringify(search);
writeFileSync(path.join(out, 'search.json'), searchBody);

const index = {
  source: 'HadeethEnc.com',
  source_url: 'https://hadeethenc.com/ar/browse/all',
  terms_url: 'https://hadeethenc.com/ar/api-docs',
  note: 'النص منقول كما هو من HadeethEnc.com بلا تعديل. النسبة مطلوبة في الواجهة.',
  shards: SHARDS,
  totals: { hadiths: hadiths.length, categories: categories.length },
  categories: categories.map((category) => ({
    id: category.id,
    title: category.title,
    parent: category.parent_id,
    // branch: hadiths in this category and everything under it, counted once.
    // count: only the ones linked to this category itself.
    branch: branchIds(category.id).size,
    count: (byCategory.get(category.id) ?? []).length,
  })),
};
writeFileSync(path.join(out, 'index.json'), JSON.stringify(index, null, 0));

const total = (bytes + indexBytes + Buffer.byteLength(searchBody) + Buffer.byteLength(JSON.stringify(index))) / 1048576;
console.log(
  `hadiths: ${hadiths.length} unique in ${categories.length} categories — ${total.toFixed(2)} MB across ${shards.size + categories.length + 1} files`,
);
