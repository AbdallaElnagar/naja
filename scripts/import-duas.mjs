#!/usr/bin/env node
/**
 * NAJA - الأدعية (18) into dua_categories + duas.
 *
 * Text, chapter title and takhrij come from content/duas.verified.json, which was
 * parsed from hisnalmuslem.com (حصن المسلم). Nothing here is authored: the category
 * names are the book's own chapter titles. Run with --dry-run first.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const rows = JSON.parse(readFileSync(path.join(ROOT, 'content/duas.verified.json'), 'utf8'));
const dry = process.argv.includes('--dry-run');

const env = Object.fromEntries(
  readFileSync(path.join(ROOT, '.env.local'), 'utf8')
    .split('\n')
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
);

const URL_BASE = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL_BASE || !KEY) throw new Error('missing Supabase env');

const SOURCE_KEY = 'hisn-al-muslim';
const COLLECTION = {
  key: 'hisn-al-muslim-duas',
  name_ar: 'حصن المسلم — الأدعية',
  name_en: 'Hisn al-Muslim (duas)',
  offline_allowed: true,
};

async function rest(pathname, init = {}) {
  const response = await fetch(`${URL_BASE}/rest/v1/${pathname}`, {
    ...init,
    headers: {
      apikey: KEY,
      authorization: `Bearer ${KEY}`,
      'content-type': 'application/json',
      prefer: 'return=representation',
      ...(init.headers ?? {}),
    },
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${pathname} -> ${response.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

// categories in chapter order, names taken verbatim from the book's chapter titles
const categories = [];
for (const row of rows) {
  if (!categories.some((c) => c.slug === row.category_slug)) {
    categories.push({ slug: row.category_slug, name_ar: row.category_name, chapter: row.chapter });
  }
}

if (dry) {
  console.log(`DRY RUN — ${categories.length} categories, ${rows.length} duas`);
  for (const c of categories) {
    const items = rows.filter((r) => r.category_slug === c.slug);
    console.log(`\n${c.chapter}  ${c.name_ar}  (${items.length})`);
    for (const it of items) console.log(`   ${it.label}  ${it.text.slice(0, 60)}`);
  }
  process.exit(0);
}

let source = (await rest(`content_sources?key=eq.${SOURCE_KEY}&select=id`))[0];
if (!source) throw new Error(`content source ${SOURCE_KEY} is missing`);
console.log('source', source.id);

let collection = (await rest(`hadith_collections?key=eq.${COLLECTION.key}&select=id`))[0];
if (!collection) {
  collection = (await rest('hadith_collections', {
    method: 'POST',
    body: JSON.stringify({ ...COLLECTION, source_id: source.id }),
  }))[0];
  console.log('collection created', collection.id);
} else {
  console.log('collection exists', collection.id);
}

const categoryIds = new Map();
for (const [index, c] of categories.entries()) {
  let existing = (await rest(`dua_categories?slug=eq.${c.slug}&select=id`))[0];
  if (!existing) {
    existing = (await rest('dua_categories', {
      method: 'POST',
      body: JSON.stringify({ slug: c.slug, name_ar: c.name_ar, sort_order: (index + 1) * 10, is_published: true }),
    }))[0];
    console.log('category created', c.slug, existing.id);
  } else {
    console.log('category exists', c.slug, existing.id);
  }
  categoryIds.set(c.slug, existing.id);
}

let inserted = 0;
for (const row of rows) {
  const categoryId = categoryIds.get(row.category_slug);
  const existing = await rest(`duas?category_id=eq.${categoryId}&select=id,text_ar`);
  if (existing.some((d) => d.text_ar === row.text)) {
    console.log(`skip ${row.chapter}/${row.label} (exists)`);
    continue;
  }
  const hadith = (await rest('hadiths', {
    method: 'POST',
    body: JSON.stringify({
      collection_id: collection.id,
      hadith_number: `hisn-dua-${row.chapter}-${row.order}`,
      text_ar: row.text,
      grade_summary: null,
      status: 'published',
      source_id: source.id,
      external_url: row.source_url,
    }),
  }))[0];

  await rest('duas', {
    method: 'POST',
    body: JSON.stringify({
      category_id: categoryId,
      text_ar: row.text,
      context: `${row.category_name} — الباب ${row.chapter}`,
      hadith_id: hadith.id,
      reference: row.takhrij || `حصن المسلم — الباب ${row.chapter}`,
      source_id: source.id,
      status: 'published',
    }),
  });
  inserted += 1;
}

const all = await rest('duas?select=id');
const cats = await rest('dua_categories?select=id,slug,name_ar&order=sort_order');
console.log(`inserted ${inserted}; duas now ${all.length} in ${cats.length} categories`);
for (const c of cats) {
  const items = await rest(`duas?category_id=eq.${c.id}&select=id`);
  console.log(`  ${c.slug}  ${c.name_ar}  ${items.length}`);
}
