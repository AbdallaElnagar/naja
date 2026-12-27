import Link from 'next/link';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { dict, getLocale } from '@/lib/i18n';
import { authConfigured } from '@/lib/supabase-auth';
import { AUTH_ERROR_KEYS, isAuthErrorCode } from '@/lib/auth-errors';
import { signInAction } from '../actions';

export const metadata: Metadata = { title: 'تسجيل الدخول' };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ e?: string; next?: string }>;
}) {
  const { e, next } = await searchParams;
  const locale = await getLocale();
  const t = dict(locale);
  const configured = authConfigured();
  const errorKey = isAuthErrorCode(e) ? AUTH_ERROR_KEYS[e] : null;

  const inputClass =
    'h-11 w-full rounded-xl border border-border bg-card px-3 text-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 py-6">
      <PageHeader title={t['auth.signIn.title']} />

      {!configured && (
        <p className="rounded-xl border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
          {t['auth.notConfigured']}
        </p>
      )}

      {errorKey && (
        <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
          {t[errorKey]}
        </p>
      )}

      <Card>
        <CardContent className="pt-5">
          <form action={signInAction} className="flex flex-col gap-4">
            <input type="hidden" name="next" value={next ?? '/account'} />
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium">{t['auth.email']}</span>
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                dir="ltr"
                className={inputClass}
                placeholder="name@example.com"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium">{t['auth.password']}</span>
              <input
                type="password"
                name="password"
                required
                autoComplete="current-password"
                dir="ltr"
                minLength={1}
                className={inputClass}
              />
            </label>
            <Button type="submit" size="lg" disabled={!configured}>
              {t['auth.signIn.submit']}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Link href="/auth/sign-up" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
        {t['auth.toSignUp']}
      </Link>
    </div>
  );
}
