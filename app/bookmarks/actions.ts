'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/supabase-auth';
import { setBookmark } from '@/lib/user-state';

export async function removeBookmarkAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-in?next=/bookmarks');

  const entityType = String(formData.get('entity_type') ?? 'ayah') as 'ayah';
  const entityId = String(formData.get('entity_id') ?? '');
  if (!entityId) redirect('/bookmarks');

  await setBookmark({ entityType, entityId, action: 'remove' });
  revalidatePath('/bookmarks');
  redirect('/bookmarks');
}
