import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui/page-header';
import { getLocale } from '@/lib/i18n';

export const metadata: Metadata = { title: 'الويدجت' };

/**
 * The Android home-screen widget already ships in the app (next prayer and
 * countdown); this page shows what it looks like and how to add it. On the
 * web there is no widget to add, and the page says so plainly.
 */
export default async function WidgetPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';
  const steps = ar
    ? [
        'ثبّت تطبيق نَجا على موبايل أندرويد وافتحه مرة واحدة عشان يحدد موقعك ومواقيتك.',
        'اضغط مطولًا على مكان فاضي في الشاشة الرئيسية.',
        'اختر «الأدوات» أو Widgets.',
        'دور على «نَجا» واسحب الويدجت للشاشة الرئيسية.',
        'الويدجت هيعرض الصلاة الجاية والعد التنازلي وبيتحدث لوحده عند كل صلاة.',
      ]
    : [
        'Install the Naja Android app and open it once so it knows your place and times.',
        'Long-press an empty spot on the home screen.',
        'Choose Widgets.',
        'Find Naja and drag the widget onto the home screen.',
        'It shows the next prayer and countdown, updating itself at every prayer.',
      ];
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
      <PageHeader title={ar ? 'الويدجت' : 'Widget'} />
      <section className="rounded-3xl border pattern-islamic border-accent/40 bg-card p-5 text-center shadow-card">
        <p className="text-xs text-muted-foreground">{ar ? 'الصلاة القادمة' : 'Next prayer'}</p>
        <p className="font-quran mt-1 text-3xl font-semibold">{ar ? 'المغرب' : 'Maghrib'}</p>
        <p className="numerals-ltr mt-1 text-lg tabular-nums">17:03</p>
        <p className="numerals-ltr mt-2 text-xs text-muted-foreground">-01:24:10</p>
      </section>
      <section className="rounded-3xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold">{ar ? 'إزاي تضيفه؟' : 'How to add it'}</h2>
        <ol className="mt-3 flex flex-col gap-3">
          {steps.map((step, index) => (
            <li key={index} className="flex items-start gap-3 text-sm leading-6">
              <span className="numerals-ltr grid size-6 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold">
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">
          {ar
            ? 'الويدجت جزء من تطبيق أندرويد؛ من المتصفح مفيش ويدجت يضاف للشاشة الرئيسية.'
            : 'The widget is part of the Android app; a browser cannot add one.'}
        </p>
        {/* In the static Android bundle /download is not a route
            (build-static swaps it out), so link to the site's page. */}
        <a
          href={process.env.NEXT_PUBLIC_NAJA_STATIC === '1' ? 'https://naja-ten.vercel.app/download' : '/download'}
          className="mt-3 inline-flex h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
        >
          {ar ? 'تنزيل التطبيق' : 'Download the app'}
        </a>
      </section>
    </div>
  );
}
