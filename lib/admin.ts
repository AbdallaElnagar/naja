import { createAuthClient } from './supabase-auth';

/** Roles that may open the admin panel at all. */
export const STAFF_ROLES = ['owner', 'admin', 'editor', 'reviewer', 'support'] as const;
/** Roles that may change publication state. */
export const EDITOR_ROLES = ['owner', 'admin', 'editor'] as const;

export type StaffRole = (typeof STAFF_ROLES)[number];

/**
 * The signed-in user's roles, read through RLS (policy: user_roles_select_own).
 * A normal account has no rows here, so it cannot pass any check below.
 */
export async function getMyRoles(): Promise<StaffRole[]> {
  const supabase = await createAuthClient();
  const { data, error } = await supabase.from('user_roles').select('role');
  if (error || !data) return [];
  return (data as { role: StaffRole }[]).map((row) => row.role).filter((role) => STAFF_ROLES.includes(role));
}

export function isStaff(roles: string[]): boolean {
  return roles.some((role) => (STAFF_ROLES as readonly string[]).includes(role));
}

export function isEditor(roles: string[]): boolean {
  return roles.some((role) => (EDITOR_ROLES as readonly string[]).includes(role));
}

export type AdminCounts = {
  azkarUnpublished: number;
  hadithsUnpublished: number;
  articles: Record<string, number>;
  pendingReviews: number;
  reviewEvents: number;
};

async function countOf(table: string, apply?: (query: any) => any): Promise<number> {
  const supabase = await createAuthClient();
  let query = supabase.from(table).select('*', { count: 'exact', head: true });
  if (apply) query = apply(query);
  const { count, error } = await query;
  return error ? 0 : count ?? 0;
}

export async function getAdminCounts(): Promise<AdminCounts> {
  const [azkarUnpublished, hadithsUnpublished, pendingReviews, reviewEvents] = await Promise.all([
    countOf('azkar_items', (q) => q.neq('status', 'published')),
    countOf('hadiths', (q) => q.neq('status', 'published')),
    countOf('content_reviews', (q) => q.eq('status', 'pending')),
    countOf('content_review_events'),
  ]);

  const supabase = await createAuthClient();
  const { data } = await supabase.from('articles').select('status');
  const articles: Record<string, number> = {};
  for (const row of (data ?? []) as { status: string }[]) {
    articles[row.status] = (articles[row.status] ?? 0) + 1;
  }

  return { azkarUnpublished, hadithsUnpublished, articles, pendingReviews, reviewEvents };
}

export type ReviewItem = {
  id: string;
  type: 'azkar_item' | 'hadith';
  status: string;
  excerpt: string;
  reference: string;
  sourceName: string;
  publisherIsReviewer: boolean;
};

/** Content that is not published yet. Text here is imported only, never authored by the app. */
export async function listReviewQueue(limit = 50): Promise<ReviewItem[]> {
  const supabase = await createAuthClient();

  const [azkar, hadiths] = await Promise.all([
    supabase
      .from('azkar_items')
      .select('id, text_ar, reference, status, content_sources!inner(name, publisher_is_reviewer)')
      .neq('status', 'published')
      .order('updated_at', { ascending: false })
      .limit(limit),
    supabase
      .from('hadiths')
      .select('id, text_ar, hadith_number, status, content_sources!inner(name, publisher_is_reviewer)')
      .neq('status', 'published')
      .order('updated_at', { ascending: false })
      .limit(limit),
  ]);

  const items: ReviewItem[] = [];
  for (const row of (azkar.data ?? []) as any[]) {
    items.push({
      id: row.id,
      type: 'azkar_item',
      status: row.status,
      excerpt: row.text_ar,
      reference: row.reference,
      sourceName: row.content_sources?.name ?? '',
      publisherIsReviewer: Boolean(row.content_sources?.publisher_is_reviewer),
    });
  }
  for (const row of (hadiths.data ?? []) as any[]) {
    items.push({
      id: row.id,
      type: 'hadith',
      status: row.status,
      excerpt: row.text_ar,
      reference: '#' + String(row.hadith_number ?? ''),
      sourceName: row.content_sources?.name ?? '',
      publisherIsReviewer: Boolean(row.content_sources?.publisher_is_reviewer),
    });
  }
  return items;
}

export type PublishedItem = {
  id: string;
  type: 'azkar_item' | 'hadith';
  excerpt: string;
  reference: string;
  sourceName: string;
  updatedAt: string;
};

/** Recently published items, so an editor can pull one back for re-review. */
export async function listRecentlyPublished(limit = 8): Promise<PublishedItem[]> {
  const supabase = await createAuthClient();
  const [azkar, hadiths] = await Promise.all([
    supabase
      .from('azkar_items')
      .select('id, text_ar, reference, updated_at, content_sources!inner(name)')
      .eq('status', 'published')
      .order('updated_at', { ascending: false })
      .limit(limit),
    supabase
      .from('hadiths')
      .select('id, text_ar, hadith_number, updated_at, content_sources!inner(name)')
      .eq('status', 'published')
      .order('updated_at', { ascending: false })
      .limit(limit),
  ]);

  const items: PublishedItem[] = [];
  for (const row of (azkar.data ?? []) as any[]) {
    items.push({
      id: row.id,
      type: 'azkar_item',
      excerpt: row.text_ar,
      reference: row.reference,
      sourceName: row.content_sources?.name ?? '',
      updatedAt: row.updated_at,
    });
  }
  for (const row of (hadiths.data ?? []) as any[]) {
    items.push({
      id: row.id,
      type: 'hadith',
      excerpt: row.text_ar,
      reference: '#' + String(row.hadith_number ?? ''),
      sourceName: row.content_sources?.name ?? '',
      updatedAt: row.updated_at,
    });
  }
  return items;
}

/** Flips publication state. RLS enforces the same rule (write policy = is_staff('editor')). */
export async function setPublicationState(
  type: 'azkar_item' | 'hadith',
  id: string,
  status: 'published' | 'draft',
): Promise<{ ok: boolean; error?: string }> {
  const supabase = await createAuthClient();
  const table = type === 'azkar_item' ? 'azkar_items' : 'hadiths';
  const { error } = await supabase.from(table).update({ status }).eq('id', id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
