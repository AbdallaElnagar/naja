import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'تطبيق الأندرويد',
  description: 'نزّل تطبيق نَجا للأندرويد: ويدجت الصلاة على الشاشة الرئيسية، ويعمل بدون إنترنت.',
};

const APK = '/download/naja-1.2.1.apk';
const VERSION = '1.2.1';
const SIZE_MB = '1.8';
const RELEASED = '23 ديسمبر 2026';
const SHA256 = '9a044ac35c0e3cad97f6b490359e1938a3fb2d2b5913a022d46cce9981ac68de';

const STEPS = [
  'اضغط زر التنزيل من الموبايل نفسه، وافتح الملف بعد ما ينزل.',
  'لو ظهرت رسالة «التثبيت من مصادر غير معروفة»، اضغط «الإعدادات» واسمح للمتصفح بالتثبيت، وبعدها ارجع واضغط «تثبيت».',
  'افتح التطبيق مرة واحدة، وبعدها من الشاشة الرئيسية: اضغط مطوّل في مكان فاضي ← «الويدجت» ← اختار «نَجا».',
  'الويدجت بيوريك الصلاة الجاية والعدّاد، وبيتحدّث لوحده مع تغيير الوقت أو إعادة تشغيل الموبايل.',
];

export default function DownloadPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-32 pt-10">
      <h1 className="text-2xl font-bold">تطبيق نَجا للأندرويد</h1>
      <p className="mt-2 text-sm opacity-70">
        نفس الموقع، بس كتطبيق على الموبايل، ومعاه ويدجت الصلاة على الشاشة الرئيسية. التطبيق مجاني، بدون إعلانات، وبدون أي تتبّع.
      </p>

      <div className="mt-6 rounded-2xl border border-emerald-900/10 bg-white/60 p-5 dark:border-white/10 dark:bg-white/5">
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <dt className="opacity-70">الإصدار</dt>
          <dd className="font-mono">{VERSION}</dd>
          <dt className="opacity-70">تاريخ الإصدار</dt>
          <dd>{RELEASED}</dd>
          <dt className="opacity-70">الحجم</dt>
          <dd>{SIZE_MB} ميجابايت</dd>
          <dt className="opacity-70">أقل إصدار أندرويد</dt>
          <dd>6.0 (API 23)</dd>
        </dl>
        <a
          href={APK}
          download
          className="mt-5 block rounded-xl bg-emerald-700 px-5 py-3 text-center font-semibold text-white"
        >
          تنزيل التطبيق ({SIZE_MB} ميجابايت)
        </a>
        <p className="mt-3 break-all font-mono text-[11px] opacity-60">SHA-256: {SHA256}</p>
      </div>

      <h2 className="mt-8 text-lg font-bold">خطوات التثبيت</h2>
      <ol className="mt-3 list-decimal space-y-2 pr-5 text-sm">
        {STEPS.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>

      <h2 className="mt-8 text-lg font-bold">التحديثات</h2>
      <p className="mt-2 text-sm opacity-80">
        التحديث بيتثبّت فوق النسخة القديمة من غير ما تمسح التطبيق أو الويدجت. لو نزّلت نسخة أحدث من هنا وثبّتها، بياناتك بتفضل زي ما هي.
      </p>
    </main>
  );
}
