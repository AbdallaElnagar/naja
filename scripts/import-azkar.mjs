#!/usr/bin/env node
/**
 * NAJA content import - azkar (HadeethEnc, licensed for offline use).
 *
 * Rules:
 *  - every entry is imported verbatim; nothing is written, trimmed or "improved";
 *  - an entry is imported only if its text, grade and reference are all present;
 *    anything incomplete is skipped and listed in the import report;
 *  - the publisher is the reviewer of record (content_sources.publisher_is_reviewer),
 *    so the publish gate records a publisher_review event instead of a NAJA review.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { openTarget } from './lib/db-target.mjs';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'data', 'generated');
const MIGRATIONS_DIR = path.join(ROOT, 'supabase', 'migrations');
const API = 'https://hadeethenc.com/api/v1';
const LANG = 'ar';

const GRADE_MAP = new Map([
  ['صحيح', 'authentic'],
  ['حسن', 'hasan'],
  ['ضعيف', 'weak'],
  ['مختلف فيه', 'disputed'],
  ['اختلف فيه', 'disputed'],
]);

function fail(message) {
  console.error(`\nIMPORT ABORTED: ${message}`);
  process.exit(1);
}

async function getJson(url, attempt = 1) {
  try {
    const response = await fetch(url, { headers: { accept: 'application/json' } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } catch (error) {
    if (attempt >= 3) throw error;
    await new Promise((r) => setTimeout(r, 500 * attempt));
    return getJson(url, attempt + 1);
  }
}

// ------------------------------------------------------------------ discover
const categories = await getJson(`${API}/categories/list/?language=${LANG}`);
const azkarCategories = categories.filter((c) => /^(أذكار|الأذكار)/.test(c.title.trim()));
if (azkarCategories.length === 0) fail('no azkar categories found; refusing to continue');

const report = { imported_at: new Date().toISOString(), source: 'hadeethenc', language: LANG, categories: [], skipped: [] };

const entries = [];
for (const category of azkarCategories) {
  const list = await getJson(`${API}/hadeeths/list/?language=${LANG}&category_id=${category.id}&page=1&per_page=50`);
  const ids = (list.data ?? []).map((row) => row.id);
  report.categories.push({ id: category.id, title: category.title, listed: ids.length });
  for (const id of ids) entries.push({ categoryId: category.id, categoryTitle: category.title, id });
}

// ------------------------------------------------------------------ fetch + verify
const accepted = [];
for (const entry of entries) {
  let detail;
  try {
    detail = await getJson(`${API}/hadeeths/one/?language=${LANG}&id=${entry.id}`);
  } catch (error) {
    report.skipped.push({ id: entry.id, category: entry.categoryTitle, reason: `fetch failed: ${error.message}` });
    continue;
  }
  const text = typeof detail?.hadeeth === 'string' ? detail.hadeeth.trim() : '';
  const grade = typeof detail?.grade === 'string' ? detail.grade.trim() : '';
  const reference = typeof detail?.reference === 'string' ? detail.reference.trim() : '';
  const missing = [];
  if (!text) missing.push('text');
  if (!grade) missing.push('grade');
  if (!reference) missing.push('reference');
  if (missing.length) {
    report.skipped.push({ id: entry.id, category: entry.categoryTitle, reason: `missing ${missing.join(', ')}` });
    continue;
  }
  accepted.push({
    ...entry,
    text,
    grade,
    gradeEnum: GRADE_MAP.get(grade) ?? null,
    reference,
    attribution: typeof detail.attribution === 'string' ? detail.attribution.trim() : '',
    explanation: typeof detail.explanation === 'string' ? detail.explanation.trim() : '',
    url: `https://hadeethenc.com/ar/browse/hadeeth/${entry.id}`,
  });
}
if (accepted.length === 0) fail('no complete entries; nothing to import');
report.accepted = accepted.length;

// ------------------------------------------------------------------ database
const TARGET = process.argv.find((a) => a.startsWith('--target='))?.split('=')[1] ?? 'pglite';
// migrations are applied on the local harness, or explicitly with --with-migrations
const db = await openTarget({
  target: TARGET,
  withMigrations: TARGET === 'pglite' || process.argv.includes('--with-migrations'),
  migrationsDir: MIGRATIONS_DIR,
});
console.log(`target: ${db.kind}`);

const source = (await db.query(
  `insert into public.content_sources
     (key, name, publisher, url, license_name, license_url, noncommercial_ok, commercial_ok,
      offline_allowed, attribution_text, attribution_url, version, verified_at, publisher_is_reviewer, notes)
   values ('hadeethenc', 'HadeethEnc', 'HadeethEnc.com', 'https://hadeethenc.com',
           'HadeethEnc republishing terms (offline use allowed, credit required)', 'https://hadeethenc.com',
           true, true, true,
           'HadeethEnc.com - content reproduced verbatim; credit HadeethEnc.com as the source.',
           'https://hadeethenc.com', 'api-v1', now(), true,
           'Imported from the public API; entries are published verbatim with their grade and reference.')
   returning id`,
)).rows[0];

const collection = (await db.query(
  `insert into public.hadith_collections (key, name_ar, name_en, source_id, offline_allowed)
   values ('hadeethenc', 'الموسوعة الحديثية (HadeethEnc)', 'HadeethEnc', $1, true) returning id`,
  [source.id],
)).rows[0];

const categoryIds = new Map();
for (const category of azkarCategories) {
  const row = (await db.query(
    `insert into public.azkar_categories (slug, name_ar, is_published, sort_order)
     values ($1, $2, true, $3) returning id`,
    [`hadeethenc-${category.id}`, category.title, Number(category.id)],
  )).rows[0];
  categoryIds.set(category.id, row.id);
  await db.query(
    `insert into public.hadith_chapters (collection_id, book_number, chapter_number, title_ar)
     values ($1, null, $2, $3)`,
    [collection.id, Number(category.id), category.title],
  );
}

let insertedItems = 0;
const sortCounters = new Map();
for (const entry of accepted) {
  const hadith = (await db.query(
    `insert into public.hadiths
       (collection_id, hadith_number, text_ar, explanation_ar, grade_summary, status, source_id, external_url)
     values ($1, $2, $3, $4, $5, 'published', $6, $7)
     on conflict (collection_id, hadith_number) do update
       set text_ar = excluded.text_ar, explanation_ar = excluded.explanation_ar
     returning id`,
    [
      collection.id,
      String(entry.id),
      entry.text,
      entry.explanation || null,
      entry.gradeEnum,
      source.id,
      entry.url,
    ],
  )).rows[0];

  // the publisher's wording is always stored; the enum only when it maps exactly
  await db.query(
    `insert into public.hadith_grades (hadith_id, grader, grade, grade_text, grade_reference)
     values ($1, $2, $3, $4, $5)
     on conflict (hadith_id, grader) do update
       set grade = excluded.grade, grade_text = excluded.grade_text`,
    [hadith.id, 'HadeethEnc', entry.gradeEnum, entry.grade, entry.attribution || null],
  );
  await db.query(
    `insert into public.hadith_references (hadith_id, edition, note)
     select $1, $2, $3 where not exists (
       select 1 from public.hadith_references where hadith_id = $1 and note = $3)`,
    [hadith.id, 'HadeethEnc reference', entry.reference],
  );
  await db.query(
    `insert into public.azkar_items
       (category_id, text_ar, repeat_count, hadith_id, reference, source_id, status, sort_order)
     values ($1, $2, 1, $3, $4, $5, 'published', $6)`,
    [categoryIds.get(entry.categoryId), entry.text, hadith.id, entry.reference, source.id, sortCounters.get(entry.categoryId) ?? 0],
  );
  sortCounters.set(entry.categoryId, (sortCounters.get(entry.categoryId) ?? 0) + 1);
  insertedItems += 1;
}

// ------------------------------------------------------------------ verification
const counts = (await db.query(`
  select (select count(*)::int from public.azkar_categories) as categories,
         (select count(*)::int from public.azkar_items) as items,
         (select count(*)::int from public.azkar_items where reference is null or reference = '') as items_without_reference,
         (select count(*)::int from public.azkar_items where hadith_id is null) as items_without_hadith,
         (select count(*)::int from public.azkar_items where status <> 'published') as unpublished,
         (select count(*)::int from public.content_review_events where action = 'publisher_review' and entity_type = 'azkar_item') as item_events,
         (select count(*)::int from public.content_review_events where action = 'publisher_review' and entity_type = 'hadith') as hadith_events,
         (select count(*)::int from public.hadith_grades) as grades,
         (select count(*)::int from public.hadith_references) as references
`)).rows[0];

if (counts.items !== insertedItems) fail(`inserted ${insertedItems} items but the table holds ${counts.items}`);
if (counts.items_without_reference !== 0) fail('an azkar item has no reference');
if (counts.items_without_hadith !== 0) fail('an azkar item has no source hadith');
if (counts.unpublished !== 0) fail('an azkar item did not publish');
if (counts.item_events !== counts.items) {
  fail(`expected ${counts.items} azkar_item publisher_review events, found ${counts.item_events}`);
}
if (counts.hadith_events !== counts.items) {
  fail(`expected ${counts.items} hadith publisher_review events, found ${counts.hadith_events}`);
}

// ------------------------------------------------------------------ snapshot
mkdirSync(OUT_DIR, { recursive: true });
const snapshot = {
  generated_at: new Date().toISOString(),
  source: {
    key: 'hadeethenc',
    name: 'HadeethEnc',
    publisher: 'HadeethEnc.com',
    url: 'https://hadeethenc.com',
    attribution_text: 'HadeethEnc.com - content reproduced verbatim; credit HadeethEnc.com as the source.',
    license_url: 'https://hadeethenc.com',
    version: 'api-v1',
    publisher_is_reviewer: true,
  },
  counts: { categories: counts.categories, items: counts.items, skipped: report.skipped.length },
  categories: azkarCategories.map((category) => ({
    id: String(category.id),
    // Same slug the database rows and the app's grouping use; a bare numeric
    // id left the offline snapshot ungrouped (see lib/azkar.ts).
    slug: `hadeethenc-${category.id}`,
    title: category.title,
    items: accepted
      .filter((entry) => entry.categoryId === category.id)
      .map((entry) => ({
        id: entry.id,
        text_ar: entry.text,
        reference: entry.reference,
        grade: entry.grade,
        grade_enum: entry.gradeEnum,
        attribution: entry.attribution,
        explanation: entry.explanation,
        source_url: entry.url,
      })),
  })),
};
writeFileSync(path.join(OUT_DIR, 'azkar.snapshot.json'), JSON.stringify(snapshot));

report.counts = counts;
report.review_events = { azkar_item: counts.item_events, hadith: counts.hadith_events };
writeFileSync(path.join(OUT_DIR, 'azkar-import-report.json'), JSON.stringify(report, null, 2));

console.log(JSON.stringify({ ...report, categories: report.categories, skipped: report.skipped.slice(0, 10) }, null, 2));
console.log(`\nOK: ${counts.categories} categories, ${counts.items} azkar items, ${counts.item_events + counts.hadith_events} publisher_review events, ${report.skipped.length} skipped`);
