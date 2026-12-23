import type { Metadata } from 'next';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { getLocale } from '@/lib/i18n';
import { APP_RELEASED } from '@/lib/release-date.generated';

export const metadata: Metadata = { title: 'تطبيق الأندرويد' };
export const dynamic = 'force-dynamic';

type Build = { file: string; version: string; bytes: number; sha256: string; released: string };

/**
 * Everything shown here is read from the artifact or from git: the version from
 * the file's name, the size and the hash from its bytes, the release date from
 * the commit that put the file in the repo (scripts/release-date.mjs). A number
 * typed by hand goes stale the moment a new build lands, and a file timestamp
 * is whatever the host stamped on the copy.
 */
function latestBuild(): Build | null {
  const dir = path.join(process.cwd(), 'public', 'download');
  let files: string[] = [];
  try {
    files = readdirSync(dir).filter((name) => name.endsWith('.apk'));
  } catch {
    return null;
  }
  if (!files.length) return null;

  const builds = files.map((file) => {
    const full = path.join(dir, file);
    const bytes = readFileSync(full);
    return {
      file,
      version: file.replace(/^naja-/, '').replace(/\.apk$/, ''),
      bytes: bytes.length,
      sha256: createHash('sha256').update(bytes).digest('hex'),
      released: APP_RELEASED,
    };
  });

  const rank = (v: string) => v.split('.').map((n) => Number.parseInt(n, 10) || 0);
  builds.sort((a, b) => {
    const [x, y] = [rank(a.version), rank(b.version)];
    for (let i = 0; i < 3; i += 1) if (x[i] !== y[i]) return y[i] - x[i];
    return 0;
  });
  return builds[0];
}

export default async function DownloadPage() {
  const locale = await getLocale();
  const ar = locale === 'ar';
  const build = latestBuild();

  if (!build) {
    return (
      <main className="mx-auto w-full max-w-2xl px-4 pb-32 pt-10">
        <h1 className="text-2xl font-bold">{ar ? 'تطبيق نَجا للأندرويد' : 'NAJA for Android'}</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          {ar ? 'مفيش نسخة متاحة دلوقتي.' : 'No build is available right now.'}
        </p>
      </main>
    );
  }

  const megabytes = (build.bytes / (1024 * 1024)).toFixed(1);
  const released = new Intl.DateTimeFormat(ar ? 'ar-EG-u-nu-latn' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Africa/Cairo',
  }).format(new Date(`${build.released}T12:00:00Z`));

  const steps = ar
    ? [
        'اضغط زر التنزيل من الموبايل نفسه، وافتح الملف بعد ما ينزل.',
        'لو ظهرت رسالة «التثبيت من مصادر غير معروفة»، اضغط «الإعدادات» واسمح للمتصفح بالتثبيت، وبعدها ارجع واضغط «تثبيت».',
        'افتح التطبيق مرة واحدة، وبعدها من الشاشة الرئيسية: اضغط مطوّل في مكان فاضي ← «الويدجت» ← اختار «نَجا».',
        'الويدجت بيوريك الصلاة الجاية والعدّاد، وبيتحدّث لوحده مع تغيير الوقت أو إعادة تشغيل الموبايل.',
      ]
    : [
        'Tap download on the phone itself, then open the file once it lands.',
        'If Android asks about unknown sources, allow the browser to install, then come back and tap Install.',
        'Open the app once, then long-press the home screen, choose Widgets, and pick NAJA.',
        'The widget shows the next prayer and a live countdown, and updates itself on time changes and reboots.',
      ];

  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-32 pt-10">
      <h1 className="text-2xl font-bold">{ar ? 'تطبيق نَجا للأندرويد' : 'NAJA for Android'}</h1>
      <p className="mt-2 text-sm opacity-70">
        {ar
          ? 'نفس الموقع، بس كتطبيق على الموبايل، ومعاه ويدجت الصلاة على الشاشة الرئيسية.'
          : 'The same site as a phone app, with the prayer widget on the home screen.'}
      </p>

      <div className="mt-6 rounded-2xl border border-emerald-900/10 bg-white/60 p-5 dark:border-white/10 dark:bg-white/5">
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <dt className="opacity-70">{ar ? 'الإصدار' : 'Version'}</dt>
          <dd className="numerals-ltr font-mono">{build.version}</dd>
          <dt className="opacity-70">{ar ? 'تاريخ الإصدار' : 'Released'}</dt>
          <dd className="numerals-ltr">{released}</dd>
          <dt className="opacity-70">{ar ? 'الحجم' : 'Size'}</dt>
          <dd className="numerals-ltr">{megabytes} {ar ? 'ميجابايت' : 'MB'}</dd>
          <dt className="opacity-70">{ar ? 'أقل إصدار أندرويد' : 'Minimum Android'}</dt>
          <dd className="numerals-ltr">6.0 (API 23)</dd>
        </dl>
        <a
          href={`/download/${build.file}`}
          download
          className="mt-5 block rounded-xl bg-emerald-700 px-5 py-3 text-center font-semibold text-white"
        >
          {ar ? `تنزيل التطبيق (${megabytes} ميجابايت)` : `Download the app (${megabytes} MB)`}
        </a>
        <p className="mt-3 break-all font-mono text-[11px] opacity-60">SHA-256: {build.sha256}</p>
      </div>

      <h2 className="mt-8 text-lg font-bold">{ar ? 'خطوات التثبيت' : 'Install steps'}</h2>
      <ol className="mt-3 list-decimal space-y-2 pr-5 text-sm">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>

      <h2 className="mt-8 text-lg font-bold">{ar ? 'التحديثات' : 'Updates'}</h2>
      <p className="mt-2 text-sm opacity-80">
        {ar
          ? 'التحديث بيتثبّت فوق النسخة القديمة من غير ما تمسح التطبيق أو الويدجت.'
          : 'An update installs over the old version without removing the app or its widget.'}
      </p>
    </main>
  );
}
