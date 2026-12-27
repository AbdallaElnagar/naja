import Link from 'next/link';
import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Github, Linkedin } from 'lucide-react';
import { getLocale } from '@/lib/i18n';

export const metadata: Metadata = { title: 'عن التطبيق' };

function version(): string {
  try {
    return (JSON.parse(readFileSync(path.join(process.cwd(), 'package.json'), 'utf8')) as { version?: string }).version ?? '';
  } catch {
    return '';
  }
}

/** Exactly what the owner supplied, nothing added. */
const DEVELOPER = {
  name: 'Abdalla Elnagar',
  github: 'https://github.com/AbdallaElnagar',
  linkedin: 'https://www.linkedin.com/in/abdalla-elnager-bb867022a',
};

export default async function AboutPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <PageHeader title={ar ? 'عن التطبيق' : 'About'} />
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
              <Link href="/licenses" className="text-accent-ink underline underline-offset-4">
                {ar ? 'صفحة المصادر والتراخيص' : 'Sources and licences'}
              </Link>
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt>{ar ? 'الخصوصية' : 'Privacy'}</dt>
            <dd>
              <Link href="/privacy" className="text-accent-ink underline underline-offset-4">
                {ar ? 'سياسة الخصوصية' : 'Privacy policy'}
              </Link>
            </dd>
          </div>
        </dl>
      </section>

      <section id="developer" className="rounded-2xl border border-border/70 bg-card/60 p-4 text-sm">
        <h2 className="font-semibold">{ar ? 'التعريف بالمطور' : 'About the developer'}</h2>
        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{DEVELOPER.name}</p>
            <p className="text-xs text-muted-foreground">{ar ? 'مطوّر التطبيق' : 'Developer of NAJA'}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Link
              href={DEVELOPER.github}
              target="_blank"
              rel="noreferrer noopener"
              aria-label="GitHub"
              className="grid size-9 place-items-center rounded-xl border border-border text-muted-foreground"
            >
              <Github className="size-4" />
            </Link>
            <Link
              href={DEVELOPER.linkedin}
              target="_blank"
              rel="noreferrer noopener"
              aria-label="LinkedIn"
              className="grid size-9 place-items-center rounded-xl border border-border text-muted-foreground"
            >
              <Linkedin className="size-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
