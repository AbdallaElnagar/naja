import { NextResponse } from 'next/server';
import { createAuthClient } from '@/lib/supabase-auth';
import { sendToUser } from '@/lib/push/send';
import { checkOrigin, rateLimit } from '@/lib/api-guard';

export const dynamic = 'force-dynamic';

/** Sends one real notification to the caller's own devices. */
export async function POST(request: Request) {
  const badOrigin = checkOrigin(request);
  if (badOrigin) return badOrigin;
  const auth = await createAuthClient();
  const { data: userData } = await auth.auth.getUser();
  const user = userData.user;
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });

  // A test push is a real notification on every device the user owns.
  const limited = rateLimit(`push-test:${user.id}`, 3, 10 * 60 * 1000);
  if (limited) return limited;

  const result = await sendToUser(user.id, {
    title: 'نَجا',
    body: 'الإشعارات شغالة. ده إشعار تجربة.',
    url: '/notifications',
    tag: 'naja-test',
  });

  return NextResponse.json(result);
}
