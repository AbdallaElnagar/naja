#!/usr/bin/env node
/**
 * Checks the push-notification setup against the real database.
 *   DATABASE_URL='postgresql://...' node scripts/verify-push.mjs
 * Prints one line per check; exits non-zero when something is missing.
 */
import pg from 'pg';

const url = process.env.DATABASE_URL ?? process.env.SUPABASE_DB_URL;
if (!url) {
  console.error('DATABASE_URL is not set.');
  process.exit(1);
}

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();

const checks = [];
const ask = async (label, sql, expect) => {
  try {
    const { rows } = await client.query(sql);
    const value = rows[0] ? Object.values(rows[0])[0] : null;
    checks.push({ label, ok: expect(value), value });
  } catch (error) {
    checks.push({ label, ok: false, value: error.message.split('\n')[0] });
  }
};

await ask('table push_subscriptions', "select to_regclass('public.push_subscriptions') is not null as v", (v) => v === true);
await ask('table notification_prefs', "select to_regclass('public.notification_prefs') is not null as v", (v) => v === true);
await ask('table notification_log', "select to_regclass('public.notification_log') is not null as v", (v) => v === true);
await ask('table app_secrets', "select to_regclass('public.app_secrets') is not null as v", (v) => v === true);
await ask('vapid key stored', "select count(*)::int as v from public.app_secrets where key in ('vapid_public','vapid_private')", (v) => v === 2);
await ask('cron key stored', "select count(*)::int as v from public.app_secrets where key = 'cron_key'", (v) => v === 1);
await ask('pg_cron job scheduled', "select count(*)::int as v from cron.job where jobname = 'naja-notifications'", (v) => v >= 1);
await ask('subscriptions', 'select count(*)::int as v from public.push_subscriptions', (v) => typeof v === 'number');
await ask('prefs rows', 'select count(*)::int as v from public.notification_prefs', (v) => typeof v === 'number');
await ask('log rows', 'select count(*)::int as v from public.notification_log', (v) => typeof v === 'number');

for (const check of checks) console.log(`${check.ok ? 'OK  ' : 'FAIL'} ${check.label}: ${check.value}`);
await client.end();
process.exit(checks.every((c) => c.ok) ? 0 : 1);
