import { NextResponse } from 'next/server';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { normalizeArabic } from '@/lib/arabic';

type City = {
  id: number;
  name: string;
  name_ar?: string;
  country: string;
  lat: number;
  lon: number;
  timezone: string;
  population: number;
};

let cache: { source: string; cities: (City & { nameNorm: string; nameArNorm: string })[] } | null = null;

function load() {
  if (!cache) {
    const raw = JSON.parse(readFileSync(path.join(process.cwd(), 'data', 'generated', 'cities.json'), 'utf8')) as {
      source: string;
      cities: City[];
    };
    cache = {
      source: raw.source,
      cities: raw.cities.map((city) => ({
        ...city,
        nameNorm: city.name.toLowerCase(),
        // Arabic names are matched with the same normalisation the Quran search
        // uses, so "الرياض" and "الريــاض" both land on the same city.
        nameArNorm: city.name_ar ? normalizeArabic(city.name_ar) : '',
      })),
    };
  }
  return cache!;
}

/** Manual location search. Data: GeoNames cities15000 + alternate names, CC BY 4.0. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get('q')?.trim() ?? '';
  // No city name is anywhere near this long; a huge q is only a scan to burn.
  if (q.length > 64) return NextResponse.json({ source: null, cities: [], error: 'query_too_long' }, { status: 400 });
  const { cities, source } = load();
  if (q.length < 2) return NextResponse.json({ source, cities: [] });

  const latinNeedle = q.toLowerCase();
  const arabicNeedle = normalizeArabic(q);

  const matches = cities
    .filter(
      (city) =>
        city.nameNorm.includes(latinNeedle) ||
        city.country.toLowerCase() === latinNeedle ||
        (city.nameArNorm.length > 0 && city.nameArNorm.includes(arabicNeedle)),
    )
    .slice(0, 20)
    .map(({ nameNorm: _nameNorm, nameArNorm: _nameArNorm, ...city }) => city);

  return NextResponse.json({ source, cities: matches });
}
