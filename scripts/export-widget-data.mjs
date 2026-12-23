#!/usr/bin/env node
/**
 * Builds the offline bundle the Android widgets read:
 *   android/app/src/main/assets/daily.json
 *
 * Nothing is written by hand here. Every hadith and dhikr comes from the
 * azkar snapshot (HadeethEnc, verbatim with its grade and takhrij) and every
 * ayah from the Quran snapshot. The widget only picks an index from the day.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const azkar = JSON.parse(readFileSync(path.join(root, 'data/generated/azkar.snapshot.json'), 'utf8'));
const quran = JSON.parse(readFileSync(path.join(root, 'data/generated/quran.snapshot.json'), 'utf8'));

const KEEP_GRADES = new Set(['authentic', 'hasan']);

const norm = (text) =>
  (text || '')
    .replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[^\w\u0600-\u06FF ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const hadiths = [];
const azkarItems = [];
const seen = new Set();
for (const category of azkar.categories) {
  for (const item of category.items) {
    const entry = {
      id: item.id,
      text: item.text_ar,
      grade: item.grade ?? '',
      grade_enum: item.grade_enum ?? '',
      reference: item.reference ?? '',
      attribution: item.attribution ?? azkar.source.name,
      source_url: item.source_url ?? azkar.source.url,
      category: category.title,
    };
    const key = `${norm(entry.text)}|${item.repeat_count ?? 1}`;
    if (seen.has(key)) continue;
    seen.add(key);
    azkarItems.push(entry);
    if (KEEP_GRADES.has(entry.grade_enum) && entry.reference) hadiths.push(entry);
  }
}

// A year of ayahs, spread evenly over the whole mushaf so the choice is stable
// per day and the same ayah comes back next year, not next week.
const flat = [];
for (const surah of quran.surahs) {
  for (const ayah of surah.ayahs) {
    flat.push({
      surah: surah.id,
      surah_name: surah.name_ar,
      ayah: ayah.ayah_number,
      page: ayah.page,
      text: ayah.text_uthmani,
    });
  }
}
const YEAR = 366;
const step = Math.floor(flat.length / YEAR);
const ayahs = [];
for (let i = 0; i < YEAR; i += 1) ayahs.push(flat[(i * step) % flat.length]);

const bundle = {
  generated_at: new Date().toISOString(),
  hadith_source: {
    name: azkar.source.name,
    publisher: azkar.source.publisher,
    url: azkar.source.url,
    attribution_text: azkar.source.attribution_text,
    version: azkar.source.version,
  },
  quran_source: {
    name: quran.source.name,
    publisher: quran.source.publisher,
    url: quran.source.url,
    attribution_text: quran.source.attribution_text,
    version: quran.source.version,
  },
  counts: { hadiths: hadiths.length, azkar: azkarItems.length, ayahs: ayahs.length },
  hadiths,
  azkar: azkarItems,
  ayahs,
};

const outDir = path.join(root, 'android/app/src/main/assets');
mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, 'daily.json');
writeFileSync(out, JSON.stringify(bundle));
console.log(JSON.stringify({ out, bytes: JSON.stringify(bundle).length, counts: bundle.counts }));
