import { readFileSync, writeFileSync } from 'node:fs';
const snap = JSON.parse(readFileSync('data/generated/quran.snapshot.json','utf8'));
const rows=[];
for (const s of snap.surahs) for (const a of s.ayahs) rows.push({ayahId:a.id,surahId:s.id,surahName:s.name_ar,ayahNumber:a.ayah_number,page:a.page,textUthmani:a.text_uthmani,simple:a.text_uthmani_simple??a.text_uthmani});
writeFileSync('public/data/quran-search.json', JSON.stringify(rows));
console.log(rows.length);
