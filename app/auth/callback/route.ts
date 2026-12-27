import { NextResponse, type NextRequest } from 'next/server';
import { createAuthClient, authConfigured } from '@/lib/supabase-auth';

/**
 * Landing point for links Supabase sends (email confirmation, magic link,
 * password recovery). With email confirmation off it is never reached, but it
 * has to exist for the moment confirmation is switched back on before launch.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const nextParam = url.searchParams.get('next') ?? '/account';
  const next = /^\/(?![/\\])/.test(nextParam) && !/[\\\u0000-\u001f]/.test(nextParam) && !/%(2f|5c)/i.test(nextParam) ? nextParam : '/account';

  if (!authConfigured() || !code) {
    return NextResponse.redirect(new URL('/auth/sign-in?e=unknown', url.origin));
  }

  const supabase = await createAuthClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL('/auth/sign-in?e=email_not_confirmed', url.origin));
  }
  return NextResponse.redirect(new URL(next, url.origin));
}
