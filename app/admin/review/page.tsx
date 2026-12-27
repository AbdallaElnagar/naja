import Link from 'next/link';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { redirect } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { dict, formatNumber, getLocale } from '@/lib/i18n';
import { authConfigured, getCurrentUser } from '@/lib/supabase-auth';
import { getMyRoles, isEditor, isStaff, listRecentlyPublished, listReviewQueue } from '@/lib/admin';
import { setPublicationAction } from '../actions';

export const metadata: Metadata = { title: 'مراجعة المحتوى' };
export const dynamic = 'force-dynamic';

export default async function AdminReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ e?: string; saved?: string }>;
}) {
  const { e, saved } = await searchParams;
  const locale = await getLocale();
  const t = dict(locale);

  if (!authConfigured()) redirect('/auth/sign-in?e=not_configured');
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-in?next=/admin/review');

  const roles = await getMyRoles();
  if (!isStaff(roles)) redirect('/account?e=forbidden');
  const canEdit = isEditor(roles);

  const [queue, published] = await Promise.all([listReviewQueue(), listRecentlyPublished()]);

  return (
    <div className="flex flex-col gap-6 py-4">
      <div className="flex flex-col gap-1">
        <Link href="/admin" className="text-xs text-muted-foreground hover:text-foreground">
          {t['admin.back']}
        </Link>
        <PageHeader title={t['admin.reviewTitle']} />
        <p className="text-sm text-muted-foreground">{t['admin.reviewSubtitle']}</p>
      </div>

      {saved && (
        <p className="rounded-xl border border-border bg-muted px-3 py-2 text-sm">
          {saved === 'published' ? t['admin.savedPublished'] : t['admin.savedDraft']}
        </p>
      )}
      {e && (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
          {t['admin.actionFailed']}
          <span dir="ltr" className="ms-2 text-xs opacity-80">
            {decodeURIComponent(e)}
          </span>
        </p>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">
          {t['admin.queueTitle']} (<span className="numerals-ltr">{formatNumber(queue.length, locale)}</span>)
        </h2>
        {queue.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-sm text-muted-foreground">{t['admin.queueEmpty']}</CardContent>
          </Card>
        ) : (
          <ul className="flex flex-col gap-2">
            {queue.map((item) => (
              <li key={`${item.type}-${item.id}`}>
                <Card>
                  <CardContent className="flex flex-col gap-3 py-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <Badge variant="muted">{item.type === 'azkar_item' ? t['admin.typeAzkar'] : t['admin.typeHadith']}</Badge>
                      <Badge variant="outline">{item.status}</Badge>
                      <span className="text-muted-foreground">{item.sourceName}</span>
                      <span className="text-muted-foreground" dir="ltr">
                        {item.reference}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed">{item.excerpt}</p>
                    {canEdit ? (
                      <form action={setPublicationAction} className="flex flex-wrap gap-2">
                        <input type="hidden" name="type" value={item.type} />
                        <input type="hidden" name="id" value={item.id} />
                        <input type="hidden" name="status" value="published" />
                        <Button type="submit" size="sm">
                          {t['admin.publish']}
                        </Button>
                      </form>
                    ) : (
                      <p className="text-xs text-muted-foreground">{t['admin.readOnly']}</p>
                    )}
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">{t['admin.publishedTitle']}</h2>
        <ul className="flex flex-col gap-2">
          {published.map((item) => (
            <li key={`${item.type}-${item.id}`}>
              <Card>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="truncate text-sm">{item.excerpt}</span>
                    <span className="text-xs text-muted-foreground">
                      {item.type === 'azkar_item' ? t['admin.typeAzkar'] : t['admin.typeHadith']} · {item.sourceName} ·{' '}
                      <span dir="ltr">{item.reference}</span>
                    </span>
                  </div>
                  {canEdit ? (
                    <form action={setPublicationAction}>
                      <input type="hidden" name="type" value={item.type} />
                      <input type="hidden" name="id" value={item.id} />
                      <input type="hidden" name="status" value="draft" />
                      <Button type="submit" size="sm" variant="outline">
                        {t['admin.unpublish']}
                      </Button>
                    </form>
                  ) : null}
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-xs text-muted-foreground">{t['admin.gateNote']}</p>
    </div>
  );
}
