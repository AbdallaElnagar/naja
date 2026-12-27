import { NextResponse } from 'next/server';
import { checkOrigin, rateLimit } from '@/lib/api-guard';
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
  const badOrigin = checkOrigin(request);
  if (badOrigin) return badOrigin;
  const auth = await createAuthClient();
  const { data: userData } = await auth.auth.getUser();
  const user = userData.user;
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });

  const limited = rateLimit(`push-subscribe:${user.id}`, 10, 60 * 60 * 1000);
  if (limited) return limited;

  const body = (await request.json().catch(() => null)) as Body | null;
  const endpoint = body?.endpoint;
  const p256dh = body?.keys?.p256dh;
  const authKey = body?.keys?.auth;
  if (!endpoint || !p256dh || !authKey || endpoint.length>2048 || p256dh.length>512 || authKey.length>512) return NextResponse.json({ error: 'invalid_subscription' }, { status: 400 });
  let ep: URL; try { ep = new URL(endpoint); } catch { return NextResponse.json({ error: 'invalid_subscription' }, { status: 400 }); }
  const pushHosts = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|web\.push\.apple\.com|notify\.windows\.com|wns\.windows\.com)$/;
  if (ep.protocol !== 'https:' || !pushHosts.test(ep.hostname)) return NextResponse.json({ error: 'invalid_subscription' }, { status: 400 });

  const supabase = serviceClient();
  const { data: existing } = await supabase.from('push_subscriptions').select('user_id').eq('endpoint', endpoint).maybeSingle();
  if (existing && existing.user_id !== user.id) return NextResponse.json({ error: 'endpoint_in_use' }, { status: 409 });
  if (!existing) {
    // Cap devices per account: every subscription is a push the cron sends.
    const { count } = await supabase
      .from('push_subscriptions')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id);
    if ((count ?? 0) >= 10) return NextResponse.json({ error: 'too_many_devices' }, { status: 429 });
  }
  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      user_id: user.id,
      endpoint,
      p256dh,
      auth: authKey,
      timezone: (body?.timezone || 'Africa/Cairo').slice(0,64),
      device_label: body?.label?.slice(0,120) ?? null,
      user_agent: request.headers.get('user-agent')?.slice(0, 300) ?? null,
      last_seen_at: new Date().toISOString(),
      failed_count: 0,
    },
    { onConflict: 'endpoint' },
  );

  if (error) return NextResponse.json({ error: 'store_failed' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
