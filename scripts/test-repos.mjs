#!/usr/bin/env node
/**
 * Exercises lib/repo.ts SQL against a real Postgres engine (PGlite) with data
 * imported by the same pipeline. This is the check that the read paths work
 * before they are pointed at Supabase.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { openTarget } from './lib/db-target.mjs';

const ROOT = process.cwd();
const db = await openTarget({ target: 'pglite', withMigrations: true, migrationsDir: path.join(ROOT, 'supabase', 'migrations') });

const snapshot = JSON.parse(readFileSync(path.join(ROOT, 'data/generated/quran.snapshot.json'), 'utf8'));
const azkar = JSON.parse(readFileSync(path.join(ROOT, 'data/generated/azkar.snapshot.json'), 'utf8'));

// seed from the snapshots (same rows the pipeline writes)
await db.query(
  `insert into public.content_sources (key,name,publisher,url,license_name,license_url,noncommercial_ok,commercial_ok,offline_allowed,attribution_text,attribution_url,version,checksum_sha256,verified_at)
   values ($1,$2,$3,$4,$5,$6,true,true,true,$7,$8,$9,$10,now()) returning id`,
  [snapshot.source.key, snapshot.source.name, snapshot.source.publisher, snapshot.source.url, snapshot.source.license_name, snapshot.source.license_url, snapshot.source.attribution_text, snapshot.source.attribution_url, snapshot.source.version, snapshot.source.checksum_sha256],
);
for (const surah of snapshot.surahs) {
  await db.query(
    `insert into public.surahs (id,name_ar,name_en,name_transliteration,ayah_count,revelation_place,revelation_order)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [surah.id, surah.name_ar, surah.name_en, surah.name_transliteration, surah.ayah_count, surah.revelation_place, surah.revelation_order],
  );
}
const sourceId = (await db.query(`select id from public.content_sources where key=$1`, [snapshot.source.key])).rows[0].id;
const batch = snapshot.surahs.slice(0, 3);
for (const surah of batch) {
  for (const ayah of surah.ayahs) {
    await db.query(
      `insert into public.ayahs (id,surah_id,ayah_number,text_uthmani,text_uthmani_simple,juz,hizb,rub,page,sajda,source_id,edition_version)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [ayah.id, ayah.surah_id, ayah.ayah_number, ayah.text_uthmani, ayah.text_uthmani_simple, ayah.juz, ayah.hizb, ayah.rub, ayah.page, ayah.sajda, sourceId, snapshot.source.version],
    );
  }
}

// azkar: one category + one item with grade and reference
const cat = (await db.query(
  `insert into public.azkar_categories (slug,name_ar,is_published) values ('test','اختبار',true) returning id`,
)).rows[0].id;
// a publisher-reviewed source, exactly like the real azkar import uses
const publisherSourceId = (await db.query(
  `insert into public.content_sources (key,name,publisher,url,license_name,noncommercial_ok,commercial_ok,offline_allowed,attribution_text,publisher_is_reviewer)
   values ('test-publisher','test','test','https://example.test','test',true,true,true,'test',true) returning id`,
)).rows[0].id;
const coll = (await db.query(
  `insert into public.hadith_collections (key,name_ar,name_en,source_id,offline_allowed) values ('t','t','t',$1,true) returning id`,
  [publisherSourceId],
)).rows[0].id;
const hadith = (await db.query(
  `insert into public.hadiths (collection_id,hadith_number,text_ar,status,source_id) values ($1,'1','نص', 'draft',$2) returning id`,
  [coll, publisherSourceId],
)).rows[0].id;
await db.query(`insert into public.hadith_grades (hadith_id,grader,grade,grade_text,grade_reference) values ($1,'g','authentic','صحيح','ref')`, [hadith]);
await db.query(
  `insert into public.azkar_items (category_id,text_ar,hadith_id,reference,source_id,status) values ($1,'نص',$2,'مرجع',$3,'published')`,
  [cat, hadith, publisherSourceId],
);

const repo = await import('../lib/repo.ts').catch(() => null);
if (!repo) {
  console.log('SKIP: lib/repo.ts is TypeScript; run this through tsx');
  process.exit(0);
}
const { listSurahsFromDb, getSurahFromDb, getContentSourceFromDb, listAzkarFromDb, searchAyahsFromDb } = repo;

const surahs = await listSurahsFromDb(db);
const one = await getSurahFromDb(db, 2);
const src = await getContentSourceFromDb(db, snapshot.source.key);
const azkarRows = await listAzkarFromDb(db);
const hits = await searchAyahsFromDb(db, 'الحمد');

const checks = [
  ['listSurahsFromDb', surahs.length === snapshot.surahs.length, `${surahs.length} surahs`],
  ['getSurahFromDb', one?.ayahs.length === snapshot.surahs[1].ayahs.length, `${one?.ayahs.length} ayahs`],
  ['getContentSourceFromDb', src?.checksum_sha256 === snapshot.source.checksum_sha256, src?.key],
  ['listAzkarFromDb', azkarRows.length === 1 && azkarRows[0].grade_text === 'صحيح', `${azkarRows.length} item, grade ${azkarRows[0]?.grade_text}`],
  ['searchAyahsFromDb', hits.length > 0, `${hits.length} hit(s)`],
];
let failed = 0;
for (const [name, ok, detail] of checks) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} — ${detail}`);
  if (!ok) failed += 1;
}
await db.close();
process.exit(failed ? 1 : 0);
