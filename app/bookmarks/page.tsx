import Link from 'next/link';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { redirect } from 'next/navigation';
import { BookmarkCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { dict, formatNumber, getLocale } from '@/lib/i18n';
import { authConfigured, getCurrentUser } from '@/lib/supabase-auth';
import { listBookmarks } from '@/lib/user-state';
import { removeBookmarkAction } from './actions';
import { LocalBookmarks } from '@/components/reading/local-bookmarks';

export const metadata: Metadata = { title: 'المحفوظات' };

export default async function BookmarksPage() {
  const locale = await getLocale();
  const t = dict(locale);

  // Bookmarks on the device are readable without an account, so the page never
  // bounces a reader to sign-in for them; the account list is added when signed in.
  const user = process.env.NEXT_PUBLIC_NAJA_STATIC === '1' ? null : authConfigured() ? await getCurrentUser() : null;
  const bookmarks = user ? await listBookmarks() : [];
  const ayahBookmarks = bookmarks.filter((b) => b.entityType === 'ayah' && b.surahId && b.ayahNumber);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 py-4">
      <div className="flex flex-col gap-1">
        <PageHeader title={t['bookmarks.title']} />
      </div>

      <section className="flex flex-col gap-2">
        <h2 className="text-body font-medium">{locale === 'ar' ? 'علاماتك على الجهاز' : 'Bookmarks on this device'}</h2>
        <LocalBookmarks
          labels={{
            empty: locale === 'ar' ? 'مفيش علامات لسه — اضغط أيقونة العلامة في صفحة القراءة.' : 'No bookmarks yet.',
            open: locale === 'ar' ? 'حفظ' : 'Save',
            rename: locale === 'ar' ? 'تعديل الاسم' : 'Rename',
            remove: locale === 'ar' ? 'حذف' : 'Delete',
          }}
        />
      </section>

      <Badge variant="muted" className="self-start">
        <BookmarkCheck className="me-1 size-3.5" aria-hidden />
        <span className="numerals-ltr">{formatNumber(ayahBookmarks.length, locale)}</span> {t['bookmarks.count']}
      </Badge>

      {ayahBookmarks.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-sm text-muted-foreground">{t['bookmarks.empty']}</CardContent>
        </Card>
      ) : (
        <ul className="flex flex-col gap-2">
          {ayahBookmarks.map((bookmark) => (
            <li key={`${bookmark.entityType}-${bookmark.entityId}`}>
              <Card>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <Link
                    href={`/quran/${bookmark.surahId}#ayah-${bookmark.ayahNumber}`}
                    className="flex flex-col gap-0.5 text-sm hover:underline"
                  >
                    <span className="font-medium">
                      {t['quran.surahOf']} {bookmark.surahName}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {t['quran.ayahs']} <span className="numerals-ltr">{formatNumber(bookmark.ayahNumber ?? 0, locale)}</span>
                    </span>
                  </Link>
                  <form action={removeBookmarkAction}>
                    <input type="hidden" name="entity_type" value={bookmark.entityType} />
                    <input type="hidden" name="entity_id" value={bookmark.entityId} />
                    <Button type="submit" variant="outline" size="sm">
                      {t['bookmarks.remove']}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
