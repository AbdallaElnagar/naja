import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient, User } from '@supabase/supabase-js';

/**
 * Cookie-bound Supabase client for authentication.
 *
 * Uses the publishable (anon) key on purpose: every read it makes runs under the
 * signed-in user's JWT, so row level security decides what is visible. The
 * service role key is never used here and never reaches a client bundle.
 */
export function authConfigured(): boolean {
  return Boolean(
    (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL) &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

function authEnv(): { url: string; key: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are required for auth');
  }
  return { url, key };
}

/** Server-side auth client that reads and writes the session cookies. */
export async function createAuthClient(): Promise<SupabaseClient> {
  const { url, key } = authEnv();
  const store = await cookies();
  return createServerClient(url, key, {
    // Auth is server-only (no browser Supabase client anywhere), so the
    // session cookie never needs to be readable from JS. SameSite=Lax, not
    // Strict: the email-confirmation callback is a cross-site top-level GET
    // and must still carry the PKCE verifier cookie. Secure everywhere except
    // local http dev. Keep in sync with middleware.ts.
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Called from a render pass, where cookies are read-only. The
          // middleware refreshes the session, so nothing is lost.
        }
      },
    },
  });
}

/** The signed-in user, verified against the auth server (never trusts the cookie alone). */
export async function getCurrentUser(): Promise<User | null> {
  if (!authConfigured()) return null;
  const supabase = await createAuthClient();
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user ?? null;
}

export type Profile = {
  id: string;
  display_name: string;
  locale: 'ar' | 'en';
  country_code: string | null;
  city: string | null;
  timezone: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

/** The signed-in user's own profile, read under RLS (policy: profiles_select_own). */
export async function getCurrentProfile(userId: string): Promise<Profile | null> {
  const supabase = await createAuthClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, locale, country_code, city, timezone, avatar_url, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle();
  if (error) return null;
  return (data as Profile | null) ?? null;
}

/** Roles granted to the signed-in user (RLS: user_roles_select_own). */
export async function getCurrentRoles(userId: string): Promise<string[]> {
  const supabase = await createAuthClient();
  const { data, error } = await supabase.from('user_roles').select('role').eq('user_id', userId);
  if (error || !data) return [];
  return (data as { role: string }[]).map((row) => row.role);
}
