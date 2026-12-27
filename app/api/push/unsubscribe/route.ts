import { NextResponse } from 'next/server';
import { checkOrigin } from '@/lib/api-guard';
import { createAuthClient } from '@/lib/supabase-auth';
import { serviceClient } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const badOrigin = checkOrigin(request);
  if (badOrigin) return badOrigin;
  const auth = await createAuthClient();
  const { data: userData } = await auth.auth.getUser();
  const user = userData.user;
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { endpoint?: string } | null;
  if (!body?.endpoint) return NextResponse.json({ error: 'missing_endpoint' }, { status: 400 });

  const supabase = serviceClient();
  await supabase.from('push_subscriptions').delete().eq('user_id', user.id).eq('endpoint', body.endpoint);
  return NextResponse.json({ ok: true });
}
