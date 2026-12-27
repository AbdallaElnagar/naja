import { NextResponse } from 'next/server';
import { APP_VERSION } from '@/lib/version';

/**
 * The newest build on the download page, read from the file name in
 * public/download — the same source app/download/page.tsx reads. The app asks
 * this to decide whether the build on the phone is behind; nothing is typed by
 * hand, so a new APK updates the answer on its own.
 */
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  return NextResponse.json({ latest: APP_VERSION }, { headers: { 'cache-control': 'no-store' } });
}
