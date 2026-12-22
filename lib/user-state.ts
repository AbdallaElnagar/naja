import { createAuthClient } from './supabase-auth';

/**
 * Per-user state: reading position and bookmarks.
 *
 * Everything here runs on the cookie-bound client with the publishable key, so
 * Postgres decides what a user can touch (policies: reading_progress_own,
 * bookmarks_own — `auth.uid() = user_id`). No service key is involved, and no
 * query here widens beyond the signed-in user.
 */
export type LastRead = { surahId: number; surahName: string; ayahNumber: number; ayahId: number; page?: number | null; updatedAt: string };

export type Bookmark = {
  entityType: 'ayah' | 'hadith' | 'dua' | 'azkar_item' | 'article';
  entityId: string;
  kind: 'bookmark' | 'favorite';
  createdAt: string;
};

export type BookmarkWithContext = Bookmark & {
  surahId: number | null;
  surahName: string | null;
  ayahNumber: number | null;
};

export async function getLastRead(): Promise<LastRead | null> {
  const supabase = await createAuthClient();
  const { data, error } = await supabase
    .from('reading_progress')
    .select('last_ayah_id, last_surah_id, last_page, updated_at, ayahs!reading_progress_last_ayah_id_fkey(ayah_number), surahs!reading_progress_last_surah_id_fkey(name_ar)')
    .maybeSingle();
  if (error || !data) return null;
  const row = data as unknown as {
    last_ayah_id: number | null;
    last_surah_id: number | null;
    last_page: number | null;
    updated_at: string;
    ayahs: { ayah_number: number } | null;
    surahs: { name_ar: string } | null;
  };
  if (!row.last_ayah_id || !row.last_surah_id || !row.ayahs || !row.surahs) return null;
  return {
    surahId: row.last_surah_id,
    surahName: row.surahs.name_ar,
    ayahNumber: row.ayahs.ayah_number,
    ayahId: row.last_ayah_id,
    page: row.last_page,
    updatedAt: row.updated_at,
  };
}

export async function setLastRead(input: { surahId: number; ayahId: number; page?: number | null }): Promise<boolean> {
  const supabase = await createAuthClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return false;
  const { error } = await supabase
    .from('reading_progress')
    .upsert(
      {
        user_id: userId,
        last_surah_id: input.surahId,
        last_ayah_id: input.ayahId,
        last_page: input.page ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    );
  return !error;
}

export async function listBookmarks(): Promise<BookmarkWithContext[]> {
  const supabase = await createAuthClient();
  const { data, error } = await supabase
    .from('bookmarks')
    .select('entity_type, entity_id, kind, created_at')
    .order('created_at', { ascending: false });
  if (error || !data) return [];

  const rows = data as unknown as { entity_type: Bookmark['entityType']; entity_id: string; kind: Bookmark['kind']; created_at: string }[];
  const ayahIds = rows.filter((r) => r.entity_type === 'ayah').map((r) => Number(r.entity_id)).filter(Number.isFinite);

  let ayahMap = new Map<number, { ayah_number: number; surah_id: number }>();
  if (ayahIds.length > 0) {
    const { data: ayahs } = await supabase.from('ayahs').select('id, ayah_number, surah_id').in('id', ayahIds);
    ayahMap = new Map((ayahs ?? []).map((a) => [Number((a as { id: number }).id), a as { ayah_number: number; surah_id: number }]));
  }

  const surahIds = [...new Set([...ayahMap.values()].map((a) => a.surah_id))];
  let surahMap = new Map<number, string>();
  if (surahIds.length > 0) {
    const { data: surahs } = await supabase.from('surahs').select('id, name_ar').in('id', surahIds);
    surahMap = new Map((surahs ?? []).map((s) => [Number((s as { id: number }).id), (s as { name_ar: string }).name_ar]));
  }

  return rows.map((row) => {
    const ayah = row.entity_type === 'ayah' ? ayahMap.get(Number(row.entity_id)) : undefined;
    return {
      entityType: row.entity_type,
      entityId: row.entity_id,
      kind: row.kind,
      createdAt: row.created_at,
      surahId: ayah?.surah_id ?? null,
      surahName: ayah ? surahMap.get(ayah.surah_id) ?? null : null,
      ayahNumber: ayah?.ayah_number ?? null,
    };
  });
}

export async function setBookmark(input: {
  entityType: Bookmark['entityType'];
  entityId: string;
  action: 'add' | 'remove';
}): Promise<boolean> {
  const supabase = await createAuthClient();
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return false;

  if (input.action === 'remove') {
    const { error } = await supabase
      .from('bookmarks')
      .delete()
      .eq('user_id', userId)
      .eq('entity_type', input.entityType)
      .eq('entity_id', input.entityId);
    return !error;
  }

  const { error } = await supabase
    .from('bookmarks')
    .upsert(
      { user_id: userId, entity_type: input.entityType, entity_id: input.entityId, kind: 'bookmark' },
      { onConflict: 'user_id,entity_type,entity_id,kind', ignoreDuplicates: true },
    );
  return !error;
}

/** Everything a signed-out page needs to know about the visitor, in one call. */
export async function getUserState() {
  const supabase = await createAuthClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return { signedIn: false as const };
  const [lastRead, bookmarks] = await Promise.all([getLastRead(), listBookmarks()]);
  return {
    signedIn: true as const,
    displayName: (user.user_metadata?.display_name as string | undefined) ?? null,
    lastRead,
    bookmarks: bookmarks.map((b) => ({ entityType: b.entityType, entityId: b.entityId, kind: b.kind })),
  };
}
