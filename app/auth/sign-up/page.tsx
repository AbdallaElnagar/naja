import Link from 'next/link';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { dict, getLocale } from '@/lib/i18n';
import { authConfigured } from '@/lib/supabase-auth';
import { AUTH_ERROR_KEYS, isAuthErrorCode } from '@/lib/auth-errors';
import { signUpAction } from '../actions';

export const metadata: Metadata = { title: 'إنشاء حساب' };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  const locale = await getLocale();
  const t = dict(locale);
  const configured = authConfigured();
  const errorKey = isAuthErrorCode(e) ? AUTH_ERROR_KEYS[e] : null;

  const inputClass =
    'h-11 w-full rounded-xl border border-border bg-card px-3 text-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 py-6">
      <PageHeader title={t['auth.signUp.title']} />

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
          <form action={signUpAction} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium">{t['auth.displayName']}</span>
              <input type="text" name="display_name" required maxLength={80} autoComplete="name" className={inputClass} />
              <span className="text-xs text-muted-foreground">{t['auth.displayNameHint']}</span>
            </label>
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
                minLength={8}
                autoComplete="new-password"
                dir="ltr"
                className={inputClass}
              />
              <span className="text-xs text-muted-foreground">{t['auth.passwordHint']}</span>
            </label>
            <Button type="submit" size="lg" disabled={!configured}>
              {t['auth.signUp.submit']}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Link href="/auth/sign-in" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
        {t['auth.toSignIn']}
      </Link>
    </div>
  );
}
