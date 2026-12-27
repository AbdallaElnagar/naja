import Link from 'next/link';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { Bell, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { dict, getLocale } from '@/lib/i18n';
import { authConfigured, getCurrentProfile, getCurrentRoles, getCurrentUser } from '@/lib/supabase-auth';
import { isStaff } from '@/lib/admin';
import { AUTH_ERROR_KEYS, isAuthErrorCode } from '@/lib/auth-errors';
import { signOutAction, updateProfileAction } from '../auth/actions';
import { DeleteAccount } from '@/components/account/delete-account';

export const metadata: Metadata = { title: 'حسابي' };
export const dynamic = 'force-dynamic';

function formatDate(iso: string): string {
  // Latin digits and a fixed dd/mm/yyyy order, like every other number in the UI.
  const parts = new Intl.DateTimeFormat('en-GB', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'UTC',
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('day')}/${get('month')}/${get('year')}`;
}

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; e?: string }>;
}) {
  const { saved, e } = await searchParams;
  const locale = await getLocale();
  const t = dict(locale);

  if (!authConfigured()) redirect('/auth/sign-in?e=not_configured');
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-in?next=/account');

  const profile = await getCurrentProfile(user.id);
  const roles = await getCurrentRoles(user.id);
  const errorKey = isAuthErrorCode(e) ? AUTH_ERROR_KEYS[e] : null;

  const inputClass =
    'h-11 w-full rounded-xl border border-border bg-card px-3 text-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

  const rows: { label: string; value: ReactNode }[] = [
    { label: t['account.email'], value: <span dir="ltr">{user.email}</span> },
    {
      label: t['account.locale'],
      value: profile?.locale === 'en' ? 'English' : 'العربية',
    },
    { label: t['account.timezone'], value: <span dir="ltr">{profile?.timezone ?? '—'}</span> },
    {
      label: t['account.memberSince'],
      value: (
        <span className="numerals-ltr">
          {profile?.created_at ? formatDate(profile.created_at) : '—'}
        </span>
      ),
    },
    {
      label: t['account.roles'],
      value: roles.length ? (
        <span className="flex flex-wrap gap-1.5">
          {roles.map((role) => (
            <Badge key={role}>{role}</Badge>
          ))}
        </span>
      ) : (
        t['account.noRoles']
      ),
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 py-4">
      <div className="flex flex-col gap-1">
        <PageHeader title={t['account.title']} />
      </div>

      {saved && (
        <p className="rounded-xl border border-border bg-muted px-3 py-2 text-sm">{t['account.saved']}</p>
      )}
      {e === 'forbidden' && (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
          {t['account.forbidden']}
        </p>
      )}
      {errorKey && (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
          {t[errorKey]}
        </p>
      )}
      {!profile && (
        <p role="alert" className="rounded-xl border border-border bg-muted px-3 py-2 text-sm">
          {t['account.missingProfile']}
        </p>
      )}

      <Card>
        <CardContent className="flex flex-col gap-4 pt-5">
          <dl className="grid gap-3 sm:grid-cols-2">
            {rows.map((row) => (
              <div key={row.label} className="flex flex-col gap-0.5">
                <dt className="text-xs text-muted-foreground">{row.label}</dt>
                <dd className="text-sm">{row.value}</dd>
              </div>
            ))}
          </dl>

          <form action={updateProfileAction} className="flex flex-col gap-3 border-t border-border/70 pt-4">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium">{t['account.displayName']}</span>
              <input
                type="text"
                name="display_name"
                defaultValue={profile?.display_name ?? ''}
                required
                minLength={1}
                maxLength={80}
                className={inputClass}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="default">
                {t['account.save']}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Link
        href="/notifications"
        className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm transition-colors hover:border-primary/50"
      >
        <span className="flex items-center gap-2">
          <Bell className="size-4 text-accent-ink" aria-hidden />
          {t['account.notifications']}
        </span>
        <ChevronLeft className="size-4 text-muted-foreground" aria-hidden />
      </Link>

      {isStaff(roles) && (
        <Link href="/admin" className="text-sm text-accent-ink underline-offset-4 hover:underline">
          {t['account.openAdmin']}
        </Link>
      )}

      <form action={signOutAction}>
        <Button type="submit" variant="outline">
          {t['account.signOut']}
        </Button>
      </form>

      <DeleteAccount
        labels={{
          title: t['account.deleteTitle'],
          hint: t['account.deleteHint'],
          warning: t['account.deleteWarning'],
          localNote: t['account.deleteLocalNote'],
          confirmLabel: t['account.deleteConfirmLabel'],
          confirmWord: t['account.deleteConfirmWord'],
          confirmButton: t['account.deleteConfirmButton'],
          cancel: t['account.deleteCancel'],
          deleting: t['account.deleting'],
          error: t['account.deleteError'],
        }}
      />

    </div>
  );
}
