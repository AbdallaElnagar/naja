/**
 * One small interface over the two databases the pipeline writes to:
 *  - pglite   : Postgres compiled to WASM, the local validation harness (default)
 *  - postgres : the real Supabase database, via PG* env vars or DATABASE_URL
 * The SQL is identical; only the driver changes.
 */
export async function openTarget({ target = 'pglite', withMigrations = false, migrationsDir } = {}) {
  if (target === 'pglite') {
    const { PGlite } = await import('@electric-sql/pglite');
    const { pg_trgm } = await import('@electric-sql/pglite/contrib/pg_trgm');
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
      alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
      alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
      alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
    `);
    if (withMigrations) await applyMigrations(db, migrationsDir);
    return {
      kind: 'pglite',
      async query(sql, params) {
        return db.query(sql, params);
      },
      async exec(sql) {
        return db.exec(sql);
      },
      async close() {
        await db.close();
      },
    };
  }

  if (target === 'postgres') {
    const pg = (await import('pg')).default;
    const url = process.env.DATABASE_URL ?? process.env.SUPABASE_DB_URL;
    const config = url
      ? { connectionString: url }
      : {
          host: process.env.PGHOST,
          port: Number(process.env.PGPORT ?? 5432),
          user: process.env.PGUSER,
          password: process.env.PGPASSWORD,
          database: process.env.PGDATABASE ?? 'postgres',
        };
    const client = new pg.Client({ ...config, ssl: { rejectUnauthorized: false } });
    await client.connect();
    if (withMigrations) {
      const { readFileSync, readdirSync } = await import('node:fs');
      const path = await import('node:path');
      for (const file of readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort()) {
        await client.query(readFileSync(path.join(migrationsDir, file), 'utf8'));
      }
    }
    return {
      kind: 'postgres',
      async query(sql, params) {
        return client.query(sql, params);
      },
      async exec(sql) {
        return client.query(sql);
      },
      async close() {
        await client.end();
      },
    };
  }

  throw new Error(`unknown target: ${target}`);
}

async function applyMigrations(db, migrationsDir) {
  const { readFileSync, readdirSync } = await import('node:fs');
  const path = await import('node:path');
  for (const file of readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(path.join(migrationsDir, file), 'utf8'));
  }
}
