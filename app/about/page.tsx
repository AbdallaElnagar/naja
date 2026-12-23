import type { Metadata } from 'next';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { getLocale } from '@/lib/i18n';

export const metadata: Metadata = { title: 'عن التطبيق' };

function version(): string {
  try {
    return (JSON.parse(readFileSync(path.join(process.cwd(), 'package.json'), 'utf8')) as { version?: string }).version ?? '';
  } catch {
    return '';
  }
}

/** Nothing is invented here: the developer fields stay placeholders until the owner fills them. */
const DEVELOPER = {
  name: '— (يُملأ لاحقًا)',
  bio: '— (يُملأ لاحقًا)',
  github: '— (يُملأ لاحقًا)',
  linkedin: '— (يُملأ لاحقًا)',
  email: '— (يُملأ لاحقًا)',
};

export default async function AboutPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{ar ? 'عن التطبيق' : 'About'}</h1>
        <p className="text-sm text-muted-foreground">
          {ar ? 'إيه نَجا، وإيه اللي بيعمله، ومين بناه.' : 'What NAJA is, what it does, and who built it.'}
        </p>
      </div>

      <section className="rounded-2xl border border-border/70 bg-card/60 p-4 text-sm">
        <h2 className="font-semibold">{ar ? 'معلومات التطبيق' : 'App information'}</h2>
        <dl className="mt-3 grid gap-2 text-xs text-muted-foreground">
          <div className="flex items-center justify-between gap-3">
            <dt>{ar ? 'الإصدار' : 'Version'}</dt>
            <dd className="numerals-ltr">{version()}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt>{ar ? 'النوع' : 'Type'}</dt>
            <dd>{ar ? 'موقع + تطبيق أندرويد (TWA)' : 'Web app + Android app (TWA)'}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt>{ar ? 'التكلفة' : 'Cost'}</dt>
            <dd>{ar ? 'مجاني — بلا إعلانات ولا اشتراكات' : 'Free — no ads, no subscriptions'}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt>{ar ? 'المصادر' : 'Sources'}</dt>
            <dd>
              <a href="/licenses" className="text-accent-ink underline underline-offset-4">
                {ar ? 'صفحة المصادر والتراخيص' : 'Sources and licences'}
              </a>
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt>{ar ? 'الخصوصية' : 'Privacy'}</dt>
            <dd>
              <a href="/privacy" className="text-accent-ink underline underline-offset-4">
                {ar ? 'سياسة الخصوصية' : 'Privacy policy'}
              </a>
            </dd>
          </div>
        </dl>
      </section>

      <section id="developer" className="rounded-2xl border border-border/70 bg-card/60 p-4 text-sm">
        <h2 className="font-semibold">{ar ? 'التعريف بالمطور' : 'About the developer'}</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {ar
            ? 'البيانات دي فاضية عن قصد — بتتكتب بمعرفة صاحب المشروع فقط.'
            : 'These fields are intentionally empty — the project owner fills them.'}
        </p>
        <dl className="mt-3 grid gap-2 text-xs text-muted-foreground">
          <div className="flex items-center justify-between gap-3">
            <dt>{ar ? 'الاسم' : 'Name'}</dt>
            <dd>{DEVELOPER.name}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt>{ar ? 'نبذة' : 'Bio'}</dt>
            <dd>{DEVELOPER.bio}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt>GitHub</dt>
            <dd className="break-all">{DEVELOPER.github}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt>LinkedIn</dt>
            <dd className="break-all">{DEVELOPER.linkedin}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt>{ar ? 'البريد' : 'Email'}</dt>
            <dd className="break-all">{DEVELOPER.email}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
