import Link from 'next/link';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { redirect } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { dict, formatNumber, getLocale } from '@/lib/i18n';
import { authConfigured, getCurrentUser } from '@/lib/supabase-auth';
import { getAdminCounts, getMyRoles, isEditor, isStaff } from '@/lib/admin';

export const metadata: Metadata = { title: 'لوحة الإدارة' };
export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const locale = await getLocale();
  const t = dict(locale);

  if (!authConfigured()) redirect('/auth/sign-in?e=not_configured');
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-in?next=/admin');

  const roles = await getMyRoles();
  if (!isStaff(roles)) redirect('/account?e=forbidden');

  const counts = await getAdminCounts();
  const canEdit = isEditor(roles);

  const cards = [
    { label: t['admin.card.azkar'], value: counts.azkarUnpublished, hint: t['admin.card.azkarHint'] },
    { label: t['admin.card.hadith'], value: counts.hadithsUnpublished, hint: t['admin.card.hadithHint'] },
    { label: t['admin.card.reviews'], value: counts.pendingReviews, hint: t['admin.card.reviewsHint'] },
    { label: t['admin.card.events'], value: counts.reviewEvents, hint: t['admin.card.eventsHint'] },
  ];

  return (
    <div className="flex flex-col gap-6 py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <PageHeader title={t['admin.title']} />
          <p className="text-sm text-muted-foreground">{t['admin.subtitle']}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {roles.map((role) => (
            <Badge key={role} variant="accent">
              {role}
            </Badge>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardContent className="flex flex-col gap-1 pt-5">
              <span className="text-xs text-muted-foreground">{card.label}</span>
              <span className="numerals-ltr text-2xl font-semibold">{formatNumber(card.value, locale)}</span>
              <span className="text-xs text-muted-foreground">{card.hint}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5">
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium">{t['admin.queueTitle']}</span>
            <span className="text-xs text-muted-foreground">{t['admin.queueHint']}</span>
          </div>
          <Link href="/admin/review">
            <Button variant="default">{t['admin.openQueue']}</Button>
          </Link>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">{canEdit ? t['admin.canEdit'] : t['admin.readOnly']}</p>
    </div>
  );
}
