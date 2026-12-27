import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
// Pages that need a server (account/admin/auth/download/api) are swapped for
// offline stubs during the static export, then restored untouched.
const swaps = [
  ['app/api', null], ['app/admin', null], ['app/download', null],
  ['app/account', `export const metadata = { title: 'حسابي' };\nexport default function Page(){return (<div className="mx-auto flex w-full max-w-lg flex-col gap-4 py-10 text-center"><h1 className="text-xl font-semibold">حسابي</h1><p className="text-sm leading-7 text-muted-foreground">الحساب والمزامنة بيشتغلوا بالنت من الموقع. بياناتك على الجهاز محفوظة ومتاحة من غير حساب. حذف الحساب نهائيًا متاح من صفحة حسابك على الموقع.</p><a href="https://naja-ten.vercel.app/account" target="_blank" rel="noreferrer" className="rounded-full bg-primary px-5 py-2.5 text-sm text-primary-foreground">فتح الحساب على الموقع</a><a href="/delete-account" className="text-sm text-red-400 underline underline-offset-4">حذف الحساب نهائيًا</a></div>);}\n`],
  ['app/auth', null],
  ['app/bookmarks', `import { LocalBookmarks } from '@/components/reading/local-bookmarks';\nexport const metadata = { title: 'المحفوظات' };\nexport default function Page(){return (<div className="mx-auto flex w-full max-w-3xl flex-col gap-6 py-4"><h1 className="text-xl font-semibold">المحفوظات</h1><LocalBookmarks labels={{empty:'مفيش علامات لسه — اضغط أيقونة العلامة في صفحة القراءة.',open:'حفظ',rename:'تعديل الاسم',remove:'حذف'}} /></div>);}\n`],
];
function stub(title, body) {
  return `export const metadata = { title: '${title}' };\nexport default function Page(){return (<div className="mx-auto flex w-full max-w-lg flex-col gap-4 py-10 text-center"><h1 className="text-xl font-semibold">${title}</h1><p className="text-sm leading-7 text-muted-foreground">${body}</p><a href="https://naja-ten.vercel.app/account" target="_blank" rel="noreferrer" className="rounded-full bg-primary px-5 py-2.5 text-sm text-primary-foreground">فتح الحساب على الموقع</a></div>);}\n`;
}
const moved = [];
try {
  for (const [dir, content] of swaps) {
    if (!existsSync(dir)) continue;
    mkdirSync('.static-bak',{recursive:true}); renameSync(dir, `.static-bak/${dir.replaceAll('/','__')}`);
    moved.push(dir);
    if (content) { mkdirSync(dir, { recursive: true }); writeFileSync(`${dir}/page.tsx`, content); }
  }
  // auth stubs
  mkdirSync('app/auth/sign-in', { recursive: true });
  mkdirSync('app/auth/sign-up', { recursive: true });
  writeFileSync('app/auth/sign-in/page.tsx', stub('تسجيل الدخول', 'تسجيل الدخول والمزامنة بيشتغلوا بالنت من الموقع. التطبيق نفسه شغال بالكامل من غير حساب.'));
  writeFileSync('app/auth/sign-up/page.tsx', stub('إنشاء حساب', 'إنشاء الحساب والمزامنة بيشتغلوا بالنت من الموقع. التطبيق نفسه شغال بالكامل من غير حساب.'));
  execSync('npx next build', { stdio: 'inherit', env: { ...process.env, NAJA_STATIC: '1', NEXT_PUBLIC_NAJA_STATIC: '1' } });
} finally {
  rmSync('app/auth', { recursive: true, force: true });
  for (const dir of moved.reverse()) {
    rmSync(dir, { recursive: true, force: true });
    renameSync(`.static-bak/${dir.replaceAll('/','__')}`, dir);
  }
  rmSync('.static-bak', { recursive: true, force: true });
}

// Trim web-only weight from the bundled app. Everything below stays on the
// website; it is only kept out of the APK, where nothing ever fetches it:
//  - download/: the APK itself, for the site's download page.
//  - sw.js / sw.template.js / library-version.json: the web service worker.
//    The native app never registers it (pwa-provider returns early on
//    Capacitor, notifications switch to the native screen), and a bundled
//    copy could only trap stale UI.
//  - .well-known/: App Links verification, served by the site only.
//  - data/tajweed/, data/seerah/seerah.json, data/tafsir/saadi.json:
//    read from disk at build time (lib/tajweed.ts, lib/seerah.ts, the
//    licenses page) and baked into the prerendered pages. The client-side
//    files that offline search/reading fetch — data/quran-search.json,
//    data/hadiths/, data/seerah/search.json, data/tafsir/saadi/ — stay.
for (const target of [
  'out/download',
  'out/sw.js',
  'out/sw.template.js',
  'out/library-version.json',
  'out/.well-known',
  'out/data/tajweed',
  'out/data/seerah/seerah.json',
  'out/data/tafsir/saadi.json',
]) {
  rmSync(target, { recursive: true, force: true });
}
