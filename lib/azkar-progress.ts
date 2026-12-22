import { createAuthClient } from './supabase-auth';

/**
 * Which azkar the signed-in reader finished today.
 *
 * One row per (user, item, day) in `public.azkar_progress`, guarded by RLS policy
 * `azkar_progress_own`. Until that table exists on the server the calls return
 * `supported: false`, and the reader keeps the local copy instead of failing.
 */
export type AzkarProgress = { supported: boolean; date: string; done: string[] };

function today(): string {
  // The date the user is living in, not UTC: the wird resets at local midnight.
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export async function getAzkarProgress(date = today()): Promise<AzkarProgress> {
  const supabase = await createAuthClient();
  const { data, error } = await supabase.from('azkar_progress').select('item_id').eq('log_date', date);
  if (error) return { supported: false, date, done: [] };
  return { supported: true, date, done: (data as { item_id: string }[]).map((row) => row.item_id) };
}

export async function setAzkarItemDone(itemId: string, done: boolean, date = today()): Promise<boolean> {
  const supabase = await createAuthClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return false;

  if (!done) {
    const { error } = await supabase.from('azkar_progress').delete().eq('item_id', itemId).eq('log_date', date);
    return !error;
  }

  const { error } = await supabase
    .from('azkar_progress')
    .upsert({ user_id: userId, item_id: itemId, log_date: date }, { onConflict: 'user_id,item_id,log_date', ignoreDuplicates: true });
  return !error;
}
