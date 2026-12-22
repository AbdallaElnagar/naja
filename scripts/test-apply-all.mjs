#!/usr/bin/env node
/**
 * Proves supabase/apply-all.sql is complete and re-runnable:
 *  1. applies it to a fresh Postgres engine (PGlite),
 *  2. applies the exact same file a second time,
 *  3. runs supabase/verify.sql and checks the numbers.
 * The Supabase-provided `auth` schema and roles are stubbed here only, exactly
 * as Supabase provides them.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';

const ROOT = process.cwd();
const applyAll = readFileSync(path.join(ROOT, 'supabase', 'apply-all.sql'), 'utf8');
const verifySql = readFileSync(path.join(ROOT, 'supabase', 'verify.sql'), 'utf8');

const db = await PGlite.create({ extensions: { pg_trgm } });
await db.exec(`
  create schema if not exists auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb);
  create or replace function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
  grant usage on schema auth to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
`);

const failures = [];
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
}

const started = Date.now();
try {
  await db.exec(applyAll);
  check('apply-all.sql runs on a fresh database', true, `${Date.now() - started} ms`);
} catch (error) {
  check('apply-all.sql runs on a fresh database', false, String(error.message).split('\n')[0]);
}

try {
  await db.exec(applyAll);
  check('apply-all.sql is safe to run a second time', true);
} catch (error) {
  check('apply-all.sql is safe to run a second time', false, String(error.message).split('\n')[0]);
}

const row = (await db.query(verifySql)).rows[0];
console.log('verify.sql ->', JSON.stringify(row));

check('51 tables (excluding schema_migrations)', row.tables === 51, `${row.tables}`);
check('99 policies', row.policies === 99, `${row.policies}`);
check('triggers present', row.triggers >= 42, `${row.triggers}`);
check('no table without RLS', row.tables_without_rls === 0, `${row.tables_without_rls}`);
check('migration marker recorded', typeof row.migrations === 'string' && row.migrations.length > 0, String(row.migrations));

// the two rules that matter most, exercised after a paste-style install
await db.query(`insert into public.content_sources
  (key,name,publisher,url,license_name,noncommercial_ok,commercial_ok,offline_allowed,attribution_text)
  values ('t','t','t','https://example.test','t',true,true,true,'t')`);
await db.query(`insert into public.surahs (id,name_ar,name_en,name_transliteration,ayah_count,revelation_place,revelation_order)
  values (1,'x','x','x',7,'makkah',1)`);
await db.query(`insert into public.ayahs (id,surah_id,ayah_number,text_uthmani,juz,hizb,rub,page,source_id,edition_version)
  values (1,1,1,'text',1,1,1,1,(select id from public.content_sources where key='t'),'v1')`);

let blocked = false;
try {
  await db.query(`update public.ayahs set text_uthmani = 'tampered' where id = 1`);
} catch {
  blocked = true;
}
check('Quran text immutability trigger is armed after apply-all.sql', blocked);

let gateBlocked = false;
try {
  await db.query(`insert into public.article_categories (slug,name_ar) values ('c','c')`);
  await db.query(`insert into public.articles (slug,category_id,title_ar,status)
    values ('a',(select id from public.article_categories where slug='c'),'t','published')`);
} catch {
  gateBlocked = true;
}
check('religious review gate is armed after apply-all.sql', gateBlocked);

await db.close();
console.log(failures.length ? `\n${failures.length} check(s) failed` : '\nall checks passed');
process.exit(failures.length ? 1 : 0);
