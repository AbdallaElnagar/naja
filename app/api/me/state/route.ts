import { NextResponse } from 'next/server';
import { authConfigured } from '@/lib/supabase-auth';
import { getUserState } from '@/lib/user-state';

/** Signed-in visitor state (reading position + bookmarks). Read-only. */
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!authConfigured()) {
    return NextResponse.json({ signedIn: false }, { headers: { 'cache-control': 'no-store' } });
  }
  const state = await getUserState();
  return NextResponse.json(state, { headers: { 'cache-control': 'no-store' } });
}
