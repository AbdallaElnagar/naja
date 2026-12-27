import { NextResponse } from 'next/server';
import { checkOrigin } from '@/lib/api-guard';
import { authConfigured, getCurrentUser } from '@/lib/supabase-auth';
import { getAzkarProgress, setAzkarItemDone } from '@/lib/azkar-progress';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET() {
  if (!authConfigured()) return NextResponse.json({ ok: false, signedIn: false }, { status: 401 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, signedIn: false }, { status: 401 });
  const progress = await getAzkarProgress();
  return NextResponse.json({ ok: true, ...progress }, { headers: { 'cache-control': 'no-store' } });
}

export async function POST(request: Request) {
  const badOrigin = checkOrigin(request);
  if (badOrigin) return badOrigin;
  if (!authConfigured()) return NextResponse.json({ ok: false }, { status: 401 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { itemId?: string; done?: boolean } | null;
  const itemId = body?.itemId ?? '';
  if (!UUID.test(itemId)) return NextResponse.json({ ok: false, error: 'invalid_item' }, { status: 400 });

  const ok = await setAzkarItemDone(itemId, body?.done !== false);
  return NextResponse.json({ ok }, { status: ok ? 200 : 503 });
}
