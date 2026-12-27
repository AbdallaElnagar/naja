import { NextResponse } from 'next/server';
import { checkOrigin } from '@/lib/api-guard';
import { authConfigured, getCurrentUser } from '@/lib/supabase-auth';
import { getPrayerPreferences, savePrayerPreferences } from '@/lib/prayer-prefs';
import { PRAYER_METHODS } from '@/lib/prayer-methods.generated';

export const dynamic = 'force-dynamic';

const METHOD_KEYS = new Set(PRAYER_METHODS.map((method) => method.key));

export async function GET() {
  if (!authConfigured()) return NextResponse.json({ ok: false }, { status: 401 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  return NextResponse.json({ ok: true, preferences: await getPrayerPreferences() }, { headers: { 'cache-control': 'no-store' } });
}

export async function POST(request: Request) {
  const badOrigin = checkOrigin(request);
  if (badOrigin) return badOrigin;
  if (!authConfigured()) return NextResponse.json({ ok: false }, { status: 401 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ ok: false, error: 'invalid_payload' }, { status: 400 });

  const patch: Parameters<typeof savePrayerPreferences>[0] = {};

  if (typeof body.methodKey === 'string') {
    if (!METHOD_KEYS.has(body.methodKey)) return NextResponse.json({ ok: false, error: 'unknown_method' }, { status: 400 });
    patch.methodKey = body.methodKey;
  }
  if (body.madhab === 'shafi' || body.madhab === 'hanafi') patch.madhab = body.madhab;
  if (typeof body.timezone === 'string' && body.timezone.length <= 64) patch.timezone = body.timezone;
  if (typeof body.placeLabel === 'string' && body.placeLabel.length <= 120) patch.placeLabel = body.placeLabel;
  if (typeof body.useDeviceLocation === 'boolean') patch.useDeviceLocation = body.useDeviceLocation;

  for (const [key, limit] of [['latitude', 90], ['longitude', 180]] as const) {
    const value = body[key];
    if (value === null) {
      patch[key] = null;
    } else if (typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= limit) {
      patch[key] = value;
    }
  }

  const ok = await savePrayerPreferences(patch);
  return NextResponse.json({ ok }, { status: ok ? 200 : 500 });
}
