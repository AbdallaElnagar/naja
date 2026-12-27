import { NextResponse } from 'next/server';
import { checkOrigin } from '@/lib/api-guard';
import { authConfigured, getCurrentUser } from '@/lib/supabase-auth';
import { listBookmarks, setBookmark } from '@/lib/user-state';

export const dynamic = 'force-dynamic';

const ENTITY_TYPES = ['ayah', 'hadith', 'dua', 'azkar_item', 'article'] as const;

export async function GET() {
  if (!authConfigured()) return NextResponse.json({ ok: false }, { status: 401 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  return NextResponse.json({ ok: true, bookmarks: await listBookmarks() }, { headers: { 'cache-control': 'no-store' } });
}

export async function POST(request: Request) {
  const badOrigin = checkOrigin(request);
  if (badOrigin) return badOrigin;
  if (!authConfigured()) return NextResponse.json({ ok: false }, { status: 401 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const body = (await request.json().catch(() => null)) as
    | { entityType?: string; entityId?: string; action?: string }
    | null;

  const entityType = body?.entityType as (typeof ENTITY_TYPES)[number] | undefined;
  const entityId = typeof body?.entityId === 'string' ? body.entityId.trim() : '';
  const action = body?.action === 'remove' ? 'remove' : 'add';

  if (!entityType || !ENTITY_TYPES.includes(entityType) || !entityId || entityId.length > 64) {
    return NextResponse.json({ ok: false, error: 'invalid_payload' }, { status: 400 });
  }

  const ok = await setBookmark({ entityType, entityId, action });
  return NextResponse.json({ ok, action }, { status: ok ? 200 : 500 });
}
