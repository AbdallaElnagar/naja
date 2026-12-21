#!/usr/bin/env node
/**
 * Proves migration 0016: a non-owner role can actually be deleted (it could not
 * before), the delete cascades from a removed profile, and the last owner is
 * still protected.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';

const ROOT = process.cwd();
const applyAll = readFileSync(path.join(ROOT, 'supabase', 'apply-all.sql'), 'utf8');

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
await db.exec(applyAll);

const failures = [];
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
}

await db.exec(`
  insert into auth.users (id, email) values
    ('11111111-1111-1111-1111-111111111111', 'owner@example.com'),
    ('22222222-2222-2222-2222-222222222222', 'editor@example.com');
  insert into public.user_roles (user_id, role) values
    ('11111111-1111-1111-1111-111111111111', 'owner'),
    ('22222222-2222-2222-2222-222222222222', 'editor');
`);

const before = (await db.query(`select count(*)::int as n from public.user_roles`)).rows[0].n;
await db.exec(`delete from public.user_roles where user_id = '22222222-2222-2222-2222-222222222222'`);
const afterDelete = (await db.query(`select count(*)::int as n from public.user_roles`)).rows[0].n;
check('a non-owner role can be deleted', afterDelete === before - 1, `${before} -> ${afterDelete}`);

await db.exec(`insert into public.user_roles (user_id, role) values ('22222222-2222-2222-2222-222222222222', 'editor')`);
await db.exec(`delete from auth.users where id = '22222222-2222-2222-2222-222222222222'`);
const afterCascade = (await db.query(`select count(*)::int as n from public.user_roles where user_id = '22222222-2222-2222-2222-222222222222'`)).rows[0].n;
check('removing a profile removes its roles (cascade)', afterCascade === 0, `left ${afterCascade}`);

let blocked = false;
try {
  await db.exec(`delete from public.user_roles where user_id = '11111111-1111-1111-1111-111111111111'`);
} catch (error) {
  blocked = String(error.message).includes('last owner');
}
check('the last owner role cannot be deleted', blocked);

const owners = (await db.query(`select count(*)::int as n from public.user_roles where role = 'owner'`)).rows[0].n;
check('the owner row is still there', owners === 1, `${owners}`);

if (failures.length > 0) {
  console.error(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log('\nall role-removal checks passed');
