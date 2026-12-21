#!/usr/bin/env node
/**
 * Applies supabase/migrations to a real Postgres (Supabase) in order.
 * Connection: DATABASE_URL or SUPABASE_DB_URL in the environment.
 * Stops at the first failure and reports which file and why - never continues.
 *
 *   DATABASE_URL='postgresql://...' node scripts/apply-migrations.mjs --dry-run
 *   DATABASE_URL='postgresql://...' node scripts/apply-migrations.mjs
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import pg from 'pg';

const ROOT = process.cwd();
const MIGRATIONS_DIR = path.join(ROOT, 'supabase', 'migrations');
const SEED_DIR = path.join(ROOT, 'supabase', 'seed');
const dryRun = process.argv.includes('--dry-run');
const withSeed = process.argv.includes('--seed');

const url = process.env.DATABASE_URL ?? process.env.SUPABASE_DB_URL;
if (!url) {
  console.error('DATABASE_URL (or SUPABASE_DB_URL) is not set.');
  process.exit(1);
}

const files = readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort();
console.log(`target: ${url.replace(/:\/\/[^@]*@/, '://***@')}`);
console.log(`migrations: ${files.length}`);
if (dryRun) {
  files.forEach((f) => console.log(`  would apply ${f}`));
  process.exit(0);
}

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();
console.log('connected');

const server = (await client.query('select version() as v, current_database() as db')).rows[0];
console.log(`server: ${server.v.split(',')[0]} | database: ${server.db}`);

let applied = 0;
for (const file of files) {
  const sql = readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
  try {
    await client.query('begin');
    await client.query(sql);
    await client.query('commit');
    applied += 1;
    console.log(`applied  ${file}`);
  } catch (error) {
    await client.query('rollback');
    console.error(`FAILED   ${file}`);
    console.error(`  code: ${error.code ?? '?'} | message: ${error.message}`);
    if (error.position) console.error(`  position: ${error.position}`);
    console.error(`  applied before failure: ${applied}/${files.length}`);
    await client.end();
    process.exit(1);
  }
}

if (withSeed) {
  for (const file of readdirSync(SEED_DIR).filter((f) => f.endsWith('.sql')).sort()) {
    const sql = readFileSync(path.join(SEED_DIR, file), 'utf8');
    try {
      await client.query(sql);
      console.log(`seeded   ${file}`);
    } catch (error) {
      console.error(`SEED FAILED ${file}: ${error.message}`);
      await client.end();
      process.exit(1);
    }
  }
}

const summary = await client.query(`
  select
    (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r') as tables,
    (select count(*)::int from pg_policies where schemaname = 'public') as policies,
    (select count(*)::int from pg_trigger t join pg_class c on c.oid = t.tgrelid
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and not t.tgisinternal) as triggers,
    (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity = false) as tables_without_rls
`);
console.log(`\napplied ${applied}/${files.length} migrations`);
console.log(JSON.stringify(summary.rows[0]));
await client.end();
