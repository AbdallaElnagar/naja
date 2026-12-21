#!/usr/bin/env node
/**
 * Imports the licensed content into Supabase through PostgREST with the
 * service_role key - no database password needed.
 *
 * Requires: the schema already applied (supabase/apply-all.sql in the SQL Editor,
 * or npm run db:apply). Reads the same snapshots the SQL pipeline produces, so
 * the rows are identical to what the local harness verified.
 *
 *   SUPABASE_URL=https://<ref>.supabase.co \
 *   SUPABASE_SERVICE_ROLE_KEY="$(cat /path/to/key)" node scripts/import-rest.mjs
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const url = process.env.SUPABASE_URL ?? 'https://tugpdatobgwvxodefzmm.supabase.co';
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!key) {
  console.error('SUPABASE_SERVICE_ROLE_KEY is not set');
  process.exit(1);
}

const skipQuran = process.argv.includes('--skip-quran');
const skipAzkar = process.argv.includes('--skip-azkar');

const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  'Content-Type': 'application/json',
};

function fail(message) {
  console.error(`\nIMPORT ABORTED: ${message}`);
  process.exit(1);
}

async function request(pathname, { method = 'GET', body, prefer, extraHeaders = {} } = {}) {
  const response = await fetch(`${url}${pathname}`, {
    method,
    headers: { ...headers, ...(prefer ? { Prefer: prefer } : {}), ...extraHeaders },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  if (!response.ok) {
    fail(`${method} ${pathname} -> ${response.status}: ${text.slice(0, 400)}`);
  }
  return { status: response.status, text, headers: response.headers };
}

async function insert(table, rows, onConflict) {
  if (rows.length === 0) return;
  const query = onConflict ? `?on_conflict=${encodeURIComponent(onConflict)}` : '';
  const prefer = onConflict ? 'resolution=merge-duplicates,return=minimal' : 'return=minimal';
  for (let i = 0; i < rows.length; i += 500) {
    await request(`/rest/v1/${table}${query}`, { method: 'POST', body: rows.slice(i, i + 500), prefer });
  }
  console.log(`inserted ${rows.length} -> ${table}`);
}

async function count(table) {
  const response = await fetch(`${url}/rest/v1/${table}?select=*&limit=1`, {
    headers: { ...headers, Prefer: 'count=exact', Range: '0-0' },
  });
  const range = response.headers.get('content-range');
  return range ? Number(range.split('/')[1]) : null;
}

// ---------------------------------------------------------------- data
const quran = JSON.parse(readFileSync(path.join(ROOT, 'data', 'generated', 'quran.snapshot.json'), 'utf8'));
const azkar = JSON.parse(readFileSync(path.join(ROOT, 'data', 'generated', 'azkar.snapshot.json'), 'utf8'));

// schema must be there before anything else
const probe = await fetch(`${url}/rest/v1/surahs?select=id&limit=1`, { headers });
if (probe.status === 404) fail('schema is not applied yet: paste supabase/apply-all.sql in the Supabase SQL Editor first');
if (!probe.ok) fail(`schema probe failed: ${probe.status} ${await probe.text()}`);

await insert(
  'content_sources',
  [
    {
      key: quran.source.key,
      name: quran.source.name,
      publisher: quran.source.publisher,
      url: quran.source.url,
      license_name: quran.source.license_name,
      license_url: quran.source.license_url,
      noncommercial_ok: quran.source.noncommercial_ok,
      commercial_ok: quran.source.commercial_ok,
      offline_allowed: quran.source.offline_allowed,
      attribution_text: quran.source.attribution_text,
      attribution_url: quran.source.attribution_url,
      version: quran.source.version,
      checksum_sha256: quran.source.checksum_sha256,
      verified_at: new Date().toISOString(),
      publisher_is_reviewer: false,
      notes: 'Imported verbatim; changing the text is not allowed by the licence.',
    },
    {
      key: azkar.source.key,
      name: azkar.source.name,
      publisher: azkar.source.publisher,
      url: azkar.source.url,
      license_name: 'HadeethEnc republishing terms (offline use allowed, credit required)',
      license_url: azkar.source.license_url,
      noncommercial_ok: true,
      commercial_ok: true,
      offline_allowed: true,
      attribution_text: azkar.source.attribution_text,
      attribution_url: azkar.source.url,
      version: azkar.source.version,
      checksum_sha256: null,
      publisher_is_reviewer: true,
      verified_at: new Date().toISOString(),
      notes: 'Imported from the public API; entries are published verbatim with their grade and reference.',
    },
  ],
  'key',
);

const sources = (await request('/rest/v1/content_sources?select=id,key')).text;
const sourceIds = Object.fromEntries(JSON.parse(sources).map((row) => [row.key, row.id]));

if (!skipQuran) {
await insert(
  'surahs',
  quran.surahs.map((s) => ({
    id: s.id,
    name_ar: s.name_ar,
    name_en: s.name_en,
    name_transliteration: s.name_transliteration,
    ayah_count: s.ayah_count,
    revelation_place: s.revelation_place,
    revelation_order: s.revelation_order,
  })),
  'id',
);

const ayahRows = [];
for (const surah of quran.surahs) {
  for (const ayah of surah.ayahs) {
    ayahRows.push({
      id: ayah.id,
      surah_id: ayah.surah_id,
      ayah_number: ayah.ayah_number,
      text_uthmani: ayah.text_uthmani,
      text_uthmani_simple: ayah.text_uthmani_simple,
      juz: ayah.juz,
      hizb: ayah.hizb,
      rub: ayah.rub,
      page: ayah.page,
      sajda: ayah.sajda,
      source_id: sourceIds[quran.source.key],
      edition_version: quran.source.version,
    });
  }
}
await insert('ayahs', ayahRows, 'id');
console.log('quran part done');
}

// ------------------------------------------------------------------ azkar
if (skipAzkar) { console.log('azkar skipped'); } else {
// make the azkar section re-runnable: clear what this pipeline owns, then re-insert
await request(`/rest/v1/azkar_items?source_id=eq.${sourceIds['hadeethenc']}`, { method: 'DELETE', prefer: 'return=minimal' });
await request('/rest/v1/hadith_references?hadith_id=not.is.null', { method: 'DELETE', prefer: 'return=minimal' });

const collection = await request('/rest/v1/hadith_collections?select=id&key=eq.hadeethenc');
let collectionId = JSON.parse(collection.text)[0]?.id;
if (!collectionId) {
  const created = await request('/rest/v1/hadith_collections', {
    method: 'POST',
    body: { key: 'hadeethenc', name_ar: 'الموسوعة الحديثية (HadeethEnc)', name_en: 'HadeethEnc', source_id: sourceIds['hadeethenc'], offline_allowed: true },
    prefer: 'return=representation',
  });
  collectionId = JSON.parse(created.text)[0].id;
}

const categories = [];
for (const category of azkar.categories) {
  const created = await request('/rest/v1/azkar_categories?on_conflict=slug', {
    method: 'POST',
    body: { slug: `hadeethenc-${category.id}`, name_ar: category.title, is_published: true, sort_order: Number(category.id) },
    prefer: 'resolution=merge-duplicates,return=representation',
  });
  categories.push({ ...category, dbId: JSON.parse(created.text)[0].id });
}

let imported = 0;
for (const category of categories) {
  for (const [index, item] of category.items.entries()) {
    const hadith = await request('/rest/v1/hadiths?on_conflict=collection_id,hadith_number', {
      method: 'POST',
      body: {
        collection_id: collectionId,
        hadith_number: item.id,
        text_ar: item.text_ar,
        explanation_ar: item.explanation || null,
        grade_summary: item.grade_enum,
        status: 'published',
        source_id: sourceIds['hadeethenc'],
        external_url: item.source_url,
      },
      prefer: 'resolution=merge-duplicates,return=representation',
    });
    const hadithId = JSON.parse(hadith.text)[0].id;

    await request('/rest/v1/hadith_grades?on_conflict=hadith_id,grader', {
      method: 'POST',
      body: { hadith_id: hadithId, grader: 'HadeethEnc', grade: item.grade_enum, grade_text: item.grade, grade_reference: item.attribution || null },
      prefer: 'resolution=merge-duplicates,return=minimal',
    });
    await request('/rest/v1/hadith_references', {
      method: 'POST',
      body: { hadith_id: hadithId, edition: 'HadeethEnc reference', note: item.reference },
      prefer: 'return=minimal',
    });
    await request('/rest/v1/azkar_items', {
      method: 'POST',
      body: {
        category_id: category.dbId,
        text_ar: item.text_ar,
        repeat_count: 1,
        hadith_id: hadithId,
        reference: item.reference,
        source_id: sourceIds['hadeethenc'],
        status: 'published',
        sort_order: index,
      },
      prefer: 'return=minimal',
    });
    imported += 1;
  }
}
console.log(`inserted ${imported} -> azkar_items`);
}

// ------------------------------------------------------------------ verify
const counts = {
  surahs: await count('surahs'),
  ayahs: await count('ayahs'),
  azkar_categories: await count('azkar_categories'),
  azkar_items: await count('azkar_items'),
  hadiths: await count('hadiths'),
  content_sources: await count('content_sources'),
};
console.log('\ncounts from the server:', JSON.stringify(counts));

const problems = [];
if (counts.surahs !== 114) problems.push(`surahs ${counts.surahs} != 114`);
if (counts.ayahs !== 6236) problems.push(`ayahs ${counts.ayahs} != 6236`);
if (counts.azkar_items !== azkar.counts.items) problems.push(`azkar_items ${counts.azkar_items} != ${azkar.counts.items}`);
if (problems.length) fail(problems.join('; '));

console.log('\nOK: 114 surahs, 6236 ayahs, azkar imported.');
