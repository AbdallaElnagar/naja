'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/supabase-auth';
import { getMyRoles, isEditor, setPublicationState } from '@/lib/admin';

/** Publication changes are re-checked here, not only in the UI. RLS backs it up again. */
export async function setPublicationAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-in?next=/admin/review');

  const roles = await getMyRoles();
  if (!isEditor(roles)) redirect('/account?e=forbidden');

  const type = String(formData.get('type') ?? '') as 'azkar_item' | 'hadith';
  const id = String(formData.get('id') ?? '');
  const status = String(formData.get('status') ?? '') as 'published' | 'draft';
  if (!['azkar_item', 'hadith'].includes(type) || !id || !['published', 'draft'].includes(status)) {
    redirect('/admin/review?e=invalid');
  }

  const result = await setPublicationState(type, id, status);
  revalidatePath('/admin');
  revalidatePath('/admin/review');
  revalidatePath('/azkar');
  revalidatePath('/');

  if (!result.ok) {
    redirect(`/admin/review?e=${encodeURIComponent(result.error ?? 'unknown')}`);
  }
  redirect(`/admin/review?saved=${status}`);
}
