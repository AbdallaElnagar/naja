import { NextResponse } from 'next/server';
import { readdirSync } from 'node:fs';
import path from 'node:path';

/**
 * The newest build on the download page, read from the file name in
 * public/download — the same source app/download/page.tsx reads. The app asks
 * this to decide whether the build on the phone is behind; nothing is typed by
 * hand, so a new APK updates the answer on its own.
 */
export const dynamic = 'force-dynamic';
export const revalidate = 0;

function rank(version: string) {
  return version.split('.').map((part) => Number.parseInt(part, 10) || 0);
}

export async function GET() {
  let files: string[] = [];
  try {
    files = readdirSync(path.join(process.cwd(), 'public', 'download')).filter((name) => name.endsWith('.apk'));
  } catch {
    files = [];
  }
  const versions = files.map((name) => name.replace(/^naja-/, '').replace(/\.apk$/, ''));
  versions.sort((a, b) => {
    const [x, y] = [rank(a), rank(b)];
    for (let i = 0; i < 3; i += 1) if (x[i] !== y[i]) return y[i] - x[i];
    return 0;
  });

  return NextResponse.json(
    { latest: versions[0] ?? null },
    { headers: { 'cache-control': 'no-store' } },
  );
}
