import type { Metadata } from 'next';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { getLocale } from '@/lib/i18n';
import { APP_MIN_SDK, APP_RELEASED } from '@/lib/release-date.generated';
import { APP_VERSION } from '@/lib/version';

export const metadata: Metadata = { title: 'تطبيق الأندرويد' };

/** Android version names by API level. The level itself comes from the build config. */
const ANDROID_NAMES: Record<number, string> = {
  21: '5.0',
  22: '5.1',
  23: '6.0',
  24: '7.0',
  25: '7.1',
  26: '8.0',
  27: '8.1',
  28: '9',
  29: '10',
  30: '11',
  31: '12',
  32: '12L',
  33: '13',
  34: '14',
  35: '15',
  36: '16',
};
export const dynamic = 'force-dynamic';

type Build = { file: string; href: string; version: string; bytes: number; sha256?: string; released: string };

/**
 * Everything shown here is read from the artifact or from git: the version from
 * the file's name, the size and the hash from its bytes, the release date from
 * the commit that put the file in the repo (scripts/release-date.mjs). A number
 * typed by hand goes stale the moment a new build lands, and a file timestamp
 * is whatever the host stamped on the copy.
 */
/**
 * The current APK is published as a GitHub Release asset (too large for the
 * repo). Read its real size from the GitHub API; fall back to any APK still
 * sitting in public/download when the API is unreachable.
 */
async function releaseBuild(): Promise<Build | null> {
  try {
    const res = await fetch(
      `https://api.github.com/repos/AbdallaElnagar/naja/releases/tags/v${APP_VERSION}`,
      { headers: { Accept: 'application/vnd.github+json' }, cache: 'no-store' },
    );
    if (!res.ok) return null;
    const rel = (await res.json()) as {
      published_at?: string;
      assets?: { name: string; size: number; browser_download_url: string }[];
    };
    const asset = rel.assets?.find((a) => a.name === `naja-${APP_VERSION}.apk`);
    if (!asset) return null;
    return {
      file: asset.name,
      href: asset.browser_download_url,
      version: APP_VERSION,
      bytes: asset.size,
      released: (rel.published_at ?? APP_RELEASED).slice(0, 10),
    };
  } catch {
    return null;
  }
}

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
      href: `/download/${file}`,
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
  const build = (await releaseBuild()) ?? latestBuild();

  if (!build) {
    return (
      <main className="mx-auto w-full max-w-2xl px-4 pb-32 pt-10">
        <h1 className="text-title font-semibold">{ar ? 'تطبيق نَجا للأندرويد' : 'NAJA for Android'}</h1>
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
      <h1 className="text-title font-semibold">{ar ? 'تطبيق نَجا للأندرويد' : 'NAJA for Android'}</h1>

      <div className="mt-6 rounded-2xl border border-primary/10 bg-card p-5 shadow-soft">
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <dt className="opacity-70">{ar ? 'الإصدار' : 'Version'}</dt>
          <dd className="numerals-ltr font-mono">{build.version}</dd>
          <dt className="opacity-70">{ar ? 'تاريخ الإصدار' : 'Released'}</dt>
          <dd>{released}</dd>
          <dt className="opacity-70">{ar ? 'الحجم' : 'Size'}</dt>
          <dd className="numerals-ltr">{megabytes} {ar ? 'ميجابايت' : 'MB'}</dd>
          <dt className="opacity-70">{ar ? 'أقل إصدار أندرويد' : 'Minimum Android'}</dt>
          <dd className="numerals-ltr">
            {ANDROID_NAMES[APP_MIN_SDK] ?? ''} (API {APP_MIN_SDK})
          </dd>
        </dl>
        {/* Plain anchor, not next/link: the APK is a static file in
            public/download, not a route — client routing/prefetch to it
            resolves to nothing (and in the static export /download is not
            a page at all). */}
        <a
          href={build.href}
          download
          className="mt-5 block rounded-2xl bg-primary px-5 py-3 text-center font-semibold text-primary-foreground shadow-soft"
        >
          {ar ? `تنزيل التطبيق (${megabytes} ميجابايت)` : `Download the app (${megabytes} MB)`}
        </a>
        {build.sha256 ? (
          <p className="mt-3 break-all font-mono text-xs opacity-60">SHA-256: {build.sha256}</p>
        ) : null}
      </div>

      <h2 className="mt-8 text-lg font-bold">{ar ? 'خطوات التثبيت' : 'Install steps'}</h2>
      <ol className="mt-3 list-decimal space-y-2 pe-5 text-sm">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>

    </main>
  );
}
