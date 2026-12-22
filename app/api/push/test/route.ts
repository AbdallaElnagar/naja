import { NextResponse } from 'next/server';
import { createAuthClient } from '@/lib/supabase-auth';
import { sendToUser } from '@/lib/push/send';

export const dynamic = 'force-dynamic';

/** Sends one real notification to the caller's own devices. */
export async function POST() {
  const auth = await createAuthClient();
  const { data: userData } = await auth.auth.getUser();
  const user = userData.user;
  if (!user) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });

  const result = await sendToUser(user.id, {
    title: 'نَجا',
    body: 'الإشعارات شغالة. ده إشعار تجربة.',
    url: '/notifications',
    tag: 'naja-test',
  });

  return NextResponse.json(result);
}
