import { NextResponse } from 'next/server';
import { checkOrigin } from '@/lib/api-guard';
import { createAuthClient } from '@/lib/supabase-auth';
import { serviceClient } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

const DEFAULTS = {
  enabled: false,
  morning: true,
  morning_time: '06:30',
  evening: true,
  evening_time: '17:30',
  sleep: false,
  sleep_time: '22:30',
  adhan: false,
  adhan_lead_minutes: 15,
  quiet_hours: true,
  timezone: 'Africa/Cairo',
};

const TIME_FIELDS = ['morning_time', 'evening_time', 'sleep_time'] as const;

export async function GET() {
  const auth = await createAuthClient();
  const { data: userData } = await auth.auth.getUser();
  const user = userData.user;
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });

  const supabase = serviceClient();
  const { data } = await supabase.from('notification_prefs').select('*').eq('user_id', user.id).maybeSingle();
  const { data: devices } = await supabase.from('push_subscriptions').select('id', { count: 'exact', head: true }).eq('user_id', user.id);

  return NextResponse.json({ prefs: data ?? { user_id: user.id, ...DEFAULTS }, devices: devices ?? null });
}

export async function PUT(request: Request) {
  const badOrigin = checkOrigin(request);
  if (badOrigin) return badOrigin;
  const auth = await createAuthClient();
  const { data: userData } = await auth.auth.getUser();
  const user = userData.user;
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: 'invalid_body' }, { status: 400 });

  const patch: Record<string, unknown> = { user_id: user.id, updated_at: new Date().toISOString() };
  for (const key of ['enabled', 'morning', 'evening', 'sleep', 'adhan', 'quiet_hours'] as const) {
    if (typeof body[key] === 'boolean') patch[key] = body[key];
  }
  for (const key of TIME_FIELDS) {
    const value = body[key];
    if (typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)) patch[key] = value;
  }
  // Fixed at 15 minutes before every prayer; older clients may still send a
  // value, it is normalised instead of honoured.
  if (typeof body.adhan_lead_minutes === 'number') patch.adhan_lead_minutes = 15;
  if (typeof body.timezone === 'string' && body.timezone.length < 64) patch.timezone = body.timezone;

  const supabase = serviceClient();
  const { data, error } = await supabase.from('notification_prefs').upsert(patch, { onConflict: 'user_id' }).select().maybeSingle();
  if (error) return NextResponse.json({ error: 'save_failed' }, { status: 500 });

  return NextResponse.json({ prefs: data });
}
