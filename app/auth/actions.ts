'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createAuthClient, authConfigured, getCurrentUser } from '@/lib/supabase-auth';
import { mapAuthError, type AuthErrorCode } from '@/lib/auth-errors';

/** Only same-origin relative paths are allowed as a post-auth destination. */
function safeNext(value: FormDataEntryValue | null): string {
  const raw = typeof value === 'string' ? value.trim() : '';
  return /^\/(?![/\\])/.test(raw) && !/[\\\u0000-\u001f]/.test(raw) && !/%(2f|5c)/i.test(raw) ? raw : '/account';
}

/**
 * Base for the email-confirmation link. The Host header is caller-controlled,
 * so it is only honoured for the production host (and localhost in dev);
 * anything else falls back to production instead of sending a confirmation
 * link that lands on an attacker's domain.
 */
async function origin(): Promise<string> {
  const h = await headers();
  const host = (h.get('x-forwarded-host') ?? h.get('host') ?? '').split(',')[0].trim().toLowerCase();
  if (host === 'naja-ten.vercel.app') return 'https://naja-ten.vercel.app';
  if (process.env.NODE_ENV !== 'production' && /^(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(host)) {
    return `http://${host}`;
  }
  return 'https://naja-ten.vercel.app';
}

function back(path: string, code: AuthErrorCode): never {
  redirect(`${path}?e=${code}`);
}

export async function signInAction(formData: FormData): Promise<void> {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  const next = safeNext(formData.get('next'));

  if (!authConfigured()) back('/auth/sign-in', 'not_configured');
  if (!email || !password) back('/auth/sign-in', 'missing_fields');

  const supabase = await createAuthClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) back('/auth/sign-in', mapAuthError(error));

  redirect(next);
}

export async function signUpAction(formData: FormData): Promise<void> {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  const displayName = String(formData.get('display_name') ?? '').trim();

  if (!authConfigured()) back('/auth/sign-up', 'not_configured');
  if (!email || !password || !displayName) back('/auth/sign-up', 'missing_fields');
  if (password.length < 8) back('/auth/sign-up', 'weak_password');
  if (displayName.length > 80) back('/auth/sign-up', 'unknown');

  const supabase = await createAuthClient();
  const base = await origin();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName },
      emailRedirectTo: `${base}/auth/callback?next=/account`,
    },
  });
  if (error) back('/auth/sign-up', mapAuthError(error));

  // With email confirmation on, Supabase returns a user but no session.
  if (!data.session) redirect('/auth/sign-in?e=check_email');
  redirect('/account');
}

export async function signOutAction(): Promise<void> {
  if (authConfigured()) {
    const supabase = await createAuthClient();
    await supabase.auth.signOut();
  }
  redirect('/');
}

export async function updateProfileAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-in?next=/account');

  const displayName = String(formData.get('display_name') ?? '').trim();
  if (displayName.length < 1 || displayName.length > 80) redirect('/account?e=unknown');

  const supabase = await createAuthClient();
  const { error } = await supabase.from('profiles').update({ display_name: displayName }).eq('id', user.id);
  if (error) redirect('/account?e=unknown');

  redirect('/account?saved=1');
}
