import { NextResponse } from 'next/server';
import { readFileSync } from 'node:fs';
import path from 'node:path';

type City = { id: number; name: string; country: string; lat: number; lon: number; timezone: string; population: number };

let cache: { source: string; cities: City[] } | null = null;

function load() {
  if (!cache) {
    cache = JSON.parse(readFileSync(path.join(process.cwd(), 'data', 'generated', 'cities.json'), 'utf8'));
  }
  return cache!;
}

/** Manual location search. Data: GeoNames cities15000, CC BY 4.0. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get('q')?.trim() ?? '';
  const { cities, source } = load();
  if (q.length < 2) return NextResponse.json({ source, cities: [] });
  const needle = q.toLowerCase();
  const matches = cities
    .filter((c) => c.name.toLowerCase().includes(needle) || c.country.toLowerCase() === needle)
    .slice(0, 20);
  return NextResponse.json({ source, cities: matches });
}
