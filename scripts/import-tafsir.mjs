#!/usr/bin/env node
/**
 * Downloads one Arabic tafsir from QuranEnc.com, one file per surah.
 *
 * The publisher's terms require the text to be reproduced without any change,
 * credited to QuranEnc.com and the publisher, and to carry the version number,
 * so those travel in a metadata file next to the text.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const KEY = 'arabic_saadi';
const OUT = path.join(process.cwd(), 'public', 'data', 'tafsir', 'saadi');
const META = path.join(process.cwd(), 'public', 'data', 'tafsir', 'saadi.json');

async function json(url) {
  const response = await fetch(url, { headers: { 'user-agent': 'naja-build/1.0' } });
  if (!response.ok) throw new Error(`${url} -> ${response.status}`);
  return response.json();
}

const list = await json('https://quranenc.com/api/v1/tafsirs/list');
const edition = list.tafsirs.find((item) => item.key === KEY);
if (!edition) throw new Error(`edition ${KEY} is not in the list`);

mkdirSync(OUT, { recursive: true });
let bytes = 0;
let ayahs = 0;

for (let sura = 1; sura <= 114; sura += 1) {
  const data = await json(`https://quranenc.com/api/v1/tafsir/sura/${KEY}/${sura}`);
  const rows = (data.result ?? []).map((row) => ({
    from: row.from_aya,
    to: row.to_aya,
    type: row.type,
    text: row.text,
  }));
  ayahs += rows.length;
  const body = JSON.stringify({ sura, rows });
  bytes += Buffer.byteLength(body);
  writeFileSync(path.join(OUT, `${sura}.json`), body);
  process.stdout.write(`\r${sura}/114 — ${ayahs} passages, ${(bytes / 1048576).toFixed(2)} MB`);
}
process.stdout.write('\n');

writeFileSync(
  META,
  JSON.stringify(
    {
      key: KEY,
      title_ar: 'تفسير السعدي',
      publisher: 'QuranEnc.com',
      version: edition.version,
      source_url: edition.browse_url,
      fetched_at: new Date().toISOString(),
      terms: 'https://quranenc.com/en/home#terms',
      note: 'النص منقول كما هو من QuranEnc.com بلا أي تعديل. أي ملاحظة تُبلَّغ للمصدر.',
    },
    null,
    2,
  ),
);
console.log(`done: ${(bytes / 1048576).toFixed(2)} MB across 114 files, version ${edition.version}`);
