#!/usr/bin/env node
/**
 * Extracts Arabic alternate names for the cities we ship, from GeoNames
 * alternateNamesV2 (CC BY 4.0). The raw dump is 205 MB and is not committed;
 * this writes data/geonames/alternateNames-ar.json for the reference-data build.
 *
 *   curl -O https://download.geonames.org/export/dump/alternateNamesV2.zip
 *   node scripts/extract-city-arabic-names.mjs alternateNamesV2.zip
 */
import { createReadStream, readFileSync, writeFileSync, mkdirSync, openSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const zip = process.argv[2];
if (!zip) {
  console.error('usage: node scripts/extract-city-arabic-names.mjs <alternateNamesV2.zip>');
  process.exit(1);
}

const cities = JSON.parse(readFileSync('data/generated/cities.json', 'utf8')).cities;
const wanted = new Set(cities.map((city) => String(city.id)));
const txt = path.join('/tmp', `alternateNamesV2-${process.pid}.txt`);
execFileSync('unzip', ['-p', zip, 'alternateNamesV2.txt'], { stdio: ['ignore', openSync(txt, 'w'), 'inherit'] });

const best = new Map();
const rl = createInterface({ input: createReadStream(txt), crlfDelay: Infinity });
for await (const line of rl) {
  const parts = line.split('\t');
  if (parts.length < 4) continue;
  const [, geonameid, lang, name] = parts;
  if (lang !== 'ar' || !wanted.has(geonameid)) continue;
  const value = (name ?? '').trim();
  if (!value) continue;
  const score = (parts[5] === '1' ? 2 : 0) + (parts[6] === '1' ? 1 : 0);
  const current = best.get(geonameid);
  if (!current || score > current.score) best.set(geonameid, { score, value });
}

mkdirSync('data/geonames', { recursive: true });
const out = Object.fromEntries([...best.entries()].map(([id, entry]) => [id, entry.value]));
writeFileSync('data/geonames/alternateNames-ar.json', JSON.stringify(out));
console.log(JSON.stringify({ cities: wanted.size, withArabic: Object.keys(out).length }, null, 2));
