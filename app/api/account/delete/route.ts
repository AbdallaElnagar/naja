import { NextResponse } from 'next/server';
import { checkOrigin, rateLimit } from '@/lib/api-guard';
import { authConfigured, createAuthClient, getCurrentUser } from '@/lib/supabase-auth';
import { dataSource, serviceClient } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

/**
 * Permanent account deletion (Play/App Store requirement: in-app + web path).
 *
 * The signed-in user deletes only their own account: the id comes from the
 * verified session, never from the request body. Deletion runs with the
 * service role because removing an auth user is an admin operation; the
 * database does the rest — `profiles.id` references `auth.users(id) on delete
 * cascade`, and every user-owned table (bookmarks, reading progress/history,
 * azkar progress, prayer preferences incl. saved coordinates, notification
 * prefs, push subscriptions, notification log, roles, goals, worship logs,
 * device tokens, data requests) references `profiles(id) on delete cascade`.
 * Editorial/audit rows that referenced the profile are set to null by their
 * foreign keys, so nothing keeps pointing at the deleted account.
 *
 * The session is signed out locally afterwards so the browser drops its
 * cookies even though the account behind them no longer exists.
 */
export async function POST(request: Request) {
  const badOrigin = checkOrigin(request);
  if (badOrigin) return badOrigin;

  if (!authConfigured() || dataSource() !== 'postgres') {
    return NextResponse.json({ ok: false, error: 'not_configured' }, { status: 503 });
  }

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: 'unauthenticated' }, { status: 401 });

  const limited = rateLimit(`account-delete:${user.id}`, 5, 60 * 60 * 1000);
  if (limited) return limited;

  // The UI asks the user to type the confirmation word; the API requires the
  // same explicit confirmation so a stray or replayed request cannot delete.
  const body = (await request.json().catch(() => null)) as { confirm?: unknown } | null;
  if (body?.confirm !== 'DELETE') {
    return NextResponse.json({ ok: false, error: 'confirmation_required' }, { status: 400 });
  }

  const { error } = await serviceClient().auth.admin.deleteUser(user.id);
  if (error) {
    return NextResponse.json({ ok: false, error: 'delete_failed' }, { status: 500 });
  }

  // Local scope removes the session cookies first and never depends on the
  // (now deleted) account answering a revoke call.
  let signedOut = true;
  try {
    const auth = await createAuthClient();
    const { error: signOutError } = await auth.auth.signOut({ scope: 'local' });
    signedOut = !signOutError;
  } catch {
    signedOut = false;
  }

  return NextResponse.json(
    { ok: true, deleted: true, signedOut },
    { headers: { 'cache-control': 'no-store' } },
  );
}
