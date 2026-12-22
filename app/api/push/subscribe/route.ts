import { NextResponse } from 'next/server';
import { createAuthClient } from '@/lib/supabase-auth';
import { serviceClient } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

type Body = {
  endpoint?: string;
  keys?: { p256dh?: string; auth?: string };
  timezone?: string;
  label?: string;
};

export async function POST(request: Request) {
  const auth = await createAuthClient();
  const { data: userData } = await auth.auth.getUser();
  const user = userData.user;
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });

  const body = (await request.json().catch(() => null)) as Body | null;
  const endpoint = body?.endpoint;
  const p256dh = body?.keys?.p256dh;
  const authKey = body?.keys?.auth;
  if (!endpoint || !p256dh || !authKey) return NextResponse.json({ error: 'invalid_subscription' }, { status: 400 });

  const supabase = serviceClient();
  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      user_id: user.id,
      endpoint,
      p256dh,
      auth: authKey,
      timezone: body?.timezone || 'Africa/Cairo',
      device_label: body?.label ?? null,
      user_agent: request.headers.get('user-agent')?.slice(0, 300) ?? null,
      last_seen_at: new Date().toISOString(),
      failed_count: 0,
    },
    { onConflict: 'endpoint' },
  );

  if (error) return NextResponse.json({ error: 'store_failed' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
