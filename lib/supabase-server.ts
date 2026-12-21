import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Server-only Supabase client using the service role key.
 * Never import this from a client component: the key must not reach the browser.
 */
let cached: SupabaseClient | null = null;

export function serviceClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for the postgres data source');
  }
  if (!cached) {
    cached = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return cached;
}

/** 'postgres' when a Supabase service key is configured, otherwise the local snapshot. */
export function dataSource(): 'postgres' | 'snapshot' {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  return process.env.SUPABASE_SERVICE_ROLE_KEY && url ? 'postgres' : 'snapshot';
}
