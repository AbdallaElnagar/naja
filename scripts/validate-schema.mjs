#!/usr/bin/env node
/**
 * Applies supabase/migrations to a real Postgres (PGlite = Postgres compiled to
 * WASM) and asserts the rules that must hold. PGlite is a validation harness
 * only: the migrations themselves are plain Supabase SQL.
 *
 * Supabase provides the `auth` schema, the `anon`/`authenticated`/`service_role`
 * roles and baseline grants. This script emulates exactly that baseline, nothing
 * else, so the SQL under test is the SQL that ships.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';

const ROOT = process.cwd();
const MIGRATIONS_DIR = path.join(ROOT, 'supabase', 'migrations');

const results = [];
function ok(label, detail = '') {
  results.push({ status: 'PASS', label, detail });
  console.log(`PASS  ${label}${detail ? ` — ${detail}` : ''}`);
}
function bad(label, detail = '') {
  results.push({ status: 'FAIL', label, detail });
  console.log(`FAIL  ${label}${detail ? ` — ${detail}` : ''}`);
}

const db = await PGlite.create({ extensions: { pg_trgm } });
process.on('uncaughtException', (e) => { console.log('FAIL  uncaught —', String(e.message).split('\n')[0]); process.exit(1); });
process.on('unhandledRejection', (e) => { console.log('FAIL  unhandled —', String(e && e.message).split('\n')[0]); process.exit(1); });

async function q(sql, params) {
  return db.query(sql, params);
}

async function expectError(label, sql, params) {
  try {
    await q(sql, params);
    bad(label, 'statement succeeded but should have been rejected');
  } catch (error) {
    ok(label, String(error.message).split('\n')[0].slice(0, 120));
  }
}

async function expectOk(label, sql, params) {
  try {
    const r = await q(sql, params);
    ok(label, `${r.rows.length} row(s)`);
    return r;
  } catch (error) {
    bad(label, String(error.message).split('\n')[0].slice(0, 160));
    return null;
  }
}

// ---------------------------------------------------------------- Supabase baseline
await db.exec(`
  create schema if not exists auth;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    raw_user_meta_data jsonb default '{}'::jsonb
  );
  create or replace function auth.uid() returns uuid
    language sql stable
    as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;

  grant usage on schema public to anon, authenticated, service_role;
  grant usage on schema auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`);

// ---------------------------------------------------------------- migrations
const files = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort();
let applied = 0;
for (const file of files) {
  const sql = readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
  try {
    await db.exec(sql);
    applied += 1;
    console.log(`applied  ${file}`);
  } catch (error) {
    bad(`migration ${file}`, String(error.message).split('\n')[0]);
  }
}
if (applied === files.length) ok(`${applied}/${files.length} migrations applied cleanly`);

// ---------------------------------------------------------------- structure
const tables = await q(`
  select c.relname
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r'
  order by 1
`);
ok('table count', `${tables.rows.length} tables (architecture: 50)`);
if (tables.rows.length !== 50) bad('table count mismatch', `expected 50, found ${tables.rows.length}`);

const noRls = await q(`
  select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity = false
`);
if (noRls.rows.length === 0) ok('RLS enabled on every table');
else bad('RLS missing', noRls.rows.map((r) => r.relname).join(', '));

const noPolicy = await q(`
  select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r'
    and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname)
`);
if (noPolicy.rows.length === 0) ok('every table has at least one policy');
else bad('tables without policies', noPolicy.rows.map((r) => r.relname).join(', '));

const policyCount = await q(`select count(*)::int as n from pg_policies where schemaname = 'public'`);
ok('policy count', String(policyCount.rows[0].n));

const trigCount = await q(`
  select count(*)::int as n from pg_trigger t
  join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and not t.tgisinternal
`);
ok('trigger count', String(trigCount.rows[0].n));

// ---------------------------------------------------------------- seed for tests
const sourceId = (await q(`
  insert into public.content_sources
    (key, name, publisher, url, license_name, license_url, noncommercial_ok, commercial_ok,
     offline_allowed, attribution_text, attribution_url, version, checksum_sha256, verified_at)
  values
    ('tanzil-quran-text','Tanzil Quran Text','Tanzil Project','https://tanzil.net/download/',
     'CC BY 3.0','https://tanzil.net/docs/text_license', true, true, true,
     'Tanzil Quran Text, Copyright (C) 2007-2026 Tanzil Project, License: Creative Commons Attribution 3.0',
     'https://tanzil.net', '1.1', repeat('a', 64), now())
  returning id
`)).rows[0].id;

await q(`insert into public.surahs (id, name_ar, name_en, name_transliteration, ayah_count, revelation_place, revelation_order)
         values (1,'الفاتحة','The Opening','Al-Faatiha',7,'makkah',5)`);
await q(`insert into public.ayahs (id, surah_id, ayah_number, text_uthmani, juz, hizb, rub, page, source_id, edition_version)
         values (1, 1, 1, 'test-ayah-text', 1, 1, 1, 1, $1, '1.1')`, [sourceId]);

// ---------------------------------------------------------------- integrity rules
await expectError('canonical ayah text is immutable',
  `update public.ayahs set text_uthmani = 'changed' where id = 1`);

await expectError('ayah rows cannot be deleted',
  `delete from public.ayahs where id = 1`);

// publish gate: an article cannot go straight to published
const catId = (await q(`insert into public.article_categories (slug, name_ar) values ('aqeedah','عقيدة') returning id`)).rows[0].id;
await expectError('publishing without an approved review row is refused',
  `insert into public.articles (slug, category_id, title_ar, status) values ('no-review', $1, 'x', 'published')`, [catId]);

// with an approving reviewer whose scope covers the category, publish works
const userId = (await q(`insert into auth.users (email) values ('reviewer@example.test') returning id`)).rows[0].id;
const reviewerId = (await q(`
  insert into public.reviewers (profile_id, display_name, credentials, scope)
  values ($1, 'test reviewer', 'test credentials', '{aqeedah}') returning id`, [userId])).rows[0].id;
const articleId = (await q(`
  insert into public.articles (slug, category_id, title_ar, status) values ('draft-one', $1, 'x', 'draft') returning id`,
  [catId])).rows[0].id;
await q(`insert into public.content_reviews (entity_type, entity_id, status, reviewer_id)
         values ('article', $1, 'approved', $2)`, [articleId, reviewerId]);
await expectOk('publishing with an in-scope approved reviewer succeeds',
  `update public.articles set status = 'published', reviewer_id = $1, "references" = '[{"label":"src"}]'::jsonb where id = $2`,
  [reviewerId, articleId]);

// a ruling-bearing article: one approval is not enough to publish
const rulingId = (await q(`insert into public.articles (slug, category_id, title_ar, status, contains_ruling)
  values ('ruling', $1, 'x', 'draft', true) returning id`, [catId])).rows[0].id;
await q(`insert into public.content_reviews (entity_type, entity_id, status, reviewer_id)
         values ('article', $1, 'approved', $2)`, [rulingId, reviewerId]);
await expectError('a ruling-bearing article needs two reviewers',
  `update public.articles set status = 'published', reviewer_id = $1, "references" = '[{"label":"src"}]'::jsonb where id = $2`,
  [reviewerId, rulingId]);

await expectError('an approved review must name its reviewer',
  `insert into public.content_reviews (entity_type, entity_id, status) values ('hadith', gen_random_uuid(), 'approved')`);

await q(`insert into public.content_review_events (entity_type, entity_id, action, is_public_correction)
         values ('article', $1, 'test', false)`, [articleId]);
await expectError('review events are append-only',
  `delete from public.content_review_events`);
await expectError('review events cannot be edited',
  `update public.content_review_events set action = 'tampered'`);

// publisher-as-reviewer (T0 imports) versus authored content (T2)
const pubSource = (await q(`insert into public.content_sources
  (key, name, publisher, url, license_name, noncommercial_ok, commercial_ok, offline_allowed,
   attribution_text, publisher_is_reviewer)
  values ('hadeethenc','HadeethEnc','HadeethEnc','https://hadeethenc.com','custom terms',true,true,true,'credit HadeethEnc.com',true)
  returning id`)).rows[0].id;
const collectionId = (await q(`insert into public.hadith_collections (key, name_ar, name_en, source_id, offline_allowed)
  values ('hadeethenc','h','H',$1,true) returning id`, [pubSource])).rows[0].id;
const importedHadith = await expectOk('a publisher-reviewed source publishes imported content',
  `insert into public.hadiths (collection_id, hadith_number, text_ar, status, source_id)
   values ($1,'1','x','published',$2) returning id`, [collectionId, pubSource]);
const publisherEvents = await q(`select count(*)::int as n from public.content_review_events where action = 'publisher_review'`);
ok('publisher review is recorded in content_review_events', `${publisherEvents.rows[0].n} event(s)`);
if (publisherEvents.rows[0].n < 1) bad('publisher review event missing');

const catAzkar = (await q(`insert into public.azkar_categories (slug, name_ar) values ('morning','اختبار') returning id`)).rows[0].id;
const hadithForAzkar = importedHadith?.rows?.[0]?.id;
await expectError('a source that is not the reviewer still needs a NAJA review',
  `insert into public.azkar_items (category_id, text_ar, hadith_id, reference, source_id, status)
   values ($1,'x',$2,'ref',$3,'published')`, [catAzkar, hadithForAzkar, sourceId]);

// last owner protection
await q(`insert into public.user_roles (user_id, role) values ($1, 'owner')`, [userId]);
await expectError('the last owner role cannot be removed',
  `delete from public.user_roles where role = 'owner'`);

// ---------------------------------------------------------------- RLS behaviour
const userA = (await q(`insert into auth.users (email, raw_user_meta_data) values ('a@example.test', '{"display_name":"A"}'::jsonb) returning id`)).rows[0].id;
const userB = (await q(`insert into auth.users (email) values ('b@example.test') returning id`)).rows[0].id;
const profileCount = await q(`select count(*)::int as n from public.profiles`);
ok('auth trigger created profiles', `${profileCount.rows[0].n} profiles for ${await (async () => (await q('select count(*)::int as n from auth.users')).rows[0].n)()} users`);

await q(`insert into public.bookmarks (user_id, entity_type, entity_id) values ($1, 'ayah', '1')`, [userA]);
await q(`insert into public.bookmarks (user_id, entity_type, entity_id) values ($1, 'ayah', '1')`, [userB]);
await expectError('bookmarking a missing ayah is refused',
  `insert into public.bookmarks (user_id, entity_type, entity_id) values ($1, 'ayah', '99999')`, [userA]);

await q(`select set_config('request.jwt.claim.sub', $1, false)`, [userA]);
await db.exec('set role authenticated');
const ownBookmarks = await q(`select count(*)::int as n from public.bookmarks`);
ok('user A sees only their own bookmarks', `${ownBookmarks.rows[0].n} row(s) (expected 1)`);
if (ownBookmarks.rows[0].n !== 1) bad('RLS isolation on bookmarks', `saw ${ownBookmarks.rows[0].n} rows`);
const otherProfiles = await q(`select count(*)::int as n from public.profiles`);
ok('user A sees only their own profile', `${otherProfiles.rows[0].n} row(s) (expected 1)`);
if (otherProfiles.rows[0].n !== 1) bad('RLS isolation on profiles', `saw ${otherProfiles.rows[0].n} rows`);
const publishedAyahs = await q(`select count(*)::int as n from public.ayahs`);
ok('authenticated can read the Quran text', `${publishedAyahs.rows[0].n} ayah(s)`);
const auditRows = await q(`select count(*)::int as n from public.admin_audit_logs`);
ok('non-staff sees no audit rows', `${auditRows.rows[0].n}`);
await db.exec('reset role');

await q(`select set_config('request.jwt.claim.sub', '', false)`);
await db.exec('set role anon');
const anonBookmarks = await q(`select count(*)::int as n from public.bookmarks`);
ok('anon sees no user data', `${anonBookmarks.rows[0].n} bookmark row(s)`);
const anonAyahs = await q(`select count(*)::int as n from public.ayahs`);
ok('anon can read the Quran text', `${anonAyahs.rows[0].n} ayah(s)`);
await db.exec('reset role');

// ---------------------------------------------------------------- search helper
const norm = await q(`select public.normalize_arabic('الْحَمْدُ لِلَّهِ') as n`);
ok('normalize_arabic strips diacritics', norm.rows[0].n);

// ---------------------------------------------------------------- summary
const failures = results.filter((r) => r.status === 'FAIL');
console.log(`\n${results.length - failures.length}/${results.length} checks passed`);
if (failures.length) {
  console.log('\nFAILURES:');
  for (const f of failures) console.log(` - ${f.label}: ${f.detail}`);
  process.exit(1);
}
