#!/usr/bin/env node
/**
 * Checks the app's normaliser against the database function's expected output,
 * and (when a database is configured) against the function itself.
 */
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { normalizeArabic } from '../lib/arabic.ts';

const cases = [
  ['ٱلرَّحْمَٰنِ', 'الرحمن'],
  ['إِبْرَاهِيمُ', 'ابراهيم'],
  ['أَنعَمتَ', 'انعمت'],
  ['مُوسَىٰ', 'موسي'],
  ['رَحْمَةٌ', 'رحمه'],
  ['شَيْءٍ', 'شيء'],
  ['الْقُرْآنُ', 'القران'],
  ['مُؤْمِنٌ', 'مومن'],
  ['سِدْرَةِ', 'سدره'],
];

// Use the real DDL from the migration, so the check cannot drift from the schema.
const migration = readFileSync(new URL('../supabase/migrations/0001_extensions_enums_helpers.sql', import.meta.url), 'utf8');
const fn = migration.slice(
  migration.indexOf('create or replace function public.normalize_arabic'),
  migration.indexOf('$$;', migration.indexOf('create or replace function public.normalize_arabic')) + 3,
);
const db = await PGlite.create();
await db.exec(fn);
const failures = [];
for (const [input, expected] of cases) {
  const js = normalizeArabic(input);
  const sql = (await db.query('select public.normalize_arabic($1) as v', [input])).rows[0].v;
  const ok = js === expected && sql === expected;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${input} → js="${js}" sql="${sql}" expected="${expected}"`);
  if (!ok) failures.push(input);
}
if (failures.length) {
  console.error(`\n${failures.length} mismatch(es)`);
  process.exit(1);
}
console.log('\nnormaliser matches the database function on every case');
