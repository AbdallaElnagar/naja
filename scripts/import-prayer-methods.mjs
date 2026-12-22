#!/usr/bin/env node
/**
 * Loads `public.prayer_calculation_methods` from lib/prayer-methods.generated.ts,
 * which copies its numbers verbatim from adhan-js (MIT). Idempotent: upserts by key.
 */
import { readFileSync } from 'node:fs';

const env = Object.fromEntries(
  readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    .split('\n').filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
);
const { PRAYER_METHODS } = await import('../lib/prayer-methods.generated.ts');

const rows = PRAYER_METHODS.map((method) => ({
  key: method.key,
  name_ar: method.nameAr,
  name_en: method.nameEn,
  fajr_angle: method.fajrAngle ?? null,
  isha_angle: method.ishaAngle ?? null,
  isha_interval_minutes: method.ishaInterval && method.ishaInterval > 0 ? method.ishaInterval : null,
  high_latitude_rule: method.highLatitudeRule ?? null,
  default_for_countries: method.defaultForCountries ?? [],
  source_note: method.sourceNote ?? 'values copied from adhan-js CalculationMethod (MIT)',
}));

const response = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/prayer_calculation_methods?on_conflict=key`, {
  method: 'POST',
  headers: {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    'Content-Type': 'application/json',
    Prefer: 'resolution=merge-duplicates,return=representation',
  },
  body: JSON.stringify(rows),
});

const body = await response.json().catch(() => null);
console.log(JSON.stringify({ status: response.status, written: Array.isArray(body) ? body.length : body }, null, 2));
if (!response.ok) process.exit(1);
