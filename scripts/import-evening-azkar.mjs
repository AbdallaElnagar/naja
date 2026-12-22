#!/usr/bin/env node
/**
 * NAJA - أذكار المساء (22) into azkar_items.
 *
 * Text, count and takhrij come from content/evening-azkar.verified.json, which was
 * built by matching the user's screenshots against حصن المسلم (الباب 29) — nothing
 * here is authored. Run with --dry-run first: it prints the plan and writes nothing.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const rows = JSON.parse(readFileSync(path.join(ROOT, 'content/evening-azkar.verified.json'), 'utf8'));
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

const SOURCE = {
  key: 'hisn-al-muslim',
  name: 'حصن المسلم',
  publisher: 'سعيد بن علي بن وهف القحطاني',
  url: 'https://hisnalmuslem.com/أذكار-المساء/',
  // No licence wording is claimed here: the site states no usage terms, so the
  // record carries attribution only and says so plainly.
  license_name: 'نسبة المصدر فقط — لم تُذكر شروط استخدام على الموقع',
  license_url: null,
  noncommercial_ok: true,
  commercial_ok: false,
  offline_allowed: true,
  attribution_text: 'حصن المسلم — سعيد بن علي بن وهف القحطاني، الباب 29: أذكار المساء. النص والتخريج منقولان كما هما.',
  attribution_url: 'https://hisnalmuslem.com/أذكار-المساء/',
  version: 'bab-29',
  notes: 'النص والتخريج من نسخة hisnalmuslem.com للباب 28؛ شروط الموقع لم تُراجع بعد — الاستخدام غير تجاري فقط.',
};

const CATEGORY = { slug: 'azkar-evening', name_ar: 'أذكار المساء', sort_order: 6 };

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

if (dry) {
  console.log(`DRY RUN — ${rows.length} items, category ${CATEGORY.slug}`);
  for (const row of rows) console.log(`${String(row.order).padStart(2)}  x${String(row.count).padStart(3)}  ${row.text.slice(0, 50)}`);
  process.exit(0);
}

// 1. source
let source = (await rest(`content_sources?key=eq.${SOURCE.key}&select=id`))[0];
if (!source) {
  source = (await rest('content_sources', { method: 'POST', body: JSON.stringify({ ...SOURCE, publisher_is_reviewer: true, verified_at: new Date().toISOString() }) }))[0];
  console.log('source created', source.id);
} else {
  console.log('source exists', source.id);
}

// 2. collection for the hadith rows these items point at
let collection = (await rest(`hadith_collections?key=eq.hisn-al-muslim&select=id`))[0];
if (!collection) {
  collection = (await rest('hadith_collections', {
    method: 'POST',
    body: JSON.stringify({ key: 'hisn-al-muslim', name_ar: 'حصن المسلم — أذكار المساء', name_en: 'Hisn al-Muslim (evening)', source_id: source.id, offline_allowed: true }),
  }))[0];
  console.log('collection created', collection.id);
}

// 3. category
let category = (await rest(`azkar_categories?slug=eq.${CATEGORY.slug}&select=id`))[0];
if (!category) {
  category = (await rest('azkar_categories', {
    method: 'POST',
    body: JSON.stringify({ ...CATEGORY, is_published: true }),
  }))[0];
  console.log('category created', category.id);
} else {
  console.log('category exists', category.id);
}

// 4. items
let inserted = 0;
for (const row of rows) {
  const existing = await rest(`azkar_items?category_id=eq.${category.id}&sort_order=eq.${row.order}&select=id`);
  if (existing.length > 0) {
    console.log(`skip ${row.order} (exists)`);
    continue;
  }
  const hadith = (await rest('hadiths', {
    method: 'POST',
    body: JSON.stringify({
      collection_id: collection.id,
      hadith_number: `hisn-evening-${row.order}`,
      text_ar: row.text,
      grade_summary: null,
      status: 'published',
      source_id: source.id,
      external_url: 'https://hisnalmuslem.com/أذكار-المساء/',
    }),
  }))[0];

  await rest('azkar_items', {
    method: 'POST',
    body: JSON.stringify({
      category_id: category.id,
      text_ar: row.text,
      repeat_count: row.count,
      hadith_id: hadith.id,
      reference: row.takhrij || 'حصن المسلم — الباب 29',
      source_id: source.id,
      status: 'published',
      sort_order: row.order,
    }),
  });
  inserted += 1;
}

const check = await rest(`azkar_items?category_id=eq.${category.id}&select=id,repeat_count`);
console.log(`inserted ${inserted}; category now holds ${check.length} items`);
