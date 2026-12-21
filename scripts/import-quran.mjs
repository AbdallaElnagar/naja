#!/usr/bin/env node
/**
 * NAJA content import - Quran text (Tanzil).
 *
 * Reads the licensed Tanzil files in data/tanzil, verifies them, imports them
 * through the real schema in supabase/migrations (run on PGlite, i.e. Postgres
 * compiled to WASM), and writes a snapshot the web app reads.
 *
 * Rules this pipeline enforces (architecture section 3.5, ADR-003):
 *  - text enters only from the licensed file, byte for byte, never edited;
 *  - the file's SHA-256 and version are recorded in content_sources;
 *  - the import aborts on any count mismatch: 114 surahs, 6236 ayahs;
 *  - the ayah table's immutability trigger stays armed.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { openTarget } from './lib/db-target.mjs';

const ROOT = process.cwd();
const TEXT_FILE = path.join(ROOT, 'data', 'tanzil', 'quran-uthmani.txt');
const META_FILE = path.join(ROOT, 'data', 'tanzil', 'quran-data.xml');
const SIMPLE_FILE = path.join(ROOT, 'data', 'tanzil', 'quran-simple.txt');
const OUT_DIR = path.join(ROOT, 'data', 'generated');
const MIGRATIONS_DIR = path.join(ROOT, 'supabase', 'migrations');
const SEED_DIR = path.join(ROOT, 'supabase', 'seed');

const EXPECTED_SURAHS = 114;
const EXPECTED_AYAHS = 6236;

function fail(message) {
  console.error(`\nIMPORT ABORTED: ${message}`);
  process.exit(1);
}

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

// ------------------------------------------------------------------ source text
const rawText = readFileSync(TEXT_FILE);
const fileHash = sha256(rawText);
const lines = rawText.toString('utf8').split('\n');

const noticeLines = lines.filter((l) => l.startsWith('#'));
const versionMatch = noticeLines.join('\n').match(/Tanzil Quran Text \(([^)]+), Version ([\d.]+)\)/);
if (!versionMatch) fail('could not read the version line from the Tanzil copyright block');
const [, scriptName, version] = versionMatch;

const notice = noticeLines.map((l) => l.replace(/^#\s?/, '').trim()).filter(Boolean);
const titleLine = notice.find((l) => l.startsWith('Tanzil Quran Text'));
const copyrightLine = notice.find((l) => l.startsWith('Copyright (C)'));
const licenseLine = notice.find((l) => l.startsWith('License:'));
if (!titleLine || !copyrightLine || !licenseLine) fail('Tanzil copyright block is incomplete; refusing to import');

const ayahRows = [];
for (const line of lines) {
  if (!line.trim() || line.startsWith('#')) continue;
  const parts = line.split('|');
  if (parts.length !== 3) fail(`unparseable ayah line: ${line.slice(0, 40)}`);
  const surah = Number(parts[0]);
  const ayah = Number(parts[1]);
  const text = parts[2];
  if (!Number.isInteger(surah) || !Number.isInteger(ayah)) fail(`bad numbering: ${line.slice(0, 40)}`);
  if (!text.trim()) fail(`empty ayah text at ${surah}:${ayah}`);
  ayahRows.push({ surah, ayah, text });
}

// ------------------------------------------------------- simple script (search)
// A separate Tanzil file, never derived from the Uthmani text: normalising the
// canonical text would be a modification, which the licence forbids.
const simpleRaw = readFileSync(SIMPLE_FILE);
const simpleHash = sha256(simpleRaw);
const simpleByKey = new Map();
for (const line of simpleRaw.toString('utf8').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue;
  const parts = line.split('|');
  if (parts.length !== 3) fail(`unparseable simple-text line: ${line.slice(0, 40)}`);
  simpleByKey.set(`${Number(parts[0])}:${Number(parts[1])}`, parts[2]);
}
if (simpleByKey.size !== EXPECTED_AYAHS) fail(`simple text holds ${simpleByKey.size} ayahs, expected ${EXPECTED_AYAHS}`);
for (const row of ayahRows) {
  const simple = simpleByKey.get(`${row.surah}:${row.ayah}`);
  if (!simple || !simple.trim()) fail(`simple text missing ${row.surah}:${row.ayah}`);
  row.text_simple = simple;
}

// ------------------------------------------------------------------ metadata
const xml = readFileSync(META_FILE, 'utf8');
const attrs = (tag) => {
  const out = {};
  for (const m of tag.matchAll(/(\w+)="([^"]*)"/g)) out[m[1]] = m[2];
  return out;
};

const surahs = [...xml.matchAll(/<sura\s([^/>]*)\/>/g)].map((m) => attrs(m[1])).map((a) => ({
  id: Number(a.index),
  name_ar: a.name,
  name_en: a.ename,
  name_transliteration: a.tname,
  ayah_count: Number(a.ayas),
  start: Number(a.start),
  revelation_place: a.type === 'Meccan' ? 'makkah' : 'madinah',
  revelation_order: Number(a.order),
}));

const juzStarts = [...xml.matchAll(/<juz\s([^/>]*)\/>/g)].map((m) => attrs(m[1]))
  .map((a) => ({ index: Number(a.index), sura: Number(a.sura), aya: Number(a.aya) }));
const pageStarts = [...xml.matchAll(/<page\s([^/>]*)\/>/g)].map((m) => attrs(m[1]))
  .map((a) => ({ index: Number(a.index), sura: Number(a.sura), aya: Number(a.aya) }));
const quarterStarts = [...xml.matchAll(/<quarter\s([^/>]*)\/>/g)].map((m) => attrs(m[1]))
  .map((a) => ({ index: Number(a.index), sura: Number(a.sura), aya: Number(a.aya) }));
const sajdas = [...xml.matchAll(/<sajda\s([^/>]*)\/>/g)].map((m) => attrs(m[1]))
  .map((a) => ({ sura: Number(a.sura), aya: Number(a.aya) }));


// ------------------------------------------------------------------ verification
if (surahs.length !== EXPECTED_SURAHS) fail(`metadata lists ${surahs.length} surahs, expected ${EXPECTED_SURAHS}`);
if (ayahRows.length !== EXPECTED_AYAHS) fail(`text file holds ${ayahRows.length} ayahs, expected ${EXPECTED_AYAHS}`);

const perSurah = new Map();
for (const row of ayahRows) {
  if (!perSurah.has(row.surah)) perSurah.set(row.surah, []);
  perSurah.get(row.surah).push(row);
}
if (perSurah.size !== EXPECTED_SURAHS) fail(`text file holds ${perSurah.size} surahs, expected ${EXPECTED_SURAHS}`);

for (const surah of surahs) {
  const rows = perSurah.get(surah.id);
  if (!rows) fail(`surah ${surah.id} missing from the text file`);
  if (rows.length !== surah.ayah_count) {
    fail(`surah ${surah.id}: ${rows.length} ayahs in the text, ${surah.ayah_count} in the metadata`);
  }
  rows.forEach((row, i) => {
    if (row.ayah !== i + 1) fail(`surah ${surah.id}: ayah numbering jumps at ${row.ayah}`);
  });
}

// global id 1..6236 in mushaf order
const globalIndex = new Map();
{
  let n = 0;
  for (const surah of surahs) {
    for (const row of perSurah.get(surah.id)) {
      n += 1;
      globalIndex.set(`${row.surah}:${row.ayah}`, n);
    }
  }
}
if (globalIndex.size !== EXPECTED_AYAHS) fail(`global ayah index has ${globalIndex.size} entries`);

// structural coordinates, taken from Tanzil's own marker lists
function coordinatesFor(starts, field) {
  const map = new Map();
  let current = 1;
  let cursor = 0;
  for (const surah of surahs) {
    for (const row of perSurah.get(surah.id)) {
      const id = globalIndex.get(`${row.surah}:${row.ayah}`);
      while (cursor < starts.length && globalIndex.get(`${starts[cursor].sura}:${starts[cursor].aya}`) <= id) {
        current = starts[cursor][field];
        cursor += 1;
      }
      map.set(id, current);
    }
  }
  return map;
}

const juzByAyah = coordinatesFor(juzStarts, 'index');
const pageByAyah = coordinatesFor(pageStarts, 'index');
const quarterByAyah = coordinatesFor(quarterStarts, 'index');
const sajdaSet = new Set(sajdas.map((s) => globalIndex.get(`${s.sura}:${s.aya}`)));

for (const [id, juz] of juzByAyah) {
  if (juz < 1 || juz > 30) fail(`ayah ${id} resolved to juz ${juz}`);
}
for (const [id, page] of pageByAyah) {
  if (page < 1 || page > 604) fail(`ayah ${id} resolved to page ${page}`);
}

// ------------------------------------------------------------------ database
const TARGET = process.argv.find((a) => a.startsWith('--target='))?.split('=')[1] ?? 'pglite';
// migrations are applied on the local harness, or explicitly with --with-migrations
const db = await openTarget({
  target: TARGET,
  withMigrations: TARGET === 'pglite' || process.argv.includes('--with-migrations'),
  migrationsDir: MIGRATIONS_DIR,
});
console.log(`target: ${db.kind}`);


const attributionText = `${titleLine}. ${copyrightLine}. ${licenseLine}.`;
const sourceRow = (await db.query(
  `insert into public.content_sources
     (key, name, publisher, url, license_name, license_url, noncommercial_ok, commercial_ok,
      offline_allowed, attribution_text, attribution_url, version, checksum_sha256, verified_at, notes)
   values ('tanzil-quran-text', 'Tanzil Quran Text', 'Tanzil Project', 'https://tanzil.net/download/',
           'CC BY 3.0', 'https://tanzil.net/docs/text_license', true, true, true,
           $1, 'https://tanzil.net', $2, $3, now(),
           'Imported verbatim; changing the text is not allowed by the licence.')
   returning id`,
  [attributionText, `${scriptName}, Version ${version}`, fileHash],
)).rows[0];

for (const surah of surahs) {
  await db.query(
    `insert into public.surahs (id, name_ar, name_en, name_transliteration, ayah_count, revelation_place, revelation_order)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [surah.id, surah.name_ar, surah.name_en, surah.name_transliteration, surah.ayah_count, surah.revelation_place, surah.revelation_order],
  );
}

const batchSize = 500;
let inserted = 0;
for (let i = 0; i < ayahRows.length; i += batchSize) {
  const batch = ayahRows.slice(i, i + batchSize);
  const values = [];
  const params = [];
  batch.forEach((row, j) => {
    const id = globalIndex.get(`${row.surah}:${row.ayah}`);
    const base = j * 11;
    values.push(`($${base + 1},$${base + 2},$${base + 3},$${base + 4},$${base + 5},$${base + 6},$${base + 7},$${base + 8},$${base + 9},$${base + 10},$${base + 11})`);
    params.push(
      id,
      row.surah,
      row.ayah,
      row.text,
      row.text_simple,
      juzByAyah.get(id),
      Math.ceil(quarterByAyah.get(id) / 4),
      quarterByAyah.get(id),
      pageByAyah.get(id),
      sourceRow.id,
      `${scriptName}, Version ${version}`,
    );
  });
  await db.query(
    `insert into public.ayahs (id, surah_id, ayah_number, text_uthmani, text_uthmani_simple, juz, hizb, rub, page, source_id, edition_version)
     values ${values.join(',')}`,
    params,
  );
  inserted += batch.length;
}

// ------------------------------------------------------------------ post-import verification
const dbCounts = (await db.query(`
  select (select count(*)::int from public.surahs) as surahs,
         (select count(*)::int from public.ayahs) as ayahs,
         (select count(*)::int from public.ayahs where text_uthmani = '') as empty_text
`)).rows[0];
if (dbCounts.surahs !== EXPECTED_SURAHS) fail(`database holds ${dbCounts.surahs} surahs after import`);
if (dbCounts.ayahs !== EXPECTED_AYAHS) fail(`database holds ${dbCounts.ayahs} ayahs after import`);
if (dbCounts.empty_text !== 0) fail('database holds empty ayah text');

const dbHash = (await db.query(`
  select md5(string_agg(text_uthmani, '|' order by id)) as h from public.ayahs
`)).rows[0].h;
const sourceHash = createHash('md5').update(ayahRows.map((r) => r.text).join('|')).digest('hex');
if (dbHash !== sourceHash) fail(`round-trip hash mismatch: db ${dbHash} vs file ${sourceHash}`);

// the immutability trigger must still be armed after the import
let blocked = false;
try {
  await db.query(`update public.ayahs set text_uthmani = 'tampered' where id = 1`);
} catch {
  blocked = true;
}
if (!blocked) fail('the ayah immutability trigger did not block an edit');

// ------------------------------------------------------------------ snapshot for the web app
mkdirSync(OUT_DIR, { recursive: true });
const snapshot = {
  generated_at: new Date().toISOString(),
  source: {
    key: 'tanzil-quran-text',
    name: 'Tanzil Quran Text',
    publisher: 'Tanzil Project',
    url: 'https://tanzil.net/download/',
    license_name: 'CC BY 3.0',
    license_url: 'https://tanzil.net/docs/text_license',
    noncommercial_ok: true,
    commercial_ok: true,
    offline_allowed: true,
    attribution_text: attributionText,
    attribution_url: 'https://tanzil.net',
    version: `${scriptName}, Version ${version}`,
    checksum_sha256: fileHash,
    verified_at: new Date().toISOString(),
  },
  counts: { surahs: dbCounts.surahs, ayahs: dbCounts.ayahs },
  surahs: surahs.map((surah) => ({
    id: surah.id,
    name_ar: surah.name_ar,
    name_en: surah.name_en,
    name_transliteration: surah.name_transliteration,
    ayah_count: surah.ayah_count,
    revelation_place: surah.revelation_place,
    revelation_order: surah.revelation_order,
    ayahs: perSurah.get(surah.id).map((row) => {
      const id = globalIndex.get(`${row.surah}:${row.ayah}`);
      return {
        id,
        surah_id: row.surah,
        ayah_number: row.ayah,
        text_uthmani: row.text,
        text_uthmani_simple: row.text_simple,
        juz: juzByAyah.get(id),
        hizb: Math.ceil(quarterByAyah.get(id) / 4),
        rub: quarterByAyah.get(id),
        page: pageByAyah.get(id),
        sajda: sajdaSet.has(id),
      };
    }),
  })),
};
writeFileSync(path.join(OUT_DIR, 'quran.snapshot.json'), JSON.stringify(snapshot));

// reference seed for a real Supabase project (surahs + licence registry only;
// the ayah text always comes from this pipeline, never from a hand-written seed)
mkdirSync(SEED_DIR, { recursive: true });
const esc = (v) => `'${String(v).replace(/'/g, "''")}'`;
const seedLines = [
  '-- generated by scripts/import-quran.mjs - reference data only.',
  '-- Quran text itself is imported by the pipeline (npm run import:quran), not seeded by hand.',
  `insert into public.content_sources (key, name, publisher, url, license_name, license_url, noncommercial_ok, commercial_ok, offline_allowed, attribution_text, attribution_url, version, checksum_sha256, verified_at)`,
  `values ('tanzil-quran-text','Tanzil Quran Text','Tanzil Project','https://tanzil.net/download/','CC BY 3.0','https://tanzil.net/docs/text_license',true,true,true,${esc(attributionText)},'https://tanzil.net',${esc(`${scriptName}, Version ${version}`)},${esc(fileHash)},now())`,
  'on conflict (key) do nothing;',
  '',
  'insert into public.surahs (id, name_ar, name_en, name_transliteration, ayah_count, revelation_place, revelation_order) values',
  surahs
    .map((s) => `  (${s.id},${esc(s.name_ar)},${esc(s.name_en)},${esc(s.name_transliteration)},${s.ayah_count},'${s.revelation_place}',${s.revelation_order})`)
    .join(',\n') + '\non conflict (id) do nothing;',
  '',
];
writeFileSync(path.join(SEED_DIR, '0001_reference_data.sql'), seedLines.join('\n'));

const report = {
  imported_at: new Date().toISOString(),
  text_file: path.relative(ROOT, TEXT_FILE),
  text_file_sha256: fileHash,
  metadata_file: path.relative(ROOT, META_FILE),
  metadata_sha256: sha256(readFileSync(META_FILE)),
  source_version: `${scriptName}, Version ${version}`,
  surahs: dbCounts.surahs,
  ayahs: dbCounts.ayahs,
  ayahs_inserted: inserted,
  round_trip_md5: dbHash,
  sajda_ayahs: sajdaSet.size,
  juz_count: new Set([...juzByAyah.values()]).size,
  page_count: new Set([...pageByAyah.values()]).size,
  hizb_count: new Set([...quarterByAyah.values()].map((q) => Math.ceil(q / 4))).size,
  simple_text_file: path.relative(ROOT, SIMPLE_FILE),
  simple_text_sha256: simpleHash,
  immutability_trigger_armed: blocked,
};
writeFileSync(path.join(OUT_DIR, 'import-report.json'), JSON.stringify(report, null, 2));

console.log(JSON.stringify(report, null, 2));
console.log(`\nOK: ${dbCounts.surahs} surahs, ${dbCounts.ayahs} ayahs, checksum ${fileHash.slice(0, 16)}…`);
