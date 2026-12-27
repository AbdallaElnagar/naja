import { NextResponse } from 'next/server';
import { checkOrigin } from '@/lib/api-guard';
import { authConfigured, getCurrentUser } from '@/lib/supabase-auth';
import { setLastRead } from '@/lib/user-state';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const badOrigin = checkOrigin(request);
  if (badOrigin) return badOrigin;
  if (!authConfigured()) return NextResponse.json({ ok: false }, { status: 401 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { surahId?: number; ayahId?: number; page?: number } | null;
  const surahId = Number(body?.surahId);
  const ayahId = Number(body?.ayahId);
  if (!Number.isInteger(surahId) || surahId < 1 || surahId > 114 || !Number.isInteger(ayahId) || ayahId < 1) {
    return NextResponse.json({ ok: false, error: 'invalid_payload' }, { status: 400 });
  }

  const page = Number(body?.page);
  const safePage = Number.isInteger(page) && page >= 1 && page <= 604 ? page : null;

  const ok = await setLastRead({ surahId, ayahId, page: safePage });
  return NextResponse.json({ ok }, { status: ok ? 200 : 500 });
}
